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
  // A part can be taken again: a 'redo' entry makes only the answers after it count. The list of answers only ever grows,
  // because copies on two devices are merged by keeping the longer one (learn/engine.js).
  function attempt(round, sid) { return round.a.filter(function (a) { return a.id === 'redo' && a.sid === sid; }).length; }
  function latest(round, sid) {
    if (!sid) return round.a;
    var from = 0; round.a.forEach(function (a, i) { if (a.id === 'redo' && a.sid === sid) from = i + 1; });
    return from ? round.a.slice(from) : round.a;
  }
  function redo(round, sid) { round.a.push({ id: 'redo', sid: sid }); round.done = 0; round.t = Date.now(); }
  // The learner left the page while a question was open: note it, and do not use that question again in this part.
  // secs 0: they stopped or reloaded, which swaps the question but does not count as leaving.
  function left(round, sid, qid, secs) { round.a.push({ id: 'left', sid: sid, q: qid, s: Math.round(secs || 0) }); round.t = Date.now(); }
  // How far to trust one part: times and seconds away, and answers given faster than the question can be read (under half
  // the reading time at 240 words a minute). The 30% line is the one NWEA uses for MAP Growth retests.
  function tooFast(it, secs) { return secs < Math.max(2, (it.q + ' ' + (it.passage || '') + ' ' + it.choices.join(' ')).split(/\s+/).length / 8); }
  function flagged(t) { return t.left >= 3 || t.away >= 60 || (t.n > 0 && t.fast / t.n >= 0.3); }
  function trust(round, sid) {
    var gone = latest(round, sid).filter(function (a) { return a.id === 'left' && a.sid === sid && a.s > 0; }), got = answersIn(round, sid);
    var t = { left: gone.length, away: gone.reduce(function (n, a) { return n + a.s; }, 0), n: got.length, fast: got.filter(function (a) { return a.s != null && a.r !== -1 && tooFast(byId[a.id], a.s); }).length };
    t.flag = flagged(t); return t;
  }
  // Three right answers, hardest first and from different skills, for a parent to ask about aloud.
  function talk(round, sid) {
    var seen = {}, first = [], more = [];
    answersIn(round, sid).filter(function (a) { return a.r === 1 && !byId[a.id].passage; }).map(function (a) { return byId[a.id]; }).sort(function (a, b) { return b.level - a.level; })
      .forEach(function (it) { (seen[it.strand] ? more : first).push(it); seen[it.strand] = 1; });
    return first.concat(more).slice(0, 3).map(function (it) { return { q: it.q, a: it.choices[0] }; });
  }
  function answersIn(round, sid, strandId) {
    return latest(round, sid).filter(function (a) { var it = byId[a.id]; return it && (!sid || strandById[it.strand].subject.id === sid) && (!strandId || it.strand === strandId); });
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
    var gone = {}; latest(round, sid).forEach(function (a) { if (a.id === 'left') gone[a.q] = 1; });
    latest(round, sid) === round.a || round.a.forEach(function (a) { old[a.id] = 1; });
    var level = estimate(mine.length ? mine : got.slice(-4)).level;
    var open = st.items.filter(function (i) { return !used[i.id]; }), fresh = open.filter(function (i) { return !gone[i.id]; });
    return (fresh.length ? fresh : open).sort(function (a, b) {
      return (Math.abs(a.level - level) + (old[a.id] ? 0.8 : 0)) - (Math.abs(b.level - level) + (old[b.id] ? 0.8 : 0));
    })[0];
  }
  // r: 1 right, 0 wrong, -1 "I don't know yet"
  function answer(round, id, r, now, secs) {
    round.a.push(secs == null ? { id: id, r: r } : { id: id, r: r, s: Math.round(secs) }); round.t = now || Date.now();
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
        trust: trust(round, s.id), key: round.id + '-' + s.id + '-' + attempt(round, s.id), talk: talk(round, s.id),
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
    chance: chance, estimate: estimate, newRound: newRound, next: next, answer: answer, progress: progress, total: total, report: report, redo: redo, left: left, trust: trust, flagged: flagged, tooFast: tooFast, statusOf: statusOf, words: words, STATUS: STATUS };
})();
