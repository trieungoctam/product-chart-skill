---
name: breakdown-table
description: "Show metrics as tables: segment breakdown with previous value and change, region table with inline bars, and a metric watch list with sparklines. Use when exact numbers matter more than shape."
---

# breakdown-table

This topic skill uses the shared chart runtime in `../pm-charts`. Read `../pm-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

| Chart | Use it to show | Data shape |
|---|---|---|
| `breakdown-table` | Segments with value, previous value and change, sortable. | [sample](../pm-charts/references/samples/breakdown-table.json) |
| `region-table` | Countries or regions with inline bars. | [sample](../pm-charts/references/samples/region-table.json) |
| `metric-list` | A watch list of metrics with sparklines and change. | [sample](../pm-charts/references/samples/metric-list.json) |

Sort rows by the value the reader cares about. Keep to about 15 rows; group the rest.

Build a single HTML file with `python3 ../pm-charts/scripts/build_html.py spec.json out.html`,
or use `../pm-charts/assets/react/PmChart.tsx` in a React app.
