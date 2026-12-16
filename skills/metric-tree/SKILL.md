---
name: metric-tree
description: "Draw metric trees: a North Star metric broken into child metrics by + or \u00d7 formulas (metric-tree), and a company KPI tree canvas with goals, drivers, strategies and experiments (kpi-tree). Use for North Star frameworks, driver trees and explaining why a top metric moved."
---

# metric-tree

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

![Company KPI tree (kpi-tree)](https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/kpi-tree.jpg)

![North Star metric tree (metric-tree)](https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/metric-tree.jpg)

| Chart | Use it to show | Data shape |
|---|---|---|
| `kpi-tree` | Company goals, their drivers and the strategies behind them, as a pannable canvas. The layout is tuned to the sample tree (7 metrics, 3 levels). | [sample](../product-charts/references/samples/kpi-tree.json) |
| `metric-tree` | A North Star metric broken into child metrics by + or × formulas, with each child's share of the change. | [sample](../product-charts/references/samples/metric-tree.json) |

Use `metric-tree` for any tree you build. `kpi-tree` follows the layout of its sample (7 metrics, 3 levels); edit names and numbers, keep the ids.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
