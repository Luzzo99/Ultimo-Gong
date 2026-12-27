// The full circuit: real exercises one after the other, one tally, one tape. Run: node --test tests/circuit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Circuit, SHARE, TOURS } from '../web/src/circuit.js';
import { CLOCK, exercise } from '../web/src/exercise.js';
import { GOALS, LEVELS, LIVE, Tally } from '../web/src/games.js';
import { DT, rng } from '../web/src/sim.js';
import { T } from '../web/src/text.js';
import { Thumbs } from '../web/src/thumbs.js';
import { human, PEOPLE, play } from './gymbots.mjs';

const EXACT = { beat: 0, slip: 0, rt: 0.3, aim: 0, bait: 0, legs: 0.1, fast: 8 }, levels = [...Array(LEVELS).keys()];
/** Plays with act(circuit), called at every tick, and keeps what happened, with its time. */
const run = (act, o = {}) => { const D = new Circuit('circuit', { seed: 3, ...o }), ev = []; let k = 0; while (!D.over && k++ < 120 * 120) { D.step(DT); for (const e of D.drain()) ev.push({ ...e, t: D.t, ticks: k }); act(D); } for (const e of D.drain()) ev.push(e); return { D, ev, y: D.y, of: (n) => ev.filter((e) => e.ev === n) }; };
const best = (o) => { let h = null; return run((D) => (h ||= human(D, EXACT, 1))(), o); };

test('every level is a round of real exercises, each at its own level or one lower, never the same twice running', () => {
  assert.deepEqual([TOURS[0].stations.length, TOURS[4].stations.length], [3, 5]);
  TOURS.forEach((L, l) => { if (l) assert.ok(L.stations.length >= TOURS[l - 1].stations.length); assert.ok(L.change >= 2 && L.change <= 2.6 && L.clean > 0.7 && L.clean < 0.9);
    L.stations.forEach(([k, row], i) => { assert.ok(CLOCK[k] && k !== 'circuit' && k !== 'run' && !LIVE.includes(k), k); assert.ok(row === l || row === l - 1, `${k} ${row}`); assert.ok(SHARE[k] > 0 && T.tour.ask[k] && T.drills[k].name, k); if (i) assert.notEqual(k, L.stations[i - 1][0]); }); });
  assert.ok(exercise('circuit', { seed: 1 }) instanceof Circuit);
});
for (const level of levels) test(`circuit ${level + 1}: a perfect player gets everything, right-handed or not, who does nothing gets nothing, and it ends`, () => {
  const L = TOURS[level], n = L.stations.length;
  for (const south of [false, true]) { const { D, y, of } = best({ level, south }); assert.equal(y.stars, 7, JSON.stringify([y.points, y.best, y.c.stations, GOALS.circuit[level]])); assert.equal(y.score, 100); assert.deepEqual(D.marks, Array(n).fill(true)); const e = of('end'); assert.equal(e.length, 1); assert.deepEqual([e[0].kind, e[0].level, e[0].points, e[0].stars, e[0].why], ['circuit', level, y.points, 7, '']); assert.equal(y.best, y.n, 'the streak goes on from one station to the next'); }
  const idle = run(() => {}, { level }); assert.deepEqual([idle.y.points, idle.y.score, idle.y.stars, idle.of('end').length], [0, 0, 0, 1]); assert.deepEqual(idle.D.marks, Array(n).fill(false)); assert.ok(idle.D.t < L.work * n + L.change * (n - 1) + 3 * n, `${idle.D.t} s`);
});
test('stations are told in order: done, then the next one, then its first moment, as long after as the row says', () => {
  for (const level of levels) { const L = TOURS[level], { ev, of } = best({ level }), n = L.stations.length, told = ev.filter((e) => ['done', 'station', 'go', 'end'].includes(e.ev));
    assert.deepEqual(told.map((e) => e.ev), [...Array(n - 1).fill(['done', 'station', 'go']).flat(), 'done', 'end']); assert.deepEqual(of('station').map((e) => [e.kind, e.i, e.of]), L.stations.slice(1).map(([k], i) => [k, i + 1, n]));
    of('go').forEach((e, i) => { assert.ok(Math.abs(e.t - of('done')[i].t - L.change) < 0.03, `${e.t - of('done')[i].t} s`); }); of('done').forEach((e, i) => { assert.equal(e.kind, L.stations[i][0]); assert.ok(e.clean && e.pts > 0); });
    for (const s of of('station')) assert.ok(!ev.some((e) => e.ev === 'judge' && e.ticks >= s.ticks && e.t < s.t + 1.5), 'nothing to hit while he is still reading'); }
});
test('the countdown runs down to the first moment without a jump, and says which station it is about', () => {
  let was = null, waits = 0; const h = { act: null }, L = TOURS[2]; run((D) => { (h.act ||= human(D, EXACT, 1))(); const now = { left: D.left, due: D.due, p: D.p }; if (was && D.left > 0 && was.left > 0) { assert.ok(Math.abs(was.left - D.left - DT) < 1e-6, `${was.left} ${D.left}`); assert.equal(now.due, was.due); } if (was && !was.left && D.left > 0) { waits++; assert.ok(Math.abs(D.left - L.change) < 0.02); assert.equal(D.due, was.due + 1); } if (was) assert.ok(D.p >= was.p - 1e-9 && D.p <= 1); was = now; }, { level: 2 }); assert.equal(waits, L.stations.length - 1);
});
test('between two stations nobody listens: a thumb that goes on tapping loses nothing', () => {
  const answers = [], h = { a: null, b: null }, a = run((D) => { (h.a ||= human(D, EXACT, 1))(); }, { level: 4 }), b = run((D) => { (h.b ||= human(D, EXACT, 1))(); if (D.left > 0.25 && D.i + D.due > 0) for (const c of [{ k: 'punch', type: 'straight', side: 'L' }, { k: 'punch', type: 'hook', side: 'R' }, { k: 'dodge', dir: 1 }, { k: 'guard', on: true }, { k: 'move', x: 1, y: 0 }]) answers.push(D.command(c)); }, { level: 4 });
  assert.ok(answers.length > 500 && answers.every((x) => !x)); assert.deepEqual([b.y.points, b.y.best, b.y.n, b.D.marks], [a.y.points, a.y.best, a.y.n, a.D.marks]);
});
test('a station is clean for its own work: the ones before and after do not count', () => {
  let h = null; const { D, y, of } = run((D) => { h ||= human(D, EXACT, 1); if (D.i !== 1) h(); }, { level: 2 }); assert.deepEqual(D.marks, [true, false, true, true]); assert.equal(y.c.stations, 3); assert.deepEqual(of('done').map((e) => e.clean), D.marks); assert.equal(of('done')[1].q, 0); assert.equal(of('done')[1].pts, 0); assert.equal(of('done')[2].q, 1);
});
test('without breath the rope is lost, not the circuit', () => {
  let h = null; const { D, y, ev, of } = run((D) => { h ||= human(D, EXACT, 1); if (D.station.kind !== 'rope') return h(); if (D.station.breath > 9 && D.station.t > 0) D.station.breath = 9; }, { level: 3 });
  const S = TOURS[3].stations, i = S.findIndex(([k]) => k === 'rope'), rope = of('done')[i]; assert.equal(rope.clean, false); assert.ok(ev.filter((e) => e.ev === 'judge' && e.ticks <= rope.ticks).length < 6, 'before its time is up'); assert.equal(D.marks.length, S.length); assert.ok(D.marks.every((m, j) => m === (j !== i))); assert.ok(!y.dropped); assert.equal(of('end')[0].why, '');
});
test('a perfect station brings about the same, whichever it is', () => {
  for (const level of levels) { const pts = {}; for (const [k, row] of TOURS[level].stations) for (let seed = 1; seed <= 6; seed++) { const y = new Tally('circuit', level), D = new CLOCK[k](k, { level: row, seed, y, part: true, len: TOURS[level].work, wait: 1 }), h = human(D, EXACT, 1); y.pay = (w) => { y.points += w; return w; }; while (!D.over) { D.step(DT); h(); } (pts[k] ||= []).push(y.points * SHARE[k]); }
    const v = Object.values(pts).map((p) => p.reduce((a, b) => a + b, 0) / p.length); assert.ok(Math.max(...v) < Math.min(...v) * 1.6, `level ${level + 1}: ${Object.keys(pts)} ${v.map(Math.round)}`); }
});

/** Frames of every length, the commands at the ticks where they were given. */
const again = (D, tape, r) => { let i = 0; while (!D.over) { while (i < tape.length && tape[i][0] === D.ticks) { const [, k, a, b, ago] = tape[i++]; D.tell(k === 'p' ? { k: 'punch', type: a, side: b, ago } : { k: 'dodge', dir: a }); } const far = i < tape.length ? tape[i][0] - D.ticks : 99; D.advance(DT * Math.min(far, 1 + Math.floor(r() * 9))); } return D; };
const sum = (D) => ({ ...D.y.result, best: D.y.best, n: D.y.n, sum: D.y.sum, c: { ...D.y.c }, marks: D.marks, ticks: D.ticks });
test('the same seed and the same tape give the same circuit, whatever the pace of the pictures', () => {
  for (const [level, who] of [[0, 'nuovo'], [2, 'medio'], [4, 'bravo'], [4, 'campione']]) for (const south of [false, true]) {
    const o = { level, seed: 41 + level, south }, r = rng(level * 7 + 5), D = new Circuit('circuit', o), h = human(D, PEOPLE[who], 9); while (!D.over) { D.advance(0.004 + r() * 0.045); h(); }
    assert.ok(D.tape.length > 25, `${D.tape.length} commands`); const a = sum(D), copy = JSON.parse(JSON.stringify(D.tape)); assert.deepEqual(sum(again(new Circuit('circuit', o), copy, rng(1))), a); assert.deepEqual(sum(again(new Circuit('circuit', o), copy, rng(77))), a);
  }
  assert.notDeepEqual(sum(best({ level: 2, seed: 1 }).D), sum(best({ level: 2, seed: 2 }).D));
});
test('the picture between two ticks belongs to the station too', () => { const D = new Circuit('circuit', { seed: 3 }); D.advance(3.2); const a = D.station.shown; D.advance(DT * 0.4); assert.ok(D.station.shown > a && D.station.shown < a + DT); });
test('hammering, with any hand and any blow, never gets a star nor a clean station', () => {
  for (const level of [0, 2, 4]) for (const hz of [4, 5, 6, 8]) for (const both of [true, false]) for (const type of ['straight', 'hook']) for (const seed of [1, 2, 3]) { const n = Math.round(120 / hz); let i = 0; const { y } = run((D) => { if (++i % n === 0) D.command({ k: 'punch', type, side: both && i % (2 * n) ? 'L' : 'R' }); }, { level, seed }); assert.deepEqual([y.stars, y.c.stations], [0, 0], `${hz} a second, level ${level + 1}: ${y.points}`); }
});
test('levels: the first is for everybody, the last can still be won', () => {
  const N = 40, rate = (level, who, bit) => [...Array(N)].filter((_, s) => play('circuit', level, who, s + 1).y.stars & bit).length / N;
  assert.ok(rate(0, 'nuovo', 1) > 0.5); assert.ok(rate(0, 'medio', 1) > 0.9); assert.ok(rate(0, 'medio', 2) > 0.7); assert.ok(rate(4, 'campione', 1) > 0.9 && rate(4, 'campione', 2) > 0.8 && rate(4, 'campione', 4) > 0.6); assert.ok(rate(4, 'medio', 1) < 0.35);
});
test('a thumb that is still down when the glass changes throws nothing when it lifts', () => {
  const out = [], H = new Thumbs((c) => out.push(c)); H.lay(390, 844); H.down(1, 280, 600, 1000); H.down(2, 80, 600, 1010); H.tick(1150); H.move(2, 120, 580, 1170); H.tick(1180); assert.ok(H.busy && H.go[0] > 0); H.clear(); assert.ok(!H.busy); assert.deepEqual(out.at(-1), { k: 'move', x: 0, y: 0 }); const n = out.length; // what input.release() does at every station
  H.move(1, 240, 560, 1200); H.up(1, 1210); H.move(2, 160, 580, 1205); H.up(2, 1220); H.tick(1400); assert.equal(out.length, n); H.down(3, 280, 600, 1500); H.up(3, 1550); assert.equal(out.at(-1).k, 'punch', 'and the next touch counts at once');
});
