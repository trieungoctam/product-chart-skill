# Choosing charts and laying out a dashboard

## Pick by question

| The user asks | Use |
|---|---|
| How big is it now, and is it up or down? | `kpi-card`, `big-number` |
| How does it change over time? | `line` (1 to 5 series), `column` (few periods), `trend-line` (dashboard tile) |
| What makes up the total? | `stacked-area`, `stacked-column` over time; `donut` or `pie` for one moment (5 parts or fewer); `treemap` for two levels |
| Which segment is largest? | `bar` (long names), `breakdown-table` (exact numbers and change), `region-table` |
| Where do users drop? | `funnel`; `mece-funnel` when you know why people did not continue; `mece-funnel-tree` for the whole split |
| Is conversion improving? How long does it take? | `conversion-trend`, `time-to-convert` |
| Do users come back? | `retention-grid` (cohorts), `retention-curve` (segments), `retention-compare` (two groups) |
| What do users do next? | `sankey`; one person's history: `user-timeline` |
| How engaged are users? | `frequency`, `lifecycle`, `engagement-matrix` |
| What drives the North Star? | `metric-tree` (any formula tree), `kpi-tree` (goal, drivers and strategy canvas) |
| How is a value spread? | `histogram`, `box-plot`; when is activity: `heatmap`, `calendar-heatmap` |
| What goes with retention? | `signals`, `behavior-threshold`, `bubble` |
| Are we on track? | `goal-progress`, `bullet`, `gauge`, `cumulative-vs-target`, `forecast` |
| What changed and why? | `waterfall`, `before-after`, `dumbbell`, `anomaly` |
| Did the experiment win? | `experiment` |
| Which few causes matter most? | `pareto` |
| Do segments trend the same way? | `small-multiples` |
| Does the channel pay back? Who gets credit? | `ltv-curves`, `attribution` |

## Layout

- 12-column grid. Typical widths: KPI cards 3, a main trend 8 with a donut 4, tables and funnels 12.
- Put 3 or 4 KPI cards on the first row, the main trend next, diagnosis (funnel, retention) after.
- Give every chart a `question`. If you cannot write one, the chart probably is not needed.
- Keep a dashboard to one screen of headline content plus detail below; 4 to 10 charts.

## Data honesty

- Use only numbers the user gave you or that you computed from their data. Say in the subtitle where
  the numbers come from and the date range.
- Leave out `previous` when there is no earlier period; never fill it with guesses.
- Round for display in `display` strings only; keep raw numbers in value fields.
