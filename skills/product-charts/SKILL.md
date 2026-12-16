---
name: product-charts
description: Draw clean, product-analytics charts and dashboards (KPI cards, trends, funnels, MECE funnels, cohort retention, flows, KPI and metric trees, distributions, goals, A/B tests, anomalies, forecasts and more) as a single self-contained HTML file or as React components. Use whenever a PM or analyst asks to chart, visualize or build a dashboard from product metrics, event data, a CSV, a SQL result or numbers in the conversation.
---

# product-charts

54 ready-made product-analytics charts. You never write chart code: you pick a chart,
shape the data like its sample, and mount it. The runtime draws SVG with no dependencies,
handles tooltips, responsive layout (phone, tablet, desktop), light and dark mode, and a
color-blind-safe palette.

Files in this skill:

- `references/chart-catalog.md`: every chart, what it shows, link to its data sample. Read it first.
- `references/samples/<chart>.json`: the exact data shape for each chart. Copy, keep keys, replace values.
- `references/chart-index.json`: the same list, machine-readable.
- `references/style-guide.md`: how to choose a chart and lay out a dashboard. Follow it.
- `references/html-target.md` and `references/react-target.md`: output details.
- `scripts/build_html.py`: spec JSON to one HTML file (Python 3 standard library only).
- `references/spec.schema.json` and `scripts/validate_spec.py`: the open spec format (Product chart spec 1.0)
  as JSON Schema, and a checker that lists every problem in a spec.
- `assets/product-charts.js`, `assets/product-charts.vi.js` (Vietnamese labels), `assets/product-charts.css`: the runtime.
- `assets/react/ProductChart.tsx`: React wrapper. `assets/product-charts.d.ts`: TypeScript types.

To explain why a metric moved (unusual days, big changes, the child metric behind them), use the
`metric-insights` skill next to this one: it reads the same spec and adds an `insights` chart.

To make the dashboard refresh itself every day on the user's own GitHub Actions and publish it on
GitHub Pages or Cloudflare Pages, use the `scheduled-dashboard` skill.

## Workflow

1. **Find the question.** Write down, in one line each, the questions the user wants answered
   ("Where do new users drop?", "Is retention improving?"). Every chart answers one question.
2. **Pick charts** from `references/chart-catalog.md` using `references/style-guide.md`.
   Prefer the simplest chart that answers the question. A dashboard is usually 4 to 10 charts.
3. **Shape the data.** Open `references/samples/<chart>.json` for each chart and produce the same
   structure from the user's data. Rules:
   - Keep key names exactly. Dates are `"YYYY-MM-DD"` strings.
   - Numbers are raw numbers, not formatted strings, unless the sample uses a string (for example `display`).
   - Add `"previous"` (or `"prev"`) values only when you really have the previous period. When they are
     missing the chart hides the comparison by itself. Never invent previous values.
   - `ci` (color index 0 to 7) is optional; it is assigned in order when missing.
   - Never make up numbers. If data for a chart is missing, leave that chart out or ask.
4. **Build the output.**
   - Single HTML (default when the user did not ask for React): write a spec and run
     `python3 scripts/build_html.py spec.json dashboard.html`. It checks the spec first and lists
     problems such as a missing required field or a misspelled chart name; fix them and run again.
     See `references/html-target.md`.
   - React: copy `assets/` into the app and use `<ProductChartGrid>` and `<ProductChart>`. See `references/react-target.md`.
5. **Check before you hand it over.** Open the HTML (or the app) in a browser if you can, at a phone
   width (375px) and a desktop width (1280px). Look for empty cards, "Could not draw this chart"
   messages and text that overlaps. Fix the data, not the runtime.

## Spec for build_html.py

The spec is the open Product chart spec 1.0 (`references/spec.schema.json`). Other tools can read
and write the same file, so keep to the schema: unknown fields are errors, except your own fields
that start with `x-`. `python3 scripts/validate_spec.py spec.json` checks a spec without building.

```json
{
  "$schema": "https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/spec/v1/product-chart-spec.schema.json",
  "specVersion": "1.0",
  "title": "Weekly product review",
  "subtitle": "Dec 8 to Dec 14, 2026",
  "lang": "en",
  "theme": "auto",
  "charts": [
    {"chart": "kpi-card", "span": 3, "title": "Daily active users", "data": {"label": "Avg per day", "display": "9.4K", "cur": 263000, "prev": 241000, "spark": [9202, 9932, 10403]}},
    {"chart": "line", "span": 8, "title": "DAU by platform", "question": "Is growth coming from every platform?", "data_file": "dau.json"},
    {"chart": "funnel", "span": 12, "title": "Signup to paid", "data": {"steps": [{"name": "Sign up", "count": 6120, "time": ""}, {"name": "Paid", "count": 402, "time": "2.1 days"}]}}
  ]
}
```

`span` is 3, 4, 5, 6, 7, 8 or 12 of a 12-column grid (tablet: 2 columns, phone: 1).
`lang: "vi"` switches labels, numbers and dates to Vietnamese. `note` replaces the footnote
(`false` hides it). `compare` forces the previous-period overlay on or off.

## Style rules (short version)

- Title says what is measured; `question` says what the chart answers. Keep both short.
- One idea per chart. Split rather than cram: at most 8 series or segments; group the rest as "Other".
- Order a dashboard top to bottom: headline KPIs, trends, then funnels, retention and detail.
- Do not restyle the runtime with custom colors or fonts. The palette is tuned for contrast,
  color-blind safety and dark mode.
- Use the original look of this pack. Do not copy another product's branding, logos or screens.

## Known limits (v0.1)

- `kpi-tree` lays out the 7-node, 3-level tree of its sample. For other trees use `metric-tree`.
- The gallery's interactive query bar (event, filter, breakdown, date picker) is not part of the
  runtime yet; charts take finished numbers.
- Labels ship in English (`product-charts.js`) and Vietnamese (`product-charts.vi.js`).
