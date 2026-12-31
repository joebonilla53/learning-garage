// Share Learning Garage with someone: native share sheet where the device has one, otherwise a small
// panel with Copy link, Email, Text, WhatsApp and Facebook. Grown-up pages only (parent site, adult study);
// never put a share button on the kids' play screens.
//
// Any link or button with data-share, or href ending in "#share", opens it. The page says what it is with
// <body data-share-page="parents|study|school">.
//
// Shared links always point at the public site and carry a source tag that usage metrics (docs/METRICS.md) count:
//   ?ref=share-<native|copy|email|sms|whatsapp|facebook>   (the path says parents/ or learn/)
// Each share is also counted with LGMetrics.track('share:<channel>') when shared/metrics.js is on the page.
(function () {
  'use strict';
  var SITE = 'https://learn.leadthewaylogistics.info/';
  var PAGES = {
    parents: {
      path: 'parents/',
      title: 'Learning Garage',
      text: 'Learning Garage: playful early learning for little ones, with a parent dashboard that shows what they know and what to practise next. No ads.'
    },
    study: {
      path: 'learn/',
      title: 'Learning Garage Study',
      text: 'Learning Garage Study: practice for Security+, A+, Network+, the GED, the citizenship test, the CDL permit and more, with lessons, practice exams and a readiness score.'
    },
    school: {
      path: 'school/',
      title: 'Learning Garage School',
      text: 'Learning Garage School: grade-level lessons and check-on-learning tests from Pre-K to 12th grade, with a mastery score for every subject that parents can see. No ads.'
    }
  };

  function page() {
    var k = document.body && document.body.getAttribute('data-share-page');
    return PAGES[k] ? k : 'parents';
  }
  function info(p) {
    var x = PAGES[p || page()];
    var brand = window.LGEdition && LGEdition.current && LGEdition.current().brand;
    return { title: brand && p !== 'study' && p !== 'school' ? brand : x.title, text: x.text, path: x.path };
  }
  function url(medium, p) {
    p = p || page();
    return SITE + PAGES[p].path + '?ref=share-' + encodeURIComponent(medium);
  }
  function track(medium) {
    try { if (window.LGMetrics && LGMetrics.track) LGMetrics.track('share:' + medium); } catch (e) {}
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, no) {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? ok() : no(); } catch (e) { no(e); } finally { t.remove(); }
    });
  }

  var CSS = '' +
    '.lgshare-bg{position:fixed;inset:0;background:rgba(10,16,30,.5);display:flex;align-items:center;justify-content:center;padding:1rem;z-index:50}' +
    '.lgshare{background:#fff;color:#142033;border-radius:12px;max-width:26rem;width:100%;padding:1.25rem;box-shadow:0 10px 40px rgba(0,0,0,.25);font:inherit}' +
    '.lgshare h2{margin:0 0 .35rem;font-size:1.25rem}' +
    '.lgshare p{margin:0 0 .9rem;color:#44516a;font-size:.95rem}' +
    '.lgshare .lgs-row{display:flex;gap:.5rem;margin-bottom:.9rem}' +
    '.lgshare input{flex:1;min-width:0;font:inherit;font-size:.9rem;padding:.55rem .6rem;border:1px solid #b9c1d0;border-radius:8px;color:#142033;background:#f5f7fb}' +
    '.lgshare button,.lgshare a.lgs-btn{font:inherit;font-weight:600;min-height:44px;padding:.5rem .9rem;border-radius:8px;border:1px solid #1a2a4a;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}' +
    '.lgshare .lgs-copy{background:#1a2a4a;color:#fff}' +
    '.lgshare .lgs-ways{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin-bottom:.9rem}' +
    '.lgshare a.lgs-btn{background:#fff;color:#1a2a4a}' +
    '.lgshare a.lgs-btn:hover,.lgshare button:hover{filter:brightness(1.08)}' +
    '.lgshare .lgs-close{background:#fff;color:#1a2a4a;width:100%}' +
    '.lgshare .lgs-done{color:#1b6e30;font-weight:600;margin:-.4rem 0 .6rem}.lgshare .lgs-done:empty{margin:0}';

  function panel(p) {
    var i = info(p);
    if (!document.getElementById('lgshare-css')) {
      var st = document.createElement('style'); st.id = 'lgshare-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    var link = url('copy', p);
    var msg = function (m) { return i.text + ' ' + url(m, p); };
    var ways = [
      ['Email', 'mailto:?subject=' + encodeURIComponent(i.title) + '&body=' + encodeURIComponent(msg('email')), 'email'],
      ['Text message', 'sms:?&body=' + encodeURIComponent(msg('sms')), 'sms'],
      ['WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(msg('whatsapp')), 'whatsapp'],
      ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url('facebook', p)), 'facebook']
    ];
    var bg = document.createElement('div');
    bg.className = 'lgshare-bg';
    bg.innerHTML = '<div class="lgshare" role="dialog" aria-modal="true" aria-labelledby="lgs-title">' +
      '<h2 id="lgs-title">Share ' + esc(i.title) + '</h2>' +
      '<p>Know someone who would like this? Send them the link.</p>' +
      '<div class="lgs-row"><input id="lgs-link" type="text" readonly aria-label="Link to share" value="' + esc(link) + '"><button type="button" class="lgs-copy">Copy link</button></div>' +
      '<p class="lgs-done" role="status" aria-live="polite"></p>' +
      '<div class="lgs-ways">' + ways.map(function (w) {
        return '<a class="lgs-btn" data-medium="' + w[2] + '" href="' + esc(w[1]) + '" target="_blank" rel="noopener">' + esc(w[0]) + '</a>';
      }).join('') + '</div>' +
      '<button type="button" class="lgs-close">Close</button></div>';
    document.body.appendChild(bg);
    var prev = document.activeElement;
    var close = function () { bg.remove(); if (prev && prev.focus) prev.focus(); };
    var done = bg.querySelector('.lgs-done');
    Array.prototype.forEach.call(bg.querySelectorAll('a.lgs-btn'), function (a) { a.addEventListener('click', function () { track(a.getAttribute('data-medium')); }); });
    bg.querySelector('.lgs-copy').onclick = function () {
      track('copy');
      copy(link).then(function () { done.textContent = 'Link copied. Paste it anywhere.'; },
        function () { var f = bg.querySelector('#lgs-link'); f.focus(); f.select(); done.textContent = 'Press Ctrl+C (or long-press) to copy.'; });
    };
    bg.querySelector('.lgs-close').onclick = close;
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    bg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var f = bg.querySelectorAll('input, button, a[href]'), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    bg.querySelector('.lgs-copy').focus();
    return bg;
  }

  // Native share sheet first (phones, tablets, Edge/Safari on desktop); the panel if there is none or it fails.
  function open(p) {
    p = PAGES[p] ? p : page();
    var i = info(p), data = { title: i.title, text: i.text, url: url('native', p) };
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      return navigator.share(data).then(function () { track('native'); }).catch(function (e) { if (!e || e.name !== 'AbortError') panel(p); });
    }
    panel(p);
    return Promise.resolve();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-share], a[href$="#share"]');
    if (!a) return;
    e.preventDefault();
    document.body.classList.remove('menu-open');
    open(a.getAttribute('data-share') || page());
  }, true);

  window.LGShare = { open: open, panel: panel, url: url, SITE: SITE };
})();
