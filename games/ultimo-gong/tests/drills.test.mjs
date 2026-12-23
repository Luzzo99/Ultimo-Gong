// The exercises that go by the clock: heavy bag, speed bag, rope, mitts. Run: node --test tests/drills.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Drill, LV } from '../web/src/drills.js';
import { GOALS, LEVELS } from '../web/src/games.js';

const TIMED = ['bag', 'ball', 'rope', 'mitts'], DT = 1 / 120;
const run = (kind, act, { level = 0, seed = 3, south = false } = {}) => {
  const d = new Drill(kind, { level, seed, south }), ev = []; let guard = 0; while (!d.over && guard++ < 120 * 90) { d.step(DT); act(d); ev.push(...d.drain()); } ev.push(...d.drain()); return { d, ev, y: d.y, judged: ev.filter((e) => e.ev === 'judge') };
};
const answer = (d, n) => { if (n.act === 'slip') return d.command({ k: 'dodge', dir: n.side === 'L' ? -1 : 1 }); d.command({ k: 'punch', type: n.type || 'straight', side: n.side === 'B' || n.side === 'A' ? 'L' : n.side }); if (n.side === 'B') d.command({ k: 'punch', type: n.type || 'straight', side: 'R' }); };
/** Off the beat by so much, always. */
const player = (off = 0) => { let last = null; return (d) => { const n = d.next; if (n && n !== last && d.t >= n.at + (n.act === 'slip' ? -0.12 : 0) + off) { last = n; answer(d, n); } }; };

for (const kind of TIMED) for (let level = 0; level < LEVELS; level++) test(`${kind} ${level + 1}: a perfect player gets everything, who does nothing gets nothing, and it ends`, () => {
  const a = run(kind, player(), { level }), b = run(kind, () => {}, { level }), end = a.ev.filter((e) => e.ev === 'end');
  assert.equal(end.length, 1); assert.ok(a.y.score >= 99, `score ${a.y.score}`); assert.equal(a.y.stars, 7, JSON.stringify([a.y.points, a.y.c, GOALS[kind][level]])); assert.deepEqual([end[0].stars, end[0].points, end[0].kind, end[0].level], [7, a.y.points, kind, level]);
  assert.equal(b.y.score, 0); assert.equal(b.y.points, 0); assert.equal(b.y.stars, 0); assert.equal(b.ev.filter((e) => e.ev === 'end').length, 1); assert.ok(b.d.t < LV[kind][level].len + 4); assert.ok(a.y.n > 20, `only ${a.y.n} things to do`);
});
for (const kind of TIMED) test(`${kind}: off the beat is worth less, early or late`, () => { const full = run(kind, player()).y; const l = LV[kind][0], by = (l.good + l.ok) / 2; for (const off of [-by, by]) { const s = run(kind, player(off)).y; assert.ok(s.score > 25 && s.score < 97, `score ${s.score}`); assert.ok(s.points < full.points * 0.95); } });
test('every level goes faster than the one before', () => {
  for (const kind of TIMED) { let was = 0; for (let level = 0; level < LEVELS; level++) { const { y, d } = run(kind, player(), { level }), pace = y.n / d.len; assert.ok(pace > was * 1.03, `${kind} ${level + 1}: ${pace.toFixed(2)} a second after ${was.toFixed(2)}`); was = pace; } }
});
test('the wrong hand is a mistake and breaks the streak, a southpaw gets mirrored calls', () => {
  const w = run('mitts', (d) => { const n = d.next; if (n && d.t >= n.at) d.command({ k: 'punch', type: n.type, side: n.side === 'L' ? 'R' : 'L' }); }); assert.equal(w.y.points, 0); assert.ok(w.judged.every((e) => e.tag === 'wrong' && e.streak === 0));
  const o = new Drill('mitts', { seed: 5 }), s = new Drill('mitts', { seed: 5, south: true }); for (let i = 0; i < 400; i++) { o.step(1 / 60); s.step(1 / 60); } assert.ok(o.notes.length > 3 && o.notes.every((n, i) => n.side !== s.notes[i].side && n.type === s.notes[i].type));
});
test('a tap that counts when the thumb leaves is judged by when it had come down', () => {
  const at = (late, ago) => { const d = new Drill('mitts', { seed: 5 }); let n = null; while (!(n = d.next) || d.t < n.at + late) d.step(DT); d.command({ k: 'punch', type: n.type, side: n.side, ago }); return d.drain().filter((e) => e.ev === 'judge').pop(); };
  assert.equal(at(0.18, 0.18).tag, 'perfect'); assert.notEqual(at(0.18, 0).tag, 'perfect'); assert.equal(at(0, 0.3).tag, 'perfect', 'nor is it worse for having come down early');
});
test('bag: the longer a series stays clean the heavier the blows, and a mistake starts again', () => {
  const { judged } = run('bag', player(), { level: 2 }), kg = judged.map((e) => e.kg); assert.ok(kg.every((x) => x > 60 && x < 900), kg.join()); assert.ok(Math.max(...kg) > kg[0]);
  const a = run('bag', player(), { level: 1 }).y, b = run('bag', player(0.12), { level: 1 }).y; assert.ok(a.c.series > b.c.series || a.c.heavy > b.c.heavy);
});
test('speed bag: it goes faster for who keeps up, and slows down for who does not', () => {
  const up = new Drill('ball', { level: 1, seed: 3 }), act = player(); while (up.t < 14) { up.step(DT); act(up); up.drain(); } const lost = new Drill('ball', { level: 1, seed: 3 }); while (lost.t < 14) { lost.step(DT); lost.drain(); } assert.ok(up.gap < lost.gap * 0.95, `${up.gap} ${lost.gap}`);
  const seen = []; run('ball', (d) => { act.call; seen.push(d.ball()); }); assert.ok(seen.every((b) => Number.isFinite(b.x) && Math.abs(b.x) <= 1.5 && b.knock >= 0));
});
test('rope: mistakes take the breath away, and without breath it is over', () => {
  const none = run('rope', () => {}, { level: 3 }), end = none.ev.find((e) => e.ev === 'end'); assert.equal(end.why, 'breath'); assert.ok(none.d.t < none.d.len, 'before the time is up'); const ok = run('rope', player(), { level: 3 }); assert.equal(ok.ev.find((e) => e.ev === 'end').why, ''); assert.ok(ok.d.breath > 25);
  const half = run('rope', (d) => { const n = d.next; if (n && d.t >= n.at && !n.x) { n.x = 1; d.command({ k: 'punch', type: 'straight', side: n.side === 'R' ? 'R' : 'L' }); } }, { level: 3 }); assert.equal(half.y.c.doubles, 0, 'a double jump takes both thumbs'); assert.ok(half.judged.some((e) => e.tag === 'half'));
});
test('mitts: from the third level she throws too, and nobody avoids a hook by going towards it', () => {
  for (let level = 0; level < LEVELS; level++) { const { ev, y } = run('mitts', player(), { level }), slips = ev.filter((e) => e.ev === 'note' && e.note.act === 'slip'); assert.equal(slips.length > 0, level >= 2); assert.equal(y.c.slips, slips.length); for (const { note: n } of slips) assert.ok(n.tell > 0.5 && n.type !== 'body', 'never one that asks to go low'); }
  const wrong = run('mitts', (d) => { const n = d.next; if (n && n.act === 'slip' && d.t >= n.at - 0.12 && !n.x) { n.x = 1; d.command({ k: 'dodge', dir: n.side === 'L' ? 1 : -1 }); } }, { level: 3 }), J = wrong.judged.filter((e) => e.note.act === 'slip'); assert.ok(J.length > 5 && J.every((e) => (e.q > 0) === (e.note.type === 'straight')), 'as in the ring');
});
test('bag and rope positions stay finite and bounded', () => {
  const seen = { b: [], r: [] }, a = player(0.05); run('bag', (d) => { a(d); seen.b.push(d.bag()); }, { level: 4 }); const c = player(0.02); run('rope', (d) => { c(d); seen.r.push(d.turn()); }, { level: 4 });
  assert.ok(seen.b.every((x) => Number.isFinite(x) && Math.abs(x) < 0.7)); assert.ok(seen.r.every((x) => Number.isFinite(x) && x >= 0 && x <= 1.01));
});
