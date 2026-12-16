# Single HTML output

`scripts/build_html.py spec.json out.html` writes one file with the CSS, the runtime and the data
inline. It makes no network requests, so it opens from disk, in email attachments and in chat previews.

Without Python, write the same structure by hand:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>/* paste assets/pm-charts.css here */</style>
</head>
<body style="margin:0;background:var(--bg)">
<main style="max-width:1240px;margin:0 auto;padding:24px 16px">
  <div class="pmc-grid">
    <div class="pmc span-8" data-pm-chart="line" data-pm-title="DAU by platform" data-pm-question="Is growth coming from every platform?">
      <script type="application/json">{"dates":["2026-12-01","2026-12-02"],"series":[{"name":"iOS","values":[4600,4700]}]}</script>
    </div>
    <div class="pmc span-4" data-pm-chart="donut" data-pm-title="Share by platform">
      <script type="application/json">[{"name":"iOS","value":128000},{"name":"Web","value":45000}]</script>
    </div>
  </div>
</main>
<script>/* paste assets/pm-charts.js here (or pm-charts.vi.js for Vietnamese) */</script>
</body>
</html>
```

Every element with `data-pm-chart` is drawn when the page loads. Attributes: `data-pm-title`,
`data-pm-question`, `data-pm-note` (text), `data-pm-height` (px), `data-pm-compare` (`true`/`false`).
An element with no JSON draws the built-in sample, which is handy for a first draft.

JavaScript API, for pages that load data later:

```js
const chart = PMCharts.mount('#signups', { chart: 'line', title: 'Signups', data });
chart.update(newData);          // redraw with new data
PMCharts.setTheme('dark');      // 'light' | 'dark' | 'auto'
PMCharts.list();                // names, titles and data shapes
PMCharts.sample('funnel');      // the sample data for a chart
```
