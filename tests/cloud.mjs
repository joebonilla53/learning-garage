// Smoke test for the Firebase integration (shared/cloud.js, shared/config.js, firebase/firestore.rules).
// Run: npm test (or node tests/cloud.mjs). The Firebase SDK is replaced by tests/fake-firebase.mjs through Playwright
// request routing, so this never touches a real Google project. Exits non-zero on any failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { useFakeFirebase, fakeDb, docsUnder, FAKE_CONFIG } from './fake-firebase.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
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
const cloudSrc = await readFile(join(root, 'shared/cloud.js'), 'utf8');

// ---------- 1. Config and rules files ----------
{
  const cfg = await readFile(join(root, 'shared/config.js'), 'utf8');
  const blank = {}; new Function('window', cfg)(blank);
  const f = blank.LG_CONFIG && blank.LG_CONFIG.firebase;
  check('config: shared/config.js has a firebaseConfig with the six web-app fields',
    f && ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'].every(k => k in f));
  check('config: no service-account secrets in the config', !/private_key|client_secret|service_account/i.test(cfg.replace(/\/\/.*$/gm, '')));
  const rules = await readFile(join(root, 'firebase/firestore.rules'), 'utf8');
  check('rules: firestore.rules exists and uses rules version 2', /rules_version\s*=\s*'2'/.test(rules) && /service cloud\.firestore/.test(rules));
  check('rules: every path is under parents/{uid}, open only to its owner and the parents they invited', /match \/parents\/\{uid\}/.test(rules) && /request\.auth\.uid == uid/.test(rules) && /function isMember/.test(rules) && /email_verified == true/.test(rules)
    && !/if\s+true/.test(rules) && !/match \/\{document=\*\*\}/.test(rules));
  check('rules: child documents only accept the app\'s fields (no birthdate, photo or email)', /hasOnly\(\['display_name', 'avatar', 'theme', 'age_band', 'settings', 'progress', 'created_at'\]\)/.test(rules));
  const left = [];
  for (const dir of ['shared', 'parents', 'js']) for (const f of await readdir(join(root, dir))) if (/supabase/i.test(await readFile(join(root, dir, f), 'utf8'))) left.push(dir + '/' + f);
  check('cleanup: no Supabase code left in the app or parent site', !left.length, left.join(', '));
}

// ---------- 2. Blank config: device only, nothing downloaded ----------
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const { sdkRequests } = await useFakeFirebase(page, {});
  await page.goto(base + 'index.html');
  await page.setContent('<html><body></body></html>');
  await page.evaluate(() => localStorage.clear());
  await page.addScriptTag({ content: 'window.LG_CONFIG = { firebase: { apiKey: "", projectId: "", appId: "" } };' });
  await page.addScriptTag({ content: cloudSrc });
  check('cloud: off when config is blank (app stays device-only)', await page.evaluate(() => LGCloud.enabled() === false && LGCloud.session() === null));
  const r = await page.evaluate(() => LGCloud.pushProgress('device', { skills: { 'letters.names': { attempts: 2, correct: 2, mastery: 0.1, level: 1 } } }));
  check('cloud: progress is kept on this device with no cloud', r.local && await page.evaluate(() => !!LGCloud.localSummary('device').skills['letters.names']));
  const e = await page.evaluate(() => LGCloud.signInWithGoogle().then(() => 'ok', e => e.code));
  check('cloud: sign-in says not set up, and the Firebase SDK is never downloaded', e === 'not_configured' && sdkRequests.length === 0);
  await ctx.close();
}

// ---------- 3. Configured: Google sign-in, data, offline queue, account delete ----------
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const { sdkRequests } = await useFakeFirebase(page, {});
  const fresh = async () => {
    await page.setContent('<html><body></body></html>');
    await page.addScriptTag({ content: FAKE_CONFIG });
    await page.addScriptTag({ content: cloudSrc });
  };
  await page.goto(base + 'index.html');
  await page.evaluate(() => localStorage.clear());
  await fresh();
  check('cloud: on when the Firebase config is filled in', await page.evaluate(() => LGCloud.enabled() && LGCloud.provider === 'firebase'));
  check('cloud: no download until someone signs in', sdkRequests.length === 0);

  await page.evaluate(() => { window.__fakeGoogleCancel = true; });
  const cancelled = await page.evaluate(() => LGCloud.signInWithGoogle().then(() => 'ok', e => e.message));
  check('cloud: closing the Google pop-up gives a friendly message', /cancelled/i.test(cancelled), cancelled);
  const ver = await page.evaluate(() => LGCloud.sdkVersion);
  check('cloud: loads the pinned Firebase SDK (app, auth, firestore) from Google\'s CDN',
    ['app', 'auth', 'firestore'].every(m => sdkRequests.includes(`https://www.gstatic.com/firebasejs/${ver}/firebase-${m}.js`)), sdkRequests.join(' '));

  await page.evaluate(() => { window.__fakeGoogleCancel = false; });
  await page.evaluate(() => LGCloud.signInWithGoogle());
  check('cloud: Sign in with Google stores the parent\'s session', await page.evaluate(() => LGCloud.session().user.email === 'parent@example.com' && LGCloud.session().user.id === 'u1'));

  const child = await page.evaluate(() => LGCloud.saveChild({ display_name: 'Kid', theme: 'space', settings: { session_minutes: 10 } }));
  let db = await fakeDb(page);
  check('cloud: create child profile under parents/{uid}/children', child && child.id && child.theme === 'space' && db.docs['parents/u1/children/' + child.id].created_at);
  const edited = await page.evaluate(id => LGCloud.saveChild({ id, settings: { session_minutes: 15 } }), child.id);
  check('cloud: editing replaces settings and keeps the other fields', edited.settings.session_minutes === 15 && edited.theme === 'space' && edited.display_name === 'Kid');
  check('cloud: list children', await page.evaluate(() => LGCloud.listChildren().then(k => k.length === 1 && k[0].display_name === 'Kid')));

  await page.evaluate(id => LGCloud.pushProgress(id, {
    skills: { 'letters.names': { attempts: 10, correct: 8, mastery: 0.5, level: 2 } },
    day: { date: '2026-12-06', minutes: 12, stars: 9, sessions: 1, skills: { 'letters.names': { attempts: 10, correct: 8 } } },
    progress: { v: 1 } }), child.id);
  db = await fakeDb(page);
  const kid = 'parents/u1/children/' + child.id;
  check('cloud: progress push writes skills, day and full state', docsUnder(db, kid + '/skill_progress').length === 1
    && db.docs[kid + '/daily_activity/2026-12-06'].minutes === 12 && db.docs[kid].progress.v === 1);
  const read = await page.evaluate(id => Promise.all([LGCloud.getSkillProgress(id), LGCloud.getDailyActivity(id, '2026-12-01'), LGCloud.getDailyActivity(id, '2026-12-07')]), child.id);
  check('cloud: reads keep the data contract (skill_id, child_id, day)', read[0][0].skill_id === 'letters.names' && read[0][0].child_id === child.id && read[1][0].day === '2026-12-06' && read[2].length === 0);
  await page.evaluate(() => LGCloud.pushProgress('device', { skills: { 'numbers.count': { attempts: 1, correct: 1, mastery: 0.1, level: 1 } } }));
  check('cloud: an unlinked child (\'device\') stays on this device', !Object.keys((await fakeDb(page)).docs).some(p => p.includes('/device')));

  await page.evaluate(() => { window.__fakeFbOffline = true; });
  await page.evaluate(id => LGCloud.pushProgress(id, { skills: { 'numbers.count': { attempts: 3, correct: 3, mastery: 0.25, level: 1 } } }), child.id);
  check('cloud: offline push is queued, not lost', await page.evaluate(() => LGCloud.pendingCount() === 1));
  await page.evaluate(() => { window.__fakeFbOffline = false; });
  await page.evaluate(() => LGCloud.flush());
  check('cloud: queue flushes when back online', await page.evaluate(() => LGCloud.pendingCount() === 0) && docsUnder(await fakeDb(page), kid + '/skill_progress').length === 2);

  await page.evaluate(() => LGCloud.saveAccountPrefs({ edition: 'faith', edition_verse: true }));
  check('cloud: family preferences save to the parent\'s document', await page.evaluate(() => LGCloud.getAccountPrefs().then(p => p.edition === 'faith')));

  // A reload restores the sign-in from Firebase and queued progress goes out on its own.
  await fresh();
  check('cloud: sign-in survives a reload', await page.evaluate(() => LGCloud.ready().then(s => !!(s && s.user.email === 'parent@example.com'))));

  // Another parent cannot see this family (same check as the security rules).
  const other = await page.evaluate(id => { const s = JSON.parse(localStorage.getItem('__fakeFb')); s.users.u2 = { uid: 'u2', email: 'other@example.com' }; s.uid = 'u2'; localStorage.setItem('__fakeFb', JSON.stringify(s)); return LGCloud.listChildren().then(k => k.length); }, child.id);
  check('cloud: another parent sees none of this family\'s children', other === 0);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('__fakeFb')); s.uid = 'u1'; localStorage.setItem('__fakeFb', JSON.stringify(s)); });

  const c2 = await page.evaluate(() => LGCloud.saveChild({ display_name: 'Two' }));
  await page.evaluate(id => LGCloud.pushProgress(id, { day: { date: '2026-12-07', minutes: 3, stars: 1, sessions: 1, skills: {} } }), c2.id);
  await page.evaluate(id => LGCloud.deleteChild(id), c2.id);
  check('cloud: deleting a child removes its progress too', !Object.keys((await fakeDb(page)).docs).some(p => p.includes(c2.id)));

  // Reset (MGMT-04): progress rows go, the profile and its settings stay, and the reset time is recorded in settings.
  const c3 = await page.evaluate(() => LGCloud.saveChild({ display_name: 'Three', settings: { session_minutes: 15 } }));
  await page.evaluate(id => LGCloud.pushProgress(id, { skills: { 'numbers.count': { attempts: 5, correct: 4, mastery: 0.5, level: 2 } }, day: { date: '2026-12-07', minutes: 3, stars: 1, sessions: 1, skills: {} }, progress: { id: 'x', stars: 9 } }), c3.id);
  await page.evaluate(id => LGCloud.resetChildProgress(id), c3.id);
  const r3 = await page.evaluate(id => LGCloud.getChild(id), c3.id);
  const left3 = Object.keys((await fakeDb(page)).docs).filter(p => p.includes(c3.id));
  check('cloud: reset clears progress but keeps the child and settings (MGMT-04)', left3.length === 1 && r3.display_name === 'Three' && r3.settings.session_minutes === 15
    && r3.settings.progress_reset_at > 0 && r3.progress.resetAt === r3.settings.progress_reset_at && !r3.progress.stars, JSON.stringify(left3));
  await page.evaluate(id => LGCloud.deleteChild(id), c3.id);

  await page.evaluate(() => LGCloud.deleteMyAccount());
  db = await fakeDb(page);
  check('cloud: delete account removes every document and the Google sign-in', !Object.keys(db.docs).length && !db.users.u1 && await page.evaluate(() => LGCloud.session() === null));
  await page.evaluate(() => LGCloud.signInWithGoogle());
  await page.evaluate(() => LGCloud.signOut());
  check('cloud: sign out clears the session', await page.evaluate(() => LGCloud.session() === null) && (await fakeDb(page)).uid === null);
  check('cloud: no script errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ---------- 4. Family sharing: two parents, one child ----------
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await useFakeFirebase(page, {});
  await page.goto(base + 'index.html');
  await page.evaluate(() => localStorage.clear());
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: FAKE_CONFIG });
  await page.addScriptTag({ content: cloudSrc });
  const as = (uid, email) => page.evaluate(([uid, email]) => { window.__fakeGoogleUser = { uid, email, displayName: uid }; return LGCloud.signOut().then(() => LGCloud.signInWithGoogle()); }, [uid, email]);

  await as('dad', 'dad@example.com');
  const kid = await page.evaluate(() => LGCloud.saveChild({ display_name: 'Luisito', theme: 'cars' }));
  await page.evaluate(id => LGCloud.pushProgress(id, { day: { date: '2026-12-07', minutes: 14, stars: 8, sessions: 1, skills: {} } }), kid.id);
  check('family: a bad email is refused', await page.evaluate(() => LGCloud.inviteParent('not-an-email').then(() => 'ok', e => e.code)) === 'bad_email');
  await page.evaluate(() => LGCloud.inviteParent('Mom@Example.com'));
  let f = await page.evaluate(() => LGCloud.getFamily());
  check('family: the owner invites a second parent by Google email', f.owner && f.invites[0] === 'mom@example.com' && f.parents.length === 1);

  check('family: a pending invite is stored under invites/{email} for that parent to find', (await fakeDb(page)).docs['invites/mom@example.com'].family === 'dad');
  await as('other-owner', 'other@example.com');
  check('family: another family cannot take over a pending invite', await page.evaluate(() => LGCloud.inviteParent('mom@example.com').then(() => 'ok', e => e.code)) === 'invited_elsewhere');
  await as('stranger', 'stranger@example.com');
  check('family: a parent who was not invited sees none of the children', await page.evaluate(() => LGCloud.listChildren().then(k => k.length)) === 0);

  await as('mom', 'mom@example.com');
  const momKids = await page.evaluate(() => LGCloud.listChildren());
  const momDays = await page.evaluate(id => LGCloud.getDailyActivity(id), kid.id);
  check('family: the invited parent signs in with Google and sees the same child and progress', momKids.length === 1 && momKids[0].display_name === 'Luisito' && momDays[0].minutes === 14);
  check('family: the used invite is cleared', !(await fakeDb(page)).docs['invites/mom@example.com']);
  f = await page.evaluate(() => LGCloud.getFamily());
  check('family: the second parent is shown as sharing the owner\'s family', !f.owner && f.ownerEmail === 'dad@example.com' && f.invites.length === 0 && f.parents.some(p => p.you && p.email === 'mom@example.com'));
  await page.evaluate(id => LGCloud.pushProgress(id, { day: { date: '2026-12-08', minutes: 6, stars: 2, sessions: 1, skills: {} } }), kid.id);
  await page.evaluate(id => LGCloud.saveChild({ id, settings: { session_minutes: 15 } }), kid.id);
  let db = await fakeDb(page);
  check('family: progress and settings from either parent land on the one shared child', db.docs['parents/dad/children/' + kid.id + '/daily_activity/2026-12-08'].minutes === 6
    && db.docs['parents/dad/children/' + kid.id].settings.session_minutes === 15 && !Object.keys(db.docs).some(p => p.startsWith('parents/mom/children')));
  check('family: only the owner can invite or remove parents', await page.evaluate(() => LGCloud.inviteParent('x@example.com').then(() => 'ok', e => e.code)) === 'not_owner');

  await as('dad', 'dad@example.com');
  f = await page.evaluate(() => LGCloud.getFamily());
  const mom = f.parents.find(p => p.email === 'mom@example.com');
  check('family: the owner sees both parents', f.parents.length === 2 && mom && !mom.owner);
  await page.evaluate(uid => LGCloud.removeParent(uid), mom.uid);
  await as('mom', 'mom@example.com');
  check('family: a removed parent loses access', await page.evaluate(() => LGCloud.listChildren().then(k => k.length)) === 0);

  await as('dad', 'dad@example.com');
  await page.evaluate(() => LGCloud.inviteParent('mom@example.com'));
  await as('mom', 'mom@example.com');
  await page.evaluate(() => LGCloud.listChildren());
  await page.evaluate(() => LGCloud.deleteMyAccount());
  db = await fakeDb(page);
  check('family: when the second parent deletes their account, the family\'s child stays', !!db.docs['parents/dad/children/' + kid.id] && !(db.docs['parents/dad'].members || []).length && !db.users.mom);
  check('family: no script errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ---------- 5. Inside the iPhone/Android app (Capacitor, simulated): sign in with the phone's Google account ----------
// NAT-01 (docs/STORE-RELEASE.md): no pop-up in the app; the SocialLogin plugin's ID token goes to Firebase instead.
for (const plat of ['android', 'ios']) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await useFakeFirebase(page, {});
  await page.goto(base + 'index.html');
  await page.setContent('<html><body></body></html>');
  await page.evaluate(() => localStorage.clear());
  const setup = async iosId => {
    await page.evaluate(([p, iosId]) => {
      window.__native = [];
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => p,
        nativePromise: (plugin, method, opts) => { window.__native.push({ plugin, method, opts });
          if (plugin === 'SocialLogin' && method === 'login') return window.__nativeCancel ? Promise.reject(new Error('The user canceled the sign-in flow.')) : Promise.resolve({ provider: 'google', result: { idToken: 'fake-id-token-1' } });
          return Promise.resolve({}); } };
      window.LG_CONFIG = { firebase: { apiKey: 'k', authDomain: 'x.firebaseapp.com', projectId: 'x', appId: '1:1:web:x' }, googleWebClientId: 'web-123.apps.googleusercontent.com', googleIosClientId: iosId };
    }, [plat, iosId]);
    await page.addScriptTag({ content: cloudSrc });
  };
  await setup('');
  if (plat === 'ios') {
    const code = await page.evaluate(() => LGCloud.signInWithGoogle().then(() => 'ok', e => e.code));
    check('NAT-01 iOS app without an iOS client ID says to use the parent website (no broken Google button)', code === 'native_not_configured');
    await page.setContent('<html><body></body></html>');
    await setup('ios-456.apps.googleusercontent.com');
  }
  const s = await page.evaluate(() => LGCloud.signInWithGoogle());
  const calls = await page.evaluate(() => window.__native);
  const init = calls.find(c => c.method === 'initialize');
  const db = await fakeDb(page);
  const rightClient = plat === 'ios' ? init && init.opts.google.iOSClientId === 'ios-456.apps.googleusercontent.com' && init.opts.google.iOSServerClientId === 'web-123.apps.googleusercontent.com'
    : init && init.opts.google.webClientId === 'web-123.apps.googleusercontent.com';
  check(`NAT-01 ${plat} app signs in with the phone's Google account and Firebase credential`, s && s.user.email === 'parent@example.com' && rightClient
    && db.calls.some(c => c.op === 'initializeAuth') && db.calls.some(c => c.op === 'signInWithCredential') && !db.calls.some(c => c.op === 'signInWithPopup'));
  await page.evaluate(() => LGCloud.signOut());
  check(`NAT-01 ${plat} sign out also signs out of Google in the app`, (await page.evaluate(() => window.__native)).some(c => c.method === 'logout') && await page.evaluate(() => LGCloud.session() === null));
  await page.evaluate(() => { window.__nativeCancel = true; });
  const cancel = await page.evaluate(() => LGCloud.signInWithGoogle().then(() => 'ok', e => e.code));
  check(`NAT-01 ${plat} cancelled sign-in gives a friendly message`, cancel === 'auth/user-cancelled');
  check(`NAT-01 ${plat} no script errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}
// ---------- 6. Sign in with Apple (App Store rule 4.8): iPhone app + web pop-up; off until config.appleSignIn ----------
for (const where of ['ios', 'android', 'web']) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await useFakeFirebase(page, {});
  await page.goto(base + 'index.html');
  await page.setContent('<html><body></body></html>');
  await page.evaluate(() => localStorage.clear());
  const setup = async on => {
    await page.evaluate(([w, on]) => {
      window.__native = [];
      if (w !== 'web') window.Capacitor = { isNativePlatform: () => true, getPlatform: () => w,
        nativePromise: (plugin, method, opts) => { window.__native.push({ plugin, method, opts });
          if (plugin === 'SocialLogin' && method === 'login' && opts.provider === 'apple')
            return Promise.resolve({ provider: 'apple', result: { idToken: 'fake-apple-token:' + opts.options.nonce, accessToken: { token: 'apple-auth-code' } } });
          return Promise.resolve({}); } };
      window.LG_CONFIG = { firebase: { apiKey: 'k', authDomain: 'x.firebaseapp.com', projectId: 'x', appId: '1:1:web:x' }, googleWebClientId: 'web-123.apps.googleusercontent.com', googleIosClientId: '', appleSignIn: on };
    }, [where, on]);
    await page.addScriptTag({ content: cloudSrc });
  };
  await setup(false);
  const off = await page.evaluate(async () => [LGCloud.appleAvailable(), await LGCloud.signInWithApple().then(() => 'ok', e => e.code)]);
  check(`APL-01 ${where}: no Apple sign-in until it is switched on in config`, off[0] === false && off[1] === 'apple_not_configured');
  await page.setContent('<html><body></body></html>');
  await setup(true);
  const avail = await page.evaluate(() => LGCloud.appleAvailable());
  if (where === 'android') { check('APL-01 android app has no Apple button (Google is native there)', avail === false); await ctx.close(); continue; }
  const s = await page.evaluate(() => LGCloud.signInWithApple());
  let db = await fakeDb(page);
  if (where === 'ios') {
    const calls = await page.evaluate(() => window.__native);
    const login = calls.find(c => c.method === 'login');
    check('APL-01 iPhone app signs in with the Apple sheet and a hashed one-time nonce', avail && s && s.user.email.endsWith('privaterelay.appleid.com')
      && login && /^[0-9a-f]{64}$/.test(login.opts.options.nonce) && db.calls.some(c => c.op === 'signInWithCredential:apple')
      && calls.some(c => c.method === 'initialize' && c.opts.apple));
    await page.evaluate(() => LGCloud.deleteMyAccount());
    db = await fakeDb(page);
    check('APL-02 iPhone app: deleting an Apple account revokes Apple access and removes the sign-in', db.calls.some(c => c.op === 'revokeAccessToken' && c.code === 'apple-auth-code') && !db.users.apple1);
  } else {
    check('APL-01 web: Apple pop-up asks for email and name', avail && s && db.calls.some(c => c.op === 'signInWithPopup:apple' && c.scopes.join() === 'email,name'));
  }
  check(`APL-01 ${where}: no script errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}
{
  const cfg = await readFile(join(root, 'shared/config.js'), 'utf8');
  const w = {}; new Function('window', cfg)(w);
  check('APL-01 Apple sign-in stays off in config until Firebase has Apple set up', w.LG_CONFIG.appleSignIn === false);
  check('NAT-01 config has the Firebase web OAuth client for the Android app', /^\d+-\w+\.apps\.googleusercontent\.com$/.test(w.LG_CONFIG.googleWebClientId || ''));
}

// ---------- 7. New tablet / reinstall / new web address: signing in brings the child's progress back (SYNC-01) ----------
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await useFakeFirebase(page, { base });
  await page.goto(base + 'index.html');
  // The old tablet: Luisito played, bought a part and earned a reward; it all went to the parent account.
  const kidId = await page.evaluate(async () => {
    await LGCloud.signInWithGoogle();
    const p = LGModel.freshProfile('Luisito', 'street');
    p.stars = 140; p.spent = 300; p.owned = ['wheel:mesh']; p.ride = { wheel: 'mesh' }; p.earned = [{ at: 100, given: 0 }];
    LGModel.skillState(p, 'letters.names').items.A = { s: 105, c: 89, b: 1, d: '2026-12-08', due: '', h: '1' };
    const k = await LGCloud.saveChild({ display_name: 'Luisito', theme: 'street', progress: p });
    return k.id;
  });
  // The new tablet: empty storage, still signed in (or signs in on the parent website in the same browser).
  await page.evaluate(() => { const keep = ['__fakeFb', 'lgCloudSession']; Object.keys(localStorage).filter(k => !keep.includes(k)).forEach(k => localStorage.removeItem(k)); });
  await page.reload();
  await page.waitForFunction(() => window.state && window.state.cloudId, null, { timeout: 8000 }).catch(() => {});
  const got = await page.evaluate(() => ({ id: state.cloudId, name: state.name, stars: state.stars, cash: LGModel.cash(state), owned: state.owned, ride: state.ride, earned: (state.earned || []).length, answers: LGModel.answers(state) }));
  check('SYNC-01 a fresh tablet signed in to the account finds the child and restores progress', got.id === kidId && got.name === 'Luisito' && got.answers === 105, JSON.stringify(got));
  check('SYNC-01 stars, shop cash, car parts and rewards come back too', got.stars === 140 && got.owned.includes('wheel:mesh') && got.ride.wheel === 'mesh' && got.earned === 1 && got.cash === 140 * 100 + 1000 - 300);
  // Started over on a tablet that wasn't signed in, made a new "Luisito" and played a bit; then a grown-up signs in.
  await page.evaluate(() => { Object.keys(localStorage).filter(k => k !== '__fakeFb').forEach(k => localStorage.removeItem(k)); });
  await page.reload();
  const dup = await page.evaluate(async () => {
    LGApp.updateProfile({ name: 'luisito ' });
    LGModel.skillState(state, 'numbers.count').items['3'] = { s: 4, c: 4, b: 1, d: '2026-12-09', due: '', h: '1' };
    state.stars = 2; LGApp.save();
    const before = state.cloudId || null;
    await LGCloud.signInWithGoogle();
    for (let i = 0; i < 80 && !state.cloudId; i++) await new Promise(r => setTimeout(r, 100));
    await LGApp.autoLink();
    return { before, id: state.cloudId, answers: LGModel.answers(state), stars: state.stars, kids: (await LGCloud.listChildren()).length };
  });
  check('SYNC-02 signing in on a tablet that started over links to the child on the account and keeps both copies of play', dup.before === null && dup.id === kidId && dup.answers === 109 && dup.stars === 140 && dup.kids === 1, JSON.stringify(dup));
  // Not signed in, or a different name: nothing is guessed.
  const none = await page.evaluate(() => LGModel.pickCloudChild([{ id: 'a', display_name: 'Maya' }, { id: 'b', display_name: 'Luisito' }], LGModel.freshProfile('', 'cars')));
  const two = await page.evaluate(() => { const big = LGModel.freshProfile('Luisito'); LGModel.skillState(big, 'letters.names').items.A = { s: 9, c: 9 };
    return LGModel.pickCloudChild([{ id: 'empty', display_name: 'Luisito', progress: {} }, { id: 'real', display_name: 'LUISITO', progress: big }], LGModel.freshProfile('Luisito')); });
  check('SYNC-03 an unnamed tablet with two different children on the account asks instead of guessing', none === null);
  check('SYNC-03 two account profiles with the same name: the one with progress wins, the other is merged in', two.child.id === 'real' && two.also[0].id === 'empty');
  // Profiles screen: the child taps their own name (saved on the account) and carries on (SYNC-04).
  await page.evaluate(() => { Object.keys(localStorage).filter(k => k !== '__fakeFb').forEach(k => localStorage.removeItem(k)); });
  await page.reload();
  await page.evaluate(async () => { LGApp.updateProfile({ name: 'Maya' }); await LGCloud.signInWithGoogle(); await LGApp.autoLink(); });
  await page.evaluate(() => document.querySelector('[data-go="profiles"]') ? document.querySelector('[data-go="profiles"]').click() : null);
  const tapped = await page.waitForSelector('#profileList .saved', { timeout: 8000 }).then(async b => { await b.click();
    await page.waitForFunction(() => state.cloudId, null, { timeout: 8000 }); return page.evaluate(() => ({ id: state.cloudId, name: state.name, answers: LGModel.answers(state), kids: Object.keys(LGApp.store.profiles).length })); }, e => ({ err: e.message }));
  check('SYNC-04 the Profiles screen shows the child saved on the account; tapping it resumes their progress', tapped.id === kidId && tapped.name === 'Luisito' && tapped.answers >= 105 && tapped.kids === 2, JSON.stringify(tapped));
  check('SYNC no script errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ---------- 8. Parent console: theme and rewards set on the website reach the child's app on another device (PC-01..07) ----------
{
  const ctx = await browser.newContext();
  const kid = await ctx.newPage();
  const errors = []; kid.on('pageerror', e => errors.push('kid: ' + e.message));
  await useFakeFirebase(kid, { base });
  await kid.goto(base + 'index.html');
  const DAY = 86400000;
  const kidId = await kid.evaluate(async (DAY) => {
    await LGCloud.signInWithGoogle();
    const p = LGModel.freshProfile('Luisito', 'cars');
    p.stars = 342; p.garage = ['cars:🚗', 'cars:🚕'];
    p.earned = [{ at: 100, prize: 'Hot Wheels car', t: Date.now() - 9 * DAY, given: Date.now() - 8 * DAY }, { at: 200, prize: 'Sticker pack', t: Date.now() - 5 * DAY, given: 0 }, { at: 300, prize: 'Ice cream trip', t: Date.now() - DAY, given: 0 }];
    const k = await LGCloud.saveChild({ display_name: 'Luisito', theme: 'cars', progress: p });
    return k.id;
  }, DAY);
  await kid.evaluate(async () => { await LGApp.autoLink(); });
  await kid.waitForFunction(() => window.state && window.state.cloudId, null, { timeout: 8000 }).catch(() => {});

  // The parent website, signed in to the same account (another tab stands in for the parent's phone).
  const web = await ctx.newPage();
  web.on('pageerror', e => errors.push('web: ' + e.message));
  await useFakeFirebase(web, { base });
  await web.goto(base + 'parents/index.html#/family');
  await web.waitForSelector('.card.kid', { timeout: 8000 }).catch(() => {});
  const card = await web.textContent('.card.kid').catch(() => '');
  check('PC-01 family page shows each child’s stars and prizes waiting to be handed over', /342/.test(card) && /2 prizes to hand over/.test(card), card.replace(/\s+/g, ' ').slice(0, 200));
  await web.goto(base + 'parents/index.html#/child/' + kidId + '/overview');
  await web.waitForSelector('.childhead', { timeout: 8000 });
  check('PC-02 a child’s page has a Change theme button and Rewards and Theme tabs', await web.isVisible('a[href$="/theme"]:has-text("Change theme")') && await web.isVisible('.tabs a[href$="/rewards"]') && await web.isVisible('.tabs a[href$="/theme"]'));
  await web.click('a:has-text("Change theme")');
  await web.waitForSelector('[data-quicktheme]', { timeout: 8000 });
  const ids = await web.$$eval('[data-quicktheme]', bs => bs.map(b => b.dataset.quicktheme));
  const appThemes = await kid.evaluate(() => Object.keys(LGModel.THEMES).filter(k => !LGModel.THEMES[k].bible));
  check('PC-02 the theme picker lists every everyday theme the kids’ app has', appThemes.every(t => ids.includes(t)), 'missing ' + appThemes.filter(t => !ids.includes(t)).join(','));
  check('PC-02 no theme name in the parent console mentions magic', !(await web.textContent('.themes')).toLowerCase().includes('magic'));
  await web.click('[data-quicktheme="bakery"]');
  await web.waitForFunction(() => document.querySelector('[data-quicktheme="bakery"][aria-checked="true"]'), null, { timeout: 8000 }).catch(() => {});
  let db = await fakeDb(web);
  const docKey = Object.keys(db.docs).find(k => k.endsWith('/children/' + kidId));
  const doc = db.docs[docKey];
  check('PC-03 one tap on a theme saves it to the account with the time a grown-up changed it', doc.theme === 'bakery' && doc.settings.theme_at > 0);
  check('PC-03 the website never writes the child’s progress back', doc.progress && doc.progress.stars === 342);
  // The child's tablet: no shortcut through this browser's copy, only what the account holds.
  const theme1 = await kid.evaluate(async () => { localStorage.removeItem('lgActiveChild'); LGApp.goHome(true); await LGApp.pullCloud(); return state.theme; });
  check('PC-04 the child’s app on another device switches to the theme the grown-up picked', theme1 === 'bakery', theme1);

  // Rewards tab: stars, prizes, mark handed over, change the prizes.
  await web.goto(base + 'parents/index.html#/child/' + kidId + '/rewards');
  await web.waitForSelector('.prizes', { timeout: 8000 });
  const rw = (await web.textContent('main')).replace(/\s+/g, ' ');
  check('PC-05 Rewards tab shows stars, next prize, prizes earned and the driver badge', /342/.test(rw) && /Ice cream trip/.test(rw) && /Trip to the toy store|58 stars to go/.test(rw) && /Bronze driver|Silver driver|Gold driver/.test(rw) && /Tune Shop cash/.test(rw), rw.slice(0, 300));
  await web.click('[data-given="300"]');
  await web.waitForFunction(() => !document.querySelector('[data-given="300"]'), null, { timeout: 8000 }).catch(() => {});
  await web.click('summary:has-text("Change the prizes")');
  await web.fill('#pzEvery', 'Trip to the park');
  await web.click('#savePlan');
  await web.waitForTimeout(400);
  db = await fakeDb(web);
  const s2 = db.docs[docKey].settings;
  check('PC-05 handing over a prize and a new prize plan are saved on the account', s2.rewards_given && s2.rewards_given['300'] > 0 && s2.rewards_plan.every === 'Trip to the park' && s2.rewards_plan_at > 0);
  const after = await kid.evaluate(async () => { localStorage.removeItem('lgActiveChild'); await LGApp.pullCloud(); return { given300: (state.earned.find(e => e.at === 300) || {}).given || 0, given200: (state.earned.find(e => e.at === 200) || {}).given || 0, next: LGModel.rewardFor(state, 400), theme: state.theme }; });
  check('PC-06 the child’s app marks the prize as given and uses the new prizes', after.given300 > 0 && after.given200 === 0 && after.next === 'Trip to the park' && after.theme === 'bakery', JSON.stringify(after));
  // A theme the child picks on the tablet shows on the website, and a later pull doesn't undo it.
  const tab = await kid.evaluate(async () => { LGApp.updateProfile({ theme: 'space' }); await new Promise(r => setTimeout(r, 400)); await LGApp.pullCloud(); return { theme: state.theme, doc: (await LGCloud.getChild(state.cloudId)).theme }; });
  check('PC-07 a theme picked on the tablet reaches the account and stays', tab.theme === 'space' && tab.doc === 'space', JSON.stringify(tab));
  const guards = await kid.evaluate(() => {
    const p = LGModel.freshProfile('X', 'cars'); p.earned = [{ at: 100, prize: 'a', t: 2000, given: 0 }];
    const old = LGModel.applyAccountChoices(p, { theme: 'cars', settings: { rewards_given: { '100': 1000 } } }); // marked before a reset, earned again after
    const a = LGModel.freshProfile('X', 'cars'), b = JSON.parse(JSON.stringify(a)); a.themeAt = 5; b.themeAt = 9; b.rewardsPlanAt = 3;
    const m = LGModel.merge(a, b);
    return { old, given: p.earned[0].given, themeAt: m.themeAt, planAt: m.rewardsPlanAt };
  });
  check('PC-07 a "handed over" mark from before a reset never ticks off a new prize; merges keep the newest grown-up change', guards.old === false && guards.given === 0 && guards.themeAt === 9 && guards.planAt === 3, JSON.stringify(guards));
  // Send a cheer: the child sees and hears it once on the home screen (PC-08).
  await web.goto(base + 'parents/index.html#/child/' + kidId + '/overview');
  await web.waitForSelector('#cheerCard summary', { timeout: 8000 });
  await web.click('#cheerCard summary');
  await web.click('[data-cheer="2"]'); await web.fill('#cheerFrom', 'Dad'); await web.click('[data-cheeremoji="🌟"]');
  await web.click('#sendCheer');
  await web.waitForSelector('text=not seen yet', { timeout: 8000 }).catch(() => {});
  const cheer = await kid.evaluate(async () => { localStorage.removeItem('lgActiveChild'); LGApp.goHome(true); await LGApp.pullCloud(); await new Promise(r => setTimeout(r, 700));
    const o = document.querySelector('#celebrate'); return { shown: !o.hidden, title: o.querySelector('h2').textContent, text: o.querySelector('p').textContent, seen: state.cheerSeen || 0 }; });
  check('PC-08 a cheer sent from the website pops up once on the child’s home screen', cheer.shown && cheer.title === 'Dad says:' && /super learner/.test(cheer.text) && cheer.seen > 0, JSON.stringify(cheer));
  const again = await kid.evaluate(async () => { document.querySelector('#celebrate').click(); LGApp.goHome(true); await new Promise(r => setTimeout(r, 700)); return !document.querySelector('#celebrate').hidden; });
  check('PC-08 the same cheer is not shown twice', again === false);
  await kid.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); LGApp.sync(true); await new Promise(r => setTimeout(r, 400)); await LGCloud.flush(); });
  await web.reload(); await web.waitForSelector('#cheerCard', { timeout: 8000 });
  check('PC-08 the website shows the cheer was seen', /seen ✓/.test(await web.textContent('#cheerCard')));
  // App settings from the website (PC-09).
  await web.goto(base + 'parents/index.html#/child/' + kidId + '/settings');
  await web.waitForSelector('[data-appref]', { state: 'attached', timeout: 8000 });
  if (await web.isVisible('[data-sub="learning"]')) await web.click('[data-sub="learning"]');
  await web.click('[data-appref="rate"][data-v="0.7"]'); await web.click('[data-appref="sound"][data-v="false"]');
  await web.click('#save'); await web.waitForSelector('.kpis', { timeout: 8000 }).catch(() => {});
  const prefs = await kid.evaluate(async () => { localStorage.removeItem('lgActiveChild'); await LGApp.pullCloud(); return { rate: state.settings.rate, sound: state.settings.sound }; });
  check('PC-09 voice speed and sound effects set on the website reach the child’s app', prefs.rate === 0.7 && prefs.sound === false, JSON.stringify(prefs));
  // Activity log (PC-10).
  await kid.evaluate(async () => { await LGCloud.pushProgress(state.cloudId, { skills: {}, day: { date: LGModel.dayKey(), minutes: 12, stars: 9, sessions: 2, skills: { 'letters.names': { attempts: 10, correct: 8 } } } }); });
  await web.goto(base + 'parents/index.html#/child/' + kidId + '/activity');
  await web.waitForSelector('.daylog', { timeout: 8000 }).catch(() => {});
  const log = (await web.textContent('main')).replace(/\s+/g, ' ');
  const dl = await Promise.all([web.waitForEvent('download', { timeout: 5000 }).catch(() => null), web.click('#csv').catch(() => {})]);
  const csv = dl[0] ? await (await import('node:fs/promises')).readFile(await dl[0].path(), 'utf8') : '';
  check('PC-10 Activity tab lists each day with minutes, stars and skills, and downloads as CSV', /12 min/.test(log) && /8 of 10 right/.test(log) && /^date,minutes,stars,sessions,skill,tried,right/.test(csv) && /,12,9,2,/.test(csv), log.slice(0, 200) + ' | ' + csv.slice(0, 120));
  check('PC no script errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await browser.close();
server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} Firebase checks passed`);
process.exit(failed.length ? 1 : 0);
