// The second lesson, played without a screen: every step can be passed with the gestures it asks for, and not without them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { obey, Spar, STEPS } from '../web/src/spar.js';
import { Thumbs } from '../web/src/thumbs.js';
import { T } from '../web/src/text.js';

const F = 1 / 60, plain = { stats: { power: 0, speed: 0, wind: 0, chin: 0 }, perks: {} };
/** Goes through the lesson from step `from`; act(S, step, note) plays one frame. Returns what was seen. */
function play({ from = 'hello', to = '', act, south = false, size = { p: 1, f: 0.915 }, player = plain, max = 60 }) {
  const S = new Spar({ player, south, size }), seen = [], bad = []; S.i = STEPS.findIndex((x) => x.id === from) - 1; S.next(); let note = {}, t = 0;
  for (; t < max; t += F) {
    for (const e of S.step(F)) { if (e.ev === 'lesson') { seen.push(e.id); note = { t: 0 }; S.m.guard(false); S.m.move(0, 0); } if (e.ev === 'lessonAgain') { bad.push(e.why); note = { t: 0, again: (note.again || 0) + 1 }; } if (e.ev === 'lessonEnd') return { S, seen, bad, t, end: true }; }
    if (to && seen.at(-1) === to) return { S, seen, bad, t };
    if (!S.ok) { note.t += F; act(S, S.s, note); }
  }
  return { S, seen, bad, t };
}
const left = (m) => { const a = m.f.act; return a && a.k === 'punch' && !a.done ? a.hit - a.t : null; };
/** Somebody who does what Ada says, `late` seconds later than he could. */
const good = (late = 0) => (S, s, n) => {
  const { m } = S, { p, f } = m, l = left(m), once = (k, f2) => { if (!n[k]) { n[k] = true; f2(); } };
  if (s.tap) return S.tap();
  if (S.mark) { const x = S.mark.x - p.x, z = S.mark.z - p.z, d = Math.hypot(x, z) || 1, sx = (f.x - p.x) / m.gap, sz = (f.z - p.z) / m.gap; return m.move((-x * sz + z * sx) / d, (x * sx + z * sz) / d); }
  if (s.id === 'side') once('go', () => { m.slip(1); setLong(S, 1); }); if (s.id === 'weave') { once('a', () => m.slip(-1)); if (n.t > 0.12) once('b', () => m.slip(1)); }
  if (s.id === 'duck' && l !== null && l < 0.20) once('go', () => m.duck(true)); if (s.id === 'low' && l !== null && l < 0.7) m.guard(true, true);
  if (s.id === 'pivot') { once('go', () => m.pivot(1, true)); if (n.t > 0.5 + late) once('hit', () => m.punch('straight', 'R')); }
  if (s.id === 'counter') { if (l !== null && l < 0.20) once('go', () => m.slip(1)); if (S.open > 0 && S.open < 1.4 - late) once('hit', () => m.punch('straight', 'R')); }
};
const setLong = (S, dir) => { const m = S.m, go = m.stepInput.bind(m); let n = 0; m.stepInput = () => { if (++n === 8) { m.slip(dir, true); m.stepInput = go; } go(); }; }; // the same flick going on

test('the second lesson can be finished at the first attempt, whatever the body and the stance', () => {
  for (const o of [{}, { south: true }, { size: { p: 1.016, f: 0.915 } }, { size: { p: 0.966, f: 0.915 }, south: true }, { player: { stats: { power: 10, speed: 10, wind: 10, chin: 10 }, perks: {} } }]) {
    const r = play({ ...o, act: good() }); assert.ok(r.end, `stuck at ${r.seen.at(-1)} (${r.bad})`); assert.deepEqual(r.seen, STEPS.map((s) => s.id)); assert.deepEqual(r.bad, []); assert.ok(r.t < 45, `${r.t} s`);
  }
});
test('and there is time to think: the answers after a pivot and a slip may come late', () => { const r = play({ from: 'pivot', to: 'bye', act: good(0.55) }); assert.deepEqual(r.bad, []); assert.equal(r.seen.at(-1), 'bye'); });
test('whoever stands still learns why, and gets another go', () => {
  for (const [id, why] of [['duck', ['late']], ['low', ['late']], ['counter', ['late']]]) { const r = play({ from: id, max: 14, act: () => {} }); assert.equal(r.seen.at(-1), id); assert.ok(r.bad.length >= 3, id + r.bad); assert.ok(r.bad.every((x) => why.includes(x)), `${id}: ${r.bad}`); }
});
test('the wrong answer does not pass', () => {
  const high = play({ from: 'low', max: 12, act: (S) => S.m.guard(true, false) }); assert.equal(high.seen.at(-1), 'low'); assert.ok(high.bad.length && high.bad.every((x) => x === 'high'), String(high.bad));
  const early = play({ from: 'duck', max: 12, act: (S, s, n) => { const l = left(S.m); if (l !== null && l < 0.85 && !n.go) { n.go = 1; S.m.duck(); } } }); assert.equal(early.seen.at(-1), 'duck'); assert.ok(early.bad.length && early.bad.every((x) => x === 'early'), String(early.bad));
  const mute = play({ from: 'counter', max: 14, act: (S, s, n) => { const l = left(S.m); if (l !== null && l < 0.2 && !n.go) { n.go = 1; S.m.slip(1); } } }); assert.ok(mute.bad.length && mute.bad.every((x) => x === 'slow'), String(mute.bad));
  const front = play({ from: 'pivot', max: 8, act: (S, s, n) => { if (!n.go && n.t > 0.3) { n.go = 1; S.m.punch('straight', 'R'); } } }); assert.equal(front.seen.at(-1), 'pivot');
});
test('nobody gets hurt, nobody runs out of breath, nobody leaves the taped square', () => {
  const r = play({ max: 30, from: 'walk', to: 'none', act: (S, s, n) => { const m = S.m; m.move(Math.sin(n.t), Math.cos(n.t * 0.7)); if (Math.floor(n.t * 6) !== n.k) { n.k = Math.floor(n.t * 6); m.punch(['straight', 'hook', 'upper', 'body'][n.k % 4], n.k % 2 ? 'L' : 'R'); } assert.ok(m.p.hp > m.p.max * 0.9 && m.f.hp > m.f.max * 0.9 && m.phase === 'fight' && !(m.p.act && m.p.act.k === 'gasp')); assert.ok(Math.abs(m.p.x) <= 2.7 && Math.abs(m.p.z) <= 2.7); } });
  assert.equal(r.end, undefined);
});
test('the gestures on the screen are the ones that work: thumbs to commands to lesson', () => {
  const S = new Spar({ player: plain, size: { p: 1, f: 0.915 } }), H = new Thumbs((c) => obey(S.m, c, -24)); S.i = STEPS.findIndex((x) => x.id === 'side') - 1; S.next(); let now = 1000, id = 0;
  const run = (s) => { for (let k = 0; k < s * 60; k++) { now += 1000 / 60; H.tick(now); S.step(F); } }, flick = (list, stay) => { const f = list.map(([side, dx, dy]) => ({ id: ++id, side, dx, dy, x: side === 'L' ? 80 : 300, y: 600 })); for (const q of f) H.down(q.id, q.x, q.y, now, q.side); for (let k = 1; k <= 4; k++) { run(F); for (const q of f) H.move(q.id, q.x + (q.dx * k) / 4, q.y + (q.dy * k) / 4, now); } if (!stay) for (const q of f) H.up(q.id, now); return f; };
  const until = (l) => { for (let k = 0; k < 600 && !(left(S.m) !== null && left(S.m) < l); k++) run(F); };
  run(0.3); flick([['R', 90, 3]]); run(1.5); assert.equal(S.s.id, 'duck'); until(0.24); flick([['L', 0, 50], ['R', 0, 50]]); run(1.8); assert.equal(S.s.id, 'low'); until(0.8); const two = flick([['L', 0, 50], ['R', 0, 50]], true); run(1.0); assert.equal(S.ok, true); for (const q of two) H.up(q.id, now); run(1.3);
  assert.equal(S.s.id, 'weave'); flick([['L', -46, 2]]); run(0.05); flick([['R', 46, 2]]); run(1.6); assert.equal(S.s.id, 'pivot'); flick([['L', 50, 2], ['R', 50, 2]]); run(0.5); H.down(99, 300, 600, now, 'R'); run(0.05); H.up(99, now); run(1.7); assert.equal(S.s.id, 'counter');
  until(0.24); flick([['R', 46, 2]]); run(0.3); H.down(98, 300, 600, now, 'R'); run(0.05); H.up(98, now); run(1.8); assert.equal(S.s.id, 'bye');
});
test('Ada has an answer to everything the rules ask of an opponent', () => {
  const ada = new Spar({ player: plain, size: { p: 1, f: 0.915 } }).ada, asked = new Set([...readFileSync(new URL('../web/src/sim.js', import.meta.url), 'utf8').matchAll(/\bai\.(\w+)\(/g)].map((x) => x[1]));
  assert.ok(asked.size >= 8, String([...asked])); for (const k of asked) assert.equal(typeof ada[k], 'function', k);
});
test('every step has its words, for thumbs and for both keyboards', () => {
  for (const s of STEPS) { assert.ok(T.legs.steps[s.id], s.id); if (s.tap) continue; assert.ok(s.show, s.id); for (const o of [T.legs.how, T.legs.keys.gloves, T.legs.keys.legs]) { assert.ok(o[s.id], s.id); if (s.then) assert.ok(o[s.id + '2'], s.id); } if (s.then) assert.ok(T.legs.then[s.id]); }
});
