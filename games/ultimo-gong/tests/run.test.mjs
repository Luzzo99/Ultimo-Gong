// Roadwork: the road, the band, the stride, the breath, and the same taps that give the same run. node --test tests/run.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { exercise } from '../web/src/exercise.js';
import { GOALS } from '../web/src/games.js';
import { LAND, ROADS, Run } from '../web/src/run.js';
import { PEOPLE, play } from './gymbots.mjs';

const DT = 1 / 120, tap = (D, side) => D.command({ k: 'punch', type: 'straight', side });
/** Runs `sec` seconds with a thumb per leg; pace(D) in strides a minute, side(i) which one. Collects what the rules say. */
function run(D, sec, pace = (D) => D.c, side = (i) => (i % 2 ? 'R' : 'L')) {
  let at = Math.max(D.t, D.at || 0.2), i = D.n || 0; const E = [], to = D.t + sec; while (!D.over && D.t < to - 1e-9) { if (D.t >= at && D.t >= 0) { tap(D, side(i++)); at += 60 / pace(D); } D.step(DT); E.push(...D.drain()); } D.n = i; D.at = at; return E;
}
const judged = (E, tag) => E.filter((e) => e.ev === 'judge' && (!tag || e.tag === tag)).length;

test('the road: whole, flat first, a burst last, two alike never touch, and every kind of ground is met', () => {
  for (let l = 0; l < 5; l++) { const met = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const D = new Run('run', { level: l, seed }), R = D.road; assert.equal(R[0].from, 0); assert.equal(R.at(-1).to, ROADS[l].len); assert.equal(R[0].k, 'flat'); assert.equal(R.at(-1).k, 'sprint');
      R.forEach((s, i) => { met.add(s.k); assert.equal(s.c, ROADS[l].pace[s.k]); assert.ok(s.to - s.from > ROADS[l].turn + 1, `${l} ${seed}: ${s.to - s.from}`); if (i) { assert.equal(s.from, R[i - 1].to); assert.notEqual(s.k, R[i - 1].k); } });
    }
    assert.equal(met.size, 4);
  }
});

test('each level asks for more: quicker, a narrower band, changes that come sooner and are announced later', () => {
  for (let l = 1; l < 5; l++) { const a = ROADS[l - 1], b = ROADS[l]; assert.ok(b.len > a.len && b.wide < a.wide && b.even < a.even && b.hold[0] < a.hold[0] && b.see < a.see && b.see > b.turn && b.tick < a.tick); for (const k in a.pace) assert.ok(b.pace[k] > a.pace[k]); }
  for (const L of ROADS) { assert.ok(L.pace.up < L.pace.flat && L.pace.flat < L.pace.down && L.pace.down < L.pace.sprint); assert.ok(L.pace.sprint * (1 + L.wide) < 238, 'four taps a second are always too many'); }
});

test('the band glides to where the next stretch wants it, and the change is told before it comes', () => {
  const D = new Run('run', { level: 2, seed: 5 }), n = D.road[1]; let told = 0, called = 0, was = 0, jump = 0;
  while (D.t < n.to - 0.1) { D.step(DT); for (const e of D.drain()) { if (e.ev === 'ahead' && !told) { told = D.t; assert.equal(e.step, n.k); assert.equal(D.then, n); } if (e.ev === 'call' && e.i === 1) { called = D.t; assert.equal(e.step, n.k); } } if (was) jump = Math.max(jump, Math.abs(D.c - was)); was = D.c; if (D.over) break; }
  assert.ok(called - told > ROADS[2].see - 0.05, `${told} ${called}`); assert.ok(jump < 1.5, `${jump}`); assert.ok(Math.abs(D.c - n.c) < 0.01);
});

test('a stride in the band is perfect, one near it is good, one far from it is bad, and says which way', () => {
  for (const l of [0, 2, 4]) {
    const L = ROADS[l], flat = () => new Run('run', { level: l, seed: 3 }), at = (k) => { const D = flat(), E = run(D, D.road[0].to - 0.4 - D.t, () => L.pace.flat * k); return { D, E, last: E.filter((e) => e.ev === 'judge').at(-1) }; };
    assert.equal(at(1).last.tag, 'perfect'); assert.equal(at(1).last.q, 1); assert.equal(at(1 + L.wide * 0.8).last.tag, 'perfect'); assert.equal(at(1 - L.wide * 0.8).last.tag, 'perfect');
    assert.equal(at(1 + L.wide * 1.5).last.tag, 'good'); assert.equal(at(1 - L.wide * 1.5).last.tag, 'good'); assert.equal(at(1 + L.wide * 2.6).last.tag, 'rush'); assert.equal(at(1 - L.wide * 2.6).last.tag, 'drag'); assert.ok(at(1 + L.wide * 2.6).last.q < 0.3);
  }
});

test('an uneven stride in the band is only good: it is the rhythm that is trained', () => {
  const D = new Run('run', { level: 3, seed: 3 }); let i = 0; const E = run(D, 5, () => ROADS[3].pace.flat * (i++ % 2 ? 1.16 : 0.87)); assert.ok(judged(E, 'uneven') >= 4); assert.equal(E.filter((e) => e.tag === 'uneven').every((e) => e.q > 0.3 && e.q < 1), true);
});

test('the same foot twice is a stumble: nothing for it, the streak is gone, breath and speed with it', () => {
  const D = new Run('run', { level: 1, seed: 3 }); run(D, 5); const { breath, speed } = D; D.breath = 60; const s = D.y.streak; assert.ok(s > 4 && speed > 2 && breath === 100); const last = D.side; let n = 0; while (D.t - D.last < 60 / D.c) { D.step(DT); n++; } D.drain(); tap(D, last);
  const e = D.drain().find((x) => x.ev === 'judge'); assert.equal(e.tag, 'trip'); assert.equal(e.q, 0); assert.equal(D.y.streak, 0); assert.ok(D.breath < 60 && D.speed < speed * 0.6); assert.equal(D.next.side, last === 'L' ? 'R' : 'L');
});

test('metres: a stride is as long as the ground allows, and going faster than the road asks brings hardly any', () => {
  for (const k of ['flat', 'up', 'down', 'sprint']) { const D = new Run('run', { level: 0, seed: 1 }); D.road = [{ k, from: 0, to: 30, c: ROADS[0].pace[k] }, { k: 'flat', from: 30, to: 40, c: 126 }]; run(D, 8); const m = D.metres; D.breath = 100; run(D, 4); const v = (D.metres - m) / 4, want = LAND[k].step * ROADS[0].pace[k] / 60; assert.ok(Math.abs(v / want - 1) < 0.04, `${k} ${v} ${want}`); }
  const far = (k) => { const D = new Run('run', { level: 0, seed: 1 }); D.road = [{ k: 'flat', from: 0, to: 40, c: 126 }]; const go = () => { D.breath = 100; }; for (let i = 0; i < 10; i++) { run(D, 1, () => 126 * k); go(); } return D.metres; }; assert.ok(far(1.8) < far(1) * 1.35);
});

test('breath: back in the band, away outside it, fastest of all on a climb taken too hard', () => {
  const after = (k, pace) => { const D = new Run('run', { level: 1, seed: 1 }); D.road = [{ k, from: 0, to: 40, c: ROADS[1].pace[k] }]; run(D, 5); D.breath = 60; run(D, 3, (D) => D.c * pace); return D.breath - 60; };
  assert.ok(after('flat', 1) > 5); assert.ok(after('down', 1) > after('flat', 1)); assert.ok(after('up', 1) < 0 && after('up', 1) > -6); assert.ok(after('flat', 0.8) < -1); assert.ok(after('flat', 1.3) < after('flat', 0.75)); assert.ok(after('up', 1.3) < after('flat', 1.3) - 3);
});

test('no breath left: the run ends there, and is not finished', () => {
  const D = new Run('run', { level: 0, seed: 4 }), E = run(D, 60, () => 260), end = E.find((e) => e.ev === 'end'); assert.ok(D.over && D.t < 12); assert.equal(end.why, 'breath'); assert.equal(D.y.dropped, true); assert.equal(D.y.stars, 0); assert.equal(D.y.met(GOALS.run[0][2]), false);
});

test('standing still: no metre, no point, and it ends by itself', () => {
  for (let l = 0; l < 5; l++) { const D = new Run('run', { level: l, seed: 2 }); let n = 0, tags = new Set(); while (!D.over && n++ < 9000) { D.step(DT); for (const e of D.drain()) if (e.ev === 'judge') tags.add(e.tag); } assert.ok(D.over); assert.deepEqual([...tags], ['still']); assert.equal(D.metres, 0); assert.equal(D.y.points, 0); assert.equal(D.y.score, 0); assert.equal(D.y.stars, 0); }
  const D = new Run('run', { level: 0, seed: 2 }); run(D, 6); const m = D.metres; let k = 0; while (k++ < 480) D.step(DT); assert.ok(D.metres - m < 4 && D.pace === 0); assert.equal(D.next.side, 'A'); D.drain(); tap(D, 'R'); assert.equal(D.drain()[0].ev, 'step'); // starts again with whichever foot he likes
});

test('hammering, alternating or not, at any pace of a frightened thumb: not one star', () => {
  for (const l of [0, 1, 2, 3, 4]) for (const hz of [4, 5, 6, 8]) for (const side of [undefined, () => 'L']) for (const seed of [1, 2, 3]) { const D = new Run('run', { level: l, seed }); run(D, 90, () => hz * 60, side); assert.ok(D.over); assert.equal(D.y.stars, 0, `${l} ${hz} ${seed}`); }
});

test('a machine that keeps the middle of the band takes the three stars at every level, whatever the road', () => {
  for (let l = 0; l < 5; l++) for (let seed = 1; seed <= 12; seed++) { const D = new Run('run', { level: l, seed }); run(D, 90); assert.equal(D.y.stars, 7, `${l} ${seed} ${D.y.points} ${D.metres} ${D.breath}`); assert.ok(D.y.score > 85); }
});

test('who starts: a beginner gets past the first level, a good player past the fourth', () => {
  const rate = (who, l, g) => { let n = 0; for (let s = 1; s <= 40; s++) n += (play('run', l, PEOPLE[who], s).y.stars >> g) & 1; return n / 40; };
  assert.ok(rate('nuovo', 0, 0) > 0.6); assert.ok(rate('medio', 0, 1) > 0.9); assert.ok(rate('bravo', 3, 0) > 0.5); assert.ok(rate('campione', 4, 0) > 0.6); assert.ok(rate('medio', 4, 0) < 0.2 && rate('nuovo', 2, 0) < 0.2);
});

test('each level asks for more of the same person, and the first is for everybody', () => {
  const stars = (n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1); for (const [who, first] of [['nuovo', 0.6], ['medio', 0.9], ['bravo', 0.95]]) { const rate = ROADS.map((L, l) => { let n = 0; for (let s = 1; s <= 40; s++) n += stars(play('run', l, PEOPLE[who], s).y.stars); return n / 120; }); assert.ok(rate[0] > first, `${who} ${rate}`); for (let l = 1; l < 5; l++) assert.ok(rate[l] <= rate[l - 1] + 0.02, `${who} ${rate}`); assert.ok(rate[0] > rate[4] + 0.25, `${who} ${rate}`); }
});

test('the pulse and the feet become one when the pace is right', () => {
  const D = new Run('run', { level: 0, seed: 6 }); run(D, 5); const off = []; let at = D.last + 60 / D.c, i = D.n; for (let k = 0; k < 360; k++) { if (D.t >= at) { tap(D, i++ % 2 ? 'R' : 'L'); at += 60 / D.c; const u = D.pulse - Math.floor(D.pulse); off.push(Math.min(u, 1 - u)); } D.step(DT); } assert.ok(off.slice(-3).every((x) => x < 0.06), off.join());
});

/** What is left of a run, to be compared. */
const mark = (D) => JSON.stringify([D.over, D.ticks, D.y.points, D.y.score, D.y.stars, D.y.streak, D.metres, D.breath, D.pace, D.climb, D.strides, D.y.dropped]);
test('the same seed and the same taps are the same run, however the pictures fall', () => {
  for (const seed of [2, 9]) for (const l of [0, 3]) {
    const o = { level: l, seed }, A = new Run('run', o), frame = [1 / 60, 1 / 58, 0.041, 0.0071, 1 / 120, 0.033, 0.05]; let f = 0, foot = 0, at = 0.3, k = 1; while (!A.over && f < 9000) { A.advance(frame[f++ % frame.length]); if (A.over) break; if (A.t >= at) { foot ^= 1; k = 1 + 0.1 * Math.sin(f); A.tell({ k: 'punch', type: 'straight', side: foot ? 'L' : 'R', ago: (f % 3) * 0.004 }); at = A.t + 60 / (A.c * k); } }
    assert.ok(A.over && A.tape.length > 20);
    // Played again from the tape, a tick at a time: this is what the server does.
    const B = new Run('run', o); let i = 0; while (!B.over) { while (i < A.tape.length && A.tape[i][0] <= B.ticks) { const [, , type, side, ago] = A.tape[i++]; B.command({ k: 'punch', type, side, ago }); } if (B.over) break; B.advance(DT); if (B.ticks > 20000) break; }
    assert.equal(mark(B), mark(A));
  }
});

test('as a station of a circuit: shorter, with the points of the whole, and it stops without a word', () => {
  const D = exercise('run', { level: 1, seed: 8, len: 14, part: true, y: undefined }); assert.equal(D.road.at(-1).to, 14); run(D, 40); assert.ok(D.over && D.metres > 25); assert.equal(D.next, null);
});

test('the gauges of the exercises keep to themselves: no style of one that reaches another by its name alone', () => {
  const dir = new URL('../web/css/', import.meta.url), css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const alone = new Set([...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(',')).map((x) => /^\s*\.([\w-]+)/.exec(x)?.[1])); for (const name of ['dial', 'band', 'then', 'dot', 'side', 'fword', 'blows', 'pot']) assert.ok(!alone.has(name), `.${name} is styled for everybody`);
});
