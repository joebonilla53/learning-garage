// Checks for the parent PIN, the protected test page and the parent's confirmation (shared/gate.js, school/focus.js, parents/).
// REQ ids are in docs/ACCOUNTS-AND-TESTS.md (ACC-01..ACC-12). Firebase is always the fake from tests/fake-firebase.mjs.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { passGate } from './pin.mjs';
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
const look = async (page, name) => { await page.screenshot({ path: join(shots, 'accounts-' + name + '.png'), fullPage: true }); return { axe: await axe(page), wide: await wide(page) }; };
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

// Leaves the page for ms (another tab or app) and comes back. Headless Chrome keeps focus, so the page is told instead.
async function leave(page, ms) {
  await page.evaluate(() => { document.hasFocus = () => false; window.dispatchEvent(new Event('blur')); }); await settle(page, ms);
  await page.evaluate(() => { delete document.hasFocus; window.dispatchEvent(new Event('focus')); }); await settle(page, 100);
}
const stem = page => page.locator('#stem, .stem').first().innerText();

// ---------- 1. Parent PIN ----------
{
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + 'index.html'); await settle(page, 400);
  const r = await page.evaluate(async () => {
    const G = LGGate, weak = ['1234', '1111', '9876', '123', 'abcd'].every(p => G.weak(p)) && !G.weak('4826');
    await G.setPin('4826'); G.lock();
    const raw = localStorage.lgParentLock, wrong = []; for (let i = 0; i < 5; i++) wrong.push(await G.tryPin('0000'));
    const wait = G.waitLeft(), during = await G.tryPin('4826');
    const v = JSON.parse(localStorage.lgParentLock); v.until = Date.now() - 1; localStorage.lgParentLock = JSON.stringify(v);
    await G.tryPin('0000'); const wait2 = G.waitLeft();
    const w = JSON.parse(localStorage.lgParentLock); w.until = 0; localStorage.lgParentLock = JSON.stringify(w);
    const ok = await G.tryPin('4826'), open = G.unlocked(); G.lock();
    return { weak, plain: raw.includes('4826'), rounds: JSON.parse(raw).rounds, wrong, wait, during, wait2, ok, open, shut: G.unlocked() };
  });
  check('easy PINs are refused (ACC-01)', r.weak);
  check('only a salted hash is kept, 600,000 rounds (ACC-02)', !r.plain && r.rounds >= 600000);
  check('five wrong tries pause it, even for the right PIN, and the wait doubles (ACC-03)', r.wrong.every(x => !x) && r.wait > 25e3 && !r.during && r.wait2 > 55e3, r.wait + ', ' + r.wait2);
  check('the right PIN opens it, and it locks again (ACC-01)', r.ok && r.open && !r.shut);
  await page.evaluate(() => { localStorage.removeItem('lgParentLock'); LGGate.ask(() => { window.opened = true; }); });
  check('first-time dialog is accessible', clean(await look(page, 'pin-new')));
  await page.fill('#lggY', String(new Date().getFullYear() - 8)); await page.fill('#lggN', '4826'); await page.fill('#lggR', '4826'); await page.click('#lggGo');
  check('a child’s birth year is turned away (ACC-04)', /parent or guardian/.test(await page.locator('#lggE').innerText()) && !await page.evaluate(() => LGGate.hasPin()));
  await passGate(page); check('a parent sets the PIN and goes on', await page.evaluate(() => window.opened === true));
  await page.evaluate(() => { LGGate.lock(); LGGate.ask(() => {}); }); check('PIN dialog is accessible', clean(await look(page, 'pin')));
  await page.fill('#lggP', '9402'); await page.click('#lggGo'); await page.waitForFunction(() => document.querySelector('#lggE').textContent);
  check('a wrong PIN keeps it shut', /not right/.test(await page.locator('#lggE').innerText()) && !await page.evaluate(() => LGGate.unlocked()));
  check('no page errors (PIN)', !page.errors.length, page.errors.join('|'));
  await ctx.close();
}
// ---------- 2. Forgotten PIN, and the family dashboard ----------
{
  const { ctx, page } = await newPage({ cloud: true });
  const as = (uid, email) => page.evaluate(([uid, email]) => { window.__fakeGoogleUser = { uid, email, displayName: uid }; return LGCloud.signOut().then(() => LGCloud.signInWithGoogle()); }, [uid, email]);
  await page.goto(base + 'parents/index.html#/signin'); await as('mom', 'mom@example.com');
  await page.evaluate(() => LGGate.setPin('4826')); await page.evaluate(() => LGGate.lock());
  await page.goto(base + 'parents/index.html#/family'); await page.reload(); await settle(page, 600);
  check('the dashboard stays locked behind the PIN, even while signed in (ACC-05)', !await page.locator('.kids').count() && /PIN/.test(await page.locator('main').innerText()));
  check('locked page is accessible', clean(await look(page, 'locked')));
  await page.evaluate(() => { window.done = 0; LGGate.ask(() => { window.done = 1; }); });
  await page.evaluate(() => { window.__fakeGoogleUser = { uid: 'kid', email: 'kid@example.com', displayName: 'kid' }; });
  await page.click('#lggF'); await page.waitForFunction(() => document.querySelector('#lggE') && document.querySelector('#lggE').textContent);
  check('another Google account cannot reset the PIN (ACC-06)', !await page.locator('#lggN').count(), await page.locator('#lggE').innerText());
  await page.evaluate(() => { window.__fakeGoogleUser = { uid: 'mom', email: 'mom@example.com', displayName: 'mom' }; });
  await page.click('#lggF'); await page.waitForSelector('#lggN'); await page.fill('#lggN', '7391'); await page.fill('#lggR', '7391'); await page.click('#lggGo'); await page.waitForFunction(() => window.done);
  check('the parent’s Google account resets it (ACC-06)', await page.evaluate(async () => { LGGate.lock(); return LGGate.tryPin('7391'); }));

  // ---------- 3. The protected test page ----------
  await page.goto(base + 'parents/index.html#/add'); await page.reload(); await settle(page, 600); await page.fill('#dname', 'Sam'); await page.selectOption('#band', 'g8'); await page.click('#save'); await settle(page, 500);
  await page.goto(base + 'parents/index.html#/family'); await page.reload(); await settle(page, 700);
  await page.locator('.kid', { hasText: 'Sam' }).click(); await settle(page, 600); await page.locator('.headbtns [data-openschool]').click(); await settle(page, 700);
  await page.goto(base + 'school/index.html#/check/q/well'); await page.reload(); await begin(page);
  check('menus are hidden and copying is blocked during a test (ACC-08)', !await page.locator('.topnav').isVisible() && await page.evaluate(() => !document.querySelector('#stem').dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true }))));
  const q0 = await stem(page); await leave(page, 300);
  check('a blink away changes nothing (ACC-09)', await stem(page) === q0 && !await page.locator('.cover').count());
  await page.evaluate(() => { document.hasFocus = () => false; window.dispatchEvent(new Event('blur')); }); await settle(page, 100);
  check('the question is covered while away (ACC-09)', await page.locator('.cover').isVisible());
  await leave(page, 2200); check('cover is accessible', clean(await look(page, 'cover')));
  await page.click('#coverGo'); const q1 = await stem(page);
  check('coming back brings a different question (ACC-09)', q1 !== q0);
  await page.reload(); await begin(page);
  check('reloading the page swaps the question too (ACC-09)', await stem(page) !== q1);
  await page.evaluate(() => { for (let i = 0; i < 40 && document.querySelector('#idk'); i++) { document.querySelector('[data-o="0"]').click(); document.querySelector('#ans').click(); } });
  await page.goto(base + 'school/index.html#/check/report'); await settle(page, 400);
  const rep = await page.locator('main').innerText();
  check('the report says how it was taken and offers a retake (ACC-10)', /Worth a retake/.test(rep) && /left the page/.test(rep) && /too fast/.test(rep) && await page.locator('[data-redo]').count() === 1);
  check('report is accessible', clean(await look(page, 'report')));

  // A grade test: an untouched question is swapped, an answered one is kept.
  await page.goto(base + 'school/index.html#/c/g8/exam'); await page.click('[data-form="math"]'); await page.check('#agree'); await page.click('#begin'); await page.waitForSelector('#timer');
  const e0 = await stem(page); await leave(page, 2200); await page.click('#coverGo'); const e1 = await stem(page);
  await page.locator('.choice').first().click(); await leave(page, 2200); await page.click('#coverGo');
  check('grade test: an unanswered question is swapped, an answered one stays (ACC-09)', e1 !== e0 && await stem(page) === e1);
  page.once('dialog', d => d.accept()); await page.locator('details.card summary').click(); await page.click('#finish2'); await page.waitForSelector('.doms');
  check('grade test: the result shows it (ACC-10)', /left the page 2 times/.test(await page.locator('main').innerText()));
  await page.evaluate(() => LGApp.flush()); await settle(page, 300);

  // ---------- 4. The parent's word ----------
  await page.goto(base + 'parents/index.html#/family'); await page.evaluate(() => LGGate.unlock()); await page.reload(); await settle(page, 700); await page.locator('.kid', { hasText: 'Sam' }).click(); await settle(page, 600);
  await page.locator('#skillsreport details summary').first().click(); await page.locator('#testcard summary').first().click();
  check('parent: sees the flag, the reasons and three answers to ask about (ACC-11)', /Worth a retake/.test(await page.locator('#skillsreport').innerText()) && await page.locator('#skillsreport .trust ol li').count() === 3);
  check('parent: report is accessible', clean(await look(page, 'parent')));
  await page.locator('#skillsreport [data-how="talked"]').click(); await settle(page, 600);
  check('parent: “Explained them well” is saved and shown (ACC-12)', /Confirmed by a parent/.test(await page.locator('#skillsreport').innerText()));
  await page.reload(); await settle(page, 800);
  check('parent: the confirmation is kept with the account (ACC-12)', /Confirmed by a parent/.test(await page.locator('#skillsreport').innerText()));
  check('no page errors (family)', !page.errors.length, page.errors.join('|'));
  await ctx.close();
}
await browser.close(); server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
