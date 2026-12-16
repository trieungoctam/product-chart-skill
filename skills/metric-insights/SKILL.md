---
name: metric-insights
description: Explain product metrics. Finds unusual days and big changes in chart data, then follows the metric tree or KPI tree down to the child metric that caused them, and shows the result as an `insights` card in HTML or React (English or Vietnamese). Use when a PM asks why a metric moved, what changed this week, whether anything looks wrong, or for a written readout next to a dashboard.
---

# metric-insights

This skill reads chart data, finds what changed, and explains why. It works with the chart runtime in
`../product-charts`: the input is the same spec (or the same chart data) and the output is the data of
the `insights` chart.

![What changed and why](https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/insights.jpg)

## What it finds

| Finding | From which data | How |
|---|---|---|
| Unusual days | Any daily series: `line`, `metric-tree` nodes with `series`, `kpi-tree` metric `series`, `metric-list` trends, `anomaly` | The normal value for a day is the median of the same weekday in the 4 weeks before. A day is unusual when it sits `--z` (default 4) robust standard deviations away and at least half of `--min-change` from it. Back-to-back unusual days in the same direction are one finding. |
| Period change | `value` / `previous` on any chart, or the last 7 days against the 7 before | Reported when it is `--min-change` (default 5%) or more. |
| Driver path | `metric-tree` with `"op": "×"` or `"+"` | Splits the move of each metric between its children (log ratios for ×, differences for +, so shares add up to 100%), and follows the biggest share down to a leaf. |
| Likely driver | `kpi-tree` links | Names the linked metric that moved most in the same direction, weighted by link strength. Links are not formulas, so it is a lead to check, not a proof. |
| Funnel step | `funnel` steps with `previous` counts | The step whose conversion moved most. Without `previous`, the step that loses the most people. |
| Segment | `breakdown-table`, `region-table` rows with `previous` | The row that explains most of the total change. |

## Workflow

1. **Get the data in chart shape.** Use the samples in `../product-charts/references/samples/`. To get a
   driver path, put the metrics in a `metric-tree` (each parent has `op` and `children`). To find unusual
   days, give every node a daily `series` and put the `dates` on the top node:

   ```json
   {"id": "hrs", "name": "Study hours", "op": "×", "dates": ["2026-10-19", "…"], "series": [1710.4, "…"],
    "value": 1704, "previous": 2132,
    "children": [
      {"id": "dau", "name": "Active learners", "op": "+", "series": ["…"], "children": ["…"]},
      {"id": "mins", "name": "Minutes per lesson", "series": ["…"]}]}
   ```

   Every node's `series` must line up with `dates`. Use at least 5 weeks of daily data; 8 is better.
   Constants in a formula (like ÷ 60) do not matter for the split.

2. **Run the analyzer** (Python 3 standard library only):

   ```bash
   python3 scripts/analyze.py spec.json --md                       # read the findings
   python3 scripts/analyze.py spec.json --spec-out spec.insights.json   # add an insights card to the spec
   python3 scripts/analyze.py tree.json --chart metric-tree --out insights.json --lang vi
   ```

   `--lang` defaults to the spec's `lang`. Lower `--z` (for example 3) to see more days; raise
   `--min-change` to see fewer period changes.

3. **Write the explanation for the user.** Lead with the biggest finding: what moved, by how much, when,
   and the driver path ("Study hours fell 19% this week. Almost all of it is returning learners, down 23%").
   Then the rest, one line each. Say which findings are likely drivers from a KPI tree rather than formula
   splits. Do not invent causes the data does not show: name what to check next instead (a release, an
   outage, a campaign, a tracking change on that date).

4. **Show it.** Build the page with the insights card on top:

   ```bash
   python3 ../product-charts/scripts/build_html.py spec.insights.json dashboard.html
   ```

   In React, pass the analyzer output straight to the chart:

   ```tsx
   <ProductChart chart="insights" span={12} title="What changed and why" data={insights} />
   ```

5. **Check.** Open the page at 375px and 1280px. If a finding looks wrong, look at the data first
   (a missing day, a series that does not line up with `dates`, a node whose children do not add up).

## Output

```json
{"checked": 5, "findings": [
  {"kind": "anomaly", "severity": "high", "metric": "Study hours", "start": "2026-11-28", "end": "2026-11-28",
   "value": 1587, "expected": 1791, "change": -0.114, "z": -5.7,
   "title": "Study hours down 11% on Nov 28",
   "detail": "Expected about 1,791, actual 1,587. … Most of it comes from Activation rate (−55%) …",
   "path": [{"id": "hrs", "name": "Study hours", "change": -0.114},
            {"id": "dau", "name": "Active learners", "change": -0.083, "share": 0.72},
            {"id": "newu", "name": "New active learners", "change": -0.55, "share": 0.87},
            {"id": "actr", "name": "Activation rate", "change": -0.553, "share": 1.0}],
   "driver": "actr"}],
 "empty": "Nothing moved far enough to report."}
```

`kind` is `anomaly`, `change`, `funnel` or `segment`. `severity` is `high`, `medium` or `low`. Findings are
sorted by severity, then by size. The `insights` chart only needs `findings[].severity`, `kind`, `title`,
`detail` and `path[].name` / `path[].change`; you can also write findings by hand in that shape.

## Limits

- Weekly patterns are taken into account; holidays and launches are not. A planned event will show up as
  unusual: say so in the explanation.
- A metric tree split is exact only when the children really make up the parent. For ratio metrics in a
  `+` tree, use counts instead.
- Correlation in a KPI tree is not cause. The analyzer says "likely driver" for it.

## Example and tests

- `examples/metric-insights/` in the repo: spec with planted problems, the spec with insights added, and the built page.
- `tests/test_insights.py` checks that the analyzer finds every planted anomaly and the child metric behind it.
