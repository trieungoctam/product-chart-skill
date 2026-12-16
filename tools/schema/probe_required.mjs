// Finds which data fields each chart cannot draw without.
// For every chart it takes the built-in sample, removes one field at a time (from every item of a list),
// mounts the chart, and marks the field required when the chart throws, draws nothing, or draws NaN/undefined.
// Writes tools/schema/required.json, which tools/schema/gen_schema.py reads.
// Usage: node tools/schema/probe_required.mjs   (PCHART_CHROMIUM=sparticuz on machines without Chrome)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const js = readFileSync(path.join(root, 'skills/product-charts/assets/product-charts.js'), 'utf8');
const css = readFileSync(path.join(root, 'skills/product-charts/assets/product-charts.css'), 'utf8');

let puppeteer;
try { puppeteer = (await import('puppeteer')).default; }
catch { puppeteer = (await import('puppeteer-core')).default; }
let launch = { headless: true, args: ['--no-sandbox'] };
if (process.env.PUPPETEER_EXECUTABLE_PATH) launch.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
if (process.env.PCHART_CHROMIUM === 'sparticuz') {
  const chromium = (await import('@sparticuz/chromium')).default;
  launch = { headless: true, args: chromium.args, executablePath: await chromium.executablePath() };
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head>
<body style="margin:0;width:1100px"><div class="pchart-grid" id="g"></div><script>${js}<\/script></body></html>`;

const browser = await puppeteer.launch(launch);
const page = await browser.newPage();
await page.setViewport({ width: 1100, height: 900 });
await page.setContent(html, { waitUntil: 'load' });
const result = await page.evaluate(() => {
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  // paths: [] = top object; ['steps'] = items of top.steps; ['groups','children'] = items of top.groups[].children
  function itemsAt(data, p) {
    let cur = [data];
    for (const k of p) cur = cur.flatMap(o => (k === '[]' ? o : o[k]) || []);
    return cur.filter(isObj);
  }
  function paths(sample) {
    const out = [];
    const walk = (p, depth) => {
      const items = itemsAt(sample, p);
      if (!items.length) return;
      out.push(p);
      if (depth >= 2) return;
      const keys = new Set(items.flatMap(o => Object.keys(o)));
      for (const k of keys) if (items.some(o => Array.isArray(o[k]) && o[k].some(isObj))) walk([...p, k], depth + 1);
    };
    walk(Array.isArray(sample) ? ['[]'] : [], 0);
    return out;
  }
  function bad(data, name) {
    const g = document.getElementById('g');
    const box = document.createElement('div'); box.className = 'pchart span-12'; g.appendChild(box);
    let why = '';
    try { ProductCharts.mount(box, { chart: name, data }); } catch (e) { why = 'throws: ' + e.message; }
    const plot = box.querySelector('.plot');
    if (!why && (!plot || !plot.children.length)) why = 'empty';
    if (!why && /Could not draw/.test(plot.textContent)) why = plot.textContent.slice(0, 100);
    if (!why && /\bNaN\b|undefined/.test(plot.textContent)) why = 'text shows NaN or undefined';
    if (!why) for (const el of plot.querySelectorAll('*')) for (const a of el.attributes) if (/\bNaN\b|undefined/.test(a.value)) { why = 'draws NaN'; break; }
    box.remove();
    return why;
  }
  const out = {};
  for (const name of ProductCharts.names()) {
    const sample = ProductCharts.sample(name);
    const base = bad(JSON.parse(JSON.stringify(sample)), name);
    const res = { baseline: base || 'ok', required: {} };
    for (const p of paths(sample)) {
      const keys = [...new Set(itemsAt(sample, p).flatMap(o => Object.keys(o)))];
      const req = [];
      for (const k of keys) {
        const copy = JSON.parse(JSON.stringify(sample));
        itemsAt(copy, p).forEach(o => delete o[k]);
        const why = bad(copy, name);
        if (why) req.push(k);
      }
      res.required[p.join('.') || '.'] = req;
    }
    out[name] = res;
  }
  return out;
});
await browser.close();
writeFileSync(path.join(root, 'tools/schema/required.json'), JSON.stringify(result, null, 1) + '\n');
const badBase = Object.entries(result).filter(([, r]) => r.baseline !== 'ok');
console.log(`probed ${Object.keys(result).length} charts; baseline problems: ${badBase.length}`);
badBase.forEach(([n, r]) => console.log('  - ' + n + ': ' + r.baseline));
