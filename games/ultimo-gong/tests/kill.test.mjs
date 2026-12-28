import './three.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const { Career } = await import('../web/src/career.js'), { FOES } = await import('../web/src/roster.js'), { STOPS, card, stop } = await import('../web/src/world.js'), { Match, playerSpec } = await import('../web/src/sim.js'), { RingApp } = await import('../web/src/app-ring.js'), { KEPT, thaw } = await import('../web/src/kept.js'), { ECO } = await import('../web/src/economy.js');
const { body } = await import('./ladder.mjs'), BODY = body(3);
const disk = (v) => { const m = { v, n: 0, read: () => m.v, write(x) { m.v = JSON.parse(JSON.stringify(x)); m.n++; }, backup() {} }; return m; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const won = STOPS.map((p) => p.id), base = { v: 3, id: 'p_nino', name: 'N', lesson: true, born: 77, gems: 25, purse: 9000, beaten: FOES.map((f) => f.id), won, rec: { w: 60, l: 3, d: 0, ko: 40 } };
/** The game opened on this disk. video: what offer() gives; id: who is fought. */
function open(store, { video = null, id = 'bullone' } = {}) {
  const log = [], A = { ...RingApp, log, career: new Career(store), ads: { pending: true }, hud: { rise() {}, root: {} }, input: { enable() {} }, sound: { play() {} }, ui: { clear: () => log.push('clear'), ko: (o) => log.push(['ko', o]) }, toast: (t) => log.push(['toast', t]), hub: () => log.push('hub'), toHall() {}, dropBout() { A.bout = null; }, seasonCard: () => null, async reel() { return (this.film ||= video && (() => video())); }, async screen() { const p = this.film; this.film = null; return p ? p() : null; } };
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
test('a video closed before the end gives the page back; nothing to be had: it ends at once; «Finisce qui» is deaf at first', async () => {
  let A = open(disk(structuredClone(base)), { video: () => false }); A.begin(); await A.floor(); await wait(420); await A.koVideo(); await wait(950); assert.equal(A.mode, 'ko'); assert.equal(A.log.filter((x) => x[0] === 'ko').length, 2); assert.equal(A.bout.match.phase, 'lost'); A.koEnd(); assert.equal(A.bout.match.phase, 'lost'); await wait(420); A.koEnd(); assert.equal(A.bout.match.phase, 'over');
  A = open(disk({ ...structuredClone(base), gems: 9 })); A.begin(); await A.floor(); assert.equal(A.bout.match.phase, 'over'); assert.ok(!A.log.some((x) => x[0] === 'ko'));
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
