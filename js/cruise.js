// Cruise Town: free driving in a small 3D town modelled on the places of the first street-racing films
// (docs/CRUISE-TOWN.md). The child drives any car they own, anywhere, and the crew asks for help on the way:
// park on the right letter, bring the right number of parts, build a word along the street, then open the race.
// This file: the town map, driving, missions, HUD. js/cruise3d.js only draws. Opened from the Quest Race screen.
// Rules kept from the app: no clock, no fail, no crash damage; stars only for first-try right answers; exploring pays none.
(function () {
  const M = window.LGModel, G = window.LGGames;
  const $ = s => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- The town (metres; x = east, z = south; heading 0 = north) ----------
  // Sizes come from Joe's Roblox research briefs (house 10 x 15 x 10.4 m, parts store 40.7 x 30.4 m, cafe 11.8 x 22.5 m).
  const ROADS = { v: [-110, 0, 110], h: [-110, 0, 110], half: 6, desertEnd: -185 };
  const PLACES = {
    cafe:   { name: 'Corner Café', icon: '🥪', pad: [44, 19], stop: [44, 12], via: [[44, 0]], look: [18, 24] },
    edge:   { name: "The Racer's Edge", icon: '🔧', pad: [55, -25], stop: [55, -20], via: [[55, 0]], look: [55, -40] },
    house:  { name: 'Crew House', icon: '🏠', pad: [-62, 43], stop: [-62, 41], via: [[-62, 0]], look: [-50, 52] },
    race:   { name: 'Night Strip', icon: '🏁', pad: [-50, -110], stop: [-50, -110], via: [[-50, -110]], look: [-70, -110] },
    desert: { name: 'Desert Strip', icon: '🏜️', pad: [0, -188], stop: [0, -188], via: [], look: [0, -230] }
  };
  // Where a car may be: town, the crossing road, the desert strip.
  const AREAS = [[-121, -121, 121, 121], [-6, -170, 6, -115], [-62, -262, 62, -164]];
  // Solid things [x0, z0, x1, z1]: buildings, walls, fences.
  const SOLID = [
    [34.6, -60.4, 75.4, -30], [79, -60, 101, -31], [10, -60, 30, -31],                                  // parts store and neighbours
    [10, -101, 42, -72], [47, -101, 78, -72], [83, -101, 101, -72],                                     // warehouses, north-east
    [-101, -101, -72, -74], [-68, -101, -34, -74], [-30, -101, -10, -74],                              // warehouses, north-west
    [-100, -40, -76, -14], [-70, -40, -46, -14], [-40, -40, -12, -14],                                  // apartments and shops across from the house
    [-56, 21.6, -46, 37], [-56.4, 10, -39, 10.8], [-58.3, 10, -57.7, 37],                               // crew house, front wall, side wall
    [-67.6, 50, -66.2, 60.4], [-58.6, 50, -57.2, 60.4], [-67.6, 59, -57.2, 60.4],                       // garage: two sides and a back, open front
    [-52.4, 46.6, -42.4, 51.6], [-38.4, 10, -37.6, 62], [-70, 61.6, -37.6, 62.2],                       // barbecue table, fences
    [-90, 14, -70, 36], [-70.4, 10, -69.8, 62], [-34, 14, -12, 40],                                     // house next door, apartment block
    [12, 13.4, 24, 36.4], [70, 14, 96, 36], [30, 35, 62, 35.6],                                         // cafe, neighbour, car park wall
    [-100, 74, -78, 98], [-72, 74, -50, 98], [-44, 74, -16, 98], [14, 74, 38, 98], [44, 74, 66, 98], [72, 74, 98, 98], [14, 44, 40, 66], [52, 44, 92, 66],
    [-62, -262, -34, -250], [34, -262, 62, -250]                                                        // desert hangars
  ];
  const RAMPS = [{ x: -24, z: -206, w: 7, l: 9, h: 1.7 }, { x: 24, z: -206, w: 7, l: 9, h: 1.7 }];      // drive north up them
  const CONES = []; for (let i = 0; i < 9; i++) CONES.push([-4 + (i % 3) * 4, -205 - Math.floor(i / 3) * 4]);
  for (let i = 0; i < 6; i++) CONES.push([44, -180 - i * 9]);
  // Gold lug nuts hidden around town: something to find on every visit. No stars, just the set.
  const NUTS = [[-95, 0], [95, -66], [22, 40.5], [-105, 105], [105, 105], [-8, 68], [68, 40], [-72, -7.6], [45, -66], [0, -250]];
  const RAIL_Z = -141, CAR_R = 1.05;

  const inRect = (x, z, r, p = 0) => x > r[0] - p && x < r[2] + p && z > r[1] - p && z < r[3] + p;
  function groundAt(x, z) {
    for (const r of RAMPS) if (Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.l / 2) return r.h * (r.z + r.l / 2 - z) / r.l;
    return 0;
  }

  // ---------- Route on the street grid (for the arrows on the road) ----------
  const onLine = (a, b) => (a[0] === b[0] && (ROADS.v.includes(a[0]))) || (a[1] === b[1] && ROADS.h.includes(a[1]));
  function nearestRoad(x, z) {
    if (z < -115) return [0, clamp(z, ROADS.desertEnd, -110)];
    let best = null, bd = 1e9;
    ROADS.v.forEach(v => { const p = [v, clamp(z, -110, 110)], d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = p; } });
    ROADS.h.forEach(h => { const p = [clamp(x, -110, 110), h], d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  function route(x, z, id) {
    const pl = PLACES[id], out = pl.via.slice();
    // Start from inside a lot: leave by its own driveway first.
    let from = [x, z], pre = [];
    for (const k in PLACES) { const v = PLACES[k].via[0]; if (k !== 'race' && v && Math.abs(x - v[0]) < 14 && Math.abs(z) > 7 && Math.abs(z) < 50 && Math.sign(z) === Math.sign(PLACES[k].stop[1] || 1)) {
      if (k === id) return [[x, z], pl.stop.slice()];
      pre = [[x, z], [v[0], z]]; from = [v[0], 0]; break; } }
    const a = pre.length ? from : nearestRoad(x, z), b = out.length ? out[0] : [0, ROADS.desertEnd];
    const nodes = [a, b, ...ROADS.v.flatMap(v => ROADS.h.map(h => [v, h]))], D = nodes.map(() => 1e9), prev = [], done = [];
    D[0] = 0;
    for (;;) {
      let u = -1; nodes.forEach((_, i) => { if (!done[i] && D[i] < 1e9 && (u < 0 || D[i] < D[u])) u = i; });
      if (u < 0 || u === 1) break; done[u] = true;
      nodes.forEach((n, i) => { if (i === u || done[i] || !onLine(nodes[u], n)) return; const d = D[u] + Math.hypot(n[0] - nodes[u][0], n[1] - nodes[u][1]) + 0.01; if (d < D[i]) { D[i] = d; prev[i] = u; } });
    }
    const path = []; for (let i = 1; i !== undefined; i = prev[i]) { path.unshift(nodes[i]); if (i === 0) break; }
    const full = [...(pre.length ? pre : [[x, z]]), ...path, pl.stop.slice()];
    return full.filter((p, i) => !i || Math.hypot(p[0] - full[i - 1][0], p[1] - full[i - 1][1]) > 0.5);
  }

  // ---------- Missions ----------
  const STORY = ['cafe', 'edge', 'house', 'race'];
  const TIME = { cafe: 0, edge: 0, house: 1, race: 2 };   // day, golden hour, night
  const INTRO = {
    cafe: 'The crew is hungry! Follow the arrows to the Corner Café.',
    edge: "Next stop, The Racer's Edge. They need help with parts.",
    house: 'Time for the barbecue! Drive to the Crew House and go down the driveway.',
    race: 'It is night time. The race is ready! Follow the arrows to the Night Strip.'
  };
  const ready = (state, ids) => ids.filter(id => LG_SKILL[id] && M.isReady(state, id));
  // Least-mastered ready skill first, so the town practises what the child is working on.
  const pickSkill = (state, ids) => ready(state, ids).sort((a, b) => M.skillMastery(state, a) - M.skillMastery(state, b))[0] || ids[0];

  function parkTask(state) {
    const skill = pickSkill(state, ['letters.names', 'letters.lowercase', 'letters.sounds', 'numbers.numerals', 'words.sight']);
    return { kind: 'park', skill, left: 2, recent: [] };
  }
  function parkRound(state, t) {
    const item = M.pickItem(state, t.skill, t.recent); t.recent.push(item);
    const q = G.make(t.skill, item, state, M.skillState(state, t.skill).level), right = q.options.find(o => o.key === q.answer);
    const text = h => { const d = document.createElement('div'); d.innerHTML = h; const b = d.querySelector('b,.word'); return (b || d).textContent.trim(); };
    t.item = item; t.q = q; t.tries = 0; t.armed = false; t.show = false;
    t.bays = G.shuffle([right, ...G.pickN(q.options.filter(o => o.key !== q.answer), 2)]).map((o, i) => ({ key: o.key, text: text(o.html), x: 35 + i * 9, z: 21, on: true }));
    t.say = q.say + ' Park on it!';
  }
  // Parts run: count out, fill the box to ten, or add two orders. Bottles to 10 so the lot never becomes a chore.
  function partsTask(state) {
    const ids = ready(state, ['numbers.count', 'numbers.add', 'numbers.make10']).filter(id => id !== 'numbers.count' || M.skillState(state, id).level <= 2);
    const skill = ids.sort((a, b) => M.skillMastery(state, a) - M.skillMastery(state, b))[0] || 'numbers.count';
    let item = M.pickItem(state, skill, []); if (skill === 'numbers.count' && +item > 10) item = '10';
    const n = skill === 'numbers.make10' ? 10 - +item : skill === 'numbers.add' ? item.split('+').reduce((a, b) => a + +b, 0) : +item;
    const [a, b] = item.split('+');
    const say = skill === 'numbers.make10' ? 'The box holds ten bottles. It has ' + item + '. How many more fill it? Drive over them, then park on the green mat.'
      : skill === 'numbers.add' ? 'The red car needs ' + a + ' and the blue car needs ' + b + '. Get enough bottles for both, then park on the green mat.'
      : 'Please get ' + n + (n === 1 ? ' blue bottle' : ' blue bottles') + '. Drive over them, then park on the green mat.';
    const spots = []; for (const x of [32, 38, 44, 66, 72, 78]) for (const z of [-24, -17]) spots.push([x, z]); spots.push([49, -13], [61, -13]);
    return { kind: 'parts', skill, item, n, say, got: 0, tries: 0, armed: false, bottles: G.shuffle(spots).slice(0, Math.min(14, n + 3)).map(p => ({ x: p[0], z: p[1], on: true })),
      card: skill === 'numbers.make10' ? item + ' + ? = 10' : skill === 'numbers.add' ? a + ' + ' + b : String(n) };
  }
  // Barbecue sign: the word's letters are along the street in front of the house, with two that do not belong.
  function wordTask(state) {
    if (!M.isReady(state, 'words.spell')) return null;
    const word = M.pickItem(state, 'words.spell', []), L = word.split('');
    const extra = G.pickN('abdefghilmnoprstu'.split('').filter(c => !L.includes(c)), 2);
    const xs = [-88, -74, -50, -36, -22], all = G.shuffle([...L, ...extra]);
    return { kind: 'word', skill: 'words.spell', item: word, letters: L, i: 0, first: true, miss: 0,
      say: 'Spell ' + word + ' for the barbecue sign! Drive into the letters in order. What sound does ' + word + ' start with?',
      tokens: all.map((c, i) => ({ c, x: xs[i], z: i % 2 ? 2.6 : -2.6, on: true })) };
  }

  // ---------- Game ----------
  let host = null, el = {}, game = null, raf = 0, lastT = 0, run = 0, mod = null;
  const ME = (document.currentScript && document.currentScript.src) || location.href;
  const saved = state => (state.cruise = Object.assign({ trips: 0, jobs: 0, found: [] }, state.cruise));

  async function start(h, car) {
    const mine = ++run; host = h;
    el = { root: $('#cRace'), gl: $('#cGL'), fx: $('#cFx'), card: $('#cCard'), chips: $('#cChips'), map: $('#cMap'), pop: $('#cPop'), tip: $('#cTip'), load: $('#cLoad'), bag: $('#cBag'), horn: $('#cHorn'), boost: $('#cBoost') };
    const state = host.state(); saved(state);
    $('#rPick').hidden = true; el.root.hidden = false; el.load.hidden = false; el.load.classList.remove('bad');
    el.load.querySelector('b').textContent = 'Driving into town…';
    let r3;
    try {
      mod = mod || await import(new URL('cruise3d.js', ME).href);
      r3 = await mod.create({ canvas: el.gl, base: new URL('../', ME).href, car: LGRacer.carId(car.spec), layout, found: state.cruise.found });
    } catch (e) {
      console.warn('Cruise Town unavailable', e);
      if (mine === run) { stop(); $('#rPick').hidden = false; host.speak('The town could not open. Let us race!'); }
      return;
    }
    if (mine !== run) { r3.dispose(); return; }
    game = { r3, car, x: 8, z: 3, y: 0, vy: 0, h: -Math.PI / 2, v: 0, steer: 0, gas: 0, in: { hold: false, sx: 0, rev: false, keys: {} }, t: 0, boost: 0, stage: 0, task: null, near: null,
      dest: null, path: [], pathT: 0, time: 0, hits: 0, stars: 0, done: [], cones: CONES.map(c => ({ x: c[0], z: c[1], hit: 0 })), train: { x: -260, wait: 14, closed: false },
      nuts: NUTS.map((n, i) => ({ x: n[0], z: n[1], on: !state.cruise.found.includes(i) })), fx: [], sayQ: [], party: 0, doors: 0, stuck: 0, hold: 0, pops: 0 };
    game.x = 20; game.z = 3;                                  // on the main street, heading for the crossroads
    el.load.hidden = true; resize(); bind();
    host.metric('play:cruise'); LGRacer.sound(true);
    chips(); card(); setStage(0, true);
    if (!state.settings.cruiseTipSeen) { el.tip.hidden = false; setTimeout(() => { el.tip.hidden = true; }, 5200); }
    lastT = performance.now(); raf = requestAnimationFrame(loop);
  }
  function stop() {
    run++; cancelAnimationFrame(raf);
    if (game) { LGRacer.sound(false); try { game.r3.dispose(); } catch (e) { /* context already gone */ } }
    game = null; const r = $('#cRace'); if (r) r.hidden = true;
  }

  function setStage(i, first) {
    const g = game, id = STORY[i % STORY.length];
    g.stage = i % STORY.length; g.time = TIME[id]; go(id);
    say((first ? 'Welcome to Cruise Town! ' : '') + INTRO[id]);
  }
  function go(id, tapped) {
    const g = game; g.dest = id; g.pathT = 0;
    if (tapped) { host.sfx('tap'); host.speak(PLACES[id].name + '. Follow the arrows!'); }
    chips(); if (!g.task) card();
  }
  const say = t => host.speak(t);

  function openTask(id) {
    const g = game, state = host.state();
    let t = id === 'cafe' ? parkTask(state) : id === 'edge' ? partsTask(state) : id === 'house' ? wordTask(state) : null;
    if (id === 'house' && !t) { finishTask('house'); return; }   // letter sounds not there yet: straight to the barbecue
    if (!t) return;
    t.place = id; if (t.tokens) { g.v *= 0.3; t.tokens.forEach(k => { k.off = Math.hypot(g.x - k.x, g.z - k.z) < 9; }); }   // never spring a letter on a moving car
    if (t.kind === 'park') parkRound(state, t);
    g.task = t; g.r3.setTask(t); card(); say(t.say);
  }
  function award(t, ok) {
    const g = game, r = host.record(t.skill, t.item, ok);
    if (ok && r.stars) { g.stars += r.stars; pop('+' + r.stars + ' ⭐'); }
  }
  function finishTask(id) {
    const g = game, c = saved(host.state());
    g.task = null; g.r3.setTask(null); g.done.push(id); c.jobs++;
    host.sfx('fanfare'); g.boost = 0; g.party = 6; g.v *= 0.4;
    if (id === 'cafe') { say('Sandwiches are ready! Thank you, driver.'); }
    if (id === 'edge') { say('That is just right. The bottles are in your car!'); }
    if (id === 'house') { g.doors = 1; say('The sign is up! Look, the garage is opening. Let us eat together!'); }
    host.saved(); card();
    const s = g.stage; g.nextT = id === 'house' ? 9 : 5; g.nextS = s + 1;
  }
  function pop(t) { el.pop.textContent = t; el.pop.hidden = false; el.pop.classList.remove('go'); void el.pop.offsetWidth; el.pop.classList.add('go'); if (game) game.pops++; }

  // Task rules. Each answer is recorded once, on the first try, like everywhere else in the app.
  function runTask(dt) {
    const g = game, t = g.task, still = Math.abs(g.v) < 2.2;
    if (t.kind === 'park') {
      const b = t.bays.find(b => b.on && Math.abs(g.x - b.x) < 2.6 && Math.abs(g.z - b.z) < 4.2);
      if (!b) { t.hold = 0; t.armed = true; return; }   // leave the last spot before the next answer counts
      if (!t.armed || !still || (t.hold = (t.hold || 0) + dt) < 0.45) return;
      t.hold = 0; const ok = b.key === t.q.answer, first = !t.tries++;
      if (first) award(t, ok);
      if (ok) {
        host.sfx('right'); host.vibrate(25); g.r3.burst(b.x, b.z, true);
        if (--t.left <= 0) { say(t.q.praise); finishTask('cafe'); } else { parkRound(host.state(), t); g.r3.setTask(t); card(); say('Yes! One more. ' + t.say); }
      } else { host.sfx('wrong'); b.on = false; t.show = t.tries >= 2; g.r3.setTask(t); say('That is ' + b.text + '. ' + t.q.hint + ' Try another spot!'); }
    } else if (t.kind === 'parts') {
      t.bottles.forEach(b => { if (b.on && Math.hypot(g.x - b.x, g.z - b.z) < 2.3) {
        b.on = false; t.got++; host.tone(420 + t.got * 45, 0, 0.12, 'triangle', 0.08); host.speak(String(t.got)); g.r3.burst(b.x, b.z, true); card(); } });
      const p = PLACES.edge.pad, on = Math.abs(g.x - p[0]) < 3.4 && Math.abs(g.z - p[1]) < 3.6;
      if (!on) { t.hold = 0; t.armed = true; return; }
      if (!still || !t.armed || !t.got || (t.hold = (t.hold || 0) + dt) < 0.45) return;
      t.hold = 0; t.armed = false; const ok = t.got === t.n, first = !t.tries++;
      if (first) award(t, ok);
      if (ok) { host.sfx('right'); g.r3.burst(p[0], p[1], true); say(t.n + '! That is exactly enough.'); finishTask('edge'); return; }
      host.sfx('wrong');
      if (t.got < t.n) say('You have ' + t.got + '. We need ' + t.n + '. Get ' + (t.n - t.got) + ' more.');
      else { let back = t.got - t.n; say('You have ' + t.got + '. That is ' + back + ' too many. I put ' + back + ' back. Now count them: ' + Array.from({ length: t.n }, (_, i) => i + 1).join(', ') + '. Park on the mat again!');
        t.bottles.forEach(b => { if (!b.on && back > 0 && Math.hypot(g.x - b.x, g.z - b.z) > 5) { b.on = true; back--; t.got--; } }); }
      card();
    } else {
      t.tokens.forEach(k => {
        const d = Math.hypot(g.x - k.x, g.z - k.z);
        if (!k.on || (k.off && d > 5 && (k.off = false))) return;
        if (k.off || d > 2.5) return;
        if (k.c === t.letters[t.i]) {
          k.on = false; t.i++; t.miss = 0; host.sfx('pop'); host.tone(520 + t.i * 90, 0, 0.16, 'triangle', 0.08); g.r3.burst(k.x, k.z, true);
          if (t.i === t.letters.length) { host.sfx('right'); award(t, t.first); t.built = true; say(t.letters.join(', ') + '. ' + t.item + '! ' + (t.first ? 'You spelled it!' : 'You kept trying!') + ' Now go down the driveway.'); go('house'); }
          else say(k.c.toUpperCase() + '! ' + (t.i === t.letters.length - 1 ? 'What sound does ' + t.item + ' end with?' : 'What sound is in the middle of ' + t.item + '?'));
        } else {
          k.off = true; t.first = false; t.miss++; host.sfx('wrong'); g.v *= 0.5;
          say('That is ' + k.c.toUpperCase() + '. Say it slowly: ' + t.item + '. Which letter comes next?');
        }
        card();
      });
      if (t.built && Math.hypot(g.x - PLACES.house.pad[0], g.z - PLACES.house.pad[1]) < 6) finishTask('house');
    }
  }

  // ---------- Driving ----------
  // Hold anywhere = go; the finger's side of the screen steers; let go = stop; hold at the very bottom = back up.
  function drive(dt) {
    const g = game, i = g.in, k = i.keys;
    const kx = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), gas = i.hold ? (i.rev ? -1 : 1) : k.ArrowUp ? 1 : k.ArrowDown ? -1 : 0;
    let s = i.hold ? i.sx : kx;
    if (Math.abs(s) < 0.12) s = 0; else s = Math.sign(s) * Math.pow((Math.abs(s) - 0.12) / 0.88, 1.25);
    g.steer += (s - g.steer) * Math.min(1, dt * 7);
    const top = (g.boost > 0 ? 25 : 15) * (1 - 0.45 * Math.abs(g.steer)), want = gas > 0 ? top : gas < 0 ? -5 : 0;
    if (g.boost > 0) g.boost -= dt;
    if (g.y <= groundAt(g.x, g.z) + 0.02) g.v += clamp(want - g.v, -(gas ? 16 : 13) * dt, (g.boost > 0 ? 16 : 8.5) * dt);
    if (g.party > 4 && gas <= 0) g.v *= 1 - Math.min(1, dt * 3);
    g.h = wrap(g.h + g.steer * 1.75 * Math.min(1, Math.abs(g.v) / 5) * Math.sign(g.v || 1) * dt);
    // On a street with the wheel straight, the car lines itself up: small hands do not need to hold a perfect line.
    if (!s && g.v > 3 && onStreet(g.x, g.z)) { const q = Math.round(g.h / (Math.PI / 2)) * Math.PI / 2, d = wrap(q - g.h); if (Math.abs(d) < 0.5) g.h += d * Math.min(1, dt * 2.2); }
    const ox = g.x, oz = g.z;
    g.x += Math.sin(g.h) * g.v * dt; g.z -= Math.cos(g.h) * g.v * dt;
    const hit = collide(g);
    const moved = Math.hypot(g.x - ox, g.z - oz);
    if (hit) { if (Math.abs(g.v) > 6) { host.tone(90, 0, 0.12, 'square', 0.06); host.vibrate(20); g.r3.shake(0.25); } g.v = Math.sign(g.v) * Math.min(Math.abs(g.v), moved / Math.max(dt, 1e-3) + 1.5); }
    // Nose against a wall with the gas on: back out and turn a little, so nobody gets stuck.
    g.stuck = hit && gas > 0 && moved < 0.03 ? g.stuck + dt : Math.max(0, g.stuck - dt * 2);
    if (g.stuck > 0.7) { g.stuck = 0; g.unstick = 0.9; }
    if (g.unstick > 0) { g.unstick -= dt; g.v = -5; g.h = wrap(g.h + 0.9 * dt * (g.steer < 0 ? -1 : 1)); }
    // Ramps: follow the slope, then fly.
    const gy = groundAt(g.x, g.z);
    if (g.y > gy + 0.02) { g.vy -= 14 * dt; g.y += g.vy * dt; if (g.y <= gy) { g.y = gy; g.vy = 0; if (g.air > 0.35) { g.r3.shake(0.4); host.sfx('pop'); pop('Big jump!'); } g.air = 0; } else g.air = (g.air || 0) + dt; }
    else { if (gy < g.y - 0.4) { g.vy = Math.max(2.4, Math.abs(g.v) * 0.24); g.y += 0.03; g.air = 0; } else { g.y = gy; } }
    LGRacer.tune(Math.abs(g.v) * 330 + (g.boost > 0 ? 1800 : 0));
  }
  const onStreet = (x, z) => ROADS.v.some(v => Math.abs(x - v) < 6 && (z > -116 || v === 0)) || ROADS.h.some(h => Math.abs(z - h) < 6);
  // The car is two circles (front and back axle) pushed out of solid boxes.
  function collide(g) {
    let hit = false;
    for (const o of [1.25, -1.25]) {
      const fx = Math.sin(g.h) * o, fz = -Math.cos(g.h) * o;
      let x = g.x + fx, z = g.z + fz;
      const boxes = g.train.closed ? SOLID.concat([[-7, RAIL_Z - 8.6, 7, RAIL_Z - 7.6], [-7, RAIL_Z + 7.6, 7, RAIL_Z + 8.6]]) : SOLID;
      for (const b of boxes) {
        const cx = clamp(x, b[0], b[2]), cz = clamp(z, b[1], b[3]), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        if (d >= CAR_R) continue;
        hit = true;
        if (d > 1e-4) { x = cx + dx / d * CAR_R; z = cz + dz / d * CAR_R; }
        else { const e = [[x - b[0], 0], [b[2] - x, 1], [z - b[1], 2], [b[3] - z, 3]].sort((p, q) => p[0] - q[0])[0][1];
          if (e === 0) x = b[0] - CAR_R; else if (e === 1) x = b[2] + CAR_R; else if (e === 2) z = b[1] - CAR_R; else z = b[3] + CAR_R; }
      }
      if (!AREAS.some(a => inRect(x, z, a))) {
        hit = true; let best = null, bd = 1e9;
        AREAS.forEach(a => { const p = [clamp(x, a[0], a[2]), clamp(z, a[1], a[3])], d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = p; } });
        [x, z] = best;
      }
      g.x = x - fx; g.z = z - fz;
    }
    return hit;
  }

  // The train: gates close, everyone waits, it rolls by. It never starts across while a car is on the track.
  function train(dt) {
    const g = game, t = g.train, onTrack = Math.abs(g.z - RAIL_Z) < 8.7 && Math.abs(g.x) < 9;
    if (t.wait > 0) { t.wait -= dt; t.x = -260; return; }
    if (!t.closed && t.x > -150) { if (onTrack) return; t.closed = true; if (Math.hypot(g.x, g.z - RAIL_Z) < 45) { say('Train coming! Stop, look and listen.'); } }
    t.x += 24 * dt;
    if (t.closed && Math.hypot(g.x, g.z - RAIL_Z) < 60 && (t.bell = (t.bell || 0) - dt) <= 0) { t.bell = 0.6; host.tone(880, 0, 0.09, 'square', 0.03); }
    if (t.x > 100) t.closed = false;
    if (t.x > 330) { t.wait = 24; t.x = -260; }
  }

  function update(dt) {
    const g = game; g.t += dt;
    // While the camera shows the barbecue, the car is turned round to face the street: no backing out needed.
    const show = g.doors && g.nextT > 0.6;
    if (show) { g.in.hold = false; g.v = 0; g.steer = 0; if (g.nextT < 8 && !g.turned) { g.turned = true; g.x = -62; g.z = 31; g.h = 0; } } else drive(dt);
    train(dt);
    if (g.party > 0) g.party -= dt;
    g.cones.forEach(c => { if (!c.hit && Math.hypot(g.x - c.x, g.z - c.z) < 1.5 && g.y < 0.6) { c.hit = g.t; c.dx = Math.sin(g.h) * g.v; c.dz = -Math.cos(g.h) * g.v; host.tone(200, 0, 0.07, 'square', 0.05); } else if (c.hit && g.t - c.hit > 7) c.hit = 0; });
    g.nuts.forEach((n, i) => { if (!n.on || Math.hypot(g.x - n.x, g.z - n.z) > 2.4) return;
      n.on = false; const c = saved(host.state()); if (!c.found.includes(i)) c.found.push(i); host.saved(); host.sfx('right'); g.r3.burst(n.x, n.z, true);
      pop('🔩 ' + c.found.length + ' of ' + NUTS.length); say(c.found.length === NUTS.length ? 'You found every gold lug nut in town!' : 'You found a gold lug nut! That is ' + c.found.length + '.'); });
    // Arriving somewhere.
    let near = null; for (const k in PLACES) { const p = PLACES[k]; if (Math.hypot(g.x - p.stop[0], g.z - p.stop[1]) < (k === 'house' ? 8 : k === 'desert' ? 14 : 11)) near = k; }
    const street = g.stage === 2 && !g.task && !g.nextT && Math.hypot(g.x + 62, g.z) < 34;   // the word starts on the street in front of the house
    if (near !== g.near) { g.near = near; if (near === 'desert') say('The Desert Strip! Hit the ramps and knock down the cones.'); chips(); }
    if (g.task) runTask(dt);
    else if (!g.nextT && STORY[g.stage] !== 'race' && (near === STORY[g.stage] || street)) openTask(STORY[g.stage]);
    else if (!g.nextT && STORY[g.stage] === 'race' && Math.hypot(g.x + 50, g.z + 110) < 5.5) return race();
    if (g.nextT > 0 && (g.nextT -= dt) <= 0) { g.nextT = 0; setStage(g.nextS); }
    if ((g.pathT -= dt) <= 0) { g.pathT = 0.5; g.path = g.dest ? (Math.hypot(g.x - PLACES[g.dest].stop[0], g.z - PLACES[g.dest].stop[1]) < 7 ? [] : route(g.x, g.z, g.dest)) : []; }
  }
  // The night strip hands over to Quest Race with the same car.
  function race() {
    const c = saved(host.state()); c.trips++; c.last = M.dayKey(); host.metric('finish:cruise'); host.saved();
    const car = game.car, h = host; stop(); LGRacer.raceNow(h, car);
  }

  // ---------- HUD ----------
  function chips() {
    const g = game; if (!g) return;
    el.chips.innerHTML = Object.keys(PLACES).map(k => '<button data-p="' + k + '" class="' + (g.dest === k ? 'on' : '') + (g.done.includes(k) ? ' done' : '') + '" aria-label="' + esc(PLACES[k].name) + '">' + PLACES[k].icon + '</button>').join('');
    [...el.chips.children].forEach(b => { b.onclick = e => { e.stopPropagation(); go(b.dataset.p, true); }; });
  }
  function card() {
    const g = game, t = g.task; let h;
    el.root.classList.toggle('busy', !!t);   // while a job is on, the place buttons step aside
    if (!t) h = '<span class="rc-say">' + PLACES[g.dest || 'cafe'].icon + ' ' + esc(PLACES[g.dest || 'cafe'].name) + '</span>';
    else if (t.kind === 'park') h = '<span class="rc-vis">' + (t.q.visual || '') + '</span><span class="rc-say">' + esc(t.q.prompt.replace('…', '')) + '</span>';
    else if (t.kind === 'parts') h = '<span class="cbottle"></span><b class="cnum">' + esc(t.card) + '</b><span class="cgot">' + t.got + '</span>';
    else h = '<span class="rc-pic">' + (G.PIC[t.item] || '✏️') + '</span><span class="rc-word">' + t.letters.map((c, i) => '<i class="' + (i < t.i ? 'got' : i === t.i ? 'now' : '') + '">' + (i < t.i ? c : '') + '</i>').join('') + '</span>';
    el.card.innerHTML = h + '<span class="rc-ear" aria-hidden="true">🔊</span>';
  }
  function drawMap() {
    const g = game, c = el.map, x = c.getContext('2d'), W = c.width, k = W / 260, px = v => (v + 130) * k, up = g.z < -122, pz = v => (v + (up ? 270 : 130)) * k;
    x.clearRect(0, 0, W, W); x.fillStyle = up ? '#c9a56b' : '#4d6b3c'; x.fillRect(0, 0, W, W);
    x.strokeStyle = '#5a5d66'; x.lineWidth = 13 * k;
    ROADS.v.forEach(v => { x.beginPath(); x.moveTo(px(v), pz(v ? -110 : -190)); x.lineTo(px(v), pz(110)); x.stroke(); });
    ROADS.h.forEach(h => { x.beginPath(); x.moveTo(px(-110), pz(h)); x.lineTo(px(110), pz(h)); x.stroke(); });
    x.strokeStyle = '#ffd400'; x.lineWidth = 5 * k; if (g.path.length > 1) { x.beginPath(); g.path.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](px(p[0]), pz(p[1]))); x.stroke(); }
    x.font = 26 * k + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const id in PLACES) { const p = PLACES[id].stop; x.fillText(PLACES[id].icon, px(p[0]), pz(clamp(p[1], up ? -262 : -118, 122))); }
    x.save(); x.translate(px(g.x), pz(g.z)); x.rotate(g.h); x.fillStyle = '#fff'; x.strokeStyle = '#d81b2a'; x.lineWidth = 3 * k; x.beginPath(); x.moveTo(0, -13 * k); x.lineTo(9 * k, 10 * k); x.lineTo(-9 * k, 10 * k); x.closePath(); x.fill(); x.stroke(); x.restore();
  }

  let bound = false, mapT = 0;
  function bind() {
    if (bound) return; bound = true;
    const c = el.fx;
    const at = e => { const g = game; if (!g) return; const r = c.getBoundingClientRect(); g.in.sx = clamp(((e.clientX - r.left) / r.width * 2 - 1) * 1.25, -1, 1); g.in.rev = (e.clientY - r.top) / r.height > 0.93; };
    c.addEventListener('pointerdown', e => { if (!game) return; c.setPointerCapture && c.setPointerCapture(e.pointerId); game.in.hold = true; game.in.id = e.pointerId; at(e); el.tip.hidden = true; host.state().settings.cruiseTipSeen = 1; });
    c.addEventListener('pointermove', e => { if (game && game.in.hold && e.pointerId === game.in.id) at(e); });
    const up = e => { if (game && e.pointerId === game.in.id) game.in.hold = false; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (game && /^Arrow/.test(e.key)) { game.in.keys[e.key] = true; e.preventDefault(); } if (game && e.key === ' ') { e.preventDefault(); boost(); } });
    addEventListener('keyup', e => { if (game) game.in.keys[e.key] = false; });
    addEventListener('blur', () => { if (game) { game.in.keys = {}; game.in.hold = false; } });
    addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => { if (game) { game.in.hold = false; LGRacer.sound(!document.hidden); } });
    el.card.addEventListener('click', () => { if (game) say(game.task ? game.task.say : INTRO[STORY[game.stage]]); });
    el.horn.addEventListener('click', () => { if (!game) return; host.tone(392, 0, 0.35, 'sawtooth', 0.07); host.tone(494, 0, 0.35, 'sawtooth', 0.07); game.honk = game.t; });
    el.boost.addEventListener('click', boost);
  }
  function boost() { const g = game; if (!g || g.boost > 0) return; g.boost = 1.8; host.sfx('vroom'); }
  function resize() { if (game) game.r3.resize(Math.max(1, innerWidth), Math.max(1, innerHeight)); }
  function loop(t) {
    if (!game) return;
    const gap = t - lastT, dt = Math.min(0.05, gap / 1000); lastT = t;
    if (!document.hidden && !debug.hold) { update(dt); if (game) { paint(dt); if (game.t > 3) game.r3.pace(gap); } }
    if (game) raf = requestAnimationFrame(loop);
  }
  function paint(dt) { game.r3.render(game, dt); if ((mapT -= dt) <= 0) { mapT = 0.1; drawMap(); } }

  // Everything this file can say, for the recorded voice (scripts/voice/collect.mjs). tests/cruise.mjs fails when a spoken line is missing here.
  function lines() {
    const out = ['Welcome to Cruise Town!', 'The town could not open. Let us race!', 'Park on it!', 'Yes! One more.', 'Try another spot!', 'Sandwiches are ready! Thank you, driver.', 'That is just right. The bottles are in your car!',
      'The sign is up! Look, the garage is opening. Let us eat together!', 'That is exactly enough.', 'Park on the mat again!', 'Now count them: 1, 2.', 'The box holds ten bottles. How many more fill it? Drive over them, then park on the green mat.',
      'Get enough bottles for both, then park on the green mat.', 'Drive into the letters in order.', 'You spelled it! Now go down the driveway.', 'You kept trying! Which letter comes next?', 'Train coming! Stop, look and listen.',
      'The Desert Strip! Hit the ramps and knock down the cones.', 'You found every gold lug nut in town!', 'You found a gold lug nut!', ...Object.values(INTRO)];
    Object.values(PLACES).forEach(p => out.push(p.name + '. Follow the arrows!'));
    for (let n = 0; n <= 20; n++) { out.push(n + '!', String(n), 'It has ' + n + '.', 'You have ' + n + '. We need ' + n + '. Get ' + n + ' more.', 'That is ' + n + '. That is ' + n + ' too many. I put ' + n + ' back.', 'Please get ' + n + (n === 1 ? ' blue bottle.' : ' blue bottles.')); }
    M.allItems(LG_SKILL['numbers.add']).forEach(i => { const [a, b] = i.split('+'); out.push('The red car needs ' + a + ' and the blue car needs ' + b + '.'); });
    M.allItems(LG_SKILL['words.spell']).forEach(w => out.push('Spell ' + w + ' for the barbecue sign!', w + '!', 'Say it slowly: ' + w + '.', 'What sound does ' + w + ' start with?', 'What sound does ' + w + ' end with?', 'What sound is in the middle of ' + w + '?', w.split('').join(', ') + '.'));
    for (let i = 0; i < 26; i++) { const c = String.fromCharCode(65 + i); out.push(c + '!', 'That is ' + c + '.', 'That is ' + c.toLowerCase() + '.'); }
    ['letters.names', 'letters.lowercase', 'letters.sounds', 'numbers.numerals', 'words.sight'].forEach(s => M.allItems(LG_SKILL[s]).forEach(i => out.push('That is ' + i + '.')));
    return out;
  }

  const layout = { ROADS, PLACES, SOLID, RAMPS, CONES, NUTS, RAIL_Z, AREAS };
  // Test hooks: a driver that follows the arrows (or any points) with the same controls and physics as the child.
  const debug = {
    hold: false, game: () => game,
    step(sec, draw) { debug.hold = true; for (let k = 0; k < sec * 30 && game; k++) update(1 / 30); if (game && draw) paint(1 / 30); },
    to(points, max = 60, r = 2.2) {
      debug.hold = true; let i = 0, t = 0;
      while (game && i < points.length && t < max) {
        const g = game, p = points[i], d = Math.hypot(p[0] - g.x, p[1] - g.z), a = wrap(Math.atan2(p[0] - g.x, -(p[1] - g.z)) - g.h);
        if (d < (i === points.length - 1 ? r : 5)) { i++; continue; }
        g.in.hold = Math.abs(a) < 0.5 ? g.v < Math.max(4, d * 1.1) : g.v < 4.5; g.in.sx = clamp(a * 1.6, -1, 1) * 1.0; g.in.rev = false;
        update(1 / 30); t += 1 / 30;
      }
      if (game) { game.in.hold = false; }
      return i >= points.length;
    },
    route, place(x, z, h) { Object.assign(game, { x, z, h, v: 0, y: 0, snap: true }); }, paint: () => game && paint(1 / 30)
  };
  window.LGCruise = { start, stop, layout, lines, debug };
})();
