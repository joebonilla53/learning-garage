// Automated checks for the Street racers theme and Tune Shop.
// Run: npm install && npx playwright install chromium && npm test
// Plays every game the way a child would, checks the mastery model, the dashboard and the UI gate. Exits non-zero on any failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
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
// Fire HD 10 in portrait is about 800 x 1280 CSS pixels.
const page = await browser.newPage({ viewport: { width: 800, height: 1280 }, reducedMotion: 'reduce' });
// Job Town hands-on tasks (tests/jobs.mjs) off here: these checks drive the plain question form.
await page.addInitScript(() => { window.LG_NO_HANDS_ON = true; });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const wait = ms => page.waitForTimeout(ms);
const activeScreen = () => page.$eval('.screen.active', e => e.id);
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = (name, fullPage = false) => page.screenshot({ path: join(root, 'test-results', name + '.png'), fullPage });
const home = () => page.click('.screen.active [data-go="home"]');

// Street racers theme (STREET-01..06): drawn sports cars, cash from stars, Tune Shop.
await page.goto(base + 'index.html');
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
check('street: theme is listed for grown-ups', await page.evaluate(() => !!LGModel.THEMES.street && LGModel.THEMES.street.collect.length === Object.keys(LGCars.PRESETS).length && LGModel.THEMES.street.collect.length >= 30));
check('street: every prize car draws as an SVG', await page.evaluate(() => LGModel.THEMES.street.collect.every(c => LGCars.art(c[0]).startsWith('<svg'))));
check('street: emoji pass through untouched', await page.evaluate(() => LGCars.art('🚗') === '🚗'));
await page.evaluate(() => LGApp.updateProfile({ name: 'Racer', theme: 'street' }));
check('street: home shows the child\'s own car, Tune Shop replaces prizes', await page.evaluate(() =>
  !!document.querySelector('#home .mascot svg') && !document.getElementById('shopBtn').hidden && document.getElementById('prizeBtn').hidden));
check('street: home title', (await page.textContent('#homeTitle')) === "Racer's Street Garage");
check('street: other themes keep emoji and no shop', await page.evaluate(() => { const t = LGModel.THEMES.cars; return !t.tuneShop && !LGCars.isCar(t.mascot); }));
await shot('street-home');

// Counting game draws cars.
await page.evaluate(() => { location.hash = '#count'; });
await page.reload();
await page.waitForFunction(() => window.Q && Q.mode === 'count');
check('street: counting shows drawn cars', await page.evaluate(() => document.querySelectorAll('#visual .object svg').length === Q.n));
await shot('street-count');
await page.evaluate(() => { location.hash = ''; });
await page.reload();

// Cash: $100 a star, spent is tracked, short of cash does not buy.
await page.evaluate(() => { state.stars = 12; LGApp.save(); LGApp.refreshStars(); });
check('street: cash = stars x 100', await page.evaluate(() => LGModel.cash(state) === 1200 && document.querySelector('#home .cashCount').textContent === '$1,200'));
await page.click('#shopBtn');
check('street: Tune Shop opens with a big car', await page.evaluate(() => document.body.dataset.screen === 'shop' && !!document.querySelector('#shopCar svg')));
await shot('street-shop-cars');
await page.click('.stab[data-tab="paint"]');
await page.click('#shopGrid .part[data-part="purple"]');
check('street: buying candy purple spends $1,200 and paints the car', await page.evaluate(() => state.ride.paint === 'purple' && LGModel.cash(state) === 0 && state.owned.includes('paint:purple')));
await page.click('#shopGrid .part[data-part="gold"]');
check('street: not enough cash means no sale', await page.evaluate(() => state.ride.paint === 'purple' && !state.owned.includes('paint:gold')));
await page.click('#shopGrid .part[data-part="orange"]');
await page.click('#shopGrid .part[data-part="purple"]');
check('street: owned paint swaps back for free', await page.evaluate(() => state.ride.paint === 'purple' && LGModel.cash(state) === 0));
await page.evaluate(() => { state.stars += 40; LGApp.save(); });
await page.click('.stab[data-tab="neon"]'); await page.click('#shopGrid .part[data-part="blue"]');
await page.click('.stab[data-tab="rims"]'); await page.click('#shopGrid .part[data-part="gold"]');
await page.click('.stab[data-tab="vinyl"]'); await page.click('#shopGrid .part[data-part="stripes"]');
check('street: neon, rims and vinyl fitted', await page.evaluate(() => state.ride.neon === 'blue' && state.ride.rims === 'gold' && state.ride.vinyl === 'stripes'));
const goldHex = await page.evaluate(() => LGCars.RIMS.gold[0]);
check('street: gold rims show on the shop car picture', (await page.$eval('#shopCar svg', el => el.outerHTML)).includes(goldHex));
await shot('street-shop-tuned');
await page.click('.stab[data-tab="cars"]');
check('street: un-won cars are locked silhouettes', await page.evaluate(() => document.querySelectorAll('#shopGrid .part.locked').length === Object.keys(LGCars.PRESETS).length - 1 - state.garage.filter(g => g.startsWith('street:')).length));

// Merge keeps purchases from both copies.
check('street: merge keeps spent cash and owned parts', await page.evaluate(() => {
  const a = JSON.parse(JSON.stringify(state)), b = JSON.parse(JSON.stringify(state));
  b.spent = (a.spent || 0) + 500; b.owned = ['paint:gold'];
  const m = LGModel.merge(a, b);
  return m.spent === b.spent && m.owned.includes('paint:gold') && m.owned.includes('paint:purple') && m.ride.paint === 'purple';
}));
await home();
await shot('street-home-tuned');
// Home fits one tablet screen (UI gate).
check('street: home fits one screen', await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 4), String(await page.evaluate(() => document.documentElement.scrollHeight)));
// STREET-07: every prize car and every street-racer look has its rendered picture; a new paint drops the livery.
{ const fs = await import('node:fs'); const path = await import('node:path');
  const srcs = await page.evaluate(() => Object.values(LGCars.PRESETS).map(p => LGCars.photoSrc(p[0])).concat(
    Object.entries(LGCars.PHOTO).flatMap(([shape, ph]) => Object.keys(ph.looks || {}).map(look => LGCars.photoSrc({ shape, look, paint: 'orange' })))));
  const missing = srcs.map(u => decodeURIComponent(new URL(u).pathname)).filter(f => !fs.existsSync(path.join(root, f.replace(/^\//, ''))));
  check('street: every prize car and look has a picture', srcs.length > 30 && missing.length === 0, missing.slice(0, 3).join(' '));
  check('street: movie and street looks show their own picture', await page.evaluate(() => /charger-movie\.webp$/.test(LGCars.photoSrc(LGCars.PRESETS['muscle-black'][0])) && /r34-street\.webp$/.test(LGCars.photoSrc(LGCars.PRESETS['gt-silver'][0]))));
  check('street: buying a paint drops the street-racer look', await page.evaluate(() => { const p = { ride: { shape: 'gt', paint: 'silver', look: 'street' }, owned: [] }; LGModel.buyPart(p, 'paint', 'orange', 0); return !p.ride.look && p.ride.paint === 'orange'; }));
}
check('street: no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
server.close();
const nFailed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - nFailed} of ${results.length} street checks passed`);
process.exit(nFailed ? 1 : 0);
