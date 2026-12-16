# Single HTML output

`scripts/build_html.py spec.json out.html` writes one file with the CSS, the runtime and the data
inline. It makes no network requests, so it opens from disk, in email attachments and in chat previews.

Without Python, write the same structure by hand:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>/* paste assets/product-charts.css here */</style>
</head>
<body style="margin:0;background:var(--bg)">
<main style="max-width:1240px;margin:0 auto;padding:24px 16px">
  <div class="pchart-grid">
    <div class="pchart span-8" data-pchart="line" data-pchart-title="DAU by platform" data-pchart-question="Is growth coming from every platform?">
      <script type="application/json">{"dates":["2026-12-01","2026-12-02"],"series":[{"name":"iOS","values":[4600,4700]}]}</script>
    </div>
    <div class="pchart span-4" data-pchart="donut" data-pchart-title="Share by platform">
      <script type="application/json">[{"name":"iOS","value":128000},{"name":"Web","value":45000}]</script>
    </div>
  </div>
</main>
<script>/* paste assets/product-charts.js here (or product-charts.vi.js for Vietnamese) */</script>
</body>
</html>
```

Every element with `data-pchart` is drawn when the page loads. Attributes: `data-pchart-title`,
`data-pchart-question`, `data-pchart-note` (text), `data-pchart-height` (px), `data-pchart-compare` (`true`/`false`).
An element with no JSON draws the built-in sample, which is handy for a first draft.

JavaScript API, for pages that load data later:

```js
const chart = ProductCharts.mount('#signups', { chart: 'line', title: 'Signups', data });
chart.update(newData);          // redraw with new data
ProductCharts.setTheme('dark');      // 'light' | 'dark' | 'auto'
ProductCharts.list();                // names, titles and data shapes
ProductCharts.sample('funnel');      // the sample data for a chart
ProductCharts.validate('funnel', data); // [] when data matches spec 1.0, else a list of problems
```

`mount()` and `update()` log a console warning when data does not match the spec. Pass
`validate: false` to `mount()` to skip the check.
