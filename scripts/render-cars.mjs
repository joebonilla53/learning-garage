// Renders the Street racers prize cars from Joe's Sketchfab 3D models (CC BY 4.0, see img/cars/CREDITS.md) into
// small WebP pictures in img/cars/, one per car per paint colour, so the app shows real 3D cars without running 3D.
// Usage: npm install three --no-save  (or npm install)  then
//   node scripts/render-cars.mjs <folder with the unzipped models>   e.g. the zips in joebonilla53/ffr-build-assets/models
// Each model folder holds scene.gltf + scene.bin + textures/. Needs Chrome (CHROME_PATH) with software WebGL.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const models = process.argv[2];
if (!models) { console.error('Give the folder with the unzipped models.'); process.exit(1); }
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;

// Paint colours must match LGCars.PAINT keys in js/cars.js (silver is a shade darker here so it reads as silver, not white).
const PAINT = { orange: '#ff7a00', black: '#1c1d22', blue: '#1f5fd6', red: '#d81b2a', white: '#eef1f5', silver: '#8b939d', lime: '#7cdb1e',
  yellow: '#ffc400', purple: '#7b2ff0', pink: '#ff3d9a', teal: '#00b3a4', gold: '#c9a227' };
// pm = which material is the paint; hue = the paint's hue when it is baked into one texture (recoloured in the shader).
// gm = grey remaps inside a one-texture car (glass, wheels, trim); mats = per-material fixes. Both keep black trim,
// tinted glass and darker wheels so light paints (white, silver) don't turn the whole car one flat colour.
const GUN = { color: '#3b3f45', metalness: 0.85, roughness: 0.35 };
const CARS = {
  supra: { m: 'supra_mk4_mikefarrant', pm: 'Mk4', hue: 0, ref: 0.2, gm: [[0x6a, '#0b0d11'], [0xc5, '#4a4f56'], [0x48, '#121316']],
    looks: { street: { paint: '#ff7a00', dec: [   // street-racer look: orange with black tribal side graphic
      { c: '#111214', side: [[0.04, 0.46, 0.5], [0.16, 0.4, 0.58], [0.28, 0.44, 0.52], [0.4, 0.36, 0.56], [0.52, 0.42, 0.5], [0.64, 0.34, 0.52], [0.78, 0.4, 0.46], [0.9, 0.38, 0.42]] }] } } },
  r34: { m: 'r34_lexyc16', pm: '^Material\\.001$',
    looks: { street: { paint: '#8b939d', dec: [   // street-racer look: silver with blue waves along the sides and over the hood
      { c: '#1f5fd6', side: [[0.04, 0.52, 0.64], [0.3, 0.44, 0.6], [0.62, 0.32, 0.5], [0.97, 0.33, 0.43]] },
      { c: '#1f5fd6', side: [[0.2, 0.3, 0.34], [0.55, 0.24, 0.28], [0.9, 0.22, 0.26]] },
      { c: '#1f5fd6', top: [[0.55, 0.2, 0.3], [0.98, 0.12, 0.22]] }] } } },
  rx7: { m: 'rx7fd_lexyc16', pm: '^Material\\.007$', mats: { '^Material\\.014$': GUN } },
  z350: { m: '350z_blueberry12', pm: '^black_paint$', mats: { '^rims$': { color: '#202328', metalness: 0.6, roughness: 0.45 } } },
  charger: { m: 'charger70_szymonpasterczyk', pm: '^charger70(_main)?$',
    looks: { movie: { paint: '#1c1d22', look: 'movie' } } },    // black, blower through the hood, open headlights, polished wheels
  eclipse: { m: 'eclipse_azura_mk2design', pm: '^Azura_Body$',
    looks: { street: { paint: '#7cdb1e', dec: [   // street-racer look: lime with purple and black side graphics
      { c: '#5b1fb0', side: [[0.03, 0.4, 0.56], [0.35, 0.34, 0.6], [0.7, 0.3, 0.44], [0.95, 0.33, 0.38]] },
      { c: '#111214', side: [[0.1, 0.3, 0.34], [0.5, 0.26, 0.3], [0.85, 0.27, 0.29]] }] } } },
  evo: { m: 'evo9_justgame' },        // rally livery is one texture: original colours only
  ae86: { m: 'ae86_lexyc16' },        // panda paint is one texture: original colours only
  // Dec 2026 roster: more street, tuner, American, electric and army cars (CC BY 4.0 Sketchfab models, see credits).
  r35: { m: 'r35_vecarz', f: 'gt-r_r35_nismo.gltf', pm: '^body$' },
  c7: { m: 'c7_bexxie', pm: '^Car_Paint$', hide: '^Shadow$' },
  c8: { m: 'c8_hari31', f: 'model.glb', rot: 180, pm: '^Body_Color$' },
  model3: { m: 'model3_ameer', rot: 180, pm: '^primary$' },
  nsx: { m: 'nsxr_badkarma', pm: '^CAR_BODY_PAINT$' },
  sti: { m: 'sti_galaxy', rot: 180, pm: '^M_CarPaint_Max$' },
  cyber: { m: 'cybertruck_lexyc16' },   // bare steel: stock only
  civic: { m: 'civicfd2_claries' },     // paint is in a texture: stock only
  s15: { m: 's15_sidewalknz' },         // drift livery texture: stock only
  huracan: { m: 'huracan_sdc', f: 'scene.glb', rot: 45 },    // race livery: stock only (model sits 45 degrees off its axes)
  willys: { m: 'willys_ranger08', rot: 180 }                  // army jeep: stock only
};

const T = { '.html': 'text/html', '.js': 'text/javascript', '.gltf': 'model/gltf+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
const srv = http.createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const f = p.startsWith('/models/') ? join(models, p.slice(8)) : p.startsWith('/three/') ? join(root, 'node_modules', p.slice(1)) : join(root, 'scripts/car-renders', p);
  try { const b = await readFile(f); r.writeHead(200, { 'content-type': T[extname(f).toLowerCase()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); }
});
await new Promise(r => srv.listen(0, r));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await mkdir(join(root, 'img/cars'), { recursive: true });
let n = 0, bytes = 0;
for (const [id, c] of Object.entries(CARS)) {
  if (only && !only.test(id)) continue;
  const paints = (c.pm ? Object.entries(PAINT) : [['stock', null]]).map(([n, hex]) => [n, hex, {}])
    .concat(Object.entries(c.looks || {}).map(([n, lk]) => [n, lk.paint, lk]));
  for (const [pname, hex, lk] of paints) {
    const page = await browser.newPage({ viewport: { width: 1400, height: 700 } });
    page.on('pageerror', e => console.log('ERR', id, e.message));
    const q = { m: c.m, w: 1400, h: 700, rot: c.rot || 0 };
    if (c.f) q.f = c.f;
    if (c.hide) q.hide = c.hide;
    if (c.gm) q.gm = JSON.stringify(c.gm);
    if (c.mats) q.mats = JSON.stringify(c.mats);
    if (hex) Object.assign(q, { paint: hex, pm: c.pm }, c.hue != null ? { hue: c.hue, ref: c.ref } : {});
    if (lk.dec) q.dec = JSON.stringify(lk.dec);
    if (lk.look) q.look = lk.look;
    await page.goto(`http://127.0.0.1:${srv.address().port}/render.html?` + new URLSearchParams(q));
    await page.waitForFunction(() => window.ready);
    const url = await page.evaluate(() => window.go());
    const buf = Buffer.from(url.split(',')[1], 'base64');
    await writeFile(join(root, 'img/cars', `${id}-${pname}.webp`), buf);
    n++; bytes += buf.length;
    await page.close();
  }
  console.log(id, 'done');
}
await browser.close(); srv.close();
console.log(n, 'pictures,', Math.round(bytes / 1024), 'KB');
