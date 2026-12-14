// Prize car pool: count, SVG render, street collection and Quest Race chase assets.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
await page.goto(base + 'index.html');

const info = await page.evaluate(() => {
  const presets = LGCars.PRESETS;
  const keys = Object.keys(presets);
  const bad = [];
  keys.forEach(k => {
    const spec = presets[k][0], label = presets[k][1];
    if (!spec.shape || !spec.paint || !spec.rims || !label) bad.push(k + ':fields');
    const svg = LGCars.art('car:' + k);
    if (typeof svg !== 'string' || !svg.startsWith('<svg')) bad.push(k + ':svg');
  });
  const collect = (LGModel.THEMES.street || {}).collect || [];
  const inTheme = keys.every(k => collect.some(c => c[0] === 'car:' + k));
  const themeOnly = collect.every(c => c[0].slice(0, 4) === 'car:' && presets[c[0].slice(4)]);
  return { n: keys.length, bad, inTheme, themeOnly, collectN: collect.length };
});
check('cars: at least 40 prize presets (was 20)', info.n >= 40, 'count=' + info.n);
check('cars: every preset has spec fields and renders SVG', !info.bad.length, info.bad.slice(0, 5).join(' '));
check('cars: street theme collect lists every preset once', info.inTheme && info.themeOnly && info.collectN === info.n, JSON.stringify({ n: info.n, collectN: info.collectN }));

check('cars: chase sprites load for every preset', await page.evaluate(async () => {
  const specs = Object.values(LGCars.PRESETS).map(p => p[0]);
  const urls = specs.map(s => (LGCars.raceSprite ? LGCars.raceSprite(s) : LGRacer.spriteFor(s)));
  const res = await Promise.all(urls.map(u => fetch(u).then(r => r.ok)));
  return res.every(Boolean);
}));

check('cars: new kid machines are in the reward pool', await page.evaluate(() => {
  const names = LGModel.THEMES.street.collect.map(c => c[1]);
  const need = ['fire truck', 'school bus', 'monster truck', 'ice cream truck', 'tow truck'];
  return need.every(n => names.some(l => l.includes(n.split(' ')[0])));
}));

await browser.close();
server.close();
const nFailed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - nFailed} of ${results.length} prize car checks passed`);
process.exit(nFailed ? 1 : 0);