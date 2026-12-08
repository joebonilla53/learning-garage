// Makes the Google Play and App Store images from the real app: screenshots for phones and tablets,
// the Play feature graphic (1024x500) and the 512px Play icon. Output: store/play/ and store/ios/.
// Run: node scripts/store-assets.mjs   (needs Playwright's Chromium; CHROME_PATH works like in the tests)
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir, copyFile, rm } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(root, path === '/' ? 'index.html' : path);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }); res.end(await readFile(file)); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

// Store sizes: Play phone 1080x1920, Play 7in + 10in tablets; App Store 6.9in iPhone (1320x2868) and 13in iPad (2064x2752).
const devices = [
  { dir: 'play/phone', w: 412, h: 732, dpr: 2.625 },
  { dir: 'play/tablet-7in', w: 600, h: 960, dpr: 2 },
  { dir: 'play/tablet-10in', w: 800, h: 1280, dpr: 2 },
  { dir: 'ios/iphone-6.9in', w: 440, h: 956, dpr: 3 },
  { dir: 'ios/ipad-13in', w: 1032, h: 1376, dpr: 2 },
];
const shots = [
  ['1-home', async p => {}],
  ['2-letters', async p => { await p.click('#home button:has-text("Letters")'); }],
  ['3-todays-drive', async p => { await p.click('#home [data-go="drive"]', { force: true }); await p.waitForTimeout(2500); }],
  ['4-numbers', async p => { await p.click('#home button:has-text("Numbers")'); await p.waitForTimeout(300); await p.click('.screen.active button:has-text("Find the number")'); await p.waitForTimeout(2500); }],
];
await rm(join(root, 'store'), { recursive: true, force: true });
for (const d of devices) {
  await mkdir(join(root, 'store', d.dir), { recursive: true });
  for (const [name, go] of shots) {
    const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.dpr, hasTouch: true, isMobile: d.w < 700, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.speechSynthesis && (window.speechSynthesis.speak = () => {}); });
    await page.goto(base + 'index.html');
    await page.waitForTimeout(500);
    await go(page);
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(root, 'store', d.dir, name + '.png') });
    await ctx.close();
  }
  console.log('store/' + d.dir, shots.length, 'screenshots');
}

// Play feature graphic (1024x500): app icon, name and one line, on the brand's chapel navy.
{
  const icon = (await readFile(join(root, 'icons/icon-512.png'))).toString('base64');
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.setContent(`<html><body style="margin:0;width:1024px;height:500px;display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;
    background:radial-gradient(circle at 20% 30%,#2b3b5e,#1E2A44 60%,#141c2e);font-family:'Fraunces','Georgia',serif;color:#F6F1E7">
    <img src="data:image/png;base64,${icon}" style="width:260px;height:260px;border-radius:56px;box-shadow:0 18px 40px rgba(0,0,0,.35)">
    <div><div style="font-size:76px;font-weight:800;line-height:1.02">Learning<br>Garage</div>
    <div style="margin-top:22px;font-size:30px;color:#C9A24A;font-family:'Lexend','Helvetica',sans-serif">Letters, sounds, words and numbers</div>
    <div style="margin-top:8px;font-size:24px;opacity:.85;font-family:'Lexend','Helvetica',sans-serif">For ages 3 to 6 · No ads · Grown-up check-ins</div></div></body></html>`);
  await page.screenshot({ path: join(root, 'store/play/feature-graphic-1024x500.png') });
  await page.close();
  await copyFile(join(root, 'icons/icon-512.png'), join(root, 'store/play/icon-512.png'));
  console.log('store/play feature graphic + icon');
}
await browser.close();
server.close();
