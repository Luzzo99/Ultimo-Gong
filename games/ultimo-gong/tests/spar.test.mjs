// Ada's lesson, played without a screen: every step can be passed with the gestures it asks for, and not without them.
import './three.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { obey, Spar, STEPS } from '../web/src/spar.js';
import { knobs, parseSigns, rest, SIGNS, Thumbs } from '../web/src/thumbs.js';
import { sided, T } from '../web/src/text.js';
import { drawn, gesture } from '../web/src/icons.js';
import { steer } from '../web/src/camera.js';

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
/** Somebody with two thumbs in front of the lesson, from step `from`. do(): what Ada draws for the step that is on, and nothing else. */
function thumbs(from, { south = false, vee = false, map = '' } = {}) {
  const S = new Spar({ player: plain, south, size: { p: 1, f: 0.915 } }), H = new Thumbs((c) => (c.k === 'empty' ? S.empty() : obey(S.m, c, -24))), at = rest(390, 844, { bottom: 34 }), A = { ...at, leg: at.left, ...knobs(390, 844, { bottom: 34, top: 59 }) }, o = { S, H, A, now: 1000, id: 0, why: [], half: 0 }; H.south = south; H.lay(390, 844); H.knobs = { guard: A.guard, dodge: A.dodge, deed: A.deed, last: A.last }; H.shown = { guard: true, dodge: true, deed: '' }; H.vee = vee; H.map = parseSigns(map); S.i = STEPS.findIndex((x) => x.id === from) - 1; S.next();
  o.run = (s) => { for (let k = 0; k < s * 120; k++) { o.now += 1000 / 120; H.full = !!S.s?.grit && S.m.ripe(); { const w = H.shown.dodge && !vee ? S.m.offers() : null; H.offer(w ? w.k + w.id : '', o.now); } H.tick(o.now); for (const e of S.step(1 / 120)) { if (e.ev === 'lessonWrong' || e.ev === 'lessonAgain') o.why.push(e.why); if (e.ev === 'lessonHalf') o.half++; } } };
  o.flick = (dx = 0, dy = 0, stay = 0, b = 'right') => { const q = ++o.id, { x, y } = A[b]; H.down(q, x, y, o.now); for (let k = 1; k <= 8; k++) { o.run(1 / 120); H.move(q, x + (dx * k) / 8, y + (dy * k) / 8, o.now); } if (stay) o.run(stay); H.up(q, o.now); };
  o.vee = (b = 'right') => { const q = ++o.id, { x, y } = A[b]; H.down(q, x, y - 30, o.now); for (const [n, a, b] of [[10, -30, 38], [10, 38, -52]]) for (let k = 1; k <= n; k++) { o.run(1 / 120); H.move(q, x + 2, y + a + ((b - a) * k) / n, o.now); } H.up(q, o.now); };
  o.until = (l) => { for (let k = 0; k < 1200 && !(left(S.m) !== null && left(S.m) < l); k++) o.run(1 / 120); }; o.next = (want) => { for (let k = 0; k < 520 && S.s.id !== want; k++) o.run(1 / 120); assert.equal(S.s.id, want, String(o.why)); o.run(0.3); };
  const on = (b) => { const q = ++o.id; H.down(q, A[b].x, A[b].y, o.now); return q; };
  /** The thumb that walks: still for a moment, as she says, and then towards the light. */
  o.walk = () => {
    const q = on('leg'), { x, y } = A.leg; o.run(0.2); for (let k = 0; k < 400 && S.mark; k++) {
      const { p, f } = S.m, g = S.m.gap, mx = S.mark.x - p.x, mz = S.mark.z - p.z, d = Math.hypot(mx, mz) || 1, sx = (f.x - p.x) / g, sz = (f.z - p.z) / g, r = (-mx * sz + mz * sx) / d, w = (mx * sx + mz * sz) / d, score = (a) => { const v = steer(Math.cos(a), Math.sin(a), -24); return v.r * r + v.f * w; };
      let a = 0; for (let i = 1; i < 48; i++) if (score((i * Math.PI) / 24) > score(a)) a = (i * Math.PI) / 24; H.move(q, x + 40 * Math.cos(a), y - 40 * Math.sin(a), o.now); o.run(0.05);
    } H.up(q, o.now);
  };
  o.play = (list) => {
    let kept = null; for (const [b, g, s] of list) {
      if (g === 'lean' || g === 'push') { kept = on(b); o.run(0.16); const [dx, dy] = g === 'push' ? [0, -46] : LEAN[s]; H.move(kept, A[b].x + dx, A[b].y + dy, o.now); o.run(0.12); } else if (g === 'gather') { kept = on(b); o.run(1.05); } else if (g === 'hold') o.flick(0, 0, 0.9, b); else if (g === 'walk') o.walk();
      else if (g === 'twice') { o.flick(0, 0, 0, b); o.run(0.05); o.flick(0, 0, 0.95, b); } else if (g === 'press' || g === 'late') o.flick(0, 0, 0, b); else if (g === 'vee') o.vee(b); else o.flick(...(s ? MOVE[g][s] : MOVE[g]), 0, b);
    }
    if (kept) H.up(kept, o.now);
  };
  o.do = () => o.play(S.show); return o;
}
const H3 = (o) => { o.run(1 / 60); return o.H.shown.deed === 'moverisacca'; };
const MOVE = { tap: [0, 0], up: [0, -72], down: [0, 66], in: { L: [68, 0], R: [-68, 0] }, out: { L: [-60, 0], R: [60, 0] } }, LEAN = { L: [-44, 0], R: [44, 0], B: [0, 44] };
test('the gestures that Ada draws are the ones that work, for both stances', () => {
  for (const south of [false, true]) {
    const o = thumbs('jab', { south }), half = () => { for (let k = 0; k < 90 && !o.half; k++) o.run(1 / 120); assert.ok(o.half); }; o.run(0.3); assert.deepEqual(o.S.show, [[south ? 'right' : 'left', 'tap']], 'the hand in front, on its own half');
    for (const then of ['cross', 'hook', 'hookR', 'upper', 'body', 'guard']) { o.do(); o.next(then); }
    o.until(0.8); o.do(); o.next('load'); o.flick(); o.run(0.5); assert.deepEqual(o.why.splice(0), ['hold'], 'a tap is not a gathered punch'); o.do();
    o.next('right'); o.until(0.24); o.do(); o.next('walk'); assert.deepEqual(o.S.show, [], 'nothing to do while the feet go by themselves'); o.half = 0; o.run(3); assert.equal(o.half, 1); o.do(); o.next('left'); o.until(0.5); o.do(); o.next('back'); o.until(0.5); o.do(); o.next('counter');
    o.half = 0; o.until(0.24); o.do(); half(); o.do(); o.next('low'); o.until(0.9); o.do(); o.next('pivot'); o.half = 0; o.do(); half(); o.run(0.3); o.do(); o.next('special'); o.half = 0; o.until(0.24); o.do(); half(); assert.ok(H3(o), 'the button is there as soon as she asks for it'); o.run(0.4); assert.ok(H3(o), 'and stays while she waits'); o.do(); o.next('bye'); assert.deepEqual(o.why, [], `south ${south}`);
  }
});
test('where any hand will do, both halves are drawn, and each of them is enough', () => {
  for (const id of ['upper', 'body']) { const { show } = thumbs(id).S; assert.deepEqual(show.map((x) => x[0]), ['left', 'right']); for (const g of show) { const o = thumbs(id); o.run(0.3); o.play([g]); o.run(0.6); assert.ok(o.S.ok, `${id} ${g}`); } }
});
test('the feet: in the lesson they go by themselves after her, until he takes them over; whoever has put that out begins at once', () => {
  const o = thumbs('walk'), { m } = o.S, z = { x: m.p.x, z: m.p.z }; o.run(2.2); assert.ok(Math.hypot(m.p.x - z.x, m.p.z - z.z) > 0.3, 'he has followed her'); assert.ok(m.gap < 1.75, `${m.gap}`); assert.equal(o.S.mark, null); o.run(0.5); assert.ok(o.S.mark); assert.ok(o.S.half); assert.equal(Math.hypot(m.p.go.r, m.p.go.f), 0, 'then they are his'); assert.deepEqual(o.S.show, [['leg', 'walk']]);
  const w = thumbs('walk'); w.run(0.5); const q = ++w.id; w.H.down(q, w.A.leg.x, w.A.leg.y, w.now); w.run(0.2); w.H.move(q, w.A.leg.x + 40, w.A.leg.y, w.now); w.run(0.1); assert.ok(w.S.mark, 'a thumb that walks has them at once'); assert.ok(Math.hypot(w.S.m.p.go.r, w.S.m.p.go.f) > 0.5, 'and goes on walking');
  const a = new Spar({ player: plain, auto: false, size: { p: 1, f: 0.915 } }); a.i = STEPS.findIndex((x) => x.id === 'walk') - 1; a.next(); assert.ok(a.mark && a.half);
});
test('whoever prefers the guard and the special move without their buttons passes the lesson all the same; the dodge has only its button', () => {
  const o = thumbs('guard', { vee: true, map: 'stillR:guard' }), { right, leg } = o.A, slip = (lean) => { const q = ++o.id; if (lean) { o.H.down(q, leg.x, leg.y, o.now); o.run(0.16); o.H.move(q, leg.x + lean[0], leg.y + lean[1], o.now); o.run(0.05); } o.flick(0, 0, 0, 'dodge'); if (lean) o.H.up(q, o.now); }, half = () => { for (let k = 0; k < 90 && !o.half; k++) o.run(1 / 120); }; o.H.shown = { guard: false, dodge: true, deed: '' }; o.run(0.3); o.until(0.8); o.flick(0, 0, 0.9); o.next('load'); { const q = ++o.id, { x, y } = right; o.H.down(q, x, y, o.now); o.run(1.05); for (let k = 1; k <= 6; k++) { o.run(1 / 120); o.H.move(q, x, y - 10 * k, o.now); } o.H.up(q, o.now); }
  o.next('right'); o.until(0.24); slip(); o.next('walk'); o.run(2.8); o.do(); o.next('left'); o.until(0.45); slip(LEAN.L); o.next('back'); o.until(0.45); slip(LEAN.B); o.next('counter'); o.half = 0; o.until(0.24); slip(); half(); o.flick(); o.next('low');
  o.until(0.9); { const q = ++o.id, { x, y } = right; o.H.down(q, x, y, o.now); o.run(0.22); o.H.move(q, x, y + 34, o.now); o.run(0.9); o.H.up(q, o.now); } o.next('pivot'); slip([0, -46]); o.run(0.35); o.flick(); o.next('special'); o.half = 0; o.until(0.24); slip(); half(); o.vee('left'); o.next('bye'); assert.deepEqual(o.why, []);
});
test('a gesture that is not the one asked for: Ada says what was different', () => {
  const { tap, up, down } = MOVE, inL = MOVE.in.L, inR = MOVE.in.R, outL = MOVE.out.L, outR = MOVE.out.R, slantL = [40, -52], slantR = [-52, -40];
  for (const [id, hand, move, why] of [['jab', 'right', tap, 'half'], ['jab', 'left', up, 'still'], ['jab', 'left', outL, 'still'], ['cross', 'left', tap, 'half'], ['cross', 'right', inR, 'still'], ['hook', 'left', tap, 'swipe'], ['hook', 'left', up, 'slant'], ['hook', 'left', slantL, 'slant'], ['hook', 'left', outL, 'out'], ['hook', 'right', inR, 'half'], ['hookR', 'left', inL, 'half'], ['hookR', 'right', outR, 'out'], ['hookR', 'right', down, 'slant'],
    ['upper', 'right', tap, 'swipe'], ['upper', 'right', slantR, 'up'], ['upper', 'left', down, 'up'], ['upper', 'left', outL, 'up'], ['body', 'left', tap, 'swipe'], ['body', 'left', inL, 'down'], ['body', 'right', up, 'down'], ['body', 'right', outR, 'down'], ['hook', 'dodge', tap, 'other']]) {
    const o = thumbs(id); o.run(0.4); o.flick(...move, 0, hand); o.run(0.6); assert.equal(o.S.s.id, id); assert.equal(o.why[0], why, `${id} ${hand} ${move}: ${o.why}`); assert.ok(T.lesson.why[why], why);
  }
  const s = thumbs('jab', { south: true }); s.run(0.4); s.flick(0, 0, 0, 'left'); s.run(0.6); assert.deepEqual(s.why, ['half'], 'the hand in front of a southpaw is the other one');
});
test('the feet: who drags at once, or lets go at once, has thrown a punch, and she says why nobody has moved', () => {
  const swipe = (o, [dx, dy], wait) => { const q = ++o.id, { x, y } = o.A.leg; o.H.down(q, x, y, o.now); if (wait) o.run(wait); for (let k = 1; k <= 6; k++) { o.run(1 / 120); o.H.move(q, x + (dx * k) / 6, y + (dy * k) / 6, o.now); } if (!wait) o.run(0.5); o.H.up(q, o.now); o.run(0.1); };
  for (const [id, way] of [['walk', LEAN.R], ['walk', LEAN.L], ['left', LEAN.L], ['back', LEAN.B], ['pivot', [0, -46]]]) for (const wait of [0, 0.4]) { const o = thumbs(id); o.run(id === 'walk' ? 2.8 : 0.4); if (id === 'walk') assert.ok(o.S.mark); swipe(o, way, wait); assert.equal(o.S.s.id, id); assert.deepEqual(o.why, ['drag'], `${id} ${way} after ${wait} s`); }
  assert.ok(T.lesson.why.drag); const o = thumbs('back'), ev = []; const step = o.S.step.bind(o.S); o.S.step = (t) => { const l = step(t); ev.push(...l); return l; }; o.until(0.45); swipe(o, LEAN.B, 0); o.run(1.5); const a = ev.filter((e) => e.ev === 'lessonAgain'); assert.ok(a.length && a[0].rush, 'and when her punch lands, that was the mistake'); o.run(6); assert.equal(ev.filter((e) => e.ev === 'lessonAgain').at(-1).rush, false, 'not for ever');
  const g = thumbs('walk'); g.run(2.8); g.do(); g.run(0.2); assert.deepEqual(g.why, []); assert.ok(g.S.ok || g.S.s.id !== 'walk'); const p = thumbs('pivot'); p.run(0.4); p.do(); p.run(0.35); const [dx, dy] = MOVE.in.R; p.flick(dx, dy, 0, 'right'); p.run(1); assert.deepEqual(p.why, [], 'once he is at her side a hook is as good as a straight');
});
test('the list of the punches is the one that the glass obeys: each line, done as it is drawn, is the punch it names', () => {
  const out = [], H = new Thumbs((c) => out.push(c)); H.lay(390, 844); const way = { tapH: () => [0, 0], inH: (s) => MOVE.in[s], upH: () => MOVE.up, downH: () => MOVE.down }, rows = T.how.attack[1]; assert.equal(rows.length, 8); let t = 1000;
  rows.forEach(([g, words, name, s], i) => {
    out.length = 0; const x = s === 'L' ? 93 : 289, [dx, dy] = way[g](s); t += 900; H.down(i, x, 600, t); for (let k = 1; k <= 8; k++) H.move(i, x + (dx * k) / 8, 600 + (dy * k) / 8, (t += 8)); H.up(i, t); const p = out.find((c) => c.k === 'punch'); assert.ok(p, name); assert.deepEqual(drawn(p.type, p.side), [g, s], name); assert.equal(T.controls.does[SIGNS[g.slice(0, -1) + s]], name); assert.ok(words.includes(s === 'L' ? 'lato sinistro' : 'lato destro') || words.includes(s === 'L' ? 'Lato sinistro' : 'Lato destro'), words);
  });
});
test('Ada has an answer to everything the rules ask of an opponent', () => {
  const ada = new Spar({ player: plain, size: { p: 1, f: 0.915 } }).ada, asked = new Set([...readFileSync(new URL('../web/src/sim.js', import.meta.url), 'utf8').matchAll(/\bai\.(\w+)\(/g)].map((x) => x[1]));
  assert.ok(asked.size >= 8, String([...asked])); for (const k of asked) assert.equal(typeof ada[k], 'function', k);
});
test('every step has its words, its gesture and its key; nothing asks to duck, and the only buttons named are the ones on the glass', () => {
  const L = T.lesson, A = { ...rest(390, 844), ...knobs(390, 844), leg: 1, hand: 1 }, K = ['name', 'tap', 'in', 'up', 'down', 'hold', 'push', 'lean', 'press', 'gather', 'late', 'twice', 'walk'], CSS = readFileSync(new URL('../web/css/style.css', import.meta.url), 'utf8'); for (const g of [...K, 'vee']) assert.ok(CSS.includes(`.ask .${g}`), `${g} is drawn`); assert.ok(STEPS.length <= 18);
  for (const s of STEPS) { assert.ok(L.steps[s.id], s.id); if (s.want && s.want[1].length > 1) assert.ok(L.steps[s.id].L && L.steps[s.id].R, s.id); const l = [...(s.show || []), ...(s.after || [])]; assert.ok(l.every(([b, g]) => A[b] && K.includes(g)), s.id); if (s.tap) continue; assert.ok(l.length && L.keys[s.id], s.id); if (s.then || s.alone) assert.ok(L.then[s.id] && s.after, s.id); if (s.then) assert.ok(L.keys[s.id + '2'], s.id); }
  for (const w of ['late', 'early', 'slow', 'high', 'guard', 'other', 'side', 'far', 'hold', 'back', 'vee', 'bare']) assert.ok(L.why[w], w); assert.ok(L.bare); const { keys, ...how } = T.how, touch = JSON.stringify({ how, lesson: { ...L, desk: 0, keys: 0 }, tips: T.tips, camera: T.camera, drills: Object.values(T.drills).map((d) => d.how), net: T.net.howText, tech: T.tech.how, hub: T.adaHub });
  assert.ok(!/abbass/i.test(JSON.stringify(T)), 'nothing asks to duck'); assert.ok(!/\b(levetta|leva|freccia|frecce|scudo|joystick|medaglion\w*|tasto)\b/i.test(touch), touch.match(/.{30}\b(leva|freccia|frecce|scudo|joystick|medaglion\w*|tasto)\b/i)?.[0]); for (const k in T.tipKeys) assert.ok(T.tips[k], k);
  const old = /diagonal|scorri (lungo|corto|in avanti)|(tocco|pollice) (resta un )?jab|due dita insieme|pollice destro|per le gambe|le mani a destra/i; assert.ok(!old.test(touch), touch.match(new RegExp(`.{0,40}(${old.source}).{0,20}`, 'i'))?.[0]); // the glass as it was before
});
test('every drawing of the pages exists, each half has its own, and words about places follow the buttons', () => {
  const none = gesture('?'); for (const [g, , , s] of [...T.how.attack[1], ...T.how.defence[1], ...T.how.legs[1], ...T.how.more1[1]]) assert.notEqual(gesture(g, s), none, g); assert.equal(gesture('vee'), none);
  const all = ['straight', 'hook', 'upper', 'body'].flatMap((t) => ['L', 'R'].map((s) => gesture(...drawn(t, s)))); assert.equal(new Set(all).size, 8);
  assert.equal(sided('Pollice sinistro fermo; il pulsante in basso a destra. Lato sinistro.', true), 'Pollice destro fermo; il pulsante in basso a sinistra. Lato sinistro.'); assert.equal(sided('Pollice sinistro', false), 'Pollice sinistro');
});
test('the words at the foot of a page of hers stand in the middle from its first picture: the entrance of a page moves what is in it with a transform of its own, and takes the place of theirs', async () => {
  const read = (f) => readFileSync(new URL(`../web/css/${f}.css`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), { Ui } = await import('../web/src/ui.js'), pages = {}; assert.match(read('pages'), /\.enter > \*[^{]*\{ animation: up /, 'everything in a page that comes in is moved');
  for (const how of ['hello', 'bye']) Ui.prototype.lesson.call({ set: (h) => (pages[how] = h) }, 'Ada', how); const names = [...pages.hello.matchAll(/<(?:p|button) class="(\w+)"/g)].map((m) => m[1]).filter((n) => n !== 'say'); assert.deepEqual(names, ['tapon', 'skip'], pages.hello);
  const rules = [...['style', 'pages', 'menu', 'gym', 'market'].map(read).join('\n').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].split(',').map((s) => s.trim()), m[2]]); for (const n of names) { const own = rules.filter(([who]) => who.includes(`.${n}`)).map((r) => r[1]).join(' '); assert.ok(!/(?:^|[;\s])transform:/.test(own), `.${n} is put in its place by a transform`); assert.match(own, /left: 0; right: 0; width: max-content; margin: 0 auto;/, n); }
});
