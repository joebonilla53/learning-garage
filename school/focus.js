// LGFocus: a quiet, protected page for tests in school/ (the skills check, and subject and grade tests from 3rd grade up).
//  - Hides menus, blocks copying, right-click and printing, and covers the question whenever the learner leaves the page.
//  - Tells the test how long they were away. Under 2 seconds is ignored (a notification, a wrong tap).
// It records counts and seconds only: no camera, microphone, screen or keystrokes. It cannot see a second device, so a
// result still needs a parent's word: docs/ACCOUNTS-AND-TESTS.md.
(function () {
  'use strict';
  var on = null, awayAt = 0, cover = null, SHORT = 2000;
  function here() { return !document.hidden && document.hasFocus(); }
  function show(html) {
    if (!cover) { cover = document.createElement('div'); cover.className = 'cover'; document.body.appendChild(cover); }
    cover.innerHTML = '<div class="card" role="alertdialog" aria-modal="true" aria-labelledby="coverh">' + html + '</div>';
  }
  function hide() { if (cover) { cover.remove(); cover = null; } }
  function leave() {
    if (!on || awayAt || on.paused) return;
    awayAt = Date.now(); show('<h2 id="coverh">Test paused</h2><p>Come back to this page to go on.</p>');
  }
  function back() {
    if (!on || !awayAt || !here()) return;
    var ms = Date.now() - awayAt, me = on; awayAt = 0;
    if (ms < SHORT) return hide();
    me.away(ms);
    show('<h2 id="coverh">You left the test</h2><p>' + me.note + ' The report shows how often this happened, so a parent can see it.</p><button class="btn primary" id="coverGo">Go on</button>');
    document.getElementById('coverGo').onclick = function () { hide(); if (on) on.resume(); };
    document.getElementById('coverGo').focus();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) leave(); else back(); });
  // A menu or a dialog of our own can fire blur without anyone leaving, so look again a moment later.
  window.addEventListener('blur', function () { setTimeout(function () { if (!here()) leave(); }, 0); });
  window.addEventListener('focus', back);
  ['copy', 'cut', 'contextmenu', 'dragstart'].forEach(function (t) { document.addEventListener(t, function (e) { if (on) e.preventDefault(); }); });
  window.LGFocus = {
    // opts: { away(ms), resume(), note }
    start: function (opts) { on = opts; document.body.classList.add('testing'); },
    stop: function () { on = null; awayAt = 0; hide(); document.body.classList.remove('testing'); },
    // Runs our own confirm box without counting it as leaving.
    quietly: function (fn) { if (on) on.paused = true; try { return fn(); } finally { if (on) on.paused = false; } },
    // The rules, agreed to before each test. go() starts it.
    rules: function (A, title, detail, backTo, go) {
      A.paint('<a class="back" href="' + backTo + '">← Back</a><h1>' + A.esc(title) + '</h1><section class="card rules"><p>' + A.esc(detail) + '</p><h2>Rules for this test</h2><ul><li>Work on your own. No ChatGPT or other AI, no search, no help from anyone.</li><li>Put phones and other devices away. Scratch paper is fine.</li><li>Stay on this page. If you leave it, the question is hidden and may be swapped, and the report shows it.</li><li>Not sure? Say so. The point is to find out what to teach next.</li></ul><p class="small muted">We count how often you leave the page and how long each answer takes. We never use the camera, microphone or screen recording.</p><label class="check"><input type="checkbox" id="agree"> I will do this test on my own.</label><button class="btn primary big" id="begin" disabled>Start</button></section>', title);
      var b = document.getElementById('begin'); document.getElementById('agree').onchange = function () { b.disabled = !this.checked; }; b.onclick = go;
    }
  };
})();
