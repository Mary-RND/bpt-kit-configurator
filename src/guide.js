/* ============================================================
   BPT Kit Configurator — bilingual usage guide (RU / EN)
   ============================================================ */
window.BPT_GUIDE = {
  ru: {
    kicker: 'BPT · Инструкция',
    title: 'Как пользоваться конфигуратором',
    lead: 'Конфигуратор собирает код изделия по структуре BPT и проверяет сочетаемость компонентов. Всё работает локально: данные не отправляются в сеть.',
    quickTitle: 'Быстрый старт: пять шагов',
    quick: [
      {
        n: '01',
        title: 'Выберите разъём монитора',
        text: 'Девять вариантов совместимости: A, B, U, E, P, S, M, R, N. Без блока [CONN] код неполный.'
      },
      {
        n: '02',
        title: 'Выберите линию',
        text: '59 кодов: одиночные, двойные и тройные; стандартные и с закрытой системой забора крови. Помогают поиск и фильтры «1/2/3 шт», «Тип 1/2».'
      },
      {
        n: '03',
        title: 'Добавьте инфузионный набор',
        text: '0, 1W, 2W или 3W. Число ходов должно совпадать с числом линий: 1W → 1, 2W → 2, 3W → 3.'
      },
      {
        n: '04',
        title: 'Крепление и кабель',
        text: 'H1/H2 добавляет крепление (Compound kit), C001–C603 — кабель (Full kit). Оба блока необязательны.'
      },
      {
        n: '05',
        title: 'Проверьте и выгрузите',
        text: 'Панель справа показывает класс, состав и замечания. Скопируйте SKU, сохраните сборку или выгрузите спецификацию .txt / JSON.'
      }
    ],
    codeTitle: 'Как устроен код',
    codeLead: 'Код состоит из постоянного префикса BPT и четырёх блоков. Кабель добавляется пятым блоком. Значение 0 означает «компонент не включён».',
    blocks: [
      { tag: 'BPT', name: 'Тип изделия', text: 'Blood Pressure Transducer Kit — набор для инвазивного измерения артериального давления.' },
      { tag: '[CONN]', name: 'Разъём монитора', text: 'A / B / U / E / P / S / M / R / N — совместимость с монитором пациента.' },
      { tag: '[LINE]', name: 'Линия', text: 'Код без префикса LINE-: CL, RL, BL, BCRL… или 0, если линии нет.' },
      { tag: '[INF]', name: 'Инфузионный набор', text: '0 — нет; 1W — один ход; 2W — два; 3W — три.' },
      { tag: '[HOLD]', name: 'Крепление', text: '0 — нет; H1 — тип 1; H2 — тип 2 (IV mount / holder).' },
      { tag: '[CBL]', name: 'Кабель', text: '0 — нет; C001–C603 — тип кабеля по спецификации.' }
    ],
    codeExample: 'BPT-A-CL-1W-0 = Abbott + линия CL + набор 1W + без крепления + без кабеля.',
    codeWithCable: 'С кабелем: BPT-A-CL-1W-0-C001.',
    rulesTitle: 'Классы наборов',
    rulesLead: 'Класс определяется автоматически по выбранным блокам.',
    rulesHead: ['Класс', 'Условие', 'Пример'],
    rules: [
      { cls: 'Basic', cond: 'Только трансдьюсер и крышки: LINE=0, INF=0, HOLD=0', ex: 'BPT-A-0-0-0' },
      { cls: 'Basic extended', cond: 'Добавлена линия, инфузионного набора нет', ex: 'BPT-A-CL-0-0' },
      { cls: 'Standard kit', cond: 'Линия + инфузионный набор', ex: 'BPT-A-CL-1W-0' },
      { cls: 'Compound kit', cond: 'Standard kit + крепление H1/H2', ex: 'BPT-A-CL-1W-H1' },
      { cls: 'Full kit', cond: 'Compound kit + кабель', ex: 'BPT-A-CL-1W-H1-C001' }
    ],
    sectionsTitle: 'Разделы конфигуратора',
    sections: [
      { title: 'Сборка', text: 'Пошаговый выбор компонентов. Панель справа обновляется сразу: класс, SKU, состав, проверки и экспорт.' },
      { title: 'Каталог', text: '74 стандартные позиции из Excel. Кнопка «Загрузить» переносит позицию в сборщик. Значок «!» показывает замечания к исходнику.' },
      { title: 'Справочник', text: 'Структура SKU, разъёмы, крышки, все коды линий, классы наборов и расчёт числа вариантов.' },
      { title: 'Декодер', text: 'Вставьте готовый код из 4 или 5 блоков — конфигуратор разберёт его по блокам и проверит по справочнику.' },
      { title: 'Мои сборки', text: 'Сохранённые конфигурации в браузере. Можно открыть, удалить или выгрузить всё в JSON.' }
    ],
    checksTitle: 'Проверки и подсказки',
    checks: [
      { level: 'err', title: 'Красное — ошибка логики', text: 'Не выбран [CONN], инфузионный набор без линии или крепление без инфузии. Такой код лучше не использовать.' },
      { level: 'warn', title: 'Жёлтое — предупреждение', text: 'Число линий не совпадает с [INF], линия из 2–3 шт без набора или кабель выбран без Compound kit. Проверьте комплектацию.' },
      { level: 'ok', title: 'Зелёное — комбинация в каталоге', text: 'Такое сочетание встречается в стандартном каталоге; показан номер позиции.' },
      { level: 'info', title: 'Синее — вне каталога', text: 'Комбинация отсутствует в каталоге, но допустима по структуре. Требует проверки перед регистрацией.' }
    ],
    notesTitle: 'Важные замечания',
    notes: [
      'Крышки CAP-VM-R/W/B (1–3 шт), CAP-MF (1–9 шт) и стикер STK входят в трансдьюсер и не кодируются в SKU.',
      'Длины трубок (20/30 см удлинитель, 100/120/150 см линия) и количество крышек варьируются в пределах зарегистрированного состава — базовый SKU не меняется (примечание исходника).',
      'В исходном каталоге кабель вынесен в отдельную колонку, а SKU показаны из четырёх блоков. Конфигуратор показывает базовый код и отдельно код с кабелем.',
      'В исходнике есть расхождения: разные итоговые числа вариантов, опечатки в SKU (двойной дефис, пропущенный блок), несовпадения количества. Данные нормализованы, замечания видны в каталоге.',
      'Сохранённые сборки хранятся только в браузере (localStorage). Для переноса используйте JSON или спецификацию .txt.'
    ],
    keysTitle: 'Горячие клавиши',
    keys: [
      { key: '/', text: 'Перейти к поиску линии в разделе «Сборка».' },
      { key: 'Enter', text: 'Разобрать код в декодере.' },
      { key: 'RU / EN', text: 'Переключить язык этой инструкции.' }
    ],
    faqTitle: 'Частые вопросы',
    faq: [
      { q: 'Почему кнопка «Копировать SKU» не срабатывает?', a: 'Пока не выбран разъём [CONN], код неполный. Выберите его на шаге 01.' },
      { q: 'Почему часть линий серая?', a: 'Они не совпадают по числу с выбранным инфузионным набором. Нажмите на линию, чтобы выбрать её, или измените набор.' },
      { q: 'Чем отличаются 59 кодов линий?', a: '21 одиночная, 20 двойных и 18 тройных. Два двойных кода (CL-BSRL2, CL-BSCL2) встречаются только в каталоге, но не в справочнике компонентов.' },
      { q: 'Можно ли собрать код без каталога?', a: 'Да. Каталог — справочник типовых наборов; структура допускает и другие сочетания, если они проходят проверку.' }
    ]
  },

  en: {
    kicker: 'BPT · Guide',
    title: 'How to use the configurator',
    lead: 'The configurator builds a product code using the BPT structure and validates component compatibility. Everything runs locally — no data is sent to the network.',
    quickTitle: 'Quick start: five steps',
    quick: [
      {
        n: '01',
        title: 'Choose the monitor connector',
        text: 'Nine compatibility options: A, B, U, E, P, S, M, R, N. Without the [CONN] block the code is incomplete.'
      },
      {
        n: '02',
        title: 'Choose the line',
        text: '59 codes: single, double and triple; standard and closed blood-collection systems. Use search and the 1/2/3 pcs and Type 1/2 filters.'
      },
      {
        n: '03',
        title: 'Add the infusion set',
        text: '0, 1W, 2W or 3W. The number of ways must match the number of lines: 1W → 1, 2W → 2, 3W → 3.'
      },
      {
        n: '04',
        title: 'Holder and cable',
        text: 'H1/H2 adds an IV holder (Compound kit); C001–C603 adds a cable (Full kit). Both blocks are optional.'
      },
      {
        n: '05',
        title: 'Review and export',
        text: 'The right panel shows the class, composition and warnings. Copy the SKU, save the build or export a .txt / JSON specification.'
      }
    ],
    codeTitle: 'How the code works',
    codeLead: 'The code starts with the fixed BPT prefix and has four blocks. The cable is added as a fifth block. A value of 0 means “component not included”.',
    blocks: [
      { tag: 'BPT', name: 'Product type', text: 'Blood Pressure Transducer Kit — an invasive blood pressure monitoring kit.' },
      { tag: '[CONN]', name: 'Monitor connector', text: 'A / B / U / E / P / S / M / R / N — patient monitor compatibility.' },
      { tag: '[LINE]', name: 'Line', text: 'Code without the LINE- prefix: CL, RL, BL, BCRL… or 0 when no line is included.' },
      { tag: '[INF]', name: 'Infusion set', text: '0 — none; 1W — one-way; 2W — two-way; 3W — three-way.' },
      { tag: '[HOLD]', name: 'Holder', text: '0 — none; H1 — type 1; H2 — type 2 (IV mount / holder).' },
      { tag: '[CBL]', name: 'Cable', text: '0 — none; C001–C603 — cable type per specification.' }
    ],
    codeExample: 'BPT-A-CL-1W-0 = Abbott + CL line + 1W infusion set + no holder + no cable.',
    codeWithCable: 'With cable: BPT-A-CL-1W-0-C001.',
    rulesTitle: 'Kit classes',
    rulesLead: 'The class is determined automatically from the selected blocks.',
    rulesHead: ['Class', 'Condition', 'Example'],
    rules: [
      { cls: 'Basic', cond: 'Transducer and caps only: LINE=0, INF=0, HOLD=0', ex: 'BPT-A-0-0-0' },
      { cls: 'Basic extended', cond: 'A line is added, no infusion set', ex: 'BPT-A-CL-0-0' },
      { cls: 'Standard kit', cond: 'Line + infusion set', ex: 'BPT-A-CL-1W-0' },
      { cls: 'Compound kit', cond: 'Standard kit + H1/H2 holder', ex: 'BPT-A-CL-1W-H1' },
      { cls: 'Full kit', cond: 'Compound kit + cable', ex: 'BPT-A-CL-1W-H1-C001' }
    ],
    sectionsTitle: 'Configurator sections',
    sections: [
      { title: 'Build', text: 'Step-by-step component selection. The right panel updates instantly: class, SKU, composition, checks and export.' },
      { title: 'Catalog', text: '74 standard positions from the Excel file. “Load” opens a position in the builder. The “!” icon shows source issues.' },
      { title: 'Reference', text: 'SKU structure, connectors, caps, all line codes, kit classes and variant counts.' },
      { title: 'Decoder', text: 'Paste an existing 4- or 5-block code — the configurator splits it into blocks and validates it.' },
      { title: 'My builds', text: 'Saved configurations stored in the browser. Open, delete or export them all to JSON.' }
    ],
    checksTitle: 'Checks and hints',
    checks: [
      { level: 'err', title: 'Red — logic error', text: 'No [CONN], infusion set without a line, or holder without an infusion set. Such a code should not be used.' },
      { level: 'warn', title: 'Yellow — warning', text: 'The number of lines does not match [INF], a 2–3 pcs line has no infusion set, or a cable is selected without a Compound kit. Check the configuration.' },
      { level: 'ok', title: 'Green — combination in the catalog', text: 'This combination exists in the standard catalog; the position number is shown.' },
      { level: 'info', title: 'Blue — outside the catalog', text: 'The combination is not in the catalog but is valid by structure. It requires review before registration.' }
    ],
    notesTitle: 'Important notes',
    notes: [
      'Caps CAP-VM-R/W/B (1–3 pcs), CAP-MF (1–9 pcs) and the STK sticker are included with the transducer and are not encoded in the SKU.',
      'Tube lengths (20/30 cm extension, 100/120/150 cm pressure line) and cap quantities vary within the registered composition — the base SKU does not change (source note).',
      'In the source catalog the cable is kept in a separate column and the SKUs have four blocks. The configurator shows the base code and, separately, the code with the cable.',
      'The source file contains inconsistencies: different total variant counts, SKU typos (double dash, missing block) and quantity mismatches. The data is normalized and issues are flagged in the catalog.',
      'Saved builds live only in the browser (localStorage). Use JSON or the .txt specification to transfer them.'
    ],
    keysTitle: 'Keyboard shortcuts',
    keys: [
      { key: '/', text: 'Focus the line search in the Build section.' },
      { key: 'Enter', text: 'Decode the code in the decoder.' },
      { key: 'RU / EN', text: 'Switch the language of this guide.' }
    ],
    faqTitle: 'FAQ',
    faq: [
      { q: 'Why does “Copy SKU” not work?', a: 'The [CONN] connector is not selected yet, so the code is incomplete. Choose it in step 01.' },
      { q: 'Why are some lines greyed out?', a: 'They do not match the selected infusion set by piece count. Click a line to select it anyway, or change the infusion set.' },
      { q: 'What is the difference between the 59 line codes?', a: '21 single, 20 double and 18 triple. Two double codes (CL-BSRL2, CL-BSCL2) appear only in the catalog, not in the component reference.' },
      { q: 'Can I build a code outside the catalog?', a: 'Yes. The catalog is a list of standard kits; the structure allows other combinations as long as they pass validation.' }
    ]
  }
};

/* ============================================================
   Guide renderer — uses the global UI language
   ============================================================ */
window.renderBptGuide = function (lang) {
  var G = window.BPT_GUIDE || {};
  var g = G[lang] || G.ru;
  var el = document.getElementById('guideContent');
  if (!el || !g) return;

  function e(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var quick = (g.quick || []).map(function (s) {
    return '<div class="guide-step"><span class="n">' + e(s.n) + '</span><div><b>' + e(s.title) + '</b><p>' + e(s.text) + '</p></div></div>';
  }).join('');

  var blocks = (g.blocks || []).map(function (b) {
    return '<div class="guide-code-row"><code>' + e(b.tag) + '</code><span><b>' + e(b.name) + '</b> — ' + e(b.text) + '</span></div>';
  }).join('');

  var rules = (g.rules || []).map(function (r) {
    return '<tr><td>' + e(r.cls) + '</td><td>' + e(r.cond) + '</td><td><code>' + e(r.ex) + '</code></td></tr>';
  }).join('');

  var sections = (g.sections || []).map(function (s) {
    return '<div class="guide-card"><b>' + e(s.title) + '</b><p>' + e(s.text) + '</p></div>';
  }).join('');

  var checks = (g.checks || []).map(function (c) {
    return '<li class="' + e(c.level) + '"><b>' + e(c.title) + '</b>' + e(c.text) + '</li>';
  }).join('');

  var notes = (g.notes || []).map(function (n) { return '<li>' + e(n) + '</li>'; }).join('');

  var keys = (g.keys || []).map(function (k) {
    return '<div class="guide-key"><kbd>' + e(k.key) + '</kbd><span>' + e(k.text) + '</span></div>';
  }).join('');

  var faq = (g.faq || []).map(function (f) {
    return '<div class="guide-qa"><b>' + e(f.q) + '</b><p>' + e(f.a) + '</p></div>';
  }).join('');

  var head = g.rulesHead || [];

  el.innerHTML =
    '<header class="guide-hero">' +
      '<div class="guide-kicker">' + e(g.kicker) + '</div>' +
      '<h2>' + e(g.title) + '</h2>' +
      '<p>' + e(g.lead) + '</p>' +
    '</header>' +

    '<section class="guide-block">' +
      '<h3>' + e(g.quickTitle) + '</h3>' +
      '<div class="guide-steps">' + quick + '</div>' +
    '</section>' +

    '<section class="guide-block">' +
      '<h3>' + e(g.codeTitle) + '</h3>' +
      '<p class="guide-lead">' + e(g.codeLead) + '</p>' +
      '<div class="guide-code">' + blocks + '</div>' +
      '<p class="guide-example">' + e(g.codeExample) + '</p>' +
      '<p class="guide-example muted">' + e(g.codeWithCable) + '</p>' +
    '</section>' +

    '<section class="guide-block">' +
      '<h3>' + e(g.rulesTitle) + '</h3>' +
      '<p class="guide-lead">' + e(g.rulesLead) + '</p>' +
      '<div class="table-wrap inner"><table class="data-table small guide-table"><thead><tr>' +
        '<th>' + e(head[0]) + '</th><th>' + e(head[1]) + '</th><th>' + e(head[2]) + '</th>' +
      '</tr></thead><tbody>' + rules + '</tbody></table></div>' +
    '</section>' +

    '<section class="guide-block">' +
      '<h3>' + e(g.sectionsTitle) + '</h3>' +
      '<div class="guide-cards">' + sections + '</div>' +
    '</section>' +

    '<section class="guide-block">' +
      '<h3>' + e(g.checksTitle) + '</h3>' +
      '<ul class="guide-checks">' + checks + '</ul>' +
    '</section>' +

    '<section class="guide-block">' +
      '<h3>' + e(g.notesTitle) + '</h3>' +
      '<ul class="guide-notes">' + notes + '</ul>' +
    '</section>' +

    '<div class="guide-grid">' +
      '<section class="guide-block">' +
        '<h3>' + e(g.keysTitle) + '</h3>' +
        '<div class="guide-keys">' + keys + '</div>' +
      '</section>' +
      '<section class="guide-block">' +
        '<h3>' + e(g.faqTitle) + '</h3>' +
        '<div class="guide-faq">' + faq + '</div>' +
      '</section>' +
    '</div>';
};
