# product-chart-skill

Agent skills that let any AI coding agent draw clean product-analytics charts and dashboards for PMs:
KPI cards, trends, funnels, MECE funnels, cohort retention, flows, KPI and metric trees, distributions,
goals, A/B tests, anomalies, forecasts and more. **53 charts, one dependency-free runtime, two outputs**:
a single self-contained HTML file, or React components.

The agent never writes chart code. It picks a chart from the catalog, shapes the data like the
chart's JSON sample, and builds the page. Charts come out consistent, responsive (phone, tablet,
desktop), with light and dark mode and a color-blind-safe palette.

![Weekly product review built from a JSON spec](docs/images/weekly-review.jpg)

![Company KPI tree: goal, drivers, strategies and input metrics on one canvas](docs/images/kpi-tree.jpg)

## What's inside

```
skills/
  pm-charts/              core skill: workflow, runtime, catalog, samples, HTML builder, React wrapper
    SKILL.md
    assets/pm-charts.js   runtime with English labels (pm-charts.vi.js: Vietnamese)
    assets/pm-charts.css
    assets/react/PmChart.tsx
    references/           chart-catalog.md, style-guide.md, samples/<chart>.json, html/react notes
    scripts/build_html.py spec.json -> one HTML file (Python standard library only)
  analytics-dashboard/    topic skills: each lists its charts and points to pm-charts
  trend-insights/  breakdown-table/  funnel/  retention/  flows/
  metric-tree/  distribution/  goals-experiments/  advanced-analysis/
demo/index.html           gallery of every chart with sample data (demo/index.vi.html: Vietnamese)
examples/                 weekly-review (spec + built HTML), react (App.tsx)
tests/                    smoke and interaction tests in a headless browser
tools/                    build scripts (runtime, catalog, docs, translations)
```

Open `demo/index.html` in a browser to see every chart. No build step, no network.

## Install

Paste this prompt into your agent (Claude Code, Codex, Cursor, Gemini CLI or another). The agent
downloads the repo, puts the skills where it reads them, builds one test chart and tells you what it did.

```text
Install the product-chart-skill agent skills for me from https://github.com/trieungoctam/product-chart-skill (MIT license).

1. Get the repo: run `git clone --depth 1 https://github.com/trieungoctam/product-chart-skill.git` in a temporary folder. If git isn't available, download https://github.com/trieungoctam/product-chart-skill/archive/refs/heads/main.zip and unzip it.
2. Install the skills for the agent you are:
   - Claude Code: copy every folder inside `skills/` into `~/.claude/skills/` so the skills work in all my projects. If I said I only want them in this project, use `.claude/skills/` in this project instead.
   - Any other agent (Codex, Cursor, Gemini CLI, Copilot and others): copy the `skills/` folder into the root of this project, then add this line to `AGENTS.md` (or your own rules file), creating it if needed:
     For charts and dashboards, follow skills/pm-charts/SKILL.md.
   Keep all skill folders side by side, because the topic skills link to `../pm-charts`. If a folder with the same name already exists and didn't come from this repo, ask me before you replace it.
3. Check the install: list the installed skill folders (there should be 11, including `pm-charts`). Then build one test chart: write a `spec.json` containing `{"title": "Install check", "charts": [{"chart": "funnel", "span": 12, "data": <the contents of pm-charts/references/samples/funnel.json>}]}` and run `python3 <skills folder>/pm-charts/scripts/build_html.py spec.json install-check.html`. It needs only Python 3.
4. Delete the temporary clone and `spec.json`. Then tell me where you installed the skills, list them, and give me the path to `install-check.html` so I can open it.
5. Read `pm-charts/SKILL.md` so you know how to draw charts with these skills from now on.
```

<details>
<summary>Manual install</summary>

**Claude Code** (personal skills, available in every project):

```bash
git clone https://github.com/trieungoctam/product-chart-skill.git
mkdir -p ~/.claude/skills
cp -r product-chart-skill/skills/* ~/.claude/skills/
```

For one project only, copy into `.claude/skills/` inside that project instead. Keep the folders side
by side: the topic skills point to `../pm-charts`.

**Claude apps with custom skills**: zip `skills/pm-charts` (and any topic skills you want) and upload
each folder as a skill.

**Other agents** (Codex, Cursor, Gemini CLI, Copilot and others): copy `skills/` into your repo and add
one line to your `AGENTS.md` or rules file:

```
For charts and dashboards, follow skills/pm-charts/SKILL.md.
```

</details>

## Quick start

Ask your agent, for example:

> Build a weekly review dashboard from `events.csv`: DAU, signups, signup to paid funnel and weekly retention.

Or do it yourself:

```bash
python3 skills/pm-charts/scripts/build_html.py examples/weekly-review/spec.json dashboard.html
```

A spec is a list of charts with their data:

```json
{
  "title": "Weekly product review",
  "charts": [
    {"chart": "kpi-card", "span": 3, "title": "Daily active users",
     "data": {"label": "Avg per day", "display": "9.4K", "cur": 263000, "prev": 241000, "spark": [9202, 9932, 10403]}},
    {"chart": "funnel", "span": 12, "title": "Signup to paid",
     "data": {"steps": [{"name": "Sign up", "count": 6120, "time": ""}, {"name": "Paid", "count": 402, "time": "2.1 days"}]}}
  ]
}
```

In plain HTML, any element with `data-pm-chart` is drawn on load:

```html
<div class="pmc span-6" data-pm-chart="donut" data-pm-title="Share by platform">
  <script type="application/json">[{"name":"iOS","value":128000},{"name":"Web","value":45000}]</script>
</div>
```

In React:

```tsx
import { PmChart, PmGrid } from './pm-charts/react/PmChart';

<PmGrid>
  <PmChart chart="line" span={8} title="DAU by platform" data={trend} />
  <PmChart chart="donut" span={4} title="Share by platform" data={share} />
</PmGrid>
```

## Charts

| Group | Charts |
|---|---|
| Dashboard | kpi-card, trend-line, funnel-compact, donut, retention-compact |
| Trends | line, stacked-area, column, stacked-column, bar, pie, big-number, percent-stacked, cumulative-vs-target, frequency, lifecycle |
| Tables | breakdown-table, region-table, metric-list |
| Funnels | funnel, mece-funnel, mece-funnel-tree, conversion-trend, time-to-convert |
| Retention | retention-grid, retention-curve, retention-compare |
| Flows | sankey, user-timeline |
| Trees | kpi-tree, metric-tree |
| Distribution | heatmap, histogram, bubble, box-plot, signals |
| Goals and experiments | goal-progress, bullet, gauge, waterfall, before-after, experiment |
| Advanced | anomaly, forecast, calendar-heatmap, small-multiples, pareto, treemap, engagement-matrix, behavior-threshold, ltv-curves, attribution, dumbbell |

Details and data shapes: [skills/pm-charts/references/chart-catalog.md](skills/pm-charts/references/chart-catalog.md).

**Metric tree**: a North Star metric split into child metrics by + and × formulas, with each child's share of the change.

![North Star metric tree](docs/images/metric-tree.jpg)

**Funnels**: step funnel with drop-off and time between steps, and a MECE funnel where every step adds up to 100%.

![Step funnel and MECE funnel](docs/images/funnels.jpg)

**Retention and flows**: cohort retention grid and a flow of what users do after sign up.

![Cohort retention grid and flow after sign up](docs/images/retention-flows.jpg)

**Advanced analysis**: anomaly band, forecast, calendar heatmap, Pareto, treemap and more.

![Advanced analysis charts](docs/images/advanced.jpg)

## Development

```bash
npm install            # puppeteer, for the tests
npm run build          # runtime (en + vi), samples, catalog, topic skills, example
npm test               # renders all 53 charts at 375px and 1280px, then hovers and clicks everything
```

The Vietnamese gallery `demo/index.vi.html` is the source of every renderer. `tools/build_runtime.py`
makes the English gallery with `tools/i18n/en.json` and builds both runtimes from them. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## Design and data notes

- Original look. The pack covers the same kinds of charts PMs know from analytics tools, drawn in its
  own style. It does not copy any vendor's branding, icons, colors or screens.
- Sample data is generated for a fictional learning app. Replace it with yours; never ship sample numbers.
- No telemetry, no network requests, no external fonts.

## Roadmap

- Shared query bar (event, filters, breakdown, date range) as a runtime component
- `kpi-tree` with automatic layout for any tree
- More locales; contributions welcome through `tools/i18n/`

## License

MIT, see [LICENSE](LICENSE).

---

## Tiếng Việt

**product-chart-skill** là bộ Agent Skill giúp agent AI (Claude Code, Codex, Cursor...) vẽ chart phân tích
sản phẩm đẹp và nhất quán cho PM: thẻ KPI, xu hướng, funnel, funnel MECE, retention theo cohort, luồng
người dùng, cây KPI và cây chỉ số, phân bố, mục tiêu, thử nghiệm A/B, ngày bất thường, dự báo... Tổng
cộng 53 chart, xuất ra một file HTML chạy độc lập hoặc component React.

Agent không phải tự viết code vẽ chart: chọn chart trong danh mục, đưa dữ liệu theo đúng dạng file mẫu
JSON của chart đó, rồi dựng trang. Chart tự co giãn theo điện thoại, máy tính bảng, máy tính, có chế độ
tối và bảng màu dễ phân biệt cho người mù màu.

![Bản điện thoại, chế độ tối](docs/images/weekly-review-phone.jpg)

![Cây KPI của công ty](docs/images/kpi-tree.jpg)

**Cài đặt**: dán prompt này vào agent (Claude Code, Codex, Cursor, Gemini CLI...). Agent sẽ tự tải repo,
đặt skill đúng chỗ, dựng thử một chart và báo lại đã làm gì.

```text
Cài giúp tôi bộ agent skill product-chart-skill từ https://github.com/trieungoctam/product-chart-skill (giấy phép MIT).

1. Lấy repo: chạy `git clone --depth 1 https://github.com/trieungoctam/product-chart-skill.git` trong một thư mục tạm. Nếu máy không có git, tải https://github.com/trieungoctam/product-chart-skill/archive/refs/heads/main.zip rồi giải nén.
2. Cài skill theo đúng loại agent của bạn:
   - Claude Code: chép mọi thư mục bên trong `skills/` vào `~/.claude/skills/` để dùng được ở mọi dự án. Nếu tôi đã nói chỉ cài cho dự án này, chép vào `.claude/skills/` của dự án này.
   - Agent khác (Codex, Cursor, Gemini CLI, Copilot...): chép thư mục `skills/` vào thư mục gốc của dự án này, rồi thêm dòng sau vào `AGENTS.md` (hoặc file rules của bạn), tạo file nếu chưa có:
     For charts and dashboards, follow skills/pm-charts/SKILL.md.
   Để các thư mục skill nằm cạnh nhau, vì các skill theo chủ đề trỏ tới `../pm-charts`. Nếu đã có thư mục trùng tên mà không phải từ repo này, hỏi tôi trước khi thay.
3. Kiểm tra: liệt kê các thư mục skill đã cài (phải có 11, trong đó có `pm-charts`). Sau đó dựng thử một chart: tạo `spec.json` với nội dung `{"title": "Install check", "lang": "vi", "charts": [{"chart": "funnel", "span": 12, "data": <nội dung file pm-charts/references/samples/funnel.json>}]}` rồi chạy `python3 <thư mục skills>/pm-charts/scripts/build_html.py spec.json install-check.html`. Chỉ cần Python 3.
4. Xoá thư mục clone tạm và `spec.json`. Báo lại cho tôi đã cài skill vào đâu, danh sách skill, và đường dẫn tới `install-check.html` để tôi mở xem.
5. Đọc `pm-charts/SKILL.md` để từ giờ biết cách vẽ chart bằng bộ skill này.
```

<details>
<summary>Cài tay</summary>

**Cài cho Claude Code**

```bash
git clone https://github.com/trieungoctam/product-chart-skill.git
mkdir -p ~/.claude/skills
cp -r product-chart-skill/skills/* ~/.claude/skills/
```

**Agent khác**: chép thư mục `skills/` vào repo và thêm vào `AGENTS.md` một dòng
`For charts and dashboards, follow skills/pm-charts/SKILL.md.`

</details>

**Nhãn tiếng Việt**: đặt `"lang": "vi"` trong spec của `build_html.py`, hoặc dùng `assets/pm-charts.vi.js`
thay cho `pm-charts.js`. Số và ngày sẽ theo kiểu Việt Nam.

**Xem toàn bộ chart**: mở `demo/index.vi.html` (tiếng Việt) hoặc `demo/index.html` (tiếng Anh).

**Ví dụ câu lệnh cho agent**

> Dựng dashboard review tuần từ file `events.csv`: DAU, số đăng ký, funnel đăng ký đến trả phí và retention theo tuần, nhãn tiếng Việt.

Nguyên tắc: không bịa số, chỉ thêm `previous` khi thật sự có số kỳ trước, mỗi chart trả lời một câu hỏi.
Giấy phép MIT.
