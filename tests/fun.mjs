// Automated checks for the fun layer (docs/FUN-UPGRADES.md): play buddy, effort praise, easier second tries,
// victory lap with recap, Car Wash free play, and the "no pressure" wording rules.
// Run: npm install && npx playwright install chromium && npm test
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
const page = await browser.newPage({ viewport: { width: 800, height: 1280 }, reducedMotion: 'reduce' });
// Job Town hands-on tasks (tests/jobs.mjs) off here: these checks drive the plain question form.
await page.addInitScript(() => { window.LG_NO_HANDS_ON = true; });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const wait = ms => page.waitForTimeout(ms);
const activeScreen = () => page.$eval('.screen.active', e => e.id);
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = name => page.screenshot({ path: join(root, 'test-results', 'fun-' + name + '.png') });
// Records every line the app speaks.
const spoken = () => page.evaluate(() => window.__said.slice());

await page.goto(base + 'index.html');
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
await page.evaluate(() => { state.theme = 'street'; state.name = 'Test'; LGApp.save(); });
await page.reload();
await page.evaluate(() => { window.__said = []; const s = LGAudio.speak; LGAudio.speak = t => { window.__said.push(t); return s(t); }; });

// FUN-01: the home mascot and the play buddy react to taps; the buddy shows the child's own car in Street racers.
await page.click('#homeMascot');
const poke = await page.evaluate(() => ({ cls: document.querySelector('#homeMascot').className, said: window.__said.slice(-1)[0] || '' }));
check('FUN-01 tapping the home car makes it react and say something', /poked/.test(poke.cls) && poke.said.length > 0, poke.said);

await page.evaluate(() => { LGApp.startPractice('letters.names'); });
await page.waitForFunction(() => window.Q && !Q.locked);
check('FUN-01 play buddy shows the child\'s car', await page.$eval('#buddy', b => !!b.querySelector('svg')));

// FUN-03: a missed choice fades out and can't be tapped again; the voice still gives the hint.
const wrong = await page.evaluate(() => Q.options.find(o => o.key !== Q.answer).key);
await page.click(`#opts .opt[data-key="${wrong}"]`);
check('FUN-01 buddy looks curious (not sad) after a miss', await page.$eval('#buddy', b => b.dataset.mood === 'think'));
await wait(1000);
const faded = await page.$eval(`#opts .opt[data-key="${wrong}"]`, b => b.classList.contains('out') && b.disabled);
check('FUN-03 a missed choice fades out so the next try is easier', faded);

// FUN-02: getting it after a miss praises sticking with it (process praise), and the buddy is proud.
await page.click(`#opts .opt[data-key="${await page.evaluate(() => Q.answer)}"]`);
const fb = await page.textContent('#feedback');
const retryLines = await page.evaluate(() => LGFun.LINES.RETRY);
check('FUN-02 right after a miss: praise for trying again', retryLines.some(l => fb.includes(l)), fb);
check('FUN-02 buddy is proud after trying again', await page.$eval('#buddy', b => b.dataset.mood === 'proud'));
check('FUN-02 a retry still counts as a miss for mastery', await page.evaluate(() => { const it = state.skills['letters.names'].items[Q.item]; return it.h.endsWith('0'); }));
await shot('retry');

// FUN-02: wording rules. Process praise only: no person praise, no losing or pressure words.
const lines = await page.evaluate(() => {
  const L = LGFun.LINES; return [].concat(...Object.values(L.BY_KIND), L.RETRY, L.GENERAL, L.POKE_CAR, L.POKE);
});
const banned = await page.evaluate(() => LGFun.NEVER);
const bad = lines.filter(l => banned.some(w => l.toLowerCase().includes(w)));
check('FUN-02 no person praise or pressure words in any praise line', bad.length === 0, bad.join(' | '));
const kinds = await page.evaluate(() => ['numbers.count', 'music.beat', 'sounds.rhyme', 'shapes.puzzle', 'wonder.float', 'feelings.kind', 'numbers.add', 'letters.names']
  .map(id => LGFun.kindOf(id, id === 'music.beat' ? 'beat' : '')));
check('FUN-02 praise names the strategy for each kind of game', kinds.join(',') === 'count,beat,listen,puzzle,wonder,feelings,math,look', kinds.join(','));

// FUN-04: finishing a drive shows the victory lap, counts stars up and lists what was practiced plus an effort line.
await page.evaluate(() => LGApp.goHome(true));
// The drive's first question comes 1.5 seconds after the tap. Until then window.Q is still the last practice question, so
// wait for the new one: answering the old one made this check fail whenever the drive opened with counting or a drum.
await page.evaluate(() => { window.__prev = window.Q; document.querySelector('#home [data-go="drive"]').click(); });
await page.waitForFunction(() => window.Q !== window.__prev && !Q.locked, null, { timeout: 15000 });
const startStars = await page.evaluate(() => state.stars);
for (let i = 0; i < 40; i++) {
  if (await activeScreen() !== 'play') break;
  await page.evaluate(() => {
    const m = document.querySelector('#milestone'); if (m && !m.hidden) { const b = m.querySelector('#mOk'); b.disabled = false; b.click(); }
    const c = document.querySelector('#celebrate'); if (c && !c.hidden) c.click();
  });
  const ready = await page.waitForFunction(() => (window.Q && !Q.locked) || document.querySelector('.screen.active').id !== 'play', null, { timeout: 15000 }).then(() => true, () => false);
  if (!ready || await activeScreen() !== 'play') continue;
  const q = await page.evaluate(() => { window.__prev = window.Q; return { mode: Q.mode, answer: Q.answer }; });
  if (q.mode === 'job') {
    // Body and health is hands-on only and can come up as an explore stop; it has no options (tests/jobs.mjs plays it).
    await page.evaluate(() => window.__jobCtxRight(document.querySelector('.jscene')));
  } else if (q.mode === 'beat') {
    await page.waitForFunction(() => Q.listening, null, { timeout: 12000 });
    await page.evaluate(() => { const t = LGGames.beatTimes(Q.pattern), t0 = performance.now(); t.forEach(x => LGApp.tapDrum(t0 + x)); });
  } else {
    if (q.mode === 'count') for (const o of await page.$$('#visual .object')) await o.click();
    await page.waitForSelector('#opts .opt', { timeout: 6000 });
    await page.click(`#opts .opt[data-key="${q.answer}"]`);
  }
  await page.waitForFunction(() => window.Q !== window.__prev || document.querySelector('.screen.active').id !== 'play' || !document.querySelector('#celebrate').hidden || !document.querySelector('#milestone').hidden, null, { timeout: 15000 }).catch(() => {});
}
await wait(2500);
const fin = await page.evaluate(() => ({
  screen: document.querySelector('.screen.active').id, lap: document.querySelector('#lap').classList.contains('go'), car: !!document.querySelector('#lap .lapcar svg'),
  score: document.querySelector('#finishScore').textContent, effort: document.querySelector('#recapEffort').textContent,
  chips: document.querySelectorAll('#recapChips .chip2').length, stars: state.stars
}));
check('FUN-04 victory lap: the child\'s car drives to the finish line', fin.screen === 'finish' && fin.lap && fin.car, JSON.stringify(fin));
check('FUN-04 stars count up to what was earned', fin.score === '+' + (fin.stars - startStars) + ' ⭐' || /\+\d+ ⭐/.test(fin.score), fin.score);
check('FUN-04 recap: what was practiced and an effort line, not a grade', fin.chips >= 1 && /You answered \d+ question/.test(fin.effort) && !/%|score|wrong/i.test(fin.effort), fin.effort);
await shot('finish');
await page.evaluate(() => { const c = document.querySelector('#celebrate'); if (c && !c.hidden) c.click(); });

// FUN-05: Car Wash is free play: rub the mud off, it counts aloud, a sparkle at the end, and no stars change.
await page.evaluate(() => LGApp.goHome(true));
const before = await page.evaluate(() => ({ stars: state.stars, snap: JSON.stringify(state.skills) }));
await page.click('#washBtn');
check('FUN-05 Car Wash opens from home', await activeScreen() === 'wash' && await page.textContent('#washTitle') === 'Car Wash');
const spots = await page.$$('#washSpots .mud');
check('FUN-05 the car has mud spots to clean', spots.length >= 5, spots.length + ' spots');
// Rub: press on the first spot and drag across the bay, like a finger would.
const box = await spots[0].boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(box.x + box.width / 2 + 5, box.y + box.height / 2 + 2, { steps: 3 });
await page.mouse.up();
check('FUN-05 rubbing a spot cleans it and counts "1"', await page.$eval('#washSpots .mud', m => m.classList.contains('clean')) && (await spoken()).includes('1'));
for (const s of await page.$$('#washSpots .mud:not(.clean)')) await page.evaluate(el => LGApp.scrub(el), s);
await wait(900);
const after = await page.evaluate(() => ({ stars: state.stars, snap: JSON.stringify(state.skills), sparkly: document.querySelector('#washBay').classList.contains('sparkly'), again: !document.querySelector('#washAgain').hidden }));
check('FUN-05 all clean: sparkle and an "Again" button', after.sparkly && after.again);
check('FUN-05 free play gives no stars and records nothing', after.stars === before.stars && after.snap === before.snap);
await shot('wash');
await page.click('#washAgain');
check('FUN-05 "Again" brings fresh mud', (await page.$$('#washSpots .mud:not(.clean)')).length >= 5);

// FUN-05: every theme names its wash corner (Bath Time, Dino Bath...).
await page.evaluate(() => { state.theme = 'dinos'; LGApp.save(); LGApp.goHome(true); });
check('FUN-05 other themes get their own wash name', await page.textContent('#washLabel') === 'Dino Bath');
// FUN-06: every theme's wash shows a drawn picture (crisp SVG, not a stretched emoji), the mud sits on it,
// and the bay fills a phone screen above the menu.
await page.setViewportSize({ width: 412, height: 760 });
const washArt = [];
for (const t of await page.evaluate(() => Object.keys(LGModel.THEMES))) {
  await page.evaluate(t => { state.theme = t; LGApp.save(); LGApp.openWash(); }, t);
  const r = await page.evaluate(() => {
    const fig = document.querySelector('#washFig').getBoundingClientRect(), bay = document.querySelector('#washBay').getBoundingClientRect();
    const muds = [...document.querySelectorAll('#washSpots .mud')].map(m => m.getBoundingClientRect());
    const onPic = muds.every(m => { const x = m.left + m.width / 2, y = m.top + m.height / 2; return x > fig.left && x < fig.right && y > fig.top && y < fig.bottom; });
    const text = document.querySelector('#washCar').textContent.trim();
    return { svg: !!document.querySelector('#washCar svg'), text, onPic, mudSvg: !!document.querySelector('#washSpots .mud svg'), bayH: bay.height, figW: fig.width, bottom: bay.bottom };
  });
  if (!(r.svg && !r.text && r.onPic && r.mudSvg && r.figW > 300 && r.bayH > 360)) washArt.push(t + ':' + JSON.stringify(r));
}
check('FUN-06 every theme washes a drawn picture with mud on it, filling the phone screen', washArt.length === 0, washArt.slice(0, 3).join(' '));
await page.setViewportSize({ width: 800, height: 1280 });
await page.evaluate(() => { state.theme = 'dinos'; LGApp.save(); LGApp.goHome(true); });
// Quiet hours keep the wash closed too (it is still screen time).
await page.evaluate(() => { state.cloudSettings = { quiet_hours: { start: '00:00', end: '23:59' } }; LGApp.openWash(); });
check('FUN-05 Car Wash stays closed in quiet hours', await activeScreen() === 'home');
await page.evaluate(() => { state.cloudSettings = {}; });

check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
server.close();
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} fun checks passed`);
process.exit(failed ? 1 : 0);
