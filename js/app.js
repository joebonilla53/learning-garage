// Learning Garage kid app: screens, play loop, Today's Drive, Word Race, check-ups, prizes, profiles, sync glue.
(function () {
  const M = window.LGModel, G = window.LGGames, A = window.LGAudio, F = window.LGFun, S = window.LGStories, J = window.LGJobs;
  const bibleOn = () => !!(window.LGEdition && LGEdition.bibleStories && LGEdition.bibleStories());
  const { shuffle, pick, esc } = G;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  let store = M.loadStore();
  let state = store.profiles[store.active];
  const theme = () => M.THEMES[state.theme] || M.THEMES.cars;
  const C2 = window.LGCars;
  const art = (x, cls) => C2 ? C2.art(x, cls) : x; // street-car tokens become drawings; emoji pass through
  const kid = () => state.name || 'friend';
  function save() { M.snapshot(state); M.saveStore(store); }
  // Anonymous usage counts for the developer dashboard (shared/metrics.js): screen, game kind, module, first-try right.
  // Never the child's name, answers or progress.
  const metric = (name, n) => { try { if (window.LGMetrics) LGMetrics.track(name, n); } catch (e) {} };

  // ---------- Screens ----------
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    window.scrollTo(0, 0);
    document.body.dataset.screen = id;
    try { if (window.LGMetrics) LGMetrics.screen(id); } catch (e) {}
    // Kids' menu: hidden during a game (the top Home button ends it) and in the grown-ups area.
    const nav = $('#kidnav'), hide = id === 'play' || id === 'gate' || id === 'parent';
    nav.hidden = hide; document.body.classList.toggle('with-nav', !hide);
    $$('#kidnav [data-for]').forEach(b => { if (b.dataset.for === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  let timer = null;
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

  function applyTheme() {
    const t = theme(), r = document.documentElement.style, ed = window.LGEdition ? LGEdition.apply('kid') : { brand: 'Learning Garage' };
    r.setProperty('--bg1', t.bg[0]); r.setProperty('--bg2', t.bg[1]);
    r.setProperty('--accent', t.accent); r.setProperty('--accent2', t.accent2); r.setProperty('--hot', t.hot);
    document.body.dataset.theme = state.theme;
    try { if (window.LGMetrics) LGMetrics.context({ theme: state.theme, ed: window.LGEdition ? LGEdition.current().id : '' }); } catch (e) {}
    if (C2) C2.setRide(state.ride);
    $$('.mascot').forEach(e => { if (!e.closest('#rest') && e.id !== 'finishIcon') e.innerHTML = art(t.mascot); });
    $$('.mover').forEach(e => { e.innerHTML = art(t.mover); });
    // Fun layer: the play buddy, the victory-lap car and the wash corner follow the theme (and the child's own tuned car).
    $('#buddy .bart').innerHTML = art(t.mascot);
    $('#lap .lapcar').innerHTML = art(t.mover);
    const w = F.washFor(state.theme); $('#washLabel').textContent = w[1]; $('#washBtn .ico').textContent = w[0];
    $('#shopBtn').hidden = !t.tuneShop; $('#prizeBtn').hidden = !!t.tuneShop;
    // Story time shows for Bible-story themes, and for any child when the family has Bible stories on.
    const stories = !!S && (bibleOn() || !!t.bible);
    $('#storyBtn').hidden = !stories; $('#home .row3').classList.toggle('four', stories);
    $('#navShop').hidden = !t.tuneShop; $('#navPrizes').hidden = true; // the Trophy Room holds the collection now
    $$('.cashbox').forEach(e => { e.hidden = !t.tuneShop; });
    $('#driveLabel').textContent = t.drive;
    $('#homeTitle').textContent = state.name ? state.name + "'s " + t.place : (state.theme === 'cars' ? ed.brand : t.place);
    $('#profileChip').innerHTML = '<span>' + art(t.mascot) + '</span>' + esc(state.name || 'Player');
    A.setRate(state.settings.rate || 0.85);
    A.setSound(state.settings.sound !== false);
    A.setCharacter(state.settings.voice || 'coach');
  }
  function refreshStars() {
    $$('.starCount').forEach(e => { e.textContent = state.stars; });
    $$('.prizeCount').forEach(e => { e.textContent = state.garage.filter(g => g.startsWith(state.theme + ':')).length; });
    $$('.cashCount').forEach(e => { e.textContent = money(M.cash(state)); });
    const nx = M.nextReward(state), badge = state.stars >= M.REWARD_STEP ? M.badgeFor(Math.floor(state.stars / M.REWARD_STEP) * M.REWARD_STEP) : null;
    const got = Math.round((M.REWARD_STEP - nx.left) / M.REWARD_STEP * 100);
    $('#nextReward').innerHTML = (badge ? '<span class="nr-badge">' + badge[1] + ' ' + esc(badge[0]) + '</span>' : '') +
      '<span class="nr-goal">🎁 ' + nx.left + ' more ⭐ for: <b>' + esc(nx.prize) + '</b></span><span class="nr-bar" aria-hidden="true"><i style="width:' + got + '%"></i></span>';
  }

  // ---------- Home ----------
  function goHome(silent) {
    clearTimeout(timer); session = null; A.stop(); if (window.LGRacer) LGRacer.stop();
    applyCloudChild(); applyTheme(); refreshStars();
    LG_STRANDS.forEach(s => {
      const el = $('#strand-' + s.id + ' .meter > div');
      if (el) el.style.width = Math.round(M.strandMastery(state, s.id) * 100) + '%';
    });
    renderMissions();
    const sight = state.skills['words.sight'];
    $('#raceBadge').hidden = !(sight && raceReady());
    $('#rest').hidden = !quietNow();
    show('home');
    if (showCheer()) return;
    if (!silent) A.speak('Hi ' + kid() + '! What do you want to play?');
    sync();
  }
  // A cheer a grown-up sent from the parent website: shown and spoken once on the home screen, never mid-game.
  function showCheer() {
    const c = M.nextCheer(state, state.cloudSettings);
    if (!c || quietNow()) return false;
    state.cheerSeen = c.t; M.touch(state); save(); sync();
    const from = String(c.from || 'A grown-up').slice(0, 24);
    later(() => celebrate(c.emoji || '💌', from + ' says:', String(c.text).slice(0, 80), () => { if (document.body.dataset.screen === 'home') showCheer(); }), 300);
    return true;
  }
  // Pit Crew missions on the home screen: three chips; tap one to hear it, tap a strand mission to go play it.
  function renderMissions() {
    const box = $('#missions'); if (!box) return;
    const list = M.missionsFor(state);
    const done = list.filter(m => m.paid || m.met).length;
    // Each chip says what to do (icon + short word) and how far along it is (bar + "2 / 5"), so a pre-reader can follow it and a grown-up can read it.
    box.innerHTML = '<div class="mhead"><span class="mlabel2">' + (theme().tuneShop || state.theme === 'cars' ? '🧰 Pit Crew jobs' : '🎯 Today\'s jobs') + '</span>' +
      '<span class="mcount' + (done === list.length ? ' all' : '') + '">' + done + ' / ' + list.length + ' done</span></div><div class="mlist">' + list.map(m => {
        const ok = m.paid || m.met;
        return '<button class="mission' + (ok ? ' done' : '') + '" data-mission="' + m.id + '" aria-label="' + esc(m.text) + '"><span class="mi">' + (ok ? '✅' : m.icon) + '</span>' +
          '<span class="mtxt"><span class="mrow"><span class="mname">' + esc(m.short || '') + '</span><span class="mnum">' + (ok ? '+' + M.MISSION_STARS + '⭐' : m.have + '/' + m.need) + '</span></span>' +
          '<span class="mbar"><i style="width:' + Math.round(m.have / m.need * 100) + '%"></i></span></span></button>';
      }).join('') + '</div>';
    $$('#missions .mission').forEach(b => { b.onclick = () => {
      const m = M.missionsFor(state).find(x => x.id === b.dataset.mission);
      A.sfx.tap();
      if (m.paid) return A.speak('Done! ' + m.text + '. Great job!');
      A.speak(m.text + '. ' + (m.need > 1 ? 'You have ' + m.have + ' of ' + m.need + '.' : '') + ' Each job gives ' + M.MISSION_STARS + ' bonus stars!');
      if (m.strand) later(() => openStrand(m.strand), 2600);
      if (m.id === 'drive') later(startDrive, 2200);
    }; });
  }
  // Pays finished missions and shows the celebration. Returns true when it showed one.
  function checkMissions(then) {
    const r = M.claimMissions(state);
    if (!r) return then && then();
    save(); refreshStars();
    const m = r.paid[0];
    celebrate(r.all ? '🏆' : m.icon, r.all ? 'All jobs done!' : 'Job done!', (r.all ? 'Pit Crew chief! ' : m.text + '! ') + '+' + r.stars + ' ⭐', () => {
      if (r.prizes.length) return prize(r.prizes[0], then);
      if (then) then();
    });
    return true;
  }
  function raceReady() {
    const st = M.skillState(state, 'words.sight');
    if (st.done) return false;
    const recent = st.recent.reduce((a, b) => a + b, 0);
    return M.levelItems(LG_SKILL['words.sight'], st.level).every(w => st.items[w] && st.items[w].s > 0) && st.recent.length >= 5 && recent >= st.recent.length * 0.7;
  }
  function quietNow() {
    const q = state.cloudSettings && state.cloudSettings.quiet_hours;
    if (!q || !q.start || !q.end) return false;
    const d = new Date(), now = d.getHours() * 60 + d.getMinutes();
    const t = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
    const a = t(q.start), b = t(q.end);
    return a < b ? (now >= a && now < b) : (now >= a || now < b);
  }

  // ---------- Strand menu ----------
  function openStrand(strandId) {
    const strand = LG_STRANDS.find(s => s.id === strandId);
    $('#strandTitle').textContent = strand.icon + ' ' + strand.label;
    const list = LG_SKILLS.filter(s => s.strand === strandId);
    $('#skillGrid').innerHTML = list.map(s => {
      const st = state.skills[s.id], m = M.skillMastery(state, s.id), lvl = st ? st.level : 1;
      const stars = '★'.repeat(lvl) + '☆'.repeat(Math.max(0, s.levels.length - lvl));
      return '<button class="skill" data-skill="' + s.id + '"><span class="ico">' + s.icon + '</span><span class="nm">' + esc(kidLabel(s)) + '</span>' +
        '<span class="lv">' + stars + '</span><span class="meter"><div style="width:' + Math.round(m * 100) + '%"></div></span>' +
        (M.isReady(state, s.id) ? '' : '<span class="tag">later</span>') + '</button>';
    }).join('');
    $$('#skillGrid .skill').forEach(b => { b.onclick = () => startPractice(b.dataset.skill); });
    show('strand');
    A.speak(strand.label + '. Pick a game!');
  }
  const KID_LABEL = { 'letters.names': 'Letter names', 'letters.lowercase': 'Little letters', 'letters.sounds': 'Letter sounds', 'sounds.rhyme': 'Rhyme time',
    'sounds.first': 'First sounds', 'sounds.syllables': 'Clap it', 'sounds.blend': 'Word mixer', 'words.sight': 'Sight words', 'words.cvc': 'Read it!',
    'numbers.count': 'Count it', 'numbers.numerals': 'Find the number', 'numbers.next': 'What comes next', 'numbers.quick': 'Quick look',
    'numbers.compare': 'More or fewer', 'numbers.add': 'Adding', 'numbers.sub': 'Taking away', 'numbers.make10': 'Make 10', 'shapes.shapes': 'Shapes', 'shapes.patterns': 'Patterns',
    'shapes.puzzle': 'Puzzle pieces', 'feelings.faces': 'Feeling faces', 'feelings.stories': 'How would you feel?', 'feelings.kind': 'Kind choices',
    'wonder.living': 'Alive or not?', 'wonder.float': 'Sink or float', 'wonder.weather': 'Weather watch', 'wonder.motion': 'Ramps and roads', 'wonder.body': 'Body and health',
    'music.beat': 'Echo beats', 'music.sounds': 'Sound detective' };
  const kidLabel = s => KID_LABEL[s.id] || s.label;

  // ---------- Sessions ----------
  // kind: practice (one skill, endless), drive (guided mix), race (sight-word check), checkup (mixed check, no help)
  let session = null, q = null;
  const assessing = () => session && (session.kind === 'race' || session.kind === 'checkup');

  function startPractice(skillId) {
    metric('play:practice'); session = { kind: 'practice', skill: skillId, i: 0, n: 0, c: 0, shown: {}, t: Date.now(), stars: state.stars, results: {} };
    show('play'); setRoad(); nextQuestion();
  }
  function driveLength() {
    const mins = state.cloudSettings && +state.cloudSettings.session_minutes;
    if (mins) return { 5: 8, 10: 14, 15: 20, 20: 26 }[mins] || 14;
    return { short: 8, normal: 14, long: 20 }[state.settings.driveLen] || 14;
  }
  // Today's Drive: for each strand, one skill picked to keep work moving (in-progress skills first, rotated so each
  // day differs, new skills added once ready), then a short spaced review of due items from any skill.
  function buildDrive() {
    const len = driveLength(), today = M.dayKey(), playedToday = (state.days[today] || { sk: {} }).sk;
    const focus = (state.cloudSettings && state.cloudSettings.focus_areas) || [];
    const strands = ['letters', 'sounds', 'words', 'numbers'];
    // Two "explore" stops (Feelings, Wonder or Music) keep every drive fresh; the core four share the rest.
    const per = {}; strands.forEach(s => { per[s] = Math.max(1, Math.floor((len - 4) / 4)); });
    focus.forEach(f => { const s = LG_SKILL[f] ? LG_SKILL[f].strand : f; if (per[s] !== undefined) per[s] += 2; });
    const plan = [];
    strands.forEach(sid => {
      const cands = LG_SKILLS.filter(s => s.strand === sid && M.isReady(state, s.id) && M.skillMastery(state, s.id) < 0.95);
      if (!cands.length) return;
      const score = s => {
        const st = state.skills[s.id], started = st && Object.keys(st.items).length;
        let v = Math.random() * 2;
        if (started) v += 3; else v += 1 - s.order / 100;
        if (playedToday[s.id]) v -= 4;
        if (focus.includes(s.id)) v += 5;
        if (st && Object.values(st.items).some(it => M.isDue(it, today) && it.b >= 2)) v += 2;
        return v;
      };
      const chosen = cands.slice().sort((a, b) => score(b) - score(a));
      const n = per[sid];
      // Long drives and focus areas split the strand across two skills.
      const skills = n >= 5 && chosen[1] ? [chosen[0], chosen[1]] : [chosen[0]];
      for (let k = 0; k < n; k++) plan.push({ skill: skills[k % skills.length].id });
    });
    const explore = LG_STRANDS.filter(s => s.explore).map(s => s.id);
    const leastPlayed = explore.map(sid => [sid, LG_SKILLS.filter(k => k.strand === sid).reduce((a, k) => a + (state.skills[k.id] ? Object.keys(state.skills[k.id].items).length : 0), 0) + Math.random() * 3])
      .sort((a, b) => a[1] - b[1]).map(x => x[0]);
    leastPlayed.slice(0, 2).forEach(sid => {
      const cands = LG_SKILLS.filter(s => s.strand === sid && M.isReady(state, s.id) && M.skillMastery(state, s.id) < 0.95);
      if (cands.length) plan.push({ skill: pick(cands).id, explore: true });
    });
    // Order: letters, sounds, words, numbers, explore stops; then reviews.
    const due = [];
    LG_SKILLS.forEach(s => { const st = state.skills[s.id]; if (!st) return; Object.entries(st.items).forEach(([k, it]) => { if (it.b >= 2 && M.isDue(it, today)) due.push({ skill: s.id, item: k, review: true }); }); });
    shuffle(due).slice(0, len - plan.length).forEach(d => plan.push(d));
    while (plan.length < len) plan.push({ skill: plan.length ? plan[plan.length % Math.max(1, plan.length)].skill : 'numbers.count' });
    return plan.slice(0, len);
  }
  function startDrive() {
    metric('play:drive'); session = { kind: 'drive', plan: buildDrive(), i: 0, n: 0, c: 0, shown: {}, t: Date.now(), stars: state.stars, results: {} };
    window.DRIVE = session;
    A.sfx.vroom();
    A.speak("Let's go, " + kid() + '!');
    show('play'); setRoad();
    later(nextQuestion, 1200);
  }
  function startRace() {
    const st = M.skillState(state, 'words.sight');
    if (st.done) { celebrate('🏆', 'All the word races passed!', 'You know all ' + M.allItems(LG_SKILL['words.sight']).length + ' words!'); return; }
    const words = M.levelItems(LG_SKILL['words.sight'], st.level);
    metric('play:race'); session = { kind: 'race', plan: shuffle(words).map(w => ({ skill: 'words.sight', item: w })), i: 0, n: 0, c: 0, shown: {}, t: Date.now(), stars: state.stars, results: {} };
    A.speak('Word race! Find each word. Ready, set, go!');
    show('play'); setRoad();
    later(nextQuestion, 1500);
  }
  // Quest Race (js/racer.js, docs/QUEST-RACE.md): drive a car you own and steer into the right letter, word or number.
  // Answers are recorded on the quest's skill exactly like practice (first try only), so the dashboard and Trophy Room see them.
  let quest = null;
  function openQuest() {
    clearTimeout(timer); session = null; A.stop();
    quest = { kind: 'quest', combo: 0, nitro: 0, prizes: [], levelUp: null, t: Date.now() };
    show('racer'); refreshStars();
    window.LGRacer.open({
      state: () => state, speak: t => A.speak(t), tone: (...a) => A.tone(...a), soundOn: () => state.settings.sound !== false,
      sfx: n => A.sfx[n] && A.sfx[n](), metric,
      vibrate: ms => { if (navigator.vibrate && state.settings.sound !== false) try { navigator.vibrate(ms); } catch (e) { /* not supported */ } },
      record(skill, item, ok) {
        const r = M.record(state, skill, item, ok);
        if (r.levelUp) quest.levelUp = skill;
        const b = M.nitro(state, quest, ok);
        let stars = 0;
        if (ok) { stars = 1 + b.bonus; quest.prizes.push(...M.addStars(state, stars)); metric('right:' + LG_SKILL[skill].strand); refreshStars(); }
        metric('skill:' + LG_SKILL[skill].strand);
        save();
        return { stars };
      },
      done(sum) {
        const today = M.dayKey();
        state.quests = (state.quests || []).concat([Object.assign({ t: Date.now(), date: today, secs: Math.round((Date.now() - quest.t) / 1000) }, sum)]).slice(-120);
        metric('finish:quest'); M.touch(state); save(); refreshStars(); sync(true);
      },
      afterRace() {
        const q2 = quest, milestones = M.takeMilestones();
        const lvl = () => {
          if (!q2.levelUp) return checkMissions();
          const sk = LG_SKILL[q2.levelUp], n = state.skills[q2.levelUp].level; q2.levelUp = null;
          celebrate('🏆', 'Level up!', kidLabel(sk) + ': ' + sk.levels[n - 1].name, () => checkMissions());
        };
        setTimeout(() => showMilestones(milestones, () => { if (q2.prizes.length) return prize(q2.prizes[0], lvl); lvl(); }), 1600);
      }
    });
  }

  // Check-up: 4 questions per strand at the child's current levels, first try only, no hints.
  function startCheckup() {
    const plan = [];
    LG_STRANDS.forEach(strand => {
      let skills = LG_SKILLS.filter(s => s.strand === strand.id && state.skills[s.id] && Object.keys(state.skills[s.id].items).length);
      // Explore areas (Feelings, Wonder, Music) join the check-up with 2 questions once the child has played them.
      if (strand.explore && !skills.length) return;
      if (!skills.length) skills = LG_SKILLS.filter(s => s.strand === strand.id && M.isReady(state, s.id)).slice(0, 1);
      for (let k = 0; k < (strand.explore ? 2 : 4); k++) {
        const s = skills[k % skills.length], st = M.skillState(state, s.id);
        plan.push({ skill: s.id, item: pick(M.itemsUpTo(s, st.level)) });
      }
    });
    metric('play:checkup'); session = { kind: 'checkup', plan: shuffle(plan), i: 0, n: 0, c: 0, shown: {}, t: Date.now(), stars: state.stars, results: {} };
    A.speak('Check-up time! Do your best. Ready?');
    show('play'); setRoad();
    later(nextQuestion, 1500);
  }

  function setRoad() {
    showCombo(session && session.combo || 0);
    const road = $('#road');
    const planned = session && session.plan;
    road.classList.toggle('hidden-road', !planned);
    if (!planned) { $('#levelLabel').textContent = ''; return; }
    const pct = Math.round(session.i / session.plan.length * 100);
    road.firstElementChild.style.width = pct + '%';
    road.querySelector('.mover').style.left = 'calc(' + pct + '% - 18px)';
  }

  function nextQuestion() {
    if (!session) return;
    if (session.plan && session.i >= session.plan.length) return finishSession();
    const step = session.plan ? session.plan[session.i] : { skill: session.skill };
    const skill = LG_SKILL[step.skill], st = M.skillState(state, step.skill);
    const shown = session.shown[step.skill] || (session.shown[step.skill] = []);
    let item = step.item || M.pickItem(state, step.skill, shown.slice(-2));
    // Job Town shift: this job's task; the item must be one the task can show (else the nearest one it can, same level).
    if (step.task && J && !J.TASKS[step.task].accepts(item)) {
      const ok = M.itemsUpTo(skill, st.level).filter(J.TASKS[step.task].accepts);
      item = ok.length ? (ok.find(x => !shown.slice(-2).includes(x)) || ok[0]) : M.allItems(skill).filter(J.TASKS[step.task].accepts)[0];
    }
    shown.push(item);
    // Hands-on by default (JOB-05): in practice and Today's Drive, about half the questions are a job task that practises the
    // same skill and item (drag, fill, sort, build). Check-ups and Word Race keep the plain form.
    let jq = null;
    if (J && step.task) jq = J.make(step.task, item, state, st.level, step.job);
    else if (J && !assessing() && Math.random() < HANDS_ON) jq = J.maybeFor(step.skill, item, state, st.level);
    q = jq || G.make(step.skill, item, state, st.level);
    q.tries = 0; q.locked = false; q.review = !!step.review;
    metric('skill:' + skill.strand);
    window.Q = q;
    render();
  }

  const HANDS_ON = window.LG_NO_HANDS_ON ? 0 : 0.5;
  // The play screen API a job task uses (js/jobs.js): right / miss go through answer(), so stars, Nitro, missions,
  // mastery and the dashboard record work the same as for every other question.
  const jobCtx = {
    right: el => { if (q && q.mode === 'job') answer(q.answer, el); },
    miss: (el, hint, text) => { if (!q || q.mode !== 'job') return; q.jobHint = hint; q.jobMiss = text; answer('miss', el); },
    say: t => A.speak(t),
    count: n => A.speak(String(n))
  };
  function render() {
    const skill = LG_SKILL[q.skill], st = M.skillState(state, q.skill);
    $('#prompt').textContent = q.prompt;
    const vis = $('#visual'), opts = $('#opts'), fb = $('#feedback');
    fb.textContent = ''; fb.className = 'feedback';
    opts.innerHTML = ''; opts.className = 'opts cols' + (q.cols || 2) + (q.wide ? ' wide' : '');
    const label = assessing() ? (session.kind === 'race' ? 'Word race · ' + skill.levels[st.level - 1].name : 'Check-up') :
      kidLabel(skill) + ' · level ' + st.level + ' of ' + skill.levels.length;
    $('#levelLabel').textContent = label + (session.plan ? ' · ' + (session.i + 1) + ' of ' + session.plan.length : '');
    $('#skillIcon').textContent = skill.icon;
    vis.classList.remove('jobhost');
    $('#buddy .bart').innerHTML = q.mode === 'job' ? J.worker(q.job, state.look || q.look) : art(theme().mascot);
    document.body.classList.toggle('jobplay', q.mode === 'job');
    if (q.mode === 'job') { J.render(q, vis, jobCtx); sayQ(); return; }
    if (q.mode === 'count') return renderCount();
    if (q.mode === 'beat') return renderBeat();
    vis.innerHTML = q.visual || '';
    const showOpts = () => {
      q.options.forEach(o => {
        const b = document.createElement('button');
        b.className = 'opt ' + (o.cls || '');
        b.dataset.key = o.key;
        b.innerHTML = o.html;
        b.onclick = () => answer(o.key, b);
        opts.appendChild(b);
      });
    };
    if (q.mode === 'flash') {
      vis.classList.add('flash');
      sayQ();
      later(() => { vis.innerHTML = '<div class="bigq">❓</div>'; vis.classList.remove('flash'); showOpts(); A.speak('How many did you see?'); }, q.flashMs);
      return;
    }
    showOpts();
    sayQ();
  }
  function sayQ() {
    if (q.sayParts) A.speakParts(q.sayParts); else A.speak(q.say);
    // Listening games: the sound plays once the question has been said (device voices differ, so allow for length).
    if (q.sound) { const mine = q; setTimeout(() => { if (q === mine) mine.sound(); }, 900 + q.say.length * 55); }
  }
  function replay() {
    if (!q) return;
    if (q.mode === 'beat') return playBeat();
    if (q.mode === 'flash' && !q.locked) { $('#visual').innerHTML = q.visual; $('#opts').innerHTML = ''; render(); return; }
    sayQ();
  }

  // Counting: tap each thing (one-to-one), then pick how many (cardinality).
  function renderCount() {
    const vis = $('#visual');
    q.counted = 0;
    let h = '<div class="objects' + (q.n > 10 ? ' many' : '') + '">';
    for (let i = 0; i < q.n; i++) h += '<span class="object">' + art(q.emoji) + '</span>';
    vis.innerHTML = h + '</div>';
    $$('#visual .object').forEach(o => { o.onclick = () => tapObject(o); });
    A.speak(q.say);
  }
  function tapObject(el) {
    if (el.classList.contains('done') || q.locked) return;
    el.classList.add('done');
    q.counted++;
    el.dataset.n = q.counted;
    A.speak(String(q.counted));
    if (q.counted === q.n) later(() => {
      $('#prompt').textContent = 'How many ' + q.name + '?';
      A.speak('How many ' + q.name + '?');
      const opts = $('#opts'); opts.innerHTML = '';
      q.options.forEach(o => {
        const b = document.createElement('button');
        b.className = 'opt num'; b.dataset.key = o.key; b.innerHTML = o.html;
        b.onclick = () => answer(o.key, b);
        opts.appendChild(b);
      });
    }, 700);
  }

  // Echo beats: the drum plays a short beat, then the child taps it back on the big drum.
  function renderBeat() {
    const vis = $('#visual');
    vis.innerHTML = '<div class="beatline">' + q.pattern.split('').map(c => '<i class="' + (c === 'x' ? 'hit' : 'rest') + '"></i>').join('') + '</div>' +
      '<button class="drum" id="drum" aria-label="Drum">' + q.drum + '</button><div class="taps" id="taps"></div>';
    $('#opts').innerHTML = '';
    $('#drum').onpointerdown = e => { e.preventDefault(); tapDrum(); };
    A.speak(q.say);
    later(playBeat, 2600);
  }
  function playBeat() {
    if (!q || q.mode !== 'beat' || q.locked) return;
    q.listening = false; q.taps = [];
    const times = G.beatTimes(q.pattern), drum = $('#drum'), dots = $$('#visual .beatline i.hit');
    $('#taps').innerHTML = '';
    $('#prompt').textContent = 'Listen…';
    times.forEach((t, i) => setTimeout(() => {
      if (!drum.isConnected) return;
      A.sfx.drum(); drum.classList.remove('boom'); void drum.offsetWidth; drum.classList.add('boom');
      if (dots[i]) dots[i].classList.add('lit');
    }, t));
    const end = times[times.length - 1] + 700;
    q.beatTimer = setTimeout(() => {
      if (!drum.isConnected || q.locked) return;
      dots.forEach(d => d.classList.remove('lit'));
      q.listening = true; $('#prompt').textContent = 'Your turn! Tap the drum.';
      A.speak('Your turn!');
    }, end);
  }
  function tapDrum(at) {
    if (!q || q.mode !== 'beat' || q.locked || !q.listening) return;
    const now = at != null ? at : performance.now();
    q.taps.push(now);
    A.sfx.drum();
    const drum = $('#drum'); drum.classList.remove('boom'); void drum.offsetWidth; drum.classList.add('boom');
    $('#taps').insertAdjacentHTML('beforeend', '<i></i>');
    clearTimeout(q.tapTimer);
    // Done when the child has tapped as many beats as the drum played, or stops for a moment.
    const judge = () => {
      if (!q.listening) return;
      q.listening = false;
      const ok = G.beatMatches(q.pattern, q.taps);
      answer(ok ? q.answer : 'miss', $('#drum'));
    };
    if (q.taps.length >= q.hits) q.tapTimer = setTimeout(judge, 350); else q.tapTimer = setTimeout(judge, 1800);
  }

  function answer(key, btn) {
    if (!q || q.locked) return;
    const ok = key === q.answer;
    const first = q.tries === 0;
    q.tries++;
    let boost = null;
    if (first) {
      session.n++; if (ok) session.c++;
      const r = M.record(state, q.skill, q.item, ok, { noLevel: assessing() });
      if (!assessing()) { boost = M.nitro(state, session, ok); showCombo(boost.combo); }
      const res = session.results[q.skill] || (session.results[q.skill] = [0, 0]);
      res[0]++; if (ok) res[1]++;
      if (ok) metric('right:' + LG_SKILL[q.skill].strand);
      if (r.levelUp) session.levelUp = q.skill;
    }
    const fb = $('#feedback');
    if (assessing()) {
      // Check on learning: no hints, no second tries, gentle neutral feedback.
      q.locked = true;
      btn.classList.add('picked');
      A.sfx.tap();
      if (session.kind === 'race' && ok) { btn.classList.add('correct'); A.speak('Yes!'); } else A.speak(pick(['Okay!', 'Got it.', 'Next one!']));
      session.i++; setRoad(); save();
      return later(nextQuestion, 1100);
    }
    if (ok) {
      q.locked = true;
      btn.classList.add('correct');
      A.sfx.right();
      confetti(btn);
      solvedLook(btn);
      buddy(q.tries > 1 ? 'proud' : 'cheer');
      if (q.tries > 1) session.comebacks = (session.comebacks || 0) + 1;
      if (navigator.vibrate && state.settings.sound !== false) try { navigator.vibrate(25); } catch (e) { /* not supported */ }
      // Stars are for first-try answers only (PACE-01): a right answer after a miss earns effort praise, not a star.
      const prizes = M.addStars(state, (q.tries === 1 ? 1 : 0) + (boost ? boost.bonus : 0)), milestones = M.takeMilestones(); refreshStars();
      if (boost && boost.bonus) nitroBurst();
      // Effort praise (FUN-02): after a miss, praise sticking with it; first try, sometimes name the strategy.
      const effort = q.tries > 1 ? F.praise(q.skill, q.mode, q.tries) : (Math.random() < 0.35 ? F.praise(q.skill, q.mode, 1) : '');
      fb.textContent = q.tries === 1 ? '⭐ ' + pick(['Yes!', 'Great!', 'You got it!', 'Super!']) : '💪 ' + effort;
      fb.className = 'feedback good';
      A.speak((q.tries > 1 ? effort + ' ' : effort ? effort + ' ' : Math.random() < 0.3 ? pick(theme().cheers) + ' ' : '') + q.praise);
      if (q.parts) clapParts();
      if (session.plan) { session.i++; setRoad(); }
      save();
      const after = () => showMilestones(milestones, () => {
        if (prizes.length) return prize(prizes[0], afterLevel);
        afterLevel();
      });
      const afterLevel = () => {
        if (session && session.levelUp) {
          const sk = LG_SKILL[session.levelUp], lvl = state.skills[session.levelUp].level;
          session.levelUp = null;
          return celebrate('🏆', 'Level up!', kidLabel(sk) + ': ' + sk.levels[lvl - 1].name, () => checkMissions(nextQuestion));
        }
        checkMissions(nextQuestion);
      };
      later(after, q.parts ? 2600 : q.solved || boost && boost.bonus ? 2600 : 1800);
    } else {
      btn.classList.add('wrong');
      A.sfx.wrong();
      buddy('think');
      // FUN-03: a missed choice fades out, so the next try has fewer to pick from (errorless learning, no penalty).
      setTimeout(() => { btn.classList.remove('wrong'); if (btn.classList.contains('opt')) { btn.classList.add('out'); btn.disabled = true; } }, 900);
      if (q.mode === 'job') {
        // Hands-on task: the thing bounces back; from the second miss on, the task shows a clue (errorless correction).
        fb.textContent = q.tries >= 2 ? 'Here is a clue!' : 'Try again!';
        A.speak(q.jobMiss || q.hint);
        if (q.tries >= 2 && q.jobHint) setTimeout(q.jobHint, 600);
      } else if (q.mode === 'beat') {
        fb.textContent = 'Listen again!';
        A.speak(q.tries >= 2 ? 'Tap along with the drum this time.' : q.hint);
        later(playBeat, 1800);
      } else if (q.mode === 'count') {
        fb.textContent = "Let's count again!";
        A.speak(q.hint);
        setTimeout(() => { $('#opts').innerHTML = ''; $('#prompt').textContent = q.prompt; renderCount(); }, 1300);
      } else if (q.tries >= 2) {
        // Second miss: show the answer and let the child tap it (errorless correction).
        const right = $('#opts [data-key="' + CSS.escape(q.answer) + '"]');
        if (right) right.classList.add('show');
        fb.textContent = 'Here it is! Tap it.';
        A.speak(q.hint + ' ' + (q.noRepeatAnswer ? 'It says ' + q.answer + '.' : ''));
      } else {
        fb.textContent = 'Try again!';
        A.speak(q.hint);
      }
      save();
    }
  }
  // Nitro combo badge in the play bar: first-try answers in a row. Every 5 pays a bonus star (a few per session).
  function showCombo(n) {
    const el = $('#combo'); if (!el) return;
    el.hidden = n < 2;
    el.textContent = '🔥 x' + n;
    el.classList.toggle('hot', n >= 3);
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  function nitroBurst() {
    A.sfx.nitro();
    buddy('nitro');
    const o = $('#nitro'); if (!o) return;
    o.hidden = false; o.classList.remove('go'); void o.offsetWidth; o.classList.add('go');
    setTimeout(() => { o.hidden = true; }, 1500);
    setTimeout(() => A.speak(pick(['Nitro boost! Bonus star!', 'Five in a row! Bonus star!', 'Turbo! Bonus star!'])), 1200);
  }
  // Wonder and puzzle games show what happened: the thing splashes in, the car rolls, the piece drops into the hole.
  function solvedLook(btn) {
    if (q.solvedVisual) $('#visual').innerHTML = q.solvedVisual;
    if (q.skill === 'wonder.float') { const t = $('#visual .tank'); if (t) { t.classList.add(q.solved); A.sfx.splash(); } }
    // Ramps and roads: the picked car rolls; for "which is faster/slower" both cars roll so the child sees the difference.
    if (q.solved === 'go') { (q.compare ? $$('#opts .mscene') : [btn.querySelector('.mscene')]).forEach(sc => sc && sc.classList.add('go')); A.sfx.vroom(); }
  }
  // FUN-01 Play buddy: the theme mascot (or the child's own tuned car) reacts to every answer, like a friend on the couch.
  // cheer = hop, proud = bigger hop after trying again, think = curious tilt (never sad), nitro = flames.
  const BUBBLE = { cheer: '⭐', proud: '💪', think: '🤔', nitro: '🔥' };
  function buddy(mood) {
    const b = $('#buddy'); if (!b) return;
    b.classList.remove('cheer', 'proud', 'think', 'nitro'); void b.offsetWidth; b.classList.add(mood);
    b.querySelector('.bubble').textContent = BUBBLE[mood] || '';
    b.dataset.mood = mood;
    clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove(mood); b.querySelector('.bubble').textContent = ''; }, mood === 'nitro' ? 1600 : 1300);
  }
  function pokeBuddy(el) {
    el.classList.remove('poked'); void el.offsetWidth; el.classList.add('poked');
    const isCar = C2 && C2.isCar(theme().mascot) || state.theme === 'cars';
    if (isCar) A.sfx.honk(); else A.sfx.pop();
    return isCar;
  }
  function clapParts() {
    const spans = $$('#visual .syl span');
    spans.forEach((s, i) => setTimeout(() => { s.classList.add('lit'); A.sfx.clap(); }, 900 + i * 450));
  }

  function finishSession() {
    const s = session, today = M.dayKey();
    const day = state.days[today] || (state.days[today] = { secs: 0, drives: 0, stars: 0, sk: {} });
    const secs = Math.round((Date.now() - s.t) / 1000);
    let title = 'Finish line!', sub = '', icon = theme().finish, prizes = [], gained = 0;
    if (s.kind === 'drive') {
      day.drives++;
      prizes = M.addStars(state, 3);
      state.drives.push({ t: Date.now(), date: today, secs, n: s.n, c: s.c, skills: s.results });
      sub = '+' + (state.stars - s.stars) + ' ⭐';
      A.speak('You made it, ' + kid() + '! Great job!');
    } else if (s.kind === 'race') {
      const st = M.skillState(state, 'words.sight'), n = s.plan.length, pass = s.c >= Math.ceil(n * 0.8);
      state.races.push({ t: Date.now(), date: today, week: st.level, c: s.c, n, pass });
      if (pass) {
        prizes = M.addStars(state, 5);
        if (st.level < LG_SKILL['words.sight'].levels.length) { st.level++; st.recent = []; sub = s.c + ' of ' + n + '. New words unlocked! 🎉'; }
        else { st.done = true; sub = s.c + ' of ' + n + '. You know all the words! 🏆'; }
        title = 'You passed!'; icon = '🏆';
        A.sfx.fanfare(); A.speak('You passed! ' + (st.done ? 'You know all the words!' : 'New words unlocked!'));
      } else {
        title = 'Good racing!'; icon = '🏁';
        sub = s.c + ' of ' + n + '. Practice and race again tomorrow.';
        A.speak('You got ' + s.c + '. Let\'s practice and race again tomorrow!');
      }
    } else if (s.kind === 'job') {
      // Job Town shift. No bonus stars on top of the stars earned per task (Joe: prizes must not come too easily).
      const jobs = state.jobs || (state.jobs = {}), rec = jobs[s.job] || (jobs[s.job] = { shifts: 0 });
      const before = J.rankFor(rec.shifts);
      rec.shifts++; rec.last = today;
      // Per-shift record for the dashboard (what was practised, first-try right of tried), newest 120 kept.
      const log = state.jobLog || (state.jobLog = []);
      log.push({ t: Date.now(), date: today, job: s.job, n: s.n, c: s.c, secs, skills: s.results });
      if (log.length > 120) state.jobLog = log.slice(-120);
      const r = J.rankFor(rec.shifts), job = J.JOB[s.job], up = r && r !== before;
      title = 'Shift done!';
      sub = up ? r[2] + ' New rank: ' + r[1] + ' ' + job.label + '!' : 'Shift ' + rec.shifts + ' as a ' + job.label.toLowerCase();
      if (up) A.sfx.fanfare();
      A.speak('Great work! ' + (up ? 'You are now a ' + r[1] + ' ' + job.label + '!' : 'Shift done!'));
    } else if (s.kind === 'checkup') {
      const strands = {};
      s.plan.forEach((p, i) => { /* tallied below from results */ });
      Object.entries(s.results).forEach(([id, v]) => { const sid = LG_SKILL[id].strand; const x = strands[sid] || (strands[sid] = [0, 0]); x[0] += v[0]; x[1] += v[1]; });
      state.checkups.push({ t: Date.now(), date: today, n: s.n, c: s.c, strands, skills: s.results, secs });
      prizes = M.addStars(state, 3);
      title = 'Check-up done!'; icon = '🩺'; sub = 'Thank you! +3 ⭐';
      A.speak('All done! Thank you for doing your check-up!');
    }
    session = null;
    gained = state.stars - s.stars;
    metric('finish:' + s.kind);
    save(); refreshStars();
    $('#finishTitle').textContent = title;
    $('#finishIcon').innerHTML = s.kind === 'job' ? J.worker(s.job, state.look) : art(icon);
    $('#finishScore').textContent = sub;
    victoryLap(s, gained);
    $('#finishRace').hidden = !(raceReady() && s.kind === 'drive');
    show('finish');
    const milestones = M.takeMilestones();
    const jobs = () => checkMissions();
    if (prizes.length || milestones.length) setTimeout(() => showMilestones(milestones, () => { if (prizes.length) prize(prizes[0], jobs); else jobs(); }), 1800);
    else setTimeout(jobs, 1800);
    sync(true);
  }

  // FUN-04 Victory lap: the child's car crosses the finish line, the stars count up one by one,
  // and the screen shows what they practiced plus an effort sentence (never a grade).
  function victoryLap(s, gained) {
    const lap = $('#lap'), rc = F.recap(s.kind === 'checkup' ? {} : s.results, s.comebacks || 0, id => kidLabel(LG_SKILL[id]));
    lap.classList.remove('go'); void lap.offsetWidth; lap.classList.add('go');
    A.sfx.vroom();
    $('#recapEffort').textContent = s.kind === 'checkup' ? '' : rc.effort;
    $('#recapChips').innerHTML = rc.chips.map(c => '<span class="chip2" data-skill="' + c.id + '"><span>' + c.icon + '</span>' + esc(c.label) + '</span>').join('');
    $('#recap').hidden = !rc.effort && !rc.chips.length;
    const score = $('#finishScore');
    if (s.kind === 'drive' && gained > 0) {
      let n = 0; score.textContent = '+0 ⭐';
      const step = () => { if (!score.isConnected || n >= gained) return; n++; score.textContent = '+' + n + ' ⭐'; A.sfx.tick(); score.classList.remove('bump'); void score.offsetWidth; score.classList.add('bump'); if (n < gained) setTimeout(step, Math.max(60, 900 / gained)); };
      setTimeout(step, 500);
    }
    if (rc.effort && s.kind === 'drive') setTimeout(() => A.speak(rc.effort), 2200);
    // A cheer a grown-up recorded on this device (VOICE-04), after the effort line, only on the finish screen.
    if (s.kind === 'drive') setTimeout(() => { if (document.body.dataset.screen === 'finish') A.playCheer(); }, 5200);
  }

  // ---------- Job Town (docs/JOB-TOWN.md): pick a look and a job, then play a 5-task shift ----------
  function openJobs(quiet) {
    const look = state.look;
    $('#jobLook').innerHTML = '<span class="jl-q">Me:</span>' + ['f', 'm'].map(g => '<button class="jl-g' + (look && look.g === g ? ' on' : '') + '" data-g="' + g + '" aria-label="' + (g === 'f' ? 'Girl' : 'Boy') + '">' +
        '<img src="' + J.workerSrc('teacher', g, (look && look.tone) || 'm') + '" alt=""></button>').join('') +
      '<span class="jl-tones">' + J.TONES.map(([t, name]) => '<button class="jl-t' + (look && look.tone === t ? ' on' : '') + '" data-t="' + t + '" style="background:' + J.TONE_SWATCH[t] + '" aria-label="' + name + ' skin"></button>').join('') + '</span>';
    const jobs = state.jobs || {};
    $('#jobGrid').innerHTML = J.JOBS.map(j => {
      const r = J.rankFor((jobs[j.id] || {}).shifts || 0), mine = look ? look.g : null, tone = (look && look.tone) || 'm';
      return '<button class="jobcard" data-job="' + j.id + '" style="--jc1:' + j.color[0] + ';--jc2:' + j.color[1] + '">' +
        '<span class="jc-pair"><img class="' + (mine === 'f' ? 'me' : mine ? 'dim' : '') + '" src="' + J.workerSrc(j.id, 'f', tone) + '" alt=""><img class="' + (mine === 'm' ? 'me' : mine ? 'dim' : '') + '" src="' + J.workerSrc(j.id, 'm', tone) + '" alt=""></span>' +
        '<span class="jc-name">' + esc(j.label) + '</span>' + (r ? '<span class="jc-rank">' + r[2] + ' ' + r[1] + '</span>' : '') + '</button>';
    }).join('');
    $$('#jobLook .jl-g').forEach(b => { b.onclick = () => { setLook({ g: b.dataset.g }); A.speak(b.dataset.g === 'f' ? 'Girl worker! Now pick a job.' : 'Boy worker! Now pick a job.'); }; });
    $$('#jobLook .jl-t').forEach(b => { b.onclick = () => { setLook({ tone: b.dataset.t }); A.sfx.tap(); }; });
    $$('#jobGrid .jobcard').forEach(b => { b.onclick = () => startJob(b.dataset.job); });
    if (quiet) return;
    show('jobs');
    if (!look || !look.g) A.speak('Welcome to Job Town! First, tap the girl or the boy to pick your look. Then pick a job!');
    else A.speak('Job Town! Which job today?');
  }
  function setLook(ch) {
    state.look = Object.assign({ g: null, tone: 'm' }, state.look || {}, ch);
    state.metaAt = Date.now(); M.touch(state); save(); sync();
    openJobs(true);
  }
  function startJob(id) {
    if (!state.look || !state.look.g) {
      A.speak('First, tap the girl or the boy at the top to pick your look!');
      const l = $('#jobLook'); l.classList.remove('jno'); void l.offsetWidth; l.classList.add('jno');
      return;
    }
    const job = J.JOB[id];
    // Tasks whose skill is ready for this child (prerequisites met); if none, all of them.
    let tasks = job.tasks.filter(t => M.isReady(state, J.TASKS[t].skill));
    if (!tasks.length) tasks = job.tasks.slice();
    const order = shuffle(tasks), plan = [];
    for (let k = 0; k < J.SHIFT_LEN; k++) { const t = order[k % order.length]; plan.push({ skill: J.TASKS[t].skill, task: t, job: id }); }
    metric('play:job'); metric('job:' + id);
    session = { kind: 'job', job: id, plan, i: 0, n: 0, c: 0, shown: {}, t: Date.now(), stars: state.stars, results: {} };
    A.sfx.vroom();
    A.speak(job.blurb + " Let's go, " + kid() + '!');
    show('play'); setRoad();
    later(nextQuestion, 3200);
  }

  // ---------- Car Wash (FUN-05): free play. Rub or tap the mud off; it counts aloud. No stars, no score, no timer. ----------
  let wash = null;
  function openWash() {
    if (quietNow()) { goHome(true); A.speak("It's quiet time. See you later!"); return; }
    const w = F.washFor(state.theme), t = theme();
    $('#washTitle').textContent = w[1];
    // Crisp drawn art per theme (js/washart.js); the street theme washes the child's own tuned car.
    const pic = window.LGWashArt ? LGWashArt.draw(w[2], C2 && C2.isCar(t.mascot) ? t.mascot : null) : { svg: art(t.mascot, 'art washart'), ar: 1.25 };
    $('#washCar').innerHTML = pic.svg;
    $('#washFig').style.setProperty('--ar', pic.ar);
    const spots = F.washSpots(7, null, pic.zone);
    wash = { left: spots.length, n: 0, total: spots.length };
    const seed = Math.floor(Math.random() * 1000);
    $('#washSpots').innerHTML = spots.map((p, i) => '<span class="mud" data-i="' + i + '" style="left:' + p.x + '%;top:' + p.y + '%;width:' + p.size + '%;transform:translate(-50%,-50%) rotate(' + p.turn + 'deg)">' +
      (window.LGWashArt ? LGWashArt.mud(seed + i) : '') + '</span>').join('');
    $('#washDots').innerHTML = spots.map(() => '<i></i>').join('');
    $('#washBay').classList.remove('sparkly');
    $('#washAgain').hidden = true;
    $('#washNote').textContent = 'Rub the mud off!';
    show('wash');
    A.speak('Uh oh! The ' + w[2] + ' is muddy. Rub the mud off!');
  }
  function scrub(spot) {
    if (!wash || !spot || spot.classList.contains('clean')) return;
    spot.classList.add('clean');
    wash.left--; wash.n++;
    A.sfx.squeak(); A.speak(String(wash.n));
    const dot = $$('#washDots i')[wash.n - 1]; if (dot) dot.classList.add('on');
    // Foam where the mud was, then soap bubbles float up (drawn circles, crisp at any size).
    const foam = document.createElement('span');
    foam.className = 'foam'; foam.style.left = spot.style.left; foam.style.top = spot.style.top; foam.style.width = spot.style.width;
    foam.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
    $('#washSpots').appendChild(foam); setTimeout(() => foam.remove(), 1400);
    const r = spot.getBoundingClientRect();
    for (let i = 0; i < 6; i++) {
      const b = document.createElement('span');
      b.className = 'confetti bubbleup';
      const size = 10 + Math.random() * 18;
      b.style.width = b.style.height = size + 'px';
      b.style.left = (r.left + r.width / 2) + 'px'; b.style.top = (r.top + r.height / 2) + 'px';
      b.style.setProperty('--dx', (Math.random() * 140 - 70) + 'px'); b.style.setProperty('--dy', (-Math.random() * 160 - 50) + 'px');
      document.body.appendChild(b); setTimeout(() => b.remove(), 1100);
    }
    if (wash.left === 0) {
      const w = F.washFor(state.theme), n = wash.total;
      $('#washBay').classList.add('sparkly');
      A.sfx.sparkle(); setTimeout(() => pokeBuddy($('#washCar')), 500);
      $('#washNote').textContent = '✨ Squeaky clean! ✨';
      setTimeout(() => A.speak('Squeaky clean! You washed ' + n + ' spots!'), 700);
      $('#washAgain').hidden = false;
    }
  }
  (function wireWash() {
    const bay = $('#washBay'); let down = false;
    const sponge = $('#washSponge');
    const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest('.mud') : null; };
    // A sponge follows the finger while it rubs.
    const moveSponge = e => { const r = bay.getBoundingClientRect(); sponge.style.left = (e.clientX - r.left) + 'px'; sponge.style.top = (e.clientY - r.top) + 'px'; };
    bay.addEventListener('pointerdown', e => { down = true; sponge.hidden = false; moveSponge(e); bay.classList.add('scrubbing'); scrub(at(e)); });
    bay.addEventListener('pointermove', e => { if (down) { moveSponge(e); scrub(at(e)); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => bay.addEventListener(n, () => { down = false; sponge.hidden = true; bay.classList.remove('scrubbing'); }));
    $('#washAgain').onclick = openWash;
    $('#homeMascot').onclick = e => { const isCar = pokeBuddy(e.currentTarget); A.speak(F.poke(isCar)); };
    $('#buddy').onclick = e => { pokeBuddy(e.currentTarget); replay(); };
  })();

  // ---------- Story time (docs/THEMES.md): tap-along Bible stories. Free play: no stars, no score, no timer. ----------
  let story = null;
  function openStories() {
    if (quietNow()) { goHome(true); A.speak("It's quiet time. See you later!"); return; }
    $('#storyList').innerHTML = S.list(state.theme).map(s => '<button class="scard" data-story="' + s.id + '"><span class="scover">' + s.cover + '</span><b>' + esc(s.title) + '</b></button>').join('');
    show('stories');
    A.speak('Story time! Pick a story.');
  }
  const swatch = x => x && x[0] === '#' ? '<i class="swatch" style="background:' + x + '"></i>' : esc(x);
  function openStory(id) {
    const s = S.get(id); if (!s) return;
    story = { s, page: 0 };
    renderPage();
  }
  function renderPage() {
    const { s, page } = story, pg = s.pages[page], act = pg.act;
    story.left = act.kind === 'tap' ? act.items.length : 1; story.n = 0; story.done = false;
    $('#storyDots').innerHTML = s.pages.map((_, i) => '<i class="' + (i < page ? 'past' : i === page ? 'now' : '') + '"></i>').join('');
    $('#storyHero').innerHTML = pg.hero;
    $('#storyText').textContent = pg.text;
    $('#storyPrompt').textContent = act.prompt;
    $('#storyDone').textContent = '';
    $('#storyNext').hidden = true;
    $('#storyNext').innerHTML = page === s.pages.length - 1 ? '<span class="ico">🎉</span> The end' : '<span class="ico">▶</span> Next';
    $('#storyItems').className = 'sitems ' + act.kind;
    $('#storyItems').innerHTML = act.kind === 'tap'
      ? act.items.map((it, i) => '<button class="sitem" data-si="' + i + '" aria-label="' + esc(it[1]) + '">' + swatch(it[0]) + '</button>').join('')
      : act.options.map((o, i) => '<button class="sitem" data-so="' + i + '" aria-label="' + esc(o[1]) + '">' + swatch(o[0]) + '</button>').join('');
    show('story');
    A.speakParts([pg.text, act.prompt], 500);
  }
  function storyTap(i) {
    const act = story.s.pages[story.page].act, b = $('#storyItems [data-si="' + i + '"]'), it = act.items[i];
    if (!b || b.classList.contains('tapped')) return;
    b.classList.add('tapped');
    if (it[2]) b.innerHTML = swatch(it[2]);
    story.n++; story.left--;
    if (act.notes) A.tone(act.notes[i], 0, 0.6, 'triangle', 0.2); else A.sfx.pop();
    A.speak(S.tapLine(act, story.n));
    if (story.left === 0) pageDone(act.done);
  }
  function storyPick(i) {
    const act = story.s.pages[story.page].act, b = $('#storyItems [data-so="' + i + '"]');
    if (!b || story.done || b.classList.contains('out')) return;
    if (i === act.answer) {
      b.classList.add('right'); if (act.hide) b.innerHTML = act.hide;
      A.sfx.right(); pageDone(act.done);
    } else {
      b.classList.add('out'); if (act.hide) b.innerHTML = '🍃';
      A.sfx.tap(); A.speak(act.hide ? 'Not here. Look behind another one!' : 'Good try! Listen again: ' + act.prompt);
    }
  }
  function pageDone(line) {
    story.done = true;
    $('#storyDone').textContent = '✨ ' + line;
    $('#storyNext').hidden = false;
    A.sfx.sparkle(); pokeBuddy($('#storyHero'));
    setTimeout(() => A.speak(line), 700);
  }
  function storyNext() {
    if (!story || !story.done) return;
    if (story.page < story.s.pages.length - 1) { story.page++; renderPage(); return; }
    const s = story.s;
    $('#storyDots').innerHTML = s.pages.map(() => '<i class="past"></i>').join('');
    $('#storyHero').innerHTML = s.cover;
    $('#storyText').textContent = 'The end! You helped tell "' + s.title + '".';
    $('#storyPrompt').textContent = 'Grown-ups: read the whole story together in ' + s.find + '.';
    $('#storyItems').className = 'sitems end';
    $('#storyItems').innerHTML = '<button class="btn green" data-again="' + s.id + '"><span class="ico">🔁</span> Again!</button><button class="btn" data-go="stories"><span class="ico">📚</span> More stories</button>';
    $('#storyDone').textContent = ''; $('#storyNext').hidden = true;
    A.sfx.fanfare(); A.speak('The end! Great listening, ' + kid() + '!');
  }
  (function wireStories() {
    $('#storyList').addEventListener('click', e => { const b = e.target.closest('[data-story]'); if (b) openStory(b.dataset.story); });
    $('#storyItems').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !story) return;
      if (b.dataset.si != null) storyTap(+b.dataset.si);
      else if (b.dataset.so != null) storyPick(+b.dataset.so);
      else if (b.dataset.again) openStory(b.dataset.again);
    });
    $('#storyNext').onclick = storyNext;
    $('#storyHear').onclick = () => { if (!story) return; const pg = story.s.pages[story.page]; A.speakParts([pg.text, pg.act.prompt], 500); };
  })();

  // ---------- Celebrations ----------
  function confetti(anchor) {
    const r = anchor.getBoundingClientRect(), t = theme();
    const bits = ['⭐', '✨', t.mover, '🎉'];
    for (let i = 0; i < 10; i++) {
      const s = document.createElement('span');
      s.className = 'confetti'; s.innerHTML = art(pick(bits));
      s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height / 2) + 'px';
      s.style.setProperty('--dx', (Math.random() * 300 - 150) + 'px');
      s.style.setProperty('--dy', (-Math.random() * 260 - 60) + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1100);
    }
  }
  function celebrate(icon, title, sub, then) {
    const o = $('#celebrate');
    o.querySelector('.big').innerHTML = art(icon);
    o.querySelector('h2').textContent = title;
    o.querySelector('p').textContent = sub || '';
    o.hidden = false;
    A.sfx.fanfare();
    A.speak(title + ' ' + (sub || ''));
    const close = () => { o.hidden = true; o.onclick = null; clearTimeout(t2); if (then) then(); };
    o.onclick = close;
    const t2 = setTimeout(close, 3500);
  }
  // Every 100 stars: a big full-screen party and a real prize from a grown-up.
  function showMilestones(list, then) {
    if (!list || !list.length) return then && then();
    const m = list[0], rest = list.slice(1), o = $('#milestone'), badge = M.badgeFor(m.at), t = theme();
    o.querySelector('.mnum').textContent = m.at;
    o.querySelector('.mbadge').textContent = badge[1] + ' ' + badge[0];
    o.querySelector('.mprize').textContent = m.prize;
    o.querySelector('.mcash').hidden = !t.tuneShop;
    o.querySelector('.mcash').textContent = '+' + money(M.BONUS_CASH) + ' street cash bonus!';
    o.hidden = false;
    const ok = $('#mOk');
    ok.disabled = true;
    A.sfx.fanfare(); setTimeout(() => A.sfx.fanfare(), 700); setTimeout(() => A.sfx.fanfare(), 1400);
    A.speak('Wow, ' + kid() + '! ' + m.at + ' stars! You are a ' + badge[0] + '! You earned a prize: ' + m.prize + '! Go show a grown-up!');
    const bits = ['⭐', '🎉', '✨', '🏆', '🎁', '🌟'].concat(t.tuneShop ? ['💵', t.mover] : [t.mover]);
    let waves = 0;
    const burst = () => {
      for (let i = 0; i < 26; i++) {
        const s = document.createElement('span');
        s.className = 'confetti big'; s.innerHTML = art(pick(bits));
        s.style.left = (10 + Math.random() * 80) + 'vw'; s.style.top = (35 + Math.random() * 40) + 'vh';
        s.style.setProperty('--dx', (Math.random() * 360 - 180) + 'px');
        s.style.setProperty('--dy', (-Math.random() * 380 - 80) + 'px');
        document.body.appendChild(s);
        setTimeout(() => s.remove(), 1200);
      }
      if (++waves < 4) setTimeout(burst, 650);
    };
    burst();
    setTimeout(() => { ok.disabled = false; }, 2500); // no accidental skip
    ok.onclick = () => { o.hidden = true; ok.onclick = null; showMilestones(rest, then); };
  }
  function prize(p, then) { celebrate(p[0], 'New prize!', 'You won a ' + p[1] + '!', then); }

  // ---------- My collection ----------
  function openGarage() {
    const t = theme();
    $('#garageTitle').textContent = 'My ' + t.place;
    const have = state.garage;
    $('#garageNext').textContent = M.nextPrize(state).left + ' more ⭐ for the next prize';
    $('#garageGrid').innerHTML = t.collect.map(c => {
      const got = have.includes(state.theme + ':' + c[0]);
      return '<button class="prize' + (got ? '' : ' locked') + '" data-name="' + esc(c[1]) + '">' + (got ? art(c[0]) : '❔') + '</button>';
    }).join('');
    $$('#garageGrid .prize').forEach(b => {
      b.onclick = () => {
        if (b.classList.contains('locked')) { A.speak('Keep playing to win this one!'); return; }
        b.classList.remove('zoom'); void b.offsetWidth; b.classList.add('zoom');
        A.sfx.vroom(); A.speak(b.dataset.name);
      };
    });
    show('garage');
    A.speak('Your ' + t.place + '!');
  }

  // ---------- Trophy Room (docs/TROPHY-ROOM.md, TROPHY-01..06) ----------
  // One sticker per skill. The sticker is found by playing; bronze, silver and gold come only from items the child
  // recalled on separate days (mastery), so medals can't be farmed in one sitting. Nothing is ever taken away.
  const T = window.LGTrophies;
  const MEDAL_WORD = ['', '', 'bronze', 'silver', 'gold'];
  function stickerHtml(x, fresh) {
    const pct = x.total ? Math.round(x.mastered / x.total * 100) : 0;
    return '<button class="stk t' + x.tier + (fresh ? ' fresh' : '') + '" data-stk="' + x.id + '" style="--pct:' + pct + '" aria-label="' + esc(kidLabel(LG_SKILL[x.id] || x)) + ', ' + (x.tier >= 2 ? MEDAL_WORD[x.tier] + ' medal' : x.tier ? 'found' : 'not found yet') + '">' +
      '<span class="stk-ring" aria-hidden="true"></span><span class="stk-ico" aria-hidden="true">' + (x.tier ? x.icon : '❔') + '</span>' +
      (x.medal ? '<span class="stk-medal" aria-hidden="true">' + x.medal + '</span>' : '') + (fresh ? '<span class="stk-new" aria-hidden="true">NEW</span>' : '') + '</button>';
  }
  function openTrophies() {
    if (!T) return openGarage();
    const t = theme(), sh = T.shelf(state), fresh = T.upgrades(state), freshIds = new Set(fresh.map(x => x.id));
    const nx = M.nextReward(state), got = Math.round((M.REWARD_STEP - nx.left) / M.REWARD_STEP * 100);
    $('#trophyTitle').textContent = state.name ? state.name + "'s Trophies" : 'My Trophies';
    $('#trHero').innerHTML = '<span class="trh-stars">⭐ ' + state.stars + '</span>' +
      '<span class="trh-road" aria-hidden="true"><i style="width:' + got + '%"></i><span class="trh-car" style="left:' + got + '%">' + art(t.mover) + '</span><span class="trh-gift">🎁</span></span>' +
      '<span class="trh-goal">' + nx.left + ' more ⭐ for <b>' + esc(nx.prize) + '</b></span>';
    const medal = (ico, n, word) => '<button class="trm" data-say="' + n + ' ' + word + '"><span>' + ico + '</span><b>' + n + '</b></button>';
    $('#trMedals').innerHTML = medal('🥇', sh.gold, 'gold') + medal('🥈', sh.silver - sh.gold, 'silver') + medal('🥉', sh.bronze - sh.silver, 'bronze') + medal('🌟', sh.found, 'stickers found');
    $('#trBook').innerHTML = sh.groups.map(g => '<section class="tr-page" style="--sc:' + (g.color || '#888') + '"><h2><span aria-hidden="true">' + g.icon + '</span> ' + esc(g.label) +
      ' <small>' + g.stickers.filter(x => x.tier >= 2).length + '/' + g.stickers.length + '</small></h2><div class="stks">' + g.stickers.map(x => stickerHtml(x, freshIds.has(x.id))).join('') + '</div></section>').join('');
    // Driver badges: earned every 100 stars; the ones still ahead show as outlines.
    $('#trBadges').innerHTML = M.BADGES.map((b, i) => { const at = (i + 1) * M.REWARD_STEP, have = state.stars >= at;
      return '<button class="trb' + (have ? '' : ' locked') + '" data-say="' + (have ? esc(b[0]) + '!' : at + ' stars for ' + esc(b[0])) + '"><span>' + (have ? b[1] : '🔒') + '</span><small>' + (have ? esc(b[0]) : at + ' ⭐') + '</small></button>'; }).join('');
    const earned = (state.earned || []).slice().reverse();
    $('#trPrizes').innerHTML = earned.length ? earned.map(e => '<div class="trp' + (e.given ? ' given' : '') + '"><span class="trp-at">' + e.at + ' ⭐</span><span class="trp-nm">' + esc(e.prize) + '</span><span class="trp-st">' + (e.given ? '✅' : '🎁') + '</span></div>').join('')
      : '<p class="progress">Your first real prize comes at ' + M.REWARD_STEP + ' stars!</p>';
    const have = state.garage.filter(g => g.startsWith(state.theme + ':')).length;
    $('#trCollIco').innerHTML = art(t.mover); $('#trCollLbl').textContent = 'My ' + t.place + ' · ' + have;
    $('#trColl').dataset.go = t.tuneShop ? 'shop' : 'garage';
    $('#trDetail').hidden = true;
    $$('#trBook .stk').forEach(b => { b.onclick = () => stickerTap(b.dataset.stk, b); });
    $$('#trophies [data-say]').forEach(b => { b.onclick = () => { A.sfx.tap(); A.speak(b.dataset.say); }; });
    $('#trHero').onclick = () => { A.sfx.tick(); A.speak('You have ' + state.stars + ' stars! ' + nx.left + ' more for ' + nx.prize + '!'); };
    $('#trShow').onclick = openProud;
    show('trophies');
    metric('trophies');
    if (fresh.length) {
      // Celebrate what's new since last time, best first, then remember it so it only happens once.
      const top = fresh[0], word = top.tier >= 2 ? MEDAL_WORD[top.tier] + ' medal' : 'new sticker';
      T.markSeen(state); M.touch(state); save(); sync();
      A.sfx.sparkle();
      A.speak('Wow! ' + (fresh.length > 1 ? fresh.length + ' new! ' : '') + 'A ' + word + ' for ' + kidLabel(LG_SKILL[top.id] || top) + '!');
      const el = $('#trBook [data-stk="' + top.id + '"]'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); confetti(el); }
      if (top.tier >= 2) setTimeout(() => { if (document.body.dataset.screen === 'trophies') A.playCheer(); }, 3800);
    } else A.speak(T.sayShelf(sh));
  }
  function stickerTap(id, el) {
    const sk = LG_SKILL[id]; if (!sk) return;
    const x = T.sticker(state, sk);
    el.classList.remove('zoom'); void el.offsetWidth; el.classList.add('zoom');
    A.sfx.pop(); A.speak(T.saySticker(x, kidLabel(sk)));
    $('#tdIco').textContent = x.tier ? x.icon : '❔';
    $('#tdName').textContent = kidLabel(sk) + (x.medal ? ' ' + x.medal : '');
    // One dot per thing to learn in this skill: filled = knows it for sure (mastered), half = learning.
    const st = state.skills[id] || { items: {} };
    $('#tdDots').innerHTML = M.allItems(sk).map(i => { const it = st.items[i]; const c = !it || !it.s ? '' : (it.b || 0) >= T.MASTERED ? ' on' : ' half'; return '<i class="' + c + '"></i>'; }).join('');
    const ready = M.isReady(state, id) && !quietNow();
    $('#tdPlay').hidden = !ready;
    $('#tdPlay').onclick = () => startPractice(id);
    $('#trDetail').hidden = false;
  }
  // "Show my grown-up": a big, simple card read aloud. Linked to a parent account, it is also sent (privately,
  // inside the child's synced progress) to the parent website as a proud moment.
  function openProud() {
    const sh = T.shelf(state), o = $('#proud'), linked = !!state.cloudId;
    const best = sh.stickers.filter(x => x.tier >= 2).sort((a, b) => b.tier - a.tier || b.mastered - a.mastered).slice(0, 3);
    $('#pcStars').textContent = '⭐ ' + state.stars;
    $('#pcMedals').innerHTML = [['🥇', sh.gold], ['🥈', sh.silver - sh.gold], ['🥉', sh.bronze - sh.silver], ['🌟', sh.found]].map(m => '<span><i>' + m[0] + '</i><b>' + m[1] + '</b></span>').join('');
    $('#pcBest').innerHTML = best.map(x => '<span class="pc-stk t' + x.tier + '">' + x.icon + '<small>' + x.medal + '</small></span>').join('');
    $('#pcNote').textContent = linked ? '' : 'Ask a grown-up to sign in under Grown-ups to send this to their phone.';
    $('#pcSend').hidden = !linked; $('#pcSendLbl').textContent = 'Send to my grown-up'; $('#pcSend').disabled = false;
    o.hidden = false;
    A.sfx.fanfare();
    const words = 'Look what I did! ' + T.sayShelf(sh) + (best.length ? ' My best: ' + best.map(x => kidLabel(LG_SKILL[x.id] || x)).join(', ') + '!' : '');
    setTimeout(() => A.speak(words), 500);
    $('#pcClose').onclick = () => { o.hidden = true; A.stop(); };
    $('#pcSend').onclick = () => {
      const m = T.addProud(state);
      M.touch(state); save(); sync(true);
      $('#pcSend').disabled = true; $('#pcSendLbl').textContent = 'Sent! 💌';
      A.sfx.sparkle(); A.speak('Sent! Your grown-up will see it.');
      metric('proud:sent');
    };
  }

  // ---------- Buddy voices (VOICE-01..04) ----------
  function openVoices() {
    const cur = A.character();
    $('#voiceGrid').innerHTML = A.CHARACTERS.map(c => '<button class="vbtn' + (c.id === cur ? ' on' : '') + '" data-voice="' + c.id + '" aria-pressed="' + (c.id === cur) + '"><span class="vico">' + c.icon + '</span><span class="vnm">' + esc(c.name) + '</span></button>').join('') +
      '<button class="vbtn grown" id="vGrown" hidden><span class="vico">💛</span><span class="vnm">My grown-up</span></button>';
    A.clips().then(l => { const b = $('#vGrown'); if (b && l.length) { b.hidden = false; b.onclick = () => { A.sfx.tap(); A.playCheer(); }; } });
    const best = A.voices()[0];
    $('#voiceNote').textContent = best && best.quality < 3 ? 'Grown-ups: Settings › Voice lists the best voices on this device.' : '';
    $$('#voiceGrid [data-voice]').forEach(b => {
      b.onclick = () => {
        state.settings.voice = b.dataset.voice; A.setCharacter(b.dataset.voice); state.metaAt = Date.now(); M.touch(state); save();
        $$('#voiceGrid [data-voice]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        b.classList.remove('zoom'); void b.offsetWidth; b.classList.add('zoom');
        A.preview(b.dataset.voice);
      };
    });
    show('voices');
    A.speak('Pick a buddy voice!');
  }

  // ---------- Tune Shop (Street racers theme): spend street cash on paint, wheels, wings, neon, vinyl, stance ----------
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  let shopTab = 'cars';
  function openShop(tab) {
    if (tab) shopTab = tab;
    renderShop();
    show('shop');
    A.speak('Welcome to the Tune Shop! You have ' + M.cash(state) + ' dollars.');
  }
  function renderShop() {
    const ride = Object.assign({}, C2.STARTER, state.ride || {});
    C2.setRide(ride);
    $('#shopCar').innerHTML = C2.render(ride, 'art hero');
    refreshStars();
    const tabs = [{ id: 'cars', label: 'Cars', ico: '🏎️' }].concat(C2.SHOP);
    $('#shopTabs').innerHTML = tabs.map(t => '<button class="stab' + (t.id === shopTab ? ' on' : '') + '" data-tab="' + t.id + '"><span>' + t.ico + '</span>' + t.label + '</button>').join('');
    $$('#shopTabs .stab').forEach(b => { b.onclick = () => { shopTab = b.dataset.tab; A.sfx.tap(); renderShop(); A.speak(b.textContent.replace(/[^A-Za-z ]/g, '').trim()); }; });
    const have = M.cash(state);
    let h = '';
    if (shopTab === 'cars') {
      const np = M.nextPrize(state), driving = M.rideKey(state);
      h = theme().collect.map((c, i) => {
        const key = c[0].slice(4);
        const won = i === 0 || state.garage.includes(state.theme + ':' + c[0]); // the orange coupe is every driver's first car
        const on = won && key === driving, isNext = np.item && np.item[0] === c[0];
        const spec = on ? ride : won && (state.tunes || {})[key] || C2.PRESETS[key][0];   // won cars show the child's own paint and parts
        const tag = on ? 'Driving' : won ? 'Drive it' : isNext ? np.have + ' of ' + np.cost + ' ⭐' : '🔒 ' + M.prizeCost(state.theme, i) + ' ⭐';
        return '<button class="part car' + (won ? '' : ' locked') + (isNext ? ' next' : '') + (on ? ' on' : '') + '" data-car="' + key + '" data-name="' + esc(c[1]) + '">' +
          C2.render(spec, 'art') + '<span class="pn">' + (won ? esc(c[1]) : '???') + '</span>' + (isNext ? '<i class="nbar"><b style="width:' + Math.round(100 * np.have / np.cost) + '%"></b></i>' : '') + '<span class="pp">' + tag + '</span></button>';
      }).join('');
      $('#shopNote').textContent = np.item ? np.left + ' more ⭐ wins the next car' : 'You won every car!';
    } else {
      const cat = C2.SHOP.find(x => x.id === shopTab);
      const fixed = cat.id === 'wing' && (C2.PHOTO[ride.shape] || {}).fixedWing, key = M.rideKey(state), orig = key && C2.PRESETS[key];
      const same = orig && ['paint', 'rims', 'wing', 'neon', 'vinyl', 'stance', 'look'].every(k => (ride[k] || '') === (orig[0][k] || ''));
      // First tile on the Paint tab: put the car back the way it was won, movie or race livery included.
      if (cat.id === 'paint' && orig) h = '<button class="part' + (same ? ' on' : '') + '" data-orig="' + key + '" data-name="' + esc(orig[1]) + '">' + C2.render(orig[0], 'art') + '<span class="pn">Like new</span><span class="pp">' + (same ? 'On your car' : 'Free') + '</span></button>';
      h += fixed ? '<p class="shop-fixed">This car has its own wing built in. 🏁<br>Try wings on another car!</p>' : Object.entries(cat.list).map(([id, v]) => {
        const price = cat.price(v), owned = price === 0 || M.owns(state, cat.id, id), on = ride[cat.id] === id && !(cat.id === 'paint' && ride.look);
        const preview = C2.render(Object.assign({}, ride, { [cat.id]: id }), 'art');
        const tag = on ? 'On your car' : owned ? 'Owned' : money(price);
        return '<button class="part' + (on ? ' on' : '') + (!owned && price > have ? ' short' : '') + '" data-part="' + id + '" data-price="' + price + '" data-name="' + esc(cat.name(v)) + '">' +
          (cat.swatch ? '<i class="sw" style="background:' + cat.swatch(v) + '"></i>' : '') + preview + '<span class="pn">' + esc(cat.name(v)) + '</span><span class="pp">' + tag + '</span></button>';
      }).join('');
      $('#shopNote').textContent = 'Every ⭐ you earn = $' + M.CASH_PER_STAR;
    }
    $('#shopGrid').innerHTML = h;
    $$('#shopGrid .part').forEach(b => { b.onclick = () => tapPart(b); });
  }
  function tapPart(b) {
    if (b.dataset.car) {
      if (b.classList.contains('locked')) { const np = M.nextPrize(state); A.speak(b.classList.contains('next') ? np.left + ' more stars to win this car!' : 'Win the cars before this one first!'); return; }
      M.driveCar(state, b.dataset.car); save();
      A.sfx.vroom(); A.speak('You are driving the ' + b.dataset.name + '!');
    } else if (b.dataset.orig) {
      M.driveCar(state, b.dataset.orig, true); save(); A.sfx.vroom(); A.speak('Good as new! ' + b.dataset.name + '!');
    } else {
      const res = M.buyPart(state, shopTab, b.dataset.part, +b.dataset.price);
      if (res === 'short') {
        const need = +b.dataset.price - M.cash(state);
        b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
        A.sfx.wrong(); A.speak('You need ' + need + ' more dollars. Keep learning to earn more cash!');
        return;
      }
      save();
      if (res === 'bought') { A.sfx.fanfare(); A.speak('You bought ' + b.dataset.name + '!'); confetti($('#shopCar')); }
      else { A.sfx.vroom(); A.speak(b.dataset.name + '!'); }
    }
    renderShop(); applyTheme(); sync();
  }

  // ---------- Profiles ----------
  function openProfiles() {
    const list = Object.values(store.profiles);
    $('#profileList').innerHTML = list.map(p => {
      const t = M.THEMES[p.theme] || M.THEMES.cars;
      return '<button class="btn profile" data-id="' + p.id + '"><span class="ico">' + (C2 && C2.isCar(t.mascot) ? (C2.setRide(p.ride), art(t.mascot)) : t.mascot) + '</span>' + esc(p.name || 'Player') + '</button>';
    }).join('');
    if (C2) C2.setRide(state.ride);
    $$('#profileList .profile').forEach(b => { b.onclick = () => { switchProfile(b.dataset.id); goHome(); }; });
    show('profiles');
    A.speak('Who is playing?');
    addAccountKids();
  }
  // Children saved on the parent account who aren't on this device yet: a child taps their own name and carries on
  // with their stars, cars and skills, with no grown-up steps.
  async function addAccountKids() {
    const C = cloud(); if (!C || !C.enabled || !C.enabled() || !C.session()) return;
    let kids; try { kids = (await C.listChildren()).filter(k => !C.schoolAge(k)); } catch (e) { return; }
    const here = Object.values(store.profiles).map(p => p.cloudId).filter(Boolean);
    const list = $('#profileList'); if (!list || document.body.dataset.screen !== 'profiles') return;
    list.querySelectorAll('.saved').forEach(b => b.remove());
    kids.filter(k => !here.includes(k.id)).forEach(k => {
      const t = M.THEMES[k.theme] || M.THEMES.cars, b = document.createElement('button');
      b.className = 'btn profile saved'; b.dataset.cloud = k.id;
      b.innerHTML = '<span class="ico">' + (C2 && C2.isCar(t.mascot) ? (C2.setRide(k.progress && k.progress.ride), art(t.mascot)) : t.mascot) + '</span>' + esc(k.display_name || 'Player') + ' <small>☁️ saved</small>';
      b.onclick = async () => { b.disabled = true; try { await playAccountChild(k); } catch (e) { b.disabled = false; } goHome(); };
      list.appendChild(b);
    });
    if (C2) C2.setRide(state.ride);
  }
  async function playAccountChild(k) {
    // Reuse a blank "Player" or same-name copy on this device (its play is merged in); otherwise add one.
    const same = p => String(p.name || '').trim().toLowerCase() === String(k.display_name || '').trim().toLowerCase();
    const spare = Object.values(store.profiles).find(p => !p.cloudId && (!p.name || same(p)));
    if (spare) switchProfile(spare.id); else addProfile(k.display_name || '', M.THEMES[k.theme] ? k.theme : 'cars');
    await linkCloudChild(k);
    applyTheme(); refreshStars();
  }
  function switchProfile(id) {
    store.active = id; state = store.profiles[id]; M.saveStore(store);
    publishActiveChild();
  }
  function addProfile(name, themeId) {
    const p = M.freshProfile(name, themeId);
    store.profiles[p.id] = p; store.active = p.id; state = p; save();
    publishActiveChild();
    return p;
  }
  function removeProfile(id) {
    if (Object.keys(store.profiles).length < 2) return false;
    delete store.profiles[id];
    if (store.active === id) { store.active = Object.keys(store.profiles)[0]; state = store.profiles[store.active]; }
    save();
    return true;
  }
  function updateProfile(changes) {
    Object.assign(state, changes); state.metaAt = Date.now(); M.touch(state); save();
    applyTheme(); publishActiveChild(); sync(true);
    // A theme picked on the tablet shows on the parent website too.
    const C = cloud();
    if (changes.theme && state.cloudId && C && C.enabled && C.enabled() && C.session()) C.saveChild({ id: state.cloudId, theme: state.theme }).catch(() => {});
  }

  // ---------- Parent account glue (shared/cloud.js from the parent site) ----------
  const cloud = () => window.LGCloud;
  const childId = () => state.cloudId || 'device';
  // Theme, name and settings a grown-up chose on the parent site for the child on this device.
  function applyCloudChild() {
    const C = cloud(); if (!C || !C.activeChild) return;
    const c = C.activeChild();
    if (!c || (c.id !== childId())) return;
    let changed = false;
    if (c.theme && M.THEMES[c.theme] && c.theme !== state.theme) { state.theme = c.theme; changed = true; }
    if (c.display_name && c.display_name !== state.name) { state.name = String(c.display_name).slice(0, 20); changed = true; }
    const s = c.settings || {};
    if (JSON.stringify(s) !== JSON.stringify(state.cloudSettings || {})) { state.cloudSettings = s; changed = true; }
    if (M.applyAccountChoices(state, c)) changed = true;
    if (changed) { state.metaAt = Date.now(); save(); }
  }
  function publishActiveChild() {
    const C = cloud(); if (!C || !C.setActiveChild) return;
    C.setActiveChild({ id: childId(), display_name: state.name, avatar: theme().avatar || theme().mascot, theme: state.theme, age_band: 'k', settings: state.cloudSettings || {} });
  }
  let syncTimer = null;
  function sync(now) {
    const C = cloud(); if (!C || !C.pushProgress) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      try {
        const payload = M.summary(state);
        if (state.cloudId) payload.progress = state;
        const r = C.pushProgress(childId(), payload);
        if (r && r.catch) r.catch(() => {});
      } catch (e) { /* sync never blocks play */ }
    }, now ? 50 : 3000);
  }
  // Links this child to a child on the parent account and merges both copies of progress.
  async function linkCloudChild(child) {
    const C = cloud();
    const remote = child.progress && child.progress.id ? child.progress : null;
    const merged = remote ? M.merge(state, Object.assign({}, remote, { id: state.id })) : state;
    merged.cloudId = child.id;
    if (child.theme && M.THEMES[child.theme]) merged.theme = child.theme;
    if (child.display_name) merged.name = child.display_name;
    merged.cloudSettings = child.settings || {};
    M.applyAccountChoices(merged, child);
    store.profiles[state.id] = merged; state = merged; save();
    await C.saveChild({ id: child.id, progress: state });
    publishActiveChild(); sync(true);
  }
  // Signed in to the parent account but playing a copy that isn't linked (new tablet, reinstalled app, cleared
  // browser, or the app moved to a new web address): find this child on the account by name and bring the saved
  // progress back, stars, cash, car parts and rewards included, so the child picks up where they left off.
  // Two profiles with the same name (made by mistake) are the same child: link to the one with the most progress and
  // merge the other's in too. Nothing on the account is deleted.
  let autoLinking = null;
  function autoLink() {
    if (autoLinking) return autoLinking;
    autoLinking = (async () => {
      const C = cloud(); if (!C || !C.enabled || !C.enabled() || !C.session() || state.cloudId) return false;
      const kids = (await C.listChildren()).filter(k => !C.schoolAge(k)); // 3rd grade and up learn in school/, not here
      const taken = Object.values(store.profiles).filter(p => p !== state && p.cloudId).map(p => p.cloudId);
      const pick = M.pickCloudChild(kids, state, taken);
      if (!pick) return false;
      const home = state;
      [pick.child].concat(pick.also).forEach(k => {
        const r = k.progress && k.progress.id ? k.progress : null;
        if (!r) return;
        // This copy never saw a reset made on the account, so it can't undo one: keep its play and the account's.
        if (!home.resetAt && r.resetAt) home.resetAt = r.resetAt;
      });
      let merged = home;
      pick.also.forEach(k => {
        const r = k.progress && k.progress.id ? k.progress : null;
        if (r && (r.resetAt || 0) === (merged.resetAt || 0)) merged = M.merge(merged, Object.assign({}, r, { id: home.id }));
      });
      store.profiles[home.id] = merged; if (state === home) state = merged;
      await linkCloudChild(pick.child);
      applyTheme(); refreshStars();
      if (document.body.dataset.screen === 'home') goHome(true);
      return true;
    })().catch(() => false).finally(() => { autoLinking = null; });
    return autoLinking;
  }
  async function pullCloud() {
    if (window.LGEdition) LGEdition.pullFromAccount(); // the family's edition follows the parent account
    const C = cloud(); if (!C || !C.enabled() || !C.session()) return;
    if (!state.cloudId) { await autoLink(); return; }
    try {
      const c = await C.getChild(state.cloudId);
      // Deleted on the parent website: keep playing on this tablet, just stop syncing to a profile that is gone.
      if (c === null) { delete state.cloudId; save(); publishActiveChild(); return; }
      // Reset on the parent website (or on another tablet): start this copy over too, once.
      const resetAt = +((c && c.settings) || {}).progress_reset_at || 0;
      if (resetAt > (state.resetAt || 0)) {
        const fresh = freshCopy(state, resetAt);
        fresh.cloudSettings = c.settings || fresh.cloudSettings;
        store.profiles[state.id] = fresh; state = fresh; save();
        if (document.body.dataset.screen === 'home') goHome(true);
        return;
      }
      if (c && c.progress && c.progress.id) {
        const merged = M.merge(state, Object.assign({}, c.progress, { id: state.id, cloudId: state.cloudId }));
        merged.cloudId = state.cloudId; merged.cloudSettings = c.settings || merged.cloudSettings;
        store.profiles[state.id] = merged; state = merged; save();
      }
      // Theme, prize plan and "handed over" marks a grown-up set on the parent website.
      if (c) {
        state.cloudSettings = c.settings || state.cloudSettings;
        const themeBefore = state.theme;
        if (M.applyAccountChoices(state, c)) {
          save(); publishActiveChild(); sync(true);
          if (state.theme !== themeBefore && document.body.dataset.screen === 'home') goHome(true);
        }
        if (document.body.dataset.screen === 'home' && $('#celebrate').hidden && M.nextCheer(state, state.cloudSettings)) showCheer();
      }
    } catch (e) { /* offline is fine */ }
  }
  // Pick up the parent website's changes when the app comes back to the front, and every couple of minutes on the
  // home screen. Never mid-game, so a theme never switches under a child's hands.
  const idle = () => !document.hidden && ['home', 'profiles'].includes(document.body.dataset.screen);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sync(true); else if (idle()) pullCloud(); });
  setInterval(() => { if (idle()) pullCloud(); }, 120000);

  // ---------- Grown-up gate ----------
  let gateNext = null; // dashboard tab to open after the grown-up check
  function openGate(next) {
    gateNext = next || null;
    const a = 4 + G.rand(5), b = 5 + G.rand(5), ans = a + b;
    $('#gateQ').textContent = a + ' + ' + b + ' = ?';
    const opts = shuffle([ans, ans + 1 + G.rand(3), ans - 1 - G.rand(3), ans + 5]);
    $('#gateOpts').innerHTML = '';
    opts.forEach(n => {
      const btn = document.createElement('button');
      btn.className = 'opt num'; btn.innerHTML = '<b>' + n + '</b>';
      btn.onclick = () => n === ans ? openParent(gateNext) : goHome(true);
      $('#gateOpts').appendChild(btn);
    });
    A.stop();
    show('gate');
  }
  // Grown-ups menu: on phones the links fold behind a Menu button (css: .pmenu).
  function setPMenu(open) { $('#parent').classList.toggle('menu-open', open); $('#pmenuBtn').setAttribute('aria-expanded', open ? 'true' : 'false'); }
  $('#pmenuBtn').onclick = () => setPMenu(!$('#parent').classList.contains('menu-open'));
  $('#pnav').addEventListener('click', e => { if (e.target.closest('a')) setPMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setPMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('#pnav, #pmenuBtn')) setPMenu(false); });
  function openParent(tab) {
    // On the web the links stay on this site; the store apps don't carry the parent website, so they keep the live address.
    if (!window.Capacitor) document.querySelectorAll('#parent [data-site]').forEach(a => { a.setAttribute('href', a.dataset.site); });
    setPMenu(false);
    show('parent');
    LGReport.render($('#parentBody'), state, { tab: tab || 'overview', app: API });
  }

  // ---------- Wire up ----------
  const API = {
    openJobs, startJob, setLook,
    // Test hook: show one job task on a given item (tests/jobs.mjs).
    showTask(taskId, item) {
      clearTimeout(timer);
      const t = J.TASKS[taskId];
      session = { kind: 'practice', skill: t.skill, i: 0, n: 0, c: 0, shown: {}, t: Date.now(), stars: state.stars, results: {} };
      show('play'); setRoad();
      const st = M.skillState(state, t.skill);
      q = J.make(taskId, item, state, st.level); q.tries = 0; q.locked = false; window.Q = q; render();
    },
    openShop, tapDrum, startPractice, openTrophies, openVoices, openProud, openWash, scrub: el => scrub(el), openStories, openStory, get story() { return story; },
    get state() { return state; }, get store() { return store; }, save, applyTheme, goHome, refreshStars,
    addProfile, removeProfile, switchProfile, updateProfile, openParent, startCheckup, linkCloudChild, autoLink, playAccountChild, pullCloud, sync,
    renameProfile(id, name) {
      const p = store.profiles[id]; if (!p) return;
      p.name = name; p.metaAt = Date.now(); M.touch(p); M.saveStore(store);
      if (p === state) { applyTheme(); publishActiveChild(); sync(true); }
    },
    // Starts a child over. A linked child is reset on the parent account too, so other devices don't bring the old progress back.
    async resetProfile(id) {
      id = id || state.id;
      const fresh = freshCopy(store.profiles[id], Date.now());
      store.profiles[id] = fresh; if (id === state.id) state = fresh;
      M.saveStore(store);
      const C = cloud();
      if (fresh.cloudId && C && C.enabled && C.enabled() && C.session()) {
        const at = await C.resetChildProgress(fresh.cloudId);
        fresh.resetAt = at; fresh.cloudSettings = Object.assign({}, fresh.cloudSettings, { progress_reset_at: at }); M.saveStore(store);
      }
      if (id === state.id) { applyTheme(); refreshStars(); sync(true); }
    }
  };
  // A fresh profile that keeps who the child is (id, name, theme, link to the parent account) and when it was reset.
  function freshCopy(old, at) {
    const fresh = M.freshProfile(old.name, old.theme);
    fresh.id = old.id; fresh.created = old.created || fresh.created; fresh.settings = Object.assign({}, fresh.settings, old.settings);
    if (old.cloudId) fresh.cloudId = old.cloudId;
    fresh.cloudSettings = old.cloudSettings; fresh.resetAt = at;
    return fresh;
  }
  window.LGApp = API;
  // Test and debug hooks.
  Object.defineProperty(window, 'state', { get: () => state });
  window.LGSession = () => session;
  window.__jobCtxRight = el => jobCtx.right(el);

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go]');
    if (!t) return;
    const go = t.dataset.go;
    if (go === 'home') goHome(true);
    else if (go === 'drive') startDrive();
    else if (go === 'race') startRace();
    else if (go === 'quest') openQuest();
    else if (go === 'garage') openGarage();
    else if (go === 'trophies') openTrophies();
    else if (go === 'voices') openVoices();
    else if (go === 'shop') openShop();
    else if (go === 'wash') openWash();
    else if (go === 'jobs') openJobs();
    else if (go === 'stories') openStories();
    else if (go === 'gate') openGate();
    else if (go.startsWith('gate:')) openGate(go.slice(5));
    else if (go === 'profiles') openProfiles();
    else if (go.startsWith('strand:')) openStrand(go.slice(7));
    else if (go === 'replay') replay();
    else if (go === 'sound') { if (q && q.sound) q.sound(); }
  });

  applyCloudChild(); applyTheme(); refreshStars();
  goHome(true);
  pullCloud();
  // Signing in (here, or on the parent website in this browser) restores this child's saved progress right away.
  if (cloud() && cloud().onChange) { let was = !!(cloud().session && cloud().session()); cloud().onChange(() => { const now = !!cloud().session(); if (now && !was) autoLink(); was = now; }); }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
  const startAt = { '#drive': startDrive, '#words': () => startPractice('words.sight'), '#count': () => startPractice('numbers.count'),
    '#letters': () => startPractice('letters.sounds'),
    '#feelings': () => startPractice('feelings.faces'), '#wonder': () => startPractice('wonder.float'), '#beat': () => startPractice('music.beat'),
    '#sounds': () => startPractice('music.sounds'), '#puzzle': () => startPractice('shapes.puzzle'), '#motion': () => startPractice('wonder.motion'), '#test': startRace, '#wash': openWash, '#stories': openStories, '#race': startRace, '#quest': openQuest, '#grownups': () => openGate('children'), '#trophies': openTrophies, '#voices': openVoices };
  if (startAt[location.hash]) startAt[location.hash]();
})();
