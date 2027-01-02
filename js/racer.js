// Quest Race: a behind-the-car road racer where the learning IS the driving (docs/QUEST-RACE.md).
// The child picks one of the cars they own, picks a quest (letters, sounds, spelling, sight words, numbers),
// then steers into the right floating sign at each checkpoint. Pseudo-3D road (segment projection, curves,
// hills, parallax), cars are chase-camera renders of the real 3D models (img/race/<car>-<paint>.webp, 5 angles).
// Rules kept from the rest of the app: no clock and no fail (a missed sign comes round again with fewer
// choices), stars only for first-try right answers, no random rewards, finishing place comes only from answers.
(function () {
  const M = window.LGModel, G = window.LGGames, C = window.LGCars;
  const $ = s => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIn = (a, b, t) => a + (b - a) * Math.pow(t, 2);
  const easeInOut = (a, b, t) => a + (b - a) * ((-Math.cos(t * Math.PI) / 2) + 0.5);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Seeded random for scenery only (same street every time; never used for rewards).
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ---------- Quests: which skill, how many checkpoints, which world ----------
  const QUESTS = {
    'letters.names': { title: 'Letter Hunt', icon: '🔠', world: 'city', gates: 6, blurb: 'Find the letter you hear' },
    'letters.lowercase': { title: 'Little Letters', icon: '🔡', world: 'city', gates: 6, blurb: 'Big letter, find the little one' },
    'letters.sounds': { title: 'Sound Hunt', icon: '🗣️', world: 'fuji', gates: 6, blurb: 'Which letter starts the word?' },
    'words.spell': { title: 'Spell It', icon: '✏️', world: 'coast', words: 3, blurb: 'Build the word, sound by sound' },
    'words.sight': { title: 'Word Hunt', icon: '📖', world: 'coast', gates: 6, blurb: 'Find the word you hear' },
    'numbers.numerals': { title: 'Number Run', icon: '🔢', world: 'fuji', gates: 6, blurb: 'Find the number you hear' }
  };
  const WORLD_NAMES = { city: 'Neon City', fuji: 'Fuji Pass', coast: 'Coast Highway' };

  // ---------- Road and camera (units: road half-width ROAD = 1000) ----------
  const SEG = 200, ROAD = 1000, LANES = [-2 / 3, 0, 2 / 3], FOV = 100, DRAW = 150, RUMBLE = 3;
  const DEPTH = 1 / Math.tan((FOV / 2) * Math.PI / 180);
  // Camera height is set from the screen shape (resize) so the car sits near the bottom and all three lanes show.
  let CAM_H = 950, PLAYER_Z = CAM_H * DEPTH, ROAD_PX = 200;
  const CRUISE = 5400, APPROACH = 3500, NITRO = 9000, BUMP = 2400, GATE_GAP = 95, RETRY_GAP = 60;

  // ---------- Worlds: colours, sky, parallax layers, roadside things ----------
  const WORLDS = {
    city: { sky: ['#07031a', '#1c0a3d', '#4a1660', '#8a2a6e'], fog: '#3a1452', fogK: 4.2, night: true,
      road: ['#2c2c38', '#282833'], grass: ['#15141f', '#121019'], rumble: ['#ff2d95', '#e9e9f2'], lane: '#d9dbe8', accent: '#00e5ff', glow: '#00e5ff' },
    fuji: { sky: ['#3b2f6e', '#a2508a', '#f08a5d', '#ffd08a'], fog: '#f3a77a', fogK: 3.2,
      road: ['#56565e', '#515159'], grass: ['#3f8f3a', '#37822f'], rumble: ['#e53935', '#f5f5f5'], lane: '#f5f5f5', accent: '#ff7a00', glow: '#ffd54f' },
    coast: { sky: ['#1677d2', '#3fa3ee', '#8fd0ff', '#d6f0ff'], fog: '#bfe6ff', fogK: 2.6,
      road: ['#5b5d63', '#56585e'], grass: ['#e8cf93', '#e0c585'], rumble: ['#1e88e5', '#f5f5f5'], lane: '#ffffff', accent: '#00b8d4', glow: '#fff176' }
  };

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // Parallax layers: wide strips that wrap; far moves slower than near.
  function buildLayers(world) {
    const W = 2048, far = canvas(W, 420), near = canvas(W, 300), r = rng(world.length * 977 + 3);
    const f = far.getContext('2d'), n = near.getContext('2d');
    const wrap = (ctx, draw) => { draw(0); ctx.save(); ctx.translate(-W, 0); draw(-W); ctx.restore(); ctx.save(); ctx.translate(W, 0); draw(W); ctx.restore(); };
    if (world === 'city') {
      // Skyline with lit windows and rooftop neon; then closer, darker blocks.
      const bl = []; for (let x = 0; x < W;) { const w = 50 + r() * 110, h = 110 + r() * 270; bl.push([x, w, h, r()]); x += w + 4 + r() * 10; }
      wrap(f, () => bl.forEach(([x, w, h, k]) => {
        f.fillStyle = k > 0.5 ? '#1d1240' : '#24164d'; f.fillRect(x, 420 - h, w, h);
        for (let y = 420 - h + 10; y < 410; y += 14) for (let wx = x + 6; wx < x + w - 8; wx += 12) {
          const lit = ((wx * 7 + y * 13) % 17) < 6; if (!lit) continue;
          f.fillStyle = ((wx + y) % 5) ? 'rgba(255,214,120,.75)' : 'rgba(120,230,255,.8)'; f.fillRect(wx, y, 5, 7);
        }
        if (k > 0.82) { f.fillStyle = k > 0.91 ? '#ff2d95' : '#00e5ff'; f.shadowColor = f.fillStyle; f.shadowBlur = 12; f.fillRect(x + 8, 420 - h - 16, w - 16, 9); f.shadowBlur = 0; }
      }));
      const nb = []; for (let x = 0; x < W;) { const w = 90 + r() * 160, h = 60 + r() * 150; nb.push([x, w, h]); x += w + r() * 60; }
      wrap(n, () => nb.forEach(([x, w, h]) => { n.fillStyle = '#0d0a1c'; n.fillRect(x, 300 - h, w, h);
        for (let y = 300 - h + 12; y < 290; y += 22) for (let wx = x + 10; wx < x + w - 14; wx += 26) if (((wx * 3 + y) % 11) < 4) { n.fillStyle = 'rgba(255,190,90,.55)'; n.fillRect(wx, y, 12, 10); } }));
    } else if (world === 'fuji') {
      // Distant ranges, then Mount Fuji with its snow cap, then green hills with pines.
      wrap(f, () => {
        f.fillStyle = '#7a4f86'; f.beginPath(); f.moveTo(0, 420);
        for (let x = 0; x <= W; x += 64) f.lineTo(x, 330 + 30 * Math.sin(x / 140) + 18 * Math.sin(x / 47)); f.lineTo(W, 420); f.fill();
        const fx = 700; f.fillStyle = '#5d4a8a'; f.beginPath(); f.moveTo(fx - 520, 420); f.lineTo(fx - 70, 110); f.quadraticCurveTo(fx, 96, fx + 70, 110); f.lineTo(fx + 520, 420); f.fill();
        f.fillStyle = '#f7f3ff'; f.beginPath(); f.moveTo(fx - 70, 110); f.quadraticCurveTo(fx, 96, fx + 70, 110); f.lineTo(fx + 150, 190);
        for (let k = 0; k <= 6; k++) f.lineTo(fx + 150 - k * 50, 190 + (k % 2 ? 26 : 0)); f.lineTo(fx - 150, 190); f.closePath(); f.fill();
      });
      wrap(n, () => {
        n.fillStyle = '#2f6b37'; n.beginPath(); n.moveTo(0, 300);
        for (let x = 0; x <= W; x += 32) n.lineTo(x, 200 + 40 * Math.sin(x / 210) + 14 * Math.sin(x / 61)); n.lineTo(W, 300); n.fill();
        for (let k = 0; k < 60; k++) { const x = (k * 151) % W, y = 210 + 40 * Math.sin(x / 210) + 14 * Math.sin(x / 61); n.fillStyle = '#1f4d28';
          n.beginPath(); n.moveTo(x, y - 46); n.lineTo(x - 14, y + 4); n.lineTo(x + 14, y + 4); n.fill(); }
      });
    } else {
      // Ocean to the horizon with islands and a sailboat; low green headlands in front.
      wrap(f, () => {
        f.fillStyle = '#5c8fb3'; for (const [x, w, h] of [[200, 380, 70], [900, 260, 46], [1500, 420, 90]]) { f.beginPath(); f.ellipse(x, 420, w / 2, h, 0, Math.PI, 0); f.fill(); }
        f.fillStyle = '#fff'; f.beginPath(); f.moveTo(1240, 395); f.lineTo(1240, 350); f.lineTo(1268, 395); f.fill(); f.fillRect(1226, 396, 50, 5);
      });
      wrap(n, () => {
        n.fillStyle = '#1f7fb8'; n.fillRect(0, 232, W, 68);
        n.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 80; k++) n.fillRect((k * 263) % W, 240 + (k * 37) % 56, 14 + (k % 3) * 8, 2);
        n.fillStyle = '#4f9a4a'; for (const x of [300, 1350]) { n.beginPath(); n.ellipse(x, 300, 300, 120, 0, Math.PI, 0); n.fill(); }
      });
    }
    return { far, near };
  }

  // Roadside sprites, drawn once. size = height in world units.
  function buildSprites(world) {
    const S = {};
    const make = (name, w, h, size, draw) => { const c = canvas(w, h), x = c.getContext('2d'); draw(x, w, h); S[name] = { img: c, size, aspect: w / h }; };
    if (world === 'city') {
      make('lamp', 140, 512, 2300, (x, w, h) => {
        const g = x.createRadialGradient(96, 40, 4, 96, 40, 60); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(1, 'rgba(255,200,120,0)');
        x.fillStyle = g; x.fillRect(30, 0, 110, 110); x.fillStyle = '#3a3a48'; x.fillRect(30, 30, 9, h - 30); x.fillRect(30, 30, 70, 7);
        x.fillStyle = '#fff6dc'; x.fillRect(84, 36, 26, 8);
      });
      ['#ff2d95', '#00e5ff', '#ffd400', '#7cff4f'].forEach((col, i) => make('neon' + i, 200, 512, 2600, (x, w, h) => {
        x.fillStyle = '#2a2a33'; x.fillRect(92, 300, 16, h - 300);
        x.shadowColor = col; x.shadowBlur = 22; x.strokeStyle = col; x.lineWidth = 8; x.fillStyle = '#120c22';
        x.beginPath(); x.roundRect ? x.roundRect(28, 30, 144, 270, 14) : x.rect(28, 30, 144, 270); x.fill(); x.stroke();
        x.fillStyle = col; const r = rng(i * 31 + 7);
        for (let k = 0; k < 4; k++) { const y = 56 + k * 60; x.fillRect(60, y, 80, 8); x.fillRect(60 + r() * 60, y + 8, 8, 30); x.fillRect(60, y + 30, 30 + r() * 50, 8); }
      }));
      make('rail', 64, 96, 380, (x) => { x.fillStyle = '#9aa0b4'; x.fillRect(26, 20, 12, 76); x.fillStyle = '#ff2d95'; x.fillRect(26, 22, 12, 12); });
    } else if (world === 'fuji') {
      make('cherry', 300, 340, 2100, (x) => {
        x.fillStyle = '#5b3a29'; x.beginPath(); x.moveTo(140, 340); x.lineTo(160, 340); x.lineTo(156, 180); x.lineTo(200, 120); x.lineTo(150, 160); x.lineTo(110, 110); x.lineTo(144, 190); x.fill();
        const r = rng(99); for (let k = 0; k < 46; k++) { const a = r() * Math.PI * 2, d = r() * 95, cx = 150 + Math.cos(a) * d * 1.25, cy = 120 + Math.sin(a) * d * 0.75;
          const g = x.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, 30); g.addColorStop(0, '#ffe3ef'); g.addColorStop(1, k % 3 ? '#f48fb1' : '#ec7aa6'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 22 + r() * 12, 0, Math.PI * 2); x.fill(); }
      });
      make('pine', 200, 420, 2600, (x) => {
        x.fillStyle = '#4a3222'; x.fillRect(92, 330, 16, 90);
        for (let k = 0; k < 5; k++) { x.fillStyle = k % 2 ? '#1e5a2c' : '#236834'; const y = 40 + k * 62, hw = 34 + k * 15; x.beginPath(); x.moveTo(100, y - 40); x.lineTo(100 - hw, y + 60); x.lineTo(100 + hw, y + 60); x.fill(); }
      });
      make('rail', 64, 96, 380, (x) => { x.fillStyle = '#f2f2f2'; x.fillRect(26, 20, 12, 76); x.fillStyle = '#e53935'; x.fillRect(26, 22, 12, 12); });
    } else {
      make('palm', 300, 520, 3000, (x) => {
        x.strokeStyle = '#8a6239'; x.lineWidth = 20; x.lineCap = 'round'; x.beginPath(); x.moveTo(170, 520); x.quadraticCurveTo(120, 300, 160, 110); x.stroke();
        x.strokeStyle = '#6e4c2b'; x.lineWidth = 3; for (let y = 140; y < 510; y += 22) { x.beginPath(); x.moveTo(150, y); x.lineTo(172, y + 4); x.stroke(); }
        const leaf = (a, l, c) => { x.save(); x.translate(160, 110); x.rotate(a); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5, -40, l, 30); x.quadraticCurveTo(l * 0.5, -10, 0, 8); x.fill(); x.restore(); };
        [[-2.6, 140, '#2e7d32'], [-1.9, 130, '#388e3c'], [-0.6, 140, '#2e7d32'], [0.2, 130, '#43a047'], [-1.2, 110, '#43a047'], [2.9, 120, '#388e3c']].forEach(a => leaf(...a));
        x.fillStyle = '#6d4c2b'; x.beginPath(); x.arc(160, 116, 10, 0, 7); x.fill();
      });
      make('rail', 64, 96, 380, (x) => { x.fillStyle = '#ffffff'; x.fillRect(26, 20, 12, 76); x.fillStyle = '#1e88e5'; x.fillRect(26, 22, 12, 12); });
      make('umbrella', 200, 220, 1100, (x) => { x.fillStyle = '#ddd'; x.fillRect(97, 60, 6, 160); ['#ff7043', '#fff', '#ff7043', '#fff', '#ff7043'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.moveTo(100, 20); x.arc(100, 80, 90, Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5); x.fill(); }); });
    }
    // Start / finish arch spanning the road.
    make('arch', 1024, 300, 2600, (x, w, h) => {
      x.fillStyle = '#20222a'; x.fillRect(20, 40, 36, h - 40); x.fillRect(w - 56, 40, 36, h - 40);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 32; c++) { x.fillStyle = (r + c) % 2 ? '#111' : '#fff'; x.fillRect(20 + c * 30.75, 20 + r * 24, 31, 24); }
    });
    // Checkpoint sign glow (letters are drawn on top each frame).
    const acc = WORLDS[world].accent;
    make('token', 256, 256, 0, (x) => {
      const g = x.createRadialGradient(128, 128, 60, 128, 128, 128); g.addColorStop(0, acc); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = 0.55; x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.globalAlpha = 1;
      const b = x.createLinearGradient(0, 40, 0, 216); b.addColorStop(0, '#ffffff'); b.addColorStop(1, '#dfe7f5');
      x.fillStyle = b; x.strokeStyle = acc; x.lineWidth = 12; x.beginPath(); x.roundRect ? x.roundRect(40, 40, 176, 176, 34) : x.rect(40, 40, 176, 176); x.fill(); x.stroke();
    });
    return S;
  }

  // ---------- Track ----------
  function buildTrack(worldId, nGates) {
    const segs = [], r = rng(nGates * 101 + worldId.length);
    const lastY = () => segs.length ? segs[segs.length - 1].p2.world.y : 0;
    function add(curve, y) {
      const n = segs.length;
      segs.push({ index: n, p1: { world: { y: lastY(), z: n * SEG }, camera: {}, screen: {} }, p2: { world: { y, z: (n + 1) * SEG }, camera: {}, screen: {} },
        curve, sprites: [], color: Math.floor(n / RUMBLE) % 2 });
    }
    function road(enter, hold, leave, curve, hill) {
      const y0 = lastY(), y1 = y0 + hill * SEG, total = enter + hold + leave;
      for (let n = 0; n < enter; n++) add(easeIn(0, curve, n / enter), easeInOut(y0, y1, n / total));
      for (let n = 0; n < hold; n++) add(curve, easeInOut(y0, y1, (enter + n) / total));
      for (let n = 0; n < leave; n++) add(easeInOut(curve, 0, n / leave), easeInOut(y0, y1, (enter + hold + n) / total));
    }
    road(10, 30, 10, 0, 0);
    // Gentle curves and hills (5-year-olds steer for the signs, not to stay on the road).
    const pieces = [[0, 0], [2, 0], [-2, 20], [0, -20], [3, 0], [-3, 30], [0, -30], [2, 15], [-2, -15], [0, 0]];
    let k = 0;
    while (segs.length < 2400) { const [c, h] = pieces[k++ % pieces.length]; road(20, 30 + Math.floor(r() * 20), 20, c * 1.1, h * 0.8); }
    // Scenery along both sides.
    const sprites = Object.keys(buildSprites.cache[worldId]).filter(n => n !== 'arch' && n !== 'token');
    const big = sprites.filter(n => n !== 'rail' && n !== 'umbrella');
    segs.forEach((s, i) => {
      if (i % 3 === 0 && sprites.includes('rail')) { s.sprites.push({ name: 'rail', x: -1.12 }); s.sprites.push({ name: 'rail', x: 1.12 }); }
      if (i % 12 === 0) { const a = big[(i / 12) % big.length], b = big[(i / 12 + 1) % big.length]; s.sprites.push({ name: a, x: -1.5 - r() * 0.4 }); s.sprites.push({ name: b, x: 1.5 + r() * 0.4, flip: true }); }
      if (worldId === 'coast' && i % 40 === 20) s.sprites.push({ name: 'umbrella', x: -2.6 });
    });
    return segs;
  }

  // ---------- The game ----------
  let host = null, el = {}, cvs, ctx, W = 0, H = 0, DPR = 1, K = 1, HOR = 0.42;
  // Live 3D (js/race3d.js, real car models) wherever WebGL works; the 2D road below is the fallback.
  const ME = (document.currentScript && document.currentScript.src) || location.href;
  function canGL() { if (window.LG_RACE_2D) return false; try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  let r3mod = null;
  // The live 3D model of a car spec: file, paint, look, neon (also used by Cruise Town, js/cruise.js).
  function carId(spec) { const s = Object.assign({}, C.STARTER, spec), ph = C.PHOTO[s.shape] || C.PHOTO.coupe;
    return { id: ph.file, paint: ph.paints ? (C.PAINT[s.paint] ? s.paint : 'orange') : null, look: ph.looks && ph.looks[s.look] ? s.look : null, neon: (C.NEON[s.neon] || [null])[0] }; }
  let game = null, raf = 0, lastT = 0, imgs = {};

  function spriteFor(spec) {
    const s = Object.assign({}, C.STARTER, spec || {}), ph = C.PHOTO[s.shape] && C.PHOTO[s.shape].race !== false ? C.PHOTO[s.shape] : C.PHOTO.coupe; // race: false = no chase sprites yet
    return 'img/race/' + ph.file + '-' + (ph.paints ? (C.PAINT[s.paint] ? s.paint : 'orange') : 'stock') + '.webp';
  }
  function loadImg(src) {
    if (imgs[src]) return imgs[src];
    const im = new Image(); im.decoding = 'async';
    imgs[src] = new Promise(res => { im.onload = () => res(im); im.onerror = () => res(null); });
    im.src = src;
    return imgs[src];
  }

  // Cars the child owns: their own tuned ride first, then every street prize car they have won.
  function ownedCars(state) {
    const list = [], seen = new Set(), ride = Object.assign({}, C.STARTER, state.ride || {});
    if (!C.PHOTO[ride.shape]) ride.shape = 'coupe';
    list.push({ id: 'ride', spec: ride, name: 'My ' + ((C.PHOTO[ride.shape] || {}).name || 'car'), mine: true }); seen.add(spriteFor(ride));
    const street = (M.THEMES.street || {}).collect || [];
    street.forEach((c, i) => {
      const key = c[0].slice(4), won = i === 0 || (state.garage || []).includes('street:' + c[0]);
      const p = C.PRESETS[key]; if (!won || !p) return;
      const src = spriteFor(p[0]); if (seen.has(src)) return; seen.add(src);
      list.push({ id: key, spec: p[0], name: p[1] });
    });
    return list;
  }
  // Rivals: two cars the child does not drive in this race, prize cars they have not won yet first (something to chase).
  function rivalsFor(state, mine) {
    const street = (M.THEMES.street || {}).collect || [], out = [], used = new Set([spriteFor(mine)]);
    const order = street.map((c, i) => ({ key: c[0].slice(4), won: i === 0 || (state.garage || []).includes('street:' + c[0]), name: c[1] }))
      .sort((a, b) => (a.won - b.won));
    for (const o of order) { const p = C.PRESETS[o.key]; if (!p) continue; const src = spriteFor(p[0]); if (used.has(src)) continue; used.add(src); out.push({ spec: p[0], name: o.name, src }); if (out.length === 2) break; }
    return out;
  }
  // Quests offered: up to three ready skills, the ones the child is working on first.
  function questChoices(state) {
    const ids = Object.keys(QUESTS).filter(id => LG_SKILL[id] && M.isReady(state, id) && !(id === 'words.sight' && M.skillMastery(state, id) >= 0.98));
    const score = id => { const st = state.skills[id], started = st && Object.keys(st.items).length; return (started ? 10 : 0) - M.skillMastery(state, id) * 5 + (id === 'words.spell' ? 4 : 0) - LG_SKILL[id].order / 100; };
    return ids.sort((a, b) => score(b) - score(a)).slice(0, 3);
  }

  // Token text from a game option ("<b>m</b>", "<span class=word>the</span><small>🚗</small>" ...).
  function optText(html) { const d = document.createElement('div'); d.innerHTML = html; const b = d.querySelector('b,.word'); return (b || d).textContent.trim(); }

  // Builds the checkpoints of one race.
  function planGates(state, skillId) {
    const Q = QUESTS[skillId], skill = LG_SKILL[skillId], st = M.skillState(state, skillId), recent = [];
    const plan = [];
    if (skillId === 'words.spell') {
      for (let w = 0; w < Q.words; w++) {
        const item = M.pickItem(state, skillId, recent); recent.push(item);
        const word = { item, letters: item.split(''), first: true };
        word.letters.forEach((l, i) => plan.push({ word, i, answer: l.toUpperCase() }));
      }
    } else {
      for (let k = 0; k < Q.gates; k++) {
        const item = M.pickItem(state, skillId, recent); recent.push(item);
        plan.push({ item, q: G.make(skillId, item, state, st.level) });
      }
    }
    return plan;
  }
  // The three signs for a checkpoint (or two after a miss: the wrong one is gone).
  function tokensFor(state, skillId, step) {
    if (step.word) {
      const L = step.answer, vowels = ['A', 'E', 'I', 'O', 'U'], cons = 'BDFGHJLMNPRSTVW'.split('');
      const same = ['C', 'K', 'Q'], pool = (step.i === 1 ? vowels : cons).filter(x => x !== L && !(same.includes(x) && same.includes(L)) && !step.word.letters.map(c => c.toUpperCase()).includes(x));
      const others = G.pickN(pool, 2);
      return G.shuffle([L, ...others]).map(k => ({ key: k, text: k.toLowerCase() }));
    }
    const q = step.q, right = q.options.find(o => o.key === q.answer), rest = G.pickN(q.options.filter(o => o.key !== q.answer), 2);
    return G.shuffle([right, ...rest]).map(o => ({ key: o.key, text: optText(o.html) }));
  }
  function sayFor(step) {
    if (!step.word) return step.q.say;
    const w = step.word.item, n = step.word.letters.length;
    return step.i === 0 ? 'Spell ' + w + '! ' + w + '. What sound does ' + w + ' start with?'
      : step.i === n - 1 ? w + '. What sound does ' + w + ' end with?' : w + '. What sound is in the middle of ' + w + '?';
  }
  function hintFor(step, picked) {
    const said = picked ? (step.word ? 'That is ' + picked.text + '. ' : 'That is ' + picked.text + '. ') : 'Oops, you missed the signs. ';
    if (step.word) return said + 'Say it slowly: ' + step.word.item + '. Here it comes again!';
    return said + step.q.hint + ' Here it comes again!';
  }

  // ---------- Screens inside #racer ----------
  function grab(h) {
    host = h;
    el = { root: $('#racer'), pick: $('#rPick'), race: $('#rRace'), cars: $('#rCars'), quests: $('#rQuests'), go: $('#rGo'), hud: $('#rHud'),
      card: $('#rCard'), slots: $('#rSlots'), place: $('#rPlace'), count: $('#rCount'), done: $('#rDone'), tip: $('#rTip'), pop: $('#rPop') };
    cvs = $('#rCanvas'); ctx = cvs.getContext('2d');
  }
  function open(h) {
    grab(h);
    stop();
    const state = host.state(), cars = ownedCars(state), quests = questChoices(state);
    let car = cars.find(c => c.id !== 'ride' && C.PRESETS[c.id] && JSON.stringify(C.PRESETS[c.id][0]) === JSON.stringify(state.ride)) || cars[0], quest = quests[0];
    el.pick.hidden = false; el.race.hidden = true; el.done.hidden = true;
    const drawCars = () => {
      el.cars.innerHTML = cars.map(c => '<button class="rcar' + (c === car ? ' on' : '') + '" data-id="' + esc(c.id) + '">' + C.render(c.spec, 'art') + '<span>' + esc(c.name) + '</span></button>').join('');
      [...el.cars.children].forEach((b, i) => { b.onclick = () => { car = cars[i]; host.sfx('vroom'); host.speak(cars[i].name + '!'); drawCars(); }; });
    };
    const drawQuests = () => {
      el.quests.innerHTML = quests.map(id => { const Q = QUESTS[id], st = M.skillState(state, id), lv = LG_SKILL[id].levels[st.level - 1];
        return '<button class="rquest w-' + Q.world + (id === quest ? ' on' : '') + '" data-id="' + id + '"><span class="qi">' + Q.icon + '</span><b>' + Q.title + '</b><small>' + esc(Q.blurb) + '</small><em>' + WORLD_NAMES[Q.world] + ' · ' + esc(lv ? lv.name : '') + '</em></button>'; }).join('') ||
        '<p class="rnone">Play Letters first to open the quests!</p>';
      [...el.quests.children].forEach(b => { if (b.dataset.id) b.onclick = () => { quest = b.dataset.id; host.sfx('tap'); host.speak(QUESTS[quest].title + '. ' + QUESTS[quest].blurb); drawQuests(); }; });
    };
    drawCars(); drawQuests();
    el.go.disabled = !quests.length;
    el.go.onclick = () => { if (quest) start(car, quest); };
    // Cruise Town needs live 3D; without it the button stays away and the races work as before.
    const cb = $('#rCruise'); if (cb) { cb.hidden = !(window.LGCruise && canGL()); cb.onclick = () => window.LGCruise.start(host, car); }
    host.speak('Pick your car and your quest!');
    cars.forEach(c => loadImg(spriteFor(c.spec)));
  }

  let run = 0;   // goes up on every start and stop, so a start still loading its cars can tell that the child has left

  async function start(car, skillId) {
    const mine = ++run;
    const state = host.state(), Q = QUESTS[skillId], world = Q.world;
    buildSprites.cache = buildSprites.cache || {};
    buildSprites.cache[world] = buildSprites.cache[world] || buildSprites(world);
    buildLayers.cache = buildLayers.cache || {};
    buildLayers.cache[world] = buildLayers.cache[world] || buildLayers(world);
    const plan = planGates(state, skillId), rivals = rivalsFor(state, car.spec);
    el.go.disabled = true;
    const [me, ...rv] = await Promise.all([loadImg(spriteFor(car.spec)), ...rivals.map(r => loadImg(r.src))]);
    if (mine !== run) return;
    el.go.disabled = false;
    const segs = buildTrack(world, plan.length);
    resize();
    // Real 3D cars: load the renderer and the three car models (about 0.2 to 1 MB each) before the countdown.
    let r3 = null;
    if (canGL()) {
      el.go.classList.add('loading'); el.go.querySelector('.lbl') && (el.go.querySelector('.lbl').textContent = 'Loading cars…');
      try {
        r3mod = r3mod || await import(new URL('race3d.js', ME).href);
        r3 = await r3mod.create({ canvas: $('#rGL'), world, W: WORLDS[world], segs, SEG, S: buildSprites.cache[world], L: buildLayers.cache[world],
          cars: [carId(car.spec), ...rivals.map(r => Object.assign(carId(r.spec), { neon: null }))], base: new URL('../', ME).href,
          playerZ: () => PLAYER_Z, lanes: LANES, startZ: (Math.floor(PLAYER_Z / SEG) + 5) * SEG });
        if (mine !== run) { r3.dispose(); return; }
        r3.resize(W, H);
      } catch (e) { console.warn('Quest Race 3D unavailable, using 2D', e); r3 = null; if (mine !== run) return; }
      el.go.classList.remove('loading'); el.go.querySelector('.lbl') && (el.go.querySelector('.lbl').textContent = 'Race!');
    }
    $('#rGL').hidden = !r3;
    el.pick.hidden = true; el.race.hidden = false; el.done.hidden = true;
    resize(); if (r3) r3.resize(W, H);
    debug.hold = false;
    game = {
      skill: skillId, world, W: WORLDS[world], S: buildSprites.cache[world], L: buildLayers.cache[world], segs, len: segs.length * SEG,
      car, me, plan, step: 0, gate: null, pos: 0, speed: 0, x: 0, tx: 0, steer: 0, sky: 0, t: 0, phase: 'count', countT: 3.2,
      nitroT: 0, bumpT: 0, results: [], stars: 0, firstRight: 0, misses: 0, collected: [], parts: [], prizes: [], sayT: 0, finishZ: 0, finished: false,
      startSeg: Math.floor(PLAYER_Z / SEG) + 5, r3,
      rivals: rivals.map((r, i) => ({ name: r.name, img: rv[i], lane: i ? 1 : -1, off: 300 + i * 450, x: LANES[i ? 2 : 0], base: [700, 2600][i] })), neon: (C.NEON[car.spec.neon] || [null])[0]
    };
    renderSlots(); renderCard(null); el.place.innerHTML = '<b>3rd</b><small>of 3</small>';
    host.metric('play:quest');
    host.speak(Q.title + '! ' + (skillId === 'words.spell' ? 'Spell the words by driving into the letters.' : 'Drive into the right sign.') + ' Ready?');
    countdown();
    lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function countdown() {
    const c = el.count; c.hidden = false; let n = 3;
    const tick = () => {
      if (!game || game.phase !== 'count') return;
      if (n > 0) { c.innerHTML = '<span class="lights">' + [3, 2, 1].map(k => '<i class="' + (k >= n ? 'on' : '') + '"></i>').join('') + '</span><b>' + n + '</b>'; host.tone(440, 0, 0.18, 'square', 0.06); n--; game.cd = setTimeout(tick, 900); }
      else { c.innerHTML = '<span class="lights go"><i></i><i></i><i></i></span><b>GO!</b>'; host.tone(880, 0, 0.35, 'square', 0.07); game.phase = 'race'; engine(true); nextGate(true); setTimeout(() => { c.hidden = true; }, 700);
        if (!host.state().settings.raceTipSeen) { el.tip.hidden = false; setTimeout(() => { el.tip.hidden = true; }, 4200); } }
    };
    tick();
  }

  // ---------- Checkpoints ----------
  function nextGate(first) {
    const g = game;
    if (g.step >= g.plan.length) { g.finishZ = Math.ceil((g.pos + PLAYER_Z) / SEG + 70) * SEG; return; }
    const step = g.plan[g.step], baseSeg = Math.floor((g.pos + PLAYER_Z) / SEG) + (first ? GATE_GAP + 20 : GATE_GAP);
    g.gate = { step, tokens: tokensFor(host.state(), g.skill, step), z: baseSeg * SEG, tries: 0, bob: 0 };
    renderCard(step);
    g.sayT = first ? 1.6 : 0.5;
  }
  function retryGate(missed) {
    const g = game, gate = g.gate;
    gate.z = (Math.floor((g.pos + PLAYER_Z) / SEG) + RETRY_GAP) * SEG;
    if (missed) gate.tokens = gate.tokens.map(t => (t && t.key === missed.key) ? null : t);
    gate.show = gate.tries >= 2;   // second miss: the right sign shines (errorless finish)
  }
  function resolveGate() {
    const g = game, gate = g.gate, lane = nearestLane(g.x), tok = gate.tokens[lane], step = gate.step;
    if (!tok) { host.speak(hintFor(step, null)); retryGate(null); return; }
    const ok = tok.key === (step.word ? step.answer : step.q.answer), first = gate.tries === 0;
    gate.tries++;
    burst(lane, ok);
    if (ok) {
      g.nitroT = 1.5; host.sfx('right'); host.vibrate(25);
      let got = 0;
      if (step.word) {
        if (!first) step.word.first = false;
        g.parts.push(tok.text);
        if (step.i === step.word.letters.length - 1) {   // whole word built: record it once
          const r = host.record(g.skill, step.word.item, step.word.first); got = r.stars;
          g.results.push([step.word.item, step.word.first]); if (step.word.first) g.firstRight++;
          g.collected.push(step.word.item); g.parts = [];
          host.speak(step.word.letters.join(', ') + '. ' + step.word.item + '! ' + (step.word.first ? 'You spelled it!' : 'You kept trying!'));
        } else host.speak(tok.text.toUpperCase() + '!');
      } else {
        if (first) { const r = host.record(g.skill, step.item, true); got = r.stars; g.results.push([step.item, true]); g.firstRight++; }
        g.collected.push(tok.text);
        host.speak(step.q.praise);
      }
      if (got) { g.stars += got; popStar(got); }
      g.step++; g.gate = null; renderSlots(); renderCard(null);
      g.nextT = 0.9;   // next checkpoint after a short breather (game time, so pausing pauses it)
    } else {
      host.sfx('wrong'); g.bumpT = 0.9; g.misses++;
      if (first) {
        if (step.word) step.word.first = false;
        else { host.record(g.skill, step.item, false); g.results.push([step.item, false]); }
      }
      host.speak(hintFor(step, tok));
      retryGate(tok);
    }
  }
  const nearestLane = x => x < -1 / 3 ? 0 : x > 1 / 3 ? 2 : 1;

  // ---------- HUD ----------
  function renderCard(step) {
    if (!step) { el.card.innerHTML = '<span class="rc-wait">' + (game && game.step >= game.plan.length ? '🏁 Finish line!' : 'Get ready!') + '</span>'; return; }
    let h;
    if (step.word) {
      const w = step.word;
      h = '<span class="rc-pic">' + (G.PIC[w.item] || '✏️') + '</span><span class="rc-word">' + w.letters.map((c, i) => '<i class="' + (i < step.i ? 'got' : i === step.i ? 'now' : '') + '">' + (i < step.i ? c : '') + '</i>').join('') + '</span>';
    } else {
      const v = step.q.visual || '';
      h = '<span class="rc-vis">' + v + '</span><span class="rc-say">' + esc(step.q.prompt.replace('…', '')) + '</span>';
    }
    el.card.innerHTML = h + '<span class="rc-ear" aria-hidden="true">🔊</span>';
  }
  function renderSlots() {
    const g = game, n = g.skill === 'words.spell' ? QUESTS[g.skill].words : g.plan.length;
    let h = ''; for (let i = 0; i < n; i++) h += '<i class="' + (i < g.collected.length ? 'got' : '') + '">' + (i < g.collected.length ? esc(g.collected[i]) : '') + '</i>';
    el.slots.innerHTML = h;
  }
  function popStar(n) { const p = el.pop; p.textContent = '+' + n + ' ⭐'; p.hidden = false; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); setTimeout(() => { p.hidden = true; }, 1300); }
  function place() { return 1 + game.rivals.filter(r => r.off > 0).length; }
  const ORD = ['1st', '2nd', '3rd'];

  // ---------- Particles ----------
  let parts = [];
  function burst(lane, ok) {
    const g = game, [sx, sy] = g.r3 ? g.r3.screenOf(g, lane) : [W / 2 + (LANES[lane] - g.x) * ROAD * (DEPTH / PLAYER_Z) * K, H * 0.62];
    const col = ok ? [g.W.accent, '#fff', '#ffd54f'] : ['#9e9e9e', '#cfd8dc'];
    for (let i = 0; i < (ok ? 46 : 18); i++) { const a = Math.random() * Math.PI * 2, s = (ok ? 260 : 120) + Math.random() * 380;
      parts.push({ x: sx, y: sy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0.9 + Math.random() * 0.5, t: 0, c: col[i % col.length], r: 3 + Math.random() * 5 }); }
  }

  // ---------- Engine sound ----------
  let ac = null, eng = null;
  function engine(on) {
    if (!on) { if (eng) { try { eng.g.gain.setTargetAtTime(0, ac.currentTime, 0.1); eng.o1.stop(ac.currentTime + 0.4); eng.o2.stop(ac.currentTime + 0.4); } catch (e) {} eng = null; } return; }
    if (eng || !host.soundOn()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const o1 = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = 0.0001;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination); o1.start(); o2.start();
      g.gain.setTargetAtTime(0.035, ac.currentTime, 0.3);
      eng = { o1, o2, g, f };
    } catch (e) { eng = null; }
  }
  function engineTune(speed) { if (!eng) return; const hz = 38 + speed / 95, t = ac.currentTime; eng.o1.frequency.setTargetAtTime(hz, t, 0.08); eng.o2.frequency.setTargetAtTime(hz * 0.5, t, 0.08); eng.f.frequency.setTargetAtTime(380 + speed / 14, t, 0.1); }

  // ---------- Loop ----------
  function loop(t) {
    if (!game) return;
    const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    if (!document.hidden) { if (!debug.hold) update(dt); paint(t / 1000); }
    raf = requestAnimationFrame(loop);
  }
  function update(dt) {
    const g = game; g.t += dt;
    parts = parts.filter(p => (p.t += dt) < p.life); parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; });
    if (g.phase === 'count') return;
    if (g.phase === 'done') { g.speed = Math.max(0, g.speed - 4000 * dt); g.pos += g.speed * dt; engineTune(g.speed); return; }
    const front = g.pos + PLAYER_Z;
    // Speed: cruise, ease off as a checkpoint comes close (time to think), nitro after a right answer, a soft bump after a wrong one.
    let target = CRUISE;
    if (g.gate) { const d = (g.gate.z - front) / SEG; if (d < 60) target = lerp(APPROACH, CRUISE, clamp(d / 60, 0, 1)); }
    if (g.nitroT > 0) { g.nitroT -= dt; target = NITRO; }
    if (g.bumpT > 0) { g.bumpT -= dt; target = BUMP; }
    g.speed += (target - g.speed) * Math.min(1, dt * (g.nitroT > 0 ? 3 : 1.6));
    g.pos += g.speed * dt;
    engineTune(g.speed);
    // Steering: the car follows the finger; near a checkpoint it settles into the nearest lane.
    let tx = g.tx;
    if (g.gate && (g.gate.z - front) / SEG < 22) tx = LANES[nearestLane(g.tx)];
    const before = g.x; g.x += (tx - g.x) * Math.min(1, dt * 5.5); g.x = clamp(g.x, -0.9, 0.9);
    g.steer = lerp(g.steer, (g.x - before) / Math.max(dt, 0.001), 0.25);
    const seg = g.segs[Math.floor(front / SEG) % g.segs.length];
    g.sky += seg.curve * g.speed * dt / SEG * 0.0012;
    if (g.nextT > 0 && (g.nextT -= dt) <= 0) nextGate();
    // Say the checkpoint's question once it is on the way.
    if (g.sayT > 0 && (g.sayT -= dt) <= 0 && g.gate) host.speak(sayFor(g.gate.step));
    if (g.gate && front >= g.gate.z) resolveGate();
    // Rivals: their gap to the child moves only with answers (first-try right = nitro past them, a miss lets them pull ahead).
    // Rival 1 is passed after a third of the answers are right first try, rival 2 after two thirds; nothing else moves them.
    const prog = Math.min(1, g.t / 8), N = g.skill === 'words.spell' ? QUESTS[g.skill].words : g.plan.length, c = g.firstRight, w = g.results.length - c;
    g.rivals.forEach((r, i) => { const need = Math.max(1, Math.ceil(N * (i + 1) / 3));
      const want = c >= need ? -400 - 300 * (c - need) : r.base * prog * (1 - c / need) + 200 * w;
      r.off += (want - r.off) * Math.min(1, dt * 0.9); });
    el.place.innerHTML = '<b>' + ORD[place() - 1] + '</b><small>of 3</small>';
    if (g.finishZ && front >= g.finishZ) finish();
  }

  function project(p, cx, cy, cz, loopZ) {
    p.camera.x = (p.world.x || 0) - cx; p.camera.y = p.world.y - cy; p.camera.z = p.world.z - (cz - loopZ);
    p.screen.scale = DEPTH / p.camera.z;
    p.screen.x = W / 2 + p.screen.scale * p.camera.x * K;
    p.screen.y = H * HOR - p.screen.scale * p.camera.y * K;
    p.screen.w = p.screen.scale * ROAD * K;
  }
  function poly(x1, y1, x2, y2, x3, y3, x4, y4, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill(); }
  function fogMix(hex, f, fog) {
    if (f >= 1) return hex;
    const a = parseInt(hex.slice(1), 16), b = parseInt(fog.slice(1), 16), m = (x, y, s) => Math.round(((x >> s) & 255) * f + ((y >> s) & 255) * (1 - f));
    return 'rgb(' + m(a, b, 16) + ',' + m(a, b, 8) + ',' + m(a, b, 0) + ')';
  }

  function paint(t) { if (game && game.r3) { game.r3.render(game, t); overlay(); } else draw(); }
  // 3D mode: the 2D canvas on top only carries sparkles and nitro speed lines.
  function overlay() {
    const g = game; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    parts.forEach(p => { ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    if (g.nitroT > 0) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; const cy = H * 0.42;
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + g.t * 3, r0 = Math.max(W, H) * (0.36 + ((g.t * 3 + i * 0.37) % 1) * 0.2);
        ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(W / 2 + Math.cos(a) * r0 * 1.3, cy + Math.sin(a) * r0 * 1.3); ctx.stroke(); } }
  }
  function draw() {
    const g = game, Wd = g.W, segs = g.segs, N = segs.length;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // Sky and parallax.
    const hy = H * HOR, sk = ctx.createLinearGradient(0, 0, 0, hy);
    Wd.sky.forEach((c, i) => sk.addColorStop(i / (Wd.sky.length - 1), c));
    ctx.fillStyle = sk; ctx.fillRect(0, 0, W, hy + 2);
    if (Wd.night) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 97 + 13) % W, (i * 53) % (hy * 0.6), 1.5, 1.5);
      ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(W * 0.84, hy * 0.5, 15, 0, 7); ctx.fill(); }
    else if (g.world === 'fuji') { const sg = ctx.createRadialGradient(W * 0.3, hy * 0.82, 4, W * 0.3, hy * 0.82, 70); sg.addColorStop(0, '#fff7d6'); sg.addColorStop(0.35, '#ffd27a'); sg.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, hy); }
    else { ctx.fillStyle = 'rgba(255,255,255,.85)'; [[0.2, 0.2], [0.65, 0.12], [0.85, 0.32]].forEach(([a, b], i) => { const x = ((a * W - g.sky * 120 * (i + 1)) % (W + 120) + W + 120) % (W + 120) - 60; ctx.beginPath(); ctx.ellipse(x, hy * b, 46, 12, 0, 0, 7); ctx.ellipse(x + 26, hy * b - 8, 26, 12, 0, 0, 7); ctx.fill(); }); }
    const layer = (img, speed, hFrac) => {
      const sw = img.width / 2, sc = W / sw, dh = img.height * sc * hFrac, off = (((g.sky * speed) % 1) + 1) % 1 * img.width;
      const sx = off, first = Math.min(sw, img.width - sx);
      ctx.drawImage(img, sx, 0, first, img.height, 0, hy - dh, first * sc, dh);
      if (first < sw) ctx.drawImage(img, 0, 0, sw - first, img.height, first * sc, hy - dh, (sw - first) * sc, dh);
    };
    layer(g.L.far, 0.3, Math.min(1, 0.55 * (H / W) * 0.9 + 0.35));
    layer(g.L.near, 0.6, Math.min(1, 0.5 * (H / W) * 0.9 + 0.3));
    // Road, back to front with hill clipping.
    const front = g.pos, base = segs[Math.floor(front / SEG) % N], basePct = (front % SEG) / SEG;
    const pseg = segs[Math.floor((front + PLAYER_Z) / SEG) % N], ppct = ((front + PLAYER_Z) % SEG) / SEG;
    const py = lerp(pseg.p1.world.y, pseg.p2.world.y, ppct);
    let maxy = H, x = 0, dx = -(base.curve * basePct);
    const drawn = [];
    for (let n = 0; n < DRAW; n++) {
      const s = segs[(base.index + n) % N], looped = s.index < base.index ? g.len : 0;
      s.fog = 1 / Math.pow(Math.E, Math.pow(n / DRAW, 2) * Wd.fogK);
      s.clip = maxy;
      project(s.p1, g.x * ROAD - x, py + CAM_H, front, looped);
      project(s.p2, g.x * ROAD - x - dx, py + CAM_H, front, looped);
      x += dx; dx += s.curve;
      s.loopZ = looped; drawn.push(s);
      if (s.p1.camera.z <= DEPTH || s.p2.screen.y >= s.p1.screen.y || s.p2.screen.y >= maxy) continue;
      const a = Object.assign({}, s.p1.screen, { y: s.p1.screen.y + 1 }), b = s.p2.screen, c = s.color;   // 1px overlap hides seams
      ctx.fillStyle = fogMix(Wd.grass[c], s.fog, Wd.fog); ctx.fillRect(0, b.y, W, a.y - b.y + 1);
      const r1 = a.w / 6, r2 = b.w / 6;
      poly(a.x - a.w - r1, a.y, a.x - a.w, a.y, b.x - b.w, b.y, b.x - b.w - r2, b.y, fogMix(Wd.rumble[c], s.fog, Wd.fog));
      poly(a.x + a.w + r1, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x + b.w + r2, b.y, fogMix(Wd.rumble[c], s.fog, Wd.fog));
      poly(a.x - a.w, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x - b.w, b.y, fogMix(Wd.road[c], s.fog, Wd.fog));
      if (c) { const l1 = a.w / 40, l2 = b.w / 40; [-1 / 3, 1 / 3].forEach(k => poly(a.x + a.w * k * 2 - l1, a.y, a.x + a.w * k * 2 + l1, a.y, b.x + b.w * k * 2 + l2, b.y, b.x + b.w * k * 2 - l2, b.y, fogMix(Wd.lane, s.fog, Wd.fog))); }
      // Start and finish stripes.
      const z = s.index * SEG;
      if (s.index === g.startSeg || (g.finishZ && Math.abs(z - g.finishZ) < SEG / 2)) for (let k = 0; k < 12; k++) {
        const t0 = -1 + k / 6, t1 = t0 + 1 / 6; poly(a.x + a.w * t0, a.y, a.x + a.w * t1, a.y, b.x + b.w * t1, b.y, b.x + b.w * t0, b.y, k % 2 ? '#111' : '#fff');
      }
      maxy = a.y;
    }
    // Sprites, cars and checkpoint signs, far to near.
    for (let n = drawn.length - 1; n > 0; n--) {
      const s = drawn[n], a = s.p1.screen;
      if (s.p1.camera.z <= DEPTH) continue;
      s.sprites.forEach(sp => {
        const S = g.S[sp.name], hh = S.size * a.scale * K, ww = hh * S.aspect;
        const sx = a.x + a.scale * sp.x * ROAD * K, x0 = sp.x < 0 ? sx - ww : sx, y0 = a.y - hh;
        clipDraw(S.img, x0, y0, ww, hh, s.clip, sp.flip);
      });
      const z0 = s.index * SEG + s.loopZ;
      if (s.index === g.startSeg || (g.finishZ && Math.abs(s.index * SEG - g.finishZ) < SEG / 2)) {
        const S = g.S.arch, ww = a.w * 2.5, hh = ww / S.aspect; clipDraw(S.img, a.x - ww / 2, a.y - hh, ww, hh, s.clip);
      }
      // Rivals in this segment.
      g.rivals.forEach(r => {
        const rz = front + PLAYER_Z + r.off; if (r.off < 150 || !r.img) return;
        const zz = ((rz % g.len) + g.len) % g.len; if (Math.floor(zz / SEG) !== s.index) return;
        const pct = (zz % SEG) / SEG, sc = lerp(s.p1.screen.scale, s.p2.screen.scale, pct);
        const cx = lerp(s.p1.screen.x, s.p2.screen.x, pct) + sc * r.x * ROAD * K, cy = lerp(s.p1.screen.y, s.p2.screen.y, pct);
        drawCar(r.img, cx, cy, sc, s.curve > 0.5 ? 3 : s.curve < -0.5 ? 1 : 2, s.clip);
      });
      // Checkpoint signs.
      const gate = g.gate;
      if (gate && Math.floor((gate.z % g.len) / SEG) === s.index && s.p1.camera.z > DEPTH) drawGate(gate, s);
    }
    // The child's car.
    const bounce = Math.sin(g.t * 22) * Math.min(1, g.speed / CRUISE) * 1.2 + (g.bumpT > 0 ? Math.sin(g.t * 50) * 3 : 0);
    const turn = clamp(g.steer * 0.9 + pseg.curve * 0.3, -2, 2), frame = 2 + Math.round(turn);
    const sc = DEPTH / PLAYER_Z, cyB = H * HOR + CAM_H * sc * K;
    if (g.neon) { const ng = ctx.createRadialGradient(W / 2, cyB - 6, 4, W / 2, cyB - 6, carW() * 0.6); ng.addColorStop(0, g.neon); ng.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.6; ctx.fillStyle = ng; ctx.fillRect(W / 2 - carW(), cyB - 40, carW() * 2, 60); ctx.globalAlpha = 1; }
    if (g.nitroT > 0) drawNitro(cyB);
    drawCar(g.me, W / 2, cyB + bounce, sc, frame, H);
    // Particles and speed lines.
    parts.forEach(p => { ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    if (g.nitroT > 0) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + g.t * 3, r0 = Math.max(W, H) * (0.35 + ((g.t * 3 + i * 0.37) % 1) * 0.2);
      ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, hy + Math.sin(a) * r0); ctx.lineTo(W / 2 + Math.cos(a) * r0 * 1.25, hy + Math.sin(a) * r0 * 1.25); ctx.stroke(); } }
  }
  const carW = () => ROAD_PX * 0.8;
  // Cars are drawn so a rival at the player's distance is exactly the player's size.
  function drawCar(img, cx, cy, sc, frame, clip) {
    if (!img) return;
    const k = sc / (DEPTH / PLAYER_Z), fw = img.width / 5, fh = img.height, w = carW() * k, h = w * fh / fw;
    const f = clamp(frame, 0, 4), y0 = cy - h, vis = Math.min(h, clip - y0);
    if (vis <= 0) return;
    ctx.drawImage(img, f * fw, 0, fw, fh * vis / h, cx - w / 2, y0, w, vis);
  }
  function clipDraw(img, x, y, w, h, clip, flip) {
    if (w < 1 || y >= clip) return;
    const vis = Math.min(h, clip - y);
    if (flip) { ctx.save(); ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, img.width, img.height * vis / h, 0, 0, w, vis); ctx.restore(); }
    else ctx.drawImage(img, 0, 0, img.width, img.height * vis / h, x, y, w, vis);
  }
  function drawGate(gate, s) {
    const g = game, a = s.p1.screen, size = 560 * a.scale * K, lift = 520 * a.scale * K, near = (gate.z - g.pos - PLAYER_Z) / SEG;
    gate.tokens.forEach((t, i) => {
      if (!t) return;
      const bob = Math.sin(g.t * 3 + i) * size * 0.04, cx = a.x + a.scale * LANES[i] * ROAD * K, cy = a.y - lift - size / 2 + bob;
      if (cy - size / 2 >= s.clip) return;
      const shine = gate.show && t.key === (gate.step.word ? gate.step.answer : gate.step.q.answer);
      if (shine) { ctx.globalAlpha = 0.5 + 0.4 * Math.sin(g.t * 8); ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(cx, cy, size * 0.72, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.globalAlpha = near > 120 ? 0.6 : 1;
      ctx.drawImage(g.S.token.img, cx - size / 2, cy - size / 2, size, size);
      // Soft shadow on the road under each sign.
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(cx, a.y, size * 0.32, size * 0.06, 0, 0, 7); ctx.fill();
      const fs = size * (t.text.length > 3 ? 0.24 : t.text.length > 2 ? 0.3 : t.text.length > 1 ? 0.36 : 0.44);
      ctx.fillStyle = '#16213a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 ' + Math.max(4, fs) + 'px "Andika", "Comic Sans MS", system-ui, sans-serif';
      ctx.fillText(t.text, cx, cy + fs * 0.04);
      ctx.globalAlpha = 1;
    });
  }
  function drawNitro(cyB) {
    const w = carW(), g = game;
    for (const side of [-1, 1]) {
      const x = W / 2 + side * w * 0.22, y = cyB - w * 0.12, len = w * (0.22 + 0.06 * Math.sin(g.t * 40));
      const fg = ctx.createLinearGradient(x, y, x, y + len); fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.3, '#4fc3f7'); fg.addColorStop(1, 'rgba(41,121,255,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(x, y + len / 2, w * 0.035, len / 2, 0, 0, 7); ctx.fill();
    }
  }

  function finish() {
    const g = game; if (g.phase === 'done') return;
    g.phase = 'done'; engine(false);
    const pl = place(), Q = QUESTS[g.skill];
    host.sfx('fanfare');
    const summary = { skill: g.skill, car: g.car.id, n: g.results.length, c: g.firstRight, place: pl, stars: g.stars, items: g.collected.slice(), world: g.world };
    host.done(summary);
    setTimeout(() => {
      if (game !== g) return;
      el.done.hidden = false;
      el.done.querySelector('.rd-medal').textContent = ['🥇', '🥈', '🥉'][pl - 1];
      el.done.querySelector('.rd-title').textContent = (pl === 1 ? 'You won! ' : ORD[pl - 1] + ' place! ') + Q.title + ' done!';
      el.done.querySelector('.rd-items').innerHTML = g.collected.map(c => '<i>' + esc(c) + '</i>').join('');
      el.done.querySelector('.rd-score').textContent = g.firstRight + ' of ' + g.results.length + ' right first try · +' + g.stars + ' ⭐';
      el.done.querySelector('.rd-note').textContent = pl === 1 ? 'Right answers gave you nitro to pass everyone!' : 'Every first-try answer is nitro. Race again to pass them!';
      host.speak((pl === 1 ? 'You won the race! ' : 'You came ' + ['first', 'second', 'third'][pl - 1] + '! ') + 'You got ' + g.firstRight + ' right on the first try!');
      host.afterRace();
    }, 1400);
  }

  function stop() {
    if (window.LGCruise) window.LGCruise.stop();
    run++; if (el.go) { el.go.disabled = false; el.go.classList.remove('loading'); const l = el.go.querySelector('.lbl'); if (l && l.textContent === 'Loading cars…') l.textContent = 'Race!'; }
    if (game) { clearTimeout(game.cd); }
    cancelAnimationFrame(raf); engine(false);
    if (game && game.r3) { try { game.r3.dispose(); } catch (e) {} }
    game = null; parts = [];
  }
  function resize() {
    if (!cvs) return;
    W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);   // the race fills the screen
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
    const wide = W > H; HOR = wide ? 0.44 : 0.42;
    K = ((wide ? 0.93 : 0.9) - HOR) * H;                       // car's wheels this far below the horizon
    ROAD_PX = wide ? Math.min(W * 0.42, H * 0.75) : W * 0.6;    // half the road's width where the car is
    CAM_H = ROAD * K / ROAD_PX; PLAYER_Z = CAM_H * DEPTH;
  }
  window.addEventListener('resize', () => { if (game) { resize(); if (game.r3) game.r3.resize(W, H); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) engine(false); else if (game && game.phase === 'race') engine(true); });

  // Steering: drag (or touch and hold) anywhere; arrow keys move one lane.
  function steerAt(clientX) { if (!game) return; const r = cvs.getBoundingClientRect(); game.tx = clamp(((clientX - r.left) / r.width) * 2 - 1, -1, 1) * 0.95; }
  function bindInput() {
    const c = $('#rCanvas'); if (!c || c._bound) return; c._bound = true;
    c.addEventListener('pointerdown', e => { c.setPointerCapture && c.setPointerCapture(e.pointerId); steerAt(e.clientX); if (game && !host.state().settings.raceTipSeen) { host.state().settings.raceTipSeen = 1; el.tip.hidden = true; } });
    c.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') steerAt(e.clientX); });
    document.addEventListener('keydown', e => {
      if (!game || game.phase !== 'race') return;
      if (e.key === 'ArrowLeft') game.tx = LANES[Math.max(0, nearestLane(game.tx) - 1)];
      if (e.key === 'ArrowRight') game.tx = LANES[Math.min(2, nearestLane(game.tx) + 1)];
    });
    $('#rCard').addEventListener('click', () => { if (game && game.gate) host.speak(sayFor(game.gate.step)); });
  }
  document.addEventListener('DOMContentLoaded', bindInput); if (document.readyState !== 'loading') setTimeout(bindInput);

  // Test hooks: jump time forward and steer to a lane.
  const debug = {
    game: () => game,
    lane: i => { if (game && LANES[i] !== undefined) game.tx = LANES[i]; },
    rightLane: () => { const g = game; if (!g || !g.gate) return -1; const ans = g.gate.step.word ? g.gate.step.answer : g.gate.step.q.answer; return g.gate.tokens.findIndex(t => t && t.key === ans); },
    wrongLane: () => { const g = game; if (!g || !g.gate) return -1; const ans = g.gate.step.word ? g.gate.step.answer : g.gate.step.q.answer; return g.gate.tokens.findIndex(t => t && t.key !== ans); },
    hold: false,
    step: (sec, draw = true) => { debug.hold = true; for (let k = 0; k < sec * 30 && game; k++) { if (game.phase === 'count') { clearTimeout(game.cd); game.phase = 'race'; el.count.hidden = true; nextGate(true); } update(1 / 30); } if (game && draw) paint(performance.now() / 1000); },
    start
  };
  // Arriving at the Night Strip in Cruise Town: straight to the starting line with the same car.
  function raceNow(h, car) { grab(h); const q = questChoices(host.state())[0]; if (q) start(car, q); else open(h); }
  window.LGRacer = { open, stop, raceNow, carId, sound: engine, tune: engineTune, QUESTS, ownedCars, questChoices, spriteFor, debug };
})();
