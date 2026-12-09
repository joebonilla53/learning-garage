// LGFeedback: "Report a problem or share an idea" from anywhere in Learning Garage (kids' app grown-ups area, parent
// website, adult study). Classic script: exposes window.LGFeedback. Needs shared/config.js and shared/cloud.js first.
//
// Each report gets a ticket number the person can quote: BUG-YYMMDD-XXXX for problems, FB-YYMMDD-XXXX for ideas and
// other feedback. The ticket is saved three ways, so a report is never lost:
//   1. Firestore tickets/{ref} (rules in firebase/firestore.rules). The developer works it on the ticket desk (desk/).
//   2. An email to the developer, sent by a small Google Apps Script web app (scripts/apps-script/feedback-mailer.gs,
//      set up with docs/FEEDBACK-TICKETS.md). Its address goes in LG_CONFIG.feedbackMailerUrl; blank = no email.
//   3. If both fail (offline, or the cloud is not set up), the report waits on this device and is sent next time.
//
// Use: any element with a data-feedback attribute opens the form (data-feedback="bug" or "idea" picks the kind).
//      <script src=".../shared/feedback.js" data-app="parents" data-floating> also adds a small "Feedback" button in the
//      corner (or call LGFeedback.attach({ app: 'parents', floating: true })).
//      LGFeedback.open({ type: 'bug', area: 'Car Wash' }) opens it from code.
// Nothing about a child is collected automatically: only the page, the browser and screen size, and what the grown-up types.
(function () {
  'use strict';
  if (window.LGFeedback) return;
  var QUEUE_KEY = 'lgFeedbackQueue';
  var MINE_KEY = 'lgFeedbackMine';          // the last few ticket numbers sent from this device, so a person can quote them
  var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L, so numbers read clearly over the phone
  var TYPES = [
    ['bug', "Something isn't working", 'BUG'],
    ['idea', 'Idea or suggestion', 'FB'],
    ['feedback', 'Question or other feedback', 'FB']
  ];
  var me = document.currentScript;
  var opts = { app: (me && me.getAttribute('data-app')) || guessApp() };
  var cfg = function () { return window.LG_CONFIG || {}; };
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function guessApp() {
    var p = location.pathname;
    if (/\/parents\//.test(p)) return 'parents';
    if (/\/learn\//.test(p)) return 'learn';
    if (/\/desk\//.test(p)) return 'desk';
    return 'kids';
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function makeRef(type, now) {
    var d = now || new Date(), r = '';
    var a = new Uint32Array(4); (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < 4; i++) r += ALPHA[a[i] % ALPHA.length];
    var prefix = (TYPES.filter(function (t) { return t[0] === type; })[0] || TYPES[2])[2];
    return prefix + '-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + r;
  }
  function clip(s, n) { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n) : s; }
  function context() {
    var ed = window.LGEdition && window.LGEdition.current ? (window.LGEdition.current() || {}).id : '';
    return {
      browser: clip(navigator.userAgent, 300),
      screen: (screen.width || 0) + 'x' + (screen.height || 0),
      window: innerWidth + 'x' + innerHeight,
      language: clip(navigator.language || '', 20),
      native_app: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()),
      online: navigator.onLine !== false,
      edition: clip(ed || '', 20)
    };
  }
  // The page without anything after ? (could hold tokens); the #route is kept because it says which screen.
  function pageNow() { return clip(location.pathname + location.hash, 300); }

  function build(f) {
    var now = new Date();
    return {
      ref: makeRef(f.type, now), type: f.type, summary: clip(f.summary, 140), details: clip(f.details, 5000),
      area: clip(f.area, 80), app: opts.app, page: pageNow(), contact: clip(f.contact, 120).toLowerCase(),
      context: context(), status: 'new', priority: f.type === 'bug' ? 'P3' : 'P4', created_at: now.toISOString()
    };
  }

  // ---------- Sending ----------
  function cloudOn() { return !!(window.LGCloud && window.LGCloud.enabled && window.LGCloud.enabled()); }
  async function toCloud(t) {
    if (!cloudOn()) throw new Error('not_configured');
    try { return await window.LGCloud.submitTicket(t); }
    catch (e) {
      // A number already used (rules refuse to overwrite) is very unlikely; try once more with a fresh one.
      if (e && e.status === 403) { t.ref = makeRef(t.type); return window.LGCloud.submitTicket(t); }
      throw e;
    }
  }
  // Apps Script web apps don't answer CORS, so this is fire-and-forget ("no-cors"): resolves when the request went out.
  function toEmail(t) {
    var url = cfg().feedbackMailerUrl;
    if (!url) return Promise.reject(new Error('not_configured'));
    return fetch(url, { method: 'POST', mode: 'no-cors', body: JSON.stringify(t) });
  }
  async function send(t) {
    // Ticket first, so the email carries the final number.
    var cloud = await toCloud(t).then(function () { return true; }, function () { return false; });
    var email = await toEmail(t).then(function () { return true; }, function () { return false; });
    return { cloud: cloud, email: email };
  }
  function remember(t) {
    var mine = (read(MINE_KEY) || []).filter(function (x) { return x.ref !== t.ref; });
    mine.unshift({ ref: t.ref, summary: t.summary, at: t.created_at });
    write(MINE_KEY, mine.slice(0, 10));
  }
  function queue(t, sent) {
    var q = (read(QUEUE_KEY) || []).filter(function (x) { return x.t.ref !== t.ref; });
    q.push({ t: t, cloud: !!sent.cloud, email: !!sent.email });
    write(QUEUE_KEY, q.slice(-20));
  }
  var flushing = false;
  async function flush() {
    if (flushing || navigator.onLine === false) return;
    var q = read(QUEUE_KEY) || [];
    if (!q.length) return;
    flushing = true;
    try {
      var left = [];
      for (var i = 0; i < q.length; i++) {
        var it = q[i];
        if (!it.cloud && cloudOn()) { try { await toCloud(it.t); it.cloud = true; } catch (e) {} }
        if (!it.email && cfg().feedbackMailerUrl) { try { await toEmail(it.t); it.email = true; } catch (e) {} }
        // Done once it reached the ticket desk, or was emailed where no ticket desk is set up.
        if (!(it.cloud || (it.email && !cloudOn()))) left.push(it);
      }
      write(QUEUE_KEY, left.length ? left : null);
    } finally { flushing = false; }
  }

  // ---------- The form ----------
  var CSS = '' +
    '.lgfb-fab{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:40;display:inline-flex;align-items:center;gap:.4rem;min-height:44px;padding:.55rem .95rem;border-radius:999px;border:1px solid #c7cedb;background:#fff;color:#14213d;font:600 15px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 2px 10px rgba(20,33,61,.18);cursor:pointer}' +
    '.lgfb-fab:hover{background:#f3f5f9}.lgfb-fab svg{width:18px;height:18px}' +
    '@media print{.lgfb-fab{display:none}}' +
    '.lgfb-dlg{border:0;border-radius:14px;padding:0;max-width:min(560px,calc(100vw - 24px));width:100%;color:#142033;box-shadow:0 12px 48px rgba(0,0,0,.3);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}' +
    '.lgfb-dlg::backdrop{background:rgba(15,23,42,.55)}' +
    '.lgfb-in{padding:1.25rem 1.25rem 1rem}.lgfb-in h2{margin:0 0 .25rem;font-size:1.25rem}.lgfb-in p{margin:0 0 .75rem}' +
    '.lgfb-muted{color:#4b5565;font-size:.92rem}' +
    '.lgfb-in fieldset{border:0;padding:0;margin:0 0 .8rem}.lgfb-in legend{font-weight:600;margin-bottom:.35rem}' +
    '.lgfb-kinds{display:flex;flex-wrap:wrap;gap:.4rem}.lgfb-kinds label{display:inline-flex;align-items:center;gap:.4rem;min-height:44px;padding:.35rem .8rem;border:1px solid #c7cedb;border-radius:10px;cursor:pointer}' +
    '.lgfb-kinds input{width:18px;height:18px;margin:0}.lgfb-kinds label:has(input:checked){border-color:#1f4fd1;background:#e8eefc}' +
    '.lgfb-f{display:block;margin:0 0 .8rem;font-weight:600}.lgfb-f span{font-weight:400;color:#4b5565;font-size:.9rem}' +
    '.lgfb-f input,.lgfb-f textarea{display:block;width:100%;box-sizing:border-box;margin-top:.3rem;font:inherit;font-weight:400;padding:.6rem .75rem;border:1px solid #9aa4b5;border-radius:10px;min-height:44px;color:#142033;background:#fff}' +
    '.lgfb-f textarea{min-height:110px;resize:vertical}' +
    '.lgfb-hp{position:absolute;left:-5000px;width:1px;height:1px;overflow:hidden}' +
    '.lgfb-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:flex-end;margin-top:.5rem}' +
    '.lgfb-btn{min-height:44px;padding:.55rem 1.1rem;border-radius:10px;border:1px solid transparent;font:600 16px/1.2 inherit;font-family:inherit;cursor:pointer}' +
    '.lgfb-btn.go{background:#1f4fd1;color:#fff}.lgfb-btn.go:disabled{opacity:.6}.lgfb-btn.no{background:#fff;color:#142033;border-color:#c7cedb}' +
    '.lgfb-err{color:#b42318;font-weight:600;min-height:1.2em;margin:.25rem 0 0}' +
    '.lgfb-ref{font:700 1.35rem/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em;background:#f3f5f9;border:1px dashed #9aa4b5;border-radius:10px;padding:.6rem .8rem;display:inline-block;margin:.25rem 0 .75rem;user-select:all}';
  var dlg = null;
  function styles() {
    if (document.getElementById('lgfb-css')) return;
    var st = document.createElement('style'); st.id = 'lgfb-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function signedInEmail() { var s = window.LGCloud && window.LGCloud.session && window.LGCloud.session(); return (s && s.user && s.user.email) || ''; }

  function formHtml(o) {
    var type = o.type || 'bug';
    return '<form class="lgfb-in" novalidate>' +
      '<h2 id="lgfb-title">Report a problem or share an idea</h2>' +
      '<p class="lgfb-muted">It goes straight to the developer. You will get a ticket number to quote.</p>' +
      '<fieldset><legend>What is it?</legend><div class="lgfb-kinds">' + TYPES.map(function (t) {
        return '<label><input type="radio" name="type" value="' + t[0] + '"' + (t[0] === type ? ' checked' : '') + '> ' + esc(t[1]) + '</label>';
      }).join('') + '</div></fieldset>' +
      '<label class="lgfb-f" for="lgfb-sum">Short summary <span>(required)</span><input id="lgfb-sum" name="summary" maxlength="140" autocomplete="off" required></label>' +
      '<label class="lgfb-f" for="lgfb-det">Details <span>(what you did, what happened, what you expected)</span><textarea id="lgfb-det" name="details" maxlength="5000"></textarea></label>' +
      '<label class="lgfb-f" for="lgfb-area">Where in the app? <span>(optional)</span><input id="lgfb-area" name="area" maxlength="80" value="' + esc(o.area || '') + '" placeholder="For example: Letters game, Car Wash, Security+ exam"></label>' +
      '<label class="lgfb-f" for="lgfb-mail">Your email for a reply <span>(optional)</span><input id="lgfb-mail" name="contact" type="email" maxlength="120" autocomplete="email" value="' + esc(signedInEmail()) + '"></label>' +
      '<div class="lgfb-hp" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="lgfb-muted">Please don\'t include a child\'s full name or other private details. The page you are on and your browser type are added to help fix problems.</p>' +
      '<p class="lgfb-err" role="alert" id="lgfb-err"></p>' +
      '<div class="lgfb-row"><button type="button" class="lgfb-btn no" data-x>Cancel</button><button type="submit" class="lgfb-btn go">Send</button></div>' +
      '</form>';
  }
  function doneHtml(t, sent) {
    var where = sent.cloud || sent.email
      ? 'Thanks! The developer has it.'
      : 'Saved on this device. It will send by itself the next time you are online.';
    var mailto = cfg().feedbackEmail && !sent.cloud && !sent.email
      ? '<p class="lgfb-muted">In a hurry? <a href="mailto:' + esc(cfg().feedbackEmail) + '?subject=' + encodeURIComponent('[' + t.ref + '] ' + t.summary) + '&body=' + encodeURIComponent(t.details || '') + '">Email it instead</a>.</p>' : '';
    return '<div class="lgfb-in"><h2 id="lgfb-title" tabindex="-1">' + (t.type === 'bug' ? 'Problem reported' : 'Feedback sent') + '</h2>' +
      '<p>' + where + ' Your ' + (t.type === 'bug' ? 'bug ticket' : 'feedback report') + ' number is:</p>' +
      '<div class="lgfb-ref" id="lgfb-ref">' + esc(t.ref) + '</div>' +
      '<p class="lgfb-muted">Quote this number if you write to us about it.</p>' + mailto +
      '<div class="lgfb-row"><button type="button" class="lgfb-btn go" data-x>Done</button></div></div>';
  }

  function close() { if (dlg) { if (dlg.open && dlg.close) dlg.close(); dlg.remove(); dlg = null; } }
  function open(o) {
    o = o || {};
    styles(); close();
    dlg = el('<dialog class="lgfb-dlg" aria-labelledby="lgfb-title"></dialog>');
    dlg.innerHTML = formHtml(o);
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) close(); });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    var form = dlg.querySelector('form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(form), errEl = dlg.querySelector('#lgfb-err');
      var f = { type: fd.get('type') || 'bug', summary: fd.get('summary'), details: fd.get('details'), area: fd.get('area'), contact: fd.get('contact') };
      errEl.textContent = '';
      if (clip(f.summary, 140).length < 3) { errEl.textContent = 'Please write a short summary (a few words is fine).'; form.querySelector('#lgfb-sum').focus(); return; }
      if (f.contact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.contact).trim())) { errEl.textContent = 'That email address doesn\'t look right. Fix it or leave it empty.'; form.querySelector('#lgfb-mail').focus(); return; }
      var btn = form.querySelector('.go'); btn.disabled = true; btn.textContent = 'Sending…';
      var t = build(f), sent = { cloud: false, email: false };
      if (!fd.get('website')) {  // a filled-in hidden field means a spam bot: pretend it worked, send nothing
        sent = await send(t);
        remember(t);
        try { if (window.LGMetrics && window.LGMetrics.track) window.LGMetrics.track('feedback:' + t.type); } catch (err) {}  // counts only, no text
        if (!sent.cloud && !(sent.email && !cloudOn())) queue(t, sent);  // keep trying until it reaches the ticket desk
      }
      if (!dlg) return;
      dlg.innerHTML = doneHtml(t, sent);
      var h = dlg.querySelector('#lgfb-title'); if (h) h.focus();
      if (typeof o.onSent === 'function') try { o.onSent(t, sent); } catch (err) {}
    });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var first = dlg.querySelector(o.type ? '#lgfb-sum' : 'input[name="type"]:checked'); if (first) first.focus();
    return dlg;
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  function attach(o) {
    o = o || {};
    if (o.app) opts.app = o.app;
    styles();
    if (o.floating && !document.querySelector('.lgfb-fab')) {
      var b = el('<button type="button" class="lgfb-fab" data-feedback aria-label="Feedback: report a problem or share an idea">' + ICON + '<span>Feedback</span></button>');
      document.body.appendChild(b);
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-feedback]');
    if (!t) return;
    e.preventDefault();
    var k = t.getAttribute('data-feedback');
    open({ type: TYPES.some(function (x) { return x[0] === k; }) ? k : undefined, area: t.getAttribute('data-feedback-area') || '' });
  });
  window.addEventListener('online', function () { flush(); });
  setTimeout(flush, 1500);
  // <script src="shared/feedback.js" data-app="parents" data-floating> adds the corner button once the page is ready.
  if (me && me.hasAttribute('data-floating')) {
    if (document.body) attach({ floating: true }); else document.addEventListener('DOMContentLoaded', function () { attach({ floating: true }); });
  }

  window.LGFeedback = { open: open, close: close, attach: attach, flush: flush, makeRef: makeRef, mine: function () { return read(MINE_KEY) || []; }, pending: function () { return (read(QUEUE_KEY) || []).length; } };
})();
