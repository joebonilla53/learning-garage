// Automated checks for real-world rewards every 100 stars.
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


// Real-world rewards every 100 stars (RW-01..07).
await page.goto(base + 'index.html');
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
await page.evaluate(() => LGApp.updateProfile({ name: 'Racer', theme: 'street' }));
check('rewards: home shows the next reward', /100 more ⭐ for: Hot Wheels car/.test(await page.textContent('#nextReward')));
await page.evaluate(() => { state.stars = 99; LGApp.save(); location.hash = '#count'; });
await page.reload();
await page.waitForFunction(() => window.Q && Q.mode === 'count');
for (const o of await page.$$('#visual .object')) await o.click();
await page.waitForSelector('#opts .opt');
const ans = await page.evaluate(() => Q.answer);
await page.click(`#opts .opt[data-key="${ans}"]`);
await page.waitForSelector('#milestone:not([hidden])', { timeout: 6000 });
check('rewards: crossing 100 stars shows the big celebration', await page.evaluate(() =>
  document.querySelector('#milestone .mnum').textContent === '100' && document.querySelector('#milestone .mprize').textContent === 'Hot Wheels car' && /Bronze/.test(document.querySelector('#milestone .mbadge').textContent)));
check('rewards: Street racers gets the $1,000 bonus line', await page.evaluate(() => !document.querySelector('#milestone .mcash').hidden));
check('rewards: the reward is logged for grown-ups', await page.evaluate(() => state.earned.length === 1 && state.earned[0].at === 100 && !state.earned[0].given));
check('rewards: cash includes the bonus', await page.evaluate(() => LGModel.cash(state) === 100 * 100 + 1000));
await wait(300);
await page.screenshot({ path: join(root, 'test-results', 'reward-100.png') });
check('rewards: Yay button waits so it is not skipped by accident', await page.evaluate(() => document.getElementById('mOk').disabled));
await wait(2600);
await page.click('#mOk');
check('rewards: celebration closes', await page.evaluate(() => document.getElementById('milestone').hidden));

// Not shown twice; a second crossing uses the special tier.
check('rewards: same milestone never repeats', await page.evaluate(() => { LGModel.addStars(state, 1); return LGModel.takeMilestones().length === 0 && state.earned.length === 1; }));
check('rewards: 200 uses the special prize', await page.evaluate(() => { LGModel.addStars(state, 100); const m = LGModel.takeMilestones(); return m.length === 1 && m[0].at === 200 && m[0].prize === 'Sticker pack'; }));
await page.evaluate(() => LGApp.save());

// Grown-ups dashboard: waiting list, mark as given, choose prizes.
await page.evaluate(() => LGApp.openParent('overview'));
check('rewards: overview tells the grown-up', /earned 2 rewards/.test(await page.textContent('.rewardnote')));
await page.evaluate(() => LGApp.openParent('rewards'));
await page.click('[data-given="100"]');
check('rewards: mark as given', await page.evaluate(() => state.earned.find(e => e.at === 100).given > 0));
await page.fill('#rwEvery', 'Ice cream');
await page.click('[data-act="rwAdd"]');
const rows = await page.$$('#rwTiers .tier');
const last = rows[rows.length - 1];
await (await last.$('.rwAt')).fill('400');
await (await last.$('.rwPrize')).fill('Go-kart ride');
await page.click('[data-act="rwSave"]');
check('rewards: grown-up can change the prizes', await page.evaluate(() => LGModel.rewardFor(state, 300) === 'Ice cream trip' && LGModel.rewardFor(state, 400) === 'Go-kart ride' && LGModel.rewardFor(state, 600) === 'Ice cream'));
await page.screenshot({ path: join(root, 'test-results', 'reward-dashboard.png'), fullPage: true });
check('rewards: merge keeps rewards and given marks from both copies', await page.evaluate(() => {
  const a = JSON.parse(JSON.stringify(state)), b = JSON.parse(JSON.stringify(state));
  a.earned.find(e => e.at === 200).given = 5; b.earned.push({ at: 300, prize: 'x', t: 1, given: 0 });
  const m = LGModel.merge(a, b);
  return m.earned.length === 3 && m.earned.find(e => e.at === 200).given === 5;
}));
check('rewards: other themes show the reward line too', await page.evaluate(() => { LGApp.updateProfile({ theme: 'cars' }); return /more ⭐ for:/.test(document.getElementById('nextReward').textContent); }));
await page.evaluate(() => LGApp.goHome(true));
check('rewards: home still fits one screen', await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 4));
check('rewards: no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
server.close();
const nFailed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - nFailed} of ${results.length} reward checks passed`);
process.exit(nFailed ? 1 : 0);
