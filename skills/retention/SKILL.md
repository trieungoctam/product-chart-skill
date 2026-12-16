---
name: retention
description: "Chart user retention: cohort retention grid, retention curves by segment, and a two-group retention comparison. Use for cohort analysis, churn and whether a feature keeps users."
---

# retention

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

![Cohort retention grid, with a flow chart below](https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/retention-flows.jpg)

| Chart | Use it to show | Data shape |
|---|---|---|
| `retention-grid` | Cohort table: of each signup cohort, how many came back each week. | [sample](../product-charts/references/samples/retention-grid.json) |
| `retention-curve` | Retention curves by segment. | [sample](../product-charts/references/samples/retention-curve.json) |
| `retention-compare` | Two groups' retention side by side. | [sample](../product-charts/references/samples/retention-compare.json) |

Cohort values are percentages of the cohort that came back in each period; leave future periods out rather than writing 0.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
