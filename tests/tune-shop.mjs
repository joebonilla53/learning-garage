// Tune Shop: wings, rims and paint must change the drawn car (3D photo + overlays), not just saved state.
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
const page = await browser.newPage({ viewport: { width: 800, height: 1280 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', e => errors.push(e.message));

await page.goto(base + 'index.html');
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
await page.evaluate(() => {
  LGApp.updateProfile({ name: 'Tuner', theme: 'street' });
  state.stars = 400;
  state.garage = ['street:car:coupe-orange', 'street:car:gt-blue'];
  state.owned = ['paint:orange', 'paint:purple', 'paint:blue', 'paint:red', 'rims:silver', 'rims:gold', 'rims:black', 'rims:red',
    'wing:hoop', 'wing:gt', 'wing:duck', 'wing:lip', 'neon:none', 'vinyl:none', 'stance:stock'];
  state.ride = Object.assign({}, LGCars.PRESETS['coupe-orange'][0]);
  LGApp.save();
});

await page.click('#shopBtn');
const svg = () => page.$eval('#shopCar svg', el => el.outerHTML);
const pick = async (tab, part) => {
  await page.click('.stab[data-tab="' + tab + '"]');
  await page.click('#shopGrid .part[data-part="' + part + '"]');
};

let prev = await svg();
await pick('paint', 'purple');
check('tune: purple paint changes shop car SVG', (await svg()) !== prev && (await svg()).includes('supra-purple'));
check('tune: purple paint saved', await page.evaluate(() => state.ride.paint === 'purple'));

prev = await svg();
await pick('rims', 'gold');
const gold = await page.evaluate(() => LGCars.RIMS.gold[0]);
check('tune: gold rims change shop car SVG', (await svg()) !== prev && (await svg()).includes(gold));
check('tune: gold rims saved on Supra', await page.evaluate(() => state.ride.rims === 'gold'));

prev = await svg();
await pick('wing', 'gt');
check('tune: GT wing overlay on Supra (default hoop)', (await svg()) !== prev);
check('tune: GT wing saved', await page.evaluate(() => state.ride.wing === 'gt'));

await page.evaluate(() => LGApp.save());
await page.reload();
await page.click('#shopBtn');
check('tune: purple + gold + gt wing survive reload', await page.evaluate(() =>
  state.ride.paint === 'purple' && state.ride.rims === 'gold' && state.ride.wing === 'gt'));

// Second car: Skyline GT-R (won prize).
prev = await svg();
await page.click('.stab[data-tab="cars"]');
await page.click('#shopGrid .part[data-car="gt-blue"]');
check('tune: switch to GT-R resets ride spec', await page.evaluate(() => state.ride.shape === 'gt' && state.ride.paint === 'blue'));

prev = await svg();
await pick('paint', 'red');
check('tune: red paint on GT-R changes image', (await svg()) !== prev && (await svg()).includes('r34-red'));
await pick('rims', 'black');
const black = await page.evaluate(() => LGCars.RIMS.black[0]);
check('tune: black rims on GT-R show in SVG', (await svg()).includes(black) && await page.evaluate(() => state.ride.rims === 'black'));
prev = await svg();
await pick('wing', 'duck');
check('tune: ducktail wing on GT-R (not stock gt wing)', (await svg()) !== prev && await page.evaluate(() => state.ride.wing === 'duck'));

check('tune: tuned GT-R render matches paint and rims', await page.evaluate(() => {
  const html = LGCars.render(state.ride, 'art');
  return html.includes('r34-red') && html.includes(LGCars.RIMS.black[0]);
}));

check('tune: no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));

await browser.close();
server.close();
const nFailed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - nFailed} of ${results.length} tune-shop checks passed`);
process.exit(nFailed ? 1 : 0);