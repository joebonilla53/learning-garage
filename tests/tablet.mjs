// Tablet and app-store checks for Learning Garage (Android tablets, iPad, Fire). Run: npm test
// TAB-01 icons + manifest, TAB-02 kid screens fit iPad and Android tablets, TAB-03 speech + back button
// in the Android/iPad app (Capacitor bridge, simulated), TAB-04 the app bundle holds only the kid app.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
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

// TAB-01: install icons for Android (manifest PNGs, maskable) and iPad (apple-touch-icon)
{
  const page = await browser.newPage();
  await page.goto(base + 'index.html');
  const manifest = JSON.parse(await readFile(join(root, 'manifest.webmanifest'), 'utf8'));
  const sizes = manifest.icons.filter(i => i.type === 'image/png').map(i => i.sizes + ':' + (i.purpose || 'any'));
  check('TAB-01 manifest has 192 + 512 PNG icons and a maskable icon',
    sizes.includes('192x192:any') && sizes.includes('512x512:any') && sizes.includes('512x512:maskable'), sizes.join(' '));
  const links = await page.evaluate(() => ({
    apple: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'),
    capable: document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content,
  }));
  const missing = [];
  for (const src of [links.apple, ...manifest.icons.map(i => i.src)]) {
    if (!src || (await page.request.get(base + src)).status() !== 200) missing.push(src);
  }
  check('TAB-01 iPad home-screen icon and full-screen tags, all icons load', links.capable === 'yes' && missing.length === 0, missing.join(', '));
  const sw = await readFile(join(root, 'sw.js'), 'utf8');
  check('TAB-01 offline cache includes the tablet files', ['tablet.css', 'native-bridge.js', 'icons/apple-touch-icon.png'].every(f => sw.includes(f)));
  await page.close();
}

// TAB-02: kid screens fit common tablets in portrait without long scrolling; answer buttons stay big
// PHN-01 (docs/STORE-RELEASE.md): the same screens fit phones, since the apps ship to iPhone and Android phones too.
const tablets = { 'iPad 9.7in': [768, 1024], 'iPad 10th gen': [820, 1180], 'Fire HD 10': [800, 1280], 'Galaxy Tab A': [800, 1280],
  'PHN-01 iPhone SE': [375, 667], 'PHN-01 iPhone 15': [393, 852], 'PHN-01 Pixel 8': [412, 915], 'PHN-01 small Android': [360, 640] };
for (const [name, [width, height]] of Object.entries(tablets)) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true });
  await page.goto(base + 'index.html');
  const tooTall = [];
  // Numbers lists ten games, so on a phone it is a menu that scrolls; the other screens must fit.
  for (const label of width < 500 ? ['Letters', 'Sounds', 'Words'] : ['Letters', 'Sounds', 'Words', 'Numbers']) {
    await page.click(`#home button:has-text("${label}")`);
    await page.waitForTimeout(300);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    if (h > height * 1.1) tooTall.push(`${label}=${h}px`);
    await page.click('.screen.active .home-btn');
  }
  const homeH = await page.evaluate(() => document.documentElement.scrollHeight);
  if (homeH > height * 1.1) tooTall.push(`home=${homeH}px`);
  check(`TAB-02 kid screens fit ${name} (${width}x${height})`, tooTall.length === 0, tooTall.join(', '));
  await page.close();
}
{
  // Landscape is not locked on every device (Android 16 ignores the lock on big screens): it must stay usable.
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true });
  await page.goto(base + 'index.html');
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  check('TAB-02 home fits a landscape tablet (1280x800)', h <= 800 * 1.1, h + 'px');
  await page.close();
}

// TAB-03: inside the Android/iPad app, speech goes to the native text-to-speech plugin and Back goes home
{
  const page = await browser.newPage({ viewport: { width: 800, height: 1280 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.__native = { calls: [], listeners: {} };
    window.Capacitor = {
      isNativePlatform: () => true,
      getPlatform: () => 'android',
      nativePromise: (plugin, method, opts) => { window.__native.calls.push({ plugin, method, opts }); return Promise.resolve({}); },
      addListener: (plugin, event, cb) => { window.__native.listeners[plugin + '.' + event] = cb; return { remove() {} }; },
    };
  });
  await page.goto(base + 'index.html');
  await page.click('#strand-letters');   // not :has-text("Letters"): a Pit Crew mission chip says "Play 5 in Letters" too
  await page.waitForTimeout(300);
  await page.evaluate(() => LGAudio.speak('A cheer a grown-up typed, which has no recording.')); // recorded lines play from voice/ instead
  await page.waitForTimeout(200);
  const spoke = await page.evaluate(() => window.__native.calls.filter(c => c.plugin === 'TextToSpeech' && c.method === 'speak').map(c => c.opts.text));
  check('TAB-03 speech without a recording goes to the tablet text-to-speech engine', spoke.length > 0 && spoke.every(t => typeof t === 'string' && t.length), spoke.slice(-1)[0] || 'nothing spoken');
  const before = await page.$eval('.screen.active', e => e.id);
  await page.evaluate(() => window.__native.listeners['App.backButton']());
  const after = await page.$eval('.screen.active', e => e.id);
  check('TAB-03 Android back button goes home instead of closing the app', before !== 'home' && after === 'home', `${before} -> ${after}`);
  check('TAB-03 no errors in app mode', errors.length === 0, errors.slice(0, 2).join(' | '));
  await page.close();
}

// NAT-01 (docs/STORE-RELEASE.md): Grown-ups → Settings offers Google sign-in in the Android app (its OAuth client is in
// shared/config.js), and the iPhone app says "use the parent website" until its iOS client ID is added.
for (const plat of ['android', 'ios']) {
  const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.addInitScript(p => {
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => p,
      nativePromise: () => Promise.resolve({}), addListener: () => ({ remove() {} }) };
  }, plat);
  await page.goto(base + 'index.html');
  await page.evaluate(() => LGApp.openParent('settings'));
  await page.waitForTimeout(300);
  const ios = await page.evaluate(() => (window.LG_CONFIG || {}).googleIosClientId);
  const btn = await page.locator('[data-act="signin"]').count();
  const want = plat === 'android' || !!ios;
  check(`NAT-01 ${plat} app ${want ? 'shows Sign in with Google' : 'points to the parent website'} in Grown-ups`, want ? btn === 1 : btn === 0 && await page.locator('text=parent website').count() > 0);
  check(`NAT-01 ${plat} no errors in Grown-ups`, errors.length === 0, errors.slice(0, 2).join(' | '));
  await page.close();
}

// APL-01: with Apple switched on, the iPhone app offers Sign in with Apple even before Google's iOS client ID is added.
{
  const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://www.gstatic.com/**', r => r.abort());
  await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript',
    body: "window.LG_CONFIG = { firebase: { apiKey: 'k', authDomain: 'x.firebaseapp.com', projectId: 'x', appId: '1:1:web:x' }, googleWebClientId: 'w.apps.googleusercontent.com', googleIosClientId: '', appleSignIn: true };" }));
  await page.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', nativePromise: () => Promise.resolve({}), addListener: () => ({ remove() {} }) }; });
  await page.goto(base + 'index.html');
  await page.evaluate(() => LGApp.openParent('settings'));
  await page.waitForTimeout(300);
  check('APL-01 iPhone app shows Sign in with Apple (and no Google button without its iOS ID)', await page.locator('[data-act="signin-apple"]').count() === 1 && await page.locator('[data-act="signin"]').count() === 0);
  check('APL-01 no errors in Grown-ups with Apple on', errors.length === 0, errors.slice(0, 2).join(' | '));
  await page.close();
}

await browser.close();
server.close();

// TAB-04: the native app bundle (www/) holds the kid app and nothing private or parent-only
execFileSync(process.execPath, [join(root, 'scripts', 'build-web.mjs')], { stdio: 'ignore' });
const www = await readdir(join(root, 'www'));
const banned = www.filter(f => ['parents', 'docs', 'firebase', 'tests', 'node_modules', 'android', 'ios', 'resources', 'package.json', 'scripts'].includes(f));
const html = await readFile(join(root, 'www', 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
const broken = [];
for (const r of refs) if (!(await stat(join(root, 'www', r)).then(() => true, () => false))) broken.push(r);
check('TAB-04 app bundle has the kid app and no parent/docs/tooling folders', www.includes('index.html') && banned.length === 0, banned.join(', '));
check('TAB-04 every file index.html loads is in the app bundle', broken.length === 0, broken.join(', '));

const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} tablet checks passed`);
process.exit(failed ? 1 : 0);
