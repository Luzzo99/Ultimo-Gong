// Special counters and finishing moves: when they are possible, what they cost, what they do, and everything that can go wrong with them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DT, Match, playerSpec } from '../web/src/sim.js';
import { foe, FOES } from '../web/src/roster.js';
import { arrange, blow, COST, costOf, DUEL, FINISH, FINISHERS, finishersOf, LEARNED, MOVES, movesOf, NEXT, RUN, SHOTS, slotOf, SLOTS, techniques } from '../web/src/specials.js';
import { own, sane, worth } from '../web/src/combos.js';
import { Career, repair } from '../web/src/career.js';
import './three.mjs';
import { T } from '../web/src/text.js';
import { stop, STOPS } from '../web/src/world.js';
import { mirrorEvent } from '../web/src/net.js';
const { STRIKE } = await import('../web/src/poses.js');

const ALL = Object.keys(MOVES), COUNTERS = ALL.filter((x) => !MOVES[x].blows), SERIES = ALL.filter((x) => MOVES[x].blows), quiet = (o = {}) => ({ ...structuredClone(foe('bullone')), gap: [1e6, 1e6], guard: { hi: 0.3, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 }, ...o });
const mine = (o = {}) => ({ ...playerSpec({ power: 3, speed: 3, wind: 3, chin: 3 }), moves: ALL, finish: 'gong', ...o });
/** A ring with a man who waits, and grit enough. */
function ring({ spec = {}, foe: f = {}, grit = 60, ...o } = {}) { const m = new Match({ player: mine(spec), foe: quiet(f), seed: 4, size: { p: 1, f: 1 }, assist: false, ...o }); m.start(); m.stand(1.4); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.p.grit = grit; m.drain(); return m; }
const run = (m, s, f) => { const out = []; for (let i = 0; i < s / DT; i++) { if (f) f(m); m.step(); out.push(...m.drain()); } return out; };
const DEFEND = { side: (m) => m.evade(1), back: (m) => m.back(), parry: (m) => m.guard(true), pivot: (m) => m.pivot(1) };
/** He throws, the player answers with the defence that opens the way to `id`, the only move he knows, and as soon as there is an opening with `then`. */
function counter(id, then = (m) => m.special(), o = {}) {
  const m = ring({ ...o, spec: { moves: [id], ...o.spec } }), way = slotOf(id); m.throwPunch(m.f, 'straight', 'R', { tell: 0.9 }); while (m.f.act.hit - m.f.act.t > (way === 'parry' ? 0.08 : 0.2)) m.step(); m.drain(); DEFEND[way](m); let done = false, stun = 0; const hp = m.f.hp;
  const ev = run(m, 1.3, () => { stun = Math.max(stun, m.f.stun); if (!done && m.p.counter > 0) { m.guard(false); done = true; then(m); } }); return { m, ev, done, stun, lost: hp - m.f.hp, hit: ev.find((e) => e.ev === 'hit' && e.who === 'f'), punch: ev.find((e) => e.ev === 'punch' && e.who === 'p') };
}
/** A beaten man, dazed, close. */
const beaten = (o = {}, hp = 0.3, stun = 1.6) => { const m = ring(o); m.f.hp = m.f.max * hp; m.f.stun = stun; return m; };

test('each defence has its own special counter, and the gesture is always the same', () => {
  for (const id of COUNTERS) for (const south of [false, true]) {
    const r = counter(id, undefined, { playerSouth: south }); assert.ok(r.done, id); assert.equal(r.punch?.move, id); assert.equal(r.punch.type, MOVES[id].type); assert.equal(r.hit?.move, id, `${id} lands`); assert.equal(r.hit.tag, 'counter'); assert.equal(r.m.p.stat.tech, 1);
    const side = MOVES[id].hand === 'lead' ? r.m.p.lead : MOVES[id].hand === 'loaded' ? 'R' : r.m.p.lead === 'L' ? 'R' : 'L'; assert.equal(r.punch.side, side, `${id}, south ${south}`);
  }
});
test('it costs grit and breath, and brings none back', () => {
  for (const id of COUNTERS) { const r = counter(id), plain = counter(id, (m) => m.punch('straight', 'R')); assert.ok(r.m.p.grit < 60 - costOf(id) + 12, `${id}: ${r.m.p.grit}`); assert.ok(plain.m.p.grit > 60, 'a plain counter earns'); }
  const m = ring(), was = m.p.st; m.p.counter = 1; m.p.after = 'side'; m.p.loaded = 'R'; m.special(); m.step(); assert.ok(was - m.p.st > MOVES.risacca.st * 0.5, `${was} → ${m.p.st}`);
});
test('what each one does besides the damage', () => {
  const plain = (id) => counter(id, (m) => m.punch(MOVES[id].type, id === 'cardine' ? 'L' : 'R'));
  { const a = counter('risacca'), b = plain('risacca'); assert.ok(a.lost > b.lost * 1.05); assert.ok(a.stun > b.stun + 0.4, `it dazes for longer: ${a.stun} against ${b.stun}`); }
  { const far = (r) => Math.max(0, r.m.gap), a = counter('stoccata'), b = plain('stoccata'); assert.ok(far(a) > far(b) + 0.1, `${far(a)} against ${far(b)}`); }
  { const a = counter('mannaia'), b = plain('mannaia'); assert.ok(a.m.f.guard < b.m.f.guard - 25, 'the guard pays'); const live = ring(); live.p.counter = 1; live.p.after = 'parry'; live.p.loaded = 'R'; live.special(); run(live, 0.45); assert.ok(live.f.open > 0.7, `open for ${live.f.open}`); }
  { const a = counter('cardine'), b = plain('cardine'); assert.ok(a.m.f.st < b.m.f.st - 8, `breath ${a.m.f.st} against ${b.m.f.st}`); }
});
test('without grit, without an opening or without having learned it, nothing happens but a word', () => {
  { const r = counter('risacca', undefined, { grit: COST - 25 }); assert.ok(!r.punch); assert.equal(r.ev.find((e) => e.ev === 'nospecial')?.why, 'grit'); }
  { const m = ring(); m.special(); const ev = run(m, 0.6); assert.ok(!m.p.act && m.p.grit === 60); assert.equal(ev.filter((e) => e.ev === 'nospecial').length, 1); assert.equal(ev.find((e) => e.ev === 'nospecial').why, 'when'); }
  { const why = (grit, ...moves) => { const r = counter('portone', (m) => { m.p.grit = grit; m.special(); }, { spec: { moves } }); return r.punch?.move || r.ev.find((e) => e.ev === 'nospecial')?.why; }; // he did defend: what he has not got is what the masters' costs
    assert.equal(why(costOf('portone') - 3, 'risacca', 'portone'), 'grit'); assert.equal(why(costOf('portone') + 1, 'risacca', 'portone'), 'portone'); assert.equal(why(costOf('portone') - 3, 'cardine', 'portone'), 'cardine'); assert.equal(why(costOf('portone') + 1, 'risacca'), 'when', 'and none for this moment is something else'); }
  { const r = counter('stoccata', undefined, { spec: { moves: ['risacca'] } }); assert.ok(!r.punch, 'not learned yet'); assert.ok(r.m.p.grit >= 60, 'and nothing has been paid'); }
  { const m = new Match({ player: playerSpec({ power: 3, speed: 3, wind: 3, chin: 3 }), foe: quiet(), seed: 1, size: { p: 1, f: 1 } }); m.start(); run(m, 2); m.p.grit = 60; m.special(); assert.deepEqual(run(m, 0.5).filter((e) => /special|finisher/.test(e.ev)), [], 'whoever has no techniques never hears of them'); }
});
test('the gesture may come a moment before the opening: during the dodge it waits', () => {
  const m = ring(); m.throwPunch(m.f, 'straight', 'R', { tell: 0.9 }); while (m.f.act.hit - m.f.act.t > 0.2) m.step(); m.drain(); m.evade(1); run(m, 0.06); assert.equal(m.p.counter, 0); assert.ok(m.ripe(), 'the dodge is on: somebody listens'); m.special(); const ev = run(m, 0.6); assert.equal(ev.find((e) => e.ev === 'punch' && e.who === 'p')?.move, 'risacca');
});
test('they can miss like any other punch', () => {
  const m = ring(); m.p.counter = 1; m.p.after = 'side'; m.p.loaded = 'R'; m.special(); m.step(); m.f.x += (m.f.x - m.p.x) * 3; m.f.z += (m.f.z - m.p.z) * 3; const ev = run(m, 0.6); assert.ok(ev.some((e) => e.ev === 'whiff' && e.who === 'p')); assert.ok(!ev.some((e) => e.ev === 'hit')); assert.ok(m.p.grit < 30, 'and it has been paid all the same');
});
test('with the grit full the same gesture is the signature punch, as always', () => { const m = ring({ grit: 100 }); m.special(); const ev = run(m, 0.1); assert.ok(ev.some((e) => e.ev === 'special')); assert.ok(!m.p.act.beats && m.p.act.k === 'special'); });
test('the signature punch does not begin from the other side of the ring: the grit stays, and he is told that he is too far; whoever comes near in time has it', () => {
  for (const at of [2.8, 3.6, 4.4]) { const m = ring({ grit: 100 }); m.stand(at); const hp = m.f.hp; assert.deepEqual([m.what(), m.offers(), m.ripe()], [null, null, true], 'nothing to offer, but the gesture is still that one, and not a blow to the body'); m.special(); const ev = run(m, 1.5); assert.deepEqual(ev.filter((e) => ['special', 'nospecial'].includes(e.ev)).map((e) => [e.ev, e.why]), [['nospecial', 'far']], `from ${at} m`); assert.deepEqual([m.p.grit, m.f.hp, m.p.act], [100, hp, null]); }
  { const m = ring({ grit: 100 }); m.stand(1.2); m.special(); m.p.stun = 1; assert.deepEqual(run(m, 1.5).filter((e) => ['special', 'nospecial'].includes(e.ev)).map((e) => [e.ev, e.why]), [['nospecial', 'when']], 'near, and stunned until it was too late: not from too far away'); }
  const m = ring({ grit: 100 }); m.stand(2.5); m.special(); assert.ok(run(m, 0.1).some((e) => e.ev === 'special'), 'a step and he is there'); const n = ring({ grit: 100 }); n.stand(2.8); n.move(0, 1); n.special(); assert.ok(run(n, 0.4).some((e) => e.ev === 'special'), 'on his way in, the order waits');
});
test('where only the body counts, only the one to the body is offered, and no finishing move', () => {
  const o = { rule: { k: 'body' } }, m = beaten(o); if (m.rule !== 'body') m.rule = 'body'; assert.equal(m.chance(), ''); m.p.counter = 1; m.p.after = 'side'; assert.equal(m.what(), null); m.p.after = 'pivot'; assert.equal(m.what().id, 'cardine');
});

test('the finishing move needs a beaten man, dazed and close, and grit', () => {
  assert.equal(beaten().chance(), 'gong'); assert.equal(beaten({}, FINISH.hp + 0.05).chance(), '', 'too much health'); assert.equal(beaten({}, 0.3, FINISH.stun - 0.1).chance(), '', 'he is coming round'); assert.equal(beaten({ grit: FINISH.cost - 1 }).chance(), '', 'no grit');
  { const m = beaten(); m.stand(2.3); assert.equal(m.chance(), '', 'too far'); } { const m = beaten(); m.p.stun = 0.5; assert.equal(m.chance(), '', 'dazed himself'); } { const m = beaten({ spec: { finish: '' } }); assert.equal(m.chance(), '', 'he does not have one'); }
});
test('it never starts by itself: without the gesture the fight goes on', () => { const m = beaten(), ev = run(m, 2.5); assert.ok(!ev.some((e) => ['finisher', 'sealed', 'knockdown'].includes(e.ev))); assert.equal(m.phase, 'fight'); assert.equal(m.p.act, null); });
test('it ends on the canvas, blow by blow, and nobody can stop it once it is sealed', () => {
  for (const [id, F] of Object.entries(FINISHERS)) for (const south of [false, true]) {
    const m = beaten({ spec: { finish: id }, playerSouth: south }); m.special(); const ev = run(m, F.end + 0.2), hits = ev.filter((e) => e.ev === 'hit' && e.who === 'f'), n = F.beats.length;
    assert.equal(ev.find((e) => e.ev === 'finisher')?.move, id); assert.equal(ev.filter((e) => e.ev === 'sealed').length, 1); assert.deepEqual(hits.map((e) => [e.type, e.beat, e.special]), F.beats.map((q, i) => [q.type, i + 1, i === n - 1]));
    assert.deepEqual(hits.map((e) => e.side), F.beats.map((q) => (q.hand === 'lead') === south ? 'R' : 'L')); assert.ok(ev.some((e) => e.ev === 'knockdown' && e.who === 'f')); assert.equal(m.phase, 'count'); assert.ok(Math.abs(m.p.grit - (60 - FINISH.cost)) < 1); assert.equal(m.f.hp, 0);
  }
});
test('it can be refused: a dodge, or the guard, in the first half second; most of the grit comes back', () => {
  for (const [name, f] of [['dodge', (m) => m.evade(1)], ['back', (m) => m.back()], ['guard', (m) => m.guard(true)]]) {
    const m = beaten(); m.special(); run(m, 0.2); assert.ok(m.p.act?.beats); f(m); const ev = run(m, 0.3); assert.equal(ev.find((e) => e.ev === 'fizzle')?.why, 'refused', name); assert.equal(m.phase, 'fight'); assert.ok(!m.p.act?.beats); assert.ok(Math.abs(m.p.grit - (60 - FINISH.cost + FINISH.cost * FINISH.back[0])) < 1.5, `${name}: ${m.p.grit}`); if (name !== 'guard') assert.ok(ev.some((e) => e.ev === 'dodge' && e.who === 'p')); else assert.ok(m.p.guardOn);
    run(m, 1.5); assert.equal(m.phase, 'fight', 'and nothing else happens');
  }
  { const m = beaten(); m.special(); run(m, FINISH.seal + 0.1); assert.ok(m.p.act.sure); m.evade(1); m.guard(true); const ev = run(m, 2.5); assert.ok(!ev.some((e) => e.ev === 'fizzle')); assert.ok(ev.some((e) => e.ev === 'knockdown'), 'too late to think again'); }
});
test('it fails if he comes round, if he is out of reach, or if the bell rings, and some of the grit comes back', () => {
  for (const [why, f] of [['up', (m) => { m.f.stun = 0.03; }], ['far', (m) => { m.f.x += (m.f.x - m.p.x) * 1.4; m.f.z += (m.f.z - m.p.z) * 1.4; }], ['bell', (m) => { m.time = 0.02; }]]) {
    const m = beaten(); m.special(); run(m, FINISH.seal - 0.06); f(m); const ev = run(m, 0.4); assert.equal(ev.find((e) => e.ev === 'fizzle')?.why, why); assert.ok(!ev.some((e) => e.ev === 'sealed')); assert.ok(m.p.grit > 60 - FINISH.cost + 15); assert.notEqual(m.phase, 'count');
  }
  const m = beaten(); m.special(); run(m, 0.8); m.time = 0.02; const ev = run(m, 2.2); assert.ok(ev.some((e) => e.ev === 'knockdown') && !ev.some((e) => e.ev === 'bell'), 'once it is sealed the bell waits');
});
test('nothing touches either of them while it is under way, and the one who gets it cannot move away', () => {
  const m = beaten(); m.special(); run(m, 0.6); const hp = m.p.hp, d = Math.hypot(m.f.x, m.f.z); m.f.go = { r: 1, f: -1 }; m.ai.wait = 0; run(m, 0.5); assert.equal(m.p.hp, hp); assert.ok(m.f.act === null || m.f.act.k !== 'punch'); assert.ok(Math.hypot(m.f.x, m.f.z) - d < 0.25);
});
test('a touch when the ring closes makes it harder for him to get up', () => {
  const ups = (tap) => { let n = 0; for (let s = 1; s <= 60; s++) { const m = new Match({ player: mine(), foe: { ...quiet(), heart: 0.95 }, seed: s, size: { p: 1, f: 1 }, assist: false }); m.start(); m.stand(1.4); m.walkIn = 0; m.ai.wait = 1e6; m.p.grit = 60; m.f.hp = m.f.max * 0.2; m.f.stun = 1.6; m.special(); run(m, FINISHERS.gong.end, () => { const a = m.p.act; if (tap && a?.beats && !a.tapped && a.t >= a.sweet) m.tap('R'); }); if (m.count && m.count.at < 90) n++; } return n; };
  const a = ups(true), b = ups(false); assert.ok(a < b - 3, `${a} of 60 get up after a perfect one, ${b} after one left to itself`); assert.ok(b < 60);
  const m = beaten(); m.special(); run(m, 0.6); m.tap('R'); assert.ok(!m.p.act.tapped, 'too early is not a try: the ring is not there yet');
});
test('against real opponents a finishing move is an ending that has been earned, not a way round the fight', () => {
  // Somebody who does nothing but wait for the moment never gets one: only blows that land open the way.
  const m = new Match({ player: mine(), foe: structuredClone(foe('bullone')), seed: 3, size: { p: 1, f: 1 } }); m.start(); let seen = 0; for (let i = 0; i < 40 / DT && m.phase === 'fight'; i++) { if (m.chance()) seen++; m.special(); m.step(); m.drain(); } assert.equal(seen, 0);
});

test('what the career teaches, and to whom', () => {
  assert.deepEqual(movesOf({ beaten: [], won: [] }), ['risacca']); assert.deepEqual(finishersOf({ beaten: [], won: [] }), ['gong']);
  const all = { beaten: FOES.map((f) => f.id), won: STOPS.map((p) => p.id) }; assert.deepEqual(movesOf(all), ALL); assert.deepEqual(movesOf({ ...all, won: ['eu-title'] }), [...DUEL, 'forbice', 'chiavistello', 'banderuola'], 'at home: one more answer to each of three defences'); assert.deepEqual(finishersOf(all), LEARNED); assert.equal(techniques({ ...all, finish: 'sipario' }).finish, 'sipario'); assert.equal(techniques({ beaten: [], won: [], finish: 'sipario' }).finish, 'gong');
  for (const x of [...Object.values(MOVES), ...LEARNED.map((k) => FINISHERS[k])]) assert.ok(!x.from || FOES.some((f) => f.id === x.from) || stop(x.from), x.from);
  // the two of the online shop are not the career's: nothing won there gives them, and a save that names one is put right
  const sold = Object.keys(FINISHERS).filter((k) => !LEARNED.includes(k)); assert.deepEqual(sold, ['carillon', 'saracinesca']); for (const k of sold) { assert.equal(FINISHERS[k].from, 'shop'); assert.equal(repair({ v: 2, id: 'p_nino', name: 'Nino', beaten: all.beaten, won: all.won, finish: k }).finish, ''); assert.equal(techniques({ ...all, finish: k }).finish, 'gong'); }
});
test('the save: an old one is as good as before, a wrong choice is put right, and a win says what has been learned', () => {
  const store = () => { let v = null; return { read: () => v, write: (s) => { v = structuredClone(s); } }; }, win = { winner: 'p', how: 'KO', tally: null, round: 1, time: 20 };
  const c = new Career(store()); c.begin({ id: 'p_nino', name: 'Nino', south: false }); assert.deepEqual(c.player().spec.moves, ['risacca']); assert.equal(c.player().spec.finish, 'gong'); assert.equal(c.finisher('sipario'), false);
  const out = c.settle(foe('bullone'), win); assert.deepEqual(out.learned, { moves: ['stoccata'], finishers: [] }); assert.deepEqual(c.player().spec.moves, ['risacca', 'stoccata']); assert.deepEqual(c.settle(foe('bullone'), win).learned.moves, []);
  const old = { v: 2, id: 'p_nino', name: 'Nino', beaten: FOES.map((f) => f.id), won: [] }; assert.equal(repair({ ...old, finish: 'sipario' }).finish, 'sipario'); for (const bad of ['mareggiata', 'x', 3, null, undefined, {}]) assert.equal(repair({ ...old, finish: bad }).finish, '');
  const d = new Career({ read: () => old, write() {} }); assert.equal(d.finisher('sipario'), true); assert.equal(d.player().spec.finish, 'sipario'); assert.deepEqual(d.player().spec.moves, ALL.filter((id) => !MOVES[id].from || FOES.some((f) => f.id === MOVES[id].from)));
});
test('every technique has its words, its poses and its place for the camera', () => {
  for (const id of ALL) for (const k of ['name', 'when', 'what', 'did']) assert.ok(T.moves[id][k], `${id}.${k}`);
  for (const id of SERIES) for (const [i, q] of MOVES[id].blows.entries()) { const S = STRIKE[q.pose]; assert.ok(S && S.loadP && S.hitP, q.pose); assert.equal(q.pose.at(-1), q.hand === 'lead' ? 'L' : 'R'); assert.equal(blow(id, i).more, MOVES[id].blows.length - 1 - i); }
  for (const id of COUNTERS) { const hands = MOVES[id].hand === 'loaded' ? 'LR' : MOVES[id].hand === 'lead' ? 'L' : 'R'; for (const h of hands) { const S = STRIKE[id + h]; assert.ok(S && S.loadP && S.hitP, id + h); assert.notDeepEqual(S.hit, STRIKE[MOVES[id].type + h].hit); } }
  for (const [id, F] of Object.entries(FINISHERS)) { assert.ok(T.finishers[id].name && T.finishers[id].what); assert.equal(SHOTS[id].length, F.beats.length); let t = FINISH.seal; for (const q of F.beats) { assert.ok(STRIKE[q.pose]?.hitP, q.pose); assert.ok(q.t > t + 0.15, `${id}: ${q.t} after ${t}`); t = q.t; } assert.ok(F.end > t + 0.4); }
  for (const w of ['refused', 'up', 'far', 'bell']) assert.ok(T.fizzle[w]); for (const w of ['grit', 'when', 'far', 'finish']) assert.ok(T.nospecial[w]);
});
test('for the other phone the same event has the other name', () => { for (const ev of ['finisher', 'sealed', 'fizzle', 'nospecial']) assert.equal(mirrorEvent({ ev, who: 'p' }).who, 'f'); });

// ---- the series, and the combinations that open the way to them ------------------------------------------------------------
/** Throws these punches one after the other as fast as they are taken, then does `then` at the first moment something is offered. */
function chained(seq, then = (m) => m.special(), o = {}) {
  const m = ring({ grit: 36, foe: { guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }, ...o }), south = m.p.south, flip = (s) => (south ? (s === 'L' ? 'R' : 'L') : s); let i = 0, at = 0, did = null; const hp = m.f.hp, ev = [];
  for (let t = 0; t < 5; t += DT) { if (i < seq.length && !m.p.act && !m.p.io.queue.length) { const [ty, s] = seq[i++].split(' '); m.punch(ty, flip(s)); } if (o.each) o.each(m, t); if (!did && i === seq.length) { const w = m.offers(); if (w) { did = w; at = t; then(m); } } m.step(); ev.push(...m.drain().map((e) => ({ ...e, t }))); }
  return { m, ev, did, at, lost: hp - m.f.hp };
}
const L3 = ['straight L', 'straight R', 'hook L'], B3 = ['body L', 'body R', 'upper L'];
test('after a combination of three punches or more a series can follow, the one that goes with its last blow', () => {
  for (const south of [false, true]) for (const [seq, id] of [[L3, 'grandine'], [B3, 'argano']]) {
    const r = chained(seq, undefined, { playerSouth: south }), n = MOVES[id].blows.length; assert.deepEqual(r.did, { k: 'move', id }, `${seq}, south ${south}`);
    const mine = r.ev.filter((e) => e.t > r.at && e.ev === 'punch' && e.who === 'p'), hits = r.ev.filter((e) => e.t > r.at && e.ev === 'hit' && e.who === 'f'); assert.equal(mine.length, n); assert.deepEqual(mine.map((e) => e.type), MOVES[id].blows.map((q) => q.type)); assert.equal(hits.length, n, `${id}: all of them land on a man who stands there`);
    assert.deepEqual(hits.map((e) => e.move), [...Array(n - 1).fill(undefined), id], 'only the last one is the big one'); assert.ok(hits.slice(1).every((e, i) => e.t - hits[i].t > 0.15 && e.t - hits[i].t < 0.35)); assert.equal(r.m.p.stat.tech, 1); assert.ok(r.m.p.grit < 36 + 40 - COST + 25);
  }
  assert.equal(chained(['straight L', 'straight R']).did, null, 'two are not enough'); assert.equal(chained(L3, undefined, { spec: { moves: ['risacca'] } }).did, null, 'who has not learned one is offered none'); assert.equal(chained(L3, undefined, { spec: { moves: ['argano'] } }).did.id, 'argano', 'who knows only one has that one');
});
test('the offer lasts a moment, and one more punch, a blow taken or the bell takes it away', () => {
  const r = chained(L3, () => {}); assert.ok(r.did); assert.equal(r.m.offers(), null); assert.equal(r.m.p.run, 0);
  const m = ring({ grit: 36 }); m.p.run = RUN.t; m.p.runEnd = 'hook'; assert.equal(m.offers().id, 'grandine'); assert.ok(m.left(m.offers()) === 1); m.p.grit = COST - 1; assert.equal(m.offers(), null); m.p.grit = 36; m.p.stun = 0.4; assert.equal(m.offers(), null, 'dazed'); m.p.stun = 0; m.f.x += 6 * (m.f.x > m.p.x ? 1 : -1); m.f.z += 6 * (m.f.z > m.p.z ? 1 : -1); assert.equal(m.offers(), null, 'too far');
});
test('a series stops when a blow finds nothing, when it is parried and when the player goes away', () => {
  const slip = chained(L3, (m) => m.special(), { each: (m) => { const a = m.p.act; if (a && a.move && a.i === 1 && !a.done) { m.f.x += (m.f.x - m.p.x) * 0.1; m.f.z += (m.f.z - m.p.z) * 0.1; } } }), S = slip.ev.filter((e) => e.who === 'p' && e.t > slip.at); assert.equal(S.filter((e) => e.ev === 'punch').length, 2); assert.ok(S.some((e) => e.ev === 'whiff'));
  const away = chained(L3, (m) => m.special(), { each: (m) => { const a = m.p.act; if (a && a.move && a.i === 1 && a.done && !m.gone) { m.gone = true; m.evade(1); } } }); assert.equal(away.ev.filter((e) => e.ev === 'punch' && e.who === 'p' && e.t > away.at).length, 2, 'a dodge asked in the middle of it is heard'); assert.ok(away.ev.some((e) => e.ev === 'dodge' && e.who === 'p'));
});
test('it is never better than the same time spent boxing: grit is what it costs', () => {
  for (const id of SERIES) { const M = MOVES[id], sum = M.blows.reduce((a, q) => a + q.dmg, 0), time = M.blows.reduce((a, q) => a + q.hit + NEXT, 0); assert.ok(sum > 7 && sum < 11 * costOf(id) / COST, `${id}: ${sum}`); assert.ok(sum / costOf(id) <= 0.32, `${id}: more for each point of grit than the others`); assert.ok(M.blows.reduce((a, q) => a + q.st, 0) >= 10); assert.ok(time < 1.1); }
});

test('a special move that is possible takes the place of a punch that has not landed; its own blows it leaves alone', () => {
  const m = ring({ grit: 60 }); m.p.counter = 0.9; m.p.counterK = 1.2; m.p.after = 'side'; m.p.loaded = 'R'; m.punch('hook', 'L'); const was = m.p.stat.thrown; run(m, 0.08); assert.equal(m.p.act.type, 'hook'); assert.ok(!m.p.act.move); m.special(); const ev = run(m, 0.5); assert.equal(ev.filter((e) => e.ev === 'hit').length, 1); assert.equal(ev.find((e) => e.ev === 'hit').move, 'risacca'); assert.equal(m.p.stat.thrown, was + 1, 'one punch, not two');
  const g = m.p.grit; m.p.grit = 90; m.p.counter = 0.9; m.special(); run(m, 0.05); m.special(); run(m, 0.1); assert.ok(m.p.act.move === 'risacca' && m.p.act.t > 0.1, 'asked for twice, it is not begun again'); assert.ok(g >= 0);
  const n = ring({ grit: 60 }); n.punch('straight', 'L'); n.step(); n.special(); assert.ok(run(n, 0.6).some((e) => e.ev === 'hit' && !e.move), 'without an opening the punch goes on');
});

// ---- combinations written by the player ------------------------------------------------------------------------------------
test('a combination of his own: what is allowed, what is kept, what it does in the ring', () => {
  const store = () => { let v = null; return { read: () => v, write: (s) => { v = structuredClone(s); } }; }, box = store(), c = new Career(box), win = { winner: 'p', how: 'KO', tally: null, round: 1, time: 20 }; c.begin({ id: 'p_nino', name: 'Nino', south: false });
  const Q = ['hook R', 'body L', 'upper R']; assert.equal(c.compose(0, Q.slice(0, 2)), 'short'); assert.equal(c.compose(0, ['hook L', 'hook L', 'hook L']), 'same'); assert.equal(c.compose(0, L3), 'known'); assert.equal(c.compose(1, Q), 'locked'); assert.equal(c.compose(0, Q, 2), ''); assert.deepEqual(box.read().mine[0], { n: 2, seq: Q });
  for (const f of FOES.slice(0, 3)) c.settle(f, win); assert.equal(c.compose(1, Q), 'twice'); assert.equal(c.compose(1, [...Q, 'hook L'], 2), ''); assert.notEqual(c.s.mine[1].n, 2, 'two combinations never have the same name');
  assert.deepEqual(new Career(box).s.mine, c.s.mine, 'saved and read again'); assert.equal(c.player().spec.recipes.length, 2); assert.ok(c.playAs(FOES[0].id).spec.recipes.length === 3);
  const r = chained(Q, () => {}, { spec: { recipes: own(c.s) } }), hit = r.ev.filter((e) => e.ev === 'hit' && e.who === 'f').pop(); assert.equal(hit.combo, own(c.s)[0].name); assert.equal(r.did?.id, 'argano'); assert.equal(c.compose(0, null), ''); assert.equal(c.s.mine[0], null);
  assert.ok(worth(['straight L', 'hook R', 'upper L', 'body R']) <= 1.55); assert.ok(worth(Q) < worth([...Q, 'straight L']));
});
test('a spoiled save gives back what can be saved and nothing else', () => {
  const s = { beaten: FOES.slice(0, 6).map((f) => f.id) }; for (const bad of [undefined, null, 3, 'x', {}, [1, 2], [{ seq: 'x' }], [{ seq: ['kick L', 'hook L', 'hook R'] }], [{ n: 0, seq: L3 }]]) assert.deepEqual(sane(bad, s), [null, null, null]);
  const Q = ['hook R', 'body L', 'upper R']; assert.deepEqual(sane([{ n: 99, seq: [...Q, 'hook L', 'hook L', 'hook L'] }, { n: 0, seq: Q }, { n: 0, seq: Q }], s), [{ n: 0, seq: [...Q, 'hook L'] }, { n: 1, seq: Q }, null]); assert.deepEqual(sane([null, { n: 1, seq: Q }], { beaten: [] }), [null, null, null]);
  assert.deepEqual(repair({ v: 2, id: 'p_nino', name: 'Nino', beaten: [], won: [] }).mine, [null, null, null]);
});
