// Learning Garage for Parents: screens and routing. Depends on shared/cloud.js, shared/skills.js and parents/data.js.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var main = $('#main');
  var MODE_KEY = 'lgpMode';
  var store = null;
  var editing = null; // unsaved settings copy for the open child

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nameOf(c) { return c.display_name || 'Your child'; }
  function possessive(c) { return c.display_name ? c.display_name + '’s' : 'Your child’s'; }
  function theme(id) { return LGP.THEMES.filter(function (t) { return t.id === id; })[0] || LGP.THEMES[0]; }
  function pct(x) { return Math.round((x || 0) * 100) + '%'; }
  function fmtDay(d, opts) { return new Date(d + 'T12:00:00').toLocaleDateString(undefined, opts || { weekday: 'short', month: 'short', day: 'numeric' }); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2600); }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function setTitle(t) { document.title = t + ' · ' + LGEdition.current().brand + ' for Parents'; }
  var E = LGEdition;
  E.apply('parents');
  // Edition chooser shown once on first setup (and always on Account). Picking re-renders the current screen.
  function editionCard(first) {
    return '<section class="card" id="edcard"><h2>' + (first ? 'Choose your edition' : 'Edition') + '</h2><p class="muted small">' +
      (first ? 'Pick the look your family prefers. You can change it any time in Account. ' : '') +
      'Every edition has the same lessons, progress and reports; only the colors and a few words change.</p>' + E.pickerHtml() +
      (!first && E.current().verse ? '<label class="check"><input type="checkbox" id="verseOn"' + (E.verseOn() ? ' checked' : '') + '> Show a daily verse on the family page</label>' : '') +
      (!first && !E.current().bibleStories ? '<label class="check"><input type="checkbox" id="bibleOn"' + (E.bibleOptIn() ? ' checked' : '') + '> Offer the Bible-story themes and Story time in the kids’ app (Noah’s Ark, David and his sheep, Creation, Jonah)</label>' : '') + '</section>';
  }
  function wireEdition() {
    $$('button[data-edition]').forEach(function (b) { b.onclick = function () { E.set(b.dataset.edition); toast(E.current().label + ' edition'); render(); }; });
    var v = $('#verseOn'); if (v) v.onchange = function () { E.setVerse(v.checked); };
    var bo = $('#bibleOn'); if (bo) bo.onchange = function () { E.setBibleStories(bo.checked); toast(bo.checked ? 'Bible-story themes on' : 'Bible-story themes off'); };
  }

  // ---------- Mode ----------
  function pickMode() {
    var chosen = sessionStorage.getItem(MODE_KEY);
    if (chosen === 'demo') return 'demo';
    if (LGCloud.enabled() && LGCloud.session()) return 'cloud';
    if (chosen === 'device') return 'device';
    return null;
  }
  function setMode(m) {
    if (m) sessionStorage.setItem(MODE_KEY, m); else sessionStorage.removeItem(MODE_KEY);
    store = m ? LGP.makeStore(m) : null;
    banner();
  }
  function banner() {
    var b = $('#banner'), m = store && store.mode;
    navState();
    if (m === 'demo') { b.hidden = false; b.innerHTML = 'You are looking at a demo with sample children. Nothing is saved. <a href="#/exit">Leave the demo</a>'; }
    else if (m === 'device') { b.hidden = false; b.innerHTML = 'Showing progress saved on this device only. ' + (LGCloud.enabled() ? '<a href="#/signin">Sign in with Google</a> to sync across devices and add more children.' : 'Parent accounts and sync turn on once the family account service is set up.'); }
    else b.hidden = true;
  }

  // ---------- Main menu (always shown; on phones it folds behind a Menu button) ----------
  function navState() {
    var m = store && store.mode;
    $$('#topnav [data-when]').forEach(function (a) {
      a.hidden = a.dataset.when === 'mode' ? !m : !(LGCloud.enabled() && m !== 'cloud');
    });
    $('#topnav [data-nav="home"]').setAttribute('href', m ? '#/family' : '#/');
  }
  function setMenu(open) { document.body.classList.toggle('menu-open', open); $('#menuBtn').setAttribute('aria-expanded', open ? 'true' : 'false'); }
  $('#menuBtn').onclick = function () { setMenu(!document.body.classList.contains('menu-open')); };
  $('#topnav').addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // ---------- Modals ----------
  function modal(html, onOpen) {
    var bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mtitle">' + html + '</div>';
    document.body.appendChild(bg);
    var prev = document.activeElement;
    var close = function () { bg.remove(); if (prev && prev.focus) prev.focus(); };
    bg.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    var f = $('input, button', bg); if (f) f.focus();
    if (onOpen) onOpen(bg, close);
    return close;
  }
  function confirmBox(title, text, okLabel, onOk) {
    modal('<h2 id="mtitle">' + esc(title) + '</h2><p>' + esc(text) + '</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-x>Cancel</button><button class="btn danger" data-ok>' + esc(okLabel) + '</button></div>',
      function (bg, close) { $('[data-x]', bg).onclick = close; $('[data-ok]', bg).onclick = function () { close(); onOk(); }; });
  }
  // With a parent PIN set on this device, the dashboard stays closed until it is entered (shared/gate.js).
  function lockedPage() {
    paint('<div class="card empty" id="locked"><h1>The family dashboard is locked</h1><p>Enter the parent PIN for this device to see reports and settings.</p><button class="btn primary" id="unlock">Enter PIN</button></div>', 'Locked');
    $('#unlock').onclick = function () { LGGate.ask(render); };
  }
  function pinCard() {
    var on = LGGate.hasPin();
    return '<section class="card" id="pincard"><h2>Parent PIN on this device</h2><p class="muted small">' + (on ? 'On. This dashboard and the Grown-ups area of the kids’ app ask for it after 10 minutes, or when the kids’ home screen opens.' : 'Not set. Anyone using this device can open this dashboard. Set a PIN if a child uses it too.') + ' Each device has its own PIN.</p><button class="btn ' + (on ? 'ghost' : 'primary') + '" id="pinset">' + (on ? 'Change PIN' : 'Set a PIN') + '</button></section>';
  }
  ['click', 'keydown'].forEach(function (t) { document.addEventListener(t, function () { LGGate.touch(); }); });

  // ---------- Router ----------
  async function render() {
    var parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    var r = parts[0];
    if (r === 'exit') { setMode(null); return go('#/'); }
    if (!store) { var m = pickMode(); if (m) setMode(m); }
    var cur = (r === '' || r === 'welcome' || (store && (r === 'family' || r === 'child' || r === 'report'))) ? 'home' : r === 'add' ? 'children' : r;
    $$('.topnav a').forEach(function (a) { if (a.dataset.nav === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    navState();
    if (store && store.mode !== 'demo' && r !== 'privacy' && LGGate.hasPin() && !LGGate.unlocked()) return lockedPage();
    var open = { '': 1, welcome: 1, signin: 1, signup: 1, forgot: 1, reset: 1, privacy: 1 };
    if (!store && !open[r]) r = '';
    if (store && (r === '' || r === 'welcome' || (r === 'signin' && store.mode === 'cloud'))) r = 'family';
    try {
      if (r === '' || r === 'welcome') return await welcome();
      if (r === 'signin') return await signIn();
      if (r === 'signup' || r === 'forgot' || r === 'reset') return await go('#/signin'); // old email links
      if (r === 'privacy') return await privacy();
      if (r === 'family') return await family();
      if (r === 'add') return await childSettings(null);
      if (r === 'children') return await manageChildren();
      if (r === 'child') return await child(parts[1], parts[2] || 'overview');
      if (r === 'report') return await report(parts[1]);
      if (r === 'account') return await account();
      return await family();
    } catch (e) { showError(e); }
  }
  function showError(e) {
    if (e && (e.code === 'signed_out' || e.status === 401)) { setMode(null); return go('#/signin'); }
    main.innerHTML = '<div class="card empty"><div class="big" aria-hidden="true">⚠️</div><h1>Something went wrong</h1><p>' + esc(e && e.message || e) + '</p><button class="btn primary" onclick="location.reload()">Try again</button></div>';
  }
  function paint(html, title) { main.innerHTML = html; setTitle(title); main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  // A page never sits on "Loading…" forever: after 15 seconds it says so and offers to try again.
  var LOADING = '<p class="muted" id="loading">Loading…</p>';
  function watchLoading() {
    setTimeout(function () {
      var l = $('#loading'); if (!l) return;
      l.outerHTML = '<div class="card empty"><h1>This is taking too long</h1><p>Check the internet connection, then try again.</p><button class="btn primary" onclick="location.reload()">Try again</button></div>';
    }, 15000);
  }
  // One child's progress failing to load must not blank the whole page: show the profile with no progress instead.
  function safeView(k) {
    return store.loadView(k.id).catch(function (e) {
      if (e && (e.code === 'signed_out' || e.status === 401)) throw e;
      return { child: LGP.withDefaults(k), skills: {}, days: [], failed: true };
    });
  }

  // ---------- Welcome & auth ----------
  function welcome() {
    var cloud = LGCloud.enabled();
    var w = E.current().welcome;
    var hero = w ? '<section class="hero"><div><h1>' + esc(w.title) + '</h1><p class="muted">' + esc(w.text) + '</p><ul class="features">' +
      w.features.map(function (f) { return '<li><span aria-hidden="true">' + f[0] + '</span><span><b>' + esc(f[1]) + '</b>' + esc(f[2]) + '</span></li>'; }).join('') + '</ul></div>' : null;
    paint((hero || '<section class="hero"><div><h1>See what your child is learning, and help at the right moment.</h1>' +
      '<p class="muted">Learning Garage for Parents shows progress by skill, explains what to do next, and lets you set up each child’s learning.</p>' +
      '<ul class="features">' +
      '<li><span aria-hidden="true">📊</span><span><b>Mastery by skill</b>, measured by what your child remembers over days, not minutes on a screen.</span></li>' +
      '<li><span aria-hidden="true">🧭</span><span><b>Clear next steps</b> with the reason for each one.</span></li>' +
      '<li><span aria-hidden="true">🎨</span><span><b>A theme for each child</b>: cars, street racers with a Tune Shop, princess castle, space, animals, dinosaurs, ocean, farm, construction, bakery, sports, super helpers, treasure island or bugs.</span></li>' +
      '<li><span aria-hidden="true">⏱️</span><span><b>Your rules</b>: session length, days per week, focus areas and goals.</span></li>' +
      '<li><span aria-hidden="true">🧩</span><span><b>Offline play ideas</b> for the skills that need it most.</span></li>' +
      '<li><span aria-hidden="true">🔒</span><span><b>Private by design</b>: no ads, no birthdates, no photos, delete everything any time.</span></li></ul></div>') +
      '<div class="card stack">' +
      (cloud ? '<h2>Welcome</h2><a class="btn primary block" href="#/signin">Sign in with Google</a><p class="muted small">New here? Signing in with your Google account creates your free parent account.</p>'
             : '<h2>Get started</h2><p class="muted small">Parent accounts and sync across devices turn on once the family account service is set up. Until then you can use this page on the family tablet.</p>') +
      '<button class="btn ghost block" id="useDevice">Use on this device</button>' +
      '<button class="btn link block" id="demo">See a demo with sample children</button></div></section>', 'Welcome');
    $('#demo').onclick = function () { setMode('demo'); go('#/family'); };
    $('#useDevice').onclick = function () { LGGate.ask(function () { setMode('device'); go('#/family'); }); };
  }
  function needCloud() {
    if (LGCloud.enabled()) return false;
    paint('<div class="auth card"><h1>Accounts are not set up yet</h1><p>Parent accounts need the family account service, which hasn’t been connected yet. You can still use this page on the family tablet, or look at the demo.</p><a class="btn primary block" href="#/">Back</a></div>', 'Accounts');
    return true;
  }
  // Google's "G" mark for the sign-in button (Google sign-in branding guidelines: white button, colored G, "Sign in with Google").
  var GOOGLE_G = '<svg class="g" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  var APPLE_LOGO = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
  // One screen for new and returning parents: Google (or Apple) decides whether the account is new.
  function signIn() {
    if (needCloud()) return;
    paint('<div class="auth card"><h1>Sign in</h1><p class="muted">For parents and guardians. Use your Google account; we never see your Google password. Children under 13 never get an account. A learner aged 13 or older signs in on <a href="../school/index.html#/who">School</a> instead.</p>' +
      '<div id="msg" aria-live="polite"></div>' +
      '<label class="check"><input type="checkbox" id="adult"> I am a parent or legal guardian, 18 or older, and I agree to the <a href="#/privacy">privacy notice</a>.</label>' +
      '<button class="btn google block" id="google">' + GOOGLE_G + '<span>Sign in with Google</span></button>' +
      (LGCloud.appleAvailable && LGCloud.appleAvailable() ? '<button class="btn apple block" id="apple">' + APPLE_LOGO + '<span>Sign in with Apple</span></button>' : '') + '</div>', 'Sign in');
    var start = async function () {
      var btn = this, msg = $('#msg');
      msg.innerHTML = '';
      if (!$('#adult').checked) { msg.innerHTML = '<p class="error">Please confirm you are a parent or guardian.</p>'; $('#adult').focus(); return; }
      btn.disabled = true;
      try {
        var s = await (btn.id === 'apple' ? LGCloud.signInWithApple() : LGCloud.signInWithGoogle());
        if (s) { LGGate.unlock(); if (window.LGMetrics) LGMetrics.track('signin:' + (btn.id === 'apple' ? 'apple' : 'google')); setMode('cloud'); var kids = await store.listChildren(); go(kids.length ? '#/family' : '#/add'); }
      } catch (err) { msg.innerHTML = '<p class="error">' + esc(err.message) + '</p>'; }
      btn.disabled = false;
    };
    $('#google').onclick = start;
    if ($('#apple')) $('#apple').onclick = start;
  }

  // ---------- The grown-up's own study (learn/) ----------
  // learn/ keeps a small summary on this device (lgStudySummary). Only shown to the person on this device; it is not
  // part of the family data, so other parents never see it.
  function studyCard() {
    var sum = null; try { sum = JSON.parse(localStorage.getItem('lgStudySummary')); } catch (e) {}
    var ids = sum ? Object.keys(sum) : [];
    var label = { ready: 'Likely ready', close: 'Getting close', build: 'Keep building' };
    var rows = ids.map(function (k) {
      var x = sum[k];
      var detail = x.subjects ? x.subjects.map(function (s) { return esc(s.name.split(' ')[0]) + ' ' + s.score; }).join(' · ') : 'Estimated ' + x.score + ' / ' + x.max + ' (pass ' + x.pass + ') · ' + esc(label[x.band] || '');
      return '<li><a href="../learn/index.html#/c/' + encodeURIComponent(k) + '">' + esc(x.title) + '</a> <span class="muted small">' + detail + '</span></li>';
    }).join('');
    return '<section class="card study"><h2>Your own study</h2>' + (rows ? '<ul>' + rows + '</ul>' : '<p>Studying for Security+ or the GED? Learning Garage Study has lessons, practice questions, timed practice exams, and a readiness score, just for grown-ups.</p>') +
      '<a class="btn" href="../learn/index.html">' + (rows ? 'Open Learning Garage Study' : 'Start studying') + '</a></section>';
  }

  // ---------- School grades (school/) ----------
  // school/ keeps a summary on this device (lgSchoolSummary): each started grade with a 0-100 mastery score per subject.
  // Read on this device only, like the study card, so it needs no cloud rules.
  function readLocal(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function schoolRows(sum, learner) { // learner: whose work it is, so a link opens School as that learner
    var ids = sum ? Object.keys(sum).filter(function (k) { return k !== '_check'; }).sort(function (a, b) { return (sum[a].grade || 0) - (sum[b].grade || 0); }) : [];
    var label = { ready: 'Mastered', close: 'Almost there', build: 'Keep practicing' };
    return ids.map(function (k) {
      var x = sum[k];
      var subj = (x.subjects || []).map(function (s) { return '<span class="schoolsub">' + esc(s.name) + ' <b>' + s.score + '</b> <span class="muted">(' + esc(label[s.band] || '') + ')</span></span>'; }).join(' · ');
      return '<li><a data-openschool="' + esc(learner || '') + '" href="../school/index.html#/c/' + encodeURIComponent(k) + '">' + esc(x.title) + '</a> <span class="muted small">' + x.seen + ' of ' + x.total + ' questions tried · overall ' + x.score + '/100</span><div class="small">' + subj + '</div></li>';
    }).join('');
  }
  function schoolCard() {
    var rows = schoolRows(readLocal('lgSchoolSummary'));
    // Learners set up in School on this device only (not in the family account).
    var local = (readLocal('lgSchoolLearners') || []).filter(function (x) { return !x.cloud; }).map(function (x) {
      var s = readLocal('lgSchoolSummary:' + x.id);
      return '<h3>' + esc(x.name) + ' <span class="muted small">on this device only</span></h3>' + (s && s._check ? '<p class="small">Skills check: ' + s._check.subjects.map(function (y) { return esc(y.name) + ' ' + statusBadge(y.status); }).join(' ') + '</p>' : '') + (schoolRows(s) ? '<ul>' + schoolRows(s, x.id) + '</ul>' : '<p class="small muted">Nothing started yet.</p>');
    }).join('');
    return '<section class="card schoolcard"><h2>School: grade-level lessons and tests</h2>' + (rows ? '<p class="small muted">Mastery out of 100 for each subject. 80 or more is Mastered.</p><ul>' + rows + '</ul>' : local ? '' : '<p>Lessons and check-on-learning tests for every grade from Pre-K to 12th: reading and English, math, science, and social studies. Results show up here.</p>') + local +
      '<a class="btn" href="../school/index.html">' + (rows ? 'Open Learning Garage School' : 'Pick a grade') + '</a></section>';
  }

  // ---------- School-age learners: skills check report, school scores, own sign-in ----------
  var STATUS = { ahead: ['mastered', 'Ahead'], on: ['mastered', 'On track'], near: ['practising', 'Almost there'], work: ['learning', 'Needs work'] };
  function statusBadge(k) { var s = STATUS[k] || STATUS.work; return '<span class="badge ' + s[0] + '">' + s[1] + '</span>'; }
  // The newest school summary for a child. Rules from before school learners deny it: show it as not started.
  function schoolSummary(c) { return store.mode === 'cloud' ? LGCloud.getCourse({ child: c.id }, 'summary').catch(function () { return null; }) : Promise.resolve(null); }
  function schoolKidCard(c, sum) {
    var k = sum && sum._check;
    return '<a class="card kid" style="--theme:#3b5bdb" href="#/child/' + encodeURIComponent(c.id) + '/overview"><div class="row"><div class="avatar letter" aria-hidden="true">' + esc((nameOf(c) || '?').charAt(0).toUpperCase()) + '</div><div><div class="name">' + esc(nameOf(c)) + '</div><div class="muted small">' + esc(LGP.gradeText(c)) + ' · School</div></div></div>' +
      (k ? '<div class="small">Skills check, ' + k.subjects.length + ' of ' + k.of + ' parts done</div>' + (k.focus.length ? '<div class="small"><b>Work on first:</b> ' + esc(k.focus[0].name) + '</div>' : '') : '<div class="small"><b>Next step:</b> take the skills check to see strengths and gaps</div>') + '</a>';
  }
  var SCHOOL_TABS = [['overview', 'Overview'], ['settings', 'Settings']];
  function schoolHeader(c, tab) {
    var href = '#/child/' + encodeURIComponent(c.id) + '/';
    return crumbs([['#/family', 'Family'], tab === 'overview' ? [null, nameOf(c)] : [href + 'overview', nameOf(c)]].concat(tab === 'overview' ? [] : [[null, 'Settings']])) +
      '<div class="childhead"><div class="avatar letter" aria-hidden="true">' + esc((nameOf(c) || '?').charAt(0).toUpperCase()) + '</div><div><h1>' + esc(nameOf(c)) + '</h1><div class="muted small">' + esc(LGP.gradeText(c)) + '</div></div><div class="row noprint headbtns"><a class="btn primary" data-openschool="' + esc(c.id) + '" href="../school/index.html">Open School</a></div></div>' +
      '<nav class="tabs" aria-label="' + esc(nameOf(c)) + ' sections">' + SCHOOL_TABS.map(function (x) { return '<a href="' + href + x[0] + '"' + (x[0] === tab ? ' aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</nav>';
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-openschool]'); if (!a) return;
    try { if (a.dataset.openschool) localStorage.setItem('lgSchoolActive', JSON.stringify(a.dataset.openschool)); else localStorage.removeItem('lgSchoolActive'); } catch (er) {}
  });
  // How far to trust a result: what the test page saw, and whether a parent confirmed it. The confirmation is saved in the
  // child's settings, which only parents can change, so a learner cannot mark their own work.
  function trustTag(c, key, t) {
    var done = (c.settings.confirmed || {})[key];
    return done ? done.how === 'unsure' ? '<span class="badge practising">Could not explain it</span>' : '<span class="badge mastered">Confirmed by a parent</span>' : t && t.flag ? '<span class="badge practising">Worth a retake</span>' : '<span class="badge new">Done alone</span>';
  }
  function trustHtml(c, key, t, talk) {
    var done = (c.settings.confirmed || {})[key], why = [];
    if (t && t.left) why.push('left the page ' + t.left + (t.left === 1 ? ' time' : ' times') + ' (' + t.away + ' seconds in all)');
    if (t && t.fast) why.push(t.fast + (t.fast === 1 ? ' answer' : ' answers') + ' too fast to have read the question');
    var btn = function (how, label) { return '<button type="button" class="btn ghost" data-confirm="' + esc(key) + '" data-how="' + how + '">' + label + '</button>'; };
    return '<div class="trust"><span class="muted small">' + (done ? { watched: 'You watched', talked: 'Explained the answers to you', unsure: 'Go over the lessons, then take it again' }[done.how] + ', ' + fmtWhen(done.at) + '. ' : '') + (t ? why.length ? 'Test page: ' + why.join(', ') + '.' : 'Stayed on the test page.' : '') + '</span>' +
      (done ? '' : '<div class="noprint">' + (talk && talk.length ? '<p class="small"><b>Talk it through.</b> Ask how ' + esc(nameOf(c)) + ' worked these out. They were all answered right.</p><ol class="small">' + talk.map(function (x) { return '<li>' + esc(x.q) + ' <span class="muted">Answer: ' + esc(x.a) + '</span></li>'; }).join('') + '</ol>' : '') +
        '<div class="row">' + (talk && talk.length ? btn('talked', 'Explained them well') + btn('unsure', 'Could not explain') : '') + btn('watched', 'I watched this test') + '</div></div>') + '</div>';
  }
  function testRows(c, sum) {
    var all = []; Object.keys(sum || {}).forEach(function (k) { (sum[k].tests || []).forEach(function (t) { all.push({ k: k, c: sum[k].title, t: t }); }); });
    all.sort(function (a, b) { return b.t.at - a.t.at; });
    return all.length ? '<section class="card" id="testcard"><h2>Recent tests</h2>' + all.slice(0, 5).map(function (x) {
      return '<details class="subj"><summary><b>' + esc(x.c + ': ' + x.t.name) + '</b> <span class="subst"><b>' + x.t.score + '</b> <span class="muted small">' + x.t.right + ' of ' + x.t.n + ' right, ' + fmtWhen(x.t.at) + '</span></span> ' + trustTag(c, 'exam-' + x.k + '-' + x.t.at, x.t.trust) + '</summary>' + trustHtml(c, 'exam-' + x.k + '-' + x.t.at, x.t.trust) + '</details>'; }).join('') + '</section>' : '';
  }
  function checkReport(k, c) {
    if (!k) return '<section class="card" id="skillsreport"><h2>Skills check</h2><p>Not started yet. It covers English, math, science, world cultures, history and civics, and health and technology, based on the Texas standards (TEKS) for 6th to 8th grade. It takes about two hours in all, and it can be spread over several days.</p></section>';
    return '<section class="card" id="skillsreport"><h2>Skills check report</h2><p class="muted small">' + fmtWhen(k.done || k.t || k.at) + ' · compared with ' + k.grade + 'th grade' + (k.done ? '' : ' · ' + k.subjects.length + ' of ' + k.of + ' parts finished so far') + '</p>' +
      '<div class="grid two"><div><h3>Work on these first</h3>' + (k.focus.length ? '<ol>' + k.focus.map(function (x) { return '<li>' + esc(x.name) + ' ' + statusBadge(x.status) + '</li>'; }).join('') + '</ol>' : '<p>No gaps found so far.</p>') + '</div>' +
      '<div><h3>Strengths</h3>' + (k.strengths.length ? '<ul>' + k.strengths.map(function (x) { return '<li>' + esc(x.name) + ' ' + statusBadge(x.status) + '</li>'; }).join('') + '</ul>' : '<p>Nothing at grade level yet.</p>') + '</div></div>' +
      '<h3>By subject</h3>' + k.subjects.map(function (s) {
        return '<details class="subj"><summary><b>' + esc(s.name) + '</b> <span class="subst">' + statusBadge(s.status) + ' <span class="muted small">' + s.right + ' of ' + s.n + ' right</span></span>' + (s.key ? ' ' + trustTag(c, s.key, s.trust) : '') + '</summary>' + (s.key ? trustHtml(c, s.key, s.trust, s.talk) : '') + '<ul>' + s.strands.map(function (x) { return '<li>' + esc(x.name) + ' ' + statusBadge(x.status) + ' <span class="muted small">' + x.right + ' of ' + x.n + (x.later ? ' · taught in ' + x.later + 'th grade, so gaps are expected' : '') + (x.stds.length ? ' · missed: ' + esc(x.stds.join(', ')) : '') + '</span></li>'; }).join('') + '</ul></details>';
      }).join('') +
      '<p class="muted small" style="margin-top:.75rem">The questions get harder after right answers, so most learners get some wrong: go by the label, not the count. Each skill has 4 or 5 questions, so treat it as a first look. This is not a STAAR score or an official grade.</p></section>';
  }
  function signinCard(c) {
    var g = LGP.schoolGrade(c), mail = c.settings.student_email;
    if (store.mode !== 'cloud' || !g) return '';
    if (g.n < 7 && !mail) return '';
    return '<section class="card noprint" id="signincard"><h2>' + esc(possessive(c)) + ' own sign-in</h2>' + (mail
      ? '<p>Signs in at School with <b>' + esc(mail) + '</b>. That sign-in opens only this school profile. It can’t see brothers, sisters or this dashboard.</p><button type="button" class="btn ghost" id="unlinkS">Remove this sign-in</button>'
      : '<p>Optional. Add the learner’s own Google account so lessons and results follow them to any device. It opens only this school profile, never this dashboard or another child.</p><form id="linkForm"><div class="field"><label for="semail">Learner’s Google email</label><input id="semail" type="email" autocomplete="off" maxlength="120"></div><label class="check"><input type="checkbox" id="is13"> This learner is 13 or older, and I allow this sign-in.</label><button class="btn primary">Add sign-in</button></form><p class="muted small" style="margin-top:.75rem">Without it, use School on a device where you are signed in, and choose ' + esc(nameOf(c)) + '’s profile.</p>') + '</section>';
  }
  async function schoolChild(c) {
    var sum = await schoolSummary(c), rows = schoolRows(sum, c.id);
    paint(schoolHeader(c, 'overview') + '<div class="stack">' + checkReport(sum && sum._check, c) + testRows(c, sum) +
      '<section class="card schoolcard"><h2>Lessons and tests</h2>' + (rows ? '<p class="small muted">Mastery out of 100 for each subject. 80 or more is Mastered.</p><ul>' + rows + '</ul>' : '<p>No lessons started yet.</p>') + '</section>' + signinCard(c) + '</div>', nameOf(c));
    var again = function () { go('#/child/' + encodeURIComponent(c.id) + '/overview'); };
    var f = $('#linkForm'); if (f) f.onsubmit = async function (e) {
      e.preventDefault();
      if (!$('#is13').checked) { $('#is13').focus(); return toast('Please confirm the learner is 13 or older.'); }
      var b = $('button', f); b.disabled = true;
      try { var m = await LGCloud.linkStudent(c.id, $('#semail').value); toast(m + ' can now sign in at School'); again(); } catch (err) { b.disabled = false; toast(err.message); }
    };
    $$('[data-confirm]').forEach(function (b) { b.onclick = async function () {
      b.disabled = true;
      try {
        var kid = JSON.parse(JSON.stringify((await store.loadView(c.id)).child)), all = kid.settings.confirmed = kid.settings.confirmed || {};
        all[b.dataset.confirm] = { how: b.dataset.how, at: Date.now() };
        Object.keys(all).sort(function (x, y) { return all[y].at - all[x].at; }).slice(60).forEach(function (x) { delete all[x]; });
        await store.saveChild(kid); toast('Saved'); render();
      } catch (err) { b.disabled = false; toast(err.message); }
    }; });
    var u = $('#unlinkS'); if (u) u.onclick = function () { confirmBox('Remove this sign-in?', nameOf(c) + ' will no longer be able to open this profile with ' + c.settings.student_email + '. Lessons and results stay here.', 'Remove sign-in', async function () { try { await LGCloud.unlinkStudent(c.id); toast('Sign-in removed'); again(); } catch (err) { toast(err.message); } }); };
  }
  // A learner who signs in here with their own account belongs in School, not on the parents' dashboard.
  async function learnerHere() {
    if (store.mode !== 'cloud' || !(await LGCloud.myStudentLink().catch(function () { return null; }))) return false;
    paint('<div class="card empty"><h1>This page is for parents</h1><p>Your lessons, skills check and report are in School.</p><a class="btn primary" href="../school/index.html">Go to School</a></div>', 'For parents');
    return true;
  }

  // ---------- Family ----------
  async function family() {
    paint(LOADING, 'Family'); watchLoading();
    var kids = await store.listChildren();
    if (!kids.length && await learnerHere()) return;
    var older = kids.filter(LGCloud.schoolAge), sums = await Promise.all(older.map(schoolSummary));
    var olderCards = older.map(function (c, i) { return schoolKidCard(c, sums[i]); }).join('');
    var views = await Promise.all(kids.filter(function (k) { return !LGCloud.schoolAge(k); }).map(function (k) { return safeView(k); }));
    var cards = views.filter(Boolean).map(function (v) {
      var c = v.child, w = LGP.weekStats(v), rec = LGP.recommendations(v)[0], t = theme(c.theme), rw = LGP.rewardsSummary(c);
      return '<a class="card kid" style="--theme:' + t.color + '" href="#/child/' + encodeURIComponent(c.id) + '/overview">' +
        '<div class="row"><div class="avatar" aria-hidden="true">' + esc(c.avatar) + '</div><div><div class="name">' + esc(nameOf(c)) + '</div><div class="muted small">' + esc(t.emoji + ' ' + t.label) + ' · ' + esc((LGP.AGE_BANDS.filter(function (b) { return b.id === c.age_band; })[0] || {}).label || '') + '</div></div></div>' +
        '<div class="minis"><div class="mini"><b>' + w.minutes + '</b><span>min this week</span></div><div class="mini"><b>' + w.daysPlayed + '/7</b><span>days played</span></div><div class="mini"><b>' + w.mastered + '</b><span>skills mastered</span></div></div>' +
        (rw ? '<div class="small kidrewards">⭐ <b>' + rw.stars.toLocaleString() + '</b> stars · ' + (rw.waiting.length ? '🎁 <b>' + rw.waiting.length + ' prize' + (rw.waiting.length === 1 ? '' : 's') + ' to hand over</b>' : 'next prize in ' + rw.upcoming[0].left + ' stars') + '</div>' : '') +
        (rec ? '<div class="small"><b>Next step:</b> ' + esc(rec.title) + '</div>' : '') + '</a>';
    }).join('');
    var canAdd = store.mode !== 'device';
    var first = store.mode !== 'demo' && !E.chosen();
    paint((first ? editionCard(true) : '') + E.verseHtml() + '<div class="row spread"><h1>' + (store.mode === 'demo' ? 'Demo family' : 'Your family') + '</h1>' + '<div class="row">' + (kids.length ? '<a class="btn ghost" href="#/children">Manage children</a>' : '') + (canAdd ? '<a class="btn primary" href="#/add">+ Add a child</a>' : '') + '</div></div>' + dupNote(kids) +
      (kids.length ? '<div class="kids">' + cards + olderCards + '</div>' : '<div class="card empty"><div class="big" aria-hidden="true">👋</div><h2>Add your first child</h2><p>Pick a theme and how long sessions should be. It takes a minute.</p><a class="btn primary" href="#/add">Add a child</a></div>') + schoolCard() + studyCard() + shareCard(), 'Family');
    wireEdition();
    if (store.mode === 'cloud') E.pullFromAccount().then(function (changed) { if (changed && location.hash.indexOf('family') >= 0) render(); });
  }

  function shareCard() {
    return '<section class="card row spread noprint" id="sharecard"><div><h2>Know a family who would like this?</h2><p class="muted small">Send them a link to ' + esc(E.current().brand) + '. Nothing about your children is shared.</p></div><button type="button" class="btn ghost" data-share="parents">Share</button></section>';
  }

  // ---------- Child ----------
  var TABS = [['overview', 'Overview'], ['rewards', 'Rewards'], ['activity', 'Activity'], ['theme', 'Theme'], ['skills', 'Skills'], ['trends', 'Trends'], ['next', 'Next steps'], ['offline', 'Offline play'], ['settings', 'Settings']];
  async function child(id, tab) {
    id = decodeURIComponent(id || '');
    if (tab === 'settings') return childSettings(id);
    paint(LOADING, 'Child'); watchLoading();
    var v = await store.loadView(id);
    if (!v) return paint('<div class="card empty"><h1>Child not found</h1><a class="btn primary" href="#/family">Back to family</a></div>', 'Not found');
    if (LGCloud.schoolAge(v.child)) return schoolChild(v.child);
    var body = tab === 'activity' ? activityTab(v) : tab === 'rewards' ? rewardsTab(v) : tab === 'theme' ? themeTab(v) : tab === 'skills' ? skillsTab(v) : tab === 'trends' ? trendsTab(v) : tab === 'next' ? nextTab(v) : tab === 'offline' ? offlineTab(v) : overviewTab(v);
    paint(childHeader(v.child, tab) + body, nameOf(v.child) + ' · ' + (TABS.filter(function (t) { return t[0] === tab; })[0] || TABS[0])[1]);
    wireChild(v, tab);
  }
  function childHeader(c, tab) {
    var t = theme(c.theme);
    return crumbs([['#/family', 'Family'], tab === 'overview' ? [null, nameOf(c)] : ['#/child/' + encodeURIComponent(c.id || '') + '/overview', nameOf(c)]].concat(tab === 'overview' ? [] : [[null, (TABS.filter(function (t) { return t[0] === tab; })[0] || ['', 'Weekly report'])[1]]])) +
      '<div class="childhead"><div class="avatar" style="background:' + t.color + '22" aria-hidden="true">' + esc(c.avatar) + '</div><div><h1>' + esc(nameOf(c)) + '</h1><div class="muted small">' + esc(t.emoji + ' ' + t.label + ' theme · ' + c.settings.session_minutes + '-minute sessions') + '</div></div>' +
      (c.id ? '<div class="row noprint headbtns"><a class="btn ghost" href="#/child/' + encodeURIComponent(c.id) + '/theme">Change theme</a><a class="btn ghost" href="#/report/' + encodeURIComponent(c.id) + '">Weekly report</a></div>' : '') + '</div>' +
      (c.id ? '<nav class="tabs" aria-label="' + esc(nameOf(c)) + ' sections">' + TABS.map(function (x) { return '<a href="#/child/' + encodeURIComponent(c.id) + '/' + x[0] + '"' + (x[0] === tab ? ' aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</nav>' : '');
  }
  function kpi(label, value, sub, meter) {
    return '<div class="card kpi"><div class="label">' + label + '</div><div class="value">' + value + '</div>' + (meter != null ? '<div class="meter" role="img" aria-label="' + Math.round(meter * 100) + ' percent of goal"><i style="width:' + Math.min(100, Math.round(meter * 100)) + '%"></i></div>' : '') + '<div class="sub">' + sub + '</div></div>';
  }
  function delta(now, before, unit) {
    if (before == null || now == null) return '';
    var d = now - before; if (!d) return ' · same as last week';
    return ' · <span class="delta ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + unit + ' vs last week</span>';
  }
  // ---------- Theme (one tap, saves straight away) ----------
  function themeTab(v) {
    var c = v.child, withBible = E.bibleStories();
    return '<section class="card"><h2>Pick ' + esc(possessive(c)) + ' theme</h2><p class="muted small">Tap a theme and it is saved. It changes the pictures, colours, characters and prizes in the kids’ app. ' + esc(nameOf(c)) + '’s app switches the next time it opens or goes back to its home screen (within about 2 minutes), never in the middle of a game. Stars, prizes and progress stay the same.</p>' +
      '<div class="themes" role="radiogroup" aria-label="Theme">' +
      LGP.themeChoices(c.theme, withBible).map(function (t) { return '<button type="button" class="theme' + (t.bible ? ' bible' : '') + '" role="radio" data-quicktheme="' + t.id + '" aria-checked="' + (t.id === c.theme) + '"><span class="sw" style="background:' + t.color + '22" aria-hidden="true">' + t.emoji + '</span>' + esc(t.label) + '</button>'; }).join('') + '</div>' +
      (withBible ? '' : '<p class="muted small" style="margin-top:.75rem">Looking for the Bible-story themes (Noah’s Ark, David and his sheep, Creation, Jonah)? Turn them on in <a href="#/account">Account</a>, or choose the Lamplight edition.</p>') + '</section>' +
      (store.mode === 'cloud' && !(c.progress && c.progress.id) ? '<p class="muted small" style="margin-top:.75rem">' + esc(nameOf(c)) + '’s app hasn’t connected to this account yet. Open the kids’ app and sign in under Grown-ups so the theme reaches it.</p>' : '');
  }

  // ---------- Rewards (stars, prizes, badges, shop cash) ----------
  function fmtWhen(t) { return t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''; }
  function rewardsTab(v) {
    var c = v.child, r = LGP.rewardsSummary(c);
    if (!r) return '<div class="card empty"><div class="big" aria-hidden="true">⭐</div><h2>No rewards yet</h2><p>' + esc(possessive(c)) + ' stars and prizes show up here once their app is signed in to this account and they have played.</p></div>';
    var week = LGP.lastNDays(v.days, 7).reduce(function (a, d) { return a + (d.stars | 0); }, 0);
    var next = r.upcoming[0], into = (r.stars % r.step) / r.step;
    var h = '<div class="kpis">' +
      kpi('Stars earned', r.stars.toLocaleString(), week + ' this week · 1 star for each right answer') +
      kpi('Next prize', esc(next.prize), next.left + ' stars to go (at ' + next.at + ' ⭐)', into) +
      kpi('Prizes earned', r.earned.length, r.waiting.length ? '<b>' + r.waiting.length + ' to hand over</b>' : 'all handed over') +
      kpi('Driver badge', r.badge ? r.badge[1] + ' ' + esc(r.badge[0]) : '—', r.badge ? 'next: ' + next.badge[1] + ' ' + esc(next.badge[0]) + ' at ' + next.at + ' ⭐' : 'first badge at ' + r.step + ' stars') + '</div>';
    // Prizes earned
    h += '<section class="card" style="margin-top:1rem"><h2>Real-world prizes</h2><p class="muted small">Every ' + r.step + ' stars ' + esc(nameOf(c)) + ' gets a celebration in the app and is told to come and show you. Mark each prize when you hand it over; the app shows it as given on every device.</p>';
    h += r.earned.length ? '<ul class="prizes">' + r.earned.slice().reverse().map(function (e) {
      return '<li><span class="pz-at">' + e.at + ' ⭐</span><span class="pz-name"><b>' + esc(e.prize) + '</b><span class="muted small">earned ' + fmtWhen(e.t) + (e.badge ? ' · ' + e.badge[1] + ' ' + esc(e.badge[0]) : '') + '</span></span>' +
        (e.given ? '<span class="badge mastered">✓ Handed over ' + fmtWhen(e.given) + '</span>' : (store.mode === 'demo' ? '<span class="badge practising">Waiting</span>' : '<button type="button" class="btn" data-given="' + e.at + '">Mark handed over</button>')) + '</li>';
    }).join('') + '</ul>' : '<p class="muted small">No prizes yet. The first one comes at ' + r.step + ' stars.</p>';
    h += '<h3 style="margin-top:1rem">Coming up</h3><ul class="prizes">' + r.upcoming.map(function (u) { return '<li><span class="pz-at">' + u.at + ' ⭐</span><span class="pz-name"><b>' + esc(u.prize) + '</b><span class="muted small">' + u.left + ' stars to go</span></span></li>'; }).join('') + '</ul></section>';
    // Prize plan
    var plan = r.plan, tiers = plan.tiers || {};
    h += '<section class="card" style="margin-top:1rem"><details' + (r.planPending ? ' open' : '') + '><summary><b>Change the prizes</b></summary><form id="planForm" novalidate>' +
      '<p class="muted small">Pick what you will give. Prizes already earned stay as they were.' + (r.planPending ? ' <b>Saved. It reaches ' + esc(possessive(c)) + ' app the next time it opens.</b>' : '') + '</p>' +
      '<div class="field"><label for="pzEvery">Prize for every ' + r.step + ' stars</label><input id="pzEvery" type="text" maxlength="40" value="' + esc(plan.every) + '"></div>' +
      '<p class="muted small">Bigger prizes for special milestones (leave blank to use the every-' + r.step + ' prize):</p><div class="grid two">' +
      r.tierSteps.map(function (at) { return '<div class="field"><label for="pz' + at + '">At ' + at + ' stars</label><input id="pz' + at + '" data-tier="' + at + '" type="text" maxlength="40" value="' + esc(tiers[at] || '') + '"></div>'; }).join('') + '</div>' +
      (store.mode === 'demo' ? '<p class="muted small">Saving is off in the demo.</p>' : '<div class="row"><button class="btn primary" id="savePlan">Save prizes</button><button type="button" class="btn ghost" id="planDefault">Use the suggested prizes</button></div>') + '</form></details></section>';
    // In-app rewards
    var mine = r.garage.filter(function (g) { return g.theme === c.theme; }), others = r.garage.length - mine.length;
    h += '<section class="card" style="margin-top:1rem"><h2>In the app</h2><ul class="plain">' +
      '<li><b>Theme prizes:</b> a new ' + esc(theme(c.theme).label.toLowerCase()) + ' prize every ' + r.themePrizeEvery + ' stars (next in ' + r.nextThemePrize + '). ' +
        (mine.length ? 'Collected: <span class="emojis">' + mine.map(function (g) { return esc(g.emoji); }).join(' ') + '</span>' : 'None in this theme yet.') + (others ? ' <span class="muted small">(+' + others + ' from other themes)</span>' : '') + '</li>' +
      '<li><b>Tune Shop cash</b> (Street racers theme): <b>$' + r.cash.toLocaleString('en-US') + '</b> to spend' + (r.spent ? ', $' + r.spent.toLocaleString('en-US') + ' spent on ' + r.parts + ' car part' + (r.parts === 1 ? '' : 's') : '') + '. Cash comes only from stars; nothing is bought with real money.</li></ul></section>';
    return h;
  }

  // ---------- Send a cheer (shown and spoken once on the child's home screen) ----------
  var CHEERS = ['Great job on your letters!', 'I’m proud of how hard you’re trying!', 'You’re a super learner!', 'Keep going, you’ve got this!', 'I love learning with you!', 'Wow, look at all your stars!'];
  var CHEER_EMOJI = ['💌', '❤️', '🌟', '🎉', '👏', '🤗'];
  function cheerCard(v) {
    var c = v.child, sent = (c.settings.cheers || []).slice(-3).reverse(), seen = (c.progress && c.progress.cheerSeen) || 0;
    return '<section class="card" style="margin-top:1rem" id="cheerCard"><details' + (sent.length && seen < sent[0].t ? ' open' : '') + '><summary><b>💌 Send ' + esc(nameOf(c)) + ' a cheer</b></summary><p class="muted small">It pops up and is read aloud on ' + esc(possessive(c)) + ' home screen the next time they open the app (never in the middle of a game or in quiet hours).</p>' +
      '<div class="chips" role="radiogroup" aria-label="Cheer">' + CHEERS.map(function (t, i) { return '<button type="button" class="chip" role="radio" data-cheer="' + i + '" aria-checked="' + (i === 0) + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<div class="grid two" style="margin-top:.75rem"><div class="field"><label for="cheerText">Or write your own <span class="hint">(up to 80 letters)</span></label><input id="cheerText" type="text" maxlength="80" autocomplete="off"></div>' +
      '<div class="field"><label for="cheerFrom">From</label><input id="cheerFrom" type="text" maxlength="24" placeholder="Mom, Dad, Grandma…" value="' + esc(localStorage.getItem('lgpCheerFrom') || '') + '"></div></div>' +
      '<div class="field"><label id="cheerEmojiL">Picture</label><div class="avatars" role="radiogroup" aria-labelledby="cheerEmojiL">' + CHEER_EMOJI.map(function (e, i) { return '<button type="button" class="av" role="radio" data-cheeremoji="' + e + '" aria-checked="' + (i === 0) + '" aria-label="' + e + '">' + e + '</button>'; }).join('') + '</div></div>' +
      (store.mode === 'demo' ? '<p class="muted small">Sending is off in the demo.</p>' : '<button type="button" class="btn primary" id="sendCheer">Send cheer</button>') +
      (sent.length ? '<h3 style="margin-top:1rem">Recently sent</h3><ul class="plain">' + sent.map(function (x) { return '<li>' + esc(x.emoji || '💌') + ' “' + esc(x.text) + '” <span class="muted small">from ' + esc(x.from || 'a grown-up') + ', ' + fmtWhen(x.t) + ' · ' + (seen >= x.t ? 'seen ✓' : 'not seen yet') + '</span></li>'; }).join('') + '</ul>' : '') + '</details></section>';
  }
  // ---------- Trophy Room (docs/TROPHY-ROOM.md): the child's sticker shelf, proud moments they sent, every objective ----------
  function trophyCard(v) {
    var T = window.LGTrophies, pr = v.child.progress;
    if (!T || !pr || !pr.skills) return '';
    var s = T.shelf(pr), proud = (pr.proud || []).slice(-1);
    var cell = function (ico, n, l) { return '<div class="trc-m"><span aria-hidden="true">' + ico + '</span><b>' + n + '</b><small>' + l + '</small></div>'; };
    return '<section class="card trc" style="margin-top:1rem" id="trophyCard"><h2>🏆 ' + esc(possessive(v.child)) + ' Trophy Room</h2>' +
      '<div class="trc-ms">' + cell('⭐', s.stars, 'stars') + cell('🥇', s.gold, 'gold') + cell('🥈', s.silver - s.gold, 'silver') + cell('🥉', s.bronze - s.silver, 'bronze') + cell('🌟', s.found + '/' + s.total, 'stickers') + '</div>' +
      (proud.length ? '<ul class="plain small"><li style="list-style:none"><b>💌 Sent to you</b></li>' + proud.map(function (m) {
        return '<li>' + fmtWhen(m.t) + ': ⭐ ' + m.stars + ', 🥇 ' + m.gold + ' 🥈 ' + (m.silver - m.gold) + ' 🥉 ' + (m.bronze - m.silver) +
          (m.top && m.top.length ? ' · best: ' + m.top.map(function (id) { return esc(LGP.skillById(id).label); }).join(', ') : '') + ' · <a href="#cheerCard">send a cheer back</a></li>'; }).join('') + '</ul>' : '') +
      '<details><summary><b>Check every learning objective</b></summary>' + T.objectivesHtml(pr) + '<button type="button" class="btn" id="trShare">Share trophy picture</button></details></section>';
  }
  function wireTrophy(v) {
    var b = $('#trShare'); if (!b || !window.LGTrophies) return;
    b.onclick = function () { LGTrophies.shareCard(v.child.progress, { date: new Date().toLocaleDateString() }); };
  }

  function wireCheer(v) {
    var pick = 0, emoji = CHEER_EMOJI[0];
    $$('[data-cheer]').forEach(function (b) { b.onclick = function () { pick = +b.dataset.cheer; $('#cheerText').value = ''; $$('[data-cheer]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); }; });
    $$('[data-cheeremoji]').forEach(function (b) { b.onclick = function () { emoji = b.dataset.cheeremoji; $$('[data-cheeremoji]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); }; });
    var send = $('#sendCheer'); if (!send) return;
    send.onclick = async function () {
      var text = ($('#cheerText').value.trim() || CHEERS[pick]).slice(0, 80), from = $('#cheerFrom').value.trim().slice(0, 24);
      if (from) localStorage.setItem('lgpCheerFrom', from);
      var c = JSON.parse(JSON.stringify(v.child));
      c.settings.cheers = (c.settings.cheers || []).concat([{ t: Date.now(), from: from || 'A grown-up', text: text, emoji: emoji }]).slice(-10);
      send.disabled = true;
      try { await store.saveChild(c); toast('Cheer sent to ' + nameOf(c)); render(); } catch (err) { send.disabled = false; toast(err.message); }
    };
  }

  // ---------- Activity log (day by day, downloadable) ----------
  function activityTab(v) {
    var c = v.child, r = LGP.rewardsSummary(c);
    var days = v.days.filter(function (d) { return (d.minutes | 0) || (d.stars | 0) || Object.keys(d.skills || {}).length; }).slice().sort(function (a, b) { return b.day.localeCompare(a.day); });
    var prizesOn = {}; (r ? r.earned : []).forEach(function (e) { if (e.t) (prizesOn[LGP.iso(e.t)] = prizesOn[LGP.iso(e.t)] || []).push(e); });
    var h = '<section class="card"><div class="row spread"><h2>What ' + esc(nameOf(c)) + ' did</h2>' + (days.length ? '<button type="button" class="btn ghost" id="csv">Download (CSV)</button>' : '') + '</div>' +
      '<p class="muted small">Every day ' + esc(nameOf(c)) + ' played in the last 60 days: time, stars, and the skills practised with how many were right.</p>';
    if (!days.length) return h + '<p class="muted">Nothing yet. Each day of play shows up here.</p></section>';
    var dayItem = function (d) {
      var sk = Object.keys(d.skills || {}).map(function (id) { var x = d.skills[id]; return '<li>' + esc(LGP.skillById(id).label) + ' <span class="muted small">' + (x.correct | 0) + ' of ' + (x.attempts | 0) + ' right</span></li>'; }).join('');
      var pz = (prizesOn[d.day] || []).map(function (e) { return '<span class="badge practising">🎁 ' + esc(e.prize) + ' (' + e.at + ' ⭐)</span>'; }).join(' ');
      return '<li><div class="row spread"><b>' + fmtDay(d.day) + '</b><span class="small">' + (d.minutes | 0) + ' min' + (d.estimated ? ' (est.)' : '') + ' · ⭐ ' + (d.stars | 0) + (d.sessions ? ' · ' + d.sessions + ' session' + (d.sessions === 1 ? '' : 's') : '') + '</span></div>' + (pz ? '<div>' + pz + '</div>' : '') + (sk ? '<ul class="plain small">' + sk + '</ul>' : '') + '</li>';
    };
    h += '<ul class="daylog">' + days.slice(0, 5).map(dayItem).join('') + '</ul>' +
      (days.length > 5 ? '<details style="margin-top:.5rem"><summary>Earlier days (' + (Math.min(days.length, 30) - 5) + ' more)</summary><ul class="daylog">' + days.slice(5, 30).map(dayItem).join('') + '</ul></details>' : '') +
      (days.length > 30 ? '<p class="muted small">The download has all ' + days.length + ' days.</p>' : '') + '</section>';
    return h;
  }
  function activityCsv(v) {
    var q = function (x) { x = String(x == null ? '' : x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    var rows = [['date', 'minutes', 'stars', 'sessions', 'skill', 'tried', 'right']];
    v.days.slice().sort(function (a, b) { return a.day.localeCompare(b.day); }).forEach(function (d) {
      var ids = Object.keys(d.skills || {});
      if (!ids.length) rows.push([d.day, d.minutes | 0, d.stars | 0, d.sessions | 0, '', '', '']);
      ids.forEach(function (id, i) { rows.push([d.day, i ? '' : d.minutes | 0, i ? '' : d.stars | 0, i ? '' : d.sessions | 0, LGP.skillById(id).label, d.skills[id].attempts | 0, d.skills[id].correct | 0]); });
    });
    return rows.map(function (r) { return r.map(q).join(','); }).join('\n') + '\n';
  }

  function overviewTab(v) {
    var w = LGP.weekStats(v), recs = LGP.recommendations(v), c = v.child;
    var focus = (c.settings.focus_areas || []).map(function (id) { return '<span class="badge focus">🎯 ' + esc(LGP.skillById(id).label) + '</span>'; }).join(' ');
    var est = v.days.some(function (d) { return d.estimated; });
    return '<div class="kpis">' +
      kpi('Minutes this week', w.minutes, 'goal ' + w.goalMinutes + delta(w.minutes, w.prevMinutes, ' min'), w.goalMinutes ? w.minutes / w.goalMinutes : 0) +
      kpi('Days played', w.daysPlayed + ' of 7', 'goal ' + w.goalDays + ' days · streak ' + w.streak, w.goalDays ? w.daysPlayed / w.goalDays : 0) +
      kpi('Right first time', w.accuracy == null ? '—' : w.accuracy + '%', (w.attempts ? w.attempts + ' answers' : 'no answers yet') + delta(w.accuracy, w.prevAccuracy, ' pts')) +
      kpi('Skills mastered', w.mastered, w.inProgress + ' in progress · remembered over days') + '</div>' +
      (est ? '<p class="muted small" style="margin-top:.5rem">Minutes are estimated from answers for older progress.</p>' : '') +
      '<div class="grid two" style="margin-top:1rem">' +
      '<section class="card"><h2>Do this next</h2>' + (recs.length ? recItem(recs[0], c) + (recs.length > 1 ? '<p><a class="btn link" href="#/child/' + encodeURIComponent(c.id) + '/next">See all ' + recs.length + ' next steps</a></p>' : '') : '<p>All on track. Keep the routine going.</p>') + '</section>' +
      '<section class="card"><h2>Minutes, last 14 days</h2>' + barChart(LGP.lastNDays(v.days, 14), c.settings.session_minutes, true) + '</section></div>' +
      '<section class="card" style="margin-top:1rem"><div class="row spread"><h2>Skills snapshot</h2><a href="#/child/' + encodeURIComponent(c.id) + '/skills">All skills</a></div>' +
      (focus ? '<p class="small">Focus areas: ' + focus + '</p>' : '') + skillList(v, topSkills(v, 5)) + '</section>' + trophyCard(v) + cheerCard(v);
  }
  function topSkills(v, n) {
    return Object.keys(v.skills).sort(function (a, b) { return (v.skills[b].updated_at || '').localeCompare(v.skills[a].updated_at || '') || v.skills[b].attempts - v.skills[a].attempts; }).slice(0, n).map(LGP.skillById);
  }
  function skillList(v, list) {
    if (!list.length) return '<p class="muted">No skills practised yet. Progress appears after the first session.</p>';
    var focus = v.child.settings.focus_areas || [];
    return '<ul class="skills">' + list.map(function (s) {
      var p = v.skills[s.id], st = LGP.stage(p), acc = p ? LGP.accuracy(p.attempts, p.correct) : null;
      return '<li class="skill"><span class="sname">' + esc(s.label) + (focus.indexOf(s.id) >= 0 ? ' <span class="badge focus">🎯 Focus</span>' : '') + '</span><span class="badge ' + st.id + '"><span aria-hidden="true">' + st.icon + '</span> ' + st.label + '</span>' +
        '<span class="bar" role="img" aria-label="' + esc(s.label) + ' ' + pct(p && p.mastery) + ' mastered"><i class="fill-' + st.id + '" style="width:' + Math.max(p && p.attempts ? 3 : 0, Math.round((p ? p.mastery : 0) * 100)) + '%"></i></span>' +
        '<span class="meta">' + (p && p.attempts ? pct(p.mastery) + ' mastered · right ' + acc + '% of ' + p.attempts + ' tries · level ' + (p.level || 1) : 'Not started yet') + (s.std ? ' · ' + esc(s.std) : '') + '</span></li>';
    }).join('') + '</ul>';
  }
  function skillsTab(v) {
    var band = v.child.age_band;
    var list = LGP.skills().filter(function (s) { return v.skills[s.id] || !s.ageBand || s.ageBand === band; });
    Object.keys(v.skills).forEach(function (id) { if (!list.some(function (s) { return s.id === id; })) list.push(LGP.skillById(id)); });
    list.sort(function (a, b) { return a.order - b.order; });
    var counts = { mastered: 0, practising: 0, learning: 0, new: 0 };
    list.forEach(function (s) { counts[LGP.stage(v.skills[s.id]).id]++; });
    var domains = ['all'].concat(list.map(function (s) { return s.domain; }).filter(function (d, i, a) { return a.indexOf(d) === i; }));
    var dl = { all: 'All', literacy: 'Reading & sounds', math: 'Math', sel: 'Feelings', science: 'Wonder (science)', arts: 'Music', other: 'Other' };
    var strands = {}, openFirst = 0;
    list.forEach(function (s) { (strands[s.domain + '|' + s.strand] = strands[s.domain + '|' + s.strand] || []).push(s); });
    return '<div class="row" style="margin-bottom:1rem"><span class="badge mastered">★ ' + counts.mastered + ' mastered</span><span class="badge practising">◐ ' + counts.practising + ' practising</span><span class="badge learning">◔ ' + counts.learning + ' learning</span><span class="badge new">○ ' + counts.new + ' not started</span></div>' +
      '<div class="chips" role="group" aria-label="Filter skills" style="margin-bottom:1rem">' + domains.map(function (d, i) { return '<button class="chip" data-domain="' + d + '" aria-pressed="' + (i === 0) + '">' + (dl[d] || d) + '</button>'; }).join('') + '</div>' +
      '<div class="grid two" id="strands">' + Object.keys(strands).map(function (k) {
        var arr = strands[k], m = arr.filter(function (s) { return LGP.stage(v.skills[s.id]).id === 'mastered'; }).length;
        return '<section class="card" data-d="' + esc(k.split('|')[0]) + '"><details class="strand"' + (openFirst++ < 2 ? ' open' : '') + '><summary><span>' + esc(k.split('|')[1]) + '</span><span class="badge mastered">★ ' + m + ' of ' + arr.length + '</span></summary>' + skillList(v, arr) + '</details></section>';
      }).join('') + '</div><p class="muted small">Mastered means remembered correctly on separate days, not just once. Codes are the matching Common Core kindergarten standards.</p>';
  }
  function trendsTab(v) {
    return '<div class="chips" role="group" aria-label="Date range" style="margin-bottom:1rem"><button class="chip" data-range="14" aria-pressed="true">Last 14 days</button><button class="chip" data-range="30" aria-pressed="false">Last 30 days</button></div><div id="trendBody">' + trendBody(v, 14) + '</div>';
  }
  function trendBody(v, n) {
    var days = LGP.lastNDays(v.days, n);
    var acc = days.map(function (d) { var s = LGP.sumSkills([d]); return { day: d.day, value: s.accuracy }; });
    var bySkill = {};
    days.forEach(function (d) { Object.keys(d.skills || {}).forEach(function (k) { var x = bySkill[k] || (bySkill[k] = { a: 0, c: 0 }); x.a += d.skills[k].attempts | 0; x.c += d.skills[k].correct | 0; }); });
    var practised = Object.keys(bySkill).sort(function (a, b) { return bySkill[b].a - bySkill[a].a; });
    return '<div class="grid two"><section class="card"><h2>Minutes per day</h2><p class="muted small">Dashed line: the session length you set (' + v.child.settings.session_minutes + ' min).</p>' + barChart(days, v.child.settings.session_minutes) + '</section>' +
      '<section class="card"><h2>Right first time</h2><p class="muted small">Share of answers right on the first try, on days played.</p>' + lineChart(acc) + '</section></div>' +
      '<section class="card" style="margin-top:1rem"><h2>Most practised in this period</h2>' + (practised.length ? '<div class="tablewrap"><table><thead><tr><th scope="col">Skill</th><th scope="col">Tries</th><th scope="col">Right</th></tr></thead><tbody>' +
        practised.slice(0, 8).map(function (k) { return '<tr><td>' + esc(LGP.skillById(k).label) + '</td><td>' + bySkill[k].a + '</td><td>' + LGP.accuracy(bySkill[k].a, bySkill[k].c) + '%</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">Nothing played in this period.</p>') + '</section>' +
      '<details class="card" style="margin-top:1rem"><summary>Show the numbers as a table</summary><div class="tablewrap"><table><thead><tr><th scope="col">Day</th><th scope="col">Minutes</th><th scope="col">Sessions</th><th scope="col">Stars</th><th scope="col">Right first time</th></tr></thead><tbody>' +
        days.slice().reverse().map(function (d, i) { var a = acc[days.length - 1 - i].value; return '<tr><td>' + fmtDay(d.day) + '</td><td>' + (d.minutes | 0) + '</td><td>' + (d.sessions | 0) + '</td><td>' + (d.stars | 0) + '</td><td>' + (a == null ? '—' : a + '%') + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
  }
  function recItem(r, c) {
    var kinds = { goal: 'Goal', support: 'Needs support', habit: 'Routine', advance: 'Ready to move on', review: 'Review' };
    var btn = '';
    if (r.action === 'focus' && r.skillId && (c.settings.focus_areas || []).indexOf(r.skillId) < 0) btn = '<button class="btn ghost" data-focus="' + esc(r.skillId) + '">Make it a focus area</button>';
    else if (r.action === 'offline') btn = '<a class="btn ghost" href="#/child/' + encodeURIComponent(c.id) + '/offline">Offline play ideas</a>';
    else if (r.action === 'settings') btn = '<a class="btn ghost" href="#/child/' + encodeURIComponent(c.id) + '/settings">Adjust the goal</a>';
    else if (r.action === 'app') btn = '<a class="btn ghost" href="../index.html">Open the kids’ app</a>';
    return '<div class="rec"><span class="kind">' + (kinds[r.kind] || '') + '</span><h3>' + esc(r.title) + '</h3><p class="muted">' + esc(r.why) + '</p>' + (btn ? '<div>' + btn + '</div>' : '') + '</div>';
  }
  function nextTab(v) {
    var recs = LGP.recommendations(v);
    return '<p class="muted">Ranked by what matters most right now. Each one says why.</p>' + (recs.length ? '<ul class="recs">' + recs.map(function (r) { return '<li class="card">' + recItem(r, v.child) + '</li>'; }).join('') + '</ul>' : '<div class="card empty"><div class="big" aria-hidden="true">✅</div><p>Everything is on track. Keep the routine going.</p></div>');
  }
  function offlineTab(v) {
    var ideas = LGP.offlineIdeas(v, 6);
    return '<div class="row spread noprint"><p class="muted" style="margin:0">Hands-on play for the skills that need it most. A few minutes counts.</p><button class="btn ghost" id="printIdeas">Print</button></div>' +
      '<div class="ideas" style="margin-top:1rem">' + ideas.map(function (x) {
        return '<article class="card idea"><div class="for">For: ' + esc(LGP.skillById(x.skillId).label) + ' · about ' + x.minutes + ' min</div><h3>' + esc(x.title) + '</h3><p>' + esc(x.how) + '</p><p class="small muted">You need: ' + esc(x.materials) + '</p></article>';
      }).join('') + '</div>';
  }

  // ---------- Charts (inline SVG, hover + keyboard tooltips, table fallback in Trends) ----------
  function barChart(days, goal, compact) {
    var W = 640, H = compact ? 180 : 220, L = 34, B = 26, T = 10, max = Math.max(goal || 0, 5, Math.max.apply(null, days.map(function (d) { return d.minutes | 0; })));
    max = Math.ceil(max / 5) * 5;
    var bw = (W - L) / days.length, y = function (m) { return T + (H - T - B) * (1 - m / max); };
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Minutes played per day, last ' + days.length + ' days"><g class="grid">';
    [0, max / 2, max].forEach(function (g) { s += '<line x1="' + L + '" x2="' + W + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 6) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + '</text>'; });
    s += '</g>';
    days.forEach(function (d, i) {
      var m = d.minutes | 0, x = L + i * bw + bw * 0.18, w = bw * 0.64, top = y(m), h = Math.max(0, y(0) - top);
      var label = fmtDay(d.day) + ': ' + m + ' min' + (d.sessions ? ', ' + d.sessions + ' session' + (d.sessions > 1 ? 's' : '') : '');
      s += '<rect class="hit" x="' + (L + i * bw) + '" y="' + T + '" width="' + bw + '" height="' + (H - T - B) + '" tabindex="0" data-tip="' + esc(label) + '"><title>' + esc(label) + '</title></rect>';
      s += '<path class="bar' + (m ? '' : ' zero') + '" d="M' + x + ',' + (top + h) + 'v' + (-Math.max(0, h - 4)) + 'q0,-4 4,-4h' + (w - 8) + 'q4,0 4,4v' + Math.max(0, h - 4) + 'z"/>';
      if (days.length <= 14 || i % 5 === 0 || i === days.length - 1) s += '<text x="' + (L + i * bw + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + new Date(d.day + 'T12:00:00').getDate() + '</text>';
    });
    if (goal) s += '<line class="goal" x1="' + L + '" x2="' + W + '" y1="' + y(goal) + '" y2="' + y(goal) + '"/>';
    return s + '</svg>';
  }
  function lineChart(points) {
    var W = 640, H = 220, L = 40, B = 26, T = 10, n = points.length;
    var x = function (i) { return L + (W - L - 10) * (n > 1 ? i / (n - 1) : 0.5); }, y = function (v) { return T + (H - T - B) * (1 - v / 100); };
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Percent right first time per day"><g class="grid">';
    [0, 50, 100].forEach(function (g) { s += '<line x1="' + L + '" x2="' + W + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 6) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + '%</text>'; });
    s += '</g>';
    var path = '', any = false;
    points.forEach(function (p, i) { if (p.value == null) return; path += (any ? 'L' : 'M') + x(i) + ',' + y(p.value); any = true; });
    if (any) s += '<path class="line" d="' + path + '"/>';
    points.forEach(function (p, i) {
      if (n <= 14 || i % 5 === 0 || i === n - 1) s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + new Date(p.day + 'T12:00:00').getDate() + '</text>';
      if (p.value == null) return;
      var label = fmtDay(p.day) + ': ' + p.value + '% right first time';
      s += '<circle class="hit" cx="' + x(i) + '" cy="' + y(p.value) + '" r="14" tabindex="0" data-tip="' + esc(label) + '"><title>' + esc(label) + '</title></circle><circle class="dot" cx="' + x(i) + '" cy="' + y(p.value) + '" r="4.5"/>';
    });
    if (!any) s += '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle">No answers in this period</text>';
    return s + '</svg>';
  }
  var tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true'); document.body.appendChild(tip);
  function showTip(el, cx, cy) { tip.textContent = el.getAttribute('data-tip'); tip.style.display = 'block'; tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 8, cx + 12) + 'px'; tip.style.top = (cy - 36) + 'px'; }
  document.addEventListener('mousemove', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) showTip(t, e.clientX, e.clientY); else tip.style.display = 'none'; });
  document.addEventListener('focusin', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) { var r = t.getBoundingClientRect(); showTip(t, r.left + r.width / 2, r.top); } else tip.style.display = 'none'; });

  function wireChild(v, tab) {
    $$('[data-focus]').forEach(function (b) {
      b.onclick = async function () {
        var c = JSON.parse(JSON.stringify(v.child));
        c.settings.focus_areas = (c.settings.focus_areas || []).concat([b.dataset.focus]).slice(-3);
        b.disabled = true;
        await store.saveChild(c);
        toast(LGP.skillById(b.dataset.focus).label + ' is now a focus area');
        render();
      };
    });
    if (tab === 'skills') $$('[data-domain]').forEach(function (b) {
      b.onclick = function () {
        $$('[data-domain]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        $$('#strands > section').forEach(function (s) { s.hidden = b.dataset.domain !== 'all' && s.dataset.d !== b.dataset.domain; });
      };
    });
    if (tab === 'trends') $$('[data-range]').forEach(function (b) {
      b.onclick = function () { $$('[data-range]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); $('#trendBody').innerHTML = trendBody(v, +b.dataset.range); };
    });
    var p = $('#printIdeas'); if (p) p.onclick = function () { window.print(); };
    if (tab === 'overview') { wireCheer(v); wireTrophy(v); }
    var cv = $('#csv');
    if (cv) cv.onclick = function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([activityCsv(v)], { type: 'text/csv' }));
      a.download = (v.child.display_name || 'child').replace(/[^\w-]+/g, '-') + '-activity-' + LGP.today() + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
    };
    if (tab === 'theme') $$('[data-quicktheme]').forEach(function (b) {
      b.onclick = async function () {
        var id = b.dataset.quicktheme;
        if (id === v.child.theme) return toast(theme(id).label + ' is already on');
        var c = JSON.parse(JSON.stringify(v.child));
        c.theme = id; c.settings.theme_at = Date.now();
        $$('[data-quicktheme]').forEach(function (x) { x.disabled = true; });
        try {
          v.child = await store.saveChild(c);
          toast('Theme changed to ' + theme(id).label);
          render();
        } catch (err) { $$('[data-quicktheme]').forEach(function (x) { x.disabled = false; }); toast(err.message); }
      };
    });
    if (tab === 'rewards') {
      var saveSettings = async function (fn, msg) {
        var c = JSON.parse(JSON.stringify(v.child));
        fn(c.settings);
        try { await store.saveChild(c); toast(msg); render(); } catch (err) { toast(err.message); }
      };
      $$('[data-given]').forEach(function (b) {
        b.onclick = function () {
          b.disabled = true;
          saveSettings(function (s) { s.rewards_given = Object.assign({}, s.rewards_given); s.rewards_given[b.dataset.given] = Date.now(); }, 'Marked as handed over');
        };
      });
      var pf = $('#planForm');
      if (pf) pf.onsubmit = function (e) {
        e.preventDefault();
        if (store.mode === 'demo') return;
        var tiers = {};
        $$('[data-tier]').forEach(function (i) { var x = i.value.trim().slice(0, 40); if (x) tiers[i.dataset.tier] = x; });
        var every = $('#pzEvery').value.trim().slice(0, 40);
        saveSettings(function (s) { s.rewards_plan = { every: every || LGP.rewardsSummary(v.child).defaults.every, tiers: tiers }; s.rewards_plan_at = Date.now(); }, 'Prizes saved');
      };
      var pd = $('#planDefault');
      if (pd) pd.onclick = function () {
        var d = LGP.rewardsSummary(v.child).defaults;
        saveSettings(function (s) { s.rewards_plan = { every: d.every, tiers: Object.assign({}, d.tiers) }; s.rewards_plan_at = Date.now(); }, 'Suggested prizes back on');
      };
    }
  }

  // ---------- Child settings (also "Add a child") ----------
  async function childSettings(id) {
    var c;
    if (id) { var v = await store.loadView(id); if (!v) return go('#/family'); c = v.child; }
    else {
      if (store.mode === 'device') return go('#/family');
      if (!(await store.listChildren()).length && await learnerHere()) return;
      c = LGP.withDefaults({ theme: 'cars', avatar: '🚗', age_band: 'k' });
    }
    editing = JSON.parse(JSON.stringify(c));
    var s = editing.settings, band = editing.age_band;
    var prefs = LGP.appPrefs(c), prefs0 = JSON.stringify(prefs);
    var skillOpts = LGP.skills().filter(function (x) { return !x.ageBand || x.ageBand === band; });
    if (!skillOpts.length) skillOpts = LGP.skills();
    var seg = function (name, vals, cur, fmt) { return '<div class="seg" role="radiogroup" aria-label="' + esc(name) + '">' + vals.map(function (x) { return '<button type="button" role="radio" data-seg="' + esc(name) + '" data-v="' + x + '" aria-checked="' + (String(x) === String(cur)) + '">' + (fmt ? fmt(x) : x) + '</button>'; }).join('') + '</div>'; };
    var html = (id ? (LGCloud.schoolAge(c) ? schoolHeader(c, 'settings') : childHeader(c, 'settings')) : '<h1>Add a child</h1><p class="muted">Only what the app needs. No birthdate, photo or last name.</p>') +
      '<div class="chips subnav" role="group" aria-label="Settings sections"><button type="button" class="chip" data-sub="profile" aria-pressed="true">Profile & theme</button><button type="button" class="chip" data-sub="learning" aria-pressed="false">Sessions</button><button type="button" class="chip" data-sub="goals" aria-pressed="false">Focus & goals</button></div>' +
      '<form id="settingsForm" novalidate data-sub><div class="grid two">' +
      '<section class="card" data-group="profile"><h2>Profile</h2>' +
      '<div class="field"><label for="dname">First name or nickname <span class="hint">(optional, shown in the app)</span></label><input id="dname" type="text" maxlength="24" autocomplete="off" value="' + esc(editing.display_name) + '"></div>' +
      '<div class="field"><label id="avl">Picture</label><div class="avatars" role="radiogroup" aria-labelledby="avl">' + LGP.AVATARS.map(function (a) { return '<button type="button" class="av" role="radio" data-av="' + a + '" aria-checked="' + (a === editing.avatar) + '" aria-label="' + a + '">' + a + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label for="band">Age or grade</label><select id="band"><optgroup label="Kids’ app">' + LGP.AGE_BANDS.map(function (b) { return '<option value="' + b.id + '"' + (b.id === band ? ' selected' : '') + '>' + b.label + '</option>'; }).join('') + '</optgroup><optgroup label="School: lessons, tests and skills check">' + LGP.SCHOOL_GRADES.map(function (g) { return '<option value="' + g.id + '"' + (g === LGP.schoolGrade(c) ? ' selected' : '') + '>' + g.label + '</option>'; }).join('') + '</optgroup></select><p class="hint" id="schoolHint" style="margin-top:.4rem" hidden>3rd grade and up learn in School, not the kids’ app. Pick the grade they are working at.</p></div></section>' +
      '<section class="card" data-group="profile"><h2>Theme</h2>' + (id ? '<details id="themePick"><summary>' + esc(theme(editing.theme).emoji + ' ' + theme(editing.theme).label) + ' · <u>change</u></summary>' : '') + '<p class="muted small">Changes the pictures, colours and characters in the kids’ app. Any child can pick any theme.</p><div class="themes" role="radiogroup" aria-label="Theme">' +
      LGP.themeChoices(editing.theme, E.bibleStories()).map(function (t) { return '<button type="button" class="theme' + (t.bible ? ' bible' : '') + '" role="radio" data-theme="' + t.id + '" aria-checked="' + (t.id === editing.theme) + '"><span class="sw" style="background:' + t.color + '22" aria-hidden="true">' + t.emoji + '</span>' + t.label + '</button>'; }).join('') + '</div>' + (id ? '</details>' : '') + '</section>' +
      '<section class="card" data-group="learning"><h2>Sessions</h2>' +
      '<div class="field"><label>Session length</label>' + seg('session_minutes', [5, 10, 15, 20], s.session_minutes, function (x) { return x + ' min'; }) + '<p class="hint" style="margin-top:.4rem">The app ends each session with a finish line after this long. 10 minutes suits most 5-year-olds.</p></div>' +
      '<div class="field"><label>Days per week goal</label>' + seg('daily_goal_days', [3, 4, 5, 6, 7], s.daily_goal_days) + '</div>' +
      '<div class="field"><label class="check"><input type="checkbox" id="quiet"' + (s.quiet_hours ? ' checked' : '') + '> Quiet hours (the app says "time to rest")</label><div class="row" id="quietTimes"' + (s.quiet_hours ? '' : ' hidden') + '><div style="flex:1"><label for="qs" class="hint">From</label><input id="qs" type="time" value="' + esc(s.quiet_hours ? s.quiet_hours.start : '19:30') + '"></div><div style="flex:1"><label for="qe" class="hint">Until</label><input id="qe" type="time" value="' + esc(s.quiet_hours ? s.quiet_hours.end : '07:00') + '"></div></div></div>' +
      '<label class="check"><input type="checkbox" id="hints"' + (s.audio_hints ? ' checked' : '') + '> Spoken hints after a wrong answer</label>' +
      (id ? '<div class="field" style="margin-top:1rem"><label>Voice speed</label><div class="seg" role="radiogroup" aria-label="Voice speed">' + [[0.7, 'Slow'], [0.85, 'Normal'], [1, 'Quick']].map(function (x) { return '<button type="button" role="radio" data-appref="rate" data-v="' + x[0] + '" aria-checked="' + (prefs.rate === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="field"><label>Sound effects</label><div class="seg" role="radiogroup" aria-label="Sound effects">' + [[true, 'On'], [false, 'Off']].map(function (x) { return '<button type="button" role="radio" data-appref="sound" data-v="' + x[0] + '" aria-checked="' + (prefs.sound === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div><p class="hint" style="margin-top:.4rem">Also in the kids’ app under Grown-ups → Settings; the latest change wins.</p></div>' : '') + '</section>' +
      '<section class="card" data-group="goals"><h2>Focus areas <span class="hint">(up to 3)</span></h2><p class="muted small">Focus skills come up in every session until they are mastered.</p><div class="chips" role="group" aria-label="Focus areas">' +
      skillOpts.map(function (x) { return '<button type="button" class="chip" data-fa="' + x.id + '" aria-pressed="' + ((s.focus_areas || []).indexOf(x.id) >= 0) + '">' + esc(x.label) + '</button>'; }).join('') + '</div></section>' +
      '<section class="card" data-group="goals"><h2>Goals</h2><p class="muted small">Set a date to master a skill. Next steps warn you early if a goal is at risk.</p><div id="goals"></div>' +
      '<div class="row" style="margin-top:.75rem"><div style="flex:2;min-width:180px"><label for="gskill" class="hint">Skill</label><select id="gskill">' + skillOpts.map(function (x) { return '<option value="' + x.id + '">' + esc(x.label) + '</option>'; }).join('') + '</select></div><div style="flex:1;min-width:140px"><label for="gdate" class="hint">By</label><input id="gdate" type="date" value="' + LGP.iso(Date.now() + 28 * 86400000) + '"></div><button type="button" class="btn ghost" id="addGoal" style="align-self:flex-end">Add goal</button></div></section>' +
      '</div><div class="savebar"><a class="btn ghost" href="' + (id ? '#/child/' + encodeURIComponent(id) + '/overview' : '#/family') + '">Cancel</a><button class="btn primary" id="save">' + (id ? 'Save changes' : 'Add child') + '</button></div></form>' +
      (id ? '<section class="card danger-zone" style="margin-top:1rem"><h2>Reset or delete</h2>' + profileActions(c) + '</section>' : '');
    paint(html, id ? nameOf(c) + ' · Settings' : 'Add a child');
    drawGoals();
    var showGroup = function (g) {
      $$('[data-sub]').forEach(function (x) { if (x.dataset.sub) x.setAttribute('aria-pressed', x.dataset.sub === g); });
      $$('section[data-group]').forEach(function (sec) { sec.style.display = sec.dataset.group === g ? '' : 'none'; });
    };
    $$('.subnav [data-sub]').forEach(function (b) { b.onclick = function () { showGroup(b.dataset.sub); }; });
    // School learners have no kids'-app theme, sessions or games: only the profile applies.
    var bandChanged = function () {
      var school = /^g\d/.test($('#band').value);
      showGroup('profile'); $('.subnav').classList.toggle('gone', school); $('#schoolHint').hidden = !school;
      $$('#settingsForm section[data-group]').forEach(function (x, i) { if (i) x.classList.toggle('gone', school); });
    };
    $('#band').onchange = bandChanged; bandChanged();
    $$('[data-av]').forEach(function (b) { b.onclick = function () { editing.avatar = b.dataset.av; $$('[data-av]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); }; });
    $$('[data-theme]').forEach(function (b) { b.onclick = function () { editing.theme = b.dataset.theme; $$('[data-theme]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); }; });
    $$('[data-seg]').forEach(function (b) { b.onclick = function () { editing.settings[b.dataset.seg] = +b.dataset.v; $$('[data-seg="' + b.dataset.seg + '"]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); }; });
    $$('[data-fa]').forEach(function (b) {
      b.onclick = function () {
        var fa = editing.settings.focus_areas = editing.settings.focus_areas || [], i = fa.indexOf(b.dataset.fa);
        if (i >= 0) fa.splice(i, 1);
        else { if (fa.length >= 3) { toast('Up to 3 focus areas. Remove one first.'); return; } fa.push(b.dataset.fa); }
        b.setAttribute('aria-pressed', i < 0);
      };
    });
    $$('[data-appref]').forEach(function (b) { b.onclick = function () { var k = b.dataset.appref; prefs[k] = k === 'rate' ? +b.dataset.v : b.dataset.v === 'true'; $$('[data-appref="' + k + '"]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); }; });
    $('#quiet').onchange = function () { $('#quietTimes').hidden = !this.checked; };
    $('#addGoal').onclick = function () {
      var sid = $('#gskill').value, by = $('#gdate').value;
      if (!by) return toast('Pick a date');
      editing.settings.goals = (editing.settings.goals || []).filter(function (g) { return g.skill_id !== sid; }).concat([{ skill_id: sid, target: 'mastered', by: by }]);
      drawGoals(); toast('Goal added. Save to keep it.');
    };
    wireProfileActions(function () { go('#/children'); }, function () { go('#/child/' + encodeURIComponent(id) + '/overview'); });
    $('#settingsForm').onsubmit = async function (e) {
      e.preventDefault();
      editing.display_name = $('#dname').value.trim().slice(0, 24);
      var sg = LGP.SCHOOL_GRADES.filter(function (g) { return g.id === $('#band').value; })[0];
      editing.age_band = sg ? sg.band : $('#band').value;
      if (sg) editing.settings.school_grade = sg.id; else delete editing.settings.school_grade;
      editing.settings.audio_hints = $('#hints').checked;
      editing.settings.quiet_hours = $('#quiet').checked ? { start: $('#qs').value || '19:30', end: $('#qe').value || '07:00' } : null;
      if (id && editing.theme !== c.theme) editing.settings.theme_at = Date.now(); // tells the kids' app a grown-up changed it
      if (id && JSON.stringify(prefs) !== prefs0) { editing.settings.app_prefs = prefs; editing.settings.app_prefs_at = Date.now(); }
      var btn = $('#save'); btn.disabled = true;
      try {
        var saved = await store.saveChild(editing);
        // The learner's own sign-in shows this name and grade.
        if (store.mode === 'cloud' && editing.settings.student_email) await LGCloud.linkStudent(saved.id, editing.settings.student_email).catch(function () {});
        toast(id ? 'Saved' : nameOf(saved) + ' was added');
        go('#/child/' + encodeURIComponent(saved.id) + '/overview');
      } catch (err) { btn.disabled = false; toast(err.message); }
    };
  }
  function drawGoals() {
    var g = editing.settings.goals || [];
    $('#goals').innerHTML = g.length ? g.map(function (x, i) {
      return '<div class="goal-row"><span>Master <b>' + esc(LGP.skillById(x.skill_id).label) + '</b></span><span class="muted small">by ' + fmtDay(x.by, { month: 'short', day: 'numeric', year: 'numeric' }) + '</span><button type="button" class="btn link" data-rmgoal="' + i + '" aria-label="Remove goal for ' + esc(LGP.skillById(x.skill_id).label) + '">Remove</button></div>';
    }).join('') : '<p class="muted small">No goals yet.</p>';
    $$('[data-rmgoal]').forEach(function (b) { b.onclick = function () { editing.settings.goals.splice(+b.dataset.rmgoal, 1); drawGoals(); }; });
  }

  // ---------- Weekly report ----------
  async function report(id) {
    var v = await store.loadView(decodeURIComponent(id || ''));
    if (!v) return go('#/family');
    if (LGCloud.schoolAge(v.child)) return go('#/child/' + encodeURIComponent(id) + '/overview');
    var c = v.child, w = LGP.weekStats(v), recs = LGP.recommendations(v).slice(0, 3), ideas = LGP.offlineIdeas(v, 2);
    var wk = LGP.lastNDays(v.days, 7), changed = {};
    wk.forEach(function (d) { Object.keys(d.skills || {}).forEach(function (k) { changed[k] = 1; }); });
    var list = Object.keys(changed).map(LGP.skillById).sort(function (a, b) { return a.order - b.order; });
    paint('<div class="report stack"><div class="row spread noprint"><a href="#/child/' + encodeURIComponent(c.id) + '/overview">← Back</a><button class="btn primary" id="print">Print or save as PDF</button></div>' +
      '<div class="card"><h1>' + esc(possessive(c)) + ' week</h1><p class="muted">' + fmtDay(wk[0].day, { month: 'long', day: 'numeric' }) + ' to ' + fmtDay(wk[6].day, { month: 'long', day: 'numeric', year: 'numeric' }) + '</p>' +
      '<div class="kpis">' + kpi('Minutes', w.minutes, 'goal ' + w.goalMinutes) + kpi('Days played', w.daysPlayed + ' of 7', 'goal ' + w.goalDays) + kpi('Right first time', w.accuracy == null ? '—' : w.accuracy + '%', w.attempts + ' answers') + kpi('Skills mastered', w.mastered, 'in total') + '</div></div>' +
      '<div class="card"><h2>Skills practised this week</h2>' + skillList(v, list) + '</div>' +
      '<div class="card"><h2>Next steps</h2>' + (recs.length ? '<ol>' + recs.map(function (r) { return '<li><b>' + esc(r.title) + '.</b> ' + esc(r.why) + '</li>'; }).join('') + '</ol>' : '<p>On track.</p>') + '</div>' +
      '<div class="card"><h2>Try at home</h2><ul>' + ideas.map(function (x) { return '<li><b>' + esc(x.title) + '</b> (' + esc(LGP.skillById(x.skillId).label) + '): ' + esc(x.how) + '</li>'; }).join('') + '</ul></div></div>', possessive(c) + ' week');
    $('#print').onclick = function () { window.print(); };
  }

  // ---------- Account & privacy ----------
  // ---------- Manage children: one place to see, edit, reset and delete every child profile ----------
  // Pattern from ABCmouse (Parent Section > Settings > child > Delete Profile, then confirm) and Khan Academy
  // ("Your children" > child > settings): a list of every child, each with edit, reset and delete, and a confirm step.
  function crumbs(list) {
    return '<nav class="crumbs noprint" aria-label="Breadcrumb"><ol>' + list.map(function (x) {
      return '<li>' + (x[0] ? '<a href="' + x[0] + '">' + esc(x[1]) + '</a>' : '<span aria-current="page">' + esc(x[1]) + '</span>') + '</li>';
    }).join('') + '</ol></nav>';
  }
  function sameName(a, b) { return (a.display_name || '').trim().toLowerCase() === (b.display_name || '').trim().toLowerCase(); }
  function hasDup(kids) { return kids.some(function (k, i) { return k.display_name && kids.some(function (o, j) { return j !== i && sameName(k, o); }); }); }
  function dupNote(kids) {
    if (!hasDup(kids)) return '';
    return '<div class="card warnbox" role="status"><b>Two profiles have the same name.</b> If one was made by mistake, <a href="#/children">open Manage children</a> to compare them and delete the extra one.</div>';
  }
  function profileActions(c) {
    if (store.mode === 'device') return '<p class="muted small">Children on this tablet are reset or removed in the kids’ app: open it, tap Grown-ups, then Children.</p><a class="btn ghost" href="../index.html#grownups">Open Grown-ups in the kids’ app</a>';
    // Resetting is for the kids' app. School work also lives on the learner's devices, and a new skills check starts fresh anyway.
    return '<div class="actions">' +
      (LGCloud.schoolAge(c) ? '' : '<div class="action"><div><b>Reset progress</b><p class="muted small">Starts ' + esc(nameOf(c)) + ' over from the beginning: skills, stars, prizes and history. Name, theme and settings stay.</p></div><button type="button" class="btn ghost" data-reset="' + esc(c.id) + '" data-name="' + esc(nameOf(c)) + '">Reset progress</button></div>') +
      ('<div class="action"><div><b>Delete profile</b><p class="muted small">Removes ' + esc(nameOf(c)) + ' and all of their progress from every device. This can’t be undone.</p></div><button type="button" class="btn danger" data-delete="' + esc(c.id) + '" data-name="' + esc(nameOf(c)) + '">Delete ' + esc(nameOf(c)) + '</button></div>') +
      '</div>';
  }
  function wireProfileActions(afterDelete, afterReset) {
    $$('[data-reset]').forEach(function (b) {
      b.onclick = function () {
        var n = b.dataset.name;
        confirmBox('Reset ' + n + '’s progress?', 'Skills, stars, prizes and history go back to the start on every device. The profile, theme and settings stay. This can’t be undone.', 'Reset progress', async function () {
          try { await store.resetChild(b.dataset.reset); toast(n + ' starts fresh'); afterReset(); } catch (e) { toast(e.message); }
        });
      };
    });
    $$('[data-delete]').forEach(function (b) {
      b.onclick = function () {
        var n = b.dataset.name;
        confirmBox('Delete ' + n + '?', 'This deletes the profile and all of its progress from every device. This can’t be undone.', 'Delete ' + n, async function () {
          try { await store.deleteChild(b.dataset.delete); toast(n + ' was deleted'); afterDelete(); } catch (e) { toast(e.message); }
        });
      };
    });
  }
  async function manageChildren() {
    paint(LOADING, 'Manage children'); watchLoading();
    var kids = await store.listChildren();
    var views = (await Promise.all(kids.map(function (k) { return safeView(k); }))).filter(Boolean);
    var active = LGCloud.activeChild();
    var all = views.map(function (v) { return v.child; });
    var rows = views.map(function (v) {
      var c = v.child, t = theme(c.theme), mins = v.days.reduce(function (a, d) { return a + (d.minutes | 0); }, 0);
      var last = v.days.filter(function (d) { return (d.minutes | 0) || (d.sessions | 0); }).map(function (d) { return d.day; }).sort().pop();
      var started = Object.keys(v.skills).filter(function (k) { return v.skills[k].attempts; }).length;
      var dup = c.display_name && all.some(function (o) { return o !== c && sameName(o, c); });
      var band = LGP.gradeText(c);
      var facts = [t.emoji + ' ' + t.label, band, c.created_at ? 'added ' + fmtDay(String(c.created_at).slice(0, 10), { month: 'short', day: 'numeric', year: 'numeric' }) : '',
        last ? 'last played ' + fmtDay(last) : 'not played yet', mins + ' min in the last 60 days', started + ' skill' + (started === 1 ? '' : 's') + ' started'].filter(Boolean);
      if (LGCloud.schoolAge(c)) facts = [band, 'learns in School', facts[2]].filter(Boolean);
      return '<li class="card mkid' + (dup ? ' dup' : '') + '"><div class="row"><div class="avatar" style="background:' + t.color + '22" aria-hidden="true">' + esc(c.avatar) + '</div><div class="grow"><h2>' + esc(nameOf(c)) + '</h2>' +
        (dup ? '<span class="badge learning">Same name as another profile</span> ' : '') + (active && active.id === c.id ? '<span class="badge practising">Linked on this device</span>' : '') +
        '<p class="muted small">' + facts.map(esc).join(' · ') + '</p></div></div>' +
        '<div class="row mbtns"><a class="btn ghost" href="#/child/' + encodeURIComponent(c.id) + '/overview">View progress</a><a class="btn ghost" href="#/child/' + encodeURIComponent(c.id) + '/settings">Edit name & settings</a>' +
        (store.mode === 'device' ? '' : (LGCloud.schoolAge(c) ? '' : '<button type="button" class="btn ghost" data-reset="' + esc(c.id) + '" data-name="' + esc(nameOf(c)) + '">Reset progress</button>') + '<button type="button" class="btn danger" data-delete="' + esc(c.id) + '" data-name="' + esc(nameOf(c)) + '">Delete</button>') + '</div></li>';
    }).join('');
    paint(crumbs([['#/family', 'Family'], [null, 'Manage children']]) +
      '<div class="row spread"><h1>Manage children</h1>' + (store.mode !== 'device' ? '<a class="btn primary" href="#/add">+ Add a child</a>' : '') + '</div>' +
      '<p class="muted">Edit a name or theme, start a child over, or delete a profile you don’t need. Reset and delete ask you to confirm first.</p>' +
      (hasDup(all) ? '<div class="card warnbox" role="status"><b>Made the same child twice?</b> Compare the profiles marked “Same name”. Keep the one with more minutes and skills started, and delete the other.</div>' : '') +
      (rows ? '<ul class="mkids">' + rows + '</ul>' : '<div class="card empty"><div class="big" aria-hidden="true">👋</div><h2>No children yet</h2><a class="btn primary" href="#/add">Add a child</a></div>') +
      (store.mode === 'device' ? '<div class="card">' + profileActions({}) + '</div>' : ''), 'Manage children');
    wireProfileActions(function () { render(); }, function () { render(); });
  }
  async function account() {
    var cloud = store.mode === 'cloud', user = cloud ? await LGCloud.currentUser().catch(function () { return null; }) : null;
    paint('<h1>Account</h1><div class="grid two">' +
      '<section class="card"><h2>' + (cloud ? 'Signed in' : store.mode === 'demo' ? 'Demo' : 'This device') + '</h2>' +
      (cloud ? '<p>' + esc(user && user.email) + '</p><p class="muted small">Signed in with Google. Your password and security settings are managed in your Google account.</p><div class="row"><button class="btn ghost" id="signout">Sign out</button></div>'
             : '<p class="muted">' + (store.mode === 'demo' ? 'Sample data only. Nothing is saved.' : 'Progress shown here is saved on this device only.') + '</p><button class="btn ghost" id="leave">' + (store.mode === 'demo' ? 'Leave the demo' : 'Close parent view') + '</button>' + (LGCloud.enabled() && store.mode === 'device' ? ' <a class="btn primary" href="#/signin">Sign in with Google</a>' : '')) +
      (cloud ? '<p class="small muted" style="margin-top:1rem">' + (LGCloud.pendingCount() ? LGCloud.pendingCount() + ' update(s) waiting to sync from this device.' : 'Everything on this device is synced.') + '</p>' : '') + '</section>' +
      '<section class="card"><h2>Your data</h2><p class="muted small">Download everything stored about your family, or delete it.</p><div class="row"><button class="btn ghost" id="export">Download my data</button>' +
      (cloud ? '<button class="btn danger" id="delAcct">Delete account</button>' : '') + '</div><p class="small" style="margin-top:.75rem"><a href="#/privacy">What we store and why</a></p></section></div>' +
      (store.mode === 'demo' ? '' : '<div style="margin-top:1rem">' + pinCard() + '</div>') +
      (cloud ? '<section class="card" id="famcard" style="margin-top:1rem"><h2>Family sharing</h2><p class="muted small">Loading…</p></section>' : '') +
      '<div style="margin-top:1rem">' + editionCard(false) + '</div>' + statsCard(), 'Account');
    wireEdition(); wireStats();
    if (cloud) familyCard();
    var ps = $('#pinset'); if (ps) ps.onclick = function () { LGGate.change(function () { toast('PIN saved'); render(); }); };
    var so = $('#signout'); if (so) so.onclick = async function () { await LGCloud.signOut(); setMode(null); toast('Signed out'); go('#/'); };
    var lv = $('#leave'); if (lv) lv.onclick = function () { setMode(null); go('#/'); };
    $('#export').onclick = async function () {
      var kids = await store.listChildren(), out = { exported_at: new Date().toISOString(), mode: store.mode, children: [] };
      for (var i = 0; i < kids.length; i++) { var v = await store.loadView(kids[i].id); var row = { profile: v.child, skills: v.skills, daily_activity: v.days }; if (LGCloud.schoolAge(v.child)) row.school = await schoolSummary(v.child); out.children.push(row); }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
      a.download = 'learning-garage-data-' + LGP.today() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      toast('Download started');
    };
    var da = $('#delAcct');
    if (da) da.onclick = async function () {
      var fam = await LGCloud.getFamily().catch(function () { return { owner: true }; });
      var shared = fam.owner && fam.parents && fam.parents.length > 1;
      confirmBox('Delete your account?', fam.owner
        ? 'This permanently deletes your account, every child profile and all progress' + (shared ? ', for every parent you share the family with' : '') + '. This can’t be undone.'
        : 'This removes your sign-in. The children and their progress stay with ' + (fam.ownerEmail || 'the parent who shared them') + '.', fam.owner ? 'Delete everything' : 'Delete my account', async function () {
        await LGCloud.deleteMyAccount(); setMode(null); toast('Your account was deleted'); go('#/');
      });
    };
  }
  // Anonymous usage counts (shared/metrics.js): on by default, a parent can turn them off for this device.
  function statsCard() {
    if (!window.LGMetrics) return '';
    var why = LGMetrics.why(), sys = why === 'browser_privacy_signal' || why === 'not_configured' || why === 'config_off' || why === 'localhost';
    return '<section class="card" id="statscard" style="margin-top:1rem"><h2>Anonymous usage stats</h2>' +
      '<p class="muted small">Counts like minutes played, which games and screens are used, and whether people come back. No names, no answers, no ads, nothing shared with other companies. It helps us fix and improve the app. <a href="#/privacy">Details</a></p>' +
      (sys ? '<p class="small">Off on this device' + (why === 'browser_privacy_signal' ? ' (your browser asks sites not to track).' : '.') + '</p>'
           : '<label class="check"><input type="checkbox" id="statsOn"' + (LGMetrics.optedOut() ? '' : ' checked') + '> Send anonymous usage stats from this device (kids’ app, parent site and study)</label>') + '</section>';
  }
  function wireStats() {
    var b = $('#statsOn');
    if (b) b.onchange = function () { LGMetrics.optOut(!b.checked); toast(b.checked ? 'Usage stats on for this device' : 'Usage stats off for this device'); };
  }
  // Lets a second parent (for example the other parent) see and manage the same children with their own Google account.
  async function familyCard() {
    var box = $('#famcard');
    if (!box) return;
    var f;
    try { f = await LGCloud.getFamily(); } catch (e) { box.innerHTML = '<h2>Family sharing</h2><p class="error">' + esc(e.message) + '</p>'; return; }
    var list = '<ul class="people">' + f.parents.map(function (p) {
      return '<li><span>' + esc(p.email || 'A parent') + (p.you ? ' <span class="muted">(you)</span>' : '') + (p.owner ? ' <span class="muted">· set up the family</span>' : '') + '</span>' +
        (f.owner && !p.owner ? '<button class="btn ghost" data-remove="' + esc(p.uid) + '" data-label="' + esc(p.email) + '">Remove</button>' : '') + '</li>';
    }).join('') + f.invites.map(function (e) {
      return '<li><span>' + esc(e) + ' <span class="muted">· invited, joins when they sign in</span></span>' + (f.owner ? '<button class="btn ghost" data-remove="' + esc(e) + '" data-label="' + esc(e) + '">Cancel</button>' : '') + '</li>';
    }).join('') + '</ul>';
    box.innerHTML = '<h2>Family sharing</h2>' + (f.owner
      ? '<p class="muted small">Add another parent or guardian. They sign in on this website with Google using the email you enter here, and then see and manage the same children and progress.</p>' + list +
        '<div id="famMsg" aria-live="polite"></div><div class="field"><label for="famEmail">Their Google email</label><div class="row"><input id="famEmail" type="email" autocomplete="off" placeholder="name@gmail.com"><button class="btn primary" id="famInvite">Invite</button></div></div>'
      : '<p class="muted small">You share this family with ' + esc(f.ownerEmail || 'another parent') + '. You both see and manage the same children and progress.</p>' + list +
        '<div id="famMsg" aria-live="polite"></div><button class="btn ghost" id="famLeave">Stop sharing this family</button>');
    var msg = $('#famMsg');
    var inv = $('#famInvite');
    if (inv) inv.onclick = async function () {
      var email = $('#famEmail').value.trim();
      inv.disabled = true; msg.innerHTML = '';
      try { await LGCloud.inviteParent(email); toast('Invited ' + email.toLowerCase()); familyCard(); }
      catch (e) { msg.innerHTML = '<p class="error">' + esc(e.message) + '</p>'; inv.disabled = false; }
    };
    $$('#famcard [data-remove]').forEach(function (b) {
      b.onclick = function () {
        confirmBox('Remove ' + b.dataset.label + '?', 'They will no longer see your children or their progress. You can invite them again later.', 'Remove', async function () {
          await LGCloud.removeParent(b.dataset.remove); toast('Removed'); familyCard();
        });
      };
    });
    var lv = $('#famLeave');
    if (lv) lv.onclick = function () {
      confirmBox('Stop sharing this family?', 'You will no longer see these children. Their progress stays with ' + (f.ownerEmail || 'the other parent') + '.', 'Stop sharing', async function () {
        await LGCloud.leaveFamily(); toast('You left the family'); go('#/family');
      });
    };
  }
  function privacy() {
    paint('<div class="card" style="max-width:760px;margin:0 auto"><h1>Privacy</h1>' +
      '<p>Learning Garage is a family learning app. It has no ads, no in-app purchases, no ad tracking and no third-party analytics.</p>' +
      '<h2>What we store</h2><ul><li><b>Parent account:</b> you sign in with your Google account. We keep your name and email from Google so you can see who is signed in; we never see your Google password. Accounts and data are kept on Google Firebase.</li><li><b>Each child:</b> an optional first name or nickname, an emoji picture, a theme, an age group, and the learning settings you choose.</li><li><b>Progress:</b> how many answers were tried and right per skill, mastery levels, and minutes and stars per day.</li><li><b>School (3rd grade and up):</b> grade, scores, skills check answers and results, how often a learner left the page during a test and how long answers took, and the Google email of a learner aged 13 or older if you add their sign-in.</li></ul>' +
      '<h2>What we never collect</h2><ul><li>No birthdate, last name, photo, voice recording, location, contacts, device identifiers or advertising identifiers.</li><li>Children under 13 never create an account or type an email. No learner of any age can chat with anyone.</li></ul>' +
      '<h2>Anonymous usage stats</h2><p>To fix problems and see what helps children learn, the app counts how it is used: minutes of use, which screens, games and courses are opened, how many questions are answered right on the first try, the kind of device (phone, tablet or computer), and whether a visitor came from a shared link. Each copy of the app is counted by a random number it makes for itself, so we can tell how many people return; it is not tied to a name, an account, a child or the device. These counts go only to our own database, are seen only by the developer, and are never sold or used for ads. Turn them off for a device under Account → Anonymous usage stats. Browsers that send “Global Privacy Control” or “Do Not Track” are never counted.</p>' +
      '<h2>Without an account</h2><p>If you don’t create an account, your child’s progress stays in the browser on your device; only the anonymous usage counts above are sent.</p>' +
      '<h2>Who can see it</h2><p>Only you, when signed in, and any other parent or guardian you invite under Account → Family sharing. A learner’s own sign-in opens only their school profile. Database rules make your family’s data readable only by those Google accounts. You can remove someone at any time.</p>' +
      '<h2>Your choices</h2><ul><li>Download all your data from Account → Download my data.</li><li>Delete a child from the child’s Settings, or delete your whole account from Account. Deletion removes all progress.</li></ul>' +
      '<p class="muted small">This page describes how the app works. Children’s privacy law (COPPA in the US) expects a parent to control a child’s data; that is why children under 13 have no accounts.</p>' +
      '<a class="btn ghost" href="#/">Back</a></div>', 'Privacy');
  }

  // ---------- Start ----------
  // Firebase restores a sign-in in the background (and finishes a redirect sign-in); show the family once it does.
  if (LGCloud.enabled()) LGCloud.ready().then(function (sess) {
    if (sess && (!store || store.mode !== 'cloud') && sessionStorage.getItem(MODE_KEY) !== 'demo') { setMode('cloud'); var r = location.hash.replace(/^#\/?/, ''); if (!r || r === 'signin' || r === 'welcome') go('#/family'); else render(); }
  });
  window.addEventListener('hashchange', render);
  render();
})();
