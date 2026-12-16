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
- `skills/scheduled-dashboard/` is the auto-updating dashboard: `scripts/init.py` writes the starter files,
  `scripts/refresh.py` is the build step, `templates/` holds the workflows, data step and starter specs.
  `examples/scheduled-dashboard/` and `.github/workflows/examples-scheduled-dashboard.yml` must stay equal to
  what `init.py --dir examples/scheduled-dashboard --tz UTC` writes (`tests/test_scheduled.py` checks it):
  after changing a template, run that command with `--force`.

- `spec/` is the open spec (Product chart spec 1.0). `tools/schema/gen_schema.py` writes the schema
  (`spec/v1/product-chart-spec.schema.json`, copied to `skills/product-charts/references/spec.schema.json`),
  the field list `spec/v1/charts.md`, and a compact copy inside the runtimes for `ProductCharts.validate`.
  Enums and hand-made rules live at the top of that script. `tools/schema/required.json` says which data
  fields each chart cannot draw without; `npm run probe` (`tools/schema/probe_required.mjs`) regenerates it.

## Adding a chart

1. Add a renderer and a sample generator in `demo/index.vi.html`, registered with `card(...)`.
2. Give it a friendly name in `ALIASES` (`tools/build_runtime.py`) and a line in `tools/catalog_meta.json`.
3. Add its text to `tools/i18n/en.json`.
4. `npm run build`, then `npm run probe` and `npm run build` again so the schema knows the new chart's
   required fields, then `npm test`.
5. A new chart is a minor spec change (1.x): add it to the Changes list in `spec/README.md`.

## Changing the spec

A minor version (1.1, 1.2…) may only add charts, optional fields or allowed values. Removing or renaming a
field, making one required or narrowing a type needs 2.0 in `spec/v2/`. `npm test` fails when the
generated schema files are out of date.

## Checks

`npm test` renders every chart with its sample and again from plain JSON at 375px and 1280px, then
hovers and clicks every element in both languages. It fails on script errors, empty charts, error
messages in a card or horizontal overflow. Please also look at the gallery at phone and desktop widths.

`tests/test_insights.py` (also part of `npm test`) checks that the analyzer finds every anomaly planted in
`tests/fixtures/insights/`, names the child metric that caused it, and stays quiet on the metrics that were
left alone. If you change the analyzer, keep these passing; if you change the planted data, update
`expected.json` through `tools/gen_insight_fixtures.py`.

`tests/test_spec.py` checks the schema, that every sample and example is valid, and that each broken spec
in `tests/fixtures/spec/invalid/` is rejected with the message in its `x-expect` field. With the
`jsonschema` package installed (CI installs it), the same checks run through it too. The browser check in
`tests/smoke.mjs` makes sure `ProductCharts.validate` agrees.

`tests/test_scheduled.py` writes the scheduled-dashboard starter files into a temporary folder, runs the data
step and the build step, and checks the stale-data stop, the weekly summary and the workflow files (parsed
with PyYAML when it is installed).

GitHub Actions (`.github/workflows/ci.yml`) runs all of this on every push and pull request.
`.github/workflows/examples-scheduled-dashboard.yml` builds `examples/scheduled-dashboard` on each push to it and
on the Run workflow button (made with `--no-schedule`, since its data is sample data), the same way a user's repository does, and publishes it when GitHub Pages is turned on for this repository.

## Style

- Original visual design only. Do not copy another product's logos, names, colors, icons or screens.
- Keep the palette accessible: check contrast and color-blind safety when you change colors.
- No runtime dependencies and no network requests.
