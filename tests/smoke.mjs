// Automated checks for Learning Garage.
// Run: npm install && npx playwright install chromium && npm test
// Plays every activity the way a child would, then checks the UI gate rules. Exits non-zero on any failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(root, path === '/' ? 'index.html' : path);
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
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
// Fire HD 10 in portrait is about 800 x 1280 CSS pixels.
const page = await browser.newPage({ viewport: { width: 800, height: 1280 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const wait = ms => page.waitForTimeout(ms);
const home = () => page.click('.screen.active .home-btn');
const activeScreen = () => page.$eval('.screen.active', e => e.id);
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = (name, fullPage = false) => page.screenshot({ path: join(root, 'test-results', name + '.png'), fullPage });

// 1. Migration from the earlier apps
await page.goto(base + 'index.html');
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('sightWordsLucito', JSON.stringify({ words: [{ word: 'a', attempts: 4, correct: 4, streak: 3, mastered: true }], currentWeek: 1 }));
  localStorage.setItem('buddyStars', '7');
});
await page.reload();
check('old progress carried over', await page.evaluate(() => state.stars === 7 && state.words[0].mastered));
check('no child name in default title', (await page.textContent('#homeTitle')) === 'Learning Garage');
await shot('home');

// 2. Words: a miss, then the right card
await page.click('text=Words');
let okWords = true;
for (let i = 0; i < 4; i++) {
  const t = await page.evaluate(() => wordTarget);
  const cards = await page.$$('#wordCards .card');
  const texts = await Promise.all(cards.map(c => c.$eval('span', e => e.textContent)));
  if (new Set(texts).size !== 4 || !texts.includes(t)) okWords = false;
  await cards[texts.findIndex(x => x !== t)].click();
  await cards[texts.indexOf(t)].click();
  await wait(1600);
}
check('words: 4 different cards including the target, retry after a miss', okWords && await page.evaluate(() => state.words.some(w => w.attempts >= 2)));
await shot('words');
await home();

// 3. Counting: 10 right on the first try levels up
await page.click('text=Counting');
for (let i = 0; i < 10; i++) {
  for (const o of await page.$$('#objects .object')) await o.click();
  await wait(800);
  const t = await page.evaluate(() => countTarget);
  await page.click(`#numButtons .opt:text-is("${t}")`);
  await wait(1900);
}
check('counting: levels up after 8 of 10', await page.evaluate(() => state.count.level === 2));
await shot('count');
await home();

// 4. Letters: options are different, no C/K/Q clash, levels up
await page.click('text=Letters');
let okLetters = true;
for (let i = 0; i < 10; i++) {
  const t = await page.evaluate(() => letterTarget);
  const o = await page.$$eval('#letterButtons .opt', a => a.map(x => x.textContent));
  if (new Set(o).size !== 4 || ['C', 'K', 'Q'].filter(x => o.includes(x)).length > 1) okLetters = false;
  await page.click(`#letterButtons .opt:text-is("${t}")`);
  await wait(2100);
}
check('letters: valid options and level up', okLetters && await page.evaluate(() => state.letters.level === 2));
await shot('letters');
await home();

// 5. Word Race: 10 of 10 unlocks week 2
await page.click('text=Word Race');
for (let i = 0; i < 10; i++) {
  const t = await page.evaluate(() => test.target);
  await page.click(`#testCards .card:text-is("${t}")`);
  await wait(1200);
}
check('word race: a pass unlocks the next week', await page.evaluate(() => state.wordWeek === 2));
await home();

// 6. Today's Drive: the guided session reaches the finish line
await page.click("text=Today's Drive");
await wait(1400);
for (let i = 0; i < 11; i++) {
  const mode = await page.evaluate(() => drive && DRIVE_PLAN[drive.i]);
  if (mode === 'words') {
    const t = await page.evaluate(() => wordTarget);
    await page.click(`#wordCards .card:has(span:text-is("${t}"))`);
    await wait(1700);
  } else if (mode === 'count') {
    for (const o of await page.$$('#objects .object')) await o.click();
    await wait(800);
    const t = await page.evaluate(() => countTarget);
    await page.click(`#numButtons .opt:text-is("${t}")`);
    await wait(2000);
  } else if (mode === 'letters') {
    const t = await page.evaluate(() => letterTarget);
    await page.click(`#letterButtons .opt:text-is("${t}")`);
    await wait(2200);
  }
}
check("today's drive: reaches the finish line", (await activeScreen()) === 'finish');
await shot('finish');
await home();

// 7. Grown-up gate and check-in; the name stays on the device
await page.click('text=Grown-ups');
const [a, , b] = (await page.textContent('#gateQ')).split(' ');
await page.click(`#gateOpts .opt:text-is("${+a + +b}")`);
check('check-in opens after the gate', (await activeScreen()) === 'parent');
await page.fill('#nameInput', 'Sam');
await page.click('#parent .field button');
await shot('parent', true);
await home();
check('name shows on home', (await page.textContent('#homeTitle')) === "Sam's Garage");

// 8. Old link, persistence, offline cache
await page.goto(base + 'counting-letters.html');
await wait(600);
check('old counting link opens counting', (await activeScreen()) === 'count');
await page.reload();
check('progress survives reload', await page.evaluate(() => state.name === 'Sam' && state.wordWeek === 2));
check('offline cache registers', await page.evaluate(async () => {
  for (let i = 0; i < 20 && !(await navigator.serviceWorker.getRegistration()); i++) await new Promise(r => setTimeout(r, 100));
  return !!(await navigator.serviceWorker.getRegistration());
}));

// 9. UI gate: kid screens fit the tablet without long scrolling; answer targets are big
const tooTall = [];
for (const id of ['home', 'words', 'count', 'letters', 'test', 'finish']) {
  const h = await page.evaluate(id => {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    return document.documentElement.scrollHeight;
  }, id);
  if (h > 1280 * 1.1) tooTall.push(`${id}=${h}px`);
}
check('UI gate: kid screens fit one tablet screen', tooTall.length === 0, tooTall.join(', '));
await page.evaluate(() => { show('letters'); nextLetter(); });
const small = await page.$$eval('#letterButtons .opt', a => a.filter(x => {
  const r = x.getBoundingClientRect();
  return r.width < 100 || r.height < 100;
}).length);
check('UI gate: answer buttons at least 100px', small === 0);

check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
server.close();
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
