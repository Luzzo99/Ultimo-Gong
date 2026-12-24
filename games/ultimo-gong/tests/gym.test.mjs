// Points, levels and goals of the exercises, and the three that are a fight with a script. Run: node --test tests/gym.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { count, GOALS, HALVES, KINDS, LEVELS, LIVE, PAY, Tally, TRAINS } from '../web/src/games.js';
import { make, play } from './gymbots.mjs';
import { T } from '../web/src/text.js';

const BEST = { beat: 0, slip: 0, rt: 0.30, aim: 0, bait: 0, legs: 0.10, fast: 8 };
const live = (kind, act, { level = 0, seed = 2, south = false } = {}) => { const W = make(kind, { level, seed, south }), ev = []; let k = 0; while (!W.over && k++ < 120 * 90) { ev.push(...W.step(1 / 120)); act(W); } ev.push(...W.step(1 / 60)); return { W, ev, y: W.y, tags: ev.filter((e) => e.ev === 'judge').map((e) => e.tag) }; };

test('every exercise is complete: levels, three goals, words, something to train', () => {
  assert.equal(KINDS.length, 11); for (const k of KINDS) {
    assert.equal(GOALS[k].length, LEVELS); const d = T.drills[k]; assert.ok(d.name && d.how.length > 40 && d.keys, k); { const share = Object.values(TRAINS[k]).reduce((a, b) => a + b, 0); assert.ok(share === 1 || share === 0.5, k); }
    GOALS[k].forEach((g, l) => { assert.equal(g.length, 3); assert.equal(g[0][0], 'points'); if (l) assert.ok(g[0][1] >= GOALS[k][l - 1][0][1]); for (const [what, n] of g) { assert.ok(n > 0); assert.ok(T.goal[what], what); assert.ok(!/undefined|NaN/.test(T.goals[what](n, k, { heavy: 250 }))); } });
  }
  assert.equal(PAY.length, LEVELS); assert.equal(T.levels.length, LEVELS); assert.ok(LIVE.concat(HALVES).every((k) => KINDS.includes(k)));
});
test('points: a streak multiplies them, a mistake starts again', () => {
  const y = new Tally('bag'); for (let i = 0; i < 5; i++) assert.equal(y.add(1), 100); assert.equal(y.mult, 1); assert.equal(y.add(1), 200); for (let i = 0; i < 30; i++) y.add(1); assert.equal(y.mult, 4); assert.equal(y.rise, 1); assert.equal(y.add(0), 0); assert.equal(y.mult, 1); assert.equal(y.best, 36); assert.ok(y.rise === 0);
  assert.equal(y.add(0.62), 60); assert.ok(y.score > 90 && y.score < 100); assert.deepEqual([0, 1, 3, 7].map(count), [0, 1, 2, 3]);
});
test('goals that are a ceiling are decided at the end', () => {
  const y = new Tally('feet', 2); for (let i = 0; i < 20; i++) y.add(1, 500); assert.equal(y.stars & 4, 0, 'no blow taken yet, but it is not over'); y.over = true; assert.equal(y.stars & 4, 4); y.c.taken = 4; assert.equal(y.stars & 4, 0);
  const r = new Tally('dodge'); r.over = true; for (let i = 0; i < 6; i++) { r.add(1); r.time(0.4); } assert.equal(r.stars & 4, 0, 'quick, but with hardly any work done'); for (let i = 0; i < 6; i++) { r.add(1); r.time(0.4); } assert.ok(r.points >= 1200 && r.stars & 4); for (let i = 0; i < 12; i++) r.time(1.2); assert.equal(r.stars & 4, 0);
  const g = new Tally('spar'); g.over = true; for (let i = 0; i < 12; i++) g.add(0.4, 0); assert.equal(g.stars, 0, 'no blow taken, and none given'); g.add(1, 1000); assert.equal(g.stars, 4);
});
for (const kind of LIVE) for (let level = 0; level < LEVELS; level++) test(`${kind} ${level + 1}: the best player gets the three goals, who stands still gets none, and it ends`, () => {
  const runs = [1, 2, 3].map((s) => play(kind, level, BEST, s)); for (const r of runs) { assert.ok(r.end, 'no end'); assert.ok(r.t < r.D.L.len + 6, `${r.t} s`); assert.ok(r.y.score > (kind === 'spar' ? 75 : 80), `score ${r.y.score}`); } assert.ok(runs.some((r) => r.y.stars === 7), runs.map((r) => `${r.y.points} ${JSON.stringify(r.y.c)} ${r.y.react}`).join('\n'));
  const idle = live(kind, () => {}, { level }); assert.equal(idle.y.stars & 1, 0); assert.ok(idle.ev.some((e) => e.ev === 'end')); assert.ok(idle.y.score < 40, `score ${idle.y.score}`);
});
test('each level asks more: the same person gets fewer goals higher up', () => {
  for (const k of KINDS) { const rate = [0, 2, 4].map((l) => { let n = 0; for (let s = 1; s <= 8; s++) n += count(play(k, l, 'medio', s).y.stars); return n / 24; }); assert.ok(rate[0] > rate[2] + 0.25 && rate[0] >= rate[1] - 0.15 && rate[1] >= rate[2] - 0.05, `${k} ${rate.map((x) => x.toFixed(2))}`); assert.ok(rate[0] > 0.5, `${k}: the first level is for everybody, ${rate[0]}`); }
});
test('reflexes: a step towards the glove, a guard, a feint believed and the wrong hand all cost', () => {
  const at = (W, s) => { const a = W.m.f.act; return a && a.k === 'punch' && !a.done && !a.feint && a.hit - a.t < s; };
  const guard = live('dodge', (W) => { W.m.guard(!!at(W, 0.3)); }); assert.ok(guard.tags.includes('hands') && !guard.tags.includes('perfect'));
  const hands = live('dodge', (W) => { const N = W.now; if (N && N.k === 'light' && N.t > 0.3 && !W.m.p.act) W.m.punch('straight', N.side === 'L' ? 'R' : 'L'); }); assert.ok(hands.tags.includes('wrong') && !hands.tags.includes('quick'));
  const fool = live('dodge', (W) => { const N = W.now; if (N && N.k === 'feint' && !W.m.p.act) W.m.evade(1); }, { level: 4 }), wise = live('dodge', (W) => { const N = W.now; if (W.m.p.act) return; if (at(W, 0.16)) W.m.evade(N.side === 'L' ? 1 : -1); else if (N && N.k === 'light' && N.t > 0.25) W.m.punch('straight', N.side); }, { level: 4 }); assert.ok(fool.tags.includes('bait') && !fool.tags.includes('calm')); assert.ok(wise.tags.includes('calm'));
});
test('reflexes and defence: the feet stay where the work is, footwork moves them', () => {
  for (const k of KINDS.filter((x) => LIVE.includes(x))) { const W = make(k, { seed: 1 }); assert.equal(W.obeys({ k: 'move', x: 1, y: 0 }), k === 'feet' || k === 'spar'); assert.ok(W.obeys({ k: 'dodge', dir: 1 })); }
  const { ev, W } = live('feet', () => {}, { level: 0 }); assert.ok(!ev.some((e) => e.ev === 'reached')); assert.equal(W.y.points, 0);
});
test('footwork: every mark is inside the ropes, away from her, and the green ones ask for a blow', () => {
  const spots = []; for (const seed of [1, 2, 3]) { const D = make('feet', { level: 3, seed }); let was = null; for (let i = 0; i < 120 * 40; i++) { D.step(1 / 120); if (D.mark && D.mark !== was) { was = D.mark; spots.push({ ...was, d: Math.hypot(was.x - D.m.f.x, was.z - D.m.f.z) }); } } } assert.ok(spots.length > 30);
  for (const s of spots) { assert.ok(Math.abs(s.x) < 2.6 && Math.abs(s.z) < 2.6, JSON.stringify(s)); assert.ok(s.d > 0.9, `on her feet: ${s.d}`); } const r = play('feet', 3, BEST, 4); assert.ok(r.y.c.strikes >= 4);
});
test('defence: a guard at the last moment is a parry, one held all the time is not, the wrong height leaks', () => {
  const near = (W) => { const a = W.m.f.act; return a && a.k === 'punch' && !a.done && !a.feint ? a.hit - a.t : 9; }, N = (W) => W.now && W.now.k === 'blow';
  const held = live('block', (W) => W.m.guard(true, N(W) && W.now.type === 'body')); assert.equal(held.y.c.parries, 0); assert.ok(held.tags.includes('good')); assert.equal(held.y.c.counters, 0);
  const last = live('block', (W) => { const l = near(W); if (l < 0.10) W.m.guard(true, W.now && W.now.type === 'body'); else W.m.guard(false); }); assert.ok(last.y.c.parries > 5, `${last.y.c.parries} parries`); const high = live('block', (W) => W.m.guard(true, false)); assert.ok(high.tags.includes('low'));
});
test('hammering on the buttons brings no star', () => {
  for (const hz of [4, 5, 6, 8]) for (const l of [0, 2, 4]) { const n = Math.round(120 / hz); let k = 0, L = 0;
    const g = live('block', (W) => { k++; if (k % n === 0) W.m.guard(true, false); if (k % n === n >> 1) W.m.guard(false); const N = W.now; if (N && N.k === 'open' && N.t > 0.3) W.m.punch('straight', 'L'); }, { level: l }); assert.equal(g.y.stars & 3, 0, `guard, ${hz} a second, level ${l + 1}: ${g.y.points} points, ${g.y.c.parries} parries`);
    const d = live('dodge', (W) => { if (++L % n === 0) W.m.evade(L % (2 * n) ? 1 : -1); }, { level: l }); assert.equal(d.y.stars, 0);
    for (const kind of KINDS.filter((x) => !LIVE.includes(x))) { const D = make(kind, { level: l, seed: 3 }); let i = 0; while (!D.over && i++ < 12000) { D.step(1 / 120); D.drain(); if (i % n === 0) D.command({ k: 'punch', type: 'straight', side: i % (2 * n) ? 'L' : 'R' }); } assert.equal(D.y.stars, 0, `${kind}, ${hz} a second, level ${l + 1}`); }
  }
});
test('the same seed gives the same exercise, right-handed or not', () => {
  for (const k of LIVE) { const a = play(k, 2, 'bravo', 5), b = play(k, 2, 'bravo', 5); assert.deepEqual([a.y.points, a.y.stars, a.t], [b.y.points, b.y.stars, b.t]); const s = play(k, 1, BEST, 5, { south: true }); assert.ok(s.y.score > 75, `${k} left-handed ${s.y.score}`); }
});
