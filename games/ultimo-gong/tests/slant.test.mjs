// The heavy italic of the pages leans out of the room that its words take, and WebKit does not count it: a word with a layer of its own, or drawn again only where it is believed to be, loses the tip of its last letter (docs/GRAFICA.md, «La punta
// dell'ultima lettera»). The remedy is one rule in menu.css, a shadow that nobody sees. No browser here: the letters are measured in the font itself, the words in the style sheets. Run: node --test tests/slant.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
const WEB = new URL('../web/', import.meta.url), read = (f) => readFileSync(new URL(f, WEB), 'utf8');

const TAGS = 'cmap head hhea hmtx maxp name OS/2 post cvt_ fpgm glyf loca prep CFF_ VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG_ sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill'.split(' ');
/** The letters of a woff2, and how far the ink of each goes past the room that the letter takes: { right, left }, in parts of its size. */
function letters(file) {
  const b = readFileSync(new URL(file, WEB)); assert.equal(b.toString('latin1', 0, 4), 'wOF2'); let at = 48, from = 0; const tab = {}, base = () => { let v = 0, c; do { c = b[at++]; v = v * 128 + (c & 127); } while (c & 128); return v; };
  for (let i = b.readUInt16BE(12); i > 0; i--) { const f = b[at++], tag = (f & 63) === 63 ? b.toString('latin1', at, (at += 4)) : TAGS[f & 63], long = base(), own = /glyf|loca/.test(tag) ? f >> 6 !== 3 : f >> 6 !== 0, len = own ? base() : long; tab[tag] = { from, len, own }; from += len; }
  const all = brotliDecompressSync(b.subarray(at, at + b.readUInt32BE(20))), T = (t) => all.subarray(tab[t].from, tab[t].from + tab[t].len), em = T('head').readUInt16BE(18), wide = T('hhea').readUInt16BE(34), hm = T('hmtx'), room = (g) => { const i = Math.min(g, wide - 1); return tab.hmtx.own ? hm.readUInt16BE(1 + i * 2) : hm.readUInt16BE(i * 4); };
  const G = T('glyf'); assert.ok(tab.glyf.own, 'the outlines as woff2 packs them'); const n = G.readUInt16BE(4), S = {}; { let o = 36; ['turns', 'points', 'flags', 'steps', 'parts', 'boxes'].forEach((k, i) => { const len = G.readUInt32BE(8 + i * 4); S[k] = { b: G.subarray(o, o + len), at: 0 }; o += len; }); }
  const u16 = (s) => { const v = s.b.readUInt16BE(s.at); s.at += 2; return v; }, short = (s) => { const c = s.b[s.at++]; return c === 253 ? u16(s) : c === 255 ? s.b[s.at++] + 253 : c === 254 ? s.b[s.at++] + 506 : c; }, bits = S.boxes.b.subarray(0, 4 * ((n + 31) >> 5)), boxes = { b: S.boxes.b.subarray(bits.length), at: 0 }, ends = [], sign = (f, v) => (f & 1 ? v : -v);
  for (let g = 0; g < n; g++) {
    const turns = u16(S.turns); let x = 0, lo = Infinity, hi = -Infinity, said = false;
    if (turns === 0xffff) { let f; do { f = u16(S.parts); S.parts.at += 2 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0); said ||= !!(f & 256); } while (f & 32); if (said) short(S.steps); } // made of others: its box is always written
    else if (turns) {
      let p = 0; for (let i = 0; i < turns; i++) p += short(S.points);
      for (const s = S.steps.b; p > 0; p--) {
        const f = S.flags.b[S.flags.at++] & 127, i = S.steps.at; S.steps.at += f < 84 ? 1 : f < 120 ? 2 : f < 124 ? 3 : 4;
        x += f < 10 ? 0 : f < 20 ? sign(f, (((f - 10) & 14) << 7) + s[i]) : f < 84 ? sign(f, 1 + ((f - 20) & 0x30) + (s[i] >> 4)) : f < 120 ? sign(f, 1 + (Math.floor((f - 84) / 12) << 8) + s[i]) : f < 124 ? sign(f, (s[i] << 4) + (s[i + 1] >> 4)) : sign(f, (s[i] << 8) + s[i + 1]); lo = Math.min(lo, x); hi = Math.max(hi, x);
      }
      short(S.steps);
    }
    if (bits[g >> 3] & (0x80 >> (g & 7))) { lo = boxes.b.readInt16BE(boxes.at); hi = boxes.b.readInt16BE(boxes.at + 4); boxes.at += 8; } ends.push([lo, hi]);
  }
  const C = T('cmap'), out = {}; for (let i = C.readUInt16BE(2) - 1; i >= 0; i--) { const s = C.subarray(C.readUInt32BE(8 + i * 8)); if (s.readUInt16BE(0) !== 4) continue; const k = s.readUInt16BE(6); for (let j = 0; j < k; j += 2) { const end = s.readUInt16BE(14 + j), start = s.readUInt16BE(16 + k + j), d = s.readUInt16BE(16 + 2 * k + j), r = s.readUInt16BE(16 + 3 * k + j); for (let c = start; c <= end && c < 0xffff; c++) { const q = r ? s.readUInt16BE(16 + 3 * k + j + r + (c - start) * 2) : c, g = r && !q ? 0 : (q + d) & 0xffff; if (g && ends[g][1] > -Infinity) out[String.fromCharCode(c)] = { right: (ends[g][1] - room(g)) / em, left: -ends[g][0] / em }; } } break; }
  return out;
}

/** The rules of all the style sheets, in the order in which the page takes them: { sel: [...], put: { property: value }, on(w, h): whether its screen is this one }. */
const RULES = [...read('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].flatMap(([, f]) => {
  const css = read(f).replace(/\/\*[\s\S]*?\*\//g, ''), out = []; let i = 0; const is = (q) => { const [, k, v] = /\(([\w-]+)\s*:\s*([^)]+)\)/.exec(q) || []; return !k ? () => true : k === 'orientation' ? (w, h) => (v.trim() === 'portrait') === h >= w : /^(min|max)-(width|height)$/.test(k) ? (w, h) => (k.startsWith('min') ? 1 : -1) * ((k.endsWith('width') ? w : h) - parseFloat(v)) >= 0 : () => true; };
  const cut = (s) => { const l = []; let d = 0, q = ''; for (const c of s) { d += c === '(' ? 1 : c === ')' ? -1 : 0; if (c === ',' && !d) { l.push(q.trim()); q = ''; } else q += c; } return [...l, q.trim()]; };
  const block = (on) => { while (i < css.length) { const a = css.slice(i).search(/[{}]/); if (a < 0) return; const head = css.slice(i, i + a).trim(); i += a + 1; if (css[i - 1] === '}') return; if (/^@(media|supports|container)/.test(head)) { const l = head.split(/\)\s*and\s*|,/).map((q) => is(/\)/.test(q) ? q : q + ')')); block((w, h) => on(w, h) && (head.includes(',') || l.every((f) => f(w, h)))); } else { const e = css.indexOf('}', i); if (!head.startsWith('@')) out.push({ sel: cut(head), put: Object.fromEntries(css.slice(i, e).split(';').map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]).filter(([k]) => k)), on, f }); else if (/^@(-webkit-)?keyframes/.test(head)) { let d = 1; while (d) { d += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0; i++; } continue; } i = e + 1; } } }; block(() => true); return out;
});
/** The size of the letters that a declaration asks for, in px, on a screen. NaN: it follows the size of whoever is around. */
const root = (w, h) => RULES.reduce((s, r) => (r.sel.includes('html') && r.put['font-size'] && r.on(w, h) ? parseFloat(r.put['font-size']) : s), 16);
const px = (v, w, h) => {
  const U = { rem: root(w, h), px: 1, vw: w / 100, vh: h / 100, vmin: Math.min(w, h) / 100, vmax: Math.max(w, h) / 100 }; let q = v; for (let i = 0; i < 5 && /var\(/.test(q); i++) q = q.replace(/var\(--[\w-]+,\s*([^()]+)\)/g, '($1)');
  q = q.replace(/\s*!important$/, ''); if (/var\(|\d(em|%|ch|ex)\b|\d%|inherit|smaller|larger|unset|initial/.test(q)) return NaN; return Function('clamp', `return ${q.replace(/(\d*\.?\d+)(rem|px|vw|vh|vmin|vmax)/g, (_, n, u) => `(${n} * ${U[u]})`).replace(/\b(min|max)\(/g, 'Math.$1(').replace(/\bcalc\(/g, '(')}`)((a, b, c) => Math.max(a, Math.min(b, c)));
};
const sizeOf = (r) => { if (r.put['font-size']) return r.put['font-size']; const f = r.put.font; if (!f || /^inherit/.test(f)) return ''; let d = 0, q = ''; for (const c of f.replace(/^(italic\s+|normal\s+)*(\d{3}|bold|normal)\s+/, '')) { d += c === '(' ? 1 : c === ')' ? -1 : 0; if (!d && /[\s/]/.test(c)) break; q += c; } return q; };
const SCREENS = [320, 360, 402, 440, 560, 561, 699, 700, 744, 874, 956, 1024, 1180, 1366, 1499, 1500, 1920, 2560].flatMap((w, _, l) => l.map((h) => [w, h])).filter(([w, h]) => Math.min(w, h) <= 1600);
const PUNCH = letters('fonts/barlow-900i.woff2'), most = (l) => Math.max(...[...l].map((c) => PUNCH[c].right)), lean = most('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÀÈÉÌÒÙàèéìòù.,:;!?\'’”»)%°+'), BLOCK = RULES.filter((r) => /^:where\(#ui\b/.test(r.sel[0]) && r.put['text-shadow']);

test('the letters of the title lean out of their room, and only WebKit does not count it', () => {
  const at = (c) => Math.round(PUNCH[c].right * 1000); assert.ok(Object.keys(PUNCH).length > 200); assert.deepEqual(['H', 'W', 'F', '7', '’', 'A'].map(at), [41, 56, 60, 60, 62, -32], 'in thousandths of its size'); assert.equal(Math.round(PUNCH.H.right * 148), 6, 'the tip that was missing on an iPhone: 6 px, in letters of 148'); assert.ok(lean > 0.06 && lean < 0.07, `${lean}`);
  const face = /@font-face \{ font-family: Punch; src: url\(\.\.\/([^)]+)\)/.exec(read('css/menu.css')); assert.equal(face?.[1], 'fonts/barlow-900i.woff2', 'another font has to be measured: put its name here');
});

test('one rule makes room for them: on whoever gives that font to its words, and on who does not take a shadow from outside', () => {
  assert.equal(BLOCK.length, 1, 'the block of menu.css is gone, or there are two'); const [r] = BLOCK, inside = r.sel[0].slice(7, -1); assert.deepEqual(r.sel.length, 1); assert.deepEqual(Object.keys(r.put), ['text-shadow'], 'nothing else is in there'); assert.equal(r.f, 'css/menu.css'); assert.match(inside, /#ui :is\(button, input, select, textarea\)/, 'a button takes no shadow from the page: the browser gives it `none`, as to every field, and the title is a button');
  const who = RULES.filter((q) => /Punch/.test(q.put['--disp'] || '')); assert.equal(who.length, 1); for (const s of who[0].sel) assert.ok(inside.split(/,\s*/).includes(s), `${s} has the slanted font and no room for it`);
  assert.match(r.put['text-shadow'], /^[\d.]+rem 0 0 #0000$/, 'one shadow, to the right, without blur, that nobody sees: a second one would be one more pass over every word');
  for (const s of ['.title .logo b', '.title .logo span', '.title .tap']) { const f = RULES.filter((q) => q.sel.some((x) => x === s || x === s.replace(/^\.title /, '')) && (q.put['font-family'] || q.put.font)).at(-1); assert.match(f.put['font-family'] || f.put.font, /var\(--(disp|fat|slab)\)/, `${s} has a font that is not the one of the pages: measure it`); }
});

test('the room is enough for the largest word, on every screen', () => {
  const room = parseFloat(BLOCK[0].put['text-shadow']), all = []; let seen = 0;
  for (const r of RULES) { const v = sizeOf(r); if (!v || r.sel.every((s) => FIGHT.test(s))) continue; for (const [w, h] of SCREENS) if (r.on(w, h)) { const z = px(v, w, h); if (Number.isNaN(z)) break; seen++; const own = r.sel.every((s) => /\.logo b$/.test(s)) ? PUNCH.H.right : lean; all.push([(z * own) / (room * root(w, h)), r.sel.join(), `${z.toFixed(1)}px on ${w}x${h}`]); } } // the name of the game ends with an H, whatever its size
  all.sort((a, b) => b[0] - a[0]); assert.ok(seen > 20000, `${seen}`); assert.ok(all[0][0] <= 1, `a word that is too large for it: ${all[0].slice(1)}: ${(all[0][0] * room).toFixed(2)}rem`); const title = all.filter((m) => m[1] === '.title .logo b')[0]; assert.ok(title[0] > 0.5, 'and the title is counted');
  assert.ok(lean * px('min(14.8rem, 37.4vw)', 402, 874) <= room * 10, 'a word as large as the title may end with any letter'); assert.ok(most('Íí') * 9.6 <= room, 'and a name, at its largest, with the I of other languages, that leans more');
});
const FIGHT = /^(#hud|#top|\.(num|shout|pop|sig|rise|clock|bx|knob|ring|third|fastg|nextup|drillbar|goals|lv|kprev|ask|netsay|lifts)\b)/; // the display of the fight has fonts of its own, that stand upright

test('a box that shuts what leans out of its word, and is as wide as the word, has room for the tip and moves nothing', () => {
  const kept = RULES.filter((r) => /^-/.test(r.put['margin-right'] || '') && r.put['padding-right']); assert.equal(kept.length, 1, 'the rule of the names in menu.css is gone, or there are two'); const [r] = kept, room = parseFloat(r.put['padding-right']);
  assert.equal(r.f, 'css/menu.css'); assert.match(r.put['padding-right'], /em$/, 'as large as the letters'); assert.ok(room >= lean, `${room} for letters that lean out by ${lean}`); assert.equal(r.put['margin-right'], `-${r.put['padding-right']}`, 'what is taken inside is given back outside'); assert.equal(Object.keys(r.put).length, 2);
  const shut = RULES.filter((q) => /^(hidden|clip)/.test(q.put.overflow || '') && /var\(--disp\)/.test(q.put.font || q.put['font-family'] || '') && !q.sel.every((s) => FIGHT.test(s))), bare = shut.filter((q) => !q.put.padding).flatMap((q) => q.sel).filter((s) => !r.sel.includes(s)); assert.ok(shut.length > 6);
  assert.deepEqual(bare, ['.who b', '.holder', '.pupil .grow > b', '.ttl7 b'], 'these are as wide as the place that is left for them, not as their word (.who b in the button of the notebook is among the others). Whoever comes next: room inside, or his name in that rule');
});

test('a shadow that is seen leaves room too, or its box is as wide as the page', () => {
  const none = RULES.filter((r) => r.put['text-shadow'] && !r.sel.every((s) => FIGHT.test(s))).filter((r) => { const l = r.put['text-shadow'].split(/,(?![^(]*\))/).map((s) => s.trim().match(/-?[\d.]+(rem|px|em)?/g)?.slice(0, 3).map(parseFloat) || [0, 0, 0]); return !l.some(([x, , b]) => x + (b || 0) > 0); }).map((r) => r.sel.join());
  assert.deepEqual(none, [':where(.versus .mid small)', '.crowned h1'], 'the first has upright letters, the second is a heading in the middle of a page: nothing shuts it. Whoever comes next puts the clear shadow after his own: `, 1.1rem 0 0 #0000`'); const small = RULES.filter((r) => r.sel.includes('.versus .mid small') && r.put.font).at(-1); assert.match(small.put.font, /var\(--txt\)/);
});
