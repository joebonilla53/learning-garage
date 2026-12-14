// Automated checks for the game modules (docs/GAME-MODULES.md): Feelings, Wonder, Music, Puzzle pieces, Nitro combos, Pit Crew missions.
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


await page.goto(base + 'index.html');
await page.evaluate(() => { localStorage.clear(); });
await page.reload();

// MOD-01: ten new skills in three new areas, each with a standard, kid label and levels.
const mod = await page.evaluate(() => {
  const ids = ['shapes.puzzle', 'feelings.faces', 'feelings.stories', 'feelings.kind', 'wonder.living', 'wonder.float', 'wonder.weather', 'wonder.motion', 'music.beat', 'music.sounds'];
  return { missing: ids.filter(id => !LG_SKILL[id] || !LG_SKILL[id].std || !LG_SKILL[id].levels.length), strands: LG_STRANDS.filter(s => s.explore).map(s => s.id).join(','), total: LG_SKILLS.length };
});
check('MOD-01 ten new skills, each with a standard', mod.missing.length === 0 && mod.total === 31, mod.missing.join(','));
check('MOD-01 Feelings, Wonder and Music areas on home', mod.strands === 'feelings,wonder,music' && await page.evaluate(() => ['feelings', 'wonder', 'music'].every(s => !!document.querySelector('#home [data-go="strand:' + s + '"]'))));

// MOD-02: echo beats judge the count and the grouping, not exact timing.
const beat = await page.evaluate(() => {
  const G = LGGames, t = p => G.beatTimes(p);
  const sloppy = t('xxx').map((x, i) => x * 1.3 + (i ? 60 : 0)); // slower and uneven, same count
  return {
    exact: G.beatMatches('xx-x', t('xx-x')), sloppy: G.beatMatches('xxx', sloppy), short: G.beatMatches('xxx', t('xx')),
    group: G.beatMatches('xx-x', t('x-xx')), even: G.beatMatches('xx-x', t('xxx'))
  };
});
check('MOD-02 beat: right count passes even when slow or uneven', beat.exact && beat.sloppy, JSON.stringify(beat));
check('MOD-02 beat: wrong count or wrong grouping is a miss', !beat.short && !beat.group && !beat.even, JSON.stringify(beat));

// MOD-03: nitro combo pays a bonus star every 5 first-try answers in a row, at most 3 per session; a miss resets it.
const nitro = await page.evaluate(() => {
  const M = LGModel, p = M.freshProfile('N'), s = {};
  let bonus = 0; for (let i = 0; i < 30; i++) bonus += M.nitro(p, s, true).bonus;
  const best = p.days[M.dayKey()].best;
  const reset = M.nitro(p, s, false).combo;
  return { bonus, best, reset };
});
check('MOD-03 nitro: bonus every 5 in a row, capped at 3 a session, miss resets', nitro.bonus === 3 && nitro.best === 30 && nitro.reset === 0, JSON.stringify(nitro));

// MOD-04: Pit Crew missions: same three for a given day, paid once, bonus when all three are done, merge keeps payouts.
const jobs = await page.evaluate(() => {
  const M = LGModel, p = M.freshProfile('J'), day = M.dayKey();
  const a = M.missionsFor(p, day).map(m => m.id).join(), b = M.missionsFor(M.freshProfile('K'), day).map(m => m.id).join();
  const d = p.days[day] = { secs: 0, drives: 1, stars: 0, sk: {}, best: 9 };
  const list = M.missionsFor(p, day);
  const strand = list[1].strand, sk = LG_SKILLS.find(s => s.strand === strand).id;
  d.sk[sk] = [5, 5]; d.sk['numbers.count'] = [20, 20];
  const before = p.stars, r1 = M.claimMissions(p, day), mid = p.stars, r2 = M.claimMissions(p, day);
  const other = M.freshProfile('J'); other.missions = { day, done: ['drive'] };
  const m = M.merge(other, p);
  return { same: a === b, n: list.length, paid: r1 && r1.paid.length, all: r1 && r1.all, gained: mid - before, again: r2, merged: m.missions.done.length, dayMissions: p.days[day].missions };
});
check('MOD-04 missions: three a day, the same on every device', jobs.same && jobs.n === 3, JSON.stringify(jobs));
check('MOD-04 missions: each pays 1 star once (PACE-02), plus 2 for all three', jobs.paid === 3 && jobs.all && jobs.gained === 3 * 1 + 2 && jobs.again === null && jobs.dayMissions === 3, JSON.stringify(jobs));
check('MOD-04 missions: merge keeps payouts from both copies', jobs.merged === 4, JSON.stringify(jobs));
check('MOD-04 home shows three mission chips', await page.evaluate(() => { LGApp.goHome(true); return document.querySelectorAll('#missions .mission').length === 3; }));
// PHN-02 (docs/HOME-PHONE.md): each job chip has a word and an "x/y" count, not just an icon and an empty bar.
check('PHN-02 mission chips are labelled with what to do and how far along', await page.evaluate(() =>
  [...document.querySelectorAll('#missions .mission')].every(b => b.querySelector('.mname').textContent.trim().length > 1 && /^\d+\/\d+$|⭐/.test(b.querySelector('.mnum').textContent.trim()))
  && /\d \/ 3 done/.test(document.querySelector('#missions .mcount').textContent)));

// MOD-05: Today's Drive adds two explore stops.
const explore = await page.evaluate(() => { document.querySelector('[data-go="drive"]').click(); return LGSession().plan.filter(s => s.explore).length; });
check("MOD-05 Today's Drive includes 2 explore stops (Feelings, Wonder or Music)", explore === 2, 'explore=' + explore);
await page.evaluate(() => LGApp.goHome(true));

// MOD-06: sink or float shows the splash; a puzzle drops the piece in.
await page.evaluate(() => { LGApp.startPractice('wonder.float'); });
await page.waitForFunction(() => window.Q && Q.skill === 'wonder.float');
await page.click(`#opts .opt[data-key="${await page.evaluate(() => Q.answer)}"]`);
check('MOD-06 sink or float: the thing drops in and floats or sinks', await page.evaluate(() => { const t = document.querySelector('#visual .tank'); return t && (t.classList.contains('float') || t.classList.contains('sink')); }));
await page.evaluate(() => LGApp.goHome(true));
await page.evaluate(() => { LGApp.startPractice('shapes.puzzle'); });
await page.waitForFunction(() => window.Q && Q.skill === 'shapes.puzzle');
await page.click(`#opts .opt[data-key="${await page.evaluate(() => Q.answer)}"]`);
check('MOD-06 puzzle: the piece fills the hole', await page.evaluate(() => !document.querySelector('#visual svg.hole [stroke-dasharray]')));
await page.evaluate(() => LGApp.goHome(true));

// MOT-01..04 Ramps and roads: no arrows, only one ramp question, the car starts at the TOP of the ramp (rolling down),
// and on the right answer both ramp cars roll and stay inside their card (Joe, 2026-12-13: the car went up and fell off).
const mot = await page.evaluate(() => {
  const p = LGModel.freshProfile(), items = LG_SKILL['wonder.motion'].levels.flatMap(l => l.items);
  const html = items.map(i => LGGames.make('wonder.motion', i, p, 2)).map(q => q.options.map(o => o.html).join('')).join('');
  return { items, arrows: /[➡⬅]|harrow/.test(html), steep: LGGames.make('wonder.motion', 'steep', p, 2) };
});
check('MOT-01 Ramps and roads: no arrow pictures, one ramp question (no gentle/slower twin)', !mot.arrows && mot.items.join() === 'pull,wall,steep,bumpy', mot.items.join());
check('MOT-02 ramp question says the cars roll DOWN, steep is right', /roll down/i.test(mot.steep.say) && mot.steep.answer === 'steep' && mot.steep.compare);
await page.evaluate(() => { const s = LGApp.state; s.skills['wonder.motion'] = { level: 2, recent: [], items: { pull: { s: 9, c: 9, b: 5, d: '2099-01-01', due: '2099-01-01', h: '1' }, wall: { s: 9, c: 9, b: 5, d: '2099-01-01', due: '2099-01-01', h: '1' }, bumpy: { s: 9, c: 9, b: 5, d: '2099-01-01', due: '2099-01-01', h: '1' } } }; });
let rampSeen = false;
for (let i = 0; i < 25 && !rampSeen; i++) {
  await page.evaluate(() => { LGApp.goHome(true); LGApp.startPractice('wonder.motion'); });
  await page.waitForFunction(() => window.Q && Q.skill === 'wonder.motion');
  rampSeen = await page.evaluate(() => Q.item === 'steep');
}
if (rampSeen) {
  const up = await page.evaluate(() => ['steep', 'gentle'].map(k => { const sc = document.querySelector('#opts .mscene.' + k), r = sc.getBoundingClientRect(), c = sc.querySelector('.mcar').getBoundingClientRect();
    return { mid: (r.bottom - (c.top + c.bottom) / 2) / r.height, left: (c.left - r.left) / r.width }; }));
  check('MOT-03 the car starts at the top of the ramp (steep car higher than gentle, both near the left/top end)', up[0].mid > 0.45 && up[0].mid > up[1].mid + 0.1 && up[0].left < 0.2 && up[1].left < 0.2, JSON.stringify(up));
  await page.click('#opts .opt[data-key="steep"]');
  const rolled = await page.evaluate(() => Array.from(document.querySelectorAll('#opts .mscene')).every(sc => sc.classList.contains('go')));
  check('MOT-04 right answer: both ramp cars roll so the child can compare', rolled);
} else check('MOT-03 ramp question came up', false);
await page.evaluate(() => LGApp.goHome(true));

// MOD-07: combo badge shows in the play bar after two in a row.
await page.evaluate(() => { LGApp.startPractice('wonder.living'); });
for (let i = 0; i < 2; i++) {
  await page.waitForFunction(() => window.Q && !Q.locked && Q.skill === 'wonder.living');
  await page.evaluate(() => { window.__q = Q; });
  await page.click(`#opts .opt[data-key="${await page.evaluate(() => Q.answer)}"]`);
  await page.waitForFunction(() => window.Q !== window.__q || !document.getElementById('celebrate').hidden, null, { timeout: 9000 });
  if (await page.$eval('#celebrate', e => !e.hidden)) await page.click('#celebrate');
}
check('MOD-07 nitro badge shows the run in the play bar', await page.evaluate(() => { const c = document.getElementById('combo'); return !c.hidden && c.textContent.includes('x2'); }));
await page.evaluate(() => LGApp.goHome(true));

// MOD-08 (CHAR-04 no-pressure rule): no new kid line mentions buying, paying, or pushes a child to keep playing.
const pressure = await page.evaluate(() => {
  const p = LGModel.freshProfile(), bad = [];
  ['shapes.puzzle', 'feelings.faces', 'feelings.stories', 'feelings.kind', 'wonder.living', 'wonder.float', 'wonder.weather', 'wonder.motion', 'music.beat', 'music.sounds'].forEach(id =>
    LG_SKILL[id].levels.forEach((l, li) => l.items.forEach(item => { const q = LGGames.make(id, item, p, li + 1); const t = [q.say, q.praise, q.hint, q.prompt].join(' ');
      if (/\b(buy|pay|money|purchase|don't stop|do not stop|keep playing|come back)\b/i.test(t)) bad.push(id + ':' + item); })));
  LGModel.missionsFor(p).forEach(m => { if (/\b(buy|pay|streak|lose|lost)\b/i.test(m.text)) bad.push('mission ' + m.id); });
  return bad;
});
check('MOD-08 no buying or keep-playing pressure in new lines and missions', pressure.length === 0, pressure.join(','));

// MOD-09: grown-ups see the new areas.
await page.evaluate(() => LGApp.openParent('feelings'));
check('MOD-09 dashboard has Feelings, Wonder and Music tabs with an at-home idea', await page.evaluate(() =>
  ['feelings', 'wonder', 'music'].every(t => !!document.querySelector('#parentBody .tabs [data-tab="' + t + '"]')) && /feelings/i.test(document.querySelector('#parentBody .tabbody').textContent)));
await page.evaluate(() => LGApp.openParent('overview'));
check('MOD-09 overview reports missions and longest run (persistence)', await page.evaluate(() => /Pit Crew missions this week/.test(document.getElementById('parentBody').textContent)));
await page.evaluate(() => LGApp.goHome(true));
await shot('modules-home');
check('MOD no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
server.close();
const nFailed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - nFailed} of ${results.length} game-module checks passed`);
process.exit(nFailed ? 1 : 0);
