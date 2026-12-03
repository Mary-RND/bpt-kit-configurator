#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Сборка автономного двуязычного дашборда из Excel-классификатора BPT.

Читает "BPT Kit Catalog EN - revised at 14th August.xlsx", собирает данные
и встраивает их вместе с i18n, CSS и JS в единый файл index.html (работает офлайн).
"""
import json
import re
from datetime import datetime
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent
XLSX = ROOT / "BPT Kit Catalog EN - revised at 14th August.xlsx"
SRC = ROOT / "src"
OUT = ROOT / "index.html"

INF_CODES = {"0", "1W", "2W", "3W"}
HOLD_CODES = {"0", "H1", "H2"}

CONNECTOR_RU = {
    "A": ("Abbott (Hospira), совместимый разъём", "Совместим с мониторами Abbott/Hospira"),
    "B": ("Разъём Becton Dickinson", "Совместим с мониторами BD"),
    "U": ("Разъём Utah Medical", "Совместим с мониторами Utah Medical"),
    "E": ("Разъём Edwards Lifesciences", "Совместим с мониторами Edwards"),
    "P": ("Разъём PVB", "Совместим с мониторами PVB"),
    "S": ("Медицинский разъём USB-типа", "Совместим с мониторами USB-типа"),
    "M": ("Разъём Medex (Cardinal Health)", "Совместим с мониторами Medex/Cardinal Health"),
    "R": ("Разъём Mindray", "Совместим с мониторами Mindray"),
    "N": ("Разъём B.Braun", "Совместим с мониторами B.Braun"),
}

CAP_RU = {
    "CAP-VM-R": "Вентилируемая колпачковая крышка, красная",
    "CAP-VM-W": "Вентилируемая колпачковая крышка, белая",
    "CAP-VM-B": "Вентилируемая колпачковая крышка, синяя",
    "CAP-MF": "Крышка-заглушка «папа–мама»",
    "STK": "Идентификационная наклейка",
}

HOLDER_RU = {
    "0": "Без крепления (IV mount не включён)",
    "H1": "Крепление для инфузионной стойки, тип 1",
    "H2": "Крепление для инфузионной стойки, тип 2",
}

LEGEND = [
    {
        "key": "Basic",
        "en": "Basic",
        "ru": "Базовый",
        "textEn": "Basic configuration (transducer + caps only)",
        "textRu": "Базовая конфигурация (только трансдьюсер и крышки)",
    },
    {
        "key": "Basic extended",
        "en": "Basic extended",
        "ru": "Базовый расширенный",
        "textEn": "Basic + extension line (pressure line or extension tube)",
        "textRu": "Базовая + линия (линия давления или удлинитель)",
    },
    {
        "key": "Standard kit",
        "en": "Standard kit",
        "ru": "Стандартный набор",
        "textEn": "Basic extended (1/2/3 pcs) + one/two/three-way infusion set",
        "textRu": "Расширенная база (1/2/3 шт) + инфузионный набор на 1/2/3 хода",
    },
    {
        "key": "Compound kit",
        "en": "Compound kit",
        "ru": "Составной набор",
        "textEn": "Standard kit + 1 pc of holder (IV mount)",
        "textRu": "Стандартный набор + 1 крепление (IV mount)",
    },
    {
        "key": "Full Kit",
        "en": "Full kit",
        "ru": "Полный набор",
        "textEn": "Compound kit + 1 pc of extension cable",
        "textRu": "Составной набор + 1 кабель расширения",
    },
]


def cell(ws, row, col):
    v = ws.cell(row=row, column=col).value
    return "" if v is None else str(v).strip()


def clean(text):
    return re.sub(r"\s+", " ", text.replace("\n", " ")).strip()


def line_desc_ru(code):
    parts = []
    for token in code.split("-"):
        m = re.match(r"^(\d+)", token)
        count = int(m.group(1)) if m else 1
        base = token[m.end():] if m else token

        if base.startswith(("BC", "BS")):
            typ = "1" if base.startswith("BC") else "2"
            color = "красная" if base[2:3] == "R" else "прозрачная"
            suffix = base[3:]
            if suffix.startswith("L"):
                suffix = suffix[1:]
            length = {"": 120, "1": 150, "2": 180}.get(suffix, 120)
            name = f"линия с закрытой системой забора крови, тип {typ}, {color}"
        elif base.startswith("CL"):
            length = {"": 100, "1": 120, "2": 150}.get(base[2:], 100)
            name = "стандартная линия давления, прозрачная"
        elif base.startswith("RL"):
            length = {"": 100, "1": 120, "2": 150}.get(base[2:], 100)
            name = "стандартная линия давления, красная"
        elif base.startswith("BL"):
            length = {"": 100, "1": 120, "2": 150}.get(base[2:], 100)
            name = "стандартная линия давления, синяя"
        else:
            name, length = base, None

        if count > 1:
            name = f"{count} × {name}"
        if length:
            name += f" ({length} см)"
        parts.append(name)
    return " + ".join(parts)


def line_meta(code, desc, spec, short):
    tokens = code.split("-")
    pieces = 0
    for t in tokens:
        m = re.match(r"^(\d+)", t)
        pieces += int(m.group(1)) if m else 1

    if any(t.startswith("BC") for t in tokens):
        closed = "type1"
    elif any(t.startswith("BS") for t in tokens):
        closed = "type2"
    else:
        closed = "none"

    def token_color(t):
        t = re.sub(r"^\d+", "", t)
        if t.startswith("CL"):
            return "transparent"
        if t.startswith("RL"):
            return "red"
        if t.startswith("BL"):
            return "blue"
        if t.startswith(("BC", "BS")):
            return "red" if t[2:3] == "R" else "transparent"
        return None

    colors = list(dict.fromkeys(c for c in (token_color(t) for t in tokens) if c)) or ["transparent"]
    lengths = sorted({int(x) for x in re.findall(r"(\d+)\s*cm", spec, re.I)})

    return {
        "code": code,
        "short": short,
        "desc": clean(desc),
        "descRu": line_desc_ru(code),
        "spec": clean(spec),
        "pieces": pieces,
        "closed": closed,
        "colors": colors,
        "lengths": lengths,
        "group": str(pieces),
    }


def parse_sku(raw):
    """Разбирает SKU с учётом дефисов внутри кода линии."""
    tokens = [t for t in raw.strip().split("-") if t != ""]
    if len(tokens) < 3 or tokens[0].upper() != "BPT":
        return None
    conn = tokens[1]
    rest = tokens[2:]
    if len(rest) >= 2 and rest[-2] in INF_CODES:
        inf = rest[-2]
        hold = rest[-1] if rest[-1] in HOLD_CODES else "0"
        line_parts = rest[:-2] if rest[-1] in HOLD_CODES else rest[:-1]
    elif rest and rest[-1] in INF_CODES:
        inf = rest[-1]
        hold = "0"
        line_parts = rest[:-1]
    else:
        inf = "0"
        hold = "0"
        line_parts = rest
    line = "-".join(line_parts) if line_parts else "0"
    if line == "":
        line = "0"
    norm = f"BPT-{conn}-{line}-{inf}-{hold}"
    return {"conn": conn, "line": line, "inf": inf, "hold": hold, "normalized": norm}


def main():
    if not XLSX.exists():
        raise SystemExit(f"Не найден исходный файл: {XLSX}")

    wb = openpyxl.load_workbook(XLSX, data_only=True)

    # ---------- Component Reference ----------
    ws = wb["Component Reference"]

    connectors = []
    for r in range(3, 12):
        code = cell(ws, r, 1)
        if not code:
            continue
        desc = clean(cell(ws, r, 3))
        note = clean(cell(ws, r, 4))
        desc_ru, note_ru = CONNECTOR_RU.get(code, (desc, note))
        connectors.append({
            "code": code,
            "brand": clean(cell(ws, r, 2)),
            "desc": desc,
            "descRu": desc_ru,
            "note": note,
            "noteRu": note_ru,
        })

    caps = []
    for r in range(15, 20):
        code = cell(ws, r, 1)
        if not code:
            continue
        caps.append({
            "code": code,
            "desc": clean(cell(ws, r, 2)),
            "descRu": CAP_RU.get(code, clean(cell(ws, r, 2))),
            "qty": clean(cell(ws, r, 3)),
            "type": clean(cell(ws, r, 4)),
        })

    infusions = [
        {"code": "0", "nameEn": "No infusion set", "nameRu": "Без инфузионного набора",
         "descEn": "Component not included", "descRu": "Компонент не включён", "pieces": 0},
        {"code": "1W", "nameEn": "Infusion set, one-way", "nameRu": "Инфузионный набор, 1 ход",
         "descEn": "Infusion set, one-way · 1 pc", "descRu": "Инфузионный набор, 1 ход · 1 шт", "pieces": 1},
        {"code": "2W", "nameEn": "Infusion set, two-way", "nameRu": "Инфузионный набор, 2 хода",
         "descEn": "Infusion set, two-way · 1 pc", "descRu": "Инфузионный набор, 2 хода · 1 шт", "pieces": 2},
        {"code": "3W", "nameEn": "Infusion set, three-way", "nameRu": "Инфузионный набор, 3 хода",
         "descEn": "Infusion set, three-way · 1 pc", "descRu": "Инфузионный набор, 3 хода · 1 шт", "pieces": 3},
    ]

    lines = []
    for r in range(25, 82):
        code = cell(ws, r, 1)
        if not code.startswith("LINE-"):
            continue
        lines.append(line_meta(
            code.replace("LINE-", "", 1),
            cell(ws, r, 2),
            cell(ws, r, 3),
            cell(ws, r, 5),
        ))

    holders = [{"code": "0", "item": "—", "descEn": "No holder (IV mount not included)",
                "descRu": HOLDER_RU["0"], "qty": ""}]
    for r in (153, 154):
        code = cell(ws, r, 1)
        if not code:
            continue
        sku = re.search(r"SKU code:\s*(\S+)", cell(ws, r, 4))
        hcode = sku.group(1) if sku else code.replace("HLD-", "H")
        desc = clean(cell(ws, r, 2))
        holders.append({
            "code": hcode,
            "item": code,
            "descEn": desc,
            "descRu": HOLDER_RU.get(hcode, desc),
            "qty": clean(cell(ws, r, 3)),
        })

    cable_row = 155
    cable_note = cell(ws, cable_row, 2)
    m = re.search(r"(\d+)\s*types", cable_note)
    cable_count = int(m.group(1)) if m else 603
    cables = {
        "count": cable_count,
        "prefix": "C",
        "digits": 3,
        "desc": clean(cable_note),
        "descRu": f"Кабель расширения ({cable_count} типа)",
        "first": "C001",
        "last": f"C{cable_count:03d}",
    }

    # ---------- SKU Structure ----------
    ws2 = wb["SKU Structure"]
    structure = {
        "format": clean(cell(ws2, 2, 1)).replace("SKU Format:", "").strip(),
        "intro": clean(cell(ws2, 3, 1)),
        "introRu": "BPT = Blood Pressure Transducer Kit. Каждый блок кодирует параметр изделия по конструкторской документации. «0» = компонент не включён.",
        "note": clean(cell(ws2, 13, 1)),
        "noteRu": "SKU формируется производителем в соответствии с конструкторской документацией (КД) и спецификацией компонентов. Каждый блок SKU соответствует параметру изделия, определённому в КД. Изменение количества крышек (1–3 или 1–9 шт) и длины трубок (20/30 см удлинитель, 100/120/150 см линия давления) выполняется в пределах зарегистрированного состава изделия без изменения базового SKU.",
        "blocks": [],
    }
    block_ru = {
        "1": ("Тип разъёма монитора пациента", "A / B / U / E / P / S / M / R / N"),
        "2": ("Линия (стандартная или с закрытой системой забора крови, разные длины и цвета)",
              "CL (прозрачная) / RL (красная) / BL (синяя) / 0 (нет) / 2M (синяя и красная, 2 линии) / 3M (синяя, красная и прозрачная, 3 линии)"),
        "3": ("Инфузионный набор", "1W (один ход) / 2W (два) / 3W (три) / 0 (нет)"),
        "4": ("Крепление IV-магистрали", "H1 (тип 1) / H2 (тип 2) / 0 (нет)"),
        "5": ("Кабель расширения", "C001–C603 (по спецификации кабеля) / 0 (нет)"),
    }
    for r in range(5, 10):
        pos = cell(ws2, r, 1)
        pr = block_ru.get(pos, (clean(cell(ws2, r, 3)), clean(cell(ws2, r, 4))))
        structure["blocks"].append({
            "position": pos,
            "block": cell(ws2, r, 2),
            "parameter": clean(cell(ws2, r, 3)),
            "parameterRu": pr[0],
            "values": clean(cell(ws2, r, 4)),
            "valuesRu": pr[1],
            "variants": cell(ws2, r, 5),
            "example": cell(ws2, r, 6),
        })
    structure["source_total_with_cable"] = cell(ws2, 10, 4)
    structure["source_total_without_cable"] = cell(ws2, 11, 4)

    # ---------- Kit Catalog ----------
    ws3 = wb["Kit Catalog"]
    raw_rows = []
    for r in list(range(4, 75)) + list(range(79, 82)):
        raw = cell(ws3, r, 2)
        if not raw.startswith("BPT"):
            continue
        parsed = parse_sku(raw)
        if parsed:
            raw_rows.append((r, raw, parsed))

    # Коды линий, которые встречаются только в каталоге: синтезируем из компонентов
    line_by_code = {l["code"]: l for l in lines}
    missing = sorted({p["line"] for _, _, p in raw_rows
                      if p["line"] != "0" and p["line"] not in line_by_code})
    for code in missing:
        parts = code.split("-")
        comps = [line_by_code.get(x) for x in parts]
        if all(comps):
            synth = line_meta(
                code,
                " + ".join("LINE-" + x for x in parts),
                " | ".join(c["spec"] for c in comps),
                "—",
            )
            synth["catalogOnly"] = True
            lines.append(synth)
            line_by_code[code] = synth
    lines.sort(key=lambda l: (l["pieces"], l.get("catalogOnly", False), l["short"]))

    catalog = []
    for r, raw, parsed in raw_rows:
        line = parsed["line"]
        lm = line_by_code.get(line)
        qty = cell(ws3, r, 5)
        issues = []
        if raw != parsed["normalized"]:
            issues.append({"code": "normalized"})
        if line != "0" and not lm:
            issues.append({"code": "line_missing", "line": line})
        if lm and qty.isdigit() and int(qty) != lm["pieces"]:
            issues.append({"code": "qty_mismatch", "qty": qty, "pieces": lm["pieces"]})
        if lm and parsed["inf"] != "0":
            inf_p = {"1W": 1, "2W": 2, "3W": 3}.get(parsed["inf"], 0)
            if inf_p != lm["pieces"]:
                issues.append({"code": "inf_mismatch", "pieces": lm["pieces"], "inf": parsed["inf"]})
        if parsed["hold"] != "0" and parsed["inf"] == "0":
            issues.append({"code": "hold_without_inf"})
        name = clean(cell(ws3, r, 3))
        if "two way" in name.lower() and parsed["inf"] == "3W":
            issues.append({"code": "name_two_way"})

        catalog.append({
            "n": cell(ws3, r, 1),
            "raw": raw,
            "sku": parsed["normalized"],
            "name": name,
            "type": clean(cell(ws3, r, 4)),
            "qty": qty,
            "stdLine": cell(ws3, r, 6),
            "closedLine": cell(ws3, r, 7),
            "inf": cell(ws3, r, 8),
            "hold": cell(ws3, r, 9),
            "cable": cell(ws3, r, 10),
            "note": clean(cell(ws3, r, 11)),
            "clinical": clean(cell(ws3, r, 12)),
            "conn": parsed["conn"],
            "line": line,
            "infCode": parsed["inf"],
            "holdCode": parsed["hold"],
            "pieces": lm["pieces"] if lm else None,
            "issues": issues,
        })

    source_counts = {
        "catalog_total": clean(cell(ws3, 82, 1)),
        "catalog_formula": clean(cell(ws3, 82, 6)),
    }

    data = {
        "meta": {
            "source": XLSX.name,
            "generated": datetime.now().strftime("%d.%m.%Y %H:%M"),
            "format": structure["format"],
        },
        "connectors": connectors,
        "caps": caps,
        "infusions": infusions,
        "lines": lines,
        "holders": holders,
        "cables": cables,
        "structure": structure,
        "catalog": catalog,
        "sourceCounts": source_counts,
        "legend": LEGEND,
    }

    (ROOT / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")

    # ---------- Build single-file HTML ----------
    template = (SRC / "index.template.html").read_text(encoding="utf-8")
    css = (SRC / "styles.css").read_text(encoding="utf-8")
    i18n = (SRC / "i18n.js").read_text(encoding="utf-8")
    guide = (SRC / "guide.js").read_text(encoding="utf-8")
    js = (SRC / "app.js").read_text(encoding="utf-8")
    data_js = json.dumps(data, ensure_ascii=False, separators=(",", ":"))

    html = (template
            .replace("/*__CSS__*/", css)
            .replace("/*__DATA__*/", data_js)
            .replace("/*__I18N__*/", i18n)
            .replace("/*__GUIDE__*/", guide)
            .replace("/*__JS__*/", js))
    OUT.write_text(html, encoding="utf-8")

    print(f"OK  connectors={len(connectors)} lines={len(lines)} catalog={len(catalog)}")
    print(f"OUT {OUT}  ({OUT.stat().st_size/1024:.0f} KB)")


if __name__ == "__main__":
    main()
