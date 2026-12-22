// Progress rules: saves, purses, training, gear. Run: node --test tests/career.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Career, GEAR, DRILLS, farther, item, repair } from '../web/src/career.js';
import { FOES, CIRCUITS } from '../web/src/roster.js';

const memory = (first = null) => { const m = { v: first, n: 0, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); m.n++; } }; return m; };
const born = (extra = {}) => new Career(memory({ v: 1, id: 'p_nino', name: 'Nino', ...extra }));
const KO = { winner: 'p', how: 'KO', round: 1, time: 20 }, POINTS = { winner: 'p', how: 'PUNTI', round: 3, time: 60 }, LOST = { winner: 'f', how: 'KO', round: 2, time: 20 };

test('any garbage in storage becomes a usable save', () => {
  for (const bad of [null, 1, 'x', [], {}, { stats: null, own: 7, gear: { gloves: 'nope' }, beaten: 'all', set: { music: 'loud', level: 99 } }, { stats: { power: NaN, speed: -4, wind: 1e9 }, purse: -5, name: 42, id: '__proto__' }]) {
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
test('bosses open circuits and the last one gives the title once', () => {
  const c = born(); let circuits = 0, crowns = 0;
  for (const f of FOES) { const o = c.settle(f, KO); circuits += o.circuit; crowns += o.crown; }
  assert.equal(circuits, CIRCUITS.length - 1); assert.equal(crowns, 1); assert.ok(c.champion); assert.equal(c.next, null); assert.ok(c.s.crowned);
  assert.equal(c.settle(FOES[FOES.length - 1], KO).crown, false);
});
test('training uses sessions, never passes ten, better scores give more', () => {
  const lo = born({ sessions: 1 }).train('bag', 0).gain, hi = born({ sessions: 1 }).train('bag', 100).gain; assert.ok(lo > 0 && hi > lo * 2);
  const c = born({ sessions: 99 }); for (let i = 0; i < 60; i++) c.train('rope', 100); assert.ok(c.s.stats.wind <= 10 && c.s.stats.wind > 9);
  const none = born().train('dodge', 100); assert.equal(none.gain, 0); assert.ok(none.record);
  assert.equal(new Set(DRILLS.map((d) => born({ sessions: 1 }).train(d, 50).stat)).size, 4);
});
test('two trainings per opponent are enough to be ready for the final, not to be maxed', () => {
  const c = born(); for (const f of FOES.slice(0, -1)) { c.settle(f, KO); for (const d of [DRILLS[c.s.fights % 4], DRILLS[(c.s.fights + 2) % 4]]) c.train(d, 80); }
  const v = Object.values(c.s.stats), avg = v.reduce((a, b) => a + b, 0) / 4; assert.ok(avg > 3 && avg < 7, `average ${avg}`);
});
test('gear must be paid for, is worn at once and keeps its perks', () => {
  const g = GEAR.find((x) => x.slot === 'gloves' && x.price > 0), c = born({ purse: g.price - 1 });
  assert.equal(c.buy(g.id), false); assert.equal(c.wear(g.id), false); c.s.purse = g.price; assert.ok(c.buy(g.id)); assert.equal(c.s.purse, 0); assert.equal(c.s.gear.gloves, g.id); assert.deepEqual(c.perks(), g.perks); assert.equal(c.buy(g.id), false);
  assert.ok(c.wear('g_base')); assert.deepEqual(c.perks(), {});
});
test('a career survives being closed and opened again', () => {
  const m = memory({ v: 1, id: 'p_malik', name: 'Malik' }), a = new Career(m); a.settle(FOES[0], KO); a.train('mitts', 77); a.buy('t_mare'); a.combo('Uno-Due'); a.s.set.shake = 0; a.save();
  assert.deepEqual(new Career(m).s, a.s); a.reset(); const b = new Career(m); assert.equal(b.started, false); assert.equal(b.s.set.shake, 0); assert.equal(b.s.purse, 0);
});
test('every gear item is complete and has a price that the career can pay', () => {
  const ids = new Set(); for (const g of GEAR) { assert.ok(!ids.has(g.id)); ids.add(g.id); assert.ok(g.name && g.look && g.slot); assert.equal(item(g.id), g); }
  assert.ok(FOES.reduce((a, f) => a + f.purse, 0) > GEAR.reduce((a, g) => a + g.price, 0) * 0.6);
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

test('a career from before the legs hears about them; the new settings stay inside their limits', () => {
  const old = repair({ v: 1, id: 'p_nino', name: 'Nino', lesson: true, fights: 7, beaten: ['bullone', 'metronomo'], rec: { w: 2, l: 5, d: 0, ko: 1 }, set: { music: 0.4 } });
  assert.deepEqual([old.legs, old.advice, old.set.grip, old.set.music, old.lesson], [false, 10, 0, 0.4, true], 'nothing is lost, the news are to be told');
  const done = repair({ ...old, legs: true, advice: 8, set: { ...old.set, grip: 1 } }); assert.deepEqual([done.legs, done.advice, done.set.grip], [true, 8, 1]);
  assert.equal(repair({ set: { grip: 7 } }).set.grip, 1); assert.equal(repair({ set: { grip: 'x' } }).set.grip, 0); assert.ok(repair({ advice: -4 }).advice >= 0); assert.equal(repair(null).advice, 3);
  const m = memory(done), c = new Career(m); c.save(); assert.deepEqual([c.s.legs, c.s.advice, c.s.set.grip], [true, 8, 1]);
});
