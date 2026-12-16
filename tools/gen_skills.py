#!/usr/bin/env python3
"""Write the small topic skills (skills/<topic>/SKILL.md) from tools/catalog_meta.json.

Each topic skill names its charts and points to the shared runtime in skills/product-charts.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
META = json.loads((ROOT / "tools" / "catalog_meta.json").read_text(encoding="utf-8"))

ABOUT = {
    "analytics-dashboard": ("Build a product analytics dashboard: KPI cards, trend, compact funnel, share donut and retention tiles on a responsive 12-column grid. Use when a PM asks for a dashboard, a weekly or monthly review page, or an overview of product health.",
                            "Start with 3 or 4 KPI cards, then the main trend, then diagnosis tiles. Pull charts from the other topic skills when the dashboard needs them."),
    "trend-insights": ("Chart how product metrics change over time or across segments: line, stacked area, column, bar, pie, big number, percent stacked, cumulative vs target, active-days frequency and user lifecycle. Use for trends, segment comparisons, stickiness and new/returning/dormant users.",
                       "Use `line` for most trends. Switch to stacked or percent charts only when the question is about the mix."),
    "breakdown-table": ("Show metrics as tables: segment breakdown with previous value and change, region table with inline bars, and a metric watch list with sparklines. Use when exact numbers matter more than shape.",
                        "Sort rows by the value the reader cares about. Keep to about 15 rows; group the rest."),
    "funnel": ("Chart conversion funnels: step funnel with drop-off and time between steps, MECE funnel (each step split into exclusive groups that add to 100%), MECE funnel tree, conversion trend and time to convert. Use for signup, activation, checkout or any step-by-step conversion.",
               "Use `mece-funnel` when you know why people did not continue (still waiting, still active but stuck, gone). Bucket counts in a step must add up to `entered`."),
    "retention": ("Chart user retention: cohort retention grid, retention curves by segment, and a two-group retention comparison. Use for cohort analysis, churn and whether a feature keeps users.",
                  "Cohort values are percentages of the cohort that came back in each period; leave future periods out rather than writing 0."),
    "flows": ("Chart user paths: a Sankey flow of what users do after an event, with drop-offs, and one user's event timeline. Use for journeys, navigation paths and debugging a single user's history.",
              "Keep the flow to 3 or 4 steps and a few nodes per step; merge small paths into Other."),
    "metric-tree": ("Draw metric trees: a North Star metric broken into child metrics by + or × formulas (metric-tree), and a company KPI tree canvas with goals, drivers, strategies and experiments (kpi-tree). Use for North Star frameworks, driver trees and explaining why a top metric moved.",
                    "Use `metric-tree` for any tree you build. `kpi-tree` follows the layout of its sample (7 metrics, 3 levels); edit names and numbers, keep the ids."),
    "distribution": ("Chart distributions and correlations: weekday by hour heatmap, histogram, bubble/scatter, box plot and diverging bars of behaviors linked to retention. Use for when activity happens, how values spread and what goes with users staying.",
                     "Say in the note that correlation is not cause when you show signals or bubbles."),
    "goals-experiments": ("Chart goals and experiments: goal progress against pace, bullet chart, gauge, waterfall of what changed, before/after impact of a launch, and A/B test results with confidence intervals. Use for OKR reviews, launch impact and experiment readouts.",
                          "For `experiment`, pass the confidence intervals you computed; the chart does not run statistics."),
    "advanced-analysis": ("Chart advanced product analyses: anomaly detection band, forecast with 80%/95% ranges, calendar heatmap, small multiples, Pareto, treemap, feature engagement matrix, behavior threshold, LTV vs CAC curves, channel attribution comparison and dumbbell before/after. Use for deeper questions than a standard dashboard.",
                          "These charts show results you computed (expected ranges, forecasts, attribution). Compute them first, then chart them."),
}

# Skills with their own scripts keep a SKILL.md written by hand.
HANDWRITTEN = {"metric-insights", "scheduled-dashboard"}

RAW = "https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/docs/images/"
IMAGES = {
    "analytics-dashboard": [("Weekly product review dashboard", "weekly-review.jpg")],
    "metric-tree": [("Company KPI tree (kpi-tree)", "kpi-tree.jpg"), ("North Star metric tree (metric-tree)", "metric-tree.jpg")],
    "funnel": [("Step funnel and MECE funnel", "funnels.jpg")],
    "retention": [("Cohort retention grid, with a flow chart below", "retention-flows.jpg")],
    "flows": [("Flow after sign up (below the retention grid)", "retention-flows.jpg")],
    "advanced-analysis": [("Advanced analysis charts", "advanced.jpg")],
}


def main():
    groups = {}
    for group, info in META.items():
        groups.setdefault(info["skill"], []).append((group, info["charts"]))
    for skill, parts in groups.items():
        if skill in HANDWRITTEN:
            continue
        desc, tip = ABOUT[skill]
        rows = []
        for group, charts in parts:
            for name, what in charts.items():
                rows.append(f"| `{name}` | {what} | [sample](../product-charts/references/samples/{name}.json) |")
        pics = "".join(f"![{alt}]({RAW}{img})\n\n" for alt, img in IMAGES.get(skill, []))
        body = f"""---
name: {skill}
description: {json.dumps(desc)}
---

# {skill}

This topic skill uses the shared chart runtime in `../product-charts`. Read `../product-charts/SKILL.md`
for the workflow (pick, shape data, build HTML or React, check) and follow it.

{pics}| Chart | Use it to show | Data shape |
|---|---|---|
{chr(10).join(rows)}

{tip}

Build a single HTML file with `python3 ../product-charts/scripts/build_html.py spec.json out.html`,
or use `../product-charts/assets/react/ProductChart.tsx` in a React app.
"""
        d = ROOT / "skills" / skill
        d.mkdir(parents=True, exist_ok=True)
        (d / "SKILL.md").write_text(body, encoding="utf-8")
    print(f"wrote {len([s for s in groups if s not in HANDWRITTEN])} topic skills")


if __name__ == "__main__":
    main()
