// The front door: shows the learners already on this device and sends each one to the right place for their age.
// Reads the kids' app profiles (learningGarage) and School learners (lgSchoolLearners). Nothing is sent anywhere.
(function () {
  'use strict';
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var box = document.getElementById('people'), n = 0;
  function add(name, note, href, before) {
    var a = document.createElement('a'), ava = document.createElement('span'), t = document.createElement('span'), s = document.createElement('strong'), m = document.createElement('span');
    a.className = 'person'; a.href = href; ava.className = 'ava'; ava.setAttribute('aria-hidden', 'true'); ava.textContent = name.charAt(0).toUpperCase();
    s.textContent = name; m.className = 'muted small'; m.textContent = note; t.append(s, m); a.append(ava, t);
    if (before) a.addEventListener('click', before);
    box.appendChild(a); n++;
  }
  function grade(g) { var x = String(g || '').replace(/^g/, ''); return g === 'prek' ? 'Pre-K' : g === 'k' ? 'Kindergarten' : /^\d+$/.test(x) ? x + (x === '1' ? 'st' : x === '2' ? 'nd' : x === '3' ? 'rd' : 'th') + ' grade' : 'School'; }
  var kids = read('learningGarage');
  Object.keys((kids && kids.profiles) || {}).forEach(function (id) {
    var p = kids.profiles[id]; if (!p.name) return; // an unnamed profile is only a visit
    add(p.name, 'Early learning', '../index.html', function () { var s = read('learningGarage'); if (s && s.profiles && s.profiles[id]) { s.active = id; localStorage.setItem('learningGarage', JSON.stringify(s)); } });
  });
  (read('lgSchoolLearners') || []).forEach(function (l) { add(l.name || 'Learner', grade(l.grade), '../school/index.html', function () { localStorage.setItem('lgSchoolActive', JSON.stringify(l.id)); }); });
  // Choosing a stage starts fresh, never inside the last learner's profile.
  Array.prototype.forEach.call(document.querySelectorAll('.stages a[href*="school"]'), function (a) { a.addEventListener('click', function () { localStorage.removeItem('lgSchoolActive'); }); });
  document.getElementById('known').hidden = !n;
})();
