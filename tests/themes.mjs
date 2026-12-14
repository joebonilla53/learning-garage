// Automated checks for the extra themes and the Bible-story themes with Story time (docs/THEMES.md).
// Run: npm install && npx playwright install chromium && npm test
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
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
const page = await browser.newPage({ viewport: { width: 800, height: 1280 }, reducedMotion: 'reduce' });
// Job Town hands-on tasks (tests/jobs.mjs) off here: these checks drive the plain question form.
await page.addInitScript(() => { window.LG_NO_HANDS_ON = true; });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const wait = ms => page.waitForTimeout(ms);
const activeScreen = () => page.$eval('.screen.active', e => e.id);
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = name => page.screenshot({ path: join(root, 'test-results', 'themes-' + name + '.png') });

await page.goto(base + 'index.html');
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
await page.evaluate(() => { state.name = 'Test'; LGApp.save(); });

// ---------- THM-01 every theme is complete ----------
const NEW = ['farm', 'builders', 'bakery', 'sports', 'heroes', 'pirates', 'bugs'], BIBLE = ['ark', 'shepherd', 'creation', 'jonah'];
const audit = await page.evaluate(() => Object.entries(LGModel.THEMES).map(([id, t]) => {
  const miss = ['label', 'place', 'mascot', 'mover', 'finish', 'drive', 'accent', 'accent2', 'hot'].filter(k => !t[k]);
  if (!(t.bg && t.bg.length === 2)) miss.push('bg');
  if (!(t.things && t.things.length >= 5)) miss.push('things');
  if (!(t.cheers && t.cheers.length >= 4)) miss.push('cheers');
  if (!(t.collect && t.collect.length >= 10 && new Set(t.collect.map(c => c[0])).size === t.collect.length)) miss.push('collect');
  if (LGFun.washFor(id) === LGFun.washFor('nope') && !['cars', 'street'].includes(id)) miss.push('wash');
  if (t.bible && !(t.story && LGStories.STORIES[t.story])) miss.push('story');
  return [id, miss];
}));
const bad = audit.filter(a => a[1].length);
check('THM-01 every theme has colors, words, things to count, 10+ prizes and a wash name', !bad.length, bad.map(b => b[0] + ':' + b[1].join('/')).join(' '));
const ids = audit.map(a => a[0]);
check('THM-01 seven new everyday themes and four Bible-story themes exist', NEW.concat(BIBLE).every(id => ids.includes(id)));
// Emoji 12+ don't draw on older Fire tablets; none of these may appear in theme or story art.
const TOO_NEW = ['🟫', '🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '🟠', '🟣', '🟤', '🪵', '🪕', '🦺', '🪓', '🛻', '🪙', '🫒', '🪨', '🦭', '🪸', '🦤', '🪁', '🧇', '🦫', '🪚', '🪜'];
const art = await page.evaluate(() => JSON.stringify([Object.values(LGModel.THEMES).map(t => [t.mascot, t.mover, t.finish, t.things, t.collect]), LGStories.STORIES]));
const found = TOO_NEW.filter(e => art.includes(e));
check('THM-01 no very new emoji in themes or stories', !found.length, found.join(' '));

// Family values rule: no magic or similar in anything a child sees (themes, stories, games, praise, wash names).
const BANNED = /\b(magic\w*|wizards?|witch(es)?|fairy|fairies|unicorns?|dragons?|merperson|mermaids?|aliens?|ghosts?|monsters?|zombies?|vampires?|genies?|potions?|wands?|lucky|skulls?)\b|🦄|🧚|🐉|🧜|👽|👾|🛸|👻|🔮|🧙|🧞|🧛|🧟|🎃|💀|☠/i;
const kidText = await page.evaluate(() => JSON.stringify([Object.values(LGModel.THEMES).map(t => [t.label, t.place, t.mascot, t.mover, t.finish, t.drive, t.things, t.cheers, t.collect]),
  LGStories.STORIES, LGFun.LINES, Object.keys(LGModel.THEMES).map(id => LGFun.washFor(id)), window.LG_SKILLS]));
const gamesSrc = await readFile(join(root, 'js/games.js'), 'utf8');
const hit = (kidText.match(BANNED) || gamesSrc.match(BANNED) || [])[0];
check('THM-05 no magic or similar content anywhere a child looks', !hit, hit || '');
const migrated = await page.evaluate(() => LGModel.fixGarage(['fairies:🦄', 'fairies:🐴', 'space:👽', 'cars:🚗']));
check('THM-05 prizes from removed pictures carry over', JSON.stringify(migrated) === JSON.stringify(['fairies:🐴', 'space:📡', 'cars:🚗']), migrated.join(' '));
const pdataV = await readFile(join(root, 'parents/data.js'), 'utf8');
check('THM-05 parent website theme list and pictures are clean too', !BANNED.test(pdataV.slice(pdataV.indexOf('var THEMES'), pdataV.indexOf('var AGE_BANDS')).replace(/id: '\w+'/g, '')));

// The parent website lists the same themes, with the Bible ones marked.
const pdata = await readFile(join(root, 'parents/data.js'), 'utf8');
const missingP = ids.filter(id => !pdata.includes("id: '" + id + "'"));
check('THM-01 parent website lists every theme', !missingP.length, missingP.join(' '));
check('THM-01 parent website marks Bible-story themes', BIBLE.every(id => new RegExp("id: '" + id + "'[^\\n]*bible: true").test(pdata)));

// ---------- THM-02 each new theme plays ----------
let playOk = [];
for (const id of NEW.concat(BIBLE)) {
  await page.evaluate(id => { state.theme = id; LGApp.save(); LGApp.goHome(true); LGApp.startPractice('numbers.count'); }, id);
  await page.waitForFunction(() => window.Q && !Q.locked);
  const ok = await page.evaluate(id => [document.body.dataset.theme === id, document.querySelector('#prompt').textContent.length > 0 && (document.querySelector('#visual').textContent + document.querySelector('#opts').textContent).length > 0, document.documentElement.style.getPropertyValue('--bg1').trim() === LGModel.THEMES[id].bg[0]], id);
  if (!ok.every(Boolean)) playOk.push(id + ok.map(Number).join(''));
}
check('THM-02 every new theme recolors the app and runs a counting game', !playOk.length, playOk.join(' '));
await page.evaluate(() => { state.theme = 'bakery'; LGApp.save(); LGApp.goHome(true); });
check('THM-02 home title uses the theme place', /Test's Bakery/.test(await page.textContent('#homeTitle')));
await shot('bakery-home');

// ---------- THM-03 Bible-story themes are opt-in outside the faith edition ----------
await page.evaluate(() => { LGEdition.set('neutral', { local: true }); LGEdition.setBibleStories(false); LGApp.goHome(true); });
check('THM-03 Classic edition: no Story time button on an everyday theme', await page.$eval('#storyBtn', b => b.hidden));
await page.evaluate(() => LGApp.openParent('settings'));
let pick = await page.$$eval('#parentBody [data-theme]', bs => bs.map(b => b.dataset.theme));
check('THM-03 Classic edition: theme picker has the new themes but no Bible-story ones', NEW.every(id => pick.includes(id)) && !BIBLE.some(id => pick.includes(id)));
check('THM-03 Classic edition: grown-ups can opt in', await page.isVisible('#parentBody [data-bible="1"]'));
await page.click('#parentBody [data-bible="1"]');
pick = await page.$$eval('#parentBody [data-theme]', bs => bs.map(b => b.dataset.theme));
check('THM-03 after opting in, the Bible-story themes are offered', BIBLE.every(id => pick.includes(id)));
await page.evaluate(() => LGApp.goHome(true));
check('THM-03 after opting in, Story time shows on home', !(await page.$eval('#storyBtn', b => b.hidden)));
await page.evaluate(() => { LGEdition.setBibleStories(false); LGEdition.set('faith', { local: true }); LGApp.openParent('settings'); });
pick = await page.$$eval('#parentBody [data-theme]', bs => bs.map(b => b.dataset.theme));
check('THM-03 Lamplight edition offers Bible-story themes without opting in', BIBLE.every(id => pick.includes(id)) && !(await page.$('#parentBody [data-bible]')));

// Pick Noah's Ark from the picker.
await page.click('#parentBody [data-theme="ark"]');
await page.evaluate(() => LGApp.goHome(true));
check('THM-03 picking Noah\'s Ark changes the home screen', /Test's Ark/.test(await page.textContent('#homeTitle')) && !(await page.$eval('#storyBtn', b => b.hidden)));
await shot('ark-home');

// ---------- THM-04 Story time ----------
const starsBefore = await page.evaluate(() => state.stars);
await page.click('#storyBtn');
check('THM-04 Story time lists four stories, the theme\'s own story first', await activeScreen() === 'stories' && (await page.$$eval('#storyList [data-story]', b => b.map(x => x.dataset.story))).join() === 'ark,shepherd,creation,jonah');
await shot('story-list');

// Play every story to the end by tapping, the way a child would.
async function playStory(id) {
  await page.click('#storyList [data-story="' + id + '"]').catch(async () => { await page.evaluate(() => LGApp.openStories()); await page.click('#storyList [data-story="' + id + '"]'); });
  const pages = await page.evaluate(id => LGStories.STORIES[id].pages.length, id);
  for (let i = 0; i < pages; i++) {
    const act = await page.evaluate(() => LGApp.story.s.pages[LGApp.story.page].act);
    if (await page.isVisible('#storyNext')) return 'next visible before acting on page ' + i;
    if (act.kind === 'tap') { for (let k = 0; k < act.items.length; k++) await page.click('#storyItems [data-si="' + k + '"]'); }
    else {
      const wrong = act.options.findIndex((_, k) => k !== act.answer);
      await page.click('#storyItems [data-so="' + wrong + '"]');
      if (await page.isVisible('#storyNext')) return 'wrong answer finished page ' + i;
      if (!(await page.$eval('#storyItems [data-so="' + wrong + '"]', b => b.classList.contains('out')))) return 'wrong answer did not fade';
      await page.click('#storyItems [data-so="' + act.answer + '"]');
    }
    if (id === 'ark' && i === 1) await shot('story-ark-page');
    if (!(await page.isVisible('#storyNext'))) return 'next hidden after page ' + i;
    await page.click('#storyNext');
  }
  return (await page.isVisible('#storyItems [data-again]')) && /The end/.test(await page.textContent('#storyText')) ? '' : 'no end page';
}
const storyFails = [];
for (const id of BIBLE) { const r = await playStory(id); if (r) storyFails.push(id + ': ' + r); await page.evaluate(() => LGApp.openStories()); }
check('THM-04 every story plays page by page to "The end" with taps and answers', !storyFails.length, storyFails.join(' | '));
await page.evaluate(() => LGApp.openStory('shepherd'));
await page.click('#storyItems [data-si="0"]');
check('THM-04 counting pages count aloud', (await page.evaluate(() => window.LGLastSpoken)) === '1');
check('THM-04 stories are free play: no stars added', (await page.evaluate(() => state.stars)) === starsBefore);
// Ends with where to find it, and never quotes NKJV text (paraphrase only, so the verse ledger isn't touched).
const text = await page.evaluate(() => LGStories.allText());
check('THM-04 each story says where to read it in the Bible', await page.evaluate(() => LGStories.ORDER.every(id => /\d/.test(LGStories.STORIES[id].find))));
check('THM-04 story text is our own short retelling (no quotation marks, under 900 words)', !/[“”"]/.test(text) && text.split(/\s+/).length < 900, text.split(/\s+/).length + ' words');
await page.evaluate(() => { state.cloudSettings = { quiet_hours: { start: '00:00', end: '23:59' } }; LGApp.openStories(); });
check('THM-04 Story time stays closed in quiet hours', await activeScreen() === 'home');
await page.evaluate(() => { state.cloudSettings = {}; });

// Phone size: the story page fits without sideways scrolling.
await page.setViewportSize({ width: 390, height: 844 });
await page.evaluate(() => LGApp.openStory('creation'));
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
check('THM-04 story page fits a phone screen', !overflow);
await shot('story-phone');
await page.evaluate(() => LGApp.goHome(true));
await shot('ark-home-phone');

check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
server.close();
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} theme checks passed`);
process.exit(failed ? 1 : 0);
