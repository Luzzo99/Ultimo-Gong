// What two readers of the photographs have found on the pages, one test for each kind: a long name under another colour, a word over the edge of its plate, a purse on its title, an answer below the glass, a tablet drawn as small as a phone.
// No browser here: the numbers are those of the style sheets, worked out for each glass as a browser would, and the letters are measured in the fonts. Run: node --test tests/eyes.test.mjs
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { letters } from './letters.mjs';
const WEB = new URL('../web/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, WEB), 'utf8'), { T } = await import('../web/src/text.js'), { ALL } = await import('../web/src/roster.js'), { sized } = await import('../web/src/pages.js');
const P = letters('barlow-900i'), big = (s) => P(s.toUpperCase()), text = letters('barlow-700'), thin = letters('barlow-500');

// ---- the style sheets, for a glass of W by H ----------------------------------------------------------------------------------------------
const clean = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ''), SHEETS = [...read('index.html').matchAll(/href="css\/(\w+)\.css/g)].map((m) => m[1]), RULES = [];
const split = (s, by) => { const out = ['']; let deep = 0; for (const c of s) { if (c === '(') deep++; if (c === ')') deep--; if (c === by && !deep) out.push(''); else out[out.length - 1] += c; } return out.map((x) => x.trim()).filter(Boolean); };
const walk = (s, when, file) => { for (let i = 0; i < s.length;) { const j = s.indexOf('{', i); if (j < 0) return; let k = j + 1; for (let deep = 1; deep; k++) deep += s[k] === '{' ? 1 : s[k] === '}' ? -1 : 0; const head = s.slice(i, j).trim(), body = s.slice(j + 1, k - 1); if (head.startsWith('@media')) walk(body, [...when, head.slice(6)], file); else if (!head.startsWith('@')) RULES.push({ file, when, sel: split(head, ','), set: split(body, ';').map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]) }); i = k; } };
for (const f of SHEETS) walk(clean(read(`css/${f}.css`)), [], f);
const yes = (q, W, H) => split(q, ',').some((one) => one.split(' and ').every((p) => { const m = /\((max|min)-(width|height): (\d+)px\)/.exec(p), o = /orientation: (\w+)/.exec(p); return m ? (m[1] === 'max' ? (m[2] === 'width' ? W : H) <= +m[3] : (m[2] === 'width' ? W : H) >= +m[3]) : o ? (o[1] === 'portrait') === H >= W : false; }));
const weight = (s) => (s.match(/#/g) || []).length * 1e4 + (s.match(/\.|\[|:(?!:|is|not|has|where)/g) || []).length * 100 + (s.match(/(?:^|[\s>+~(])[a-z]/g) || []).length;
/** What a page gives to something: who, the selectors that find it, written as in the style sheets. */
const of = (W, H, who, what) => { let best = null; RULES.forEach((r, i) => { if (!r.when.every((q) => yes(q, W, H))) return; const s = r.sel.filter((x) => who.includes(x)); if (!s.length) return; for (const [k, v] of r.set) { if (k !== what && !(k === 'font' && what === 'font-size')) continue; const n = weight(s.sort((a, b) => weight(b) - weight(a))[0]) + (/!important/.test(v) ? 1e8 : 0); if (!best || n > best.n || (n === best.n && i >= best.i)) best = { n, i, v: k === 'font' ? /(?:^| )((?:min|max|clamp|calc)\([^/]*\)|[\d.]+(?:rem|px|vw|vh|vmin|em))(?=\/| |$)/.exec(v)?.[1] : v.replace(/ *!important/, '') }; } }); return best?.v; };
const px = (v, W, H, set = {}) => { const own = { '--l': '16px', '--r': '16px', '--b': '14px', '--t': '12px', '--tan': '.2126', ...set }, rem = W >= 1500 && H >= 850 ? 17 : W >= 700 && H >= 561 ? 14 : 10; let s = String(v); for (let i = 0; i < 9 && s.includes('var('); i++) s = s.replace(/var\((--[\w-]+)(?:, ?([\d.a-z]+))?\)/g, (_, k, or) => { assert.ok(own[k] !== undefined || or, `${k} in ${v}`); return `(${own[k] ?? or})`; }); return Function('min', 'max', 'clamp', `return ${s.replace(/calc\(/g, '(').replace(/(-?\d*\.?\d+)(rem|vw|vh|px|vmin)?/g, (_, n, u) => `(${n}*${{ rem, vw: W / 100, vh: H / 100, vmin: Math.min(W, H) / 100 }[u] || 1})`)}`)(Math.min, Math.max, (a, b, c) => Math.max(a, Math.min(b, c))); };
const size = (W, H, who, set) => px(of(W, H, who, 'font-size'), W, H, set);

const STANDING = [[320, 568], [360, 640], [360, 740], [375, 667], [375, 812], [390, 844], [393, 727], [412, 732], [430, 932]], LYING = [[568, 320], [640, 360], [667, 375], [740, 360], [844, 390], [932, 430]], TABLETS = [[768, 1024], [834, 1112], [1024, 768], [1180, 820]];
const NAMES = ['Al Montecastellano', 'Gianbattista Verdi', 'Massimiliano Conti', 'Nino Ferraro', 'Montecastellano'], last = (n) => n.split(' ').at(-1), n = (s) => ({ '--n': String(Math.max(8, s.length)) });

test('the engine of this file reads the pages as a browser does', () => {
  assert.equal(px(of(390, 844, ['html'], 'font-size'), 390, 844), 10); assert.equal(px(of(768, 1024, ['html'], 'font-size').replace('px', ''), 768, 1024), 14, 'a tablet has larger letters'); assert.equal(px('calc((50vw - var(--l)) / (var(--n, 8) * .5))', 320, 568), 36); assert.ok(RULES.length > 1500, `${RULES.length} rules`);
});
test('a name of eighteen letters stays on its own colour, before the points and inside its field', () => {
  for (const [W, H] of [...STANDING, ...LYING, ...TABLETS]) {
    const lies = W > H, mine = (page) => px(of(W, H, page, '--mine') || of(W, H, ['.names'], '--mine'), W, H), rows = { tale: ['.names'], career: ['.career .names'], me: ['.me > .names'], live: ['.multi .names'] };
    for (const name of NAMES) {
      const l = last(name); for (const [page, who] of Object.entries(rows)) { const room = mine(who), w = big(l) * size(W, H, ['.names b'], { ...n(l), '--mine': `${room}px` }); assert.ok(16 + w <= room + 2, `${l} on the golden half, ${page}, ${W} by ${H}: ${(16 + w).toFixed(0)} of ${room.toFixed(0)}`); if (!lies && W < 700) assert.ok(room <= W / 2 + 0.5, page); }
      const row = big(name) * size(W, H, ['.rank .rw .grow > b', '.rw b'], { ...n(name), '--room': of(W, H, ['.rank'], '--room') || '100vw' }), page = lies ? 0.55 * W : W; assert.ok(row <= page - 16 - 36 - 38 - 3 * 10 - 60, `${name} in the ranking, ${W} by ${H}: ${row.toFixed(0)}`); // its edges, the place, the face, the spaces, four figures of points
      const field = big(name) * size(W, H, ['.custom .strap input'], { ...n(name), '--room': of(W, H, ['.custom .strap input'], '--room') }); assert.ok(field <= (lies ? 0.48 : 1) * W - 32 - 30, `${name} in its field, ${W} by ${H}: ${field.toFixed(0)}`);
    }
  }
  assert.equal(sized('Al Montecastellano'), ' style="--n:18"'); assert.equal(sized('Lu'), ' style="--n:8"', 'a short one is not written larger than the others');
  const src = ['pages', 'pages-career', 'ui'].map((f) => read(`src/${f}.js`)).join('\n'); assert.equal(src.match(/<span><b\$\{sized\(big\)\}>/g)?.length >= 2 && src.match(/data-i="(?:my)?name"[^>]*\$\{sized\(/g)?.length, 2, 'every page that writes it says of how many letters it is'); assert.match(src, /addEventListener\('input'[^\n]*setProperty\('--n'/, 'and a field follows what is being written');
});
test('the head of the first page: his whole name beside a purse of seven figures, on the narrowest phones too', () => {
  for (const [W, H, room, purse] of [[320, 568, 76, 112], [340, 600, 76, 112], [360, 640, 101, 112], [375, 667, 118, 112], [384, 700, 126, 112]]) { // what the name of the game and the purse leave to him, measured on the page
    for (const sum of ['9.000 Monete', '34.000 Monete', '534.000 Monete', '1.284.500 Monete']) { const w = big(sum) * size(W, H, ['.home > .purse', '.home .purse', '.home > button.purse'], { '--n': String(sum.length) }); assert.ok(w <= purse + 0.5, `${sum} at ${W}: ${w.toFixed(0)}`); }
    for (const name of NAMES) { const z = size(W, H, ['.home .strap b'], n(name)), lines = of(W, H, ['.home .strap b'], 'white-space') === 'normal' ? name.split(' ') : [name], w = Math.max(...lines.map(big)) * z; assert.ok(z >= 9.9 && w <= room, `${name} at ${W}: ${w.toFixed(0)} of ${room}, letters of ${z.toFixed(1)}`); }
  }
});
test('a tablet: what the first style sheet writes on a page is measured in letters, not in points, and grows with the rest', () => {
  // Over the ring the sizes are those of the glass, and are left out: the bars, the marks, the count, the pins of the globe, the buttons of the thumbs.
  const RING = /#fps|#brow|\.boot|#hud|#pauseb|#toast|#stage|#veil|\.bars|\.bx|\.hp\b|\.st2|\.clock|\.gr\b|\.pop|\.shout|\.sig\b|\.viewn|\.hint\b|\.deed|\.num\b|\.rise|\.ring\b|\.load|\.cue|\.drillbar|\.lv\b|\.mult|\.goals|\.queue|\.knob|\.kprev|\.ask\b|\.zones|\.pin\b|\.pins|\.near|\.flag|\.sphere|\.aid|\.calls|\.tonight|\.mind|\.ping|\.layer|\.tapon|\.skip|\.pips(?!4)|\.navon|\.logo|^html|^:root|^\*/, small = [];
  for (const r of RULES) if (r.file === 'style' && !r.when.some((q) => /max-/.test(q)) && !r.sel.some((s) => RING.test(s))) for (const [k, v] of r.set) if (/^(font|font-size|width|height|min-height|padding(-\w+)?|margin(-\w+)?|gap)$/.test(k) && !/vmin|vh|vw|var\(--/.test(v)) for (const m of v.matchAll(/(?<![\w.])(\d+(?:\.\d+)?)px/g)) if (+m[1] >= 4) small.push(`${r.sel.join(', ')} { ${k}: ${v} }`);
  assert.deepEqual(small, []);
  for (const [who, least] of [[['.card b'], 24], [['.btn'], 28], [['.seg button'], 24], [['.note'], 20], [['.small'], 19], [['.tally .hd', '.tally span:nth-child(3n+2)', '.tally'], 20]]) for (const [W, H] of TABLETS) { const v = of(W, H, who, 'font-size'); if (v) assert.ok(px(v, W, H) >= least, `${who[0]} at ${W} by ${H}: ${v}`); }
});
/** How much of a plate that leans is free for words as high as that, in its middle: the slant takes from both sides. */
const lean = (w, h) => w - 2 * 0.2126 * h / 2;
test('what is written on a plate keeps off its edges, on every glass', () => {
  const M = T.online.market.shelves;
  for (const [W, H] of [...STANDING, ...LYING]) {
    const lies = W > H, page = lies ? 0.48 * W : W, side = lies ? 6 : 12, bare = of(W, H, ['.tl svg'], 'display') === 'none';
    // the window of the online shop: two cards in a row; the packs: three
    const card = (page - 12 - side) / 2, pad = px(of(W, H, ['.tl'], 'padding').split(' ')[3] || of(W, H, ['.tl'], 'padding').split(' ')[1], W, H), at = bare ? pad : pad + 30 + px(of(W, H, ['.tl'], 'column-gap'), W, H);
    for (const [name] of Object.values(M)) assert.ok(at + big(name) * size(W, H, ['.tl b']) <= card - 4 - 3, `${name} on its card, ${W} by ${H}: ${(at + big(name) * size(W, H, ['.tl b'])).toFixed(0)} of ${card.toFixed(0)}`);
    const pk = (page - 10 - (lies ? 6 : 10) - 8) / 3 - 12, z = size(W, H, ['.pk b']), one = px(of(W, H, ['.pk b svg'], 'width'), W, H) + px(of(W, H, ['.pk b'], 'gap'), W, H);
    for (const sum of ['5.000', '15.000', '30.000', '75.000', '180.000', '500.000', '8.500']) assert.ok(big(sum) * z + one <= lean(pk, 20) - 2, `${sum} on its card, ${W} by ${H}: ${(big(sum) * z + one).toFixed(0)} of ${lean(pk, 20).toFixed(0)}`);
    // the answers of a box of the shop: a long one takes two lines
    const btn = page - 32 + 12, w = big(T.money.carry.leave) * size(W, H, ['.mk .btn', '.ways .btn', '.btn']); assert.ok(w <= lean(btn, 30) - 16, `the longest answer, ${W} by ${H}: ${w.toFixed(0)} of ${lean(btn, 30).toFixed(0)}`);
    // who is at the end of a division, before the line of gold of his picture: the picture takes 46 parts of a hundred of the page
    const desk = lies ? 0.55 * W : W, line = desk * 0.54, high = px(of(W, H, ['.boss5'], 'height'), W, H);
    for (const nick of ALL.filter((f) => ['cemento', 'eclissi', 'grattacielo', 'leone', 'ultimo'].includes(f.id) || f.nick.length > 10).map((f) => f.nick)) { const l = 16 + big(nick) * size(W, H, ['.boss5 b'], { '--n': String(Math.max(8, nick.length)), '--room': of(W, H, ['.division .boss5'], '--room') || '54vw' }); assert.ok(l <= line + 0.2126 * high * 0.4 - 6 - 2, `${nick} before his picture, ${W} by ${H}: ${l.toFixed(0)} of ${line.toFixed(0)}`); }
  }
});
