# Contributing

Thanks for helping. The pack stays small and dependency-free, so a few rules:

## How the code is organized

- `demo/index.vi.html` is the source of every renderer, helper and sample-data generator.
  Change charts there.
- `tools/i18n/en.json` maps each Vietnamese text run to English. `tools/build_runtime.py` fails if a
  run is missing and prints the line; add it to `en.json`. Keep apostrophes as `’` so they do not
  break JavaScript strings.
- `tools/build_runtime.py` writes `demo/index.html` (English) and the runtimes in
  `skills/product-charts/assets/`. Do not edit those outputs by hand.
- `tools/api.js` is the public `ProductCharts` API. `tools/extra.css` holds the grid and card styles that
  are not in the gallery.
- `tools/catalog_meta.json` holds the English "use it to show" line and topic skill for each chart.
- `skills/metric-insights/scripts/analyze.py` is the insight analyzer (Python standard library only).
  `tools/gen_insight_fixtures.py` writes the test data with planted problems, the example spec, and the
  `insights` sample in the gallery (with its English text). `skills/metric-insights/SKILL.md` is written by hand.

## Adding a chart

1. Add a renderer and a sample generator in `demo/index.vi.html`, registered with `card(...)`.
2. Give it a friendly name in `ALIASES` (`tools/build_runtime.py`) and a line in `tools/catalog_meta.json`.
3. Add its text to `tools/i18n/en.json`.
4. `npm run build && npm test`.

## Checks

`npm test` renders every chart with its sample and again from plain JSON at 375px and 1280px, then
hovers and clicks every element in both languages. It fails on script errors, empty charts, error
messages in a card or horizontal overflow. Please also look at the gallery at phone and desktop widths.

`tests/test_insights.py` (also part of `npm test`) checks that the analyzer finds every anomaly planted in
`tests/fixtures/insights/`, names the child metric that caused it, and stays quiet on the metrics that were
left alone. If you change the analyzer, keep these passing; if you change the planted data, update
`expected.json` through `tools/gen_insight_fixtures.py`.

## Style

- Original visual design only. Do not copy another product's logos, names, colors, icons or screens.
- Keep the palette accessible: check contrast and color-blind safety when you change colors.
- No runtime dependencies and no network requests.
