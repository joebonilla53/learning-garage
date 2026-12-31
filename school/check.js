// The skills check screens (school/#/check): intro, one question at a time, and the strengths and gaps report.
// Logic and questions are in school/texas/. Rounds are saved in the learner's 'tx13' state, so a check can be stopped and
// picked up later on any device where the learner is signed in.
(function () {
  'use strict';
  var T = window.LGTexas, S = window.LGStudy, L = window.LGLearners, A = window.LGApp, esc = A.esc;
  var WAIT = 42 * 864e5; // six weeks between rounds, so a retake shows learning and not memory
  var $ = function (s) { return document.querySelector(s); };
  function st() { return A.state(T.ID); }
  function rounds() { return st().checks; }
  function current() { var r = rounds().slice(-1)[0]; return r && !r.done ? r : null; }
  function gradeNow() { var a = L.active(), g = a && S.get(a.grade), n = g ? g.gradeOrder - 1 : 8; return Math.max(6, Math.min(9, n)); }
  function save() { var s = st(); s.t = Date.now(); A.save(T.ID); }
  function chip(k) { return '<span class="chip ' + T.STATUS[k].cls + '">' + T.STATUS[k].label + '</span>'; }
  function mins(n) { return Math.max(5, Math.round(n * 1.1 / 5) * 5); }
  function day(t) { return new Date(t).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }); }

  function homeCard() {
    var a = L.active(), g = a && S.get(a.grade); if (g && (g.gradeOrder < 7 || g.gradeOrder > 10)) return '';
    var r = rounds().slice(-1)[0], n = r ? r.a.length : 0, of = T.subjects.reduce(function (x, s) { return x + T.total(s); }, 0);
    return '<section class="card checkcard"><h2>Skills check: where are you now?</h2><p>' + (!r ? 'Find out what you already know and what to work on, in English, math, science, world cultures, history and civics, and health and technology. Based on the Texas standards for 6th to 8th grade, with harder questions if you are ready for them.'
      : r.done ? 'Finished ' + day(r.done) + '. Your report shows your strengths and what to work on first.' : n + ' of ' + of + ' questions done. Pick up where you stopped.') + '</p>' + (r && !r.done ? A.bar(n / of, n + ' of ' + of + ' done') : '') +
      '<div class="row">' + (r && r.done ? '<a class="btn primary" href="#/check/report">See the report</a>' : '<a class="btn primary" href="#/check">' + (r ? 'Continue' : 'Start the skills check') + '</a>') + '</div></section>';
  }

  // The learner's saved answers from other devices come first, so a check never starts over or runs on an old copy.
  // Waits up to 6 seconds; offline, it goes on with what this device has.
  function latest(then) {
    var a = L.active(), at = location.hash, C = window.LGCloud;
    if (!a || !a.cloud) return then();
    A.paint(A.back + '<p class="muted" role="status">Loading your answers…</p>', 'Skills check');
    Promise.race([C.ready().catch(function () {}).then(function () { return A.pull(T.ID); }), new Promise(function (ok) { setTimeout(ok, 6000); })]).then(function () { if (location.hash === at) then(); });
  }
  function page(p) {
    if (p[0] === 'q') return latest(function () { question(p[1]); });
    if (p[0] === 'report') return latest(function () { report(p[1]); });
    if (!L.active()) {
      A.paint(A.back + '<h1>Skills check</h1><section class="card"><p>First, tell us who is learning, so the results go to the right person.</p><a class="btn primary" href="#/who">Set up a learner</a></section>', 'Skills check'); return;
    }
    var draw = function () {
      var r = rounds().slice(-1)[0], cur = current();
      A.paint(A.back + '<h1>Skills check</h1><section class="card"><p>Six short parts. Do them in any order and take a break whenever you like. Your answers are saved as you go.</p><ul><li>Questions get harder or easier depending on your answers. Everyone meets some they cannot do.</li><li>Do not guess. Choose <strong>I don’t know yet</strong>, so the report helps you.</li><li>Work on your own, with no search or AI help. Scratch paper is fine. There is no timer.</li></ul></section>' +
        '<section class="card"><ul class="list">' + T.subjects.map(function (s) {
          var g = cur ? T.progress(cur, s) : r ? T.progress(r, s) : { n: 0, of: T.total(s) }, done = g.n >= g.of;
          return '<li><span><strong>' + esc(s.name) + '</strong> <span class="muted small">' + g.of + ' questions, about ' + mins(g.of) + ' minutes</span></span>' + (done ? '<span class="chip good">Done</span>' : '<a class="btn small' + (g.n ? '' : ' primary') + '" href="#/check/q/' + s.id + '" aria-label="' + (g.n ? 'Continue ' : 'Start ') + esc(s.name) + '">' + (g.n ? 'Continue (' + g.n + ' of ' + g.of + ')' : 'Start') + '</a>') + '</li>';
        }).join('') + '</ul></section>' +
        (r && T.report(r).subjects.length ? '<div class="row"><a class="btn primary" href="#/check/report">See the report' + (r.done ? '' : ' so far') + '</a>' + (r.done ? '<button class="btn" id="again">Take a new skills check</button>' : '') + '</div>' +
          (r.done && Date.now() - r.done < WAIT ? '<p class="small muted">Best after ' + day(r.done + WAIT) + ', when you have had time to learn. Sooner than that, you may just remember the questions.</p>' : '') : ''), 'Skills check');
      var b = $('#again'); if (b) b.onclick = function () { rounds().push(T.newRound(gradeNow())); save(); draw(); };
    };
    draw();
    A.pull(T.ID).then(function () { if (location.hash === '#/check') draw(); });
  }

  function question(sid) {
    var s = T.subjects.filter(function (x) { return x.id === sid; })[0];
    if (!s || !L.active()) return A.go('#/check');
    var r = current();
    if (!r) { if (rounds().length) return A.go('#/check'); r = T.newRound(gradeNow()); rounds().push(r); }
    var item = T.next(r, sid, rounds().slice(0, -1)), g = T.progress(r, s);
    if (!item) {
      var left = T.subjects.filter(function (x) { var y = T.progress(r, x); return y.n < y.of; });
      A.paint('<h1>' + esc(s.name) + ': done</h1><section class="card"><p>Good work. ' + (left.length ? left.length + (left.length === 1 ? ' part' : ' parts') + ' to go. This is a good time for a break.' : 'That was the last part.') + '</p><div class="row"><a class="btn primary" href="#/check/report">See the report' + (left.length ? ' so far' : '') + '</a>' + (left.length ? '<a class="btn" href="#/check/q/' + left[0].id + '">Next: ' + esc(left[0].name) + '</a>' : '') + '</div></section>', 'Skills check'); return;
    }
    var order = S.shuffle([0, 1, 2, 3]), pickd = null;
    A.paint('<div class="qhead"><span>' + esc(s.name) + ' · Question ' + (g.n + 1) + ' of ' + g.of + '</span><a href="#/check">Save and stop</a></div>' + A.bar(g.n / g.of, g.n + ' of ' + g.of + ' done') +
      '<section class="card q">' + (item.passage ? '<blockquote class="passage">' + esc(item.passage) + '</blockquote>' : '') + '<p class="stem" id="stem">' + esc(item.q) + '</p><div class="choices" role="radiogroup" aria-labelledby="stem">' +
      order.map(function (o, i) { return '<button type="button" class="choice" role="radio" aria-checked="false" data-o="' + o + '"><span class="key">' + 'ABCD'[i] + '</span><span>' + esc(item.choices[o]) + '</span></button>'; }).join('') +
      '</div></section><div class="row"><button class="btn primary big" id="ans" disabled>Next</button><button class="btn" id="idk">I don’t know yet</button></div>', 'Skills check');
    var btns = Array.prototype.slice.call(document.querySelectorAll('[data-o]'));
    btns.forEach(function (b) { b.onclick = function () { pickd = +b.dataset.o; btns.forEach(function (x) { x.setAttribute('aria-checked', x === b); }); $('#ans').disabled = false; }; });
    var send = function (v) { var now = current(); if (!now || now.id !== r.id) return question(sid); r = now; if (T.next(r, sid, rounds().slice(0, -1)) !== item) return question(sid); T.answer(r, item.id, v); if (r.done) A.metric('exam:tx13'); save(); question(sid); };
    $('#ans').onclick = function () { send(pickd === 0 ? 1 : 0); };
    $('#idk').onclick = function () { send(-1); };
  }

  function lessonLink(x) { return '<a class="btn small" href="#/c/' + T.ID + '/lesson/tx-' + x.id + '" aria-label="Lesson: ' + esc(x.name) + '">Lesson</a>'; }
  function report(id) {
    var r = rounds().filter(function (x) { return id ? x.id === id : T.report(x).subjects.length; }).slice(-1)[0];
    if (!r) return A.go('#/check');
    var p = T.report(r), a = L.active(), past = rounds().filter(function (x) { return x.done && x.id !== r.id; });
    A.paint(A.back + '<h1>' + (a ? esc(a.name) + ': s' : 'S') + 'kills report</h1><p class="muted">' + day(p.at) + ' · compared with ' + p.grade + 'th grade' + (p.done ? '' : ' · ' + p.subjects.length + ' of ' + p.of + ' parts finished') + '</p>' +
      '<div class="two"><section class="card"><h2>Work on these first</h2>' + (p.focus.length ? '<ol class="list">' + p.focus.map(function (x) { return '<li><span><strong>' + esc(x.name) + '</strong><br>' + chip(x.status) + '</span>' + lessonLink(x) + '</li>'; }).join('') + '</ol><p class="small muted">Take one lesson at a time, then its quick check. Two or three a week is plenty.</p>' : '<p>No gaps found so far. Go for the harder lessons in 9th grade.</p>') + '</section>' +
      '<section class="card"><h2>Strengths</h2>' + (p.strengths.length ? '<ul class="list">' + p.strengths.map(function (x) { return '<li><strong>' + esc(x.name) + '</strong>' + chip(x.status) + '</li>'; }).join('') + '</ul>' : '<p>Nothing is at grade level yet. The “Work on these first” list is the way there.</p>') + '</section></div>' +
      p.subjects.map(function (s) {
        return '<section class="card"><div class="row spread"><h2>' + esc(s.name) + '</h2>' + chip(s.status) + '</div><p class="small muted">Working ' + (s.level < 6 ? 'below 6th grade level' : 'at about ' + T.words(s.level) + ' level') + '. ' + s.right + ' of ' + s.n + ' right.</p><ul class="list">' + s.strands.map(function (x) {
          return '<li><span>' + esc(x.name) + ' <span class="muted small">' + x.right + ' of ' + x.n + ' right' + (x.later ? ' · taught in ' + x.later + 'th grade, so gaps are expected' : '') + '</span></span><span class="row">' + chip(x.status) + lessonLink(x) + '</span></li>';
        }).join('') + '</ul></section>';
      }).join('') +
      '<details class="card"><summary><strong>How to read this</strong></summary><ul>' + ['ahead', 'on', 'near', 'work'].map(function (k) { return '<li>' + chip(k) + ' ' + T.STATUS[k].say + '.</li>'; }).join('') + '</ul><p>The questions adapt, so most people get some wrong. The label counts more than the number right.</p><p>Each skill has only 4 or 5 questions. Treat a subject label as a good guide and a single skill label as a first look. The lesson’s quick check will confirm it.</p><p class="small muted">Questions follow the Texas Essential Knowledge and Skills (TEKS). This is not a STAAR test or an official grade, and the levels have not been tried out on a large group of students. It does not test writing an essay, the arts, physical education or a second language.</p></details>' +
      (past.length ? '<section class="card"><h2>Earlier checks</h2><ul class="list">' + past.map(function (x) { return '<li><a href="#/check/report/' + x.id + '">' + day(x.done) + '</a></li>'; }).join('') + '</ul></section>' : '') +
      '<div class="row noprint"><button class="btn" id="print">Print or save as PDF</button>' + (p.done ? '' : '<a class="btn primary" href="#/check">Continue the skills check</a>') + '</div>', 'Skills report');
    $('#print').onclick = function () { window.print(); };
  }

  var SITE = window.LG_SITE;
  SITE.pages = { check: page, who: L.whoPage };
  SITE.homeTop = function () { return L.panel() + homeCard(); };
  SITE.homeWire = L.wire;
  L.start(A);
  A.render();
})();
