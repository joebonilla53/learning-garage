// A small in-browser stand-in for the Firebase JS SDK (app, auth, firestore), used by the automated checks so they never
// touch a real Google project. Playwright serves it in place of https://www.gstatic.com/firebasejs/<version>/firebase-*.js,
// so shared/cloud.js runs its real loading path. State lives in localStorage '__fakeFb' (survives reloads), and every
// read and write is checked the same way firebase/firestore.rules does: only paths under parents/{signed-in uid}.
// Test hooks (set from page.evaluate or an init script):
//   window.__fakeGoogleUser = { uid, email, displayName }  the account the Google chooser returns (default parent@example.com)
//   window.__fakeGoogleCancel = true                       the parent closes the Google pop-up
//   window.__fakeFbOffline = true                          writes and reads fail as Firestore does with no connection
//   window.__fakeDevUid = 'u1'                             the signed-in uid allowed to read usage/ (the developer)
//   window.__fakeOldRules = true                           invites/ is denied, as with rules published before family sharing
//   window.__fakeTicketAdmins = ['uid']                   who may open the ticket desk (default ['admin1'])

export const FAKE_SDK = String.raw`
const KEY = '__fakeFb';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { docs: {}, uid: null, users: {}, calls: [] }; } catch (e) { return { docs: {}, uid: null, users: {}, calls: [] }; } };
const save = s => localStorage.setItem(KEY, JSON.stringify(s));
const err = (code, message) => Object.assign(new Error(message || code), { code });
const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const strip = o => { if (Array.isArray(o)) return o.map(strip); if (o && typeof o === 'object') { const r = {}; for (const k in o) if (o[k] !== undefined) r[k] = strip(o[k]); return r; } return o; };
const log = (op, path) => { const s = load(); s.calls.push({ op, path, uid: s.uid }); save(s); };
const g = globalThis.__fakeFbRuntime || (globalThis.__fakeFbRuntime = { listeners: [] });

// Mirrors firebase/firestore.rules: a family (parents/{root}) is open to its owner and its members; the family
// document itself is also readable and joinable by a parent whose Google email is in its invites.
function check(path, q) {
  if (window.__fakeFbOffline) throw err('unavailable', 'Failed to get document because the client is offline.');
  const s = load(), me = s.uid;
  const deny = () => { throw err('permission-denied', 'Missing or insufficient permissions.'); };
  // Feedback tickets: anyone (signed in or not) may create a new one; only ticket-desk admins read or change them.
  // Admins: window.__fakeTicketAdmins (default ['admin1']). Old rules (before tickets) deny everything here.
  if (path.split('/')[0] === 'tickets') {
    const admins = window.__fakeTicketAdmins || ['admin1'];
    if (window.__fakeOldRules) deny();
    if (me && admins.includes(me)) return;
    if (q && q.op === 'set' && !s.docs[path] && /^(BUG|FB)-[0-9]{6}-[A-Z0-9]{4}$/.test(path.split('/')[1])
      && q.data && q.data.status === 'new' && (q.data.reporter_uid || null) === (me || null)) return;
    deny();
  }
  if (!me) deny();
  const email = String((s.users[me] || {}).email || '').toLowerCase();
  const parts = path.split('/');
  if (window.__fakeOldRules && parts[0] === 'invites') deny(); // rules published before family sharing
  if (parts[0] === 'invites' && parts.length === 2) {
    const cur = s.docs[path];
    if (!q) { if (parts[1] === email || (cur && cur.family === me)) return; deny(); }
    if (q.op === 'delete') { if (parts[1] === email || (cur && cur.family === me)) return; deny(); }
    if (q.data && q.data.family === me && (!cur || cur.family === me)) return;
    deny();
  }
  if (parts[0] === 'usage') { if (me !== (window.__fakeDevUid || '7MEdyDeE8qe9BgnwBen1jVaysfQ2')) deny(); return; } // developer only
  if (parts[0] === 'learners') { if (window.__fakeOldRules || parts[1] !== me) deny(); return; } // an adult's own study only
  const inFamily = f => f === me || !!(s.docs['parents/' + f] && (s.docs['parents/' + f].members || []).includes(me));
  if (parts[0] === 'student_links') {
    if (window.__fakeOldRules) deny();
    const cur = s.docs[path];
    if (!q) { if (parts[1] === email || (cur && inFamily(cur.family))) return; deny(); }
    if (cur && !inFamily(cur.family)) deny();
    if (q.op === 'delete') { if (cur) return; deny(); }
    if (q.data && inFamily(q.data.family) && q.data.from === email) return;
    deny();
  }
  if (parts[0] !== 'parents') deny();
  if (parts[4] === 'courses') {
    if (window.__fakeOldRules) deny();
    const link = s.docs['student_links/' + email];
    if (link && link.family === parts[1] && link.child === parts[3] && parts.length === 6) return;
  }
  if (parts.length === 1) { // listing families: only "where invites array-contains my email"
    const w = (q && q.constraints || []).find(c => c.kind === 'where');
    if (!(w && w.field === 'invites' && w.op === 'array-contains' && w.value === email)) deny();
    return;
  }
  const root = parts[1], fam = s.docs['parents/' + root];
  const canUse = root === me || !!(fam && (fam.members || []).includes(me));
  const invited = !!(fam && (fam.invites || []).includes(email));
  if (canUse || (parts.length === 2 && invited)) return;
  deny();
}

// ---------- app ----------
export function initializeApp(config) { if (!config || !config.apiKey) throw err('app/invalid-api-key'); return { name: '[DEFAULT]', options: config }; }

// ---------- auth ----------
function userObj(u) { return u ? { uid: u.uid, email: u.email, displayName: u.displayName, providerData: [{ providerId: u.provider || 'google.com' }] } : null; }
function notify() { const u = userObj(load().users[load().uid]); g.listeners.forEach(fn => fn(u)); }
const authObj = { get currentUser() { const s = load(); return userObj(s.users[s.uid]); } };
export function getAuth() { return authObj; }
// Native apps: initializeAuth with IndexedDB persistence, then signInWithCredential(GoogleAuthProvider.credential(idToken)).
export const indexedDBLocalPersistence = { type: 'LOCAL', name: 'indexedDB' };
export function initializeAuth(app, deps) { authObj.persistence = deps && deps.persistence; load(); const s = load(); s.calls.push({ op: 'initializeAuth', path: '' }); save(s); return authObj; }
export class GoogleAuthProvider { constructor() { this.providerId = 'google.com'; this.params = {}; } setCustomParameters(p) { this.params = p; return this; }
  static credential(idToken) { if (!idToken) throw err('auth/argument-error'); return { providerId: 'google.com', idToken }; } }
// Sign in with Apple: OAuthProvider('apple.com'); native credentials carry the ID token and the raw nonce.
export class OAuthProvider { constructor(id) { this.providerId = id; this.scopes = []; } addScope(x) { this.scopes.push(x); return this; }
  credential(o) { return { providerId: this.providerId, idToken: o && o.idToken, rawNonce: o && o.rawNonce }; } }
export async function revokeAccessToken(auth, code) { const s = load(); s.calls.push({ op: 'revokeAccessToken', path: '', code }); save(s); }
export async function signInWithCredential(auth, cred) {
  if (cred && cred.providerId === 'apple.com') {
    // A real Apple token's nonce claim is sha256(rawNonce); the test bridge puts the hashed nonce it was given in the token.
    const hashed = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cred.rawNonce || '')))).map(b => b.toString(16).padStart(2, '0')).join('');
    if (!cred.rawNonce || cred.idToken !== 'fake-apple-token:' + hashed) throw err('auth/invalid-credential', 'nonce mismatch');
    const u = { uid: 'apple1', email: 'abc@privaterelay.appleid.com', displayName: '', provider: 'apple.com' };
    const s = load(); s.users[u.uid] = u; s.uid = u.uid; s.calls.push({ op: 'signInWithCredential:apple', path: '', uid: u.uid }); save(s);
    notify(); return { user: userObj(u), providerId: 'apple.com' };
  }
  if (!cred || cred.providerId !== 'google.com' || !/^fake-id-token/.test(cred.idToken)) throw err('auth/invalid-credential');
  const u = window.__fakeGoogleUser || { uid: 'u1', email: 'parent@example.com', displayName: 'Pat Parent' };
  const s = load(); s.users[u.uid] = u; s.uid = u.uid; s.calls.push({ op: 'signInWithCredential', path: '', uid: u.uid }); save(s);
  notify();
  return { user: userObj(u), providerId: 'google.com' };
}
export async function reauthenticateWithCredential(user) { return { user }; }
export async function signInWithPopup(auth, provider) {
  if (window.__fakeGoogleCancel) throw err('auth/popup-closed-by-user', 'Firebase: Error (auth/popup-closed-by-user).');
  if (provider instanceof OAuthProvider && provider.providerId === 'apple.com') {
    const u = { uid: 'apple1', email: 'abc@privaterelay.appleid.com', displayName: '', provider: 'apple.com' };
    const s = load(); s.users[u.uid] = u; s.uid = u.uid; s.calls.push({ op: 'signInWithPopup:apple', path: '', uid: u.uid, scopes: provider.scopes }); save(s);
    notify(); return { user: userObj(u), providerId: 'apple.com' };
  }
  if (!(provider instanceof GoogleAuthProvider)) throw err('auth/argument-error');
  const u = window.__fakeGoogleUser || { uid: 'u1', email: 'parent@example.com', displayName: 'Pat Parent' };
  const s = load(); s.users[u.uid] = u; s.uid = u.uid; s.calls.push({ op: 'signInWithPopup', path: '', uid: u.uid }); save(s);
  notify();
  return { user: userObj(u), providerId: 'google.com' };
}
export async function signInWithRedirect() { throw err('auth/operation-not-supported-in-this-environment'); }
export async function getRedirectResult() { return null; }
export async function reauthenticateWithPopup(user) {
  const u = window.__fakeGoogleUser; // the real SDK refuses a different account
  if (u && u.uid !== user.uid) throw Object.assign(new Error('auth/user-mismatch'), { code: 'auth/user-mismatch' });
  return { user };
}
export function onAuthStateChanged(auth, fn) { g.listeners.push(fn); setTimeout(() => fn(authObj.currentUser), 0); return () => { g.listeners = g.listeners.filter(x => x !== fn); }; }
export async function signOut() { const s = load(); s.uid = null; s.calls.push({ op: 'signOut', path: '' }); save(s); notify(); }
export async function deleteUser(user) { const s = load(); delete s.users[user.uid]; s.uid = null; s.calls.push({ op: 'deleteUser', path: '' }); save(s); notify(); }

// ---------- firestore ----------
const dbObj = { type: 'firestore' };
export function initializeFirestore(app, settings) { dbObj.settings = settings; return dbObj; }
export function getFirestore() { return dbObj; }
let autoN = 0;
const join = (base, segs) => [base && base.path, ...segs].filter(Boolean).join('/');
export function collection(parent, ...segs) { const path = join(parent.type === 'firestore' ? null : parent, segs); return { type: 'collection', path, id: path.split('/').pop() }; }
export function doc(parent, ...segs) {
  if (parent.type === 'collection' && !segs.length) segs = ['auto' + Date.now().toString(36) + (++autoN)];
  const path = join(parent.type === 'firestore' ? null : parent, segs);
  return { type: 'document', path, id: path.split('/').pop() };
}
export function where(field, op, value) { return { kind: 'where', field, op, value }; }
export function orderBy(field, dir) { return { kind: 'orderBy', field, dir: dir || 'asc' }; }
export function documentId() { return '__name__'; }
export function startAfter(doc) { return { kind: 'startAfter', doc }; }
export function limit(n) { return { kind: 'limit', n }; }
export function query(col, ...cs) { return { type: 'query', path: col.path, constraints: cs }; }
function snap(path, data) { return { id: path.split('/').pop(), ref: { type: 'document', path, id: path.split('/').pop() }, exists: () => data !== undefined, data: () => clone(data) }; }
export async function getDoc(ref) { check(ref.path); log('get', ref.path); return snap(ref.path, load().docs[ref.path]); }
export async function getDocs(q) {
  check(q.path, q); log('list', q.path);
  const depth = q.path.split('/').length + 1, docs = load().docs, cs = q.constraints || [];
  let rows = Object.keys(docs).filter(p => p.startsWith(q.path + '/') && p.split('/').length === depth).map(p => snap(p, docs[p]));
  // Same order of work as Firestore: filter, sort by every orderBy (document id last), start after a cursor, then limit.
  for (const c of cs) if (c.kind === 'where') rows = rows.filter(r => { const v = r.data()[c.field]; return c.op === '>=' ? v >= c.value : c.op === '==' ? v === c.value : c.op === '<=' ? v <= c.value : c.op === 'array-contains' ? Array.isArray(v) && v.includes(c.value) : true; });
  const orders = cs.filter(c => c.kind === 'orderBy');
  const key = (r, f) => f === '__name__' ? r.ref.path : r.data()[f];
  const cmp = (a, b) => { for (const c of orders) { const x = key(a, c.field), y = key(b, c.field); if (x !== y) return (x < y ? -1 : 1) * (c.dir === 'desc' ? -1 : 1); } return 0; };
  if (orders.length) rows.sort(cmp);
  const after = cs.find(c => c.kind === 'startAfter');
  if (after) { const i = rows.findIndex(r => r.ref.path === after.doc.ref.path); rows = i >= 0 ? rows.slice(i + 1) : rows.filter(r => cmp(r, after.doc) > 0); }
  const lim = cs.find(c => c.kind === 'limit');
  if (lim) { if (lim.n > 10000) throw err('invalid-argument', 'Limit value in the structured query is over the maximum value of 10000.'); rows = rows.slice(0, lim.n); }
  return { docs: rows, size: rows.length, empty: !rows.length, forEach: fn => rows.forEach(fn) };
}
const deepMerge = (a, b) => { const r = Object.assign({}, a); for (const k in b) r[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && r[k] && typeof r[k] === 'object') ? deepMerge(r[k], b[k]) : b[k]; return r; };
function applyOps(ops) {
  ops.forEach(o => check(o.ref.path, /^(invites|tickets|student_links)\//.test(o.ref.path) ? { op: o.op, data: o.data } : undefined));
  const s = load();
  for (const o of ops) {
    const p = o.ref.path, cur = s.docs[p];
    if (o.op === 'set') s.docs[p] = o.merge && cur ? deepMerge(cur, strip(o.data)) : strip(o.data);
    else if (o.op === 'update') { if (cur === undefined) throw err('not-found', 'No document to update: ' + p); s.docs[p] = Object.assign({}, cur, strip(o.data)); }
    else if (o.op === 'delete') delete s.docs[p];
    s.calls.push({ op: o.op, path: p, uid: s.uid });
  }
  save(s);
}
export async function setDoc(ref, data, opts) { applyOps([{ op: 'set', ref, data, merge: !!(opts && opts.merge) }]); }
export async function updateDoc(ref, data) { applyOps([{ op: 'update', ref, data }]); }
export async function deleteDoc(ref) { applyOps([{ op: 'delete', ref }]); }
export function writeBatch() {
  const ops = [];
  const b = { set(ref, data, opts) { ops.push({ op: 'set', ref, data, merge: !!(opts && opts.merge) }); return b; },
    update(ref, data) { ops.push({ op: 'update', ref, data }); return b; }, delete(ref) { ops.push({ op: 'delete', ref }); return b; },
    async commit() { applyOps(ops); } };
  return b;
}
`;

export const FAKE_CONFIG = `window.LG_CONFIG = { firebase: { apiKey: 'test-api-key', authDomain: 'learning-garage-test.firebaseapp.com', projectId: 'learning-garage-test', storageBucket: '', messagingSenderId: '1', appId: '1:1:web:test' } };`;
export const SDK_HOST = 'https://www.gstatic.com/firebasejs/';

// Serves the fake SDK and (optionally) a configured shared/config.js for one page or context.
export async function useFakeFirebase(target, { base, config = true } = {}) {
  const sdkRequests = [];
  await target.route(SDK_HOST + '**', route => {
    sdkRequests.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: FAKE_SDK });
  });
  if (config && base) await target.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: FAKE_CONFIG }));
  return { sdkRequests };
}
// Reads the fake database from the page: { docs: { path: data }, uid, users, calls }.
export const fakeDb = page => page.evaluate(() => JSON.parse(localStorage.getItem('__fakeFb') || '{"docs":{},"calls":[]}'));
// Lists the documents directly under a collection path.
export const docsUnder = (db, path) => Object.keys(db.docs).filter(p => p.startsWith(path + '/') && p.split('/').length === path.split('/').length + 1).map(p => ({ path: p, ...db.docs[p] }));
