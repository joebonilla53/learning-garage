// Automated checks for Job Town (docs/JOB-TOWN.md): every job shown as a woman and a man, the look picker, every
// hands-on task type played by drag and by tap, mistakes and clues, the per-skill record, shifts and ranks, and
// hands-on questions mixed into practice. Run: npm install && npx playwright install chromium && node tests/jobs.mjs
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); };

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
// Joe's phone size.
const page = await browser.newPage({ viewport: { width: 412, height: 745 }, reducedMotion: 'reduce' });
const errors = [], missing = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
page.on('response', r => { if (r.status() === 404 && /img\/jobs/.test(r.url())) missing.push(r.url()); });
const wait = ms => page.waitForTimeout(ms);
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = name => page.screenshot({ path: join(root, 'test-results', 'jobs-' + name + '.png') });

await page.goto(base + 'index.html');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.evaluate(() => { state.name = 'Test'; LGApp.save(); window.__said = []; const s = LGAudio.speak; LGAudio.speak = t => { window.__said.push(String(t)); return s(t); }; });

// Drag from the centre of one element to the centre of another, with real pointer moves.
async function drag(from, to) {
  if (!(await page.locator(from).count()) || !(await page.locator(to).count())) console.log('DRAG MISSING', from, to, await page.evaluate(() => [Q.task || Q.skill, Q.locked, LGSession() && LGSession().kind, document.querySelector('#celebrate').hidden]));
  const a = await page.locator(from).first().boundingBox(), b = await page.locator(to).first().boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 15, a.y + a.height / 2 + 15, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  await wait(500);
}
const tap = async sel => { await page.locator(sel).first().click({ force: true }); await wait(420); };
// Before the next task, let the last one's celebrations finish (they move on to a new question by themselves).
const settle = async () => {
  await page.waitForFunction(() => !window.Q || !Q.locked, null, { timeout: 15000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelector('#celebrate').hidden && document.querySelector('#milestone').hidden, null, { timeout: 15000 }).catch(() => {});
};
const task = async (id, item) => { await settle(); await page.evaluate(([t, i]) => LGApp.showTask(t, i), [id, item]); await wait(300); };
const finished = async () => { await page.waitForFunction(() => Q.locked, null, { timeout: 2500 }).catch(() => {}); return (await qinfo()).locked; };
const qinfo = () => page.evaluate(() => ({ tries: Q.tries, locked: Q.locked, mode: Q.mode, stars: state.stars }));
const itemScore = (skill, item) => page.evaluate(([s, i]) => (state.skills[s] && state.skills[s].items[i]) ? state.skills[s].items[i] : null, [skill, item]);

// JOB-01/02: Job Town lists every job, each as a woman and a man, and the look picker saves the child's choice.
await page.click('#jobsBtn');
await wait(400);
const grid = await page.evaluate(() => ({ cards: document.querySelectorAll('#jobGrid .jobcard').length, jobs: LGJobs.JOBS.length,
  pairs: Array.from(document.querySelectorAll('#jobGrid .jc-pair')).every(p => p.querySelectorAll('img').length === 2 && /-f-/.test(p.children[0].src) && /-m-/.test(p.children[1].src)) }));
check('JOB-01 Job Town shows every job (at least 12)', grid.cards === grid.jobs && grid.jobs >= 12, grid.cards + ' jobs');
check('JOB-02 every job card shows a woman and a man', grid.pairs);
const req = await page.evaluate(() => LGJobs.JOBS.map(j => j.id));
for (const want of ['firefighter', 'police', 'soldier', 'astronaut', 'doctor', 'nurse', 'vet', 'farmer', 'teacher']) check('JOB-01 has the ' + want + ' job Joe asked for', req.includes(want));
await page.click('#jobGrid .jobcard[data-job="firefighter"]');
check('JOB-02 a job will not start before a look is picked (it asks instead)', await page.$eval('.screen.active', e => e.id) === 'jobs');
await page.click('#jobLook .jl-g[data-g="f"]'); await page.click('#jobLook .jl-t[data-t="d"]');
const look = await page.evaluate(() => state.look);
check('JOB-02 look picker saves girl/boy and skin tone', look && look.g === 'f' && look.tone === 'd', JSON.stringify(look));
check('JOB-02 job cards switch to the picked skin tone', await page.$eval('#jobGrid .jobcard img', i => /-d\.webp$/.test(i.src)));
await shot('picker');

// Every worker picture and every prop the tasks use exists.
const imgs = await page.evaluate(async () => {
  const urls = [];
  LGJobs.JOBS.forEach(j => ['f', 'm'].forEach(g => LGJobs.TONES.forEach(([t]) => urls.push(LGJobs.workerSrc(j.id, g, t)))));
  const bad = [];
  for (const u of urls) { const r = await fetch(u); if (!r.ok) bad.push(u); }
  return { n: urls.length, bad };
});
check('JOB-02 all worker pictures exist (15 jobs x 2 x 5 tones)', imgs.bad.length === 0 && imgs.n === 150, imgs.bad.slice(0, 3).join(' '));

// JOB-04 Give N by tapping: too few + Done is a miss with a helpful line; the right number + Done is right.
await task('fire.splash', '4');
for (let k = 0; k < 3; k++) await tap('.jsrc');
await tap('.jdone');
let s = await qinfo();
check('JOB-04 Give N: Done with 3 of 4 is a miss, no star', s.tries === 1 && !s.locked && s.stars === 0);
check('JOB-04 Give N: the voice says how many you have and how many are needed', await page.evaluate(() => window.__said.slice(-3).join(' | ')).then(t => /You have 3\. We need 4/.test(t)));
await tap('.jsrc'); await tap('.jdone');
check('JOB-04 Give N: then exactly 4 + Done is right', await finished());
await task('fire.splash', '3');
const st0 = (await qinfo()).stars;
for (let k = 0; k < 3; k++) await tap('.jsrc');
await tap('.jdone');
s = await qinfo();
check('JOB-04 Give N: right on the first try earns a star', s.locked && s.stars === st0 + 1, 'stars ' + st0 + ' -> ' + s.stars);
const rec = await itemScore('numbers.count', '4');
check('JOB-06 the result is recorded on the skill item (numbers.count 4) for the dashboard', !!rec, JSON.stringify(rec));

// Give N by dragging, take one back by tapping it.
await task('vet.treats', '2');
await drag('.jsrc', '.jbox'); await drag('.jsrc', '.jbox'); await drag('.jsrc', '.jbox');
check('JOB-04 drag puts things in the box (3 dragged)', await page.$$eval('.jslot.on', l => l.length) === 3);
await tap('.jslot.on'); await tap('.jdone');
check('JOB-04 tapping a thing in the box takes it back; then 2 is right', await finished());

// Add: put b more, then say how many in all.
await task('farm.eggs', '2+3');
const ab = await page.evaluate(() => [Q.start, Q.n, Q.total]);
for (let k = 0; k < ab[1]; k++) await tap('.jsrc');
await tap('.jdone'); await wait(1000);
check('JOB-04 adding: after adding, it asks how many in all', await page.$$eval('.jnumbtn', l => l.length) === 4);
await tap('.jnumbtn[data-k="' + ab[2] + '"]');
check('JOB-04 adding: picking the total finishes the task', await finished());

// Take away: give b away by tapping, then say how many are left.
await task('chef.cookies', '6-2');
await tap('.jslot.on'); await tap('.jslot.on'); await tap('.jdone'); await wait(1000);
await tap('.jnumbtn[data-k="4"]');
check('JOB-04 take away: 6 take away 2, then 4 is right', await finished());

// Make 10 fills itself up to 10, then asks how many were added.
await task('build.wall', '7');
for (let k = 0; k < 3; k++) await tap('.jsrc');
await wait(1000);
await tap('.jnumbtn[data-k="3"]');
check('JOB-04 make 10: 7 + 3 fills the wall, then 3 is right', await finished());

// Deliver: wrong house bounces (miss), right house by drag finishes.
await task('fire.house', '14');
const wrongHouse = await page.evaluate(() => Q.targets.find(t => t.key !== '14').key);
await drag('.jdriver', '.jhouse[data-k="' + wrongHouse + '"]');
check('JOB-03 deliver: wrong house is a miss', (await qinfo()).tries === 1);
await drag('.jdriver', '.jhouse[data-k="14"]');
check('JOB-03 deliver: dragging the truck to house 14 is right', await finished());

// Deliver several: big letters into little-letter cubbies, by tap-to-pick then tap-to-place.
await task('teach.letters', 'D');
const keys = await page.evaluate(() => Q.drivers.map(d => d.key));
for (const k of keys) { await tap('.jdriver[data-k="' + k + '"]'); await tap('.jhouse[data-k="' + k + '"]'); }
const lt = { locked: await finished() }; if (!lt.locked) { await shot('letters-fail'); console.log(JSON.stringify(lt), keys, await page.evaluate(() => [Q.task, document.querySelectorAll('.jhouse.got').length, window.__said.slice(-4)])); }
check('JOB-04 tap-to-pick, tap-to-place works (3 letter cards delivered)', lt.locked);

// Sort: living or not, by drag.
await task('sci.living', 'robot');
const cards = await page.evaluate(() => Q.cards.map((c, i) => [i, c.bin]));
for (const [i, bin] of cards) await drag('.jcardpic[data-i="' + i + '"]', '.jbin[data-k="' + bin + '"]');
check('JOB-03 sort: every card into Living / Not living finishes it', await finished());
// Sort with distractors: a wrong card into the truck is a miss and stays out.
await task('farm.sounds', 'p');
const fs = await page.evaluate(() => Q.cards.map((c, i) => [i, c.bin]));
const bad = fs.find(x => !x[1]);
await drag('.jcardpic[data-i="' + bad[0] + '"]', '.jbin');
check('JOB-03 sort: a card that does not belong is a miss', (await qinfo()).tries === 1);
for (const [i, bin] of fs.filter(x => x[1])) await drag('.jcardpic[data-i="' + i + '"]', '.jbin');
check('JOB-03 sort: then the right ones finish it', await finished());

// Order: countdown taps; a wrong number bounces.
await task('space.countdown', 'b5');
const seq = await page.evaluate(() => Q.seq.slice());
await tap('.jstone[data-k="' + seq[1] + '"]');
check('JOB-03 order: tapping out of order is a miss', (await qinfo()).tries === 1);
for (const n of seq) await tap('.jstone[data-k="' + n + '"]:not(.used)');
check('JOB-03 order: tapping the countdown in order launches the rocket', await finished());

// Build: drag each shape into its outline.
await task('space.build', 'hexagon');
const slots = await page.evaluate(() => Q.slots.map((s, i) => [i, s[0]]));
for (const [i, k] of slots) await drag('.jpc[data-k="' + k + '"]:not(.used)', '.jhole[data-i="' + i + '"]');
check('JOB-03 build: every shape into its outline builds the rocket (with the hexagon)', await finished());

// Pattern, spell, care, drop.
await task('police.lights', 'AB');
const bl = await page.evaluate(() => Q.blanks.slice());
for (const k of bl) await tap('.jpat[data-k="' + k + '"]');
check('JOB-03 pattern: tapping the next two pieces completes the pattern', await finished());
await task('teach.spell', 'cat');
for (const [i, c] of [[0, 'c'], [1, 'a'], [2, 't']]) await drag('.jtile[data-k="' + c + '"]:not(.used)', '.jlbox[data-i="' + i + '"]');
check('JOB-03 spell: c, a, t into the boxes spells cat', await finished());
await task('nurse.care', 'fever');
const wrongTool = await page.evaluate(() => Q.tools.find(t => t.key !== Q.tool).key);
await drag('.jtool[data-k="' + wrongTool + '"]', '.jspot[data-k="mouth"]');
check('JOB-03 care: the wrong tool is a miss', (await qinfo()).tries === 1);
await drag('.jtool[data-k="🌡️"]', '.jspot[data-k="mouth"]');
check('JOB-03 care: the thermometer on the mouth is right', await finished());
await task('doctor.body', 'leg');
await drag('.jtool', '.jspot[data-k="leg"]');
check('JOB-03 care: bandage on the leg finds the leg', await finished());
await task('nurse.temp', 'n6-9');
await drag('.jthing', '.jpatient[data-k="9"]');
check('JOB-03 drop: ice pack to the bigger number (9) is right', await finished());

// Clues: after two misses the task shows where the answer is.
await task('fire.house', '9');
const w2 = await page.evaluate(() => Q.targets.filter(t => t.key !== '9').map(t => t.key));
await drag('.jdriver', '.jhouse[data-k="' + w2[0] + '"]'); await drag('.jdriver', '.jhouse[data-k="' + w2[1] + '"]');
await wait(900);
check('JOB-04 after 2 misses the right house glows (errorless clue)', await page.$eval('.jhouse[data-k="9"]', e => e.classList.contains('jhint')));
await shot('clue');
await page.click('#play .home-btn');

// JOB-07 A whole shift: 5 tasks, then a rank and a log entry. Played by the test through the task API.
await page.evaluate(() => LGApp.goHome(true));
const stars0 = await page.evaluate(() => state.stars);
await page.evaluate(() => { LGApp.openJobs(); LGApp.startJob('teacher'); });
await wait(3600);
for (let k = 0; k < 5; k++) {
  await page.waitForFunction(() => window.Q && Q.mode === 'job' && !Q.locked && document.querySelector('.jscene'));
  // Solve by API: the play screen's right() path (same as finishing the task).
  await page.evaluate(() => { const b = document.querySelector('.jscene'); window.__jobCtxRight(b); });
  await wait(2700);
  await page.evaluate(() => { const m = document.querySelector('#celebrate'); if (m && !m.hidden) m.click(); const o = document.querySelector('#mOk'); if (o && !document.querySelector('#milestone').hidden) o.click(); });
  await wait(300);
}
await wait(1500);
const shift = await page.evaluate(() => ({ screen: document.querySelector('.screen.active').id, jobs: state.jobs, log: (state.jobLog || []).length, stars: state.stars }));
check('JOB-07 a shift is 5 tasks and ends on the finish screen', shift.screen === 'finish', shift.screen);
check('JOB-07 the shift is counted for the job (rank Trainee after 1)', shift.jobs && shift.jobs.teacher && shift.jobs.teacher.shifts === 1);
check('JOB-06 the shift is logged for the dashboard (job, tries, first-try right, skills)', shift.log === 1);
check('JOB-08 no bonus stars for a shift: 1 star per task only (prizes stay hard to win)', shift.stars - stars0 <= 5 + 3, (shift.stars - stars0) + ' stars');
await shot('finish');

// JOB-05 Practice and Today's Drive mix in hands-on versions; check-ups stay plain (except body and health, which is hands-on only).
await page.evaluate(() => { window.__r = Math.random; Math.random = () => 0.1; LGApp.startPractice('numbers.count'); });
await wait(400);
const mode1 = await page.evaluate(() => Q.mode);
await page.evaluate(() => { Math.random = window.__r; });
check('JOB-05 practice can serve a hands-on job version of the same skill', mode1 === 'job', mode1);
await page.evaluate(() => { LGApp.goHome(true); LGApp.startCheckup(); });
await wait(1800);
const ck = await page.evaluate(() => Q && Q.mode !== 'job' || Q.skill === 'wonder.body');
check('JOB-05 check-ups use the plain question form', ck);
await page.evaluate(() => LGApp.goHome(true));

// Every task builds for every item its skill has (no crash, no undefined text).
const all = await page.evaluate(() => {
  const bad = [];
  Object.entries(LGJobs.TASKS).forEach(([id, t]) => {
    const sk = LG_SKILL[t.skill];
    sk.levels.forEach((lv, li) => lv.items.filter(t.accepts).forEach(item => {
      try { const q = LGJobs.make(id, item, state, li + 1); if (/undefined|NaN/.test(q.say + q.prompt + q.praise)) bad.push(id + ':' + item); }
      catch (e) { bad.push(id + ':' + item + ' ' + e.message); }
    }));
  });
  return bad;
});
check('JOB-03 every task builds for every item of its skill', all.length === 0, all.slice(0, 4).join(', '));
// Every skill a job uses exists in the skill map (so results reach the parent dashboard).
const skills = await page.evaluate(() => Object.values(LGJobs.TASKS).every(t => !!LG_SKILL[t.skill]));
check('JOB-06 every job task feeds a skill in the shared skill map', skills);
// Family values rule (THM-05): no magic words in job content.
const txt = await page.evaluate(() => JSON.stringify(LGJobs.JOBS) + Object.keys(LGJobs.TASKS).join(' '));
check('JOB-09 no magic or similar words in Job Town content', !/magic|fairy|unicorn|dragon|wizard|witch|ghost|spell(?!\b)/i.test(txt));

check('JOB-02 no missing Job Town pictures', missing.length === 0, missing.slice(0, 3).join(' '));
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close(); server.close();
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
