// Street cars: side-view SVG drawings of real-looking sports cars for the "Street racers" theme, plus the Tune Shop catalog.
// Cars are drawn from a body shape + paint + rims + wing + neon + vinyl, so every prize car and the child's own
// customised ride come from the same code. Tokens like "car:coupe-orange" stand in for emoji in theme data;
// LGCars.art(token) turns a token into an <svg> and leaves real emoji alone.
(function () {
  // Body shapes, nose to the right. Ground at y=45, wheels sit on cy=37.
  // Each: body path, window path, wheel x positions, default wing, extra details.
  const SHAPES = {
    // Long-hood 90s turbo coupe with a big hoop wing.
    coupe: { name: 'turbo coupe',
      body: 'M6,34 L6,27 Q8,22 18,21 L36,19 Q46,10 62,9 Q74,9 82,17 L104,21 Q114,23 116,29 L116,34 Q116,37 112,37 L100,37 A10,10 0 0 0 80,37 L40,37 A10,10 0 0 0 20,37 L10,37 Q6,37 6,34 Z',
      win: 'M40,19.6 Q48,12.4 62,11.8 Q71,11.8 77,18.4 Z', pillar: 60, wheels: [30, 90], wing: 'hoop',
      head: 'M108,23.5 L115,26.5 L114,28 L107,26 Z', tail: 'M6,24 L10,23.5 L10,27 L6,27.5 Z' },
    // Boxy GT with quad round tail lights and a flat wing.
    gt: { name: 'GT racer',
      body: 'M6,35 L6,24 Q6,21 10,21 L32,20 L44,10 Q46,9 50,9 L74,9 Q78,9 81,12 L88,19 L108,21 Q115,22 116,27 L116,34 Q116,37 112,37 L100,37 A10,10 0 0 0 80,37 L40,37 A10,10 0 0 0 20,37 L9,37 Q6,37 6,35 Z',
      win: 'M35,19.6 L45.5,11.4 L73,11.4 L83,19.4 Z', pillar: 61, wheels: [30, 90], wing: 'gt',
      head: 'M107,22 L115,24 L115,26.5 L106,25 Z', tail: 'M6,23 L9,23 L9,27 L6,27 Z', vent: 'M92,26 L100,26 L99,28 L93,28 Z' },
    // Low curvy rotary sports car with a ducktail.
    rotary: { name: 'rotary racer',
      body: 'M6,33 Q6,26 14,24 L34,22 Q44,12 58,11.5 Q70,11.5 78,19 L100,23 Q113,25 116,31 L116,34 Q116,37 112,37 L100,37 A10,10 0 0 0 80,37 L40,37 A10,10 0 0 0 20,37 L10,37 Q6,37 6,33 Z',
      win: 'M38,21.6 Q46,14 58,13.4 Q68,13.4 74,19.8 Z', pillar: 0, wheels: [30, 90], wing: 'duck',
      head: 'M106,25 L114,28 L113,29.5 L105,27 Z', tail: 'M6,26 L10,25.5 L10,28.5 L6,29 Z' },
    // Wedgy notchback drift car.
    drift: { name: 'drift car',
      body: 'M6,34 L6,24 L22,22 L36,21 L46,11 L70,10.5 L82,20 L110,23 Q116,24 116,29 L116,34 Q116,37 112,37 L100,37 A10,10 0 0 0 80,37 L40,37 A10,10 0 0 0 20,37 L9,37 Q6,37 6,34 Z',
      win: 'M40,20.6 L47.6,12.6 L69,12.4 L79,20.4 Z', pillar: 58, wheels: [30, 90], wing: 'lip',
      head: 'M108,23.5 L115,25 L115,27 L107,26 Z', tail: 'M6,24.5 L10,24 L10,27.5 L6,28 Z' },
    // Boxy little hatchback, the touge legend look.
    hatch: { name: 'hatchback',
      body: 'M6,34 L6,22 L13,11.5 L58,10.5 L74,19 L106,22 Q116,23 116,29 L116,34 Q116,37 112,37 L100,37 A10,10 0 0 0 80,37 L40,37 A10,10 0 0 0 20,37 L9,37 Q6,37 6,34 Z',
      win: 'M15.5,13.6 L57,12.6 L70.5,19.6 L11.5,20.6 Z', pillar: 42, wheels: [28, 90], wing: 'roof',
      head: 'M106,23 L115,24.5 L115,27 L106,26 Z', tail: 'M6,22.5 L9,22.5 L9,27 L6,27 Z' },
    // Long American muscle car with a supercharger poking out of the hood.
    muscle: { name: 'muscle car',
      body: 'M4,34 L4,23 L18,21 L40,20 L50,12 L72,12 L82,20 L114,22 Q117,23 117,28 L117,34 Q117,37 113,37 L101,37 A10,10 0 0 0 81,37 L40,37 A10,10 0 0 0 20,37 L8,37 Q4,37 4,34 Z',
      win: 'M45.5,19.6 L52,13.6 L71,13.6 L79,19.6 Z', pillar: 0, wheels: [30, 91], wing: 'none', blower: true,
      head: 'M111,23 L117,23.5 L117,27 L111,26.5 Z', tail: 'M4,23.5 L8,23 L8,27 L4,27 Z' },
    // Mid-engine wedge supercar.
    exotic: { name: 'supercar',
      body: 'M6,32 Q6,25 14,23 L40,20 Q54,10 66,10 Q76,10 84,17 L112,25 Q117,27 117,31 L117,34 Q117,37 113,37 L100,37 A10,10 0 0 0 80,37 L40,37 A10,10 0 0 0 20,37 L10,37 Q6,37 6,32 Z',
      win: 'M46,19.4 Q56,12 66,12 Q74,12 80,17.4 Z', pillar: 0, wheels: [30, 90], wing: 'lip', intake: 'M30,24 L44,23 L42,29 L33,29 Z',
      head: 'M104,24 L114,27.5 L113,29 L103,26.5 Z', tail: 'M6,25 L11,24.5 L11,27.5 L6,28 Z' },
    // Long low sedan on wire wheels.
    lowrider: { name: 'lowrider',
      body: 'M3,33 L3,26 L14,24 L34,23 L42,14 L76,14 L86,23 L114,24 Q118,25 118,30 L118,33 Q118,35 115,35 L99,35 A9,9 0 0 0 81,35 L37,35 A9,9 0 0 0 19,35 L6,35 Q3,35 3,33 Z',
      win: 'M38,22.6 L43.5,15.6 L75,15.6 L83,22.6 Z', pillar: 60, wheels: [28, 90], wheelR: 7, wheelY: 37.5, wing: 'none', chrome: true,
      head: 'M113,25 L118,26 L118,28.5 L113,28 Z', tail: 'M3,26.5 L7,26 L7,29.5 L3,29.5 Z' },
    // Rally sedan with a hood scoop and a tall wing.
    rally: { name: 'rally car',
      body: 'M6,35 L6,24 Q6,21 10,21 L30,20 L42,10.5 Q44,9.5 48,9.5 L72,9.5 Q76,9.5 79,12 L87,19.5 L108,21.5 Q115,22.5 116,27 L116,34 Q116,37 112,37 L100,37 A10,10 0 0 0 80,37 L40,37 A10,10 0 0 0 20,37 L9,37 Q6,37 6,35 Z',
      win: 'M33.5,19.6 L43.5,11.8 L71.5,11.8 L82,19.4 Z', pillar: 58, wheels: [30, 90], wing: 'gt', scoop: true,
      head: 'M107,22.5 L115,24 L115,26.5 L106,25.5 Z', tail: 'M6,23 L9,23 L9,27 L6,27 Z' }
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
  const VINYL = { none: ['No vinyl', 0], stripes: ['Racing stripes', 800], side: ['Side stripe', 600], number: ['Race number', 900], checker: ['Checkered flag', 1100], bolt: ['Lightning bolt', 1300] };
  const STANCE = { stock: ['Stock height', 0], low: ['Lowered', 1200] };

  // Prize cars (and counting pictures). Each preset is a full car spec.
  const P = (shape, paint, rims, extra) => Object.assign({ shape, paint, rims, wing: SHAPES[shape].wing, neon: 'none', vinyl: 'none', stance: 'stock' }, extra || {});
  const PRESETS = {
    'coupe-orange': [P('coupe', 'orange', 'silver'), 'orange turbo coupe'],
    'gt-blue': [P('gt', 'blue', 'bronze'), 'blue GT racer'],
    'rotary-red': [P('rotary', 'red', 'black'), 'red rotary racer'],
    'drift-white': [P('drift', 'white', 'black', { vinyl: 'side' }), 'white drift car'],
    'hatch-panda': [P('hatch', 'white', 'black', { vinyl: 'number' }), 'black and white hatchback'],
    'muscle-black': [P('muscle', 'black', 'silver', { vinyl: 'stripes' }), 'black muscle car'],
    'exotic-yellow': [P('exotic', 'yellow', 'black'), 'yellow supercar'],
    'low-purple': [P('lowrider', 'purple', 'gold', { stance: 'low' }), 'purple lowrider'],
    'rally-blue': [P('rally', 'blue', 'gold', { vinyl: 'number' }), 'blue rally car'],
    'gt-silver': [P('gt', 'silver', 'black', { neon: 'blue' }), 'silver GT racer'],
    'coupe-lime': [P('coupe', 'lime', 'black', { vinyl: 'side', neon: 'green' }), 'green street racer'],
    'rotary-yellow': [P('rotary', 'yellow', 'black'), 'yellow rotary racer'],
    'drift-pink': [P('drift', 'pink', 'chrome', { neon: 'pink' }), 'pink drift car'],
    'muscle-red': [P('muscle', 'red', 'chrome'), 'red muscle car'],
    'low-teal': [P('lowrider', 'teal', 'chrome', { stance: 'low' }), 'teal lowrider'],
    'rally-white': [P('rally', 'white', 'gold', { vinyl: 'stripes' }), 'white rally car'],
    'coupe-black': [P('coupe', 'black', 'gold', { neon: 'purple', vinyl: 'bolt' }), 'midnight coupe with neon'],
    'exotic-red': [P('exotic', 'red', 'silver'), 'red supercar'],
    'hatch-orange': [P('hatch', 'orange', 'gold'), 'orange hatchback'],
    'gt-gold': [P('gt', 'gold', 'black', { vinyl: 'checker', neon: 'orange' }), 'gold champion GT']
  };

  const STARTER = Object.assign({}, PRESETS['coupe-orange'][0]);
  let ride = Object.assign({}, STARTER);

  // Slightly darker / lighter shade of a hex colour.
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const ch = s => { const c = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f))); };
    return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
  }

  function wheel(x, y, r, rim, low) {
    const rr = r * 0.66;
    let s = '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#111216"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="' + rim + '"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (rr * 0.72) + '" fill="' + shade(rim, -0.45) + '"/>';
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * Math.PI / 180;
      s += '<line x1="' + x + '" y1="' + y + '" x2="' + (x + Math.cos(a) * rr * 0.95).toFixed(2) + '" y2="' + (y + Math.sin(a) * rr * 0.95).toFixed(2) + '" stroke="' + rim + '" stroke-width="1.6" stroke-linecap="round"/>';
    }
    return s + '<circle cx="' + x + '" cy="' + y + '" r="1.3" fill="' + shade(rim, 0.4) + '"/>';
  }
  function wingSvg(kind, color) {
    const dark = shade(color, -0.35);
    switch (kind) {
      case 'hoop': return '<path d="M9,22 L11,13 L13,13 L12,22 Z M17,21.5 L19,13 L21,13 L20,21.5 Z" fill="' + dark + '"/><path d="M1,12.5 L25,11.5 L25,14.5 L1,15 Z" fill="' + color + '" stroke="' + dark + '" stroke-width=".6"/>';
      case 'gt': return '<path d="M12,21 L13,14 L15,14 L15,21 Z" fill="#222"/><path d="M1,13 L23,12.5 L23,15 L1,15.5 Z" fill="#1e1f24"/><path d="M1,11 L3,11 L3,17 L1,17 Z M21,10.5 L23,10.5 L23,16.5 L21,16.5 Z" fill="#1e1f24"/>';
      case 'duck': return '<path d="M5,23.5 L16,21.6 L14,19.6 L5,21.4 Z" fill="' + dark + '"/>';
      case 'lip': return '<path d="M5,22.6 L20,21.2 L19,19.8 L5,21.2 Z" fill="' + dark + '"/>';
      case 'roof': return '<path d="M11,11 L24,10.4 L22,8.6 L10,9.4 Z" fill="' + dark + '"/>';
      default: return '';
    }
  }
  function vinylSvg(kind, sh, paint) {
    const ink = paint === 'white' || paint === 'yellow' || paint === 'silver' || paint === 'lime' || paint === 'gold' ? '#1c1d22' : '#ffffff';
    switch (kind) {
      case 'stripes': return '<rect x="0" y="18" width="120" height="2.2" fill="' + ink + '" opacity=".9"/><rect x="0" y="21.6" width="120" height="1.2" fill="' + ink + '" opacity=".9"/>';
      case 'side': return '<path d="M8,30 L114,27.5 L114,29.5 L8,32 Z" fill="' + ink + '" opacity=".85"/>';
      case 'number': return '<circle cx="' + (sh.pillar || 60) + '" cy="27.5" r="5.2" fill="#fff" stroke="#1c1d22" stroke-width=".8"/><text x="' + (sh.pillar || 60) + '" y="30" font-size="7" font-weight="900" text-anchor="middle" fill="#1c1d22" font-family="Arial,sans-serif">86</text>';
      case 'checker': { let s = ''; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) s += '<rect x="' + (70 + i * 3) + '" y="' + (25 + j * 3) + '" width="3" height="3" fill="' + ink + '"/>'; return s; }
      case 'bolt': return '<path d="M30,26 L56,24 L52,27 L80,25 L50,31 L54,28.4 L28,30 Z" fill="#ffd400" stroke="#1c1d22" stroke-width=".5"/>';
      default: return '';
    }
  }

  let uidN = 0;
  // Draws one car. spec = { shape, paint, rims, wing, neon, vinyl, stance }.
  function render(spec, cls) {
    const s = Object.assign({}, STARTER, spec || {}), sh = SHAPES[s.shape] || SHAPES.coupe;
    const paint = (PAINT[s.paint] || PAINT.orange)[0], rim = (RIMS[s.rims] || RIMS.silver)[0];
    const neon = (NEON[s.neon] || NEON.none)[0];
    const r = sh.wheelR || 8, wy = sh.wheelY || 37, drop = s.stance === 'low' ? 1.8 : 0;
    const id = 'lgc' + (++uidN);
    let out = '<svg class="' + (cls || 'art') + '" viewBox="0 0 120 50" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false">';
    if (neon) out += '<ellipse cx="60" cy="44" rx="54" ry="4.5" fill="' + neon + '" opacity=".35"/><ellipse cx="60" cy="43" rx="44" ry="2" fill="' + neon + '" opacity=".9"/>';
    else out += '<ellipse cx="60" cy="45" rx="52" ry="2.6" fill="#000" opacity=".3"/>';
    out += '<g transform="translate(0,' + drop + ')">';
    out += '<clipPath id="' + id + '"><path d="' + sh.body + '"/></clipPath>';
    out += wingSvg(s.wing, paint);
    out += '<path d="' + sh.body + '" fill="' + paint + '"/>';
    out += '<g clip-path="url(#' + id + ')">';
    out += '<rect x="0" y="0" width="120" height="16" fill="#fff" opacity=".16"/>';           // roof shine
    out += vinylSvg(s.vinyl, sh, s.paint);
    out += '<rect x="0" y="32" width="120" height="8" fill="#000" opacity=".22"/>';           // side skirt shadow
    out += '<path d="M8,25.5 L114,24" stroke="#fff" stroke-width=".8" opacity=".35"/>';     // body crease highlight
    out += '</g>';
    out += '<path d="' + sh.win + '" fill="#1a2233"/>';
    out += '<path d="' + sh.win + '" fill="#9ec9ff" opacity=".18" transform="translate(2,0) scale(.97,1)"/>';
    if (sh.pillar) out += '<rect x="' + (sh.pillar - 1) + '" y="9" width="2" height="12" fill="' + paint + '"/>';
    if (sh.intake) out += '<path d="' + sh.intake + '" fill="#121318" opacity=".85"/>';
    if (sh.vent) out += '<path d="' + sh.vent + '" fill="#121318" opacity=".8"/>';
    if (sh.scoop) out += '<path d="M88,19.6 L99,20.4 L99,18.4 L91,17.8 Z" fill="' + shade(paint, -0.4) + '"/>';
    if (sh.blower) out += '<rect x="92" y="16" width="10" height="5" rx="1" fill="#b8c0c8"/><rect x="94" y="12.5" width="6" height="4" rx="1" fill="#2a2c31"/>';
    if (sh.chrome) out += '<path d="M6,30 L116,29" stroke="#eef3f8" stroke-width="1.2"/>';
    out += '<path d="' + sh.head + '" fill="#fff6c4"/><path d="' + sh.tail + '" fill="#ff1f3d"/>';
    out += '<path d="M64,22 L70,22" stroke="#000" stroke-width="1" opacity=".45" stroke-linecap="round"/>'; // door handle
    out += '</g>';
    sh.wheels.forEach(x => { out += wheel(x, wy, r, rim); });
    return out + '</svg>';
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
