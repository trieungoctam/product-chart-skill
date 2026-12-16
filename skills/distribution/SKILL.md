---
name: distribution
description: "Chart distributions and correlations: weekday by hour heatmap, histogram, bubble/scatter, box plot and diverging bars of behaviors linked to retention. Use for when activity happens, how values spread and what goes with users staying."
---

# distribution

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

| Chart | Use it to show | Data shape |
|---|---|---|
| `heatmap` | Activity by weekday and hour. | [sample](../product-charts/references/samples/heatmap.json) |
| `histogram` | How a value is spread (for example session length). | [sample](../product-charts/references/samples/histogram.json) |
| `bubble` | Two measures per item with size as a third (scatter/bubble). | [sample](../product-charts/references/samples/bubble.json) |
| `box-plot` | Spread and median of a value per group. | [sample](../product-charts/references/samples/box-plot.json) |
| `signals` | Behaviours that go with users staying or leaving (diverging bars, correlation). | [sample](../product-charts/references/samples/signals.json) |

Say in the note that correlation is not cause when you show signals or bubbles.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
