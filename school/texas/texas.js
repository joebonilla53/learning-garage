// LGTexas: the skills check (school/#/check) and lessons for ages 12 to 14, on the Texas standards (TEKS, 19 TAC
// chapters 110, 111, 112, 113, 115 and 126). Pure logic, no screen code, so tests can drive it.
// Authoring: T.subject({ id, name, ask, strands: [{ id, name, more, taught, lesson, items, practice }] })
//   items:    [level, TEKS code, question, [RIGHT, wrong, wrong, wrong], passage?]   used only by the skills check
//   practice: [question, [RIGHT, wrong, ...], why]                                   used by lessons, never by the check
//   level is the grade the item is pitched at (6 to 9; 9 is a stretch). World cultures is a grade 6 course in Texas, so its
//   level shows how hard the thinking is, not a different course.
//   more: [grade id, topic id] of a matching lesson in school/grades. taught: the grade Texas teaches a history course.
// Scoring is item response theory, the method behind adaptive school tests: each answer moves an estimate of the
// learner's level, and the next question is picked near that estimate. "I don't know yet" counts as not right.
// The levels are set from the standards, not from a field trial, so results are a guide and never an official score.
(function () {
  'use strict';
  var ID = 'tx13', SLOPE = 1.6, GUESS = 0.2, MID = 7.5, SPREAD = 1.3;
  var subjects = [], byId = {}, strandById = {};

  function subject(s) {
    s.strands.forEach(function (st) {
      st.subject = s; strandById[st.id] = st;
      st.items = st.items.map(function (x, i) {
        var it = { id: st.id + '.' + (i + 1), strand: st.id, level: x[0], std: x[1], q: x[2], choices: x[3], passage: x[4] || '' };
        byId[it.id] = it; return it;
      });
    });
    subjects.push(s);
  }

  // ---------- Level estimate (3PL model, expected value over a grid) ----------
  function chance(level, item) { return GUESS + (1 - GUESS) / (1 + Math.exp(-SLOPE * (level - item.level))); }
  function estimate(answers) {
    var sum = 0, wsum = 0, sq = 0;
    for (var t = 3; t <= 12; t += 0.1) {
      var w = Math.exp(-Math.pow((t - MID) / SPREAD, 2) / 2);
      answers.forEach(function (a) { var p = chance(t, byId[a.id]); w *= a.r === 1 ? p : 1 - p; });
      wsum += w; sum += w * t; sq += w * t * t;
    }
    var m = sum / wsum;
    return { level: m, err: Math.sqrt(Math.max(0, sq / wsum - m * m)) };
  }

  // ---------- A round: one sitting or several, one subject at a time ----------
  function newRound(grade, now) { return { id: 'c' + (now || Date.now()).toString(36), at: now || Date.now(), t: now || Date.now(), grade: grade, a: [], done: 0 }; }
  function answersIn(round, sid, strandId) {
    return round.a.filter(function (a) { var it = byId[a.id]; return it && (!sid || strandById[it.strand].subject.id === sid) && (!strandId || it.strand === strandId); });
  }
  function total(s) { return s.ask * s.strands.length; }
  function progress(round, s) { return { n: answersIn(round, s.id).length, of: total(s) }; }
  // Strands take turns. Inside a strand: the unused item nearest the current estimate; items from earlier rounds last.
  function next(round, sid, earlier) {
    var s = subjects.filter(function (x) { return x.id === sid; })[0], got = answersIn(round, sid);
    if (got.length >= total(s)) return null;
    var st = s.strands.slice().sort(function (a, b) { return answersIn(round, sid, a.id).length - answersIn(round, sid, b.id).length; })[0];
    var mine = answersIn(round, sid, st.id), used = {}, old = {};
    mine.forEach(function (a) { used[a.id] = 1; });
    (earlier || []).forEach(function (r) { r.a.forEach(function (a) { old[a.id] = 1; }); });
    var level = estimate(mine.length ? mine : got.slice(-4)).level;
    return st.items.filter(function (i) { return !used[i.id]; }).sort(function (a, b) {
      return (Math.abs(a.level - level) + (old[a.id] ? 0.8 : 0)) - (Math.abs(b.level - level) + (old[b.id] ? 0.8 : 0));
    })[0];
  }
  // r: 1 right, 0 wrong, -1 "I don't know yet"
  function answer(round, id, r, now) {
    round.a.push({ id: id, r: r }); round.t = now || Date.now();
    if (subjects.every(function (s) { return answersIn(round, s.id).length >= total(s); })) round.done = round.t;
    return round;
  }

  // ---------- Report ----------
  var STATUS = {
    ahead: { label: 'Ahead', cls: 'good', rank: 3, say: 'Ready for harder work' },
    on: { label: 'On track', cls: 'good', rank: 2, say: 'Where a learner in this grade should be' },
    near: { label: 'Almost there', cls: 'warn', rank: 1, say: 'Some gaps to close' },
    work: { label: 'Needs work', cls: 'bad', rank: 0, say: 'Start here' }
  };
  function statusOf(level, grade) { var d = level - grade; return d >= 0.75 ? 'ahead' : d >= -0.25 ? 'on' : d >= -1.05 ? 'near' : 'work'; }
  function words(level) { return level < 6 ? 'below 6th grade' : level >= 9 ? '9th grade or higher' : Math.floor(level) + 'th grade'; }
  function report(round) {
    var g = round.grade || 8;
    var subs = subjects.map(function (s) {
      var a = answersIn(round, s.id); if (a.length < total(s)) return null;
      var e = estimate(a);
      return { id: s.id, name: s.name, status: statusOf(e.level, g), level: Math.round(e.level * 10) / 10, n: a.length, right: a.filter(function (x) { return x.r === 1; }).length,
        strands: s.strands.map(function (st) {
          var b = answersIn(round, s.id, st.id), se = estimate(b);
          return { id: st.id, name: st.name, status: statusOf(se.level, g), level: Math.round(se.level * 10) / 10, n: b.length, right: b.filter(function (x) { return x.r === 1; }).length,
            stds: b.filter(function (x) { return x.r !== 1; }).map(function (x) { return byId[x.id].std; }), later: st.taught > g ? st.taught : 0 };
        }) };
    }).filter(Boolean);
    var all = []; subs.forEach(function (s) { s.strands.forEach(function (x) { all.push(Object.assign({ subject: s.name }, x)); }); });
    var up = function (a, b) { return a.level - b.level; };
    return { id: round.id, at: round.at, done: round.done, grade: g, of: subjects.length, subjects: subs,
      focus: all.filter(function (x) { return !x.later && (x.status === 'work' || x.status === 'near'); }).sort(up).slice(0, 5),
      strengths: all.filter(function (x) { return x.status === 'on' || x.status === 'ahead'; }).sort(function (a, b) { return up(b, a); }).slice(0, 5) };
  }

  // ---------- Lessons: one course in the school's own format ----------
  function finish() {
    var S = window.LGStudy, lessons = {}, questions = [];
    var weights = { ela: 20, math: 25, sci: 20, world: 15, hist: 12, well: 8 };
    var domains = subjects.map(function (s) {
      return { id: s.id, name: s.name, weight: weights[s.id], objectives: s.strands.map(function (st) {
        var id = 'tx-' + st.id, codes = [];
        lessons[id] = st.lesson; if (st.more) lessons[id].more = st.more;
        st.items.forEach(function (i) { if (codes.indexOf(i.std) < 0 && i.level < 9) codes.push(i.std); });
        st.practice.forEach(function (x) { questions.push(S.Q(id, x[0], x[1], x[2])); });
        return { id: id, name: st.name, std: 'TEKS ' + codes.join(', ') };
      }) };
    });
    S.register({
      id: ID, kind: 'texas', gradeOrder: 8.5, group: 'Middle school: 6th to 8th', title: 'Texas skills, ages 12 to 14', short: 'Texas skills', code: 'TEKS',
      tagline: 'Every area a 13-year-old should know: English, math, science, world cultures, history and civics, health, money and technology.',
      about: 'One lesson and practice set for each skill in the skills check, matched to the Texas Essential Knowledge and Skills (TEKS) for grades 6 to 8.',
      official: [['Texas Essential Knowledge and Skills (tea.texas.gov)', 'https://tea.texas.gov/academics/curriculum-standards/teks-review/texas-essential-knowledge-and-skills']],
      disclaimer: 'Original lessons and questions by Learning Garage, matched to the TEKS. Not a STAAR test, and not made or approved by the Texas Education Agency.',
      perDomainReadiness: true, unitsNote: 'Each subject is scored on its own, from practice here. The skills check is separate.',
      domains: domains, lessons: lessons, questions: questions, defaultPerDay: 15,
      scale: { min: 0, pass: 80, max: 100, passPct: 0.8, label: 'Mastery estimate', word: 'mastered at' },
      forms: domains.map(function (d) { return { id: d.id, name: d.name + ' test', domains: [d.id], minutes: 0, count: 12, note: 'Practice questions from every ' + d.name + ' skill. No hints until the end.' }; })
    });
  }

  window.LGTexas = { ID: ID, subject: subject, finish: finish, subjects: subjects, item: function (id) { return byId[id]; }, strand: function (id) { return strandById[id]; },
    chance: chance, estimate: estimate, newRound: newRound, next: next, answer: answer, progress: progress, total: total, report: report, statusOf: statusOf, words: words, STATUS: STATUS };
})();
