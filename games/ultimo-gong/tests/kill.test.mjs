import './three.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const { Career } = await import('../web/src/career.js'), { FOES } = await import('../web/src/roster.js'), { STOPS, card, stop } = await import('../web/src/world.js'), { Match, playerSpec } = await import('../web/src/sim.js'), { RingApp } = await import('../web/src/app-ring.js'), { KEPT, thaw } = await import('../web/src/kept.js'), { ECO } = await import('../web/src/economy.js');
const { body } = await import('./ladder.mjs'), BODY = body(3);
const disk = (v) => { const m = { v, n: 0, read: () => m.v, write(x) { m.v = JSON.parse(JSON.stringify(x)); m.n++; }, backup() {} }; return m; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const won = STOPS.map((p) => p.id), base = { v: 3, id: 'p_nino', name: 'N', lesson: true, born: 77, gems: 25, purse: 9000, beaten: FOES.map((f) => f.id), won, rec: { w: 60, l: 3, d: 0, ko: 40 } };
/** The game opened on this disk. video: what offer() gives; id: who is fought; net: there is a network of advertisements, that may still find one later. */
function open(store, { video = null, id = 'bullone', net = false } = {}) {
  const log = [], A = { ...RingApp, log, career: new Career(store), ads: { pending: true, on: net, online: () => true, most: { reward: true } }, pause: () => log.push('pause'), hud: { rise() {}, root: {} }, input: { enable() {} }, sound: { play() {} }, ui: { clear: () => log.push('clear'), ko: (o) => log.push(['ko', o]) }, toast: (t) => log.push(['toast', t]), hub: () => log.push('hub'), toHall() {}, dropBout() { A.bout = null; }, seasonCard: () => null, async reel() { return (this.film ||= video && (() => video())); }, async screen() { const p = this.film; this.film = null; return p ? p() : null; } };
  const p = stop(id), c = p ? card(p, 0, p.lv) : null, f = c ? c.foe : FOES.find((x) => x.id === id); A.foe = f; A.id = id;
  A.begin = (back) => { const stake = A.career.stake(c, f), m = new Match({ player: playerSpec(BODY.stats, BODY.perks), foe: f, seed: 5, rounds: 3, boosts: ECO.boosts.most, rescue: true, ...(c ? { rule: c.rule, roundTime: c.time } : {}) }); A.bout = { match: m }; A.over = false; A.mode = 'fight'; A.armed = A.aidId = ''; A.armT = A.aidT = 0; A.kept = back ? { ...back, pic: null } : { v: KEPT, kind: c ? 'stop' : 'home', id, step: 0, lv: c?.lv ?? null, stake, spent: { coins: 0, gems: 0 }, pic: null }; if (back) return thaw(m, back.pic); m.start(); return true; };
  A.floor = async (go = true) => { const m = A.bout.match; for (let i = 0; i < 120 * 60 && m.phase !== 'fight'; i++) m.step(); m.p.hp = 1; for (let i = 0; i < 120 * 200 && m.phase !== 'lost' && m.phase !== 'over'; i++) { if (m.phase === 'fight') m.p.hp = Math.min(m.p.hp, 1); if (m.phase === 'break') m.corner('ice'); m.step(); m.drain(); } assert.equal(m.phase, 'lost'); if (go) await A.lost(); };
  return A;
}
const again = (store, o) => { const s = disk(JSON.parse(JSON.stringify(store.v))), A = open(s, o); assert.ok(A.career.s.fight, 'it is in the save'); assert.ok(A.begin(A.career.s.fight), 'and can be read'); return A; };
test('killed on the floor, on the page, during the video, after standing up: never a chance lost, never two', async () => {
  const d = disk(structuredClone(base)); let A = open(d, { video: () => true }); A.begin(); await A.floor(false); A.hold(); let B = again(d, { video: () => new Promise(() => {}) }); assert.equal(B.bout.match.phase, 'lost'); await B.lost(); assert.equal(B.log.at(-1)[0], 'ko'); assert.equal(B.log.at(-1)[1].gems, 10); assert.equal(B.log.at(-1)[1].left, 20);
  await B.koVideo(); assert.equal(B.mode, 'ko', 'the first instants are deaf'); await wait(420); B.koVideo(); assert.equal(B.mode, 'advert'); // the app is killed here
  let C = again(B.career.store, { video: () => true }); await C.lost(); await wait(420); await C.koVideo(); assert.equal(C.mode, 'fight'); assert.equal(C.career.s.gems, 25, 'a video costs no gems'); assert.equal(C.bout.match.rescue, false);
  C = again(C.career.store, { video: () => true }); assert.equal(C.bout.match.rescue, false, 'also after another kill'); for (let i = 0; i < 120 * 300 && C.bout.match.phase !== 'over'; i++) { if (C.bout.match.phase === 'fight') C.bout.match.p.hp = Math.min(C.bout.match.p.hp, 1); if (C.bout.match.phase === 'break') C.bout.match.corner('ice'); C.bout.match.step(); C.bout.match.drain(); assert.notEqual(C.bout.match.phase, 'lost'); } assert.equal(C.bout.match.phase, 'over');
});
test('standing up switched off from the server: no page, also with a video ready', async () => {
  ECO.off.push('rescue'); try { const A = open(disk(structuredClone(base)), { video: () => true }); A.begin(); await A.floor(); assert.equal(A.bout.match.phase, 'over'); assert.ok(!A.log.some((x) => x[0] === 'ko')); } finally { ECO.off.pop(); }
});
test('gems: paid once, with two fingers, and together with the fight', async () => {
  const d = disk(structuredClone(base)); const A = open(d); A.begin(); await A.floor(); await wait(420); const n = d.n; A.koGems(); A.koGems(); assert.equal(A.career.s.gems, 15); assert.equal(d.n, n + 1, 'one save'); assert.equal(d.v.gems, 15); assert.equal(d.v.fight.pic.m.rescue, false); assert.equal(d.v.fight.spent.gems, 10);
});
test('a video closed before the end gives the page back; «Finisce qui» is deaf at first', async () => {
  const A = open(disk(structuredClone(base)), { video: () => false }); A.begin(); await A.floor(); await wait(420); await A.koVideo(); await wait(950); assert.equal(A.mode, 'ko'); assert.equal(A.log.filter((x) => x[0] === 'ko').length, 2); assert.equal(A.bout.match.phase, 'lost'); A.koEnd(); assert.equal(A.bout.match.phase, 'lost'); await wait(420); A.koEnd(); assert.equal(A.bout.match.phase, 'over');
});
test('no network, no video, too few gems: the page comes all the same, says what is missing, and it is he who ends the fight', async () => {
  for (const gems of [0, 9]) { const d = disk({ ...structuredClone(base), gems }), A = open(d); A.begin(); await A.floor(); assert.equal(A.mode, 'ko', `${gems} gems`); assert.equal(A.bout.match.phase, 'lost'); assert.equal(A.career.s.rec.l, 3); assert.ok(d.v.fight, 'and the fight is in the save');
    const L = A.log.filter((x) => x[0] === 'ko'); assert.equal(L.length, 1); assert.deepEqual([L[0][1].video, L[0][1].gems, L[0][1].none, L[0][1].need, L[0][1].have], [false, 0, 'gems', 10, gems]); await wait(420); A.koGems(); assert.equal(A.mode, 'ko', 'nothing for whoever has not enough'); assert.equal(A.career.s.gems, gems); A.koEnd(); assert.equal(A.bout.match.phase, 'over'); assert.ok(!A.log.some((x) => x[0] === 'toast')); }
  const A = open(disk({ ...structuredClone(base), gems: 0 })); A.begin(); await A.floor(); await wait(420); A.koLater(); assert.equal(A.mode, 'menu', 'or he leaves it as it is'); assert.equal(A.career.s.fight.pic.m.phase, 'lost'); assert.equal(A.career.s.rec.l, 3);
});
test('a boost: asked of the ring first, paid once, never while he is on the floor; two quick touches of the mark spend nothing', async () => {
  const d = disk(structuredClone(base)), A = open(d); A.begin(); const m = A.bout.match; for (let i = 0; i < 1200 && m.phase !== 'fight'; i++) m.step(); assert.equal(A.lift('vita'), false, 'full'); assert.equal(A.career.s.purse, 9000); m.p.hp = m.p.max * 0.4; const c = A.career.boosts(A.kept.stake).find((x) => x.id === 'vita').coins;
  A.aidId = 'vita'; A.aid(); A.aid(); assert.equal(A.career.s.purse, 9000); await wait(360); A.aid(); assert.equal(A.career.s.purse, 9000 - c); assert.equal(d.v.purse, 9000 - c); assert.ok(d.v.fight.pic.p.boosted.includes('vita')); assert.equal(A.lift('vita'), false); assert.ok(A.lift('adrenalina')); m.p.st = 1; assert.equal(A.lift('fiato'), false, 'two at most');
  const B = again(d); assert.deepEqual(B.bout.match.p.boosted, ['vita', 'adrenalina']); assert.equal(B.lift('fiato'), false);
});
test('given up from outside: a defeat, written once, and nothing is left to take up', () => {
  const d = disk(structuredClone(base)), A = open(d); A.begin(); for (let i = 0; i < 1200 && A.bout.match.phase !== 'fight'; i++) A.bout.match.step(); A.hold(); const B = open(d), l = B.career.s.rec.l, p = B.career.s.purse; B.fightDrop(); assert.equal(B.career.s.rec.l, l + 1); assert.equal(B.career.s.fight, null); assert.equal(d.v.fight, null); assert.equal(B.career.s.purse, p); B.fightDrop(); assert.equal(B.career.s.rec.l, l + 1);
});
test('an opponent that is not in the game any more: annulled, and what was spent comes back', () => {
  const d = disk({ ...structuredClone(base), fight: { v: KEPT, kind: 'home', id: 'mai-esistito', step: 0, lv: null, stake: 300, spent: { coins: 40, gems: 10 }, pic: null } }), A = open(d); const l = A.career.s.rec.l; A.fightDrop(); assert.equal(A.career.s.rec.l, l); assert.equal(A.career.s.purse, 9040); assert.equal(A.career.s.gems, 35); assert.equal(d.v.fight, null);
});
test('every stop with a fight, first step and last: killed in the ring and given up, it does not break', () => {
  for (const p of STOPS) { if (['gym', 'bout'].includes(p.kind) || p.id === 'it-title') continue; const c = card(p, 0, p.lv); if (!c?.foe) continue; for (const step of [0, Math.max(0, (c.of || 1) - 1)]) { const d = disk({ ...structuredClone(base), ...(step ? { cup: { id: p.id, step, hp: 0.6 } } : {}), fight: { v: KEPT, kind: 'stop', id: p.id, step, lv: p.lv, stake: 500, spent: { coins: 0, gems: 0 }, pic: null } }), A = open(d); assert.ok(A.keptFoe(), p.id); const l = A.career.s.rec.l; A.fightDrop(); assert.equal(A.career.s.rec.l, l + 1, p.id); assert.equal(d.v.fight, null); } }
});

// ---- what was found by the review: a chance goes away only with a tap of his --------------------------------------------
const poor = (n = 3) => ({ ...structuredClone(base), gems: n }), page = (A) => A.log.filter((x) => x[0] === 'ko').at(-1)?.[1], pages = (A) => A.log.filter((x) => x[0] === 'ko').length, still = (A, d, what) => { assert.equal(A.mode, 'ko', what); assert.equal(A.bout.match.phase, 'lost', what); assert.equal(A.career.s.rec.l, 3, what); assert.ok(A.career.s.fight && d.v.fight, what); };
/** Taken up as the game does it: taken(), with the ring behind it left out. */
const taken = (store, o) => { const A = again(store, o); A.bout.again = () => {}; A.hud.still = () => {}; A.sound.muffle = () => {}; A.taken(); return A; };
test('few gems, killed during the video and opened again with nothing to be had: the page is there all the same, and nothing is lost by itself', async () => {
  const d = disk(poor()), A = open(d, { video: () => new Promise(() => {}), net: true }); A.begin(); await A.floor(); assert.equal(page(A).video, true); await wait(420); A.koVideo(); assert.equal(A.mode, 'advert'); // killed here
  const B = taken(d, { net: true }); await wait(1000); still(B, B.career.store, 'with a network that has none now'); assert.deepEqual([page(B).video, page(B).gems, page(B).none], [false, 0, 'seek']); await wait(1200); still(B, B.career.store, 'also after a while');
  B.film = () => true; await wait(2000); assert.equal(page(B).video, true, 'one has come: its button is there'); B.koVideo(); assert.equal(B.mode, 'ko', 'deaf again: the page has moved under his thumb'); await wait(420); await B.koVideo(); assert.equal(B.mode, 'fight'); assert.equal(B.career.s.gems, 3); assert.equal(B.bout.match.p.rose, true);
  const C = taken(d, {}); await wait(1000); still(C, C.career.store, 'with no network at all'); assert.equal(page(C).none, 'gems'); assert.deepEqual([page(C).need, page(C).have], [10, 3]); await wait(420); C.koEnd(); assert.equal(C.bout.match.phase, 'over', 'only when he says so');
});
test('a network that is slow, on the first fall: the page waits for it instead of ending the fight', async () => {
  const d = disk(poor()), A = open(d, { net: true }); A.reel = async function () { await wait(1500); return (this.film ||= () => true); }; A.begin(); await A.floor(); still(A, d, 'before it answers'); assert.deepEqual([page(A).video, page(A).none], [false, 'seek']); await wait(800); assert.equal(page(A).video, true); await wait(420); await A.koVideo(); assert.equal(A.mode, 'fight');
});
test('a video that does not start, and no gems: the page stays, and he may try again or end it himself', async () => {
  const d = disk(poor()), A = open(d, { video: () => null, net: true }); A.begin(); await A.floor(); await wait(420); A.reel = async () => null; await A.koVideo(); await wait(1000); still(A, d, 'after the video that was not there'); assert.equal(page(A).none, 'seek'); assert.equal(pages(A), 2); await wait(1500); still(A, d, 'and later'); await wait(420); A.koEnd(); assert.equal(A.bout.match.phase, 'over');
});
test('with no way to stand up he may leave: the fight waits as it was, and the page with it', async () => {
  const d = disk(poor()), A = open(d, { video: () => new Promise(() => {}), net: true }); A.begin(); await A.floor(); const B = taken(d, {}); await wait(1000); B.koLater(); assert.equal(B.mode, 'ko', 'the first instants are deaf for this one too'); await wait(420); B.koLater(); assert.equal(B.mode, 'menu'); assert.equal(B.bout, null); assert.equal(B.log.at(-1), 'hub'); assert.equal(B.career.s.rec.l, 3); assert.equal(B.career.s.fight.pic.m.phase, 'lost'); assert.equal(B.hold(), false);
  B.career.s.gems = 12; B.career.save(); const C = taken(B.career.store, {}); await wait(1000); assert.equal(page(C).gems, 10); await wait(420); C.koGems(); assert.equal(C.mode, 'fight'); assert.equal(C.career.s.gems, 2);
});
test('standing up switched off while a fight waits on the page: it says so, and it is he who ends it', async () => {
  const d = disk(poor()), A = open(d, { video: () => new Promise(() => {}), net: true }); A.begin(); await A.floor(); ECO.off.push('rescue'); try { const B = taken(d, { video: () => true, net: true }); await wait(1000); still(B, B.career.store, 'nothing by itself'); assert.deepEqual([page(B).video, page(B).none], [false, 'off']); } finally { ECO.off.pop(); }
});
test('whoever goes on hammering the glass spends nothing: the page is deaf until the hands have been still, for two seconds at most', async () => {
  const d = disk({ ...structuredClone(base), gems: 44 }), A = open(d); A.begin(); await A.floor(); const t = performance.now(); let n = 0; while (performance.now() - t < 1500) { A.koTouch(); A.koGems(); A.koEnd(); n++; await wait(140); } assert.ok(n > 6); assert.equal(A.career.s.gems, 44); still(A, d, 'hammered'); await wait(430); assert.equal(A.koReady(), true); A.koTouch(); A.koGems(); assert.equal(A.career.s.gems, 34); assert.equal(A.mode, 'fight');
  const B = open(disk({ ...structuredClone(base), gems: 44 })); B.begin(); await B.floor(); const u = performance.now(); while (performance.now() - u < 2600 && B.mode === 'ko') { B.koTouch(); B.koGems(); await wait(120); } assert.equal(B.mode, 'fight', 'it does not stay deaf for ever'); assert.ok(performance.now() - u > 1900);
});
test('the question is answered once: «Rinuncia» just after «Riprendi» does nothing, nor does the second of two quick taps that opened it', () => {
  const d = disk(structuredClone(base)), A = open(d); A.begin(); for (let i = 0; i < 1200 && A.bout.match.phase !== 'fight'; i++) A.bout.match.step(); A.hold(); const B = open(d); let gone = 0; const el = { closest: () => ({ remove: () => gone++ }) };
  B.mode = 'loading'; B.doRing('', el).fightDrop(); B.doRing('', el).keptStay(); assert.equal(B.career.s.rec.l, 3); assert.ok(B.career.s.fight); assert.equal(gone, 0);
  B.mode = 'menu'; B.keptT = performance.now(); B.doRing('', el).fightDrop(); assert.equal(B.career.s.rec.l, 3, 'the tap that opened it, twice'); B.doRing('', el).keptStay(); assert.equal(gone, 1); B.keptT -= 500; B.doRing('', el).fightDrop(); assert.equal(B.career.s.rec.l, 4);
});
test('a video that ends while the game is out of sight: the prize is his, and he comes back to the pause; not if he is back at once', async () => {
  for (const [away, paused] of [[1700, 1], [200, 0]]) { const D = { hidden: false, L: new Set(), addEventListener: (_, f) => D.L.add(f), removeEventListener: (_, f) => D.L.delete(f), getElementById: () => null }; globalThis.document = D; try {
    const d = disk(poor()), A = open(d, { video: () => { D.hidden = true; return true; }, net: true }); A.begin(); await A.floor(); await wait(420); await A.koVideo(); assert.equal(A.mode, 'fight'); assert.equal(d.v.fight.pic.m.rescue, false, 'written at once'); /* (that it stays silent: joined.test.mjs) */ assert.ok(!A.log.includes('pause')); await wait(away); D.hidden = false; for (const f of [...D.L]) f(); assert.equal(A.log.filter((x) => x === 'pause').length, paused, `away ${away}`); assert.equal(D.L.size, 0);
  } finally { delete globalThis.document; } }
});
