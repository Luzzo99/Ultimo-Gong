// Ada's lesson, played without a screen: every step can be passed with the gestures it asks for, and not without them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { obey, Spar, STEPS } from '../web/src/spar.js';
import { pad, Thumbs } from '../web/src/thumbs.js';
import { T } from '../web/src/text.js';

const F = 1 / 60, plain = { stats: { power: 0, speed: 0, wind: 0, chin: 0 }, perks: {} };
/** Goes through the lesson from step `from`; act(S, step, note) plays one frame. Returns what was seen. */
function play({ from = 'hello', to = '', act, south = false, size = { p: 1, f: 0.915 }, player = plain, max = 90 }) {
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
  if (s.want && n.t > 0.4 + late && Math.floor(n.t * 1.2) !== n.k) { n.k = Math.floor(n.t * 1.2); m.punch(...s.want); }
  if (s.guard && l !== null && l < 0.7) m.guard(true); if (s.low && l !== null && l < 0.7) m.guard(true, true);
  if (s.foe && s.dir && l !== null && l < 0.20) once('go', () => m.evade(s.dir));
  if (s.id === 'counter' && S.open > 0 && S.open < 1.4 - late) once('hit', () => m.punch('straight', 'R'));
  if (s.id === 'pivot') { if (n.t < 0.3) m.move(0, 1); once('go', () => m.pivot(1)); if (n.t > 0.55 + late) once('hit', () => m.punch('straight', 'R')); }
};

test('the lesson can be finished at the first attempt, whatever the body and the stance', () => {
  for (const o of [{}, { south: true }, { size: { p: 1.016, f: 0.915 } }, { size: { p: 0.966, f: 0.915 }, south: true }, { player: { stats: { power: 10, speed: 10, wind: 10, chin: 10 }, perks: {} } }]) {
    const r = play({ ...o, act: good() }); assert.ok(r.end, `stuck at ${r.seen.at(-1)} (${r.bad})`); assert.deepEqual(r.seen, STEPS.map((s) => s.id)); assert.deepEqual(r.bad, [], JSON.stringify(o)); assert.ok(r.t < 60, `${r.t} s`);
  }
});
test('and there is time to think: the answers after a pivot and a dodge may come late', () => { const r = play({ from: 'counter', to: 'bye', act: good(0.55) }); assert.deepEqual(r.bad, []); assert.equal(r.seen.at(-1), 'bye'); });
test('whoever stands still learns why, and gets another go', () => {
  for (const [id, why] of [['guard', ['late']], ['right', ['late']], ['left', ['late']], ['low', ['late']], ['counter', ['late']]]) { const r = play({ from: id, max: 14, act: () => {} }); assert.equal(r.seen.at(-1), id); assert.ok(r.bad.length >= 3, id + r.bad); assert.ok(r.bad.every((x) => why.includes(x)), `${id}: ${r.bad}`); }
});
test('the wrong answer does not pass', () => {
  const at = (from, max, before, f) => play({ from, max, act: (S, s, n) => { const l = left(S.m); if (l !== null && l < before && !n.go) { n.go = 1; f(S.m); } } });
  const high = play({ from: 'low', max: 12, act: (S) => S.m.guard(true, false) }); assert.equal(high.seen.at(-1), 'low'); assert.ok(high.bad.length && high.bad.every((x) => x === 'high'), String(high.bad));
  const early = at('right', 12, 0.85, (m) => m.evade(1)); assert.equal(early.seen.at(-1), 'right'); assert.ok(early.bad.length && early.bad.every((x) => x === 'early'), String(early.bad));
  const wrong = at('right', 12, 0.2, (m) => m.evade(-1)); assert.equal(wrong.seen.at(-1), 'right'); assert.ok(wrong.bad.length && wrong.bad.every((x) => x === 'side'), String(wrong.bad));
  const block = play({ from: 'right', max: 12, act: (S) => S.m.guard(true) }); assert.equal(block.seen.at(-1), 'right'); assert.ok(block.bad.every((x) => x === 'guard'), String(block.bad));
  const mute = at('counter', 14, 0.2, (m) => m.evade(1)); assert.ok(mute.bad.length && mute.bad.every((x) => x === 'slow'), String(mute.bad));
  const front = play({ from: 'pivot', max: 8, act: (S, s, n) => { if (!n.go && n.t > 0.3) { n.go = 1; S.m.punch('straight', 'R'); } } }); assert.equal(front.seen.at(-1), 'pivot');
  const hand = play({ from: 'hook', max: 6, act: (S, s, n) => { if (!n.go && n.t > 0.3) { n.go = 1; S.m.punch('hook', 'R'); } } }); assert.equal(hand.seen.at(-1), 'hook');
});
test('nobody gets hurt, nobody runs out of breath, nobody leaves the taped square', () => {
  const r = play({ max: 30, from: 'walk', to: 'none', act: (S, s, n) => { const m = S.m; m.move(Math.sin(n.t), Math.cos(n.t * 0.7)); if (Math.floor(n.t * 6) !== n.k) { n.k = Math.floor(n.t * 6); m.punch(['straight', 'hook', 'upper', 'body'][n.k % 4], n.k % 2 ? 'L' : 'R'); } assert.ok(m.p.hp > m.p.max * 0.9 && m.f.hp > m.f.max * 0.9 && m.phase === 'fight' && !(m.p.act && m.p.act.k === 'gasp')); assert.ok(Math.abs(m.p.x) <= 2.7 && Math.abs(m.p.z) <= 2.7); } });
  assert.equal(r.end, undefined);
});
test('the gestures on the screen are the ones that work: thumbs to commands to lesson', () => {
  const S = new Spar({ player: plain, size: { p: 1, f: 0.915 } }), H = new Thumbs((c) => obey(S.m, c, -24)), A = pad(390, 844, { bottom: 34 }); H.lay(A, 390, 844); S.i = STEPS.findIndex((x) => x.id === 'jab') - 1; S.next(); let now = 1000, id = 0;
  const run = (s) => { for (let k = 0; k < s * 60; k++) { now += 1000 / 60; H.tick(now); S.step(F); } }, on = (b, dx = 0, dy = 0, stay = 0) => { const q = ++id, { x, y } = A[b]; H.down(q, x, y, now); for (let k = 1; k <= 4; k++) { run(F); H.move(q, x + (dx * k) / 4, y + (dy * k) / 4, now); } run(stay); H.up(q, now); };
  const until = (l) => { for (let k = 0; k < 600 && !(left(S.m) !== null && left(S.m) < l); k++) run(F); }, next = (want) => { for (let k = 0; k < 260 && S.s.id !== want; k++) run(F); assert.equal(S.s.id, want); run(0.3); };
  run(0.3); on('L'); next('cross'); on('R'); next('hook'); on('L', -40, 0); next('upper'); on('R', 3, -42); next('body'); on('R', 0, 40); next('guard'); until(0.7); on('guard', 0, 0, 0.9); next('right'); until(0.22); on('right'); next('left'); until(0.22); on('left'); next('counter');
  until(0.22); on('right', A.R.x - A.right.x, A.R.y - A.right.y); next('low'); until(0.8); on('guard', 0, 36, 1.0); next('pivot'); const w = ++id; H.down(w, 90, 650, now); H.move(w, 90, 604, now); run(0.12); on('right'); H.up(w, now); run(0.3); on('R'); next('bye');
});
test('Ada has an answer to everything the rules ask of an opponent', () => {
  const ada = new Spar({ player: plain, size: { p: 1, f: 0.915 } }).ada, asked = new Set([...readFileSync(new URL('../web/src/sim.js', import.meta.url), 'utf8').matchAll(/\bai\.(\w+)\(/g)].map((x) => x[1]));
  assert.ok(asked.size >= 8, String([...asked])); for (const k of asked) assert.equal(typeof ada[k], 'function', k);
});
test('every step has its words, its button and its key; and nothing asks to duck any more', () => {
  const L = T.lesson, A = pad(390, 844); for (const s of STEPS) { assert.ok(L.steps[s.id], s.id); if (s.tap) continue; assert.ok(s.show.every(([b]) => A[b]) && L.keys[s.id], s.id); if (s.then) assert.ok(L.then[s.id] && s.after && L.keys[s.id + '2'], s.id); }
  for (const w of ['late', 'early', 'slow', 'high', 'guard', 'other', 'side', 'far']) assert.ok(L.why[w], w); assert.ok(!/abbass/i.test(JSON.stringify(T)) && !/due pollici/i.test(JSON.stringify({ ...T, drills: 0 })), 'texts');
});
