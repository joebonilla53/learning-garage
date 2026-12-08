// Automated checks for the parent website (parents/).
// Run: npm test. Firebase is faked (tests/fake-firebase.mjs) with Playwright request routing,
// so these checks never touch a real backend. Exits non-zero on any failure.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { useFakeFirebase, fakeDb, docsUnder } from './fake-firebase.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = join(root, path);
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
await mkdir(join(root, 'test-results'), { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

// Cloud client checks (Firebase) live in tests/cloud.mjs; the parent site uses the same fake Firebase SDK.

// Parent-site checks are appended below by the parent-site build (see docs/PARENT-SITE-PLAN.md).
let parentSite = null;
try { parentSite = (await import('./parents-site.mjs')).default; } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
if (parentSite) await parentSite({ browser, base, check, root, useFakeFirebase, fakeDb, docsUnder });

await browser.close();
server.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} parent site checks passed`);
process.exit(failed.length ? 1 : 0);
