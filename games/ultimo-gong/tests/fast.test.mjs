// The double-end ball: flurries, stops, false starts, and the arms of whoever throws eight blows a second. Run: node --test tests/fast.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { body } from './shadow.mjs';
import { count, GOALS, LEVELS, Tally } from '../web/src/games.js';
import { BURSTS, Fast, STILL, TOGETHER } from '../web/src/fast.js';
import { play } from './gymbots.mjs';
const { BALL, FastScene, HIT } = await import('../web/src/fastview.js'), { Animator } = await import('../web/src/anim.js'), { gloveGeometry } = await import('../web/src/gear.js'), THREE = await import('../web/vendor/three.module.js');

const DT = 1 / 120, ALL = [0, 1, 2, 3, 4], other = (s) => (s === 'L' ? 'R' : 'L'), BEST = { beat: 0, slip: 0, rt: 0.30, aim: 0, bait: 0, legs: 0.10, fast: 8 };
const ball = (level = 0, seed = 1, o = {}) => new Fast('fast', { level, seed, ...o }), hit = (D, side) => D.command({ k: 'punch', type: 'straight', side });
const run = (D, stop, ev = []) => { let k = 0; while (!D.over && !stop(D) && k++ < 120 * 80) { D.step(DT); ev.push(...D.drain()); } return ev; }, wait = (D, s, ev) => { const to = D.t + s; return run(D, () => D.t >= to - 1e-9, ev); };
const green = (D, ev) => run(D, () => D.lamp === 'green', ev), tags = (ev) => ev.filter((e) => e.ev === 'judge').map((e) => e.tag);
/** Blows, one every `gap` seconds, until the light goes out (or `n` of them). */
const flurry = (D, gap = 0.125, { n = 99, first = '', same = false, ev = [] } = {}) => { let s = first || (D.b.side === 'A' ? 'L' : D.b.side); for (let i = 0; i < n && D.lamp === 'green'; i++) { hit(D, s); if (!same) s = other(s); ev.push(...D.drain()); if (D.lamp === 'green') wait(D, gap, ev); } return ev; };
/** The first exercise, by seed, in which the flurry that is announced is like this. */
const find = (level, like, o) => { for (let seed = 1; seed < 400; seed++) { const D = ball(level, seed, o); for (let i = 0; i < 12 && !D.over; i++) { run(D, () => D.lamp !== 'red'); if (like(D)) return D; if (D.lamp === 'amber') { const turn = D.turn; run(D, () => D.turn !== turn); if (like(D)) return D; } if (D.lamp === 'green') flurry(D); } } throw new Error('never seen'); };

test('the best player gets the three goals at every level, who does nothing gets none, and it ends', () => {
  for (const l of ALL) {
    for (const s of [1, 2, 3, 4, 5, 6]) { const r = play('fast', l, BEST, s); assert.ok(r.end); assert.equal(r.y.stars, 7, `level ${l + 1}, seed ${s}: ${r.y.points} ${JSON.stringify(r.y.c)}`); assert.ok(r.t < BURSTS[l].len + 5, `${r.t} s`); assert.ok(r.y.score > 85); assert.ok(r.y.c.pace > 400 && r.y.c.pace < 580, `${r.y.c.pace}`); }
    const D = ball(l, 3), ev = run(D, () => false); assert.ok(ev.some((e) => e.ev === 'end')); assert.equal(D.y.stars, 0); assert.ok(D.y.score < 40); assert.equal(D.y.c.stops, 0, 'still hands after nothing are not a stop'); assert.ok(D.t < BURSTS[l].len + 6);
  }
});
test('each level asks more, and the first one is for everybody', () => {
  const rate = (who, l) => { let n = 0, first = 0; for (let s = 1; s <= 20; s++) { const y = play('fast', l, who, s).y; n += count(y.stars); first += y.stars & 1; } return [n / 60, first / 20]; }, m = ALL.map((l) => rate('medio', l)[0]);
  assert.ok(m[0] > 0.5); assert.ok(rate('nuovo', 0)[1] > 0.5); assert.ok(m[0] > m[2] + 0.25 && m[2] >= m[4] - 0.05, m.join(' '));
  for (const [i, g] of GOALS.fast.entries()) if (i) g.forEach(([, n], j) => assert.ok(n > GOALS.fast[i - 1][j][1])); for (const k of ['warn', 'grace']) for (let i = 1; i < LEVELS; i++) assert.ok(BURSTS[i][k] < BURSTS[i - 1][k], k); assert.ok(BURSTS[4].n[1] > BURSTS[0].n[1]);
});
test('hammering without looking at the light gets nothing, with two thumbs or with one', () => {
  for (const hz of [3, 4, 5, 6, 8, 12]) for (const l of [0, 2, 4]) for (const one of [false, true]) for (const seed of [1, 2]) { const D = ball(l, seed), n = Math.round(120 / hz); let i = 0; while (!D.over && i++ < 12000) { D.step(DT); if (i % n === 0) hit(D, !one && i % (2 * n) ? 'L' : 'R'); } assert.ok(D.over); assert.equal(D.y.stars, 0, `${hz} a second, level ${l + 1}: ${D.y.points}`); assert.equal(D.y.c.stops, 0); }
});
test('one thumb and then the other is a whole blow; the same hand, or both together, half of one, and nothing is broken', () => {
  const D = ball(); green(D); flurry(D, 0.2, { n: 4 }); assert.equal(D.b.fill, 4); assert.equal(D.y.c.hits, 4); const last = D.b.hand, run1 = D.y.streak;
  hit(D, last); assert.deepEqual(tags(D.drain()), ['same']); assert.equal(D.b.fill, 4.5); assert.equal(D.y.c.hits, 4); assert.equal(D.y.streak, run1 + 1); wait(D, 0.2); hit(D, other(last)); assert.equal(D.b.fill, 5.5); wait(D, TOGETHER / 2); hit(D, last); assert.equal(D.b.fill, 6, 'two thumbs at once are not two blows');
});
test('a quicker flurry is worth more, up to what a body can do', () => {
  const worth = (gap) => { const D = ball(); green(D); flurry(D, gap); return D.y.points; }, w = [0.4, 0.3, 0.2, 0.125, 0.092].map(worth); for (let i = 1; i < w.length; i++) assert.ok(w[i] > w[i - 1] * 1.05, w.join(' ')); assert.ok(worth(0.05) <= w[4] * 1.1, 'beyond eleven a second nothing more is paid');
});
test('still hands through the whole red are a stop, and the pot is paid when the light turns green again', () => {
  const D = ball(), ev = []; green(D); flurry(D, 0.125); const pot = D.pot, had = D.y.points; assert.equal(D.lamp, 'red'); assert.ok(pot > 0); assert.equal(D.y.c.stops, 0, 'not yet'); D.drain(); green(D, ev);
  assert.equal(D.y.c.stops, 1); assert.equal(D.pot, 0); const e = ev.find((x) => x.ev === 'stop'); assert.ok(e.clean); assert.equal(D.y.points - had, e.pts); assert.equal(D.paid, e.pts); assert.ok(e.pts >= pot);
});
test('a late blow is forgiven for a moment; after that it throws away the pot and the streak, and it is said once', () => {
  const D = ball(), L = BURSTS[0]; green(D); flurry(D); const pot = D.pot, had = D.y.points, run1 = D.y.streak; D.drain(); wait(D, L.grace - 0.05); hit(D, 'L'); assert.deepEqual(D.drain(), [], 'within the grace: nothing'); assert.equal(D.pot, pot); assert.equal(D.y.streak, run1);
  wait(D, 0.1); hit(D, 'R'); const ev = D.drain(); assert.deepEqual(tags(ev), ['red']); assert.ok(ev.some((e) => e.ev === 'lost' && e.pts > 0)); assert.equal(D.pot, 0); assert.equal(D.y.streak, 0); assert.equal(D.y.points, had, 'what the blows have earned stays');
  wait(D, 0.1); hit(D, 'L'); assert.deepEqual(D.drain(), [], 'the same mistake, not another one'); const t = D.t; run(D, () => D.lamp !== 'red'); assert.ok(D.t - t >= STILL - 0.02, 'the light waits for still hands'); green(D); assert.equal(D.y.c.stops, 0);
  const grace = (l) => { const G = ball(l, 2); green(G); flurry(G); G.drain(); wait(G, 0.40); hit(G, 'L'); return G.drain().length; }; assert.equal(grace(0), 0); assert.ok(grace(4) > 0, 'higher up there is less time');
});
test('a flurry that is too slow runs out of time: the streak is gone and there is no stop to be had', () => {
  const D = ball(), ev = []; green(D); flurry(D, 0.2, { n: 3 }); run(D, () => D.lamp === 'red', ev); assert.deepEqual(tags(ev), ['short']); assert.equal(D.y.streak, 0); green(D); assert.equal(D.y.c.stops, 0); assert.ok(D.y.score < 70);
});
test('a false start is an amber that goes back to red: who moves pays, who waits does not', () => {
  const fool = find(1, (D) => D.lamp === 'amber' && D.fake), turn = fool.turn, ev = run(fool, () => fool.turn !== turn); assert.equal(fool.lamp, 'red'); assert.ok(!tags(ev).length); green(fool); assert.ok(fool.y.c.stops > 0, 'it did not cost the stop');
  const D = find(1, (x) => x.lamp === 'amber' && x.fake && x.pot > 0), n = D.y.c.stops; D.drain(); hit(D, 'L'); assert.deepEqual(tags(D.drain()), ['early']); assert.equal(D.lamp, 'red'); assert.equal(D.pot, 0); green(D); assert.equal(D.y.c.stops, n);
  for (let s = 1; s < 20; s++) { const E = ball(0, s); const all = []; while (!E.over) { green(E, all); if (!E.over) flurry(E, 0.125, { ev: all }); } const l = all.filter((e) => e.ev === 'lamp').map((e) => e.lamp); assert.ok(!l.some((x, i) => x === 'amber' && l[i + 1] === 'red'), 'none at the first level'); }
});
test('a flurry with a given hand begins with that one, and the screen lights only its half', () => {
  const D = find(2, (x) => x.lamp === 'green' && x.b.side !== 'A' && !x.b.blows), s = D.b.side; assert.equal(D.next.side, s); hit(D, other(s)); assert.deepEqual(tags(D.drain()), ['swap']); assert.equal(D.b.blows, 0); assert.equal(D.y.streak, 0); hit(D, s); assert.equal(tags(D.drain()).join(), 'perfect'); assert.equal(D.next.side, 'A'); flurry(D, 0.125, { first: other(s) }); assert.equal(D.lamp, 'red'); assert.equal(D.next, null); assert.deepEqual(D.ahead(), []);
});
test('two flurries in a row: a short red, no warning, and both are stops', () => {
  const D = find(4, (x) => x.lamp === 'green' && x.b.more && !x.b.blows), ev = [], n = D.y.c.stops; flurry(D, 0.125, { ev }); assert.equal(D.lamp, 'red'); assert.ok(D.b.twin); const t = D.t; green(D, ev); assert.ok(D.t - t <= BURSTS[4].short + 0.02); assert.ok(!ev.some((e) => e.ev === 'lamp' && e.lamp === 'amber')); assert.equal(D.y.c.stops, n + 1);
});
test('nothing counts before the start, and as a piece of a circuit it keeps its time and leaves the points open', () => {
  const D = ball(); assert.equal(hit(D, 'L'), false); assert.equal(D.y.points, 0); const y = new Tally('circuit', 2); y.add(1, 100); const P = new Fast('fast', { level: 2, seed: 4, part: true, y, len: 14, wait: 1 }), ev = [];
  while (!P.over) { green(P, ev); if (!P.over) flurry(P, 0.125, { ev }); } assert.ok(P.t < 14 + 3, `${P.t}`); assert.ok(!ev.some((e) => e.ev === 'end')); assert.equal(y.over, false); assert.ok(y.points > 1000 && y.c.stops >= 2);
});
test('the same seed and the same thumbs give the same result, however the frames come', () => {
  const blows = []; { const D = play('fast', 4, 'bravo', 7).D; assert.ok(D.y.points > 0); }
  const plays = (pace) => { const D = ball(4, 9), ev = []; let i = 0, on = 0, hand = 'L', turn = -1; while (!D.over) { D.advance(pace(i++)); ev.push(...D.drain()); if (D.turn !== turn) { turn = D.turn; on = D.ticks; if (D.b.side !== 'A') hand = D.b.side; } if (D.lamp === 'green' && D.ticks - on > 30 && i % 2) { D.tell({ k: 'punch', type: 'straight', side: hand }); hand = other(hand); } } return { D, ev }; };
  for (const pace of [() => 1 / 60, (i) => 0.004 + 0.03 * ((i * 7919) % 97) / 97, (i) => (i % 40 ? 1 / 120 : 0.19)]) {
    const { D } = plays(pace), again = ball(4, 9); blows.push(D.tape.length); let j = 0; for (let k = 0; !again.over; k++) { while (j < D.tape.length && D.tape[j][0] === again.ticks) { const [, , type, side, ago] = D.tape[j++]; again.tell({ k: 'punch', type, side, ago }); } again.advance(DT); }
    assert.deepEqual([again.y.points, again.y.stars, again.y.c, again.ticks], [D.y.points, D.y.stars, D.y.c, D.ticks]);
  }
  assert.ok(blows.every((n) => n > 30), blows.join());
});
test('the arms: at eight blows a second each glove meets the leather, none goes through it, through the other glove or into his face', () => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), v = V(), q = new THREE.Quaternion(), pads = { L: gloveGeometry(1).attributes.position, R: gloveGeometry(-1).attributes.position };
  for (const [id, south, hz] of [['p_nino', false, 6], ['p_nino', false, 8], ['p_malik', true, 8], ['p_kenji', false, 8], ['p_rocco', true, 7]]) {
    const A = body(id), a = new Animator(A, { south, seed: 1 }), glow = () => ({ userData: { u: { uGlow: { value: 0 }, uGlowCol: { value: new THREE.Color() } } } }), S = new FastScene({ A: { rig: A.rig, gloveMat: { L: glow(), R: glow() } }, a, scene: { add() {} }, eye: { shake() {} }, fx: { cards: { put() {} } }, sound: null });
    S.mesh = { scale: V(), position: V(), removeFromParent() {}, userData: { ball: { position: V(), rotation: { set() {} }, scale: V() }, skin: { emissive: new THREE.Color() }, glass: { color: new THREE.Color() }, air: { color: new THREE.Color() }, bend() {}, paint() {} } }; S.pose(); // everything but the graphics
    const D = { lamp: 'green', t: 1, since: 0, b: { fill: 1, n: 8, side: 'A', blows: 1 }, done: {} }, dt = 1 / 60, k = S.size, c = V(), far = []; let next = 0.5, side = 'L', back = 0;
    for (let i = 0; i < 150; i++) {
      if (i * dt >= next) { S.hard[side] = 1; S.command({ k: 'punch', side }); side = other(side); next += 1 / hz; } const was = { ...S.fists.t };
      S.step(D, dt, {}); a.update(dt, { act: null, st: 100, stMax: 100, lead: south ? 'R' : 'L', south }, { spot: c.set(0, S.high, S.deep), rig: A.rig }, { look: V(0, S.high, S.deep) }); const p = S.leather.p, hand = {}; c.set(p.x * k, S.high + p.y * k, S.deep + p.z * k); back = Math.min(back, p.z);
      for (const s of 'LR') {
        q.copy(A.rig.q['hand' + s]).multiply(A.rig['glove' + s]); hand[s] = [V().copy(A.rig.p['hand' + s]), V(0, 0, 0.115).applyQuaternion(q).add(A.rig.p['hand' + s])]; let m = 9, face = 9;
        for (let j = 0; j < pads[s].count; j += 5) { v.fromBufferAttribute(pads[s], j).applyQuaternion(q).add(A.rig.p['hand' + s]); face = Math.min(face, v.distanceTo(A.rig.anchor.head)); m = Math.min(m, Math.hypot(v.x - c.x, v.y - c.y, (v.z - c.z) / (1 - 0.24 * S.leather.press)) - BALL * k); }
        assert.ok(m > -0.036, `${id} ${s}: ${(-m * 100).toFixed(1)} cm into the ball`); assert.ok(face > 0.100 * k, `${id} ${s}: a glove ${face.toFixed(3)} m from the middle of his head`); if (S.fists.t[s] >= HIT && was[s] < HIT) far.push(m);
      }
      let gap = 9; for (let x = 0; x <= 8; x++) for (let y = 0; y <= 8; y++) gap = Math.min(gap, v.copy(hand.L[0]).lerp(hand.L[1], x / 8).distanceTo(V().copy(hand.R[0]).lerp(hand.R[1], y / 8))); assert.ok(gap > 0.12, `${id}: the gloves are ${gap.toFixed(3)} m from one another`);
    }
    assert.ok(far.length > 10 && far.every((m) => m < 0.02), `${id}: it does not reach the ball, ${Math.max(...far).toFixed(3)}`); assert.ok(back < -0.10, 'the ball goes'); S.leave();
  }
});
