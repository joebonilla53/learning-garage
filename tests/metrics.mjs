// Checks for anonymous usage metrics (shared/metrics.js), their security rules, the parent opt-out and the developer
// dashboard (/dev/). Beats are caught by Playwright routing, so nothing reaches a real Google project.
// Run: node tests/metrics.mjs (part of npm test). Exits non-zero on any failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { useFakeFirebase, FAKE_CONFIG } from './fake-firebase.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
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
const METRICS_URL = 'https://metrics.test/commit';
const ON_CONFIG = FAKE_CONFIG + ` window.LG_CONFIG.metricsOnLocalhost = true; window.LG_CONFIG.metricsUrl = '${METRICS_URL}';`;
const ALLOWED = ['v', 'i', 's', 'n', 'area', 'plat', 'dev', 'day', 'first', 'secs', 'ref', 'acct', 'theme', 'ed', 'ev'];

// A context whose shared/config.js turns metrics on and whose beats are caught. fail = answer 503 (offline server).
async function setup({ config = ON_CONFIG, init = '', fail = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 1280 } });
  const beats = [], bodies = [];
  const state = { fail };
  await useFakeFirebase(ctx, {});
  await ctx.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: config }));
  await ctx.route('https://firestore.googleapis.com/**', r => { bodies.push('LIVE ' + r.request().url()); return r.fulfill({ status: 500, body: '' }); });
  await ctx.route(METRICS_URL, r => {
    if (state.fail) return r.fulfill({ status: 503, body: '' });
    const b = JSON.parse(r.request().postData()); bodies.push(r.request().postData());
    b.writes.forEach(w => beats.push({ name: w.update.name, f: w.update.fields, w }));
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  return { ctx, page, beats, bodies, errors, state };
}
const val = f => f.stringValue ?? (f.integerValue != null ? +f.integerValue : f.booleanValue ?? (f.mapValue ? Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, v]) => [k, val(v)])) : undefined));
const plain = b => Object.fromEntries(Object.entries(b.f).map(([k, v]) => [k, val(v)]));
const allEv = beats => beats.reduce((a, b) => { Object.entries(plain(b).ev || {}).forEach(([k, n]) => { a[k] = (a[k] || 0) + n; }); return a; }, {});

// ---------- 1. Rules ----------
{
  const rules = await readFile(join(root, 'firebase/firestore.rules'), 'utf8');
  const block = rules.slice(rules.indexOf('match /usage/{beatId}'), rules.indexOf('match /parents/{uid}'));
  check('rules: usage/ exists, only the developer can read or delete it', /allow read, delete: if isDeveloper\(\)/.test(block) && /function isDeveloper\(\)[\s\S]*request\.auth\.uid in \['[A-Za-z0-9]{20,}'\]/.test(rules));
  check('rules: a beat can be added but never changed', /allow update: if false/.test(block) && /allow create:/.test(block));
  check('rules: a beat only holds the known fields, with a server time and capped sizes',
    /hasOnly\(\['v', 'i', 's', 'n', 'area', 'plat', 'dev', 'day', 'first', 'secs', 'ref', 'acct', 'theme', 'ed', 'ev', 'at'\]\)/.test(block)
    && /data\.at == request\.time/.test(block) && /secs <= 3600/.test(block) && /ev\.size\(\) <= 41/.test(block));
}

// ---------- 2. Off by default where it must be ----------
{
  const { ctx, page, bodies } = await setup({ config: FAKE_CONFIG });
  await page.goto(base + 'index.html');
  await page.waitForTimeout(400);
  const why = await page.evaluate(() => LGMetrics.why());
  await page.evaluate(() => LGMetrics.flush());
  check('off on localhost (so the other automated checks never send anything)', why === 'localhost' && bodies.length === 0, why);
  await ctx.close();
}
{
  const { ctx, page, bodies } = await setup({ init: 'Object.defineProperty(navigator, "globalPrivacyControl", { value: true });' });
  await page.goto(base + 'index.html');
  await page.evaluate(() => LGMetrics.flush());
  check('off when the browser sends Global Privacy Control', await page.evaluate(() => LGMetrics.why()) === 'browser_privacy_signal' && bodies.length === 0);
  await ctx.close();
}
{
  const blank = `window.LG_CONFIG = { firebase: { apiKey: '', projectId: '', appId: '' }, metricsOnLocalhost: true };`;
  const { ctx, page, bodies } = await setup({ config: blank });
  await page.goto(base + 'index.html');
  await page.evaluate(() => LGMetrics.flush());
  check('off when Firebase is not set up', await page.evaluate(() => LGMetrics.why()) === 'not_configured' && bodies.length === 0);
  await ctx.close();
}

// ---------- 3. Kids' app: a practice game sends one well-formed, anonymous beat ----------
{
  const { ctx, page, beats, bodies, errors } = await setup();
  await page.goto(base + 'index.html?ref=share-copy#words');
  await page.waitForFunction(() => window.Q && !window.Q.locked, null, { timeout: 8000 });
  await page.mouse.click(5, 5);
  const q = await page.evaluate(() => ({ answer: Q.answer }));
  await page.click(`#opts .opt[data-key="${q.answer}"]`);
  await page.waitForTimeout(300);
  await page.evaluate(() => LGMetrics.flush());
  await page.waitForTimeout(300);
  const b = beats.length ? plain(beats[0]) : {};
  const ev = allEv(beats);
  check('kids: a beat is sent to usage/ with a create-only write and a server timestamp',
    beats.length >= 1 && /\/documents\/usage\/[a-z0-9-]+$/.test(beats[0].name) && beats[0].w.currentDocument.exists === false && beats[0].w.updateTransforms[0].fieldPath === 'at', beats.length + ' beats');
  check('kids: the beat holds only allowed fields with valid values',
    Object.keys(b).every(k => ALLOWED.includes(k)) && b.v === 1 && b.area === 'kids' && /^\d{4}-\d{2}-\d{2}$/.test(b.day) && b.first === b.day && b.i.length <= 24 && Number.isInteger(b.secs) && b.secs <= 3600 && Object.keys(b.ev).length <= 41,
    JSON.stringify(b));
  check('kids: counts the view, the game started, the module and a first-try right answer',
    Object.keys(ev).some(k => /^view:kids/.test(k)) && ev['play:practice'] === 1 && ev['skill:words'] >= 1 && ev['right:words'] === 1 && ev['session'] === 1, JSON.stringify(ev));
  check('kids: keeps the theme, edition and share-link source', b.theme && b.ed && b.ref === 'share-copy' && ev['ref:share-copy'] === 1, b.theme + ' ' + b.ed + ' ' + b.ref);
  check('kids: nothing personal is sent (no emails, names, answers or ids from the profile)', !/@|display_name|"name"|Lucito|Luisito/.test(JSON.stringify(beats.map(plain))) && !bodies.some(x => x.startsWith('LIVE')));
  check('kids: no errors on the page', !errors.length, errors.join(' | '));
  // Leaving the page sends what is left (keepalive).
  const before = beats.length;
  await page.click('.screen.active [data-go="home"]').catch(() => {});
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(300);
  check('kids: hiding the app sends the rest right away', beats.length > before);
  await ctx.close();
}

// ---------- 4. Offline: beats wait on the device, then go ----------
{
  const { ctx, page, beats, state } = await setup({ fail: true });
  await page.goto(base + 'index.html');
  await page.evaluate(() => { LGMetrics.track('play:test'); return LGMetrics.flush(); });
  const queued = await page.evaluate(() => (JSON.parse(localStorage.getItem('lgMetricsQueue')) || []).length);
  state.fail = false;
  await page.evaluate(() => { LGMetrics.track('play:test'); return LGMetrics.flush(); });
  const left = await page.evaluate(() => (JSON.parse(localStorage.getItem('lgMetricsQueue')) || []).length);
  check('offline: beats are kept and sent later, then cleared', queued === 1 && beats.length === 2 && left === 0, `queued ${queued}, sent ${beats.length}, left ${left}`);
  await ctx.close();
}

// ---------- 5. Adult study + parent site opt-out ----------
{
  const { ctx, page, beats } = await setup();
  await page.goto(base + 'learn/index.html#/c/secplus');
  await page.waitForTimeout(500);
  await page.evaluate(() => LGMetrics.flush());
  const ev = allEv(beats), b = beats.length ? plain(beats[0]) : {};
  check('study: counts the course opened, in the learn area', b.area === 'learn' && ev['view:learn/c/secplus'] >= 1, JSON.stringify(ev));
  await page.goto(base + 'parents/index.html#/child/hyaS9dS16lpw7RjCzWUK');
  await page.waitForTimeout(300);
  await page.evaluate(() => LGMetrics.flush());
  const pev = allEv(beats);
  check('parents: page views leave out child ids', pev['view:parents/child'] >= 1 && !Object.keys(pev).some(k => /hyas9/.test(k)), Object.keys(pev).join(','));
  await page.evaluate(() => sessionStorage.setItem('lgpMode', 'device'));
  await page.goto(base + 'parents/index.html');
  await page.evaluate(() => { location.hash = '#/account'; });
  const box = await page.waitForSelector('#statsOn', { timeout: 5000 }).catch(() => null);
  if (box) {
    await page.click('#statsOn');
    const off = await page.evaluate(() => LGMetrics.optedOut() && LGMetrics.why() === 'opted_out');
    const n = beats.length;
    await page.evaluate(() => { LGMetrics.track('x'); return LGMetrics.flush(); });
    check('parents: Account → Anonymous usage stats turns sending off for the device', off && beats.length === n);
    await page.click('#statsOn');
    check('parents: and back on', await page.evaluate(() => !LGMetrics.optedOut()));
  } else check('parents: Account shows the Anonymous usage stats switch', false, 'no #statsOn');
  const priv = await page.evaluate(async () => { location.hash = '#/privacy'; await new Promise(r => setTimeout(r, 200)); return document.querySelector('main').textContent; });
  check('parents: the privacy page explains the usage stats', /Anonymous usage stats/.test(priv) && /Global Privacy Control/.test(priv));
  await ctx.close();
}

// ---------- 6. Dashboard numbers ----------
{
  const { ctx, page } = await setup();
  await page.addInitScript('window.LG_DEV_NO_AUTOLOAD = true;');
  await page.goto(base + 'dev/index.html');
  const a = await page.evaluate(() => {
    const B = (i, day, first, secs, ev, extra) => Object.assign({ v: 1, i, s: i + day, n: 1, area: 'kids', plat: 'web', dev: 'tablet', day, first, secs, ref: '', acct: false, theme: 'cars', ed: 'neutral', ev: ev || {} }, extra || {});
    const rows = [
      B('a', '2026-12-01', '2026-12-01', 600, { 'skill:letters': 10, 'right:letters': 8, 'play:drive': 1, 'finish:drive': 1 }, { ref: 'share-copy' }),
      B('a', '2026-12-02', '2026-12-01', 300, { 'skill:numbers': 4 }),
      B('a', '2026-12-08', '2026-12-01', 120),
      B('b', '2026-12-01', '2026-12-01', 60, { 'view:learn/c/secplus': 2, 'q:secplus': 5, 'qok:secplus': 4, 'exam:secplus': 1, 'pass:secplus': 1 }, { area: 'learn', theme: '', plat: 'android' }),
      B('c', '2026-12-05', '2026-11-20', 30),
    ];
    return LGDev.aggregate(rows, '2026-12-01', '2026-12-09');
  });
  check('dashboard: users, new users and returning users', a.users === 3 && a.newUsers === 2 && a.returning === 1, `${a.users}/${a.newUsers}/${a.returning}`);
  check('dashboard: time and sessions', a.totalSecs === 1110 && a.sessions === 5 && a.areas.learn.users === 1, a.totalSecs + ' ' + a.sessions);
  check('dashboard: retention (day 1, within a week, day 7)', a.retention.d1[0] === 1 && a.retention.d1[1] === 2 && a.retention.w1[0] === 1 && a.retention.d7[0] === 1, JSON.stringify(a.retention));
  check('dashboard: modules, courses, platforms and sources', a.modules.letters === 10 && a.moduleRight.letters === 8 && a.questions.secplus === 5 && a.passes.secplus === 1 && a.platforms.android === 1 && a.sources['share-copy'] === 1 && a.newBySource['share-copy'] === 1);
  check('dashboard: weekly cohorts', a.cohorts.length === 1 && a.cohorts[0].n === 2 && a.cohorts[0].weeks[1] === 1);
  await ctx.close();
}

// ---------- 7. Dashboard page: developer sees numbers, anyone else is refused ----------
for (const dev of [true, false]) {
  const { ctx, page, errors } = await setup({ init: dev ? 'window.__fakeDevUid = "u1";' : 'window.__fakeDevUid = "someone-else";' });
  await page.goto(base + 'dev/index.html');
  await page.evaluate(() => {
    const d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const s = { docs: {}, uid: null, users: {}, calls: [] };
    s.docs['usage/x1'] = { v: 1, i: 'aaa', s: 's1', n: 1, area: 'kids', plat: 'web', dev: 'tablet', day, first: day, secs: 900, ref: '', acct: false, theme: 'street', ed: 'neutral', ev: { 'skill:letters': 3, session: 1 } };
    s.docs['usage/x2'] = { v: 1, i: 'bbb', s: 's2', n: 1, area: 'parents', plat: 'web', dev: 'desktop', day, first: day, secs: 120, ref: 'share-copy', acct: true, theme: '', ed: '', ev: { 'view:parents/family': 2 } };
    localStorage.setItem('__fakeFb', JSON.stringify(s));
  });
  await page.reload();
  await page.click('#signin');
  if (dev) {
    await page.waitForSelector('.tiles', { timeout: 6000 }).catch(() => {});
    const txt = await page.evaluate(() => document.querySelector('main').textContent);
    check('dashboard page: the developer sees users, time, modules and sources', /Users \(installs\)/.test(txt) && /Retention/.test(txt) && /Letters/.test(txt) && /share-copy/.test(txt) && /street/.test(txt), txt.slice(0, 120));
    check('dashboard page: CSV download is offered and the page has no errors', await page.evaluate(() => !document.getElementById('csv').disabled) && !errors.length, errors.join(' | '));
    // Firestore caps one query at 10,000 documents: the dashboard reads more than that in pages.
    const many = await page.evaluate(async () => {
      const d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const st = JSON.parse(localStorage.getItem('__fakeFb'));
      for (let k = 0; k < 10050; k++) st.docs['usage/m' + String(k).padStart(5, '0')] = { i: 'i' + (k % 40), s: 's', n: 1, area: 'kids', day, first: day, secs: 1, ev: {} };
      localStorage.setItem('__fakeFb', JSON.stringify(st));
      return (await LGCloud.getUsage(day)).length;
    });
    check('dashboard page: reads more than 10,000 beats in pages (Firestore query limit)', many === 10052, String(many));
    check('dashboard page: is hidden from search engines', await page.evaluate(() => /noindex/.test(document.querySelector('meta[name=robots]').content)));
  } else {
    await page.waitForSelector('text=Not allowed', { timeout: 6000 }).catch(() => {});
    check('dashboard page: any other account is refused', /Not allowed/.test(await page.evaluate(() => document.querySelector('main').textContent)));
  }
  await ctx.close();
}

await browser.close();
server.close();
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} metrics checks passed`);
process.exit(failed ? 1 : 0);
