// Checks for feedback / bug reports (shared/feedback.js) and the ticket desk (desk/). REQ ids FT-01..FT-12 are in
// docs/FEEDBACK-TICKETS.md. Firebase is always the fake from tests/fake-firebase.mjs; the email mailer is intercepted.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { useFakeFirebase, fakeDb, docsUnder, FAKE_CONFIG } from './fake-firebase.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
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
const MAILER = 'https://script.google.com/macros/s/TEST/exec';
const REF = /^(BUG|FB)-\d{6}-[A-Z0-9]{4}$/;

// cloud: fake Firebase config; mailer: a mailer URL whose posts are captured; blank: no cloud at all.
async function newPage({ cloud = true, mailer = true, blank = false, viewport = { width: 1280, height: 900 }, init = '' } = {}) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.errors = []; page.mails = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await useFakeFirebase(page, { base, config: false });
  const cfg = blank ? 'window.LG_CONFIG = { firebase: {} };' : (cloud ? FAKE_CONFIG : 'window.LG_CONFIG = { firebase: {} };');
  const extra = `window.LG_CONFIG.feedbackEmail = 'dev@example.com';` + (mailer ? `window.LG_CONFIG.feedbackMailerUrl = '${MAILER}';` : '');
  await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: cfg + extra }));
  await page.route(MAILER, r => { page.mails.push(r.request().postData()); r.fulfill({ status: 200, body: '{"ok":true}' }); });
  if (init) await page.addInitScript(init);
  return { ctx, page };
}
async function axe(page) {
  await page.addScriptTag({ content: axeSrc });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes[0].target.join(' '));
  });
}
async function fileReport(page, { type = 'bug', summary = 'Letters game froze', details = 'Tapped B twice and nothing happened.', contact = '' } = {}) {
  await page.waitForSelector('dialog.lgfb-dlg[open]');
  await page.check(`dialog input[name="type"][value="${type}"]`);
  await page.fill('#lgfb-sum', summary);
  await page.fill('#lgfb-det', details);
  if (contact !== null) await page.fill('#lgfb-mail', contact);
  await page.click('dialog .lgfb-btn.go');
  await page.waitForSelector('#lgfb-ref');
  return (await page.textContent('#lgfb-ref')).trim();
}

// ---------- 1. Parent website: corner button, signed-out report, ticket number, email ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'parents/index.html');
  check('parent site: a Feedback button in the corner and a footer link (FT-01)', await page.isVisible('.lgfb-fab') && !!(await page.$('footer [data-feedback]')));
  await page.click('.lgfb-fab');
  await page.waitForSelector('dialog.lgfb-dlg[open]');
  const a = await axe(page);
  check('form: no serious accessibility problems (FT-10)', a.length === 0, a.join('; '));
  await page.click('dialog .lgfb-btn.go');
  check('form: a summary is required', (await page.textContent('#lgfb-err')).includes('summary'));
  await page.fill('#lgfb-sum', 'Car Wash'); await page.fill('#lgfb-mail', 'not-an-email'); await page.click('dialog .lgfb-btn.go');
  check('form: a bad reply email is caught', (await page.textContent('#lgfb-err')).includes('email'));
  await page.fill('#lgfb-mail', '');
  const ref = await fileReport(page, { contact: 'Parent@Example.com' });
  check('bug report gets a BUG-YYMMDD-XXXX ticket number (FT-02)', /^BUG-\d{6}-[A-Z0-9]{4}$/.test(ref), ref);
  const db = await fakeDb(page);
  const t = db.docs['tickets/' + ref];
  check('ticket saved to Firestore tickets/{ref} as New, signed out (FT-03)', t && t.status === 'new' && t.type === 'bug' && t.app === 'parents' && t.reporter_uid == null && t.priority === 'P3');
  check('ticket carries page and device context, contact lower-cased (FT-04)', t && t.page.startsWith('/parents/') && t.context && t.context.browser && t.context.window && t.contact === 'parent@example.com');
  await page.waitForTimeout(200);
  const mail = page.mails[0] && JSON.parse(page.mails[0]);
  check('ticket posted to the email mailer with the same number (FT-05)', mail && mail.ref === ref && mail.summary === 'Letters game froze', String(page.mails.length));
  check('device remembers the number; nothing left waiting', await page.evaluate(r => LGFeedback.mine()[0].ref === r && LGFeedback.pending() === 0, ref));
  await page.click('dialog [data-x]');
  await page.click('footer [data-feedback]');
  const ref2 = await fileReport(page, { type: 'idea', summary: 'Add a Spanish mode' });
  check('idea gets an FB- feedback report number, priority P4 (FT-02)', /^FB-/.test(ref2) && (await fakeDb(page)).docs['tickets/' + ref2].priority === 'P4', ref2);
  check('parent site: no page errors', !page.errors.length, page.errors.join('; '));
  await page.screenshot({ path: join(root, 'test-results', 'feedback-form-done.png') });
  await ctx.close();
}

// ---------- 2. Offline / no cloud: kept on the device, sent later ----------
{
  const { ctx, page } = await newPage({ mailer: false, init: 'window.__fakeFbOffline = true;' });
  await page.goto(base + 'learn/index.html');
  check('adult study: Feedback button and footer link (FT-01)', await page.isVisible('.lgfb-fab') && !!(await page.$('footer [data-feedback]')));
  await page.click('.lgfb-fab');
  const ref = await fileReport(page, { summary: 'Exam timer wrong', contact: '' });
  const txt = await page.textContent('dialog');
  check('offline: still shows a ticket number and says it will send later (FT-06)', REF.test(ref) && txt.includes('send by itself'), txt.slice(0, 120));
  check('offline: shows an email fallback link with the number in the subject', !!(await page.$(`dialog a[href^="mailto:dev@example.com?subject=%5B${ref}%5D"]`)));
  check('offline: report waits on the device', await page.evaluate(() => LGFeedback.pending()) === 1);
  await page.evaluate(() => { window.__fakeFbOffline = false; });
  await page.evaluate(() => LGFeedback.flush());
  const db = await fakeDb(page);
  check('back online: the waiting report reaches the ticket desk with the same number (FT-06)', !!db.docs['tickets/' + ref] && await page.evaluate(() => LGFeedback.pending()) === 0);
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ blank: true, mailer: true });
  await page.goto(base + 'parents/index.html');
  await page.click('.lgfb-fab');
  const ref = await fileReport(page, { summary: 'No cloud here' });
  await page.waitForTimeout(200);
  check('no cloud set up: report still emailed and counts as sent', page.mails.length === 1 && (await page.textContent('dialog')).includes('The developer has it') && await page.evaluate(() => LGFeedback.pending()) === 0, ref);
  await ctx.close();
}

// ---------- 3. Kids' app: only behind the Grown-ups gate ----------
{
  const { ctx, page } = await newPage({ viewport: { width: 1024, height: 768 } });
  await page.goto(base + 'index.html');
  await page.waitForTimeout(300);
  const kidVisible = await page.evaluate(() => Array.prototype.some.call(document.querySelectorAll('[data-feedback], .lgfb-fab'), el => !el.closest('#parent') && el.getClientRects().length));
  check('kids\' app: no feedback button on kid screens (FT-07)', !kidVisible);
  check('kids\' app: report link sits in the Grown-ups dashboard', !!(await page.$('#parent .pnav [data-feedback]')));
  check('kids\' app: feedback script loaded', await page.evaluate(() => !!window.LGFeedback));
  await ctx.close();
}

// ---------- 4. Firestore rules mirror: strangers can't read or overwrite tickets ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'parents/index.html');
  const r = await page.evaluate(async () => {
    const ref = 'BUG-261209-AAAA';
    await LGCloud.submitTicket({ ref, type: 'bug', summary: 'First', app: 'parents', status: 'new', created_at: new Date().toISOString() });
    let over = 'allowed', list = 'allowed';
    try { await LGCloud.submitTicket({ ref, type: 'bug', summary: 'Overwrite', app: 'parents', status: 'new', created_at: '' }); } catch (e) { over = e.status; }
    await LGCloud.signInWithGoogle();
    try { await LGCloud.listTickets(); } catch (e) { list = e.status; }
    return { over, list };
  });
  check('rules: a filed ticket can\'t be overwritten (FT-08)', r.over === 403, String(r.over));
  check('rules: a signed-in parent who is not an admin can\'t list tickets (FT-08)', r.list === 403, String(r.list));
  await ctx.close();
}
{ // the real rules file has the matching pieces
  const rules = await readFile(join(root, 'firebase/firestore.rules'), 'utf8');
  check('rules file: tickets create-only for the public, admin-only read/update (FT-08)',
    /match \/tickets\/\{ref\}/.test(rules) && /allow create: if newTicketOk\(ref\)/.test(rules) && /allow list, update, delete: if isTicketAdmin\(\)/.test(rules) && /\^\(BUG\|FB\)/.test(rules));
}

// ---------- 5. Ticket desk ----------
{
  const { ctx, page } = await newPage({ init: "window.__fakeGoogleUser = { uid: 'stranger', email: 'someone@example.com', displayName: 'S' };" });
  await page.goto(base + 'desk/index.html');
  check('desk: signed out asks for Google sign-in (FT-09)', await page.isVisible('#signin'));
  await page.click('#signin');
  await page.waitForSelector('h1:text("Not on the ticket desk list")');
  check('desk: a non-admin account is refused and shown its user ID to add (FT-09)', (await page.textContent('main')).includes('stranger'));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ init: "window.__fakeGoogleUser = { uid: 'admin1', email: 'dev@example.com', displayName: 'Dev' };" });
  // Seed: one report from the parent site (with an XSS attempt) and an old P1 bug that is past its target date.
  await page.goto(base + 'parents/index.html');
  await page.click('.lgfb-fab');
  const ref = await fileReport(page, { summary: '<img src=x onerror="window.__xss=1">Broken', contact: 'mom@example.com' });
  await page.evaluate(async () => {
    const old = new Date(Date.now() - 10 * 86400000);
    await LGCloud.submitTicket({ ref: 'BUG-261201-OLD2', type: 'bug', summary: 'Old crash', app: 'kids', status: 'new', priority: 'P3', created_at: old.toISOString() });
  });
  await page.goto(base + 'desk/index.html');
  await page.click('#signin');
  await page.waitForSelector('.board');
  check('desk: admin sees the Kanban board with six workflow columns (FT-09)', (await page.$$('.col')).length === 6);
  check('desk: new tickets are in the New column', !!(await page.$(`.col[data-status="new"] .tk[data-ref="${ref}"]`)));
  check('desk: reporter text is shown as text, never run (FT-11)', await page.evaluate(() => !window.__xss) && (await page.textContent(`.tk[data-ref="${ref}"]`)).includes('<img'));
  check('desk: metrics show open, new and past-target counts (FT-12)', /Open/.test(await page.textContent('.stats')) && (await page.textContent('.stat.alert')).includes('1'));
  check('desk: ticket past its target date is flagged Late', (await page.textContent('.tk[data-ref="BUG-261201-OLD2"]')).includes('Late'));
  const a = await axe(page);
  check('desk: board has no serious accessibility problems', a.length === 0, a.join('; '));
  await page.screenshot({ path: join(root, 'test-results', 'desk-board.png') });
  // Drag to In progress
  await page.dragAndDrop(`.tk[data-ref="${ref}"]`, '.col[data-status="progress"]');
  await page.waitForTimeout(200);
  let t = (await fakeDb(page)).docs['tickets/' + ref];
  check('desk: dragging a card to In progress saves the status with a history line (FT-09)', t.status === 'progress' && t.history.length === 1 && /In progress/.test(t.history[0].what) && t.history[0].by === 'dev@example.com');
  // Open, triage, resolve
  await page.click(`.tk[data-ref="${ref}"]`);
  await page.waitForSelector('.panel');
  check('desk: ticket opens with report, reply-to email and device details', (await page.textContent('.panel')).includes('mom@example.com') && (await page.textContent('.panel')).includes('Device'));
  const gh = await page.getAttribute('#pGh', 'href');
  check('desk: "Send to dev board" opens a GitHub issue with the ticket number but not the reporter\'s email (FT-10)', gh.startsWith('https://github.com/joebonilla53/learning-garage/issues/new?') && decodeURIComponent(gh).includes(ref) && !decodeURIComponent(gh).includes('mom@example.com') && gh.includes('labels=bug'));
  await page.selectOption('#pPri', 'P2');
  await page.selectOption('#pStatus', 'resolved');
  await page.selectOption('#pCat', 'Games');
  await page.fill('#pDev', 'https://github.com/joebonilla53/learning-garage/issues/99');
  await page.fill('#pRes', 'Fixed the double tap.');
  await page.click('#pSave');
  await page.waitForTimeout(200);
  t = (await fakeDb(page)).docs['tickets/' + ref];
  check('desk: triage saves priority, category, dev link, resolution and resolved time', t.priority === 'P2' && t.status === 'resolved' && t.category === 'Games' && t.dev_link.endsWith('/99') && t.resolution && t.resolved_at && t.history.length === 2);
  await page.fill('#pNote', 'Asked mom which tablet.');
  await page.click('#pAddNote');
  await page.waitForTimeout(200);
  t = (await fakeDb(page)).docs['tickets/' + ref];
  check('desk: internal notes are kept in the history', t.history.some(h => h.note === 'Asked mom which tablet.'));
  await page.screenshot({ path: join(root, 'test-results', 'desk-ticket.png') });
  await page.click('.panel [data-close]');
  await page.goto(base + 'desk/index.html#/list');
  await page.waitForSelector('table');
  check('desk: list view shows every ticket with a CSV export', (await page.$$('tbody tr')).length === 2 && await page.isVisible('#csv'));
  await page.fill('#fq', 'Old crash');
  check('desk: search filters tickets', (await page.$$('tbody tr')).length === 1);
  check('desk: no page errors', !page.errors.length, page.errors.join('; '));
  await ctx.close();
}

await browser.close();
server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} feedback checks passed`);
process.exit(failed.length ? 1 : 0);
