// Checks for the Share link (shared/share.js) on the grown-up pages: parent site and adult study.
// Run: npm test (or node tests/share.mjs). Firebase is always the fake from tests/fake-firebase.mjs.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { useFakeFirebase } from './fake-firebase.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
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
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const axeSrc = await readFile(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8');
const BLANK = 'window.LG_CONFIG = { firebase: {} };';
const SITE = 'https://learn.leadthewaylogistics.info/';

// native: false = a browser with no share sheet (desktop Chrome, Fire Silk); true = records what was shared.
async function newPage({ native = false, viewport = { width: 1024, height: 900 } } = {}) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await useFakeFirebase(page, { base, config: false });
  await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: BLANK }));
  // Records every LGMetrics.track call: wraps shared/metrics.js when the page loads it (it is off on localhost, so it
  // would count nothing itself), or stands in for it on pages without it.
  await page.addInitScript(() => {
    window.__tracked = [];
    const spy = m => Object.assign({}, m, { track: (e, n) => { window.__tracked.push(e); if (m && m.track) m.track(e, n); } });
    let cur = spy(null);
    Object.defineProperty(window, 'LGMetrics', { configurable: true, get: () => cur, set: v => { cur = spy(v); } });
  });
  await page.addInitScript(native => {
    if (native) { window.__shared = []; navigator.share = d => { window.__shared.push(d); return Promise.resolve(); }; navigator.canShare = () => true; }
    else { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (e) {} }
  }, native);
  return { ctx, page };
}
async function axe(page) {
  await page.addScriptTag({ content: axeSrc });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes[0].target.join(' '));
  });
}

// ---------- Parent site: no share sheet, so the panel opens ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'parents/index.html');
  check('parent site: Share in the main menu and the footer', !!(await page.$('#topnav a[data-share]')) && !!(await page.$('.foot a[data-share]')));
  await page.click('#topnav a[data-share]');
  await page.waitForSelector('.lgshare');
  const link = await page.inputValue('#lgs-link');
  check('parent site: link points at the public parent site with a share tag', link === SITE + 'parents/?ref=share-copy', link);
  check('parent site: opening Share does not change the page', !/share/.test(await page.evaluate(() => location.hash)));
  const hrefs = await page.$$eval('.lgshare a.lgs-btn', as => as.map(a => a.getAttribute('href')));
  check('panel offers Email, Text, WhatsApp and Facebook, each tagged', hrefs.length === 4 && /^mailto:/.test(hrefs[0]) && /^sms:/.test(hrefs[1]) && /wa\.me/.test(hrefs[2]) && /facebook\.com/.test(hrefs[3]) &&
    ['email', 'sms', 'whatsapp', 'facebook'].every((m, i) => decodeURIComponent(hrefs[i]).includes('ref=share-' + m)));
  check('panel: focus starts on Copy link', await page.evaluate(() => document.activeElement.classList.contains('lgs-copy')));
  const v = await axe(page);
  check('panel: no serious accessibility problems', v.length === 0, v.join('; '));
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.click('.lgs-copy');
  await page.waitForFunction(() => document.querySelector('.lgs-done').textContent.length > 0);
  check('Copy link confirms', /copied|copy/i.test(await page.textContent('.lgs-done')));
  await page.$eval('.lgshare a[data-medium="whatsapp"]', a => { a.addEventListener('click', e => e.preventDefault()); a.click(); });
  check('metrics: copy and WhatsApp taps are counted as share:copy and share:whatsapp', JSON.stringify(await page.evaluate(() => window.__tracked)) === '["share:copy","share:whatsapp"]', JSON.stringify(await page.evaluate(() => window.__tracked)));
  await page.keyboard.press('Escape');
  check('Escape closes the panel', !(await page.$('.lgshare')));
  check('parent site: no page errors', page.errors.length === 0, page.errors.join('; '));
  await ctx.close();
}

// ---------- Parent site family page has a share card; nothing about the children goes in the link ----------
{
  const { ctx, page } = await newPage({ native: true });
  await page.goto(base + 'parents/index.html');
  await page.click('#useDevice');
  const [ga, gb] = (await page.textContent('.modal p')).match(/(\d+) \+ (\d+)/).slice(1).map(Number);
  await page.fill('#gate', String(ga + gb)); await page.click('.modal .btn.primary');
  await page.waitForSelector('#sharecard');
  await page.click('#sharecard [data-share]');
  const shared = await page.evaluate(() => window.__shared);
  check('family page: share card uses the device share sheet when there is one', shared.length === 1 && shared[0].url === SITE + 'parents/?ref=share-native', JSON.stringify(shared));
  check('metrics: a native share is counted as share:native', (await page.evaluate(() => window.__tracked)).includes('share:native'));
  check('family page: no panel when the share sheet worked', !(await page.$('.lgshare')));
  await ctx.close();
}

// ---------- Adult study: nav, footer, phone drawer ----------
{
  const { ctx, page } = await newPage();
  await page.goto(base + 'learn/index.html');
  check('study: Share in the main menu and the footer', !!(await page.$('.topnav a[data-share]')) && !!(await page.$('.foot a[data-share]')));
  await page.click('.foot a[data-share]');
  await page.waitForSelector('.lgshare');
  check('study: link points at the public study site', (await page.inputValue('#lgs-link')) === SITE + 'learn/?ref=share-copy');
  check('study: title says Study', (await page.textContent('#lgs-title')).includes('Study'));
  const v = await axe(page);
  check('study panel: no serious accessibility problems', v.length === 0, v.join('; '));
  await page.click('.lgs-close');
  check('study: Close closes the panel', !(await page.$('.lgshare')));
  await ctx.close();
}
{
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 800 } });
  await page.goto(base + 'learn/index.html');
  await page.click('#menuBtn');
  const a = await page.$('#side .mnav a[href$="#share"]');
  check('study (phone): Share is in the drawer menu', !!a);
  if (a) { await a.click(); await page.waitForSelector('.lgshare'); }
  check('study (phone): drawer Share opens the panel and closes the drawer', !!(await page.$('.lgshare')) && !(await page.evaluate(() => document.body.classList.contains('menu-open'))));
  check('study: no page errors', page.errors.length === 0, page.errors.join('; '));
  await ctx.close();
}

// ---------- Kids' play screens stay share-free ----------
{
  const src = await readFile(join(root, 'index.html'), 'utf8');
  check("kids' app does not load the share button", !/share\.js|data-share/.test(src));
}

await browser.close();
server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} share checks passed`);
process.exit(failed.length ? 1 : 0);
