// Automated checks for Quest Race (js/racer.js, docs/QUEST-RACE.md, REQ RACE-01..10).
// Run: npm install && npx playwright install chromium && npm test
// Drives races on a phone-sized screen with the test hooks (LGRacer.debug). Exits non-zero on any failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
// Joe judges on an Android phone in Chrome, about 412 x 745.
const page = await browser.newPage({ viewport: { width: 412, height: 745 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
// The rule checks below drive the 2D road (fast and the same on every machine); RACE-11 at the end drives live 3D.
await page.addInitScript(() => { window.LG_RACE_2D = true; });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const wait = ms => page.waitForTimeout(ms);
const activeScreen = () => page.$eval('.screen.active', e => e.id);
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = (name, fullPage = false) => page.screenshot({ path: join(root, 'test-results', name + '.png'), fullPage });

const D = 'LGRacer.debug';
const toGate = async (lane) => {   // drive until the current checkpoint is passed, steering to lane('right'|'wrong'|n)
  for (let k = 0; k < 200; k++) {
    const r = await page.evaluate(lane => { const d = LGRacer.debug, g = d.game(); if (!g) return 'gone';
      const before = g.step, tries = g.gate ? g.gate.tries : 0;
      d.lane(lane === 'right' ? d.rightLane() : lane === 'wrong' ? d.wrongLane() : lane); d.step(0.1);
      return g.phase === 'done' ? 'done' : (g.step > before || (g.gate && g.gate.tries > tries)) ? 'passed' : ''; }, lane);
    if (r) return r;
  }
  return 'stuck';
};

await page.goto(base + 'index.html');
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
await page.evaluate(() => { LGApp.updateProfile({ name: 'Racer', theme: 'street' });
  state.garage.push('street:car:gt-blue'); state.ride = Object.assign({}, LGCars.PRESETS['gt-blue'][0], { paint: 'red', neon: 'blue' }); });
await page.evaluate(() => document.querySelector('.screen.active [data-go="home"]') ? document.querySelector('.screen.active [data-go="home"]').click() : LGApp && 0);
check('RACE-01 home has a Quest Race button', await page.isVisible('#questBtn'));
check('RACE-01 Quest Race button is on the first phone screen, above the menu', await page.evaluate(() => document.getElementById('questBtn').getBoundingClientRect().bottom <= document.getElementById('kidnav').getBoundingClientRect().top));
await page.click('#questBtn');
// Each won car is listed once: the tuned Skyline is the won blue Skyline, so it takes that car's place.
check('RACE-02 pick screen lists the cars the child owns (tuned ride first)', await page.evaluate(() => {
  const b = [...document.querySelectorAll('#rCars .rcar')]; return b.length === 2 && b[0].textContent.includes('My Skyline') && b.some(x => x.textContent.includes('orange Supra')); }));
check('RACE-02 locked prize cars are not offered', await page.evaluate(() => !document.querySelector('#rCars').textContent.includes('RX-7')));
check('RACE-03 every car has a chase picture for every paint', await page.evaluate(async () => {
  const specs = Object.values(LGCars.PRESETS).map(p => p[0]).concat(Object.keys(LGCars.PAINT).map(paint => ({ shape: 'coupe', paint })));
  const res = await Promise.all(specs.map(s => fetch(LGRacer.spriteFor(s)).then(r => r.ok)));
  return res.every(Boolean); }));
check('RACE-04 a new child gets only quests they are ready for', await page.evaluate(() =>
  [...document.querySelectorAll('#rQuests .rquest')].map(b => b.dataset.id).every(id => LGModel.isReady(state, id))));
await shot('quest-pick');

// A race of Letter Hunt: all right first try.
await page.evaluate(() => { document.querySelector('#rQuests .rquest[data-id="letters.names"]').click(); });
const stars0 = await page.evaluate(() => state.stars);
await page.click('#rGo');
await page.waitForFunction(() => LGRacer.debug.game());
await wait(600);
check('RACE-05 race starts with a countdown, no clock', await page.isVisible('#rCount') && !(await page.$('#rHud .clock')));
await shot('quest-countdown');
let r = await toGate('right');
const g1 = await page.evaluate(() => { const g = LGRacer.debug.game(); return { step: g.step, stars: state.stars, rec: (state.skills['letters.names'] || { items: {} }).items }; });
check('RACE-06 driving into the right sign collects it, records it and pays a star', r === 'passed' && g1.step === 1 && g1.stars === stars0 + 1 && Object.values(g1.rec).some(i => i.s === 1 && i.c === 1));
// Wrong first: recorded wrong, no star, the checkpoint comes again without the wrong sign.
await page.evaluate(() => LGRacer.debug.step(1));
r = await toGate('wrong');
const g2 = await page.evaluate(() => { const g = LGRacer.debug.game(); return { step: g.step, stars: state.stars, left: g.gate && g.gate.tokens.filter(Boolean).length, tries: g.gate && g.gate.tries }; });
check('RACE-07 a wrong sign: no star, same checkpoint again with fewer signs', r === 'passed' && g2.step === 1 && g2.stars === stars0 + 1 && g2.left === 2 && g2.tries === 1, JSON.stringify(g2));
await shot('quest-wrong');
r = await toGate('right');
const g3 = await page.evaluate(() => ({ step: LGRacer.debug.game().step, stars: state.stars }));
check('RACE-07 right on the second try moves on with no star', r === 'passed' && g3.step === 2 && g3.stars === stars0 + 1);
for (let k = 0; k < 6 && r !== 'done'; k++) { await page.evaluate(() => LGRacer.debug.step(1)); r = await toGate('right'); }
for (let k = 0; k < 60 && r !== 'done'; k++) r = await page.evaluate(() => { LGRacer.debug.step(0.5); const g = LGRacer.debug.game(); return g && g.phase === 'done' ? 'done' : ''; });
await wait(1800);
const fin = await page.evaluate(() => ({ q: state.quests && state.quests[state.quests.length - 1], shown: !document.getElementById('rDone').hidden }));
check('RACE-08 finish card shows, race saved with place and score', fin.shown && fin.q && fin.q.skill === 'letters.names' && fin.q.n === 6 && fin.q.c === 5 && fin.q.place === 1, JSON.stringify(fin.q));
await shot('quest-finish');
await page.evaluate(() => { document.getElementById('celebrate').hidden = true; document.getElementById('milestone').hidden = true; });

// Place comes only from answers: all wrong first try = 3rd.
await page.evaluate(() => { document.querySelector('#rDone [data-go="quest"]').click(); });
await page.evaluate(() => { const b = document.querySelector('#rQuests .rquest[data-id="letters.names"]'); if (b) b.click(); });
await page.click('#rGo');
await page.waitForFunction(() => LGRacer.debug.game() && LGRacer.debug.game().phase === 'count');
r = '';
for (let k = 0; k < 14 && r !== 'done'; k++) { r = await toGate('wrong'); if (r !== 'done') r = await toGate('right'); await page.evaluate(() => LGRacer.debug.step(1)); }
for (let k = 0; k < 60 && r !== 'done'; k++) r = await page.evaluate(() => { LGRacer.debug.step(0.5); const g = LGRacer.debug.game(); return g && g.phase === 'done' ? 'done' : ''; });
const last = await page.evaluate(() => state.quests[state.quests.length - 1]);
check('RACE-09 no first-try answers = 3rd place and no stars', last.c === 0 && last.place === 3 && last.stars === 0, JSON.stringify(last));
await page.evaluate(() => { document.getElementById('celebrate').hidden = true; document.getElementById('milestone').hidden = true; });

// Spell It: three words, each recorded once.
await page.evaluate(() => { state.skills['letters.sounds'] = { level: 2, recent: [], items: {} }; document.querySelector('[data-go="home"]').click(); });
await page.click('#questBtn');
check('RACE-10 Spell It opens once letter sounds reach level 2', await page.evaluate(() => !!document.querySelector('#rQuests .rquest[data-id="words.spell"]')));
await page.evaluate(() => document.querySelector('#rQuests .rquest[data-id="words.spell"]').click());
await page.click('#rGo');
await page.waitForFunction(() => LGRacer.debug.game());
r = '';
for (let k = 0; k < 14 && r !== 'done'; k++) { r = await toGate('right'); if (k === 1) await shot('quest-spell'); await page.evaluate(() => LGRacer.debug.step(1)); }
for (let k = 0; k < 60 && r !== 'done'; k++) r = await page.evaluate(() => { LGRacer.debug.step(0.5); const g = LGRacer.debug.game(); return g && g.phase === 'done' ? 'done' : ''; });
const sp = await page.evaluate(() => ({ q: state.quests[state.quests.length - 1], sk: state.skills['words.spell'] }));
check('RACE-10 a spelled word is one answer on words.spell', sp.q.skill === 'words.spell' && sp.q.n === 3 && sp.q.c === 3 && Object.keys(sp.sk.items).length === 3, JSON.stringify(sp.q));
check('RACE-10 parents see the new skill with its standard', await page.evaluate(() => LG_SKILL['words.spell'].std.includes('L.K.2d')));
await page.evaluate(() => { document.getElementById('celebrate').hidden = true; document.getElementById('milestone').hidden = true; });
await page.click('#rDone [data-go="home"]');
check('RACE: home stops the race', await page.evaluate(() => !LGRacer.debug.game() && document.querySelector('.screen.active').id === 'home'));
check('RACE: progress survives a merge', await page.evaluate(() => LGModel.merge(state, JSON.parse(JSON.stringify(Object.assign({}, state, { quests: [] })))).quests.length === state.quests.length));
check('RACE: no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
check('RACE-11 no WebGL still races on the 2D road', await page.evaluate(() => document.getElementById('rGL').hidden));

// The phone apps ship only the folders build-web.mjs names, so everything the 3D race imports has to be in one of them.
{
  const dirs = JSON.parse((await readFile(join(root, 'scripts/build-web.mjs'), 'utf8')).match(/const DIRS = (\[.*?\]);/)[1].replace(/'/g, '"'));
  const imports = [...(await readFile(join(root, 'js/race3d.js'), 'utf8')).matchAll(/from '\.\.\/([^/']+)\//g)].map(m => m[1]);
  check('RACE-11 the phone apps carry the 3D files', imports.length > 0 && imports.every(d => dirs.includes(d)), imports.join(', ')); }

// ---------- RACE-11: live 3D with the real Sketchfab models (software WebGL, like a phone without a GPU) ----------
const gl = await chromium.launch(Object.assign(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));
const p3 = await gl.newPage({ viewport: { width: 412, height: 745 }, deviceScaleFactor: 1 });
const err3 = [];
p3.on('pageerror', e => err3.push(e.message));
p3.on('console', m => { if (m.type() === 'error') err3.push(m.text()); });
await p3.goto(base + 'index.html');
const hasGL = await p3.evaluate(() => { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); });
if (!hasGL) check('RACE-11 WebGL available for the 3D checks', false, 'this browser has no WebGL; 3D not tested');
else {
  // Every car model loads, gets its paint rules, and comes out 4.4 m long, nose forward, wheels on the ground.
  const sizes = await p3.evaluate(async () => {
    const T = await import('./vendor/three/three.module.min.js'), { GLTFLoader } = await import('./vendor/three/GLTFLoader.js');
    const { MeshoptDecoder } = await import('./vendor/three/meshopt_decoder.module.js'), C = await import('./js/car3d.js');
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const out = {};
    for (const id of Object.keys(C.CARS)) { const g = C.prepare(T, (await L.loadAsync('img/race3d/' + id + '.glb')).scene, id, 'red');
      g.updateMatrixWorld(true); const b = new T.Box3();
      g.traverse(o => { let v = o.visible; for (let q = o.parent; q && v; q = q.parent) v = q.visible; if (o.isMesh && v) b.union(new T.Box3().setFromObject(o, true)); });
      const s = b.getSize(new T.Vector3());
      out[id] = { len: +s.z.toFixed(2), wid: +s.x.toFixed(2), floor: +b.min.y.toFixed(2) }; }
    // Street-racer looks: decals compile and draw; the movie Charger gets its blower.
    const r = new T.WebGLRenderer(), sc = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.1, 50); cam.position.set(0, 2, 8); sc.add(new T.DirectionalLight());
    for (const [id, look] of [['charger', 'movie'], ['r34', 'street'], ['supra', 'street'], ['eclipse', 'street']]) {
      const g = C.prepare(T, (await L.loadAsync('img/race3d/' + id + '.glb')).scene, id, null, look); sc.add(g); r.render(sc, cam); sc.remove(g);
      let blower = 0; g.traverse(o => { if (o.geometry && o.geometry.type === 'CylinderGeometry') blower++; });
      out[id + '-' + look] = { blower, err: r.info.programs.some(p => p.diagnostics && !p.diagnostics.runnable) }; }
    r.dispose();
    return out; });
  const looks = Object.entries(sizes).filter(([k]) => k.includes('-')); looks.forEach(([k]) => delete sizes[k]);
  check('RACE-11 street-racer looks draw (decals, movie Charger blower)', looks.length === 4 && looks.every(([k, v]) => !v.err && (k === 'charger-movie' ? v.blower > 3 : true)), JSON.stringify(looks));
  const bad = Object.entries(sizes).filter(([, v]) => Math.abs(v.len - 4.4) > 0.05 || v.wid < 1.4 || v.wid > 2.4 || Math.abs(v.floor) > 0.05);
  check('RACE-11 every 3D car model loads at real size on the ground', Object.keys(sizes).length >= 19 && !bad.length, JSON.stringify(bad.length ? bad : Object.keys(sizes)));
  await p3.evaluate(() => { LGApp.updateProfile({ name: 'Racer', theme: 'street' });
    state.garage.push('street:car:gt-blue'); state.ride = Object.assign({}, LGCars.PRESETS['gt-blue'][0], { paint: 'red', neon: 'blue' });
    document.querySelector('[data-go=home]') && document.querySelector('[data-go=home]').click(); });
  await p3.click('#questBtn'); await p3.waitForTimeout(300);
  await p3.evaluate(() => document.querySelector('.rquest[data-id="letters.names"]').click());
  // Leaving while the cars load: no race may start behind the home screen, and the button works again.
  await p3.evaluate(() => { document.getElementById('rGo').click(); LGRacer.stop(); });
  await p3.waitForTimeout(6000);
  check('RACE-11 leaving while the cars load starts nothing', await p3.evaluate(() => !LGRacer.debug.game() && !document.getElementById('rGo').disabled));
  await p3.click('#rGo');
  await p3.waitForFunction(() => LGRacer.debug.game(), null, { timeout: 120000 });
  const g3 = await p3.evaluate(() => { const g = LGRacer.debug.game(); LGRacer.debug.step(1.5);
    return { r3: !!g.r3, models: g.r3 ? g.r3.models : [], glShown: !document.getElementById('rGL').hidden }; });
  // The road goes on past its end (a child who keeps missing signs gets there): no jump, and the next lap is drawn.
  const wrap = await p3.evaluate(() => { const r = LGRacer.debug.game().r3, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    return [1, 2].map(n => +d(r.at(n * r.length - 100), r.at(n * r.length + 100)).toFixed(2)); });
  check('RACE-11 the 3D road has no jump where it starts again', wrap.every(v => v < 2), wrap.join(', ') + ' m');
  check('RACE-11 the race runs in live 3D with the player and rival models', g3.r3 && g3.glShown && g3.models.length === 3, JSON.stringify(g3));
  // The 3D picture is really drawn: the canvas is not one flat colour.
  // (read right after a frame is drawn, in the same task, before the browser clears the WebGL buffer)
  const lit = await p3.evaluate(() => { LGRacer.debug.step(0.05); const c = document.getElementById('rGL'), x = document.createElement('canvas'); x.width = 40; x.height = 70;
    const k = x.getContext('2d'); k.drawImage(c, 0, 0, 40, 70); const d = k.getImageData(0, 0, 40, 70).data, seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return seen.size; });
  check('RACE-11 the 3D road and cars are drawn', lit > 40, lit + ' colours');
  let r = '';
  for (let k = 0; k < 400 && r !== 'done'; k++) r = await p3.evaluate(() => { const d = LGRacer.debug, g = d.game(); if (!g) return 'done';
    d.lane(d.rightLane()); d.step(0.2, false); return g.phase === 'done' ? 'done' : ''; });   // no 3D frame per step: software WebGL on CI is slow
  await p3.waitForTimeout(400);
  check('RACE-11 a 3D race finishes and saves the quest', r === 'done' && await p3.evaluate(() => (state.quests || []).length === 1));
  await p3.screenshot({ path: join(root, 'test-results', 'quest-3d.png') });
  check('RACE-11 no console errors in 3D', err3.length === 0, err3.slice(0, 3).join(' | '));
}
await gl.close();

await browser.close();
server.close();
const nFailed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - nFailed} of ${results.length} quest race checks passed`);
process.exit(nFailed ? 1 : 0);
