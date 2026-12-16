<div align="center">

# product-chart-skill

**Agent skills that teach any AI coding agent to draw clean product-analytics charts and dashboards.**

<a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2f6feb"></a>
<img alt="13 skills" src="https://img.shields.io/badge/skills-13-2f6feb">
<img alt="54 charts" src="https://img.shields.io/badge/charts-54-2f6feb">
<a href="spec/README.md"><img alt="Spec 1.0" src="https://img.shields.io/badge/spec-1.0-2f6feb"></a>
<a href="https://github.com/trieungoctam/product-chart-skill/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/trieungoctam/product-chart-skill/actions/workflows/ci.yml/badge.svg"></a>
<img alt="Runtime dependencies: 0" src="https://img.shields.io/badge/runtime%20dependencies-0-2f9e5b">
<img alt="Output: HTML and React" src="https://img.shields.io/badge/output-HTML%20%7C%20React-6e7781">
<img alt="Labels: English and Vietnamese" src="https://img.shields.io/badge/labels-EN%20%7C%20VI-6e7781">

**English** · [Tiếng Việt](README.vi.md)

<img src="docs/images/weekly-review.jpg" alt="Weekly product review dashboard built from one JSON spec" width="860">

</div>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#chart-catalog">Chart catalog</a> ·
  <a href="#supported-agents">Supported agents</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#development">Development</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="https://trieungoctam.github.io/product-chart-skill/">Live dashboard demo</a>
</p>

## Why

PMs ask agents for dashboards every week, and the charts come out different every time: wrong chart for
the question, guessed numbers, layouts that break on a phone. This pack gives the agent a fixed toolkit.

- **The agent never writes chart code.** It picks a chart from the catalog, shapes the data like the
  chart's JSON sample, and builds the page.
- **Consistent results.** One runtime draws every chart, with the same style, light and dark mode and a
  color-blind-safe palette, on phone, tablet and desktop.
- **Works where the agent works.** A single self-contained HTML file, or React components, from the same spec.

## Quick start

**1. Install.** Paste this prompt into your agent (Claude Code, Codex, Cursor, Gemini CLI or another).
The agent downloads the repo, puts the skills where it reads them, builds one test chart and tells you
what it did.

```text
Install the product-chart-skill agent skills for me from https://github.com/trieungoctam/product-chart-skill (MIT license).

1. Get the repo: run `git clone --depth 1 https://github.com/trieungoctam/product-chart-skill.git` in a temporary folder. If git isn't available, download https://github.com/trieungoctam/product-chart-skill/archive/refs/heads/main.zip and unzip it.
2. Install the skills for the agent you are:
   - Claude Code: copy every folder inside `skills/` into `~/.claude/skills/` so the skills work in all my projects. If I said I only want them in this project, use `.claude/skills/` in this project instead.
   - Any other agent (Codex, Cursor, Gemini CLI, Copilot and others): copy the `skills/` folder into the root of this project, then add this line to `AGENTS.md` (or your own rules file), creating it if needed:
     For charts and dashboards, follow skills/product-charts/SKILL.md.
     To explain why a metric changed, follow skills/metric-insights/SKILL.md.
     For a dashboard that refreshes itself on a schedule, follow skills/scheduled-dashboard/SKILL.md.
   Keep all skill folders side by side, because the topic skills link to `../product-charts`. If a folder with the same name already exists and didn't come from this repo, ask me before you replace it.
3. Check the install: list the installed skill folders (there should be 13, including `product-charts`, `metric-insights` and `scheduled-dashboard`). Then build one test chart: write a `spec.json` containing `{"title": "Install check", "charts": [{"chart": "funnel", "span": 12, "data": <the contents of product-charts/references/samples/funnel.json>}]}` and run `python3 <skills folder>/product-charts/scripts/build_html.py spec.json install-check.html`. It needs only Python 3.
4. Delete the temporary clone and `spec.json`. Then tell me where you installed the skills, list them, and give me the path to `install-check.html` so I can open it.
5. Read `product-charts/SKILL.md` so you know how to draw charts with these skills from now on.
```

<details>
<summary><b>Manual install</b></summary>

<br>

**Claude Code** (personal skills, available in every project):

```bash
git clone https://github.com/trieungoctam/product-chart-skill.git
mkdir -p ~/.claude/skills
cp -r product-chart-skill/skills/* ~/.claude/skills/
```

For one project only, copy into `.claude/skills/` inside that project instead. Keep the folders side by
side: the topic skills point to `../product-charts`.

**Other agents**: copy `skills/` into your repo and add these lines to `AGENTS.md` or your rules file:

```text
For charts and dashboards, follow skills/product-charts/SKILL.md.
To explain why a metric changed, follow skills/metric-insights/SKILL.md.
For a dashboard that refreshes itself on a schedule, follow skills/scheduled-dashboard/SKILL.md.
```

</details>

**2. Ask for a dashboard.** For example:

> Build a weekly review dashboard from `events.csv`: DAU, signups, signup to paid funnel and weekly retention.

## Features

| | |
|---|---|
| **54 charts in 11 groups** | KPI cards, trends, tables, funnels, MECE funnels, retention, flows, KPI and metric trees, distributions, goals, A/B tests, anomalies, forecasts, insights |
| **13 skills** | One core skill (`product-charts`), 10 topic skills that tell the agent which chart answers which question, `metric-insights` and `scheduled-dashboard` |
| **Explains the numbers** | `metric-insights` finds unusual days and big changes, then follows the metric tree down to the child metric that caused them |
| **Two outputs, one runtime** | A single HTML file with no build step and no network, or `ProductChart` / `ProductChartGrid` React components with TypeScript types |
| **Refreshes itself** | `scheduled-dashboard` rebuilds the page every day on your own GitHub Actions and publishes it on GitHub Pages or Cloudflare Pages: no server, data from your own query |
| **Open spec** | The dashboard format is a published, versioned JSON Schema ([Product chart spec 1.0](spec/README.md)) that other tools can read and write; every spec is checked before it is built |
| **JSON spec in, page out** | Every chart has a JSON sample; the agent copies its shape, so data and charts stay in sync |
| **Responsive** | 12-column grid that reflows for phone, tablet and desktop; wide charts scroll inside their card |
| **Light and dark mode** | CSS variables for theme and brand colors |
| **Interactive** | Tooltips, series toggles, expandable trees, a pannable KPI tree canvas |
| **English and Vietnamese** | Labels, numbers and dates follow the chosen language (`"lang": "vi"`) |
| **Tested** | Every chart is rendered at 375px and 1280px and every control is clicked in a headless browser |

## Chart catalog

<img src="docs/images/kpi-tree.jpg" alt="Company KPI tree: goal, drivers, strategies and input metrics on one canvas" width="100%">

<p align="center"><sub>Company KPI tree (<code>kpi-tree</code>): goal, drivers, strategies and input metrics on one canvas.</sub></p>

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/analytics-dashboard/SKILL.md"><img src="docs/images/catalog/dashboard.jpg" alt="Dashboard" width="100%"></a>
      <br><b>Dashboard</b> · <code>analytics-dashboard</code>
      <br><sub>kpi-card, trend-line, funnel-compact, donut, retention-compact</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/trend-insights/SKILL.md"><img src="docs/images/catalog/trends.jpg" alt="Trends" width="100%"></a>
      <br><b>Trends</b> · <code>trend-insights</code>
      <br><sub>line, stacked-area, column, stacked-column, bar, pie, big-number, percent-stacked, cumulative-vs-target, frequency, lifecycle</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/breakdown-table/SKILL.md"><img src="docs/images/catalog/tables.jpg" alt="Tables" width="100%"></a>
      <br><b>Tables</b> · <code>breakdown-table</code>
      <br><sub>breakdown-table, region-table, metric-list</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/funnel/SKILL.md"><img src="docs/images/catalog/funnels.jpg" alt="Funnels" width="100%"></a>
      <br><b>Funnels</b> · <code>funnel</code>
      <br><sub>funnel, mece-funnel, mece-funnel-tree, conversion-trend, time-to-convert</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/retention/SKILL.md"><img src="docs/images/catalog/retention.jpg" alt="Retention" width="100%"></a>
      <br><b>Retention</b> · <code>retention</code>
      <br><sub>retention-grid, retention-curve, retention-compare</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/flows/SKILL.md"><img src="docs/images/catalog/flows.jpg" alt="Flows" width="100%"></a>
      <br><b>Flows</b> · <code>flows</code>
      <br><sub>sankey, user-timeline</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/metric-tree/SKILL.md"><img src="docs/images/catalog/trees.jpg" alt="KPI and metric trees" width="100%"></a>
      <br><b>KPI and metric trees</b> · <code>metric-tree</code>
      <br><sub>kpi-tree, metric-tree</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/distribution/SKILL.md"><img src="docs/images/catalog/distribution.jpg" alt="Distribution" width="100%"></a>
      <br><b>Distribution</b> · <code>distribution</code>
      <br><sub>heatmap, histogram, bubble, box-plot, signals</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/goals-experiments/SKILL.md"><img src="docs/images/catalog/experiments.jpg" alt="Goals and experiments" width="100%"></a>
      <br><b>Goals and experiments</b> · <code>goals-experiments</code>
      <br><sub>goal-progress, bullet, gauge, waterfall, before-after, experiment</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/advanced-analysis/SKILL.md"><img src="docs/images/catalog/advanced.jpg" alt="Advanced analysis" width="100%"></a>
      <br><b>Advanced analysis</b> · <code>advanced-analysis</code>
      <br><sub>anomaly, forecast, calendar-heatmap, small-multiples, pareto, treemap, engagement-matrix, behavior-threshold, ltv-curves, attribution, dumbbell</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/metric-insights/SKILL.md"><img src="docs/images/catalog/insights.jpg" alt="Metric insights: what changed and why" width="100%"></a>
      <br><b>Metric insights: what changed and why</b> · <code>metric-insights</code>
      <br><sub>insights, plus scripts/analyze.py</sub>
    </td>
  </tr>
</table>

Every chart, its data shape and when to use it: [chart-catalog.md](skills/product-charts/references/chart-catalog.md).
To see them all, open [`demo/index.html`](demo/index.html) in a browser.

<details>
<summary><b>More screenshots</b></summary>

<br>

![North Star metric tree](docs/images/metric-tree.jpg)

![Step funnel and MECE funnel](docs/images/funnels.jpg)

![Cohort retention grid and flow after sign up](docs/images/retention-flows.jpg)

![Advanced analysis charts](docs/images/advanced.jpg)

</details>

## Supported agents

| Agent | Where the skills go | How the agent finds them |
|---|---|---|
| Claude Code | `~/.claude/skills/` (all projects) or `.claude/skills/` (one project) | Loads each `SKILL.md` by its name and description |
| Claude apps with custom skills | Upload each skill folder as a zip | Same as above |
| Codex, Cursor, Gemini CLI, GitHub Copilot and others | `skills/` in your repo | Three lines in `AGENTS.md` or your rules file point to the `SKILL.md` of `product-charts`, `metric-insights` and `scheduled-dashboard` |

## Usage

A spec is a list of charts with their data, in the open [Product chart spec 1.0](spec/README.md) format.
Build it into one HTML file (the spec is checked first, and problems are listed with the field that is wrong):

```bash
python3 skills/product-charts/scripts/build_html.py spec.json dashboard.html
```

```json
{
  "specVersion": "1.0",
  "title": "Weekly product review",
  "charts": [
    {"chart": "kpi-card", "span": 3, "title": "Daily active users",
     "data": {"label": "Avg per day", "display": "9.4K", "cur": 263000, "prev": 241000, "spark": [9202, 9932, 10403]}},
    {"chart": "funnel", "span": 12, "title": "Signup to paid",
     "data": {"steps": [{"name": "Sign up", "count": 6120, "time": ""}, {"name": "Paid", "count": 402, "time": "2.1 days"}]}}
  ]
}
```

In plain HTML, any element with `data-pchart` is drawn on load:

```html
<div class="pchart span-6" data-pchart="donut" data-pchart-title="Share by platform">
  <script type="application/json">[{"name":"iOS","value":128000},{"name":"Web","value":45000}]</script>
</div>
```

In React:

```tsx
import { ProductChart, ProductChartGrid } from './product-charts/react/ProductChart';

<ProductChartGrid>
  <ProductChart chart="line" span={8} title="DAU by platform" data={trend} />
  <ProductChart chart="donut" span={4} title="Share by platform" data={share} />
</ProductChartGrid>
```

A full example: [`examples/weekly-review`](examples/weekly-review/spec.json) (spec) and [`examples/react`](examples/react/App.tsx).

### Explain what changed

Ask the agent "why did study hours drop this week?" and it runs `metric-insights` on the same spec:

```bash
python3 skills/metric-insights/scripts/analyze.py spec.json --md                          # findings as a list
python3 skills/metric-insights/scripts/analyze.py spec.json --spec-out spec.insights.json # add an insights card
python3 skills/product-charts/scripts/build_html.py spec.insights.json dashboard.html
```

It flags days far outside the same weekday in the 4 weeks before, and changes against the previous period.
For a `metric-tree` with `+` or `×` formulas it splits each move between the child metrics and follows the
biggest share down to the cause. In React, pass the output to `<ProductChart chart="insights" data={insights} />`.

<img src="docs/images/insights.jpg" alt="What changed and why: unusual days and big changes with the path down the metric tree" width="100%">

Example with planted problems: [`examples/metric-insights`](examples/metric-insights/spec.json).

### Refresh it every day

`scheduled-dashboard` adds three files to your own repository: a data step (`dashboard/fetch.py`, your
query), the spec, and a GitHub Actions workflow that runs both every day and publishes the page on GitHub
Pages or Cloudflare Pages. Nothing runs on our side.

```bash
python3 skills/scheduled-dashboard/scripts/init.py --target path/to/your-repo --tz Asia/Ho_Chi_Minh
```

The page shows when it was updated, puts "What changed and why" on top, and the run fails instead of
publishing old numbers when the data stops coming. The guide, with a prompt for your agent:
[docs/scheduled-dashboard.md](docs/scheduled-dashboard.md). Example: [`examples/scheduled-dashboard`](examples/scheduled-dashboard/spec.json),
rebuilt every day as a [live demo](https://trieungoctam.github.io/product-chart-skill/).

## Repository layout

```text
skills/
├── product-charts/                 core skill: workflow, runtime, catalog, samples, HTML builder, React wrapper
│   ├── SKILL.md
│   ├── assets/                product-charts.js (EN), product-charts.vi.js (VI), product-charts.css, product-charts.d.ts, react/ProductChart.tsx
│   ├── references/            chart-catalog.md, style-guide.md, html and react notes, samples/<chart>.json
│   ├── references/spec.schema.json   the spec schema, shipped with the skill
│   └── scripts/               build_html.py (spec.json → one HTML file), validate_spec.py (checks a spec); Python standard library only
├── metric-insights/                finds unusual days and big changes, explains them through the metric tree
│   └── scripts/analyze.py     spec.json → findings (insights chart data), Python standard library only
├── scheduled-dashboard/            a dashboard that refreshes itself: init.py (starter files), refresh.py (build step), workflow templates
└── analytics-dashboard/ … advanced-analysis/   10 topic skills, each lists its charts and points to product-charts
spec/                          Product chart spec 1.0: README, v1/product-chart-spec.schema.json, v1/charts.md
demo/                          gallery of every chart (index.html EN, index.vi.html VI)
docs/                          guides: scheduled-dashboard.md (EN), scheduled-dashboard.vi.md (VI), images
examples/                      weekly-review and metric-insights (spec + built HTML), scheduled-dashboard (data step + spec), react (App.tsx)
tests/                         smoke and interaction tests in a headless browser, spec tests, insight tests on planted data
tools/                         build scripts: runtime, catalog, docs, translations, schema (tools/schema/)
.github/workflows/ci.yml       runs every check on each push and pull request
.github/workflows/examples-scheduled-dashboard.yml   rebuilds examples/scheduled-dashboard every day, like a user's repo
```

## Development

```bash
npm install     # puppeteer, for the tests
npm run build   # runtime (EN + VI), samples, catalog, topic skills, examples
npm test        # checks the spec schema, renders all 54 charts at 375px and 1280px, hovers and clicks everything, then checks the insights on planted data and the scheduled dashboard
```

The Vietnamese gallery `demo/index.vi.html` is the source of every renderer. `tools/build_runtime.py`
makes the English gallery with `tools/i18n/en.json` and builds both runtimes from them.

## Design principles

- **Original look.** The pack covers the kinds of charts PMs know from analytics tools, drawn in its own
  style. It does not copy any vendor's branding, icons, colors or screens.
- **No made-up numbers.** Sample data is generated for a fictional learning app. Replace it with yours,
  and only pass a previous period when you have one.
- **Private by default.** The runtime makes no network requests and sends no telemetry. The demo
  galleries load one web font.

## Roadmap

- [x] 54 charts, HTML and React outputs, English and Vietnamese labels
- [x] `metric-insights`: unusual days, big changes and their driver in the metric tree (`insights` chart)
- [x] [Product chart spec 1.0](spec/README.md): versioned JSON Schema, checked in CI
- [ ] A tool outside this repo that reads or writes the spec
- [x] [Dashboards that refresh on a schedule](docs/scheduled-dashboard.md) on your own GitHub Actions, published on GitHub Pages or Cloudflare Pages
- [ ] Community dashboard templates by industry, with shared tests
- [ ] Shared query bar (event, filters, breakdown, date range) as a runtime component
- [ ] `kpi-tree` with automatic layout for any tree
- [ ] Guides for shaping PostHog, GA4, SQL and CSV results into specs
- [ ] More languages, through `tools/i18n/`

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for how the code is
organized, how to add a chart, and the checks to run.

## License

[MIT](LICENSE)
