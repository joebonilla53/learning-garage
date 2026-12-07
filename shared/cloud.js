// LGCloud: tiny zero-dependency client for the Learning Garage backend (Supabase Auth + PostgREST over fetch).
// Shared by the kid app (/) and the parent site (/parents/). Classic script: exposes window.LGCloud.
// Contract agreed between the app and parent-site work (see docs/PARENT-SITE-PLAN.md, section "Shared data model").
(function () {
  'use strict';
  var SESSION_KEY = 'lgCloudSession';
  var QUEUE_KEY = 'lgCloudQueue';
  var ACTIVE_CHILD_KEY = 'lgActiveChild';
  var SUMMARY_KEY = 'lgProgressSummary';
  var cfg = function () { return window.LG_CONFIG || {}; };
  var base = function () { return String(cfg().supabaseUrl || '').replace(/\/+$/, ''); };
  var key = function () { return cfg().supabaseAnonKey || ''; };

  function enabled() { return !!(base() && key()); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }

  function CloudError(message, status, code) { var e = new Error(message); e.status = status || 0; e.code = code || ''; return e; }

  async function http(path, opts) {
    opts = opts || {};
    if (!enabled()) throw CloudError('Cloud sync is not set up yet', 0, 'not_configured');
    var headers = Object.assign({ apikey: key(), 'Content-Type': 'application/json' }, opts.headers || {});
    if (opts.auth !== false) {
      var s = await validSession();
      if (!s) throw CloudError('Please sign in', 401, 'signed_out');
      headers.Authorization = 'Bearer ' + s.access_token;
    }
    var res;
    try {
      res = await fetch(base() + path, { method: opts.method || 'GET', headers: headers, body: opts.body == null ? undefined : JSON.stringify(opts.body) });
    } catch (e) { throw CloudError('No connection. Changes are saved and will sync later.', 0, 'offline'); }
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var msg = (data && (data.error_description || data.msg || data.message || data.error)) || ('Request failed (' + res.status + ')');
      throw CloudError(friendly(msg), res.status, (data && (data.error_code || data.code)) || '');
    }
    return data;
  }

  function friendly(msg) {
    var m = String(msg);
    if (/invalid login credentials/i.test(m)) return 'That email and password do not match.';
    if (/email not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox for the link.';
    if (/already registered|already exists/i.test(m)) return 'An account with that email already exists. Try signing in.';
    if (/password should be at least/i.test(m)) return 'Use a password of at least 8 characters.';
    if (/rate limit/i.test(m)) return 'Too many tries. Please wait a minute and try again.';
    return m;
  }

  // ---------- Auth ----------
  function saveSession(d) {
    if (!d || !d.access_token) return null;
    var s = { access_token: d.access_token, refresh_token: d.refresh_token,
      expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
      user: d.user ? { id: d.user.id, email: d.user.email } : null };
    write(SESSION_KEY, s);
    emit();
    return s;
  }
  function session() { return read(SESSION_KEY); }
  var refreshing = null;
  async function validSession() {
    var s = session();
    if (!s) return null;
    if (s.expires_at - 60 > Date.now() / 1000) return s;
    if (!refreshing) {
      refreshing = http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: s.refresh_token } })
        .then(saveSession)
        .catch(function (e) { if (e.status === 400 || e.status === 401) { write(SESSION_KEY, null); emit(); return null; } return s; })
        .finally(function () { refreshing = null; });
    }
    return refreshing;
  }
  function redirectTo() { return location.origin + location.pathname.replace(/[^/]*$/, ''); }
  async function signUp(email, password) {
    var d = await http('/auth/v1/signup?redirect_to=' + encodeURIComponent(redirectTo()), { method: 'POST', auth: false, body: { email: email, password: password } });
    var s = saveSession(d);
    return { session: s, needsConfirmation: !s };
  }
  async function signIn(email, password) {
    return saveSession(await http('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: email, password: password } }));
  }
  async function signOut() {
    try { if (session()) await http('/auth/v1/logout', { method: 'POST' }); } catch (e) { /* signing out locally is what matters */ }
    write(SESSION_KEY, null); write(ACTIVE_CHILD_KEY, null); emit();
  }
  async function sendPasswordReset(email) {
    await http('/auth/v1/recover?redirect_to=' + encodeURIComponent(redirectTo()), { method: 'POST', auth: false, body: { email: email } });
  }
  async function updatePassword(password) {
    await http('/auth/v1/user', { method: 'PUT', body: { password: password } });
  }
  // Handles the links Supabase emails (confirm sign-up, reset password): #access_token=...&refresh_token=...&type=...
  function consumeAuthRedirect() {
    if (!/access_token=/.test(location.hash)) return null;
    var p = new URLSearchParams(location.hash.slice(1));
    saveSession({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'),
      expires_in: +p.get('expires_in') || 3600, user: null });
    history.replaceState(null, '', location.pathname + location.search);
    return p.get('type') || 'signin';
  }
  // Family-wide preferences (for example the edition) live in the account's own metadata, so the database schema
  // stays the same for every edition.
  async function getAccountPrefs() { var u = await http('/auth/v1/user'); return (u && u.user_metadata) || {}; }
  async function saveAccountPrefs(prefs) { await http('/auth/v1/user', { method: 'PUT', body: { data: prefs } }); }
  async function currentUser() {
    var s = session();
    if (!s) return null;
    if (s.user && s.user.email) return s.user;
    var u = await http('/auth/v1/user');
    s = session(); s.user = { id: u.id, email: u.email }; write(SESSION_KEY, s);
    return s.user;
  }

  // ---------- Children ----------
  var CHILD_FIELDS = ['display_name', 'avatar', 'theme', 'age_band', 'settings', 'progress'];
  function pick(o) { var r = {}; CHILD_FIELDS.forEach(function (f) { if (o[f] !== undefined) r[f] = o[f]; }); return r; }
  function listChildren() { return http('/rest/v1/children?select=*&order=created_at.asc'); }
  async function getChild(id) { var r = await http('/rest/v1/children?select=*&id=eq.' + encodeURIComponent(id)); return r && r[0] || null; }
  async function saveChild(child) {
    var pref = { Prefer: 'return=representation' };
    if (child.id) return (await http('/rest/v1/children?id=eq.' + encodeURIComponent(child.id), { method: 'PATCH', headers: pref, body: pick(child) }))[0];
    return (await http('/rest/v1/children', { method: 'POST', headers: pref, body: pick(child) }))[0];
  }
  function deleteChild(id) { return http('/rest/v1/children?id=eq.' + encodeURIComponent(id), { method: 'DELETE' }); }
  function getSkillProgress(childId) { return http('/rest/v1/skill_progress?select=*&child_id=eq.' + encodeURIComponent(childId)); }
  function getDailyActivity(childId, sinceDay) {
    return http('/rest/v1/daily_activity?select=*&order=day.asc&child_id=eq.' + encodeURIComponent(childId) + (sinceDay ? '&day=gte.' + sinceDay : ''));
  }
  function deleteMyAccount() { return http('/rest/v1/rpc/lg_delete_my_account', { method: 'POST', body: {} }).then(function () { write(SESSION_KEY, null); write(ACTIVE_CHILD_KEY, null); emit(); }); }

  // ---------- Progress sync (kid app -> cloud) ----------
  // payload: { skills: { skillId: {attempts, correct, mastery, level} },
  //            day: { date:'YYYY-MM-DD', minutes, stars, sessions, skills: { skillId: {attempts, correct} } },
  //            progress: { ...full app state for this child, optional } }
  // Values are running totals (not deltas), so re-sending is always safe. Queued when offline.
  async function pushProgress(childId, payload) {
    recordLocal(childId, payload);
    if (!enabled()) return { sent: 0, pending: 0, local: true };
    var q = (read(QUEUE_KEY) || []).filter(function (x) { return x.childId !== childId; });
    q.push({ childId: childId, payload: payload, at: Date.now() });
    write(QUEUE_KEY, q);
    return flush();
  }
  async function sendOne(item) {
    var id = item.childId, p = item.payload || {};
    var up = { Prefer: 'resolution=merge-duplicates,return=minimal' };
    var rows = Object.keys(p.skills || {}).map(function (sid) {
      var s = p.skills[sid];
      return { child_id: id, skill_id: sid, attempts: s.attempts | 0, correct: s.correct | 0,
        mastery: Math.max(0, Math.min(1, +s.mastery || 0)), level: s.level | 0 || 1, updated_at: new Date().toISOString() };
    });
    if (rows.length) await http('/rest/v1/skill_progress?on_conflict=child_id,skill_id', { method: 'POST', headers: up, body: rows });
    if (p.day && p.day.date) {
      await http('/rest/v1/daily_activity?on_conflict=child_id,day', { method: 'POST', headers: up,
        body: [{ child_id: id, day: p.day.date, minutes: p.day.minutes | 0, stars: p.day.stars | 0, sessions: p.day.sessions | 0, skills: p.day.skills || {} }] });
    }
    if (p.progress) await http('/rest/v1/children?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: { progress: p.progress } });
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
          if (e.code === 'offline' || e.status === 0 || e.status >= 500 || e.status === 401) break;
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

  window.LGCloud = {
    enabled: enabled, session: session, currentUser: currentUser, onChange: onChange,
    signUp: signUp, signIn: signIn, signOut: signOut, sendPasswordReset: sendPasswordReset,
    updatePassword: updatePassword, consumeAuthRedirect: consumeAuthRedirect, getAccountPrefs: getAccountPrefs, saveAccountPrefs: saveAccountPrefs,
    listChildren: listChildren, getChild: getChild, saveChild: saveChild, deleteChild: deleteChild,
    getSkillProgress: getSkillProgress, getDailyActivity: getDailyActivity, deleteMyAccount: deleteMyAccount,
    pushProgress: pushProgress, flush: flush, localSummary: localSummary, pendingCount: function () { return (read(QUEUE_KEY) || []).length; },
    activeChild: activeChild, setActiveChild: setActiveChild
  };
})();
