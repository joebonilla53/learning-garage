// Checks for school learner profiles and the skills check (school/learners.js, school/check.js, school/texas/, parents/).
// REQ ids are in docs/SKILLS-CHECK.md (SKC-01..SKC-12). Firebase is always the fake from tests/fake-firebase.mjs.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { useFakeFirebase } from './fake-firebase.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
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
const look = async (page, name) => { await page.screenshot({ path: join(shots, 'skills-' + name + '.png'), fullPage: true }); return { axe: await axe(page), wide: await wide(page) }; };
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

// ---------- 1. Content ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'school/index.html');
  const r = await page.evaluate(() => {
    const bad = [], ids = new Set(), qs = new Set(); let items = 0, longest = 0, practice = 0, strands = 0;
    LGTexas.subjects.forEach(s => s.strands.forEach(st => {
      strands++; practice += st.practice.length;
      st.items.forEach(x => { items++; if (ids.has(x.id) || qs.has(x.q + (x.passage || ''))) bad.push('dup ' + x.id); ids.add(x.id); qs.add(x.q + (x.passage || ''));
        if (x.choices.length !== 4 || new Set(x.choices).size !== 4) bad.push('choices ' + x.id); if (!x.std || x.level < 6 || x.level > 9) bad.push('std ' + x.id);
        const L = x.choices.map(c => c.length); if (L[0] > Math.max(...L.slice(1)) * 1.15) longest++; });
      st.practice.forEach(p => { if (qs.has(p[0])) bad.push('practice repeats check ' + p[0]); });
      if (st.lesson.more) { const g = LGStudy.get(st.lesson.more[0]); if (!g || !g.objIndex[st.lesson.more[0] + '-' + st.lesson.more[1]]) bad.push('more ' + st.id); }
    }));
    return { bad, items, longest, practice, strands, subjects: LGTexas.subjects.map(s => s.id).join() };
  });
  check('content: 6 subjects, 23 skills, every question unique, four choices, tied to a Texas standard (SKC-01)', !r.bad.length && r.strands === 23 && r.subjects === 'ela,math,sci,world,hist,well', JSON.stringify(r));
  check('content: right answers are not given away by being clearly longest (SKC-02)', r.longest / r.items < 0.15, r.longest + ' of ' + r.items);
  await ctx.close();
}
// ---------- 2. A learner on this device ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'school/index.html#/check'); await settle(page);
  check('the check asks who is learning first (SKC-03)', await page.locator('main a[href="#/who"]').count());
  await page.goto(base + 'school/index.html#/who');
  check('new learner form is accessible', clean(await look(page, 'who')));
  await page.fill('#nm', 'Sam'); await page.selectOption('#ng', 'g8'); await page.click('#addForm button'); await settle(page);
  const home = await page.locator('main').innerText();
  check('home greets the learner, offers the skills check and puts 8th grade first (SKC-03)', /Good (morning|afternoon|evening), Sam/.test(home) && /Start the skills check/.test(home) && await page.evaluate(() => { const h = [...document.querySelectorAll('main a[href^="#/c/"]')].map(a => a.getAttribute('href')); return h.length > 4 && h.every(x => x.startsWith('#/c/g8')) && !!document.querySelector('#side a[href="#/c/tx13"]'); }));
  check('home is accessible', clean(await look(page, 'home')));
  await page.goto(base + 'school/index.html#/check'); check('intro is accessible', clean(await look(page, 'intro')));
  await page.goto(base + 'school/index.html#/check/q/ela');
  check('rules come first, and are accessible (ACC-07)', await page.locator('#begin').isDisabled() && clean(await look(page, 'rules')));
  await begin(page);
  check('no right or wrong shown, and "I don’t know yet" is offered (SKC-04)', await page.locator('#idk').count() === 1 && await page.locator('#ans').isDisabled());
  await page.locator('.choice').first().click(); await page.locator('#ans').click();
  check('question page is accessible, no feedback on the last answer', clean(await look(page, 'question')) && !/Correct|Not quite/.test(await page.locator('main').innerText()));
  await page.reload(); await begin(page);
  check('stopping keeps the place (SKC-05)', /Question 2 of/.test(await page.locator('.qhead').innerText()));
  const lv = { ela: 9, math: 6, sci: 8, world: 0, hist: 7, well: 9 };
  for (const s of Object.keys(lv)) await sit(page, s, lv[s]);
  await page.goto(base + 'school/index.html#/check/report'); await settle(page);
  const rep = await page.evaluate(() => LGTexas.report(LGApp.state('tx13').checks.slice(-1)[0]));
  const st = Object.fromEntries(rep.subjects.map(s => [s.id, s.status]));
  check('report matches a made-up learner: strong in English, weak in world cultures (SKC-06)', rep.done && ['ahead', 'on'].includes(st.ela) && st.world === 'work' && ['work', 'near'].includes(st.math), JSON.stringify(st));
  check('report lists what to work on first, with lesson links (SKC-07)', rep.focus.length === 5 && await page.locator('main ol a[href*="/lesson/tx-"]').count() === 5);
  check('report is accessible', clean(await look(page, 'report')));
  await page.locator('main ol a[href*="/lesson/tx-"]').first().click(); await settle(page);
  check('a gap opens its own lesson with a quick check (SKC-07)', await page.locator('#check').count() === 1 && /TEKS/.test(await page.locator('main').innerText()));
  check('lesson is accessible', clean(await look(page, 'lesson')));
  // Second learner on the same device
  await page.goto(base + 'school/index.html#/who'); await page.fill('#nm', 'Ana'); await page.selectOption('#ng', 'g4'); await page.click('#addForm button'); await settle(page);
  check('a second learner starts empty, and a 4th grader is not offered the middle school check (SKC-08)', await page.evaluate(() => LGApp.state('tx13').checks.length === 0) && !/skills check/i.test(await page.locator('main').innerText()));
  await page.goto(base + 'parents/index.html'); await settle(page);
  check('no page errors', !page.errors.length, page.errors.join('|'));
  await ctx.close();
}
// ---------- 3. Family account, a teen's own sign-in ----------
{
  const { ctx, page } = await newPage({ cloud: true, viewport: { width: 390, height: 844 } });
  const as = (uid, email) => page.evaluate(([uid, email]) => { window.__fakeGoogleUser = { uid, email, displayName: uid }; return LGCloud.signOut().then(() => LGCloud.signInWithGoogle()); }, [uid, email]);
  await page.goto(base + 'parents/index.html#/signin'); await as('mom', 'mom@example.com');
  await page.goto(base + 'parents/index.html#/add'); await page.reload(); await settle(page, 600);
  await page.fill('#dname', 'Sam'); await page.selectOption('#band', 'g8');
  check('parent: choosing a school grade hides the little-kid theme and sessions (SKC-09)', await page.locator('section[data-group]:visible').count() === 1);
  check('parent add form is accessible', clean(await look(page, 'parent-add')));
  await page.click('#save'); await settle(page, 600);
  check('parent: school child page with skills check and sign-in card (SKC-09)', await page.locator('#skillsreport').count() === 1 && await page.locator('#signincard').count() === 1);
  await page.fill('#semail', 'teen@example.com'); await page.click('#linkForm button'); await settle(page);
  check('parent: must confirm 13 or older before a sign-in is added (SKC-10)', await page.locator('#linkForm').count() === 1);
  await page.check('#is13'); await page.click('#linkForm button'); await settle(page, 600);
  check('parent: sign-in added', /teen@example.com/.test(await page.locator('#signincard').innerText()));
  // Little brother in the kids' app stays separate
  await page.evaluate(() => LGCloud.saveChild({ display_name: 'Bo', age_band: 'k' }));

  await page.goto(base + 'school/index.html'); await as('teen', 'teen@example.com'); await page.reload(); await settle(page, 600);
  check('teen: sees who linked the account and must say yes (SKC-10)', /mom@example.com/.test(await page.locator('#offer').innerText()));
  check('teen: confirm card is accessible', clean(await look(page, 'teen-offer')));
  await page.click('#offerYes'); await settle(page, 600);
  check('teen: own profile opens', /Good (morning|afternoon|evening), Sam/.test(await page.locator('main').innerText()));
  await sit(page, 'math', 7); await settle(page, 200);
  await page.evaluate(() => LGApp.flush()); await settle(page, 400);
  check('teen: phone report is accessible', (await page.goto(base + 'school/index.html#/check/report'), await settle(page, 500), clean(await look(page, 'report-phone'))));
  await page.goto(base + 'parents/index.html'); await page.reload(); await settle(page, 900);
  check('teen: parents’ dashboard sends them to School (SKC-11)', /This page is for parents/.test(await page.locator('main').innerText()));

  // A new device: progress follows the sign-in
  await page.evaluate(() => Object.keys(localStorage).filter(k => /^lgS/.test(k)).forEach(k => localStorage.removeItem(k)));
  await page.goto(base + 'school/index.html'); await page.reload(); await settle(page, 600); await page.click('#offerYes'); await settle(page, 300);
  await page.goto(base + 'school/index.html#/check'); await settle(page, 700);
  check('teen: work follows to a new device (SKC-05)', await page.evaluate(() => LGApp.state('tx13').checks.length === 1) && /Done/.test(await page.locator('main').innerText()));

  // A stale device that goes straight to a question must not overwrite newer answers saved elsewhere.
  const stale = await page.evaluate(async () => {
    const id = LGLearners.active().id, who = { family: 'mom', child: id }, st = await LGCloud.getCourse(who, 'tx13'), r = st.checks[0];
    LGTexas.answer(r, LGTexas.next(r, 'sci', []).id, 1); st.t = Date.now(); await LGCloud.saveCourse(who, 'tx13', st); return { n: r.a.length };
  });
  await page.goto(base + 'school/index.html#/check/q/sci'); await page.reload(); await begin(page);
  check('teen: opening a question directly loads newer answers first (SKC-05)', /Question 2 of/.test(await page.locator('.qhead').innerText()), await page.locator('.qhead').innerText());
  // Another device saves while this one is open: both sets survive.
  const kept = await page.evaluate(async () => {
    const who = { family: 'mom', child: LGLearners.active().id }, st = await LGCloud.getCourse(who, 'tx13');
    st.checks.unshift(Object.assign(LGTexas.newRound(8), { id: 'other-device', at: 1, a: [{ id: 'x', r: 1 }] })); await LGCloud.saveCourse(who, 'tx13', st);
    document.querySelector('#idk').click(); await LGApp.flush();
    return (await LGCloud.getCourse(who, 'tx13')).checks.map(c => c.id + ':' + c.a.length);
  });
  check('teen: saving adds to another device’s work instead of replacing it (SKC-05)', kept.length === 2 && kept.some(x => x === 'other-device:1') && kept.some(x => x.endsWith(':' + (stale.n + 1))), kept.join());
  await as('mom', 'mom@example.com');
  await page.goto(base + 'parents/index.html#/family'); await page.reload(); await settle(page, 900);
  const cards = await page.locator('.kids').innerText();
  check('parent: family page shows both children, the older one with the skills check (SKC-12)', /Sam/.test(cards) && /Bo/.test(cards) && /1 of 6 parts done/.test(cards), cards.replace(/\n/g, ' ').slice(0, 200));
  await page.locator('.kid', { hasText: 'Sam' }).click(); await settle(page, 700);
  check('parent: sees the math result (SKC-12)', /Math/.test(await page.locator('#skillsreport').innerText()));
  check('parent report is accessible', clean(await look(page, 'parent-report')));
  await page.evaluate(() => localStorage.setItem('lgSchoolActive', '"someone-else"'));
  await page.evaluate(() => { const a = document.createElement('a'); a.dataset.openschool = ''; document.body.append(a); a.click(); a.remove(); });
  check('parent: general School links open no learner’s profile (SKC-08)', await page.evaluate(() => localStorage.getItem('lgSchoolActive') === null));
  await page.locator('.headbtns [data-openschool]').click(); await settle(page, 900);
  check('parent: Open School goes to that learner, with the same results', /Good (morning|afternoon|evening), Sam/.test(await page.locator('main').innerText()));
  await page.goto(base + 'parents/index.html#/family'); await settle(page, 700); await page.locator('.kid', { hasText: 'Sam' }).click(); await settle(page, 700);
  await page.click('#unlinkS'); await page.click('[data-ok]'); await settle(page, 600);
  check('parent: removing the sign-in brings the add form back', await page.locator('#linkForm').count() === 1);
  await as('teen', 'teen@example.com');
  const cut = await page.evaluate(() => { const l = JSON.parse(localStorage.lgSchoolLearners)[0]; return LGCloud.getCourse({ family: 'mom', child: l.id }, 'tx13').then(() => 'open', e => e.code || 'refused'); });
  check('teen: removed sign-in can no longer reach the profile (SKC-10)', cut !== 'open', cut);
  check('no page errors (family)', !page.errors.length, page.errors.join('|'));
  await ctx.close();
}
await browser.close(); server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
