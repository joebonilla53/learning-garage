// Automated checks for Cruise Town (js/cruise.js, js/cruise3d.js, docs/CRUISE-TOWN.md, REQ CRUISE-01..09).
// A test driver follows the arrows with the same controls and physics as the child (LGCruise.debug). Non-zero exit on failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = join(root, path.endsWith('/') ? path + 'index.html' : path);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); };

const browser = await chromium.launch(Object.assign(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));
const page = await browser.newPage({ viewport: { width: 412, height: 745 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = async n => { await page.evaluate(() => { LGCruise.debug.game().snap = true; for (let k = 0; k < 8; k++) LGCruise.debug.paint(); }); await page.screenshot({ path: join(root, 'test-results', n + '.png') }); };
const ev = (f, a) => page.evaluate(f, a);

await page.goto(base + 'index.html');
await ev(() => { LGApp.updateProfile({ name: 'Racer', theme: 'street' }); LGCruise.debug.hold = true;
  window.said = []; const s = LGAudio.speak; LGAudio.speak = t => { said.push(t); return s.call(LGAudio, t); }; });
await page.click('#questBtn');
check('CRUISE-01 the pick screen offers Cruise Town', await page.isVisible('#rCruise'));
await page.click('#rCruise');
await page.waitForFunction(() => LGCruise.debug.game(), null, { timeout: 60000 });
check('CRUISE-01 the town opens on the main street with the café as the first stop', await ev(() => LGCruise.debug.game().dest === 'cafe' && !document.getElementById('cRace').hidden && document.getElementById('rPick').hidden));
check('CRUISE-01 no clock and no lives on screen', await ev(() => !/\d:\d\d|lives|time/i.test(document.getElementById('cRace').innerText)));

// Driving by touch: holding goes, letting go stops, sliding right turns right.
{ await page.mouse.move(206, 450); await page.mouse.down();
  const a = await ev(() => { const g = LGCruise.debug.game(), x = g.x; LGCruise.debug.step(1); return { went: x - g.x, h: g.h }; });
  await page.mouse.move(400, 450);
  const b = await ev(() => { const g = LGCruise.debug.game(); LGCruise.debug.step(0.5); return g.h; });
  await page.mouse.up();
  const v = await ev(() => { LGCruise.debug.step(2); return LGCruise.debug.game().v; });
  check('CRUISE-02 hold to go, slide to steer, let go to stop', a.went > 2 && b > a.h + 0.2 && Math.abs(v) < 0.2, JSON.stringify({ ...a, b, v })); }

// Every place can be reached from every other place by following the arrows, without getting stuck.
const trips = await ev(() => { const d = LGCruise.debug, P = LGCruise.layout.PLACES, bad = [], g = d.game(), keep = g.stage; g.stage = 9; g.nextT = 1e9;
  let n = 0; for (const a in P) for (const b in P) { if (a === b) continue; n++; g.train.wait = 1e9; g.train.closed = false;
    d.place(P[a].stop[0], P[a].stop[1], a === 'house' ? Math.PI : 0); let ok = false; for (let k = 0; k < 60 && !ok; k++) { d.to(d.route(g.x, g.z, b), 1.5, 3); ok = Math.hypot(g.x - P[b].stop[0], g.z - P[b].stop[1]) < 4; }   // the arrows refresh as the car moves
    if (!ok) bad.push(a + '>' + b + ' ' + g.x.toFixed() + ',' + g.z.toFixed()); }
  g.stage = keep; g.nextT = 0; g.train.wait = 14; d.place(20, 3, -Math.PI / 2); return { n, bad }; });
check('CRUISE-02 the arrows lead from every place to every other place', trips.n === 20 && !trips.bad.length, trips.bad.join(' | '));
const lost = await ev(() => { const { NUTS, SOLID, AREAS } = LGCruise.layout; return NUTS.filter(([x, z]) => SOLID.some(b => x > b[0] - 1 && x < b[2] + 1 && z > b[1] - 1 && z < b[3] + 1) || !AREAS.some(a => x > a[0] && x < a[2] && z > a[1] && z < a[3])); });
check('CRUISE-07 no lug nut is inside a building', lost.length === 0, JSON.stringify(lost));

const stage = s => ev(s => { const d = LGCruise.debug, g = d.game(); for (let k = 0; k < 40 && g.nextT > 0; k++) d.step(0.5); d.to(d.route(g.x, g.z, s), 90, 3); d.step(0.3); return g.task && g.task.kind; }, s);
const rec = skill => ev(s => { const i = (state.skills[s] || { items: {} }).items; return { s: Object.values(i).reduce((a, x) => a + x.s, 0), c: Object.values(i).reduce((a, x) => a + x.c, 0), stars: state.stars }; }, skill);
const parkOn = right => ev(right => { const d = LGCruise.debug, g = d.game(), t = g.task, b = t.bays.find(b => b.on && (b.key === t.q.answer) === right);
  d.place(b.x, 11, Math.PI); d.step(0.1); const n = d.to([[b.x, b.z]], 30, 1.4); d.step(1.5); return n; }, right);

// Café: park on the right one.
check('CRUISE-03 arriving at the café starts the parking job', await stage('cafe') === 'park');
await shot('cruise-cafe');
const skill = await ev(() => LGCruise.debug.game().task.skill), r0 = await rec(skill);
await parkOn(false); const r1 = await rec(skill);
check('CRUISE-03 a wrong spot: recorded, no star, that spot goes away, try again', r1.s === r0.s + 1 && r1.c === r0.c && r1.stars === r0.stars && await ev(() => LGCruise.debug.game().task.bays.filter(b => b.on).length === 2));
await parkOn(true); const r2 = await rec(skill);
check('CRUISE-03 right on the second try moves on with no star, and staying put answers nothing', r2.s === r1.s && r2.stars === r1.stars && await ev(() => LGCruise.debug.game().task.left === 1));
await parkOn(true); const r3 = await rec(skill);
check('CRUISE-03 right first try is recorded and pays a star', r3.c === r2.c + 1 && r3.stars > r2.stars && await ev(() => LGCruise.debug.game().done.includes('cafe')));

// Parts store: bring exactly enough.
check("CRUISE-04 The Racer's Edge asks for a number of parts", await stage('edge') === 'parts');
await shot('cruise-edge');
const grab = n => ev(n => { const d = LGCruise.debug, g = d.game(), t = g.task; let guard = 0;
  while (t.got < n && guard++ < 25) { const b = t.bottles.filter(b => b.on).sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z))[0]; const q = t.got; d.place(b.x, b.z, 0); d.step(0.1); if (t.got === q) break; }
  d.place(55, -16, 0); d.step(0.2); d.to([[55, -25]], 20, 1.6); d.step(1.5); return { got: t.got, n: t.n, done: g.done.includes('edge') }; }, n);
const need = await ev(() => LGCruise.debug.game().task.n);
const over = await grab(need + 1);
check('CRUISE-04 too many: told how many too many, extras go back, not finished', !over.done && over.got === need && await ev(() => said.some(t => t.includes('1 too many'))), JSON.stringify(over));
await ev(() => { LGCruise.debug.step(0.1); });
const exact = await grab(need);
check('CRUISE-04 exactly enough finishes the job', exact.done, JSON.stringify(exact));

// Crew house: build a word on the street, then the garage opens and the barbecue starts.
await ev(() => { state.skills['letters.sounds'] = { level: 2, recent: [], items: {} }; });
check('CRUISE-05 the street in front of the crew house has letters to collect', await ev(() => { const d = LGCruise.debug, g = d.game(); for (let k = 0; k < 40 && g.nextT > 0; k++) d.step(0.5); d.place(-30, 0, -Math.PI / 2); g.v = 10; d.step(0.3); return g.task && g.task.kind === 'word' && g.v < 8 && g.task.first; }));
await ev(() => { LGCruise.debug.place(-30, 0, -Math.PI / 2); LGCruise.debug.step(2.5); }); await shot('cruise-word');
const w = await ev(() => { const d = LGCruise.debug, g = d.game(), t = g.task, s0 = state.stars;
  for (const c of t.letters) { const k = t.tokens.find(k => k.on && k.c === c); d.place(k.x, k.z, 0); d.step(0.1); }
  const spelled = t.built, open = g.doors; d.place(-62, 2, Math.PI); d.to([[-62, 20]], 30, 3); for (let k = 0; k < 60 && !g.doors; k++) d.to([[-62, 41]], 0.3, 3);
  const sk = state.skills['words.spell'].items; return { spelled, open, doors: g.doors, party: g.party > 0, n: Object.keys(sk).length, star: state.stars > s0 }; });
check('CRUISE-05 the word is one answer, then the garage opens and the barbecue cheers', w.spelled && !w.open && w.doors === 1 && w.party && w.n === 1 && w.star, JSON.stringify(w));
await ev(() => { for (let i = 0; i < 14; i++) LGCruise.debug.step(0.4, true); }); await shot('cruise-house');

// Free play: lug nuts are kept, pay no stars; cones and ramps work; the train is safe.
const free = await ev(() => { const d = LGCruise.debug, g = d.game(), s0 = state.stars, [x, z] = LGCruise.layout.NUTS[0]; g.doors = 0; g.nextT = 1e9; d.place(x, z, 0); d.step(0.1);
  const r = LGCruise.layout.RAMPS[0]; d.place(r.x, r.z + 22, 0); g.boost = 1.8; g.in.keys = { ArrowUp: true }; let top = 0; for (let k = 0; k < 40; k++) { d.step(0.1); top = Math.max(top, g.y); } g.in.keys = {};
  const c = LGCruise.layout.CONES[0]; d.place(c[0], c[1] + 0.5, 0); d.step(0.1);
  return { found: state.cruise.found.slice(), stars: state.stars - s0, top, landed: g.y === 0, cone: g.cones[0].hit > 0 }; });
check('CRUISE-07 exploring: nut saved, ramp jump lands, cone tips, no stars paid', free.found.length === 1 && free.stars === 0 && free.top > 1.5 && free.landed && free.cone, JSON.stringify(free));
const tr = await ev(() => { const d = LGCruise.debug, g = d.game(), out = {}; g.nextT = 1e9; g.train.wait = 0; g.train.x = -152; g.train.closed = false; d.place(-0, -141, 0); d.step(1); out.waits = !g.train.closed;
  d.place(3, -120, 0); d.step(0.3); out.closed = g.train.closed; g.in.keys = { ArrowUp: true }; d.step(3); out.held = g.z > -141 + 8; g.in.keys = {}; for (let k = 0; k < 60 && g.train.closed; k++) d.step(0.5); out.opens = !g.train.closed; return out; });
check('CRUISE-08 the train waits for a car on the track, and the gates hold cars back', tr.waits && tr.closed && tr.held && tr.opens, JSON.stringify(tr));

// Night strip: into a real Quest Race with the same car.
await ev(() => { window.LGCruise.debug.game().nextT = 0.1; LGCruise.debug.step(0.3); LGRacer.debug.hold = true; });
check('CRUISE-06 after the barbecue it is night and the arrows go to the strip', await ev(() => { const g = LGCruise.debug.game(); return g.time === 2 && g.dest === 'race'; }));
await ev(() => { const d = LGCruise.debug, g = d.game(); d.place(0, -108, -Math.PI / 2); d.to([[-50, -110]], 40, 1); });
await page.waitForFunction(() => LGRacer.debug.game(), null, { timeout: 60000 });
check('CRUISE-06 the strip starts a Quest Race and the trip is saved', await ev(() => !LGCruise.debug.game() && document.getElementById('cRace').hidden && !document.getElementById('rRace').hidden && state.cruise.trips === 1));
await ev(() => document.querySelector('#rHud [data-go="home"], #rRace [data-go="home"]').click());

// A new child who is not reading letter sounds yet goes straight to the barbecue.
await ev(() => { delete state.skills['letters.sounds']; document.querySelector('[data-go="quest"]').click(); });
await page.click('#rCruise'); await page.waitForFunction(() => LGCruise.debug.game(), null, { timeout: 60000 });
check('CRUISE-05 not ready to spell: straight to the barbecue, nothing recorded', await ev(() => { const d = LGCruise.debug, g = d.game(), n = Object.keys(state.skills['words.spell'].items).length; g.stage = 2; g.doors = 0; d.place(-62, 40, Math.PI); d.step(0.3); return g.doors === 1 && Object.keys(state.skills['words.spell'].items).length === n; }));
await page.click('#cRace [data-go="home"]');
check('CRUISE-09 home stops the town', await ev(() => !LGCruise.debug.game() && document.querySelector('.screen.active').id === 'home'));
check('CRUISE-09 progress survives a merge between devices', await ev(() => { const m = LGModel.merge(state, Object.assign(JSON.parse(JSON.stringify(state)), { cruise: { trips: 0, jobs: 0, found: [4] } })); return m.cruise.trips === 1 && m.cruise.found.length === 2; }));
// A slow tablet: the picture gets lighter by itself instead of stuttering.
await ev(() => document.querySelector('[data-go="quest"]').click()); await page.click('#rCruise'); await page.waitForFunction(() => LGCruise.debug.game(), null, { timeout: 60000 });
check('CRUISE-08 slow frames lower the drawing load step by step, fast ones do not', await ev(() => { const r = LGCruise.debug.game().r3, run = ms => { for (let i = 0; i < 45; i++) r.pace(ms); return r.level(); }; const a = [run(16), run(60), run(60), run(60), run(60)]; LGCruise.debug.paint(); return a.join() === '0,1,2,3,3'; }));
// The recorded voice: nothing said in the town may fall back to the device's robotic one (docs/VOICE.md).
const voice = await ev(() => ({ miss: [...new Set([...said, ...LGCruise.lines()])].filter(l => !LGVoice.has(l)), n: said.length }));
check('CRUISE-10 every line said in the town has a recording', voice.n > 10 && !voice.miss.length, voice.miss.length + ' missing: ' + voice.miss.slice(0, 6).join(' / '));
const p2 = await browser.newPage(); await p2.addInitScript(() => { window.LG_RACE_2D = true; }); await p2.goto(base + 'index.html'); await p2.evaluate(() => document.getElementById('questBtn').click());
check('CRUISE-09 a device without 3D does not show the button', !(await p2.isVisible('#rCruise')));
check('CRUISE: no errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close(); server.close();
const bad = results.filter(r => !r).length;
console.log(`\n${results.length - bad}/${results.length} passed`);
process.exit(bad ? 1 : 0);
