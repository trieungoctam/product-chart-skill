---
name: trend-insights
description: "Chart how product metrics change over time or across segments: line, stacked area, column, bar, pie, big number, percent stacked, cumulative vs target, active-days frequency and user lifecycle. Use for trends, segment comparisons, stickiness and new/returning/dormant users."
---

# trend-insights

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

| Chart | Use it to show | Data shape |
|---|---|---|
| `line` | Trends over time for one or more series. | [sample](../product-charts/references/samples/line.json) |
| `stacked-area` | How the total over time is made up of segments. | [sample](../product-charts/references/samples/stacked-area.json) |
| `column` | Compare a value across periods or categories. | [sample](../product-charts/references/samples/column.json) |
| `stacked-column` | Totals per period with the segment mix inside each bar. | [sample](../product-charts/references/samples/stacked-column.json) |
| `bar` | Rank categories with long names (horizontal bars). | [sample](../product-charts/references/samples/bar.json) |
| `pie` | Share of a total when there are very few parts. | [sample](../product-charts/references/samples/pie.json) |
| `big-number` | One number that matters, with its change. | [sample](../product-charts/references/samples/big-number.json) |
| `percent-stacked` | How the mix between segments shifts over time (each period = 100%). | [sample](../product-charts/references/samples/percent-stacked.json) |
| `cumulative-vs-target` | Running total against a target line: are we on pace? | [sample](../product-charts/references/samples/cumulative-vs-target.json) |
| `frequency` | How many days per week people are active (stickiness). | [sample](../product-charts/references/samples/frequency.json) |
| `lifecycle` | New, returning, resurrected and dormant users per week (dormant drawn negative). | [sample](../product-charts/references/samples/lifecycle.json) |

Use `line` for most trends. Switch to stacked or percent charts only when the question is about the mix.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
