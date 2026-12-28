// What in the game was made by others: the page «Crediti e licenze», the texts that travel with the game, CREDITS.md and the build files of the two apps have to say the same. Run: node --test tests/licences.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual as alike } from 'node:util';
import zlib from 'node:zlib';
import './three.mjs';
import { T } from '../web/src/text.js';
import { INSIDE, OTHERS } from '../web/src/licences.js';
import { Bridge, shell } from '../web/src/bridge.js';
import { android, asked, filled, kept, KEPT, NOTES, notes, open, page } from '../tools/app_licences.mjs';
import { made } from '../tools/make_sw.mjs';
import { gradle } from './libraries.mjs';

const { Ui } = await import('../web/src/ui.js'), ROOT = new URL('../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8'), CREDITS = read('CREDITS.md'), SAID = kept(); // what the machines of GitHub have said of the libraries of the two apps, if they have
/** What each licence says, in this order, from its first words to its last: a text that was cut anywhere has lost one of these. */
const WORDS = {
  MIT: ['Copyright', 'Permission is hereby granted, free of charge, to any person obtaining a copy', 'The above copyright notice and this permission notice shall be included in', 'THE SOFTWARE IS PROVIDED "AS IS"', 'DEALINGS IN THE SOFTWARE.'], ISC: ['Copyright', 'Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee', 'THE SOFTWARE IS PROVIDED "AS IS"', 'PERFORMANCE OF THIS SOFTWARE.'],
  'SIL Open Font License 1.1': ['Copyright', 'SIL OPEN FONT LICENSE Version 1.1', 'PREAMBLE', 'DEFINITIONS', 'PERMISSION & CONDITIONS', '1)', '2)', '3)', '4)', '5)', 'TERMINATION', 'DISCLAIMER', 'OTHER DEALINGS IN THE FONT SOFTWARE.'],
  'Apache License 2.0': ['Apache License', 'Version 2.0, January 2004', '1. Definitions.', '2. Grant of Copyright License.', '3. Grant of Patent License.', '4. Redistribution.', '5. Submission of Contributions.', '6. Trademarks.', '7. Disclaimer of Warranty.', '8. Limitation of Liability.', '9. Accepting Warranty or Additional Liability.', 'END OF TERMS AND CONDITIONS', 'limitations under the License.'],
}, whole = (t, lic) => new RegExp(`${WORDS[lic].map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')).join('[\\s\\S]*?')}\\s*$`).test(t);

test('every licence in the game is on the page, once, and its text is whole and is that licence', () => {
  const all = fs.readdirSync(new URL('web/', ROOT), { recursive: true }).map((f) => `${f}`.replaceAll('\\', '/')).filter((f) => /licen[sc]e/i.test(f.split('/').pop()) && !f.endsWith('.js')).sort();
  const others = OTHERS.filter((x) => x.text).map((x) => x.text), libs = Object.values(INSIDE).flat().map((g) => g.text).filter((t) => t && !others.includes(t)); assert.deepEqual([...others, ...new Set(libs)].sort(), all); assert.ok(all.length >= 6); assert.equal(new Set(OTHERS.map((x) => x.id)).size, OTHERS.length);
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
  const [, list] = CREDITS.split('## Da confermare prima di pubblicare'); assert.ok(list, 'the heading that tools/ready.mjs names'); for (const w of ['fotografie della pelle', 'Di chi è il gioco']) assert.ok(list.includes(w), `still to be proved: ${w}`); for (const w of ['halls/', 'Bowlby']) assert.ok(!list.includes(w), `${w}: this one is closed, the pictures were taken from the game and the typeface has a name of its own`);
  const still = Object.keys(KEPT).filter((k) => !SAID[k] || open(SAID[k]).length); assert.equal(list.includes('librerie delle app'), still.length > 0, still.length ? `still to be proved, the libraries of ${still}` : 'every library has said its licence, and its words are here: this point can be closed');
});

/** What is wrong with the part of the page about the libraries of one app. want: the ones that its build files ask for; rec: what the machines have said of all those that are inside, or nothing; groups: the page (INSIDE); words: the file with what the authors have left written, or ''. */
const wrong = (want, rec, groups, words) => {
  const names = groups.flatMap((g) => g.libs), app = rec ? rec.libs.filter((l) => l.in).map((l) => l.id) : want, bad = [...app.filter((l) => names.filter((n) => n === l).length !== 1).map((l) => `${l} is in the app and not on the page`), ...names.filter((l) => !app.includes(l)).map((l) => `${l} is on the page and not in the app`)];
  if (!rec) return [...bad, ...(groups.some((g) => g.lic || g.text || g.at) || words ? ['a licence that no machine has said'] : [])];
  if (!alike(rec.asked, want)) bad.push('the build asks for other libraries now: the machines have to be asked again'); for (const l of want) if (!rec.libs.some((x) => x.id.split(' ')[0] === l.split(' ')[0])) bad.push(`${l}: the build asks for it, and the machines have not seen it`); // one that is only the name of another they have seen, and it is that other one that is on the page
  if (!bad.length && !alike(groups, page(rec))) bad.push('a licence, an address or a text is not what the machines have said'); if (words !== notes(rec)) bad.push('the words of the authors are not all there'); return bad;
}, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oath-')), G = gradle(dir), PRETEND = { ...android(G.tree, G.files), asked: ['it.prova.annunci:annunci 1.6.0'] }; fs.rmSync(dir, { recursive: true, force: true });
test('the libraries of the two apps: those of the build files, with those versions, are on the page and in CREDITS.md; once the machines have said what is inside, everything that is in the app, each with its licence', () => {
  const toml = read('android/gradle/libs.versions.toml'), grad = read('android/app/build.gradle.kts'), v = Object.fromEntries([...toml.matchAll(/^(\w+) = "([^"]+)"$/gm)].map((m) => [m[1], m[2]])), lib = Object.fromEntries([...toml.matchAll(/^([\w-]+) = \{ module = "([^"]+)"(?:, version\.ref = "(\w+)")? \}$/gm)].map((m) => [m[1].replaceAll('-', '.'), [m[2], v[m[3]] || '']]));
  const used = [...grad.matchAll(/(?<![A-Za-z])implementation\((?:platform\()?libs\.([\w.]+)\)/g)].map((m) => lib[m[1]]), bom = used.find(([m]) => m.endsWith('firebase-bom')), droid = used.filter((x) => x !== bom).map(([m, n]) => `${m} ${n || `(firebase-bom ${bom[1]})`}`).sort(); assert.ok(droid.length >= 9);
  const pbx = read('ios/UltimoGong.xcodeproj/project.pbxproj'), swift = [...pbx.matchAll(/repositoryURL = "[^"]*\/([^/"]+)\.git";\s*requirement = \{\s*kind = \w+;\s*minimumVersion = ([\d.]+);/g)].map((m) => `${m[1]} ${m[2]}`).sort(); assert.equal(swift.length, 2);
  for (const [k, want] of [['android', droid], ['ios', swift]]) { assert.deepEqual(asked[k](), want, 'the tool reads the build files as this test does'); const f = new URL(`web/${NOTES[k]}`, ROOT); assert.deepEqual(wrong(want, SAID[k], INSIDE[k], fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''), [], k); for (const l of want) assert.ok(CREDITS.includes(`\`${l}\``), `CREDITS.md: ${l}`); }
  assert.equal(filled(read('web/src/licences.js'), SAID), read('web/src/licences.js'), 'node tools/app_licences.mjs page writes it, not a hand'); for (const f of Object.values(NOTES)) assert.ok(!(f in made()), `${f}: only the apps show it, who plays on the site must not download it`); if (/excludes \+= setOf\([^)]*META-INF\/LICENSE/.test(grad)) assert.doesNotMatch(T.licences.insideSay, /pacchett|testo|leggi/i, 'the build takes their texts out of the app: the page cannot say where they are');
});
test('that test turns red for a library that is in the app and not on the page, and for all the rest that can go wrong', () => {
  const P = page(PRETEND), N = notes(PRETEND), want = PRETEND.asked, off = (l) => P.map((g) => ({ ...g, libs: g.libs.filter((x) => x !== l) })); assert.deepEqual(wrong(want, PRETEND, P, N), []); assert.ok(P.flatMap((g) => g.libs).length === 9 && N.length > 500);
  for (const l of P.flatMap((g) => g.libs)) assert.deepEqual(wrong(want, PRETEND, off(l), N), [`${l} is in the app and not on the page`]); assert.deepEqual(wrong(want, PRETEND, [...P, { lic: 'MIT', libs: ['x:y 1'] }], N), ['x:y 1 is on the page and not in the app']); assert.deepEqual(wrong(['a:b 1'], null, [{ lic: '', libs: [] }], ''), ['a:b 1 is in the app and not on the page']); assert.deepEqual(wrong(['a:b 1'], null, [{ lic: 'MIT', libs: ['a:b 1'] }], ''), ['a licence that no machine has said']);
  assert.deepEqual(wrong(['it.prova.annunci:annunci 1.8.0'], PRETEND, P, N), ['the build asks for other libraries now: the machines have to be asked again']); assert.match(wrong([...want, 'it.prova.nuova:nuova 1.0'], PRETEND, P, N).join(), /machines have to be asked again,it\.prova\.nuova:nuova 1\.0: the build asks for it/); const other = [...want, 'it.prova.due:due 1.0']; assert.ok(PRETEND.libs.some((l) => l.id === other[1] && !l.in)); assert.deepEqual(wrong(other, { ...PRETEND, asked: other }, P, N), [], 'the build asks for a name that stands for another'); assert.deepEqual(wrong(want, PRETEND, P.map((g) => (g.lic === 'not said' ? { ...g, lic: 'MIT' } : g)), N), ['a licence, an address or a text is not what the machines have said']); assert.deepEqual(wrong(want, PRETEND, P, N.slice(0, -40)), ['the words of the authors are not all there']);
});

/** The page drawn on nothing, on the site or inside an app. */
const draw = (platform, ...a) => { let html = ''; const pre = { isConnected: true, textContent: '' }, was = shell.platform, o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: (q) => (q === '.diag' ? pre : null) }, app: {}, set: (h) => { html = h; } }); shell.platform = platform; try { const done = o.credits(...a); return { html, pre, done }; } finally { shell.platform = was; } };
test('the page: a line for each, a tap opens its text; the libraries only inside the app that has them', async () => {
  assert.ok(shell instanceof Bridge || shell.platform === 'web'); const { html } = draw('web'); for (const x of OTHERS) { assert.ok(html.includes(x.name) && html.includes(x.lic) && T.licences.what[x.id], x.id); assert.equal(html.includes(`data-a="credits" data-v="${x.id}"`), !!x.text, x.id); }
  const libs = (k) => INSIDE[k].flatMap((g) => g.libs); for (const l of [...libs('android'), ...libs('ios')]) assert.ok(!html.includes(l), 'on the site there are none'); for (const k of ['android', 'ios']) { const h = draw(k).html; for (const l of libs(k)) assert.ok(h.includes(l), l); for (const l of libs(k === 'ios' ? 'android' : 'ios').filter((x) => !libs(k).includes(x))) assert.ok(!h.includes(l), l); if (!SAID[k]) assert.ok(h.includes(T.licences.insideSay) && !h.includes(T.licences.insideAll) && !h.includes('data-v="in'), 'nobody knows their licences yet, and the page does not say that it does'); }
  const real = globalThis.fetch, asked = []; try {
    globalThis.fetch = async (f) => { asked.push(f); return { ok: true, text: async () => read(`web/${f}`) }; }; const one = draw('web', 'anton'); await one.done; assert.deepEqual(asked, ['fonts/LICENSE-anton.txt']); assert.match(one.pre.textContent, /SIL OPEN FONT LICENSE/); assert.match(one.html, /data-a="credits"[^>]*aria-label/);
    for (const bad of [async () => ({ ok: false }), async () => { throw new Error('no'); }]) { globalThis.fetch = bad; const two = draw('web', 'ultra'); await two.done; assert.ok(two.pre.textContent.includes('fonts/LICENSE-ultra.txt'), 'it says where the text is'); }
  } finally { globalThis.fetch = real; }
  assert.equal(draw('web', 'nobody').html, html, 'a name that is not there is the page itself');
});
test('the page once it is filled: each licence with its libraries, a tap opens its words, and what comes from the files of others cannot break it', async () => {
  const real = globalThis.fetch, was = INSIDE.android, odd = { lic: 'Di «prova» "B" <i>&</i> \'C\'', at: 'https://example.com/?a=1&b="2"', libs: ['a:b 1'] }; INSIDE.android = [...page(PRETEND), odd]; try {
    const { html } = draw('android'), L = T.licences; for (const l of PRETEND.libs) assert.equal(html.includes(`<li>${l.id}</li>`), l.in, l.id); assert.ok(html.includes(L.insideAll) && !html.includes(L.insideSay) && html.includes(L.unsaid) && html.includes(L.notes) && html.includes('https://developer.android.com/studio/terms.html')); assert.ok(html.includes('<b>Di «prova» &quot;B&quot; &lt;i&gt;&amp;&lt;/i&gt; &#39;C&#39;</b><small>https://example.com/?a=1&amp;b=&quot;2&quot;</small>'));
    const taps = [...html.matchAll(/data-v="(in\d+)" aria-label="([^"]+)"/g)].map((m) => [m[1], m[2]]); assert.deepEqual(taps, INSIDE.android.map((g, i) => [`in${i}`, `${g.lic || L.notes}: ${L.read}`]).filter((_, i) => INSIDE.android[i].text)); assert.ok(taps.length === 2); assert.ok(!draw('web').html.includes('data-v="in')); assert.equal(draw('web', 'in0').html, draw('web').html);
    const N = notes(PRETEND); globalThis.fetch = async (f) => ({ ok: true, text: async () => (f === NOTES.android ? `${N}END OF TERMS AND CONDITIONS\nresta` : read(`web/${f}`)) }); const one = draw('android', taps[0][0]), two = draw('android', taps[1][0]); await one.done; await two.done; assert.match(one.html, /Apache License 2\.0/); assert.match(one.pre.textContent, /^\s*Apache License[^]*END OF TERMS AND CONDITIONS$/, 'the terms, without the name of who has drawn a typeface'); assert.ok(two.html.includes(L.notes) && two.pre.textContent.startsWith(N) && two.pre.textContent.endsWith('resta'), 'the words of the authors, whole');
  } finally { globalThis.fetch = real; INSIDE.android = was; }
});
