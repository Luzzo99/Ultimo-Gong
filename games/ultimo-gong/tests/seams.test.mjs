// The places where the parts of the career, of the ring and of the shop are joined to the game: words, pages, methods, actions, videos. What each part puts there has tests of its own.
import './three.mjs';
import fs from 'node:fs';
import test from 'node:test'; import assert from 'node:assert/strict';
const { T } = await import('../web/src/text.js'), { MONEY } = await import('../web/src/text-money.js'), { RING } = await import('../web/src/text-ring.js'), { CAREER, MORE } = await import('../web/src/text-career.js');
const { Ui } = await import('../web/src/ui.js'), { Pages } = await import('../web/src/pages.js'), { RingPages } = await import('../web/src/pages-ring.js'), { CareerPages } = await import('../web/src/pages-career.js'), { RingApp } = await import('../web/src/app-ring.js'), { CareerApp } = await import('../web/src/app-career.js'), { metrics } = await import('../web/src/metrics.js');
const read = (f) => fs.readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8'), own = (C) => Object.getOwnPropertyNames(C.prototype);
const flat = (o, at = '') => (typeof o === 'string' ? [[at, o]] : typeof o === 'function' ? [] : Object.entries(o || {}).flatMap(([k, v]) => flat(v, `${at}.${k}`)));

test('the words are joined one block at a time: nothing of before is thrown away, and no name is taken twice', () => {
  for (const k of ['perks', 'options', 'tech', 'menu', 'online', 'result', 'hub']) assert.ok(Object.keys(T[k]).length > 3, k); assert.ok(T.options.music && T.options.sfx && T.tech.title && T.perks.power);
  const text = read('text.js'), head = (k) => new RegExp(`^  ${k}: `, 'm').test(text); for (const B of [RING, CAREER, { pt: 1, gm: 1, rarity: 1, money: 1 }]) for (const k of Object.keys(B)) { assert.ok(k in T, k); assert.ok(!head(k), `${k} is already a block of text.js`); }
  const all = [...Object.keys(RING), ...Object.keys(CAREER), 'pt', 'gm', 'rarity', 'money']; assert.equal(new Set(all).size, all.length); for (const k of Object.keys(MONEY.perks)) assert.equal(T.perks[k], MONEY.perks[k]); for (const b of Object.keys(MORE)) for (const k of Object.keys(MORE[b])) assert.equal(T[b][k], MORE[b][k], `${b}.${k}`);
  for (const [at, t] of [...flat(RING), ...flat(CAREER), ...flat(MORE)]) assert.ok(t && t === t.trim() && !/[\u2013\u2014€]|[a-zàèéìòù]'/i.test(t), `${at}: ${t}`);
});
test('the words of the entrance and of the second way to a move', () => {
  assert.deepEqual([T.ring.rec(1, 0), T.ring.rec(12, 7), T.ring.rec(1, 1), T.ring.rec(0, 0)], ['1 vittoria', '12 vittorie, 7 per KO', '1 vittoria, 1 per KO', '0 vittorie']); assert.equal(T.tech.or(['Battendo Cemento', 'vincendo: Coppa dei Moli, Napoli']), 'Battendo Cemento, oppure vincendo: Coppa dei Moli, Napoli');
});
test('pages and methods are joined without one covering another', () => {
  const P = [Pages, RingPages, CareerPages], names = P.flatMap((o) => Object.keys(o)); assert.equal(new Set(names).size, names.length, 'a page with the name of another'); for (const k of names) assert.equal(typeof Ui.prototype[k], 'function', k); const text = read('ui.js'); for (const k of [...Object.keys(RingPages), ...Object.keys(CareerPages)]) assert.ok(!new RegExp(`^  (async )?${k}\\(`, 'm').test(text), `${k} is already a page of ui.js`); assert.ok(own(Ui).includes('corner'));
  const M = [RingApp, CareerApp].flatMap((o) => Object.keys(o)), main = read('main.js'); assert.equal(new Set(M).size, M.length); for (const k of M) assert.ok(!new RegExp(`^  (async |get |set )?${k}\\(`, 'm').test(main), `${k} is already a method of main.js`); assert.match(main, /Object\.assign\(App\.prototype, RingApp, CareerApp\);\n[^\n]*new App\(\)/);
});
test('no name is given twice in the same class, or in the same handful of pages: the second one would cover the first without a word', () => {
  let n = 0; for (const [dir, url] of [['web/src', '../web/src/'], ['server', '../server/']]) for (const f of fs.readdirSync(new URL(url, import.meta.url)).filter((x) => /\.m?js$/.test(x))) for (const part of fs.readFileSync(new URL(url + f, import.meta.url), 'utf8').split(/^\}/m)) { const seen = new Set(); for (const [, how = '', name] of part.matchAll(/^  (static |get |set |async )*([\w$]+)\((?:[^()\n]|\((?:[^()\n]|\([^()\n]*\))*\))*\) \{/gm)) { if (['if', 'for', 'while', 'switch', 'catch', 'return', 'function'].includes(name)) continue; n++; const k = /get|set|static/.test(how) ? how + name : name; assert.ok(!seen.has(k), `${dir}/${f}: ${k}`); seen.add(k); } } assert.ok(n > 1000, `${n}`);
});
test('an action is looked for in the game, then in the ring, then in the career; one that nobody knows does nothing', () => {
  const main = read('main.js'); assert.match(main, /\}\[a\] \|\| this\.doRing\(v, el\)\[a\] \|\| this\.doCareer\(v, el\)\[a\];\n    if \(go\) go\(\);/); const app = { career: { s: {} } }, el = { dataset: {} };
  for (const o of [RingApp.doRing.call(app, '', el), CareerApp.doCareer.call(app, '', el)]) { assert.equal(typeof o, 'object'); assert.equal(o.nobody, undefined); for (const [k, f] of Object.entries(o)) { assert.equal(typeof f, 'function', k); assert.ok(!new RegExp(`[{ ,]${k}: (async )?\\(\\) =>`).test(main), `${k} is already an action of main.js`); } }
});
test('the corner has a place for what can be bought there, and nothing in it while there is nothing', () => {
  const m = { ai: { read: {} }, round: 1, cards: [[[10, 9], [10, 9], [9, 10]]], p: { hp: 80, max: 100 }, f: { hp: 80, max: 100 } }, draw = (more, list) => { let h = ''; Ui.prototype.corner.call({ set: (x) => { h = x; }, room7() {}, ...more }, m, { ada: 'Bravo' }, list); return h; };
  const plain = draw({}); assert.ok(plain.includes('class="picks"') && !/undefined|null|lifts/.test(plain)); assert.equal((draw({ lifts: (mm, l) => (l?.length ? `<i class="lifts">${mm === m} ${l.length}</i>` : '') }, [1, 2]).match(/<i class="lifts">true 2<\/i>/g) || []).length, 1);
  assert.ok(!/undefined/.test(draw({ lifts: () => '' }, undefined)));
});

// ---- the videos ----------------------------------------------------------------------------------------------------------
const cinema = (offer) => { const w = { asks: 0, said: [], told: [], ads: { offer: async () => { w.asks++; return offer(); } }, toast: (t) => w.said.push(t), reel: CareerApp.reel, screen: CareerApp.screen }; metrics.log = (n, o) => w.told.push([n, o.placement]); return w; };
test('a video is asked for once and kept until it is used; two who ask together wait for the same one', async () => {
  let n = 0; const w = cinema(async () => { const id = ++n; return async () => id > 0; }), [a, b] = await Promise.all([w.reel(), w.reel()]); assert.equal(typeof a, 'function'); assert.equal(a, b); assert.equal(await w.reel(), a); assert.equal(w.asks, 1); assert.equal(await w.screen('double'), true); assert.equal(await w.screen('double'), null, 'one tap, one video'); assert.notEqual(await w.reel(), a); assert.equal(w.asks, 2);
  assert.deepEqual(w.told, [['video_reward', 'double']]); assert.deepEqual(w.said, []);
});
test('a video that comes when the page waits no longer has its row after all: once, only on the page that is there, and never over a question', async () => {
  const nap = () => new Promise((r) => setTimeout(r, 5)), at = (o = {}) => { let come; const late = new Promise((r) => { come = r; }), w = cinema(async () => (w.here ? async () => true : null)); Object.assign(w, { mode: 'menu', drawn: 0, ask: null, filmed5: CareerApp.filmed5, ui: { root: { querySelector: (q) => (q === '.modal' ? w.ask : null) } }, come: (v) => { w.here = v; come(v); }, again: () => { w.drawn++; return true; }, ...o }); w.ads.late = () => late; return w; };
  let w = at(); w.filmed5(w.again); await nap(); assert.equal(w.drawn, 0); w.come(true); await nap(); assert.equal(w.drawn, 1); assert.equal(typeof w.film, 'function'); assert.deepEqual(w.told, [['video_offer', 'video']]); w.filmed5(w.again); await nap(); assert.equal(w.drawn, 1, 'there is one already');
  w = at(); w.filmed5(w.again); await nap(); w.filmed5(w.again); await nap(); w.come(true); await nap(); assert.equal(w.drawn, 1, 'opened twice, drawn once'); assert.equal(w.told.length, 1);
  w = at(); w.filmed5(w.again); await nap(); w.come(false); await nap(); assert.equal(w.drawn, 0, 'the network had nothing');
  for (const [k, v] of [['mode', 'fight'], ['ask', {}]]) { w = at(); w.filmed5(w.again); await nap(); w[k] = v; w.come(true); await nap(); assert.equal(w.drawn, 0, k); assert.equal(typeof w.film, 'function', 'it is kept for the next page'); assert.deepEqual(w.told, []); }
  w = at({ here: true, ask: {} }); w.filmed5(w.again); await nap(); assert.equal(w.drawn, 0, 'nor when it comes in time: a question is not taken away from under the finger');
});
test('closed before its end, or never begun: it is said, and nothing is given', async () => {
  for (const [how, said] of [[async () => false, T.money.page.missed], [async () => null, T.money.page.gone], [async () => { throw new Error('x'); }, T.money.page.gone]]) { const w = cinema(async () => how); await w.reel(); const out = await w.screen('video'); assert.ok(out !== true); assert.deepEqual(w.said, [said]); assert.deepEqual(w.told, [['video_skipped', 'video']]); }
  const none = cinema(async () => null); assert.equal(await none.reel(), null); assert.equal(await none.screen('video'), null); assert.deepEqual([none.said, none.told], [[], []]); const bad = cinema(async () => { throw new Error('x'); }); assert.equal(await bad.reel(), null); assert.equal(await bad.reel(), null); assert.equal(bad.asks, 2, 'after a no it can be asked again');
});

// ---- the career in the game --------------------------------------------------------------------------------------------------
test('the game tells the career what day it is and hears when it cannot be saved', () => {
  const main = read('main.js'); for (const t of ['this.career.today = () => dayOf(Date.now(), this.host?.remote?.c.skew || 0);', 'this.career.full = ', 'this.career.tick()', 'this.host.numbers()', 'this.career.seen({ ...r, tally })']) assert.ok(main.includes(t), t); assert.ok(main.indexOf('this.career.today =') < main.indexOf('this.career.tick()')); assert.ok(!/purse *[+-]=/.test(main));
});
test('the page of the options has the three volumes, and each has a sound behind it', () => {
  let h = ''; const c = { s: { set: { music: 0.7, sfx: 0.9, amb: 0.4, level: 1, aid: 2, shake: 2, quality: 0, rate: 0 } } }; Ui.prototype.options.call({ c, app: { input: {}, home: {}, host: { privacy: {} } }, set: (x) => { h = x; } }, 'hub'); assert.deepEqual([...h.matchAll(/data-i="vol:(\w+)" value="([\d.]+)"/g)].map((x) => [x[1], x[2]]), [['music', '0.7'], ['sfx', '0.9'], ['amb', '0.4']]); assert.ok(h.includes(T.options.amb) && h.includes(T.options.ambHint)); const main = read('main.js'); assert.match(main, /for \(const k of \['music', 'sfx', 'amb'\]\)/); assert.match(main, /sound\.vol\.amb = this\.opt\.amb/);
});
