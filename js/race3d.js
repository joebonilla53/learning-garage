// Quest Race in live 3D (three.js r170, vendor/three): the real Sketchfab car models (js/car3d.js, img/race3d/*.glb)
// on a 3D road built from the same track data as the 2D renderer in js/racer.js. racer.js keeps all game rules,
// checkpoints and the HUD; this file only draws. Loaded on demand (dynamic import), so the rest of the app stays light.
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three/meshopt_decoder.module.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { prepare } from './car3d.js';

THREE.Cache.enabled = true;
const U = 10.5 / 2000;           // metres per game unit: the 3-lane road (2000 units) is 10.5 m wide
const RW = 1000 * U;              // road half-width in metres
const LANE = 2 / 3 * RW;

const LOOK = {
  city: { hemi: [0x8f86ff, 0x160d28, 0.75], sun: [0xb9c6ff, 0.9, [-0.4, 1, 0.6]], env: 0.55, exp: 1.05, fog: [0x2a1240, 45, 330], water: null },
  fuji: { hemi: [0xffd6b0, 0x3d6b35, 0.9], sun: [0xffc07a, 2.2, [0.5, 0.45, -1]], env: 0.85, exp: 1.0, fog: [0xf0a77e, 60, 380], water: null },
  coast: { hemi: [0xd8ecff, 0xe2cd98, 1.0], sun: [0xffffff, 2.4, [0.6, 1.2, 0.4]], env: 1.0, exp: 1.0, fog: [0xbfe3fb, 70, 420], water: 0x1f86c4 }
};

function canvasTex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function radial(size, inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
}

export async function create(opts) {
  const { canvas, world, W: col, segs, SEG, S, L, cars, wide } = opts;
  const look = LOOK[world];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = look.exp;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), tokenTex = new Map();   // tokenTex: checkpoint sign pictures, freed in dispose()
  const pm = new THREE.PMREMGenerator(renderer);
  const envTarget = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture; scene.environmentIntensity = look.env;
  scene.fog = new THREE.Fog(look.fog[0], look.fog[1], look.fog[2]);
  // Sky: a gradient behind everything (the horizon sits about 40% down the screen).
  { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
    col.sky.forEach((s, i) => g.addColorStop(i / (col.sky.length - 1) * 0.46, s)); g.addColorStop(0.5, col.fog); g.addColorStop(1, col.fog);
    x.fillStyle = g; x.fillRect(0, 0, 4, 512); scene.background = canvasTex(c); }
  const hemi = new THREE.HemisphereLight(look.hemi[0], look.hemi[1], look.hemi[2]); scene.add(hemi);
  const sun = new THREE.DirectionalLight(look.sun[0], look.sun[1]); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); sun.shadow.bias = -0.0004;
  scene.add(sun); scene.add(sun.target);
  const sunDir = new THREE.Vector3(...look.sun[2]).normalize();

  // ---------- Centre line of the road from the track's curves and hills ----------
  const N = segs.length, P = new Float32Array((N + 1) * 3), H = new Float32Array(N + 1);
  { let x = 0, z = 0, h = 0;
    for (let i = 0; i <= N; i++) {
      const s = segs[Math.min(i, N - 1)], y = (i < N ? s.p1.world.y : s.p2.world.y) * U;
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; H[i] = h;
      if (i < N) { h += s.curve / SEG; x += Math.sin(h) * SEG * U; z -= Math.cos(h) * SEG * U; }
    } }
  // The road is open, not a circle. Lap n is the same road moved and turned so that it starts where lap n - 1 ended.
  const LEN = N * SEG, laps = [{ x: 0, y: 0, z: 0, h: 0 }];
  function lap(n) {
    while (laps.length <= n) { const o = laps[laps.length - 1], c = Math.cos(o.h), s = Math.sin(o.h), x = P[N * 3], z = P[N * 3 + 2];
      laps.push({ x: o.x + x * c - z * s, y: o.y + P[N * 3 + 1], z: o.z + x * s + z * c, h: o.h + H[N] }); }
    return laps[n];
  }
  // Where game distance z is on the road: position, heading, right vector.
  const tmp = { p: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3(), h: 0 };
  function at(zg, out = tmp) {
    const n = Math.max(0, Math.floor(zg / LEN)), o = lap(n); zg -= n * LEN;
    const i = Math.max(0, Math.min(N - 1, Math.floor(zg / SEG))), t = zg / SEG - i, j = i + 1, c = Math.cos(o.h), s = Math.sin(o.h);
    const x = P[i * 3] + (P[j * 3] - P[i * 3]) * t, z = P[i * 3 + 2] + (P[j * 3 + 2] - P[i * 3 + 2]) * t;
    out.p.set(o.x + x * c - z * s, o.y + P[i * 3 + 1] + (P[j * 3 + 1] - P[i * 3 + 1]) * t, o.z + x * s + z * c);
    out.h = o.h + H[i] + (H[j] - H[i]) * t; out.up = Math.atan2(P[j * 3 + 1] - P[i * 3 + 1], SEG * U);   // up: the road's slope here
    out.f.set(Math.sin(out.h), 0, -Math.cos(out.h)); out.r.set(Math.cos(out.h), 0, Math.sin(out.h));
    return out;
  }
  const pt = (i, lat, up = 0) => [P[i * 3] + Math.cos(H[i]) * lat, P[i * 3 + 1] + up, P[i * 3 + 2] + Math.sin(H[i]) * lat];

  // ---------- Road, rumble strips, lane lines, verges, water ----------
  const track = new THREE.Group(); scene.add(track);   // the road and everything beside it, drawn again for the next lap
  const hex = h => new THREE.Color(h).convertSRGBToLinear();
  function ribbon(bands, mat) {
    // bands: [[latA, latB, colourForSeg(i) | null, up]]: one quad per band per segment, flat colours.
    const pos = [], colr = [], uv = [];
    for (let i = 0; i < N; i++) for (const [a, b, cf, up = 0] of bands) {
      const c = cf(i); if (!c) continue;
      const p1 = pt(i, a, up), p2 = pt(i, b, up), p3 = pt(i + 1, b, up), p4 = pt(i + 1, a, up);
      pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
      for (let k = 0; k < 6; k++) colr.push(c.r, c.g, c.b);
      const v0 = i * 0.18, v1 = v0 + 0.18, u0 = a / 6, u1 = b / 6;
      uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; track.add(m); return m;
  }
  const noise = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = 200 + Math.random() * 55; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const R = col.road.map(hex), RU = col.rumble.map(hex), G = col.grass.map(hex), LN = hex(col.lane);
  const band = Math.floor;
  ribbon([[-RW, RW, i => R[band(i / 3) % 2]]], new THREE.MeshStandardMaterial({ vertexColors: true, map: noise, roughness: world === 'city' ? 0.55 : 0.85, metalness: 0.05 }));
  ribbon([[-RW - 0.55, -RW, i => RU[band(i / 3) % 2], 0.01], [RW, RW + 0.55, i => RU[band(i / 3) % 2], 0.01],
          [-LANE / 2 - 0.08, -LANE / 2 + 0.08, i => band(i / 3) % 2 ? LN : null, 0.012], [LANE / 2 - 0.08, LANE / 2 + 0.08, i => band(i / 3) % 2 ? LN : null, 0.012]],
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  const verge = look.water ? [[-70, -RW - 0.55, i => G[band(i / 6) % 2], -0.02], [RW + 0.55, RW + 14, i => G[band(i / 6) % 2], -0.02]]
    : [[-90, -RW - 0.55, i => G[band(i / 6) % 2], -0.02], [RW + 0.55, 90, i => G[band(i / 6) % 2], -0.02]];
  ribbon(verge, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  if (look.water) {   // the sea on the right of the coast road
    const w = ribbon([[RW + 14, 420, i => hex('#1f86c4'), -0.6]], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.3 }));
    w.receiveShadow = false;
  }
  // Guard rails: a steel band on posts along both edges.
  const railMat = new THREE.MeshStandardMaterial({ color: world === 'city' ? 0x9aa0b4 : 0xd9dde3, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const pos = [];
    for (let i = 0; i < N; i++) { const a = pt(i, side * (RW + 1.1), 0.45), b = pt(i, side * (RW + 1.1), 0.8), c = pt(i + 1, side * (RW + 1.1), 0.8), d = pt(i + 1, side * (RW + 1.1), 0.45); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, railMat); m.frustumCulled = false; track.add(m);
  }

  // ---------- Roadside things (from the track's sprite list) ----------
  const groups = {}; segs.forEach((s, i) => s.sprites.forEach(sp => { (groups[sp.name] = groups[sp.name] || []).push([i, sp.x]); }));
  const place = (list, build) => list.forEach(([i, x]) => build(pt(i, x * RW), H[i], x));
  function instanced(geo, mat, list, fn) {
    const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
    list.forEach((it, k) => { fn(o, it); o.updateMatrix(); m.setMatrixAt(k, o.matrix); });
    m.frustumCulled = false; track.add(m); return m;
  }
  if (groups.rail) instanced(new THREE.BoxGeometry(0.16, 0.9, 0.16), new THREE.MeshStandardMaterial({ color: 0xcfd3da, roughness: 0.5 }), groups.rail,
    (o, [i, x]) => { const p = pt(i, Math.sign(x) * (RW + 1.2)); o.position.set(p[0], p[1] + 0.45, p[2]); o.rotation.set(0, -H[i], 0); });
  const glowTex = canvasTex(radial(128, 'rgba(255,240,210,1)', 'rgba(255,200,120,0)'));
  if (groups.lamp) {
    const list = groups.lamp, steel = new THREE.MeshStandardMaterial({ color: 0x3a3b46, metalness: 0.7, roughness: 0.4 });
    instanced(new THREE.CylinderGeometry(0.09, 0.13, 8, 8), steel, list, (o, [i, x]) => { const p = pt(i, x * RW * 0.82); o.position.set(p[0], p[1] + 4, p[2]); o.rotation.set(0, -H[i], 0); });
    instanced(new THREE.BoxGeometry(2.4, 0.12, 0.12), steel, list, (o, [i, x]) => { const p = pt(i, x * RW * 0.82 - Math.sign(x) * 1.2); o.position.set(p[0], p[1] + 7.9, p[2]); o.rotation.set(0, -H[i], 0); });
    instanced(new THREE.BoxGeometry(0.7, 0.14, 0.32), new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffe7b0, emissiveIntensity: 2 }), list,
      (o, [i, x]) => { const p = pt(i, x * RW * 0.82 - Math.sign(x) * 2.2); o.position.set(p[0], p[1] + 7.8, p[2]); o.rotation.set(0, -H[i], 0); });
    list.forEach(([i, x]) => { const p = pt(i, x * RW * 0.82 - Math.sign(x) * 2.2), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
      s.position.set(p[0], p[1] + 7.6, p[2]); s.scale.set(4, 4, 1); track.add(s); });
  }
  // Billboards for signs, palms and umbrellas use the same drawings as the 2D road.
  Object.keys(groups).filter(n => /^neon|palm|umbrella/.test(n)).forEach(n => {
    const spr = S[n]; if (!spr) return; const mat = new THREE.SpriteMaterial({ map: canvasTex(spr.img), fog: true, transparent: true, alphaTest: 0.05 });
    if (/^neon/.test(n)) { mat.toneMapped = false; }
    const h = /^neon/.test(n) ? 6 : n === 'palm' ? 9 : 2.6, w = h * spr.aspect;
    place(groups[n].map(([i, x]) => [i, x * (/^neon/.test(n) ? 1.45 : 1.25)]), (p, hd, x) => { const s = new THREE.Sprite(mat); s.center.set(0.5, 0); s.position.set(p[0], p[1], p[2]); s.scale.set(w, h, 1); track.add(s); });
  });
  if (groups.pine) {
    const list = groups.pine, green = new THREE.MeshStandardMaterial({ color: 0x245f30, roughness: 0.9, flatShading: true }), bark = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 1 });
    instanced(new THREE.CylinderGeometry(0.18, 0.25, 3, 6), bark, list, (o, [i, x]) => { const p = pt(i, x * RW * 1.25); o.position.set(p[0], p[1] + 1.5, p[2]); });
    [[3.2, 4.2, 4.0], [2.6, 3.6, 6.2], [1.8, 3.0, 8.2]].forEach(([r, h, y]) =>
      instanced(new THREE.ConeGeometry(r, h, 8), green, list, (o, [i, x]) => { const p = pt(i, x * RW * 1.25); o.position.set(p[0], p[1] + y, p[2]); o.rotation.set(0, i, 0); }));
  }
  if (groups.cherry) {
    const list = groups.cherry, pink = new THREE.MeshStandardMaterial({ color: 0xf6a5c6, roughness: 0.8, flatShading: true }), bark = new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 1 });
    instanced(new THREE.CylinderGeometry(0.2, 0.3, 4, 6), bark, list, (o, [i, x]) => { const p = pt(i, x * RW * 1.25); o.position.set(p[0], p[1] + 2, p[2]); });
    [[0, 5.2, 0, 2.6], [1.6, 4.6, 0.6, 1.9], [-1.5, 4.8, -0.4, 2.0], [0.4, 6.2, -0.8, 1.7]].forEach(([dx, y, dz, r]) =>
      instanced(new THREE.IcosahedronGeometry(r, 1), pink, list, (o, [i, x]) => { const p = pt(i, x * RW * 1.25); o.position.set(p[0] + dx, p[1] + y, p[2] + dz); o.rotation.set(i, i * 2, 0); }));
  }
  if (world === 'city') {
    // City blocks behind the lamps: lit windows (they glow at night).
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#1b1430'; x.fillRect(0, 0, 128, 256);
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let yy = 6; yy < 256; yy += 16) for (let xx = 6; xx < 128; xx += 14) { const on = rnd() < 0.42; x.fillStyle = on ? (((xx + yy) % 3) ? '#ffd27a' : '#7fe6ff') : '#2a2242'; x.fillRect(xx, yy, 8, 10); }
    const win = canvasTex(c); win.wrapS = win.wrapT = THREE.RepeatWrapping;
    const list = []; for (let i = 6; i < N; i += 9) for (const side of [-1, 1]) list.push([i, side, 14 + ((i * 7) % 30), 10 + ((i * 13) % 12)]);
    [[0, 1], [1, 2]].forEach(([k]) => {
      const sub = list.filter((_, n) => n % 2 === k), h0 = k ? 38 : 22, g = new THREE.BoxGeometry(12, h0, 12);
      const uvs = g.attributes.uv; for (let n = 0; n < uvs.count; n++) uvs.setXY(n, uvs.getX(n) * 2, uvs.getY(n) * h0 / 14);
      const mat = new THREE.MeshStandardMaterial({ map: win, emissiveMap: win, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.8 });
      instanced(g, mat, sub, (o, [i, side, d]) => { const p = pt(i, side * (RW + 16 + d * 0.5)); o.position.set(p[0], p[1] + h0 / 2 - 0.5, p[2]); o.rotation.set(0, -H[i], 0); });
    });
  }
  // A child who keeps missing signs can drive past the end of the road: a second copy continues from where it stops.
  const next = track.clone(); next.visible = false; scene.add(next);
  function layTrack(zg) {
    const k = Math.max(0, Math.floor(zg / LEN));
    [[track, k], [next, k + 1]].forEach(([g, n]) => { const o = lap(n); g.position.set(o.x, o.y, o.z); g.rotation.y = -o.h; });
    next.visible = (k + 1) * LEN - zg < 440 / U;   // farther than the fog lets anyone see
  }

  // Far backdrop: the skyline / mountain / islands drawings on a ring around the camera (no fog, so it stays crisp).
  const ring = new THREE.Group(); scene.add(ring);
  [[L.far, 700, 0.9], [L.near, 560, 0.65]].forEach(([img, r, hk]) => {
    const t = canvasTex(img); t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3;
    const h = r * 2 * Math.PI / 3 * img.height / img.width * hk;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    m.position.y = h / 2 - 6; m.renderOrder = -1; ring.add(m);
  });
  // Moon or sun.
  const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(radial(256, world === 'city' ? 'rgba(255,248,220,1)' : 'rgba(255,250,225,1)', 'rgba(255,220,150,0)')), fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  orb.scale.set(world === 'city' ? 40 : 120, world === 'city' ? 40 : 120, 1); ring.add(orb);

  // ---------- Start and finish arches ----------
  const checker = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 16; k++) { x.fillStyle = (r + k) % 2 ? '#111' : '#fff'; x.fillRect(k * 32, r * 32, 32, 32); } return canvasTex(c); })();
  function arch(zg) {
    const g = new THREE.Group(), a = at(zg, { p: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3() });
    const post = new THREE.MeshStandardMaterial({ color: 0x22242b, roughness: 0.5, metalness: 0.5 });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.5, 0.5), post); m.position.set(s * (RW + 1.6), 3.25, 0); g.add(m); }
    const ban = new THREE.Mesh(new THREE.BoxGeometry(2 * RW + 3.7, 1.3, 0.3), [post, post, post, post, new THREE.MeshStandardMaterial({ map: checker }), new THREE.MeshStandardMaterial({ map: checker })]);
    ban.position.y = 6; g.add(ban);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(2 * RW, 1.2), new THREE.MeshStandardMaterial({ map: checker, roughness: 0.7 }));
    line.rotation.x = -Math.PI / 2; line.position.y = 0.02; g.add(line);
    g.position.copy(a.p); g.rotation.y = -a.h; scene.add(g); return g;
  }
  arch(opts.startZ);
  let finishArch = null;

  // ---------- Cars ----------
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const blobTex = canvasTex(radial(128, 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'));
  async function car(spec) {
    const gl = await loader.loadAsync(opts.base + 'img/race3d/' + spec.id + '.glb');
    const g = prepare(THREE, gl.scene, spec.id, spec.paint, spec.look);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob);
    if (spec.neon) { const n = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.2), new THREE.MeshBasicMaterial({ map: canvasTex(radial(128, spec.neon, 'rgba(0,0,0,0)')), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      n.rotation.x = -Math.PI / 2; n.position.y = 0.04; g.add(n); }
    // Body sits on a pivot so it can lean and bob without moving the shadow.
    const body = g.children[0]; const pivot = new THREE.Group(); g.remove(body); pivot.add(body); g.add(pivot); g.userData.pivot = pivot;
    scene.add(g); return g;
  }
  // One model failing (an offline race, say) means the 2D road. Wait for the rest, then free everything made so far, so
  // repeated tries do not pile up on the phone.
  const loaded = await Promise.allSettled(cars.map(car)), failed = loaded.find(r => r.status === 'rejected');
  if (failed) { dispose(); throw failed.reason; }
  const [me, ...rivals] = loaded.map(r => r.value);
  // Nitro flames behind the player's car.
  const flameTex = canvasTex(radial(64, 'rgba(180,230,255,1)', 'rgba(40,120,255,0)'));
  const flames = [-0.45, 0.45].map(x => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.position.set(x, 0.35, 2.35); s.visible = false; me.userData.pivot.add(s); return s; });

  // ---------- Checkpoint signs ----------
  function tex(text, accent) {
    if (tokenTex.has(text)) return tokenTex.get(text);
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.drawImage(S.token.img, 0, 0, 256, 256);
    const fs = 256 * (text.length > 3 ? 0.24 : text.length > 2 ? 0.3 : text.length > 1 ? 0.36 : 0.44);
    x.fillStyle = '#16213a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + fs + 'px "Andika", "Comic Sans MS", system-ui, sans-serif';
    x.fillText(text, 128, 132); const t = canvasTex(c); tokenTex.set(text, t); return t;
  }
  const gateGroup = new THREE.Group(); scene.add(gateGroup);
  const signs = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, fog: false, toneMapped: false })); s.center.set(0.5, 0.5); gateGroup.add(s);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; gateGroup.add(sh);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(radial(128, 'rgba(255,213,79,1)', 'rgba(255,213,79,0)')), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); gateGroup.add(glow);
    return { s, sh, glow }; });
  let gateKey = null;

  // ---------- Camera ----------
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1200);
  let Wpx = 1, Hpx = 1;
  function resize(w, h) { Wpx = w; Hpx = h; renderer.setSize(w, h, false); camera.aspect = w / h;
    const hfov = w < h ? 58 : 66; camera.fov = 2 * Math.atan(Math.tan(hfov * Math.PI / 360) / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix(); }
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), A = { p: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3() }, B = { p: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3() };
  let camH = null, lastT = 0;

  function placeCar(g, zg, lat, yaw, roll, bob) {
    const a = at(zg, A); g.position.copy(a.p).addScaledVector(a.r, lat); g.rotation.set(a.up, -a.h + yaw, 0, 'YXZ');   // turn, then tilt with the hill
    const pv = g.userData.pivot; pv.rotation.set(0, 0, roll); pv.position.y = bob;
  }

  function render(game, t) {
    const dt = Math.min(0.05, lastT ? t - lastT : 0.016); lastT = t;
    const front = game.pos + opts.playerZ();
    layTrack(Math.max(0, front - 8 / U));   // the camera sits behind the car, so change laps once it has passed too
    // Player car: leans into steering, nose follows the steering a little.
    const steer = Math.max(-2, Math.min(2, game.steer));
    const bob = Math.sin(game.t * 22) * 0.008 * Math.min(1, game.speed / 5400) + (game.bumpT > 0 ? Math.sin(game.t * 50) * 0.04 : 0);
    placeCar(me, front, game.x * RW, -steer * 0.09, steer * 0.025, bob);
    flames.forEach((f, k) => { f.visible = game.nitroT > 0; const s = 0.5 + 0.25 * Math.sin(game.t * 40 + k); f.scale.set(s, s * 1.6, 1); });
    // Rivals.
    // A rival alongside the child's car (within about a car length and a half) moves over a lane so real models never overlap.
    game.rivals.forEach((r, k) => { const g = rivals[k]; if (!g) return; g.visible = r.off > -1600; if (!g.visible) return;
      const u = g.userData; if (u.rx === undefined) u.rx = r.x;
      let want = r.x; if (Math.abs(r.off) < 1300 && Math.abs(want - game.x) < 0.55) want = game.x + (u.rx >= game.x ? 0.62 : -0.62);
      want = Math.max(-0.68, Math.min(0.68, want)); if (Math.abs(want - game.x) < 0.55) want = game.x + (want > 0 ? -0.62 : 0.62);
      const step = Math.min(1, dt * 4), dx = (want - u.rx) * step; u.rx += dx;
      placeCar(g, front + r.off, u.rx * RW, Math.max(-0.15, Math.min(0.15, -dx / Math.max(dt, 1e-3) * 0.04)), 0, Math.sin(game.t * 20 + k) * 0.006); });
    // Signs.
    const gate = game.gate;
    gateGroup.visible = !!gate;
    if (gate) {
      const ans = gate.step.word ? gate.step.answer : gate.step.q.answer, a = at(gate.z, B);
      gate.tokens.forEach((tk, i) => { const o = signs[i];
        o.s.visible = o.sh.visible = !!tk; o.glow.visible = !!tk && !!gate.show && tk.key === ans; if (!tk) return;
        const lat = opts.lanes[i] * RW, bobY = Math.sin(game.t * 3 + i) * 0.12, p = a.p.clone().addScaledVector(a.r, lat);
        o.s.material.map = tex(tk.text); o.s.material.needsUpdate = gateKey !== gate; o.s.position.set(p.x, p.y + 2.4 + bobY, p.z); o.s.scale.set(2.3, 2.3, 1);
        o.sh.position.set(p.x, p.y + 0.03, p.z);
        if (o.glow.visible) { const k = 3.6 + 0.6 * Math.sin(game.t * 8); o.glow.position.copy(o.s.position); o.glow.scale.set(k, k, 1); }
      });
      gateKey = gate;
    }
    if (game.finishZ && !finishArch) finishArch = arch(game.finishZ);
    // Chase camera: behind and above, turning with the road.
    const c = at(front - 6.4 / U, A), h = c.h;
    camH = camH == null ? h : camH + (h - camH) * Math.min(1, dt * 4);
    const fwd = new THREE.Vector3(Math.sin(camH), 0, -Math.cos(camH)), rt = new THREE.Vector3(Math.cos(camH), 0, Math.sin(camH));
    const carP = me.position;
    const wantPos = new THREE.Vector3().copy(carP).addScaledVector(fwd, -(Wpx < Hpx ? 5.4 : 6.0)).addScaledVector(rt, -game.x * RW * 0.25);
    wantPos.y = Math.max(carP.y, c.p.y) + (Wpx < Hpx ? 1.9 : 1.8);
    camPos.lerp(wantPos, camPos.lengthSq() ? Math.min(1, dt * 8) : 1);
    camera.position.copy(camPos);
    const ahead = at(front + 14 / U, B);
    camLook.copy(carP).addScaledVector(fwd, 12); camLook.y = (carP.y + ahead.p.y) / 2 + (Wpx < Hpx ? 1.75 : 1.2);
    camera.lookAt(camLook);
    if (game.nitroT > 0) { camera.fov += (camera.userData.nitro ? 0 : 0); }
    // Sun and its shadow follow the car; backdrop ring follows the camera.
    sun.position.copy(carP).addScaledVector(sunDir, 30); sun.target.position.copy(carP);
    ring.position.set(camera.position.x, camera.position.y, camera.position.z);
    orb.position.set(sunDir.x * 600, world === 'city' ? 160 : 60, sunDir.z * 600 - (world === 'fuji' ? 0 : 0));
    if (world === 'fuji') orb.position.set(-Math.sin(0.3) * 600, 45, -600);
    renderer.render(scene, camera);
  }
  // Screen position (CSS pixels) of a lane at the current checkpoint, for the sparkles on the 2D layer.
  function screenOf(game, lane) {
    const gate = game.gate, zg = gate ? gate.z : game.pos + opts.playerZ() + 2000, a = at(zg, B);
    const p = a.p.clone().addScaledVector(a.r, opts.lanes[lane] * RW); p.y += 2.4; p.project(camera);
    return [(p.x + 1) / 2 * Wpx, (1 - p.y) / 2 * Hpx];
  }
  function dispose() {
    // Everything this scene made, not only the renderer: the next race reuses the same canvas and makes it all again.
    scene.traverse(o => { if (o.geometry) o.geometry.dispose();
      [].concat(o.material || []).forEach(m => { Object.values(m).forEach(v => { if (v && v.isTexture) v.dispose(); }); m.dispose(); }); });
    tokenTex.forEach(t => t.dispose());
    if (scene.background && scene.background.isTexture) scene.background.dispose();
    envTarget.dispose(); sun.shadow.dispose(); pm.dispose(); renderer.dispose();
  }
  // models: which car files really loaded (tests check this; a failed load throws and the race falls back to 2D).
  return { render, resize, screenOf, at: zg => { const a = at(zg, { p: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3() }); return [a.p.x, a.p.y, a.p.z]; }, length: LEN, dispose, renderer, models: cars.map(c => c.id) };
}
