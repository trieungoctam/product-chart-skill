// Renders every chart twice (built-in sample, then the same sample passed in as user JSON)
// at phone and desktop widths, and fails on script errors, empty charts or horizontal overflow.
// Usage: npm test            (uses the `puppeteer` package)
//        PUPPETEER_EXECUTABLE_PATH=/path/to/chrome npm test
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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

const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head>
<body style="margin:0;padding:12px;background:var(--bg)"><div class="pchart-grid" id="g"></div><script>${js}<\/script>
<script>
const g=document.getElementById('g');window.__fail=[];
for(const n of ProductCharts.names()){
  for(const mode of ['sample','json']){
    const box=document.createElement('div');box.className='pchart span-12';g.appendChild(box);
    try{
      if(mode==='sample')ProductCharts.mount(box,{chart:n});
      else ProductCharts.mount(box,{chart:n,title:n+' (json)',data:JSON.parse(JSON.stringify(ProductCharts.sample(n)))});
    }catch(e){window.__fail.push(n+' '+mode+': '+e.message)}
  }
}
<\/script></body></html>`;

const browser = await puppeteer.launch(launch);
let failed = 0;
for (const width of [375, 1280]) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 900, isMobile: width < 500, hasTouch: width < 500 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setContent(html, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 1200));
  const r = await page.evaluate(() => {
    const W = innerWidth, bad = [...window.__fail];
    document.querySelectorAll('.pchart-card').forEach(card => {
      const plot = card.querySelector('.plot'), name = card.dataset.chart;
      if (!plot || !plot.children.length) bad.push(name + ': empty');
      if (/Không vẽ được/.test(plot.textContent)) bad.push(name + ': ' + plot.textContent.slice(0, 120));
    });
    const over = document.documentElement.scrollWidth > W + 1;
    return { bad, over, count: document.querySelectorAll('.pchart-card').length };
  });
  const issues = [...errors.map(e => 'script error: ' + e), ...r.bad, ...(r.over ? ['page wider than viewport'] : [])];
  console.log(`${width}px: ${r.count} charts rendered, ${issues.length} problem(s)`);
  issues.forEach(i => console.log('  - ' + i));
  failed += issues.length;
  await page.close();
}
await browser.close();
if (failed) { console.error(`FAILED with ${failed} problem(s)`); process.exit(1); }
console.log('OK');
