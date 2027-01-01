// LGStudy: the study engine behind Learning Garage Study (learn/). Plain functions, no screen code, so tests can drive it.
// What it does, and the learning research behind each part (docs/ADULT-LEARNING.md):
//  - Retrieval practice: every question asks you to recall, then explains the answer (testing effect).
//  - Spaced repetition: each question and flashcard sits in a Leitner box 0-5; right answers wait longer before they
//    come back (1, 3, 7, 16, 35 days), wrong ones come back in 10 minutes and drop to box 1.
//  - "I guessed" button: a lucky guess does not count as learned (calibration), it comes back tomorrow.
//  - Interleaving: the daily drill mixes objectives, weighted by exam weight and by how weak you are.
//  - Exam simulation: timed, weighted like the blueprint, performance-based items first, no feedback until the end.
//  - Readiness: mastery per objective rolls up to domains and to an overall estimate on the real score scale.
(function () {
  'use strict';
  var DAY = 864e5;
  var INTERVAL_DAYS = [0, 1, 3, 7, 16, 35];
  var MASTERED_BOX = 4;
  var courses = {}, order = [];

  // ---------- Authoring helpers (used by learn/courses/*.js) ----------
  var auto = 0;
  function id(obj) { auto += 1; return obj + '#' + auto; }
  function Q(obj, q, choices, ex) { return { id: id(obj), obj: obj, type: 'mc', q: q, choices: choices, answer: [0], ex: ex }; }
  function M(obj, q, choices, answer, ex) { return { id: id(obj), obj: obj, type: 'multi', q: q, choices: choices, answer: answer.slice().sort(), ex: ex }; }
  function O(obj, q, items, ex) { return { id: id(obj), obj: obj, type: 'order', q: q, items: items, ex: ex, pbq: true }; }
  function P(obj, q, pairs, ex) { return { id: id(obj), obj: obj, type: 'match', q: q, pairs: pairs, ex: ex, pbq: true }; }

  function register(c) {
    // Stable ids: the n-th question of an objective is "obj#n" no matter how files are ordered.
    var per = {};
    c.questions.forEach(function (q) { per[q.obj] = (per[q.obj] || 0) + 1; q.id = c.id + ':' + q.obj + '#' + per[q.obj]; });
    (c.cards || []).forEach(function (k, i) { k.id = c.id + ':card' + (i + 1); });
    c.objIndex = {};
    c.domains.forEach(function (d) { d.objectives = d.objectives.map(function (o) { var x = Array.isArray(o) ? { id: o[0], name: o[1] } : o; x.domain = d.id; c.objIndex[x.id] = x; return x; }); });
    c.byObj = {};
    c.questions.forEach(function (q) { (c.byObj[q.obj] = c.byObj[q.obj] || []).push(q); });
    c.qIndex = {};
    c.questions.forEach(function (q) { c.qIndex[q.id] = q; });
    if (!courses[c.id]) order.push(c.id);
    courses[c.id] = c;
    return c;
  }
  function get(id) { return courses[id] || null; }
  function list() { return order.map(function (k) { return courses[k]; }); }

  // ---------- Randomness (seedable for tests) ----------
  var rnd = Math.random;
  function setRandom(fn) { rnd = fn || Math.random; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- State ----------
  function today(now) { var d = new Date(now || Date.now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fresh() { return { v: 1, q: {}, c: {}, exams: [], days: {}, lessons: {}, essays: [], plan: {}, checks: [], t: 0 }; }
  function normalize(s) {
    var f = fresh();
    if (!s || typeof s !== 'object') return f;
    Object.keys(f).forEach(function (k) { if (s[k] == null || typeof s[k] !== typeof f[k] || Array.isArray(s[k]) !== Array.isArray(f[k])) s[k] = f[k]; });
    return s;
  }

  // ---------- Grading ----------
  // A "view" is a question as shown: choices shuffled, and for order/match the items shuffled too.
  function view(q) {
    if (q.type === 'mc' || q.type === 'multi') {
      var idx = shuffle(q.choices.map(function (_, i) { return i; }));
      return { q: q, order: idx, choices: idx.map(function (i) { return q.choices[i]; }) };
    }
    if (q.type === 'order') {
      var items = q.items.map(function (t, i) { return { t: t, i: i }; }), s = shuffle(items);
      if (s.every(function (x, k) { return x.i === k; }) && s.length > 1) s = s.slice(1).concat(s[0]); // never start solved
      return { q: q, items: s };
    }
    if (q.type === 'match') return { q: q, left: q.pairs.map(function (p) { return p[0]; }), right: shuffle(q.pairs.map(function (p) { return p[1]; })) };
    return { q: q };
  }
  // response: mc -> index into view.choices; multi -> array of view indexes; order -> array of original indexes in the
  // learner's order; match -> array of chosen right-hand strings, one per left item.
  function grade(v, response) {
    var q = v.q;
    if (q.type === 'mc') return response != null && v.order[response] === q.answer[0];
    if (q.type === 'multi') {
      var picked = (response || []).map(function (i) { return v.order[i]; }).sort();
      return picked.length === q.answer.length && picked.every(function (x, i) { return x === q.answer[i]; });
    }
    if (q.type === 'order') return Array.isArray(response) && response.length === q.items.length && response.every(function (x, i) { return x === i; });
    if (q.type === 'match') return Array.isArray(response) && q.pairs.every(function (p, i) { return response[i] === p[1]; });
    return false;
  }
  function rightText(q) {
    if (q.type === 'mc' || q.type === 'multi') return q.answer.map(function (i) { return q.choices[i]; }).join('; ');
    if (q.type === 'order') return q.items.map(function (t, i) { return (i + 1) + '. ' + t; }).join('  ');
    if (q.type === 'match') return q.pairs.map(function (p) { return p[0] + ' = ' + p[1]; }).join('; ');
    return '';
  }

  // ---------- Recording answers (spaced repetition) ----------
  function schedule(rec, ok, guessed, now) {
    rec.n = (rec.n || 0) + 1;
    if (ok) rec.r = (rec.r || 0) + 1;
    if (!ok) { rec.b = 1; rec.due = now + 10 * 60e3; rec.w = now; }
    else if (guessed) { rec.b = Math.max(1, rec.b || 0); rec.due = now + DAY; rec.g = (rec.g || 0) + 1; }
    else { rec.b = Math.min(5, (rec.b || 0) + 1); rec.due = now + INTERVAL_DAYS[rec.b] * DAY; }
    rec.t = now;
    return rec;
  }
  function logDay(state, ok, ms, now) {
    var k = today(now), d = state.days[k] || (state.days[k] = { n: 0, r: 0, s: 0 });
    d.n += 1; if (ok) d.r += 1; d.s += Math.min(Math.max(0, ms | 0), 5 * 60e3) / 1000 | 0;
  }
  function record(state, qid, ok, opts) {
    opts = opts || {};
    var now = opts.now || Date.now();
    state.q[qid] = schedule(state.q[qid] || {}, ok, !!opts.guessed, now);
    if (!opts.exam) logDay(state, ok, opts.ms, now);
    state.t = now;
    return state.q[qid];
  }
  function recordCard(state, cid, ok, now) {
    now = now || Date.now();
    state.c[cid] = schedule(state.c[cid] || {}, ok, false, now);
    state.t = now;
  }
  function markLesson(state, obj, now) { state.lessons[obj] = now || Date.now(); state.t = now || Date.now(); }

  // ---------- Mastery and readiness ----------
  // A question counts 0 until answered, then box/4 (box 4+ = mastered), minus a little if it was last answered wrong.
  function qScore(rec) { if (!rec || !rec.n) return 0; return Math.min(1, (rec.b || 0) / MASTERED_BOX); }
  function objMastery(c, state, obj) {
    var qs = c.byObj[obj] || [];
    if (!qs.length) return 0;
    return qs.reduce(function (a, q) { return a + qScore(state.q[q.id]); }, 0) / qs.length;
  }
  function domainMastery(c, state, did) {
    var d = c.domains.filter(function (x) { return x.id === did; })[0];
    if (!d || !d.objectives.length) return 0;
    return d.objectives.reduce(function (a, o) { return a + objMastery(c, state, o.id); }, 0) / d.objectives.length;
  }
  function accuracy(c, state, domainIds) {
    var n = 0, r = 0;
    Object.keys(state.q).forEach(function (k) {
      var q = c.qIndex[k], rec = state.q[k];
      if (!q || (domainIds && domainIds.indexOf(c.objIndex[q.obj].domain) < 0)) return;
      n += rec.n || 0; r += rec.r || 0;
    });
    return n ? r / n : 0;
  }
  // Maps a fraction correct (0-1) onto the exam scale, with passPct landing on the pass mark.
  function toScale(c, pct, scale) {
    var s = scale || c.scale, v;
    if (pct <= s.passPct) v = s.min + (s.pass - s.min) * (pct / s.passPct);
    else v = s.pass + (s.max - s.pass) * ((pct - s.passPct) / (1 - s.passPct));
    return Math.round(Math.max(s.min, Math.min(s.max, v)));
  }
  function band(c, pct, scale) { var p = (scale || c.scale).passPct; return pct >= p ? 'ready' : pct >= p - 0.15 ? 'close' : 'build'; }
  // Readiness blends mastery (have you learned each objective?) with recent exam results when there are any.
  function readiness(c, state, domainIds, scale) {
    var doms = c.domains.filter(function (d) { return !domainIds || domainIds.indexOf(d.id) >= 0; });
    var wsum = doms.reduce(function (a, d) { return a + d.weight; }, 0) || 1;
    var mastery = doms.reduce(function (a, d) { return a + d.weight * domainMastery(c, state, d.id); }, 0) / wsum;
    var exams = state.exams.filter(function (e) { return !domainIds || (e.domains || []).join() === domainIds.join(); }).slice(-3);
    var examPct = exams.length ? exams.reduce(function (a, e) { return a + e.pct; }, 0) / exams.length : null;
    var pct = examPct == null ? mastery : 0.5 * mastery + 0.5 * examPct;
    return { pct: pct, mastery: mastery, examPct: examPct, score: toScale(c, pct, scale), band: band(c, pct, scale), scale: scale || c.scale, seen: seenCount(c, state, domainIds), total: c.questions.filter(function (q) { return !domainIds || domainIds.indexOf(c.objIndex[q.obj].domain) >= 0; }).length };
  }
  function seenCount(c, state, domainIds) {
    return c.questions.filter(function (q) { var r = state.q[q.id]; return r && r.n && (!domainIds || domainIds.indexOf(c.objIndex[q.obj].domain) >= 0); }).length;
  }
  function weakest(c, state, n) {
    var all = [];
    c.domains.forEach(function (d) { d.objectives.forEach(function (o) { all.push({ obj: o, m: objMastery(c, state, o.id), w: d.weight / d.objectives.length }); }); });
    all.sort(function (a, b) { return (a.m - b.m) || (b.w - a.w); });
    return all.slice(0, n || 3);
  }

  // ---------- Choosing questions ----------
  function due(c, state, now) {
    now = now || Date.now();
    return c.questions.filter(function (q) { var r = state.q[q.id]; return r && r.n && r.due <= now; })
      .sort(function (a, b) { return state.q[a.id].due - state.q[b.id].due; });
  }
  function missed(c, state) {
    return c.questions.filter(function (q) { var r = state.q[q.id]; return r && r.n && (r.b || 0) <= 1; })
      .sort(function (a, b) { return (state.q[b.id].w || 0) - (state.q[a.id].w || 0); });
  }
  // Daily drill: due reviews first, then new or weak questions picked with weight = exam weight x (1 - mastery),
  // never two from the same objective in a row when it can be avoided (interleaving).
  function drill(c, state, n, now) {
    now = now || Date.now();
    n = n || 10;
    var picked = due(c, state, now).slice(0, Math.ceil(n / 2));
    var have = {}; picked.forEach(function (q) { have[q.id] = 1; });
    var pool = c.questions.filter(function (q) { var r = state.q[q.id]; return !have[q.id] && !(r && r.due > now); });
    var wt = function (q) {
      var o = c.objIndex[q.obj], d = c.domains.filter(function (x) { return x.id === o.domain; })[0];
      var r = state.q[q.id];
      return (d.weight / d.objectives.length) * (1.15 - objMastery(c, state, q.obj)) * (r && r.n ? 1 : 1.3);
    };
    while (picked.length < n && pool.length) {
      var tot = pool.reduce(function (a, q) { return a + wt(q); }, 0), x = rnd() * tot, i = 0;
      for (; i < pool.length - 1; i++) { x -= wt(pool[i]); if (x <= 0) break; }
      picked.push(pool.splice(i, 1)[0]);
    }
    return interleave(picked);
  }
  function interleave(qs) {
    var out = [], rest = qs.slice();
    while (rest.length) {
      var last = out.length ? out[out.length - 1].obj : null, k = 0;
      while (k < rest.length && rest[k].obj === last) k++;
      out.push(rest.splice(k < rest.length ? k : 0, 1)[0]);
    }
    return out;
  }
  function practice(c, state, opts) {
    opts = opts || {};
    var qs = c.questions.filter(function (q) {
      if (opts.obj && q.obj !== opts.obj) return false;
      if (opts.domain && c.objIndex[q.obj].domain !== opts.domain) return false;
      if (opts.unseen && state.q[q.id] && state.q[q.id].n) return false;
      return true;
    });
    qs = shuffle(qs);
    return opts.count ? qs.slice(0, opts.count) : qs;
  }
  // Exam form: questions spread across domains by blueprint weight, performance-based items first.
  function exam(c, form) {
    var doms = c.domains.filter(function (d) { return !form.domains || form.domains.indexOf(d.id) >= 0; });
    var wsum = doms.reduce(function (a, d) { return a + d.weight; }, 0);
    var pool = c.questions.filter(function (q) { return doms.some(function (d) { return d.id === c.objIndex[q.obj].domain; }); });
    var count = Math.min(form.count, pool.length), out = [];
    doms.forEach(function (d) {
      var mine = shuffle(pool.filter(function (q) { return c.objIndex[q.obj].domain === d.id; }));
      out = out.concat(mine.slice(0, Math.round(count * d.weight / wsum)));
    });
    var used = {}; out.forEach(function (q) { used[q.id] = 1; });
    var spare = shuffle(pool.filter(function (q) { return !used[q.id]; }));
    while (out.length < count && spare.length) out.push(spare.pop());
    out = shuffle(out.slice(0, count));
    return out.filter(function (q) { return q.pbq; }).concat(out.filter(function (q) { return !q.pbq; }));
  }
  function scoreExam(c, state, form, items, now) {
    now = now || Date.now();
    var dom = {}, right = 0;
    items.forEach(function (it) {
      var d = c.objIndex[it.q.obj].domain;
      dom[d] = dom[d] || [0, 0];
      dom[d][1] += 1;
      if (it.ok) { dom[d][0] += 1; right += 1; }
      record(state, it.q.id, !!it.ok, { now: now, exam: true, guessed: it.guessed });
    });
    var pct = items.length ? right / items.length : 0;
    var res = { at: now, form: form.id, domains: form.domains || null, n: items.length, right: right, pct: pct, score: toScale(c, pct, form.scale), pass: (form.scale || c.scale).pass, max: (form.scale || c.scale).max, dom: dom, mins: form.minutes };
    state.exams.push(res);
    if (state.exams.length > 50) state.exams = state.exams.slice(-50);
    state.t = now;
    return res;
  }
  function dueCards(c, state, n, now) {
    now = now || Date.now();
    var cs = c.cards || [];
    var dueOnes = cs.filter(function (k) { var r = state.c[k.id]; return r && r.due <= now; });
    var newOnes = cs.filter(function (k) { return !state.c[k.id]; });
    return dueOnes.concat(shuffle(newOnes)).slice(0, n || 20);
  }

  // ---------- Plan ----------
  // Days studied in the last 7, questions today, and the daily target to reach every objective before the exam date.
  function planInfo(c, state, now) {
    now = now || Date.now();
    var t = state.days[today(now)] || { n: 0, r: 0, s: 0 };
    var week = 0;
    for (var i = 0; i < 7; i++) if (state.days[today(now - i * DAY)]) week++;
    var perDay = state.plan.perDay || c.defaultPerDay || 20;
    var left = null;
    if (state.plan.date) left = Math.ceil((new Date(state.plan.date + 'T12:00:00').getTime() - now) / DAY);
    return { todayN: t.n, todayR: t.r, perDay: perDay, week: week, daysLeft: left, date: state.plan.date || '' };
  }

  // ---------- Merge (device and cloud copies) ----------
  // Per question and card the newer record wins; exams, essays and days are combined.
  function merge(a, b) {
    a = normalize(a ? JSON.parse(JSON.stringify(a)) : null); b = normalize(b ? JSON.parse(JSON.stringify(b)) : null);
    var out = fresh();
    ['q', 'c'].forEach(function (k) {
      out[k] = Object.assign({}, a[k]);
      Object.keys(b[k]).forEach(function (id) { if (!out[k][id] || (b[k][id].t || 0) > (out[k][id].t || 0)) out[k][id] = b[k][id]; });
    });
    var seen = {};
    out.exams = a.exams.concat(b.exams).filter(function (e) { var key = e.at + ':' + e.form; if (seen[key]) return false; seen[key] = 1; return true; }).sort(function (x, y) { return x.at - y.at; }).slice(-50);
    seen = {};
    out.essays = a.essays.concat(b.essays).filter(function (e) { if (seen[e.at]) return false; seen[e.at] = 1; return true; }).sort(function (x, y) { return x.at - y.at; }).slice(-10);
    // Skills check rounds (school/check.js): the copy of a round with more answers wins.
    seen = {};
    a.checks.concat(b.checks).forEach(function (r) { var o = seen[r.id]; if (!o || r.a.length > o.a.length) seen[r.id] = r; });
    out.checks = Object.keys(seen).map(function (k) { return seen[k]; }).sort(function (x, y) { return x.at - y.at; }).slice(-10);
    out.days = Object.assign({}, a.days);
    Object.keys(b.days).forEach(function (d) { var x = out.days[d], y = b.days[d]; out.days[d] = !x ? y : { n: Math.max(x.n, y.n), r: Math.max(x.r, y.r), s: Math.max(x.s || 0, y.s || 0) }; });
    out.lessons = Object.assign({}, a.lessons, b.lessons);
    out.plan = (b.t || 0) > (a.t || 0) ? Object.assign({}, a.plan, b.plan) : Object.assign({}, b.plan, a.plan);
    out.t = Math.max(a.t || 0, b.t || 0);
    return out;
  }

  window.LGStudy = {
    Q: Q, M: M, O: O, P: P, register: register, get: get, list: list, setRandom: setRandom, shuffle: shuffle,
    fresh: fresh, normalize: normalize, today: today, view: view, grade: grade, rightText: rightText,
    record: record, recordCard: recordCard, markLesson: markLesson,
    objMastery: objMastery, domainMastery: domainMastery, accuracy: accuracy, readiness: readiness, toScale: toScale, band: band, weakest: weakest,
    due: due, missed: missed, drill: drill, practice: practice, exam: exam, scoreExam: scoreExam, dueCards: dueCards,
    planInfo: planInfo, merge: merge, INTERVAL_DAYS: INTERVAL_DAYS, MASTERED_BOX: MASTERED_BOX
  };
})();
