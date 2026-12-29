// What two readers of the photographs have found on the pages, one test for each kind: a long name under another colour, a word over the edge of its plate, a purse on its title, an answer below the glass, a tablet drawn as small as a phone.
// No browser here: the numbers are those of the style sheets, worked out for each glass as a browser would, and the letters are measured in the fonts. Run: node --test tests/eyes.test.mjs
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { letters } from './letters.mjs';
const WEB = new URL('../web/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, WEB), 'utf8'), { T } = await import('../web/src/text.js'), { ALL } = await import('../web/src/roster.js'), { sized } = await import('../web/src/pages.js'), { Ui } = await import('../web/src/ui.js');
const P = letters('barlow-900i'), big = (s) => P(s.toUpperCase()), text = letters('barlow-700'), thin = letters('barlow-500');

// ---- the style sheets, for a glass of W by H ----------------------------------------------------------------------------------------------
const clean = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ''), SHEETS = [...read('index.html').matchAll(/href="css\/(\w+)\.css/g)].map((m) => m[1]), RULES = [];
const split = (s, by) => { const out = ['']; let deep = 0; for (const c of s) { if (c === '(') deep++; if (c === ')') deep--; if (c === by && !deep) out.push(''); else out[out.length - 1] += c; } return out.map((x) => x.trim()).filter(Boolean); };
const walk = (s, when, file) => { for (let i = 0; i < s.length;) { const j = s.indexOf('{', i); if (j < 0) return; let k = j + 1; for (let deep = 1; deep; k++) deep += s[k] === '{' ? 1 : s[k] === '}' ? -1 : 0; const head = s.slice(i, j).trim(), body = s.slice(j + 1, k - 1); if (head.startsWith('@media')) walk(body, [...when, head.slice(6)], file); else if (!head.startsWith('@')) RULES.push({ file, when, sel: split(head, ','), set: split(body, ';').map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]) }); i = k; } };
for (const f of SHEETS) walk(clean(read(`css/${f}.css`)), [], f);
const yes = (q, W, H) => split(q, ',').some((one) => one.split(' and ').every((p) => { const m = /\((max|min)-(width|height): (\d+)px\)/.exec(p), o = /orientation: (\w+)/.exec(p); return m ? (m[1] === 'max' ? (m[2] === 'width' ? W : H) <= +m[3] : (m[2] === 'width' ? W : H) >= +m[3]) : o ? (o[1] === 'portrait') === H >= W : false; }));
const weight = (s) => (s.match(/#/g) || []).length * 1e4 + (s.match(/\.|\[|:(?!:|is|not|has|where)/g) || []).length * 100 + (s.match(/(?:^|[\s>+~(])[a-z]/g) || []).length;
/** What a page gives to something: who, the selectors that find it, written as in the style sheets. */
const glass = new Map(), rules = (W, H) => { const k = `${W} ${H}`; if (!glass.has(k)) { const by = new Map(); RULES.forEach((r, i) => { if (r.when.every((q) => yes(q, W, H))) for (const s of r.sel) by.set(s, [...(by.get(s) || []), [i, r.set]]); }); glass.set(k, by); } return glass.get(k); };
const of = (W, H, who, what) => { let best = null; const by = rules(W, H); for (const s of who) for (const [i, set] of by.get(s) || []) for (const [k, v] of set) { if (k !== what && !(k === 'font' && what === 'font-size')) continue; const n = weight(s) + (/!important/.test(v) ? 1e8 : 0); if (!best || n > best.n || (n === best.n && i >= best.i)) best = { n, i, v: k === 'font' ? /(?:^| )((?:min|max|clamp|calc)\([^/]*\)|[\d.]+(?:rem|px|vw|vh|vmin|em))(?=\/| |$)/.exec(v)?.[1] : v.replace(/ *!important/, '') }; } return best?.v; };
let edge = 16; // how far from the sides of the glass a page begins: its margin, or the notch of a phone that lies on its side
const px = (v, W, H, set = {}) => { const own = { '--l': `${edge}px`, '--r': `${edge}px`, '--b': '14px', '--t': '12px', '--tan': '.2126', ...set }, rem = W >= 1500 && H >= 850 ? 17 : W >= 700 && H >= 561 ? 14 : 10; let s = String(v); for (let i = 0; i < 9 && s.includes('var('); i++) s = s.replace(/var\((--[\w-]+)(?:, ?([\d.a-z]+))?\)/g, (_, k, or) => { assert.ok(own[k] !== undefined || or, `${k} in ${v}`); return `(${own[k] ?? or})`; }); return Function('min', 'max', 'clamp', `return ${s.replace(/calc\(/g, '(').replace(/(-?\d*\.?\d+)(rem|vw|vh|px|vmin)?/g, (_, n, u) => `(${n}*${{ rem, vw: W / 100, vh: H / 100, vmin: Math.min(W, H) / 100 }[u] || 1})`)}`)(Math.min, Math.max, (a, b, c) => Math.max(a, Math.min(b, c))); };
const size = (W, H, who, set) => px(of(W, H, who, 'font-size'), W, H, set);

const STANDING = [[320, 568], [344, 882], [353, 745], [360, 640], [360, 740], [375, 667], [375, 812], [390, 844], [393, 727], [412, 732], [430, 932]], TABLETS = [[768, 1024], [834, 1112], [1024, 768], [1133, 744], [1180, 820]];
const LYING = [[568, 320], [640, 360], [640, 360, 24], [667, 375], [694, 320, 24], [720, 360, 24], [740, 360], [740, 360, 28], [780, 360, 28], [812, 375, 44], [844, 390], [844, 390, 47], [852, 393, 59], [896, 414, 48], [915, 412, 28], [932, 430], [932, 430, 59], [956, 440, 62]]; // the third number: the notch
/** Every glass of these lists, one after the other: while one is looked at, its notch is the margin. */
function* glasses(...lists) { for (const [W, H, notch = 16] of lists.flat()) { edge = notch; yield [W, H]; } edge = 16; }
const NAMES = ['Al Montecastellano', 'Gianbattista Verdi', 'Massimiliano Conti', 'Nino Ferraro', 'Montecastellano'], last = (n) => n.split(' ').at(-1), n = (s) => ({ '--n': String(Math.max(8, s.length)) });

test('the engine of this file reads the pages as a browser does', () => {
  assert.equal(px(of(390, 844, ['html'], 'font-size'), 390, 844), 10); assert.equal(px(of(768, 1024, ['html'], 'font-size').replace('px', ''), 768, 1024), 14, 'a tablet has larger letters'); assert.equal(px('calc((50vw - var(--l)) / (var(--n, 8) * .5))', 320, 568), 36); assert.ok(RULES.length > 1500, `${RULES.length} rules`);
});
test('a name of eighteen letters stays on its own colour, before the points and inside its field', () => {
  for (const [W, H] of glasses(STANDING, LYING, TABLETS)) {
    const lies = W > H, mine = (page) => px(of(W, H, page, '--mine') || of(W, H, ['.names'], '--mine'), W, H), rows = { tale: ['.names'], career: ['.career .names'], me: ['.me > .names'], live: ['.multi .names'] };
    for (const name of NAMES) {
      const l = last(name); for (const [page, who] of Object.entries(rows)) { const room = mine(who), w = big(l) * size(W, H, ['.names b'], { ...n(l), '--mine': `${room}px` }); assert.ok(edge + w <= room + 2, `${l} on the golden half, ${page}, ${W} by ${H}: ${(edge + w).toFixed(0)} of ${room.toFixed(0)}`); if (!lies && W < 700) assert.ok(room <= W / 2 + 0.5, page); }
      const row = big(name) * size(W, H, ['.rank .rw .grow > b', '.rw b'], { ...n(name), '--room': of(W, H, ['.rank'], '--room') || '100vw' }), page = lies ? 0.55 * W : W; assert.ok(row <= page - edge - 36 - 38 - 3 * 10 - 60, `${name} in the ranking, ${W} by ${H}: ${row.toFixed(0)}`); // its edges, the place, the face, the spaces, four figures of points
      const field = big(name) * size(W, H, ['.custom .strap input'], { ...n(name), '--room': of(W, H, ['.custom .strap input'], '--room') }); assert.ok(field <= (lies ? 0.48 : 1) * W - 2 * edge - 30, `${name} in its field, ${W} by ${H}: ${field.toFixed(0)}`);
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
const lean = (w, h) => w - 0.2126 * h;
test('what is written on a plate keeps off its edges, on every glass', () => {
  const M = T.online.market.shelves, ends = ALL.filter((f) => ['cemento', 'eclissi', 'grattacielo', 'leone', 'ultimo'].includes(f.id) || f.nick.length > 10).map((f) => f.nick);
  for (const [W, H] of glasses(STANDING, LYING, TABLETS)) {
    const lies = W > H, u = W >= 700 && H >= 561 ? 1.4 : 1, page = lies ? 0.48 * W : W, l = edge, bare = of(W, H, ['.tl svg'], 'display') === 'none', fits = (what, w, room) => assert.ok(w <= room, `${what}, ${W} by ${H}: ${w.toFixed(0)} of ${room.toFixed(0)}`);
    // The window of the online shop: two cards in a row, each with its drawing where there is room for it.
    const card = (page - (l - 4 * u) - (lies ? 6 * u : l - 4 * u)) / 2, pad = of(W, H, ['.tl'], 'padding').split(' '), at = px(pad[3] || pad[1], W, H) + (bare ? 0 : 30 * u + px(of(W, H, ['.tl'], 'column-gap'), W, H));
    for (const [name] of Object.values(M)) fits(`${name} on its card`, at + big(name) * size(W, H, ['.tl b']), card - 4 * u - 3 * u);
    // The packs: three in a row, a sum and its sign.
    const pk = (page - (l - 6 * u) - (lies ? 6 * u : l - 6 * u) - 8 * u) / 3 - 12 * u, one = px(of(W, H, ['.pk b svg'], 'width'), W, H) + px(of(W, H, ['.pk b'], 'gap'), W, H);
    for (const sum of ['5.000', '15.000', '30.000', '75.000', '180.000', '500.000', '8.500']) fits(`${sum} on its card`, big(sum) * size(W, H, ['.pk b']) + one, lean(pk, 22 * u) - 2);
    // The longest answer of a box of the shop.
    fits(T.money.carry.leave, big(T.money.carry.leave) * size(W, H, ['.mk .btn', '.ways .btn', '.btn']), lean(page - 2 * l + 12 * u, 30 * u) - 16 * u);
    // Who waits at the end of a division, before the line of gold of his picture: the picture takes 46 parts in a hundred of the page.
    const line = (lies ? 0.55 * W : W) * 0.54 + 0.2126 * px(of(W, H, ['.boss5'], 'height'), W, H) * 0.4 - 6 * u;
    for (const nick of ends) fits(`${nick} before his picture`, l + big(nick) * size(W, H, ['.boss5 b'], { '--n': String(Math.max(8, nick.length)), '--room': of(W, H, ['.division .boss5'], '--room') || '54vw' }), line - 2);
    // The two buttons at the end of a fight with a video to see: the sum on the first, «Continua» on the second.
    if (lies && H <= 560) { const all = 0.48 * (W - 2 * l) - px(of(W, H, ['.said, .sum', '.sum', '.result .sum'], 'gap') || '1rem', W, H), [a, b] = of(W, H, ['.result:not(.worked, .vs7) .sum:has(> .film7)'], 'grid-template-columns').split(' ').map(parseFloat), film = ['.result .sum:has(> .film7) > .film7', '.film7'], z = size(W, H, film), icon = px(of(W, H, ['.result .film7 svg', '.film7 svg'], 'width'), W, H), gap = px(of(W, H, film, 'gap') || '1rem', W, H);
      fits('the film button', big(T.prizes.more(T.pt(1520))) * z + icon + gap, lean((all * a) / (a + b), 40) - 4); fits('the way on beside it', big(T.next) * size(W, H, ['.result .sum:has(> .film7) .row .btn', '.result .sum .btn', '.btn']), lean((all * b) / (a + b), 40) - 6); }
    // «Combatti subito»: its plate goes on to the edge of the glass, half of it when it lies, and the last letter keeps as far from there as every page does.
    fits(T.menu.quickly.go, px(of(W, H, ['.quick .prime'], 'padding-left') || 'var(--l)', W, H) + big(T.menu.quickly.go) * size(W, H, ['.quick .prime b']), (lies ? 0.5 : 1) * W - (lies ? l : 0.2126 * 80 * u));
    // «Sconfitta», the longest title: in its half of a page that lies, or it pushes the numbers out of the glass.
    if (lies) fits(T.result.lose, big(T.result.lose) * size(W, H, ['.result .ttl'], { '--half': of(W, H, ['.result .ttl'], '--half') || '99vw' }), (W - 2 * l) * 0.52 - 22 * u);
  }
});
test('the online shop lying down: the way back, the title and what he owns stay on the page of the shop, not over the ring', () => {
  const M = T.online.market, icon = ['.market .head .icon', '.head .icon'], w = (W, H, who, k, set) => px(of(W, H, who, k) || '0', W, H, set), MANY = +/\(dots\(c\) \+ dots\(g\)\)\.length > (\d+)/.exec(read('src/account.js'))[1]; // from how many figures on it is written small
  for (const [W, H] of glasses(LYING, TABLETS.filter(([W, H]) => W > H))) for (const [title, long] of [[M.title, ''], [M.bank.title, '.long']]) for (const [coins, gems] of [['0', '100'], ['9.000', '80'], ['900', '400'], ['4.250', '1.200'], ['12.400', '1.200'], ['120.400', '12.200']]) {
    const many = (coins + gems).length > MANY, h2 = ['.head h2', '.market .head h2', ...(long ? ['.head h2.long', '.head h2.long:has(+ .wallet)', '.market .head h2.long:has(+ .wallet)'] : []), ...(many ? ['.market .head h2:has(+ .many)'] : []), ...(long && many ? ['.head h2.long:has(+ .wallet.many)', '.market .head h2.long:has(+ .wallet.many)'] : [])];
    const own = ['.wallet', '.market .wallet', ...(many ? ['.wallet.many', '.market .wallet.many'] : []), ...(long ? ['.long + .wallet:not(.many)', '.long + .wallet.many'].filter((x) => /:not/.test(x) !== many).concat('.market .long + .wallet') : [])], sign = own.map((x) => `${x} svg`), in1 = own.map((x) => `${x} span`), side = (who, k) => w(W, H, who, `padding-${k}`) || px(of(W, H, who, 'padding').split(' ')[k === 'left' ? 3 : 1], W, H);
    const two = of(W, H, h2, 'white-space') === 'normal' && /\(([\d.]+)em \+ ([\d.]+)rem\)/.exec(of(W, H, h2, 'max-width')), pad = side(h2, 'left') + side(h2, 'right'), most = two && +two[1] * size(W, H, h2) + px(`${two[2]}rem`, W, H); if (two) assert.ok(most - pad > big('Gemme e') * size(W, H, h2) + 0.5, `«${title}» with ${coins} and ${gems}, ${W} by ${H}: on two lines, not three: ${(most - pad).toFixed(1)} for ${(big('Gemme e') * size(W, H, h2)).toFixed(1)}`); const all = w(W, H, icon, 'width') + (two ? most : big(title) * size(W, H, h2) + pad) + w(W, H, own, 'margin-left') + side(own, 'left') + big(coins + gems) * size(W, H, own) + w(W, H, own, 'gap') + 2 * (w(W, H, sign, 'width') + w(W, H, in1, 'gap')), room = 0.48 * W - edge - 5; // its margin on the left, a hair on the right
    assert.ok(all <= room, `«${title}» with ${coins} and ${gems}, ${W} by ${H}: ${all.toFixed(0)} of ${room.toFixed(0)}`);
  }
});
test('a card of the online shop on a phone that lies on its side: what the thing does is in sight, and nothing of it is under the camera', async () => {
  // At 568x320 a pair of gloves was a name and three prices, and at 640x360 there was one line more: where it is good for something and what it takes in trainings stood under the card with the buttons, and left no room for the card. Lying, they are now at its end.
  const { Market } = await import('../web/src/market.js'), { WARES } = await import('../web/src/wares.js'), M = T.online.market, w = WARES.find((x) => x.kind === 'gloves'), page = (own) => Object.assign(Object.create(Market.prototype), { at: { k: 'card', id: w.id }, list: { wares: { [w.id]: { coins: 15000, gems: 350, eur: 299 } } }, about: () => '<p>WHAT IT IS</p>', acts: () => '<div class="ways"></div>', acc: { state: { coins: 9000, gems: 500, own, moves: [] }, sells: { kind: 'apple' }, worth: () => '', till: { cash: () => '2,99 €' } } })._card()[1];
  for (const [own, toil] of [[{}, true], [{ [w.id]: {} }, false]]) { const [, high, low, foot] = /<div class="scroll">([\s\S]*?)<div class="low7">([\s\S]*?)<\/div><\/div><div class="foot">([\s\S]*)<\/div>$/.exec(page(own)) || assert.fail(page(own)); assert.match(high, /WHAT IT IS/); for (const h of [low, foot]) { assert.ok(h.includes(M.where.gym) && h.includes(M.where.career), 'where it is good for something'); assert.equal(h.includes(M.noToil), toil, 'and how to get there, as long as it is not his'); } assert.ok(!low.includes('<button'), 'the buttons only under it'); }
  const none = (W, H, who) => of(W, H, who, 'display') === 'none', side = (W, H, who, i) => px(split(of(W, H, who, 'padding'), ' ')[i], W, H), foot = (x) => [`.${x}`, `.foot .${x}`, '.market .foot > :is(.place, .toil)'];
  for (const [W, H] of glasses(STANDING, LYING, TABLETS)) {
    const at = `${W} by ${H}`, lies = W > H && H <= 560; for (const x of ['place', 'toil']) assert.equal(none(W, H, foot(x)), !none(W, H, ['.low7', '.market .low7']), `«${x}» once, not twice and not nowhere, ${at}`); if (!lies) { assert.ok(none(W, H, ['.low7', '.market .low7']), at); continue; }
    // From the top: the margin, the title, the name of the thing; from below: the margin, the money, the two prices, and whatever else stands there.
    const col = 0.48 * W, rem = (v) => px(`${v}rem`, W, H), line = size(W, H, ['.place']) * 1.15, z = size(W, H, ['.place']), room = col - edge - rem(1.4); let rows = 1, x = 0; for (const t of [M.where.ring, M.where.gym, M.where.career, M.where.multi]) { const l = thin(t) * z + rem(1.9); if (x && x + l > room) { rows++; x = 0; } x += l + rem(0.9); }
    const top = 12 + rem(4.6) + rem(0.7 + 4.4) + 2, under = rem(0.5) + rem(5.2) + rem(0.4) + px(of(W, H, ['.foot .btn', '.btn'], 'min-height'), W, H) + 14 - rem(0.2) + (none(W, H, foot('place')) ? 0 : rows * (line + rem(0.2)) + rem(0.4)) + (none(W, H, foot('toil')) ? 0 : rem(0.3) + size(W, H, ['.toil']) * 1.15), left = H - top - under;
    assert.ok(left >= 80, `${left.toFixed(0)} points are left for what it is, ${at}`);
    // The row with the class, the guard and the height begins where the rest of the card does: «Mediomassimi» was behind the camera.
    const facts = ['.market .facts', '.facts', '.market :is(.rw, .goal, .why, .place, .sums7, .how7, .two7, .facts, .pad7, .lbl, .chips, .toil, .hintline, .nextin, .offer, .deed7, .pcs)'], pad = of(W, H, facts, 'padding') ? side(W, H, facts, 3) : 0, right = of(W, H, facts, 'padding-right') ? px(of(W, H, facts, 'padding-right'), W, H) : 0; for (const c of Object.values(T.roster.classes)) { const b = Math.max(...c.split(' ').map(big)) * size(W, H, ['.market .facts b', '.facts b']), cell = Math.max(b + rem(0.8), (col - pad - right) / 3), from = pad + (cell - b) / 2; assert.ok(from >= edge - 1, `«${c}» begins at ${from.toFixed(0)}, ${at}, camera to ${edge}`); }
  }
});
test('the whole globe on a narrow phone: the name of a zone stands on its board in two lines at most, so that the boards leave each other in sight', async () => {
  const { TOUR } = await import('../web/src/world.js'); assert.ok(TOUR.some((z) => z.name.includes(' ')));
  for (const [W, H] of glasses(STANDING, LYING)) { const wide = parseFloat(of(W, H, ['.flag b'], 'max-width') || 99), wraps = of(W, H, ['.flag b'], 'white-space') === 'normal'; assert.equal(wraps, W > H ? W <= 740 : W <= 430, `${W}x${H}`); if (!wraps) continue; // (where the boards go: tests/atlas.test.mjs)
    for (const { name } of TOUR) { const lines = ['']; for (const w of name.split(' ')) { const more = `${lines.at(-1)} ${w}`.trim(); if (big(more) <= wide) lines[lines.length - 1] = more; else lines.push(w); } assert.ok(lines.length <= 2 && Math.max(...lines.map(big)) <= wide, `${name}: ${lines.join(' / ')}`); assert.ok(wide * size(W, H, ['.flag b', '.pins .flag b']) + 22 <= W * 0.3, `the widest board, ${W}`); } }
});
test('over the ring: the words of the count have an edge of their own on a white canvas, in the letters of the bars; the round and its time stay together', () => {
  for (const who of ['.rise h2', '.rise p']) assert.match(of(844, 390, [who], 'text-shadow'), /(^|, )0 0 [2-5]px #000(,|$)/, `${who}: a tight dark edge, all round`);
  assert.match(RULES.filter((r) => r.sel.includes('#hud')).flatMap((r) => r.set).filter(([k]) => k === '--slab').at(-1)?.[1] || '', /var\(--disp\)/);
  assert.doesNotMatch(T.result.at(3, '1:00'), / /, 'a space where the line may break');
});
test('the shop of the career lying down: both purses stay on its page, whatever is in them', () => {
  for (const [W, H] of glasses(LYING, TABLETS.filter(([W, H]) => W > H))) for (const [c, g] of [['300', '5'], ['9.000', '400'], ['34.000', '400'], ['534.000', '1.200'], ['1.284.500', '12.400']]) {
    const who = ['.head .purse.two', '.shop5 .purse.two', '.shop5 .head .purse.two'], v = (k) => px(of(W, H, who, k) || '0', W, H), z = size(W, H, who, { '--n': String((c + g).length), '--k': of(W, H, who, '--k') }), one = (s) => (big(s) + 0.8) * z + px(of(W, H, ['.purse.two span'], 'gap'), W, H), over = of(W, H, who, 'flex-direction') === 'column';
    const all = edge + px(of(W, H, ['.head .icon'], 'width'), W, H) + px('3.8rem', W, H) + big(T.menu.shop) * size(W, H, ['.head h2']) + v('margin-left') + (over ? Math.max(one(c), one(g)) : one(c) + v('gap') + one(g)) + v('margin-right'), room = parseFloat(of(W, H, ['.shop5'], 'grid-template').split('/')[1]) / 100 * W;
    assert.ok(all <= room + 1, `${c} and ${g}, ${W} by ${H}: ${all.toFixed(0)} of ${room.toFixed(0)}`); assert.ok(z >= 10, `${c} and ${g}, ${W} by ${H}: letters of ${z.toFixed(1)}`);
  }
});
/** A strip of tabs as the page measures it. words: from where to where each of them goes; whole: with the empty space after the last. */
const strip = (wide, words, whole, on = 0, at = 0) => {
  let x = at; const cls = new Set(), kids = words.map(([a, b]) => ({ offsetLeft: a, offsetWidth: b - a, clientWidth: b - a, offsetParent: null })), e = { offsetLeft: 0, clientWidth: wide, scrollWidth: whole, clientHeight: 40, get scrollLeft() { return x; }, set scrollLeft(v) { x = Math.max(0, Math.min(whole - wide, v)); }, firstElementChild: kids[0], lastElementChild: kids.at(-1), querySelector: () => kids[on], addEventListener: (_, f) => { e.go = f; }, classList: { toggle: (c, y) => (y ? cls.add(c) : cls.delete(c)) } };
  return { e, fades: () => [...cls].sort().join(' '), seen: () => kids[on].offsetLeft >= x + (cls.has('on-l') && on ? 44 : 0) && kids[on].offsetLeft + kids[on].offsetWidth <= x + wide - (cls.has('on-r') && on < kids.length - 1 ? 44 : 0) };
};
test('the tabs of the shop: a strip fades only where a word is really cut, and the chosen one is never in the part that fades', async () => {
  const { bring, edges5 } = await import('../web/src/bits.js'), SHELVES = [[12, 127], [127, 182], [182, 267], [267, 332]]; // measured at 640 by 360: only the empty space after «Monete» is out of the strip
  for (const on of [0, 1, 2, 3]) { const s = strip(333, SHELVES, 346, on); bring(s.e); edges5(s.e); assert.equal(s.fades(), '', `nothing is cut, and nothing fades: ${on}`); assert.equal(s.e.scrollLeft, 0); }
  for (const [on, ends] of [[0, 'on-r'], [1, 'on-r'], [2, 'on-l'], [3, 'on-l']]) { const s = strip(295, SHELVES, 346, on); bring(s.e); edges5(s.e); assert.equal(s.fades(), ends, `568 by 320: ${on}`); assert.ok(s.seen(), `the chosen one can be read whole: ${on}`); }
  const h = strip(295, SHELVES, 346, 3, 40); bring(h.e); assert.equal(h.e.scrollLeft, 40, 'a finger had left it here, and he is in sight'); edges5(h.e); assert.equal(h.fades(), 'on-l', 'the last of them, whole, does not fade'); h.e.scrollLeft = 10; h.e.go(); assert.equal(h.fades(), 'on-r'); assert.doesNotThrow(() => { edges5(null); bring(null); bring({ querySelector: () => null }); });
});
test('the two rows of faces of the quick fight: lying they meet in the middle, and the half of a face fades there instead of making one with the half of another', async () => {
  const { Pages } = await import('../web/src/pages.js'), { Career } = await import('../web/src/career.js'), c = new Career({ v: null, read: () => ({ v: 2, id: 'p_nino', name: 'Nino Ferraro', beaten: [], belt: false }), write() {}, keep() {} });
  const lane = (n, on) => strip(284, [...Array(n)].map((_, i) => [16 + i * 76, 84 + i * 76]), 32 + n * 76 - 8, on), foes = lane(10, 9), mine = lane(7, 0), root = { querySelector: () => null, querySelectorAll: (q) => (drawn && q === '.quick .lane' ? [foes.e, mine.e] : []) }; let drawn = false; // 568 by 320: the last of ten, the first of seven
  Pages.free.call({ ...Pages, c, app: { rival: (id) => ALL.find((f) => f.id === id), ringOf: () => '' }, root, tale: () => '', set() { drawn = true; } }, { me: '', foe: ALL[0].id, rounds: 3 });
  assert.deepEqual([foes.fades(), mine.fades()], ['on-l', 'on-r']); mine.e.scrollLeft = 99; mine.e.go(); assert.equal(mine.fades(), 'on-l on-r', 'while a finger moves it too');
});
test('the ranking: the weight and the record of everybody are read to their last figure, beside his points', async () => {
  const { table } = await import('../web/src/ranking.js'), { Career } = await import('../web/src/career.js'), c = new Career({ v: null, read: () => ({ v: 2, id: 'p_nino', name: 'Nino Ferraro', beaten: [], belt: false }), write() {}, keep() {} });
  const rows = table(c.s).filter((r) => !r.me).map((r) => [`${T.roster.classes[r.weight]}, ${r.rec.filter((x, i) => i < 2 || x).join('-')}`, r.points.toLocaleString('it-IT', { useGrouping: 'always' })]); assert.ok(rows.length > 40);
  for (const [W, H] of glasses(STANDING, LYING)) { // from the left: his place, his face, his name over this line, his points. A flag is as wide as a letter and a third
    const rem = 10, gap = px(of(W, H, ['.rw', '.rank .rw'], 'gap'), W, H), z = size(W, H, ['.rw small', '.rank .rw small']), pts = size(W, H, ['.rw em']), left = (H > W ? W : 0.55 * W) - 2 * edge + (H > W ? 0 : edge - px(of(W, H, ['.rank .rw'], 'padding-right'), W, H)) - 7 * rem - 3 * gap;
    for (const [t, p] of rows) assert.ok((1.35 + thin(` ${t}`)) * z <= left - P(p) * pts, `«${t}» ${((1.35 + thin(` ${t}`)) * z).toFixed(0)} of ${(left - P(p) * pts).toFixed(0)}, ${W} by ${H}`);
  }
});
test('what is said is true, and in words: old prices, a slow line, the copy of his data; nobody is announced once it is over', async () => {
  const { Market } = await import('../web/src/market.js'), { Friend } = await import('../web/src/friend.js'), { Privacy } = await import('../web/src/privacy.js'), { RingApp } = await import('../web/src/app-ring.js'), M = T.online.market;
  const shop = (list) => { let h = ''; const box = { querySelectorAll: () => [], querySelector: () => null }, root = { querySelector: (q) => (q === '.market' && h ? box : null), append() {} }; Object.assign(Object.create(Market.prototype), { ui: { root, set: (x) => { h = x; } }, at: { k: 'x' }, acc: { wallet: '', stop() {}, arm() {} }, _x: () => ['Vetrina', ''], still: () => '', spin() {}, bad: 'unreachable', list }).draw(); return h; };
  assert.ok(shop(null).includes(M.stale) && !shop(null).includes(M.older)); assert.ok(shop({}).includes(M.older) && !shop({}).includes(M.stale), 'the prices are there under it: they are those of before');
  const hud = { querySelector: () => ({}) }, chip = (rtt) => { const e = { parentNode: hud, dataset: {} }; Friend.prototype.tick.call({ s: { phase: 'fight', noted: Date.now() }, line: { rtt }, pingEl: e, app: { hud: { root: hud } }, keep() {}, note() {} }); return e; };
  assert.equal(chip(0).hidden, true, 'a good line needs no word'); assert.equal(chip(0.05).hidden, true); for (const rtt of [0.12, 0.4]) { const e = chip(rtt); assert.equal(e.hidden, false); assert.match(e.textContent, /^Linea (molto )?lenta$/); }
  let sheet = ''; await Privacy.prototype.export.call({ app: {}, account: async () => ({ talk: async () => ({ data: { gems: 3 } }) }), up: (h) => { sheet = h; } }); assert.ok(sheet.indexOf(T.privacy.exportedSay) > 0 && sheet.indexOf(T.privacy.exportedSay) < sheet.indexOf('&quot;gems&quot;'), 'what it is comes before it'); assert.ok(T.privacy.exportedSay.includes(M.code.copy), 'the button is called as it is written there');
  const said = [], A = { ...RingApp, card: null, foe: ALL[0], me: { id: 'p_nino', name: 'Nino' }, career: { s: { fights: 3, rec: { w: 1, l: 0, d: 0, ko: 1 } } }, ui: { calls: (...x) => said.push(x[0]) }, over: false }; A.announce('p'); A.over = true; A.announce('f'); assert.deepEqual(said, ['a', '']);
});
/** How wide a browser makes the boxes of a row of choices: all alike, or each with the same air at the sides of its word (own), and never narrower than its word. */
const cells = (words, room, z, pad, own) => {
  const need = words.map((w) => big(w) * z + 2 * pad), base = need.map((x) => (own ? x : 0)), at = need.map(() => null);
  for (;;) { const rest = at.flatMap((x, i) => (x === null ? [i] : [])); if (!rest.length) return at; const share = (room - at.reduce((s, x) => s + (x ?? 0), 0) - rest.reduce((s, i) => s + base[i], 0)) / rest.length, tight = rest.filter((i) => base[i] + share < need[i]); for (const i of tight.length ? tight : rest) at[i] = tight.length ? need[i] : base[i] + share; }
};
test('a row of choices: no word touches the lines of its box, on every glass', () => {
  const O = T.options, C = T.camera, FOUR = '.seg:not(.four):has(> :nth-child(4)) button', from = (v) => { const p = v.split(' '); return p[3] || p[1] || p[0]; };
  for (const [W, H] of glasses(STANDING, LYING, TABLETS)) {
    const lies = W > H, tab = W >= 700 && H >= 561, u = tab ? 1.4 : 1, low = lies && !tab, all = tab ? Math.min(W - 28 * u, 720 * u) : W - 2 * edge, panel = low ? W / 2 - 18 - edge : tab ? Math.min(460 * u, W - 34 * u) - 36 * u : W - 2 * edge;
    const row = (what, words, room, who) => { const z = size(W, H, who), pad = px(from(of(W, H, who, 'padding-left') || of(W, H, who, 'padding')), W, H), own = /auto/.test(of(W, H, words.length > 3 ? [...who, FOUR] : who, 'flex')); cells(words, room, z, pad, own).forEach((w, i, list) => { const free = (w - big(words[i]) * z) / 2 - (i && i < list.length - 1 ? 0 : 5 * u); /* the frame of the whole row begins that much inside it */ assert.ok(free >= 3.3, `«${words[i]}», ${what}, ${W} by ${H}: ${free.toFixed(1)}`); }); };
    for (const list of [O.rates, O.qualities, O.levels, O.aids, O.shakes, [O.off, O.on]]) row('settings', list, all, ['.seg button']);
    row('the maker', ['body', 'head', 'hair', 'beard', 'skin'].map((k) => T.maker.tabs[k]), (lies ? W / 2 : W) - 12 * u, ['.maker .seg button', '.seg button']); row('the camera', C.views, panel, ['.campage .seg button', '.seg button']);
    const pair = ['.pair', '.campage .pair'], who = ['.campage .pair .seg button', '.pair .seg button', '.campage .seg button', '.seg button'], cols = of(W, H, pair, 'grid-template-columns').split(' ').map(parseFloat), room = cols[1] ? (panel - px(of(W, H, pair, 'gap'), W, H)) * cols[0] / (cols[0] + cols[1]) : panel, least = C.sides.reduce((s, w) => s + big(w) * size(W, H, who) + 2 * px(from(of(W, H, who, 'padding')), W, H), 0); row('the shoulder', C.sides, Math.max(room, least), who); if (cols[1]) assert.ok(text(C.live) * 16 * u <= panel - px(of(W, H, pair, 'gap'), W, H) - room + 1, `«${C.live}» in one line over its choice, ${W} by ${H}`); if (low && W >= 640) assert.ok(cols[1], 'the two choices one beside the other: one under the other, the second was below the glass');
    if (tab) assert.ok(px(of(W, H, ['.screen.solid > .scroll'], 'padding-left'), W, H) >= 0.2126 * 22 * u, `the end of the gold leans out of its row, and the list is cut at its edge: ${W} by ${H}`);
    // The boxes to choose what a gesture does: a word, a margin before it, an arrow behind it.
    const [, right, , pad] = of(W, H, ['.bind select'], 'padding').split(' ').map((v) => px(v, W, H)), box = px(of(W, H, ['.bind select'], 'max-width'), W, H) - pad - right - 2; for (const w of [T.controls.does.bodyL, T.controls.does.bodyR].filter(Boolean)) assert.ok(text(w) * size(W, H, ['.bind select']) <= box, `«${w}» in its box, ${W} by ${H}`);
  }
  assert.equal(of(320, 568, ['.names7 button'], 'text-align'), 'center');
});
/** The lines that words take in so much room. */
const lines = (words, room, z, P = text) => words.split(' ').reduce((l, w) => { const more = l.at(-1) ? `${l.at(-1)} ${w}` : w; return P(more) * z <= room ? [...l.slice(0, -1), more] : [...l, w]; }, ['']).length;
const rgb = (c) => { const h = /#([0-9a-f]{6}|[0-9a-f]{3})/.exec(/^var/.test(c) ? RULES.filter((r) => r.sel.includes(':root')).flatMap((r) => r.set).find(([k]) => k === /--\w+/.exec(c)[0])[1] : c)[1]; return (h.length === 3 ? [...h].map((x) => x + x) : h.match(/../g)).map((x) => parseInt(x, 16)); }, light = (c) => rgb(c).map((x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0), against = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
test('a message, a label, a card, a hint: each in its place and in its size', () => {
  const S = [T.money.page.missed, T.money.page.gone, T.options.ambHint];
  assert.match(read('index.html'), /<div id="hud"[\s\S]*<div id="toast"/, 'the messages come after the bars in the page, or they would not know of the words of a fight');
  for (const [W, H] of glasses(STANDING, LYING, TABLETS)) {
    const z = size(W, H, ['#toast']), room = Math.min(of(W, H, ['#toast'], 'width') === 'max-content' ? 1e4 : W / 2, px(of(W, H, ['#toast'], 'max-width'), W, H)) - 34 * (z / 15); for (const s of S) assert.ok(lines(s, room, z) <= 2, `«${s}» in ${lines(s, room, z)} lines, ${W} by ${H}`);
    assert.equal(of(W, H, ['#hud:has(.pop, .shout) ~ #toast.on', '#toast.on', '#toast'], 'opacity'), '0', `a message waits for a word of the fight, which stands where it does: ${W} by ${H}`); assert.equal(of(W, H, ['#toast.on', '#toast'], 'opacity'), '1', 'and otherwise it is read');
    if (H > W && H <= 700) assert.equal(of(W, H, ['.aid span'], 'top'), '0', `the label of a boost beside its button, not under it, where the head of the other one is: ${W} by ${H}`);
    // The card before a fight of a season: «VS» and three facts in one row, inside the glass.
    const row = ['.versus .mid > div'], most = of(W, H, row, 'max-width'), small = size(W, H, ['.versus .mid small']), words = Math.max(...['Incontro 4 di 7, avversario 2 di 3. Tre di fila'].map(text)) * small, wide = big('VS') * size(W, H, ['.versus .mid b']) + px(of(W, H, row, 'gap'), W, H) + words; if (H > W) assert.ok(most ? px(most, W, H) <= W : wide <= W, `the card of a season, ${W}: ${wide.toFixed(0)}`);
  }
  // What is written there breaks between two things, never inside «4 di 7» or inside the name of a special rule («Tre / di fila»); and each of them is as wide as the plate at most.
  for (const [k, [rule]] of Object.entries(T.map.rules)) {
    let card = ''; Ui.prototype.vs.call({ before() {}, app: { studio: { portrait() {} } }, set: (h) => { card = h; } }, { key: 'me', id: 'p_nino', name: 'Nino Ferraro' }, ALL[0], { season: 12, i: 3, step: 1, of: 3, rule: { k } });
    const said = /<small>(.*?)<\/small>/.exec(card)[1].split('<br>').at(-1); for (const s of ['Incontro 4\u00a0di\u00a07,', 'avversario 2\u00a0di\u00a03.', rule.replaceAll(' ', '\u00a0')]) { assert.ok(said.includes(s), `«${said}»`); for (const [W, H] of glasses(LYING, TABLETS)) if (W > H) assert.ok(text(s.replaceAll('\u00a0', ' ')) * size(W, H, ['.versus .mid small']) <= px(of(W, H, ['.versus .mid > div'], 'width'), W, H), `«${s}», ${W} by ${H}`); }
  }
  // One against the other: the plate between them is made for two halves side by side wherever the glass lies. On a tablet they were still one over the other, and the plate with its words went out of the page on the left.
  // It leans over both, further the taller the glass: no dark corner is left between a half and its golden line, and no head is behind it.
  for (const [W, H] of glasses(STANDING, LYING, TABLETS, [[1366, 1024], [1512, 900], [1920, 1080]])) {
    const at = `${W} by ${H}`, mid = ['.versus .mid']; assert.equal(of(W, H, ['.screen', '.versus'], 'flex-direction'), W > H ? 'row' : 'column', `the two boxers, ${at}`); assert.equal(/skewX/.test(of(W, H, mid, 'transform')), W > H, `and the plate between them, ${at}`); if (H > W) continue;
    const wide = px(of(W, H, mid, 'width'), W, H), over = -px(split(of(W, H, mid, 'margin'), ' ')[1], W, H), half = (W - wide) / 2 + over, lean = (y) => 0.2126 * (H / 2 - y * H); assert.ok(over >= lean(0), `a dark corner beside the plate: over the half by ${over.toFixed(0)}, it leans by ${lean(0).toFixed(0)}, ${at}`);
    for (const [who, side, all] of [['a', 'left', half - over + lean(0.2)], ['b', 'right', half - over - lean(0.2)]]) { const v = (what, base) => px(of(W, H, [`.versus .${who} img`, '.versus .half img'], what).replace(/(-?[\d.]+)%/g, (_, n) => `${(n * base) / 100}px`), W, H), high = v('height', H), mid = v(side, half) + (of(W, H, [`.versus .${who} img`], 'translate') ? 0 : high / 2); assert.ok(mid - high * 0.095 >= 0 && mid + high * 0.095 <= all, `the head of ${who === 'a' ? 'yours' : 'the other one'}: ${(mid - high * 0.095).toFixed(0)} to ${(mid + high * 0.095).toFixed(0)} of ${all.toFixed(0)}, ${at}`); }
  }
  assert.ok(+/#(\w{6})/.exec(of(390, 844, ['.guide .btn'], 'box-shadow'))[1].match(/../g).map((x) => parseInt(x, 16)).reduce((s, x, i) => s + Math.abs(x - rgb(of(390, 844, ['.sheet', '.modal .sheet'], 'background'))[i]), 0) <= 9, 'the ground of the button is that of its sheet');
  assert.ok(against(of(844, 390, ['.bracket span > i'], 'color'), '#1c1a18') >= 7, 'who is not yet known in the board of a cup can be read'); assert.equal(of(390, 844, ['.opt:has(+ .small.pulse)'], 'border-bottom'), '0', 'a hint belongs to the row over it: the line is under both');
  for (const who of ['.tapon', '.skip']) assert.match(of(390, 844, [who], 'background') || '', /#[0-9a-f]{6}/, `${who}: words over the ring have a ground of their own, and the line that divides the two hands does not cross them`);
  assert.equal(of(390, 844, ['.ses5 .grow > b'], 'display'), 'none', 'the same words are in the heading'); assert.ok(parseFloat(of(390, 844, ['.pk:not(:has(small))'], 'min-height')) < parseFloat(of(390, 844, ['.pk'], 'min-height')), 'a card without a name keeps no empty line for it');
});
test('the list of the first page on a standing tablet takes as much of the page as on a phone: no boot is left alone beside it, under the red board', () => {
  // The camera frames a tablet as it does a phone: he stands on the line between the middle and two thirds of the page, and the list of 768 points ended at 47%.
  const share = (W, H) => px(of(W, H, ['.home'], '--w'), W, H) / W; for (const [W, H] of glasses(STANDING, TABLETS.filter(([W, H]) => H > W), [[1024, 1366]])) assert.ok(share(W, H) > 0.54 && share(W, H) < 0.78, `${W} by ${H}: ${share(W, H).toFixed(2)}`);
});
test('what has to be touched or read is in sight, at the smallest sizes too', () => {
  const last = '.modal.online.mk .sheet > :is(.ways, .btn):last-child', cut = (v) => parseFloat(v);
  for (const [W, H] of glasses(STANDING, LYING, TABLETS)) {
    assert.equal(of(W, H, [last], 'position'), 'sticky', `the answers of a question of the shop, ${W} by ${H}`); assert.equal(of(W, H, ['.result.worked'], 'flex-direction'), 'column', 'a result longer than the glass begins at its beginning');
    // TELECAMERA on half a page: the way back, the title and the button that puts it back as it was. At 640x360 and 667x375 the button went out of the glass; at 360 it leant on its edge.
    { const u = W >= 700 && H >= 561 ? 1.4 : 1, h2 = ['.campage .head h2', '.head h2'], go = ['.campage .head .btn', '.btn.slim', '.slim', '.btn'], side = (who, k) => { const one = of(W, H, who, `padding-${k}`), p = (of(W, H, who, 'padding') || '0').split(' '); return px(one || (k === 'left' ? p[3] || p[1] : p[1]), W, H); }, room = u > 1 ? Math.min(46 * 14, W - 3.6 * 14) - 3.6 * 14 : W > H ? W / 2 - 18 - edge : W - 2 * edge, need = px(of(W, H, ['.head .icon'], 'width'), W, H) + side(h2, 'left') + side(h2, 'right') + big(T.camera.title) * size(W, H, h2) + side(go, 'left') + side(go, 'right') + big(T.camera.reset) * size(W, H, go) + 2; assert.ok(need <= room + 8, `the head of ${T.camera.title}, ${W} by ${H}: ${need.toFixed(0)} of ${room.toFixed(0)}`); }
    if (W < H) { for (const [c, g] of [['300', '5'], ['9.550', '24'], ['34.000', '400'], ['534.000', '1.200'], ['1.284.500', '12.400']]) for (const [title, page] of [[T.menu.shop, []], [T.menu.prizes || 'Ricompense', ['.prizes .head h2']]]) {
      const who = ['.head .purse', '.head .purse.two', ...(page.length ? ['.prizes .head .purse.two'] : [])], h2 = ['.head h2', ...page], p = of(W, H, h2, 'padding').split(' '), z = size(W, H, who, { '--n': String((c + g).length), '--k': of(W, H, who, '--k') }), purse = (big(c + g) + 1.6) * z + 2 * px(of(W, H, ['.purse.two span'], 'gap'), W, H) + px(of(W, H, who, 'gap'), W, H), left = W - 2 * edge - px(of(W, H, ['.head .icon'], 'width'), W, H) - px(p[1], W, H) - px(p[3] || p[1], W, H) - big(title) * size(W, H, h2) - purse;
      assert.ok(left >= 0.2126 * 23 + 3 + 4, `«${title}» with ${c} and ${g}, ${W}: ${left.toFixed(1)} between its line of gold, which leans, and the first purse`); } continue; }
    // The shop lying down: a question covers it whole, and no more. A sheet of the online shop does the same over its own page.
    assert.equal(cut(of(W, H, ['.shop5 ~ .modal.online.mk', '.modal.online.mk'], 'width')), cut(of(W, H, ['.shop5'], 'grid-template').split('/')[1]), `the veil over the shop, ${W} by ${H}`);
    if (H > 560) continue; assert.equal(of(W, H, ['.corner:has(.lifts) .judges', '.judges'], 'position'), H <= 430 ? 'absolute' : undefined, 'the cards of the judges stand beside the page, where no line of it pushes them out'); if (H <= 350) assert.ok(cut(/([\d.]+)%/.exec(of(W, H, ['.corner:has(.lifts) .cols', '.corner .cols'], 'width'))[1]) <= 60, 'what is left beside the corner holds his whole face');
    if (W <= 620) { assert.equal(of(W, H, ['.shop5 .rw b', '.rw b'], 'white-space'), 'normal', 'a long name takes two lines before it touches the word beside it'); assert.equal(of(W, H, ['.me .names small', '.names small'], 'white-space'), 'normal'); assert.ok(px(of(W, H, ['.me .menu.two', '.menu.two'], '--w'), W, H) + 24 <= 0.52 * W, 'the list ends inside its panel'); }
    if (H <= 370) { const go = ['.create .desk .btn.big', '.btn.big', '.btn'], z = size(W, H, go); assert.equal(of(W, H, go, 'white-space'), 'nowrap'); assert.ok(big(T.create.go) * z <= 0.48 * W - 2 * edge - 2 * 10 && px(of(W, H, go, 'min-height'), W, H) <= 48, `«${T.create.go}» in one line, ${W} by ${H}`); }
  }
});
