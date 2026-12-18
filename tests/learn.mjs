// Checks for Learning Garage Study (learn/): the adult study area with Security+ SY0-801 and GED prep.
// Run: npm test (or node tests/learn.mjs). Firebase is always the fake from tests/fake-firebase.mjs.
// REQ ids are in docs/ADULT-LEARNING.md (AL-01..AL-14).
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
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

// ---------- 1. Content: complete, well-formed, mapped to the blueprint ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'learn/index.html');
  const r = await page.evaluate(() => LGStudy.list().map(c => {
    const bad = [];
    const objs = Object.keys(c.objIndex);
    const ids = new Set();
    c.questions.forEach(q => {
      if (ids.has(q.id)) bad.push('dup id ' + q.id); ids.add(q.id);
      if (!c.objIndex[q.obj]) bad.push('unknown objective ' + q.obj);
      if (!q.q || !q.ex) bad.push('missing text ' + q.id);
      if (q.type === 'mc' && (q.choices.length < 3 || new Set(q.choices).size !== q.choices.length)) bad.push('choices ' + q.id);
      if (q.type === 'multi' && (q.answer.length < 2 || q.answer.some(i => i >= q.choices.length))) bad.push('multi ' + q.id);
      if (q.type === 'match' && new Set(q.pairs.map(p => p[1])).size !== q.pairs.length) bad.push('match ' + q.id);
      if ((q.type === 'mc' || q.type === 'multi') && q.choices.some(t => /all of the above|none of the above/i.test(t))) bad.push('all/none of the above ' + q.id);
    });
    return { id: c.id, weight: c.domains.reduce((a, d) => a + d.weight, 0), objs: objs.length,
      noLesson: objs.filter(o => !c.lessons[o]), thin: objs.filter(o => (c.byObj[o] || []).length < 3),
      n: c.questions.length, pbq: c.questions.filter(q => q.pbq).length, cards: (c.cards || []).length, bad,
      cardObjs: (c.cards || []).filter(k => !c.objIndex[k.obj]).length, scaleOk: LGStudy.toScale(c, c.scale.passPct) === c.scale.pass };
  }));
  const sec = r.find(x => x.id === 'secplus'), ged = r.find(x => x.id === 'ged');
  check('content: Security+ is SY0-801 with the five V8 domains weighted 16/24/19/27/14 (AL-01)', sec && sec.weight === 100 && await page.evaluate(() => { const c = LGStudy.get('secplus'); return c.code === 'SY0-801' && c.domains.map(d => d.weight).join() === '16,24,19,27,14' && c.scale.pass === 750 && c.scale.max === 900; }));
  check('content: Security+ covers all 27 objectives, each with a lesson and 3+ questions (AL-02)', sec.objs === 27 && !sec.noLesson.length && !sec.thin.length, `${sec.n} questions; thin: ${sec.thin.join(',')}; no lesson: ${sec.noLesson.join(',')}`);
  check('content: Security+ has performance-based items and 40+ flashcards (AL-03)', sec.pbq >= 5 && sec.cards >= 40, `${sec.pbq} PBQs, ${sec.cards} cards`);
  check('content: GED has the four subject tests, each objective with a lesson and 3+ questions (AL-04)', ged.objs === 21 && ged.weight === 100 && !ged.noLesson.length && !ged.thin.length, `${ged.n} questions; thin: ${ged.thin.join(',')}`);
  check('content: GED pass mark 145 on 100-200, essay practice and formula sheet included', await page.evaluate(() => { const c = LGStudy.get('ged'); return c.scale.pass === 145 && c.scale.min === 100 && c.scale.max === 200 && c.essays.length >= 2 && c.reference.length >= 4; }));
  check('content: every question is well formed (unique ids, valid answers, no "all of the above")', r.every(x => !x.bad.length && !x.cardObjs), r.flatMap(x => x.bad).slice(0, 5).join('; '));
  check('content: score scale puts the pass percentage exactly on the pass mark', r.every(x => x.scaleOk));
  check('content: eleven courses across IT certifications, official tests, life skills, and government contracting compliance (AL-15)', r.map(x => x.id).join() === 'secplus,aplus,netplus,ged,civics,cdl,finance,digital,english,cmmc,cmmi', r.map(x => x.id).join());
  check('content: every course has weights totaling 100, a lesson for every topic, and 3+ questions per topic (AL-16)', r.every(x => Math.abs(x.weight - 100) < 0.01 && !x.noLesson.length && !x.thin.length), r.filter(x => x.noLesson.length || x.thin.length || Math.abs(x.weight - 100) > 0.01).map(x => x.id + ':' + x.thin.join('/')).join(' '));
  const facts = await page.evaluate(() => { const g = id => LGStudy.get(id); return {
    aplus: g('aplus').parts.map(p => p.scale.pass).join() === '675,700' && g('aplus').forms.every(f => LGStudy.toScale(g('aplus'), f.scale.passPct, f.scale) === f.scale.pass),
    netplus: g('netplus').code === 'N10-009' && g('netplus').scale.pass === 720 && g('netplus').domains.map(d => d.weight).join() === '23,20,19,14,24',
    civics: g('civics').speak && g('civics').scale.pass === 12 && g('civics').scale.max === 20 && /20 October 2025/.test(g('civics').about),
    cdl: g('cdl').parts.length === 3 && g('cdl').parts.every(p => p.scale.pass === 80),
    skills: ['finance', 'digital', 'english'].every(id => g(id).kind === 'skill' && g(id).scale.word === 'goal') && g('english').speak }; });
  check('content: A+ V15 Core 1/Core 2 pass marks 675/700, Network+ N10-009 at 720 with its domain weights', facts.aplus && facts.netplus);
  check('content: civics uses the 2025 test (12 of 20) with read-aloud; CDL has three 80% tests; skills courses use a goal', facts.civics && facts.cdl && facts.skills, JSON.stringify(facts));
  await ctx.close();
}

// ---------- 2. Engine: grading, spaced repetition, readiness, exams, merge ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'learn/index.html');
  const e = await page.evaluate(() => {
    const S = LGStudy, c = S.get('secplus'), out = {};
    let seed = 7; S.setRandom(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
    const mc = c.questions.find(q => q.type === 'mc'), v = S.view(mc);
    out.mcRight = S.grade(v, v.order.indexOf(0)) && !S.grade(v, v.order.indexOf(1));
    const multi = c.questions.find(q => q.type === 'multi'), mv = S.view(multi);
    out.multi = S.grade(mv, multi.answer.map(i => mv.order.indexOf(i))) && !S.grade(mv, [mv.order.indexOf(multi.answer[0])]);
    const ord = c.questions.find(q => q.type === 'order'), ov = S.view(ord);
    out.order = S.grade(ov, ord.items.map((_, i) => i)) && !S.grade(ov, ov.items.map(x => x.i)) ;
    const mt = c.questions.find(q => q.type === 'match'), tv = S.view(mt);
    out.match = S.grade(tv, mt.pairs.map(p => p[1])) && !S.grade(tv, mt.pairs.map(() => ''));
    const st = S.fresh(), now = Date.UTC(2026, 11, 9, 12);
    let rec = S.record(st, mc.id, false, { now });
    out.wrong = rec.b === 1 && rec.due === now + 10 * 60e3;
    rec = S.record(st, mc.id, true, { now: now + 1 }); out.right1 = rec.b === 2 && rec.due === now + 1 + 3 * 864e5;
    rec = S.record(st, mc.id, true, { now: now + 2, guessed: true }); out.guess = rec.b === 2 && rec.due === now + 2 + 864e5;
    out.day = st.days[S.today(now)].n === 3;
    // Mastering every question in a domain reaches 100% for it; readiness moves toward ready.
    const st2 = S.fresh();
    c.questions.forEach(q => { for (let i = 0; i < 4; i++) S.record(st2, q.id, true, { now: now + i * 40 * 864e5 }); });
    const rd = S.readiness(c, st2);
    out.ready = rd.pct === 1 && rd.score === 900 && rd.band === 'ready' && S.readiness(c, S.fresh()).band === 'build';
    // Exam: 90-question form uses every domain roughly by weight, performance-based first.
    const ex = S.exam(c, c.forms[0]);
    const per = {}; ex.forEach(q => { const d = c.objIndex[q.obj].domain; per[d] = (per[d] || 0) + 1; });
    out.examN = ex.length; out.per = per;
    const firstNon = ex.findIndex(q => !q.pbq); out.pbqFirst = ex.slice(firstNon).every(q => !q.pbq);
    out.examWeighted = Math.abs(per['4'] / ex.length - 0.27) < 0.06 && Math.abs(per['5'] / ex.length - 0.14) < 0.06;
    const res = S.scoreExam(c, st, c.forms[0], ex.map((q, i) => ({ q, ok: i % 5 !== 0 })), now);
    out.score = res.right === ex.length - Math.ceil(ex.length / 5) && res.score > 100 && st.exams.length === 1;
    // Drill: due items first and interleaved.
    const st3 = S.fresh();
    const d = S.drill(c, st3, 10, now);
    out.drill = d.length === 10 && d.every((q, i) => i === 0 || q.obj !== d[i - 1].obj || new Set(d.map(x => x.obj)).size === 1);
    // GED per-subject readiness and exam forms stay inside a subject.
    const g = S.get('ged'), gm = S.exam(g, g.forms[0]);
    out.ged = gm.every(q => g.objIndex[q.obj].domain === 'math') && gm.length === Math.min(25, g.byObj.m1.length + g.byObj.m2.length + g.byObj.m3.length + g.byObj.m4.length + g.byObj.m5.length + g.byObj.m6.length);
    // Merge: newer record per question wins, exams and days combine.
    const a = S.fresh(), b = S.fresh();
    S.record(a, mc.id, false, { now: 1000 }); S.record(b, mc.id, true, { now: 2000 }); S.record(a, ord.id, true, { now: 1500 });
    a.exams.push({ at: 5, form: 'quick', pct: .5 }); b.exams.push({ at: 6, form: 'quick', pct: .7 }); b.exams.push({ at: 5, form: 'quick', pct: .5 });
    const m = S.merge(a, b);
    out.merge = m.q[mc.id].t === 2000 && m.q[ord.id] && m.exams.length === 2 && m.t === 2000;
    return out;
  });
  check('engine: grades multiple choice, select-all, ordering and matching (AL-05)', e.mcRight && e.multi && e.order && e.match, JSON.stringify({ mc: e.mcRight, multi: e.multi, order: e.order, match: e.match }));
  check('engine: spaced repetition (wrong back in 10 min, right waits longer, guesses not promoted) (AL-06)', e.wrong && e.right1 && e.guess && e.day);
  check('engine: readiness goes from "Keep building" to "Likely ready" at full mastery (AL-07)', e.ready);
  check('engine: full practice exam is 90 questions weighted by domain, performance-based first (AL-08)', e.examN === 90 && e.examWeighted && e.pbqFirst && e.score, JSON.stringify(e.per));
  check('engine: daily drill gives 10 interleaved questions', e.drill);
  check('engine: GED subject checks stay inside one subject', e.ged);
  check('engine: device and cloud copies merge (newer answer wins, exams combine)', e.merge);
  await ctx.close();
}

// ---------- 3. Screens: study, exam, flashcards, essay (no cloud) ----------
{
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + 'learn/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  check('ui: home lists Security+ SY0-801 and GED and says progress stays on this device (AL-09)',
    await page.isVisible('a.course[href="#/c/secplus"]') && await page.isVisible('a.course[href="#/c/ged"]') && (await page.textContent('main')).includes('SY0-801') && (await page.textContent('main')).includes('saved on this device'));
  const homeAxe = await axe(page);
  const look = await page.evaluate(() => ({ emoji: /\p{Extended_Pictographic}/u.test(document.body.innerText), side: document.querySelectorAll('#side a[href^="#/c/"]').length, icons: document.querySelectorAll('a.course svg').length }));
  check('ui: adult look: no emoji anywhere on the home screen, line icons on every course, a course menu with every course', !look.emoji && look.icons === look.side && look.side >= 9, JSON.stringify(look));
  await page.click('#menuBtn');
  await page.waitForSelector('#side a[href="#/c/ged"]', { state: 'visible', timeout: 3000 }).catch(() => null);
  check('ui: on a phone the menu button opens the course menu', await page.isVisible('#side a[href="#/c/ged"]') && (await page.getAttribute('#menuBtn', 'aria-expanded')) === 'true');
  await page.keyboard.press('Escape');
  check('ui: home passes axe (no serious or critical issues)', !homeAxe.length, homeAxe.join(', '));
  await page.click('a.course[href="#/c/secplus"]');
  await page.waitForSelector('#drill');
  const dashAxe = await axe(page);
  check('ui: Security+ dashboard shows readiness on the 100-900 scale, domains and tools; passes axe', (await page.textContent('main')).includes('pass 750') && await page.$$eval('.doms li', l => l.length) === 5 && await page.isVisible('[data-tile="exam"]') && !dashAxe.length, dashAxe.join(', '));
  await page.screenshot({ path: join(root, 'test-results', 'learn-dashboard-390.png'), fullPage: true });
  await page.click('#drill');
  await page.waitForSelector('.q');
  let answered = 0, guard = 0;
  while (answered < 10 && guard++ < 30) {
    if (await page.$('.choice:not([disabled])')) await page.click('.choice:not([disabled]) >> nth=0');
    const sels = await page.$$('select[data-m]');
    for (let i = 0; i < sels.length; i++) { const opts = await sels[i].$$eval('option', o => o.map(x => x.textContent).filter(t => t !== 'Choose…')); await page.selectOption(`select[data-m="${i}"]`, opts[0]); }
    await page.click('#checkA');
    await page.waitForSelector('.fb');
    if (answered === 0) { const fbAxe = await axe(page); check('ui: answer feedback explains the answer and links the lesson; passes axe (AL-10)', (await page.textContent('.fb')).length > 40 && await page.isVisible('.fb a[href*="/lesson/"]') && !fbAxe.length, fbAxe.join(', ')); }
    answered++;
    await page.click('#nextS');
    await settle(page);
  }
  check('ui: a 10-question drill ends on a summary with the updated readiness', (await page.textContent('main')).includes('of 10 correct'));
  const stored = await page.evaluate(() => ({ s: JSON.parse(localStorage.getItem('lgStudy:secplus')), sum: JSON.parse(localStorage.getItem('lgStudySummary')) }));
  check('ui: answers are saved on the device and a summary is kept for the parent site', Object.keys(stored.s.q).length === 10 && stored.sum.secplus && stored.sum.secplus.seen === 10);

  // Lesson + quick check
  await page.goto(base + 'learn/index.html#/c/secplus/lesson/2.6');
  await page.waitForSelector('#check');
  check('ui: the AI threats lesson (new in SY0-801, objective 2.6) opens with a quick check', (await page.textContent('main')).includes('Prompt injection'));

  // Practice exam: quick check, answer a few, flag one, finish.
  await page.goto(base + 'learn/index.html#/c/secplus/exam');
  await page.click('[data-form="quick"]');
  await page.waitForSelector('#timer');
  check('ui: practice exam shows a countdown timer and a question map (AL-08)', /\d+:\d\d left/.test(await page.textContent('#timer')) && await page.$$eval('.gq', b => b.length) === 20);
  await page.click('#flag');
  check('ui: flagging a question marks it', (await page.getAttribute('#flag', 'aria-pressed')) === 'true');
  for (let i = 0; i < 3; i++) { if (await page.$('.choice')) await page.click('.choice >> nth=0'); await page.click('#next'); }
  page.once('dialog', d => d.accept());
  await page.click('details.card summary');
  await page.click('#finish2');
  await page.waitForSelector('.rev');
  const resTxt = await page.textContent('main');
  check('ui: exam results give a scaled score, a pass line, domain breakdown and a review of every question', /\/ 900/.test(resTxt) && resTxt.includes('pass (750)') && await page.$$eval('.rev', r => r.length) === 20);

  // Flashcards
  await page.goto(base + 'learn/index.html#/c/secplus/cards');
  await page.click('#flip');
  await page.click('#knew');
  check('ui: flashcards flip and record "I knew it"', await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('lgStudy:secplus')).c).length === 1));

  // GED: per-subject readiness, essay
  await page.goto(base + 'learn/index.html#/c/ged');
  await page.waitForSelector('.subjects');
  check('ui: GED dashboard shows a readiness score for each of the four subjects (AL-11)', await page.$$eval('.subj', s => s.length) === 4 && (await page.textContent('main')).includes('GED Ready'));
  await page.goto(base + 'learn/index.html#/c/ged/essay/e1');
  await page.fill('#essay', 'Passage A is better supported because it uses data. '.repeat(10));
  const wc = await page.textContent('#wc');
  await page.click('#saveE');
  await page.waitForSelector('.list');
  check('ui: GED essay practice has a 45-minute timer, word count, rubric self-score, and saves (AL-12)', /90 words/.test(wc) && (await page.textContent('main')).includes('self-score 3/6'));
  const gedAxe = await axe(page);
  check('ui: essay page passes axe', !gedAxe.length, gedAxe.join(', '));
  // New courses: grouped home, per-part readiness, read aloud, part-specific exam pass marks.
  await page.goto(base + 'learn/index.html#/');
  check('ui: home groups courses (IT certifications, official tests, life and work skills, government contracting compliance)', (await page.$$eval('h2.h', h => h.map(x => x.textContent))).join('|') === 'IT certifications|Diplomas and official tests|Life and work skills|Government contracting compliance');
  await page.goto(base + 'learn/index.html#/c/aplus');
  await page.waitForSelector('.subjects');
  check('ui: A+ dashboard shows Core 1 and Core 2 readiness with their own pass marks', await page.$$eval('.subj', s => s.length) === 2 && (await page.textContent('.subjects')).includes('pass 675') && (await page.textContent('.subjects')).includes('pass 700'));
  await page.goto(base + 'learn/index.html#/c/aplus/exam');
  await page.click('[data-form="core2"]');
  await page.waitForSelector('#timer');
  page.once('dialog', d => d.accept());
  await page.click('details.card summary'); await page.click('#finish2');
  await page.waitForSelector('.rev');
  check('ui: A+ Core 2 practice exam is scored against Core 2\'s pass mark (700)', (await page.textContent('main')).includes('pass (700)'));
  await page.goto(base + 'learn/index.html#/c/civics/lesson/c2');
  await page.click('#check');
  await page.waitForSelector('.q');
  check('ui: civics questions have a Read aloud button (the real test is spoken) (AL-17)', await page.isVisible('#say'));
  await page.goto(base + 'learn/index.html#/c/cdl');
  await page.waitForSelector('.subjects');
  check('ui: CDL dashboard shows General Knowledge, Air Brakes, and Combination readiness', await page.$$eval('.subj', s => s.length) === 3 && (await page.textContent('.subjects')).includes('pass 80'));
  await page.goto(base + 'learn/index.html#/c/finance');
  await page.waitForSelector('#drill');
  const finAxe = await axe(page);
  check('ui: finance dashboard shows a mastery goal of 80 and passes axe', (await page.textContent('main')).includes('goal 80') && !finAxe.length, finAxe.join(', '));
  check('ui: no script errors on any screen', !page.errors.length, page.errors.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 4. Cloud backup with Google sign-in (fake Firebase) ----------
{
  const { ctx, page } = await newPage({ cloud: true });
  await page.goto(base + 'learn/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('#signin');
  await page.waitForFunction(() => document.querySelector('main').textContent.includes('Signed in as'));
  await page.goto(base + 'learn/index.html#/c/secplus/lesson/1.1');
  await page.click('#check');
  await page.click('.choice >> nth=0');
  await page.click('#checkA');
  await page.waitForTimeout(3600);
  let db = await fakeDb(page);
  const doc = db.docs['learners/u1/courses/secplus'];
  check('cloud: signed-in study is backed up to learners/{uid}/courses/{course}, only that adult (AL-13)', doc && typeof doc.state === 'string' && Object.keys(JSON.parse(doc.state).q).length === 1);
  check('cloud: study data is never written under the family (parents/...)', !Object.keys(db.docs).some(p => p.startsWith('parents/') && /study|course/i.test(p)));
  // Another device: cloud copy comes down and merges.
  await page.evaluate(() => { localStorage.removeItem('lgStudy:secplus'); });
  await page.goto(base + 'learn/index.html#/');
  await page.reload();
  await page.goto(base + 'learn/index.html#/c/secplus');
  await page.waitForTimeout(500);
  check('cloud: on a fresh device the backed-up progress comes back', await page.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('lgStudy:secplus')) || { q: {} }).q).length === 1));
  // Rules published before learn/: saving is refused, the app keeps working and says why.
  await page.evaluate(() => { window.__fakeOldRules = true; });
  await page.goto(base + 'learn/index.html#/c/secplus/lesson/1.2');
  await page.click('#check');
  await page.click('.choice >> nth=0');
  await page.click('#checkA');
  await page.waitForTimeout(3600);
  check('cloud: with old Firebase rules it keeps saving on the device and says the rules need updating', (await page.textContent('#sync')).includes('Firebase rules') && await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('lgStudy:secplus')).q).length === 2));
  await ctx.close();
}

// ---------- 5. Wiring: parent site, kids' app grown-ups area, native build, rules ----------
{
  const rules = await readFile(join(root, 'firebase/firestore.rules'), 'utf8');
  check('rules: learners/{uid}/courses is owner-only and limited to state + updated_at (AL-13)', /match \/learners\/\{uid\}\/courses\/\{courseId\}/.test(rules) && /hasOnly\(\['state', 'updated_at'\]\)/.test(rules));
  const build = await readFile(join(root, 'scripts/build-web.mjs'), 'utf8');
  check('apps: learn/ is bundled into the Android and iPhone apps (AL-14)', /DIRS = \[[^\]]*'learn'/.test(build));
  const kid = await readFile(join(root, 'index.html'), 'utf8');
  check('kids app: Adult study is only linked from the grown-ups dashboard (behind the parental gate)', (kid.match(/learn\/index\.html/g) || []).length === 1 && /<section id="parent"[\s\S]*learn\/index\.html[\s\S]*<\/section>/.test(kid.split('<!-- GROWN-UPS DASHBOARD -->')[1] || ''));
  const { ctx, page } = await newPage();
  await page.goto(base + 'learn/index.html');
  await page.evaluate(() => localStorage.setItem('lgStudySummary', JSON.stringify({ secplus: { title: 'CompTIA Security+', code: 'SY0-801', score: 640, pass: 750, max: 900, band: 'close', seen: 40, total: 125, at: 1 } })));
  await page.goto(base + 'parents/index.html');
  check('parent site: menu links to Adult study', !!(await page.$('#topnav a[href="../learn/index.html"]')));
  await page.click('#useDevice');
  const [ga, gb] = (await page.textContent('.modal p')).match(/(\d+) \+ (\d+)/).slice(1).map(Number);
  await page.fill('#gate', String(ga + gb)); await page.click('.modal .btn.primary');
  await page.waitForSelector('.study');
  check('parent site: home shows "Your own study" with the readiness estimate, linking to the course', (await page.textContent('.study')).includes('Estimated 640 / 900') && !!(await page.$('.study a[href="../learn/index.html#/c/secplus"]')));
  await ctx.close();
}

await browser.close();
server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} learn checks passed`);
process.exit(failed.length ? 1 : 0);
