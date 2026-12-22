// Writes into web/sw.js the list of the files that make up the game, each with its fingerprint.
// Usage: node tools/make_sw.mjs, after every change in web/
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const WEB = new URL('../web/', import.meta.url), SW = new URL('sw.js', WEB);
const LIST = /const FILES = (\{[^}]*\});/;
const SKIP = ['sw.js', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-mask.png']; // the worker itself, and icons that only installing needs

/** { path: sha256 } of everything the game is made of. */
export function made(dir = '') {
  const list = {};
  for (const d of fs.readdirSync(new URL(dir || './', WEB), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const f = dir + d.name;
    if (d.isDirectory()) Object.assign(list, made(f + '/'));
    else if (!d.name.startsWith('.') && !SKIP.includes(f)) list[f] = createHash('sha256').update(fs.readFileSync(new URL(f, WEB))).digest('base64');
  }
  return list;
}
/** The list that sw.js carries now. */
export const written = () => { const m = LIST.exec(fs.readFileSync(SW, 'utf8'))[1].replace(/,(\s*\})$/, '$1'); return JSON.parse(m); };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const list = made(), was = written(), changed = Object.keys({ ...was, ...list }).filter((f) => was[f] !== list[f]);
  const text = Object.entries(list).map(([f, h]) => `  ${JSON.stringify(f)}: ${JSON.stringify(h)},\n`).join('');
  fs.writeFileSync(SW, fs.readFileSync(SW, 'utf8').replace(LIST, () => `const FILES = {\n${text}};`));
  console.log(`${Object.keys(list).length} files, ${changed.length} changed`);
}
