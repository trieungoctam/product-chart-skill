// Hovers and clicks every element of every chart (built-in samples), switches to dark mode,
// and fails on any script error. Usage: npm run test:interact (same browser options as smoke.mjs)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
let puppeteer;
try { puppeteer = (await import('puppeteer')).default; } catch { puppeteer = (await import('puppeteer-core')).default; }
let launch = { headless: true, args: ['--no-sandbox'] };
if (process.env.PUPPETEER_EXECUTABLE_PATH) launch.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
if (process.env.PCHART_CHROMIUM === 'sparticuz') {
  const chromium = (await import('@sparticuz/chromium')).default;
  launch = { headless: true, args: chromium.args, executablePath: await chromium.executablePath() };
}
const css = readFileSync(path.join(root, 'skills/product-charts/assets/product-charts.css'), 'utf8');
const b = await puppeteer.launch(launch);
for (const file of ['product-charts.js', 'product-charts.vi.js']) {
  const js = readFileSync(path.join(root, 'skills/product-charts/assets', file), 'utf8');
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.setContent(`<!doctype html><html><head><style>${css}</style></head><body><div class="pchart-grid" id="g"></div><script>${js}<\/script></body></html>`);
  const clicked = await p.evaluate(async () => {
    const g = document.getElementById('g');
    for (const n of ProductCharts.names()) { const d = document.createElement('div'); d.className = 'pchart span-12'; g.appendChild(d); ProductCharts.mount(d, { chart: n }); }
    await new Promise(r => setTimeout(r, 300));
    let k = 0;
    for (const el of [...document.querySelectorAll('.pchart *')]) {
      const r = el.getBoundingClientRect();
      const o = { bubbles: true, clientX: r.x + 2, clientY: r.y + 2, pointerType: 'mouse' };
      for (const t of ['pointerenter', 'pointermove', 'mouseover', 'mousemove']) el.dispatchEvent(new PointerEvent(t, o));
      if (el.matches('button,[role=button]')) { el.click(); k++; }
      el.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
    }
    ProductCharts.setTheme('dark');
    return k;
  });
  await new Promise(r => setTimeout(r, 300));
  console.log(`${file}: ${clicked} buttons pressed, ${errs.length} script error(s)`);
  errs.forEach(e => failures.push(`${file}: ${e}`));
  await p.close();
}
await b.close();
if (failures.length) { console.error(failures.slice(0, 20).join('\n')); process.exit(1); }
console.log('OK');
