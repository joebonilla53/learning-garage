// Street cars: realistic side-view SVG drawings of iconic Japanese and American performance cars for the
// "Street racers" theme, plus the Tune Shop catalog.
// Each car is drawn from a body shape (traced from the real car's proportions: length, roof height, wheelbase,
// overhangs) + paint + rims + wing + neon + vinyl + stance, so prize cars and the child's own tuned ride share one renderer.
// Tokens like "car:coupe-orange" stand in for emoji in theme data; LGCars.art(token) turns one into an <svg>
// and leaves real emoji alone.
(function () {
  // ViewBox 240 x 90, nose to the right, ground at y = 86, wheel centres at y = 70.
  // Wheel arches are cut with a 19-unit radius between x ± 17.5 at the sill (y = 77).
  const arch = x => 'L' + (x + 17.5) + ',77 A19,19 0 1 0 ' + (x - 17.5) + ',77 ';
  const SHAPES = {
    // Late-90s twin-turbo grand tourer (A80 profile): long low nose, bubble roof, fastback, round tail lamps, hoop wing.
    coupe: { name: 'turbo coupe', wheels: [57, 181], wing: 'hoop', deck: [14, 50, 42],
      body: 'M14,74 C10,68 10,56 13,50 L20,45 C30,43 44,42 52,41 C64,36 80,26 100,24 C112,23 120,24 128,27 C138,33 148,42 156,48 C176,52 200,55 218,58 C226,60 230,64 230,68 L229,74 C228,77 224,78 220,78 ' + arch(181) + arch(57) + 'L22,77 C17,77 15,77 14,74 Z',
      win: 'M64,43 C76,34 90,29 102,28.4 C112,28 119,29 125,31.5 L146,46.5 L70,45 Z', pillars: [], belt: 47, doors: [106, 150],
      head: 'M212,57.5 C218,57.8 224,59.5 228,62.5 L226,64 C221,62 216,61 211,60.5 Z', tail: '<ellipse cx="14" cy="51" rx="3" ry="4.2" fill="#ff1f3d"/><ellipse cx="14.5" cy="51" rx="1.3" ry="2" fill="#ff8a95"/>',
      extra: '<path d="M178,62 L192,60.5 L190,64 L179,65 Z" fill="#0d0e12" opacity=".75"/>' },
    // Early-2000s AWD GT (R34 profile): boxy, upright glass, flat roof, squared tail, quad round lamps, big wing, fender vents.
    gt: { name: 'GT racer', wheels: [58, 185], wing: 'gt', deck: [16, 54, 40.5],
      body: 'M12,74 L11,52 C11,46 13,42 18,41 L54,40 L80,22.5 C90,21 118,20.5 128,22 L153,43 C175,46 210,49 226,52 C230,53 231,56 231,60 L231,74 C231,77 228,78 224,78 ' + arch(185) + arch(58) + 'L18,77 C14,77 12,76 12,74 Z',
      win: 'M58,40 L81,24.5 C92,23.2 116,23 126,24 L149,43.5 Z', pillars: [[107, 24, 104, 43]], belt: 45, doors: [104, 152],
      head: 'M218,51 L230,53 L230,57 L216,55.5 Z', tail: '<circle cx="13.5" cy="47" r="3.2" fill="#ff1f3d"/><circle cx="13.5" cy="47" r="1.4" fill="#ff8a95"/>',
      extra: '<path d="M206,57 L214,57 M205,59.5 L214,59.5 M204,62 L213,62" stroke="#0d0e12" stroke-width="1.1" opacity=".7"/><path d="M226,66 L231,66 L231,72 L224,72 Z" fill="#0d0e12" opacity=".6"/>' },
    // 90s rotary sports car (FD profile): low, all curves, double-bubble roof, pop-up headlights, swelling front fenders.
    rotary: { name: 'rotary racer', wheels: [57, 182], wing: 'duck', deck: [16, 46, 43],
      body: 'M14,70 C10,64 11,55 16,50 C24,46 36,44 48,43 C62,40 76,28 96,25.5 C110,24 122,25 130,29 C140,35 148,43 156,49 C170,51 180,50 192,52 C208,55 222,60 230,66 C232,69 231,74 228,76 L226,77 ' + arch(182) + arch(57) + 'L20,77 C16,77 15,74 14,70 Z',
      win: 'M60,42 C72,34 86,28.5 98,27.6 C110,27 120,27.8 127,31 L150,47 L66,45.5 Z', pillars: [], belt: 48, doors: [108, 152],
      head: 'M204,54.6 C210,55.6 216,57.2 221,59.4', headStroke: true, tail: '<path d="M12,52 C14,51 19,51 22,51.5 L22,55 C18,55 14,55 12,56 Z" fill="#ff1f3d"/>',
      extra: '<path d="M226,68 L231,69 L230,73 L224,72 Z" fill="#0d0e12" opacity=".7"/>' },
    // Early-90s mid-engine supercar (NSX profile): cab-forward canopy, black roof, long flat tail, big side intake.
    exotic: { name: 'supercar', wheels: [62, 188], wing: 'lip', deck: [16, 70, 45],
      body: 'M14,72 L13,54 C13,49 15,47 20,46 L74,45 C86,40 98,31 112,28.5 C126,27.5 136,28.5 144,32 C152,37 160,44 168,50 C186,53 210,58 226,63 C231,65 232,70 230,74 L228,77 ' + arch(188) + arch(62) + 'L20,77 C16,77 14,75 14,72 Z',
      win: 'M98,44 C104,36 112,31 120,30.6 C132,30 139,31 144,34 L162,48 L100,46 Z', roofBlack: 'M86,44 C94,37 104,31 114,29 C126,28 136,29 144,32.5 L146,34 C138,31 130,30.4 120,30.6 C110,31.2 102,36 96,44.5 Z', pillars: [], belt: 48, doors: [118, 158],
      head: 'M214,59 L227,63.5 L226,65.5 L212,61.5 Z', tail: '<path d="M13,47.5 L18,47 L18,53 L13,53.5 Z" fill="#ff1f3d"/>',
      extra: '<path d="M88,52 L112,49.5 C110,55 108,59 104,62 L92,62 Z" fill="#0d0e12" opacity=".85"/>' },
    // Mid-2000s turbo rally sedan (Evo IX profile): tall greenhouse, short deck, tall wing, vented hood, big intakes.
    rally: { name: 'rally car', wheels: [59, 188], wing: 'gt', deck: [16, 58, 40],
      body: 'M12,74 L11,50 C11,45 13,42 18,41 L60,40 L84,18 C96,15.5 128,15 140,17.5 L162,43 C182,45 210,47 226,50 C230,51 231,54 231,58 L231,74 C231,77 228,78 224,78 ' + arch(188) + arch(59) + 'L18,77 C14,77 12,76 12,74 Z',
      win: 'M64,39.5 L86,20 C98,18 126,17.6 138,20 L157,42.5 Z', pillars: [[112, 18.5, 110, 42]], belt: 44, doors: [62, 110, 158],
      head: 'M216,49 L230,51.5 L230,56 L214,54 Z', tail: '<path d="M11,44 L17,43.6 L17,50 L11,50.4 Z" fill="#ff1f3d"/>',
      extra: '<path d="M186,45.6 L200,46.6" stroke="#0d0e12" stroke-width="1.6" opacity=".75"/><path d="M222,62 L231,62 L231,72 L220,72 Z" fill="#0d0e12" opacity=".65"/>' },
    // 90s boxer-turbo rally coupe (GC8 22B profile): compact, wide arches, hood scoop, tall wing, gold wheels.
    wrx: { name: 'rally coupe', wheels: [58, 182], wing: 'gt', deck: [18, 56, 41],
      body: 'M14,74 L13,51 C13,46 15,43 20,42 L58,41 L82,20 C94,17.5 124,17 134,19.5 L156,44 C176,46 206,48 224,52 C229,53 230,56 230,60 L230,74 C230,77 227,78 223,78 ' + arch(182) + arch(58) + 'L20,77 C16,77 14,76 14,74 Z',
      win: 'M62,40.5 L84,22 C96,20 122,19.6 132,22 L151,43.5 Z', pillars: [[107, 20.4, 104, 43]], belt: 45, doors: [104, 154],
      head: 'M214,51.2 L229,54 L229,58 L212,56 Z', tail: '<path d="M13,45 L19,44.6 L19,51 L13,51.4 Z" fill="#ff1f3d"/>',
      extra: '<path d="M168,45.2 L186,43 L196,45.8 Z" fill="#0d0e12" opacity=".85"/><path d="M38,58 C44,52 70,52 76,58" stroke="#000" stroke-width="2.4" fill="none" opacity=".25"/><path d="M162,58 C168,52 194,52 200,58" stroke="#000" stroke-width="2.4" fill="none" opacity=".25"/>' },
    // Late-80s drift coupe (S13 profile): wedge nose, notchback, long roof, slim tail lamps.
    drift: { name: 'drift car', wheels: [58, 179], wing: 'lip', deck: [16, 48, 43],
      body: 'M12,74 L12,53 C12,48 14,45 19,44 L50,42.5 L74,27 C86,24 112,23.5 122,25 L150,46 C170,49 205,53 228,57 C231,58 232,61 231,64 L230,74 C230,77 227,78 223,78 ' + arch(179) + arch(58) + 'L19,77 C15,77 12,76 12,74 Z',
      win: 'M54,42.5 L76,29 C88,26.5 110,26.3 120,27.6 L145,45.5 Z', pillars: [[104, 26.6, 101, 44.5]], belt: 47, doors: [100, 150],
      head: 'M214,55 L230,58 L230,61 L212,58 Z', tail: '<path d="M12,47.5 L18,47 L18,52 L12,52.5 Z" fill="#ff1f3d"/>',
      extra: '<path d="M222,66 L231,66.5 L230,72 L220,71.5 Z" fill="#0d0e12" opacity=".6"/>' },
    // Mid-80s hatchback touge legend (AE86 Trueno profile): boxy, upright, liftback, pop-up headlights.
    hatch: { name: 'hatchback', wheels: [55, 179], wing: 'roof', deck: [16, 30, 44], roof: [66, 84, 25],
      body: 'M14,74 L13,50 C13,46 15,44 19,44 L28,43 L70,24 C80,22 112,21.5 124,23 L150,44 C172,47 206,51 228,54 L230,56 L230,74 C230,77 227,78 223,78 ' + arch(179) + arch(55) + 'L19,77 C15,77 14,76 14,74 Z',
      win: 'M34,43 L71,26.3 C82,24.4 110,24 122,25.5 L145,43.5 Z', pillars: [[68, 26.5, 64, 43], [101, 24.4, 98, 43.5]], belt: 45, doors: [98, 150],
      head: 'M200,50.6 L218,52.6', headStroke: true, tail: '<path d="M13,46 L19,45.6 L19,52 L13,52.4 Z" fill="#ff1f3d"/>',
      extra: '<path d="M216,60 L229,61 L229,64 L216,63 Z" fill="#ff9f1a" opacity=".9"/>' },
    // Early-70s American muscle car: very long hood, short roof, flat trunk, supercharger through the hood.
    muscle: { name: 'muscle car', wheels: [58, 186], wing: 'none', deck: [14, 60, 43],
      body: 'M8,74 L8,50 C8,46 10,44 14,44 L62,43 L82,27 C92,25 116,24.5 126,26 L150,44 L226,48 C230,48.5 231,51 231,54 L231,74 C231,77 228,78 224,78 ' + arch(186) + arch(58) + 'L14,77 C10,77 8,76 8,74 Z',
      win: 'M66,43 L84,29 C94,27.4 114,27 124,28.2 L145,43.5 Z', pillars: [], belt: 46, doors: [102, 152],
      head: 'M224,50 L231,50.5 L231,58 L224,57.5 Z', tail: '<path d="M8,47 L14,47 L14,53 L8,53 Z" fill="#ff1f3d"/>',
      extra: '<rect x="168" y="38" width="22" height="9" rx="2" fill="#b8c0c8"/><rect x="172" y="31" width="14" height="8" rx="2" fill="#2a2c31"/><path d="M168,42 L190,42" stroke="#7a828c" stroke-width="1"/><path d="M226,60 L231,60 L231,72 L226,72 Z" fill="#c9d0d8"/>' },
    // Mid-60s American lowrider sedan: long, low roofline, chrome trim, small wire wheels.
    lowrider: { name: 'lowrider', wheels: [56, 186], wheelR: 13, wing: 'none', deck: [10, 64, 48], chrome: true,
      body: 'M6,72 L6,52 L16,49 L64,48 L86,33 C96,31.5 124,31 134,32.5 L156,48 L226,50 C230,50.5 231,53 231,56 L231,72 C231,75 228,76 224,76 L201,76 A17,17 0 1 0 171,76 L71,76 A17,17 0 1 0 41,76 L12,76 C8,76 6,75 6,72 Z',
      win: 'M68,48 L88,35 C98,33.5 122,33 132,34.5 L150,48 Z', pillars: [[110, 33.4, 108, 48]], belt: 50, doors: [108, 154],
      head: 'M224,52 L231,52.5 L231,58 L224,58 Z', tail: '<path d="M6,54 L12,54 L12,60 L6,60 Z" fill="#ff1f3d"/>',
      extra: '<path d="M8,58 L230,58" stroke="#eef3f8" stroke-width="1.4"/><path d="M8,66 L230,66" stroke="#eef3f8" stroke-width=".9" opacity=".8"/>' }
  };

  // ---------- Tune Shop catalog. Prices are in street cash ($100 per star earned). ----------
  const PAINT = {
    orange: ['#ff7a00', 'Sunset orange', 0], black: ['#1c1d22', 'Midnight black', 600], blue: ['#1f5fd6', 'Bay blue', 600],
    red: ['#d81b2a', 'Racing red', 600], white: ['#eef1f5', 'Pearl white', 600], silver: ['#a9b2bd', 'Silver', 600],
    lime: ['#7cdb1e', 'Lime green', 900], yellow: ['#ffc400', 'Taxi yellow', 900], purple: ['#7b2ff0', 'Candy purple', 1200],
    pink: ['#ff3d9a', 'Hot pink', 1200], teal: ['#00b3a4', 'Teal', 1200], gold: ['#c9a227', 'Gold', 2000]
  };
  const RIMS = {
    silver: ['#c9d0d8', 'Silver rims', 0], black: ['#2a2c31', 'Black rims', 700], gold: ['#d4a72c', 'Gold rims', 1000],
    bronze: ['#a86b32', 'Bronze rims', 1000], red: ['#e0202e', 'Red rims', 1200], blue: ['#29b6f6', 'Blue rims', 1200], chrome: ['#f4f7fb', 'Chrome spinners', 1800]
  };
  const WINGS = { none: ['No wing', 0], lip: ['Lip spoiler', 500], duck: ['Ducktail', 700], roof: ['Roof spoiler', 700], gt: ['GT wing', 1200], hoop: ['Big hoop wing', 1500] };
  const NEON = {
    none: [null, 'No neon', 0], blue: ['#00e5ff', 'Blue neon', 1000], pink: ['#ff2d95', 'Pink neon', 1000], green: ['#39ff14', 'Green neon', 1000],
    purple: ['#b14cff', 'Purple neon', 1300], orange: ['#ff8c1a', 'Orange neon', 1300], red: ['#ff1744', 'Red neon', 1300]
  };
  const VINYL = { none: ['No vinyl', 0], stripes: ['Racing stripes', 800], side: ['Side stripe', 600], number: ['Race number', 900], panda: ['Two-tone', 1000], checker: ['Checkered flag', 1100], bolt: ['Lightning bolt', 1300] };
  const STANCE = { stock: ['Stock height', 0], low: ['Lowered', 1200] };

  // Prize cars (and counting pictures). Each preset is a full car spec.
  const P = (shape, paint, rims, extra) => Object.assign({ shape, paint, rims, wing: SHAPES[shape].wing, neon: 'none', vinyl: 'none', stance: 'stock' }, extra || {});
  const PRESETS = {
    'coupe-orange': [P('coupe', 'orange', 'silver'), 'orange turbo coupe'],
    'gt-blue': [P('gt', 'blue', 'bronze'), 'blue GT racer'],
    'rotary-red': [P('rotary', 'red', 'black'), 'red rotary racer'],
    'drift-white': [P('drift', 'white', 'black', { vinyl: 'side' }), 'white drift car'],
    'hatch-panda': [P('hatch', 'white', 'black', { vinyl: 'panda' }), 'black and white hatchback'],
    'muscle-black': [P('muscle', 'black', 'silver', { vinyl: 'stripes' }), 'black muscle car'],
    'exotic-yellow': [P('exotic', 'yellow', 'black'), 'yellow supercar'],
    'low-purple': [P('lowrider', 'purple', 'gold', { stance: 'low' }), 'purple lowrider'],
    'rally-blue': [P('wrx', 'blue', 'gold'), 'blue rally coupe'],
    'gt-silver': [P('gt', 'silver', 'black', { neon: 'blue' }), 'silver GT racer'],
    'coupe-lime': [P('coupe', 'lime', 'black', { vinyl: 'side', neon: 'green' }), 'green street racer'],
    'rotary-yellow': [P('rotary', 'yellow', 'black'), 'yellow rotary racer'],
    'drift-pink': [P('drift', 'pink', 'chrome', { neon: 'pink' }), 'pink drift car'],
    'muscle-red': [P('muscle', 'red', 'chrome'), 'red muscle car'],
    'low-teal': [P('lowrider', 'teal', 'chrome', { stance: 'low' }), 'teal lowrider'],
    'rally-white': [P('rally', 'white', 'gold', { vinyl: 'number' }), 'white rally car'],
    'coupe-black': [P('coupe', 'black', 'gold', { neon: 'purple', vinyl: 'bolt' }), 'midnight coupe with neon'],
    'exotic-red': [P('exotic', 'red', 'silver'), 'red supercar'],
    'hatch-orange': [P('hatch', 'orange', 'gold'), 'orange hatchback'],
    'gt-gold': [P('gt', 'gold', 'black', { vinyl: 'checker', neon: 'orange' }), 'gold champion GT']
  };

  const STARTER = Object.assign({}, PRESETS['coupe-orange'][0]);
  let ride = Object.assign({}, STARTER);

  // Darker (f < 0) or lighter (f > 0) shade of a hex colour.
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const ch = s => { const c = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f))); };
    return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
  }
  const f2 = n => n.toFixed(2);

  // Tyre with sidewall, multi-spoke rim, brake disc and caliper.
  function wheel(x, r, rim, id) {
    const y = 86 - r, rr = r * 0.7;
    let s = '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#141519"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (r - 1.6) + '" fill="none" stroke="#2c2e34" stroke-width="1.2"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="url(#' + id + 'r)"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (rr * 0.78) + '" fill="#1b1c21"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (rr * 0.5) + '" fill="#6d727a"/>' +
      '<path d="M' + f2(x + rr * 0.32) + ',' + f2(y - rr * 0.62) + ' A' + f2(rr * 0.7) + ',' + f2(rr * 0.7) + ' 0 0 1 ' + f2(x + rr * 0.7) + ',' + f2(y - rr * 0.05) + '" stroke="#d32f2f" stroke-width="' + f2(rr * 0.22) + '" fill="none"/>';
    for (let i = 0; i < 10; i++) {
      const a = (i * 36 - 90) * Math.PI / 180, w = i % 2 ? 0.9 : 1.6;
      s += '<line x1="' + f2(x + Math.cos(a) * rr * 0.2) + '" y1="' + f2(y + Math.sin(a) * rr * 0.2) + '" x2="' + f2(x + Math.cos(a) * rr * 0.96) + '" y2="' + f2(y + Math.sin(a) * rr * 0.96) + '" stroke="' + rim + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    }
    return s + '<circle cx="' + x + '" cy="' + y + '" r="' + f2(rr * 0.2) + '" fill="' + shade(rim, 0.3) + '"/><circle cx="' + x + '" cy="' + y + '" r="' + f2(rr) + '" fill="none" stroke="' + shade(rim, 0.45) + '" stroke-width=".8"/>';
  }
  // Rear wings sit on the shape's deck: [rear x, front x, deck y].
  function wingSvg(kind, sh, color) {
    const [x1, x2, y] = sh.deck, dark = shade(color, -0.4), mid = (x1 + x2) / 2;
    switch (kind) {
      case 'hoop': return '<path d="M' + (x1 + 2) + ',' + (y + 3) + ' C' + (x1 + 1) + ',' + (y - 10) + ' ' + (x1 + 6) + ',' + (y - 13) + ' ' + (x1 + 14) + ',' + (y - 13) + ' L' + (x2 - 12) + ',' + (y - 13) + ' C' + (x2 - 4) + ',' + (y - 13) + ' ' + (x2 - 2) + ',' + (y - 8) + ' ' + (x2 - 2) + ',' + y + '" stroke="' + color + '" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M' + (x1 + 14) + ',' + (y - 14.2) + ' L' + (x2 - 12) + ',' + (y - 14.2) + '" stroke="#fff" stroke-width=".7" opacity=".45"/>';
      case 'gt': return '<path d="M' + (x1 + 8) + ',' + y + ' L' + (x1 + 9) + ',' + (y - 11) + ' L' + (x1 + 12) + ',' + (y - 11) + ' L' + (x1 + 12) + ',' + y + ' Z M' + (x2 - 12) + ',' + y + ' L' + (x2 - 11) + ',' + (y - 11) + ' L' + (x2 - 8) + ',' + (y - 11) + ' L' + (x2 - 8) + ',' + y + ' Z" fill="#1e1f24"/><path d="M' + (x1 - 2) + ',' + (y - 13) + ' L' + (x2 + 2) + ',' + (y - 14.5) + ' L' + (x2 + 2) + ',' + (y - 10.5) + ' L' + (x1 - 2) + ',' + (y - 9.5) + ' Z" fill="' + dark + '"/><path d="M' + (x1 - 3) + ',' + (y - 17) + ' L' + (x1) + ',' + (y - 17) + ' L' + (x1) + ',' + (y - 7) + ' L' + (x1 - 3) + ',' + (y - 7) + ' Z" fill="#1e1f24"/>';
      case 'duck': return '<path d="M' + x1 + ',' + (y + 1) + ' C' + (mid - 6) + ',' + (y - 1) + ' ' + (x2 - 6) + ',' + (y - 2.5) + ' ' + x2 + ',' + (y - 2) + ' L' + x2 + ',' + y + ' Z" fill="' + dark + '"/>';
      case 'lip': return '<path d="M' + x1 + ',' + (y + 0.5) + ' L' + (x1 + 16) + ',' + (y - 2.2) + ' L' + (x1 + 16) + ',' + y + ' Z" fill="' + dark + '"/>';
      case 'roof': { const [rx1, rx2, ry] = sh.roof || [x2 + 22, x2 + 40, 24]; return '<path d="M' + (rx1 - 4) + ',' + (ry + 2) + ' L' + rx1 + ',' + (ry - 2) + ' L' + rx2 + ',' + (ry - 3) + ' L' + rx2 + ',' + (ry - 0.5) + ' Z" fill="' + dark + '"/>'; }
      default: return '';
    }
  }
  function vinylSvg(kind, sh, paint) {
    const light = ['white', 'yellow', 'silver', 'lime', 'gold'].includes(paint), ink = light ? '#1c1d22' : '#ffffff', b = sh.belt, d = sh.doors;
    switch (kind) {
      case 'stripes': return '<rect x="0" y="' + (b + 2) + '" width="240" height="2.6" fill="' + ink + '" opacity=".9"/><rect x="0" y="' + (b + 6) + '" width="240" height="1.4" fill="' + ink + '" opacity=".9"/>';
      case 'side': return '<path d="M10,' + (b + 16) + ' L232,' + (b + 11) + ' L232,' + (b + 14) + ' L10,' + (b + 19) + ' Z" fill="' + ink + '" opacity=".85"/>';
      case 'number': { const cx = (d[d.length - 2] + d[d.length - 1]) / 2; return '<circle cx="' + cx + '" cy="' + (b + 13) + '" r="8.5" fill="#fff" stroke="#1c1d22" stroke-width="1"/><text x="' + cx + '" y="' + (b + 17) + '" font-size="11" font-weight="900" text-anchor="middle" fill="#1c1d22" font-family="Arial,sans-serif">86</text>'; }
      case 'panda': return '<rect x="0" y="' + (b + 9) + '" width="240" height="40" fill="#15161a"/>';
      case 'checker': { let s = ''; for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) s += '<rect x="' + (20 + i * 4) + '" y="' + (b + 6 + j * 4) + '" width="4" height="4" fill="' + ink + '"/>'; return s; }
      case 'bolt': return '<path d="M40,' + (b + 10) + ' L110,' + (b + 7) + ' L100,' + (b + 12) + ' L170,' + (b + 9) + ' L96,' + (b + 19) + ' L106,' + (b + 14) + ' L36,' + (b + 16) + ' Z" fill="#ffd400" stroke="#1c1d22" stroke-width=".7"/>';
      default: return '';
    }
  }

  let uidN = 0;
  // Draws one car. spec = { shape, paint, rims, wing, neon, vinyl, stance }.
  function render(spec, cls) {
    const s = Object.assign({}, STARTER, spec || {}), sh = SHAPES[s.shape] || SHAPES.coupe;
    const paint = (PAINT[s.paint] || PAINT.orange)[0], rim = (RIMS[s.rims] || RIMS.silver)[0];
    const neon = (NEON[s.neon] || NEON.none)[0], r = sh.wheelR || 16, drop = s.stance === 'low' ? 2.6 : 0;
    const id = 'lgc' + (++uidN);
    let o = '<svg class="' + (cls || 'art') + '" viewBox="0 0 240 90" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shade(paint, 0.38) + '"/><stop offset=".42" stop-color="' + paint + '"/><stop offset=".62" stop-color="' + shade(paint, -0.12) + '"/><stop offset="1" stop-color="' + shade(paint, -0.5) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4d6e"/><stop offset="1" stop-color="#0b111d"/></linearGradient>' +
      '<radialGradient id="' + id + 'r"><stop offset=".55" stop-color="' + shade(rim, -0.25) + '"/><stop offset="1" stop-color="' + shade(rim, 0.25) + '"/></radialGradient>' +
      '<clipPath id="' + id + 'c"><path d="' + sh.body + '"/></clipPath></defs>';
    if (neon) o += '<ellipse cx="120" cy="84" rx="112" ry="7" fill="' + neon + '" opacity=".32"/><ellipse cx="120" cy="82" rx="92" ry="3" fill="' + neon + '" opacity=".9"/>';
    o += '<ellipse cx="120" cy="86.5" rx="108" ry="3.4" fill="#000" opacity=".38"/>';
    o += '<g transform="translate(0,' + drop + ')">';
    sh.wheels.forEach(x => { o += '<circle cx="' + x + '" cy="' + (86 - r) + '" r="' + (r + 2.5) + '" fill="#08090b"/>'; }); // wheel wells
    o += wingSvg(s.wing, sh, paint);
    o += '<path d="' + sh.body + '" fill="url(#' + id + 'b)"/>';
    o += '<g clip-path="url(#' + id + 'c)">';
    o += vinylSvg(s.vinyl, sh, s.paint);
    o += '<path d="M0,' + (sh.belt + 1) + ' L240,' + (sh.belt - 1) + '" stroke="#fff" stroke-width="1.1" opacity=".45"/>';   // shoulder highlight
    o += '<path d="M0,' + (sh.belt + 15) + ' L240,' + (sh.belt + 12) + '" stroke="#000" stroke-width="1.4" opacity=".18"/>';  // lower crease
    o += '<rect x="0" y="72" width="240" height="8" fill="#000" opacity=".35"/>';                                      // side skirt
    (sh.doors || []).forEach(x => { o += '<path d="M' + x + ',' + (sh.belt - 2) + ' L' + (x - 1.5) + ',74" stroke="#000" stroke-width=".8" opacity=".35"/>'; });
    o += '</g>';
    if (sh.roofBlack) o += '<path d="' + sh.roofBlack + '" fill="#121318"/>';
    o += '<path d="' + sh.win + '" fill="url(#' + id + 'g)" stroke="#0a0b0e" stroke-width="1"/>';
    o += '<path d="' + sh.win + '" fill="#bfe0ff" opacity=".16" transform="translate(6,1.5) scale(.95)"/>';     // glass reflection
    (sh.pillars || []).forEach(p => { o += '<path d="M' + p[0] + ',' + p[1] + ' L' + p[2] + ',' + p[3] + '" stroke="#0a0b0e" stroke-width="2.4"/>'; });
    if (sh.chrome) o += '<path d="' + sh.win + '" fill="none" stroke="#eef3f8" stroke-width="1"/>';
    const fd = sh.doors[sh.doors.length - 1]; // mirror and door handle on the front door
    o += '<path d="M' + (fd - 7) + ',' + (sh.belt - 3) + ' L' + (fd - 1) + ',' + (sh.belt - 4) + ' L' + fd + ',' + (sh.belt - 0.5) + ' L' + (fd - 6) + ',' + sh.belt + ' Z" fill="' + shade(paint, -0.3) + '" stroke="#0a0b0e" stroke-width=".5"/>';
    o += '<path d="M' + (fd - 20) + ',' + (sh.belt + 5) + ' L' + (fd - 13) + ',' + (sh.belt + 5) + '" stroke="#0a0b0e" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>';
    o += sh.extra || '';
    o += sh.headStroke ? '<path d="' + sh.head + '" stroke="#0a0b0e" stroke-width="1" fill="none" opacity=".6"/>' : '<path d="' + sh.head + '" fill="#fff6c4"/>';
    o += sh.tail;
    o += '</g>';
    sh.wheels.forEach(x => { o += wheel(x, r, rim, id); });
    return o + '</svg>';
  }

  // Token -> picture. "car:<preset>" draws a prize car, "car:ride" draws the child's own car; anything else is an emoji.
  function art(x, cls) {
    if (typeof x !== 'string' || x.slice(0, 4) !== 'car:') return x;
    const k = x.slice(4);
    if (k === 'ride') return render(ride, cls);
    return PRESETS[k] ? render(PRESETS[k][0], cls) : x;
  }
  const isCar = x => typeof x === 'string' && x.slice(0, 4) === 'car:';

  // ---------- Tune Shop data: what each kind of part is, its price, its spoken name ----------
  const SHOP = [
    { id: 'paint', label: 'Paint', ico: '🎨', list: PAINT, name: v => v[1], price: v => v[2], swatch: v => v[0] },
    { id: 'rims', label: 'Wheels', ico: '⚙️', list: RIMS, name: v => v[1], price: v => v[2], swatch: v => v[0] },
    { id: 'wing', label: 'Wings', ico: '🏁', list: WINGS, name: v => v[0], price: v => v[1] },
    { id: 'neon', label: 'Neon', ico: '💡', list: NEON, name: v => v[1], price: v => v[2], swatch: v => v[0] || '#333' },
    { id: 'vinyl', label: 'Vinyl', ico: '⚡', list: VINYL, name: v => v[0], price: v => v[1] },
    { id: 'stance', label: 'Stance', ico: '⬇️', list: STANCE, name: v => v[0], price: v => v[1] }
  ];
  const CASH_PER_STAR = 100;

  window.LGCars = { SHAPES, PAINT, RIMS, WINGS, NEON, VINYL, STANCE, PRESETS, SHOP, STARTER, CASH_PER_STAR, render, art, isCar,
    setRide(spec) { ride = Object.assign({}, STARTER, spec || {}); }, getRide: () => Object.assign({}, ride) };
})();
