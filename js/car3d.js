// Real 3D street cars for the live game (Quest Race): Joe's Sketchfab models (CC BY 4.0, img/cars/credits.html),
// shrunk for phones by scripts/build-race-models.mjs into img/race3d/<id>.glb (names of materials and nodes kept).
// prepare() gives one car its paint and the per-model fixes, the same rules the Tune Shop pictures use
// (scripts/render-cars.mjs + scripts/car-renders/render.html). Add new cars and look fixes in CARS here.
// ES module, no imports: the caller passes THREE.

// Paint colours must match LGCars.PAINT keys in js/cars.js (silver a shade darker so it reads as silver, not white).
export const PAINT = { orange: '#ff7a00', black: '#1c1d22', blue: '#1f5fd6', red: '#d81b2a', white: '#eef1f5', silver: '#8b939d', lime: '#7cdb1e',
  yellow: '#ffc400', purple: '#7b2ff0', pink: '#ff3d9a', teal: '#00b3a4', gold: '#c9a227' };
const GUN = { color: '#3b3f45', metalness: 0.85, roughness: 0.35 };
// pm = paint material; hue = paint hue when baked into one texture (recoloured in the shader); gm = grey remaps inside
// that texture (glass, trim, wheels); mats = per-material fixes; rot = extra turn so the nose points +X.
export const CARS = {
  supra: { pm: 'Mk4', hue: 0, ref: 0.2, gm: [[0x6a, '#0b0d11'], [0xc5, '#4a4f56'], [0x48, '#121316']] },
  r34: { rot: 180, pm: 'Scene', hue: 240, ref: 0.1, gm: [[0x66, '#34373c'], [0x48, '#0b0d11']] },
  rx7: { pm: '^Material\\.007$', mats: { '^Material\\.014$': GUN } },
  z350: { pm: '^black_paint$', mats: { '^rims$': { color: '#202328', metalness: 0.6, roughness: 0.45 } } },
  charger: { pm: '^charger70(_main)?$' },
  eclipse: { pm: '^Azura_Body$' },
  evo: {},   // rally livery is one texture: original colours only
  ae86: {}   // panda paint is one texture: original colours only
};
export const LENGTH = 4.4;   // metres, every car is scaled to this

const each = (root, fn) => root.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => fn(m, o)); });

function charger(THREE, car, paint) {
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
export function prepare(THREE, car, id, paint) {
  const c = CARS[id] || {}, hex = paint ? (PAINT[paint] || paint) : null;
  if (id === 'charger') charger(THREE, car, hex);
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
      if (c.hue == null || !m.map) { m.color.copy(tgt); return; }
      const lin = v => Math.pow(v / 255, 2.2), greys = (c.gm || []).map(([g, h]) => { const t = new THREE.Color(h);
        return `\n if (sat < 0.08 && abs(mx - ${lin(g).toFixed(5)}) < ${(lin(g) * 0.12 + 0.002).toFixed(5)}) diffuseColor.rgb = vec3(${t.r.toFixed(4)}, ${t.g.toFixed(4)}, ${t.b.toFixed(4)});`; }).join('');
      m.onBeforeCompile = sh => { sh.uniforms.uT = { value: tgt }; sh.uniforms.uH = { value: c.hue / 360 }; sh.uniforms.uR = { value: c.ref || 0.25 };
        sh.fragmentShader = 'uniform vec3 uT; uniform float uH; uniform float uR;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn;
            float h = 0.0; if (d > 1e-4) { if (mx == c.r) h = mod((c.g - c.b) / d, 6.0); else if (mx == c.g) h = (c.b - c.r) / d + 2.0; else h = (c.r - c.g) / d + 4.0; h /= 6.0; }
            float sat = mx > 0.0 ? d / mx : 0.0; float dh = abs(h - uH); dh = min(dh, 1.0 - dh);
            float k = (1.0 - smoothstep(0.05, 0.1, dh)) * smoothstep(0.25, 0.45, sat);
            float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
            diffuseColor.rgb = mix(c, clamp(uT * (lum / uR), 0.0, 1.0), k);${greys} }`); };
      m.customProgramCacheKey = () => id + hex;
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
  const turn = new THREE.Group(); turn.add(car); turn.rotation.y = Math.PI / 2;   // +X -> -Z
  const out = new THREE.Group(); out.add(turn);
  out.userData.width = box.getSize(new THREE.Vector3()).z;
  return out;
}
