import './three.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const { Career } = await import('../web/src/career.js'), { FOES } = await import('../web/src/roster.js');
const mem = (v) => { const m = { v, read: () => m.v, write(x) { m.v = JSON.parse(JSON.stringify(x)); }, backup() {} }; return m; }, D0 = 20800;
const born = (x = {}) => new Career(mem({ v: 3, id: 'p_nino', name: 'N', lesson: true, born: 77, ...x })), KO = { winner: 'p', how: 'KO', round: 1, time: 20, tally: { landed: 9 } }, row = (c) => c.claims({ video: true }).find((x) => x.id === 'in');
test('a day is opened by something done: moving the clock by one day at a time gives one access and no more', () => {
  let day = D0; const c = born(); c.today = () => day; c.tick(); assert.ok(c.claim('in')); const was = [c.s.purse, c.s.gems];
  for (day = D0 + 1; day < D0 + 50; day++) { assert.equal(c.tick(), null); assert.equal(row(c).shut, 'play'); for (const x of c.claims({ video: true })) if (x.kind !== 'feat') assert.equal(c.claim(x.id), null, x.id); } assert.deepEqual([c.s.purse, c.s.gems], was);
  c.settle(FOES[0], KO); assert.equal(c.s.eco.day, D0 + 50, 'the fight opens the day, and counts in it'); assert.equal(c.s.eco.d.n.fights, 1); assert.ok(c.claim('in')); assert.equal(c.claim('in'), null);
  day++; assert.ok(c.tick(), 'yesterday he has fought: today it opens by itself'); assert.ok(row(c).ok);
  c.settle(FOES[0], { ...KO, forfeit: true }); day++; assert.equal(c.tick(), null, 'a towel is not something done');
});
test('a training opens it too, a practice thrown away does not', () => {
  let day = D0; const c = born(); c.today = () => day; c.tick(); day++; c.train({ kind: 'bag', score: 5 }); assert.equal(c.s.eco.day, D0); c.train({ kind: 'bag', score: 60 }); assert.equal(c.s.eco.day, D0 + 1); assert.equal(c.s.eco.d.n.train, 1);
});
test('a date far away is asked first: a wrong one burns nothing, a right one is believed after a tap', () => {
  let day = D0; const c = born(); c.today = () => day; c.tick(); c.settle(FOES[0], KO); day = D0 + 1500; assert.equal(c.tick(), null); assert.equal(row(c).shut, 'date'); c.settle(FOES[0], KO); assert.equal(c.s.eco.day, D0);
  day = D0 + 1; assert.ok(c.tick()); assert.ok(row(c).ok, 'the evening with the wrong date has burnt nothing');
  c.settle(FOES[0], KO); day = D0 + 90; assert.equal(c.tick(), null); assert.ok(c.trust()); assert.ok(row(c).ok); day = D0 + 5; assert.equal(c.tick(), null); assert.equal(row(c), undefined);
});
test('far away and nothing done before: yes, and then a fight', () => {
  let day = D0; const c = born(); c.today = () => day; c.tick(); day += 100; assert.equal(row(c).shut, 'date'); assert.equal(c.trust(), null); assert.equal(row(c).shut, 'play', 'he has answered: what is missing now is something done'); day++; assert.equal(row(c).shut, 'date', 'it was said of that date and of no other'); day--; c.settle(FOES[0], KO); assert.equal(c.s.eco.day, D0 + 100);
});
