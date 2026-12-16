---
name: flows
description: "Chart user paths: a Sankey flow of what users do after an event, with drop-offs, and one user's event timeline. Use for journeys, navigation paths and debugging a single user's history."
---

# flows

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

![Flow after sign up (below the retention grid)](https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/retention-flows.jpg)

| Chart | Use it to show | Data shape |
|---|---|---|
| `sankey` | What users do after an event, with drop-offs (Sankey flow). | [sample](../product-charts/references/samples/sankey.json) |
| `user-timeline` | One user's event history in order. | [sample](../product-charts/references/samples/user-timeline.json) |

Keep the flow to 3 or 4 steps and a few nodes per step; merge small paths into Other.

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
