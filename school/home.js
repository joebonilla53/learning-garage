// The learner's side of School: signed-out front page, dashboard, side menu and the list of grades (docs/ACCOUNTS-AND-TESTS.md).
// One plain, grown-up look for every age in School; the cartoon style belongs only to the little kids' app.
(function () {
  'use strict';
  var S = window.LGStudy, A = window.LGApp, L = window.LGLearners, T = window.LGTexas, SITE = window.LG_SITE, esc = A.esc;
  var DONE = 0.8, DAY = 864e5;
  function pct(x) { return Math.round((x || 0) * 100); }
  function gradeOf() { var a = L.active(); return (a && S.get(a.grade)) || S.get('g8'); }
  function hasTexas(g) { return g.gradeOrder >= 7 && g.gradeOrder <= 10; } // 6th to 9th grade
  function check() { return A.state(T.ID).checks.slice(-1)[0]; }
  // The next topic in a subject: the first one, in teaching order, that is not mastered yet.
  function nextIn(c, d) { return d.objectives.filter(function (o) { return S.objMastery(c, A.state(c.id), o.id) < DONE; })[0]; }
  function lesson(c, id) { return '#/c/' + c.id + '/lesson/' + id; }

  // One clear thing to do now, in this order: finish or take the skills check, its first gap, reviews due, the next topic.
  function upNext(g) {
    var r = hasTexas(g) && check(), of = T.subjects.reduce(function (n, s) { return n + T.total(s); }, 0), n = r ? T.subjects.reduce(function (x, s) { return x + T.progress(r, s).n; }, 0) : 0;
    if (r && !r.done) return { tag: 'Skills check', title: 'Pick up where you stopped', text: n + ' of ' + of + ' questions done. Do one part at a time.', href: '#/check', go: 'Continue', bar: n / of };
    if (!r && hasTexas(g)) return { tag: 'Start here', title: 'Take the skills check', text: 'Six short parts, about two hours in all, in any order. You get a report of what you know and what to learn next.', href: '#/check', go: 'Start the skills check' };
    var gap = r && T.report(r).focus.filter(function (x) { return S.objMastery(S.get(T.ID), A.state(T.ID), 'tx-' + x.id) < DONE; })[0];
    if (gap) return { tag: 'From your report', title: gap.name, text: gap.subject + '. A short lesson, then a quick check.', href: lesson(S.get(T.ID), 'tx-' + gap.id), go: 'Open the lesson' };
    var due = S.due(g, A.state(g.id)).length;
    if (due >= 5) return { tag: 'Review', title: due + ' questions are due', text: 'Reviewing now is what makes them stick.', href: '#/c/' + g.id, go: 'Open ' + g.title };
    var d = g.domains.slice().sort(function (a, b) { return S.domainMastery(g, A.state(g.id), a.id) - S.domainMastery(g, A.state(g.id), b.id); }).filter(function (x) { return nextIn(g, x); })[0];
    if (!d) return { tag: g.title, title: 'Every subject is mastered', text: 'Take the end-of-grade test, then move up a grade.', href: '#/c/' + g.id + '/exam', go: 'See the tests' };
    var o = nextIn(g, d); return { tag: d.name, title: o.name, text: 'A short lesson, then a quick check.', href: lesson(g, o.id), go: 'Open the lesson' };
  }
  function week() {
    var out = [], now = Date.now();
    for (var i = 6; i >= 0; i--) {
      var k = S.today(now - i * DAY), n = 0, secs = 0;
      S.list().forEach(function (c) { var d = A.state(c.id).days[k]; if (d) { n += d.n; secs += d.s || 0; } });
      out.push({ d: new Date(now - i * DAY), n: n, secs: secs });
    }
    return out;
  }
  function weekCard() {
    var w = week(), days = w.filter(function (x) { return x.n; }).length, n = w.reduce(function (a, x) { return a + x.n; }, 0), min = Math.round(w.reduce(function (a, x) { return a + x.secs; }, 0) / 60), top = Math.max.apply(null, w.map(function (x) { return x.n; }).concat([1]));
    return '<section class="card week"><h2>This week</h2><dl class="figs"><div><dt>Days active</dt><dd>' + days + '</dd></div><div><dt>Practice questions</dt><dd>' + n + '</dd></div><div><dt>Minutes</dt><dd>' + min + '</dd></div></dl>' +
      '<div class="wk" role="img" aria-label="Practice questions each day: ' + w.map(function (x) { return x.d.toLocaleDateString('en-US', { weekday: 'long' }) + ' ' + x.n; }).join(', ') + '">' + w.map(function (x) { return '<span><i style="height:' + Math.round(x.n / top * 100) + '%"></i><b>' + x.d.toLocaleDateString('en-US', { weekday: 'narrow' }) + '</b></span>'; }).join('') + '</div></section>';
  }
  function testsCard(g) {
    var all = []; S.list().forEach(function (c) { A.state(c.id).exams.forEach(function (e, i) { all.push({ c: c, e: e, i: i }); }); });
    all.sort(function (a, b) { return b.e.at - a.e.at; });
    return '<section class="card"><h2>Recent tests</h2>' + (all.length ? '<ul class="list">' + all.slice(0, 4).map(function (x) { var f = x.c.forms.filter(function (y) { return y.id === x.e.form; })[0]; return '<li><a href="#/c/' + x.c.id + '/exam/result/' + x.i + '">' + esc(x.c.short + ': ' + (f ? f.name : 'Test')) + '</a><strong>' + x.e.score + '</strong></li>'; }).join('') + '</ul>' : '<p class="muted">No tests yet. Take one when a subject reaches 80% mastered.</p>') + '<a class="btn small" href="#/c/' + g.id + '/exam">See the tests</a></section>';
  }
  function dashboard() {
    var a = L.active(), g = gradeOf(), u = upNext(g), h = new Date().getHours();
    A.paint('<header class="dash"><h1>Good ' + (h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening') + ', ' + esc(a.name) + '</h1><p class="muted">' + esc(g.title) + '</p></header>' +
      '<section class="next" aria-labelledby="nexth"><div><p class="tag">' + esc(u.tag) + '</p><h2 id="nexth">' + esc(u.title) + '</h2><p>' + esc(u.text) + '</p>' + (u.bar != null ? A.bar(u.bar, pct(u.bar) + '% done') : '') + '</div><a class="btn primary big" href="' + u.href + '">' + esc(u.go) + '</a></section>' +
      '<h2 class="sec">Subjects</h2><div class="subs">' + g.domains.map(function (d) {
        var m = S.domainMastery(g, A.state(g.id), d.id), o = nextIn(g, d);
        return '<article class="card sub"><div class="subh">' + A.icon(d.id) + '<h3><a href="#/c/' + g.id + '/learn#d' + d.id + '">' + esc(d.name) + '</a></h3><span class="pc">' + pct(m) + '%</span></div>' + A.bar(m, d.name + ' ' + pct(m) + '% mastered') + (o ? '<p class="small"><span class="muted">Next:</span> <a href="' + lesson(g, o.id) + '">' + esc(o.name) + '</a></p>' : '<p class="small">All topics mastered</p>') + '</article>';
      }).join('') + '</div><div class="two">' + weekCard() + testsCard(g) + '</div>' +
      '<section class="acct">' + L.syncLine() + '</section>', 'Home');
  }
  function gradesPage() { A.paint((L.active() ? A.back : '') + '<header class="pagehead"><h1>All grades</h1><p class="muted">Work ahead, or go back and fill a gap. Nothing is locked.</p></header>' + A.courseList(), 'All grades'); }

  // Signed out: say what this is, and offer one obvious way in for a learner and one for a parent.
  function front() {
    var C = window.LGCloud, on = C && C.enabled() && !C.session(), known = L.list();
    return '<section class="front"><div class="pitch"><h1>Know what you know. Learn what you don’t.</h1><p>Lessons and tests for every grade, Pre-K to 12th, matched to school standards. No ads.</p><ul><li>A skills check on the Texas standards for 6th to 8th grade</li><li>Short lessons picked from your own results</li><li>Reports a parent can read in a minute</li></ul></div>' +
      '<div class="card signin"><h2>' + (known.length ? 'Choose your profile' : 'Sign in to School') + '</h2>' +
      (known.length ? '<div class="profs">' + known.map(function (x) { return '<button class="btn prof" data-who="' + esc(x.id) + '"><span class="ava" aria-hidden="true">' + esc((x.name || '?').charAt(0).toUpperCase()) + '</span><span><strong>' + esc(x.name) + '</strong><br><span class="muted small">' + esc(L.gradeName(x.grade)) + '</span></span></button>'; }).join('') + '</div>' : '') +
      (on ? '<button class="btn google" id="whoSign">' + A.googleG + '<span>Sign in with Google</span></button><p class="small muted">For parents, and learners 13 or older whose parent has linked their account.</p>' : '') +
      '<a class="btn' + (on || known.length ? '' : ' primary') + '" href="#/who">' + (known.length ? 'Add a learner' : 'Set up a learner without an account') + '</a><p class="small muted alt">Parent? <a href="../parents/index.html">Open the family dashboard</a></p></div></section>';
  }
  function side(cur) {
    var a = L.active(); if (!a) return '';
    var g = gradeOf(), here = location.hash.replace(/^#\/?/, ''), r = check();
    var li = function (href, ic, label, on, n) { return '<li><a href="' + href + '"' + (on ? ' aria-current="page"' : '') + '>' + A.icon(ic) + '<span class="sname">' + esc(label) + '</span>' + (n != null ? '<span class="sscore">' + n + '%</span>' : '') + '</a></li>'; };
    return '<nav aria-label="School"><ul>' + li('#/', 'home', 'Home', here === '') + (hasTexas(g) ? li('#/check', 'check', 'Skills check', here.split('/')[0] === 'check' && here !== 'check/report') + (r && T.report(r).subjects.length ? li('#/check/report', 'report', 'My report', here === 'check/report') : '') : '') + li('#/c/' + g.id + '/exam', 'exam', 'Tests', here === 'c/' + g.id + '/exam') + '</ul>' +
      '<p class="sidegroup">Subjects</p><ul>' + g.domains.map(function (d) { return li('#/c/' + g.id + '/learn#d' + d.id, d.id, d.name, false, pct(S.domainMastery(g, A.state(g.id), d.id))); }).join('') + '</ul>' +
      '<p class="sidegroup">Courses</p><ul>' + li('#/c/' + g.id, g.id, g.title, cur === g.id) + (hasTexas(g) ? li('#/c/' + T.ID, T.ID, 'Texas skills', cur === T.ID) : '') + li('#/grades', 'learn', 'All grades', here === 'grades') + '</ul></nav>';
  }
  SITE.home = function () { if (!L.active() || L.offered()) return false; dashboard(); return true; };
  SITE.homeTop = function () { return L.offered() ? L.panel() : front(); };
  SITE.homeWire = L.wire;
  SITE.side = side;
  SITE.pages.grades = gradesPage;
  // The account link in the top bar: the learner's initial and name, or Sign in.
  SITE.chrome = function () {
    var me = document.getElementById('me'), a = L.active(); if (!me) return;
    me.innerHTML = a ? '<span class="ava" aria-hidden="true">' + esc((a.name || '?').charAt(0).toUpperCase()) + '</span><span>' + esc(a.name) + '</span>' : 'Sign in';
    var ck = document.querySelector('.topnav [data-nav="check"]'); if (ck) ck.hidden = !!a && !hasTexas(gradeOf());
  };
  A.render();
})();
