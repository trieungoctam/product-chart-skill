---
name: funnel
description: "Chart conversion funnels: step funnel with drop-off and time between steps, MECE funnel (each step split into exclusive groups that add to 100%), MECE funnel tree, conversion trend and time to convert. Use for signup, activation, checkout or any step-by-step conversion."
---

# funnel

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

![Step funnel and MECE funnel](https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/funnels.jpg)

| Chart | Use it to show | Data shape |
|---|---|---|
| `funnel` | Where users drop between steps, with time between steps. | [sample](../product-charts/references/samples/funnel.json) |
| `mece-funnel` | Each step's entrants split into exclusive groups that add to 100%: went on, still within the wait window, still active but stuck, gone. | [sample](../product-charts/references/samples/mece-funnel.json) |
| `mece-funnel-tree` | Everyone from the first to the last step as a partition tree; each child adds up to its parent. | [sample](../product-charts/references/samples/mece-funnel-tree.json) |
| `conversion-trend` | Funnel conversion rate week by week. | [sample](../product-charts/references/samples/conversion-trend.json) |
| `time-to-convert` | How long conversion takes (histogram of durations). | [sample](../product-charts/references/samples/time-to-convert.json) |

Use `mece-funnel` when you know why people did not continue (still waiting, still active but stuck, gone). Bucket counts in a step must add up to `entered`.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
