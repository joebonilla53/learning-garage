// LGCloud: the Learning Garage backend client, on Google Firebase (Firebase Auth with Google Sign-In + Cloud Firestore).
// Shared by the kid app (/) and the parent site (/parents/). Classic script: exposes window.LGCloud.
// The Firebase JS SDK is loaded from Google's CDN (gstatic.com) only when shared/config.js has a Firebase config and
// someone signs in, so with a blank config nothing is downloaded and everything stays on this device.
// Data contract (docs/PARENT-SITE-PLAN.md, "Shared data model"), stored per parent so security rules stay simple:
//   parents/{uid}                                    { prefs, members: [uid], invites: [email], member_emails: {uid: email}, family }
//   parents/{uid}/children/{childId}                 { display_name, avatar, theme, age_band, settings, progress, created_at }
//   parents/{uid}/children/{childId}/skill_progress/{skillId}   { child_id, skill_id, attempts, correct, mastery, level, updated_at }
//   parents/{uid}/children/{childId}/daily_activity/{YYYY-MM-DD} { child_id, day, minutes, stars, sessions, skills }
//   parents/{uid}/children/{childId}/courses/{courseId} { state: JSON text, updated_at }  (school/ progress of one learner; "summary" = report for parents)
//   student_links/{email}                            { family, child, name, grade, from, created_at }  (a teen's own Google sign-in, set up by a parent)
//   invites/{email}                                  { family: owner uid, created_at }  (pending invite, read by that email)
//   learners/{uid}/courses/{courseId}                { state: JSON text, updated_at }  (an adult's own study in learn/, never shared)
//   tickets/{ref}                                    feedback and bug reports (anyone files; only ticket-desk admins read)
// Family sharing: the parent who set up the family owns parents/{uid}. They invite another parent by Google email
// (invites); when that parent signs in with Google they join (members) and their own parents/{theirUid}.family points
// at the owner, so both see and update the same children. Rules: firebase/firestore.rules.
(function () {
  'use strict';
  var SDK_VERSION = '13.4.0';
  var SESSION_KEY = 'lgCloudSession';     // small mirror of the signed-in user, so screens can decide without waiting
  var QUEUE_KEY = 'lgCloudQueue';
  var ACTIVE_CHILD_KEY = 'lgActiveChild';
  var SUMMARY_KEY = 'lgProgressSummary';
  var WRITE_TIMEOUT_MS = 20000;
  var cfg = function () { return window.LG_CONFIG || {}; };
  var fb = function () { return cfg().firebase || {}; };
  var sdkBase = function () { return String(cfg().firebaseSdkUrl || 'https://www.gstatic.com/firebasejs/' + SDK_VERSION + '/').replace(/\/?$/, '/'); };

  function enabled() { var c = fb(); return !!(c.apiKey && c.projectId && c.appId); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }

  function CloudError(message, status, code) { var e = new Error(message); e.status = status || 0; e.code = code || ''; e.lg = true; return e; }
  // Turns Firebase errors into plain words and the status numbers the screens already understand.
  function wrap(e) {
    if (e && e.lg) return e;
    var code = String(e && e.code || '').replace(/^firestore\//, '');
    if (code === 'unavailable' || code === 'deadline-exceeded' || code === 'auth/network-request-failed' || code === 'offline')
      return CloudError('No connection. Changes are saved and will sync later.', 0, 'offline');
    if (code === 'unauthenticated' || code === 'auth/user-token-expired' || code === 'auth/user-disabled' || code === 'signed_out')
      return CloudError('Please sign in', 401, 'signed_out');
    if (code === 'permission-denied') return CloudError('The account service refused that change.', 403, code);
    if (code === 'not-found') return CloudError('That was not found. It may have been deleted.', 404, code);
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled')
      return CloudError('Sign-in was cancelled. Tap the button to try again.', 0, code);
    if (code === 'auth/unauthorized-domain')
      return CloudError('Google sign-in is not allowed on this web address yet. Add it in Firebase under Authentication → Settings → Authorized domains.', 0, code);
    if (code === 'auth/operation-not-allowed')
      return CloudError('Google sign-in is not turned on yet. Turn it on in Firebase under Authentication → Sign-in method.', 0, code);
    if (code === 'auth/too-many-requests' || code === 'resource-exhausted') return CloudError('Too many tries. Please wait a minute and try again.', 429, code);
    return CloudError((e && e.message) || 'Something went wrong.', e && e.status || 0, code);
  }

  // ---------- Loading Firebase (lazy) ----------
  var sdk = null;
  function load() {
    if (!enabled()) return Promise.reject(CloudError('Cloud sync is not set up yet', 0, 'not_configured'));
    if (!sdk) {
      var b = sdkBase();
      sdk = Promise.all([import(b + 'firebase-app.js'), import(b + 'firebase-auth.js'), import(b + 'firebase-firestore.js')]).then(async function (m) {
        var A = m[0], Au = m[1], F = m[2];
        var app = A.initializeApp(fb());
        // Inside the iPhone/Android app there are no pop-ups or redirects: keep the sign-in in IndexedDB and sign in
        // with the phone's own Google account chooser instead (nativeGoogleCredential below).
        var auth = isNative() ? Au.initializeAuth(app, { persistence: [Au.indexedDBLocalPersistence] }) : Au.getAuth(app);
        var db = F.initializeFirestore(app, { ignoreUndefinedProperties: true });
        if (!isNative()) { try { await Au.getRedirectResult(auth); } catch (e) { /* a failed redirect sign-in just leaves the parent signed out */ } }
        await new Promise(function (resolve) {
          var first = true;
          Au.onAuthStateChanged(auth, function (u) { mirror(u); if (first) { first = false; resolve(); } });
        });
        if (auth.currentUser) setTimeout(flush, 0);
        return { A: A, Au: Au, F: F, app: app, auth: auth, db: db };
      }).catch(function (e) {
        sdk = null;
        throw CloudError('Could not reach the account service. Check the internet connection and try again.', 0, 'offline');
      });
    }
    return sdk;
  }
  // Resolves once Firebase knows whether someone is signed in (or right away when the cloud is not set up).
  function ready() { return enabled() ? load().then(function () { return session(); }, function () { return session(); }) : Promise.resolve(null); }

  // ---------- Auth (Google Sign-In) ----------
  function mirror(u) {
    var before = JSON.stringify(read(SESSION_KEY));
    write(SESSION_KEY, u ? { user: { id: u.uid, email: u.email || '', name: u.displayName || '' } } : null);
    if (JSON.stringify(read(SESSION_KEY)) !== before) emit();
  }
  function session() { return enabled() ? read(SESSION_KEY) : null; }
  function provider(s) { var p = new s.Au.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; }
  // ---------- Native apps (Capacitor, iPhone/iPad/Android) ----------
  // The web pop-up can't run inside the app, so the app asks the phone for a Google ID token
  // (@capgo/capacitor-social-login: Credential Manager on Android, Google Sign-In on iOS) and hands it to Firebase.
  function cap() { return window.Capacitor; }
  function isNative() { var C = cap(); return !!(C && C.isNativePlatform && C.isNativePlatform()); }
  function platform() { return isNative() ? cap().getPlatform() : 'web'; }
  var nativeInit = null;
  function nativeGoogleReady() {
    var c = cfg(), opts = { mode: 'online' };
    if (!c.googleWebClientId) return Promise.reject(CloudError('Google sign-in is not switched on in the app yet. You can sign in on the parent website for now.', 0, 'native_not_configured'));
    if (platform() === 'ios') {
      if (!c.googleIosClientId) return Promise.reject(CloudError('Google sign-in is not switched on in the iPhone app yet. You can sign in on the parent website for now.', 0, 'native_not_configured'));
      opts.iOSClientId = c.googleIosClientId; opts.iOSServerClientId = c.googleWebClientId;
    } else {
      opts.webClientId = c.googleWebClientId;
      opts.skipAuthOnlyAuthorizationAfterSignIn = true;   // only the ID token is needed; avoids a known hang on stock BridgeActivity
    }
    var init = { google: opts };
    if (appleEnabled() && platform() === 'ios') init.apple = { redirectUrl: '' };   // iOS uses the system Apple sheet, no redirect
    if (!nativeInit) nativeInit = cap().nativePromise('SocialLogin', 'initialize', init).catch(function (e) { nativeInit = null; throw e; });
    return nativeInit;
  }
  async function nativeGoogleCredential(s) {
    await nativeGoogleReady();
    var r;
    try { r = await cap().nativePromise('SocialLogin', 'login', { provider: 'google', options: {} }); }
    catch (e) {
      var msg = String(e && (e.message || e.code) || e);
      if (/cancel/i.test(msg)) throw CloudError('Sign-in was cancelled. Tap the button to try again.', 0, 'auth/user-cancelled');
      throw CloudError('Google sign-in did not finish (' + msg + ').', 0, 'native_failed');
    }
    var token = r && r.result && r.result.idToken;
    if (!token) throw CloudError('Google sign-in did not return an account. Please try again.', 0, 'native_failed');
    return s.Au.GoogleAuthProvider.credential(token);
  }

  // ---------- Sign in with Apple ----------
  // App Store rule 4.8: an app offering Google sign-in must also offer a private option, so parents can use Apple too.
  // Off until Firebase has the Apple provider set up (config appleSignIn: true, docs/STORE-RELEASE.md A5).
  // iPhone/iPad app: the system Apple sheet (plugin) + Firebase credential with a one-time nonce.
  // Web (parent site, web app): Firebase's Apple pop-up. The Android app has no Apple button (Google is native there).
  function appleEnabled() { return enabled() && !!cfg().appleSignIn; }
  function appleAvailable() { return appleEnabled() && (!isNative() || platform() === 'ios'); }
  function appleProvider(s) { var p = new s.Au.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); return p; }
  function randomNonce() { var a = new Uint8Array(32); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  async function sha256hex(text) {
    var d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.prototype.map.call(new Uint8Array(d), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  // Returns { cred, code }: the Firebase credential, and Apple's authorization code (used to revoke access on delete).
  async function nativeAppleCredential(s) {
    if (!appleAvailable()) throw CloudError('Sign in with Apple is not switched on yet.', 0, 'apple_not_configured');
    await nativeGoogleReady().catch(function () {
      if (!nativeInit) nativeInit = cap().nativePromise('SocialLogin', 'initialize', { apple: { redirectUrl: '' } }).catch(function (e) { nativeInit = null; throw e; });
      return nativeInit;
    });
    var raw = randomNonce(), r;
    try { r = await cap().nativePromise('SocialLogin', 'login', { provider: 'apple', options: { nonce: await sha256hex(raw) } }); }
    catch (e) {
      var msg = String(e && (e.message || e.code) || e);
      if (/cancel|1001/i.test(msg)) throw CloudError('Sign-in was cancelled. Tap the button to try again.', 0, 'auth/user-cancelled');
      throw CloudError('Sign in with Apple did not finish (' + msg + ').', 0, 'native_failed');
    }
    var res = r && r.result || {};
    if (!res.idToken) throw CloudError('Sign in with Apple did not return an account. Please try again.', 0, 'native_failed');
    return { cred: appleProvider(s).credential({ idToken: res.idToken, rawNonce: raw }), code: res.authorizationCode || (res.accessToken && res.accessToken.token) || '' };
  }
  async function signInWithApple() {
    var s = await load();
    if (!appleAvailable()) throw CloudError('Sign in with Apple is not switched on yet.', 0, 'apple_not_configured');
    try {
      if (isNative()) {
        var n = await nativeAppleCredential(s);
        var res = await s.Au.signInWithCredential(s.auth, n.cred);
        mirror(res.user); flush(); return session();
      }
      var r = await s.Au.signInWithPopup(s.auth, appleProvider(s));
      mirror(r.user); flush(); return session();
    } catch (e) {
      if (!isNative() && e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
        await s.Au.signInWithRedirect(s.auth, appleProvider(s));
        return null;
      }
      throw wrap(e);
    }
  }
  function usedApple(u) { return !!(u && (u.providerData || []).some(function (p) { return p && p.providerId === 'apple.com'; })); }

  // Opens Google's account chooser. Falls back to a full-page redirect where pop-ups are blocked (some tablet browsers).
  async function signInWithGoogle() {
    var s = await load();
    if (isNative()) {
      try {
        var res = await s.Au.signInWithCredential(s.auth, await nativeGoogleCredential(s));
        mirror(res.user); flush(); return session();
      } catch (e) { throw wrap(e); }
    }
    try {
      var r = await s.Au.signInWithPopup(s.auth, provider(s));
      mirror(r.user);
      flush();
      return session();
    } catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
        await s.Au.signInWithRedirect(s.auth, provider(s));
        return null;
      }
      throw wrap(e);
    }
  }
  // The parent proves who they are with Google (or Apple) again: shared/gate.js, forgotten PIN. owner: the account that
  // set the PIN, when known. A learner's own sign-in is refused.
  async function confirmParent(owner) {
    var s = await load(), u = s.auth.currentUser;
    if (u) {
      try {
        if (usedApple(u)) { if (isNative()) await s.Au.reauthenticateWithCredential(u, (await nativeAppleCredential(s)).cred); else await s.Au.reauthenticateWithPopup(u, appleProvider(s)); }
        else if (isNative()) await s.Au.reauthenticateWithCredential(u, await nativeGoogleCredential(s));
        else await s.Au.reauthenticateWithPopup(u, provider(s));
      } catch (e) { throw e && e.code === 'auth/user-mismatch' ? CloudError('Use the account that is signed in on this device.', 403, 'mismatch') : wrap(e); }
    } else if (!await signInWithGoogle()) throw CloudError('Finish signing in, then try again.', 401, 'redirect');
    var now = session(), wrong = owner && now.user.id !== owner ? 'Use the parent account that set this PIN.' : await myStudentLink() ? 'That is a learner\'s account. Use a parent\'s.' : '';
    if (wrong) { if (!u) await signOut(); throw CloudError(wrong, 403, 'not_parent'); }
  }
  async function signOut() {
    try { if (sdk) { var s = await load(); await s.Au.signOut(s.auth); } } catch (e) { /* signing out locally is what matters */ }
    if (isNative() && nativeInit) { try { await cap().nativePromise('SocialLogin', 'logout', { provider: 'google' }); } catch (e) { /* the phone keeps its own Google account either way */ } }
    if (isNative() && nativeInit && appleAvailable()) { try { await cap().nativePromise('SocialLogin', 'logout', { provider: 'apple' }); } catch (e) { /* nothing to undo */ } }
    fam = null;
    write(SESSION_KEY, null); write(ACTIVE_CHILD_KEY, null); emit();
  }
  async function currentUser() { var s = session(); return s ? s.user : null; }

  // Everything below needs a signed-in parent. Paths start at the family's document (c.root): the parent's own
  // uid, or the uid of the parent who shared their family with them.
  async function ctx() {
    var s = await load();
    var u = s.auth.currentUser;
    if (!u) { mirror(null); throw CloudError('Please sign in', 401, 'signed_out'); }
    var c = { s: s, F: s.F, db: s.db, uid: u.uid, user: u, email: String(u.email || '').toLowerCase() };
    c.root = await familyRoot(c);
    return c;
  }
  function parentDoc(c) { return c.F.doc(c.db, 'parents', c.root); }
  function myDoc(c) { return c.F.doc(c.db, 'parents', c.uid); }
  function kidsCol(c) { return c.F.collection(c.db, 'parents', c.root, 'children'); }
  function kidDoc(c, id) { return c.F.doc(c.db, 'parents', c.root, 'children', String(id)); }
  function sub(c, id, name) { return c.F.collection(c.db, 'parents', c.root, 'children', String(id), name); }
  function row(d) { return Object.assign({}, d.data(), { id: d.id }); }
  async function guard(p) { try { return await p; } catch (e) { throw wrap(e); } }
  function without(list, x) { return (list || []).filter(function (y) { return y !== x; }); }
  function minus(map, k) { var r = Object.assign({}, map || {}); delete r[k]; return r; }

  // ---------- Family sharing ----------
  var fam = null; // { uid, root } for the signed-in parent, worked out once per sign-in
  async function familyRoot(c) {
    if (fam && fam.uid === c.uid) return fam.root;
    var F = c.F, root = c.uid;
    var mine = await guard(F.getDoc(myDoc(c)));
    var link = mine.exists() && mine.data().family;
    if (link && link !== c.uid) {
      try {
        var f = await F.getDoc(F.doc(c.db, 'parents', link));
        if (f.exists() && (f.data().members || []).indexOf(c.uid) >= 0) root = link;
      } catch (e) { if (wrap(e).code === 'offline') throw wrap(e); }
      if (root === c.uid) await guard(F.setDoc(myDoc(c), { family: '' }, { merge: true })); // removed from that family
    } else if (c.email) {
      // A parent invited by email joins the first time they sign in with that Google account.
      var invRef = F.doc(c.db, 'invites', c.email), inv = null;
      // Rules published before family sharing don't allow reading invites. Treat that as "no invite" so the
      // parent's own children still load; inviting needs the new rules (docs/FIREBASE-SETUP.md).
      try { inv = await F.getDoc(invRef); } catch (e) { if (wrap(e).code !== 'permission-denied') throw wrap(e); }
      inv = inv || { exists: function () { return false; } };
      var from = inv.exists() && inv.data().family;
      if (from && from !== c.uid) {
        var fd = null;
        try { fd = await F.getDoc(F.doc(c.db, 'parents', from)); } catch (e) { if (wrap(e).code === 'offline') throw wrap(e); }
        var d = fd && fd.exists() ? fd.data() : null;
        if (d && (d.invites || []).indexOf(c.email) >= 0) {
          var emails = Object.assign({}, d.member_emails || {});
          emails[c.uid] = c.email;
          await guard(F.updateDoc(fd.ref, { members: without(d.members, c.uid).concat([c.uid]), invites: without(d.invites, c.email), member_emails: emails }));
          await guard(F.setDoc(myDoc(c), { family: from }, { merge: true }));
          root = from;
          write(ACTIVE_CHILD_KEY, null);
        }
        await F.deleteDoc(invRef).catch(function () {}); // used, or cancelled by the family
      }
    }
    fam = { uid: c.uid, root: root };
    return root;
  }
  // Who can see this family: { owner: bool, ownerEmail, parents: [{uid, email, you}], invites: [email] }.
  async function getFamily() {
    var c = await ctx();
    var d = await guard(c.F.getDoc(parentDoc(c)));
    var data = d.exists() ? d.data() : {}, emails = data.member_emails || {};
    var ownerEmail = c.root === c.uid ? c.email : (emails[c.root] || '');
    var parents = [{ uid: c.root, email: ownerEmail, you: c.root === c.uid, owner: true }].concat((data.members || []).map(function (u) {
      return { uid: u, email: emails[u] || '', you: u === c.uid, owner: false };
    }));
    return { owner: c.root === c.uid, ownerEmail: ownerEmail, parents: parents, invites: data.invites || [] };
  }
  // Lets another parent see and update every child in this family once they sign in with this Google email.
  async function inviteParent(email) {
    var c = await ctx();
    email = String(email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw CloudError('Please enter a valid email address.', 400, 'bad_email');
    if (c.root !== c.uid) throw CloudError('Only the parent who set up the family can invite others.', 403, 'not_owner');
    if (email === c.email) throw CloudError('That is your own email.', 400, 'self');
    var d = await guard(c.F.getDoc(parentDoc(c))), data = d.exists() ? d.data() : {};
    var emails = data.member_emails || {};
    if (Object.keys(emails).some(function (k) { return emails[k] === email && k !== c.uid; })) throw CloudError('That parent already shares this family.', 409, 'exists');
    var invites = without(data.invites, email).concat([email]);
    emails = Object.assign({}, emails); emails[c.uid] = c.email;
    // invites/{email} lets that parent find this family when they sign in (one pending invite per email).
    try { await c.F.setDoc(c.F.doc(c.db, 'invites', email), { family: c.uid, created_at: new Date().toISOString() }); }
    catch (e) { var w = wrap(e); if (w.status === 403) throw CloudError('That email already has an invite from another family.', 409, 'invited_elsewhere'); throw w; }
    await guard(c.F.setDoc(parentDoc(c), { invites: invites, members: data.members || [], member_emails: emails }, { merge: true }));
  }
  // Owner: cancels an invite (by email) or removes a parent (by uid).
  async function removeParent(who) {
    var c = await ctx();
    if (c.root !== c.uid) throw CloudError('Only the parent who set up the family can remove others.', 403, 'not_owner');
    var d = await guard(c.F.getDoc(parentDoc(c))), data = d.exists() ? d.data() : {};
    await guard(c.F.updateDoc(parentDoc(c), { invites: without(data.invites, who), members: without(data.members, who), member_emails: minus(data.member_emails, who) }));
    if ((data.invites || []).indexOf(who) >= 0) await c.F.deleteDoc(c.F.doc(c.db, 'invites', who)).catch(function () {});
  }
  // A parent who joined someone else's family stops sharing it (the children stay with the family).
  async function leaveFamily() {
    var c = await ctx();
    if (c.root === c.uid) throw CloudError('You set up this family, so you can\'t leave it.', 400, 'owner');
    var d = await guard(c.F.getDoc(parentDoc(c))), data = d.exists() ? d.data() : {};
    await guard(c.F.updateDoc(parentDoc(c), { members: without(data.members, c.uid), member_emails: minus(data.member_emails, c.uid) }));
    await guard(c.F.setDoc(myDoc(c), { family: '' }, { merge: true }));
    fam = null; write(ACTIVE_CHILD_KEY, null); emit();
  }

  // Family-wide preferences (for example the edition) live on the family's document.
  async function getAccountPrefs() {
    var c = await ctx();
    var d = await guard(c.F.getDoc(parentDoc(c)));
    return (d.exists() && d.data().prefs) || {};
  }
  async function saveAccountPrefs(prefs) {
    var c = await ctx();
    await guard(c.F.setDoc(parentDoc(c), { prefs: prefs || {} }, { merge: true }));
  }

  // ---------- Children ----------
  var CHILD_FIELDS = ['display_name', 'avatar', 'theme', 'age_band', 'settings', 'progress'];
  function pick(o) { var r = {}; CHILD_FIELDS.forEach(function (f) { if (o[f] !== undefined) r[f] = o[f]; }); return r; }
  async function listChildren() {
    var c = await ctx();
    var q = await guard(c.F.getDocs(c.F.query(kidsCol(c), c.F.orderBy('created_at'))));
    return q.docs.map(row);
  }
  async function getChild(id) {
    var c = await ctx();
    var d = await guard(c.F.getDoc(kidDoc(c, id)));
    return d.exists() ? row(d) : null;
  }
  async function saveChild(child) {
    var c = await ctx(), ref;
    if (child.id) {
      ref = kidDoc(c, child.id);
      await guard(c.F.updateDoc(ref, pick(child))); // replaces each field given (settings as a whole), keeps the rest
    } else {
      ref = c.F.doc(kidsCol(c));
      await guard(c.F.setDoc(ref, Object.assign({ display_name: '', avatar: '🚗', theme: 'cars', age_band: 'k', settings: {}, progress: {} },
        pick(child), { created_at: new Date().toISOString() })));
    }
    return row(await guard(c.F.getDoc(ref)));
  }
  async function deleteChild(id) {
    var c = await ctx();
    var refs = [], kid = await getChild(id), login = kid && kid.settings && kid.settings.student_email;
    if (login) await unlinkStudent(id);
    // Rules published before school profiles don't know the courses collection: nothing can be stored there then.
    try { (await c.F.getDocs(sub(c, id, 'courses'))).docs.forEach(function (d) { refs.push(d.ref); }); } catch (e) { if (wrap(e).code !== 'permission-denied') throw wrap(e); }
    for (var name of ['skill_progress', 'daily_activity']) (await guard(c.F.getDocs(sub(c, id, name)))).docs.forEach(function (d) { refs.push(d.ref); });
    refs.push(kidDoc(c, id));
    for (var i = 0; i < refs.length; i += 400) {
      var b = c.F.writeBatch(c.db);
      refs.slice(i, i + 400).forEach(function (r) { b.delete(r); });
      await guard(b.commit());
    }
  }
  // Erases a child's progress but keeps the profile (name, theme, settings). The reset time goes in settings, which
  // only grown-ups write, so a tablet that still holds the old progress sees it on its next sync and starts fresh too.
  async function resetChildProgress(id) {
    var c = await ctx(), refs = [];
    try { (await c.F.getDocs(sub(c, id, 'courses'))).docs.forEach(function (d) { refs.push(d.ref); }); } catch (e) { if (wrap(e).code !== 'permission-denied') throw wrap(e); }
    for (var name of ['skill_progress', 'daily_activity']) (await guard(c.F.getDocs(sub(c, id, name)))).docs.forEach(function (d) { refs.push(d.ref); });
    for (var i = 0; i < refs.length; i += 400) {
      var b = c.F.writeBatch(c.db);
      refs.slice(i, i + 400).forEach(function (r) { b.delete(r); });
      await guard(b.commit());
    }
    var cur = await getChild(id), at = Date.now();
    var settings = Object.assign({}, (cur && cur.settings) || {}, { progress_reset_at: at });
    await guard(c.F.updateDoc(kidDoc(c, id), { progress: { resetAt: at }, settings: settings }));
    var q = (read(QUEUE_KEY) || []).filter(function (x) { return x.childId !== id; }); write(QUEUE_KEY, q); // drop old progress still waiting to go out
    var all = read(SUMMARY_KEY) || {}; if (all[id]) { delete all[id]; write(SUMMARY_KEY, all); }
    return at;
  }
  async function getSkillProgress(childId) {
    var c = await ctx();
    return (await guard(c.F.getDocs(sub(c, childId, 'skill_progress')))).docs.map(function (d) { return d.data(); });
  }
  async function getDailyActivity(childId, sinceDay) {
    var c = await ctx(), col = sub(c, childId, 'daily_activity');
    var q = sinceDay ? c.F.query(col, c.F.where('day', '>=', sinceDay), c.F.orderBy('day')) : c.F.query(col, c.F.orderBy('day'));
    return (await guard(c.F.getDocs(q))).docs.map(function (d) { return d.data(); });
  }
  // Developer dashboard (/dev/): anonymous usage beats from shared/metrics.js since a day ('YYYY-MM-DD'). Only the
  // developer's Google account may read them (firebase/firestore.rules); anyone else gets a 403.
  async function getUsage(sinceDay, max) {
    var s = await load();
    if (!s.auth.currentUser) throw CloudError('Please sign in', 401, 'signed_out');
    // Firestore allows at most 10,000 per query, so read in pages of 10,000 (ordered by day, then document id).
    var col = s.F.collection(s.db, 'usage'), out = [], last = null, PAGE = 10000, cap = max || 200000;
    while (out.length < cap) {
      var parts = [col, s.F.where('day', '>=', sinceDay), s.F.orderBy('day'), s.F.orderBy(s.F.documentId())];
      if (last) parts.push(s.F.startAfter(last));
      parts.push(s.F.limit(PAGE));
      var page = (await guard(s.F.getDocs(s.F.query.apply(null, parts)))).docs;
      page.forEach(function (d) { out.push(d.data()); });
      if (page.length < PAGE) break;
      last = page[page.length - 1];
    }
    return out;
  }
  // Deletes every child and all progress, the parent's document, then the sign-in itself.
  // A parent who joined someone else's family only leaves it: the family's children stay for the other parent.
  // Google may ask the parent to pick their account again first (Firebase needs a recent sign-in to delete one).
  async function deleteMyAccount() {
    var c = await ctx();
    if (c.root !== c.uid) { await leaveFamily(); c = await ctx(); }
    else {
      var kids = await listChildren();
      for (var i = 0; i < kids.length; i++) await deleteChild(kids[i].id);
    }
    try { await deleteStudy(); } catch (e) { if (wrap(e).code === 'offline') throw wrap(e); } // rules from before learn/ deny it: nothing was saved
    await guard(c.F.deleteDoc(myDoc(c)));
    fam = null;
    var apple = usedApple(c.user);
    // Apple requires apps to revoke Sign in with Apple access when an account is deleted. That needs a fresh Apple
    // authorization code, so in the iPhone app an Apple account always confirms with Apple once before deleting.
    if (apple && isNative() && c.s.Au.revokeAccessToken) {
      var n = await nativeAppleCredential(c.s);
      await guard(c.s.Au.reauthenticateWithCredential(c.user, n.cred));
      if (n.code) { try { await c.s.Au.revokeAccessToken(c.s.auth, n.code); } catch (e) { /* deleting the account still goes ahead */ } }
    }
    try { await c.s.Au.deleteUser(c.s.auth.currentUser || c.user); } catch (e) {
      if (e && e.code === 'auth/requires-recent-login') {
        var u = c.s.auth.currentUser || c.user;
        if (apple) {
          if (isNative()) await guard(c.s.Au.reauthenticateWithCredential(u, (await nativeAppleCredential(c.s)).cred));
          else await guard(c.s.Au.reauthenticateWithPopup(u, appleProvider(c.s)));
        }
        else if (isNative()) await guard(c.s.Au.reauthenticateWithCredential(u, await nativeGoogleCredential(c.s)));
        else await guard(c.s.Au.reauthenticateWithPopup(u, provider(c.s)));
        await guard(c.s.Au.deleteUser(c.s.auth.currentUser));
      } else throw wrap(e);
    }
    write(SESSION_KEY, null); write(ACTIVE_CHILD_KEY, null); write(QUEUE_KEY, null); emit();
  }

  // ---------- Adult study (learn/) ----------
  // The signed-in adult's own course progress. It sits under learners/{uid}, outside the family, so a parent's
  // Security+ or GED study is never shown to the other parent or mixed into a child's data.
  async function userCtx() {
    var s = await load();
    var u = s.auth.currentUser;
    if (!u) { mirror(null); throw CloudError('Please sign in', 401, 'signed_out'); }
    return { s: s, F: s.F, db: s.db, uid: u.uid, user: u };
  }
  function courseDoc(c, id) { return c.F.doc(c.db, 'learners', c.uid, 'courses', String(id)); }
  async function getStudy(courseId) {
    var c = await userCtx();
    var d = await guard(c.F.getDoc(courseDoc(c, courseId)));
    if (!d.exists()) return null;
    try { return JSON.parse(d.data().state); } catch (e) { return null; }
  }
  async function saveStudy(courseId, state) {
    var c = await userCtx();
    await timeout(c.F.setDoc(courseDoc(c, courseId), { state: JSON.stringify(state), updated_at: new Date().toISOString() })).catch(function (e) { throw wrap(e); });
  }
  async function deleteStudy() {
    var c = await userCtx();
    var rows = (await guard(c.F.getDocs(c.F.collection(c.db, 'learners', c.uid, 'courses')))).docs;
    for (var i = 0; i < rows.length; i++) await guard(c.F.deleteDoc(rows[i].ref));
  }

  // ---------- School learners (school/) ----------
  // Each child in the family can have their own school progress. A parent sees every child's; a teen (13 or older) can
  // also sign in with their own Google account once a parent links it, and then reaches only their own progress.
  var SCHOOL_BANDS = ['g3-5', 'g6-8', 'g9-12'];
  function schoolAge(child) { return !!child && SCHOOL_BANDS.indexOf(child.age_band) >= 0; }
  function linkDoc(c, email) { return c.F.doc(c.db, 'student_links', String(email).trim().toLowerCase()); }
  // The link a parent made for this signed-in Google account, or null. Old rules deny the read: that means no link.
  async function myStudentLink() {
    var c = await userCtx(), d;
    if (!c.user.email) return null;
    try { d = await c.F.getDoc(linkDoc(c, c.user.email)); } catch (e) { var w = wrap(e); if (w.code === 'permission-denied') return null; throw w; }
    return d.exists() ? Object.assign({ email: d.id }, d.data()) : null;
  }
  async function linkStudent(childId, email) {
    var c = await ctx(), kid = await getChild(childId);
    email = String(email || '').trim().toLowerCase();
    if (!kid) throw CloudError('That was not found. It may have been deleted.', 404, 'not-found');
    if (!/^[^@\s\/]+@[^@\s\/]+\.[^@\s\/]+$/.test(email)) throw CloudError('Please enter a valid email address.', 400, 'bad_email');
    var fd = await guard(c.F.getDoc(parentDoc(c))), emails = (fd.exists() && fd.data().member_emails) || {};
    if (email === c.email || Object.keys(emails).some(function (k) { return emails[k] === email; })) throw CloudError('That is a parent\'s email. Use the learner\'s own Google account.', 400, 'self');
    var had = null; try { had = await c.F.getDoc(linkDoc(c, email)); } catch (e) { /* not readable: new, or another family's; the write below decides */ }
    if (had && had.exists() && had.data().child !== String(childId)) throw CloudError('That sign-in already belongs to another child in your family. Remove it there first.', 400, 'taken');
    var settings = Object.assign({}, kid.settings || {}), old = settings.student_email;
    try { await c.F.setDoc(linkDoc(c, email), { family: c.root, child: String(childId), name: kid.display_name || '', grade: settings.school_grade || '', from: c.email, created_at: new Date().toISOString() }); }
    catch (e) { var w = wrap(e); if (w.status === 403) throw CloudError('That sign-in could not be added. Either another family already uses that email, or the newest security rules are not published yet.', 403, 'link_refused'); throw w; }
    if (old && old !== email) await c.F.deleteDoc(linkDoc(c, old)).catch(function () {});
    settings.student_email = email;
    await guard(c.F.updateDoc(kidDoc(c, childId), { settings: settings }));
    return email;
  }
  async function unlinkStudent(childId) {
    var c = await ctx(), kid = await getChild(childId), settings = Object.assign({}, (kid && kid.settings) || {});
    if (!settings.student_email) return;
    // A link that is already gone is denied by the rules, which is fine; only being offline stops the change.
    try { await c.F.deleteDoc(linkDoc(c, settings.student_email)); } catch (e) { if (wrap(e).code === 'offline') throw wrap(e); }
    delete settings.student_email;
    await guard(c.F.updateDoc(kidDoc(c, childId), { settings: settings }));
  }
  // who: { family, child } for a teen's own sign-in; a parent passes only { child }.
  async function courseRef(who, courseId) {
    var c = who.family ? await userCtx() : await ctx();
    return { c: c, ref: c.F.doc(c.db, 'parents', who.family || c.root, 'children', String(who.child), 'courses', String(courseId)) };
  }
  async function getCourse(who, courseId) {
    var r = await courseRef(who, courseId), d = await guard(r.c.F.getDoc(r.ref));
    if (!d.exists()) return null;
    try { return JSON.parse(d.data().state); } catch (e) { return null; }
  }
  async function saveCourse(who, courseId, state) {
    var r = await courseRef(who, courseId);
    await timeout(r.c.F.setDoc(r.ref, { state: JSON.stringify(state), updated_at: new Date().toISOString() })).catch(function (e) { throw wrap(e); });
  }

  // ---------- Feedback tickets (shared/feedback.js sends them; desk/ is the developer's ticket desk) ----------
  //   tickets/{ref}  { ref, type, summary, details, app, page, contact, reporter_uid, context, status, priority, created_at, ... }
  // Anyone may file a ticket, signed in or not (rules check its shape). Only the ticket desk's admins can read or change them.
  async function submitTicket(t) {
    var s = await load();
    var u = s.auth.currentUser;
    var data = Object.assign({}, t, { reporter_uid: u ? u.uid : null });
    await timeout(s.F.setDoc(s.F.doc(s.db, 'tickets', String(t.ref)), data)).catch(function (e) { throw wrap(e); });
    return data;
  }
  async function listTickets() {
    var c = await userCtx();
    var q = c.F.query(c.F.collection(c.db, 'tickets'), c.F.orderBy('created_at', 'desc'));
    return (await guard(c.F.getDocs(q))).docs.map(row);
  }
  async function updateTicket(ref, changes) {
    var c = await userCtx();
    await timeout(c.F.updateDoc(c.F.doc(c.db, 'tickets', String(ref)), changes)).catch(function (e) { throw wrap(e); });
  }

  // ---------- Progress sync (kid app -> cloud) ----------
  // payload: { skills: { skillId: {attempts, correct, mastery, level} },
  //            day: { date:'YYYY-MM-DD', minutes, stars, sessions, skills: { skillId: {attempts, correct} } },
  //            progress: { ...full app state for this child, optional } }
  // Values are running totals (not deltas), so re-sending is always safe. Queued when offline.
  // childId 'device' means the child is not linked to an account yet: kept on this device only.
  async function pushProgress(childId, payload) {
    recordLocal(childId, payload);
    if (!enabled() || !childId || childId === 'device') return { sent: 0, pending: 0, local: true };
    var q = (read(QUEUE_KEY) || []).filter(function (x) { return x.childId !== childId; });
    q.push({ childId: childId, payload: payload, at: Date.now() });
    write(QUEUE_KEY, q);
    return flush();
  }
  function timeout(p) {
    return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(CloudError('offline', 0, 'offline')); }, WRITE_TIMEOUT_MS); })]);
  }
  async function sendOne(item) {
    if (navigator.onLine === false) throw CloudError('offline', 0, 'offline');
    var c = await ctx(), id = item.childId, p = item.payload || {}, F = c.F;
    var b = F.writeBatch(c.db), now = new Date().toISOString();
    Object.keys(p.skills || {}).forEach(function (sid) {
      var s = p.skills[sid];
      b.set(F.doc(sub(c, id, 'skill_progress'), sid), { child_id: id, skill_id: sid, attempts: s.attempts | 0, correct: s.correct | 0,
        mastery: Math.max(0, Math.min(1, +s.mastery || 0)), level: s.level | 0 || 1, updated_at: now });
    });
    if (p.day && p.day.date) {
      b.set(F.doc(sub(c, id, 'daily_activity'), p.day.date), { child_id: id, day: p.day.date, minutes: p.day.minutes | 0,
        stars: p.day.stars | 0, sessions: p.day.sessions | 0, skills: p.day.skills || {} });
    }
    if (p.progress) b.update(kidDoc(c, id), { progress: p.progress });
    await timeout(b.commit()).catch(function (e) { throw wrap(e); });
  }
  // Keeps the latest summary on this device too, so the parent site can show progress with no cloud at all
  // ("This device" mode). Stored under localStorage lgProgressSummary: { childId: { skills, days: { 'YYYY-MM-DD': day }, at } }.
  function recordLocal(childId, p) {
    p = p || {};
    var all = read(SUMMARY_KEY) || {};
    var cur = all[childId] || { skills: {}, days: {} };
    if (p.skills) cur.skills = Object.assign({}, cur.skills, p.skills);
    if (p.day && p.day.date) {
      cur.days[p.day.date] = { day: p.day.date, minutes: p.day.minutes | 0, stars: p.day.stars | 0, sessions: p.day.sessions | 0, skills: p.day.skills || {} };
      var keys = Object.keys(cur.days).sort();
      while (keys.length > 120) delete cur.days[keys.shift()];
    }
    cur.at = Date.now();
    all[childId] = cur;
    try { write(SUMMARY_KEY, all); } catch (e) { /* storage full: cloud copy still goes out */ }
  }
  function localSummary(childId) { var all = read(SUMMARY_KEY) || {}; return childId ? all[childId] || null : all; }
  var flushing = null;
  function flush() {
    if (flushing) return flushing;
    flushing = (async function () {
      if (!enabled() || !session()) return { sent: 0, pending: (read(QUEUE_KEY) || []).length };
      var q = read(QUEUE_KEY) || [], sent = 0;
      while (q.length) {
        try { await sendOne(q[0]); } catch (e) {
          if (e.code === 'offline' || e.status === 0 || e.status >= 500 || e.status === 401 || e.status === 429) break;
          console.warn('LGCloud: dropped a progress update the server refused', e.message);
        }
        q.shift(); sent++; write(QUEUE_KEY, q);
      }
      return { sent: sent, pending: q.length };
    })().finally(function () { flushing = null; });
    return flushing;
  }
  window.addEventListener('online', function () { flush(); });

  // ---------- Active child on this device ----------
  function activeChild() { return read(ACTIVE_CHILD_KEY); }
  function setActiveChild(child) { write(ACTIVE_CHILD_KEY, child ? { id: child.id, display_name: child.display_name, avatar: child.avatar, theme: child.theme, age_band: child.age_band, settings: child.settings || {} } : null); emit(); }

  var listeners = [];
  function onChange(fn) { listeners.push(fn); }
  function emit() { listeners.forEach(function (fn) { try { fn(); } catch (e) {} }); }

  // Developer-only shortcuts: any element with data-dev-only stays hidden unless the signed-in account's uid is in
  // LG_CONFIG.developerUids. This only hides a link; firestore.rules isDeveloper() is what guards the data.
  function isDeveloper() {
    var s = session(), id = s && s.user && s.user.id, list = cfg().developerUids || [];
    return !!id && list.indexOf(id) >= 0;
  }
  function showDevLinks() {
    var on = isDeveloper();
    document.querySelectorAll('[data-dev-only]').forEach(function (el) { el.hidden = !on; });
  }
  onChange(showDevLinks);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showDevLinks); else showDevLinks();

  window.LGCloud = {
    provider: 'firebase', sdkVersion: SDK_VERSION,
    enabled: enabled, ready: ready, session: session, currentUser: currentUser, onChange: onChange, isDeveloper: isDeveloper, showDevLinks: showDevLinks,
    confirmParent: confirmParent, signInWithGoogle: signInWithGoogle, signInWithApple: signInWithApple, appleAvailable: appleAvailable, signOut: signOut, getAccountPrefs: getAccountPrefs, saveAccountPrefs: saveAccountPrefs,
    getFamily: getFamily, inviteParent: inviteParent, removeParent: removeParent, leaveFamily: leaveFamily,
    listChildren: listChildren, getChild: getChild, saveChild: saveChild, deleteChild: deleteChild, resetChildProgress: resetChildProgress,
    getSkillProgress: getSkillProgress, getDailyActivity: getDailyActivity, deleteMyAccount: deleteMyAccount,
    getUsage: getUsage, getStudy: getStudy, saveStudy: saveStudy, deleteStudy: deleteStudy,
    schoolAge: schoolAge, myStudentLink: myStudentLink, linkStudent: linkStudent, unlinkStudent: unlinkStudent, getCourse: getCourse, saveCourse: saveCourse,
    submitTicket: submitTicket, listTickets: listTickets, updateTicket: updateTicket,
    pushProgress: pushProgress, flush: flush, localSummary: localSummary, pendingCount: function () { return (read(QUEUE_KEY) || []).length; },
    activeChild: activeChild, setActiveChild: setActiveChild
  };
  // A parent who signed in before: reconnect in the background so queued progress goes out.
  if (enabled() && read(SESSION_KEY)) load().catch(function () {});
})();
