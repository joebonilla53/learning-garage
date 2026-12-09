// Learning Garage ticket desk (desk/): the developer's service desk for bug reports and feedback sent with
// shared/feedback.js. ITSM-style workflow (New -> Triaged -> In progress -> Waiting -> Resolved -> Closed), priorities with
// target dates, internal notes and a full history, a Kanban board, a list view with CSV export, and a hand-off to the
// development board on GitHub (an issue in the repo, which a GitHub Project board picks up).
// Access: Google sign-in, then Firestore rules decide (isTicketAdmin in firebase/firestore.rules). Nothing here is secret.
(function () {
  'use strict';
  var C = window.LGCloud;
  var DEV_REPO = 'joebonilla53/learning-garage';   // where "Send to dev board" opens a new GitHub issue
  var STATUSES = [
    ['new', 'New'], ['triaged', 'Triaged'], ['progress', 'In progress'], ['waiting', 'Waiting'], ['resolved', 'Resolved'], ['closed', 'Closed']
  ];
  var OPEN = ['new', 'triaged', 'progress', 'waiting'];
  var PRIORITIES = [['P1', 'P1 Urgent: broken for everyone'], ['P2', 'P2 High: a main feature is broken'], ['P3', 'P3 Normal'], ['P4', 'P4 Low / idea']];
  var TARGET_DAYS = { P1: 1, P2: 3, P3: 7, P4: 30 };   // target to resolve, from when it was reported
  var TYPES = { bug: 'Bug', idea: 'Idea', feedback: 'Feedback' };
  var APPS = { kids: "Kids' app", parents: 'Parent site', learn: 'Adult study', desk: 'Ticket desk' };
  var CATEGORIES = ['', 'Content', 'Games', 'Audio', 'Sign-in & sync', 'Parent site', 'Adult study', 'Native app', 'Performance', 'Design', 'Other'];
  var DAY = 86400000;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var main = $('#main');
  var state = { tickets: null, error: null, admin: false, filter: { q: '', type: '', app: '', pri: '' } };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2600); }
  function label(list, id) { var x = list.filter(function (p) { return p[0] === id; })[0]; return x ? x[1] : id; }
  function when(iso) { if (!iso) return ''; var d = new Date(iso); return isNaN(d) ? esc(iso) : d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function age(iso) { var ms = Date.now() - new Date(iso).getTime(); if (!(ms >= 0)) return ''; var h = ms / 3600000; return h < 1 ? 'now' : h < 48 ? Math.round(h) + 'h' : Math.round(h / 24) + 'd'; }
  function due(t) { return new Date(new Date(t.created_at).getTime() + (TARGET_DAYS[t.priority] || 30) * DAY); }
  function late(t) { return OPEN.indexOf(t.status) >= 0 && due(t).getTime() < Date.now(); }
  function me() { var s = C.session(); return (s && s.user && (s.user.email || s.user.id)) || 'admin'; }

  // ---------- Data ----------
  async function load() {
    state.error = null;
    try { state.tickets = await C.listTickets(); state.admin = true; }
    catch (e) { state.tickets = null; state.admin = false; state.error = e; }
  }
  function find(ref) { return (state.tickets || []).filter(function (t) { return t.ref === ref; })[0]; }
  // Changes one ticket, with a history line, and saves it. Shows the change at once; puts it back if saving fails.
  async function change(ref, fields, what) {
    var t = find(ref); if (!t) return;
    var before = JSON.parse(JSON.stringify(t)), now = new Date().toISOString();
    var hist = (t.history || []).concat([{ at: now, by: me(), what: what }]);
    var upd = Object.assign({}, fields, { updated_at: now, history: hist });
    if (fields.status === 'resolved' && !t.resolved_at) upd.resolved_at = now;
    if (fields.status && OPEN.indexOf(fields.status) >= 0) upd.resolved_at = null;
    if (fields.status === 'triaged' && !t.triaged_at) upd.triaged_at = now;
    Object.assign(t, upd);
    render();
    try { await C.updateTicket(ref, upd); toast(ref + ': ' + what); }
    catch (e) { Object.assign(t, before); Object.keys(upd).forEach(function (k) { if (!(k in before)) delete t[k]; }); render(); toast('Not saved: ' + (e.message || e)); }
  }

  // ---------- Metrics ----------
  function stats(list) {
    var open = list.filter(function (t) { return OPEN.indexOf(t.status) >= 0; });
    var done = list.filter(function (t) { return t.resolved_at && Date.now() - new Date(t.resolved_at).getTime() < 30 * DAY; });
    var days = done.map(function (t) { return (new Date(t.resolved_at) - new Date(t.created_at)) / DAY; }).sort(function (a, b) { return a - b; });
    var median = days.length ? days[Math.floor(days.length / 2)] : null;
    var week = list.filter(function (t) { return Date.now() - new Date(t.created_at).getTime() < 7 * DAY; }).length;
    var oldest = open.reduce(function (m, t) { return Math.max(m, Date.now() - new Date(t.created_at).getTime()); }, 0);
    var cells = [
      ['Open', open.length, false], ['New, not triaged', list.filter(function (t) { return t.status === 'new'; }).length, false],
      ['Past target date', open.filter(late).length, open.some(late)],
      ['Open bugs', open.filter(function (t) { return t.type === 'bug'; }).length, false],
      ['Open ideas', open.filter(function (t) { return t.type !== 'bug'; }).length, false],
      ['Reported this week', week, false],
      ['Median days to resolve (30d)', median == null ? '–' : median.toFixed(1), false],
      ['Oldest open', open.length ? Math.round(oldest / DAY) + 'd' : '–', false]
    ];
    return '<div class="stats">' + cells.map(function (c) { return '<div class="stat' + (c[2] ? ' alert' : '') + '"><b>' + esc(c[1]) + '</b><span>' + esc(c[0]) + '</span></div>'; }).join('') + '</div>';
  }
  function filtered() {
    var f = state.filter, q = f.q.toLowerCase();
    return (state.tickets || []).filter(function (t) {
      if (f.type && t.type !== f.type) return false;
      if (f.app && t.app !== f.app) return false;
      if (f.pri && t.priority !== f.pri) return false;
      if (q && [t.ref, t.summary, t.details, t.area, t.contact, t.page, t.category, t.assignee].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function filterBar(extra) {
    var f = state.filter;
    var sel = function (id, lbl, opts, v) { return '<label class="sr" for="' + id + '">' + lbl + '</label><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    return '<div class="bar" role="search"><label class="sr" for="fq">Search tickets</label><input type="search" id="fq" placeholder="Search number, words, email…" value="' + esc(f.q) + '">' +
      sel('ftype', 'Type', [['', 'All types']].concat(Object.keys(TYPES).map(function (k) { return [k, TYPES[k]]; })), f.type) +
      sel('fapp', 'Where', [['', 'Everywhere']].concat(Object.keys(APPS).map(function (k) { return [k, APPS[k]]; })), f.app) +
      sel('fpri', 'Priority', [['', 'All priorities']].concat(PRIORITIES.map(function (p) { return [p[0], p[0]]; })), f.pri) +
      '<button type="button" id="reload">Refresh</button>' + (extra || '') + '</div>';
  }
  function wireFilters() {
    var f = state.filter;
    $('#fq').addEventListener('input', function (e) { f.q = e.target.value; renderBody(); });
    [['#ftype', 'type'], ['#fapp', 'app'], ['#fpri', 'pri']].forEach(function (x) { $(x[0]).addEventListener('change', function (e) { f[x[1]] = e.target.value; renderBody(); }); });
    $('#reload').addEventListener('click', async function () { await load(); render(); toast('Refreshed'); });
  }

  // ---------- Views ----------
  function card(t) {
    return '<button type="button" class="tk ' + esc(t.type) + '" draggable="true" data-ref="' + esc(t.ref) + '"">' +
      '<span class="ref">' + esc(t.ref) + '</span><span class="sum">' + esc(t.summary) + '</span><span class="meta">' +
      '<span class="pill ' + esc(t.priority) + '">' + esc(t.priority || 'P4') + '</span><span class="pill ' + esc(t.type) + '">' + esc(TYPES[t.type] || t.type) + '</span>' +
      '<span class="pill">' + esc(APPS[t.app] || t.app) + '</span>' + (late(t) ? '<span class="pill late">Late</span>' : '') +
      (t.dev_link ? '<span class="pill dev">Dev</span>' : '') + '<span class="muted">' + esc(age(t.created_at)) + '</span></span></button>';
  }
  function boardBody() {
    var list = filtered();
    return '<div class="board">' + STATUSES.map(function (s) {
      var items = list.filter(function (t) { return (t.status || 'new') === s[0]; });
      if (s[0] === 'closed') items = items.slice(0, 30);
      return '<section class="col" data-status="' + s[0] + '" aria-label="' + esc(s[1]) + '"><h2><span>' + esc(s[1]) + '</span><span>' + items.length + '</span></h2>' + items.map(card).join('') + '</section>';
    }).join('') + '</div><p class="muted small">Drag a card to another column, or open it to change status. Closed shows the latest 30.</p>';
  }
  function listBody() {
    var list = filtered();
    if (!list.length) return '<p class="muted">No tickets match.</p>';
    return '<table><thead><tr><th>Number</th><th>Summary</th><th>Status</th><th>Priority</th><th>Where</th><th>Reported</th><th>Target</th></tr></thead><tbody>' + list.map(function (t) {
      return '<tr><td class="mono"><a href="#/t/' + encodeURIComponent(t.ref) + '">' + esc(t.ref) + '</a></td><td>' + esc(t.summary) + '</td><td>' + esc(label(STATUSES, t.status)) + '</td><td>' + esc(t.priority) +
        '</td><td>' + esc(APPS[t.app] || t.app) + (t.area ? ' · ' + esc(t.area) : '') + '</td><td>' + when(t.created_at) + '</td><td>' + (OPEN.indexOf(t.status) >= 0 ? (late(t) ? '<b class="err">Late</b> ' : '') + when(due(t).toISOString()) : '–') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function renderBody() {
    var body = $('#body'); if (!body) return;
    body.innerHTML = route().view === 'list' ? listBody() : boardBody();
    wireBoard();
  }
  function wireBoard() {
    $$('.tk').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = '#/t/' + encodeURIComponent(b.dataset.ref); });
      b.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', b.dataset.ref); e.dataTransfer.effectAllowed = 'move'; });
    });
    $$('.col').forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', function () { col.classList.remove('over'); });
      col.addEventListener('drop', function (e) {
        e.preventDefault(); col.classList.remove('over');
        var ref = e.dataTransfer.getData('text/plain'), t = find(ref), to = col.dataset.status;
        if (t && t.status !== to) change(ref, { status: to }, 'Status: ' + label(STATUSES, t.status) + ' → ' + label(STATUSES, to));
      });
    });
  }

  function devIssueUrl(t) {
    // Only what a developer needs. Never the reporter's email: the repo is public.
    var body = [
      'Ticket: **' + t.ref + '** (' + (TYPES[t.type] || t.type) + ', ' + t.priority + ')',
      'Where: ' + (APPS[t.app] || t.app) + (t.area ? ' / ' + t.area : '') + ' `' + (t.page || '') + '`',
      '', '### Report', t.details || t.summary,
      '', '### Device', '`' + ((t.context || {}).browser || '') + '` ' + ((t.context || {}).window || ''),
      '', '_Filed from the Learning Garage ticket desk. Check the report for private details before submitting._'
    ].join('\n');
    var labels = t.type === 'bug' ? 'bug' : 'enhancement';
    return 'https://github.com/' + DEV_REPO + '/issues/new?title=' + encodeURIComponent('[' + t.ref + '] ' + t.summary) + '&body=' + encodeURIComponent(body) + '&labels=' + labels;
  }
  function panel(t) {
    var ctx = t.context || {};
    var opt = function (list, v) { return list.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (p[0] === v ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join(''); };
    var mail = t.contact ? 'mailto:' + encodeURIComponent(t.contact) + '?subject=' + encodeURIComponent('Re: your Learning Garage report ' + t.ref) : '';
    return '<div class="scrim" data-close></div><aside class="panel" role="dialog" aria-modal="true" aria-labelledby="ptitle">' +
      '<div class="head"><div><div class="mono muted">' + esc(t.ref) + '</div><h1 id="ptitle" tabindex="-1">' + esc(t.summary) + '</h1>' +
      '<p><span class="pill ' + esc(t.type) + '">' + esc(TYPES[t.type] || t.type) + '</span> <span class="pill ' + esc(t.priority) + '">' + esc(t.priority) + '</span> ' +
      (late(t) ? '<span class="pill late">Past target date</span> ' : '') + '<span class="muted small">Reported ' + when(t.created_at) + ' · target ' + when(due(t).toISOString()) + '</span></p></div>' +
      '<button type="button" data-close aria-label="Close ticket">Close</button></div>' +
      '<h2>Report</h2><pre>' + esc(t.details || '(no details)') + '</pre>' +
      '<dl><dt>Where</dt><dd>' + esc(APPS[t.app] || t.app) + (t.area ? ' · ' + esc(t.area) : '') + '</dd><dt>Page</dt><dd class="mono">' + esc(t.page) + '</dd>' +
      '<dt>Reply to</dt><dd>' + (t.contact ? '<a href="' + esc(mail) + '">' + esc(t.contact) + '</a>' : '<span class="muted">not given</span>') + '</dd>' +
      '<dt>Signed in</dt><dd>' + (t.reporter_uid ? 'yes' : 'no') + '</dd>' +
      '<dt>Device</dt><dd>' + esc(ctx.browser) + '</dd><dt>Screen</dt><dd>' + esc(ctx.screen) + ' (window ' + esc(ctx.window) + ')' + (ctx.native_app ? ', native app' : '') + (ctx.edition ? ', ' + esc(ctx.edition) + ' edition' : '') + '</dd></dl>' +
      '<h2>Triage</h2><div class="grid">' +
      '<label class="f">Status<select id="pStatus">' + opt(STATUSES, t.status) + '</select></label>' +
      '<label class="f">Priority<select id="pPri">' + opt(PRIORITIES, t.priority) + '</select></label>' +
      '<label class="f">Type<select id="pType">' + opt(Object.keys(TYPES).map(function (k) { return [k, TYPES[k]]; }), t.type) + '</select></label>' +
      '<label class="f">Category<select id="pCat">' + opt(CATEGORIES.map(function (c) { return [c, c || '(none)']; }), t.category || '') + '</select></label>' +
      '<label class="f">Assignee<input id="pWho" maxlength="60" value="' + esc(t.assignee || '') + '"></label>' +
      '<label class="f">Dev board link (GitHub issue)<input id="pDev" type="url" maxlength="300" value="' + esc(t.dev_link || '') + '" placeholder="https://github.com/…/issues/12"></label>' +
      '</div><label class="f">Resolution note' + (t.status === 'resolved' || t.status === 'closed' ? '' : ' <span class="muted small">(when resolving)</span>') + '<textarea id="pRes" maxlength="2000">' + esc(t.resolution || '') + '</textarea></label>' +
      '<div class="actions"><button type="button" class="primary" id="pSave">Save changes</button>' +
      '<a class="btn" id="pGh" href="' + esc(devIssueUrl(t)) + '" target="_blank" rel="noopener">Send to dev board (new GitHub issue)</a>' +
      (mail ? '<a class="btn" href="' + esc(mail) + '">Email reporter</a>' : '') + '</div>' +
      '<h2>Internal notes</h2><label class="f"><span class="sr">New note</span><textarea id="pNote" maxlength="2000" placeholder="Add a note (only you see it)"></textarea></label>' +
      '<div class="actions"><button type="button" id="pAddNote">Add note</button></div>' +
      '<h2>History</h2><ul class="hist">' + ['<li>' + when(t.created_at) + ' · Reported</li>'].concat((t.history || []).map(function (h) {
        return '<li>' + when(h.at) + ' · ' + esc(h.what) + ' <span class="muted">(' + esc(h.by) + ')</span>' + (h.note ? '<pre>' + esc(h.note) + '</pre>' : '') + '</li>';
      })).join('') + '</ul></aside>';
  }
  function wirePanel(t) {
    $$('[data-close]').forEach(function (b) { b.addEventListener('click', function () { location.hash = route().back; }); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape' && $('.panel')) { document.removeEventListener('keydown', esc); location.hash = route().back; } });
    $('#pSave').addEventListener('click', function () {
      var f = { status: $('#pStatus').value, priority: $('#pPri').value, type: $('#pType').value, category: $('#pCat').value,
        assignee: $('#pWho').value.trim(), dev_link: $('#pDev').value.trim(), resolution: $('#pRes').value.trim() };
      var said = [];
      if (f.status !== t.status) said.push('Status: ' + label(STATUSES, t.status) + ' → ' + label(STATUSES, f.status));
      if (f.priority !== t.priority) said.push('Priority ' + t.priority + ' → ' + f.priority);
      if (f.type !== t.type) said.push('Type ' + (TYPES[t.type] || t.type) + ' → ' + TYPES[f.type]);
      if ((t.category || '') !== f.category) said.push('Category: ' + (f.category || 'none'));
      if ((t.assignee || '') !== f.assignee) said.push('Assignee: ' + (f.assignee || 'none'));
      if ((t.dev_link || '') !== f.dev_link) said.push(f.dev_link ? 'Linked to dev board' : 'Dev link removed');
      if ((t.resolution || '') !== f.resolution) said.push('Resolution note updated');
      if (f.dev_link && !/^https:\/\//.test(f.dev_link)) { toast('The dev board link must start with https://'); return; }
      if (!said.length) { toast('Nothing changed'); return; }
      change(t.ref, f, said.join('; '));
    });
    $('#pAddNote').addEventListener('click', function () {
      var n = $('#pNote').value.trim(); if (!n) return;
      var now = new Date().toISOString(), hist = (t.history || []).concat([{ at: now, by: me(), what: 'Note', note: n }]);
      var before = t.history; t.history = hist; t.updated_at = now; render();
      C.updateTicket(t.ref, { history: hist, updated_at: now }).then(function () { toast('Note added'); }, function (e) { t.history = before; render(); toast('Not saved: ' + (e.message || e)); });
    });
  }

  function csv() {
    var cols = ['ref', 'type', 'status', 'priority', 'summary', 'area', 'app', 'page', 'category', 'assignee', 'dev_link', 'created_at', 'triaged_at', 'resolved_at', 'resolution'];
    var cell = function (v) { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var text = [cols.join(',')].concat(filtered().map(function (t) { return cols.map(function (c) { return cell(t[c]); }).join(','); })).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = 'learning-garage-tickets-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }

  function helpView() {
    return '<div class="card" style="max-width:820px"><h1>How the ticket desk works</h1>' +
      '<p>People report problems and ideas with the <b>Feedback</b> button on the parent website and adult study, and from the Grown-ups dashboard in the kids\' app (kids never see it). Each report gets a number: <span class="mono">BUG-YYMMDD-XXXX</span> for problems, <span class="mono">FB-YYMMDD-XXXX</span> for ideas and other feedback. It lands here as <b>New</b> and, once the mailer is set up, is emailed to you with the number in the subject.</p>' +
      '<h2>Workflow</h2><ol><li><b>New</b>: read it, set priority, type and category, then move it to <b>Triaged</b>.</li><li><b>In progress</b>: you are working on it. For code work use <b>Send to dev board</b> to open a GitHub issue (it goes on the GitHub Project board), then paste the issue link back.</li>' +
      '<li><b>Waiting</b>: you asked the reporter something.</li><li><b>Resolved</b>: fixed or answered. Add a resolution note and email the reporter if they left an address.</li><li><b>Closed</b>: done, or a duplicate or won\'t-fix.</li></ol>' +
      '<h2>Target dates</h2><p>From when it was reported: P1 1 day, P2 3 days, P3 7 days (default for bugs), P4 30 days (default for ideas). Open tickets past their target show <span class="pill late">Late</span>.</p>' +
      '<h2>Who can use this page</h2><p>Only accounts listed in <span class="mono">isTicketAdmin</span> in <span class="mono">firebase/firestore.rules</span>. Setup steps: <span class="mono">docs/FEEDBACK-TICKETS.md</span>.</p></div>';
  }

  // ---------- Routing and screens ----------
  function route() {
    var h = location.hash.replace(/^#\/?/, ''), p = h.split('/');
    if (p[0] === 't' && p[1]) return { view: state.lastView || 'board', ticket: decodeURIComponent(p[1]), back: state.lastView === 'list' ? '#/list' : '#/' };
    return { view: p[0] === 'list' ? 'list' : p[0] === 'help' ? 'help' : 'board', back: '#/' };
  }
  function who() {
    var s = C.session(), w = $('#who');
    w.innerHTML = s ? '<span>' + esc(s.user.email || '') + '</span><button type="button" id="out">Sign out</button>' : '';
    if (s) $('#out').addEventListener('click', async function () { await C.signOut(); state.tickets = null; render(); });
  }
  function render() {
    var r = route();
    if (r.view !== 'help' && !r.ticket) state.lastView = r.view;
    $$('.topnav a').forEach(function (a) { if (a.dataset.nav === r.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    who();
    if (r.view === 'help') { main.innerHTML = helpView(); return; }
    if (!C.enabled()) { main.innerHTML = '<div class="card center"><h1>Ticket desk</h1><p>Cloud accounts are not set up in shared/config.js, so there is nowhere to keep tickets yet.</p></div>'; return; }
    if (!C.session()) {
      main.innerHTML = '<div class="card center"><h1>Ticket desk</h1><p>Developer only. Sign in with the Google account that runs Learning Garage.</p><button type="button" class="primary" id="signin">Sign in with Google</button><p id="msg" class="err" role="alert"></p></div>';
      $('#signin').addEventListener('click', async function () {
        try { await C.signInWithGoogle(); await load(); render(); } catch (e) { $('#msg').textContent = e.message || String(e); }
      });
      return;
    }
    if (!state.tickets && !state.error) { main.innerHTML = '<p class="muted">Loading tickets…</p>'; load().then(render); return; }
    if (state.error) {
      var s = C.session(), denied = state.error.status === 403;
      main.innerHTML = '<div class="card center"><h1>' + (denied ? 'Not on the ticket desk list' : 'Could not load tickets') + '</h1>' +
        (denied ? '<p>This Google account can\'t open the ticket desk. To add it, put this user ID in <span class="mono">isTicketAdmin</span> in <span class="mono">firebase/firestore.rules</span> and publish the rules:</p><p class="mono">' + esc(s && s.user && s.user.id) + '</p>'
          : '<p>' + esc(state.error.message || state.error) + '</p>') + '<button type="button" id="retry">Try again</button></div>';
      $('#retry').addEventListener('click', async function () { state.error = null; await load(); render(); });
      return;
    }
    main.innerHTML = '<h1 class="sr">Tickets</h1>' + stats(state.tickets) + filterBar(r.view === 'list' ? '<button type="button" id="csv">Export CSV</button>' : '') + '<div id="body"></div>' +
      '<p class="small"><a href="#" data-feedback data-feedback-area="Ticket desk">File a ticket yourself</a></p>';
    wireFilters();
    if ($('#csv')) $('#csv').addEventListener('click', csv);
    renderBody();
    if (r.ticket) {
      var t = find(r.ticket);
      if (!t) { toast('Ticket ' + r.ticket + ' not found'); return; }
      main.insertAdjacentHTML('beforeend', panel(t));
      wirePanel(t);
      var h = $('#ptitle'); if (h) h.focus();
    }
  }

  window.addEventListener('hashchange', render);
  C.onChange(function () { who(); });
  C.ready().then(render, render);
})();
