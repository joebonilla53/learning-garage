// Edition checks (shared/editions.js, docs/EDITIONS.md): one engine, two looks.
// Run: npm test (or node tests/editions.mjs). Exits non-zero on any failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); };
await mkdir(join(root, 'test-results'), { recursive: true });
const shot = (page, name) => page.screenshot({ path: join(root, 'test-results', 'edition-' + name + '.png'), fullPage: true });
const axeSrc = await readFile(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8');
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

async function newPage(viewport, init) {
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  return { ctx, page };
}
const settle = page => page.waitForTimeout(250);
const cssVar = (page, v) => page.evaluate(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim(), v);
async function axe(page) {
  await page.addScriptTag({ content: axeSrc });
  return page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } }))
    .violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes[0].target.join(' ')));
}

// ---------- Neutral is the default and looks exactly as before ----------
{
  const { ctx, page } = await newPage({ width: 800, height: 1280 });
  await page.goto(base + 'index.html'); await settle(page);
  check('neutral is the default edition', await page.evaluate(() => document.documentElement.dataset.edition === 'neutral' && LGEdition.id() === 'neutral' && !LGEdition.chosen()));
  check('neutral: kid home unchanged (title, no tagline)', (await page.textContent('#homeTitle')) === 'Learning Garage' && await page.isHidden('#homeTagline'));
  check('neutral: grown-up screens use the brand linen palette', (await cssVar(page, '--ed-bg')) === '#f6f1e7' && (await cssVar(page, '--ed-primary')) === '#1e2a44');
  check('neutral: no script errors', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
}

// ---------- Parent website: first-setup pick, faith look, verse, account toggle ----------
{
  const { ctx, page } = await newPage({ width: 390, height: 844 }, () => sessionStorage.setItem('lgpMode', 'device'));
  await page.goto(base + 'parents/index.html#/family'); await settle(page);
  check('parents: first setup asks for an edition', await page.isVisible('#edcard') && (await page.$$('#edcard button[data-edition]')).length === 2);
  await page.click('#edcard button[data-edition="faith"]'); await settle(page);
  check('parents: picking faith applies it and saves it', await page.evaluate(() => document.documentElement.dataset.edition === 'faith' && localStorage.getItem('lgEdition') === 'faith'));
  check('parents: faith palette is the navy ground with linen text and gold', (await cssVar(page, '--bg')) === '#141b2d' && (await cssVar(page, '--ink')) === '#f3ecdd' && (await cssVar(page, '--gold')) === '#d9b565');
  check('parents: edition chooser is not asked again', !(await page.$('#edcard')));
  check('parents: faith shows the tagline and the daily verse', await page.isVisible('.foot .tagline') && await page.isVisible('.verse blockquote'));
  const v = await axe(page);
  check('parents: faith family page passes accessibility checks (contrast included)', v.length === 0, v.join(', '));
  await shot(page, 'faith-family-390');
  await page.goto(base + 'parents/index.html#/account'); await settle(page);
  check('parents: account offers the edition and a verse switch', await page.isVisible('#edcard button[data-edition="neutral"]') && await page.isVisible('#verseOn'));
  await page.uncheck('#verseOn');
  await page.goto(base + 'parents/index.html#/family'); await settle(page);
  check('parents: verse can be turned off', !(await page.$('.verse')));
  await page.goto(base + 'parents/index.html#/account'); await settle(page);
  await page.click('#edcard button[data-edition="neutral"]'); await settle(page);
  check('parents: switching back to neutral gives the linen palette', (await cssVar(page, '--bg')) === '#f6f1e7' && await page.evaluate(() => document.documentElement.dataset.edition === 'neutral'));
  check('parents: no script errors', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
}

// ---------- Faith (dark) across the parent website's screens ----------
{
  const { ctx, page } = await newPage({ width: 390, height: 844 }, () => { localStorage.setItem('lgEdition', 'faith'); sessionStorage.setItem('lgpMode', 'demo'); });
  await page.goto(base + 'parents/index.html#/family'); await settle(page);
  const href = await page.getAttribute('a.kid', 'href');
  const bad = [];
  for (const route of ['#/family', href, href.replace('/overview', '/skills'), href.replace('/overview', '/trends'), href.replace('/overview', '/settings'), '#/account']) {
    await page.goto(base + 'parents/index.html' + route); await settle(page);
    (await axe(page)).forEach(v => bad.push(route + ': ' + v));
    await shot(page, 'faith-' + route.replace(/[#/]+/g, '-').replace(/^-/, ''));
  }
  check('parents: every faith screen passes accessibility checks on the navy ground', bad.length === 0, bad.slice(0, 4).join(' | '));
  check('parents: no script errors (faith screens)', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
}

// ---------- Marketing link and faith landing page ----------
{
  const { ctx, page } = await newPage({ width: 1280, height: 900 });
  await page.goto(base + 'parents/index.html?edition=faith'); await settle(page);
  check('parents: ?edition=faith link opens the faith landing page', (await page.textContent('.hero h1')).includes('grow in wisdom') && (await page.textContent('.brand')).includes('Learning Garage'));
  const v = await axe(page);
  check('parents: faith landing page passes accessibility checks', v.length === 0, v.join(', '));
  await shot(page, 'faith-welcome-1280');
  await ctx.close();
}

// ---------- Kid app in the faith edition ----------
{
  const { ctx, page } = await newPage({ width: 800, height: 1280 }, () => localStorage.setItem('lgEdition', 'faith'));
  await page.goto(base + 'index.html'); await settle(page);
  check('kid: faith shows the home tagline', await page.isVisible('#homeTagline') && (await page.textContent('#homeTagline')).length > 10);
  check("kid: the child's theme colors are untouched", (await cssVar(page, '--bg1')) === '#1a2a4a' && await page.evaluate(() => document.body.dataset.theme === 'cars'));
  const h = await page.evaluate(() => document.querySelector('#home').scrollHeight);
  check('kid: faith home still fits one tablet screen', h <= 1280, h + 'px');
  await shot(page, 'faith-kid-home');
  await page.evaluate(() => LGApp.openParent('overview')); await settle(page);
  check('kid: grown-ups overview shows the daily verse', await page.isVisible('#parentBody .verse'));
  await shot(page, 'faith-kid-dashboard');
  const kidBad = [];
  for (const t of await page.$$eval('#parentBody .tabs button', bs => bs.map(b => b.dataset.tab))) {
    await page.click(`#parentBody .tabs [data-tab="${t}"]`); await settle(page);
    (await axe(page)).filter(v => v.startsWith('color-contrast')).forEach(v => kidBad.push(t + ': ' + v));
  }
  check('kid: faith grown-ups dashboard text keeps its contrast on every tab', kidBad.length === 0, kidBad.slice(0, 4).join(' | '));
  await page.evaluate(() => LGApp.openParent('settings')); await settle(page);
  check('kid: grown-ups settings offer the edition', (await page.$$('#parentBody button[data-edition]')).length === 2 && await page.isVisible('#parentBody [data-verse="0"]'));
  await page.click('#parentBody [data-verse="0"]'); await settle(page);
  await page.evaluate(() => LGApp.openParent('overview')); await settle(page);
  check('kid: verse switch hides it', !(await page.$('#parentBody .verse')));
  await page.evaluate(() => LGApp.openParent('settings')); await settle(page);
  await page.click('#parentBody button[data-edition="neutral"]'); await settle(page);
  await page.evaluate(() => LGApp.goHome(true)); await settle(page);
  check('kid: switching to neutral removes the tagline', await page.isHidden('#homeTagline') && await page.evaluate(() => document.documentElement.dataset.edition === 'neutral'));
  check('kid: same progress model in both editions', await page.evaluate(() => typeof state.skills === 'object' && localStorage.getItem('lgEdition') === 'neutral'));
  check('kid: no script errors', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
}

// ---------- Parent account carries the edition (no database change) ----------
{
  const SUPA = 'https://fake-project.supabase.co';
  let meta = { edition: 'faith', edition_verse: true }, saved = null;
  const { ctx, page } = await newPage({ width: 390, height: 844 }, () => localStorage.setItem('lgCloudSession', JSON.stringify({ access_token: 't', refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1', email: 'p@example.com' } })));
  await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.LG_CONFIG = { supabaseUrl: '${SUPA}', supabaseAnonKey: 'anon' };` }));
  await page.route(SUPA + '/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/auth/v1/user' && r.request().method() === 'PUT') { saved = JSON.parse(r.request().postData()).data; meta = Object.assign({}, meta, saved); return r.fulfill({ json: { id: 'u1', user_metadata: meta } }); }
    if (u.pathname === '/auth/v1/user') return r.fulfill({ json: { id: 'u1', email: 'p@example.com', user_metadata: meta } });
    return r.fulfill({ json: [] });
  });
  await page.goto(base + 'parents/index.html#/family'); await settle(page); await settle(page);
  check('account: a new device follows the edition saved on the parent account', await page.evaluate(() => LGEdition.id() === 'faith' && document.documentElement.dataset.edition === 'faith'));
  await page.goto(base + 'parents/index.html#/account'); await settle(page);
  await page.click('#edcard button[data-edition="neutral"]'); await settle(page);
  check('account: changing the edition saves it to the parent account', saved && saved.edition === 'neutral');
  check('account: no script errors', page.errors.length === 0, page.errors.join(' | '));
  await ctx.close();
}

await browser.close();
server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} edition checks passed`);
process.exit(failed.length ? 1 : 0);
