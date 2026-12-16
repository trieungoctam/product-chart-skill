<div align="center">

# product-chart-skill

**Bộ agent skill giúp mọi AI agent vẽ chart và dashboard phân tích sản phẩm đẹp, nhất quán.**

<a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2f6feb"></a>
<img alt="13 skills" src="https://img.shields.io/badge/skills-13-2f6feb">
<img alt="54 charts" src="https://img.shields.io/badge/charts-54-2f6feb">
<a href="spec/README.md"><img alt="Spec 1.0" src="https://img.shields.io/badge/spec-1.0-2f6feb"></a>
<a href="https://github.com/trieungoctam/product-chart-skill/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/trieungoctam/product-chart-skill/actions/workflows/ci.yml/badge.svg"></a>
<img alt="Runtime dependencies: 0" src="https://img.shields.io/badge/runtime%20dependencies-0-2f9e5b">
<img alt="Output: HTML and React" src="https://img.shields.io/badge/output-HTML%20%7C%20React-6e7781">
<img alt="Labels: English and Vietnamese" src="https://img.shields.io/badge/labels-EN%20%7C%20VI-6e7781">

[English](README.md) · **Tiếng Việt**

<img src="docs/images/weekly-review.jpg" alt="Dashboard review tuần dựng từ một spec JSON" width="860">

</div>

<p align="center">
  <a href="#bắt-đầu-nhanh">Bắt đầu nhanh</a> ·
  <a href="#tính-năng">Tính năng</a> ·
  <a href="#danh-mục-chart">Danh mục chart</a> ·
  <a href="#agent-hỗ-trợ">Agent hỗ trợ</a> ·
  <a href="#cách-dùng">Cách dùng</a> ·
  <a href="#phát-triển">Phát triển</a> ·
  <a href="#lộ-trình">Lộ trình</a> ·
  <a href="https://trieungoctam.github.io/product-chart-skill/">Demo dashboard chạy thật</a>
</p>

## Vì sao cần bộ skill này

PM nhờ agent dựng dashboard hằng tuần, và mỗi lần chart ra một kiểu: chọn sai dạng chart cho câu hỏi,
số liệu đoán mò, bố cục vỡ trên điện thoại. Bộ skill này cho agent một bộ công cụ cố định.

- **Agent không phải tự viết code vẽ chart.** Agent chọn chart trong danh mục, đưa dữ liệu về đúng dạng
  file mẫu JSON của chart đó, rồi dựng trang.
- **Kết quả nhất quán.** Một bộ vẽ cho mọi chart, cùng phong cách, có chế độ sáng và tối, bảng màu dễ phân
  biệt cho người mù màu, hiển thị tốt trên điện thoại, máy tính bảng và máy tính.
- **Chạy ở nơi agent làm việc.** Một file HTML độc lập, hoặc component React, từ cùng một spec.

## Bắt đầu nhanh

**1. Cài đặt.** Dán prompt này vào agent (Claude Code, Codex, Cursor, Gemini CLI...). Agent sẽ tự tải
repo, đặt skill đúng chỗ, dựng thử một chart và báo lại đã làm gì.

```text
Cài giúp tôi bộ agent skill product-chart-skill từ https://github.com/trieungoctam/product-chart-skill (giấy phép MIT).

1. Lấy repo: chạy `git clone --depth 1 https://github.com/trieungoctam/product-chart-skill.git` trong một thư mục tạm. Nếu máy không có git, tải https://github.com/trieungoctam/product-chart-skill/archive/refs/heads/main.zip rồi giải nén.
2. Cài skill theo đúng loại agent của bạn:
   - Claude Code: chép mọi thư mục bên trong `skills/` vào `~/.claude/skills/` để dùng được ở mọi dự án. Nếu tôi đã nói chỉ cài cho dự án này, chép vào `.claude/skills/` của dự án này.
   - Agent khác (Codex, Cursor, Gemini CLI, Copilot...): chép thư mục `skills/` vào thư mục gốc của dự án này, rồi thêm dòng sau vào `AGENTS.md` (hoặc file rules của bạn), tạo file nếu chưa có:
     For charts and dashboards, follow skills/product-charts/SKILL.md.
     To explain why a metric changed, follow skills/metric-insights/SKILL.md.
     For a dashboard that refreshes itself on a schedule, follow skills/scheduled-dashboard/SKILL.md.
   Để các thư mục skill nằm cạnh nhau, vì các skill theo chủ đề trỏ tới `../product-charts`. Nếu đã có thư mục trùng tên mà không phải từ repo này, hỏi tôi trước khi thay.
3. Kiểm tra: liệt kê các thư mục skill đã cài (phải có 13, trong đó có `product-charts`, `metric-insights` và `scheduled-dashboard`). Sau đó dựng thử một chart: tạo `spec.json` với nội dung `{"title": "Install check", "lang": "vi", "charts": [{"chart": "funnel", "span": 12, "data": <nội dung file product-charts/references/samples/funnel.json>}]}` rồi chạy `python3 <thư mục skills>/product-charts/scripts/build_html.py spec.json install-check.html`. Chỉ cần Python 3.
4. Xoá thư mục clone tạm và `spec.json`. Báo lại cho tôi đã cài skill vào đâu, danh sách skill, và đường dẫn tới `install-check.html` để tôi mở xem.
5. Đọc `product-charts/SKILL.md` để từ giờ biết cách vẽ chart bằng bộ skill này.
```

<details>
<summary><b>Cài tay</b></summary>

<br>

**Claude Code** (cài cho mọi dự án):

```bash
git clone https://github.com/trieungoctam/product-chart-skill.git
mkdir -p ~/.claude/skills
cp -r product-chart-skill/skills/* ~/.claude/skills/
```

Chỉ cài cho một dự án: chép vào `.claude/skills/` của dự án đó. Để các thư mục nằm cạnh nhau, vì các
skill theo chủ đề trỏ tới `../product-charts`.

**Agent khác**: chép thư mục `skills/` vào repo và thêm các dòng sau vào `AGENTS.md` hoặc file rules:

```text
For charts and dashboards, follow skills/product-charts/SKILL.md.
To explain why a metric changed, follow skills/metric-insights/SKILL.md.
For a dashboard that refreshes itself on a schedule, follow skills/scheduled-dashboard/SKILL.md.
```

</details>

**2. Nhờ agent dựng dashboard.** Ví dụ:

> Dựng dashboard review tuần từ file `events.csv`: DAU, số đăng ký, funnel đăng ký đến trả phí và retention theo tuần, nhãn tiếng Việt.

## Tính năng

| | |
|---|---|
| **54 chart trong 11 nhóm** | Thẻ KPI, xu hướng, bảng, funnel, funnel MECE, retention, luồng người dùng, cây KPI và cây chỉ số, phân bố, mục tiêu, A/B test, ngày bất thường, dự báo, giải thích số liệu |
| **13 skill** | Một skill lõi (`product-charts`), 10 skill theo chủ đề chỉ cho agent chart nào trả lời câu hỏi nào, `metric-insights` và `scheduled-dashboard` |
| **Giải thích số liệu** | `metric-insights` tìm ngày bất thường và thay đổi lớn, rồi lần theo cây chỉ số tới chỉ số con gây ra chúng |
| **Hai đầu ra, một bộ vẽ** | Một file HTML không cần build, không cần mạng, hoặc component React `ProductChart` / `ProductChartGrid` kèm kiểu TypeScript |
| **Tự cập nhật** | `scheduled-dashboard` dựng lại trang mỗi ngày bằng GitHub Actions của bạn và đăng lên GitHub Pages hoặc Cloudflare Pages: không cần server, dữ liệu từ truy vấn của bạn |
| **Spec mở** | Định dạng dashboard là một JSON Schema có phiên bản, công bố công khai ([Product chart spec 1.0](spec/README.vi.md)), công cụ khác đọc và ghi được; mọi spec được kiểm tra trước khi dựng |
| **Spec JSON vào, trang ra** | Mỗi chart có một file mẫu JSON; agent làm theo đúng dạng đó nên dữ liệu và chart luôn khớp |
| **Co giãn theo màn hình** | Lưới 12 cột tự xếp lại cho điện thoại, máy tính bảng và máy tính; chart rộng cuộn trong thẻ |
| **Chế độ sáng và tối** | Đổi theme và màu thương hiệu bằng CSS variables |
| **Tương tác** | Tooltip, bật tắt series, mở và thu gọn cây, kéo và phóng to canvas cây KPI |
| **Tiếng Anh và tiếng Việt** | Nhãn, số và ngày theo ngôn ngữ đã chọn (`"lang": "vi"`) |
| **Có kiểm thử** | Mọi chart được vẽ ở 375px và 1280px, mọi nút được bấm thử trên trình duyệt chạy ẩn |

## Danh mục chart

<img src="docs/images/kpi-tree.jpg" alt="Cây KPI của công ty: mục tiêu, động lực, chiến lược và chỉ số đầu vào trên một canvas" width="100%">

<p align="center"><sub>Cây KPI của công ty (<code>kpi-tree</code>): mục tiêu, động lực, chiến lược và chỉ số đầu vào trên một canvas.</sub></p>

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/analytics-dashboard/SKILL.md"><img src="docs/images/catalog/dashboard.jpg" alt="Tổng quan" width="100%"></a>
      <br><b>Tổng quan</b> · <code>analytics-dashboard</code>
      <br><sub>kpi-card, trend-line, funnel-compact, donut, retention-compact</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/trend-insights/SKILL.md"><img src="docs/images/catalog/trends.jpg" alt="Xu hướng" width="100%"></a>
      <br><b>Xu hướng</b> · <code>trend-insights</code>
      <br><sub>line, stacked-area, column, stacked-column, bar, pie, big-number, percent-stacked, cumulative-vs-target, frequency, lifecycle</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/breakdown-table/SKILL.md"><img src="docs/images/catalog/tables.jpg" alt="Bảng" width="100%"></a>
      <br><b>Bảng</b> · <code>breakdown-table</code>
      <br><sub>breakdown-table, region-table, metric-list</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/funnel/SKILL.md"><img src="docs/images/catalog/funnels.jpg" alt="Funnel" width="100%"></a>
      <br><b>Funnel</b> · <code>funnel</code>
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
      <a href="skills/flows/SKILL.md"><img src="docs/images/catalog/flows.jpg" alt="Luồng người dùng" width="100%"></a>
      <br><b>Luồng người dùng</b> · <code>flows</code>
      <br><sub>sankey, user-timeline</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/metric-tree/SKILL.md"><img src="docs/images/catalog/trees.jpg" alt="Cây KPI và cây chỉ số" width="100%"></a>
      <br><b>Cây KPI và cây chỉ số</b> · <code>metric-tree</code>
      <br><sub>kpi-tree, metric-tree</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/distribution/SKILL.md"><img src="docs/images/catalog/distribution.jpg" alt="Phân bố" width="100%"></a>
      <br><b>Phân bố</b> · <code>distribution</code>
      <br><sub>heatmap, histogram, bubble, box-plot, signals</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/goals-experiments/SKILL.md"><img src="docs/images/catalog/experiments.jpg" alt="Mục tiêu và thử nghiệm" width="100%"></a>
      <br><b>Mục tiêu và thử nghiệm</b> · <code>goals-experiments</code>
      <br><sub>goal-progress, bullet, gauge, waterfall, before-after, experiment</sub>
    </td>
    <td width="50%" valign="top">
      <a href="skills/advanced-analysis/SKILL.md"><img src="docs/images/catalog/advanced.jpg" alt="Phân tích nâng cao" width="100%"></a>
      <br><b>Phân tích nâng cao</b> · <code>advanced-analysis</code>
      <br><sub>anomaly, forecast, calendar-heatmap, small-multiples, pareto, treemap, engagement-matrix, behavior-threshold, ltv-curves, attribution, dumbbell</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/metric-insights/SKILL.md"><img src="docs/images/catalog/insights.jpg" alt="Giải thích số liệu: điều gì thay đổi và vì sao" width="100%"></a>
      <br><b>Giải thích số liệu: điều gì thay đổi và vì sao</b> · <code>metric-insights</code>
      <br><sub>insights, plus scripts/analyze.py</sub>
    </td>
  </tr>
</table>

Danh sách đầy đủ, dạng dữ liệu và khi nào dùng từng chart: [chart-catalog.md](skills/product-charts/references/chart-catalog.md).
Xem tất cả: mở [`demo/index.vi.html`](demo/index.vi.html) trong trình duyệt.

<details>
<summary><b>Thêm ảnh</b></summary>

<br>

![Cây chỉ số North Star](docs/images/metric-tree.jpg)

![Funnel các bước và funnel MECE](docs/images/funnels.jpg)

![Bảng retention theo cohort và luồng sau khi đăng ký](docs/images/retention-flows.jpg)

![Các chart phân tích nâng cao](docs/images/advanced.jpg)

![Bản điện thoại, chế độ tối](docs/images/weekly-review-phone.jpg)

</details>

## Agent hỗ trợ

| Agent | Đặt skill ở đâu | Agent tìm skill bằng cách nào |
|---|---|---|
| Claude Code | `~/.claude/skills/` (mọi dự án) hoặc `.claude/skills/` (một dự án) | Tự nạp từng `SKILL.md` theo tên và mô tả |
| Ứng dụng Claude có skill tuỳ chỉnh | Tải lên từng thư mục skill dạng zip | Như trên |
| Codex, Cursor, Gemini CLI, GitHub Copilot và các agent khác | `skills/` trong repo | Ba dòng trong `AGENTS.md` hoặc file rules trỏ tới `SKILL.md` của `product-charts`, `metric-insights` và `scheduled-dashboard` |

## Cách dùng

Spec là danh sách chart kèm dữ liệu, theo định dạng mở [Product chart spec 1.0](spec/README.vi.md).
Dựng thành một file HTML (spec được kiểm tra trước, lỗi được liệt kê kèm trường bị sai):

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

Thêm `"lang": "vi"` vào spec để có nhãn, số và ngày kiểu Việt Nam, hoặc dùng `assets/product-charts.vi.js` thay cho `product-charts.js`.

Trong HTML thường, phần tử nào có `data-pchart` sẽ được vẽ khi tải trang:

```html
<div class="pchart span-6" data-pchart="donut" data-pchart-title="Share by platform">
  <script type="application/json">[{"name":"iOS","value":128000},{"name":"Web","value":45000}]</script>
</div>
```

Trong React:

```tsx
import { ProductChart, ProductChartGrid } from './product-charts/react/ProductChart';

<ProductChartGrid>
  <ProductChart chart="line" span={8} title="DAU by platform" data={trend} />
  <ProductChart chart="donut" span={4} title="Share by platform" data={share} />
</ProductChartGrid>
```

Ví dụ đầy đủ: [`examples/weekly-review`](examples/weekly-review/spec.json) (spec) và [`examples/react`](examples/react/App.tsx).

### Giải thích điều gì thay đổi

Hỏi agent "vì sao giờ học tuần này giảm?", agent sẽ chạy `metric-insights` trên chính spec đó:

```bash
python3 skills/metric-insights/scripts/analyze.py spec.json --md                          # danh sách phát hiện
python3 skills/metric-insights/scripts/analyze.py spec.json --spec-out spec.insights.json # thêm thẻ insights
python3 skills/product-charts/scripts/build_html.py spec.insights.json dashboard.html
```

Script đánh dấu những ngày lệch xa so với cùng thứ trong 4 tuần trước, và những thay đổi lớn so với kỳ trước.
Với `metric-tree` có công thức `+` hoặc `×`, script chia mức thay đổi cho các chỉ số con rồi lần theo phần lớn
nhất xuống tới nguyên nhân. Trong React, truyền kết quả vào `<ProductChart chart="insights" data={insights} />`.
Thêm `--lang vi` để có câu giải thích tiếng Việt.

<img src="docs/images/insights.jpg" alt="Điều gì thay đổi và vì sao: ngày bất thường, thay đổi lớn và đường lần theo cây chỉ số" width="100%">

Ví dụ có cài sẵn vấn đề: [`examples/metric-insights`](examples/metric-insights/spec.json).

### Tự làm mới mỗi ngày

`scheduled-dashboard` thêm ba file vào repository của bạn: bước lấy dữ liệu (`dashboard/fetch.py`, truy vấn
của bạn), spec, và một workflow GitHub Actions chạy cả hai mỗi ngày rồi đăng trang lên GitHub Pages hoặc
Cloudflare Pages. Không có gì chạy ở phía dự án.

```bash
python3 skills/scheduled-dashboard/scripts/init.py --target duong/dan/toi/repo --lang vi --tz Asia/Ho_Chi_Minh
```

Trang ghi rõ giờ cập nhật, đặt thẻ "Điều gì thay đổi và vì sao" lên đầu, và lần chạy báo lỗi thay vì
đăng số cũ khi dữ liệu ngừng về. Hướng dẫn kèm prompt cho agent: [docs/scheduled-dashboard.vi.md](docs/scheduled-dashboard.vi.md).
Ví dụ: [`examples/scheduled-dashboard`](examples/scheduled-dashboard/spec.json), dựng lại mỗi ngày thành [demo chạy thật](https://trieungoctam.github.io/product-chart-skill/).

## Cấu trúc repo

```text
skills/
├── product-charts/                 skill lõi: quy trình, bộ vẽ, danh mục, dữ liệu mẫu, script dựng HTML, component React
│   ├── SKILL.md
│   ├── assets/                product-charts.js (EN), product-charts.vi.js (VI), product-charts.css, product-charts.d.ts, react/ProductChart.tsx
│   ├── references/            chart-catalog.md, style-guide.md, ghi chú HTML và React, samples/<chart>.json
│   ├── references/spec.schema.json   schema của spec, đi kèm skill
│   └── scripts/               build_html.py (spec.json → một file HTML), validate_spec.py (kiểm tra spec); chỉ cần Python 3
├── metric-insights/                tìm ngày bất thường và thay đổi lớn, giải thích qua cây chỉ số
│   └── scripts/analyze.py     spec.json → các phát hiện (dữ liệu cho chart insights), chỉ cần Python 3
├── scheduled-dashboard/            dashboard tự cập nhật: init.py (file khởi đầu), refresh.py (bước dựng), mẫu workflow
└── analytics-dashboard/ … advanced-analysis/   10 skill theo chủ đề, mỗi skill liệt kê chart và trỏ về product-charts
spec/                          Product chart spec 1.0: README, v1/product-chart-spec.schema.json, v1/charts.md
demo/                          gallery mọi chart (index.html tiếng Anh, index.vi.html tiếng Việt)
docs/                          hướng dẫn: scheduled-dashboard.md (EN), scheduled-dashboard.vi.md (VI), hình ảnh
examples/                      weekly-review và metric-insights (spec và HTML đã dựng), scheduled-dashboard (bước lấy dữ liệu và spec), react (App.tsx)
tests/                         kiểm thử vẽ và tương tác trên trình duyệt chạy ẩn, kiểm thử spec, kiểm thử phần giải thích trên dữ liệu cài sẵn lỗi
tools/                         script build: bộ vẽ, danh mục, tài liệu, bản dịch, schema (tools/schema/)
.github/workflows/ci.yml       chạy mọi kiểm tra ở mỗi lần push và pull request
.github/workflows/examples-scheduled-dashboard.yml   dựng lại examples/scheduled-dashboard mỗi ngày, như repo của người dùng
```

## Phát triển

```bash
npm install     # puppeteer, để chạy kiểm thử
npm run build   # bộ vẽ (EN + VI), dữ liệu mẫu, danh mục, skill theo chủ đề, các ví dụ
npm test        # kiểm tra schema của spec, vẽ cả 54 chart ở 375px và 1280px, rê chuột và bấm thử mọi thứ, rồi kiểm tra phần giải thích trên dữ liệu cài sẵn lỗi và dashboard tự cập nhật
```

Gallery tiếng Việt `demo/index.vi.html` là mã nguồn của mọi chart. `tools/build_runtime.py` dịch sang
gallery tiếng Anh bằng `tools/i18n/en.json` và dựng hai bộ vẽ từ đó.

## Nguyên tắc thiết kế

- **Giao diện riêng.** Bộ skill có các dạng chart PM quen dùng trong công cụ analytics, nhưng vẽ theo phong
  cách riêng, không sao chép thương hiệu, icon, màu hay màn hình của bất kỳ hãng nào.
- **Không bịa số.** Dữ liệu mẫu tự sinh cho một ứng dụng học trực tuyến giả định. Hãy thay bằng dữ liệu
  thật, và chỉ đưa số kỳ trước khi thật sự có.
- **Riêng tư.** Bộ vẽ không gửi request mạng nào và không thu thập dữ liệu sử dụng. Riêng hai trang gallery
  tải một web font.

## Lộ trình

- [x] 54 chart, đầu ra HTML và React, nhãn tiếng Anh và tiếng Việt
- [x] `metric-insights`: ngày bất thường, thay đổi lớn và chỉ số con gây ra trên cây chỉ số (chart `insights`)
- [x] [Product chart spec 1.0](spec/README.vi.md): JSON Schema có phiên bản, kiểm tra trong CI
- [ ] Một công cụ ngoài repo đọc hoặc ghi spec
- [x] [Dashboard tự cập nhật theo lịch](docs/scheduled-dashboard.vi.md) bằng GitHub Actions của bạn, đăng lên GitHub Pages hoặc Cloudflare Pages
- [ ] Mẫu dashboard theo ngành từ cộng đồng, kèm bộ kiểm thử chung
- [ ] Thanh truy vấn dùng chung (sự kiện, bộ lọc, chia theo, khoảng ngày) trong bộ vẽ
- [ ] `kpi-tree` tự xếp bố cục cho cây bất kỳ
- [ ] Hướng dẫn đưa kết quả từ PostHog, GA4, SQL, CSV về spec
- [ ] Thêm ngôn ngữ qua `tools/i18n/`

## Đóng góp

Rất hoan nghênh issue và pull request. Đọc [CONTRIBUTING.md](CONTRIBUTING.md) để biết cách tổ chức mã,
cách thêm chart và các bước kiểm tra.

## Giấy phép

[MIT](LICENSE)
