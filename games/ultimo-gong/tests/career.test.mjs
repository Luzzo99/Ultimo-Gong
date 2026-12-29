// Progress rules: saves, purses, training, gear. Run: node --test tests/career.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career, GEAR, DRILLS, PRIZES, farther, item, repair } from '../web/src/career.js';
import { GOALS, LEVELS, PAY, STEP, TRAINS } from '../web/src/games.js';
import { FOES, CIRCUITS } from '../web/src/roster.js';
import { parseSigns } from '../web/src/thumbs.js';
import { STOPS } from '../web/src/world.js';
import { T } from '../web/src/text.js';

const memory = (first = null) => { const m = { v: first, n: 0, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); m.n++; } }; return m; };
const born = (extra = {}) => new Career(memory({ v: 1, id: 'p_nino', name: 'Nino', ...extra }));
const KO = { winner: 'p', how: 'KO', round: 1, time: 20 }, POINTS = { winner: 'p', how: 'PUNTI', round: 3, time: 60 }, LOST = { winner: 'f', how: 'KO', round: 2, time: 20 };

test('any garbage in storage becomes a usable save', () => {
  for (const bad of [null, 1, 'x', [], {}, { stats: null, own: 7, gear: { gloves: 'nope' }, beaten: 'all', set: { music: 'loud', level: 99 } }, { stats: { power: NaN, speed: -4, wind: 1e9 }, purse: -5, name: 42, id: '__proto__' }, { id: ['p_nino'] }, { id: { toString: 1 } }, { id: 7 }]) {
    const s = repair(bad);
    assert.equal(s.gear.gloves, 'g_base'); assert.ok(s.purse >= 0); assert.ok(Object.values(s.stats).every((v) => v >= 0 && v <= 10)); assert.ok(s.set.level <= 2 && typeof s.set.music === 'number'); assert.equal(typeof s.name, 'string');
    const c = new Career(memory(bad)); assert.ok(c.player().look.gloves); assert.equal(c.next.id, FOES[0].id);
  }
});
test('opponents open one at a time and cannot be skipped in the save', () => {
  assert.deepEqual(repair({ beaten: ['bullone', 'gru'] }).beaten, ['bullone']);
  const c = born(); assert.ok(c.open(0)); assert.ok(!c.open(1));
  c.settle(FOES[0], KO); assert.ok(c.open(1)); assert.ok(!c.open(2)); assert.equal(c.next, FOES[1]);
});
test('a first win pays the purse, a KO adds a bonus, a rematch pays little', () => {
  const f = FOES[0], a = born().settle(f, POINTS), b = born().settle(f, KO), c = born(); c.settle(f, KO); const again = c.settle(f, KO);
  assert.equal(a.purse, f.purse); assert.equal(b.purse, f.purse + b.bonus); assert.ok(b.bonus > 0); assert.ok(again.purse > 0 && again.purse < f.purse * 0.3); assert.equal(again.sessions, 0); assert.equal(c.s.beaten.length, 1);
});
test('losing still teaches something, giving up does not', () => {
  const c = born(), o = c.settle(FOES[0], LOST); assert.equal(o.sessions, 2); assert.ok(o.purse > 0); assert.equal(c.s.rec.l, 1); assert.equal(c.s.beaten.length, 0);
  const d = born(), q = d.settle(FOES[0], { ...LOST, forfeit: true }); assert.equal(q.sessions, 0); assert.equal(q.purse, 0); assert.equal(d.s.sessions, 0); assert.equal(d.s.rec.l, 1);
});
test('the sessions come back with a fight that is still to be won, not with a rematch nor with a special challenge: and the gym that has none left says just that', () => {
  const dare = STOPS.find((p) => p.kind === 'dare'), bout = STOPS.find((p) => p.kind === 'rival'), at = (p) => ({ stop: p, step: 0, of: 1, heal: 0.5, time: 60 }), gets = (c, f) => { c.s.sessions = 0; f(c); return c.s.sessions; };
  const home = () => born({ beaten: FOES.slice(0, 3).map((f) => f.id) }); for (const r of [KO, LOST]) { assert.equal(gets(home(), (c) => c.settle(FOES[0], r)), 0, 'a rematch'); assert.equal(gets(home(), (c) => c.settle(FOES[3], r)), 2, 'somebody still to be beaten'); assert.equal(gets(home(), (c) => c.settleStop(at(dare), r)), 0, 'a special challenge'); assert.equal(gets(home(), (c) => c.settleStop(at(bout), r)), 1, 'a stop abroad'); }
  assert.equal(gets(home(), (c) => { c.s.won.push(bout.id); c.settleStop(at(bout), KO); }), 0, 'a stop already won'); assert.doesNotMatch(T.trainNone, /(dopo|con) ogni incontro\.|dopo ogni incontro/); assert.match(T.trainNone, /ancora da vincere, sfide speciali escluse\./);
});
test('bosses open circuits and the last one gives the title once', () => {
  const c = born(); let circuits = 0, crowns = 0;
  for (const f of FOES) { const o = c.settle(f, KO); circuits += o.circuit; crowns += o.crown; }
  assert.equal(circuits, CIRCUITS.length - 1); assert.equal(crowns, 1); assert.ok(c.champion); assert.equal(c.next, null); assert.ok(c.s.crowned);
  assert.equal(c.settle(FOES[FOES.length - 1], KO).crown, false);
});
const work = (kind, score, o = {}) => ({ kind, level: 0, points: score * 100, score, stars: 0, ...o }), sum = (g) => Object.values(g).reduce((a, b) => a + b, 0);
test('training uses sessions, never passes ten, better work and higher levels give more', () => {
  const one = (o) => sum(born({ sessions: 1 }).train(work('bag', 0, o)).gains), lo = one({ score: 20 }), hi = one({ score: 100 }); assert.equal(one({}), 0, 'an exercise left to run by itself'); assert.ok(lo > 0 && hi > lo * 2); assert.ok(one({ score: 100, level: 4 }) > hi * 1.15 && one({ score: 100, level: 4 }) < hi * 1.25);
  const c = born({ sessions: 99 }); for (let i = 0; i < 60; i++) c.train(work('rope', 100)); assert.ok(c.s.stats.wind <= 10 && c.s.stats.wind > 9); assert.equal(c.s.sessions, 39);
  const none = born().train(work('dodge', 100)); assert.deepEqual(none.gains, {}); assert.ok(none.record && !none.session);
  for (const k of DRILLS) { const g = born({ sessions: 1 }).train(work(k, 60)).gains; assert.deepEqual(Object.keys(g).sort(), Object.keys(TRAINS[k]).sort(), k); assert.ok(Math.abs(sum(g) - (lo + 0.44) * sum(TRAINS[k])) < 1e-9, `${k} is worth a session like the others`); }
  assert.equal(new Set(DRILLS.flatMap((k) => Object.keys(TRAINS[k]))).size, 4);
});
test('two trainings per opponent are enough to be ready for the final, not to be maxed', () => {
  const c = born(); let i = 0; for (const f of FOES.slice(0, -1)) { c.settle(f, KO); for (let n = 0; n < 2; n++) c.train(work(DRILLS[i++ % DRILLS.length], 80, { level: Math.min(4, i >> 3), stars: 1 })); }
  const v = Object.values(c.s.stats), avg = v.reduce((a, b) => a + b, 0) / 4; assert.ok(avg > 3 && avg < 7, `average ${avg}`);
});
test('the first goal opens the next level, one at a time, and the fifth is the last', () => {
  const c = born(); assert.equal(c.top('feet'), 0); assert.equal(c.train(work('feet', 40, { stars: 6 })).opened, 0, 'the other two goals open nothing');
  for (let l = 0; l < LEVELS; l++) { assert.equal(c.top('feet'), l); assert.equal(c.train(work('feet', 40, { level: l, stars: 1 })).opened, l < LEVELS - 1 ? l + 1 : 0); assert.equal(c.train(work('feet', 40, { level: l, stars: 1 })).opened, 0); }
  assert.equal(c.top('feet'), LEVELS - 1); assert.equal(c.top('rope'), 0, 'each exercise has its own road');
});
test('a goal pays the first time only, a passed level always leaves something', () => {
  const c = born(), a = c.train(work('ball', 70, { level: 1, stars: 3 })); assert.equal(a.purse, PAY[1] * 2); assert.equal(a.gains.speed, STEP * TRAINS.ball.speed, 'even without a session'); assert.equal(c.s.purse, PAY[1] * 2);
  const b = c.train(work('ball', 90, { level: 1, stars: 7 })); assert.equal(b.purse, PAY[1]); assert.deepEqual(b.gains, {}); assert.equal(b.fresh, 4); assert.ok(b.record && b.before === 7000);
  const d = c.train(work('ball', 60, { level: 1, stars: 1 })); assert.equal(d.purse, 0); assert.ok(!d.record); assert.deepEqual(c.mark('ball', 1), [9000, 7]); assert.equal(c.stars('ball'), 3); assert.equal(c.s.best.ball, 90);
});
test('stars bring the prizes of the gym, which money cannot buy', () => {
  const c = born({ purse: 99999 }), all = DRILLS.length * LEVELS * 3; let got = []; for (const p of PRIZES) { assert.ok(p.stars > 0 && p.stars <= all && p.price === 0); assert.equal(c.buy(p.id), false); assert.equal(c.wear(p.id), false); }
  assert.equal(c.prize, PRIZES[0]); for (let l = 0; l < LEVELS; l++) for (const k of DRILLS) { const r = c.train(work(k, 80, { level: l, stars: 7 })); for (const p of r.prizes) { assert.ok(c.allStars >= p.stars && c.allStars - 3 < p.stars); got.push(p.id); } }
  assert.deepEqual(got, PRIZES.map((p) => p.id)); assert.equal(c.allStars, all); assert.equal(c.prize, null); assert.ok(c.wear(got[0])); assert.equal(c.s.gear.gloves, got[0]);
  const total = PAY.reduce((a, b) => a + b, 0) * 3 * DRILLS.length, purses = FOES.reduce((a, f) => a + f.purse, 0); assert.ok(total < purses * 0.15, `the ring stays the way to earn: ${total} against ${purses}`);
});
test('the gym in a save: rubbish is cleaned, old records open levels, prizes already earned are there', () => {
  const s = repair({ v: 1, id: 'p_nino', gym: { bag: [[12000, 7], 'x', [-5, 99]], feet: 'no', rope: Array(40).fill([1, 1]), nope: [[1, 1]] }, best: { bag: 95, rope: 70, dodge: 12, ball: 'x' } });
  assert.deepEqual(s.gym.bag, [[12000, 7], [0, 0], [0, 7]]); assert.equal(s.gym.rope.length, LEVELS); assert.deepEqual(Object.keys(s.gym).sort(), ['bag', 'rope']); assert.deepEqual(repair(s).gym, s.gym);
  const old = born({ best: { bag: 95, mitts: 70, rope: 40 } }); assert.deepEqual(['bag', 'mitts', 'rope', 'ball'].map((k) => old.top(k)), [2, 1, 0, 0]); assert.deepEqual(old.s.gym, {}, 'an older career starts with no goal reached and no record lost'); assert.equal(old.s.best.bag, 95);
  const full = Object.fromEntries(DRILLS.map((k) => [k, Array(LEVELS).fill([9, 7])])), rich = repair({ v: 1, id: 'p_nino', gym: full, gear: { gloves: 'g_maestro' } }); for (const p of PRIZES) assert.ok(rich.own.includes(p.id)); assert.equal(rich.gear.gloves, 'g_maestro');
});
test('gear must be paid for, is worn at once and keeps its perks', () => {
  const g = GEAR.find((x) => x.slot === 'gloves' && x.price > 0), c = born({ purse: g.price - 1 });
  assert.equal(c.buy(g.id), false); assert.equal(c.wear(g.id), false); c.s.purse = g.price; assert.ok(c.buy(g.id)); assert.equal(c.s.purse, 0); assert.equal(c.s.gear.gloves, g.id); assert.deepEqual(c.perks(), g.perks); assert.equal(c.buy(g.id), false);
  assert.ok(c.wear('g_base')); assert.deepEqual(c.perks(), {});
});
test('a career survives being closed and opened again', () => {
  const m = memory({ v: 1, id: 'p_malik', name: 'Malik' }), a = new Career(m); a.settle(FOES[0], KO); a.train(work('mitts', 77, { level: 2, stars: 5 })); a.buy('t_mare'); a.combo('Uno-Due'); a.s.set.shake = 0; a.save();
  assert.deepEqual(new Career(m).s, a.s); a.reset(); const b = new Career(m); assert.equal(b.started, false); assert.equal(b.s.set.shake, 0); assert.equal(b.s.purse, 0);
});
test('every gear item is complete, and the prizes of the gym change something', () => { // that the career can pay for all of it: economy.test.mjs
  const ids = new Set(); for (const g of GEAR) { assert.ok(!ids.has(g.id)); ids.add(g.id); assert.ok(g.name && g.look && g.slot); assert.equal(item(g.id), g); }
  assert.ok(PRIZES.every((g) => GEAR.includes(g) && Object.keys(g.perks).length));
});
test('a save is written only when something has changed', () => {
  const m = memory(), c = new Career(m); c.save(); assert.equal(m.n, 0);
  c.begin({ id: 'p_kenji', name: 'Kenji', south: true }); c.save(); c.save(); assert.equal(m.n, 1); assert.equal(m.v.n, 1); assert.ok(m.v.born > 0);
  c.settle(FOES[0], KO); assert.equal(m.v.n, 2); const again = new Career(m); again.save(); assert.equal(m.n, 2);
});
test('of two saves the one that goes farther is kept', () => {
  const s = (o) => repair({ v: 1, id: 'p_nino', name: 'Nino', ...o }), none = repair(null), one = s({ born: 5, n: 9, fights: 3, beaten: ['bullone'] });
  assert.equal(farther(none, one), one); assert.equal(farther(one, none), one); assert.equal(farther(none, repair(null)), none);
  const later = s({ born: 5, n: 12, fights: 4 }); assert.equal(farther(one, later), later); assert.equal(farther(later, one), later);
  const blind = s({ born: 80, n: 40, fights: 1 }); assert.equal(farther(blind, one), one, 'a boxer made before the store had answered'); assert.equal(farther(one, blind), one);
});
test('starting over wins over the career it deletes, on every device', () => {
  const m = memory(), c = new Career(m); c.begin({ id: 'p_rocco', name: 'Rocco', south: false }); c.s.born = 7; for (const f of FOES.slice(0, 5)) c.settle(f, KO);
  const old = repair(m.v); c.reset(); const wiped = repair(m.v); assert.equal(wiped.after, 7); assert.equal(farther(old, wiped), wiped); assert.equal(farther(wiped, old), wiped);
  c.begin({ id: 'p_malik', name: 'Malik', south: false }); const fresh = repair(m.v); assert.equal(farther(old, fresh), fresh); assert.equal(farther(wiped, fresh), fresh);
  const d = new Career(memory(JSON.parse(JSON.stringify(old)))); d.adopt(fresh); assert.equal(d.s.name, 'Malik'); assert.equal(d.s.beaten.length, 0);
});

test('the line between the two halves stays where he had put it: it used to be the share of the legs, whichever side they were on', () => {
  const at = (set, more = {}) => +repair({ v: 1, id: 'p_nino', name: 'Nino', set: { ctrl: 1, ...set }, ...more }).set.tSplit.toFixed(3); assert.equal(at({ tSwap: true, tSplit: 0.35 }), 0.65); assert.equal(at({ tSwap: true, tSplit: 0.6 }), 0.4); assert.equal(at({ tSwap: true }), 0.5); assert.equal(at({ tSwap: false, tSplit: 0.35 }), 0.35);
  const once = repair({ v: 1, id: 'p_nino', set: { ctrl: 1, tSwap: true, tSplit: 0.35 } }); assert.equal(repair(JSON.parse(JSON.stringify(once))).set.tSplit, 0.65, 'once'); assert.equal(at({ tSwap: true, tSplit: 0.35 }, { halves: false }), 0.35, 'what he has chosen here is what he gets');
});
test('a career from before the gestures hears about them, and loses nothing', () => {
  const old = repair({ v: 1, id: 'p_nino', name: 'Nino', lesson: true, legs: true, pad: true, fights: 7, advice: 4, beaten: ['bullone', 'metronomo'], rec: { w: 2, l: 5, d: 0, ko: 1 }, set: { music: 0.4, grip: 1, sweep: 2, tMap: 'down:bodyR,long:upperL,up:cross', tSwap: true, tHold: 180 } });
  assert.deepEqual([old.swipe, old.halves, old.advice, old.set.music, old.set.tSwap, old.set.tHold, old.lesson, old.fights, old.beaten.length], [false, false, 10, 0.4, true, 180, true, 7, 2]); assert.deepEqual(parseSigns(old.set.tMap), {}, 'signs that are no more'); assert.ok(!('grip' in old.set) && !('legs' in old) && !('pad' in old), 'what is gone leaves no trace');
  const done = repair({ ...old, swipe: true, advice: 8 }); assert.deepEqual([done.swipe, done.advice], [true, 8]); assert.ok(repair({ swipe: false, advice: -4 }).advice >= 0); assert.equal(repair(null).advice, 3);
  const m = memory(done), c = new Career(m); c.s.set.tFlick = 1.2; c.s.set.tMap = 'outL:bodyL'; c.s.halves = true; c.save(); const r = repair(m.v); assert.deepEqual([r.swipe, r.halves, r.advice, r.set.tFlick, r.set.tMap], [true, true, 8, 1.2, 'outL:bodyL']); assert.equal(repair({ ...done, set: { tFlick: 9 } }).set.tFlick, 1.4); assert.equal(repair({ ...done, swipe: false }).advice, 8, 'told once');
});
