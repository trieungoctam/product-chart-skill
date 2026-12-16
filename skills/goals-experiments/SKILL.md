---
name: goals-experiments
description: "Chart goals and experiments: goal progress against pace, bullet chart, gauge, waterfall of what changed, before/after impact of a launch, and A/B test results with confidence intervals. Use for OKR reviews, launch impact and experiment readouts."
---

# goals-experiments

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

| Chart | Use it to show | Data shape |
|---|---|---|
| `goal-progress` | Progress toward quarterly goals against where you should be today. | [sample](../product-charts/references/samples/goal-progress.json) |
| `bullet` | Metric against poor / ok / good bands and a target. | [sample](../product-charts/references/samples/bullet.json) |
| `gauge` | One score against a target on a dial. | [sample](../product-charts/references/samples/gauge.json) |
| `waterfall` | What added and removed value between two periods. | [sample](../product-charts/references/samples/waterfall.json) |
| `before-after` | Metrics before and after a launch. | [sample](../product-charts/references/samples/before-after.json) |
| `experiment` | A/B test variants with lift and confidence interval. | [sample](../product-charts/references/samples/experiment.json) |

For `experiment`, pass the confidence intervals you computed; the chart does not run statistics.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
