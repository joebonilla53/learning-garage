// Learning Garage Study (learn/): the adult study app. Screens only; the study logic is in learn/engine.js.
// Progress is saved on this device (localStorage "lgStudy:<course>") and, when the adult is signed in with Google,
// in Firebase under learners/{uid}/courses/{course} (shared/cloud.js). A small summary ("lgStudySummary") lets the
// parent site show "Your own study" without loading the courses.
(function () {
  'use strict';
  var S = window.LGStudy, Cloud = window.LGCloud;
  // The same screens also run Learning Garage School (school/): grade-level lessons and check-on-learning tests,
  // Pre-K to 12th grade. school/index.html sets window.LG_SITE before this file loads; learn/ leaves it unset.
  var SITE = window.LG_SITE || {}, SCHOOL = SITE.mode === 'school', SITE_NAME = SITE.name || 'Learning Garage Study';
  var SUMMARY_KEY = SITE.summaryKey || 'lgStudySummary';
  var main = document.getElementById('main');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Anonymous usage counts for the developer dashboard (shared/metrics.js): course, questions, exams, passes. No answers.
  function metric(name, n) { try { if (window.LGMetrics) LGMetrics.track(name, n); } catch (e) {} }
  function pct(x) { return Math.round((x || 0) * 100) + '%'; }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('show'); }, 2600); }
  function paint(html, title) { main.innerHTML = html; document.title = (title ? title + ' · ' : '') + SITE_NAME; main.focus({ preventScroll: true }); window.scrollTo(0, 0); }

  // ---------- Saving ----------
  // school/ keeps each learner's work apart (school/learners.js). No learner chosen, or learn/: the plain keys.
  var L = SCHOOL && window.LGLearners || null;
  function who() { return L ? L.active() : null; }
  var KEY = function (id) { var w = who(); return 'lgStudy:' + (w ? '@' + w.id + ':' : '') + id; };
  var states = {};
  function state(id) {
    if (!states[id]) { var raw = null; try { raw = JSON.parse(localStorage.getItem(KEY(id))); } catch (e) {} states[id] = S.normalize(raw); }
    return states[id];
  }
  function saveLocal(id) {
    try { localStorage.setItem(KEY(id), JSON.stringify(states[id])); } catch (e) { toast('This device is out of storage space.'); }
    writeSummary();
  }
  function writeSummary() {
    var sum = {}, w = who();
    S.list().forEach(function (c) {
      var s = states[c.id] || state(c.id);
      var r = S.readiness(c, s);
      if (!s.t || (c.kind === 'texas' && !r.seen)) return; // the skills check alone is not lesson work
      sum[c.id] = { title: c.title, code: c.code, grade: c.gradeOrder, score: r.score, pass: c.scale.pass, max: c.scale.max, band: r.band, seen: r.seen, total: r.total, at: s.t,
        tests: SCHOOL ? s.exams.slice(-3).map(function (e) { var f = c.forms.filter(function (x) { return x.id === e.form; })[0]; return { name: f ? f.name : 'Test', at: e.at, score: e.score, right: e.right, n: e.n, trust: e.trust || null }; }) : undefined,
        subjects: units(c) ? units(c).map(function (u) { var x = S.readiness(c, s, u.domains, u.scale); return { name: u.short || u.name, score: x.score, band: x.band }; }) : null };
    });
    if (window.LGTexas) {
      var ck = (states[LGTexas.ID] || state(LGTexas.ID)).checks.slice(-1)[0], rep = ck && LGTexas.report(ck);
      if (rep && rep.subjects.length) sum._check = Object.assign(rep, { t: ck.t });
    }
    try { localStorage.setItem(SUMMARY_KEY + (w ? ':' + w.id : ''), JSON.stringify(sum)); } catch (e) {}
    return sum;
  }
  var syncTimers = {}, syncNote = '';
  function signedIn() { return !!(Cloud && Cloud.enabled() && Cloud.session()); }
  function setSync(t) { syncNote = t; var el = $('#sync'); el.textContent = t; el.hidden = !t; }
  function save(id) {
    saveLocal(id);
    if (!canSync()) return;
    clearTimeout(syncTimers[id]);
    syncTimers[id] = setTimeout(function () { push(id); }, 3000);
  }
  // A learner's work goes to that child in the family; anyone else's to their own account.
  function cloudGet(id) { var c = L && L.cloud(); return c ? Cloud.getCourse(c, id) : Cloud.getStudy(id); }
  function cloudPut(id, st) {
    var c = L && L.cloud(); if (!c) return Cloud.saveStudy(id, st);
    var sum = writeSummary();
    // Add to what another device saved, never replace it. This page picks the additions up the next time it loads.
    return Cloud.getCourse(c, id).then(function (remote) { return Cloud.saveCourse(c, id, remote ? S.merge(st, remote) : st); }).then(function () { return Cloud.getCourse(c, 'summary'); }).then(function (old) {
      // Another device may hold newer scores for other grades: the newest of each wins.
      Object.keys(old || {}).forEach(function (k) { var o = old[k], n = sum[k]; if (!n || (o.t || o.at || 0) > (n.t || n.at || 0)) sum[k] = o; });
      return Cloud.saveCourse(c, 'summary', sum);
    });
  }
  function canSync() { var w = who(); return signedIn() && (!w || !!L.cloud()); }
  function push(id) {
    return cloudPut(id, states[id]).then(function () { setSync(''); }, function (e) {
      if (e && e.code === 'permission-denied') setSync('Saved on this device. Cloud backup for study needs the updated Firebase rules (see docs/ADULT-LEARNING.md).');
      else if (e && e.code === 'offline') setSync('Offline: saved on this device, will back up when you are online.');
      else setSync('Saved on this device. Cloud backup failed: ' + (e && e.message || 'unknown error'));
    });
  }
  var pulled = {};
  function pull(id) {
    if (!canSync() || pulled[id]) return Promise.resolve();
    pulled[id] = true;
    var at = KEY(id);
    return cloudGet(id).then(function (remote) {
      if (KEY(id) !== at) return; // the learner was switched while this was loading
      if (!remote) { if (state(id).t) return push(id); return; }
      states[id] = S.merge(state(id), remote);
      saveLocal(id);
      if ((states[id].t || 0) > (remote.t || 0) || JSON.stringify(states[id]) !== JSON.stringify(S.normalize(remote))) return push(id);
    }).catch(function (e) {
      pulled[id] = false;
      if (e && e.code === 'permission-denied') setSync('Saved on this device. Cloud backup for study needs the updated Firebase rules (see docs/ADULT-LEARNING.md).');
    });
  }
  window.addEventListener('online', function () { S.list().forEach(function (c) { if (states[c.id] && canSync()) push(c.id); }); });


  // ---------- Icons: plain line icons (original, drawn here), so the adult area never uses the kids' emoji look ----------
  var IC = {
    secplus: '<path d="M12 3l8 3v6c0 4.6-3.4 8.3-8 9-4.6-.7-8-4.4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    aplus: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    netplus: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-5.5 5.5M12 12l5.5 5.5"/>',
    ged: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.2 9 2.2 12 0v-5M22 9v6"/>',
    civics: '<path d="M3 21h18M4 10h16M12 3l8 5H4z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8M4 18h16"/>',
    cdl: '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    finance: '<path d="M3 20h18"/><path d="M5 16l5-5 4 3 6-7"/><path d="M15 7h5v5"/>',
    digital: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
    english: '<path d="M4 5h16v10H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    cmmc: '<path d="M12 3l8 3v6c0 4.6-3.4 8.3-8 9-4.6-.7-8-4.4-8-9V6z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9.5a2 2 0 014 0V11"/>',
    cmmi: '<path d="M3 20h4v-4h4v-4h4V8h4V4"/><path d="M3 20h18"/>',
    course: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5"/>',
    drill: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    learn: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5"/><path d="M8 7h7M8 10h5"/>',
    practice: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    cards: '<rect x="3" y="7" width="14" height="12" rx="1.5"/><path d="M7 7V5h14v12h-4"/>',
    review: '<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8"/><path d="M3 3v5h5"/>',
    exam: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    plan: '<rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    essay: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    ref: '<path d="M18 4H6l6 8-6 8h12"/>',
    home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
    check: '<rect x="5" y="4" width="14" height="17" rx="1.5"/><path d="M9 4V3h6v1M8.5 13l2.5 2.5 4.5-5"/>',
    report: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
    ela: '<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"/>',
    math: '<path d="M4 8h7M7.5 4.5v7M14 8h6M5 14.5l5 5M10 14.5l-5 5M14 15.5h6M14 19h6"/>',
    sci: '<path d="M9 3h6M10 3v6l-5.5 9a2 2 0 001.7 3h11.6a2 2 0 001.7-3L14 9V3M7.5 15h9"/>',
    soc: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.5 6 3.5 9s-.5 6-3.5 9c-3-3-3.5-6-3.5-9S9 6 12 3z"/>',
    tx13: '<path d="M12 3l2.6 5.8 6.4.7-4.8 4.2 1.4 6.3-5.6-3.3L6.400 20l1.4-6.3L3 9.5l6.4-.7z"/>'
  };
  function icon(id, cls) {
    var g = SCHOOL && !IC[id] && S.get(id); // a grade shows its number
    if (g) return '<span class="gnum ' + (cls || 'i') + '" aria-hidden="true">' + (id === 'prek' ? 'PK' : id === 'k' ? 'K' : id.slice(1)) + '</span>';
    return '<svg class="' + (cls || 'i') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (IC[id] || IC.course) + '</svg>';
  }

  // ---------- Bits ----------
  var BAND = SCHOOL ? { ready: ['Mastered', 'good'], close: ['Almost there', 'warn'], build: ['Keep practicing', 'bad'] }
    : { ready: ['Likely ready', 'good'], close: ['Getting close', 'warn'], build: ['Keep building', 'bad'] };
  var EXAM_WORD = SCHOOL ? 'test' : 'exam';
  function chip(b) { return '<span class="chip ' + BAND[b][1] + '">' + BAND[b][0] + '</span>'; }
  function bar(x, label) { return '<div class="bar" role="img" aria-label="' + esc(label || pct(x)) + '"><span style="width:' + Math.max(2, Math.round(x * 100)) + '%"></span></div>'; }
  function objName(c, id) { var o = c.objIndex[id]; return o ? (c.numbered ? o.id + ' ' : '') + o.name : id; }
  function back(c, to, label) { return '<a class="back" href="#/c/' + c.id + (to || '') + '">← ' + esc(label || c.short) + '</a>'; }
  function scoreLine(c, r) { var sc = r.scale || c.scale; return '<span class="score">' + r.score + '</span><span class="of"> / ' + sc.max + '</span><span class="muted small"> · ' + (sc.word || 'pass') + ' ' + sc.pass + '</span>'; }
  // Readiness units: a course's parts (A+ Core 1 and Core 2, CDL tests), the GED subjects, or the whole course.
  function units(c) {
    if (c.parts) return c.parts;
    if (c.perDomainReadiness) return c.domains.map(function (d) { return { name: d.name, domains: [d.id] }; });
    return null;
  }

  // ---------- Side menu: every course, grouped, with readiness. A fixed column on wide screens, a drawer on phones. ----------
  // Courses by group. A school learner gets their own part of school first, then the next one up; the rest are marked other.
  function courseGroups() {
    var groups = [], mine = who() && S.get(who().grade);
    S.list().forEach(function (c) { var g = c.group || 'Courses', x = groups.filter(function (y) { return y.name === g; })[0]; if (!x) groups.push(x = { name: g, list: [] }); x.list.push(c); });
    if (!mine) return groups;
    var at = groups.map(function (g) { return g.name; }).indexOf(mine.group), near = groups.slice(at, at + 2), rank = function (c) { return c === mine ? 0 : c.kind === 'texas' ? 1 : 2; };
    near[0].list = near[0].list.slice().sort(function (a, b) { return rank(a) - rank(b); });
    return near.concat(groups.filter(function (g) { return near.indexOf(g) < 0; }).map(function (g) { g.other = true; return g; }));
  }
  function side(cur) {
    var el = $('#side'); if (!el) return;
    if (SITE.chrome) SITE.chrome();
    var own = SITE.side && SITE.side(cur), groups = courseGroups();
    var site = '<nav class="mnav" aria-label="Site"><ul>' + $$('.topnav a:not([hidden])').map(function (a) { return '<li><a href="' + esc(a.href) + '"' + (a.getAttribute('aria-current') ? ' aria-current="page"' : '') + '>' + esc(a.textContent) + '</a></li>'; }).join('') + '</ul></nav>';
    if (own) { el.innerHTML = site + own; return; }
    el.innerHTML = site + '<nav aria-label="Courses">' + groups.filter(function (g) { return !g.other || g.list.some(function (c) { return c.id === cur; }); }).map(function (g) {
      return '<p class="sidegroup">' + esc(g.name) + '</p><ul>' + g.list.map(function (c) {
        var s = state(c.id), r = s.t ? S.readiness(c, s) : null; if (r && c.kind === 'texas' && !r.seen) r = null;
        return '<li><a href="#/c/' + c.id + '"' + (c.id === cur ? ' aria-current="page"' : '') + '>' + icon(c.id) + '<span class="sname">' + esc(c.short || c.title) + '</span>' + (r ? '<span class="sscore" title="' + (SCHOOL ? 'Mastery estimate, out of 100' : 'Readiness estimate') + '">' + r.score + '</span>' : '') + '</a></li>';
      }).join('') + '</ul>';
    }).join('') + '</nav>';
  }
  function menu(open) {
    var b = $('#menuBtn'); if (!b) return;
    document.body.classList.toggle('menu-open', !!open);
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  (function () {
    var b = $('#menuBtn'); if (!b) return;
    b.onclick = function () { menu(!document.body.classList.contains('menu-open')); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { menu(false); b.focus(); } });
    var sc = $('#scrim'); if (sc) sc.onclick = function () { menu(false); };
  })();

  // ---------- Router ----------
  var session = null; // the questions being answered right now (study or exam)
  function render() {
    if (window.LGFocus) LGFocus.stop();
    if (window.LGVoice) LGVoice.stop();
    var p = (location.hash.replace(/^#\/?/, '') || '').split('/');
    $$('.topnav a').forEach(function (a) { if (a.dataset.nav === (p[0] || 'home')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    side(p[0] === 'c' ? p[1] : '');
    menu(false);
    if (p[0] === 'about') return about();
    if (SITE.pages && SITE.pages[p[0]]) return SITE.pages[p[0]](p.slice(1));
    if (p[0] !== 'c') return home();
    var c = S.get(p[1]);
    if (!c) return home();
    var view = p[2] || '';
    pull(c.id).then(function () { if (view === '' && location.hash.indexOf('#/c/' + c.id) === 0 && (location.hash.split('/')[3] || '') === '') dashboard(c, true); });
    if (view === '') return dashboard(c);
    if (view === 'learn') return learn(c);
    if (view === 'lesson') return lesson(c, p[3]);
    if (view === 'practice') return practicePage(c);
    if (view === 'run') return session && session.c === c ? runQ() : go('#/c/' + c.id);
    if (view === 'done') return session && session.c === c ? studyDone() : go('#/c/' + c.id);
    if (view === 'cards') return cardsPage(c);
    if (view === 'exam') return p[3] === 'run' ? (session && session.c === c && session.exam ? runQ() : go('#/c/' + c.id + '/exam')) : p[3] === 'result' ? examResult(c, +p[4]) : examPage(c);
    if (view === 'plan') return planPage(c);
    if (view === 'essay') return p[3] ? essayRun(c, p[3]) : essayPage(c);
    if (view === 'ref') return refPage(c);
    return dashboard(c);
  }
  window.addEventListener('hashchange', render);

  // ---------- Home ----------
  function home() {
    if (SITE.home && SITE.home()) return;
    if (L) { if (!SITE.homeTop) return; paint(SITE.homeTop() + '<h2 class="sec">Pick a grade</h2>' + courseList(), 'Home'); SITE.homeWire(); return; }
    homeList();
  }
  function courseCard(c) {
      var s = state(c.id), r = S.readiness(c, s), started = !!s.t && (c.kind !== 'texas' || r.seen > 0);
      return '<a class="course" href="#/c/' + c.id + '"><div class="ico">' + icon(c.id) + '</div><div class="body"><h2>' + esc(c.title) + ' <span class="code">' + esc(c.code) + '</span></h2><p class="muted">' + esc(c.tagline) + '</p>' +
        (started ? '<div class="row">' + scoreLine(c, r) + chip(r.band) + '</div>' + bar(r.pct, 'Readiness ' + pct(r.pct)) + '<p class="small muted">' + r.seen + ' of ' + r.total + ' questions tried</p>' : '<p class="small start">Not started <span aria-hidden="true">·</span> <strong>' + (SCHOOL ? 'Open grade' : 'Open course') + '</strong></p>') + '</div></a>';
  }
  function courseSection(g) { return '<h2 class="h">' + esc(g.name) + '</h2><div class="courses">' + g.list.map(courseCard).join('') + '</div>'; }
  function courseList() { return courseGroups().map(courseSection).join(''); }
  function homeList() {
    var title = 'My courses';
    var acct = !Cloud || !Cloud.enabled() ? '<p class="muted small">Progress is saved on this device.</p>'
      : signedIn() ? '<p class="small">Signed in as <strong>' + esc((Cloud.session().user || {}).email || 'you') + '</strong>. Your study is backed up to your Google account and only you can see it.</p>'
      : '<p class="small">Progress is saved on this device. <button class="btn small" id="signin">Sign in with Google</button> to back it up and study on any device.</p>';
    paint('<header class="pagehead"><h1>' + title + '</h1><p class="muted">Certification and exam prep: short lessons, explained practice questions, spaced review, timed practice exams, and a readiness score on the real exam scale.</p></header><section class="acct">' + acct + '</section>' + courseList(), title);
    var b = $('#signin');
    if (b) b.onclick = function () { b.disabled = true; Cloud.signInWithGoogle().then(function () { metric('signin:learn'); pulled = {}; toast('Signed in'); render(); }, function (e) { b.disabled = false; toast(e && e.message || 'Sign-in failed'); }); };
  }

  // ---------- Course dashboard ----------
  function dashboard(c, quiet) {
    var s = state(c.id), r = S.readiness(c, s), plan = S.planInfo(c, s), missed = S.missed(c, s).length, dueN = S.due(c, s).length;
    var dueCards = (c.cards || []).filter(function (k) { var x = s.c[k.id]; return !x || x.due <= Date.now(); }).length;
    var readyHtml = units(c)
      ? '<div class="subjects">' + units(c).map(function (u) { var x = S.readiness(c, s, u.domains, u.scale); return '<div class="subj"><h3>' + esc(u.name) + '</h3><div class="row">' + scoreLine(c, x) + '</div>' + chip(x.band) + bar(x.pct, u.name + ' readiness ' + pct(x.pct)) + '</div>'; }).join('') + '</div><p class="small muted">' + esc(c.unitsNote || '') + '</p>'
      : '<div class="readiness"><div>' + scoreLine(c, r) + '</div>' + chip(r.band) + bar(r.pct, 'Readiness ' + pct(r.pct)) +
        '<p class="small muted">' + c.scale.label + ' from your mastery of each topic' + (r.examPct != null ? ' and your last practice tests (' + pct(r.examPct) + ')' : '') + '. ' + r.seen + ' of ' + r.total + ' questions tried.' + (SCHOOL ? ' 80 or more means the grade\'s skills are mastered.' : c.kind === 'skill' ? ' Reach the goal to finish the course.' : ' Aim for ' + pct(c.scale.passPct + 0.05) + ' or more on practice exams before you book.') + '</p></div>';
    var todayHtml = '<div class="today"><div><strong>' + plan.todayN + '</strong> / ' + plan.perDay + ' questions today</div><div><strong>' + plan.week + '</strong> of the last 7 days</div>' +
      (plan.daysLeft != null ? '<div><strong>' + Math.max(0, plan.daysLeft) + '</strong> days to your ' + (SCHOOL ? 'goal' : 'test') + '</div>' : '<div><a href="#/c/' + c.id + '/plan">Set your ' + (SCHOOL ? 'goal' : 'test') + ' date</a></div>') + '</div>' + bar(Math.min(1, plan.todayN / plan.perDay), 'Today ' + plan.todayN + ' of ' + plan.perDay);
    var weak = S.weakest(c, s, 3).map(function (w) { return '<li><span>' + esc(objName(c, w.obj.id)) + '</span><span class="row"><span class="muted small">' + pct(w.m) + '</span><a class="btn small" href="#/c/' + c.id + '/lesson/' + w.obj.id + '">Study</a></span></li>'; }).join('');
    var doms = c.domains.map(function (d) { var m = S.domainMastery(c, s, d.id); return '<li><a href="#/c/' + c.id + '/learn#d' + d.id + '">' + (c.numbered ? d.id + '.0 ' : '') + esc(d.name) + '</a><span class="muted small">' + d.weight + '% of ' + (SCHOOL ? 'grade' : 'exam') + ' · ' + pct(m) + ' mastered</span>' + bar(m, d.name + ' ' + pct(m) + ' mastered') + '</li>'; }).join('');
    var exams = s.exams.slice(-5).reverse().map(function (e) { var i = s.exams.indexOf(e); var f = c.forms.filter(function (x) { return x.id === e.form; })[0]; return '<li><a href="#/c/' + c.id + '/exam/result/' + i + '">' + esc(f ? f.name : e.form) + '</a><span>' + e.right + '/' + e.n + ' · ' + e.score + ' ' + (e.score >= (e.pass || c.scale.pass) ? '<span class="chip good">pass</span>' : '<span class="chip bad">below pass</span>') + '</span></li>'; }).join('');
    var tiles = [
      ['drill', 'Daily drill', (SCHOOL ? 'Mixed questions' : '10 mixed questions') + ': reviews due' + (dueN ? ' (' + dueN + ')' : '') + ' plus your weak spots'],
      ['learn', 'Learn', 'Short lesson for every objective, then a quick check'],
      ['practice', 'Practice by topic', SCHOOL ? 'Pick a subject or topic' : 'Pick a domain or objective'],
      ['cards', 'Flashcards', (dueCards ? dueCards + ' ready' : 'All caught up')],
      ['review', 'Review mistakes', missed ? missed + ' to fix' : 'Nothing to fix yet'],
      SCHOOL ? ['exam', 'Check on learning', 'Subject tests and the end-of-grade test'] : ['exam', 'Practice exam', 'Timed, weighted like the real test'],
      ['plan', 'Study plan', SCHOOL ? 'Goal date and daily goal' : 'Test date and daily goal']
    ];
    if (!(c.cards || []).length) tiles = tiles.filter(function (t) { return t[0] !== 'cards'; });
    if (c.essays) tiles.push(['essay', 'Essay practice', '45-minute extended response']);
    if (c.reference) tiles.push(['ref', 'Formula sheet', 'Math formulas you can use on test day']);
    paint('<a class="back" href="#/">← ' + (SCHOOL ? 'All grades' : 'My courses') + '</a><div class="row spread"><h1 class="ctitle">' + icon(c.id, 'i lg') + '<span>' + esc(c.title) + ' <span class="code">' + esc(c.code) + '</span></span></h1></div>' +
      '<section class="card">' + readyHtml + '</section>' +
      '<section class="card"><h2>Today</h2>' + todayHtml + '<div class="row"><button class="btn primary big" id="drill">Start daily drill</button></div></section>' +
      '<div class="tiles">' + tiles.map(function (t) { return '<a class="tile" href="#/c/' + c.id + '/' + t[0] + '" data-tile="' + t[0] + '"><span class="ico">' + icon(t[0]) + '</span><strong>' + t[1] + '</strong><span class="small muted">' + esc(t[2]) + '</span></a>'; }).join('') + '</div>' +
      '<section class="card"><h2>Weak spots</h2><ul class="list">' + weak + '</ul></section>' +
      '<section class="card"><h2>By ' + (SCHOOL ? 'subject' : 'domain') + '</h2><ul class="list doms">' + doms + '</ul></section>' +
      (exams ? '<section class="card"><h2>Recent practice exams</h2><ul class="list">' + exams + '</ul></section>' : '') +
      '<details class="card"><summary><strong>About this ' + (SCHOOL ? 'grade' : 'exam') + '</strong></summary><p>' + esc(c.about) + '</p><p>' + c.official.map(function (o) { return '<a href="' + o[1] + '" target="_blank" rel="noopener">' + esc(o[0]) + '</a>'; }).join(' · ') + '</p><p class="small muted">' + esc(c.disclaimer) + '</p></details>', c.short);
    $('#drill').onclick = function () { startStudy(c, 'Daily drill', S.drill(c, s, 10)); };
    var dt = $('[data-tile="drill"]'); if (dt) dt.onclick = function (e) { e.preventDefault(); startStudy(c, 'Daily drill', S.drill(c, s, 10)); };
    var rv = $('[data-tile="review"]'); if (rv) rv.onclick = function (e) { e.preventDefault(); var m = S.missed(c, s); if (!m.length) return toast('No mistakes to review yet. Nice.'); startStudy(c, 'Review mistakes', S.shuffle(m).slice(0, 15)); };
    if (!quiet) { /* first paint */ }
  }

  // ---------- Learn ----------
  function learn(c) {
    var s = state(c.id);
    paint(back(c) + '<h1>Learn</h1><p class="muted">Each lesson is a two-minute read with the points that win questions. Finish with a quick check.</p>' +
      c.domains.map(function (d) {
        return '<section class="card" id="d' + d.id + '"><h2>' + (c.numbered ? d.id + '.0 ' : '') + esc(d.name) + ' <span class="muted small">' + d.weight + '%</span></h2><ul class="list">' +
          d.objectives.map(function (o) { var m = S.objMastery(c, s, o.id); return '<li><a href="#/c/' + c.id + '/lesson/' + o.id + '">' + (s.lessons[o.id] ? '✓ ' : '') + esc(objName(c, o.id)) + '</a><span class="muted small">' + pct(m) + '</span></li>'; }).join('') + '</ul></section>';
      }).join(''), 'Learn');
    var h = location.hash.split('#')[2]; if (h && document.getElementById(h)) document.getElementById(h).scrollIntoView();
  }
  function lesson(c, obj) {
    var L = c.lessons[obj], o = c.objIndex[obj]; // L here is the lesson
    if (!L || !o) return go('#/c/' + c.id + '/learn');
    var s = state(c.id), n = (c.byObj[obj] || []).length;
    var cards = (c.cards || []).filter(function (k) { return k.obj === obj; });
    paint(back(c, '/learn', 'Learn') + '<h1>' + esc(objName(c, obj)) + '</h1><section class="card lesson"><p class="lead">' + esc(L.sum) + '</p><ul>' + L.pts.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      (L.hook ? '<p class="hook"><strong>Remember:</strong> ' + esc(L.hook) + '</p>' : '') + (o.std ? '<p class="small muted std">Standard: ' + esc(o.std) + '</p>' : '') + '</section>' +
      (cards.length ? '<section class="card"><h2>Key terms</h2><dl class="terms">' + cards.map(function (k) { return '<dt>' + esc(k.front) + '</dt><dd>' + esc(k.back) + '</dd>'; }).join('') + '</dl></section>' : '') +
      '<div class="row"><button class="btn primary big" id="check">Quick check (' + n + ' questions)</button>' + (L.more ? '<a class="btn" href="#/c/' + L.more[0] + '/lesson/' + L.more[0] + '-' + L.more[1] + '">Go further: ' + esc(objName(S.get(L.more[0]), L.more[0] + '-' + L.more[1])) + '</a>' : '') + '<span class="muted small">Mastery ' + pct(S.objMastery(c, s, obj)) + '</span></div>', o.name);
    S.markLesson(s, obj); save(c.id);
    $('#check').onclick = function () { startStudy(c, 'Quick check: ' + objName(c, obj), S.practice(c, s, { obj: obj })); };
  }

  // ---------- Practice by topic ----------
  function practicePage(c) {
    var s = state(c.id);
    paint(back(c) + '<h1>Practice by topic</h1><form class="card" id="pf"><div class="field"><label for="scope">Topic</label><select id="scope"><option value="">Everything</option>' +
      c.domains.map(function (d) { return '<optgroup label="' + esc(d.name) + '"><option value="d:' + d.id + '">All of ' + esc(d.name) + '</option>' + d.objectives.map(function (o) { return '<option value="o:' + o.id + '">' + esc(objName(c, o.id)) + '</option>'; }).join('') + '</optgroup>'; }).join('') +
      '</select></div><div class="field"><label for="cnt">How many questions</label><select id="cnt"><option>10</option><option>20</option><option>40</option><option value="0">All</option></select></div>' +
      '<label class="check"><input type="checkbox" id="unseen"> Only questions I have not tried</label><div class="row"><button class="btn primary big">Start</button></div></form>', 'Practice');
    $('#pf').onsubmit = function (e) {
      e.preventDefault();
      var v = $('#scope').value, opts = { count: +$('#cnt').value || 0, unseen: $('#unseen').checked };
      if (v.indexOf('d:') === 0) opts.domain = v.slice(2); if (v.indexOf('o:') === 0) opts.obj = v.slice(2);
      var qs = S.practice(c, s, opts);
      if (!qs.length) return toast('No questions left in that topic. Untick "Only questions I have not tried".');
      startStudy(c, 'Practice', qs);
    };
  }

  // ---------- Answering questions (study mode and exam mode share this) ----------
  function startStudy(c, title, qs) {
    if (!qs.length) return toast('Nothing to practice right now.');
    metric('study:' + c.id);
    session = { c: c, title: title, items: qs.map(function (q) { return { v: S.view(q), resp: null, done: false, ok: null, guessed: false, t0: 0 }; }), i: 0, exam: false };
    go('#/c/' + c.id + '/run');
  }
  function initResp(it) {
    var q = it.v.q;
    if (it.resp != null) return;
    if (q.type === 'multi') it.resp = [];
    if (q.type === 'order') it.resp = it.v.items.map(function (x) { return x.i; });
    if (q.type === 'match') it.resp = q.pairs.map(function () { return ''; });
  }
  function answered(it) {
    var q = it.v.q;
    if (q.type === 'mc') return it.resp != null;
    if (q.type === 'multi') return it.resp.length > 0;
    if (q.type === 'match') return it.resp.every(function (x) { return x; });
    return true;
  }
  function qHtml(it, locked) {
    var v = it.v, q = v.q, h = '';
    if (q.type === 'mc' || q.type === 'multi') {
      var multi = q.type === 'multi';
      h += '<div class="choices" role="' + (multi ? 'group' : 'radiogroup') + '" aria-label="Answer choices">' + v.choices.map(function (t, i) {
        var on = multi ? it.resp.indexOf(i) >= 0 : it.resp === i;
        var cls = '';
        if (locked) { var right = q.answer.indexOf(v.order[i]) >= 0; cls = right ? ' right' : on ? ' wrong' : ''; }
        return '<button type="button" class="choice' + cls + '" role="' + (multi ? 'checkbox' : 'radio') + '" aria-checked="' + on + '" data-i="' + i + '"' + (locked ? ' disabled' : '') + '><span class="key">' + (multi ? (on ? '☑' : '☐') : String.fromCharCode(65 + i)) + '</span><span>' + esc(t) + '</span></button>';
      }).join('') + '</div>';
    } else if (q.type === 'order') {
      h += '<p class="small muted">Use the arrows to put the steps in order, first at the top.</p><ol class="order">' + it.resp.map(function (oi, k) {
        return '<li' + (locked ? (oi === k ? ' class="right"' : ' class="wrong"') : '') + '><span>' + esc(q.items[oi]) + '</span>' + (locked ? '' : '<span class="row"><button type="button" class="btn small" data-up="' + k + '" aria-label="Move up: ' + esc(q.items[oi]) + '"' + (k ? '' : ' disabled') + '>↑</button><button type="button" class="btn small" data-down="' + k + '" aria-label="Move down: ' + esc(q.items[oi]) + '"' + (k < it.resp.length - 1 ? '' : ' disabled') + '>↓</button></span>') + '</li>';
      }).join('') + '</ol>';
    } else if (q.type === 'match') {
      h += '<div class="match">' + v.left.map(function (l, k) {
        var ok = locked && it.resp[k] === q.pairs[k][1];
        return '<div class="mrow' + (locked ? (ok ? ' right' : ' wrong') : '') + '"><label for="m' + k + '">' + esc(l) + '</label><select id="m' + k + '" data-m="' + k + '"' + (locked ? ' disabled' : '') + '><option value="">Choose…</option>' +
          v.right.map(function (r) { return '<option' + (it.resp[k] === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select></div>';
      }).join('') + '</div>';
    }
    return h;
  }
  function bindQ(it, redraw) {
    $$('.choice').forEach(function (b) { b.onclick = function () {
      var i = +b.dataset.i;
      if (it.v.q.type === 'multi') { var k = it.resp.indexOf(i); if (k >= 0) it.resp.splice(k, 1); else it.resp.push(i); }
      else it.resp = i;
      redraw('[data-i="' + i + '"]');
    }; });
    $$('[data-up]').forEach(function (b) { b.onclick = function () { var k = +b.dataset.up, t = it.resp[k]; it.resp[k] = it.resp[k - 1]; it.resp[k - 1] = t; redraw('[data-up="' + Math.max(1, k - 1) + '"]'); }; });
    $$('[data-down]').forEach(function (b) { b.onclick = function () { var k = +b.dataset.down, t = it.resp[k]; it.resp[k] = it.resp[k + 1]; it.resp[k + 1] = t; redraw('[data-down="' + Math.min(it.resp.length - 2, k + 1) + '"]'); }; });
    $$('[data-m]').forEach(function (sel) { sel.onchange = function () { it.resp[+sel.dataset.m] = sel.value; redraw(null, true); }; });
  }

  var timer = null;
  // School tests from 3rd grade up run on the protected page (school/focus.js). A question left open is swapped for
  // another on the same topic, or at least the same subject, when there is one left and nothing has been answered yet.
  function guard(ss) {
    LGFocus.start({ note: 'If you had not answered yet, the question has been swapped.', resume: function () { runQ(); }, away: function (ms) {
      ss.left++; ss.away += Math.max(1, Math.round(ms / 1000));
      var it = ss.items[ss.i], used = {}; ss.items.forEach(function (x) { used[x.v.q.id] = 1; });
      var c = ss.c, topic = it.v.q.obj, free = c.questions.filter(function (x) { return !used[x.id] && c.objIndex[x.obj].domain === c.objIndex[topic].domain; });
      var same = free.filter(function (x) { return x.obj === topic; }), other = !it.touched && S.shuffle(same.length ? same : free)[0];
      ss.at += ms; if (other) { ss.items[ss.i] = { v: S.view(other), resp: null, touched: false, flag: it.flag }; ss.last = null; }
    } });
  }
  function clock(ss, it) { var now = Date.now(); if (ss.last) ss.last.ms = (ss.last.ms || 0) + now - ss.at; ss.last = it; ss.at = now; }
  function runQ(focusSel) {
    var ss = session, c = ss.c, it = ss.items[ss.i], q = it.v.q;
    if (ss.exam) clock(ss, it);
    if (ss.guarded) guard(ss);
    initResp(it);
    if (!it.t0) it.t0 = Date.now();
    var head = '<div class="qhead"><span>' + esc(ss.title) + ' · Question ' + (ss.i + 1) + ' of ' + ss.items.length + '</span>' + (ss.exam ? '<span class="timer" id="timer" role="timer" aria-live="off"></span>' : '<span class="muted small">' + esc(objName(c, q.obj)) + '</span>') + '</div>';
    var pbq = q.pbq ? '<span class="chip">Performance-based</span> ' : q.type === 'multi' ? '<span class="chip">Select all that apply</span> ' : '';
    var speak = c.speak && (window.LGVoice || window.speechSynthesis) ? '<button type="button" class="btn small" id="say">Read aloud</button>' : '';
    var body = '<section class="card q"><p class="stem">' + pbq + esc(q.q) + '</p>' + speak + qHtml(it, !ss.exam && it.done) + '</section>';
    var foot = '';
    if (ss.exam) {
      foot = '<div class="row spread"><button class="btn" id="prev"' + (ss.i ? '' : ' disabled') + '>← Back</button><button class="btn" id="flag" aria-pressed="' + !!it.flag + '">' + (it.flag ? '⚑ Flagged' : '⚐ Flag for review') + '</button>' +
        (ss.i < ss.items.length - 1 ? '<button class="btn primary" id="next">Next →</button>' : '<button class="btn primary" id="finish">Finish ' + EXAM_WORD + '</button>') + '</div>' +
        '<details class="card"><summary>All questions (' + ss.items.filter(function (x) { return x.touched; }).length + ' answered)</summary><div class="grid">' + ss.items.map(function (x, k) { return '<button class="gq' + (x.touched ? ' a' : '') + (x.flag ? ' f' : '') + (k === ss.i ? ' cur' : '') + '" data-go="' + k + '" aria-label="Question ' + (k + 1) + (x.flag ? ', flagged' : '') + (x.touched ? ', answered' : '') + '">' + (k + 1) + '</button>'; }).join('') + '</div><button class="btn" id="finish2">Finish ' + EXAM_WORD + '</button></details>';
    } else if (!it.done) {
      foot = '<label class="check"><input type="checkbox" id="guess"' + (it.guessed ? ' checked' : '') + '> I guessed (it will come back tomorrow even if right)</label><div class="row"><button class="btn primary big" id="checkA"' + (answered(it) ? '' : ' disabled') + '>Check answer</button><button class="btn ghost" id="quit">End session</button></div>';
    } else {
      foot = '<section class="card fb ' + (it.ok ? 'good' : 'bad') + '" role="status"><h2>' + (it.ok ? '✓ Correct' : '✗ Not quite') + (it.ok && it.guessed ? ' (guessed)' : '') + '</h2>' +
        (it.ok ? '' : '<p><strong>Answer:</strong> ' + esc(S.rightText(q)) + '</p>') + '<p>' + esc(q.ex) + '</p><p class="small"><a href="#/c/' + c.id + '/lesson/' + q.obj + '">Read the lesson: ' + esc(objName(c, q.obj)) + '</a></p></section>' +
        '<div class="row"><button class="btn primary big" id="nextS">' + (ss.i < ss.items.length - 1 ? 'Next question →' : 'See results') + '</button><button class="btn ghost" id="quit">End session</button></div>';
    }
    paint(head + body + foot, ss.exam ? (SCHOOL ? ss.title : 'Practice exam') : ss.title);
    var redraw = function (sel, keepFocus) { if (ss.exam) it.touched = answered(it); runQ(keepFocus ? '#' + (document.activeElement && document.activeElement.id) : sel); };
    if (!(it.done && !ss.exam)) bindQ(it, redraw);
    if (focusSel && $(focusSel)) $(focusSel).focus();
    var sy = $('#say'); if (sy) sy.onclick = function () {
      // The recorded voice reads each part as its own line (shared/voice.js); the device's voice is the backup.
      var lines = [q.say || q.q]; if (c.speakChoices && it.v.choices) it.v.choices.forEach(function (t, i) { lines.push(String.fromCharCode(65 + i)); if (/[\p{L}\p{N}]/u.test(t)) lines.push(t); }); // a choice that is only a picture is not read
      var device = function () { if (!window.speechSynthesis) return; var u = new SpeechSynthesisUtterance(lines.join('. ')); u.lang = 'en-US'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); };
      if (window.LGVoice && lines.every(LGVoice.has)) LGVoice.play(lines, { gap: 380, fail: device }); else device();
    };
    var g = $('#guess'); if (g) g.onchange = function () { it.guessed = g.checked; };
    var ck = $('#checkA'); if (ck) ck.onclick = function () {
      it.ok = S.grade(it.v, it.resp); it.done = true;
      metric('q:' + c.id); if (it.ok) metric('qok:' + c.id);
      S.record(state(c.id), q.id, it.ok, { guessed: it.guessed, ms: Date.now() - it.t0 }); save(c.id);
      runQ('#nextS');
    };
    var nx = $('#nextS'); if (nx) nx.onclick = function () { if (ss.i < ss.items.length - 1) { ss.i++; runQ(); } else go('#/c/' + c.id + '/done'); };
    var qt = $('#quit'); if (qt) qt.onclick = function () { go(ss.items.some(function (x) { return x.done; }) ? '#/c/' + c.id + '/done' : '#/c/' + c.id); };
    if (ss.exam) {
      var mv = function (k) { ss.i = k; runQ(); };
      $('#prev').onclick = function () { mv(ss.i - 1); };
      var n2 = $('#next'); if (n2) n2.onclick = function () { mv(ss.i + 1); };
      $('#flag').onclick = function () { it.flag = !it.flag; runQ('#flag'); };
      $$('[data-go]').forEach(function (b) { b.onclick = function () { mv(+b.dataset.go); }; });
      var fin = function () {
        var left = ss.items.filter(function (x) { return !x.touched; }).length, fl = ss.items.filter(function (x) { return x.flag; }).length;
        if ((left || fl) && !confirmFinish(left, fl)) return;
        finishExam();
      };
      var f1 = $('#finish'); if (f1) f1.onclick = fin;
      $('#finish2').onclick = fin;
      tick();
    }
  }
  function confirmFinish(left, fl) { return quietly((left ? left + ' unanswered. ' : '') + (fl ? fl + ' flagged. ' : '') + 'Finish the ' + EXAM_WORD + ' now?'); }
  function quietly(text) { var ask = function () { return window.confirm(text); }; return window.LGFocus ? LGFocus.quietly(ask) : ask(); }
  document.addEventListener('keydown', function (e) {
    if (!session || !/\/(run)$/.test(location.hash) || e.target.matches('input, select, textarea')) return;
    var it = session.items[session.i];
    if (/^[1-9]$/.test(e.key) && (it.v.q.type === 'mc' || it.v.q.type === 'multi')) { var b = $('[data-i="' + (+e.key - 1) + '"]'); if (b && !b.disabled) b.click(); }
    if (e.key === 'Enter' && !e.target.matches('button, a')) { var x = $('#checkA:not([disabled])') || $('#nextS') || $('#next'); if (x) x.click(); }
  });
  function studyDone() {
    var ss = session, c = ss.c, done = ss.items.filter(function (x) { return x.done; }), right = done.filter(function (x) { return x.ok; }).length;
    var wrong = done.filter(function (x) { return !x.ok; });
    var s = state(c.id), r = S.readiness(c, s);
    paint('<h1>Session done</h1><section class="card"><p class="big">' + right + ' of ' + done.length + ' correct</p>' + bar(done.length ? right / done.length : 0) +
      '<p>Readiness now: ' + scoreLine(c, r) + ' ' + chip(r.band) + '</p><p class="small muted">Missed questions come back in about 10 minutes and again tomorrow. That spacing is what makes it stick.</p></section>' +
      (wrong.length ? '<section class="card"><h2>To review</h2><ul class="list">' + wrong.map(function (x) { return '<li><span>' + esc(x.v.q.q.length > 140 ? x.v.q.q.slice(0, 140) + '…' : x.v.q.q) + '</span><a class="btn small" href="#/c/' + c.id + '/lesson/' + x.v.q.obj + '">Lesson</a></li>'; }).join('') + '</ul></section>' : '') +
      '<div class="row"><button class="btn primary big" id="again">Another 10</button><a class="btn" href="#/c/' + c.id + '">Back to dashboard</a></div>', 'Session done');
    $('#again').onclick = function () { startStudy(c, 'Daily drill', S.drill(c, s, 10)); };
  }

  // ---------- Practice exams ----------
  function examPage(c) {
    var s = state(c.id);
    paint(back(c) + (SCHOOL ? '<h1>Check on learning</h1><p>Tests show what has really been learned: no hints and no feedback until the end, then every answer is explained. Results are broken down by subject and saved for grown-ups to see.</p>'
      : '<h1>Practice exam</h1><p>Like test day: a timer, no feedback until you finish, and you can flag questions to come back to. Results are broken down by domain.</p>') +
      c.forms.map(function (f) { var pool = c.questions.filter(function (q) { return !f.domains || f.domains.indexOf(c.objIndex[q.obj].domain) >= 0; }).length; return '<section class="card"><h2>' + esc(f.name) + '</h2><p class="muted">' + esc(f.note) + '</p><p class="small">' + Math.min(f.count, pool) + ' questions · ' + (f.minutes ? f.minutes + ' minutes' : 'no time limit') + '</p><button class="btn primary" data-form="' + f.id + '">Start</button></section>'; }).join(''), 'Practice exam');
    $$('[data-form]').forEach(function (b) { b.onclick = function () {
      var f = c.forms.filter(function (x) { return x.id === b.dataset.form; })[0], qs = S.exam(c, f), guarded = !!window.LGFocus && c.gradeOrder >= 4;
      var start = function () { session = { guarded: guarded, left: 0, away: 0, at: Date.now(), last: null, c: c, title: f.name, form: f, exam: true, i: 0, deadline: f.minutes ? Date.now() + f.minutes * 60e3 : 0, items: qs.map(function (q) { return { v: S.view(q), resp: null, touched: false, flag: false }; }) };
      session.items.forEach(initResp);
      go('#/c/' + c.id + '/exam/run'); };
      if (!guarded) return start();
      LGFocus.rules(window.LGApp, c.short + ': ' + f.name, qs.length + ' questions, ' + (f.minutes ? f.minutes + ' minutes.' : 'no time limit.'), '#/c/' + c.id, start);
    }; });
  }
  function tick() {
    clearInterval(timer);
    var show = function () {
      if (!session || !session.exam) return clearInterval(timer);
      if (!session.deadline) { var u = $('#timer'); if (u) u.textContent = 'No time limit'; return clearInterval(timer); }
      var left = Math.max(0, session.deadline - Date.now()), el = $('#timer');
      if (el) { var m = Math.floor(left / 60e3), sec = Math.floor(left % 60e3 / 1000); el.textContent = '⏱ ' + m + ':' + ('0' + sec).slice(-2) + ' left'; el.classList.toggle('low', left < 5 * 60e3); }
      if (!left) { clearInterval(timer); toast('Time is up'); finishExam(); }
    };
    show(); timer = setInterval(show, 1000);
  }
  function finishExam() {
    clearInterval(timer);
    var ss = session, c = ss.c, s = state(c.id);
    clock(ss, null);
    var items = ss.items.map(function (x) { return { q: x.v.q, ok: x.touched || x.v.q.type === 'order' ? S.grade(x.v, x.resp) : false, resp: x.resp, v: x.v }; });
    var res = S.scoreExam(c, s, ss.form, items);
    metric('exam:' + c.id); if (res && res.score >= (res.pass || c.scale.pass)) metric('pass:' + c.id);
    if (ss.guarded) { res.trust = { left: ss.left, away: ss.away, n: ss.items.length, fast: ss.items.filter(function (x) { return x.touched && LGTexas.tooFast({ q: x.v.q.q, choices: x.v.q.choices || [] }, (x.ms || 0) / 1000); }).length }; res.trust.flag = LGTexas.flagged(res.trust); }
    res.review = items.map(function (x) { return { id: x.q.id, ok: x.ok }; });
    save(c.id);
    session = null;
    go('#/c/' + c.id + '/exam/result/' + (s.exams.length - 1));
  }
  function examResult(c, i) {
    var s = state(c.id), e = s.exams[i];
    if (!e) return go('#/c/' + c.id + '/exam');
    var pass = e.score >= (e.pass || c.scale.pass), emax = e.max || c.scale.max, epass = e.pass || c.scale.pass;
    var doms = c.domains.filter(function (d) { return e.dom[d.id]; }).map(function (d) { var x = e.dom[d.id]; return '<li><span>' + esc(d.name) + '</span><span class="muted small">' + x[0] + '/' + x[1] + '</span>' + bar(x[0] / x[1]) + '</li>'; }).join('');
    var rev = (e.review || []).map(function (x) { var q = c.qIndex[x.id]; if (!q) return ''; return '<details class="rev ' + (x.ok ? 'good' : 'bad') + '"><summary>' + (x.ok ? '✓ ' : '✗ ') + esc(q.q.length > 120 ? q.q.slice(0, 120) + '…' : q.q) + '</summary><p><strong>Answer:</strong> ' + esc(S.rightText(q)) + '</p><p>' + esc(q.ex) + '</p><p class="small"><a href="#/c/' + c.id + '/lesson/' + q.obj + '">' + esc(objName(c, q.obj)) + '</a></p></details>'; }).join('');
    paint(back(c) + '<h1>' + (SCHOOL ? 'Test results' : 'Exam results') + '</h1><section class="card"><p class="big">' + e.score + ' <span class="muted">/ ' + emax + '</span> ' + (pass ? '<span class="chip good">at or above pass (' + epass + ')</span>' : '<span class="chip bad">below pass (' + epass + ')</span>') + '</p><p>' + e.right + ' of ' + e.n + ' correct (' + pct(e.pct) + ').</p>' + (e.trust && SITE.trustLine ? '<p>' + SITE.trustLine(e.trust) + '</p>' : '') + '<p class="small muted">This is an estimate from our own questions, not an official score.</p></section>' +
      '<section class="card"><h2>By ' + (SCHOOL ? 'subject' : 'domain') + '</h2><ul class="list doms">' + doms + '</ul></section>' + (rev ? '<section class="card"><h2>Review every question</h2>' + rev + '</section>' : '') +
      '<div class="row"><a class="btn primary" href="#/c/' + c.id + '/review">Practice what I missed</a><a class="btn" href="#/c/' + c.id + '">Dashboard</a></div>', SCHOOL ? 'Test results' : 'Exam results');
    var rb = $('a[href$="/review"]'); if (rb) rb.onclick = function (ev) { ev.preventDefault(); var m = (e.review || []).filter(function (x) { return !x.ok; }).map(function (x) { return c.qIndex[x.id]; }).filter(Boolean); if (!m.length) return toast('You got them all right.'); startStudy(c, 'Exam mistakes', m); };
  }

  // ---------- Flashcards ----------
  function cardsPage(c) {
    var s = state(c.id), deck = S.dueCards(c, s, 20), k = 0, flipped = false, got = 0;
    if (!deck.length) return paint(back(c) + '<h1>Flashcards</h1><section class="card empty"><p class="big">All caught up</p><p>Cards come back on a schedule. Check again tomorrow.</p></section>', 'Flashcards');
    var draw = function () {
      if (k >= deck.length) { paint(back(c) + '<h1>Flashcards</h1><section class="card"><p class="big">' + got + ' of ' + deck.length + ' known</p><p>Cards you missed come back soon; known cards wait longer.</p></section><a class="btn" href="#/c/' + c.id + '">Dashboard</a>', 'Flashcards'); return; }
      var cd = deck[k];
      paint(back(c) + '<h1>Flashcards</h1><p class="muted small">Card ' + (k + 1) + ' of ' + deck.length + ' · ' + esc(objName(c, cd.obj)) + '</p>' +
        '<button class="flash' + (flipped ? ' on' : '') + '" id="flip" aria-live="polite"><span class="front">' + esc(cd.front) + '</span>' + (flipped ? '<span class="backside">' + esc(cd.back) + '</span>' : '<span class="small muted">Tap to show the answer</span>') + '</button>' +
        (flipped ? '<div class="row"><button class="btn bad" id="again">Again</button><button class="btn good" id="knew">I knew it</button></div>' : ''), 'Flashcards');
      $('#flip').onclick = function () { flipped = !flipped; draw(); var x = $('#knew'); if (x) x.focus(); };
      var a = $('#again'), b = $('#knew');
      if (a) a.onclick = function () { S.recordCard(s, cd.id, false); save(c.id); k++; flipped = false; draw(); };
      if (b) b.onclick = function () { S.recordCard(s, cd.id, true); got++; save(c.id); k++; flipped = false; draw(); };
    };
    draw();
  }

  // ---------- Plan ----------
  function planPage(c) {
    var s = state(c.id), p = S.planInfo(c, s);
    paint(back(c) + '<h1>Study plan</h1><form class="card" id="plan"><div class="field"><label for="date">' + (SCHOOL ? 'Goal date (for example, the end of the school year)' : 'Test date (if you have one)') + '</label><input type="date" id="date" value="' + esc(p.date) + '"></div>' +
      '<div class="field"><label for="per">Questions per day</label><select id="per">' + [10, 15, 20, 25, 30, 40, 60].map(function (n) { return '<option' + (n === p.perDay ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div><button class="btn primary">Save plan</button></form>' +
      (SCHOOL ? '<section class="card"><h2>A plan that works for most students</h2><ol><li>Most days: the daily drill (10 to 20 minutes; younger children 5 to 10 minutes with a grown-up).</li><li>Each week: read the lesson for one weak topic in each subject, then do its quick check.</li><li>When a subject shows Almost there or Mastered: take that subject\'s test.</li><li>When every subject is Mastered: take the end-of-grade test, then move up a grade.</li></ol></section>' : '<section class="card"><h2>A plan that works for most people</h2><ol><li>Every day: the daily drill and the flashcards that are due (15 to 25 minutes).</li><li>Each week: read the lessons for your three weakest objectives.</li><li>Every two weeks: a practice exam under time.</li><li>Book the real test when practice exams are comfortably above the pass mark' + (c.id === 'ged' ? ' and the official GED Ready test says Green' : '') + '.</li></ol></section>'), 'Study plan');
    $('#plan').onsubmit = function (e) { e.preventDefault(); s.plan = { date: $('#date').value, perDay: +$('#per').value }; s.t = Date.now(); save(c.id); toast('Plan saved'); go('#/c/' + c.id); };
  }

  // ---------- Essay practice (GED) ----------
  function essayPage(c) {
    var s = state(c.id);
    paint(back(c) + '<h1>Essay practice</h1><p>Read two passages that disagree, then explain which one is better supported, using evidence from both. You have 45 minutes, like the real test.</p>' +
      c.essays.map(function (x) { return '<section class="card"><h2>' + esc(x.title) + '</h2><a class="btn primary" href="#/c/' + c.id + '/essay/' + x.id + '">Start (45 min)</a></section>'; }).join('') +
      (s.essays.length ? '<section class="card"><h2>Your past essays</h2><ul class="list">' + s.essays.slice().reverse().map(function (e) { return '<li><span>' + esc(e.title) + ' · ' + new Date(e.at).toLocaleDateString() + '</span><span>' + e.words + ' words · self-score ' + e.score + '/6</span></li>'; }).join('') + '</ul></section>' : ''), 'Essay practice');
  }
  function essayRun(c, id) {
    var x = c.essays.filter(function (e) { return e.id === id; })[0]; if (!x) return go('#/c/' + c.id + '/essay');
    var end = Date.now() + 45 * 60e3;
    paint(back(c, '/essay', 'Essay practice') + '<h1>' + esc(x.title) + '</h1><p class="timer" id="etimer" role="timer"></p><div class="two"><section class="card"><h2>' + esc(x.a.title) + '</h2><p>' + esc(x.a.text) + '</p></section><section class="card"><h2>' + esc(x.b.title) + '</h2><p>' + esc(x.b.text) + '</p></section></div>' +
      '<section class="card"><p><strong>' + esc(x.prompt) + '</strong></p><label for="essay" class="sr">Your response</label><textarea id="essay" rows="16" spellcheck="false"></textarea><p class="small muted" id="wc">0 words</p></section>' +
      '<section class="card"><h2>Score yourself (0 to 2 each)</h2>' + [['t1', 'Argument and evidence: I picked a side and backed it with specific evidence from both passages.'], ['t2', 'Development and organization: clear introduction, body paragraphs, and conclusion; each idea explained.'], ['t3', 'Clarity and conventions: complete sentences, correct grammar and punctuation.']].map(function (t) {
        return '<fieldset class="trait"><legend>' + esc(t[1]) + '</legend>' + [0, 1, 2].map(function (n) { return '<label><input type="radio" name="' + t[0] + '" value="' + n + '"' + (n === 1 ? ' checked' : '') + '> ' + n + '</label>'; }).join('') + '</fieldset>';
      }).join('') + '<button class="btn primary" id="saveE">Save essay</button></section>', 'Essay');
    var ta = $('#essay'), wc = function () { var n = (ta.value.trim().match(/\S+/g) || []).length; $('#wc').textContent = n + ' words' + (n && n < 300 ? ' (strong essays are usually 300 to 500 words)' : ''); return n; };
    ta.oninput = wc;
    var t = setInterval(function () { var el = $('#etimer'); if (!el) return clearInterval(t); var left = Math.max(0, end - Date.now()); el.textContent = '⏱ ' + Math.floor(left / 60e3) + ':' + ('0' + Math.floor(left % 60e3 / 1000)).slice(-2) + ' left'; if (!left) { clearInterval(t); el.textContent = 'Time is up. Finish your sentence and score yourself.'; } }, 1000);
    $('#saveE').onclick = function () {
      var s = state(c.id), score = ['t1', 't2', 't3'].reduce(function (a, k) { return a + +$('input[name="' + k + '"]:checked').value; }, 0);
      s.essays.push({ at: Date.now(), id: x.id, title: x.title, words: wc(), score: score, text: ta.value.slice(0, 8000) });
      if (s.essays.length > 10) s.essays = s.essays.slice(-10);
      s.t = Date.now(); save(c.id); clearInterval(t); toast('Essay saved'); go('#/c/' + c.id + '/essay');
    };
  }
  function refPage(c) {
    paint(back(c) + '<h1>Formula sheet</h1><p class="muted">On test day you get a formula sheet and an on-screen calculator. Know where each formula is so you do not waste time.</p>' +
      c.reference.map(function (r) { return '<section class="card"><h2>' + esc(r[0]) + '</h2><ul>' + r[1].split(' · ').map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>'; }).join(''), 'Formula sheet');
  }

  // ---------- About ----------
  function about() {
    if (SITE.aboutHtml) return paint(SITE.aboutHtml, 'How it works');
    paint('<h1>How Learning Garage Study works</h1><section class="card"><p>We built this the way the most effective prep tools work, using what learning research says helps adults pass.</p><ul>' +
      '<li><strong>Practice testing.</strong> You learn more by answering questions than by re-reading. Every question explains why the answer is right.</li>' +
      '<li><strong>Spaced review.</strong> Questions you miss come back in 10 minutes, then tomorrow. Ones you know wait 3, 7, 16, then 35 days.</li>' +
      '<li><strong>Honest about guesses.</strong> Tick "I guessed" and a lucky right answer will not count as learned.</li>' +
      '<li><strong>Mixed practice.</strong> The daily drill mixes topics and leans toward your weak spots and the heaviest parts of the exam.</li>' +
      '<li><strong>Real test conditions.</strong> Timed practice exams weighted like the real blueprint, with performance-based items first.</li>' +
      '<li><strong>Know when you are ready.</strong> A readiness score on the real score scale, by domain, subject, or exam part.</li><li><strong>Hear it.</strong> Civics and English questions can be read aloud, because those tests and jobs are spoken.</li></ul>' +
      '<p class="small muted">All questions and lessons are original and mapped to the published exam objectives or official topics. Learning Garage is not affiliated with CompTIA, GED Testing Service, USCIS, FMCSA, or any state DMV.</p></section>' +
      '<section class="card"><h2>Your data</h2><p>Your progress is saved on this device. If you sign in with Google, it is also backed up to your account where only you can read it. It is kept separate from any children in your family account, and other parents in your family cannot see it.</p></section>', 'How it works');
  }

  // For school/check.js and school/learners.js, which add their own pages to these screens.
  window.LGApp = { icon: icon, courseList: courseList, googleG: '<svg class="g" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>', state: state, save: save, pull: pull, paint: paint, esc: esc, go: go, toast: toast, metric: metric, bar: bar, render: render, back: '<a class="back" href="#/">← ' + (SCHOOL ? 'All grades' : 'My courses') + '</a>',
    reset: function () { states = {}; pulled = {}; Object.keys(syncTimers).forEach(function (k) { clearTimeout(syncTimers[k]); }); session = null; writeSummary(); render(); },
    flush: function () { return Promise.all(Object.keys(syncTimers).map(function (k) { clearTimeout(syncTimers[k]); return states[k] && canSync() ? push(k) : null; })); } };

  // Inside the Android/iPhone app the parent site is not bundled: point its links at the website instead.
  if (window.Capacitor) $$('a[href^="../parents/"]').forEach(function (a) { a.href = 'https://learn.leadthewaylogistics.info/parents/' + a.getAttribute('href').replace('../parents/index.html', '').replace('../parents/', ''); });
  if (Cloud && Cloud.ready) Cloud.ready().then(function () { render(); }, function () { render(); });
  render();
  writeSummary();
})();
