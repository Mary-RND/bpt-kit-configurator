# BPT Kit Configurator

Офлайн-конфигуратор артикулов наборов для инвазивного измерения артериального давления
(BPT — Blood Pressure Transducer Kit). Собирает код по структуре классификатора,
проверяет сочетаемость компонентов и показывает стандартные позиции из каталога.

**Демо:** https://mary-rnd.github.io/bpt-kit-configurator/

Готовый файл — `index.html`. Он полностью автономен: данные, стили, скрипты,
переводы и инструкция встроены внутрь. Интернет не нужен.

---

## Русский

### Быстрый запуск

1. Откройте `index.html` двойным щелчком (Chrome, Edge, Firefox).
2. Выберите разъём, линию, инфузионный набор, крепление и кабель.
3. Проверьте класс, состав и замечания в правой панели.
4. Скопируйте SKU, сохраните сборку или выгрузите спецификацию.

Ничего устанавливать не нужно. Файл работает и с диска, и с флешки.

### Разделы

- **Сборка** — шесть шагов: `[CONN]`, `[LINE]`, `[INF]`, `[HOLD]`, `[CBL]`, крышки.
  Поиск и фильтры по линиям, живой пересчёт класса и проверки.
- **Инструкция** — краткое руководство по работе с конфигуратором (RU / EN).
- **Каталог** — 74 стандартные позиции из листа `Kit Catalog`.
  Кнопка «Загрузить» переносит позицию в сборщик. Значок `!` показывает
  замечания к исходному файлу.
- **Справочник** — структура SKU, разъёмы, крышки, все коды линий,
  классы наборов и расчёт числа вариантов.
- **Декодер** — разбирает готовый код из 4 или 5 блоков и проверяет его.
- **Мои сборки** — сохранённые конфигурации в `localStorage` браузера.

Дополнительно: тёмная тема, печать, экспорт `.txt` и JSON.

### Язык интерфейса

Переключатель **RU / EN** находится в правом верхнем углу (и в инструкции).
Он меняет весь интерфейс: шаги, подсказки, проверки, каталог, справочник,
декодер, сохранённые сборки, экспорт и инструкцию. Выбор запоминается
в `localStorage` под ключом `bpt.v1.lang`.

Технические описания компонентов из исходного Excel остаются на английском —
это официальные спецификации. Навигация, пояснения и служебные тексты
локализованы полностью.

### Структура кода

```
BPT - [CONN] - [LINE] - [INF] - [HOLD]        базовая форма, 4 блока
BPT - [CONN] - [LINE] - [INF] - [HOLD] - [CBL]  с кабелем, 5 блоков
```

- `[CONN]` — `A B U E P S M R N`
- `[LINE]` — код линии без префикса `LINE-` (`CL`, `RL`, `3CL`, `CL-BL-RL` …) или `0`
- `[INF]` — `0`, `1W`, `2W`, `3W`
- `[HOLD]` — `0`, `H1`, `H2`
- `[CBL]` — `0` или `C001` … `C603`

`0` означает «компонент не включён». Крышки и наклейка входят в трансдьюсер
и не кодируются в SKU.

Классы определяются автоматически:

| Класс | Условие |
|---|---|
| Basic | только трансдьюсер и крышки |
| Basic extended | добавлена линия, инфузии нет |
| Standard kit | линия + инфузионный набор |
| Compound kit | Standard kit + крепление H1/H2 |
| Full kit | Compound kit + кабель |

### Пересборка из Excel

Исходник `BPT Kit Catalog EN - revised at 14th August.xlsx` не изменяется.
`build.py` только читает его и заново собирает `index.html`.

```bash
python -m pip install openpyxl
python build.py
```

Будут обновлены `index.html` и `data.json`.

### Файлы проекта

| Файл | Назначение |
|---|---|
| `index.html` | готовое автономное приложение (генерируется) |
| `build.py` | извлечение данных из Excel и сборка HTML |
| `data.json` | снимок извлечённых данных (для проверки) |
| `src/index.template.html` | HTML-каркас и разметка разделов |
| `src/styles.css` | оформление, тёмная тема, адаптивность, печать |
| `src/i18n.js` | словарь интерфейса RU / EN |
| `src/guide.js` | текст инструкции RU / EN и её рендер |
| `src/app.js` | логика сборщика, каталога, декодера и экспорта |
| `BPT Kit Catalog EN - revised at 14th August.xlsx` | исходный классификатор (не изменять) |

### Особенности исходных данных

В Excel есть расхождения, которые сохранены и помечены, а не скрыты:

- разные итоговые числа вариантов на листах `SKU Structure` и `Kit Catalog`;
- опечатки в SKU (двойной дефис, пропущенный блок `[HOLD]`);
- несовпадения количества штук и названия «two way» при коде `3W`;
- два кода линий (`CL-BSRL2`, `CL-BSCL2`) есть только в каталоге —
  они синтезированы из компонентов и помечены как «каталог».

### Приватность

Всё выполняется локально в браузере. Данные никуда не отправляются.
Сохранённые сборки лежат только в `localStorage` этого браузера.
Для переноса используйте JSON или спецификацию `.txt`.

---

## English

### Quick start

1. Open `index.html` in Chrome, Edge or Firefox.
2. Pick the connector, line, infusion set, holder and cable.
3. Review the class, composition and validation messages in the right panel.
4. Copy the SKU, save the build or export a specification.

**Live demo:** https://mary-rnd.github.io/bpt-kit-configurator/

No installation, no network access. The file is fully self-contained.

### Sections

- **Build** — six steps: `[CONN]`, `[LINE]`, `[INF]`, `[HOLD]`, `[CBL]`, caps.
  Line search and filters, live class and validation updates.
- **Guide** — bilingual usage guide (RU / EN).
- **Catalog** — 74 standard positions from the `Kit Catalog` sheet.
  “Load” opens a position in the builder; `!` marks source-file issues.
- **Reference** — SKU structure, connectors, caps, all line codes,
  kit classes and variant counts.
- **Decoder** — splits a 4- or 5-block code and validates it.
- **My builds** — configurations saved in browser `localStorage`.

Extras: dark theme, print, `.txt` and JSON export.

### Interface language

The **RU / EN** switch is in the top-right corner (and in the guide).
It changes the entire interface: steps, hints, validation, catalog, reference,
decoder, saved builds, export and the guide. The choice is stored in
`localStorage` under `bpt.v1.lang`.

Official component specifications taken from the source Excel stay in English.
Navigation, explanations and service text are fully localized.

### Code structure

```
BPT - [CONN] - [LINE] - [INF] - [HOLD]          base form, 4 blocks
BPT - [CONN] - [LINE] - [INF] - [HOLD] - [CBL]  with cable, 5 blocks
```

- `[CONN]` — `A B U E P S M R N`
- `[LINE]` — line code without the `LINE-` prefix (`CL`, `RL`, `3CL`, `CL-BL-RL` …) or `0`
- `[INF]` — `0`, `1W`, `2W`, `3W`
- `[HOLD]` — `0`, `H1`, `H2`
- `[CBL]` — `0` or `C001` … `C603`

`0` means “component not included”. Caps and the sticker are part of the
transducer and are not encoded in the SKU.

Classes are detected automatically:

| Class | Condition |
|---|---|
| Basic | transducer and caps only |
| Basic extended | a line is added, no infusion set |
| Standard kit | line + infusion set |
| Compound kit | Standard kit + H1/H2 holder |
| Full kit | Compound kit + cable |

### Rebuilding from Excel

The source file `BPT Kit Catalog EN - revised at 14th August.xlsx` is never modified.
`build.py` only reads it and regenerates `index.html`.

```bash
python -m pip install openpyxl
python build.py
```

This updates `index.html` and `data.json`.

### Project files

| File | Purpose |
|---|---|
| `index.html` | ready-to-use standalone app (generated) |
| `build.py` | extract Excel data and assemble the HTML |
| `data.json` | snapshot of the extracted data (for inspection) |
| `src/index.template.html` | HTML shell and section markup |
| `src/styles.css` | styling, dark theme, responsive and print rules |
| `src/i18n.js` | RU / EN interface dictionary |
| `src/guide.js` | RU / EN guide content and renderer |
| `src/app.js` | builder, catalog, decoder and export logic |
| `BPT Kit Catalog EN - revised at 14th August.xlsx` | source classifier (do not edit) |

### Source data notes

Inconsistencies in the Excel file are preserved and flagged, not hidden:

- different total variant counts on `SKU Structure` and `Kit Catalog`;
- SKU typos (double dash, missing `[HOLD]` block);
- piece-count mismatches and a “two way” name on a `3W` code;
- two line codes (`CL-BSRL2`, `CL-BSCL2`) exist only in the catalog —
  they are synthesized from components and tagged “catalog”.

### Privacy

Everything runs locally in the browser. No data is sent anywhere.
Saved builds live only in this browser’s `localStorage`.
Use JSON or the `.txt` specification to move them between machines.
