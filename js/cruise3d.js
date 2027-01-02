// Cruise Town in live 3D (three.js r170): draws the town of js/cruise.js. No game rules here.
// The hero places are built from Joe's Roblox research briefs (true-scale sizes, colours, layout), with original signs:
// the parts store with roof letters and the nose-down checker car, the white two-storey crew house with the plank-door
// garage, string lights and long barbecue table, the corner cafe with two towers, warehouses, a railway and a desert strip.
// Static things are merged into one mesh per material, so a phone draws the whole town in a few dozen calls.
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three/meshopt_decoder.module.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { mergeGeometries } from '../vendor/three/BufferGeometryUtils.js';
import { prepare } from './car3d.js';

THREE.Cache.enabled = true;
// Day, golden hour, night: sky top / middle / horizon, fog, hemisphere, sun colour + strength + direction, window glow.
const SKY = [
  { sky: ['#3f8fd6', '#9cc9ea', '#f3dcc0'], fog: '#e6d3bd', hemi: ['#dcecff', '#a08a68', 1.15], sun: ['#fff0d6', 2.5, [0.55, 1, 0.5]], glow: 0, env: 0.75 },
  { sky: ['#46548c', '#e58a5a', '#ffd08a'], fog: '#e9a878', hemi: ['#ffd2a8', '#7a5a48', 0.95], sun: ['#ffb066', 2.6, [-0.8, 0.5, 0.45]], glow: 0.6, env: 0.6 },
  { sky: ['#050817', '#141a44', '#5a2a66'], fog: '#1d1838', hemi: ['#8f9cff', '#2a2036', 0.85], sun: ['#b9c6ff', 0.8, [-0.4, 1, 0.5]], glow: 1.6, env: 0.4 }
];

const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const radial = (inner, outer) => cv(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const speck = (x, w, h, a, n) => { for (let i = 0; i < n; i++) { x.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * rnd()})`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3); } };

export async function create(opts) {
  const { canvas, base, layout } = opts, { ROADS, PLACES, RAMPS, CONES, RAIL_Z } = layout;
  seed = 5;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture; scene.fog = new THREE.Fog('#e6d3bd', 90, 420);
  const extra = [];   // textures to free that no mesh in the scene may still hold

  // ---------- Materials ----------
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.88 }, o));
  const T = {
    plain: std({}),
    metal: std({ metalness: 0.75, roughness: 0.35 }),
    clap: std({ map: tex(cv(64, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = 'rgba(60,45,30,.35)'; x.fillRect(0, y, w, 2); x.fillStyle = 'rgba(60,45,30,.10)'; x.fillRect(0, y + 2, w, 4); } }), true) }),
    plank: std({ map: tex(cv(128, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 16) { x.fillStyle = `rgba(50,30,15,${0.05 + rnd() * 0.2})`; x.fillRect(i, 0, 16, h); x.fillStyle = 'rgba(20,10,5,.6)'; x.fillRect(i, 0, 2, h); } speck(x, w, h, 0.18, 200); }), true) }),
    brick: std({ map: tex(cv(128, 128, (x, w, h) => { x.fillStyle = '#d9cdbf'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const v = 205 + rnd() * 50; x.fillStyle = `rgb(${v},${v * 0.93},${v * 0.9})`; x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } }), true) }),
    rib: std({ map: tex(cv(128, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 32) { x.fillStyle = 'rgba(40,30,20,.35)'; x.fillRect(i, 0, 3, h); x.fillStyle = 'rgba(40,30,20,.12)'; x.fillRect(i + 3, 0, 6, h); } speck(x, w, h, 0.06, 150); }), true) }),
    shingle: std({ map: tex(cv(128, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 8; c++) { const v = 170 + rnd() * 85; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(c * 16 + (r % 2) * 8, r * 16, 15, 14); } }), true) }),
    grass: std({ roughness: 1, map: tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#eee'; x.fillRect(0, 0, w, h); speck(x, w, h, 0.13, 2600); }), true) }),
    asphalt: std({ roughness: 0.93, map: tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, w, h); speck(x, w, h, 0.06, 2600); for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.5; x.beginPath(); let a = rnd() * w, b = rnd() * h; x.moveTo(a, b); for (let k = 0; k < 6; k++) x.lineTo(a += rnd() * 40 - 20, b += rnd() * 30); x.stroke(); } }), true) }),
    glass: new THREE.MeshStandardMaterial({ color: '#2b3d4c', metalness: 0.5, roughness: 0.12, emissive: '#ffb65c', emissiveIntensity: 0 }),
    lit: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })          // painted light: signs, bulbs, lamps
  };
  // Generic walls with rows of windows that light up at night (one tile = 4 m x 3.4 m).
  const wins = (on) => cv(256, 256, (x) => { x.fillStyle = on ? '#000' : '#fff'; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const X = c * 128 + 34, Y = r * 128 + 26, lit = (r + c) % 2 === 0;
      if (!on) { x.fillStyle = '#d8d0c4'; x.fillRect(X - 7, Y - 7, 74, 90); x.fillStyle = '#33434f'; x.fillRect(X, Y, 60, 74); x.fillStyle = 'rgba(190,215,230,.35)'; x.fillRect(X, Y, 60, 24); x.fillStyle = '#d8d0c4'; x.fillRect(X, Y + 35, 60, 5); }
      else if (lit) { x.fillStyle = '#ffc070'; x.fillRect(X, Y, 60, 35); x.fillRect(X, Y + 40, 60, 34); } } });
  T.win = std({ map: tex(wins(false), true), emissiveMap: tex(wins(true), true), emissive: '#ffffff', emissiveIntensity: 0 });
  const TILE = { clap: [1.2, 1.1], plank: [1.6, 2.4], brick: [2, 1.4], rib: [4.4, 3], shingle: [2.4, 2.4], grass: [9, 9], asphalt: [9, 9], win: [8, 6.8] };

  // ---------- Builder: coloured boxes, cylinders and gables collected per material, merged at the end ----------
  const bag = {}, M4 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  function put(mat, geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.applyMatrix4(M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE));
    // Texture size follows real size: project the pattern from the direction each face looks.
    const t = TILE[mat], p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
    if (t) for (let i = 0; i < n; i++) { const X = Math.abs(nn.getX(i)), Y = Math.abs(nn.getY(i)), Z = Math.abs(nn.getZ(i));
      if (Y > 0.75) uv.setXY(i, p.getX(i) / t[0], p.getZ(i) / t[1]); else uv.setXY(i, (X > Z ? p.getZ(i) : p.getX(i)) / t[0], p.getY(i) / t[1]); }
    (bag[mat] = bag[mat] || []).push(g);
  }
  // box(material, colour, x0, z0, x1, z1, y0, y1): from the map's own numbers.
  const box = (m, c, x0, z0, x1, z1, y0, y1) => put(m, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const at = (m, c, w, h, d, x, y, z, rx, ry, rz) => put(m, new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  const cyl = (m, c, r0, r1, h, x, y, z, rx, ry, rz, n = 10) => put(m, new THREE.CylinderGeometry(r0, r1, h, n), c, x, y, z, rx, ry, rz);
  const ball = (m, c, r, x, y, z, n = 1) => put(m, new THREE.IcosahedronGeometry(r, n), c, x, y, z);
  // Gable: triangle wall of width w and height h, d deep; ridge runs along z (ry = 0).
  function gable(m, c, w, h, d, x, y, z, ry = 0) { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); put(m, g, c, x, y, z, 0, ry, 0); }
  // Two roof slabs over a gable, with eaves.
  function roof(c, w, h, d, x, y, z, ry = 0, mat = 'shingle', th = 0.22, eave = 0.6) { const a = Math.atan2(h, w / 2), L = Math.hypot(w / 2, h) + eave;
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(L, th, d + eave * 2); g.rotateZ(-s * a); g.translate(s * (Math.cos(a) * (L / 2)), h - Math.sin(a) * (L / 2) + th / 2, 0); put(mat, g, c, x, y, z, 0, ry, 0); } }
  const glassBox = (w, h, d, x, y, z, ry = 0) => put('glass', new THREE.BoxGeometry(w, h, d), '#fff', x, y, z, 0, ry, 0);
  // Window: white frame and dark pane on a wall facing dir (n, s, e, w).
  function windowOn(dir, x, y, z, w, h, trim = '#f7f4ee') { const v = dir === 'n' || dir === 's', s = dir === 'n' || dir === 'w' ? -1 : 1;
    if (v) { at('plain', trim, w + 0.28, h + 0.28, 0.1, x, y, z + s * 0.04); glassBox(w, h, 0.1, x, y, z + s * 0.09); at('plain', trim, w, 0.07, 0.1, x, y, z + s * 0.12); }
    else { at('plain', trim, 0.1, h + 0.28, w + 0.28, x + s * 0.04, y, z); glassBox(0.1, h, w, x + s * 0.09, y, z); at('plain', trim, 0.1, 0.07, w, x + s * 0.12, y, z); } }

  // ---------- Signs: text on a card; raised letters are a stack of cut-out cards ----------
  const signs = new THREE.Group(); scene.add(signs);
  function textCanvas(lines, w, h, o) { return cv(w, h, (x) => { if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, w, h); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = o.color; lines.forEach(([t, y, f]) => { x.font = f; if (o.glow) { x.shadowColor = o.glow; x.shadowBlur = 18; } x.fillText(t, w / 2, y, w * 0.97); }); }); }
  function board(c, w, h, x, y, z, ry = 0, glow = false) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.7, transparent: true, alphaTest: 0.3 }));
    m.position.set(x, y, z); m.rotation.y = ry; signs.add(m); return m; }
  const caps = (x, word, X, Y, big, small) => { let p = X; [...word].forEach((ch, i) => { x.font = `900 ${i ? small : big}px Impact, "Arial Black", "Helvetica Neue", Arial, sans-serif`; x.textBaseline = 'alphabetic'; x.fillText(ch, p, Y); p += x.measureText(ch).width + 5; }); return p; };

  // ---------- Ground and streets ----------
  box('grass', '#8d9a55', -330, -160, 330, 330, -0.6, -0.12);
  box('grass', '#d8b37c', -330, -420, 330, -150, -0.6, -0.1);
  const W = ROADS.half, walk = '#c4bcae';
  for (const [x0, x1] of [[-104, -6], [6, 104]]) for (const [z0, z1] of [[-104, -6], [6, 104]]) { box('plain', walk, x0, z0, x1, z1, -0.3, 0.02); box('grass', '#849450', x0 + 3, z0 + 3, x1 - 3, z1 - 3, -0.2, 0.035); }
  box('plain', walk, -124, -124, 124, -116, -0.3, 0.02); box('plain', walk, -124, 116, 124, 124, -0.3, 0.02); box('plain', walk, -124, -124, -116, 124, -0.3, 0.02); box('plain', walk, 116, -124, 124, 124, -0.3, 0.02);
  const ROAD = '#54555b';
  ROADS.v.forEach(v => box('asphalt', ROAD, v - W, -116, v + W, 116, -0.4, 0)); ROADS.h.forEach(h => box('asphalt', ROAD, -116, h - W, 116, h + W, -0.4, 0.004));
  box('asphalt', ROAD, -6, -168, 6, -116, -0.4, 0.006);
  // Painted lines: double yellow in the middle, zebra crossings, stop lines.
  const line = (c, x0, z0, x1, z1) => box('plain', c, x0, z0, x1, z1, 0, 0.022), Y = '#e8b62c', Wt = '#f0eee8';
  const gaps = [[-101, -9], [9, 101]];
  ROADS.v.forEach(v => gaps.forEach(([a, b]) => { line(Y, v - 0.22, a, v - 0.08, b); line(Y, v + 0.08, a, v + 0.22, b); }));
  ROADS.h.forEach(h => gaps.forEach(([a, b]) => { line(Y, a, h - 0.22, b, h - 0.08); line(Y, a, h + 0.08, b, h + 0.22); }));
  ROADS.v.forEach(v => ROADS.h.forEach(h => { for (let k = -5; k <= 5; k += 1.7) { for (const s of [-1, 1]) { if (Math.abs(h + s * 7.6) < 116) line(Wt, v + k - 0.4, h + s * 7.6 - 1.1, v + k + 0.4, h + s * 7.6 + 1.1); if (Math.abs(v + s * 7.6) < 116) line(Wt, v + s * 7.6 - 1.1, h + k - 0.4, v + s * 7.6 + 1.1, h + k + 0.4); } } }));
  // Kerb-side things: lamps, poles with wires, palms, pink trees, traffic lights.
  const lamps = [], spots = [];
  function lamp(x, z, dx, dz) { cyl('metal', '#4b4f57', 0.07, 0.11, 6.6, x, 3.3, z); at('metal', '#4b4f57', Math.abs(dx) * 1.8 + 0.1, 0.09, Math.abs(dz) * 1.8 + 0.1, x + dx * 0.9, 6.55, z + dz * 0.9); at('lit', '#fff0c8', 0.5, 0.1, 0.5, x + dx * 1.7, 6.47, z + dz * 1.7); lamps.push([x + dx * 1.7, 6.3, z + dz * 1.7]); }
  for (const p of [-85, -28, 28, 85]) { lamp(p, -7.4, 0, 1); lamp(p + 14, 7.4, 0, -1); lamp(p, -102.6, 0, -1); lamp(p, 102.6, 0, 1); lamp(-7.4, p, 1, 0); lamp(102.6, p, 1, 0); lamp(-102.6, p, -1, 0); }
  const wire = (x0, y0, z0, x1, y1, z1, sag, c = '#2a2a2a', r = 0.022) => { const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push(new THREE.Vector3(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * sag, z0 + (z1 - z0) * t)); } put('plain', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 8, r, 3), c, 0, 0, 0); return P; };
  for (let i = -100, last = null; i <= 100; i += 25) { if (Math.abs(i) < 9) continue; const z = 8.3; cyl('plank', '#7b6047', 0.13, 0.17, 9.4, i, 4.7, z); at('plank', '#7b6047', 0.14, 0.14, 2.2, i, 8.8, z); if (last !== null) for (const o of [-0.9, 0, 0.9]) wire(last, 8.9, z + o, i, 8.9, z + o, 0.6); last = i; }
  const leaf = new THREE.PlaneGeometry(1, 1);   // reused size only
  function palm(x, z, h = 11) { cyl('plain', '#8d7355', 0.16, 0.26, h, x, h / 2, z, 0.02, 0, 0.03); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, g = new THREE.BufferGeometry(), L = 2.9, w = 0.42, P = []; for (let s = 0; s < 4; s++) { const f = u => [Math.cos(a) * L * u, Math.sin(u * 2.4) * 0.75 - u * u * 1.6, Math.sin(a) * L * u], A = f(s / 4), B = f((s + 1) / 4), q = u => w * Math.sin(Math.PI * Math.min(0.97, u * 0.9 + 0.1)), px = -Math.sin(a), pz = Math.cos(a), wa = q(s / 4), wb = q((s + 1) / 4);
      const v = (O, k2, ww) => [O[0] + px * ww * k2, O[1] - Math.abs(k2) * 0.18, O[2] + pz * ww * k2]; for (const e of [-1, 1]) P.push(...A, ...v(A, e, wa), ...v(B, e, wb), ...A, ...v(B, e, wb), ...B, ...A, ...v(B, e, wb), ...v(A, e, wa), ...A, ...B, ...v(B, e, wb)); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); put('plain', g, k % 2 ? '#5c7a37' : '#6d8a42', x, h, z); } ball('plain', '#7a6236', 0.4, x, h - 0.15, z); }
  leaf.dispose();
  function tree(x, z, c, s = 1) { cyl('plain', '#6b5240', 0.12 * s, 0.2 * s, 2.6 * s, x, 1.3 * s, z); [[0, 3.4, 0, 1.5], [0.9, 3, 0.3, 1.05], [-0.8, 3.1, -0.4, 1.1], [0.1, 4.2, -0.3, 1]].forEach(([a, b, d, r], i) => { const k = new THREE.Color(c).multiplyScalar(0.86 + 0.09 * i); ball('plain', k, r * s, x + a * s, b * s, z + d * s); }); }
  [[-95, 8.5], [-31, 8.5], [96, 8.5], [66, 8.5]].forEach(p => palm(p[0], p[1], 12)); [[-104, -60], [104, 40], [104, -84], [-104, 60], [8.6, 60], [-8.6, -60], [8.6, -66], [-8.6, 70]].forEach(p => palm(p[0], p[1], 10 + rnd() * 3));
  [[-88, -8.6], [-73, -8.6], [-43, -8.6], [-16, -8.6]].forEach(p => tree(p[0], p[1], '#d9709c', 1.05)); [[-104, 25], [-104, -30], [104, 8 + 60], [-60, 103.5], [20, 103.5], [70, 103.5], [-8.6, 25]].forEach(p => tree(p[0], p[1], '#6f8f45', 1.15));
  for (const [x, z, ry] of [[7.6, 7.6, 0], [-7.6, -7.6, Math.PI]]) { cyl('metal', '#30333a', 0.09, 0.12, 5.6, x, 2.8, z); at('metal', '#d6a21e', 0.42, 1.2, 0.36, x, 5.1, z); [['#ff3b30', 0.36], ['#5a4408', 0], ['#0d4d20', -0.36]].forEach(([c, o]) => { for (const s of [-1, 1]) { cyl('lit', c, 0.13, 0.13, 0.04, x, 5.1 + o, z + s * 0.19, Math.PI / 2); cyl('lit', c === '#ff3b30' ? '#4d0f0c' : c === '#0d4d20' ? '#3cff7a' : c, 0.13, 0.13, 0.04, x + s * 0.22, 5.1 + o, z, 0, 0, Math.PI / 2); } }); void ry; }

  // ---------- Filler buildings (from the map's solid boxes) ----------
  function block(b, c, h, mat = 'win', trim = '#e9e1d2') { box(mat, c, b[0], b[1], b[2], b[3], 0, h); box('plain', trim, b[0] - 0.2, b[1] - 0.2, b[2] + 0.2, b[3] + 0.2, h, h + 0.45); box('plain', '#5b534b', b[0], b[1], b[2], b[3], 0, 0.6); at('metal', '#a9adb1', 2, 1.1, 1.6, (b[0] + b[2]) / 2 + 3, h + 0.95, (b[1] + b[3]) / 2); }
  const S = layout.SOLID;
  block(S[1], '#c4725a', 6.8, 'brick'); block(S[2], '#d6bf97', 6.8);
  [[S[3], '#a7674d', 8], [S[4], '#8f8a84', 9.5], [S[5], '#b3825c', 7.4], [S[6], '#77808a', 9], [S[7], '#a05a45', 8], [S[8], '#8d8378', 7]].forEach(([b, c, h], i) => { box(i % 2 ? 'rib' : 'brick', c, b[0], b[1], b[2], b[3], 0, h); box('plain', '#4a4642', b[0] - 0.15, b[1] - 0.15, b[2] + 0.15, b[3] + 0.15, h, h + 0.4);
    const cx = (b[0] + b[2]) / 2, w = b[2] - b[0]; for (const o of [-0.28, 0.05]) { box('rib', '#5f666e', cx + o * w - 2.4, b[1] - 0.12, cx + o * w + 2.4, b[1], 0.02, 4); } windowOn('n', cx + w * 0.34, 3, b[1], 3.4, 1.4, '#3a3a3a'); });
  block(S[9], '#d8a67e', 6.8, 'win', '#8a4b32'); block(S[10], '#cbb795', 10.2, 'win', '#8a4b32'); block(S[11], '#b9c0b4', 6.8);
  // Small gabled houses.
  function cottage(b, c, h, rc = '#6b4a36') { const w = b[2] - b[0], d = b[3] - b[1], cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, ns = d >= w; box('clap', c, b[0], b[1], b[2], b[3], 0, h);
    const gw = ns ? w : d, gd = ns ? d : w; gable('clap', c, gw, gw * 0.32, gd - 0.1, cx, h, cz, ns ? 0 : Math.PI / 2); roof(rc, gw, gw * 0.32, gd, cx, h, cz, ns ? 0 : Math.PI / 2);
    for (const sd of ['n', 's']) { const z = sd === 'n' ? b[1] : b[3]; for (const o of [-0.3, 0.3]) { windowOn(sd, cx + o * w, 1.9, z, 1.5, 1.6); if (h > 5) windowOn(sd, cx + o * w, 5, z, 1.3, 1.5); } at('plain', '#6a3426', 1.1, 2.2, 0.14, cx, 1.1, z); }
    for (const o of [-0.25, 0.2]) { windowOn('e', b[2], 1.9, cz + o * d, 1.4, 1.6); windowOn('w', b[0], 1.9, cz + o * d, 1.4, 1.6); } }
  box('brick', '#a05a42', ...S[21], 0, 5.8); roof('#4b3a30', 20, 4.4, 22, -80, 5.8, 25); gable('brick', '#a05a42', 20, 4.4, 21.9, -80, 5.8, 25); [-86, -74].forEach(x => { windowOn('n', x, 2.2, 14, 2.6, 1.8); }); at('plain', '#3f2c22', 1.2, 2.3, 0.16, -80, 1.15, 14);
  block(S[23], '#d5b48f', 6.8, 'win', '#8a4b32');
  cottage(S[25], '#b9cbd0', 3.4); [['#dcc9a0', 6.2], ['#a9b89a', 3.4], ['#d7a58c', 3.4], ['#cfd3d6', 6.2], ['#e2cf9e', 3.4], ['#b3a2b8', 3.4], ['#c98f72', 3.4], ['#d9d4c5', 6.2]].forEach(([c, h], i) => cottage(S[27 + i], c, h, i % 2 ? '#5a4a42' : '#6b4a36'));

  // ---------- The Racer's Edge: parts store (40.7 x 30.4 m, parapet 7.5 m) ----------
  { const [x0, z0, x1, z1] = S[0], H = 7.5;
    box('rib', '#c9bba4', x0, z0, x1, z1, 0, H); box('plain', '#8d8172', x0 - 0.15, z0 - 0.15, x1 + 0.15, z1 + 0.15, H, H + 0.25);
    // Mural band: a wave of tan and brown checks over pale blue-grey.
    const mural = cv(1024, 160, (x, w, h) => { x.fillStyle = '#a9b7c2'; x.fillRect(0, 0, w, h); const wave = X => 62 + 34 * Math.sin(X / 150 + 0.4), th = X => 26 + X * 0.055;
      for (let X = 0; X < w; X += 14) for (let k = 0; k < 6; k++) { x.fillStyle = (Math.floor(X / 14) + k) % 2 ? '#8e7558' : '#e2cfa8'; const hh = th(X) / 3; x.fillRect(X, wave(X) - th(X) + k * hh, 14.5, hh + 0.6); } });
    board(mural, 40.2, 2.5, 55, 4.75, z1 + 0.03);
    // Roof letters on posts: orange-red faces, dark maroon sides.
    const face = c => cv(2048, 300, (x) => { x.fillStyle = c; x.textAlign = 'left'; const all = () => { let p = 30; for (const w of ['THE', "RACER'S", 'EDGE']) p = caps(x, w, p, 262, 285, 212) + 66; return p - 36; };
      const w = all(), k = Math.min(1, 2040 / w); if (k < 1) { x.clearRect(0, 0, 2048, 300); x.setTransform(k, 0, 0, k, 0, 290 * (1 - k)); all(); } x.canvas._w = w * k; });   // device fonts differ in width: shrink to fit
    const front = face('#e8501f'), side = face('#3a1410'), k = front._w / 2048, LW = 26, LH = LW * 300 / front._w;
    for (let i = 0; i <= 7; i++) { const m = board(i === 7 ? front : side, LW, LH, 48.8, H + 2.1, z1 - 1.3 + i * 0.075); m.material.map.repeat.x = k; m.material.alphaTest = 0.5; m.material.transparent = false; if (i === 7) { m.material.emissive = new THREE.Color('#e8501f'); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 0; T.sign = m.material; } }
    for (let i = 0; i < 9; i++) cyl('metal', '#1c1c1e', 0.06, 0.06, 1.3, 37 + i * 3, H + 0.6, z1 - 1.4);
    board(textCanvas([['High Performance Auto Parts', 64, '800 76px "Trebuchet MS", Verdana, sans-serif']], 1200, 128, { color: '#5a1c12' }), 15.5, 1.65, 43.5, H - 0.72, z1 + 0.06);
    // Shopfront: sponsor panel (invented names), door, windows with blue bottles inside.
    board(textCanvas([['BOOST', 40, '900 54px Arial'], ['TURBO TOWN', 105, '900 34px Arial'], ['GRIP+', 165, 'italic 900 52px Arial'], ['REV WORKS', 225, '900 36px Arial'], ['SPARKY', 285, '900 46px Arial'], ['ZOOM', 345, 'italic 900 56px Arial']], 256, 384, { bg: '#f3f1ec', color: '#22304a' }), 2.4, 3.2, 36.6, 1.8, z1 + 0.05);
    for (const [cx, w] of [[45, 8], [66, 9]]) { at('plain', '#8a2d1c', w + 0.4, 3, 0.16, cx, 1.75, z1 + 0.02); glassBox(w, 2.6, 0.12, cx, 1.75, z1 + 0.08); for (let i = 0; i < 7; i++) { const bx = cx - w / 2 + 0.9 + i * (w - 1.8) / 6; cyl('plain', '#1f6fe0', 0.17, 0.17, 0.95, bx, 1.05, z1 + 0.32, 0, 0, 0, 10); cyl('plain', '#f2f2f2', 0.172, 0.172, 0.16, bx, 1.42, z1 + 0.32); cyl('metal', '#c0c0c0', 0.05, 0.05, 0.2, bx, 1.66, z1 + 0.32); } at('plain', '#6b665e', w, 0.55, 0.6, cx, 0.3, z1 + 0.3); }
    at('plain', '#2a2c30', 4.6, 3.4, 0.2, 55, 1.7, z1 + 0.04); glassBox(1.9, 2.9, 0.14, 54, 1.55, z1 + 0.12); glassBox(1.9, 2.9, 0.14, 56, 1.55, z1 + 0.12); at('plain', '#c23a1e', 5.4, 0.16, 1.7, 55, 3.55, z1 + 0.85);
    box('asphalt', '#6b6a68', 28, -29.9, 84, -6, -0.2, 0.045); for (let i = 0; i < 6; i++) { const px = i < 3 ? 30.5 + i * 3.2 : 74 + (i - 3) * 3.2; line2(px, -29.4, px + 0.14, -26.6); }
  }
  function line2(x0, z0, x1, z1) { box('plain', '#efece4', x0, z0, x1, z1, 0.04, 0.062); }

  // ---------- Corner cafe (11.8 x 22.5 m, two corner towers, transom band, umbrellas) ----------
  { const [x0, z0, x1, z1] = S[24], cx = (x0 + x1) / 2, H = 4.8;
    box('clap', '#e3d5b5', x0, z0, x1, z1, 0, H); box('clap', '#e3d5b5', x0, z0 - 0.15, x1, z0 + 0.5, H, H + 1.15); box('plain', '#7a2e22', x0 - 0.12, z0 - 0.22, x1 + 0.12, z1, 3, 3.22); box('plain', '#4a3424', x0 - 0.15, z0 - 0.25, x1 + 0.15, z1 + 0.15, H - 0.12, H + 0.06);
    for (const tx of [x0 + 0.85, x1 - 0.85]) { box('clap', '#e3d5b5', tx - 0.95, z0 - 0.25, tx + 0.95, z0 + 1.65, 0, H + 1.9); put('shingle', new THREE.ConeGeometry(1.75, 1.35, 4, 1), '#4a3424', tx, H + 2.55, z0 + 0.7, 0, Math.PI / 4); ball('plain', '#7a2e22', 0.16, tx, H + 3.3, z0 + 0.7); windowOn('n', tx, H + 0.9, z0 - 0.25, 0.8, 0.8, '#7a2e22'); }
    for (let i = 0; i < 9; i++) glassBox(0.78, 0.62, 0.1, x0 + 2.4 + i * 0.9, 3.62, z0 - 0.02); for (let i = 0; i < 20; i++) glassBox(0.1, 0.62, 0.82, x1 + 0.02, 3.62, z0 + 2.4 + i);
    at('plain', '#5b3322', 4, 2.5, 0.14, cx - 2, 1.55, z0 - 0.02); glassBox(3.7, 2.1, 0.12, cx - 2, 1.6, z0 - 0.07);
    box('lit', '#6b3a18', cx + 0.6, z0 - 0.06, cx + 4, z0, 0.05, 2.9); at('plank', '#5b3322', 3.4, 1.05, 0.5, cx + 2.3, 0.55, z0 - 0.35); at('plain', '#efe3c4', 3.7, 0.1, 0.8, cx + 2.3, 1.12, z0 - 0.42);
    for (const [zz, w] of [[20, 5], [27, 5]]) { at('plain', '#5b3322', 0.14, 1.9, w + 0.3, x1 + 0.02, 1.75, zz); glassBox(0.12, 1.6, w, x1 + 0.07, 1.75, zz); }
    const plaque = textCanvas([['CORNER CAFÉ', 66, '800 78px Georgia, serif'], ['MARKET · SANDWICHES · PIE', 128, '700 34px Georgia, serif']], 720, 160, { bg: '#efe3c4', color: '#3b2412' }); board(plaque, 6.6, 1.45, cx, H + 0.62, z0 - 0.17, Math.PI); board(plaque, 7.4, 1.6, x1 + 0.04, H - 0.05 + 1.1, 25, Math.PI / 2); box('plain', '#4a3424', x1 - 0.2, 21, x1, 29, H, H + 2.05);
    T.tuna = board(textCanvas([['TUNA', 64, '900 92px Arial']], 300, 128, { color: '#ff4a5a', glow: '#ff2030' }), 1.9, 0.8, cx - 2, 2.05, z0 - 0.16, Math.PI, true); board(textCanvas([['TUNA', 64, '900 92px Arial']], 300, 128, { color: '#ff4a5a', glow: '#ff2030' }), 2.6, 1.1, x1 + 0.16, 1.9, 20, Math.PI / 2, true);
    for (const [ux, uz, c] of [[27.4, 17.5, '#b5532f'], [27.4, 23.5, '#efe0bd']]) { cyl('plank', '#8d6a43', 0.05, 0.05, 2.7, ux, 1.35, uz); cyl('plain', c, 0.06, 1.65, 0.65, ux, 2.65, uz, 0, 0, 0, 8); cyl('plain', '#f3ede0', 0.55, 0.55, 0.06, ux, 0.78, uz); for (const o of [-0.95, 0.95]) { at('plank', '#7b5636', 0.45, 0.06, 0.45, ux + o, 0.46, uz); at('plank', '#7b5636', 0.05, 0.6, 0.45, ux + o * 1.2, 0.75, uz); } }
    box('asphalt', '#66656a', 29.5, 6, 62, 35, -0.2, 0.045); box('plain', walk, 24, 9, 29.5, 36, -0.2, 0.05); box('plain', '#b9b0a2', 30, 35, 62, 35.6, 0, 1);
  }

  // ---------- Crew house (10 x 15 m, 10.4 m to the ridge), white with a big front gable ----------
  const hx = -51, bulbs = [];
  { const white = '#f1ebdf', trim = '#fbf8f2', x0 = -56, x1 = -46, z0 = 21.6, z1 = 37, F = 0.8, H = 7.0;
    box('grass', '#7f8a45', -57.6, 10.8, -38.4, 61.6, 0, 0.09); box('plain', '#ded7cc', -56.4, 10, -53, 10.8, 0, 0.85); box('plain', '#ded7cc', -49.4, 10, -38.4, 10.8, 0, 0.85);
    box('plain', '#c0b6a6', -53, 9, -49.4, 18.4, 0, 0.1);
    box('brick', '#8e6a58', x0, z0, x1, z1, 0, F); box('clap', white, x0, z0, x1, z1, F, H); box('plain', trim, x0 - 0.08, z0 - 0.08, x1 + 0.08, z1 + 0.08, 4.05, 4.25);
    gable('clap', white, 10, 3.4, 15.3, hx, H, 29.3); roof('#6b4a36', 10, 3.4, 15.4, hx, H, 29.3, 0, 'shingle', 0.24, 0.85);
    gable('shingle', '#e6ddcc', 6.6, 2.2, 0.1, hx, H + 0.35, z0 - 0.06);
    for (const s of [-1, 1]) for (const o of [1.2, 3.1, 4.7]) { at('plain', trim, 0.14, 0.14, 0.9, hx + s * o, H + 3.4 - o * 0.68 - 0.3, z0 - 0.45); at('plain', trim, 0.12, 0.12, 0.95, hx + s * o, H + 3.4 - o * 0.68 - 0.62, z0 - 0.36, 0.75); }
    windowOn('n', hx - 0.95, 5.65, z0, 1.35, 1.85); windowOn('n', hx + 0.95, 5.65, z0, 1.35, 1.85); windowOn('n', hx, 8.6, z0 - 0.06, 0.8, 0.9);
    // Porch: own little gable, two round columns, oxblood steps.
    const px = -52.3; box('plain', '#a9907c', px - 3.5, 18.6, px + 3.5, z0, 0, F); box('plain', trim, px - 3.6, 18.5, px + 3.6, z0, 3.75, 4.1); gable('clap', white, 7.2, 1.35, 3.1, px, 4.1, 20.05); roof('#6b4a36', 7.2, 1.35, 3.1, px, 4.1, 20.05, 0, 'shingle', 0.18, 0.4);
    for (const s of [-1, 1]) { cyl('plain', trim, 0.19, 0.22, 2.5, px + s * 3, 2.5, 18.95, 0, 0, 0, 16); at('plain', trim, 0.62, 0.24, 0.62, px + s * 3, 3.65, 18.95); at('plain', trim, 0.56, 0.16, 0.56, px + s * 3, 1.3, 18.95); at('plain', trim, 0.5, 0.45, 0.5, px + s * 3, 1.0, 18.95); }
    for (const [a, b] of [[px - 3.2, px + 0.1], [px + 2.1, px + 3.2]]) { box('plain', trim, a, 18.8, b, 18.9, 1.5, 1.6); for (let x = a + 0.15; x < b; x += 0.28) box('plain', trim, x, 18.82, x + 0.07, 18.88, F, 1.5); }
    for (let i = 0; i < 4; i++) box('plain', '#8e4a3a', px + 0.2, 18.6 - (i + 1) * 0.38, px + 2, 18.6 - i * 0.38, 0, F - (i + 0.2) * 0.2); for (const s of [0, 2]) box('plain', '#8e4a3a', px + s - 0.05, 16.9, px + s + 0.25, 18.6, 0, 0.95);
    at('plain', '#5d3a28', 1.05, 2.15, 0.12, px + 1.1, F + 1.08, z0 - 0.04); at('plain', trim, 1.35, 2.35, 0.08, px + 1.1, F + 1.15, z0 - 0.01); windowOn('n', px - 1.5, 2.35, z0, 2.6, 1.7); for (let i = 0; i < 7; i++) glassBox(0.32, 0.3, 0.1, px - 2.55 + i * 0.35, 3.45, z0 - 0.06); ball('lit', '#ffe2a8', 0.14, px + 0.2, 3.62, 20);
    // Side bay with its own small roof, side windows, chimney, back stoop.
    box('clap', white, -46, 22.6, -44.6, 27, F, 4); box('shingle', '#6b4a36', -46.1, 22.3, -44.3, 27.3, 4, 4.3); windowOn('e', -44.6, 2.4, 24.8, 2.2, 1.6); windowOn('n', -45.3, 2.4, 22.6, 0.8, 1.6);
    for (const y of [2.4, 5.6]) for (const z of [30, 33.8]) { windowOn('e', x1, y, z, 1.2, 1.7); windowOn('w', x0, y, z - (y > 3 ? 0 : 5), 1.2, 1.7); } box('brick', '#8f5743', -47.6, 33.6, -46.6, 34.8, H, 11.2);
    windowOn('s', hx - 2.4, 2.4, z1, 1.6, 1.4); windowOn('s', hx - 2.4, 5.6, z1, 2.4, 1.6); windowOn('s', hx + 2.2, 5.6, z1, 1.4, 1.6); at('plain', '#6a4632', 1, 2.1, 0.12, hx + 1.6, F + 1.05, z1 + 0.05); for (let i = 0; i < 4; i++) box('plain', trim, hx + 0.6, z1 + i * 0.36, hx + 2.6, z1 + (i + 1) * 0.36 + 0.02, 0, F - i * 0.2);
    // Driveway.
    box('plain', '#bcae9e', -66.4, 5.8, -58.6, 60, -0.1, 0.06); box('plain', '#d0c7ba', -58.4, 10, -57.8, 37, 0, 0.55); box('plain', '#d0c7ba', -67.4, 10, -66.8, 18, 0, 0.55); for (let i = 0; i < 9; i++) ball('plain', i % 3 ? '#6f8242' : '#c96f92', 0.35, -58.1, 0.75, 11 + i * 1.1);
    for (let z = 14; z < 50; z += 6) box('plain', '#998b7b', -66.4, z, -58.6, z + 0.07, 0, 0.065);
  }
  // ---------- The garage out back: weathered boards, plank doors with Z braces, lamp, hoop; the black Charger inside ----------
  const doors = [];
  { const w = '#b8afa4', x0 = -67.5, x1 = -57.3, z0 = 50, z1 = 60.4, H = 3.7, cx = (x0 + x1) / 2;
    box('clap', w, x0, z0, x0 + 0.25, z1, 0, H); box('clap', w, x1 - 0.25, z0, x1, z1, 0, H); box('clap', w, x0, z1 - 0.25, x1, z1, 0, H); box('clap', w, x0, z0, x0 + 2.2, z0 + 0.25, 0, H); box('clap', w, x1 - 2.2, z0, x1, z0 + 0.25, 0, H); box('clap', w, x0, z0, x1, z0 + 0.25, 3, H);
    gable('clap', w, 10.2, 1.9, 0.25, cx, H, z0 + 0.13); gable('clap', w, 10.2, 1.9, 0.25, cx, H, z1 - 0.13); roof('#8a7a6c', 10.2, 1.9, 10.4, cx, H, (z0 + z1) / 2, 0, 'rib', 0.12, 0.5);
    box('plank', '#6b4630', x0 + 0.25, z1 - 0.3, x1 - 0.25, z1 - 0.26, 0, H); box('plank', '#6b4630', x0 + 0.25, z0 + 0.3, x0 + 0.29, z1, 0, H); box('plank', '#6b4630', x1 - 0.29, z0 + 0.3, x1 - 0.25, z1, 0, H); box('plank', '#5a3b28', x0, z0 + 0.2, x1, z1, 0.02, 0.075);
    // Inside: trophy shelf, green bench, wrenches, red bench, cans.
    for (const y of [1.3, 1.9]) { at('plank', '#7b5636', 0.4, 0.06, 6, x0 + 0.5, y, 56); for (let i = 0; i < 6; i++) { cyl('metal', '#e0b03a', 0.09, 0.04, 0.24, x0 + 0.5, y + 0.3, 53.6 + i); cyl('metal', '#e0b03a', 0.03, 0.08, 0.14, x0 + 0.5, y + 0.1, 53.6 + i); } }
    at('plain', '#5e6b3a', 0.8, 0.08, 5, x1 - 0.75, 0.95, 56.5); at('plank', '#6b4a30', 0.7, 0.85, 4.8, x1 - 0.72, 0.48, 56.5); at('plain', '#c9b08a', 0.05, 1.1, 4.6, x1 - 0.32, 1.9, 56.5); for (let i = 0; i < 9; i++) at('metal', '#c8ccd0', 0.04, 0.3 + (i % 3) * 0.14, 0.07, x1 - 0.37, 1.95, 54.6 + i * 0.46);
    at('plain', '#8a1e1a', 2.4, 0.45, 0.8, cx + 2.3, 0.35, z1 - 0.8); at('plain', '#8a1e1a', 2.4, 0.7, 0.22, cx + 2.3, 0.85, z1 - 0.45); at('plain', '#2f6b4a', 0.9, 1.7, 0.7, cx - 3.6, 0.9, z1 - 0.75); for (let i = 0; i < 3; i++) at('plain', ['#a8261c', '#2f4a7a', '#a8261c'][i], 0.3, 0.42, 0.45, x1 - 0.7, 1.2, 54.6 + i * 0.6);
    for (let i = 0; i < 5; i++) { const g = new THREE.PlaneGeometry(0.34, 4.4); g.rotateX(-0.95); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(cx - 2.6 + i * 1.3, 1.9, 55 + (i % 2)); scene.add(m); }   // sun shafts
    // Gooseneck lamp, hoop.
    at('metal', '#2c2c2c', 0.06, 0.06, 0.7, cx - 2.6, 4.25, z0 - 0.3); cyl('metal', '#2c2c2c', 0.08, 0.32, 0.24, cx - 2.6, 4.1, z0 - 0.65); ball('lit', '#ffe2a8', 0.1, cx - 2.6, 3.98, z0 - 0.65); lamps.push([cx - 2.6, 3.9, z0 - 0.7]);
    at('plain', '#f4f1ea', 1.3, 0.9, 0.06, cx + 0.4, 4.55, z0 - 0.12); at('plain', '#c0392b', 0.5, 0.36, 0.07, cx + 0.4, 4.45, z0 - 0.13); put('metal', new THREE.TorusGeometry(0.24, 0.025, 6, 16), '#e2571e', cx + 0.4, 4.22, z0 - 0.42, Math.PI / 2); cyl('plain', '#f4f1ea', 0.23, 0.14, 0.34, cx + 0.4, 4.03, z0 - 0.42, 0, 0, 0, 8);
    // The two plank doors swing out on their hinges.
    for (const s of [-1, 1]) { const piv = new THREE.Group(), W2 = 2.9, parts = [], keep = bag.plank, tmp = []; bag.plank = tmp; at('plank', '#8d7663', W2, 2.95, 0.09, -s * W2 / 2, 1.5, 0); for (const y of [0.35, 2.65]) at('plank', '#6f5a4a', W2 - 0.1, 0.2, 0.07, -s * W2 / 2, y, -0.08); at('plank', '#6f5a4a', 3.4, 0.2, 0.07, -s * W2 / 2, 1.5, -0.08, 0, 0, s * 0.68); bag.plank = keep; parts.push(new THREE.Mesh(mergeGeometries(tmp), T.plank)); parts[0].castShadow = true; piv.add(parts[0]); piv.position.set(cx + s * W2, 0.06, z0 - 0.02); piv.userData.s = s; scene.add(piv); doors.push(piv); }
  }
  // ---------- Backyard: long plank table, odd chairs, food, barrel grill, string lights, chain-link fence, the crew ----------
  const crew = [];
  { const tx = -47.4, tz = 49.1; at('plank', '#9a8672', 7.4, 0.09, 1.25, tx, 0.86, tz); for (const o of [-2.4, 0, 2.4]) cyl('metal', '#9aa0a3', 0.42, 0.42, 0.75, tx + o, 0.44, tz, 0, 0, 0, 14);
    [[-2.6, '#e8c23a'], [-1.2, '#5f8f3a'], [0.3, '#c98a4a'], [1.7, '#e8c23a'], [2.8, '#a8552c']].forEach(([o, c], i) => { cyl('plain', i % 2 ? '#f3f3f3' : '#8d5f36', 0.3, 0.2, 0.16, tx + o, 0.99, tz, 0, 0, 0, 14); for (let k = 0; k < 5; k++) ball('plain', c, 0.1, tx + o + Math.cos(k * 1.26) * 0.14, 1.1, tz + Math.sin(k * 1.26) * 0.14, 0); });
    for (let i = 0; i < 8; i++) { const o = -3 + (i % 4) * 2, s = i < 4 ? -1 : 1; cyl('plain', '#fbfbfb', 0.17, 0.17, 0.03, tx + o, 0.92, tz + s * 0.4, 0, 0, 0, 14); cyl('plain', ['#ffcf5a', '#7ecbe8'][i % 2], 0.05, 0.05, 0.18, tx + o + 0.28, 0.99, tz + s * 0.36); }
    const shirt = ['#2b2b30', '#8c2f2a', '#e8e4da', '#3a5f8a', '#c9a23a', '#4a7a55'], skin = ['#c98f68', '#8a5a3c', '#e0b08a', '#a9714c'], hair = ['#1d1713', '#3a2417', '#0f0d0c', '#6b4526'];
    // The crew: simple round-headed people we made up, each its own small mesh so they can wave.
    const person = (x, z, ry, i, stand) => { const g = new THREE.Group(), P = {}, keep = bag.plain; bag.plain = []; const y = stand ? 0.42 : 0; if (stand) for (const s of [-1, 1]) cyl('plain', '#2f3a52', 0.09, 0.08, 0.85, s * 0.12, 0.45, 0); else for (const s of [-1, 1]) { at('plain', '#2f3a52', 0.17, 0.17, 0.5, s * 0.12, 0.56, 0.2); cyl('plain', '#2f3a52', 0.08, 0.07, 0.5, s * 0.12, 0.27, 0.42); }
      put('plain', new THREE.CapsuleGeometry(0.21, 0.36, 4, 10), shirt[i % 6], 0, 0.86 + y, 0); ball('plain', skin[i % 4], 0.17, 0, 1.4 + y, 0, 2); put('plain', new THREE.SphereGeometry(0.182, 12, 8, 0, 6.3, 0, i % 3 ? 1.6 : 1.1), hair[i % 4], 0, 1.42 + y, -0.02, -0.25); if (i % 2) put('plain', new THREE.CapsuleGeometry(0.1, 0.2, 3, 8), hair[i % 4], 0, 1.28 + y, -0.14); for (const s of [-1, 1]) ball('plain', '#1a1a1a', 0.02, s * 0.06, 1.43 + y, 0.16, 0); cyl('plain', skin[i % 4], 0.05, 0.05, 0.42, -0.26, 0.92 + y, 0.1, -0.5);
      const body = new THREE.Mesh(mergeGeometries(bag.plain), T.plain); bag.plain = []; cyl('plain', skin[i % 4], 0.05, 0.05, 0.44, 0, 0.2, 0); ball('plain', skin[i % 4], 0.065, 0, 0.45, 0); P.arm = new THREE.Mesh(mergeGeometries(bag.plain), T.plain); P.arm.position.set(0.25, 1.12 + y, 0); bag.plain = keep; body.castShadow = true; g.add(body, P.arm); g.position.set(x, 0.09, z); g.rotation.y = ry; g.userData = { arm: P.arm, i, y: 0.09 }; scene.add(g); crew.push(g); };
    const seat = (x, z, ry, i) => { const m = i % 3 === 0 ? 'plank' : 'plain', c = ['#7b5636', '#5f8a62', '#c9a878'][i % 3]; at(m, c, 0.52, 0.06, 0.5, x, 0.55, z); at(m, c, 0.52, 0.62, 0.06, x, 0.9, z + (ry ? 0.27 : -0.27)); for (const a of [-0.22, 0.22]) for (const b of [-0.2, 0.2]) at('plain', '#8f9396', 0.04, 0.5, 0.04, x + a, 0.3, z + b); };
    [-3, -1, 1, 3].forEach((o, i) => { seat(tx + o, tz - 1.25, 0, i); if (i !== 1) person(tx + o, tz - 1.25, 0, i); seat(tx + o, tz + 1.25, 1, i + 1); if (i !== 2) person(tx + o, tz + 1.25, Math.PI, i + 3); });
    person(-41, 55.6, -2.6, 0, true);
    // Half-barrel grill.
    cyl('metal', '#2a2522', 0.45, 0.45, 1.5, -41.6, 0.95, 57, 0, 0, Math.PI / 2, 16); at('plain', '#c98a4a', 1.2, 0.05, 0.5, -41.6, 1.42, 57); at('lit', '#ff7a2a', 1.25, 0.03, 0.62, -41.6, 1.37, 57); for (const s of [-0.55, 0.55]) at('metal', '#4a4440', 0.07, 0.7, 0.7, -41.6 + s, 0.4, 57); at('metal', '#2a2522', 1.5, 0.75, 0.05, -41.6, 1.75, 57.45, 0.35);
    // String lights zig-zag from the garage eave to the house and the fence.
    const pts = [[-57.4, 3.9, 51], [-45, 5.2, 37.4], [-57.4, 3.9, 56], [-38.2, 3.7, 44], [-57.4, 3.9, 60], [-38.2, 3.7, 53], [-46, 3.4, 61.6]]; for (const p of [pts[3], pts[5], pts[6]]) cyl('plank', '#7b6047', 0.05, 0.06, p[1], p[0], p[1] / 2, p[2]);
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; wire(...a, ...b, 0.9, '#22201e', 0.014); for (let k = 1; k < 13; k++) { const t = k / 13; bulbs.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * 0.9 - 0.07, a[2] + (b[2] - a[2]) * t]); } }
    bulbs.forEach(b => ball('lit', '#ffe6b8', 0.075, ...b, 1));
    // Fences.
    const link = tex(cv(64, 64, (x) => { x.strokeStyle = '#c8ccd0'; x.lineWidth = 3; for (const [a, b, c, d] of [[0, 32, 32, 0], [32, 0, 64, 32], [64, 32, 32, 64], [32, 64, 0, 32]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } }), true); const fm = new THREE.MeshStandardMaterial({ map: link, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.6 });
    const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(L, 1.7), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * L * 2.2, uv.getY(i) * 3.8); const m = new THREE.Mesh(g, fm); m.position.set((x0 + x1) / 2, 0.95, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); scene.add(m); for (let t = 0; t <= L; t += 3) cyl('metal', '#a7acaf', 0.035, 0.035, 1.85, x0 + (x1 - x0) * t / L, 0.92, z0 + (z1 - z0) * t / L); };
    fence(-70, 61.9, -38, 61.9); fence(-38, 62, -38, 10); box('plank', '#8b725c', -70.3, 10, -69.9, 62, 0, 1.7); tree(-41, 41, '#6f8f45', 1.2); [[-36, 64], [-60, 66]].forEach(p => palm(p[0], p[1], 13));
  }

  // ---------- Night strip: start line, crowd barriers, neon ----------
  { const [px, pz] = PLACES.race.pad; for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) box('plain', (i + k) % 2 ? '#111' : '#f5f5f5', px + k * 0.9 - 0.9, pz - 6 + i, px + k * 0.9, pz - 5 + i, 0, 0.03);
    for (const z of [-117.6, -102.4]) at('metal', '#33363d', 0.5, 7, 0.5, px - 3, 3.5, z); at('metal', '#33363d', 0.6, 1.7, 15.8, px - 3, 7, pz); const ban = cv(1024, 110, (x, w, h) => { for (let r = 0; r < 2; r++) for (let c = 0; c < 38; c++) { x.fillStyle = (r + c) % 2 ? '#111' : '#fff'; x.fillRect(c * 27, r * 55, 27, 55); } x.fillStyle = '#e8501f'; x.fillRect(300, 0, 424, h); x.fillStyle = '#fff'; x.font = '900 78px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NIGHT STRIP', w / 2, h / 2 + 5, 400); });
    board(ban, 15.4, 1.65, px - 2.66, 7, pz, Math.PI / 2); board(ban, 15.4, 1.65, px - 3.34, 7, pz, -Math.PI / 2);
    [['TIRES', '#00e5ff', -86], ['TUNERS', '#ff2d95', -60], ['24 HR WASH', '#ffd400', -20], ['TURBO', '#7cff4f', 26], ['DRIFT CLUB', '#00e5ff', 62]].forEach(([t, c, x]) => board(textCanvas([[t, 64, '900 84px Arial']], 640, 128, { color: c, glow: c }), 8.5, 1.7, x, 5.6, -101.2 - 0.2, Math.PI, true));
    for (let i = 0; i < 14; i++) { const x = -98 + i * 5.4; if (Math.abs(x - px + 3) < 3) continue; at('plain', i % 2 ? '#d9d9d9' : '#d8402a', 2.1, 0.8, 0.5, x, 0.4, -117.4); }
  }
  // ---------- Railway and desert strip ----------
  { box('plain', '#8b7f72', -300, RAIL_Z - 2.6, -6, RAIL_Z + 2.6, -0.3, 0.06); box('plain', '#8b7f72', 6, RAIL_Z - 2.6, 300, RAIL_Z + 2.6, -0.3, 0.06); for (let x = -160; x < 160; x += 1.6) if (Math.abs(x) > 6.5) box('plank', '#5a4632', x, RAIL_Z - 1.4, x + 0.35, RAIL_Z + 1.4, 0, 0.1); for (const o of [-0.72, 0.72]) box('metal', '#9a9ea3', -300, RAIL_Z + o - 0.05, 300, RAIL_Z + o + 0.05, 0, 0.13); box('plank', '#6b5642', -6, RAIL_Z - 1.7, 6, RAIL_Z + 1.7, 0, 0.07);
    for (const s of [-1, 1]) { const x = s * 7, z = RAIL_Z + s * 7.4; cyl('metal', '#e8e8e8', 0.08, 0.08, 3.6, x, 1.8, z); for (const r of [0.8, -0.8]) at('plain', '#fafafa', 1.7, 0.24, 0.05, x, 3.4, z, 0, 0, r); }
    box('asphalt', '#8c8378', -62, -262, 62, -164, -0.3, 0.012); const sl = (a, b, c, d) => line('#efe9da', a, b, c, d); for (let z = -250; z < -170; z += 9) { sl(-9.2, z, -9, z + 5); sl(9, z, 9.2, z + 5); } sl(-62, -164.3, -7, -164); sl(7, -164.3, 62, -164);
    for (const r of RAMPS) { const a = Math.atan2(r.h, r.l), L = Math.hypot(r.h, r.l); at('plank', '#b98a55', r.w, 0.14, L, r.x, r.h / 2, r.z, a); for (const s of [-1, 1]) { at('plain', '#e8501f', 0.24, 0.16, L, r.x + s * (r.w / 2 - 0.1), r.h / 2 + 0.03, r.z, a); at('metal', '#5a5d63', 0.15, r.h, 0.15, r.x + s * 3, r.h / 2, r.z - r.l / 2 + 0.2); at('metal', '#5a5d63', 0.12, r.h * 0.5, 0.12, r.x + s * 3, r.h / 4, r.z); } for (let i = 0; i < 3; i++) for (const s of [-1, 1]) at('plain', '#ffd400', 1.7, 0.03, 0.4, r.x + s * 0.6, r.h * (0.22 + i * 0.25) + 0.12, r.z + r.l / 2 - r.l * (0.22 + i * 0.25), a, s * 0.6); }
    for (const b of S.slice(-2)) { box('rib', '#b8c0c4', ...b, 0, 6); put('rib', new THREE.CylinderGeometry(14, 14, 11.9, 20, 1, false, Math.PI / 2, Math.PI), '#a8b2b8', (b[0] + b[2]) / 2, 6, (b[1] + b[3]) / 2, Math.PI / 2, 0, 0); box('plain', '#4a4f55', b[0] + 5, b[3], b[2] - 5, b[3] + 0.1, 0, 5); }
    for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8; if (Math.abs(x) < 8) continue; cyl('metal', '#ddd', 0.03, 0.03, 2.6, x, 1.3, -163.3); at('plain', ['#e8501f', '#1f6fe0', '#ffd400'][i % 3], 0.9, 0.5, 0.03, x + 0.45, 2.3, -163.3); }
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 95 + rnd() * 90, x = Math.cos(a) * r, z = -215 + Math.sin(a) * r * 0.8; if (z > -152) continue; if (i % 3) { const s = 0.7 + rnd() * 0.5; cyl('plain', '#5f8048', 0.22 * s, 0.26 * s, 3.4 * s, x, 1.7 * s, z); at('plain', '#5f8048', 1.5 * s, 0.28 * s, 0.28 * s, x, 1.8 * s, z); for (const k of [-0.75, 0.75]) cyl('plain', '#5f8048', 0.15 * s, 0.15 * s, 1.1 * s, x + k * s, 2.3 * s, z); } else ball('plain', '#b08a62', 1.6 + rnd() * 2.4, x, 0.3, z, 0); }
    for (let i = 0; i < 16; i++) { const x = -330 + i * 44; put('plain', new THREE.ConeGeometry(38 + rnd() * 24, 26 + rnd() * 34, 5), i % 2 ? '#b8835c' : '#a87452', x, 8, -390 - rnd() * 30); }
  }

  // ---------- Merge the town ----------
  Object.entries(bag).forEach(([m, l]) => { if (!l.length) return; l.forEach(g => { for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); g.morphAttributes = {}; });
    const me = new THREE.Mesh(mergeGeometries(l), T[m]); l.forEach(g => g.dispose()); me.castShadow = !['grass', 'asphalt', 'lit', 'glass'].includes(m); me.receiveShadow = m !== 'lit'; me.matrixAutoUpdate = false; scene.add(me); });

  // ---------- Sky dome with a downtown skyline and hills; lights ----------
  const skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 a, b, c; varying vec3 p; void main(){ float h = max(p.y, 0.0); vec3 k = mix(c, b, smoothstep(0.0, 0.22, h)); k = mix(k, a, smoothstep(0.18, 0.75, h)); gl_FragColor = vec4(k, 1.0);\n#include <colorspace_fragment>\n }' })); dome.renderOrder = -3; scene.add(dome);
  // Skyline cards to the south-east (behind the backyard, as in the barbecue scene); windows light up at night.
  const city = (on) => cv(1024, 256, (x) => { seed = 91; for (let X = 0; X < 1024;) { const w = 26 + rnd() * 46, mid = 1 - Math.abs(X - 520) / 560, h = 30 + rnd() * 50 + mid * mid * 150 * rnd(); if (!on) { x.fillStyle = rnd() < 0.5 ? '#8f97a8' : '#7f8799'; x.fillRect(X, 256 - h, w, h); } else rnd(); for (let y = 256 - h + 6; y < 250; y += 9) for (let q = X + 4; q < X + w - 5; q += 8) { const r = rnd(); if (on && r < 0.4) { x.fillStyle = r < 0.3 ? '#ffd58a' : '#9fe6ff'; x.fillRect(q, y, 4, 5); } } X += w + rnd() * 6; } });
  const skyline = new THREE.Mesh(new THREE.CylinderGeometry(560, 560, 125, 24, 1, true, -0.75, 1.5), new THREE.MeshBasicMaterial({ map: tex(city(false)), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })); skyline.position.y = 50; skyline.renderOrder = -2; skyline.scale.x = -1; scene.add(skyline);
  const skyLit = new THREE.Mesh(skyline.geometry, new THREE.MeshBasicMaterial({ map: tex(city(true)), transparent: true, opacity: 0, side: THREE.BackSide, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); skyLit.position.y = 50; skyLit.renderOrder = -1; skyLit.scale.x = -1; scene.add(skyLit);
  skyline.material.side = skyLit.material.side = THREE.DoubleSide;
  const hemi = new THREE.HemisphereLight(); scene.add(hemi); const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 170 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06; scene.add(sun, sun.target);
  const glowT = tex(radial('rgba(255,236,190,1)', 'rgba(255,190,90,0)'));
  const halo = (list, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: glowT, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: '#ffd9a0', toneMapped: false })); scene.add(m); return m; };
  const haloL = halo(lamps, 4.5), haloB = halo(bulbs, 0.9);
  // Pools of lamp light on the ground: one instanced plane.
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: '#8a6a3a' }), lamps.length + 3); const O = new THREE.Object3D();
  [...lamps, [-47, 0, 49], [-47, 0, 55], [18, 0, 11]].forEach((l, i) => { O.position.set(l[0], 0.12, l[2]); O.updateMatrix(); pools.setMatrixAt(i, O.matrix); }); pools.frustumCulled = false; scene.add(pools);
  const yard = new THREE.PointLight('#ffc27a', 0, 26, 1.4); yard.position.set(-50, 4.2, 49); scene.add(yard); const bay = new THREE.PointLight('#ffd9a8', 0, 14, 1.2); bay.position.set(-62.4, 3.2, 54); scene.add(bay);

  // ---------- Cars: the same real models as Quest Race ----------
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const blobT = tex(radial('rgba(0,0,0,.6)', 'rgba(0,0,0,0)'));
  const blob = () => { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.4), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.y = 0.035; return b; };
  async function car(spec, shadow) { const gl = await loader.loadAsync(base + 'img/race3d/' + spec.id + '.glb'); const g = prepare(THREE, gl.scene, spec.id, spec.paint, spec.look); g.traverse(o => { if (o.isMesh) { o.castShadow = !!shadow; o.frustumCulled = true; } }); const out = new THREE.Group(); out.add(g); out.userData.body = g; out.add(blob()); scene.add(out); return out; }
  const spec = opts.car, others = [{ id: 'charger', paint: 'black', look: 'movie' }, { id: 'nsx', paint: 'orange' }, { id: 'eclipse', paint: 'lime', look: 'street' }, { id: 'r34', paint: 'silver', look: 'street' }, { id: 'rx7', paint: 'red' }];
  let me; try { me = await car(spec, true); } catch (e) { dispose(); throw e; }
  // The town's own cars are dressing: the drive starts at once and they arrive when they have loaded.
  let gone = false; const traffic = [];
  const rest = (async () => { for (const s of others) { let c; try { c = await car(s, false); } catch (e) { continue; } if (gone) return;
    const set = (x, z, h, y = 0) => { c.position.set(x, y, z); c.rotation.y = -h; };
    if (s.id === 'charger') set(-62.4, 55.4, 0, 0.07);
    else if (s.id === 'nsx') { c.children[1].visible = false; const b = c.userData.body, m = new THREE.Group(); // nose-down over the edge of the parts-store roof, on a steel strut
      c.remove(b); m.add(b); m.position.set(70.5, 8.9, -30.2); m.rotation.set(-0.74, Math.PI, 0, 'YXZ'); scene.add(m); scene.remove(c); checker(b); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.4), T.steel = new THREE.MeshStandardMaterial({ color: '#9ea3a8', metalness: 0.8, roughness: 0.35 })); st.position.set(70.5, 8.6, -32.2); st.rotation.x = -0.5; scene.add(st); }
    else if (s.id === 'eclipse') set(80.6, -26.4, 0); else if (s.id === 'r34') { set(-44, 5, Math.PI / 2); } else traffic.push(c); } })();
  // Black checks along the roof car's flanks, drawn as small panels in our own pattern.
  function checker(b) { const t = tex(cv(256, 64, (x) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 16; c++) if ((r + c) % 2 && c > r * 1.5) { x.fillStyle = '#111'; x.fillRect(c * 16, r * 16, 16, 16); } })), hw = (b.userData.width || 1.8) / 2 + 0.012; for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.42), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.4 })); m.rotation.y = s * Math.PI / 2; m.position.set(s * hw, 0.58, 0.55); b.add(m); } }
  const under = spec.neon && new THREE.Mesh(new THREE.PlaneGeometry(3, 5.4), new THREE.MeshBasicMaterial({ map: tex(radial(spec.neon, 'rgba(0,0,0,0)')), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); if (under) { under.rotation.x = -Math.PI / 2; under.position.y = 0.05; me.add(under); }
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(6, 13), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: '#fff2cf' })); beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.13, -8); me.add(beam);
  const flames = [-0.45, 0.45].map(x => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(radial('rgba(180,230,255,1)', 'rgba(40,120,255,0)')), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.position.set(x, 0.35, 2.4); s.visible = false; me.add(s); return s; });

  // ---------- Moving things: train, gates, cones, lug nuts, arrows ----------
  const train = new THREE.Group(); { const mk = (w, h, d, c, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); m.position.set(x, y, 0); m.castShadow = true; train.add(m); return m; };
    mk(15, 3, 3, '#c0392b', -7.5, 2.3); mk(4, 1.1, 2.9, '#2c3e50', -11, 4.3); mk(15, 0.35, 3.06, '#f2c230', -7.5, 1.9); mk(0.3, 1, 2.2, '#22303c', 0.05, 3); ['#2f6f9f', '#a5672f', '#3f7f4f', '#7a4a7f', '#b8a23a', '#2f6f9f'].forEach((c, i) => { mk(13.4, 3.2, 2.9, c, -23 - i * 14.6, 2.5); mk(13, 0.5, 2.4, '#26282c', -23 - i * 14.6, 0.75); }); train.position.set(-400, 0, RAIL_Z); scene.add(train); }
  const gates = [-1, 1].map(s => { const p = new THREE.Group(); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.1), new THREE.MeshStandardMaterial({ color: i % 2 ? '#ffffff' : '#d8301f' })); m.position.x = -s * (0.8 + i * 1.6); p.add(m); } p.position.set(s * 6.9, 1.1, RAIL_Z + s * 8.1); p.userData.s = s; p.rotation.z = -s * 1.35; scene.add(p); return p; });
  const flash = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: '#4d0f0c', toneMapped: false })); m.position.set(s * 7, 2.7, RAIL_Z + s * 7.7); scene.add(m); return m; });
  const coneG = mergeGeometries([[0.02, 0.17, 0.62, 0.36, '#ff6a13'], [0.09, 0.125, 0.13, 0.42, '#ffffff'], [0.26, 0.26, 0.05, 0.03, '#ff6a13']].map(([a, b, h, y, c]) => { const g = new THREE.CylinderGeometry(a, b, h, 12).toNonIndexed(), n = g.attributes.position.count, k = new THREE.Color(c), A = new Float32Array(n * 3); for (let i = 0; i < n; i++) A.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(A, 3)); g.translate(0, y, 0); return g; }));
  const cones = new THREE.InstancedMesh(coneG, T.plain, CONES.length); cones.frustumCulled = false; cones.castShadow = true; scene.add(cones);
  const nutS = new THREE.Shape(); for (let i = 0; i <= 6; i++) nutS[i ? 'lineTo' : 'moveTo'](Math.cos(i * 1.0472) * 0.55, Math.sin(i * 1.0472) * 0.55); const hole = new THREE.Path(); hole.absarc(0, 0, 0.27, 0, 6.2832, true); nutS.holes.push(hole);
  const nutG = new THREE.ExtrudeGeometry(nutS, { depth: 0.34, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); nutG.translate(0, 0, -0.17); const nutM = new THREE.MeshStandardMaterial({ color: '#ffc42e', metalness: 0.9, roughness: 0.2, emissive: '#b87800', emissiveIntensity: 0.6 });
  const nuts = layout.NUTS.map(([x, z]) => { const m = new THREE.Mesh(nutG, nutM); m.position.set(x, 1.15, z); scene.add(m); return m; });
  const arrG = new THREE.ShapeGeometry(new THREE.Shape([[-1.1, 0.35], [0, -0.8], [1.1, 0.35], [1.1, 0.95], [0, -0.15], [-1.1, 0.95]].map(p => new THREE.Vector2(p[0], -p[1])))); arrG.rotateX(-Math.PI / 2);
  const arrows = new THREE.InstancedMesh(arrG, new THREE.MeshBasicMaterial({ color: '#ffd400', transparent: true, opacity: 0.95, side: THREE.DoubleSide, toneMapped: false }), 26); arrows.frustumCulled = false; scene.add(arrows);

  // ---------- Task things: letter bays, bottles, letters, green mat ----------
  const taskG = new THREE.Group(); scene.add(taskG); let taskThings = [];
  const card = (t, c = '#ffffff', ink = '#16213a', edge = '#ffb300') => tex(cv(256, 256, (x) => { x.fillStyle = c; x.strokeStyle = edge; x.lineWidth = 16; x.beginPath(); x.roundRect ? x.roundRect(14, 14, 228, 228, 44) : x.rect(14, 14, 228, 228); x.fill(); x.stroke(); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${t.length > 3 ? 74 : t.length > 2 ? 96 : t.length > 1 ? 120 : 164}px "Andika", "Comic Sans MS", system-ui, sans-serif`; x.fillText(t, 128, 138); }));
  const sprite = (map, s, x, y, z) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, fog: false })); m.scale.set(s, s, 1); m.position.set(x, y, z); taskG.add(m); return m; };
  function clearTask() { taskG.traverse(o => { if (o === taskG) return; if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); if (o.material !== T.plain) o.material.dispose(); } }); taskG.clear(); taskThings = []; }
  function setTask(t) {
    clearTask(); if (!t) return;
    if (t.kind === 'park') t.bays.forEach(b => { if (!b.on) return; const shine = t.show && b.key === t.q.answer; const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 9), new THREE.MeshBasicMaterial({ map: tex(cv(256, 384, (x, w, h) => { x.fillStyle = shine ? 'rgba(255,213,79,.85)' : 'rgba(255,255,255,.22)'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16); })), transparent: true, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(b.x, 0.075, b.z); taskG.add(fl); taskThings.push({ m: sprite(card(b.text), 3, b.x, 3.1, b.z + 4), y: 3.1, i: b.x }); });
    else if (t.kind === 'parts') { const parts = () => { const g = new THREE.Group(); [[0.34, 0.34, 1.3, 0.8, '#1f6fe0'], [0.35, 0.35, 0.25, 1.28, '#f4f4f4'], [0.12, 0.34, 0.3, 1.58, '#1f6fe0'], [0.1, 0.1, 0.25, 1.8, '#cfd3d6']].forEach(([a, b, h, y, c]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 16), new THREE.MeshStandardMaterial({ color: c, metalness: 0.4, roughness: 0.25, emissive: c, emissiveIntensity: 0.15 })); m.position.y = y; g.add(m); }); return g; };
      t.bottles.forEach((b, i) => { const g = parts(); g.position.set(b.x, 0, b.z); taskG.add(g); taskThings.push({ m: g, y: 0.05, i, b, spin: true }); });
      const [px, pz] = PLACES.edge.pad, mat = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), new THREE.MeshBasicMaterial({ map: tex(cv(256, 256, (x) => { x.fillStyle = 'rgba(46,190,90,.8)'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#eafff0'; x.lineWidth = 14; x.strokeRect(10, 10, 236, 236); x.beginPath(); x.lineWidth = 26; x.moveTo(70, 132); x.lineTo(112, 176); x.lineTo(190, 84); x.stroke(); })), transparent: true, depthWrite: false })); mat.rotation.x = -Math.PI / 2; mat.position.set(px, 0.085, pz); taskG.add(mat); }
    else t.tokens.forEach((k, i) => taskThings.push({ m: sprite(card(k.c), 2.7, k.x, 2.1, k.z), y: 2.1, i, b: k }));
  }

  // ---------- Sparkles ----------
  const PN = 70, pPos = new Float32Array(PN * 3).fill(-99), pVel = [], pG = new THREE.BufferGeometry(); pG.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); const pts = new THREE.Points(pG, new THREE.PointsMaterial({ size: 0.55, map: glowT, color: '#ffd54f', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); pts.frustumCulled = false; scene.add(pts); let pLife = 0;
  function burst(x, z) { for (let i = 0; i < PN; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 5; pPos.set([x, 1.2, z], i * 3); pVel[i] = [Math.cos(a) * s, 3 + Math.random() * 6, Math.sin(a) * s]; } pLife = 1.1; }

  // ---------- Camera and frame ----------
  const camera = new THREE.PerspectiveCamera(60, 1, 0.15, 1300); let Wp = 1, Hp = 1, camH = null, shakeT = 0, mood = -1, T0 = 0;
  // Slow device: fewer pixels first, then no shadows, then fewer pixels again. Checked every 45 frames, never turned back up.
  let low = 0, slowN = 0, slowT = 0;
  function pace(ms) { if (!(ms > 0 && ms < 400)) return; slowT += ms; if (++slowN < 45) return; const avg = slowT / slowN; slowN = slowT = 0; if (avg < 30 || low >= 3) return;
    low++; if (low === 2) sun.castShadow = false; else { renderer.setPixelRatio(low === 1 ? Math.min(1, renderer.getPixelRatio()) : 0.7); resize(Wp, Hp); } }
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), wantP = new THREE.Vector3(), wantL = new THREE.Vector3();
  function resize(w, h) { Wp = w; Hp = h; renderer.setSize(w, h, false); camera.aspect = w / h; const hf = w < h ? 56 : 68; camera.fov = 2 * Math.atan(Math.tan(hf * Math.PI / 360) / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix(); }
  const C1 = new THREE.Color(), C2 = new THREE.Color(), mixC = (o, a, b, t) => o.copy(C1.set(a)).lerp(C2.set(b), t), lerp = (a, b, t) => a + (b - a) * t;
  function setMood(m) { const i = Math.min(1, Math.floor(m)), t = m - i, A = SKY[i], B = SKY[i + 1]; mixC(skyU.a.value, A.sky[0], B.sky[0], t); mixC(skyU.b.value, A.sky[1], B.sky[1], t); mixC(skyU.c.value, A.sky[2], B.sky[2], t); mixC(scene.fog.color, A.fog, B.fog, t);
    mixC(hemi.color, A.hemi[0], B.hemi[0], t); mixC(hemi.groundColor, A.hemi[1], B.hemi[1], t); hemi.intensity = lerp(A.hemi[2], B.hemi[2], t); mixC(sun.color, A.sun[0], B.sun[0], t); sun.intensity = lerp(A.sun[1], B.sun[1], t); sun.userData.d = new THREE.Vector3(...A.sun[2]).lerp(new THREE.Vector3(...B.sun[2]), t).normalize();
    const gl = lerp(A.glow, B.glow, t); T.glass.emissiveIntensity = gl * 0.75; T.win.emissiveIntensity = gl * 0.9; T.sign.emissiveIntensity = gl * 0.5; haloL.material.opacity = haloB.material.opacity = Math.min(1, gl * 0.7); pools.material.opacity = Math.min(1, gl * 0.62); yard.intensity = gl * 34; beam.material.opacity = Math.max(0, m - 1) * 0.35; scene.environmentIntensity = lerp(A.env, B.env, t); skyLit.material.opacity = Math.min(1, gl * 0.55);
    mixC(skyline.material.color, '#ffffff', m > 1 ? '#2a2a55' : '#c98f86', m > 1 ? m - 1 : m); if (m > 1) skyline.material.color.lerpColors(C1.set('#c98f86'), C2.set('#262650'), m - 1); }
  const inside = (x, z, p) => S.some((b, i) => (i < 15 || i > 18) && x > b[0] - p && x < b[2] + p && z > b[1] - p && z < b[3] + p);

  function render(g, dt) {
    T0 += dt;
    if (mood < 0) { mood = g.time; setMood(mood); } else if (Math.abs(mood - g.time) > 0.002) { mood += Math.sign(g.time - mood) * Math.min(Math.abs(g.time - mood), dt * 0.3); setMood(mood); }
    // The child's car: leans into turns, tips on ramps.
    me.position.set(g.x, g.y, g.z); me.rotation.set(0, -g.h, 0); const b = me.userData.body; const onRamp = RAMPS.some(r => Math.abs(g.x - r.x) < r.w / 2 && Math.abs(g.z - r.z) < r.l / 2 + 1); const tip = g.vy ? THREE.MathUtils.clamp(g.vy * 0.05, -0.22, 0.25) : onRamp && Math.cos(g.h) > 0.3 ? 0.18 : 0; b.rotation.x += (tip - b.rotation.x) * Math.min(1, dt * 9); b.rotation.z += (-g.steer * Math.min(1, Math.abs(g.v) / 10) * -0.055 - b.rotation.z) * Math.min(1, dt * 8);
    b.position.y = Math.sin(T0 * 30) * 0.004 * Math.min(1, Math.abs(g.v) / 5); me.children[1].visible = g.y < 0.6; flames.forEach((f, i) => { f.visible = g.boost > 0; const s = 0.6 + 0.25 * Math.sin(T0 * 40 + i); f.scale.set(s, s * 1.5, 1); });
    // Traffic: one car cruising round the north-east block, waiting when the child is in front of it.
    traffic.forEach(c => { const u = c.userData, L = [[3, -3], [3, -107], [107, -107], [107, -3]]; if (u.k === undefined) { u.k = 2; u.x = 107; u.z = -60; u.h = Math.PI; } const p = L[(u.k + 1) % 4], d = Math.hypot(p[0] - u.x, p[1] - u.z), a = Math.atan2(p[0] - u.x, -(p[1] - u.z)); const fx = u.x + Math.sin(u.h) * 6, fz = u.z - Math.cos(u.h) * 6, busy = Math.hypot(g.x - fx, g.z - fz) < 6.5; u.v = (u.v || 0) + ((busy ? 0 : 7) - (u.v || 0)) * Math.min(1, dt * 3); const da = Math.atan2(Math.sin(a - u.h), Math.cos(a - u.h)); u.h += da * Math.min(1, dt * 3); u.x += Math.sin(u.h) * u.v * dt; u.z -= Math.cos(u.h) * u.v * dt; if (d < 5) u.k++; c.position.set(u.x, 0, u.z); c.rotation.y = -u.h; });
    train.position.x = g.train.x > -259 ? g.train.x : -600; train.visible = g.z < -20; gates.forEach(p => { const w = g.train.closed ? 0 : 1.35; p.rotation.z += (-p.userData.s * w - p.rotation.z) * Math.min(1, dt * 3); }); flash.forEach((m, i) => m.material.color.set(g.train.closed && (Math.floor(T0 * 3) + i) % 2 ? '#ff2a1a' : '#4d0f0c'));
    g.cones.forEach((c, i) => { const t = c.hit ? g.t - c.hit : 0; if (c.hit) { const f = Math.min(t, 1.1); O.position.set(c.x + c.dx * f * 0.55, Math.max(0.15, 4.5 * f - 6 * f * f), c.z + c.dz * f * 0.55); O.rotation.set(f * 6, 0, f * 5); } else { O.position.set(c.x, 0.012, c.z); O.rotation.set(0, 0, 0); } O.scale.set(1.35, 1.35, 1.35); O.updateMatrix(); cones.setMatrixAt(i, O.matrix); }); cones.instanceMatrix.needsUpdate = true; O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1);
    nuts.forEach((m, i) => { m.visible = g.nuts[i].on; m.rotation.y = T0 * 2 + i; m.position.y = 1.15 + Math.sin(T0 * 2.5 + i) * 0.15; });
    // Yellow arrows running along the route.
    let n = 0; const P = g.path; if (P && P.length > 1) { let need = 7 - (T0 * 5) % 5; for (let i = 0; i < P.length - 1 && n < 26; i++) { const a = i ? P[i] : [g.x, g.z], q = P[i + 1], d = Math.hypot(q[0] - a[0], q[1] - a[1]); while (need < d && n < 26) { const t = need / d; O.position.set(a[0] + (q[0] - a[0]) * t, 0.14, a[1] + (q[1] - a[1]) * t); O.rotation.set(0, -Math.atan2(q[0] - a[0], -(q[1] - a[1])), 0); O.updateMatrix(); arrows.setMatrixAt(n++, O.matrix); need += 5; } need -= d; } } arrows.count = n; arrows.instanceMatrix.needsUpdate = true; O.rotation.set(0, 0, 0);
    taskThings.forEach(k => { k.m.visible = !k.b || k.b.on; k.m.position.y = k.y + Math.sin(T0 * 3 + k.i) * 0.12; if (k.spin) k.m.rotation.y = T0 * 1.5; });
    doors.forEach(d => { d.rotation.y += (d.userData.s * (g.doors ? 1.95 : 0) - d.rotation.y) * Math.min(1, dt * 1.6); }); bay.intensity = g.doors ? 28 : 0;
    const cheer = g.party > 0 && g.doors, honk = g.honk && g.t - g.honk < 1.6 && Math.hypot(g.x + 50, g.z - 48) < 40; crew.forEach(p => { const u = p.userData; u.arm.rotation.z = cheer || honk ? -2.6 + Math.sin(T0 * 9 + u.i) * 0.4 : -2.9 * 0 - 0.35 + 3.14 + Math.sin(T0 * 1.5 + u.i) * 0.08; p.position.y = u.y + (cheer ? Math.abs(Math.sin(T0 * 7 + u.i)) * 0.12 : 0); });
    if (T.tuna) T.tuna.material.opacity = Math.sin(T0 * 7) > 0.96 || Math.sin(T0 * 2.3) > 0.985 ? 0.25 : 1;
    if (pLife > 0) { pLife -= dt; for (let i = 0; i < PN; i++) { pVel[i][1] -= 12 * dt; for (let k = 0; k < 3; k++) pPos[i * 3 + k] += pVel[i][k] * dt; } pG.attributes.position.needsUpdate = true; pts.material.opacity = Math.max(0, pLife); } pts.visible = pLife > 0;
    // Camera: behind the car, closer when a wall is in the way; at the barbecue it swings round to show the yard and the garage.
    const snap = g.snap; if (snap) { g.snap = false; camH = null; if (mood !== g.time) { mood = g.time; setMood(mood); } }   // moved, not driven: cut straight to the new view
    camH = camH == null ? g.h : camH + Math.atan2(Math.sin(g.h - camH), Math.cos(g.h - camH)) * Math.min(1, dt * (g.v < -1 ? 1 : 3.4));
    const tall = Wp < Hp; let D = tall ? 8.6 : 7.8; while (D > 3.4 && inside(g.x - Math.sin(camH) * D, g.z + Math.cos(camH) * D, 0.5)) D -= 0.6;
    wantP.set(g.x - Math.sin(camH) * D, g.y + (tall ? 3.5 : 3.0) + (8.2 - D) * 0.3, g.z + Math.cos(camH) * D); wantL.set(g.x + Math.sin(camH) * 7, g.y + 1.1, g.z - Math.cos(camH) * 7);
    let rate = 7; if (g.doors && g.nextT > 0.6) { const k = g.nextT < 4.6; rate = 1.8; if (k) { wantP.set(-61.8, 2.3, 39); wantL.set(-62.4, 1.2, 55); } else { wantP.set(tall ? -58.4 : -57.4, tall ? 4.4 : 3.4, tall ? 39 : 42); wantL.set(-46.6, 1.1, 50); } me.visible = Math.hypot(camera.position.x - g.x, camera.position.z - g.z) > 5.2 || !k; } else me.visible = true;
    const f = pos.lengthSq() && !snap ? Math.min(1, dt * rate) : 1; pos.lerp(wantP, f); look.lerp(wantL, pos.lengthSq() ? Math.min(1, dt * rate * 1.3) : 1); if (f === 1) look.copy(wantL); camera.position.copy(pos); if (shakeT > 0) { shakeT -= dt; camera.position.y += Math.sin(T0 * 70) * shakeT * 0.25; } camera.lookAt(look);
    dome.position.set(camera.position.x, 0, camera.position.z); skyline.position.x = skyLit.position.x = camera.position.x; skyline.position.z = skyLit.position.z = camera.position.z;
    const sx = g.x + Math.sin(camH) * 22, sz = g.z - Math.cos(camH) * 22; sun.target.position.set(Math.round(sx / 2) * 2, 0, Math.round(sz / 2) * 2); sun.position.copy(sun.target.position).addScaledVector(sun.userData.d, 85);
    renderer.render(scene, camera);
  }
  function dispose() { gone = true; clearTask(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { Object.values(m).forEach(v => { if (v && v.isTexture) v.dispose(); }); m.dispose(); }); }); extra.forEach(t => t.dispose()); env.dispose(); pm.dispose(); sun && sun.shadow.dispose(); renderer.dispose(); }
  void spots;
  return { render, pace, level: () => low, resize, setTask, burst, shake: s => { shakeT = Math.max(shakeT, s); }, dispose, rest, renderer, scene, camera, view(p, l) { camera.position.set(...p); camera.lookAt(...l); dome.position.set(p[0], 0, p[2]); sun.target.position.set(l[0], 0, l[2]); sun.position.copy(sun.target.position).addScaledVector(sun.userData.d, 85); me.visible = true; renderer.render(scene, camera); }, mood(m) { mood = m; setMood(m); } };
}
