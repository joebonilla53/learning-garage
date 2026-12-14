// Builds the phone-sized 3D car models that Quest Race drives live (img/race3d/<id>.glb).
//
// Source: Joe's Sketchfab cars in joebonilla53/ffr-build-assets, models/*.zip (glTF, CC BY 4.0, see
// MODELS_LICENSES.md there and img/cars/credits.html here). Get them with:
//   git clone https://github.com/joebonilla53/ffr-build-assets && cd ffr-build-assets && git lfs pull
//   mkdir -p ../models && for z in models/*.zip; do unzip -oq "$z" -d ../models/$(basename "$z" .zip); done
//
// Run:  npm i -g @gltf-transform/cli@4   (or set GLTF_TRANSFORM to its bin)
//       node scripts/build-race-models.mjs <folder with the unzipped models>
//
// Each car: meshopt geometry compression + 1024 px WebP textures, with node, mesh and material NAMES KEPT
// (js/car3d.js finds paint, glass, wheels and the Charger grille by name, so no joining, flattening or palettes).
// Paint and trim rules live in js/car3d.js, not here: the files keep the stock look and the game recolours them.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src || !existsSync(src)) { console.error('Usage: node scripts/build-race-models.mjs <folder with unzipped models>'); process.exit(1); }

// game id -> model folder (same cars and ids as js/car3d.js CARS)
const CARS = {
  supra: 'supra_mk4_mikefarrant', r34: 'r34_valvetin', rx7: 'rx7fd_lexyc16', z350: '350z_blueberry12',
  charger: 'charger70_szymonpasterczyk', eclipse: 'eclipse_azura_mk2design', evo: 'evo9_justgame', ae86: 'ae86_lexyc16'
};
const bin = process.env.GLTF_TRANSFORM || 'gltf-transform';
const out = join(root, 'img', 'race3d'); mkdirSync(out, { recursive: true });

for (const [id, folder] of Object.entries(CARS)) {
  const dir = join(src, folder);
  const input = ['scene.gltf', 'scene.glb'].map(f => join(dir, f)).find(existsSync) ||
    (existsSync(dir) && readdirSync(dir).filter(f => /\.(gltf|glb)$/.test(f)).map(f => join(dir, f))[0]);
  if (!input) { console.warn('skip', id, '(no model in', dir + ')'); continue; }
  const dest = join(out, id + '.glb');
  execFileSync(bin, ['optimize', input, dest, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024',
    '--flatten', 'false', '--join', 'false', '--instance', 'false', '--palette', 'false', '--simplify', 'false',
    '--prune-solid-textures', 'false'], { stdio: 'inherit' });
  console.log(id.padEnd(8), (statSync(dest).size / 1048576).toFixed(2), 'MB');
}
