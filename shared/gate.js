// LGGate: the parent lock. A 4 to 6 digit PIN for each device, used by the kids' app (Grown-ups) and the family dashboard.
// It replaces the "what is 5 + 7" question, which only stops children who cannot add. Design: docs/ACCOUNTS-AND-TESTS.md.
//  - The PIN is never stored: only a salted PBKDF2-SHA-256 hash, on this device (localStorage "lgParentLock").
//  - 5 wrong tries pause it for 30 seconds, then 1 minute, 2 minutes ... up to 15 minutes.
//  - Forgotten: sign in with the parent's Google account, then choose a new one.
//  - Unlocked for 10 minutes in this tab, or until the child's home screen opens.
// Limit: a lock in a web page keeps children out of settings. It does not stop someone with developer tools.
(function () {
  'use strict';
  var KEY = 'lgParentLock', OPEN = 'lgParentOpen', ROUNDS = 600000, OPEN_MS = 10 * 60e3, FREE_TRIES = 5;
  function read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function unhex(s) { return new Uint8Array((s.match(/../g) || []).map(function (x) { return parseInt(x, 16); })); }
  async function hash(pin, salt, rounds) {
    var k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: rounds }, k, 256));
  }
  function hasPin() { var r = read(); return !!(r && r.hash); }
  function open(on) { try { if (on) sessionStorage.setItem(OPEN, String(Date.now() + OPEN_MS)); else sessionStorage.removeItem(OPEN); } catch (e) {} }
  function unlocked() { try { return +sessionStorage.getItem(OPEN) > Date.now(); } catch (e) { return false; } }
  function touch() { if (unlocked()) open(true); }
  function waitLeft() { var r = read(); return r && r.until ? Math.max(0, r.until - Date.now()) : 0; }
  // What is wrong with a new PIN, or '' when it is fine.
  function weak(pin) {
    if (!/^\d{4,6}$/.test(pin)) return 'Use 4 to 6 numbers.';
    var step = pin.charCodeAt(1) - pin.charCodeAt(0), run = Math.abs(step) <= 1;
    for (var i = 1; i < pin.length; i++) if (pin.charCodeAt(i) - pin.charCodeAt(i - 1) !== step) run = false;
    return run ? 'That is easy to guess. Avoid 1234 and 1111.' : '';
  }
  async function setPin(pin) {
    var salt = hex(crypto.getRandomValues(new Uint8Array(16))), C = window.LGCloud, s = C && C.session && C.session();
    if (!write({ v: 1, salt: salt, rounds: ROUNDS, hash: await hash(pin, salt, ROUNDS), owner: s ? s.user.id : (read() || {}).owner || '', fails: 0, until: 0 })) throw new Error('This device could not save the PIN.');
    open(true);
  }
  async function tryPin(pin) {
    var r = read(); if (!r || waitLeft()) return false;
    if (await hash(pin, r.salt, r.rounds) === r.hash) { r.fails = 0; r.until = 0; write(r); open(true); return true; }
    r = read(); r.fails = (r.fails || 0) + 1;
    if (r.fails >= FREE_TRIES) r.until = Date.now() + Math.min(15 * 60e3, 30e3 * Math.pow(2, r.fails - FREE_TRIES));
    write(r); return false;
  }

  // ---------- The dialog ----------
  var CSS = '.lgg{border:0;border-radius:12px;padding:0;width:min(400px,calc(100vw - 24px));max-height:calc(100vh - 24px);color:#111827;background:#fff;box-shadow:0 16px 48px rgba(0,0,0,.3);font:16px/1.5 Inter,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-align:left}' +
    '.lgg::backdrop{background:rgba(15,23,42,.6)}.lgg form{padding:1.5rem;margin:0}.lgg h2{margin:0 0 .35rem;font-size:1.25rem;line-height:1.3;color:#111827}.lgg p{margin:0 0 1rem;color:#4b5563}' +
    '.lgg label{display:block;font-weight:600;margin:0 0 .3rem;color:#111827}.lgg input{box-sizing:border-box;width:100%;min-height:48px;padding:.5rem .75rem;margin:0 0 .9rem;font:inherit;font-size:1.15rem;border:1px solid #7b8494;border-radius:8px;background:#fff;color:#111827}' +
    '.lgg .pin{letter-spacing:.35em}.lgg .err{color:#b42318;font-weight:600;margin:0 0 .8rem}.lgg .err:empty{display:none}.lgg .rowx{display:flex;gap:.6rem;justify-content:flex-end;flex-wrap:wrap}' +
    '.lgg button{min-height:46px;padding:.5rem 1.1rem;border-radius:8px;border:1px solid #c5cbd6;background:#fff;color:#111827;font:inherit;font-weight:600;cursor:pointer}.lgg button.go{background:#0f4c5c;border-color:#0f4c5c;color:#fff}.lgg button[disabled]{opacity:.6}' +
    '.lgg button.lnk{border:0;background:none;color:#0f4c5c;text-decoration:underline;padding:.5rem 0;margin-right:auto}.lgg :focus-visible{outline:3px solid #7aa2ff;outline-offset:2px}';
  var dlg = null;
  function dialog(html, cancel) {
    if (dlg) dlg.remove();
    if (!document.getElementById('lggcss')) { var st = document.createElement('style'); st.id = 'lggcss'; st.textContent = CSS; document.head.appendChild(st); }
    dlg = document.createElement('dialog'); dlg.className = 'lgg'; dlg.id = 'lggate'; dlg.setAttribute('aria-labelledby', 'lggh'); dlg.innerHTML = '<form method="dialog" novalidate>' + html + '</form>';
    document.body.appendChild(dlg);
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); if (cancel) cancel(); });
    var x = dlg.querySelector('[data-x]'); if (x) x.onclick = function () { close(); if (cancel) cancel(); };
    dlg.showModal();
    var f = dlg.querySelector('input'); if (f) f.focus();
    return dlg;
  }
  function close() { if (dlg) { dlg.remove(); dlg = null; } }
  function el(id) { return document.getElementById(id); }
  var PIN = 'class="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"';

  // First time: a birth year (so a young child does not set the PIN by accident; it is not saved), then the new PIN twice.
  function create(done, cancel, reset) {
    var d = dialog('<h2 id="lggh">' + (reset ? 'Choose a new parent PIN' : 'Set a parent PIN') + '</h2><p>' + (reset ? '' : 'For parents and guardians. ') + 'The PIN protects settings, reports and accounts on this device.</p>' +
      (reset ? '' : '<label for="lggY">Your birth year</label><input id="lggY" inputmode="numeric" maxlength="4" autocomplete="off" aria-describedby="lggYn"><p id="lggYn" style="margin-top:-.6rem;font-size:.9rem">Only to check that you are an adult. It is not saved.</p>') +
      '<label for="lggN">New PIN, 4 to 6 numbers</label><input id="lggN" ' + PIN + '><label for="lggR">Repeat the PIN</label><input id="lggR" ' + PIN + '><p class="err" id="lggE" role="alert"></p><div class="rowx"><button type="button" data-x>Cancel</button><button class="go" id="lggGo">Save PIN</button></div>', cancel);
    d.querySelector('form').onsubmit = async function (e) {
      e.preventDefault();
      var y = reset ? 1980 : +el('lggY').value, age = new Date().getFullYear() - y, pin = el('lggN').value;
      var bad = !reset && !(y > 1900 && age >= 0) ? 'Enter the four numbers of your birth year.' : !reset && age < 19 ? 'Ask a parent or guardian to set the PIN.' : weak(pin) || (pin !== el('lggR').value ? 'The two PINs do not match.' : '');
      el('lggE').textContent = bad; if (bad) return;
      el('lggGo').disabled = true;
      try { await setPin(pin); close(); done(); } catch (er) { el('lggE').textContent = er.message; el('lggGo').disabled = false; }
    };
  }
  function enter(done, cancel) {
    var C = window.LGCloud, google = C && C.enabled && C.enabled();
    var d = dialog('<h2 id="lggh">Parent PIN</h2><p>Enter the PIN for this device.</p><label for="lggP">PIN</label><input id="lggP" ' + PIN + '><p class="err" id="lggE" role="alert"></p><div class="rowx">' + (google ? '<button type="button" class="lnk" id="lggF">Forgot PIN?</button>' : '') + '<button type="button" data-x>Cancel</button><button class="go" id="lggGo">Unlock</button></div>', cancel);
    var paused = function () {
      if (dlg !== d) return;
      var ms = waitLeft(); el('lggGo').disabled = ms > 0;
      if (ms) { el('lggE').textContent = 'Too many tries. Wait ' + (ms > 90e3 ? Math.ceil(ms / 60e3) + ' minutes.' : Math.ceil(ms / 1000) + ' seconds.'); setTimeout(paused, 1000); }
      else if (/^Too many/.test(el('lggE').textContent)) el('lggE').textContent = '';
    };
    paused();
    d.querySelector('form').onsubmit = async function (e) {
      e.preventDefault(); if (waitLeft() || el('lggGo').disabled) return;
      el('lggGo').disabled = true;
      var ok = await tryPin(el('lggP').value);
      if (dlg !== d) return;
      if (ok) { close(); return done(); }
      el('lggP').value = ''; el('lggE').textContent = 'That PIN is not right.'; el('lggGo').disabled = false; el('lggP').focus(); paused();
    };
    var f = el('lggF'); if (f) f.onclick = async function () {
      f.disabled = true; el('lggE').textContent = '';
      try { await C.confirmParent((read() || {}).owner); if (dlg === d) create(done, cancel, true); }
      catch (er) { if (dlg === d) { el('lggE').textContent = er.message; f.disabled = false; } }
    };
  }
  // Runs done() once a parent has unlocked this device. cancel() runs if they back out.
  function ask(done, cancel) { if (hasPin() && unlocked()) { touch(); return done(); } (hasPin() ? enter : create)(done, cancel); }
  // Changing the PIN always asks for the old one first.
  function change(done) { if (!hasPin()) return create(done); enter(function () { create(done, null, true); }); }

  window.LGGate = { hasPin: hasPin, unlocked: unlocked, ask: ask, change: change, lock: function () { open(false); }, unlock: function () { open(true); }, touch: touch, weak: weak, setPin: setPin, tryPin: tryPin, waitLeft: waitLeft };
})();
