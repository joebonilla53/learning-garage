// Parent site data layer: one interface over three sources (cloud, this device, demo),
// plus the pure logic the dashboard uses (mastery stages, stats, recommendations, offline ideas).
// Classic script: exposes window.LGP. No DOM access in this file.
(function () {
  'use strict';
  var DAY = 86400000;
  var THEMES = [
    { id: 'cars', label: 'Cars & trucks (toy cars, buses, trucks)', emoji: '🚗', color: '#e2483d' },
    { id: 'street', label: 'JDM street racers (real sports cars + Tune Shop)', emoji: '🏎️', color: '#ff6d00' },
    { id: 'fairies', label: 'Princess castle', emoji: '👑', color: '#b04fc7' },
    { id: 'space', label: 'Space', emoji: '🚀', color: '#3b5bdb' },
    { id: 'animals', label: 'Animals', emoji: '🦁', color: '#d9822b' },
    { id: 'dinos', label: 'Dinosaurs', emoji: '🦕', color: '#2f9e44' },
    { id: 'ocean', label: 'Ocean', emoji: '🐠', color: '#1098ad' },
    { id: 'farm', label: 'Farm friends', emoji: '🐮', color: '#c58a1e' },
    { id: 'builders', label: 'Construction crew', emoji: '🏗️', color: '#e0a800' },
    { id: 'bakery', label: 'Sweet bakery', emoji: '🧁', color: '#e05780' },
    { id: 'sports', label: 'Sports stars', emoji: '⚽', color: '#2f9e44' },
    { id: 'heroes', label: 'Super helpers', emoji: '🦸', color: '#5f3dc4' },
    { id: 'pirates', label: 'Treasure island', emoji: '🦜', color: '#0c8599' },
    { id: 'bugs', label: 'Bug garden', emoji: '🐞', color: '#e03131' },
    // Bible-story themes: listed only when the family's edition has them (Lamplight) or a grown-up opted in.
    { id: 'ark', label: 'Bible story: Noah’s Ark', emoji: '🕊️', color: '#ef6c00', bible: true },
    { id: 'shepherd', label: 'Bible story: David & his sheep', emoji: '🐑', color: '#5c940d', bible: true },
    { id: 'creation', label: 'Bible story: Creation days', emoji: '🐣', color: '#f08c00', bible: true },
    { id: 'jonah', label: 'Bible story: Jonah & the big fish', emoji: '🐳', color: '#1971c2', bible: true }
  ];
  // Themes a grown-up can pick: Bible-story ones only when on, and the child's current theme always.
  function themeChoices(current, withBible) { return THEMES.filter(function (t) { return !t.bible || withBible || t.id === current; }); }
  var AVATARS = ['🚗', '🏎️', '🚒', '👑', '🐴', '🚀', '👩‍🚀', '🦁', '🐶', '🦕', '🐢', '🐠', '🐙', '🌟', '🌈', '⚽', '🎨', '🐮', '🏗️', '🧁', '🦸', '🦜', '🐞', '🐑', '🐳'];
  var AGE_BANDS = [
    { id: 'toddler', label: 'Toddler (2–3)' }, { id: 'prek', label: 'Pre-K (4)' },
    { id: 'k', label: 'Kindergarten (5–6)' }, { id: 'grade1', label: '1st grade (6–7)' }, { id: 'grade2', label: '2nd grade (7–8)' }
  ];
  // 3rd grade and up use Learning Garage School instead of the kids' app. The child is saved with an age band
  // (g3-5, g6-8, g9-12) plus settings.school_grade ('g8'), which picks the lessons and the skills check level.
  var SCHOOL_GRADES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return { id: 'g' + n, n: n, band: n < 6 ? 'g3-5' : n < 9 ? 'g6-8' : 'g9-12', label: n + (n === 3 ? 'rd' : 'th') + ' grade (' + (n + 5) + '–' + (n + 6) + ')' }; });
  function schoolGrade(c) {
    if (!LGCloud.schoolAge(c)) return null;
    var id = (c.settings || {}).school_grade || { 'g3-5': 'g4', 'g6-8': 'g8', 'g9-12': 'g9' }[c.age_band];
    return SCHOOL_GRADES.filter(function (g) { return g.id === id; })[0];
  }
  function gradeText(c) { var g = schoolGrade(c); return g ? g.label : (AGE_BANDS.filter(function (b) { return b.id === c.age_band; })[0] || {}).label || ''; }
  var DEFAULT_SETTINGS = { session_minutes: 10, daily_goal_days: 5, focus_areas: [], goals: [], quiet_hours: null, audio_hints: true };

  function skills() { return window.LG_SKILLS || []; }
  function skillById(id) { return skills().filter(function (s) { return s.id === id; })[0] || { id: id, label: id, domain: 'other', strand: 'Other', order: 999 }; }
  function iso(d) { var x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function today() { return iso(Date.now()); }
  function withDefaults(child) {
    var c = Object.assign({ display_name: '', avatar: '🚗', theme: 'cars', age_band: 'k' }, child || {});
    c.settings = Object.assign({}, DEFAULT_SETTINGS, c.settings || {});
    return c;
  }

  // ---------- Mastery ----------
  // Mastery 0..1 comes from the app (spaced retrieval: remembered correctly on separate days).
  function stage(s) {
    if (!s || !s.attempts) return { id: 'new', label: 'Not started', icon: '○', rank: 0 };
    if (s.mastery >= 0.8) return { id: 'mastered', label: 'Mastered', icon: '★', rank: 3 };
    if (s.mastery >= 0.4) return { id: 'practising', label: 'Practising', icon: '◐', rank: 2 };
    return { id: 'learning', label: 'Learning', icon: '◔', rank: 1 };
  }
  function accuracy(a, c) { return a ? Math.round(100 * c / a) : null; }

  // ---------- Stats ----------
  function lastNDays(days, n) {
    var map = {}; (days || []).forEach(function (d) { map[d.day] = d; });
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var k = iso(Date.now() - i * DAY);
      out.push(map[k] || { day: k, minutes: 0, stars: 0, sessions: 0, skills: {} });
    }
    return out;
  }
  function sumSkills(dayList) {
    var a = 0, c = 0;
    dayList.forEach(function (d) { Object.keys(d.skills || {}).forEach(function (k) { a += d.skills[k].attempts | 0; c += d.skills[k].correct | 0; }); });
    return { attempts: a, correct: c, accuracy: accuracy(a, c) };
  }
  function streak(days) {
    var played = {}; (days || []).forEach(function (d) { if (d.minutes > 0 || d.sessions > 0) played[d.day] = 1; });
    var n = 0, t = Date.now();
    if (!played[iso(t)]) t -= DAY; // today not played yet does not break the streak
    while (played[iso(t)]) { n++; t -= DAY; }
    return n;
  }
  function weekStats(view) {
    var wk = lastNDays(view.days, 7), prev = lastNDays(view.days, 14).slice(0, 7);
    var minutes = wk.reduce(function (s, d) { return s + (d.minutes | 0); }, 0);
    var prevMinutes = prev.reduce(function (s, d) { return s + (d.minutes | 0); }, 0);
    var daysPlayed = wk.filter(function (d) { return d.minutes > 0 || d.sessions > 0; }).length;
    var acc = sumSkills(wk), prevAcc = sumSkills(prev);
    var st = view.child.settings;
    var list = Object.keys(view.skills).map(function (k) { return stage(view.skills[k]).id; });
    return {
      minutes: minutes, prevMinutes: prevMinutes, daysPlayed: daysPlayed,
      goalDays: st.daily_goal_days, goalMinutes: st.daily_goal_days * st.session_minutes,
      accuracy: acc.accuracy, prevAccuracy: prevAcc.accuracy, attempts: acc.attempts,
      mastered: list.filter(function (x) { return x === 'mastered'; }).length,
      inProgress: list.filter(function (x) { return x === 'learning' || x === 'practising'; }).length,
      streak: streak(view.days)
    };
  }

  // ---------- Recommendations ----------
  // Each: { id, priority (lower first), kind, skillId, title, why, action }
  function recommendations(view) {
    var out = [], st = view.child.settings, sk = view.skills;
    var band = view.child.age_band, list = skills().filter(function (s) { return !s.ageBand || s.ageBand === band; });
    if (!list.length) list = skills();
    var focus = st.focus_areas || [];
    var label = function (id) { return skillById(id).label; };
    // 1. Goals at risk
    (st.goals || []).forEach(function (g) {
      var s = sk[g.skill_id], m = s ? s.mastery : 0;
      if (m >= 0.8) return;
      var daysLeft = Math.ceil((new Date(g.by + 'T23:59:59') - Date.now()) / DAY);
      if (daysLeft < 0) out.push({ id: 'goal-past-' + g.skill_id, priority: 1, kind: 'goal', skillId: g.skill_id, title: 'Goal date passed: ' + label(g.skill_id), why: 'The goal date (' + g.by + ') has passed and this skill is ' + Math.round(m * 100) + '% mastered. Pick a new date or make it a focus area.', action: 'focus' });
      else if (daysLeft <= 21 && m < 0.8 - daysLeft * 0.02) out.push({ id: 'goal-risk-' + g.skill_id, priority: 1, kind: 'goal', skillId: g.skill_id, title: 'Goal at risk: ' + label(g.skill_id), why: daysLeft + ' days left and ' + Math.round(m * 100) + '% mastered. Making it a focus area puts it in every session.', action: 'focus' });
    });
    // 2. Struggling skills (enough tries, low accuracy)
    Object.keys(sk).forEach(function (id) {
      var s = sk[id], a = accuracy(s.attempts, s.correct);
      if (s.attempts >= 10 && a < 60 && s.mastery < 0.8) out.push({ id: 'struggle-' + id, priority: 2, kind: 'support', skillId: id, title: 'Extra help with ' + label(id), why: 'Right ' + a + '% of the time over ' + s.attempts + ' tries. A few minutes of hands-on play away from the screen usually helps more than more screen practice.', action: 'offline' });
    });
    // 3. Consistency
    var w = weekStats(view);
    if (w.daysPlayed < st.daily_goal_days) out.push({ id: 'consistency', priority: 3, kind: 'habit', title: 'Aim for ' + st.daily_goal_days + ' short sessions this week', why: 'Played ' + w.daysPlayed + ' of the last 7 days. Short, frequent practice is remembered better than long, rare sessions (spacing effect).', action: 'settings' });
    // 4. Ready for the next skill in a strand
    var byStrand = {};
    list.slice().sort(function (a, b) { return a.order - b.order; }).forEach(function (s) { (byStrand[s.strand] = byStrand[s.strand] || []).push(s); });
    Object.keys(byStrand).forEach(function (strand) {
      var arr = byStrand[strand];
      for (var i = 0; i < arr.length - 1; i++) {
        var cur = sk[arr[i].id], next = sk[arr[i + 1].id];
        if (cur && cur.mastery >= 0.8 && (!next || !next.attempts) && focus.indexOf(arr[i + 1].id) < 0) {
          out.push({ id: 'next-' + arr[i + 1].id, priority: 4, kind: 'advance', skillId: arr[i + 1].id, title: 'Ready for ' + arr[i + 1].label, why: arr[i].label + ' is mastered. ' + arr[i + 1].label + ' is the next step in ' + strand + '.', action: 'focus' });
          break;
        }
      }
    });
    // 5. Review mastered skills not seen for 14+ days
    Object.keys(sk).forEach(function (id) {
      var s = sk[id];
      if (s.mastery >= 0.8 && s.updated_at && Date.now() - new Date(s.updated_at) > 14 * DAY) out.push({ id: 'review-' + id, priority: 5, kind: 'review', skillId: id, title: 'Quick review: ' + label(id), why: 'Mastered, but not practised for over two weeks. A short review keeps it fresh.', action: 'offline' });
    });
    // 6. Nothing started yet
    if (!Object.keys(sk).length) out.push({ id: 'start', priority: 2, kind: 'habit', title: 'Play the first session together', why: 'No progress yet. Sit with your child for the first Today’s Drive so they learn how it works.', action: 'app' });
    var seen = {};
    return out.filter(function (r) { if (seen[r.id]) return false; seen[r.id] = 1; return true; })
      .sort(function (a, b) { return a.priority - b.priority; });
  }

  // ---------- Offline play ideas (one or two per skill; real activities with household items) ----------
  var OFFLINE = {
    'letters.names': [['Letter hunt', 'Pick a letter. Walk around the house or a store and find it on boxes, signs and books. Say its name each time.', 'Any printed text', 10], ['Fridge letters', 'Hide 5 magnet or paper letters around a room. Your child finds each one and names it.', 'Magnet or paper letters', 10]],
    'letters.lowercase': [['Big and small match', 'Write 6 uppercase letters on sticky notes and the lowercase ones on others. Match the pairs.', 'Sticky notes, marker', 10]],
    'letters.sounds': [['I spy sounds', 'Play I spy with sounds: "I spy something that starts with /b/." Take turns.', 'Nothing', 5], ['Sound basket', 'Gather toys whose names start with two different sounds. Sort them into two piles.', 'Small toys, two bowls', 10]],
    'sounds.rhyme': [['Rhyme or not?', 'Say two words (cat, hat; cat, dog). Thumbs up if they rhyme, thumbs down if not.', 'Nothing', 5], ['Silly rhyme names', 'Make silly rhymes for family names and toys: "Teddy, Freddy, Neddy".', 'Nothing', 5]],
    'sounds.first': [['First-sound sort', 'Pick two sounds. Name objects in the car or kitchen and decide which sound each starts with.', 'Nothing', 5]],
    'sounds.syllables': [['Clap the beats', 'Clap the syllables in names and foods: ba-na-na (3), ap-ple (2).', 'Nothing', 5]],
    'sounds.blend': [['Robot talk', 'Talk like a robot: "c-a-t". Your child blends the sounds and says the word.', 'Nothing', 5]],
    'words.sight': [['Word treasure hunt', 'Write 5 sight words on cards and hide them. Each card found is read out loud.', 'Index cards, marker', 10], ['Word in the book', 'At bedtime, ask your child to spot one sight word on each page.', 'A picture book', 10]],
    'words.cvc': [['Build a word', 'With letter magnets, make cat, then swap one letter to make hat, mat, sat. Read each one.', 'Letter magnets', 10]],
    'numbers.count': [['Snack counting', 'Count out snack pieces one at a time, touching each. Ask "how many in all?"', 'Small snacks', 5], ['Stair count', 'Count every step going up and down the stairs.', 'Stairs', 5]],
    'numbers.numerals': [['Number spotting', 'Find numbers on house doors, clocks and price tags. Say each one.', 'Nothing', 10]],
    'numbers.next': [['What comes next?', 'Count together, then stop: "5, 6, 7 …" Your child says the next number.', 'Nothing', 5]],
    'numbers.quick': [['Flash fingers', 'Hold up 1 to 5 fingers for a second. Your child says how many without counting.', 'Nothing', 5], ['Dice look', 'Roll a die and name the dots at a glance.', 'A die', 5]],
    'numbers.compare': [['More or less', 'Make two piles of blocks. Which has more? Count to check.', 'Blocks or coins', 5]],
    'numbers.add': [['Toy story sums', 'Act it out: "3 cars in the garage, 2 more drive in. How many now?"', 'Toy cars or figures', 10]],
    'numbers.sub': [['Snack take-away', 'Put out 6 crackers, eat 2. How many are left?', 'Snacks', 5]],
    'numbers.make10': [['Ten-frame egg box', 'Cut 2 cups off a 12-egg carton to get 10 spots. Fill some with pasta. How many more make 10?', 'Egg carton, pasta', 10]],
    'shapes.shapes': [['Shape walk', 'Find circles, squares, triangles and rectangles around the house. Count the sides.', 'Nothing', 10]],
    'shapes.patterns': [['Pattern necklace', 'Thread pasta or beads in a pattern (red, blue, red, blue). What comes next?', 'Pasta or beads, string', 15]]
  };
  function offlineIdeas(view, limit) {
    var sk = view.skills, focus = view.child.settings.focus_areas || [];
    var ranked = Object.keys(OFFLINE).map(function (id) {
      var s = sk[id], st = stage(s), acc = s ? accuracy(s.attempts, s.correct) : null;
      var score = (focus.indexOf(id) >= 0 ? 0 : 10) + (st.id === 'learning' ? 0 : st.id === 'practising' ? 2 : st.id === 'new' ? 5 : 8) + (acc != null && acc < 60 ? -3 : 0);
      return { id: id, score: score };
    }).sort(function (a, b) { return a.score - b.score; });
    var out = [];
    ranked.forEach(function (r) {
      OFFLINE[r.id].forEach(function (x) { out.push({ skillId: r.id, title: x[0], how: x[1], materials: x[2], minutes: x[3] }); });
    });
    return out.slice(0, limit || 6);
  }

  // ---------- Demo data (fixed seed, nothing saved) ----------
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function demoView(child, seed, strength) {
    var r = seeded(seed), sk = {}, days = [];
    skills().forEach(function (s, i) {
      var started = i < 12 + Math.round(strength * 6);
      if (!started) return;
      var att = 8 + Math.floor(r() * 60), m = Math.max(0, Math.min(1, strength + (r() - 0.55) * 0.9 - i * 0.025));
      var acc = Math.max(0.35, Math.min(0.97, 0.45 + m * 0.5 + (r() - 0.5) * 0.2));
      sk[s.id] = { attempts: att, correct: Math.round(att * acc), mastery: Math.round(m * 100) / 100, level: 1 + Math.floor(m * 3), updated_at: new Date(Date.now() - Math.floor(r() * 20) * DAY).toISOString() };
    });
    for (var d = 44; d >= 0; d--) {
      if (r() < 0.3) continue;
      var day = { day: iso(Date.now() - d * DAY), minutes: 5 + Math.floor(r() * 12), stars: 3 + Math.floor(r() * 12), sessions: 1, skills: {} };
      Object.keys(sk).slice(0, 6).forEach(function (id) { var a = 2 + Math.floor(r() * 6); day.skills[id] = { attempts: a, correct: Math.round(a * (0.55 + strength * 0.35 + (44 - d) * 0.003)) }; });
      days.push(day);
    }
    return { child: withDefaults(child), skills: sk, days: days };
  }
  var DEMO = null;
  function demoData() {
    if (DEMO) return DEMO;
    var a = { id: 'demo-1', display_name: 'Alex', avatar: '🚗', theme: 'cars', age_band: 'k', settings: { session_minutes: 10, daily_goal_days: 5, focus_areas: ['letters.sounds'], goals: [{ skill_id: 'words.sight', target: 'mastered', by: iso(Date.now() + 18 * DAY) }] } };
    var b = { id: 'demo-2', display_name: 'Sam', avatar: '👑', theme: 'fairies', age_band: 'prek', settings: { session_minutes: 5, daily_goal_days: 4, focus_areas: [], goals: [] } };
    var now = Date.now();
    a.progress = { id: 'p-alex', stars: 342, spent: 0, garage: ['cars:🚗', 'cars:🚕', 'cars:🚙', 'cars:🚌', 'cars:🚓', 'cars:🚑'],
      earned: [{ at: 100, prize: 'Hot Wheels car', t: now - 20 * DAY, given: now - 19 * DAY }, { at: 200, prize: 'Sticker pack', t: now - 9 * DAY, given: now - 8 * DAY }, { at: 300, prize: 'Ice cream trip', t: now - 2 * DAY, given: 0 }], settings: {} };
    b.progress = { id: 'p-sam', stars: 64, garage: ['fairies:👑', 'fairies:🏰', 'fairies:🌈'], earned: [], settings: {} };
    DEMO = { 'demo-1': demoView(a, 7, 0.65), 'demo-2': demoView(b, 31, 0.35) };
    // Per-item mastery for the Trophy Room card, matching each demo skill's mastery.
    Object.keys(DEMO).forEach(function (k) {
      var v = DEMO[k], pr = v.child.progress; pr.skills = {};
      Object.keys(v.skills).forEach(function (id) {
        var sk = skills().filter(function (s) { return s.id === id; })[0]; if (!sk) return;
        var items = []; (sk.levels || []).forEach(function (l) { l.items.forEach(function (i) { if (items.indexOf(i) < 0) items.push(i); }); });
        var n = Math.round(items.length * v.skills[id].mastery), st = { level: v.skills[id].level, recent: [], items: {} };
        items.forEach(function (i, j) { if (j < n) st.items[i] = { s: 4, c: 4, b: 4, d: '', due: '', h: '1111' }; else if (j < n + 3) st.items[i] = { s: 2, c: 1, b: 2, d: '', due: '', h: '01' }; });
        pr.skills[id] = st;
      });
    });
    DEMO['demo-1'].child.progress.proud = [{ t: now - DAY, stars: 342, gold: 3, silver: 6, bronze: 10, found: 16, total: 29, top: ['letters.names', 'numbers.count'] }];
    return DEMO;
  }

  // ---------- Device mode: read what the kid app saved on this device ----------
  function deviceChild() {
    var c = window.LGCloud && LGCloud.activeChild();
    var legacy = null; try { legacy = JSON.parse(localStorage.getItem('learningGarage')); } catch (e) {}
    var out = withDefaults(Object.assign({ id: 'device', display_name: (legacy && legacy.name) || '' }, c && c.id === 'device' ? c : {}));
    // The kid app's own copy (stars, prizes, cash) for the Rewards tab. Read only: never written from here.
    if (legacy && legacy.version === 3 && legacy.profiles && legacy.profiles[legacy.active]) out.progress = legacy.profiles[legacy.active];
    return out;
  }
  function deviceView() {
    var child = deviceChild();
    var sum = window.LGCloud && LGCloud.localSummary('device');
    if (sum && Object.keys(sum.skills || {}).length) {
      return { child: child, skills: sum.skills, days: Object.keys(sum.days || {}).sort().map(function (k) { return sum.days[k]; }) };
    }
    return legacyView(child);
  }
  // Maps the first version of the kid app (localStorage learningGarage, version 2) into the dashboard shape.
  function legacyView(child) {
    var s = null; try { s = JSON.parse(localStorage.getItem('learningGarage')); } catch (e) {}
    var sk = {}, days = [];
    if (!s) return { child: child, skills: sk, days: days, empty: true };
    var words = s.words || [], w = words.reduce(function (a, x) { a.attempts += x.attempts | 0; a.correct += x.correct | 0; a.m += x.mastered ? 1 : 0; return a; }, { attempts: 0, correct: 0, m: 0 });
    if (w.attempts) sk['words.sight'] = { attempts: w.attempts, correct: w.correct, mastery: words.length ? w.m / words.length : 0, level: s.wordWeek || 1 };
    if (s.count && s.count.attempts) sk['numbers.count'] = { attempts: s.count.attempts, correct: s.count.correct, mastery: Math.min(1, (s.count.level - 1) / 4 + 0.05), level: s.count.level };
    if (s.letters && s.letters.attempts) sk['letters.names'] = { attempts: s.letters.attempts, correct: s.letters.correct, mastery: Math.min(1, (s.letters.level - 1) / 4 + 0.05), level: s.letters.level };
    var map = { words: 'words.sight', test: 'words.sight', count: 'numbers.count', letters: 'letters.names' };
    Object.keys(s.days || {}).sort().forEach(function (k) {
      var d = s.days[k], day = { day: k, minutes: 0, stars: 0, sessions: d.drives || 0, skills: {} };
      Object.keys(map).forEach(function (m) {
        if (!d[m]) return;
        var t = day.skills[map[m]] || (day.skills[map[m]] = { attempts: 0, correct: 0 });
        t.attempts += d[m].attempts | 0; t.correct += d[m].correct | 0;
      });
      var tries = Object.keys(day.skills).reduce(function (a, x) { return a + day.skills[x].attempts; }, 0);
      day.minutes = Math.max(1, Math.round(tries * 12 / 60)); // about 12 seconds per answer
      day.estimated = true;
      days.push(day);
    });
    return { child: child, skills: sk, days: days };
  }

  // ---------- Store: same interface for all three modes ----------
  function makeStore(mode) {
    if (mode === 'demo') {
      return {
        mode: 'demo',
        listChildren: async function () { var d = demoData(); return Object.keys(d).map(function (k) { return d[k].child; }); },
        loadView: async function (id) { return demoData()[id]; },
        saveChild: async function (c) {
          var d = demoData(); c = withDefaults(c);
          if (!c.id) { c.id = 'demo-' + (Object.keys(d).length + 1) + '-' + Date.now(); d[c.id] = { child: c, skills: {}, days: [] }; }
          else d[c.id].child = c;
          return c;
        },
        deleteChild: async function (id) { delete demoData()[id]; },
        resetChild: async function (id) { var d = demoData()[id]; if (d) { d.skills = {}; d.days = []; } }
      };
    }
    if (mode === 'device') {
      return {
        mode: 'device',
        listChildren: async function () { return [deviceChild()]; },
        loadView: async function () { return deviceView(); },
        saveChild: async function (c) { c = withDefaults(Object.assign({}, c, { id: 'device' })); LGCloud.setActiveChild(c); return c; },
        deleteChild: async function () {
          ['learningGarage', 'lgActiveChild', 'lgProgressSummary'].forEach(function (k) { localStorage.removeItem(k); });
        }
      };
    }
    return {
      mode: 'cloud',
      listChildren: async function () { return (await LGCloud.listChildren()).map(withDefaults); },
      loadView: async function (id) {
        var since = iso(Date.now() - 60 * DAY);
        var r = await Promise.all([LGCloud.getChild(id), LGCloud.getSkillProgress(id), LGCloud.getDailyActivity(id, since)]);
        if (!r[0]) return null;
        var sk = {}; (r[1] || []).forEach(function (x) { sk[x.skill_id] = x; });
        return { child: withDefaults(r[0]), skills: sk, days: r[2] || [] };
      },
      saveChild: async function (c) {
        // The kids' app owns progress: never write back the copy this page loaded, which may be older.
        c = Object.assign({}, c); delete c.progress;
        var saved = withDefaults(await LGCloud.saveChild(c));
        var active = LGCloud.activeChild();
        if (active && active.id === saved.id) LGCloud.setActiveChild(saved); // keep this tablet's copy of theme/settings current
        return saved;
      },
      deleteChild: async function (id) { await LGCloud.deleteChild(id); var a = LGCloud.activeChild(); if (a && a.id === id) LGCloud.setActiveChild(null); },
      resetChild: async function (id) { await LGCloud.resetChildProgress(id); }
    };
  }

  // ---------- Rewards (what the child has earned in the kids' app) ----------
  // Worked out from the child's saved app progress with the app's own rules (js/model.js), plus the grown-ups'
  // choices kept in settings: rewards_plan (+ rewards_plan_at) and rewards_given { '<at>': time handed over }.
  function rewardsSummary(child) {
    var M = window.LGModel, p = child && child.progress;
    if (!M || !p || !p.id) return null;
    var s = child.settings || {}, given = s.rewards_given || {};
    var planPending = s.rewards_plan && (+s.rewards_plan_at || 0) > (p.rewardsPlanAt || 0);
    var shape = planPending ? { stars: p.stars, settings: { rewards: s.rewards_plan } } : p;
    var plan = M.rewardPlan(shape), stars = p.stars | 0, step = M.REWARD_STEP;
    var earned = (p.earned || []).slice().sort(function (x, y) { return x.at - y.at; }).map(function (e) {
      var g = e.given || ((+given[e.at] || 0) >= (e.t || 0) ? +given[e.at] || 0 : 0);
      return { at: e.at, prize: e.prize, t: e.t || 0, given: g, badge: M.badgeFor(e.at) };
    });
    var upcoming = [];
    for (var k = Math.floor(stars / step) + 1; upcoming.length < 3; k++) upcoming.push({ at: k * step, left: k * step - stars, prize: M.rewardFor(shape, k * step), badge: M.badgeFor(k * step) });
    var garage = (p.garage || []).map(function (g) { var i = g.indexOf(':'); return { theme: g.slice(0, i), emoji: g.slice(i + 1) }; });
    var level = Math.floor(stars / step);
    return {
      stars: stars, step: step, plan: plan, planPending: !!planPending, earned: earned, upcoming: upcoming,
      waiting: earned.filter(function (e) { return !e.given; }), badge: level ? M.badgeFor(level * step) : null,
      cash: M.cash(p), spent: p.spent | 0, parts: (p.owned || []).length, garage: garage,
      themePrizeEvery: M.STARS_PER_PRIZE, nextThemePrize: M.STARS_PER_PRIZE - (stars % M.STARS_PER_PRIZE),
      defaults: M.DEFAULT_REWARDS, tierSteps: [200, 300, 500, 750, 1000]
    };
  }

  // Voice speed and sound effects as the child's app has them now (or as a grown-up just set them here).
  function appPrefs(child) {
    var s = (child && child.settings) || {}, p = (child && child.progress) || {}, ps = p.settings || {};
    if (s.app_prefs && (+s.app_prefs_at || 0) > (p.appPrefsAt || 0)) return { rate: +s.app_prefs.rate || 0.85, sound: s.app_prefs.sound !== false };
    return { rate: [0.7, 0.85, 1].indexOf(+ps.rate) >= 0 ? +ps.rate : 0.85, sound: ps.sound !== false };
  }

  window.LGP = {
    THEMES: THEMES, themeChoices: themeChoices, AVATARS: AVATARS, AGE_BANDS: AGE_BANDS, SCHOOL_GRADES: SCHOOL_GRADES, schoolGrade: schoolGrade, gradeText: gradeText, DEFAULT_SETTINGS: DEFAULT_SETTINGS, OFFLINE: OFFLINE,
    skills: skills, skillById: skillById, stage: stage, accuracy: accuracy, iso: iso, today: today,
    lastNDays: lastNDays, sumSkills: sumSkills, weekStats: weekStats, streak: streak,
    recommendations: recommendations, offlineIdeas: offlineIdeas, withDefaults: withDefaults, makeStore: makeStore, rewardsSummary: rewardsSummary, appPrefs: appPrefs
  };
})();
