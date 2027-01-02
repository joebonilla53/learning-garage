// Finds every line the app can say and writes the pieces that need a recording to a JSON file: [{ id, text }].
// Run from the repo root: node scripts/voice/collect.mjs /tmp/lines.json   (then scripts/voice/record.py; see docs/VOICE.md)
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const type = p => p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.svg') ? 'image/svg+xml' : 'text/html';
const server = http.createServer(async (q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); try { const b = await readFile(join(root, p)); r.writeHead(200, { 'content-type': type(p) }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
await page.route('**/shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LG_CONFIG = { firebase: {} };' }));
const lines = new Set(), add = l => l.forEach(x => { if (x) lines.add(x); });

// Fixed lines: every quoted phrase in a line of code that speaks.
for (const f of ['app', 'games', 'jobs', 'racer', 'stories', 'trophies', 'fun', 'audio']) {
  const src = await readFile(join(root, 'js', f + '.js'), 'utf8');
  for (const line of src.split('\n').filter(l => /speak|say|celebrate|pick\(\[|hello:/.test(l)))
    for (const m of line.matchAll(/'((?:[^'\\]|\\.)+)'|"((?:[^"\\]|\\.)+)"/g)) { const t = (m[1] || m[2]).replace(/\\(.)/g, '$1').trim(); if (/^[A-Z].*[.!?]$/.test(t) && !/[<>{}=_]/.test(t)) add([t]); }
}
// Lines built while playing: make every question many times, in every theme, and keep what it would say.
await page.goto(base + 'index.html');
add(await page.evaluate(() => {
  const out = new Set(), M = LGModel, G = LGGames, J = LGJobs, T = LGTrophies, S = LGStories, F = LGFun, say = t => { if (t) out.add(String(t).replace(/\s+/g, ' ').trim()); };
  const skills = Object.values(LG_SKILL), kid = id => { const s = LG_SKILL[id]; return s; }, names = {};
  document.querySelectorAll('[data-skill]').forEach(b => { names[b.dataset.skill] = b.textContent; });
  const all = q => { say(q.say); (q.sayParts || []).forEach(say); say(q.praise); say(q.hint); say(q.jobMiss); say(q.noRepeatAnswer ? 'It says ' + q.answer + '.' : ''); (q.names || []).forEach(say);
    if (q.name) say('How many ' + q.name + '?'); if (q.thingName) { say('How many ' + q.thingName + ' are left?'); say('How many ' + q.thingName + ' and toppings now?'); }
    (q.options || []).forEach(o => { if (/^[A-Za-z0-9 ]+$/.test(o.key)) say('That is ' + o.key.toUpperCase() + '.'), say(o.key.toUpperCase() + '!'); });
    // Everything else a job task may name: its things, bins, steps.
    const walk = (v, d) => { if (d > 4) return; if (Array.isArray(v)) v.forEach(x => walk(x, d + 1)); else if (v && typeof v === 'object') { ['name', 'why', 'k', 'label'].forEach(k => { const x = v[k]; if (typeof x === 'string' && /^[A-Za-z][A-Za-z '.,!?-]*$/.test(x)) { say(x + (/[.!?]$/.test(x) ? '' : '!')); say('Yes! ' + x + '!'); say(x); } }); Object.values(v).forEach(x => walk(x, d + 1)); } };
    if (q.mode === 'job') walk(q, 0); };
  for (const theme of Object.keys(M.THEMES)) {
    const p = M.blank ? M.blank() : JSON.parse(JSON.stringify(state)); p.theme = theme;
    skills.forEach(sk => sk.levels.forEach((lv, li) => M.itemsUpTo(sk, li + 1).forEach(item => {
      const n = theme === 'cars' ? 14 : /numbers/.test(sk.id) ? 6 : 1;
      for (let i = 0; i < n; i++) { try { all(G.make(sk.id, item, p, li + 1)); } catch (e) { /* a skill without a plain form */ } try { J.tasksFor(sk.id, item, null).forEach(t => all(J.make(t, item, p, li + 1))); } catch (e) {} }
    })));
    const t = M.THEMES[theme]; t.cheers.forEach(say); say('Your ' + t.place + '!'); t.collect.forEach(c => { say(c[1] + '!'); });
    const w = F.washFor(theme); say('Uh oh! The ' + w[2] + ' is muddy. Rub the mud off!');
  }
  Object.values(F.LINES).forEach(x => (Array.isArray(x) ? x : Object.values(x).flat()).forEach(say));
  for (let n = 0; n <= 120; n++) say(String(n));
  for (let n = 1; n <= 30; n++) { say(F.recap({ x: [n, n] }, 0).effort); say(F.recap({ x: [1, 1] }, n).effort); say('Squeaky clean! You washed ' + n + ' spots!'); say('You got ' + n + '.'); say('You got ' + n + ' right on the first try!'); }
  for (const need of [1, 5, 15]) for (let h = 0; h <= need; h++) say('You have ' + h + ' of ' + need + '.');
  ['Letters', 'Sounds', 'Words', 'Numbers', 'Feelings', 'Wonder', 'Music'].forEach(s => say('Play 5 in ' + s + '.')); say("Finish Today's Drive."); say('Get 5 right in a row for nitro.'); say('Get 15 answers right.'); say('Each job gives 1 bonus stars!'); say('Each job gives ' + M.MISSION_STARS + (M.MISSION_STARS === 1 ? ' bonus star!' : ' bonus stars!'));
  LG_STRANDS.forEach(s => say(s.label + '. Pick a game!'));
  M.BADGES.forEach(b => say('You are a ' + b[0] + '!'));
  J.JOBS.forEach(j => { say(j.blurb); J.RANKS.forEach(r => say('You are now a ' + r[1] + ' ' + j.label + '!')); });
  Object.values(LGCars.PRESETS).forEach(x => { say(x[1] + '!'); });
  for (let n = 1; n <= Math.max(...M.CAR_PRICES.map(c => c[1])); n++) say(n + (n === 1 ? ' more star' : ' more stars') + ' to win this car!');
  LGCars.SHOP.forEach(s => { say(s.label); s.list.forEach && s.list.forEach(v => { say(s.name(v) + '!'); }); if (!s.list.forEach) Object.values(s.list).forEach(v => { say(s.name(v) + '!'); }); });
  if (window.LGRacer) Object.values(LGRacer.QUESTS).forEach(x => { say(x.title + '. ' + x.blurb); say(x.title + '!'); });
  M.allItems(LG_SKILL['words.spell'] || LG_SKILL['words.sight']).forEach(w => { say('Spell ' + w + '!'); say(w + '.'); say(w + '!'); say('What sound does ' + w + ' start with?'); say('What sound does ' + w + ' end with?'); say('What sound is in the middle of ' + w + '?'); say('Say it slowly: ' + w + '.'); say(w.split('').join(', ') + '.'); });
  for (let i = 0; i < 26; i++) { const l = String.fromCharCode(65 + i); say(l); say('That is ' + l + '.'); say('That is ' + l.toLowerCase() + '.'); }
  S.ORDER.forEach(id => S.get(id).pages.forEach(pg => { say(pg.text); say(pg.act.prompt); say('Good try! Listen again: ' + pg.act.prompt); say(pg.act.done); (pg.act.items || []).forEach(x => say(x[1])); (pg.act.options || []).forEach(x => say(x[1])); }));
  skills.forEach(s => { const total = M.allItems(s).length; for (const nm of [s.label, names[s.id], (window.LG_KID_LABEL || {})[s.id]]) if (nm) { say(nm + '.'); say('A new sticker for ' + nm + '!'); ['bronze', 'silver', 'gold'].forEach(m => { say('A ' + m + ' medal for ' + nm + '!'); say('A ' + m[0].toUpperCase() + m.slice(1) + ' medal for ' + nm + '!'); }); }
    for (let n = 0; n <= total; n++) for (let tier = 0; tier <= 4; tier++) say(T.saySticker({ tier, mastered: n, total, left: 3, label: s.label }, 'x').replace(/^x\. ?/, '')); });
  for (let f = 0; f <= 60; f++) for (const g of [[0, 0, 0], [1, 1, 1], [f, f, f], [0, f, f], [0, 0, f]]) say(T.sayShelf({ stars: 1, gold: g[0], silver: g[1], bronze: g[2], found: f, total: skills.length }));
  return [...out];
}));
// School reads questions aloud up to 3rd grade, and the choices up to 1st grade.
await page.goto(base + 'school/index.html');
add(await page.evaluate(() => LGStudy.list().filter(c => c.speak).flatMap(c => c.questions.flatMap(q => [q.say || q.q].concat(c.speakChoices ? q.choices || [] : [])))));
const pieces = await page.evaluate(ls => { const m = new Map(), clash = [];
  ls.forEach(l => LGVoice.split(l).forEach(p => { const k = LGVoice.key(p.text), id = LGVoice.id(k), was = m.get(id); if (!was) m.set(id, { id, key: k, text: p.text }); else if (was.key !== k) clash.push(k); }));
  if (clash.length) throw new Error('Two pieces share an id: ' + clash); return [...m.values()]; }, [...lines]);
await writeFile(process.argv[2], JSON.stringify(pieces, null, 0));
console.log(lines.size + ' lines, ' + pieces.length + ' pieces, ' + pieces.reduce((a, p) => a + p.text.length, 0) + ' letters');
await browser.close(); server.close();
