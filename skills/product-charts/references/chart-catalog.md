# Chart catalog

54 charts. Every chart takes one JSON object; the exact shape is the sample file next to it
(`references/samples/<name>.json`). Copy the sample, keep the keys, replace the values.
`references/spec.schema.json` (Product chart spec 1.0) says which fields each chart requires;
`scripts/validate_spec.py` and `build_html.py` check a spec against it.

## Dashboard

Skill: `analytics-dashboard`

| Chart | Use it to show | Data shape |
|---|---|---|
| `kpi-card` | One headline number with change vs previous period and a sparkline. | [KpiData](samples/kpi-card.json) |
| `trend-line` | A metric over time, split by a property, with the previous period dashed. | [InsightsData](samples/trend-line.json) |
| `funnel-compact` | A 3-step funnel small enough for a dashboard tile. | [FunnelData](samples/funnel-compact.json) |
| `donut` | Share of a total across a few segments (5 or fewer). | [BreakdownRow[]](samples/donut.json) |
| `retention-compact` | A small cohort retention table for a dashboard tile. | [RetentionData](samples/retention-compact.json) |

## Insights

Skill: `trend-insights`

| Chart | Use it to show | Data shape |
|---|---|---|
| `line` | Trends over time for one or more series. | [InsightsData](samples/line.json) |
| `stacked-area` | How the total over time is made up of segments. | [InsightsData](samples/stacked-area.json) |
| `column` | Compare a value across periods or categories. | [InsightsData](samples/column.json) |
| `stacked-column` | Totals per period with the segment mix inside each bar. | [InsightsData](samples/stacked-column.json) |
| `bar` | Rank categories with long names (horizontal bars). | [BreakdownRow[]](samples/bar.json) |
| `pie` | Share of a total when there are very few parts. | [BreakdownRow[]](samples/pie.json) |
| `big-number` | One number that matters, with its change. | [MetricData](samples/big-number.json) |
| `percent-stacked` | How the mix between segments shifts over time (each period = 100%). | [InsightsData](samples/percent-stacked.json) |
| `cumulative-vs-target` | Running total against a target line: are we on pace? | [InsightsData](samples/cumulative-vs-target.json) |

## Tables

Skill: `breakdown-table`

| Chart | Use it to show | Data shape |
|---|---|---|
| `breakdown-table` | Segments with value, previous value and change, sortable. | [BreakdownTableData](samples/breakdown-table.json) |
| `region-table` | Countries or regions with inline bars. | [RegionTableData](samples/region-table.json) |
| `metric-list` | A watch list of metrics with sparklines and change. | [MetricListData](samples/metric-list.json) |

## Funnels

Skill: `funnel`

| Chart | Use it to show | Data shape |
|---|---|---|
| `funnel` | Where users drop between steps, with time between steps. | [FunnelData](samples/funnel.json) |
| `mece-funnel` | Each step's entrants split into exclusive groups that add to 100%: went on, still within the wait window, still active but stuck, gone. | [MeceFunnelData](samples/mece-funnel.json) |
| `mece-funnel-tree` | Everyone from the first to the last step as a partition tree; each child adds up to its parent. | [MeceFunnelData](samples/mece-funnel-tree.json) |
| `conversion-trend` | Funnel conversion rate week by week. | [InsightsData](samples/conversion-trend.json) |
| `time-to-convert` | How long conversion takes (histogram of durations). | [HistogramData](samples/time-to-convert.json) |

## Retention

Skill: `retention`

| Chart | Use it to show | Data shape |
|---|---|---|
| `retention-grid` | Cohort table: of each signup cohort, how many came back each week. | [RetentionData](samples/retention-grid.json) |
| `retention-curve` | Retention curves by segment. | [InsightsData](samples/retention-curve.json) |
| `retention-compare` | Two groups' retention side by side. | [InsightsData](samples/retention-compare.json) |

## Flows

Skill: `flows`

| Chart | Use it to show | Data shape |
|---|---|---|
| `sankey` | What users do after an event, with drop-offs (Sankey flow). | [FlowData](samples/sankey.json) |
| `user-timeline` | One user's event history in order. | [UserTimelineData](samples/user-timeline.json) |

## Frequency and lifecycle

Skill: `trend-insights`

| Chart | Use it to show | Data shape |
|---|---|---|
| `frequency` | How many days per week people are active (stickiness). | [HistogramData](samples/frequency.json) |
| `lifecycle` | New, returning, resurrected and dormant users per week (dormant drawn negative). | [LifecycleData](samples/lifecycle.json) |

## KPI and metric trees

Skill: `metric-tree`

| Chart | Use it to show | Data shape |
|---|---|---|
| `kpi-tree` | Company goals, their drivers and the strategies behind them, as a pannable canvas. The layout is tuned to the sample tree (7 metrics, 3 levels). | [KpiTreeData](samples/kpi-tree.json) |
| `metric-tree` | A North Star metric broken into child metrics by + or × formulas, with each child's share of the change. | [MetricTreeData](samples/metric-tree.json) |

## Distribution and correlation

Skill: `distribution`

| Chart | Use it to show | Data shape |
|---|---|---|
| `heatmap` | Activity by weekday and hour. | [HeatmapData](samples/heatmap.json) |
| `histogram` | How a value is spread (for example session length). | [HistogramData](samples/histogram.json) |
| `bubble` | Two measures per item with size as a third (scatter/bubble). | [ScatterData](samples/bubble.json) |
| `box-plot` | Spread and median of a value per group. | [BoxPlotData](samples/box-plot.json) |
| `signals` | Behaviours that go with users staying or leaving (diverging bars, correlation). | [SignalData](samples/signals.json) |

## Goals and experiments

Skill: `goals-experiments`

| Chart | Use it to show | Data shape |
|---|---|---|
| `goal-progress` | Progress toward quarterly goals against where you should be today. | [GoalData](samples/goal-progress.json) |
| `bullet` | Metric against poor / ok / good bands and a target. | [BulletData](samples/bullet.json) |
| `gauge` | One score against a target on a dial. | [GaugeData](samples/gauge.json) |
| `waterfall` | What added and removed value between two periods. | [WaterfallData](samples/waterfall.json) |
| `before-after` | Metrics before and after a launch. | [ImpactData](samples/before-after.json) |
| `experiment` | A/B test variants with lift and confidence interval. | [ExperimentData](samples/experiment.json) |

## Advanced analysis

Skill: `advanced-analysis`

| Chart | Use it to show | Data shape |
|---|---|---|
| `anomaly` | Days that fall outside the expected range. | [AnomalyData](samples/anomaly.json) |
| `forecast` | Where a weekly metric is heading, with 80%/95% bands and the week it reaches a target. | [ForecastData](samples/forecast.json) |
| `calendar-heatmap` | Daily activity over months, laid out like a calendar. | [CalendarData](samples/calendar-heatmap.json) |
| `small-multiples` | The same trend per segment in small panels, shared or own axis. | [SmallMultiplesData](samples/small-multiples.json) |
| `pareto` | The few causes behind most of the effect, with the 80% line. | [ParetoData](samples/pareto.json) |
| `treemap` | Where a total sits, nested two levels (for example plan > country). | [TreemapData](samples/treemap.json) |
| `engagement-matrix` | Features by reach vs frequency, in four quadrants. | [EngagementMatrixData](samples/engagement-matrix.json) |
| `behavior-threshold` | Which early-behaviour threshold best predicts retention. | [ThresholdData](samples/behavior-threshold.json) |
| `ltv-curves` | Cumulative revenue per user by cohort vs acquisition cost. | [LtvData](samples/ltv-curves.json) |
| `attribution` | Credit per channel under first-touch, last-touch and linear models. | [AttributionData](samples/attribution.json) |
| `dumbbell` | Before vs after per segment. | [DumbbellData](samples/dumbbell.json) |

## Metric insights

Skill: `metric-insights`

| Chart | Use it to show | Data shape |
|---|---|---|
| `insights` | What changed and why: unusual days, big period changes, and the path down the metric tree to the child metric that caused them. Fill it with the metric-insights skill (`scripts/analyze.py`). | [FindingsData](samples/insights.json) |
