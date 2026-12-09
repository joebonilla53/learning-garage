// LGMetrics: anonymous, first-party usage counts for the developer dashboard (/dev/). Classic script: window.LGMetrics.
// Used by the kids' app (/), the parent site (/parents/) and adult study (/learn/). docs/METRICS.md explains it all.
//
// Privacy by design (the kids' app is used by young children, COPPA):
//   - No names, emails, account ids, child data, answers, IP-based location, cookies or advertising ids are sent.
//   - Each browser/app copy gets a random "install" number made here (not a device id); it only lets the dashboard count
//     users, sessions and returning users. Used only to run and improve the app (COPPA "support for internal operations").
//   - Nothing goes to a third party: data goes straight to this app's own Firestore (collection usage/), which only the
//     developer can read (firebase/firestore.rules). No SDK is downloaded for it.
//   - Off when a parent turns it off (Account on the parent site), with Global Privacy Control / Do Not Track, on
//     localhost, and when shared/config.js has no Firebase config or sets metrics: false.
//
// Each "beat" sent is one small document: { v, i, s, n, area, plat, dev, day, first, secs, ref, acct, theme, ed, ev, at }
//   secs = seconds of real use since the last beat (tab visible and touched in the last 5 minutes)
//   ev   = counts of events since the last beat, e.g. { 'view:/c/secplus': 1, 'play:drive': 1, 'skill:letters': 3 }
(function () {
  'use strict';
  var INSTALL_KEY = 'lgMetricsInstall', SESSION_KEY = 'lgMetricsSession', QUEUE_KEY = 'lgMetricsQueue', OFF_KEY = 'lgMetricsOff', REF_KEY = 'lgMetricsRef';
  var SESSION_GAP = 30 * 60 * 1000, IDLE = 5 * 60 * 1000, TICK = 15 * 1000, SEND_EVERY = 60 * 1000, MAX_QUEUE = 300, MAX_EV = 40;
  var cfg = function () { return window.LG_CONFIG || {}; };
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }
  function rid(n) { var a = new Uint8Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return Array.prototype.map.call(a, function (b) { return (b % 36).toString(36); }).join(''); }
  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function cap() { return window.Capacitor; }
  function isNative() { var C = cap(); return !!(C && C.isNativePlatform && C.isNativePlatform()); }
  // Event names and values: lowercase letters, digits and : / . _ - only, so nothing free-form (like a typed name) gets in.
  function clean(s, max) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9:\/._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max || 60); }

  function area() {
    var p = location.pathname;
    if (/\/parents\//.test(p)) return 'parents';
    if (/\/learn\//.test(p)) return 'learn';
    if (/\/dev\//.test(p)) return 'dev';
    return 'kids';
  }
  function plat() {
    if (isNative()) return cap().getPlatform();
    try { if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) return 'pwa'; } catch (e) {}
    return 'web';
  }
  function devClass() { var m = Math.min(screen.width || 0, screen.height || 0); return m && m < 600 ? 'phone' : m && m < 1000 ? 'tablet' : 'desktop'; }

  function blockedReason() {
    var f = cfg().firebase || {};
    if (!(f.apiKey && f.projectId)) return 'not_configured';
    if (cfg().metrics === false) return 'config_off';
    if (read(OFF_KEY)) return 'opted_out';
    if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1') return 'browser_privacy_signal';
    if (!isNative() && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !cfg().metricsOnLocalhost) return 'localhost';
    if (area() === 'dev') return 'developer_page';
    return '';
  }
  function on() { return !blockedReason(); }
  function endpoint() {
    var f = cfg().firebase || {};
    return cfg().metricsUrl || ('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(f.projectId) + '/databases/(default)/documents:commit?key=' + encodeURIComponent(f.apiKey));
  }

  // ---------- Install, session, first-touch source ----------
  function install() {
    var x = read(INSTALL_KEY);
    if (!x || !x.id) { x = { id: rid(16), first: today() }; write(INSTALL_KEY, x); }
    return x;
  }
  function session() {
    var s = read(SESSION_KEY), now = Date.now();
    if (!s || !s.id || now - (s.last || 0) > SESSION_GAP) s = { id: rid(12), n: 0, last: now, fresh: true };
    return s;
  }
  // ?ref=... or utm_source=... on any page (share links add it); else the other website a first visit came from.
  function captureRef() {
    var p; try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var src = clean(p.get('ref') || p.get('utm_source') || '', 40), saved = read(REF_KEY);
    if (src) { count('ref:' + src); if (!saved) write(REF_KEY, src); return; }
    if (!saved && !read(INSTALL_KEY) && document.referrer) {
      try { var h = new URL(document.referrer).hostname; if (h && h !== location.hostname) write(REF_KEY, clean('site:' + h.replace(/^www\./, ''), 40)); } catch (e) {}
    }
  }

  // ---------- Counting ----------
  var ev = {}, secs = 0, lastTick = Date.now(), lastInput = Date.now(), ctx = {}, timer = null, lastSend = Date.now();
  function count(name, n) {
    name = clean(name, 60); if (!name) return;
    if (!(name in ev) && Object.keys(ev).length >= MAX_EV) return;
    ev[name] = (ev[name] || 0) + (n || 1);
  }
  function active() { return document.visibilityState !== 'hidden' && Date.now() - lastInput < IDLE; }
  function tick() {
    var now = Date.now(), gap = now - lastTick;
    if (active() && gap > 0) secs += Math.min(gap, TICK * 2) / 1000;
    lastTick = now;
  }
  function input() { tick(); lastInput = Date.now(); }

  // ---------- Sending ----------
  function beat() {
    tick();
    var whole = Math.floor(secs);
    if (!whole && !Object.keys(ev).length) return null;
    var inst = install(), s = session();
    if (s.fresh) { count('session'); delete s.fresh; }
    s.n++; s.last = Date.now(); write(SESSION_KEY, s);
    var acct = false;
    try { acct = !!(window.LGCloud && LGCloud.session && LGCloud.session()); } catch (e) {}
    var b = { v: 1, i: inst.id, s: s.id, n: s.n, area: area(), plat: plat(), dev: devClass(), day: today(), first: inst.first,
      secs: Math.min(whole, 3600), ref: read(REF_KEY) || '', acct: acct, theme: clean(ctx.theme || '', 24), ed: clean(ctx.ed || '', 24), ev: ev };
    secs -= whole; ev = {};
    return b;
  }
  function fields(o) {
    var f = {};
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (typeof v === 'boolean') f[k] = { booleanValue: v };
      else if (typeof v === 'number') f[k] = { integerValue: String(Math.round(v)) };
      else if (v && typeof v === 'object') f[k] = { mapValue: { fields: fields(v) } };
      else f[k] = { stringValue: String(v) };
    });
    return f;
  }
  function body(beats) {
    var f = cfg().firebase || {}, root = 'projects/' + f.projectId + '/databases/(default)/documents/usage/';
    return JSON.stringify({ writes: beats.map(function (b) {
      return { update: { name: root + b.s + '-' + b.n + '-' + b.i.slice(0, 4), fields: fields(b) }, currentDocument: { exists: false },
        updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] };
    }) });
  }
  var sending = false;
  function send(leaving) {
    if (!on()) { ev = {}; secs = 0; return Promise.resolve(false); }
    var b = beat(), q = read(QUEUE_KEY) || [];
    if (b) q.push(b);
    while (q.length > MAX_QUEUE) q.shift();
    write(QUEUE_KEY, q);
    lastSend = Date.now();
    if (!q.length || sending || (navigator.onLine === false)) return Promise.resolve(false);
    var batch = q.slice(0, 100);
    sending = true;
    return fetch(endpoint(), { method: 'POST', keepalive: !!leaving, headers: { 'content-type': 'application/json' }, body: body(batch) })
      .then(function (r) {
        // Sent, or refused for good (bad data, old rules): drop those so a bad beat can't block the queue forever.
        if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) {
          var left = (read(QUEUE_KEY) || []).filter(function (x) { return !batch.some(function (y) { return y.s === x.s && y.n === x.n && y.i === x.i; }); });
          write(QUEUE_KEY, left);
          return r.ok;
        }
        return false;
      }, function () { return false; })
      .then(function (ok) { sending = false; return ok; });
  }
  function loop() { tick(); if (Date.now() - lastSend >= SEND_EVERY) send(false); }

  function start() {
    if (timer || !on()) return;
    captureRef(); install();
    count('view:' + path());
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (t) { window.addEventListener(t, input, { passive: true, capture: true }); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { tick(); send(true); } else { lastTick = Date.now(); lastInput = Date.now(); }
    });
    window.addEventListener('pagehide', function () { send(true); });
    window.addEventListener('online', function () { send(false); });
    window.addEventListener('hashchange', function () { count('view:' + path()); });
    timer = setInterval(loop, TICK);
  }
  // The page and the first part of its #/route, with ids left out: /c/secplus, /child, /family.
  function path() {
    var h = (location.hash || '').replace(/^#\/?/, '').split(/[/?]/).filter(Boolean);
    var keep = h.slice(0, h[0] === 'c' ? 2 : 1).filter(function (x) { return x.length <= 20 && !/\d{3,}|[A-Z].*[A-Z].*\d|^[A-Za-z0-9]{16,}$/.test(x); });
    return area() + (keep.length ? '/' + keep.join('/') : '');
  }

  window.LGMetrics = {
    // Counts one thing that happened, e.g. track('play:drive'), track('skill:letters'), track('share:copy').
    track: function (name, n) { if (on()) { start(); count(name, n); } },
    // Sets what the current screen is about, kept on each beat (kids' theme, edition). Never a name.
    context: function (o) { Object.keys(o || {}).forEach(function (k) { if (k === 'theme' || k === 'ed') ctx[k] = o[k]; }); },
    screen: function (id) { if (on()) count('screen:' + area() + '/' + id); },
    enabled: on, why: blockedReason,
    optOut: function (off) { if (off) { write(OFF_KEY, 1); write(QUEUE_KEY, null); ev = {}; secs = 0; } else write(OFF_KEY, null); },
    optedOut: function () { return !!read(OFF_KEY); },
    flush: function () { return send(false); },
    _beat: beat
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
