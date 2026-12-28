// What is drawn and heard around a fight of the career, without a browser: the page after the count, the invitation, the corner, the mark at the top, the names of the two, the sounds of the blows, the defeat as it is seen.
import './three.mjs';
import fs from 'node:fs';
import test from 'node:test'; import assert from 'node:assert/strict';
const { T } = await import('../web/src/text.js'), { RingPages } = await import('../web/src/pages-ring.js'), { bigFight, moveSound, RingApp, thump } = await import('../web/src/app-ring.js'), { icon } = await import('../web/src/icons.js'), { Hud } = await import('../web/src/hud.js'), { Bout } = await import('../web/src/bout.js');
const { BOOSTS } = await import('../web/src/boosts.js'), { ECO } = await import('../web/src/economy.js'), { FOES, foe } = await import('../web/src/roster.js'), { card, STOPS, stop } = await import('../web/src/world.js'), { DIVISIONS } = await import('../web/src/divisions.js'), { MOVES } = await import('../web/src/specials.js');
const read = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8'), acts = (h) => [...h.matchAll(/data-a="(\w+)"/g)].map((x) => x[1]), words = (h) => h.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const ui = () => { const u = { ...RingPages, html: '', set: (h) => { u.html = h; }, add: (h) => { u.html = h; }, root: null }; return u; }, known = RingApp.doRing.call({ career: { s: {} } }, '', {});
const odd = /undefined|NaN|\bnull\b|\[object|[–—€]|\$\{/;

test('the page after the count: only the ways that there are, the words and the share that are true, and no way to the shop', () => {
  const u = ui(), base = { video: false, gems: 0, have: 12, foe: 'Bullone', round: 2, left: 20 };
  for (const [o, want] of [[{ video: true, gems: 10 }, ['koVideo', 'koGems', 'koEnd']], [{ video: true }, ['koVideo', 'koEnd']], [{ gems: 10 }, ['koGems', 'koEnd']]]) { u.ko({ ...base, ...o }); assert.deepEqual(acts(u.html), want); assert.ok(!odd.test(u.html)); for (const a of want) assert.equal(typeof known[a], 'function', a); }
  u.ko({ ...base, video: true, gems: 10 }); const t = words(u.html); assert.match(t, /Sei al tappeto/); assert.match(t, /Bullone ti ha messo giù alla ripresa 2/); assert.match(t, /20% di vita/); assert.match(t, /Hai 12 gemme/); assert.match(t, /Rialzati con 10 gemme/); u.ko({ ...base, video: true }); assert.doesNotMatch(words(u.html), /gemm/, 'who has not enough is not told of what he lacks');
  u.ko({ ...base, video: true, foe: '<b>x' }); assert.ok(!u.html.includes('<b>x'));
});
test('the invitation has three answers, and the button that goes back is the one that does nothing', () => {
  const u = ui(); u.kept('Nessuno'); assert.deepEqual(acts(u.html), ['fightBack', 'fightDrop', 'keptStay']); assert.ok(u.html.includes('class="modal"')); const ghosts = [...u.html.matchAll(/<button class="([^"]*)" data-a="(\w+)"/g)].filter((x) => /\bghost\b/.test(x[1])); assert.deepEqual(ghosts.map((x) => x[2]), ['keptStay'], 'walk(back) presses the first .btn.ghost of a question');
  assert.match(read('src/main.js'), /box\.querySelector\('\.btn\.ghost'\)/); let gone = 0; RingApp.doRing.call({ career: { s: {} } }, '', { closest: (q) => (q === '.modal' ? { remove: () => gone++ } : null) }).keptStay(); assert.equal(gone, 1); for (const a of acts(u.html)) assert.equal(typeof known[a], 'function');
});
test('the corner: the four, each with what it does and what it costs, or why not', () => {
  const u = ui(), no = { vita: '', fiato: 'full', grinta: 'used', adrenalina: '' }, m = { why: (id) => no[id], boosts: 2, p: { boosted: ['grinta'] } }, list = Object.keys(BOOSTS).map((id, i) => ({ id, coins: 1200 + i * 10, can: id !== 'adrenalina' })), h = u.lifts(m, list);
  assert.deepEqual([...h.matchAll(/data-a="boost" data-v="(\w+)"( disabled)?/g)].map((x) => [x[1], !!x[2]]), [['vita', false], ['fiato', true], ['grinta', true], ['adrenalina', true]]); const t = words(h); assert.ok(t.includes(T.aid.does.vita) && t.includes(T.aid.why.full) && t.includes(T.aid.why.used) && t.includes(T.aid.why.coins)); assert.match(t, /1\.200/); assert.ok(!odd.test(h)); assert.equal(typeof known.boost, 'function');
  for (const id of Object.keys(ECO.boosts.of)) for (const k of ['names', 'icons', 'does', 'long', 'got']) assert.ok(T.aid[k][id], `${k} ${id}`);
});
test('every sign has its own drawing', () => { const L = [...new Set(Object.values(T.aid.icons))].map(icon); assert.equal(new Set(L).size, 4); for (const x of L) assert.match(x, /<path d="M/); assert.ok(!L.includes(icon('nobody'))); });

const glassOf = (more = {}) => { const A = { ...RingApp, kept: { stake: 3000, spent: { coins: 0, gems: 0 } }, bout: { cine: null, match: null }, input: { raw: null, strip: 0.25 }, career: { boosts: () => Object.keys(BOOSTS).map((id) => ({ id, coins: 100, can: true })) }, hud: { said: null, aid(...x) { this.said = x; } }, sound: { play() {} }, mode: 'fight', armed: '', aidId: '', armT: 0, aidT: -9e9, ...more }; globalThis.innerHeight ??= 844; return A; };
const fight = (o = {}) => { const p = { hp: 30, max: 100, st: 90, stMax: 100, grit: 0, adren: 0 }, m = { boosts: 2, phase: 'fight', p, f: { hp: 100, max: 100 }, no: {}, why: (id) => m.no[id] || '', ...o }; return m; };
test('the mark: what helps now, never in a scene, a count or while every touch counts, and never where there is nothing to win', () => {
  const A = glassOf(), m = fight(); A.mark(m); assert.equal(A.hud.said[0], 'vita'); assert.equal(A.hud.said[1], 100); assert.equal(A.hud.said[2], false); for (const [k, v] of [['cine', { k: 'down' }]]) { A.bout[k] = v; A.mark(m); assert.equal(A.hud.said[0], ''); A.bout[k] = null; }
  A.input.raw = () => {}; A.mark(m); assert.equal(A.hud.said[0], ''); A.input.raw = null; A.mark({ ...m, phase: 'count' }); assert.equal(A.hud.said[0], ''); A.mark({ ...m, boosts: 0 }); assert.equal(A.hud.said[0], ''); const B = glassOf({ kept: null }); B.mark(m); assert.equal(B.hud.said[0], ''); assert.equal(B.hud.said[3], 0);
});
test('the mark does not change under the thumb, and is there no more when it could give nothing', () => {
  const A = glassOf(), m = fight(); A.mark(m); A.aid(); A.mark(m); assert.deepEqual(A.hud.said.slice(0, 3), ['vita', 100, true]); m.p.hp = 90; m.p.st = 5; A.aidT = -9e9; A.mark(m); assert.equal(A.hud.said[0], 'vita', 'armed: it stays'); m.no.vita = 'used'; A.mark(m); assert.equal(A.hud.said[0], 'fiato'); assert.equal(A.armed, '');
  m.p.st = 90; A.aidT = performance.now(); A.mark(m); assert.equal(A.hud.said[0], '', 'nothing helps: it goes at once');
});
test('drawn only where it is wholly inside the strip of the camera: no punch is ever lost under it', () => {
  const cls = () => ({ set: new Set(), toggle(c, on) { on ? this.set.add(c) : this.set.delete(c); } }), el = () => ({ hidden: true, classList: cls(), style: { setProperty() {} }, dataset: {}, innerHTML: '', setAttribute() {}, getBoundingClientRect: () => ({ bottom: 150 }) }), H = Object.assign(Object.create(Hud.prototype), { last: {}, aidEl: el() }); globalThis.innerWidth ??= 390;
  H.aid('vita', 120, false, 0, 211); assert.equal(H.aidEl.hidden, false); H.aid('vita', 120, false, 0, 149); assert.equal(H.aidEl.hidden, true, 'a small strip: the corner is enough'); H.aid('vita', 120, false, 0, 211); assert.equal(H.aidEl.hidden, false); assert.match(H.aidEl.innerHTML, /120/); H.aid('', undefined, false, 0, 211); assert.equal(H.aidEl.hidden, true); H.aid('', undefined, false, 0.5, 211); assert.equal(H.aidEl.hidden, false); assert.ok(H.aidEl.classList.set.has('run'));
});

test('each blow has its sound: the hook and the uppercut to the head are not a straight', () => {
  const s = (o) => thump({ power: 0.6, type: 'straight', ...o }); assert.deepEqual([s({}), s({ type: 'hook' }), s({ type: 'upper' }), s({ type: 'hook', body: true }), s({ type: 'hook', power: 0.2 }), s({ type: 'hook', special: true })], ['heavy', 'hook', 'upper', 'body', 'jab', 'crush']);
  for (const id in MOVES) { const [n, o] = moveSound(id); assert.ok(['heavy', 'hook', 'upper', 'body', 'jab'].includes(n), id); assert.ok(o.v > 0 && o.r > 0); assert.equal(n === 'jab', !!MOVES[id].blows, id); } assert.deepEqual(moveSound('risacca'), ['hook', { v: 0.6, r: 0.92 }]); assert.deepEqual(moveSound('cardine'), ['body', { v: 0.9, r: 0.8 }]);
});
test('a big night: titles, defences, legends, finals and the champions of the divisions; never a free fight, never a friend', () => {
  for (const p of STOPS.filter((x) => x.foe || x.field)) { if (['gym', 'bout'].includes(p.kind) && !DIVISIONS.some((d) => d.boss === p.id)) { if (p.kind === 'bout' && p.id !== 'it-title') assert.equal(bigFight(card(p, 0, p.lv), {}), false, p.id); continue; } const c = card(p, 0, p.lv); if (!c.foe) continue; if (['title', 'defence', 'legend'].includes(p.kind)) assert.equal(bigFight(c, c.foe), true, p.id); if (p.kind === 'cup') { assert.equal(bigFight(c, c.foe), false); const z = card(p, c.of - 1, p.lv); assert.equal(bigFight(z, z.foe), true, `${p.id}, the final`); } }
  assert.equal(bigFight(null, foe('santoro')), true); assert.equal(bigFight(null, foe('cemento')), true); assert.equal(bigFight(null, FOES[0]), false); assert.equal(bigFight({ season: 1, last: true, of: 1, step: 0 }, FOES[0]), true); assert.equal(bigFight({ season: 1, last: false, of: 1, step: 0 }, foe('santoro')), false); assert.equal(bigFight({ free: true, of: 1, step: 0 }, foe('santoro')), false); assert.equal(bigFight({ net: {}, stop: stop('mo-title') }, foe('santoro')), false);
});
test('the two go up to the ring: who they are, one after the other, and nothing against a friend', () => {
  const said = [], A = { ...RingApp, card: null, foe: foe('bullone'), me: { id: 'p_nino', name: 'Nino Ferraro' }, career: { s: { fights: 12, rec: { w: 11, l: 1, d: 0, ko: 7 } } }, ui: { calls: (...x) => said.push(x) } }; A.announce('p'); A.announce('f'); A.announce(''); assert.deepEqual(said[0], ['a', T.ring.mine, 'Nino Ferraro', '11 vittorie, 7 per KO']); assert.deepEqual(said[1], ['b', T.ring.his, `${foe('bullone').first} ${foe('bullone').last}`, foe('bullone').record]); assert.equal(said[2][0], '');
  A.career.s = { fights: 0, rec: { w: 0, l: 0, d: 0, ko: 0 } }; A.announce('p'); assert.equal(said[3][3], T.ring.first); A.career.s = { fights: 2, rec: { w: 0, l: 2, d: 0, ko: 0 } }; A.announce('p'); assert.equal(said[4][3], '', 'nobody is told that he has never won'); A.foe = foe('cemento'); A.announce('f'); assert.equal(said[5][3], T.division.bossFight(T.division.names.dilettanti[2])); A.me = { id: 'volpe', key: 'volpe', name: 'X' }; A.announce('p'); assert.equal(said[6][3], foe('volpe').record);
  A.card = { net: {} }; A.announce('p'); assert.equal(said.length, 7); const u = ui(), box = { list: [], querySelector: () => null }; u.calls('a', 'x', '<i>y', 'z'); assert.ok(u.html.includes('class="calls a"') && u.html.includes('aria-live="polite"') && !u.html.includes('<i>y')); assert.ok(box);
});

const show = (o = {}) => { const B = Object.assign(Object.create(Bout.prototype), { net: false, host: null, cine: null, crowned: [], hold: null, a: {}, arena: { lights() {} }, crown(e) { this.crowned.push(e); }, ...o }); return B; };
test('a defeat is seen on him first, then on the one who has won; a touch cuts it short; never twice after the page of the count', () => {
  let B = show(); const t = B.finale({ winner: 'f', how: 'PUNTI' }); assert.ok(t > 1.4 && t < 2.2); assert.equal(B.crowned.length, 0); assert.equal(B.a.hold, 'rest'); assert.ok(B.hurry()); B.mourn(1 / 60); assert.equal(B.crowned.length, 1); assert.equal(B.hurry(), false); B.mourn(1 / 60); assert.equal(B.crowned.length, 1);
  B = show(); assert.ok(B.finale({ winner: 'f', how: 'KO' }) > 1); assert.equal(B.a.hold, undefined, 'he is on the canvas'); for (let i = 0; i < 130; i++) B.mourn(1 / 60); assert.equal(B.crowned.length, 1);
  for (const [o, e] of [[{}, { winner: 'p', how: 'KO' }], [{}, { winner: '', how: 'PUNTI' }], [{ net: true }, { winner: 'f', how: 'KO' }], [{ host: {} }, { winner: 'f', how: 'KO' }], [{ cine: { k: 'lost' } }, { winner: 'f', how: 'KO' }]]) { B = show(o); assert.equal(B.finale(e), 0); assert.equal(B.crowned.length, 1); }
});
test('the law says what is true now: a video only by choice, with the ring standing still, after a KO', async () => {
  const { legal } = await import('../web/src/legal.js'), L = legal(), all = JSON.stringify([L.policy.parts.find((x) => x[0] === 'La pubblicità'), L.terms.parts.find((x) => x[0] === 'Pubblicità')]), doc = fs.readFileSync(new URL('../docs/PUBBLICITA.md', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  for (const t of [...all.matchAll(/[Mm]ai durante[^.]*/g)].map((x) => x[0])) assert.match(t, /mai durante la ripresa/i); assert.equal((all.match(/tappeto/g) || []).length, 2); assert.doesNotMatch(doc, /mai durante un incontro/); assert.match(doc, /tappeto/);
});
test('in the game: one guard for every door, what is set aside is written when the page goes away, and nothing of this exists in a match with a friend', () => {
  const main = read('src/main.js'); assert.match(main, /if \(!back && s\.fight && this\.career\.stake\(c, f\) > 0\)/); assert.match(main, /'pagehide', \(\) => app\.hold\(\)/); assert.match(main, /case 'lost': /); assert.match(main, /case 'boost': /); assert.match(main, /case 'ready\?': /); assert.equal((main.match(/\.mark\(m\)/g) || []).length, 1);
});
