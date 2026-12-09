// Developer dashboard (/dev/): reads the anonymous usage beats (Firestore usage/, written by shared/metrics.js) and
// turns them into users, active users, sessions, play time, retention, modules, themes, courses and sources.
// Only the developer's Google account can read usage/ (firebase/firestore.rules); everyone else sees "not allowed".
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var main = $('#main'), rows = [], range = 30;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function dayStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(day, n) { var d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return dayStr(d); }
  function diffDays(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  function fmtMins(secs) { var m = Math.round(secs / 60); return m < 60 ? m + ' min' : (m / 60).toFixed(m < 600 ? 1 : 0) + ' h'; }
  function num(n) { return (n || 0).toLocaleString(); }
  function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '–'; }

  // ---------- Aggregation (pure, tested in tests/metrics.mjs) ----------
  function aggregate(list, since, today) {
    var inst = {}, days = {}, sess = {}, ev = {}, areas = {}, themes = {}, eds = {};
    for (var d = since; d <= today; d = addDays(d, 1)) days[d] = { users: {}, fresh: {}, secs: 0, sessions: {} };
    list.forEach(function (b) {
      if (!b || !b.i || !b.day) return;
      var u = inst[b.i] || (inst[b.i] = { first: b.first || b.day, days: {}, areas: {}, plat: '', dev: '', ref: '', acct: false, secs: 0, sessions: {} });
      if (b.first && b.first < u.first) u.first = b.first;
      u.days[b.day] = 1; u.areas[b.area] = 1; u.secs += b.secs || 0; u.sessions[b.s] = 1;
      u.plat = b.plat || u.plat; u.dev = b.dev || u.dev; if (b.ref && !u.ref) u.ref = b.ref; if (b.acct) u.acct = true;
      var day = days[b.day];
      if (day) { day.users[b.i] = 1; if ((b.first || b.day) === b.day) day.fresh[b.i] = 1; day.secs += b.secs || 0; day.sessions[b.i + b.s] = 1; }
      sess[b.i + '|' + b.s] = (sess[b.i + '|' + b.s] || 0) + (b.secs || 0);
      var a = areas[b.area] || (areas[b.area] = { users: {}, secs: 0, sessions: {} });
      a.users[b.i] = 1; a.secs += b.secs || 0; a.sessions[b.i + b.s] = 1;
      if (b.area === 'kids' && b.theme) { var t = themes[b.theme] || (themes[b.theme] = { users: {}, secs: 0 }); t.users[b.i] = 1; t.secs += b.secs || 0; }
      if (b.ed) { eds[b.ed] = eds[b.ed] || {}; eds[b.ed][b.i] = 1; }
      Object.keys(b.ev || {}).forEach(function (k) { ev[k] = (ev[k] || 0) + (+b.ev[k] || 0); });
    });
    var ids = Object.keys(inst), size = function (o) { return Object.keys(o).length; };
    var uniq = function (from) { var s = {}; ids.forEach(function (i) { if (Object.keys(inst[i].days).some(function (d) { return d >= from && d <= today; })) s[i] = 1; }); return size(s); };
    var sessionSecs = Object.keys(sess).map(function (k) { return sess[k]; });
    var totalSecs = sessionSecs.reduce(function (a, b) { return a + b; }, 0);
    var dayList = Object.keys(days).sort().map(function (d) { var x = days[d]; return { day: d, users: size(x.users), fresh: size(x.fresh), secs: x.secs, sessions: size(x.sessions) }; });
    var activeDays = dayList.filter(function (x) { return x.users; });
    // Retention: of the users first seen on day F (F in range), how many were active again on F+N (N = 1, 7, 30), and
    // within days 1-7. Only users whose F+N is today or earlier count toward that column.
    var ret = { d1: [0, 0], d7: [0, 0], d30: [0, 0], w1: [0, 0] };
    ids.forEach(function (i) {
      var u = inst[i]; if (u.first < since || u.first > today) return;
      [['d1', 1], ['d7', 7], ['d30', 30]].forEach(function (p) { var t = addDays(u.first, p[1]); if (t <= today) { ret[p[0]][1]++; if (u.days[t]) ret[p[0]][0]++; } });
      if (addDays(u.first, 7) <= today) { ret.w1[1]++; if (Object.keys(u.days).some(function (d) { var n = diffDays(u.first, d); return n >= 1 && n <= 7; })) ret.w1[0]++; }
    });
    // Weekly cohorts: users by the week they were first seen, and the share active in each later week.
    var cohorts = {};
    ids.forEach(function (i) {
      var u = inst[i]; if (u.first < since) return;
      var wk = Math.floor(diffDays(since, u.first) / 7), c = cohorts[wk] || (cohorts[wk] = { start: addDays(since, wk * 7), n: 0, weeks: [] });
      c.n++;
      var seen = {}; Object.keys(u.days).forEach(function (d) { var w = Math.floor(diffDays(u.first, d) / 7); if (w >= 1) seen[w] = 1; });
      Object.keys(seen).forEach(function (w) { c.weeks[w] = (c.weeks[w] || 0) + 1; });
    });
    var group = function (key) { var r = {}; ids.forEach(function (i) { var k = inst[i][key] || '(none)'; r[k] = (r[k] || 0) + 1; }); return r; };
    var newBy = {}; ids.forEach(function (i) { if (inst[i].first >= since) { var k = inst[i].ref || '(direct)'; newBy[k] = (newBy[k] || 0) + 1; } });
    var evBy = function (prefix) { var r = {}; Object.keys(ev).forEach(function (k) { if (k.indexOf(prefix) === 0) r[k.slice(prefix.length)] = ev[k]; }); return r; };
    var areaOut = {}; Object.keys(areas).forEach(function (k) { var a = areas[k]; areaOut[k] = { users: size(a.users), secs: a.secs, sessions: size(a.sessions) }; });
    var themeOut = {}; Object.keys(themes).forEach(function (k) { themeOut[k] = { users: size(themes[k].users), secs: themes[k].secs }; });
    var edOut = {}; Object.keys(eds).forEach(function (k) { edOut[k] = size(eds[k]); });
    return {
      users: ids.length, newUsers: ids.filter(function (i) { return inst[i].first >= since; }).length,
      returning: ids.filter(function (i) { return size(inst[i].days) > 1; }).length,
      dauToday: days[today] ? size(days[today].users) : 0,
      avgDau: activeDays.length ? dayList.reduce(function (a, x) { return a + x.users; }, 0) / dayList.length : 0,
      wau: uniq(addDays(today, -6)), mau: uniq(addDays(today, -29)),
      sessions: sessionSecs.length, totalSecs: totalSecs, avgSessionSecs: sessionSecs.length ? totalSecs / sessionSecs.length : 0,
      secsPerUserDay: dayList.reduce(function (a, x) { return a + x.users; }, 0) ? totalSecs / dayList.reduce(function (a, x) { return a + x.users; }, 0) : 0,
      signedIn: ids.filter(function (i) { return inst[i].acct; }).length,
      days: dayList, areas: areaOut, themes: themeOut, editions: edOut, retention: ret,
      cohorts: Object.keys(cohorts).sort(function (a, b) { return a - b; }).map(function (k) { return cohorts[k]; }),
      platforms: group('plat'), devices: group('dev'), sources: group('ref'), newBySource: newBy,
      kidsScreens: evBy('screen:kids/'), parentScreens: evBy('view:parents'), modules: evBy('skill:'), moduleRight: evBy('right:'),
      plays: evBy('play:'), finishes: evBy('finish:'), studies: evBy('study:'), questions: evBy('q:'), questionsRight: evBy('qok:'),
      exams: evBy('exam:'), passes: evBy('pass:'), courseViews: evBy('view:learn/c/'), refTouches: evBy('ref:'), shares: evBy('share:'),
      signins: evBy('signin:'), events: ev
    };
  }

  // ---------- Drawing ----------
  function tile(v, l, hint) { return '<div class="tile"' + (hint ? ' title="' + esc(hint) + '"' : '') + '><div class="v">' + v + '</div><div class="l">' + esc(l) + '</div></div>'; }
  function table(title, obj, cols, opts) {
    opts = opts || {};
    var keys = Object.keys(obj).sort(function (a, b) { return (opts.sortBy ? opts.sortBy(obj[b]) - opts.sortBy(obj[a]) : obj[b] - obj[a]); });
    if (!keys.length) return '<div class="card"><h2>' + esc(title) + '</h2><p class="muted small">No data in this range yet.</p></div>';
    var max = Math.max.apply(null, keys.map(function (k) { return opts.sortBy ? opts.sortBy(obj[k]) : obj[k]; })) || 1;
    return '<div class="card"><h2>' + esc(title) + '</h2><table><thead><tr><th>' + esc(cols[0]) + '</th>' + cols.slice(1).map(function (c) { return '<th class="n">' + esc(c) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
      keys.slice(0, opts.top || 20).map(function (k) {
        var v = obj[k], cells = opts.cells ? opts.cells(v, k) : [num(v)], m = opts.sortBy ? opts.sortBy(v) : v;
        return '<tr><td>' + esc(opts.label ? opts.label(k) : k) + '</td>' + cells.map(function (c) { return '<td class="n">' + c + '</td>'; }).join('') + '<td style="width:30%"><div class="bar"><span style="width:' + Math.round(m / max * 100) + '%"></span></div></td></tr>';
      }).join('') + '</tbody></table>' + (opts.note ? '<p class="muted small" style="margin:.5rem 0 0">' + esc(opts.note) + '</p>' : '') + '</div>';
  }
  function chart(days, key, key2, label, label2, fmt) {
    var W = 720, H = 180, P = 28, n = days.length || 1, bw = (W - P) / n;
    var max = Math.max(1, Math.max.apply(null, days.map(function (d) { return d[key]; })));
    var bars = days.map(function (d, i) {
      var h = d[key] / max * (H - 30), x = P + i * bw, h2 = key2 ? d[key2] / max * (H - 30) : 0;
      var tip = d.day + ': ' + (fmt ? fmt(d[key]) : d[key]) + ' ' + label + (key2 ? ', ' + d[key2] + ' ' + label2 : '');
      return '<g><title>' + esc(tip) + '</title><rect x="' + (x + 1).toFixed(1) + '" y="' + (H - 20 - h).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="#2a5bd7" rx="1"/>' +
        (key2 ? '<rect x="' + (x + 1).toFixed(1) + '" y="' + (H - 20 - h2).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + h2.toFixed(1) + '" fill="#c98a1b" rx="1"/>' : '') + '</g>';
    }).join('');
    var ticks = days.map(function (d, i) { return (i % Math.ceil(n / 8) === 0) ? '<text x="' + (P + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 5) + '" font-size="10" text-anchor="middle" fill="#5b6472">' + d.day.slice(5) + '</text>' : ''; }).join('');
    var axis = '<text x="2" y="12" font-size="10" fill="#5b6472">' + esc(fmt ? fmt(max) : max) + '</text><line x1="' + P + '" x2="' + W + '" y1="' + (H - 20) + '" y2="' + (H - 20) + '" stroke="#e1e4ea"/>';
    var sum = days.reduce(function (a, d) { return a + d[key]; }, 0);
    return '<div class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label + ' per day, total ' + (fmt ? fmt(sum) : sum)) + '">' + axis + bars + ticks + '</svg>' +
      '<div class="legend"><span><span class="sw" style="background:#2a5bd7"></span>' + esc(label) + '</span>' + (key2 ? '<span><span class="sw" style="background:#c98a1b"></span>' + esc(label2) + '</span>' : '') + '</div></div>';
  }
  var AREA = { kids: 'Kids’ app', parents: 'Parent site', learn: 'Adult study' };
  var MOD = { letters: 'Letters', sounds: 'Sounds', words: 'Words', numbers: 'Numbers', shapes: 'Shapes & puzzles', feelings: 'Feelings', wonder: 'Wonder (science)', music: 'Music' };

  function render(a) {
    var r = a.retention, rr = function (x) { return x[1] ? pct(x[0], x[1]) + '<span class="muted small"> of ' + x[1] + '</span>' : '–'; };
    var courses = {}; Object.keys(a.questions).concat(Object.keys(a.studies), Object.keys(a.exams), Object.keys(a.courseViews)).forEach(function (k) {
      courses[k] = { views: a.courseViews[k] || 0, studies: a.studies[k] || 0, q: a.questions[k] || 0, ok: a.questionsRight[k] || 0, exams: a.exams[k] || 0, pass: a.passes[k] || 0 };
    });
    var mods = {}; Object.keys(a.modules).forEach(function (k) { mods[k] = { q: a.modules[k], ok: a.moduleRight[k] || 0 }; });
    var areas = a.areas;
    main.innerHTML = '<h1>Usage, ' + esc($('#range').selectedOptions[0].textContent.toLowerCase()) + '</h1>' +
      '<div class="tiles">' +
        tile(num(a.users), 'Users (installs)', 'Distinct copies of the app or site that were used in this range') +
        tile(num(a.newUsers), 'New users', 'First seen in this range') +
        tile(num(a.dauToday), 'Active today') +
        tile(a.avgDau.toFixed(1), 'Avg daily active') +
        tile(num(a.wau), 'Weekly active (7 days)') +
        tile(num(a.mau), 'Monthly active (30 days)') +
        tile(a.mau ? pct(a.avgDau, a.mau) : '–', 'Stickiness (DAU ÷ MAU)') +
        tile(num(a.sessions), 'Sessions') +
        tile(fmtMins(a.avgSessionSecs), 'Avg session') +
        tile(fmtMins(a.totalSecs), 'Total active time') +
        tile(fmtMins(a.secsPerUserDay), 'Time per user per day') +
        tile(pct(a.signedIn, a.users), 'Signed in with Google', a.signedIn + ' users used a parent or study account') +
      '</div>' +
      '<div class="card"><h2>Daily active users and new users</h2>' + chart(a.days, 'users', 'fresh', 'active users', 'new users') + '</div>' +
      '<div class="card"><h2>Active time per day</h2>' + chart(a.days, 'secs', null, 'active time', '', fmtMins) + '</div>' +
      '<div class="grid">' +
        '<div class="card"><h2>Retention</h2><table><tbody>' +
          '<tr><td>Came back the next day (day 1)</td><td class="n">' + rr(r.d1) + '</td></tr>' +
          '<tr><td>Came back within a week (days 1–7)</td><td class="n">' + rr(r.w1) + '</td></tr>' +
          '<tr><td>Active on day 7</td><td class="n">' + rr(r.d7) + '</td></tr>' +
          '<tr><td>Active on day 30</td><td class="n">' + rr(r.d30) + '</td></tr>' +
          '<tr><td>Users active on more than one day</td><td class="n">' + pct(a.returning, a.users) + '</td></tr>' +
        '</tbody></table><p class="muted small" style="margin:.5rem 0 0">Of users first seen in this range. Each needs enough days since their first visit to count.</p></div>' +
        cohortTable(a.cohorts) +
        table('Where it’s used', areas, ['Area', 'Users', 'Sessions', 'Time'], { sortBy: function (v) { return v.users; }, label: function (k) { return AREA[k] || k; },
          cells: function (v) { return [num(v.users), num(v.sessions), fmtMins(v.secs)]; } }) +
        table('Platforms', a.platforms, ['Platform', 'Users'], { label: function (k) { return { web: 'Web browser', pwa: 'Home-screen web app', android: 'Android app', ios: 'iPhone/iPad app' }[k] || k; } }) +
        table('Devices', a.devices, ['Device', 'Users']) +
        table('Where users came from (first visit)', a.sources, ['Source', 'Users'], { label: function (k) { return k === '(none)' ? 'Direct / unknown' : k; }, note: 'From ?ref= or utm_source on the link (share links), else the website that linked to us.' }) +
        table('New users by source', a.newBySource, ['Source', 'New users']) +
        table('Share and link activity', Object.assign({}, prefixed('shared via ', a.shares), prefixed('opened link: ', a.refTouches)), ['What', 'Count'], { note: 'Share-button taps (share:*) and visits that arrived with a ref tag.' }) +
        table('Kids: learning modules', mods, ['Module', 'Questions', 'First-try right'], { sortBy: function (v) { return v.q; }, label: function (k) { return MOD[k] || k; },
          cells: function (v) { return [num(v.q), pct(v.ok, v.q)]; }, note: 'Questions shown per module and the share answered right on the first try.' }) +
        table('Kids: what they start', Object.assign({}, a.plays), ['Activity', 'Started'], { label: function (k) { return { drive: 'Today’s Drive', practice: 'Practice one skill', race: 'Word Race', checkup: 'Check-up' }[k] || k; },
          cells: function (v, k) { return [num(v) + (a.finishes[k] ? ' <span class="muted small">(' + pct(a.finishes[k], v) + ' finished)</span>' : '')]; } }) +
        table('Kids: themes in use', a.themes, ['Theme', 'Users', 'Time'], { sortBy: function (v) { return v.users; }, cells: function (v) { return [num(v.users), fmtMins(v.secs)]; } }) +
        table('Kids: screens opened', a.kidsScreens, ['Screen', 'Opens']) +
        table('Edition', a.editions, ['Edition', 'Users'], { label: function (k) { return k === 'faith' ? 'Lamplight (faith)' : k === 'neutral' ? 'Classic' : k; } }) +
        table('Adult courses', courses, ['Course', 'Opens', 'Questions', 'Right', 'Exams', 'Passed'], { sortBy: function (v) { return v.views + v.q; },
          cells: function (v) { return [num(v.views), num(v.q), pct(v.ok, v.q), num(v.exams), v.exams ? num(v.pass) : '–']; } }) +
        table('Parent site pages', a.parentScreens, ['Page', 'Views'], { label: function (k) { return k.replace(/^\//, '') || 'home'; } }) +
        table('Sign-ins', a.signins, ['Where', 'Count']) +
      '</div>' +
      '<div class="card"><h2>This browser</h2><p class="small">Your own testing counts as a user. <button class="btn" id="noMe">' + (localStorage.getItem('lgMetricsOff') ? 'Count this browser again' : 'Stop counting this browser') + '</button></p></div>';
    var nm = $('#noMe');
    nm.onclick = function () { if (localStorage.getItem('lgMetricsOff')) localStorage.removeItem('lgMetricsOff'); else { localStorage.setItem('lgMetricsOff', '1'); localStorage.removeItem('lgMetricsQueue'); } render(a); };
  }
  function prefixed(p, o) { var r = {}; Object.keys(o).forEach(function (k) { r[p + k] = o[k]; }); return r; }
  function cohortTable(cs) {
    if (!cs.length) return '<div class="card"><h2>Weekly cohorts</h2><p class="muted small">No new users in this range yet.</p></div>';
    var W = Math.min(8, Math.max.apply(null, cs.map(function (c) { return c.weeks.length; })) || 1);
    var head = '<tr><th>First week</th><th class="n">Users</th>' + Array.apply(null, Array(Math.max(1, W - 1))).map(function (_, i) { return '<th class="n">Wk ' + (i + 1) + '</th>'; }).join('') + '</tr>';
    return '<div class="card heat"><h2>Weekly cohorts</h2><table><thead>' + head + '</thead><tbody>' + cs.map(function (c) {
      return '<tr><td>' + c.start.slice(5) + '</td><td class="n">' + c.n + '</td>' + Array.apply(null, Array(Math.max(1, W - 1))).map(function (_, i) {
        var v = c.weeks[i + 1] || 0, p = c.n ? v / c.n : 0;
        return '<td class="c" style="background:rgba(42,91,215,' + (p * 0.8).toFixed(2) + ');color:' + (p > .5 ? '#fff' : 'inherit') + '">' + (v ? Math.round(p * 100) + '%' : '') + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody></table><p class="muted small" style="margin:.5rem 0 0">Share of each week’s new users who were active 1, 2, 3… weeks later.</p></div>';
  }

  // ---------- Loading ----------
  function csv() {
    var cols = ['day', 'i', 's', 'n', 'area', 'plat', 'dev', 'first', 'secs', 'ref', 'acct', 'theme', 'ed', 'ev'];
    var q = function (v) { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var text = cols.join(',') + '\n' + rows.map(function (r) { return cols.map(function (c) { return q(r[c]); }).join(','); }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = 'learning-garage-usage-' + dayStr(new Date()) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }
  function signInView(msg) {
    main.innerHTML = '<div class="card" style="max-width:520px;margin:2rem auto"><h1>Developer dashboard</h1>' + (msg ? '<p class="err">' + esc(msg) + '</p>' : '') +
      '<p>Sign in with the developer’s Google account to see usage.</p><button class="btn primary" id="signin">Sign in with Google</button></div>';
    $('#signin').onclick = function () { this.disabled = true; LGCloud.signInWithGoogle().then(load, function (e) { signInView(e.message); }); };
  }
  function load() {
    if (!window.LGCloud || !LGCloud.enabled()) { main.innerHTML = '<div class="card"><p>Firebase is not set up in shared/config.js.</p></div>'; return; }
    LGCloud.ready().then(function (s) {
      if (!s) return signInView();
      $('#out').hidden = false;
      main.innerHTML = '<p class="muted">Loading usage…</p>';
      var today = dayStr(new Date()), since = addDays(today, -(range - 1));
      // New vs returning comes from each beat's 'first' day, so only the range itself needs reading.
      return LGCloud.getUsage(since).then(function (list) {
        rows = list; $('#csv').disabled = !rows.length;
        render(aggregate(list, since, today));
      }, function (e) {
        if (e.status === 403) { main.innerHTML = '<div class="card"><h1>Not allowed</h1><p>This dashboard is only for the developer account. You are signed in as ' + esc((s.user || {}).email) + '.</p><p class="muted small">To add someone, put their Firebase uid in isDeveloper() in firebase/firestore.rules and publish the rules.</p></div>'; return; }
        main.innerHTML = '<div class="card"><p class="err">' + esc(e.message) + '</p></div>';
      });
    });
  }
  $('#range').onchange = function () { range = +this.value; load(); };
  $('#csv').onclick = csv;
  $('#out').onclick = function () { LGCloud.signOut().then(function () { $('#out').hidden = true; signInView(); }); };
  window.LGDev = { aggregate: aggregate };
  if (!window.LG_DEV_NO_AUTOLOAD) load();
})();
