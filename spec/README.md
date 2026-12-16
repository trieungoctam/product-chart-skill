# Product chart spec 1.0

**English** | [Tiếng Việt](README.vi.md)

An open, versioned JSON format for product-analytics dashboards: page settings plus a list of
charts, each with its data. An agent or a tool writes one file; anything that reads the format
draws the same dashboard. product-chart-skill reads it to build a single HTML file or React
components, and the `metric-insights` skill reads and writes it.

- Schema (JSON Schema 2020-12): [`v1/product-chart-spec.schema.json`](v1/product-chart-spec.schema.json)
- Schema URL: `https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/spec/v1/product-chart-spec.schema.json`
- Data fields of every chart: [`v1/charts.md`](v1/charts.md)
- License: MIT, like the rest of the repo. Anyone may implement it.

## A minimal file

```json
{
  "$schema": "https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/spec/v1/product-chart-spec.schema.json",
  "specVersion": "1.0",
  "title": "Weekly product review",
  "lang": "en",
  "charts": [
    {"chart": "funnel", "span": 12, "title": "Sign up to purchase",
     "data": {"steps": [{"name": "Sign up", "count": 6120}, {"name": "Purchase", "count": 402}]}}
  ]
}
```

Full examples: [`examples/weekly-review/spec.json`](../examples/weekly-review/spec.json) and
[`examples/metric-insights/spec.json`](../examples/metric-insights/spec.json).

## The page

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `charts` | list of charts | yes | Charts in reading order on a 12-column grid. At least one. |
| `specVersion` | string | no | The spec version the file follows, `"1.0"`. Writers should set it. |
| `$schema` | string | no | The schema URL above. Editors that read it can complete and check the file. |
| `title` | string | no | Page heading. |
| `subtitle` | string | no | Line under the heading. |
| `lang` | `"en"` or `"vi"` | no | Labels, number and date format. Default `"en"`. |
| `theme` | `"auto"`, `"light"`, `"dark"` | no | Default `"auto"` (follows the reader's system). |
| `x-…` | anything | no | Your own fields. Readers ignore them. |

Any other field is an error, so typos like `"chart"` for `"charts"` are caught.

## A chart

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `chart` | one of 54 names | yes | See [`v1/charts.md`](v1/charts.md). |
| `data` | depends on `chart` | no | The data. Leave out to draw the built-in sample (handy for drafts). |
| `data_file` | string | no | A JSON file with the data, relative to the spec file. Use instead of `data`, not with it. |
| `span` | 3, 4, 5, 6, 7, 8 or 12 | no | Grid columns. Default 6. Tablets fold to 2 columns, phones to 1. |
| `title` | string | no | Card title: what is measured. |
| `question` | string | no | One line: the question the chart answers. |
| `height` | number ≥ 80 | no | Plot height in px, for charts that have one. |
| `compare` | boolean | no | Force the previous-period overlay on or off. Default: on when the data has `previous` or `prev`. |
| `note` | string or `false` | no | Footnote under the chart; `false` hides it. |
| `x-…` | anything | no | Your own fields, for example the query that produced the data. |

## Data

Each chart takes one JSON value. [`v1/charts.md`](v1/charts.md) lists the fields of every chart and
which ones are required; `skills/product-charts/references/samples/<chart>.json` is a full example.

- Required fields are the ones the chart cannot draw without. They were found by removing each field
  from the sample and drawing the chart (`tools/schema/probe_required.mjs`).
- Numbers are JSON numbers, never formatted strings (`"display"` on `kpi-card` is the one text value
  meant for showing). Version 1 does not accept `null` inside number lists: leave the point out.
- Dates are `"YYYY-MM-DD"` strings.
- `previous` / `prev` values are optional everywhere. Leave them out when you do not have them.
- `ci` (color index 0 to 7) is optional.
- Extra fields inside data are allowed and ignored, so a tool can keep its own ids next to the numbers.

## Checking a file

- Command line, Python 3 only: `python3 skills/product-charts/scripts/validate_spec.py spec.json`
  (exit code 1 and a list of problems, with "did you mean" hints for typos). Data in `data_file` is checked too.
- `build_html.py` runs the same check and writes nothing when the spec is wrong.
- In the browser and React: `ProductCharts.validate("funnel", data)` returns a list of problems.
  `mount()` and `update()` log a warning when data does not match (turn off with `validate: false`).
- Any JSON Schema 2020-12 validator. The repo's tests run the schema through Python `jsonschema`
  in CI, so the schema is not tied to our own checker.

## Versions

The version is `MAJOR.MINOR`. The schema for every 1.x version lives at `spec/v1/`.

- A minor version (1.1, 1.2…) only adds: new charts, new optional fields, new allowed values.
  A file that is valid under 1.0 stays valid under every 1.x.
- Anything that could break a valid file (removing or renaming a field, making a field required,
  narrowing a type) needs version 2.0, published at `spec/v2/` next to v1.
- Writers set `specVersion`. Readers that meet a newer minor version should still draw the charts they know.
- `x-` fields are never used by the spec itself, so they are safe for extensions.

Proposals for changes: open an issue or pull request that edits `tools/schema/gen_schema.py`, and
run `npm run build` so the schema, `charts.md` and the runtimes are regenerated together.

## Changes

- **1.0** (December 2026): first published version. 54 charts, including `insights` (findings
  from the `metric-insights` skill).
