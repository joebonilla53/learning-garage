// Checks for Learning Garage School (school/): grade-level lessons and check-on-learning tests, Pre-K to 12th.
// Run: npm test (or node tests/learn.mjs). Firebase is always the fake from tests/fake-firebase.mjs.
// REQ ids are in docs/SCHOOL.md (SCH-01..SCH-10).
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { passGate } from './pin.mjs';
import { useFakeFirebase, fakeDb } from './fake-firebase.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
await mkdir(join(root, 'test-results'), { recursive: true });
const axeSrc = await readFile(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8');
const BLANK = 'window.LG_CONFIG = { firebase: {} };';

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1024, height: 900 } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/permission|Missing or insufficient/i.test(m.text())) page.errors.push(m.text()); });
  await useFakeFirebase(page, { base, config: !!opts.cloud });
  if (!opts.cloud) await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: BLANK }));
  return { ctx, page };
}
async function axe(page) {
  await page.addScriptTag({ content: axeSrc });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes[0].target.join(' '));
  });
}
const settle = page => page.waitForTimeout(150);


const GRADES = 'prek,k,g1,g2,g3,g4,g5,g6,g7,g8,g9,g10,g11,g12';

// ---------- 1. Content ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'school/index.html');
  const r = await page.evaluate(() => LGStudy.list().filter(c => c.kind === 'grade').map(c => {
    const bad = [];
    const objs = Object.keys(c.objIndex);
    c.questions.forEach(q => {
      if (!q.q || !q.ex) bad.push('missing text ' + q.id);
      // Questions are shuffled and shown one at a time, so each one has to carry its own passage.
      if (/\b(in the same (text|story|passage)|that (paragraph|passage|claim|story|text|poem)|the previous question)\b/i.test(q.q || '')) bad.push('needs another question to make sense ' + q.id);
      if (q.choices.length < 3 || new Set(q.choices).size !== q.choices.length) bad.push('choices ' + q.id);
      if (q.choices.some(t => /all of the above|none of the above/i.test(t))) bad.push('all/none ' + q.id);
    });
    objs.forEach(o => { const L = c.lessons[o]; if (!L || !L.sum || !L.pts || L.pts.length < 3 || !L.hook) bad.push('lesson ' + o); if (!c.objIndex[o].std) bad.push('standard ' + o); });
    return { id: c.id, order: c.gradeOrder, kind: c.kind, subjects: c.domains.map(d => d.id).join(), weight: c.domains.reduce((a, d) => a + d.weight, 0),
      objs: objs.length, thin: objs.filter(o => (c.byObj[o] || []).length < 4).length, n: c.questions.length, forms: c.forms.map(f => f.id).join(), minutes: c.forms.map(f => f.minutes).join(),
      speak: !!c.speak, speakChoices: !!c.speakChoices, scale: c.scale.pass === 80 && c.scale.max === 100 && LGStudy.toScale(c, c.scale.passPct) === 80, bad, ids: c.questions.map(q => q.id) };
  }));
  check('content: 14 grades from Pre-K to 12th grade, in order (SCH-01)', r.map(x => x.id).join() === GRADES && r.every((x, i) => x.order === i), r.map(x => x.id).join());
  check('content: every grade has the four subjects (English, math, science, social studies) weighted to 100 (SCH-02)', r.every(x => x.subjects === 'ela,math,sci,soc' && x.weight === 100));
  check('content: every subject has 3+ topics, each with a lesson, a standard code, and 4+ questions (SCH-03)', r.every(x => x.objs >= 12 && !x.thin && !x.bad.length), r.flatMap(x => x.bad).slice(0, 6).join('; '));
  const all = r.flatMap(x => x.ids);
  check('content: 600+ questions in all, every id unique', all.length >= 600 && new Set(all).size === all.length, all.length + ' questions');
  check('content: each grade has a test per subject plus an end-of-grade test (SCH-04)', r.every(x => x.forms === 'ela,math,sci,soc,eog'));
  check('content: Pre-K to 1st grade tests are untimed and read choices aloud; read-aloud up to 3rd grade (SCH-05)',
    r.every(x => (x.order <= 2) === (x.minutes === '0,0,0,0,0')) && r.every(x => x.speak === (x.order <= 4) && x.speakChoices === (x.order <= 2)));
  check('content: mastery scale is 0-100 with 80 = Mastered', r.every(x => x.scale));
  await ctx.close();
}

// ---------- 2. Screens ----------
{
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + 'school/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const home = await page.textContent('main');
  check('ui: home says "Pick a grade" and lists all 14 grades in four groups (SCH-06)', home.includes('Pick a grade') && await page.$$eval('a.course:not([href="#/c/tx13"])', a => a.length) === 14 && await page.$$eval('main h2.h', h => h.length) === 4);
  const homeAxe = await axe(page);
  check('ui: home passes axe (no serious or critical issues)', !homeAxe.length, homeAxe.join(', '));
  check('ui: page title is Learning Garage School', (await page.title()).includes('Learning Garage School'));

  await page.click('a.course[href="#/c/prek"]');
  await page.waitForSelector('#drill');
  const dash = await page.textContent('main');
  const dashAxe = await axe(page);
  check('ui: Pre-K dashboard shows a mastery score for each of the four subjects and a Check on learning tile; passes axe', await page.$$eval('.subj', s => s.length) === 4 && dash.includes('Keep practicing') && await page.isVisible('[data-tile="exam"]') && (await page.textContent('[data-tile="exam"]')).includes('Check on learning') && !(await page.$('[data-tile="cards"]')) && !dashAxe.length, dashAxe.join(', '));
  await page.screenshot({ path: join(root, 'test-results', 'school-prek-390.png'), fullPage: true });

  // Lesson, then quick check answered right with the first (correct) choice.
  await page.goto(base + 'school/index.html#/c/prek/lesson/prek-count');
  await page.waitForSelector('#check');
  check('ui: a lesson shows its key points and the standard it covers (SCH-07)', (await page.textContent('main')).includes('One touch, one number') && (await page.textContent('.std')).includes('ELOF'));
  await page.click('#check');
  await page.waitForSelector('.q');
  check('ui: young grades have a Read aloud button on every question', await page.isVisible('#say'));
  for (let i = 0; i < 4; i++) {
    const want = await page.evaluate(() => { const t = document.querySelector('.stem').textContent; const q = LGStudy.get('prek').questions.find(x => x.q === t); return q.choices[0]; });
    const btns = await page.$$('.choice');
    for (const b of btns) { if ((await b.textContent()).includes(want)) { await b.click(); break; } }
    await page.click('#checkA');
    await page.waitForSelector('.fb');
    await page.click('#nextS');
    await settle(page);
  }
  check('ui: a 4-question quick check ends with 4 of 4 correct', (await page.textContent('main')).includes('4 of 4 correct'));
  const stored = await page.evaluate(() => ({ s: JSON.parse(localStorage.getItem('lgStudy:prek')), sum: JSON.parse(localStorage.getItem('lgSchoolSummary')), adult: localStorage.getItem('lgStudySummary') }));
  check('ui: answers are saved and a school summary (not the adult one) is kept for the family dashboard (SCH-08)', Object.keys(stored.s.q).length === 4 && stored.sum.prek && stored.sum.prek.subjects.length === 4 && stored.sum.prek.grade === 0 && !stored.adult);

  // Untimed subject test for Pre-K.
  await page.goto(base + 'school/index.html#/c/prek/exam');
  check('ui: Check on learning page lists 5 tests with no time limit for Pre-K', (await page.textContent('h1')).includes('Check on learning') && await page.$$eval('[data-form]', b => b.length) === 5 && (await page.textContent('main')).includes('no time limit'));
  await page.click('[data-form="math"]');
  await page.waitForSelector('#timer');
  await settle(page);
  check('ui: Pre-K test shows "No time limit" instead of a countdown', (await page.textContent('#timer')).includes('No time limit'));
  await page.click('.choice >> nth=0');
  page.once('dialog', d => d.accept());
  await page.click('details.card summary');
  await page.click('#finish2');
  await page.waitForSelector('.doms');
  check('ui: finishing a test shows Test results by subject (SCH-09)', (await page.textContent('h1')).includes('Test results'));
  await ctx.close();
}
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'school/index.html#/c/g8/exam');
  await page.click('[data-form="eog"]');
  check('ui: tests from 3rd grade up start with the honesty rules, agreed to first (ACC-07)', await page.isDisabled('#begin'));
  await page.check('#agree'); await page.click('#begin');
  await page.waitForSelector('#timer');
  await settle(page);
  check('ui: 8th grade end-of-grade test is timed (40 minutes, 24 questions from all subjects)', /\d+:\d\d left/.test(await page.textContent('#timer')) && await page.$$eval('.gq', b => b.length) === 24);
  await ctx.close();
}

// ---------- 3. Wiring: family dashboard, links, native build ----------
{
  const build = await readFile(join(root, 'scripts/build-web.mjs'), 'utf8');
  check('apps: school/ is bundled into the Android and iPhone apps', /DIRS = \[[^\]]*'school'/.test(build));
  const kid = await readFile(join(root, 'index.html'), 'utf8');
  check('kids app: School is linked only from the grown-ups dashboard', (kid.match(/school\/index\.html/g) || []).length === 1 && /<section id="parent"[\s\S]*school\/index\.html[\s\S]*<\/section>/.test(kid.split('<!-- GROWN-UPS DASHBOARD -->')[1] || ''));
  const { ctx, page } = await newPage();
  await page.goto(base + 'school/index.html');
  await page.evaluate(() => localStorage.setItem('lgSchoolSummary', JSON.stringify({ g3: { title: '3rd grade', code: 'Grade 3', grade: 4, score: 72, pass: 80, max: 100, band: 'close', seen: 30, total: 48, at: 1,
    subjects: [{ name: 'Reading and writing', score: 85, band: 'ready' }, { name: 'Math', score: 70, band: 'close' }, { name: 'Science', score: 60, band: 'build' }, { name: 'Social studies', score: 50, band: 'build' }] } })));
  await page.goto(base + 'parents/index.html');
  check('parent site: menu links to School', !!(await page.$('#topnav a[href="../school/index.html"]')));
  await page.click('#useDevice');
  await passGate(page);
  await page.waitForSelector('.schoolcard');
  const card = await page.textContent('.schoolcard');
  check('parent site: home shows each started grade with every subject\'s mastery score, linking to the grade (SCH-10)', card.includes('3rd grade') && card.includes('Math 70') && card.includes('Mastered') && !!(await page.$('.schoolcard a[href="../school/index.html#/c/g3"]')));
  const pAxe = await axe(page);
  check('parent site: family page with the School card passes axe', !pAxe.length, pAxe.join(', '));
  await ctx.close();
}

await browser.close();
server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} school checks passed`);
process.exit(failed.length ? 1 : 0);
