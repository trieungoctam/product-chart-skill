---
name: advanced-analysis
description: "Chart advanced product analyses: anomaly detection band, forecast with 80%/95% ranges, calendar heatmap, small multiples, Pareto, treemap, feature engagement matrix, behavior threshold, LTV vs CAC curves, channel attribution comparison and dumbbell before/after. Use for deeper questions than a standard dashboard."
---

# advanced-analysis

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

![Advanced analysis charts](https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/advanced.jpg)

| Chart | Use it to show | Data shape |
|---|---|---|
| `anomaly` | Days that fall outside the expected range. | [sample](../product-charts/references/samples/anomaly.json) |
| `forecast` | Where a weekly metric is heading, with 80%/95% bands and the week it reaches a target. | [sample](../product-charts/references/samples/forecast.json) |
| `calendar-heatmap` | Daily activity over months, laid out like a calendar. | [sample](../product-charts/references/samples/calendar-heatmap.json) |
| `small-multiples` | The same trend per segment in small panels, shared or own axis. | [sample](../product-charts/references/samples/small-multiples.json) |
| `pareto` | The few causes behind most of the effect, with the 80% line. | [sample](../product-charts/references/samples/pareto.json) |
| `treemap` | Where a total sits, nested two levels (for example plan > country). | [sample](../product-charts/references/samples/treemap.json) |
| `engagement-matrix` | Features by reach vs frequency, in four quadrants. | [sample](../product-charts/references/samples/engagement-matrix.json) |
| `behavior-threshold` | Which early-behaviour threshold best predicts retention. | [sample](../product-charts/references/samples/behavior-threshold.json) |
| `ltv-curves` | Cumulative revenue per user by cohort vs acquisition cost. | [sample](../product-charts/references/samples/ltv-curves.json) |
| `attribution` | Credit per channel under first-touch, last-touch and linear models. | [sample](../product-charts/references/samples/attribution.json) |
| `dumbbell` | Before vs after per segment. | [sample](../product-charts/references/samples/dumbbell.json) |

These charts show results you computed (expected ranges, forecasts, attribution). Compute them first, then chart them.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
