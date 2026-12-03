/* ============================================================
   BPT Kit Configurator — app logic (bilingual RU / EN)
   Данные: window.BPT_DATA, словарь: window.BPT_I18N
   ============================================================ */
(function () {
  'use strict';

  const D = window.BPT_DATA;
  const I18N = window.BPT_I18N || { ru: {}, en: {} };
  const $ = (s, root) => (root || document).querySelector(s);
  const $$ = (s, root) => Array.from((root || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const INF_PIECES = { '0': 0, '1W': 1, '2W': 2, '3W': 3 };
  const INF_CODES = new Set(['0', '1W', '2W', '3W']);
  const HOLD_CODES = new Set(['0', 'H1', 'H2']);

  const connBy = Object.fromEntries(D.connectors.map((c) => [c.code, c]));
  const lineBy = Object.fromEntries(D.lines.map((l) => [l.code, l]));
  const infBy = Object.fromEntries(D.infusions.map((i) => [i.code, i]));
  const holdBy = Object.fromEntries(D.holders.map((h) => [h.code, h]));
  const capBy = Object.fromEntries(D.caps.map((c) => [c.code, c]));

  const CATALOG_PATTERNS = new Set(D.catalog.map((c) => `${c.line}-${c.infCode}-${c.holdCode}`));
  const CATALOG_BY_PATTERN = {};
  D.catalog.forEach((c) => {
    const k = `${c.line}-${c.infCode}-${c.holdCode}`;
    if (!CATALOG_BY_PATTERN[k]) CATALOG_BY_PATTERN[k] = c;
  });

  const LS_STATE = 'bpt.v1.state';
  const LS_SAVED = 'bpt.v1.saved';
  const LS_THEME = 'bpt.v1.theme';
  const LS_LANG = 'bpt.v1.lang';

  let lang = 'ru';

  /* ---------------- i18n helpers ---------------- */
  function t(key, vars) {
    const table = I18N[lang] || I18N.ru || {};
    let s = table[key];
    if (s == null) s = (I18N.ru && I18N.ru[key] != null) ? I18N.ru[key] : key;
    if (vars) {
      s = String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    }
    return s;
  }

  function pluralForm(n) {
    if (lang === 'ru') {
      const n10 = n % 10;
      const n100 = n % 100;
      if (n10 === 1 && n100 !== 11) return 'one';
      if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return 'few';
      return 'many';
    }
    return n === 1 ? 'one' : 'many';
  }

  function tn(base, n) {
    return t(base + '.' + pluralForm(n), { n });
  }

  const fmt = (n) => Number(n).toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US');

  const dConnDesc = (c) => (lang === 'ru' ? (c.descRu || c.desc) : c.desc);
  const dConnNote = (c) => (lang === 'ru' ? (c.noteRu || c.note) : c.note);
  const dCap = (c) => (lang === 'ru' ? (c.descRu || c.desc) : c.desc);
  const dLine = (l) => (lang === 'ru' ? (l.descRu || l.desc) : l.desc);
  const dInfName = (i) => (lang === 'ru' ? (i.nameRu || i.nameEn) : i.nameEn);
  const dInfDesc = (i) => (lang === 'ru' ? (i.descRu || i.descEn) : i.descEn);
  const dHold = (h) => (lang === 'ru' ? (h.descRu || h.descEn) : h.descEn);
  const dCable = () => (lang === 'ru' ? (D.cables.descRu || D.cables.desc) : D.cables.desc);

  function infWay(code) {
    return code === '0' ? t('inf.none') : t('inf.way.' + code);
  }

  function holdType(code) {
    if (code === 'H1') return t('hold.type1');
    if (code === 'H2') return t('hold.type2');
    return '';
  }

  function piecesLabel(n) {
    return tn('line.pieces', n);
  }

  function classLabel(key) {
    return t('class.' + key);
  }

  const defaultCaps = () => {
    const o = {};
    D.caps.forEach((c) => { o[c.code] = 1; });
    return o;
  };

  const defaultState = () => ({
    conn: null,
    line: '0',
    inf: '0',
    hold: '0',
    cable: '0',
    caps: defaultCaps(),
    lineQuery: '',
    lineFilter: { pieces: 'all', closed: 'all' },
    onlyCompatible: false,
    tab: 'build'
  });

  let state = defaultState();
  let openGroups = new Set(['1']);
  let saved = [];
  let toastTimer = null;
  let lastDecoded = '';

  /* ---------------- language ---------------- */
  function loadLang() {
    try {
      const v = localStorage.getItem(LS_LANG);
      if (v === 'ru' || v === 'en') lang = v;
    } catch (e) { /* ignore */ }
  }

  function applyStatic() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    $$('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    $$('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    $$('[data-lang]').forEach((b) => { b.classList.toggle('active', b.dataset.lang === lang); });
    document.title = t('app.docTitle');
    const meta = $('meta[name="description"]');
    if (meta) meta.setAttribute('content', t('app.description'));
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'ru';
    try { localStorage.setItem(LS_LANG, lang); } catch (e) { /* ignore */ }
    applyStatic();
    renderAll();
    if (lastDecoded && $('#decodeResult').innerHTML) renderDecode(lastDecoded);
  }

  /* ---------------- state persistence ---------------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(LS_STATE);
      if (!raw) return;
      const s = JSON.parse(raw);
      const d = defaultState();
      state = {
        ...d, ...s,
        caps: { ...d.caps, ...(s.caps || {}) },
        lineFilter: { ...d.lineFilter, ...(s.lineFilter || {}) }
      };
      if (state.conn && !connBy[state.conn]) state.conn = null;
      if (state.line !== '0' && !lineBy[state.line]) state.line = '0';
      if (!INF_CODES.has(state.inf)) state.inf = '0';
      if (!HOLD_CODES.has(state.hold)) state.hold = '0';
      if (state.cable !== '0' && !/^C\d{3}$/.test(state.cable)) state.cable = '0';
      D.caps.forEach((c) => {
        const max = c.code === 'CAP-MF' ? 9 : 3;
        let v = Number(state.caps[c.code]);
        if (!Number.isFinite(v)) v = 1;
        state.caps[c.code] = Math.max(0, Math.min(max, Math.round(v)));
      });
    } catch (e) { /* ignore broken storage */ }
  }

  function saveState() {
    try { localStorage.setItem(LS_STATE, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem(LS_SAVED);
      saved = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(saved)) saved = [];
    } catch (e) { saved = []; }
  }

  function persistSaved() {
    try { localStorage.setItem(LS_SAVED, JSON.stringify(saved)); } catch (e) { /* ignore */ }
  }

  /* ---------------- helpers ---------------- */
  function linePieces(code) {
    const l = lineBy[code];
    return l ? l.pieces : 0;
  }

  function infPieces(code) {
    return INF_PIECES[code] || 0;
  }

  function baseSku() {
    return ['BPT', state.conn || '?', state.line, state.inf, state.hold].join('-');
  }

  function fullSku() {
    return state.cable === '0' ? baseSku() : baseSku() + '-' + state.cable;
  }

  function pattern() {
    return `${state.line}-${state.inf}-${state.hold}`;
  }

  function kitClass() {
    const hasLine = state.line !== '0';
    const hasInf = state.inf !== '0';
    const hasHold = state.hold !== '0';
    const hasCable = state.cable !== '0';
    if (!hasLine && !hasInf) return { key: 'basic', cls: 'basic' };
    if (hasLine && !hasInf) return { key: 'ext', cls: 'ext' };
    if (hasInf && !hasHold) return { key: 'standard', cls: 'standard' };
    if (hasInf && hasHold && !hasCable) return { key: 'compound', cls: 'compound' };
    return { key: 'full', cls: 'full' };
  }

  function lineCompatible(l) {
    if (state.inf === '0') return l.pieces === 1;
    return l.pieces === infPieces(state.inf);
  }

  function infCompatible(code) {
    if (state.line === '0') return true;
    const lp = linePieces(state.line);
    if (code === '0') return lp <= 1;
    return lp === infPieces(code);
  }

  function classFromNote(note) {
    const n = String(note || '').toLowerCase();
    if (/basic\s+ext/.test(n)) return { key: 'ext', cls: 'ext' };
    if (/^basic/.test(n)) return { key: 'basic', cls: 'basic' };
    if (/standard/.test(n)) return { key: 'standard', cls: 'standard' };
    if (/compound/.test(n)) return { key: 'compound', cls: 'compound' };
    if (/full/.test(n)) return { key: 'full', cls: 'full' };
    return { key: 'basic', cls: 'basic' };
  }

  function savedClassKey(s) {
    if (s.clsKey) return s.clsKey;
    const map = {
      'Basic': 'basic',
      'Basic extended': 'ext',
      'Standard kit': 'standard',
      'Compound kit': 'compound',
      'Full kit': 'full'
    };
    return map[s.cls] || 'basic';
  }

  function issueText(iss) {
    if (!iss || !iss.code) return '';
    switch (iss.code) {
      case 'normalized': return t('catalog.issue.normalized');
      case 'line_missing': return t('catalog.issue.line_missing', { line: iss.line });
      case 'qty_mismatch': return t('catalog.issue.qty_mismatch', { qty: iss.qty, pieces: iss.pieces });
      case 'inf_mismatch': return t('catalog.issue.inf_mismatch', { pieces: iss.pieces, inf: iss.inf });
      case 'hold_without_inf': return t('catalog.issue.hold_without_inf');
      case 'name_two_way': return t('catalog.issue.name_two_way', { inf: iss.inf });
      default: return '';
    }
  }

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function copyText(text, okMsg) {
    const done = () => toast(okMsg || t('toast.copied'));
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast(t('toast.copyFail')); }
    document.body.removeChild(ta);
  }

  function download(name, content, mime) {
    const blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function scrollToStep(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- render: connectors ---------------- */
  function renderConnectors() {
    $('#connGrid').innerHTML = D.connectors.map((c) => `
      <button type="button" class="option-card conn-card ${state.conn === c.code ? 'selected' : ''}"
              data-conn="${esc(c.code)}" title="${esc(dConnDesc(c))}">
        <span class="check-mark">✓</span>
        <span class="conn-letter">${esc(c.code)}</span>
        <span>
          <span class="conn-name">${esc(c.brand)}</span>
          <span class="conn-sub">${esc(dConnNote(c))}</span>
        </span>
      </button>`).join('');
  }

  function syncConnectors() {
    $$('#connGrid [data-conn]').forEach((b) => {
      b.classList.toggle('selected', b.dataset.conn === state.conn);
    });
  }

  /* ---------------- render: lines ---------------- */
  const GROUP_META = {
    '1': { title: 'line.group1.title', sub: 'line.group1.sub' },
    '2': { title: 'line.group2.title', sub: 'line.group2.sub' },
    '3': { title: 'line.group3.title', sub: 'line.group3.sub' }
  };

  function renderLines() {
    const q = state.lineQuery.trim().toLowerCase();
    const pf = state.lineFilter.pieces;
    const cf = state.lineFilter.closed;
    const buckets = { '1': [], '2': [], '3': [] };

    D.lines.forEach((l) => {
      if (pf !== 'all' && String(l.pieces) !== pf) return;
      if (cf !== 'all' && l.closed !== cf) return;
      if (q && !(`${l.code} ${l.short} ${l.desc} ${l.descRu || ''} ${l.spec}`.toLowerCase().includes(q))) return;
      if (state.onlyCompatible && !lineCompatible(l) && l.code !== state.line) return;
      buckets[l.pieces].push(l);
    });

    const html = ['1', '2', '3'].map((key) => {
      const list = buckets[key];
      if (!list.length) return '';
      list.sort((a, b) => {
        const ca = lineCompatible(a) ? 0 : 1;
        const cb = lineCompatible(b) ? 0 : 1;
        if (ca !== cb) return ca - cb;
        const na = parseInt(a.short, 10);
        const nb = parseInt(b.short, 10);
        return (Number.isFinite(na) ? na : 999) - (Number.isFinite(nb) ? nb : 999);
      });
      const isOpen = openGroups.has(key);
      const compatibleCount = list.filter(lineCompatible).length;
      const compat = compatibleCount && compatibleCount !== list.length
        ? t('line.compatibleCount', { n: compatibleCount })
        : '';
      return `
        <div class="group ${isOpen ? 'open' : ''}" data-group="${key}">
          <button type="button" class="group-head" data-group-toggle="${key}">
            <span class="arrow">▶</span>
            <span>${esc(t(GROUP_META[key].title))}</span>
            <span class="group-count">${list.length}</span>
            <span class="group-sub">${esc(compat)}${esc(t(GROUP_META[key].sub))}</span>
          </button>
          <div class="group-body">
            ${list.map(lineCard).join('')}
          </div>
        </div>`;
    }).join('');

    $('#lineGroups').innerHTML = html || `<div class="empty">${esc(t('line.empty'))}</div>`;
  }

  function lineCard(l) {
    const compatible = lineCompatible(l);
    const mismatch = state.inf !== '0' && l.pieces !== infPieces(state.inf);
    const colors = l.colors.map((c) => `<span class="dot ${c}" title="${esc(t('color.' + c))}"></span>`).join('');
    return `
      <button type="button" class="option-card line-card ${state.line === l.code ? 'selected' : ''} ${compatible ? '' : 'dim'}"
              data-line="${esc(l.code)}" title="${esc(dLine(l))}">
        <span class="check-mark">✓</span>
        <span class="line-top">
          <span class="line-code">${esc(l.code)}</span>
          <span class="line-short">${esc(l.short)}</span>
          <span class="pieces-badge">${esc(piecesLabel(l.pieces))}</span>
          ${l.catalogOnly ? `<span class="tag cat">${esc(t('line.tagCatalog'))}</span>` : ''}
          ${l.closed !== 'none' ? `<span class="tag closed">${esc(t('line.tagClosed', { type: l.closed === 'type1' ? t('line.type1') : t('line.type2') }))}</span>` : ''}
          ${mismatch ? `<span class="tag mismatch">${esc(t('line.mismatch', { inf: state.inf }))}</span>` : ''}
        </span>
        <span class="line-desc">${esc(dLine(l))}</span>
        <span class="line-spec">${esc(l.spec)}</span>
        <span class="line-foot">
          ${colors}
          ${l.lengths.length ? `<span class="tag len">${l.lengths.join(' + ')} ${esc(t('line.cm'))}</span>` : ''}
          <span class="tag">${esc(l.closed === 'none' ? t('line.standard') : t('line.bloodCollection'))}</span>
        </span>
      </button>`;
  }

  /* ---------------- render: infusions / holders ---------------- */
  function renderInfusions() {
    $('#infGrid').innerHTML = D.infusions.map((i) => {
      const dim = !infCompatible(i.code);
      return `
        <button type="button" class="option-card inf-card ${state.inf === i.code ? 'selected' : ''} ${dim ? 'dim' : ''}"
                data-inf="${esc(i.code)}">
          <span class="check-mark">✓</span>
          <span class="big">${i.code === '0' ? '—' : esc(i.code)}</span>
          <span class="small">${esc(infWay(i.code))}</span>
        </button>`;
    }).join('');

    const hint = $('#infHint');
    if (state.line === '0') {
      hint.textContent = t('inf.hintNoLine');
    } else {
      const lp = linePieces(state.line);
      hint.innerHTML = lp > 1
        ? t('inf.hintMulti', { line: esc(state.line), pieces: lp, inf: lp + 'W' })
        : t('inf.hintSingle', { line: esc(state.line) });
    }
  }

  function renderHolders() {
    $('#holdGrid').innerHTML = D.holders.map((h) => {
      const dim = h.code !== '0' && state.inf === '0';
      return `
        <button type="button" class="option-card ${state.hold === h.code ? 'selected' : ''} ${dim ? 'dim' : ''}"
                data-hold="${esc(h.code)}">
          <span class="check-mark">✓</span>
          <span class="opt-title">${esc(h.code === '0' ? t('hold.none') : t('hold.title', { code: h.code }))}</span>
          <span class="opt-sub">${esc(dHold(h))}</span>
        </button>`;
    }).join('');
  }

  /* ---------------- render: cable / caps ---------------- */
  function renderCableUI() {
    const has = state.cable !== '0';
    $('#cableNone').classList.toggle('selected', !has);
    $('#cableSome').classList.toggle('selected', has);
    $('#cableNone').querySelector('input').checked = !has;
    $('#cableSome').querySelector('input').checked = has;
    $('#cableInputWrap').classList.toggle('off', !has);
    const input = $('#cableInput');
    if (has && document.activeElement !== input) input.value = state.cable;
    if (!has && document.activeElement !== input) input.value = '';
    const hint = $('#cableHint');
    if (has) {
      const n = Number(state.cable.slice(1));
      hint.textContent = t('cable.hintType', { n, max: D.cables.count });
      hint.classList.remove('err');
    } else {
      hint.textContent = t('cable.hintEmpty', { max: D.cables.count });
      hint.classList.remove('err');
    }
  }

  function renderCaps() {
    $('#capsGrid').innerHTML = D.caps.map((c) => {
      const max = c.code === 'CAP-MF' ? 9 : 3;
      const v = state.caps[c.code] || 0;
      return `
        <div class="cap-item">
          <span class="cap-name"><b>${esc(c.code)}</b>${esc(dCap(c))}</span>
          <span class="stepper">
            <button type="button" data-cap="${esc(c.code)}" data-delta="-1" aria-label="${esc(t('caps.less'))}">−</button>
            <span>${v}</span>
            <button type="button" data-cap="${esc(c.code)}" data-delta="1" aria-label="${esc(t('caps.more'))}" ${v >= max ? 'disabled' : ''}>+</button>
          </span>
        </div>`;
    }).join('');
  }

  /* ---------------- render: summary ---------------- */
  function renderSummary() {
    const kc = kitClass();
    const badge = $('#classBadge');
    badge.textContent = classLabel(kc.key);
    badge.className = 'class-badge ' + kc.cls;

    const blocks = [
      { cls: 'prefix', lbl: '', val: 'BPT' },
      { cls: 'conn', lbl: 'CONN', val: state.conn || '?' },
      { cls: 'line', lbl: 'LINE', val: state.line },
      { cls: 'inf', lbl: 'INF', val: state.inf },
      { cls: 'hold', lbl: 'HOLD', val: state.hold }
    ];
    if (state.cable !== '0') blocks.push({ cls: 'cbl', lbl: 'CBL', val: state.cable });

    $('#skuBlocks').innerHTML = blocks.map((b, i) => {
      if (b.cls === 'prefix') return `<span class="sku-block prefix">${b.val}</span>`;
      const sep = i > 0 ? '<span class="sku-sep">-</span>' : '';
      return `${sep}<span class="sku-block ${b.cls}"><span class="lbl">${b.lbl}</span>${esc(b.val)}</span>`;
    }).join('');

    const full = $('#skuFull');
    if (state.cable !== '0') {
      full.innerHTML = t('summary.withCable', { sku: esc(fullSku()) });
    } else {
      full.textContent = t('summary.baseForm');
    }

    renderComposition();
    renderChecks();
    renderStepValues();
    renderProgress();
  }

  function renderComposition() {
    const rows = [];
    if (state.conn) {
      const c = connBy[state.conn];
      rows.push(`<li><span class="qty">1</span><span class="c-name"><b>${esc(t('comp.transducer'))}</b> · ${esc(c.brand)} (${esc(c.code)})<span class="c-code">${esc(dConnDesc(c))}</span></span></li>`);
    }
    D.caps.forEach((c) => {
      const n = state.caps[c.code] || 0;
      if (!n) return;
      rows.push(`<li><span class="qty">${n}</span><span class="c-name">${esc(dCap(c))}<span class="c-code">${esc(c.code)} · ${esc(t('comp.capsNote'))}</span></span></li>`);
    });
    if (state.line !== '0') {
      const l = lineBy[state.line];
      rows.push(`<li><span class="qty">${l.pieces}</span><span class="c-name"><b>${esc(l.code)}</b> · ${esc(dLine(l))}<span class="c-code">${esc(l.spec)}</span></span></li>`);
    }
    if (state.inf !== '0') {
      const i = infBy[state.inf];
      rows.push(`<li><span class="qty">1</span><span class="c-name"><b>${esc(state.inf)}</b> · ${esc(dInfName(i))}<span class="c-code">${esc(dInfDesc(i))}</span></span></li>`);
    }
    if (state.hold !== '0') {
      const h = holdBy[state.hold];
      rows.push(`<li><span class="qty">1</span><span class="c-name"><b>${esc(state.hold)}</b> · ${esc(dHold(h))}</span></li>`);
    }
    if (state.cable !== '0') {
      rows.push(`<li><span class="qty">1</span><span class="c-name"><b>${esc(state.cable)}</b> · ${esc(t('comp.cableNote'))}<span class="c-code">${esc(dCable())}</span></span></li>`);
    }
    $('#composition').innerHTML = rows.length ? rows.join('') :
      `<li class="empty-line">${esc(t('comp.empty'))}</li>`;
  }

  function computeChecks() {
    const out = [];
    const lp = linePieces(state.line);
    const ip = infPieces(state.inf);
    const errors = [];

    if (!state.conn) {
      errors.push({ level: 'err', text: t('check.noConn'), fix: { type: 'step', step: 'step-conn', label: t('check.noConnFix') } });
    }
    if (state.inf !== '0' && state.line === '0') {
      errors.push({ level: 'err', text: t('check.infWithoutLine'), fix: { type: 'step', step: 'step-line', label: t('check.infWithoutLineFix') } });
    }
    if (state.hold !== '0' && state.inf === '0') {
      errors.push({ level: 'err', text: t('check.holdWithoutInf'), fix: { type: 'step', step: 'step-inf', label: t('check.holdWithoutInfFix') } });
    }

    if (state.line !== '0' && state.inf !== '0' && lp !== ip) {
      out.push({
        level: 'warn',
        text: t('check.lineInfMismatch', { pieces: lp, inf: state.inf }),
        fix: { type: 'inf', value: lp + 'W', label: t('check.lineInfMismatchFix', { inf: lp + 'W' }) }
      });
    }
    if (state.line !== '0' && state.inf === '0' && lp > 1) {
      out.push({
        level: 'warn',
        text: t('check.multiLineNoInf', { pieces: lp }),
        fix: { type: 'inf', value: lp + 'W', label: t('check.multiLineNoInfFix', { inf: lp + 'W' }) }
      });
    }
    if (state.cable !== '0' && state.hold === '0') {
      out.push({ level: 'info', text: t('check.cableNoCompound'), fix: null });
    }

    const hasError = errors.length > 0;
    out.unshift(...errors);

    if (!hasError) {
      if (CATALOG_PATTERNS.has(pattern())) {
        const ref = CATALOG_BY_PATTERN[pattern()];
        out.push({
          level: 'ok',
          text: ref ? t('check.inCatalogPos', { n: ref.n }) : t('check.inCatalog'),
          fix: null
        });
      } else {
        out.push({ level: 'info', text: t('check.notInCatalog'), fix: null });
      }
    }

    return out;
  }

  function renderChecks() {
    const checks = computeChecks();
    $('#checks').innerHTML = checks.map((c) => {
      const ico = c.level === 'ok' ? '✓' : c.level === 'info' ? 'i' : '!';
      let fix = '';
      if (c.fix) {
        if (c.fix.type === 'step') {
          fix = `<button type="button" class="fix" data-fix="step" data-step="${esc(c.fix.step)}">${esc(c.fix.label)}</button>`;
        } else if (c.fix.type === 'inf') {
          fix = `<button type="button" class="fix" data-fix="inf" data-value="${esc(c.fix.value)}">${esc(c.fix.label)}</button>`;
        }
      }
      return `<li class="check ${c.level}"><span class="ico">${ico}</span><span>${esc(c.text)}${fix ? '<br>' + fix : ''}</span></li>`;
    }).join('');

    const issues = checks.filter((c) => c.level === 'err' || c.level === 'warn').length;
    $('#checkCount').textContent = issues ? tn('summary.issue', issues) : t('summary.ok');
    const tm = $('#toggleMeta');
    if (tm) tm.textContent = issues ? tn('summary.issue', issues) : t('summary.checksPassed');
  }

  function renderStepValues() {
    $('#val-conn').textContent = state.conn
      ? t('val.conn', { code: state.conn, brand: connBy[state.conn].brand })
      : t('val.notSelected');
    $('#val-line').textContent = state.line === '0'
      ? t('val.noLine')
      : t('val.line', { code: state.line, pcs: piecesLabel(linePieces(state.line)) });
    $('#val-inf').textContent = state.inf === '0'
      ? t('val.noInf')
      : t('val.inf', { code: state.inf, way: infWay(state.inf) });
    $('#val-hold').textContent = state.hold === '0'
      ? t('val.noHold')
      : t('val.hold', { code: state.hold, type: holdType(state.hold) });
    $('#val-cable').textContent = state.cable === '0'
      ? t('val.noCable')
      : t('val.cable', { code: state.cable });
  }

  function renderProgress() {
    const done = [
      !!state.conn,
      state.line !== '0',
      state.inf !== '0',
      state.hold !== '0',
      state.cable !== '0'
    ];
    $('#progress').innerHTML = done.map((d, i) =>
      `<span class="p-dot ${d ? 'on' : ''}" title="${esc(t('build.stepTitle', { n: i + 1 }))}"></span>`).join('');
  }

  /* ---------------- commit / render all ---------------- */
  function commit(opts) {
    const o = opts || {};
    if (o.lines !== false) renderLines();
    renderInfusions();
    renderHolders();
    syncConnectors();
    renderCableUI();
    renderSummary();
    saveState();
  }

  function renderGuide() {
    if (typeof window.renderBptGuide === 'function') window.renderBptGuide(lang);
  }

  function renderAll() {
    renderConnectors();
    renderLines();
    renderInfusions();
    renderHolders();
    renderCaps();
    renderCableUI();
    renderSummary();
    renderSaved();
    renderGuide();
    const fs = $('#footStats');
    if (fs) fs.textContent = t('summary.foot', { lines: D.lines.length, catalog: D.catalog.length });
    if (state.tab === 'catalog') renderCatalog();
    if (state.tab === 'ref') renderReference();
  }

  /* ---------------- events: configurator ---------------- */
  function bindConfigurator() {
    $('#connGrid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-conn]');
      if (!b) return;
      state.conn = state.conn === b.dataset.conn ? null : b.dataset.conn;
      commit();
    });

    $('#lineGroups').addEventListener('click', (e) => {
      const gh = e.target.closest('[data-group-toggle]');
      if (gh) {
        const key = gh.dataset.groupToggle;
        if (openGroups.has(key)) openGroups.delete(key); else openGroups.add(key);
        renderLines();
        return;
      }
      const b = e.target.closest('[data-line]');
      if (!b) return;
      const code = b.dataset.line;
      state.line = state.line === code ? '0' : code;
      if (state.line !== '0') {
        const l = lineBy[state.line];
        if (state.inf === '0' && l.pieces > 1) {
          toast(t('toast.lineNeedsInf', { pieces: l.pieces, inf: l.pieces + 'W' }));
        } else if (state.inf !== '0' && l.pieces !== infPieces(state.inf)) {
          toast(t('toast.lineInfMismatch', { pieces: l.pieces, inf: state.inf }));
        }
      }
      commit();
    });

    $('#lineSearch').addEventListener('input', (e) => {
      state.lineQuery = e.target.value;
      renderLines();
      saveState();
    });

    $('#lineFilters').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      const f = chip.dataset.filter;
      state.lineFilter[f] = chip.dataset.value;
      $$('.chip', $('#lineFilters')).forEach((c) => {
        c.classList.toggle('active', c.dataset.filter === f && c.dataset.value === chip.dataset.value);
      });
      renderLines();
      saveState();
    });

    $('#onlyCompatible').addEventListener('change', (e) => {
      state.onlyCompatible = e.target.checked;
      renderLines();
      saveState();
    });

    $('#infGrid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-inf]');
      if (!b) return;
      state.inf = state.inf === b.dataset.inf ? '0' : b.dataset.inf;
      if (state.inf !== '0') openGroups = new Set([String(infPieces(state.inf))]);
      commit();
    });

    $('#holdGrid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-hold]');
      if (!b) return;
      state.hold = state.hold === b.dataset.hold ? '0' : b.dataset.hold;
      commit();
    });

    $('#cableNone').addEventListener('click', () => {
      state.cable = '0';
      commit();
    });
    $('#cableSome').addEventListener('click', () => {
      if (state.cable === '0') state.cable = 'C001';
      commit();
      const input = $('#cableInput');
      input.focus();
      input.select();
    });

    $('#cableInput').addEventListener('input', (e) => {
      const raw = e.target.value.trim().toUpperCase();
      const m = raw.match(/^C?0*(\d{1,3})$/);
      const hint = $('#cableHint');
      if (!m) {
        hint.textContent = t('cable.hintFormat', { max: D.cables.count });
        hint.classList.add('err');
        return;
      }
      const n = Number(m[1]);
      if (n < 1 || n > D.cables.count) {
        hint.textContent = t('cable.hintRange', { max: D.cables.count });
        hint.classList.add('err');
        return;
      }
      state.cable = 'C' + String(n).padStart(3, '0');
      hint.textContent = t('cable.hintType', { n, max: D.cables.count });
      hint.classList.remove('err');
      renderSummary();
      saveState();
    });

    $('#cableInput').addEventListener('blur', () => {
      renderCableUI();
      if (state.cable !== '0') $('#cableInput').value = state.cable;
    });

    $('#capsGrid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cap]');
      if (!b) return;
      const code = b.dataset.cap;
      const delta = Number(b.dataset.delta);
      const max = code === 'CAP-MF' ? 9 : 3;
      const v = Math.max(0, Math.min(max, (state.caps[code] || 0) + delta));
      state.caps[code] = v;
      renderCaps();
      renderSummary();
      saveState();
    });

    $('#checks').addEventListener('click', (e) => {
      const b = e.target.closest('[data-fix]');
      if (!b) return;
      if (b.dataset.fix === 'step') {
        scrollToStep(b.dataset.step);
      } else if (b.dataset.fix === 'inf') {
        state.inf = b.dataset.value;
        commit();
        scrollToStep('step-inf');
      }
    });

    $('#copySku').addEventListener('click', () => {
      if (!state.conn) { toast(t('toast.pickConnFirst')); scrollToStep('step-conn'); return; }
      copyText(fullSku(), t('toast.skuCopied', { sku: fullSku() }));
    });

    $('#saveBuild').addEventListener('click', saveCurrent);
    $('#summaryToggle').addEventListener('click', () => {
      const card = $('.summary-card');
      const expanded = card.classList.toggle('expanded');
      $('#summaryToggle').setAttribute('aria-expanded', String(expanded));
    });
    $('#resetBtn').addEventListener('click', resetAll);
    $('#exportTxt').addEventListener('click', exportSpec);
    $('#exportJson').addEventListener('click', exportCurrentJson);
    $('#openGuide').addEventListener('click', () => switchTab('guide'));
  }

  /* ---------------- actions ---------------- */
  function resetAll() {
    if (!confirm(t('confirm.reset'))) return;
    const tab = state.tab;
    state = defaultState();
    state.tab = tab;
    openGroups = new Set(['1']);
    $('#lineSearch').value = '';
    $('#cableInput').value = '';
    $$('#lineFilters .chip').forEach((c) => c.classList.toggle('active', c.dataset.value === 'all'));
    renderConnectors();
    renderCaps();
    commit();
    toast(t('toast.reset'));
  }

  function saveCurrent() {
    if (!state.conn) { toast(t('toast.pickConnToSave')); scrollToStep('step-conn'); return; }
    const sku = fullSku();
    if (saved.some((s) => s.sku === sku)) { toast(t('toast.alreadySaved')); return; }
    const kc = kitClass();
    saved.unshift({
      id: Date.now().toString(36),
      date: new Date().toISOString(),
      sku,
      cls: classLabel(kc.key),
      clsKey: kc.key,
      conn: state.conn,
      line: state.line,
      inf: state.inf,
      hold: state.hold,
      cable: state.cable,
      caps: { ...state.caps }
    });
    persistSaved();
    renderSaved();
    toast(t('toast.saved'));
  }

  function specText() {
    const kc = kitClass();
    const row = (key, value) => t(key).padEnd(19) + value;
    const lines = [];
    lines.push(t('spec.title'));
    lines.push('='.repeat(52));
    lines.push(row('spec.base', baseSku()));
    lines.push(row('spec.withCable', fullSku()));
    lines.push(row('spec.class', classLabel(kc.key)));
    lines.push('');
    lines.push(t('spec.config'));
    lines.push('-'.repeat(52));
    if (state.conn) {
      const c = connBy[state.conn];
      lines.push(`[CONN] ${state.conn} — ${c.brand}: ${dConnDesc(c)}`);
    } else lines.push('[CONN] ' + t('spec.notSelected'));
    if (state.line !== '0') {
      const l = lineBy[state.line];
      lines.push(`[LINE] ${l.code} — ${dLine(l)}`);
      lines.push(`       ${l.spec} (${piecesLabel(l.pieces)})`);
    } else lines.push('[LINE] 0 — ' + t('spec.none'));
    if (state.inf !== '0') {
      const i = infBy[state.inf];
      lines.push(`[INF]  ${state.inf} — ${dInfName(i)}`);
    } else lines.push('[INF]  0 — ' + t('spec.none'));
    if (state.hold !== '0') {
      const h = holdBy[state.hold];
      lines.push(`[HOLD] ${state.hold} — ${dHold(h)}`);
    } else lines.push('[HOLD] 0 — ' + t('spec.none'));
    lines.push(`[CBL]  ${state.cable === '0' ? '0 — ' + t('spec.none') : state.cable + ' — ' + t('spec.cable')}`);
    lines.push('');
    lines.push(t('spec.caps'));
    lines.push('-'.repeat(52));
    D.caps.forEach((c) => {
      const n = state.caps[c.code] || 0;
      if (n) lines.push(`${c.code}: ${piecesLabel(n)} — ${dCap(c)}`);
    });
    lines.push('');
    lines.push(t('spec.generated') + ' ' + new Date().toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US'));
    lines.push(t('spec.source') + ' ' + D.meta.source);
    return lines.join('\n');
  }

  function exportSpec() {
    download('BPT-spec-' + fullSku().replace(/[^\w-]/g, '_') + '.txt', specText());
    toast(t('toast.specExported'));
  }

  function exportCurrentJson() {
    const obj = {
      sku: fullSku(),
      skuBase: baseSku(),
      class: classLabel(kitClass().key),
      classKey: kitClass().key,
      conn: state.conn,
      line: state.line,
      inf: state.inf,
      hold: state.hold,
      cable: state.cable,
      caps: state.caps,
      generated: new Date().toISOString(),
      source: D.meta.source
    };
    download('BPT-' + fullSku().replace(/[^\w-]/g, '_') + '.json', JSON.stringify(obj, null, 2), 'application/json');
    toast(t('toast.jsonExported'));
  }

  /* ---------------- catalog ---------------- */
  function renderCatalog() {
    const q = ($('#catSearch').value || '').trim().toLowerCase();
    const f = $('#catFilter').value;
    const rows = D.catalog.filter((c) => {
      const kc = classFromNote(c.note);
      if (f !== 'all' && kc.key !== f) return false;
      if (q && !(`${c.sku} ${c.raw} ${c.name}`.toLowerCase().includes(q))) return false;
      return true;
    });

    $('#catalogBody').innerHTML = rows.map((c) => {
      const kc = classFromNote(c.note);
      const idx = D.catalog.indexOf(c);
      const issueTitles = c.issues.map(issueText).filter(Boolean);
      const issue = issueTitles.length
        ? `<span class="issue-dot" title="${esc(issueTitles.join('; '))}">!</span>`
        : '';
      const raw = c.raw !== c.sku
        ? `<div class="muted mono" style="font-size:9.5px">${esc(t('catalog.raw', { raw: c.raw }))}</div>`
        : '';
      return `<tr>
        <td class="num">${esc(c.n)}</td>
        <td class="sku-cell">${esc(c.sku)}${raw}</td>
        <td><span class="pill ${kc.cls}">${esc(classLabel(kc.key))}</span> ${issue}</td>
        <td>${c.line === '0' ? '<span class="muted">—</span>' : `<span class="mono">${esc(c.line)}</span> <span class="muted">· ${c.pieces != null ? esc(piecesLabel(c.pieces)) : ''}</span>`}</td>
        <td>${c.infCode === '0' ? '<span class="muted">—</span>' : `<span class="mono">${esc(c.infCode)}</span>`}</td>
        <td>${c.holdCode === '0' ? '<span class="muted">—</span>' : `<span class="mono">${esc(c.holdCode)}</span>`}</td>
        <td>${c.cable === 'none' ? '<span class="muted">—</span>' : esc(c.cable)}</td>
        <td><button type="button" class="row-btn" data-load-cat="${idx}">${esc(t('catalog.load'))}</button></td>
      </tr>`;
    }).join('') || `<tr><td colspan="8"><div class="empty">${esc(t('catalog.empty'))}</div></td></tr>`;

    const issues = D.catalog.filter((c) => c.issues.length).length;
    let note = t('catalog.note', { shown: rows.length, total: D.catalog.length });
    if (issues) note += ' ' + t('catalog.noteIssues', { n: issues });
    $('#catalogNote').textContent = note;
  }

  function loadCatalog(idx) {
    const c = D.catalog[idx];
    if (!c) return;
    if (c.line !== '0' && !lineBy[c.line]) {
      toast(t('toast.catalogLineMissing'));
      return;
    }
    state.conn = c.conn;
    state.line = c.line;
    state.inf = c.infCode;
    state.hold = c.holdCode;
    state.cable = /^C\d{3}$/.test(c.cable) ? c.cable : '0';
    openGroups = new Set([String(linePieces(state.line) || 1)]);
    switchTab('build', { scroll: false });
    commit();
    scrollToStep('step-conn');
    toast(t('toast.loaded', { sku: baseSku() }));
  }

  /* ---------------- reference ---------------- */
  function renderReference() {
    $('#refFormula').innerHTML = esc(D.structure.format)
      .replace('[CONN]', '<span>[CONN]</span>')
      .replace('[LINE]', '<span>[LINE]</span>')
      .replace('[INF]', '<span>[INF]</span>')
      .replace('[HOLD]', '<span>[HOLD]</span>');
    $('#refIntro').textContent = lang === 'ru' ? (D.structure.introRu || D.structure.intro) : D.structure.intro;
    $('#refNote').innerHTML = `<b>${esc(t('ref.notePrefix'))}</b> ` +
      esc(lang === 'ru' ? (D.structure.noteRu || D.structure.note) : D.structure.note);

    $('#structureBody').innerHTML = D.structure.blocks.map((b) => `
      <tr>
        <td class="num">${esc(b.position)}</td>
        <td class="mono">${esc(b.block)}</td>
        <td>${esc(lang === 'ru' ? (b.parameterRu || b.parameter) : b.parameter)}</td>
        <td class="mono" style="font-size:10.5px">${esc(lang === 'ru' ? (b.valuesRu || b.values) : b.values)}</td>
        <td>${esc(b.variants)}</td>
      </tr>`).join('');

    $('#connBody').innerHTML = D.connectors.map((c) => `
      <tr><td class="mono"><b>${esc(c.code)}</b></td><td>${esc(c.brand)}</td><td class="muted">${esc(dConnNote(c))}</td></tr>`).join('');

    $('#capBody').innerHTML = D.caps.map((c) => `
      <tr><td class="mono">${esc(c.code)}</td><td>${esc(dCap(c))}</td><td class="muted">${esc(c.qty)}</td></tr>`).join('');

    $('#accBody').innerHTML = D.holders.filter((h) => h.code !== '0').map((h) => `
      <tr><td class="mono">${esc(h.code)}</td><td>${esc(dHold(h))}</td></tr>`).join('') +
      `<tr><td class="mono">C001–C${D.cables.count}</td><td>${esc(dCable())}</td></tr>`;

    const catOnly = D.lines.filter((l) => l.catalogOnly).length;
    $('#lineRefCount').textContent = t('ref.linesCount', { n: D.lines.length }) +
      (catOnly ? t('ref.linesCatalogOnly', { n: catOnly }) : '');
    $('#lineRefBody').innerHTML = D.lines.map((l) => `
      <tr>
        <td class="mono"><b>${esc(l.code)}</b>${l.catalogOnly ? ` <span class="tag cat">${esc(t('line.catShort'))}</span>` : ''}</td>
        <td class="mono muted">${esc(l.short)}</td>
        <td>${esc(dLine(l))}</td>
        <td>${l.pieces}</td>
        <td>${l.colors.map((c) => `<span class="dot ${c}" title="${esc(t('color.' + c))}"></span>`).join(' ')}</td>
        <td class="mono">${l.lengths.join(' + ')}</td>
        <td>${l.closed === 'none' ? '<span class="muted">—</span>' : esc(l.closed === 'type1' ? t('line.type1') : t('line.type2'))}</td>
      </tr>`).join('');

    $('#legendGrid').innerHTML = D.legend.map((l) => {
      const name = lang === 'ru' ? `${l.ru} · ${l.en}` : l.en;
      const text = lang === 'ru' ? (l.textRu || l.textEn) : l.textEn;
      return `<div class="legend-item"><b>${esc(name)}</b><span>${esc(text)}</span></div>`;
    }).join('');

    const singles = D.lines.filter((l) => l.pieces === 1).length;
    const doubles = D.lines.filter((l) => l.pieces === 2).length;
    const triples = D.lines.filter((l) => l.pieces === 3).length;
    const lineInfCombos = (1 + singles) + singles + doubles + triples;
    const noCable = (1 + singles) * 9 + (singles + doubles + triples) * 9 * 3;
    const withCable = noCable * (D.cables.count + 1);

    $('#statsGrid').innerHTML = [
      ['9', t('ref.stats.conn')],
      [String(D.lines.length), t('ref.stats.lines')],
      [String(lineInfCombos), t('ref.stats.pairs')],
      [fmt(noCable), t('ref.stats.noCable')],
      [fmt(withCable), t('ref.stats.withCable')],
      [String(D.catalog.length), t('ref.stats.catalog')]
    ].map(([v, k]) => `<div class="stat"><div class="v">${v}</div><div class="k">${esc(k)}</div></div>`).join('');

    $('#statsNote').innerHTML = t('ref.statsNote');
  }

  /* ---------------- decoder ---------------- */
  function parseSku(raw) {
    const original = String(raw || '').trim().toUpperCase();
    const tkn = original.split('-').filter(Boolean);
    if (!tkn.length || tkn[0] !== 'BPT') return { errorKey: 'decode.errPrefix' };
    let cable = '0';
    if (tkn.length > 1 && /^C\d{3}$/.test(tkn[tkn.length - 1])) cable = tkn.pop();
    if (tkn.length < 3) return { errorKey: 'decode.errShort' };

    const conn = tkn[1];
    const rest = tkn.slice(2);
    const isInf = (x) => /^(0|[123]W)$/.test(x);
    const isHold = (x) => /^(0|H\d+)$/.test(x);

    let inf = '0', hold = '0', lineParts = rest;
    if (rest.length >= 2 && isInf(rest[rest.length - 2]) && isHold(rest[rest.length - 1])) {
      inf = rest[rest.length - 2];
      hold = rest[rest.length - 1];
      lineParts = rest.slice(0, -2);
    } else if (rest.length >= 1 && isInf(rest[rest.length - 1])) {
      inf = rest[rest.length - 1];
      lineParts = rest.slice(0, -1);
    } else if (rest.length >= 1 && isHold(rest[rest.length - 1])) {
      hold = rest[rest.length - 1];
      lineParts = rest.slice(0, -1);
    }
    const line = lineParts.length ? lineParts.join('-') : '0';
    return { conn, line, inf, hold, cable, original };
  }

  function renderDecode(raw) {
    const box = $('#decodeResult');
    const p = parseSku(raw);
    lastDecoded = raw;
    if (p.errorKey) {
      box.innerHTML = `<div class="callout warn"><b>${esc(t('decode.notDecoded'))}</b> ${esc(t(p.errorKey))}</div>`;
      return;
    }

    const issues = [];
    const connOk = !!connBy[p.conn];
    const lineOk = p.line === '0' || !!lineBy[p.line];
    const infOk = INF_CODES.has(p.inf);
    const holdOk = HOLD_CODES.has(p.hold);
    const cableOk = p.cable === '0' || (/^C\d{3}$/.test(p.cable) && Number(p.cable.slice(1)) >= 1 && Number(p.cable.slice(1)) <= D.cables.count);

    if (!connOk) issues.push({ level: 'err', text: t('decode.errConn', { code: p.conn, list: D.connectors.map((c) => c.code).join(', ') }) });
    if (!lineOk) issues.push({ level: 'err', text: t('decode.errLine', { line: p.line }) });
    if (!infOk) issues.push({ level: 'err', text: t('decode.errInf', { inf: p.inf }) });
    if (!holdOk) issues.push({ level: 'err', text: t('decode.errHold', { hold: p.hold }) });
    if (!cableOk) issues.push({ level: 'err', text: t('decode.errCable', { cable: p.cable, max: D.cables.count }) });
    if (p.inf !== '0' && p.line === '0') issues.push({ level: 'err', text: t('decode.errInfNoLine') });
    if (p.hold !== '0' && p.inf === '0') issues.push({ level: 'err', text: t('decode.errHoldNoInf') });
    if (lineOk && infOk && p.line !== '0' && p.inf !== '0' && linePieces(p.line) !== infPieces(p.inf)) {
      issues.push({ level: 'warn', text: t('decode.warnMismatch', { pieces: linePieces(p.line), inf: p.inf }) });
    }
    if (!issues.length) issues.push({ level: 'ok', text: t('decode.ok') });
    if (lineOk && infOk && holdOk && CATALOG_PATTERNS.has(`${p.line}-${p.inf}-${p.hold}`)) {
      const ref = CATALOG_BY_PATTERN[`${p.line}-${p.inf}-${p.hold}`];
      issues.push({ level: 'info', text: ref ? t('decode.inCatalogPos', { n: ref.n }) : t('decode.inCatalog') });
    }

    const blocks = [
      { lbl: 'CONN', val: p.conn, ok: connOk, sub: connOk ? connBy[p.conn].brand : t('decode.unknown') },
      {
        lbl: 'LINE', val: p.line, ok: lineOk,
        sub: lineOk && p.line !== '0'
          ? piecesLabel(linePieces(p.line))
          : (p.line === '0' ? t('decode.none') : t('decode.unknown'))
      },
      {
        lbl: 'INF', val: p.inf, ok: infOk,
        sub: p.inf === '0' ? t('decode.none') : (infBy[p.inf] ? infWay(p.inf) : t('decode.unknown'))
      },
      {
        lbl: 'HOLD', val: p.hold, ok: holdOk,
        sub: p.hold === '0' ? t('decode.none') : (holdType(p.hold) || t('decode.unknown'))
      }
    ];
    if (p.cable !== '0') blocks.push({ lbl: 'CBL', val: p.cable, ok: cableOk, sub: t('decode.cableSub') });

    const details = [];
    if (connOk) details.push(`<li><b>${esc(p.conn)}</b> — ${esc(dConnDesc(connBy[p.conn]))}</li>`);
    if (lineOk && p.line !== '0') details.push(`<li><b>${esc(p.line)}</b> — ${esc(dLine(lineBy[p.line]))}<br><span class="muted">${esc(lineBy[p.line].spec)}</span></li>`);
    if (infOk && p.inf !== '0') details.push(`<li><b>${esc(p.inf)}</b> — ${esc(dInfName(infBy[p.inf]))}</li>`);
    if (holdOk && p.hold !== '0') details.push(`<li><b>${esc(p.hold)}</b> — ${esc(dHold(holdBy[p.hold]))}</li>`);
    if (p.cable !== '0' && cableOk) details.push(`<li><b>${esc(p.cable)}</b> — ${esc(t('decode.cableDetail', { n: Number(p.cable.slice(1)) }))}</li>`);

    box.innerHTML = `
      <div class="decode-blocks">
        ${blocks.map((b) => `
          <div class="decode-block ${b.ok ? 'ok' : 'bad'}">
            <div class="lbl">${b.lbl}</div>
            <div class="val">${esc(b.val)}</div>
            <div class="sub">${esc(b.sub)}</div>
          </div>`).join('')}
      </div>
      <div class="decode-spec">
        <h4>${esc(t('decode.details'))}</h4>
        <ul>${details.length ? details.join('') : `<li class="muted">${esc(t('decode.noDetails'))}</li>`}</ul>
      </div>
      <ul class="checks">${issues.map((c) => {
        const ico = c.level === 'ok' ? '✓' : c.level === 'info' ? 'i' : '!';
        return `<li class="check ${c.level}"><span class="ico">${ico}</span><span>${esc(c.text)}</span></li>`;
      }).join('')}</ul>
      <div>
        <button type="button" class="btn primary" id="decodeLoad" ${lineOk && connOk ? '' : 'disabled'}>${esc(t('decode.load'))}</button>
      </div>`;

    const btn = $('#decodeLoad');
    if (btn) {
      btn.addEventListener('click', () => {
        state.conn = p.conn;
        state.line = p.line;
        state.inf = p.inf;
        state.hold = p.hold;
        state.cable = p.cable;
        openGroups = new Set([String(linePieces(state.line) || 1)]);
        switchTab('build', { scroll: false });
        commit();
        scrollToStep('step-conn');
        toast(t('toast.codeLoaded'));
      });
    }
  }

  /* ---------------- saved ---------------- */
  function renderSaved() {
    $('#savedCount').textContent = String(saved.length);
    const list = $('#savedList');
    if (!saved.length) {
      list.innerHTML = `<div class="empty-state"><b>${esc(t('saved.emptyTitle'))}</b>${esc(t('saved.emptyText'))}</div>`;
      return;
    }
    list.innerHTML = saved.map((s) => {
      const dt = new Date(s.date);
      const cls = savedClassKey(s);
      const line = s.line !== '0' && lineBy[s.line]
        ? `${s.line} · ${piecesLabel(lineBy[s.line].pieces)}`
        : t('saved.noLine');
      return `
        <div class="saved-card">
          <div class="top">
            <span class="sku">${esc(s.sku)}</span>
            <span class="pill ${cls}">${esc(classLabel(cls))}</span>
          </div>
          <div class="meta">${dt.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US')} · ${esc(s.conn || '—')} · ${esc(line)} · ${esc(s.inf)} · ${esc(s.hold)}</div>
          <div class="desc">${s.cable !== '0' ? esc(t('saved.cable', { code: s.cable })) : esc(t('saved.noCable'))}</div>
          <div class="actions">
            <button type="button" class="btn small" data-load-saved="${esc(s.id)}">${esc(t('saved.open'))}</button>
            <button type="button" class="btn small" data-del-saved="${esc(s.id)}">${esc(t('saved.delete'))}</button>
          </div>
        </div>`;
    }).join('');
  }

  function loadSavedBuild(id) {
    const s = saved.find((x) => x.id === id);
    if (!s) return;
    state.conn = s.conn;
    state.line = s.line;
    state.inf = s.inf;
    state.hold = s.hold;
    state.cable = s.cable;
    state.caps = { ...defaultCaps(), ...(s.caps || {}) };
    openGroups = new Set([String(linePieces(state.line) || 1)]);
    switchTab('build', { scroll: false });
    renderCaps();
    commit();
    toast(t('toast.buildOpened'));
  }

  /* ---------------- tabs / theme ---------------- */
  const TABS = ['build', 'guide', 'catalog', 'ref', 'decode', 'saved'];

  function switchTab(name, opts) {
    if (!TABS.includes(name)) name = 'build';
    state.tab = name;
    $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + name));
    if (name === 'guide') renderGuide();
    if (name === 'catalog') renderCatalog();
    if (name === 'ref') renderReference();
    if (name === 'saved') renderSaved();
    saveState();
    try { history.replaceState(null, '', '#' + name); } catch (e) { /* file:// may block */ }
    if (!opts || opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initTheme() {
    let theme = 'light';
    try { theme = localStorage.getItem(LS_THEME) || 'light'; } catch (e) { /* ignore */ }
    document.documentElement.dataset.theme = theme;
    $('#themeBtn').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(LS_THEME, next); } catch (e) { /* ignore */ }
    });
  }

  /* ---------------- boot ---------------- */
  function init() {
    loadLang();
    loadState();
    loadSaved();
    initTheme();
    applyStatic();

    $('#catCount').textContent = String(D.catalog.length);
    $('#srcName').textContent = D.meta.source;
    $('#srcDate').textContent = D.meta.generated;

    renderAll();

    // cable datalist
    const opts = [];
    for (let i = 1; i <= D.cables.count; i++) opts.push('C' + String(i).padStart(3, '0'));
    $('#cableList').innerHTML = opts.map((o) => `<option value="${o}"></option>`).join('');

    // restore filter UI
    $$('#lineFilters .chip').forEach((c) => {
      c.classList.toggle('active', state.lineFilter[c.dataset.filter] === c.dataset.value);
    });
    $('#lineSearch').value = state.lineQuery || '';
    $('#onlyCompatible').checked = !!state.onlyCompatible;
    if (state.inf !== '0') openGroups = new Set([String(infPieces(state.inf))]);

    bindConfigurator();

    // tabs
    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (b) switchTab(b.dataset.tab);
    });
    $('#toRef').addEventListener('click', (e) => {
      e.preventDefault();
      switchTab('ref');
    });

    // language switch (topbar + guide)
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lang]');
      if (!b) return;
      setLang(b.dataset.lang);
    });

    // guide print
    $('#printGuide').addEventListener('click', () => {
      if (state.tab !== 'guide') switchTab('guide');
      setTimeout(() => window.print(), 60);
    });

    // catalog
    $('#catSearch').addEventListener('input', renderCatalog);
    $('#catFilter').addEventListener('change', renderCatalog);
    $('#catalogBody').addEventListener('click', (e) => {
      const b = e.target.closest('[data-load-cat]');
      if (b) loadCatalog(Number(b.dataset.loadCat));
    });

    // decoder
    $('#decodeBtn').addEventListener('click', () => {
      const v = $('#decodeInput').value.trim();
      if (!v) { toast(t('toast.enterCode')); return; }
      renderDecode(v);
    });
    $('#decodeInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('#decodeBtn').click();
    });
    $$('.link-btn[data-example]').forEach((b) => {
      b.addEventListener('click', () => {
        $('#decodeInput').value = b.dataset.example;
        renderDecode(b.dataset.example);
      });
    });

    // saved
    $('#savedList').addEventListener('click', (e) => {
      const load = e.target.closest('[data-load-saved]');
      if (load) { loadSavedBuild(load.dataset.loadSaved); return; }
      const del = e.target.closest('[data-del-saved]');
      if (del) {
        saved = saved.filter((s) => s.id !== del.dataset.delSaved);
        persistSaved();
        renderSaved();
        toast(t('toast.savedDeleted'));
      }
    });
    $('#exportAll').addEventListener('click', () => {
      download('BPT-saved-builds.json', JSON.stringify(saved, null, 2), 'application/json');
      toast(t('toast.allExported'));
    });

    // keyboard: "/" focuses line search
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
        if (state.tab === 'build') {
          e.preventDefault();
          $('#lineSearch').focus();
        }
      }
    });

    // initial tab from hash
    const hash = (location.hash || '').replace('#', '');
    switchTab(TABS.includes(hash) ? hash : 'build');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
