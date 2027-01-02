// Checks for the front door (start/) and the recorded voice (shared/voice.js, voice/).
// REQ ids are in docs/VOICE.md (VOI-01..05) and docs/ACCOUNTS-AND-TESTS.md (ACC-13). Firebase is always the fake from tests/fake-firebase.mjs.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { useFakeFirebase } from './fake-firebase.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join(root, path)); res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? '  (' + detail + ')' : ''}`); };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const shots = join(root, 'test-results'); await mkdir(shots, { recursive: true });
const axeSrc = await readFile(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8');

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1024, height: 900 } });
  const page = await ctx.newPage(); page.errors = []; page.setDefaultTimeout(6000);
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/permission|Missing or insufficient|404/i.test(m.text())) page.errors.push(m.text()); });
  await useFakeFirebase(page, { base, config: !!opts.cloud });
  if (!opts.cloud) await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LG_CONFIG = { firebase: {} };' }));
  return { ctx, page };
}
async function axe(page) {
  await page.addScriptTag({ content: axeSrc });
  return page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes[0].target.join(' ')));
}
const settle = (page, ms = 250) => page.waitForTimeout(ms);
const wide = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const look = async (page, name) => { await page.screenshot({ path: join(shots, 'start-' + name + '.png'), fullPage: true }); return { axe: await axe(page), wide: await wide(page) }; };
const clean = r => r.axe.length === 0 && r.wide <= 0;
// Agrees to the test rules, when they are shown, and waits for the question.
async function begin(page) {
  await page.waitForSelector('#begin, #idk'); await settle(page, 400);
  if (await page.locator('#begin').count()) { await page.check('#agree'); await page.click('#begin'); }
  await page.waitForSelector('#idk');
}
// Answers a whole subject on screen: ability is the hardest level this learner gets right.
async function sit(page, sid, ability) {
  await page.goto(base + 'school/index.html#/check/q/' + sid); await page.reload(); await begin(page);
  await page.evaluate(a => {
    for (let i = 0; i < 60 && document.querySelector('#idk'); i++) {
      const t = document.querySelector('#stem').textContent;
      if (LGTexas.subjects.some(s => s.strands.some(st => st.items.some(x => x.q === t && x.level <= a)))) { document.querySelector('[data-o="0"]').click(); document.querySelector('#ans').click(); }
      else document.querySelector('#idk').click();
    }
  }, ability);
}


// ---------- 1. Front door ----------
{
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base); await page.waitForURL('**/start/');
  check('a first visit opens the front door for every age (ACC-13)', /Who is learning today/.test(await page.locator('h1').innerText()) && await page.locator('.stages a').count() === 4 && !await page.locator('#known').isVisible());
  check('front door is accessible on a phone', clean(await look(page, 'phone')));
  await page.evaluate(() => localStorage.setItem('lgSchoolLearners', JSON.stringify([{ id: 'a', name: 'Sam', grade: 'g8' }])));
  await page.reload(); await page.locator('.person', { hasText: 'Sam' }).click(); await settle(page, 400);
  check('a learner on this device goes straight to their own dashboard (ACC-13)', /Good (morning|afternoon|evening), Sam/.test(await page.locator('main').innerText()));
  await page.goto(base + 'start/'); await page.locator('.stages a').nth(2).click(); await settle(page, 400);
  check('choosing a stage never opens the last learner’s profile (ACC-13)', !/, Sam/.test(await page.locator('h1').first().innerText()) && await page.evaluate(() => !localStorage.getItem('lgSchoolActive')));
  await page.goto(base + 'index.html'); await settle(page, 400); await page.evaluate(() => { state.name = 'Bo'; LGApp.updateProfile ? LGApp.updateProfile({}) : 0; const s = JSON.parse(localStorage.learningGarage); s.profiles[s.active].name = 'Bo'; localStorage.learningGarage = JSON.stringify(s); });
  await page.goto(base); await settle(page, 400);
  check('a device with a child’s progress still opens the early learning app', !page.url().includes('/start/'));
  check('no “player” wording (ACC-13)', !/\bplayers?\b|who is playing/i.test(await page.evaluate(() => document.body.textContent)));
  await page.goto(base + 'start/'); check('both kinds of learner are listed', await page.locator('.person').count() === 2);
  check('no page errors (front door)', !page.errors.length, page.errors.join('|'));
  await ctx.close();
}
// ---------- 2. Recorded voice ----------
{
  const { ctx, page } = await newPage();
  const clips = []; page.on('request', r => { const m = /voice\/(\w+)\.mp3/.exec(r.url()); if (m) clips.push(m[1]); });
  await page.goto(base + 'index.html'); await settle(page, 300);
  const r = await page.evaluate(() => {
    const V = LGVoice, t = s => V.split(s).map(p => p.text).join('|');
    return { a: t('Find the word: look'), b: t('What rhymes with cat? hat, dog, or sun?'), c: t('Yes! 3.5 is more.'), d: V.key('Yes!') === V.key('yes') && V.key('Hello there my friend!') !== V.key('Hello there my friend?'), free: V.has('Kiddo Zorblax says hi') };
  });
  check('a line is cut into sentences and list items (VOI-02)', r.a === 'Find the word:|look'.replace(':', '') && r.b === 'What rhymes with cat?|hat|dog|or sun?' && r.c === 'Yes!|3.5 is more.' && r.d, JSON.stringify(r));
  check('free text has no recording, so the device’s voice reads it (VOI-03)', !r.free);
  // Many random questions in every theme: almost every line must have its recording.
  const c = await page.evaluate(() => {
    const miss = {}, M = LGModel, seen = l => { if (!l) return; n++; if (!LGVoice.has(l)) miss[l] = 1; }; let n = 0;
    Object.keys(M.THEMES).forEach(theme => { const p = JSON.parse(JSON.stringify(state)); p.theme = theme;
      Object.values(LG_SKILL).forEach(sk => sk.levels.forEach((lv, i) => M.itemsUpTo(sk, i + 1).forEach(item => { const qs = [];
        try { qs.push(LGGames.make(sk.id, item, p, i + 1)); } catch (e) { /* hands-on only */ }
        LGJobs.tasksFor(sk.id, item, null).forEach(t => qs.push(LGJobs.make(t, item, p, i + 1)));
        qs.forEach(q => { seen(q.say); (q.sayParts || []).forEach(seen); seen(q.praise); seen(q.hint); }); }))); });
    return { n, miss: Object.keys(miss) };
  });
  check('early learning: at least 99% of question lines are recorded (VOI-01)', c.miss.length / c.n < 0.01, c.miss.length + ' of ' + c.n + ' missing: ' + c.miss.slice(0, 4).join(' / '));
  const fixed = await page.evaluate(() => ['Hi! What do you want to play?', "Let's go!", 'You made it! Great job!', 'Job done!', 'Level up!', 'Who is learning today?', 'Pick a buddy voice!', 'Welcome to the Tune Shop! What will you pick?'].filter(x => !LGVoice.has(x)));
  check('early learning: everyday lines are recorded (VOI-01)', !fixed.length, fixed.join(' / '));
  const cars = await page.evaluate(() => { const out = ['Win the cars before this one first!'], say = l => out.push(l);
    Object.values(LGCars.PRESETS).forEach(x => { say('Vroom! ' + x[1] + '!'); say('Good as new! ' + x[1] + '!'); });
    for (let n = 1; n <= Math.max(...LGModel.CAR_PRICES.map(c => c[1])); n++) say(n + (n === 1 ? ' more star' : ' more stars') + ' to win this car!');
    return out.filter(x => !LGVoice.has(x)); });
  check('every car in the Tune Shop is spoken in the recorded voice (VOI-01)', !cars.length, cars.slice(0, 4).join(' / '));
  await page.mouse.click(5, 300); clips.length = 0;
  await page.evaluate(() => LGAudio.speak('Great job! You did it!')); await settle(page, 2500);
  check('speaking plays the clips in order (VOI-01)', new Set(clips).size >= 2, clips.join());
  clips.length = 0; await page.evaluate(() => { LGAudio.setVoiceName('Some device voice'); LGAudio.speak('Great job!'); }); await settle(page);
  check('a device voice picked by a parent is used instead (VOI-04)', !clips.length);
  await page.goto(base + 'school/index.html'); await settle(page);
  const s = await page.evaluate(() => { const all = LGStudy.list().filter(c => c.speak).flatMap(c => c.questions.flatMap(q => [q.say || q.q].concat(c.speakChoices ? q.choices : []))).filter(x => /[\p{L}\p{N}]/u.test(x)); return { n: all.length, miss: all.filter(x => !LGVoice.has(x)) }; });
  check('School: every read-aloud question is recorded (VOI-01)', s.n > 200 && !s.miss.length, s.miss.length + ' of ' + s.n + ' ' + s.miss.slice(0, 3).join(' / '));
  check('no page errors (voice)', !page.errors.length, page.errors.join('|'));
  await ctx.close();
}
await browser.close(); server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
