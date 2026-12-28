// What in the game was made by others: the page «Crediti e licenze», the texts that travel with the game, CREDITS.md and the build files of the two apps have to say the same. Run: node --test tests/licences.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import './three.mjs';
import { T } from '../web/src/text.js';
import { INSIDE, OTHERS } from '../web/src/licences.js';
import { Bridge, shell } from '../web/src/bridge.js';

const { Ui } = await import('../web/src/ui.js'), ROOT = new URL('../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8'), CREDITS = read('CREDITS.md');
/** What each licence says, in this order, from its first words to its last: a text that was cut anywhere has lost one of these. */
const WORDS = {
  MIT: ['Copyright', 'Permission is hereby granted, free of charge, to any person obtaining a copy', 'The above copyright notice and this permission notice shall be included in', 'THE SOFTWARE IS PROVIDED "AS IS"', 'DEALINGS IN THE SOFTWARE.'], ISC: ['Copyright', 'Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee', 'THE SOFTWARE IS PROVIDED "AS IS"', 'PERFORMANCE OF THIS SOFTWARE.'],
  'SIL Open Font License 1.1': ['Copyright', 'SIL OPEN FONT LICENSE Version 1.1', 'PREAMBLE', 'DEFINITIONS', 'PERMISSION & CONDITIONS', '1)', '2)', '3)', '4)', '5)', 'TERMINATION', 'DISCLAIMER', 'OTHER DEALINGS IN THE FONT SOFTWARE.'],
  'Apache License 2.0': ['Apache License', 'Version 2.0, January 2004', '1. Definitions.', '2. Grant of Copyright License.', '3. Grant of Patent License.', '4. Redistribution.', '5. Submission of Contributions.', '6. Trademarks.', '7. Disclaimer of Warranty.', '8. Limitation of Liability.', '9. Accepting Warranty or Additional Liability.', 'END OF TERMS AND CONDITIONS', 'limitations under the License.'],
}, whole = (t, lic) => new RegExp(`${WORDS[lic].map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')).join('[\\s\\S]*?')}\\s*$`).test(t);

test('every licence in the game is on the page, once, and its text is whole and is that licence', () => {
  const all = fs.readdirSync(new URL('web/', ROOT), { recursive: true }).map((f) => `${f}`.replaceAll('\\', '/')).filter((f) => /licen[sc]e/i.test(f.split('/').pop()) && !f.endsWith('.js')).sort();
  assert.deepEqual(OTHERS.filter((x) => x.text).map((x) => x.text).sort(), all); assert.ok(all.length >= 6); assert.equal(new Set(OTHERS.map((x) => x.id)).size, OTHERS.length);
  for (const x of OTHERS) { if (!x.text) { assert.equal(x.lic, 'CC0 1.0', `${x.id}: only what asks for nothing may come without its text`); continue; } const t = read(`web/${x.text}`); assert.ok(whole(t, x.lic), x.id); for (const cut of [0.2, 0.5, 0.9, 0.99]) assert.ok(!whole(t.slice(0, t.length * cut), x.lic), `${x.id}, cut`); assert.ok(!whole(t.slice(t.length * 0.5), x.lic), `${x.id}, without its beginning`); }
});

/** What a typeface says of itself, by number (0 whose it is, 1 the family, 3, 4 and 6 its other names): the table «name» of a WOFF2, opened as a browser does. */
const named = (f) => {
  const b = fs.readFileSync(new URL(f, ROOT)), num = () => { let v = 0, x; do { x = b[p++]; v = v * 128 + (x & 127); } while (x > 127); return v; }; let p = 48, at = 0, from = -1; assert.equal(b.toString('latin1', 0, 4), 'wOF2', f);
  for (let i = b.readUInt16BE(12); i--;) { const k = b[p++], tag = k & 63, moved = tag === 10 || tag === 11 ? k < 192 : k > 63; if (tag === 63) p += 4; let n = num(); if (moved) n = num(); if (tag === 5) from = at; at += n; } // 5 is name, 10 and 11 the drawings, that travel packed in another way
  const t = zlib.brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20))).subarray(from), w = (o) => t.readUInt16BE(o), text = (r) => { const s = w(4) + w(r + 10); return Buffer.from(t.subarray(s, s + w(r + 8))).swap16().toString('utf16le'); };
  return Object.fromEntries(Array.from({ length: w(2) }, (_, i) => 6 + i * 12).filter((r) => w(r) === 3).map((r) => [w(r + 6), text(r)]));
}, flat = (t) => t.replace(/\s+/g, ' '), bare = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
test('no typeface without its licence, none with a name that its licence keeps for the original, and the versions are those that are really here', () => {
  const css = fs.readdirSync(new URL('web/css/', ROOT)).map((f) => read(`web/css/${f}`)).join('\n'), faces = [...css.matchAll(/@font-face \{ font-family: '?([^;']+)'?;[^}]*url\(\.\.\/fonts\/([^)]+)\)/g)].map((m) => [m[2], m[1]]), fonts = fs.readdirSync(new URL('web/fonts/', ROOT)).filter((f) => f.endsWith('.woff2')); assert.ok(fonts.length >= 6);
  assert.deepEqual(faces.map(([f]) => f).sort(), fonts.sort(), 'every file is in the style sheets, and what they ask for is here'); const all = [], start = read('web/src/main.js'); assert.equal((css.match(/@font-face/g)).length, faces.length);
  for (const [f, face] of faces) {
    const n = named(`web/fonts/${f}`), who = OTHERS.filter((x) => x.text?.startsWith('fonts/') && n[1].startsWith(x.name)); assert.equal(who.length, 1, `${f}: ${n[1]}`); const text = flat(read(`web/${who[0].text}`)); assert.ok(n[0].length > 40 && text.includes(flat(n[0])), `${f}: the notice inside it is the one of its licence`);
    const kept = [...text.matchAll(/with Reserved Font Names? ((?:[ ,]|and|"[^"]+")+)/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])); all.push(...kept); assert.equal(/with Reserved Font/i.test(text), kept.length > 0, who[0].text); // all of them are cut to the letters that are needed: none is the original
    for (const k of kept) { for (const id of [1, 3, 4, 6, 16, 18, 21, 25]) assert.ok(!bare(n[id] || '').includes(bare(k)), `${f}, name ${id}: ${n[id]}`); for (const x of [f, face, who[0].name]) assert.ok(!bare(x).includes(bare(k)), `${x}: ${k} is the name of the original`); }
    assert.ok(new RegExp(`\\d+px "?${face}"?'`).test(start), `${face} is not loaded before the first scene: its signs would be drawn with another one`);
  }
  assert.deepEqual([...new Set(all)], ['Bowlby', 'Bowlby One', 'Bowlby One SC']); for (const f of fs.readdirSync(new URL('web/', ROOT), { recursive: true }).map((x) => `${x}`.replaceAll('\\', '/')).filter((x) => /\.(js|css|html|webmanifest)$/.test(x))) assert.doesNotMatch(read(`web/${f}`).replaceAll('LICENSE-bowlby-one.txt', '').replace(f === 'src/licences.js' ? /\{ id: 'bowlby',.*/ : f === 'src/text.js' ? /bowlby: '[^']*'/ : /$^/, ''), /bowlby/i, `${f}: that name is only for saying where Oath Block comes from`);
  assert.match(T.licences.what.bowlby, /ricavato da Bowlby One di Vernon Adams/); assert.ok(OTHERS.some((x) => x.name === `three.js r${/const REVISION = '(\d+)'/.exec(read('web/vendor/three.core.js'))[1]}`)); assert.match(read('tools/build_map.mjs'), /world-atlas@2/);
});

test('CREDITS.md names all of them with the same licence, and keeps the list of what is still to be proved', () => {
  for (const x of OTHERS) { const row = CREDITS.split('\n').find((l) => l.startsWith('|') && x.name.split(', ').every((n) => l.includes(n)) && l.includes(x.lic)); assert.ok(row, `CREDITS.md: ${x.name}, ${x.lic}`); if (x.text) assert.ok(row.includes(x.text.split('/').pop()), `${x.id}: where its text is`); }
  for (const f of ['boxers.js', 'boxers2.js', 'maker.js', 'hands.js', 'head_a.png', 'head_b.png', 'head_c.png', 'body.png', 'skin_l.webp', 'skin_d.webp', 'face_l.webp', 'face_d.webp', 'world.js', 'halls/alba.webp', 'halls/nottedoro.webp']) { assert.ok(CREDITS.includes(f), `CREDITS.md does not say where ${f} comes from`); assert.ok(fs.existsSync(new URL(`web/assets/${f}`, ROOT)), f); }
  const [, open] = CREDITS.split('## Da confermare prima di pubblicare'); assert.ok(open, 'the heading that tools/ready.mjs names'); for (const w of ['fotografie della pelle', 'librerie delle app', 'Di chi è il gioco']) assert.ok(open.includes(w), `still to be proved: ${w}`); for (const w of ['halls/', 'Bowlby']) assert.ok(!open.includes(w), `${w}: this one is closed, the pictures were taken from the game and the typeface has a name of its own`);
});

test('the libraries of the two apps are the ones of their build files, with those versions, on the page and in CREDITS.md', () => {
  const toml = read('android/gradle/libs.versions.toml'), gradle = read('android/app/build.gradle.kts'), v = Object.fromEntries([...toml.matchAll(/^(\w+) = "([^"]+)"$/gm)].map((m) => [m[1], m[2]])), lib = Object.fromEntries([...toml.matchAll(/^([\w-]+) = \{ module = "([^"]+)"(?:, version\.ref = "(\w+)")? \}$/gm)].map((m) => [m[1].replaceAll('-', '.'), [m[2], v[m[3]] || '']]));
  const used = [...gradle.matchAll(/(?<![A-Za-z])implementation\((?:platform\()?libs\.([\w.]+)\)/g)].map((m) => lib[m[1]]), bom = used.find(([m]) => m.endsWith('firebase-bom')), want = used.filter((x) => x !== bom).map(([m, n]) => `${m} ${n || `(firebase-bom ${bom[1]})`}`); assert.ok(want.length >= 9);
  assert.deepEqual([...INSIDE.android].sort(), want.sort());
  const pbx = read('ios/UltimoGong.xcodeproj/project.pbxproj'), swift = [...pbx.matchAll(/repositoryURL = "[^"]*\/([^/"]+)\.git";\s*requirement = \{\s*kind = \w+;\s*minimumVersion = ([\d.]+);/g)].map((m) => `${m[1]} ${m[2]}`); assert.equal(swift.length, 2); assert.deepEqual([...INSIDE.ios].sort(), swift.sort());
  for (const l of [...INSIDE.android, ...INSIDE.ios]) assert.ok(CREDITS.includes(`\`${l}\``), `CREDITS.md: ${l}`);
  if (/excludes \+= setOf\([^)]*META-INF\/LICENSE/.test(gradle)) assert.doesNotMatch(T.licences.insideSay, /pacchett|testo|leggi/i, 'the build takes their texts out of the app: the page cannot say where they are');
});

/** The page drawn on nothing, on the site or inside an app. */
const draw = (platform, ...a) => { let html = ''; const pre = { isConnected: true, textContent: '' }, was = shell.platform, o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: (q) => (q === '.diag' ? pre : null) }, app: {}, set: (h) => { html = h; } }); shell.platform = platform; try { const done = o.credits(...a); return { html, pre, done }; } finally { shell.platform = was; } };
test('the page: a line for each, a tap opens its text; the libraries only inside the app that has them', async () => {
  assert.ok(shell instanceof Bridge || shell.platform === 'web'); const { html } = draw('web'); for (const x of OTHERS) { assert.ok(html.includes(x.name) && html.includes(x.lic) && T.licences.what[x.id], x.id); assert.equal(html.includes(`data-a="credits" data-v="${x.id}"`), !!x.text, x.id); }
  for (const l of [...INSIDE.android, ...INSIDE.ios]) assert.ok(!html.includes(l), 'on the site there are none'); for (const k of ['android', 'ios']) { const h = draw(k).html; for (const l of INSIDE[k]) assert.ok(h.includes(l), l); for (const l of INSIDE[k === 'ios' ? 'android' : 'ios']) assert.ok(!h.includes(l), l); }
  const real = globalThis.fetch, asked = []; try {
    globalThis.fetch = async (f) => { asked.push(f); return { ok: true, text: async () => read(`web/${f}`) }; }; const one = draw('web', 'anton'); await one.done; assert.deepEqual(asked, ['fonts/LICENSE-anton.txt']); assert.match(one.pre.textContent, /SIL OPEN FONT LICENSE/); assert.match(one.html, /data-a="credits"[^>]*aria-label/);
    for (const bad of [async () => ({ ok: false }), async () => { throw new Error('no'); }]) { globalThis.fetch = bad; const two = draw('web', 'ultra'); await two.done; assert.ok(two.pre.textContent.includes('fonts/LICENSE-ultra.txt'), 'it says where the text is'); }
  } finally { globalThis.fetch = real; }
  assert.equal(draw('web', 'nobody').html, html, 'a name that is not there is the page itself');
});
