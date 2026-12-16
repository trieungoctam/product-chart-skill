// Regenerates skills/product-charts/references/samples/*.json and chart-index.json from the runtime.
// Usage: node tools/gen_catalog.mjs   (needs puppeteer, see tests/smoke.mjs for browser options)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const js = readFileSync(path.join(root, 'skills/product-charts/assets/product-charts.js'), 'utf8');
let puppeteer; try { puppeteer = (await import('puppeteer')).default; } catch { puppeteer = (await import('puppeteer-core')).default; }
let launch = { headless: true, args: ['--no-sandbox'] };
if (process.env.PUPPETEER_EXECUTABLE_PATH) launch.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
if (process.env.PCHART_CHROMIUM === 'sparticuz') { const c = (await import('@sparticuz/chromium')).default; launch = { headless: true, args: c.args, executablePath: await c.executablePath() }; }
const b = await puppeteer.launch(launch); const p = await b.newPage();
await p.setContent(`<!doctype html><body><script>${js}<\/script></body>`);
const round = v => Array.isArray(v) ? v.map(round) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)])) : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v;
const out = (await p.evaluate(() => ProductCharts.list().map(c => ({ ...c, sample: ProductCharts.sample(c.name) })))).map(c => ({ ...c, sample: round(c.sample) }));
await b.close();
const dir = path.join(root, 'skills/product-charts/references/samples'); mkdirSync(dir, { recursive: true });
for (const c of out) writeFileSync(path.join(dir, c.name + '.json'), JSON.stringify(c.sample, null, 1) + '\n');
writeFileSync(path.join(root, 'skills/product-charts/references/chart-index.json'), JSON.stringify(out.map(({ sample, ...c }) => c), null, 2) + '\n');
console.log('wrote', out.length, 'samples');
