// Builds the phone-sized 3D car models that Quest Race drives live (img/race3d/<id>.glb).
//
// Source: Joe's Sketchfab cars in joebonilla53/ffr-build-assets, models/*.zip (glTF, CC BY 4.0, see
// MODELS_LICENSES.md there and img/cars/credits.html here). Get them with:
//   git clone https://github.com/joebonilla53/ffr-build-assets && cd ffr-build-assets && git lfs pull
//   mkdir -p ../models && for z in models/*.zip; do unzip -oq "$z" -d ../models/$(basename "$z" .zip); done
//
// Run:  npm i -g @gltf-transform/cli@4   (or set GLTF_TRANSFORM to its bin)
//       node scripts/build-race-models.mjs <folder with the unzipped models> [more folders] [--only=r35,c7]
// (c8 ships Draco-compressed; gltf-transform decodes it and writes meshopt like the rest.)
//
// Each car: meshopt geometry compression + 1024 px WebP textures, with node, mesh and material NAMES KEPT
// (js/car3d.js finds paint, glass, wheels and the Charger grille by name, so no joining, flattening or palettes).
// Paint and trim rules live in js/car3d.js, not here: the files keep the stock look and the game recolours them.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcs = process.argv.slice(2).filter(a => !a.startsWith('--')), only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
if (!srcs.length || !srcs.every(existsSync)) { console.error('Usage: node scripts/build-race-models.mjs <models folder> [more folders] [--only=id,id]'); process.exit(1); }

// game id -> model folder (same cars and ids as js/car3d.js CARS)
const CARS = {
  supra: 'supra_mk4_mikefarrant', r34: 'r34_lexyc16', rx7: 'rx7fd_lexyc16', z350: '350z_blueberry12',
  charger: 'charger70_szymonpasterczyk', eclipse: 'eclipse_azura_mk2design', evo: 'evo9_justgame', ae86: 'ae86_lexyc16',
  // Dec 2026 roster (models zipped in the project files, jdm-cars/models/; each zip has its license.txt)
  r35: 'r35_vecarz', c7: 'c7_bexxie', c8: 'c8_hari31', model3: 'model3_ameer', nsx: 'nsxr_badkarma', sti: 'sti_galaxy',
  cyber: 'cybertruck_lexyc16', civic: 'civicfd2_claries', s15: 's15_sidewalknz', huracan: 'huracan_sdc', willys: 'willys_ranger08',
  // Jan 2027 roster (same place)
  miata: 'miata_lexyc16', integra: 'integra_myedsu', e30: 'e30_martintrafas', camaro: 'camaro85_tony', evo6: 'evo6_vecarz', malibu: 'malibu65_jokop', phoenix: 'phoenix71_zhabotinsky',
  c4: 'c4_ricy', mustang: 'mustang65_lagrange', modelt: 'modelt_libau', gullwing: 'gullwing_lexyc16', p930: 'p930_lionsharp', police: 'police_wolinski', sheriff: 'police80_zhabotinsky',
  roadster: 'roadster_metarex', gt40: 'gt40_vecarz', countach: 'countach_sinnik', f40: 'f40_blacksnow', revuelto: 'revuelto_alieeen', p918: 'p918_niccheung', laferrari: 'laferrari_vecarz'
};
// Very detailed meshes (over 1.5 MB after compression) are simplified a little (0.05% error) so a race still loads fast.
const SIMPLIFY = new Set(['r35', 'c7', 'c8', 'model3', 'willys', 'malibu', 'p930', 'police', 'roadster', 'gt40', 'f40', 'p918', 'laferrari']);
const bin = process.env.GLTF_TRANSFORM || 'gltf-transform';
const out = join(root, 'img', 'race3d'); mkdirSync(out, { recursive: true });

for (const [id, folder] of Object.entries(CARS)) {
  if (only && !only.split(',').includes(id)) continue;
  const dir = srcs.map(s => join(s, folder)).find(existsSync) || join(srcs[0], folder);
  const input = ['scene.gltf', 'scene.glb'].map(f => join(dir, f)).find(existsSync) ||
    (existsSync(dir) && readdirSync(dir).filter(f => /\.(gltf|glb)$/.test(f)).map(f => join(dir, f))[0]);
  if (!input) { console.warn('skip', id, '(no model in', dir + ')'); continue; }
  const dest = join(out, id + '.glb');
  execFileSync(bin, ['optimize', input, dest, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024',
    '--flatten', 'false', '--join', 'false', '--instance', 'false', '--palette', 'false', ...(SIMPLIFY.has(id) ? ['--simplify', 'true', '--simplify-error', '0.0005'] : ['--simplify', 'false']),
    '--prune-solid-textures', 'false'], { stdio: ['ignore', 'ignore', 'inherit'] });
  console.log(id.padEnd(8), (statSync(dest).size / 1048576).toFixed(2), 'MB');
}
