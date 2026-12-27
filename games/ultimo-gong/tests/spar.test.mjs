// Ada's lesson, played without a screen: every step can be passed with the gestures it asks for, and not without them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { obey, Spar, STEPS } from '../web/src/spar.js';
import { knobs, rest, Thumbs } from '../web/src/thumbs.js';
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
  if (s.loaded) { if (n.t < 1.3 + late) m.guard(true); else { m.guard(false); once('hit', () => m.punch('straight', 'R')); } return; }
  if (s.want && n.t > 0.4 + late && Math.floor(n.t * 1.2) !== n.k) { n.k = Math.floor(n.t * 1.2); m.punch(s.want[0], S.side); }
  if (s.foe && s.moves && s.moves[0] === 'back' && l !== null && l < 0.20) once('go', () => m.back());
  if (s.guard && l !== null && l < 0.7) m.guard(true); if (s.low && l !== null && l < 0.7) m.guard(true, true);
  if (s.foe && s.dir && l !== null && l < 0.20) once('go', () => m.evade(s.dir));
  if (s.id === 'counter' && S.open > 0 && S.open < 1.4 - late) once('hit', () => m.punch('straight', 'R'));
  if (s.id === 'special' && S.open > 0 && S.open < 2.4 - late) once('hit', () => m.special());
  if (s.id === 'pivot') { if (n.t < 0.3) m.move(0, 1); once('go', () => m.pivot(1)); if (n.t > 0.55 + late) once('hit', () => m.punch('straight', 'R')); }
};

test('the lesson can be finished at the first attempt, whatever the body and the stance', () => {
  for (const o of [{}, { south: true }, { size: { p: 1.016, f: 0.915 } }, { size: { p: 0.966, f: 0.915 }, south: true }, { player: { stats: { power: 10, speed: 10, wind: 10, chin: 10 }, perks: {} } }]) {
    const r = play({ ...o, act: good() }); assert.ok(r.end, `stuck at ${r.seen.at(-1)} (${r.bad})`); assert.deepEqual(r.seen, STEPS.map((s) => s.id)); assert.deepEqual(r.bad, [], JSON.stringify(o)); assert.ok(r.t < 60, `${r.t} s`);
  }
});
test('and there is time to think: the answers after a pivot and a dodge may come late', () => { const r = play({ from: 'counter', to: 'bye', act: good(0.55) }); assert.deepEqual(r.bad, []); assert.equal(r.seen.at(-1), 'bye'); });
test('whoever stands still learns why, and gets another go', () => {
  for (const [id, why] of [['guard', ['late']], ['right', ['late']], ['left', ['late']], ['back', ['late']], ['low', ['late']], ['counter', ['late']], ['special', ['late']]]) { const r = play({ from: id, max: 14, act: () => {} }); assert.equal(r.seen.at(-1), id); assert.ok(r.bad.length >= 3, id + r.bad); assert.ok(r.bad.every((x) => why.includes(x)), `${id}: ${r.bad}`); }
});
test('the wrong answer does not pass', () => {
  const at = (from, max, before, f) => play({ from, max, act: (S, s, n) => { const l = left(S.m); if (l !== null && l < before && !n.go) { n.go = 1; f(S.m); } } });
  const high = play({ from: 'low', max: 12, act: (S) => S.m.guard(true, false) }); assert.equal(high.seen.at(-1), 'low'); assert.ok(high.bad.length && high.bad.every((x) => x === 'high'), String(high.bad));
  const early = at('right', 12, 0.85, (m) => m.evade(1)); assert.equal(early.seen.at(-1), 'right'); assert.ok(early.bad.length && early.bad.every((x) => x === 'early'), String(early.bad));
  const wrong = at('right', 12, 0.2, (m) => m.evade(-1)); assert.equal(wrong.seen.at(-1), 'right'); assert.ok(wrong.bad.length && wrong.bad.every((x) => x === 'side'), String(wrong.bad));
  const block = play({ from: 'right', max: 12, act: (S) => S.m.guard(true) }); assert.equal(block.seen.at(-1), 'right'); assert.ok(block.bad.every((x) => x === 'guard'), String(block.bad));
  const mute = at('counter', 14, 0.2, (m) => m.evade(1)); assert.ok(mute.bad.length && mute.bad.every((x) => x === 'slow'), String(mute.bad));
  const unanswered = at('special', 14, 0.2, (m) => m.evade(1)); assert.ok(unanswered.bad.length && unanswered.bad.every((x) => x === 'slow'), String(unanswered.bad));
  const ordinary = play({ from: 'special', max: 9, act: (S, s, n) => { const l = left(S.m); if (l !== null && l < 0.2 && !n.go) { n.go = 1; S.m.evade(1); } if (S.open > 0 && S.open < 2.4 && !n.hit) { n.hit = 1; S.m.punch('straight', 'R'); } } }); assert.equal(ordinary.seen.at(-1), 'special', 'a plain counter is not the special one');
  const front = play({ from: 'pivot', max: 8, act: (S, s, n) => { if (!n.go && n.t > 0.3) { n.go = 1; S.m.punch('straight', 'R'); } } }); assert.equal(front.seen.at(-1), 'pivot');
  const hand = play({ from: 'hook', max: 6, act: (S, s, n) => { if (!n.go && n.t > 0.3) { n.go = 1; S.m.punch('hook', 'R'); } } }); assert.equal(hand.seen.at(-1), 'hook');
  // The step back: a dodge to the side is not it, nor is walking away; the gathered punch: a plain one is not it.
  const aside = at('back', 12, 0.2, (m) => m.evade(1)); assert.equal(aside.seen.at(-1), 'back'); assert.ok(aside.bad.length && aside.bad.every((x) => x === 'back'), String(aside.bad));
  const walk = play({ from: 'back', max: 12, act: (S) => S.m.move(0, -1) }); assert.equal(walk.seen.at(-1), 'back'); assert.ok(walk.bad.length && walk.bad.every((x) => x === 'back' || x === 'far' || x === 'late'), String(walk.bad));
  const plainPunch = play({ from: 'load', max: 8, act: (S, s, n) => { if (Math.floor(n.t) !== n.k) { n.k = Math.floor(n.t); S.m.punch('straight', 'R'); } } }); assert.equal(plainPunch.seen.at(-1), 'load');
});
test('nobody gets hurt, nobody runs out of breath, nobody leaves the taped square', () => {
  const r = play({ max: 30, from: 'walk', to: 'none', act: (S, s, n) => { const m = S.m; m.move(Math.sin(n.t), Math.cos(n.t * 0.7)); if (Math.floor(n.t * 6) !== n.k) { n.k = Math.floor(n.t * 6); m.punch(['straight', 'hook', 'upper', 'body'][n.k % 4], n.k % 2 ? 'L' : 'R'); } assert.ok(m.p.hp > m.p.max * 0.9 && m.f.hp > m.f.max * 0.9 && m.phase === 'fight' && !(m.p.act && m.p.act.k === 'gasp')); assert.ok(Math.abs(m.p.x) <= 2.7 && Math.abs(m.p.z) <= 2.7); } });
  assert.equal(r.end, undefined);
});
/** Somebody with two thumbs in front of the lesson, from step `from`. do(id): what Ada draws for that step, and nothing else. */
function thumbs(from, south = false) {
  const S = new Spar({ player: plain, south, size: { p: 1, f: 0.915 } }), H = new Thumbs((c) => (c.k === 'empty' ? S.empty() : obey(S.m, c, -24))), A = { ...rest(390, 844, { bottom: 34 }), ...knobs(390, 844, { bottom: 34, top: 59 }) }, o = { S, H, now: 1000, id: 0, why: [], half: 0 }; H.south = south; H.lay(390, 844); H.knobs = { guard: A.guard, dodge: A.dodge, deed: A.deed, last: A.last }; H.shown = { guard: true, dodge: true, deed: '' }; H.twin = false; S.i = STEPS.findIndex((x) => x.id === from) - 1; S.next();
  o.run = (s) => { for (let k = 0; k < s * 120; k++) { o.now += 1000 / 120; H.full = !!S.s?.grit && S.m.ripe(); { const w = H.shown.dodge ? S.m.offers() : null; H.offer(w ? w.k + w.id : '', o.now); } H.tick(o.now); for (const e of S.step(1 / 120)) { if (e.ev === 'lessonWrong' || e.ev === 'lessonAgain') o.why.push(e.why); if (e.ev === 'lessonHalf') o.half++; } } };
  o.flick = (dx = 0, dy = 0, stay = 0, b = 'right') => { const q = ++o.id, { x, y } = A[b]; H.down(q, x, y, o.now); for (let k = 1; k <= 8; k++) { o.run(1 / 120); H.move(q, x + (dx * k) / 8, y + (dy * k) / 8, o.now); } if (stay) o.run(stay); H.up(q, o.now); };
  o.vee = () => { const q = ++o.id, { x, y } = A.right; H.down(q, x, y - 30, o.now); for (const [n, a, b] of [[10, -30, 38], [10, 38, -52]]) for (let k = 1; k <= n; k++) { o.run(1 / 120); H.move(q, x + 2, y + a + ((b - a) * k) / n, o.now); } H.up(q, o.now); };
  o.until = (l) => { for (let k = 0; k < 1200 && !(left(S.m) !== null && left(S.m) < l); k++) o.run(1 / 120); }; o.next = (want) => { for (let k = 0; k < 520 && S.s.id !== want; k++) o.run(1 / 120); assert.equal(S.s.id, want, String(o.why)); o.run(0.3); };
  const on = (b) => { const q = ++o.id; H.down(q, A[b].x, A[b].y, o.now); return q; };
  o.play = (list) => {
    let kept = null; for (const [b, g, s] of list) {
      if (g === 'lean' || g === 'push') { kept = on(b); const [dx, dy] = g === 'push' ? [0, -46] : LEAN[s]; H.move(kept, A[b].x + dx, A[b].y + dy, o.now); o.run(0.12); } else if (g === 'gather') { kept = on(b); o.run(1.05); } else if (g === 'hold') o.flick(0, 0, 0.9, b);
      else if (g === 'twice') { o.flick(0, 0, 0, b); o.run(0.05); o.flick(0, 0, 0.95, b); } else if (g === 'press' || g === 'late') o.flick(0, 0, 0, b); else if (g === 'vee') o.vee(); else if (g === 'answer') o.flick(...(south ? MOVE.tap : MOVE.up)); else o.flick(...(s ? MOVE[g][s] : MOVE[g]), 0, b);
    }
    if (kept) H.up(kept, o.now);
  };
  o.do = (id) => o.play(STEPS.find((x) => x.id === id).show); o.answer = (id) => o.play(STEPS.find((x) => x.id === id).after);
  return o;
}
const H3 = (o) => { o.run(1 / 60); return o.H.shown.deed === 'moverisacca'; };
const MOVE = { tap: [0, 0], up: [0, -56], long: [4, -172], down: [2, 58], slant: { L: [-46, -44], R: [46, -44] }, aside: { L: [-62, 3], R: [62, -3] } }, LEAN = { L: [-44, 0], R: [44, 0], B: [0, 44] };
test('the gestures that Ada draws are the ones that work, for both stances', () => {
  for (const south of [false, true]) {
    const o = thumbs('jab', south); o.run(0.3); for (const [id, then] of [['jab', 'cross'], ['cross', 'hook'], ['hook', 'hookR'], ['hookR', 'upper'], ['upper', 'body'], ['body', 'guard']]) { o.do(id); o.next(then); }
    o.until(0.8); o.do('guard'); o.next('load'); o.flick(); o.run(0.5); assert.deepEqual(o.why.splice(0), ['hold'], 'a tap is not a gathered punch'); o.do('load');
    o.next('right'); o.until(0.24); o.do('right'); o.next('left'); o.until(0.34); o.do('left'); o.next('back'); o.until(0.32); o.do('back'); o.next('counter');
    o.until(0.24); o.do('counter'); for (let k = 0; k < 90 && !o.half; k++) o.run(1 / 120); o.answer('counter'); o.next('low'); o.until(0.9); o.do('low'); o.next('pivot'); o.do('pivot'); o.run(0.35); o.answer('pivot'); o.next('special'); o.half = 0; o.until(0.24); o.do('special'); for (let k = 0; k < 90 && !o.half; k++) o.run(1 / 120); assert.ok(H3(o), 'the button is there as soon as she asks for it'); o.run(0.4); assert.ok(H3(o), 'and stays while she waits'); o.answer('special'); o.next('bye'); assert.deepEqual(o.why, [], `south ${south}`);
  }
});
test('whoever prefers the guard and the special move without their buttons passes the lesson all the same; the dodge has only its button', () => {
  const o = thumbs('guard'), slip = (lean) => { const q = ++o.id, { x, y } = rest(390, 844).left; if (lean) { o.H.down(q, x, y, o.now); o.H.move(q, x + LEAN[lean][0], y + LEAN[lean][1], o.now); o.run(0.05); } o.flick(0, 0, 0, 'dodge'); if (lean) o.H.up(q, o.now); }; o.H.shown = { guard: false, dodge: true, deed: '' }; o.run(0.3); o.until(0.8); o.flick(0, 0, 0.9); o.next('load'); { const q = ++o.id, { x, y } = rest(390, 844).right; o.H.down(q, x, y, o.now); o.run(1.05); for (let k = 1; k <= 6; k++) { o.run(1 / 120); o.H.move(q, x, y - 10 * k, o.now); } o.H.up(q, o.now); }
  o.next('right'); o.until(0.24); slip(); o.next('left'); o.until(0.28); slip('L'); o.next('back'); o.until(0.28); slip('B'); o.next('counter'); o.until(0.24); slip(); for (let k = 0; k < 90 && !o.half; k++) o.run(1 / 120); o.flick(...MOVE.up); o.next('low');
  o.until(0.9); { const q = ++o.id, { x, y } = rest(390, 844).right; o.H.down(q, x, y, o.now); o.run(0.22); o.H.move(q, x, y + 34, o.now); o.run(0.9); o.H.up(q, o.now); } o.next('pivot'); const w = ++o.id; o.H.down(w, 90, 600, o.now); o.H.move(w, 90, 554, o.now); o.run(0.12); slip(); o.H.up(w, o.now); o.run(0.35); o.flick(); o.next('special'); o.half = 0; o.until(0.24); slip(); for (let k = 0; k < 90 && !o.half; k++) o.run(1 / 120); o.vee(); o.next('bye'); assert.deepEqual(o.why, []);
});
test('a gesture that is not the one asked for: Ada says what was different', () => {
  for (const [id, move, why] of [['jab', MOVE.up, 'still'], ['cross', MOVE.tap, 'flick'], ['cross', MOVE.long, 'short'], ['cross', MOVE.slant.L, 'upright'], ['hook', MOVE.up, 'slant'], ['hook', MOVE.aside.L, 'slant'], ['hook', MOVE.slant.R, 'side'], ['upper', MOVE.up, 'long'], ['upper', MOVE.slant.R, 'upright'], ['body', MOVE.aside.R, 'down']]) {
    const o = thumbs(id); o.run(0.4); o.flick(...move); o.run(0.6); assert.equal(o.S.s.id, id); assert.equal(o.why[0], why, `${id}: ${o.why}`); assert.ok(T.lesson.why[why], why);
  }
});
test('Ada has an answer to everything the rules ask of an opponent', () => {
  const ada = new Spar({ player: plain, size: { p: 1, f: 0.915 } }).ada, asked = new Set([...readFileSync(new URL('../web/src/sim.js', import.meta.url), 'utf8').matchAll(/\bai\.(\w+)\(/g)].map((x) => x[1]));
  assert.ok(asked.size >= 8, String([...asked])); for (const k of asked) assert.equal(typeof ada[k], 'function', k);
});
test('every step has its words, its gesture and its key; nothing asks to duck, and the only buttons named are the two on the glass', () => {
  const L = T.lesson, A = { ...rest(390, 844), ...knobs(390, 844) }, K = ['drag', 'tap', 'up', 'slant', 'long', 'down', 'hold', 'push', 'answer', 'lean', 'press', 'gather', 'late', 'twice', 'vee'], CSS = readFileSync(new URL('../web/css/style.css', import.meta.url), 'utf8'); for (const g of K) if (g !== 'answer') assert.ok(CSS.includes(`.ask .${g}`), `${g} is drawn`); for (const s of STEPS) { assert.ok(L.steps[s.id], s.id); if (s.tap) continue; assert.ok(s.show.every(([b, g]) => A[b] && K.includes(g)) && L.keys[s.id], s.id); if (s.then) assert.ok(L.then[s.id] && s.after && L.keys[s.id + '2'], s.id); }
  for (const w of ['late', 'early', 'slow', 'high', 'guard', 'other', 'side', 'far', 'hold', 'back', 'vee']) assert.ok(L.why[w], w); const { keys, ...how } = T.how, touch = JSON.stringify({ how, lesson: { ...L, desk: 0, keys: 0 }, tips: T.tips, camera: T.camera, drills: Object.values(T.drills).map((d) => d.how) });
  assert.ok(!/abbass/i.test(JSON.stringify(T)), 'nothing asks to duck'); assert.ok(!/\b(levetta|leva|freccia|frecce|scudo|joystick|medaglion\w*|tasto)\b/i.test(touch), touch.match(/.{30}\b(leva|freccia|frecce|scudo|joystick|medaglion\w*|tasto)\b/i)?.[0]); for (const k in T.tipKeys) assert.ok(T.tips[k], k);
});
