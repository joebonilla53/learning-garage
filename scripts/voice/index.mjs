// Rebuilds voice/list.js from the clips in voice/. Run after scripts/voice/record.py.
import { readdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '../../voice');
const ids = (await readdir(dir)).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort();
await writeFile(join(dir, 'list.js'), '// Made by scripts/voice/index.mjs: the recorded clips that exist (docs/VOICE.md).\nwindow.LG_VOICE = \'' + ids.join(' ') + '\';\n');
console.log(ids.length + ' clips');
