---
name: analytics-dashboard
description: "Build a product analytics dashboard: KPI cards, trend, compact funnel, share donut and retention tiles on a responsive 12-column grid. Use when a PM asks for a dashboard, a weekly or monthly review page, or an overview of product health."
---

# analytics-dashboard

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

![Weekly product review dashboard](https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/weekly-review.jpg)

| Chart | Use it to show | Data shape |
|---|---|---|
| `kpi-card` | One headline number with change vs previous period and a sparkline. | [sample](../product-charts/references/samples/kpi-card.json) |
| `trend-line` | A metric over time, split by a property, with the previous period dashed. | [sample](../product-charts/references/samples/trend-line.json) |
| `funnel-compact` | A 3-step funnel small enough for a dashboard tile. | [sample](../product-charts/references/samples/funnel-compact.json) |
| `donut` | Share of a total across a few segments (5 or fewer). | [sample](../product-charts/references/samples/donut.json) |
| `retention-compact` | A small cohort retention table for a dashboard tile. | [sample](../product-charts/references/samples/retention-compact.json) |

Start with 3 or 4 KPI cards, then the main trend, then diagnosis tiles. Pull charts from the other topic skills when the dashboard needs them.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
