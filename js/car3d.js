// Real 3D street cars for the live game (Quest Race): Joe's Sketchfab models (CC BY 4.0, img/cars/credits.html),
// shrunk for phones by scripts/build-race-models.mjs into img/race3d/<id>.glb (names of materials and nodes kept).
// prepare() gives one car its paint and the per-model fixes, the same rules the Tune Shop pictures use
// (scripts/render-cars.mjs + scripts/car-renders/render.html). Add new cars and look fixes in CARS here.
// ES module, no imports: the caller passes THREE.

// Paint colours must match LGCars.PAINT keys in js/cars.js (silver a shade darker so it reads as silver, not white).
export const PAINT = { orange: '#ff7a00', black: '#1c1d22', blue: '#1f5fd6', red: '#d81b2a', white: '#eef1f5', silver: '#8b939d', lime: '#7cdb1e',
  yellow: '#ffc400', purple: '#7b2ff0', pink: '#ff3d9a', teal: '#00b3a4', gold: '#c9a227', army: '#5a6332' };
const GUN = { color: '#3b3f45', metalness: 0.85, roughness: 0.35 };
// pm = paint material; hue = paint hue when baked into one texture (recoloured in the shader); gm = grey remaps inside
// that texture (glass, trim, wheels); mats = per-material fixes; rot = extra turn so the nose points +X.
// dark = paint only the near-black pixels of the texture (black-and-white police cars keep their white doors);
// flat = drop the paint material's texture; sat = how colourful a texture pixel must be to count as paint (default 0.35).
// stock = the paint colour that means "as it came" (livery, bare steel): that colour keeps the model's own look.
export const CARS = {
  supra: { pm: 'Mk4', hue: 0, ref: 0.2, gm: [[0x6a, '#0b0d11'], [0xc5, '#4a4f56'], [0x48, '#121316']],
    looks: { street: { paint: '#ff7a00', dec: [   // street-racer look: orange with black tribal side graphic
      { c: '#111214', side: [[0.04, 0.46, 0.5], [0.16, 0.4, 0.58], [0.28, 0.44, 0.52], [0.4, 0.36, 0.56], [0.52, 0.42, 0.5], [0.64, 0.34, 0.52], [0.78, 0.4, 0.46], [0.9, 0.38, 0.42]] }] } } },
  r34: { pm: '^Material\\.001$',
    looks: { street: { paint: '#8b939d', dec: [   // street-racer look: silver with blue waves along the sides and over the hood
      { c: '#1f5fd6', side: [[0.04, 0.52, 0.64], [0.3, 0.44, 0.6], [0.62, 0.32, 0.5], [0.97, 0.33, 0.43]] },
      { c: '#1f5fd6', side: [[0.2, 0.3, 0.34], [0.55, 0.24, 0.28], [0.9, 0.22, 0.26]] },
      { c: '#1f5fd6', top: [[0.55, 0.2, 0.3], [0.98, 0.12, 0.22]] }] } } },
  rx7: { pm: '^Material\\.007$', mats: { '^Material\\.014$': GUN } },
  z350: { pm: '^black_paint$', mats: { '^rims$': { color: '#202328', metalness: 0.6, roughness: 0.45 } } },
  charger: { pm: '^charger70(_main)?$',
    looks: { movie: { paint: '#1c1d22', movie: true } } },   // black, blower through the hood, open headlights, polished wheels
  eclipse: { pm: '^Azura_Body$',
    looks: { street: { paint: '#7cdb1e', dec: [   // street-racer look: lime with purple and black side graphics
      { c: '#5b1fb0', side: [[0.03, 0.4, 0.56], [0.35, 0.34, 0.6], [0.7, 0.3, 0.44], [0.95, 0.33, 0.38]] },
      { c: '#111214', side: [[0.1, 0.3, 0.34], [0.5, 0.26, 0.3], [0.85, 0.27, 0.29]] }] } } },
  evo: { stock: 'red', pm: '^(Car_Body_Paint|Mud_Flaps)$', hue: 5, ref: 0.2 },   // rally livery: only the red changes
  ae86: { stock: 'white', pm: '^Material\\.001$' },   // panda: the white half changes, black half and door sign stay
  // Dec 2026 roster: more street, tuner, American, electric and army cars (same rules as scripts/render-cars.mjs).
  r35: { pm: '^body$' },
  c7: { pm: '^Car_Paint$', hide: '^Shadow$' },
  c8: { rot: 180, pm: '^Body_Color$' },
  model3: { rot: 180, pm: '^primary$' },
  nsx: { pm: '^CAR_BODY_PAINT$' },
  sti: { rot: 180, pm: '^M_CarPaint_Max$' },
  cyber: { stock: 'silver', pm: '^Material$' },
  civic: { stock: 'white', pm: '^Cube0071Mtl$' },
  s15: { stock: 'yellow', pm: '^Paint_Lightning_Yellow', hue: 50, ref: 0.5 },   // drift livery: black graphics stay
  huracan: { stock: 'lime', rot: 45, pm: '^(Material\\.(023|035|054)|material_0)$', hue: 90, ref: 0.4 },   // this model sits 45 degrees off its axes
  willys: { stock: 'army', rot: 180, pm: '^(Jeep|Wheel)$', hue: 50, ref: 0.08, sat: 0.2 },
  // Jan 2027 roster: classics, supercars, more tuners and police cars.
  miata: { pm: '^Material\\.002$' },
  integra: { pm: '^paint$' },
  e30: { pm: '^BMW_E30_M3_PAINT$' },
  camaro: { pm: '^(PAINT(\\.001)?|Material\\.00[14])$' },
  evo6: { pm: '^material$', hue: 0, ref: 0.2 },
  malibu: { rot: 180, pm: '^Car_Paint$' },
  phoenix: { pm: '^Phoenix445_Bodymat$' },
  c4: { rot: 180, pm: '^Carpaint_Flakes_Ruby$' },
  mustang: { pm: '^surfaceShader9SG$', hue: 226, ref: 0.02 },
  modelt: { rot: 180, pm: '^body_true$', flat: true },
  gullwing: { pm: '^main_color$' },
  p930: { pm: '^(paint|coat)$', flat: true, hide: '^material_0$' },
  police: { stock: 'black', pm: '^body$', dark: 0.05 },
  sheriff: { stock: 'black', rot: 180, pm: '^Bodycolor$', dark: 0.05 },
  roadster: { pm: '^car_main_paint$' },
  gt40: { pm: '^ID07_aluminum_polishedsatin_rearviewmirror_a\\.002$' },
  countach: { pm: '^BodyMetal$' },
  f40: { pm: '^material$' },
  revuelto: { pm: '^Body$' },
  p918: { pm: '^Body_Paint_-_GT_Silver_Metalic$' },
  laferrari: { pm: '^Body$' }
};
export const LENGTH = 4.4;   // metres, every car is scaled to this

const each = (root, fn) => root.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => fn(m, o)); });

// A chrome supercharger with a three-scoop hat, sticking up through the hood (Z-up model space, metres, nose = -y).
function addBlower(THREE, parent, x, y, z) {
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, metalness: 1, roughness: 0.08 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, metalness: 0.2, roughness: 0.6 });
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const add = (geo, mat, px, py, pz, rx) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); if (rx) m.rotation.x = rx; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 32), black, 0, 0, 0.0, Math.PI / 2);
  add(new THREE.BoxGeometry(0.30, 0.50, 0.14), chrome, 0, 0, 0.08);
  add(new THREE.BoxGeometry(0.30, 0.44, 0.13), chrome, 0, 0, 0.2);
  for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(0.27, 0.012, 0.15), chrome, 0, i * 0.08, 0.22);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), black, 0, -0.25, 0.18);
  add(new THREE.BoxGeometry(0.38, 0.22, 0.03), chrome, 0, 0.02, 0.28);
  for (const sx of [-0.125, 0, 0.125]) {
    add(new THREE.CylinderGeometry(0.055, 0.06, 0.2, 24, 1, true), chrome, sx, -0.02, 0.35);
    add(new THREE.CircleGeometry(0.05, 24), black, sx, -0.121, 0.35, Math.PI / 2).rotation.set(Math.PI / 2, 0, 0);
  }
  [...g.children].forEach(m => { if (m.geometry.type === 'CylinderGeometry' && m.position.z > 0.3 && m.material !== black) m.rotation.x = 0; });
  return g;
}

// Vinyl decal bands, in the car's own sized frame (u: 0 rear .. 1 nose, v: 0 ground .. 1 roof, w: 0 centre line .. 1 side).
// The frame is the car's parent group after prepare(); uInv maps world space back into it every frame.
function decalCode(dec) {
  const f = n => n.toFixed(4);
  const lerp = (pts, a, b) => pts.slice(0, -1).map((p, i) => { const q = pts[i + 1];
    return `if (u >= ${f(p[0])} && u <= ${f(q[0])}) { float t = (u - ${f(p[0])}) / ${f(q[0] - p[0] || 1)}; ${a} = mix(${f(p[1])}, ${f(q[1])}, t); ${b} = mix(${f(p[2])}, ${f(q[2])}, t); }`; }).join(' else ');
  return dec.map(d => { const hx = d.c.replace('#', ''), rgb = [0, 2, 4].map(i => Math.pow(parseInt(hx.slice(i, i + 2), 16) / 255, 2.2)), side = !!d.side;
    return `\n { float a0 = -1.0, a1 = -2.0; ${lerp(d.side || d.top, 'a0', 'a1')}
      float s = ${side ? 'v' : 'w'}, e = 0.006;
      float k = smoothstep(a0 - e, a0 + e, s) * (1.0 - smoothstep(a1 - e, a1 + e, s)) * ${side ? 'smoothstep(0.35, 0.55, abs(vFN.z))' : 'smoothstep(0.55, 0.75, vFN.y)'};
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${rgb.map(f).join(', ')}), k); }`; }).join('');
}
function addDecals(sh, code, U) {
  sh.uniforms.uBox = U.box; sh.uniforms.uInv = U.inv;
  sh.vertexShader = 'uniform mat4 uInv; varying vec3 vFP; varying vec3 vFN;\n' + sh.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n  vFP = (uInv * modelMatrix * vec4(transformed, 1.0)).xyz; vFN = normalize(mat3(uInv) * mat3(modelMatrix) * objectNormal);');
  sh.fragmentShader = 'uniform vec4 uBox; varying vec3 vFP; varying vec3 vFN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { float u = (vFP.x - uBox.x) / (uBox.y - uBox.x), v = vFP.y / uBox.z, w = abs(vFP.z) / uBox.w;${code} }`);
}

function charger(THREE, car, paint, movie) {
  const parts = []; car.traverse(o => { if (/charger70_wheel_16x8_wheel|RTTire_16x8/.test(o.name)) parts.push(o); });
  parts.forEach(w => { [[0.75, -1.40, 0.355, 1], [-0.75, -1.40, 0.355, -1], [0.75, 1.57, 0.355, 1], [-0.75, 1.57, 0.355, -1]].forEach(([x, y, z, sd], i) => {
    const c = i ? w.clone(true) : w; if (i) w.parent.add(c); c.position.set(x, y, z); c.scale.x = Math.abs(c.scale.x || 1) * sd; }); });
  each(car, m => {
    if (/^charger70(_main)?$/.test(m.name)) { m.color.set(paint || '#0b0b0d'); m.metalness = 0.6; m.roughness = 0.25; }
    if (/Lamp\.002|chrome/.test(m.name)) { m.color.set('#7f868f'); m.metalness = 1; m.roughness = 0.3; }
    if (/charger70_black|charger70_susp|tire|tread/.test(m.name)) { m.color.set('#141416'); m.map = null; m.roughness = 0.85; m.metalness = 0; }
    if (/^Lamp\.001$|wheel/.test(m.name)) { m.color.set('#2a2b2f'); m.metalness = 0.8; m.roughness = 0.35; }
    if (m.emissive && !/beam|light|signal|Lamp$/.test(m.name)) m.emissive.set(0x000000);
  });
  // Movie look: exposed headlights (no hidden-lamp doors), polished wheels, a chrome blower through the hood.
  if (movie) {
    car.traverse(o => { if (/lamp_stealth/.test(o.name)) o.visible = false; });
    each(car, m => { if (/^Lamp\.001$|wheel/.test(m.name)) { m.color.set('#e4e8ec'); m.metalness = 1; m.roughness = 0.12; } });
    let hood = null; car.traverse(o => { if (o.name === 'charger70_hood') hood = o; });
    if (hood) addBlower(THREE, hood.parent, 0, -1.12, 0.88);
  }
  // The real '70 Charger has a black full-width grille; the model paints it with the body, so split those triangles off.
  const grille = new THREE.MeshStandardMaterial({ color: 0x0e0f11, metalness: 0.3, roughness: 0.5 });
  car.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !/^charger70_main$/.test(o.material.name)) return;
    const g = o.geometry, pos = g.attributes.position, idx = g.index ? g.index.array : [...Array(pos.count).keys()], keep = [], blk = [];
    const S = 0.878786, inG = (x, y, z) => { x *= S; y *= S; z *= S; return Math.abs(x) < 0.8 && ((y < 0 && z > 0.49 && z < 0.71) || (y > -2.0 && y < -0.9 && z > 0.25 && z < 0.88)); };
    for (let i = 0; i < idx.length; i += 3) { let hit = false, x = 0, y = 0, z = 0;
      for (let j = 0; j < 3; j++) { const a = pos.getX(idx[i + j]), b = pos.getY(idx[i + j]), c = pos.getZ(idx[i + j]); hit = hit || inG(a, b, c); x += a / 3; y += b / 3; z += c / 3; }
      (hit || inG(x, y, z) ? blk : keep).push(idx[i], idx[i + 1], idx[i + 2]); }
    if (!blk.length) return;
    g.setIndex([...keep, ...blk]); g.clearGroups(); g.addGroup(0, keep.length, 0); g.addGroup(keep.length, blk.length, 1);
    o.material = [o.material, grille]; });
}

// Gives the loaded glTF scene its paint and fixes, then returns a group: car on the ground, centred, nose to -Z.
// look = a famous street-racer livery from CARS[id].looks (its own paint, decals, movie parts); null = plain paint.
export function prepare(THREE, car, id, paint, look) {
  const c = CARS[id] || {}, lk = (c.looks || {})[look] || null;
  const hex = lk ? lk.paint : paint && paint !== c.stock ? (PAINT[paint] || paint) : null;
  const U = { box: { value: new THREE.Vector4(-2.2, 2.2, 1.3, 0.9) }, inv: { value: new THREE.Matrix4() } }, dcode = lk && lk.dec ? decalCode(lk.dec) : '';
  if (id === 'charger') charger(THREE, car, hex, !!(lk && lk.movie));
  if (c.hide) { const re = new RegExp(c.hide); car.traverse(o => { if (re.test(o.name) || (o.isMesh && [].concat(o.material).some(m => re.test(m.name)))) o.visible = false; }); }
  car.traverse(o => { if (!o.isMesh) return; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
    [].concat(o.material).forEach(m => {
      if (m.transparent && !/glass|window|lamp|light|beam|shadow/i.test(m.name)) { m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; }
      if (/glass|window/i.test(m.name)) { m.transparent = true; m.opacity = Math.max(m.opacity, 0.55); m.color && m.color.multiplyScalar(0.35); }
      if (/shadow/i.test(m.name)) o.visible = false;
    }); });
  Object.entries(c.mats || {}).forEach(([k, v]) => { const re = new RegExp(k); each(car, m => { if (!re.test(m.name)) return;
    if (v.color) m.color.set(v.color); if (v.metalness != null) m.metalness = v.metalness; if (v.roughness != null) m.roughness = v.roughness; m.needsUpdate = true; }); });
  if (hex && c.pm && id !== 'charger') {
    const re = new RegExp(c.pm), tgt = new THREE.Color(hex);
    each(car, m => { if (!re.test(m.name)) return;
      if ((c.hue == null && !c.dark) || !m.map) { m.color.copy(tgt); if (c.flat) { m.map = null; m.needsUpdate = true; }
        if (dcode) { m.onBeforeCompile = sh => addDecals(sh, dcode, U); m.customProgramCacheKey = () => id + look; m.needsUpdate = true; } return; }
      const lin = v => Math.pow(v / 255, 2.2), greys = (c.gm || []).map(([g, h]) => { const t = new THREE.Color(h);
        return `\n if (sat < 0.08 && abs(mx - ${lin(g).toFixed(5)}) < ${(lin(g) * 0.12 + 0.002).toFixed(5)}) diffuseColor.rgb = vec3(${t.r.toFixed(4)}, ${t.g.toFixed(4)}, ${t.b.toFixed(4)});`; }).join('');
      m.onBeforeCompile = sh => { sh.uniforms.uT = { value: tgt }; sh.uniforms.uH = { value: (c.hue || 0) / 360 }; sh.uniforms.uR = { value: c.ref || 0.25 };
        sh.fragmentShader = 'uniform vec3 uT; uniform float uH; uniform float uR;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn;
            float h = 0.0; if (d > 1e-4) { if (mx == c.r) h = mod((c.g - c.b) / d, 6.0); else if (mx == c.g) h = (c.b - c.r) / d + 2.0; else h = (c.r - c.g) / d + 4.0; h /= 6.0; }
            float sat = mx > 0.0 ? d / mx : 0.0; float dh = abs(h - uH); dh = min(dh, 1.0 - dh);
            float k = ${c.dark ? `1.0 - smoothstep(${c.dark.toFixed(3)}, ${(c.dark * 2).toFixed(3)}, mx)` : `(1.0 - smoothstep(0.05, 0.1, dh)) * smoothstep(${((c.sat || 0.35) - 0.1).toFixed(2)}, ${((c.sat || 0.35) + 0.1).toFixed(2)}, sat)`};
            float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
            diffuseColor.rgb = mix(c, ${c.dark ? 'uT' : 'clamp(uT * (lum / uR), 0.0, 1.0)'}, k);${greys} }`);
        if (dcode) addDecals(sh, dcode, U); };
      m.customProgramCacheKey = () => id + hex + (look || '');
      m.needsUpdate = true; });
  }
  // Length along X, nose +X (as in the picture renders), then turned so the nose points -Z for driving.
  let box = new THREE.Box3().setFromObject(car, true), size = box.getSize(new THREE.Vector3());
  if (size.z > size.x) car.rotation.y = Math.PI / 2;
  car.rotation.y += (c.rot || 0) * Math.PI / 180;
  car.updateMatrixWorld(true);
  const fit = () => { const b = new THREE.Box3(); car.updateMatrixWorld(true); car.traverse(o => { if (o.isMesh && o.visible) { const bb = new THREE.Box3().setFromObject(o, true), sz = bb.getSize(new THREE.Vector3());
    if (sz.y < 0.004 * Math.max(sz.x, sz.z) && !b.isEmpty()) return; b.union(bb); } }); return b; };
  box = fit(); size = box.getSize(new THREE.Vector3());
  car.scale.multiplyScalar(LENGTH / size.x); car.updateMatrixWorld(true);
  box = fit(); const ctr = box.getCenter(new THREE.Vector3());
  car.position.sub(new THREE.Vector3(ctr.x, box.min.y, ctr.z));
  if (dcode) { const fb = fit(); U.box.value.set(fb.min.x, fb.max.x, fb.max.y, Math.max(-fb.min.z, fb.max.z)); }
  const turn = new THREE.Group(); turn.add(car); turn.rotation.y = Math.PI / 2;   // +X -> -Z
  if (dcode) {
    // Decals are placed in this sized frame: before each draw, map world space back into it.
    car.traverse(o => { if (o.isMesh) o.onBeforeRender = () => U.inv.value.copy(turn.matrixWorld).invert(); }); }
  const out = new THREE.Group(); out.add(turn);
  out.userData.width = box.getSize(new THREE.Vector3()).z;
  return out;
}
