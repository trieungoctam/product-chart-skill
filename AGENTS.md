# Notes for agents working in this repo

- To draw charts for a user, follow `skills/product-charts/SKILL.md`.
- To explain why a metric changed, follow `skills/metric-insights/SKILL.md`.
- To make a dashboard that refreshes itself on a schedule, follow `skills/scheduled-dashboard/SKILL.md`.
- The spec format is the open Product chart spec 1.0 (`spec/README.md`). Change it only through
  `tools/schema/gen_schema.py` and follow the versioning rules there.
- To change the chart code, read `CONTRIBUTING.md`: edit `demo/index.vi.html`, then run
  `npm run build` and `npm test`. Never edit `skills/product-charts/assets/product-charts*.js` or `demo/index.html` by hand.
