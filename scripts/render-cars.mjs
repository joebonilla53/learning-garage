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
  supra: { m: 'supra_mk4_mikefarrant', pm: 'Mk4', hue: 0, ref: 0.2, gm: [[0x6a, '#0b0d11'], [0xc5, '#4a4f56'], [0x48, '#121316']] },
  r34: { m: 'r34_valvetin', rot: 180, pm: 'Scene', hue: 240, ref: 0.1, gm: [[0x66, '#34373c'], [0x48, '#0b0d11']] },
  rx7: { m: 'rx7fd_lexyc16', pm: '^Material\\.007$', mats: { '^Material\\.014$': GUN } },
  z350: { m: '350z_blueberry12', pm: '^black_paint$', mats: { '^rims$': { color: '#202328', metalness: 0.6, roughness: 0.45 } } },
  charger: { m: 'charger70_szymonpasterczyk', pm: '^charger70(_main)?$' },
  eclipse: { m: 'eclipse_azura_mk2design', pm: '^Azura_Body$' },
  evo: { m: 'evo9_justgame' },        // rally livery is one texture: original colours only
  ae86: { m: 'ae86_lexyc16' }          // panda paint is one texture: original colours only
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
  const paints = c.pm ? Object.entries(PAINT) : [['stock', null]];
  for (const [pname, hex] of paints) {
    const page = await browser.newPage({ viewport: { width: 1400, height: 700 } });
    page.on('pageerror', e => console.log('ERR', id, e.message));
    const q = { m: c.m, w: 1400, h: 700, rot: c.rot || 0 };
    if (c.gm) q.gm = JSON.stringify(c.gm);
    if (c.mats) q.mats = JSON.stringify(c.mats);
    if (hex) Object.assign(q, { paint: hex, pm: c.pm }, c.hue != null ? { hue: c.hue, ref: c.ref } : {});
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
