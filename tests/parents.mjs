// Automated checks for the shared cloud client (shared/cloud.js) and the parent website (parents/).
// Run: npm test (runs smoke.mjs then this file). Supabase is faked with Playwright request routing,
// so these checks never touch a real backend. Exits non-zero on any failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = join(root, path);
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
await mkdir(join(root, 'test-results'), { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

// ---------- Fake Supabase ----------
const SUPA = 'https://fake-project.supabase.co';
function fakeSupabase() {
  const db = { users: [{ id: 'u1', email: 'parent@example.com', password: 'correct-horse' }], children: [], skill_progress: [], daily_activity: [], calls: [] };
  let n = 0;
  const handler = async route => {
    const req = route.request();
    const url = new URL(req.url());
    const body = req.postData() ? JSON.parse(req.postData()) : null;
    const auth = req.headers()['authorization'] || '';
    db.calls.push({ method: req.method(), path: url.pathname + url.search, auth, apikey: req.headers()['apikey'] });
    const json = (status, data) => route.fulfill({ status, contentType: 'application/json', body: data === undefined ? '' : JSON.stringify(data) });
    const user = auth === 'Bearer tok-u1' ? db.users[0] : null;
    const p = url.pathname;
    if (p === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
      const u = db.users.find(x => x.email === body.email && x.password === body.password);
      return u ? json(200, { access_token: 'tok-' + u.id, refresh_token: 'ref-' + u.id, expires_in: 3600, user: { id: u.id, email: u.email } })
               : json(400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
    }
    if (p === '/auth/v1/token') return json(200, { access_token: 'tok-u1', refresh_token: 'ref-u1', expires_in: 3600, user: { id: 'u1', email: db.users[0].email } });
    if (p === '/auth/v1/signup') { db.users.push({ id: 'u' + (db.users.length + 1), email: body.email, password: body.password }); return json(200, { id: 'new', email: body.email }); }
    if (p === '/auth/v1/recover') return json(200, {});
    if (p === '/auth/v1/logout') return json(204);
    if (p === '/auth/v1/user') return user ? json(200, { id: user.id, email: user.email }) : json(401, { msg: 'unauthorized' });
    if (!user) return json(401, { message: 'JWT expired' });
    const idEq = (url.searchParams.get('id') || '').replace('eq.', '');
    const childEq = (url.searchParams.get('child_id') || '').replace('eq.', '');
    if (p === '/rest/v1/children') {
      if (req.method() === 'GET') return json(200, db.children.filter(c => !idEq || c.id === idEq));
      if (req.method() === 'POST') { const c = { id: 'c' + (++n), parent_id: user.id, display_name: '', avatar: '🚗', theme: 'cars', age_band: 'k', settings: {}, progress: {}, created_at: new Date().toISOString(), ...body }; db.children.push(c); return json(201, [c]); }
      if (req.method() === 'PATCH') { const c = db.children.find(x => x.id === idEq); Object.assign(c, body); return json(200, [c]); }
      if (req.method() === 'DELETE') { db.children = db.children.filter(x => x.id !== idEq); db.skill_progress = db.skill_progress.filter(x => x.child_id !== idEq); db.daily_activity = db.daily_activity.filter(x => x.child_id !== idEq); return json(204); }
    }
    if (p === '/rest/v1/skill_progress') {
      if (req.method() === 'GET') return json(200, db.skill_progress.filter(r => r.child_id === childEq));
      for (const r of body) { db.skill_progress = db.skill_progress.filter(x => !(x.child_id === r.child_id && x.skill_id === r.skill_id)); db.skill_progress.push(r); }
      return json(201);
    }
    if (p === '/rest/v1/daily_activity') {
      if (req.method() === 'GET') return json(200, db.daily_activity.filter(r => r.child_id === childEq).sort((a, b) => a.day < b.day ? -1 : 1));
      for (const r of body) { db.daily_activity = db.daily_activity.filter(x => !(x.child_id === r.child_id && x.day === r.day)); db.daily_activity.push(r); }
      return json(201);
    }
    if (p === '/rest/v1/rpc/lg_delete_my_account') { db.children = []; db.skill_progress = []; db.daily_activity = []; db.users = []; return json(204); }
    return json(404, { message: 'not faked: ' + p });
  };
  return { db, handler };
}
const configured = `window.LG_CONFIG = { supabaseUrl: '${SUPA}', supabaseAnonKey: 'anon-test-key' };`;

// ---------- 1. Shared cloud client ----------
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const { db, handler } = fakeSupabase();
  await page.route(SUPA + '/**', handler);
  await page.goto(base + 'index.html');
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: 'window.LG_CONFIG = {};' });
  await page.addScriptTag({ content: await readFile(join(root, 'shared/cloud.js'), 'utf8') });
  check('cloud: off when config is blank (app stays device-only)', await page.evaluate(() => LGCloud.enabled() === false));
    await page.evaluate(() => localStorage.clear());
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: configured });
  await page.addScriptTag({ content: await readFile(join(root, 'shared/cloud.js'), 'utf8') });
  const bad = await page.evaluate(() => LGCloud.signIn('parent@example.com', 'nope').then(() => 'ok', e => e.message));
  check('cloud: wrong password gives a friendly message', bad === 'That email and password do not match.', bad);
  await page.evaluate(() => LGCloud.signIn('parent@example.com', 'correct-horse'));
  check('cloud: sign in stores a session', await page.evaluate(() => LGCloud.session().user.email === 'parent@example.com'));
  const child = await page.evaluate(() => LGCloud.saveChild({ display_name: 'Kid', theme: 'space', settings: { session_minutes: 10 } }));
  check('cloud: create child profile', child && child.id && child.theme === 'space');
  await page.evaluate(id => LGCloud.pushProgress(id, {
    skills: { 'letters.names': { attempts: 10, correct: 8, mastery: 0.5, level: 2 } },
    day: { date: '2026-12-06', minutes: 12, stars: 9, sessions: 1, skills: { 'letters.names': { attempts: 10, correct: 8 } } },
    progress: { v: 1 } }), child.id);
  check('cloud: progress push writes skills, day and full state', db.skill_progress.length === 1 && db.daily_activity[0].minutes === 12 && db.children[0].progress.v === 1);
  check('cloud: every request carries the anon key, data requests carry the user token',
    db.calls.every(c => c.apikey === 'anon-test-key') && db.calls.filter(c => c.path.startsWith('/rest/')).every(c => c.auth === 'Bearer tok-u1'));
  await page.unroute(SUPA + '/**');
  await page.route(SUPA + '/**', r => r.abort('internetdisconnected'));
  await page.evaluate(id => LGCloud.pushProgress(id, { skills: { 'numbers.count': { attempts: 3, correct: 3, mastery: 0.25, level: 1 } } }), child.id);
  check('cloud: offline push is queued, not lost', await page.evaluate(() => LGCloud.pendingCount() === 1));
  await page.unroute(SUPA + '/**');
  await page.route(SUPA + '/**', handler);
  await page.evaluate(() => LGCloud.flush());
  check('cloud: queue flushes when back online', await page.evaluate(() => LGCloud.pendingCount() === 0) && db.skill_progress.length === 2);
  await page.evaluate(() => LGCloud.signOut());
  check('cloud: sign out clears the session', await page.evaluate(() => LGCloud.session() === null));
  check('cloud: no script errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// Parent-site checks are appended below by the parent-site build (see docs/PARENT-SITE-PLAN.md).
let parentSite = null;
try { parentSite = (await import('./parents-site.mjs')).default; } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
if (parentSite) await parentSite({ browser, base, check, fakeSupabase, configured, SUPA, root });

await browser.close();
server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} parent/cloud checks passed`);
process.exit(failed.length ? 1 : 0);
