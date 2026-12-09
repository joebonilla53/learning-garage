// Applies settings from shared/config.js to the native projects after `npx cap sync`.
// iOS: Google Sign-In returns to the app through a URL scheme made from the iOS OAuth client ID (reversed),
// so Info.plist needs that scheme whenever googleIosClientId is set. Safe to run again: it replaces its own entry.
// Run: node scripts/native-config.mjs   (npm run cap:sync does it for you)
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sandbox = { window: {} };
vm.runInNewContext(await readFile(join(root, 'shared/config.js'), 'utf8'), sandbox);
const cfg = sandbox.window.LG_CONFIG || {};

const plistPath = join(root, 'ios/App/App/Info.plist');
let plist = await readFile(plistPath, 'utf8');
const START = '<!-- lg:google-url-scheme -->', END = '<!-- /lg:google-url-scheme -->';
plist = plist.replace(new RegExp(`\\s*${START}[\\s\\S]*?${END}`), '');
const id = String(cfg.googleIosClientId || '').trim();
if (id) {
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) throw new Error('googleIosClientId does not look like an OAuth client ID: ' + id);
  const scheme = id.split('.').reverse().join('.');
  const block = `\n\t${START}\n\t<key>CFBundleURLTypes</key>\n\t<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLName</key>\n\t\t\t<string>google-sign-in</string>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>${scheme}</string>\n\t\t\t</array>\n\t\t</dict>\n\t</array>\n\t${END}`;
  if (/<key>CFBundleURLTypes<\/key>/.test(plist)) throw new Error('Info.plist already has CFBundleURLTypes: add the Google scheme ' + scheme + ' to it by hand.');
  plist = plist.replace(/\n<\/dict>\s*<\/plist>\s*$/, `${block}\n</dict>\n</plist>\n`);
  console.log('iOS: Google sign-in URL scheme', scheme);
} else console.log('iOS: googleIosClientId is blank, so the iPhone app shows "sign in on the parent website" instead.');
await writeFile(plistPath, plist);
