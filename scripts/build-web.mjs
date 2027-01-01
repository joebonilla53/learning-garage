// Copies the kid app's web files into www/ for the Android and iOS apps (Capacitor webDir).
// The kid app goes in, plus learn/ (adult study) and school/ (Pre-K to 12th grade lessons), both reached from the grown-ups area
// behind the parental gate, and vendor/ (three.js, which the 3D race imports).
// parents/, docs/, firebase/, tests/ and tooling stay out.
// Run: npm run build:web   (then: npx cap sync)
import { cp, rm, mkdir, readdir, stat } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
const ROOT_EXT = new Set(['.html', '.webmanifest', '.js', '.css', '.svg', '.png', '.json', '.ico']);
const ROOT_SKIP = new Set(['package.json', 'package-lock.json', 'capacitor.config.json']);
const DIRS = ['css', 'js', 'shared', 'icons', 'assets', 'audio', 'img', 'learn', 'school', 'start', 'voice', 'vendor'];

await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const f of await readdir(root)) {
  const p = join(root, f);
  if ((await stat(p)).isFile() && ROOT_EXT.has(extname(f)) && !ROOT_SKIP.has(f) && !f.startsWith('.')) await cp(p, join(out, f));
}
for (const d of DIRS) {
  const p = join(root, d);
  if (await stat(p).then(s => s.isDirectory(), () => false)) await cp(p, join(out, d), { recursive: true });
}
console.log('www/ ready:', (await readdir(out)).join(', '));
