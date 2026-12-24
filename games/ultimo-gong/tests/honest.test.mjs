// Nothing for nothing: whoever does nothing, or goes on doing the same thing without looking, takes no star and learns nothing. Every case here is one that somebody
// found by trying to cheat. Run: node --test tests/honest.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { exercise } from '../web/src/exercise.js';
import { KINDS, LEVELS } from '../web/src/games.js';
import { Sparring } from '../web/src/sparring.js';
import { rng } from '../web/src/sim.js';
import { worked } from '../web/src/stats.js';
import { BODY, make, SIZE } from './gymbots.mjs';

const DT = 1 / 120, ALL = [...Array(LEVELS).keys()], punch = (side) => ({ k: 'punch', type: 'straight', side }), other = (s) => (s === 'L' ? 'R' : 'L');
/** The exercise from one end to the other; act(D) after every tick. */
function through(kind, level, seed, act = () => {}) {
  const D = make(kind, { level, seed }); let k = 0; while (!D.over && k++ < 120 * 130) { if (D.m) D.step(DT); else { D.advance ? D.advance(DT) : D.step(DT); D.drain(); } if (!D.over) act(D); } assert.ok(D.over, `${kind} does not end`); return D.y;
}

for (const kind of KINDS) test(`${kind}: hands down from the first bell to the last, no star and nothing learned`, () => {
  for (const level of ALL) for (const seed of [1, 2, 3]) { const y = through(kind, level, seed); assert.equal(y.stars, 0, `${level} ${seed}: stars ${y.stars}`); assert.ok(y.score <= 2, `${level} ${seed}: score ${y.score}`); assert.ok(worked(y.score) <= 0.1); }
});

test('reflexes and defence: one good answer and then the air is not a good exercise', () => {
  for (const kind of ['dodge', 'block']) for (const level of [0, 2, 4]) {
    let done = 0; const y = through(kind, level, 1, (D) => {
      const m = D.m; if (D.y.sum > 0) { if (!m.p.act) m.punch('straight', (done++ & 1) ? 'L' : 'R'); return; }
      const a = m.f.act, left = a && a.k === 'punch' && !a.done && !a.feint ? a.hit - a.t : 9; if (kind === 'dodge') { if (left < 0.2 && !m.p.act) m.evade(D.now.side === 'L' ? 1 : -1); } else m.guard(left < 0.12);
    });
    assert.ok(done > 8, `${kind} ${level}: ${done}`); assert.ok(y.score < 40, `${kind} ${level}: score ${y.score}`); assert.equal(y.stars, 0);
  }
});
test('reflexes and defence: a guard kept up from the first bell to the last teaches next to nothing, and one touch wakes it up', () => {
  for (const kind of ['dodge', 'block']) for (const level of ALL) for (const seed of [1, 2, 3]) { const y = through(kind, level, seed, (D) => D.m.guard(true)); assert.equal(y.stars, 0); assert.ok(y.score <= 12, `${kind} ${level} ${seed}: score ${y.score}`); }
  for (const level of ALL) { // guard always up, and the answer on every mitt that opens: that is work
    const y = through('block', level, 2, (D) => { const N = D.now; if (N && N.k === 'open' && N.t > 0.3 && !D.m.p.act) D.m.punch('straight', N.side); D.m.guard(true); }); assert.ok(y.score > 45, `guard and answers, level ${level + 1}: score ${y.score}`);
  }
});
test('fast bag: one thumb alone opens nothing, however quick it is', () => {
  for (const level of ALL) for (const rate of [5, 6, 8]) for (const seed of [1, 2, 3, 4]) {
    let at = 0, was = ''; const y = through('fast', level, seed, (D) => {
      if (D.lamp !== 'green') { was = ''; return; } if (!was) { was = D.b.side === 'A' ? 'L' : D.b.side; at = D.t + 0.3; } if (D.t >= at) { D.command(punch(was)); at += 1 / rate; }
    });
    if (level) assert.equal(y.stars & 5, 0, `level ${level + 1}, ${rate} a second, seed ${seed}: ${y.points} points, ${y.c.stops} stops`); assert.ok(y.best < 20, `streak ${y.best}`);
  }
});
test('circuit: one thumb at the fast bag is not a streak for the whole tour', () => {
  for (const level of [3, 4]) for (let seed = 1; seed <= 6; seed++) {
    let at = 0; const y = through('circuit', level, seed, (D) => { const F = D.station; if (!F || F.kind !== 'fast' || D.left > 0 || F.lamp !== 'green') return; if (D.t >= at) { D.command(punch(F.b.side === 'A' ? 'L' : F.b.side)); at = D.t + 1 / 7; } });
    assert.ok(y.best < 30, `level ${level + 1}, seed ${seed}: streak ${y.best}`); assert.equal(y.stars, 0);
  }
});

test('run and rope: out of breath half way is half of the work, and hammering until the breath is gone teaches next to nothing', () => {
  for (const level of ALL) { let side = 'L', at = 0.3; const y = through('run', level, 3, (D) => { if (D.t >= at) { D.command(punch(side)); side = other(side); at += 1 / 9; } }); assert.ok(y.score <= 6, `level ${level + 1}: score ${y.score}`); assert.equal(y.stars, 0); }
  let D = exercise('run', { level: 0, seed: 3 }), side = 'L', at = 0.3; while (!D.over) { if (D.t >= at) { D.command(punch(side)); side = other(side); at += 60 / D.c; } D.step(DT); D.drain(); if (D.t > D.len / 2) D.breath = -9; } assert.ok(D.t < D.len * 0.6 && D.y.score > 35 && D.y.score < 60, `half of a good run: ${D.y.score}`);
  D = exercise('rope', { level: 2, seed: 3 }); let k = 0; while (!D.over && k++ < 120 * 90) { D.advance ? D.advance(DT) : D.step(DT); D.drain(); if (k % 7 === 0) D.command(punch(k % 14 ? 'L' : 'R')); } assert.ok(D.y.score <= 12, `rope: ${D.y.score}`);
});

test('run: a few good strides and then a tap now and then are not a run', () => {
  for (const level of ALL) for (const [n, every] of [[2, 1.6], [3, 1.6], [8, 1.6], [4, 2.4], [2, 1.45]]) { let side = 'L', at = 0.3, i = 0; const y = through('run', level, 5, (D) => { if (D.t >= at) { D.command(punch(side)); side = other(side); at = D.t + (i++ < n ? 60 / D.c : every); } }); assert.ok(y.score <= 20, `level ${level + 1}, ${n} strides then one every ${every} s: score ${y.score}`); assert.equal(y.stars, 0); }
});

const player = { id: 'p_nino', ...BODY };
const round = (level, seed, act) => { const D = new Sparring('spar', { level, seed, player, size: SIZE }); let k = 0; while (!D.over && k++ < 120 * 90) { D.step(DT); if (!D.over && D.t > 0) act(D.m, D); } return D.y; };
test('sparring: a rhythm of dodge, left, right, without ever looking at the mate, wins nothing from the second level on', () => {
  for (const wobble of [0, 0.3]) {
    let first = 0, counters = 0, n = 0; for (const level of [1, 2, 3, 4]) for (let seed = 1; seed <= 8; seed++) {
      const r = rng(seed * 31), WAIT = [0.30, 0.25, 0.45]; let i = 0, at = 0.2; const y = round(level, seed, (m, D) => { m.move(0, 1); if (D.t < at) return; const s = i++ % 3; if (!s) m.evade(1); else m.punch('straight', s === 1 ? 'L' : 'R'); at += WAIT[s] * (1 + wobble * (r() * 2 - 1)); });
      n++; if (y.stars & 1) first++; if (y.stars & 2) counters++;
    }
    assert.ok(first / n < 0.2, `first star ${first} of ${n}`); assert.ok(counters / n < 0.1, `counters ${counters} of ${n}`);
  }
});
test('sparring: gloves up for the whole round take few blows and win no star', () => {
  for (const level of ALL) for (let seed = 1; seed <= 4; seed++) { const y = round(level, seed, (m) => m.guard(true)); assert.equal(y.stars, 0, `${level} ${seed}`); assert.ok(y.score < 20, `score ${y.score}`); }
});
test('roadwork: a double tap on the same instant does not run backwards', () => {
  for (const level of ALL) {
    const D = exercise('run', { level, seed: 2 }); let at = 0.3, side = 'L', was = 0; while (!D.over) { if (D.t >= at) { D.command(punch(side)); D.command(punch(side)); side = other(side); D.command(punch(side)); side = other(side); at += 60 / D.c; } D.step(DT); D.drain(); assert.ok(D.pace >= 0 && D.speed >= 0, `pace ${D.pace}, speed ${D.speed}`); assert.ok(D.metres >= was - 1e-9, `${was} -> ${D.metres}`); was = D.metres; }
  }
});
