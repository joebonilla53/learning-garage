// LGLearners: who is learning on this device in school/. Each learner's work is kept apart.
//  - Set up on this device only: a name and a grade, saved in localStorage.
//  - A parent signed in with Google: every child in the family from 3rd grade up (the parent site sets the grade).
//  - A teen signed in with their own Google account, after a parent links it: only their own profile.
// localStorage: lgSchoolLearners [{ id, name, grade, family?, own? }], lgSchoolActive (id). Names never go in links or stats.
(function () {
  'use strict';
  var S = window.LGStudy, C = window.LGCloud, A = null;
  var LIST = 'lgSchoolLearners', ACTIVE = 'lgSchoolActive', NO = 'lgSchoolLinkNo';
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function list() { return read(LIST, []); }
  function active() { var id = read(ACTIVE, null); return id ? list().filter(function (x) { return x.id === id; })[0] || null : null; }
  function signedIn() { return !!(C && C.enabled() && C.session()); }
  function gradeName(id) { var g = S.get(id); return g ? g.title : ''; }
  var offer = null, role = '';   // offer: a parent's link waiting for this teen's OK. role: 'own' or 'parent' once known.

  // Where the active learner's work is saved online, or null to keep it on this device.
  function cloud() {
    var a = active();
    if (!a || !a.cloud || !signedIn() || a.uid !== C.session().user.id) return null;
    return a.own ? { family: a.family, child: a.id } : { child: a.id };
  }
  function pick(id) {
    var done = A ? A.flush().catch(function () {}) : Promise.resolve();
    return done.then(function () { write(ACTIVE, id); if (A) A.reset(); });
  }
  function put(l) { write(LIST, list().filter(function (x) { return x.id !== l.id; }).concat([l])); }
  function add(name, grade) {
    name = String(name || '').trim().slice(0, 24);
    if (signedIn() && role === 'parent') {
      return C.saveChild({ display_name: name, avatar: '🌟', theme: 'space', age_band: bandOf(grade), settings: { school_grade: grade } }).then(function (k) { put(fromChild(k)); return pick(k.id); });
    }
    var l = { id: 'd' + Date.now().toString(36), name: name, grade: grade };
    put(l); return pick(l.id);
  }
  function bandOf(grade) { var o = (S.get(grade) || {}).gradeOrder; return o >= 10 ? 'g9-12' : o >= 7 ? 'g6-8' : 'g3-5'; }
  function setGrade(grade) { var a = active(); if (a) { a.grade = grade; put(a); } }
  function fromChild(k) { return { id: k.id, name: k.display_name || 'Learner', grade: (k.settings || {}).school_grade || { 'g3-5': 'g4', 'g6-8': 'g8', 'g9-12': 'g9' }[k.age_band] || 'g8', cloud: 1, uid: C.session().user.id }; }

  // Work done under a name on this device joins the account profile with the same name, so nothing is lost.
  function adopt(l) {
    var same = list().filter(function (x) { return !x.cloud && x.name.trim().toLowerCase() === l.name.trim().toLowerCase(); });
    if (same.length !== 1) return;
    var old = same[0], pre = 'lgStudy:@' + old.id + ':';
    Object.keys(localStorage).filter(function (k) { return k.indexOf(pre) === 0; }).forEach(function (k) {
      var to = 'lgStudy:@' + l.id + ':' + k.slice(pre.length);
      write(to, S.merge(read(to, null), read(k, null))); localStorage.removeItem(k);
    });
    localStorage.removeItem('lgSchoolSummary:' + old.id);
    write(LIST, list().filter(function (x) { return x.id !== old.id; }));
    if (read(ACTIVE, null) === old.id) write(ACTIVE, l.id);
  }
  // Called after sign-in and on load: works out who this account is and refreshes the list.
  function refresh() {
    if (!signedIn()) return Promise.resolve();
    var uid = C.session().user.id;
    return C.myStudentLink().then(function (k) {
      if (k) {
        role = 'own';
        var l = { id: k.child, name: k.name || 'Learner', grade: k.grade || 'g8', family: k.family, own: 1, cloud: 1, uid: uid };
        var known = list().filter(function (x) { return x.id === l.id && x.own && x.uid === uid; })[0];
        if (known) { l.grade = k.grade || known.grade; put(l); return; }
        offer = read(NO, '') === k.family ? null : { from: k.from, learner: l };
        return;
      }
      // Not linked (or not any more): an own profile from this account no longer syncs.
      write(LIST, list().map(function (x) { if (x.own && x.uid === uid) { delete x.cloud; delete x.own; } return x; }));
      return C.listChildren().then(function (kids) {
        role = 'parent';
        var ours = kids.filter(C.schoolAge).map(fromChild);
        write(LIST, list().filter(function (x) { return !(x.cloud && !x.own && x.uid === uid); }).concat(ours));
        ours.forEach(adopt);
      });
    }).then(function () { if (A) A.reset(); }, function () { /* offline: keep what this device knows */ });
  }
  function accept() { var l = offer.learner; offer = null; put(l); adopt(l); return pick(l.id); }
  function decline() { write(NO, offer.learner.family); offer = null; if (A) A.render(); }

  // ---------- Screens ----------
  function esc(s) { return A.esc(s); }
  function options(sel) { return S.list().filter(function (c) { return c.kind === 'grade'; }).map(function (c) { return '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.title) + '</option>'; }).join(''); }
  function panel() {
    if (offer) return '<section class="card" id="offer"><h2>Is this your family?</h2><p><strong>' + esc(offer.from) + '</strong> set up a school profile for <strong>' + esc(offer.learner.name) + '</strong> and linked it to your Google account. If you say yes, your lessons and test results are saved there, and your parents can see them.</p><div class="row"><button class="btn primary" id="offerYes">Yes, that is me</button><button class="btn ghost" id="offerNo">No, this is not my family</button></div></section>';
    var a = active(), all = list();
    if (a) return '<section class="card who"><div class="row spread"><p class="hello">Hi, <strong>' + esc(a.name) + '</strong> <span class="muted">· ' + esc(gradeName(a.grade)) + '</span></p><a class="btn small" href="#/who">Switch or edit</a></div></section>';
    return '<section class="card who"><h2>Who is learning?</h2>' + (all.length ? '<div class="row">' + all.map(function (x) { return '<button class="btn" data-who="' + esc(x.id) + '">' + esc(x.name) + '</button>'; }).join('') + '<a class="btn ghost" href="#/who">Add a learner</a></div>'
      : '<p>Set up a learner to get lessons for the right grade, a skills check, and a report.</p><div class="row"><a class="btn primary" href="#/who">Set up a learner</a>' + (signedIn() ? '' : '<button class="btn" id="whoSign">I have an account: sign in with Google</button>') + '</div>') + '</section>';
  }
  function whoPage() {
    var a = active(), all = list();
    A.paint(A.back + '<h1>Who is learning?</h1>' +
      (all.length ? '<section class="card"><ul class="list">' + all.map(function (x) { return '<li><span><strong>' + esc(x.name) + '</strong> <span class="muted small">' + esc(gradeName(x.grade)) + (x.cloud ? ' · saved to the family account' : ' · saved on this device only') + '</span></span>' + (a && a.id === x.id ? '<span class="chip good">Learning now</span>' : '<button class="btn small" data-who="' + esc(x.id) + '">Choose</button>') + '</li>'; }).join('') + '</ul>' + (a ? '<button class="btn ghost" id="nobody">Use School without a profile</button>' : '') + '</section>' : '') +
      (a && !a.cloud ? '<form class="card" id="gradeForm"><h2>' + esc(a.name) + '’s grade</h2><div class="field"><label for="gr">Grade</label><select id="gr">' + options(a.grade) + '</select></div><button class="btn">Save grade</button></form>' : '') +
      (a && a.cloud ? '<p class="small muted">A parent can change the name and grade on the <a href="../parents/index.html">family dashboard</a>.</p>' : '') +
      (role === 'own' ? '' : '<form class="card" id="addForm"><h2>Add a learner</h2><div class="field"><label for="nm">First name or nickname</label><input id="nm" maxlength="24" autocomplete="off" required></div><div class="field"><label for="ng">Grade</label><select id="ng">' + options('g8') + '</select></div><p class="small muted">Most 13-year-olds are in 7th or 8th grade. ' + (role === 'parent' ? 'This is saved to your family account.' : 'This is saved on this device. No email needed.') + '</p><button class="btn primary">Add learner</button></form>') +
      (signedIn() || !(C && C.enabled()) ? '' : '<section class="card"><h2>Use it on more than one device</h2><p>Learners aged 13 and older can sign in with their own Google account once a parent links it on the family dashboard, under the learner’s Settings. Parents can sign in here too.</p><button class="btn" id="whoSign">Sign in with Google</button></section>') +
      (signedIn() ? '<section class="card"><p class="small">Signed in as <strong>' + esc(C.session().user.email) + '</strong>.</p><button class="btn ghost" id="whoOut">Sign out</button></section>' : ''), 'Who is learning');
    wire();
    var f = document.getElementById('addForm'); if (f) f.onsubmit = function (e) { e.preventDefault(); var n = document.getElementById('nm').value.trim(); if (!n) return; f.querySelector('button').disabled = true; Promise.resolve(add(n, document.getElementById('ng').value)).then(function () { A.go('#/'); }, function (er) { f.querySelector('button').disabled = false; A.toast(er.message); }); };
    var g = document.getElementById('gradeForm'); if (g) g.onsubmit = function (e) { e.preventDefault(); setGrade(document.getElementById('gr').value); A.toast('Saved'); A.go('#/'); };
    var nb = document.getElementById('nobody'); if (nb) nb.onclick = function () { pick(null).then(function () { A.go('#/'); }); };
    // Signing out on a shared device also leaves the profile, so the next person does not see it.
    var out = document.getElementById('whoOut'); if (out) out.onclick = function () { A.flush().catch(function () {}).then(function () { return C.signOut(); }).then(function () { role = ''; offer = null; write(ACTIVE, null); A.reset(); A.go('#/'); }); };
  }
  function wire() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-who]'), function (b) { b.onclick = function () { pick(b.dataset.who).then(function () { A.go('#/'); }); }; });
    var on = function (id, fn) { var b = document.getElementById(id); if (b) b.onclick = function () { b.disabled = true; fn(b); }; };
    on('offerYes', accept); on('offerNo', decline);
    on('whoSign', function (b) { C.signInWithGoogle().then(function (s) { if (s) { A.metric('signin:school'); return refresh().then(function () { A.go('#/'); }); } }).catch(function (e) { b.disabled = false; A.toast(e.message); }); });
  }
  function syncLine() {
    var a = active();
    return cloud() ? '<p class="small">Saved to your family account. ' + (a.own ? 'You and your parents can see it.' : 'You and any other parent in the family can see it.') + '</p>'
      : '<p class="small">Progress is saved on this device.' + (a.cloud ? ' <a href="#/who">Sign in again</a> to back it up.' : '') + '</p>';
  }
  window.LGLearners = { list: list, active: active, cloud: cloud, pick: pick, add: add, refresh: refresh, gradeName: gradeName, syncLine: syncLine, panel: panel, wire: wire, whoPage: whoPage, start: function (app) { A = app; if (C && C.enabled()) C.ready().then(refresh); } };
})();
