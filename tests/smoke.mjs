// Automated checks for Learning Garage.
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

// Answers the question on screen. right=false taps a wrong option.
async function answer(right = true) {
  // A star milestone can pop up between questions (bonus stars cross 100 mid-test): close it and carry on.
  for (let k = 0; k < 3; k++) {
    await page.waitForFunction(() => (window.Q && !window.Q.locked) || !document.getElementById('milestone').hidden);
    if (await page.$eval('#milestone', e => e.hidden)) break;
    await page.waitForFunction(() => !document.getElementById('mOk').disabled); await page.click('#mOk');
  }
  await page.waitForFunction(() => window.Q && !window.Q.locked);
  // Hands-on job tasks (body and health is hands-on only) are driven in tests/jobs.mjs; here they finish through the task API.
  if (await page.evaluate(() => Q.mode === 'job')) {
    await page.evaluate(right => { if (right) window.__jobCtxRight(document.querySelector('.jscene')); else window.LGApp && null; }, right);
    return { mode: 'job', answer: 'ok', keys: [] };
  }
  const q = await page.evaluate(() => ({ mode: Q.mode, flashMs: Q.flashMs, answer: Q.answer, keys: Q.options.map(o => o.key), pattern: Q.pattern }));
  if (q.mode === 'beat') {
    // Echo beats: wait for the drum's turn, then tap back the beat (or one tap too few for a wrong answer).
    await page.waitForFunction(() => Q.listening, null, { timeout: 12000 });
    await page.evaluate(right => {
      const times = LGGames.beatTimes(Q.pattern), t0 = performance.now();
      (right ? times : times.slice(1)).forEach(t => LGApp.tapDrum(t0 + t));
    }, right);
    await page.waitForFunction(() => Q.locked || Q.tries > 0, null, { timeout: 5000 });
    return q;
  }
  if (q.mode === 'count') {
    for (const o of await page.$$('#visual .object')) await o.click();
    await page.waitForSelector('#opts .opt');
  }
  if (q.mode === 'flash') await page.waitForSelector('#opts .opt', { timeout: 5000 });
  // A missed choice fades out (FUN-03), so a second wrong tap picks a different wrong choice.
  const out = await page.$$eval('#opts .opt.out', a => a.map(b => b.dataset.key));
  const key = right ? q.answer : q.keys.find(k => k !== q.answer && !out.includes(k));
  await page.click(`#opts .opt[data-key="${key}"]`);
  return q;
}
async function nextReady(prevQ) {
  await page.waitForFunction(p => window.Q !== p || !window.LGSession() , null, { timeout: 8000 }).catch(() => {});
}
async function playRight(n) {
  for (let i = 0; i < n; i++) {
    const before = await page.evaluate(() => { window.__q = window.Q; return true; });
    await answer(true);
    await page.waitForFunction(() => window.Q !== window.__q || !window.LGSession() || !document.getElementById('celebrate').hidden || !document.getElementById('milestone').hidden, null, { timeout: 9000 });
    // Bonus stars (nitro, missions) can cross 100 stars mid-drive: the big reward party shows; tap Yay once it unlocks.
    if (await page.$eval('#milestone', e => !e.hidden)) { await page.waitForFunction(() => !document.getElementById('mOk').disabled); await page.click('#mOk'); }
    if (await page.$eval('#celebrate', e => !e.hidden)) { await page.click('#celebrate'); }
    if (!(await page.evaluate(() => !!window.LGSession()))) return;
  }
}

// 1. Migration from the earlier apps (v1 keys)
await page.goto(base + 'index.html');
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('sightWordsLucito', JSON.stringify({ words: [{ word: 'a', attempts: 4, correct: 4, streak: 3, mastered: true }], currentWeek: 1 }));
  localStorage.setItem('buddyStars', '7');
});
await page.reload();
check('v1 progress carried over', await page.evaluate(() => state.stars === 7 && state.skills['words.sight'].items.a.b === 3));
check('no child name in default title', (await page.textContent('#homeTitle')) === 'Learning Garage');

// 1b. Migration from the December single-child app (v2)
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('learningGarage', JSON.stringify({ version: 2, stars: 12, name: 'Sam', wordWeek: 2, words: [{ word: 'go', week: 2, attempts: 3, correct: 3, streak: 3, mastered: true }],
    tests: [{ date: '2026-12-01', week: 1, correct: 9, total: 10, pass: true }], count: { level: 2 }, letters: { level: 3 }, days: { '2026-12-01': { words: { attempts: 5, correct: 4 } } } }));
});
await page.reload();
check('v2 progress carried over', await page.evaluate(() => state.stars === 12 && state.name === 'Sam' && state.skills['words.sight'].level === 2 &&
  state.skills['numbers.count'].level === 2 && state.skills['letters.sounds'].level === 3 && state.races.length === 1 && state.days['2026-12-01'].sk['words.sight'][0] === 5));
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
await shot('home');

// 2. Every game: three questions right, no errors
const skills = await page.evaluate(() => LG_SKILLS.map(s => s.id));
const failed = [];
for (const id of skills) {
  try {
    await page.evaluate(id => { LGApp.goHome(true); }, id);
    await page.evaluate(id => document.querySelector('[data-go="strand:' + LG_SKILL[id].strand + '"]').click(), id);
    await page.click(`#skillGrid [data-skill="${id}"]`);
    const startN = await page.evaluate(id => (state.skills[id] ? Object.values(state.skills[id].items).reduce((a, i) => a + i.s, 0) : 0), id);
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => { window.__q = window.Q; });
      const q = await answer(true);
      await page.waitForFunction(() => window.Q !== window.__q, null, { timeout: 9000 });
    }
    const endN = await page.evaluate(id => Object.values(state.skills[id].items).reduce((a, i) => a + i.s, 0), id);
    if (endN - startN !== 3) failed.push(id + ' recorded ' + (endN - startN));
    if (['numbers.count', 'numbers.quick', 'sounds.rhyme', 'words.cvc', 'numbers.add', 'shapes.shapes'].includes(id)) await shot('game-' + id.replace('.', '-'));
  } catch (e) { failed.push(id + ': ' + e.message.split('\n')[0]); }
}
check('all ' + skills.length + ' games play and record answers', failed.length === 0, failed.join(' | '));
await home();

// 3. Questions are well formed: answer among the options, options distinct, at least 2
const bad = await page.evaluate(() => {
  const out = [];
  const p = LGModel.freshProfile();
  LG_SKILLS.forEach(s => s.levels.forEach((l, li) => LGModel.itemsUpTo(s, li + 1).forEach(item => {
    for (let k = 0; k < 4; k++) {
      const q = LGGames.make(s.id, item, p, li + 1);
      if (q.mode === 'job') continue; // hands-on tasks have no options (tests/jobs.mjs checks them)
      const keys = q.options.map(o => o.key);
      if (q.mode === 'beat') { if (!LGGames.beatMatches(q.pattern, LGGames.beatTimes(q.pattern)) || q.hits < 2) out.push(s.id + ':' + item + ' beat'); continue; }
      if (!keys.includes(q.answer) || new Set(keys).size !== keys.length || keys.length < 2) out.push(s.id + ':' + item + ' ' + keys.join(','));
      if (/undefined/.test(JSON.stringify(q.options)) || /undefined/.test(q.visual || '')) out.push(s.id + ':' + item + ' has a missing picture');
    }
  })));
  return out;
});
check('every item in every level makes a valid question (4 random draws each)', bad.length === 0, bad.slice(0, 4).join(' | '));
const clash = await page.evaluate(() => {
  const p = LGModel.freshProfile(); let n = 0;
  for (let i = 0; i < 300; i++) { const q = LGGames.make('letters.sounds', LGGames.pick(LGModel.allItems(LG_SKILL['letters.sounds'])), p, 4); if (q.options.filter(o => ['C', 'K', 'Q'].includes(o.key)).length > 1) n++; }
  return n;
});
check('letter sounds never show C, K and Q together', clash === 0);

// 4. Wrong answers: try again, then the answer is shown (errorless correction); only the first try counts
await page.evaluate(() => { LGApp.goHome(true); document.querySelector('[data-go="strand:letters"]').click(); });
await page.click('#skillGrid [data-skill="letters.names"]');
await answer(false); await wait(1000); await answer(false); await wait(300);
const shown = await page.$('#opts .opt.show');
const firstTry = await page.evaluate(() => { const it = state.skills['letters.names'].items[Q.item]; return it.c === 0 || it.h.endsWith('0'); });
check('two misses reveal the answer and count as a miss', !!shown && firstTry);
await shot('wrong-help');
await home();

// 5. Spaced retrieval: mastery needs correct answers on separate days
const spaced = await page.evaluate(() => {
  const M = LGModel, p = M.freshProfile();
  M.record(p, 'letters.names', 'A', true); M.record(p, 'letters.names', 'A', true); M.record(p, 'letters.names', 'A', true);
  const sameDay = p.skills['letters.names'].items.A.b;
  const it = p.skills['letters.names'].items.A;
  it.due = M.dayKey(); M.record(p, 'letters.names', 'A', true);
  it.due = M.dayKey(); M.record(p, 'letters.names', 'A', true);
  const later = it.b, status = M.itemStatus(it);
  M.record(p, 'letters.names', 'A', false);
  return { sameDay, later, status, after: it.b };
});
check('spaced mastery: same-day repeats stop at box 2, mastered only after due reviews, a miss resets', spaced.sameDay === 2 && spaced.later === 4 && spaced.status === 'mastered' && spaced.after === 1, JSON.stringify(spaced));

// 6. Level up: Count It goes to level 2 after 8 of 10 with every level-1 item seen
await page.evaluate(() => { LGApp.goHome(true); document.querySelector('[data-go="strand:numbers"]').click(); });
await page.click('#skillGrid [data-skill="numbers.count"]');
for (let i = 0; i < 25 && (await page.evaluate(() => state.skills['numbers.count'].level)) === 1; i++) {
  await page.evaluate(() => { window.__q = window.Q; });
  await answer(true);
  await page.waitForFunction(() => window.Q !== window.__q || !document.getElementById('celebrate').hidden || !document.getElementById('milestone').hidden, null, { timeout: 9000 });
  if (await page.$eval('#milestone', e => !e.hidden)) { await page.waitForFunction(() => !document.getElementById('mOk').disabled); await page.click('#mOk'); }
  if (await page.$eval('#celebrate', e => !e.hidden)) { await shot('level-up'); await page.click('#celebrate'); }
}
check('counting levels up after 8 of the last 10', await page.evaluate(() => state.skills['numbers.count'].level === 2));
await home();

// 7. Today's Drive mixes all four areas and reaches the finish line
const plan = await page.evaluate(() => { const before = Math.random; return null; });
await page.click('[data-go="drive"]');
await wait(1500);
const strandsInDrive = await page.evaluate(() => new Set(LGSession().plan.map(p => LG_SKILL[p.skill].strand)).size);
await shot('drive');
await playRight(30);
await wait(500);
if (await page.$eval('#celebrate', e => !e.hidden)) await page.click('#celebrate');
check("today's drive covers the 4 core areas plus 2 explore stops and reaches the finish", strandsInDrive === 6 && (await activeScreen()) === 'finish', 'areas=' + strandsInDrive);
await shot('finish');
await home();

// 8. Word Race: 10 of 10 unlocks week 2
await page.click('#home [data-go="race"]');
for (let i = 0; i < 10; i++) {
  await page.waitForFunction(() => window.Q && !window.Q.locked && Q.skill === 'words.sight');
  await page.evaluate(() => { window.__q = window.Q; });
  await answer(true);
  await page.waitForFunction(() => window.Q !== window.__q || !window.LGSession(), null, { timeout: 9000 });
}
await wait(400);
check('word race: a pass unlocks the next week', await page.evaluate(() => state.skills['words.sight'].level === 2 && state.races.slice(-1)[0].pass));
await page.evaluate(() => { document.getElementById('celebrate').hidden = true; });
await home();

// 9. Grown-up gate, dashboard tabs, check-up
await page.click('#kidnav [data-go="gate"]');
const [a, , b] = (await page.textContent('#gateQ')).split(' ');
await page.click(`#gateOpts .opt:has(b:text-is("${+a + +b}"))`);
check('dashboard opens after the gate', (await activeScreen()) === 'parent');
const tabs = await page.$$eval('#parentBody .tabs button', bs => bs.map(b => b.dataset.tab));
const tabErr = [];
for (const t of tabs) {
  await page.click(`#parentBody .tabs [data-tab="${t}"]`);
  const txt = await page.textContent('#parentBody .tabbody');
  if (!txt || txt.length < 40 || /undefined|NaN/.test(txt)) tabErr.push(t);
  await shot('parent-' + t, true);
}
check('dashboard: all ' + tabs.length + ' tabs render without blanks, NaN or undefined', tabErr.length === 0 && tabs.length === 14, tabErr.join(','));
await page.click('#parentBody .tabs [data-tab="numbers"]');
await page.$$eval('#parentBody details', ds => ds.forEach(d => { d.open = true; }));
check('dashboard shows per-item mastery', (await page.$$('#parentBody .items .it')).length > 50);
await page.click('#parentBody .tabs [data-tab="overview"]');
await page.click('[data-act="checkup"]');
// 16 core questions plus 2 for each explore area already played (all three were played above).
const checkN = await page.evaluate(() => LGSession().plan.length);
for (let i = 0; i < checkN; i++) {
  await page.waitForFunction(() => window.Q && !window.Q.locked);
  await page.evaluate(() => { window.__q = window.Q; });
  await answer(i % 4 !== 0);
  await page.waitForFunction(() => window.Q !== window.__q || !window.LGSession(), null, { timeout: 9000 });
}
await wait(400);
check('check-up: 16 core + 6 explore questions, no hints, result saved by area', checkN === 22 && await page.evaluate(() => { const c = state.checkups.slice(-1)[0]; return c && c.n === 22 && c.n - c.c === Math.ceil(22 / 4) && Object.keys(c.strands).length === 7; }), 'n=' + checkN);
await page.evaluate(() => { document.getElementById('celebrate').hidden = true; });

// 10. Settings: name, theme, second child
await page.evaluate(() => LGApp.openParent('settings'));
await page.fill('#setName', 'Sam');
await page.click('[data-act="name"]');
await page.click('[data-theme="space"]');
await page.click('[data-tab="children"]');
await page.fill('#newKid', 'Ava');
await page.click('[data-act="add"]');
await page.click('.kidcard [data-kact="play"]');
check('theme and name apply per child', await page.evaluate(() => state.name === 'Sam' && state.theme === 'space' && document.body.dataset.theme === 'space'));
check('Play as in Grown-ups → Children hands the tablet to that child (MGMT-06)', (await activeScreen()) === 'home');
check('name and theme show on home', (await page.textContent('#homeTitle')) === "Sam's Rocket Base");
await shot('home-space');
await page.click('#profileChip');
check('two children to choose from', (await page.$$('#profileList .profile')).length === 2);
await page.click('#profileList .profile:has-text("Ava")');
check('switching child switches progress', await page.evaluate(() => state.name === 'Ava' && state.stars === 0));
await page.click('#profileChip');
await page.click('#profileList .profile:has-text("Sam")');

// 11. Merge of two copies never loses work
const merged = await page.evaluate(() => {
  const M = LGModel, a = M.freshProfile('A'), b = JSON.parse(JSON.stringify(a));
  M.record(a, 'letters.names', 'A', true); M.record(b, 'letters.names', 'B', true); M.record(b, 'letters.names', 'B', true);
  b.name = 'B'; b.metaAt = a.metaAt + 10; b.stars = 5;
  const m = M.merge(a, b);
  return m.skills['letters.names'].items.A.s === 1 && m.skills['letters.names'].items.B.s === 2 && m.name === 'B' && m.stars === 5;
});
check('merging two copies keeps both children\'s work', merged);
check('merging after a reset never brings old work back (MGMT-07)', await page.evaluate(() => {
  const M = LGModel, old = M.freshProfile('A'); M.record(old, 'letters.names', 'A', true); old.stars = 40;
  const reset = M.freshProfile('A'); reset.id = old.id; reset.resetAt = Date.now();
  const m1 = M.merge(old, reset), m2 = M.merge(reset, old);
  return m1.stars === 0 && m2.stars === 0 && !m1.skills['letters.names'] && m1.resetAt === reset.resetAt;
}));

// 11b. Kids' menu (NAV-04) and Grown-ups → Children (MGMT-06)
await page.evaluate(() => LGApp.goHome(true));
const navInfo = () => page.evaluate(() => {
  const n = document.getElementById('kidnav'), bs = [...n.querySelectorAll('button')].filter(b => !b.hidden);
  return { shown: !n.hidden && n.getBoundingClientRect().height > 0, n: bs.length, minH: Math.min(...bs.map(b => b.getBoundingClientRect().height)),
    cur: (n.querySelector('[aria-current="page"]') || {}).dataset?.for, labels: bs.map(b => b.textContent.trim()) };
});
const onHome = await navInfo();
check('kids\' menu: on home with Home, Play, Trophies, Players and Grown-ups, all 64px+ tall (NAV-04)', onHome.shown && onHome.n === 5 && onHome.minH >= 64 && onHome.cur === 'home'
  && ['Home', 'Play', 'Players', 'Grown-ups'].every(l => onHome.labels.some(x => x.includes(l))), JSON.stringify(onHome));
await page.click('#kidnav [data-go="profiles"]');
const onProfiles = await navInfo();
await page.click('#kidnav [data-go="trophies"]');
const onGarage = await navInfo();
await page.click('#kidnav [data-go="home"]');
check('kids\' menu: stays on screen across pages and marks where you are (NAV-04)', onProfiles.shown && onProfiles.cur === 'profiles' && onGarage.shown && onGarage.cur === 'trophies' && (await activeScreen()) === 'home');
await page.click('[data-go="drive"]');
const inGame = await navInfo();
await home();
check('kids\' menu: hidden during a game so it can\'t be tapped by mistake (NAV-04)', !inGame.shown);
// Who's playing → Grown-ups → Children, the path a parent looks for first.
await page.click('#kidnav [data-go="profiles"]');
await page.click('#profiles [data-go="gate:children"]');
const [ga, , gb] = (await page.textContent('#gateQ')).split(' ');
await page.click(`#gateOpts .opt:has(b:text-is("${+ga + +gb}"))`);
const kidsTab = await page.evaluate(() => document.querySelector('#parentBody .tabs .on')?.dataset.tab);
check('Who\'s playing links to Grown-ups → Children behind the grown-up check (MGMT-06)', kidsTab === 'children' && (await page.$$('#parentBody .kidcard')).length === 2 && !(await navInfo()).shown);
await shot('parent-children', true);
// Same-name profile is flagged; remove it with a confirm.
await page.fill('#newKid', 'sam'); await page.click('[data-act="add"]');
const dupCount = (await page.$$('#parentBody .kidcard.dup')).length;
const dupId = await page.evaluate(() => state.id);
await page.click(`.kidcard[data-kid="${dupId}"] [data-kact="remove"]`);
const askedRemove = await page.isVisible('.confirm2');
await page.click('.confirm2 [data-kact="cancel"]');
const keptAfterCancel = await page.evaluate(id => !!LGApp.store.profiles[id], dupId);
await page.click(`.kidcard[data-kid="${dupId}"] [data-kact="remove"]`);
await page.click('.confirm2 [data-kact="remove-ok"]');
check('Children: same names flagged; remove asks first, cancel keeps, confirm removes, even the child playing now (MGMT-06)',
  dupCount === 2 && askedRemove && keptAfterCancel && await page.evaluate(id => !LGApp.store.profiles[id] && Object.keys(LGApp.store.profiles).length === 2 && state.id !== id, dupId));
// Rename and reset.
const samId = await page.evaluate(() => Object.values(LGApp.store.profiles).find(p => p.name === 'Sam').id);
await page.click(`.kidcard[data-kid="${samId}"] [data-kact="rename"]`);
await page.fill(`#rn-${samId}`, 'Sammy'); await page.click(`.kidcard[data-kid="${samId}"] [data-kact="rename-ok"]`);
const samStars = await page.evaluate(id => LGApp.store.profiles[id].stars, samId);
await page.click(`.kidcard[data-kid="${samId}"] [data-kact="reset"]`);
await page.click('.confirm2 [data-kact="reset-ok"]'); await wait(200);
check('Children: rename and reset (keeps name and theme, clears stars and skills) (MGMT-06)', samStars > 0 && await page.evaluate(id => {
  const p = LGApp.store.profiles[id]; return p.name === 'Sammy' && p.theme === 'space' && p.stars === 0 && !Object.keys(p.skills).length && p.resetAt > 0;
}, samId));
await page.click('#parent .home-btn');
check('grown-ups dashboard has a labeled way back to the kids\' home (NAV-05)', (await activeScreen()) === 'home');
// Put the test family back the way the next steps expect.
await page.evaluate(id => { LGApp.renameProfile(id, 'Sam'); LGApp.switchProfile(id); }, samId);
await page.evaluate(() => { LGApp.state.skills['words.sight'] = { level: 2, recent: [], items: {} }; LGApp.save(); });

// 12. Old link, persistence, offline cache
await page.goto(base + 'counting-letters.html');
await wait(700);
check('old counting link opens counting', (await activeScreen()) === 'play' && await page.evaluate(() => Q && Q.skill === 'numbers.count'));
await page.goto(base + 'index.html');
check('progress survives reload', await page.evaluate(() => state.name === 'Sam' && state.skills['words.sight'].level === 2 && Object.keys(LGApp.store.profiles).length === 2));
check('offline cache registers', await page.evaluate(async () => {
  for (let i = 0; i < 20 && !(await navigator.serviceWorker.getRegistration()); i++) await new Promise(r => setTimeout(r, 100));
  return !!(await navigator.serviceWorker.getRegistration());
}));

// 13. UI gate: kid screens fit one tablet screen; answer targets big; dashboard tabs not a long scroll
const tooTall = [];
for (const id of ['home', 'strand', 'play', 'finish', 'garage', 'profiles', 'gate']) {
  if (id === 'strand') await page.evaluate(() => document.querySelector('[data-go="strand:numbers"]').click());
  const h = await page.evaluate(id => { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); return document.documentElement.scrollHeight; }, id);
  if (h > 1280 * 1.1) tooTall.push(`${id}=${h}px`);
}
check('UI gate: kid screens fit one tablet screen', tooTall.length === 0, tooTall.join(', '));
await page.evaluate(() => LGApp.goHome(true));
await page.evaluate(() => document.querySelector('[data-go="strand:letters"]').click());
await page.click('#skillGrid [data-skill="letters.sounds"]');
const small = await page.$$eval('#opts .opt', a => a.filter(x => { const r = x.getBoundingClientRect(); return r.width < 100 || r.height < 100; }).length);
check('UI gate: answer buttons at least 100px', small === 0);
await page.setViewportSize({ width: 390, height: 844 });
const longTabs = [];
await page.evaluate(() => LGApp.openParent('overview'));
for (const t of ['overview', 'letters', 'sounds', 'words', 'numbers', 'shapes', 'feelings', 'wonder', 'music', 'trends', 'checklist', 'children', 'settings']) {
  await page.evaluate(t => LGApp.openParent(t), t);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  if (h > 2600) longTabs.push(t + '=' + h);
}
check('UI gate: dashboard tabs stay short on a phone', longTabs.length === 0, longTabs.join(', '));
const navFolded = !(await page.isVisible('#pnav')) && await page.isVisible('#pmenuBtn');
await page.click('#pmenuBtn');
check('grown-ups dashboard links to the parent website and privacy page (NAV-02)', navFolded && (await page.getAttribute('#pmenuBtn', 'aria-expanded')) === 'true' && await page.evaluate(() => {
  const l = [...document.querySelectorAll('#parent .pnav a')].map(x => x.getAttribute('href'));
  return l.includes('parents/') && l.includes('parents/#/privacy') && [...document.querySelectorAll('#parent .pnav a:not([hidden])')].every(x => x.getBoundingClientRect().height >= 44);
}));
check('phone: grown-ups header is one row and the tabs scroll instead of cutting off', await page.evaluate(() => {
  const bar = document.querySelector('#parent .topbar').getBoundingClientRect(), tabs = document.querySelector('#parent .tabs');
  return bar.height <= 64 && tabs.scrollWidth > tabs.clientWidth && getComputedStyle(tabs).overflowX === 'auto' && document.documentElement.scrollWidth <= 390;
}));
check('Developer console link is hidden unless the developer account is signed in', await page.evaluate(() => {
  const a = document.querySelector('#parent .pnav a[data-dev-only]'), hiddenForOthers = a.hidden && a.getBoundingClientRect().height === 0;
  localStorage.setItem('lgCloudSession', JSON.stringify({ user: { id: (LG_CONFIG.developerUids || [])[0], email: 'dev@example.com' } }));
  LGCloud.showDevLinks(); const shown = !a.hidden && /dev\/$/.test(a.getAttribute('href'));
  localStorage.setItem('lgCloudSession', JSON.stringify({ user: { id: 'someone-else', email: 'x@example.com' } }));
  LGCloud.showDevLinks(); const other = a.hidden;
  localStorage.removeItem('lgCloudSession'); LGCloud.showDevLinks();
  return hiddenForOthers && shown && other;
}));
await page.keyboard.press('Escape');
await shot('parent-phone', true);
check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
server.close();
const nFailed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - nFailed} of ${results.length} checks passed`);
process.exit(nFailed ? 1 : 0);
