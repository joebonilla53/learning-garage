// Automated checks for the Trophy Room, buddy voices and reward pace (docs/TROPHY-ROOM.md): play buddy, effort praise, easier second tries,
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
const page = await browser.newPage({ viewport: { width: 412, height: 745 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|ERR_PROXY|ERR_NAME/.test(m.text())) errors.push(m.text()); });
await page.route('https://www.gstatic.com/**', r => r.fulfill({ contentType: 'text/javascript', body: 'export {};' })); // never the live Firebase SDK
const wait = ms => page.waitForTimeout(ms);
const activeScreen = () => page.$eval('.screen.active', e => e.id);
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = name => page.screenshot({ path: join(root, 'test-results', 'trophies-' + name + '.png') });
const said = () => page.evaluate(() => window.__said.slice());

// No live cloud in tests (Firebase SDK is never fetched).
await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LG_CONFIG = { firebase: {} };' }));
// Fake device voices so ranking is testable everywhere (a basic voice, a good one, two natural cloud voices).
await page.addInitScript(() => { window.LG_NO_HANDS_ON = true; }); // plain multiple choice for the PACE checks
await page.addInitScript(() => {
  const list = [
    { name: 'Microsoft David - English (United States)', lang: 'en-US', localService: true },
    { name: 'Google US English', lang: 'en-US', localService: false },
    { name: 'Microsoft Guy Online (Natural) - English (United States)', lang: 'en-US', localService: false },
    { name: 'Microsoft Jenny Online (Natural) - English (United States)', lang: 'en-US', localService: false },
    { name: 'Google Deutsch', lang: 'de-DE', localService: false }
  ];
  if (window.speechSynthesis) speechSynthesis.getVoices = () => list;
});
await page.goto(base + 'index.html');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.evaluate(() => { state.theme = 'street'; state.name = 'Test'; LGApp.save(); });
await page.reload();
await page.evaluate(() => { window.__said = []; const s = LGAudio.speak; LGAudio.speak = (t, r) => { window.__said.push(t); return s(t, r); }; });

// TROPHY-01: one sticker per skill, read from the shared skill list (new skills get stickers automatically).
const n = await page.evaluate(() => ({ skills: LG_SKILLS.length, stickers: LGTrophies.shelf(state).stickers.length, found: LGTrophies.shelf(state).found }));
check('TROPHY-01 a sticker for every skill, none found on a new profile', n.skills === n.stickers && n.found === 0, JSON.stringify(n));
check('TROPHY-01 the kids\' menu has a Trophies button, visible in Street racers', await page.$eval('#navTrophies', b => !b.hidden && getComputedStyle(b).display !== 'none'));

// TROPHY-02: medals only from mastery (box 4+ = right on three separate days). Seed: all letter names mastered (gold),
// 4 of 26 letter sounds (bronze needs 9), and lots of attempts with no mastery in Count it.
await page.evaluate(() => {
  const set = (id, n, b) => { const st = LGModel.skillState(state, id); LGModel.allItems(LG_SKILL[id]).slice(0, n).forEach(i => { st.items[i] = { s: 5, c: 5, b, d: '', due: '', h: '11111' }; }); };
  set('letters.names', 26, 4); set('letters.sounds', 4, 4); set('numbers.count', 20, 2);
  LGApp.save();
});
const tiers = await page.evaluate(() => Object.fromEntries(['letters.names', 'letters.sounds', 'numbers.count', 'music.beat'].map(id => [id, LGTrophies.sticker(state, LG_SKILL[id]).tier])));
check('TROPHY-02 all mastered = gold, a few = sticker only, many tries without mastery = no medal, unplayed = not found',
  tiers['letters.names'] === 4 && tiers['letters.sounds'] === 1 && tiers['numbers.count'] === 1 && tiers['music.beat'] === 0, JSON.stringify(tiers));
check('TROPHY-02 medal thresholds: a third, two thirds, all', JSON.stringify(await page.evaluate(() => LGTrophies.needs(26))) === '[9,18,26]');

// TROPHY-03: opening the room celebrates what is new once, then remembers it.
await page.click('#navTrophies');
await wait(400);
check('TROPHY-03 Trophy Room opens', await activeScreen() === 'trophies');
const room = await page.evaluate(() => ({ gold: document.querySelectorAll('#trBook .stk.t4').length, fresh: document.querySelectorAll('#trBook .stk.fresh').length, newTag: !!document.querySelector('#trBook [data-stk="letters.names"] .stk-new') }));
check('TROPHY-03 gold sticker shows, with NEW on fresh ones', room.gold === 1 && room.fresh >= 1 && room.newTag, JSON.stringify(room));
check('TROPHY-03 the voice cheers the new gold medal', (await said()).some(t => /gold medal for Letter names/.test(t)), (await said()).slice(-1)[0]);
await shot('room');
await page.evaluate(() => { window.__said = []; LGApp.openTrophies(); });
await wait(300);
check('TROPHY-03 the second visit has no NEW stickers and reads the shelf instead', await page.evaluate(() => document.querySelectorAll('#trBook .stk.fresh').length) === 0 && (await said()).some(t => /You found \d+ sticker/.test(t)));

// TROPHY-04: tapping a sticker says what it is and how many more to learn; dots show items; Play starts practice.
await page.click('#trBook [data-stk="letters.sounds"]');
await wait(200);
const det = await page.evaluate(() => ({ shown: !document.querySelector('#trDetail').hidden, dots: document.querySelectorAll('#tdDots i').length, on: document.querySelectorAll('#tdDots i.on').length }));
check('TROPHY-04 sticker detail shows one dot per item, filled for mastered', det.shown && det.dots === 26 && det.on === 4, JSON.stringify(det));
check('TROPHY-04 the voice says how many more for bronze', (await said()).some(t => /Letter sounds\. You know 4! Learn a few more for bronze/.test(t)), (await said()).slice(-1)[0]);
await shot('detail');

// TROPHY-05: Show my grown-up. Not linked: no send button, a hint instead. Linked: sends a proud moment in progress.
await page.click('#trShow');
await wait(700);
const p1 = await page.evaluate(() => ({ open: !document.querySelector('#proud').hidden, send: !document.querySelector('#pcSend').hidden, note: document.querySelector('#pcNote').textContent }));
check('TROPHY-05 proud card opens; without a parent account it asks a grown-up to sign in', p1.open && !p1.send && /sign in/.test(p1.note), JSON.stringify(p1));
check('TROPHY-05 the proud card is read aloud', (await said()).some(t => /^Look what I did!/.test(t)));
await shot('proud');
await page.click('#pcClose');
await page.evaluate(() => { state.cloudId = 'kid-1'; LGApp.save(); });
await page.click('#trShow');
await wait(300);
await page.click('#pcSend');
const proud = await page.evaluate(() => state.proud);
check('TROPHY-05 linked: Send adds a proud moment (counts and skill ids only)', proud && proud.length === 1 && proud[0].gold === 1 && Array.isArray(proud[0].top) && !JSON.stringify(proud[0]).includes('Test'), JSON.stringify(proud));
await page.click('#pcClose');
await page.evaluate(() => { delete state.cloudId; LGApp.save(); });

// TROPHY-06: two copies of a child merge proud moments and seen stickers.
const merged = await page.evaluate(() => {
  const a = JSON.parse(JSON.stringify(state)), b = JSON.parse(JSON.stringify(state));
  a.proud = [{ t: 1 }]; b.proud = [{ t: 2 }]; a.trophySeen = { x: 2 }; b.trophySeen = { x: 4, y: 1 };
  const m = LGModel.merge(a, b); return { proud: m.proud.map(p => p.t), seen: m.trophySeen };
});
check('TROPHY-06 merge keeps every proud moment and the best seen tier', JSON.stringify(merged) === JSON.stringify({ proud: [1, 2], seen: { x: 4, y: 1 } }), JSON.stringify(merged));

// VOICE-01: the best device voice is a natural (neural) one, never a non-English one.
const v = await page.evaluate(() => ({ list: LGAudio.voices().map(x => x.name + ':' + x.quality), using: LGAudio.voice() }));
check('VOICE-01 natural voices rank first, other languages are left out', /Natural/.test(v.list[0]) && !v.list.some(x => /Deutsch/.test(x)) && /Natural/.test(v.using), JSON.stringify(v));

// VOICE-02: kids pick a buddy voice; it plays a sample, is saved, and changes pitch and speed.
await page.click('.tr-voice');
await wait(300);
check('VOICE-02 Buddy voice screen shows 5 buddies', await activeScreen() === 'voices' && await page.$$eval('#voiceGrid [data-voice]', b => b.length) === 5);
await page.click('#voiceGrid [data-voice="truck"]');
const vt = await page.evaluate(() => ({ saved: state.settings.voice, cur: LGAudio.character(), last: window.LGLastSpoken, using: LGAudio.voice() }));
check('VOICE-02 picking Big truck saves it and plays its hello', vt.saved === 'truck' && vt.cur === 'truck' && /Honk honk/.test(vt.last), JSON.stringify(vt));
check('VOICE-02 Big truck prefers a deeper (male) natural voice', /Guy/.test(vt.using), vt.using);
await shot('voices');
await page.reload();
check('VOICE-02 the buddy voice is still picked after reload', await page.evaluate(() => LGAudio.character()) === 'truck');

// VOICE-03: a grown-up can pick a specific device voice (kept on this device only).
await page.evaluate(() => LGApp.openParent('settings'));
await wait(300);
await page.click('#voiceCard summary');
const opts = await page.$$eval('#voicePick option', o => o.map(x => x.textContent));
check('VOICE-03 Grown-ups > Settings lists device voices with natural ones marked', opts.length >= 4 && opts.some(t => /✨ natural/.test(t)), opts.join(' | '));
await page.selectOption('#voicePick', 'Google US English');
check('VOICE-03 the picked voice is used', await page.evaluate(() => LGAudio.voice()) === 'Google US English' && await page.evaluate(() => localStorage.getItem('lgDeviceVoice')) === 'Google US English');
check('VOICE-04 record-a-cheer button is there', await page.$('#recBtn') !== null);

// Grown-ups can verify every objective: the Rewards tab lists each skill with its standard and mastered count.
await page.evaluate(() => LGApp.openParent('rewards'));
await wait(300);
const rows = await page.$$eval('#trophyCard .tr-table tbody tr', r => r.length);
check('TROPHY-07 grown-ups see every learning objective with proof of mastery', rows === n.skills, rows + ' rows');
check('PACE-03 rewards text says stars are for first tries and theme prizes every 25', /first try/.test(await page.textContent('#parentBody')) && /Every 25 stars wins a theme prize/.test(await page.textContent('#parentBody')));

// PACE-01: a right answer after a miss earns praise but no star; a first-try right answer earns one.
await page.evaluate(() => { localStorage.removeItem('lgDeviceVoice'); LGApp.goHome(true); LGApp.startPractice('letters.names'); });
await page.waitForFunction(() => window.Q && !Q.locked && Q.options && Q.options.length >= 2);
let s0 = await page.evaluate(() => state.stars);
const wrongKey = await page.evaluate(() => Q.options.find(o => o.key !== Q.answer).key);
await page.click(`#opts .opt[data-key="${wrongKey}"]`);
await wait(900);
const rightKey = await page.evaluate(() => Q.answer);
await page.click(`#opts .opt[data-key="${rightKey}"]`);
check('PACE-01 right after a miss: no star', await page.evaluate(() => state.stars) === s0);
await page.waitForFunction(() => window.Q && !Q.locked && Q.options && Q.options.length >= 2 && Q.tries === 0, null, { timeout: 15000 });
s0 = await page.evaluate(() => state.stars);
await page.click(`#opts .opt[data-key="${await page.evaluate(() => Q.answer)}"]`);
check('PACE-01 right on the first try: one star', await page.evaluate(() => state.stars) === s0 + 1);
check('PACE-02 missions pay 1 star each (+2 for all three); theme prize every 25 stars',
  await page.evaluate(() => LGModel.MISSION_STARS === 1 && LGModel.MISSION_ALL_BONUS === 2 && LGModel.STARS_PER_PRIZE === 25));

// Parent website: the Trophy Room card (demo family) with proud moments and the objective table.
await page.goto(base + 'parents/index.html');
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload();
await page.click('#demo');
await page.waitForSelector('.kid');
await (await page.$$('.kid'))[0].click();
await page.waitForSelector('.kpis');
const pHash = '';
const card = await page.evaluate(() => { const c = document.querySelector('#trophyCard'); return c ? { proud: /Sent to you/.test(c.textContent), rows: c.querySelectorAll('.tr-table tbody tr').length } : null; });
check('TROPHY-08 parent website shows the Trophy Room card with proud moments and every objective', card && card.proud && card.rows === n.skills, JSON.stringify(card) + ' ' + pHash);
await page.screenshot({ path: join(root, 'test-results', 'trophies-parents.png'), fullPage: true });

check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close(); server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} trophy checks passed`);
process.exit(failed.length ? 1 : 0);
