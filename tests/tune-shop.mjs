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
  state.garage = ['street:car:coupe-orange', 'street:car:gt-blue', 'street:car:muscle-red', 'street:car:rally-blue'];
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

check('tune: gold rims are a layer cut from the same 3D car, not a floating wheel', /parts\/supra-rims\.webp/.test(await svg()));

// The Supra's hoop is part of the model: the Wings tab says so and sells nothing.
await page.click('.stab[data-tab="wing"]');
check('tune: a car with its own wing sells no wings', await page.evaluate(() => !document.querySelector('#shopGrid .part') && /built in/.test(document.querySelector('#shopGrid').textContent)));

await page.evaluate(() => LGApp.save());
await page.reload();
await page.click('#shopBtn');
check('tune: purple + gold survive reload', await page.evaluate(() =>
  state.ride.paint === 'purple' && state.ride.rims === 'gold'));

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
check('tune: tuned GT-R render matches paint and rims', await page.evaluate(() => {
  const html = LGCars.render(state.ride, 'art');
  return html.includes('r34-red') && html.includes(LGCars.RIMS.black[0]);
}));

// Every car remembers its own paint and parts (TUNE-02).
await page.click('.stab[data-tab="cars"]');
await page.click('#shopGrid .part[data-car="coupe-orange"]');
check('tune: going back to the Supra brings back its purple paint and gold wheels', await page.evaluate(() => state.ride.shape === 'coupe' && state.ride.paint === 'purple' && state.ride.rims === 'gold'));
check('tune: the car list shows the red GT-R he painted', (await page.$eval('#shopGrid .part[data-car="gt-blue"]', el => el.outerHTML)).includes('r34-red'));

// Wings on a car without one of its own.
await page.click('#shopGrid .part[data-car="muscle-red"]');
await pick('wing', 'gt');
check('tune: GT wing fits the Charger', /parts\/charger-gt\.webp/.test(await svg()) && await page.evaluate(() => state.ride.wing === 'gt'));

// The rally car used to stay the same colour however often it was painted (TUNE-01).
await page.click('.stab[data-tab="cars"]');
await page.click('#shopGrid .part[data-car="rally-blue"]');
await pick('paint', 'blue');
check('tune: the rally car really turns blue', (await svg()).includes('evo-blue.webp'));
await page.click('.stab[data-tab="paint"]'); await page.click('#shopGrid .part[data-orig]');
check('tune: "Like new" puts the won paint back', (await svg()).includes('evo-stock.webp'));

// Every car x every paint x every part has its own picture on disk, so nothing sold in the shop does nothing.
{ const fs = await import('node:fs');
  const need = await page.evaluate(() => { const C = LGCars, out = [], none = { neon: 'none', vinyl: 'none', stance: 'stock', wing: 'none', rims: 'silver' }, urls = s => [...C.render(s).matchAll(/href="([^"]+)"/g)].map(m => new URL(m[1], location.href).pathname);
    for (const shape of Object.keys(C.PHOTO)) {
      const paints = Object.keys(C.PAINT).map(paint => urls({ ...none, shape, paint })[0]); if (new Set(paints).size !== paints.length) out.push('SAME ' + shape); out.push(...paints);
      const parts = [...Object.keys(C.RIMS).filter(k => k !== 'silver').map(rims => ({ rims })), ...Object.keys(C.VINYL).filter(k => k !== 'none').map(vinyl => ({ vinyl })), ...(C.PHOTO[shape].fixedWing ? [] : Object.keys(C.WINGS).filter(k => k !== 'none').map(wing => ({ wing })))];
      for (const p of parts) { const u = urls({ ...none, shape, paint: 'blue', ...p }); if (u.length !== 2) out.push('NOPART ' + shape + JSON.stringify(p)); out.push(...u); }
    } return [...new Set(out)]; });
  const bad = need.filter(f => !f.startsWith('/') || !fs.existsSync(join(root, f)));
  check('tune: every car changes with every paint, wheel, vinyl and wing', need.length > 900 && !bad.length, need.length + ' pictures' + (bad.length ? ', bad: ' + bad.slice(0, 4).join(' ') : ''));
  // A file that exists is not enough: the picked paint has to show. Blue, red and white must differ on a good part of every car.
  const same = await page.evaluate(async () => {
    const px = async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 160; c.height = 60; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 160, 60); return x.getImageData(0, 0, 160, 60).data; };
    const out = [];
    for (const [shape, ph] of Object.entries(LGCars.PHOTO)) {
      const [b, r, w] = await Promise.all(['blue', 'red', 'white'].map(n => px(`img/cars/${ph.file}-${ph.stock === n ? 'stock' : n}.webp`)));
      for (const [n, o] of [['red', r], ['white', w]]) { let body = 0, diff = 0;
        for (let i = 0; i < b.length; i += 4) { if (b[i + 3] < 200) continue; body++; if (Math.abs(b[i] - o[i]) + Math.abs(b[i + 1] - o[i + 1]) + Math.abs(b[i + 2] - o[i + 2]) > 60) diff++; }
        if (diff / body < 0.15) out.push(`${shape} ${n} ${(diff / body).toFixed(2)}`); }
    } return out; });
  check('tune: the paint really shows on every car', !same.length, same.join(', '));
  const glb = await page.evaluate(() => [...new Set(Object.values(LGCars.PHOTO).map(p => p.file))]);
  const { CARS } = await import('data:text/javascript;base64,' + (await readFile(join(root, 'js/car3d.js'))).toString('base64'));
  const lost = glb.filter(f => !fs.existsSync(join(root, 'img/race3d', f + '.glb')) || !CARS[f] || !CARS[f].pm);
  check('tune: every car has a 3D race model that takes paint', !lost.length, lost.join(' '));
}

// PACE-04: cars cost more stars as the garage fills; nothing already won is lost and nothing is handed out in bulk.
const pace = await page.evaluate(() => {
  const M = LGModel, keys = M.THEMES.street.collect.map(c => 'street:' + c[0]), p = M.freshProfile('Pace', 'street');
  p.stars = 710; p.garage = keys.slice(0, 33); const first = M.nextPrize(p), got = n => M.addStars(p, n).map(x => x[0]);
  const a = got(29), b = got(1), next = M.nextPrize(p), c = got(39), d = got(1);
  p.garage = keys.slice(0, 43); const mid = M.nextPrize(p).cost; p.garage = keys.slice(0, 51); const late = M.nextPrize(p).cost;
  const q = M.freshProfile('New', 'street'); const early = M.addStars(q, 25).length; const e = M.freshProfile('Emoji', 'cars'), emo = M.addStars(e, 100).length;
  return { first, a, b, next: next.left, c, d, mid, late, early, emo, n: keys.length };
});
check('pace: 700+ stars with every old car: next car is 40 stars, not a pile at once', pace.first.cost === 40 && pace.first.left === 30 && !pace.a.length && pace.b[0] === 'car:miata-red' && pace.next === 40 && !pace.c.length && pace.d[0] === 'car:police-car', JSON.stringify(pace));
check('pace: later cars cost 60, then 80; first cars and other themes stay at 25', pace.mid === 60 && pace.late === 80 && pace.early === 1 && pace.emo === 4 && pace.n === 56);
check('pace: merging two tablets keeps the pace and each car\'s paint', await page.evaluate(() => { const a = LGModel.freshProfile('A', 'street'), b = JSON.parse(JSON.stringify(a)); a.prizeAt = 50; b.prizeAt = 90; a.tunes = { x: { paint: 'red' } }; b.tunes = { y: { paint: 'blue' } }; b.metaAt = a.metaAt + 5; const m = LGModel.merge(a, b); return m.prizeAt === 90 && m.tunes.x.paint === 'red' && m.tunes.y.paint === 'blue'; }));

check('tune: no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));

await browser.close();
server.close();
const nFailed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - nFailed} of ${results.length} tune-shop checks passed`);
process.exit(nFailed ? 1 : 0);