// What the hands say: each half of the glass is a hand, four ways and a tap for each; the legs under a left thumb that has waited. Played with numbers, no page.
// Run: node --test tests/thumbs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMBOS, Match, playerSpec, rng } from '../web/src/sim.js';
import { obey, room } from '../web/src/spar.js';
import { foe } from '../web/src/roster.js';
import { choices, DOES, knobs, parseSigns, printSigns, rest, SIGNS as USUAL, Thumbs, way } from '../web/src/thumbs.js';
import { dice, HZ, play, SCREENS as REAL, touch } from './touch.mjs';

const SCREENS = [['iPhone', 390, 844, { bottom: 34 }], ['iPhone lying down', 844, 390, { bottom: 21, right: 47, left: 47 }], ['small', 320, 568, {}], ['small lying down', 568, 320, {}], ['large', 430, 932, { bottom: 34 }], ['iPad', 820, 1180, { bottom: 20 }], ['iPad lying down', 1180, 820, { bottom: 20 }]];
/** A hand: commands heard in `log`; time goes on in frames of 8 ms. */
function hand(w = 390, h = 844, inset = { bottom: 34 }, o2 = {}) {
  const log = [], T = Object.assign(new Thumbs((c) => log.push(c)), o2), at = rest(w, h, inset); T.lay(w, h);
  const o = { T, log, at, t: 1000, id: 0,
    down(x, y) { const id = ++o.id; T.down(id, x, y, o.t); return { id, x, y }; },
    on(b = 'right', dx = 0, dy = 0) { return o.down(at[b].x + dx, at[b].y + dy); },
    /** Moves at an even speed; bend: how far the path swells to its left, like the arc of a thumb; shake: pixels of noise. */
    go(f, dx, dy, ms, { bend = 0, shake = 0, r = Math.random } = {}) { const n = Math.max(1, Math.round(ms / 8)), x = f.x, y = f.y, l = Math.hypot(dx, dy) || 1; for (let i = 1; i <= n; i++) { o.t += ms / n; const k = i / n, b = bend * 4 * k * (1 - k); f.x = x + dx * k + (dy / l) * b + (r() - 0.5) * shake; f.y = y + dy * k - (dx / l) * b + (r() - 0.5) * shake; T.move(f.id, f.x, f.y, o.t); T.tick(o.t); } },
    wait(ms) { for (let i = 0; i < ms / 8; i++) { o.t += 8; T.tick(o.t); } },
    up(f) { T.up(f.id, o.t); },
    /** One whole gesture of a hand, L or R. */
    flick(hand, dx, dy, ms = 80, more) { const f = o.on(hand === 'L' ? 'left' : 'right'); o.t += 8; o.go(f, dx, dy, ms, more); o.up(f); o.wait(320); return o.acts(); },
    acts: () => log.filter((c) => !['guard', 'move', 'empty'].includes(c.k)).map((c) => [c.k, c.type, c.side, c.dir].filter((v) => v !== undefined && v !== '').join(' ')),
    last: (k) => log.filter((c) => c.k === k).pop(), said: (k) => log.filter((c) => c.k === k) };
  return o;
}
const polar = (deg, l) => [Math.cos((deg * Math.PI) / 180) * l, -Math.sin((deg * Math.PI) / 180) * l];
/** The four ways and the tap, as a hand sees them: in is towards the middle of the glass. */
const WAYS = { tap: [0, 0, 'straight'], in: [58, 0, 'hook'], up: [0, -60, 'upper'], down: [0, 56, 'body'] }, HANDS = ['L', 'R'], sx = (s) => (s === 'L' ? 1 : -1);
const EIGHT = HANDS.flatMap((s) => Object.entries(WAYS).map(([k, [dx, dy, type]]) => [k + s, s, dx * sx(s), dy, `punch ${type} ${s}`]));
/** Left still for a moment, and then on its way: how one walks. */
const walks = (o, dx, dy, ms = 120, b = 'left') => { const f = o.on(b); o.wait(150); o.go(f, dx, dy, ms); return f; };

test('every gesture is what it looks like, on every screen, slow or fast, with whichever hand in front', () => {
  for (const south of [false, true]) for (const [name, w, h, inset] of SCREENS) for (const [what, s, dx, dy, want] of EIGHT) for (const ms of [40, 80, 120, 170, 260]) for (const k of [0.5, 1, 2]) assert.deepEqual(hand(w, h, inset, { south }).flick(s, dx * k, dy * k, ms), [want], `${what} in ${ms} ms on ${name}, ${k} times as long, south ${south}`);
});

test('eight punches, eight signs: none of them can be taken for another, and there are no diagonals to learn', () => {
  assert.equal(new Set(EIGHT.map((x) => x[4])).size, 8); assert.deepEqual(Object.values(USUAL).filter((f) => f !== 'none').sort(), Object.keys(DOES).filter((f) => DOES[f][0] === 'punch').sort(), 'each of the eight has one');
  // Between one way and the next there is no gap: a slanting swipe is the nearest of the four, and the border leans as a thumb does.
  for (const s of HANDS) for (const l of [30, 60, 120]) for (const ms of [60, 140]) for (const [deg, want] of [[0, 'hook'], [30, 'hook'], [-30, 'hook'], [-42, 'hook'], [38, 'hook'], [56, 'upper'], [90, 'upper'], [120, 'upper'], [138, 'upper'], [-60, 'body'], [-90, 'body'], [-120, 'body'], [-132, 'body']]) { const [dx, dy] = polar(deg, l); assert.deepEqual(hand().flick(s, dx * sx(s), dy, ms), [`punch ${want} ${s}`], `${s} ${deg}° ${l} px in ${ms} ms`); }
  for (const s of HANDS) for (let a = -180; a < 180; a++) { const w = way(...((p) => [p[0] * sx(s), p[1]])(polar(a, 50)), s); assert.ok(['in', 'up', 'down', 'out'].includes(w.k) && w.far >= 0, `${a}°`); }
});

test('nothing to aim at: a gesture is the same wherever it is made on its half', () => {
  for (const [name, w, h] of SCREENS) for (let x = 6; x < w - 4; x += 40) for (let y = h * 0.3; y < h - 8; y += 60) { const s = x < w / 2 ? 'L' : 'R'; if (Math.abs(x - w / 2) < 3) continue; for (const [what, side, dx, dy, want] of EIGHT) { if (side !== s) continue; const o = hand(w, h), f = o.down(x, y); o.go(f, dx, dy, 70); o.up(f); o.wait(300); assert.deepEqual(o.acts(), [want], `${what} from ${Math.round(x)} ${Math.round(y)} on ${name}`); } }
});

test('thumbs are not rulers: rolls, arcs, bounces and late starts, at 60 and 120 signals a second, on every screen', () => {
  const D = dice(rng(11)), WANT = { tap: 'straight', slow: 'straight', in: 'hook', swing: 'hook', up: 'upper', down: 'body', out: '', rest: '' }, bad = {}, n = {}, soon = [];
  for (const [what, type] of Object.entries(WANT)) for (const s of HANDS) for (const scr of REAL) for (const hz of HZ) for (let i = 0; i < 40; i++) {
    const [, w, h, inset] = scr, log = [], T = new Thumbs((c) => log.push({ ...c, at: T.now })), q = touch(what, s, scr, D, { hz }); T.lay(w, h); T.knobs = knobs(w, h, inset); T.shown = { guard: true, dodge: true, deed: '' }; play(T, [q], { hz }); const P = log.filter((c) => c.k === 'punch'), got = log.filter((c) => c.k === 'punch' || c.k === 'dash').map((c) => (c.k === 'dash' ? 'dodge' : `${c.type} ${c.side}`)).join('+') || (log.some((c) => c.k === 'move') ? 'walk' : ''), want = type && `${type} ${s}`; n[what] = (n[what] || 0) + 1; if (got !== want) (bad[what] ||= []).push(`${s} on ${scr[0]}: ${got || 'nothing'}`); else if (type && !['tap', 'slow', 'swing'].includes(what)) soon.push(P[0].at - 1000 - q.go);
  }
  for (const k in WANT) assert.ok((bad[k]?.length || 0) <= n[k] * (k === 'tap' || k === 'slow' ? 0.01 : 0.03), `${k}: ${bad[k]?.length} of ${n[k]}: ${bad[k]?.slice(0, 8).join(' | ')}`);
  soon.sort((a, b) => a - b); assert.ok(soon[soon.length >> 1] < 70 && soon[Math.floor(soon.length * 0.9)] < 105, `from the start of the swipe to the punch: ${soon[soon.length >> 1]?.toFixed(0)} ms, ${soon[Math.floor(soon.length * 0.9)]?.toFixed(0)}`);
});

test('where the lesson shows the thumbs there is room for them: a thumb that lands a little off touches neither button, whatever size he wants them', () => {
  for (const [n, w, h, inset] of [...SCREENS, ...REAL]) for (const size of [0.8, 1, 1.35]) {
    const K = knobs(w, h, inset, { size }), at = rest(w, h, inset, { size }); assert.ok(at.left.x < w / 2 - 24 && at.right.x > w / 2 + 24 && at.left.y > h * 0.4 && at.right.y > h * 0.4, `${n} ${size}: ${JSON.stringify(at)}`);
    for (const [q, b] of [[at.left, K.guard], [at.right, K.dodge]]) assert.ok(Math.hypot(q.x - b.x, q.y - b.y) - b.r * 1.22 >= 41, `${n} ${size}: ${(Math.hypot(q.x - b.x, q.y - b.y) - b.r * 1.22).toFixed(0)} px`);
  }
  const D = dice(rng(77)); let bad = 0, n = 0; for (const scr of REAL) for (const s of HANDS) for (let i = 0; i < 250; i++) { const [, w, h, inset] = scr, log = [], T = new Thumbs((c) => log.push(c)); T.lay(w, h); T.knobs = knobs(w, h, inset); T.shown = { guard: true, dodge: true, deed: '' }; play(T, [touch('tap', s, scr, D, { hz: 120, spread: 14 })], { hz: 120 }); n++; if (log.filter((c) => c.k !== 'empty').map((c) => `${c.k} ${c.type} ${c.side}`).join() !== `punch straight ${s}`) bad++; } assert.ok(bad <= n * 0.005, `${bad} of ${n} taps`);
});

test('how soon: a straight when the thumb lifts, the others while it is still going, and one gesture is one punch', () => {
  for (const s of HANDS) {
    const o = hand(), f = o.on(s === 'L' ? 'left' : 'right'); o.wait(56); assert.deepEqual(o.acts(), []); o.up(f); assert.deepEqual(o.acts(), [`punch straight ${s}`], 'at once'); assert.ok(Math.abs(o.last('punch').ago - 0.056) < 0.01); o.wait(400); assert.equal(o.acts().length, 1);
    for (const [what, side, dx, dy, want] of EIGHT) { if (side !== s || what.startsWith('tap')) continue; const q = hand(), k = q.on(s === 'L' ? 'left' : 'right'); let px = 0; while (!q.acts().length && px < 200) { q.go(k, dx / 58 * 6, dy / 58 * 6, 8); px += 6; } assert.ok(px <= 36, `${what} after ${px} px`); assert.deepEqual(q.acts(), [want]); q.go(k, dx * 2, dy * 2, 60); q.go(k, -dx, -dy, 60); q.up(k); q.wait(300); assert.deepEqual(q.acts(), [want], 'long, and back: still one'); }
  }
  const o = hand(), f = o.on(); o.go(f, -15, -15, 30); o.go(f, -2, -2, 16); assert.deepEqual(o.acts(), [], 'between two ways it waits'); o.wait(60); assert.equal(o.acts().length, 1, 'until the thumb stops');
});

test('a tap slides a little and takes its time, and is a straight; a thumb that rests is nothing, and never a guard', () => {
  for (const s of HANDS) { for (const ms of [24, 60, 120, 200, 320, 560]) for (const [dx, dy] of [[3, -4], [-8, 2], [5, 7]]) { const o = hand(), f = o.on(s === 'L' ? 'left' : 'right'); o.go(f, dx, dy, 16); o.wait(ms - 16); o.up(f); o.wait(300); assert.deepEqual(o.acts(), [`punch straight ${s}`], `${s} ${ms} ms`); assert.equal(o.said('guard').length, 0); assert.equal(o.said('move').length, 0); }
    for (const [dx, dy] of [[17, 2], [-17, 2], [2, -17], [0, 17]]) assert.deepEqual(hand().flick(s, dx, dy, 60), [`punch straight ${s}`], 'less than a swipe'); }
  for (const b of ['left', 'right']) for (const ms of [700, 2000]) { const o = hand(), f = o.on(b); o.go(f, 3, 3, 40); o.wait(ms); o.up(f); o.wait(200); assert.deepEqual(o.log, [], `${b}, ${ms} ms`); }
  const d = hand(), k = d.on(); d.wait(200); d.go(k, 26, 10, 700); d.up(k); assert.deepEqual(d.log, [], 'a thumb that drifts is not a swipe');
});

test('to walk: the left thumb waits a moment and drags, any way, as fast as it is far, until it lifts', () => {
  for (const [x, y] of [[86, 660], [150, 520], [40, 760]]) for (let a = 0; a < 360; a += 30) {
    const o = hand(), f = o.down(x, y), dx = Math.cos((a * Math.PI) / 180), dy = Math.sin((a * Math.PI) / 180), far = dx < 0 ? Math.min(46, x - 4) : 46; o.wait(140); assert.equal(o.T.stick, null); o.go(f, dx * far, -dy * far, 260); o.wait(40); const m = o.last('move'); assert.ok(o.T.stick, 'the finger that walks');
    assert.ok(Math.hypot(m.x, m.y) > 0.9, `${a}° from ${x}: ${JSON.stringify(m)}`); assert.ok(Math.abs(Math.atan2(m.y * dx - m.x * dy, m.x * dx + m.y * dy)) < 0.06, `${a}°: ${JSON.stringify(m)}`); o.up(f); assert.equal(o.T.stick, null); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]); o.wait(200); assert.deepEqual(o.acts(), []);
  }
  const o = hand(), f = o.down(90, 650); o.wait(150); o.go(f, 0, -20, 200); const slow = o.last('move').y; assert.ok(slow > 0.25 && slow < 0.7, `half way: ${slow}`); o.go(f, 0, -70, 200); assert.ok(o.T.stick.y < 650 - 40, 'the middle follows a thumb that goes far'); o.go(f, 44, 44, 120); assert.ok(o.last('move').x > 0.6, 'and it turns at once'); o.wait(500); assert.equal(o.said('guard').length, 0, 'walking is not a guard');
  // At once it is a swipe; slowly, without waiting, it walks all the same; the right thumb never does.
  const q = hand(), g = q.on('left'); q.go(g, 0, -60, 90); q.go(g, 40, 0, 90); q.up(g); assert.deepEqual(q.acts(), ['punch upper L']); assert.equal(q.said('move').length, 0); const s = hand(), k = s.on('left'); s.go(k, 40, 0, 900); assert.ok(s.last('move').x > 0.8); s.up(k); assert.deepEqual(s.acts(), []); const r = hand(), z = walks(r, 0, -44, 260, 'right'); r.wait(300); r.up(z); assert.equal(r.said('move').length, 0);
  // A swipe that was late to start had already set the feet going: when it lifts it is the punch that it was.
  const l = hand(), e = l.on('left'); l.wait(136); l.go(e, 60, 0, 80); l.up(e); l.wait(100); assert.deepEqual(l.acts(), ['punch hook L']); assert.deepEqual([l.last('move').x, l.last('move').y], [0, 0]); const c = hand(), n = walks(c, 0, -34, 180); c.up(n); c.wait(100); assert.deepEqual(c.acts(), [], 'a short step is a step');
  // Nor does it matter how long it had rested: a flick is a punch and a tap is a tap, from both hands and from the button of the guard too; what goes on is a step.
  for (const wait of [160, 300, 700, 1500]) for (const [what, s, dx, dy, want] of EIGHT) { if (what.startsWith('tap')) continue; const o = hand(), f = o.on(s === 'L' ? 'left' : 'right'); o.wait(wait); o.go(f, dx, dy, 90); o.up(f); o.wait(200); assert.deepEqual(o.acts(), [want], `${what} after ${wait} ms`); assert.ok(!o.last('move') || (o.last('move').x === 0 && o.last('move').y === 0)); }
  for (const [dx, dy, want] of [[58, 0, 'hook'], [0, -60, 'upper']]) { const o = hand(); o.T.knobs = knobs(390, 844, { bottom: 34 }); o.T.shown.guard = true; const q = o.T.knobs.guard, f = o.down(q.x, q.y); o.wait(600); o.go(f, dx, dy, 90); o.up(f); o.wait(200); assert.deepEqual(o.acts(), [`punch ${want} L`], 'the thumb that covers up'); assert.equal(o.last('guard').on, false); }
  for (const s of HANDS) for (const ms of [200, 320, 480]) { const o = hand(), f = o.on(s === 'L' ? 'left' : 'right'); o.wait(ms - 90); o.go(f, 12, 10, 90); o.up(f); o.wait(200); assert.deepEqual(o.acts(), [`punch straight ${s}`], `a tap of ${ms} ms that rolls 16 px`); }
  for (const [dx, dy] of [[44, 0], [-44, 0], [0, 44], [0, -44]]) { const o = hand(); o.T.knobs = knobs(390, 844, { bottom: 34 }); o.T.shown.dodge = true; const f = walks(o, dx, dy, 60), q = o.T.knobs.dodge, d = o.down(q.x, q.y); o.wait(40); o.up(f); o.up(d); o.wait(200); assert.deepEqual(o.said('dash').map((c) => [Math.round(c.x) + 0, Math.round(c.y) + 0]), [[Math.sign(dx), -Math.sign(dy) + 0]]); assert.deepEqual(o.said('punch'), [], 'which way, and the dodge: that thumb has not punched, however soon it lifts'); }
  const v = hand(), y = walks(v, 0, -44); v.wait(140); v.up(y); v.wait(100); assert.deepEqual(v.acts(), [], 'it had set off as fast as a flick, and then it stayed there: a step');
});

test('away from the middle there is nothing; away and back, in one movement, is the hook; a small spring back is not', () => {
  for (const s of HANDS) for (const ms of [50, 110, 200]) {
    const o = hand(); assert.deepEqual(o.flick(s, -60 * sx(s), 4, ms), []); assert.equal(o.said('empty').length, 1, 'somebody may want to say so'); const v = (back, more = 0) => { const q = hand(), f = q.on(s === 'L' ? 'left' : 'right'); q.go(f, -46 * sx(s), 0, ms); q.go(f, back * sx(s), more, ms); q.up(f); q.wait(300); return q.acts(); };
    assert.deepEqual(v(110), [`punch hook ${s}`]); assert.deepEqual(v(60, 12), [`punch hook ${s}`]); assert.deepEqual(v(9), []); assert.deepEqual(v(18), [], 'it springs back'); assert.deepEqual(v(-20, -90), [`punch upper ${s}`], 'it turns upwards'); assert.deepEqual(v(-10, 90), [`punch body ${s}`]);
  }
  const m = (map, s) => hand(390, 844, {}, { map }).flick(s, -60 * sx(s), 0, 90); assert.deepEqual(m({ outR: 'hookR' }, 'R'), ['punch hook R']); assert.deepEqual(m({ outL: 'bodyR' }, 'L'), ['punch body R'], 'for whoever wants a punch there'); assert.deepEqual(m({ outR: 'special' }, 'R'), ['special']);
});

test('a thumb left on the glass: the way back is not another gesture, the next swipe is; and the left one walks', () => {
  const o = hand(), f = o.on(); o.go(f, 0, 56, 64); o.go(f, 0, -54, 90); o.wait(20); assert.deepEqual(o.acts(), ['punch body R']); o.wait(250); o.go(f, 0, -56, 60); o.up(f); assert.deepEqual(o.acts(), ['punch body R', 'punch upper R']);
  const s = hand(), k = s.on(); s.wait(900); s.go(k, -50, 0, 64); s.wait(60); assert.deepEqual(s.acts(), ['punch hook R'], 'after a long rest too'); s.up(k); assert.equal(s.acts().length, 1);
  const l = hand(), g = l.on('left'); l.go(g, 56, 0, 64); l.wait(260); l.go(g, 0, -44, 120); l.wait(120); assert.deepEqual(l.acts(), ['punch hook L']); assert.ok(l.last('move').y > 0.8, 'the hook, and then in'); l.up(g); assert.deepEqual(l.acts(), ['punch hook L']);
  const m = hand(), e = m.on('left'); m.go(e, 56, 0, 64); m.wait(260); m.go(e, 0, -60, 80); m.up(e); assert.deepEqual(m.acts(), ['punch hook L', 'punch upper L'], 'and a flick from there is a punch, as with the right one');
});

test('fast hands: as many punches as touches, in the order of the touches, even when the second one is read first', () => {
  const o = hand(); for (let i = 0; i < 8; i++) { const f = o.on(i % 2 ? 'right' : 'left', (i * 7) % 11 - 5, (i * 5) % 9 - 4); o.wait(48); o.up(f); o.wait(48); } assert.deepEqual(o.acts(), Array.from({ length: 8 }, (_, i) => `punch straight ${i % 2 ? 'R' : 'L'}`));
  // One-two with the two touches one over the other: the first to come down is the first to go, whichever lifts first.
  for (const [a, b] of [['left', 'right'], ['right', 'left']]) for (const gap of [16, 40, 64]) for (const first of [true, false]) { const q = hand(), x = q.on(a); q.wait(gap); const y = q.on(b); q.wait(32); q.up(first ? x : y); q.wait(24); q.up(first ? y : x); q.wait(200); assert.deepEqual(q.acts(), [a, b].map((k) => `punch straight ${k === 'left' ? 'L' : 'R'}`), `${a}, ${b} after ${gap} ms`); }
  const h = hand(), z = h.on('left'); h.wait(24); const k = h.on('right'); h.go(k, 0, -50, 40); assert.deepEqual(h.acts(), [], 'the left one may still say something'); h.go(z, 50, 0, 40); assert.deepEqual(h.acts(), ['punch hook L', 'punch upper R']); const w = hand(); w.on('left'); w.wait(200); const y = w.on('right'); w.go(y, 0, -50, 40); assert.deepEqual(w.acts(), ['punch upper R'], 'one that rests there is not waited for');
});

test('no gesture is a dodge: neither thumb, in any direction, at any speed, alone or together, nor from a choice saved when one could be', () => {
  const never = (o, say) => assert.deepEqual(o.log.filter((c) => ['dodge', 'back', 'dash', 'pivot'].includes(c.k)), [], say);
  for (const [name, w, h, inset] of SCREENS) for (const map of [{}, parseSigns('left:dodgeL,right:dodgeR,down:back,up:dodge,fling:dodgeR,pull:back,outL:dodgeL')]) for (let a = 0; a < 360; a += 15) for (const l of [16, 30, 60, 110]) for (const ms of [40, 90, 220]) {
    const o = hand(w, h, inset, { map, full: a % 30 === 0 }), L = o.on('left'), R = o.on('right'), [x, y] = polar(a, l); o.go(L, x, y, ms); o.up(L); o.go(R, x, y, ms); o.up(R); o.wait(200); const s = o.on('left'); o.go(s, x, y, ms); o.go(s, -x, -y, ms); o.up(s); const k = o.on('right'); o.wait(260); o.go(k, x, y, ms); o.wait(260); o.go(k, -x, -y, ms); o.up(k); o.wait(200); never(o, `${name}, ${a}°, ${l} px in ${ms} ms`);
  }
  assert.ok(!Object.values(DOES).some((d) => ['dodge', 'back', 'dash'].includes(d[0])));
});

test('what each sign does can be changed; choices that belonged to the gestures of before are let go in silence', () => {
  assert.deepEqual(parseSigns('left:dodgeL,right:none,down:back,fling:none,long:upperR,tap:cross,upleft:hookR'), {}); assert.deepEqual(parseSigns('outL:bodyL,stillR:guard,upR:none,inL:hookL,downL:jab,outR:guard,stillR:special'), { outL: 'bodyL', stillR: 'guard', upR: 'none' }); assert.equal(printSigns(parseSigns('outL:bodyL,stillR:guard')), 'outL:bodyL,stillR:guard'); for (const x of [null, 7, {}, 'x'.repeat(900), ':,::,']) assert.deepEqual(parseSigns(x), {});
  for (const s in USUAL) { assert.ok(DOES[USUAL[s]], s); assert.ok(choices(s).includes(USUAL[s])); } assert.deepEqual(choices('stillR'), ['none', 'guard']); assert.ok(!choices('tapL').includes('guard'));
  const M = (map) => hand(390, 844, {}, { map }); assert.deepEqual(M({ downR: 'special' }).flick('R', 0, 50), ['special']); assert.deepEqual(M({ tapL: 'bodyR' }).flick('L', 0, 0), ['punch body R']); assert.deepEqual(M({ upR: 'none' }).flick('R', 0, -56), []); assert.deepEqual(M({ downR: 'nonsense' }).flick('R', 0, 50), ['punch body R'], 'what is not understood changes nothing');
});

test('a still right thumb is a guard for whoever asks for that: lower for the body, and swipes from there without lifting', () => {
  const G = () => hand(390, 844, {}, { map: { stillR: 'guard' } }), o = G(), f = o.on(); let t = 0; while (!o.last('guard')) { o.wait(8); t += 8; } assert.ok(t >= 120 && t <= 144, `guard after ${t} ms`); assert.ok(o.T.keep);
  o.go(f, 0, 32, 60); assert.equal(o.last('guard').low, true, 'a quick drop is the low guard, not a blow'); o.wait(200); o.go(f, 0, -30, 60); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: false }); assert.deepEqual(o.acts(), []);
  const g = walks(o, 0, 44); assert.ok(o.last('move').y < -0.9, 'stepping back behind the gloves'); assert.equal(o.last('guard').on, true); o.wait(160); o.up(g); o.wait(200);
  o.go(f, -52, 0, 64); o.wait(60); assert.deepEqual(o.acts(), ['punch hook R']); assert.equal(o.last('guard').on, false); o.wait(400); assert.equal(o.last('guard').on, true, 'left there, it goes back to the guard'); o.go(f, 0, -56, 60); o.up(f); o.wait(100); assert.deepEqual(o.acts(), ['punch hook R', 'punch upper R']); assert.equal(o.last('guard').on, false);
  const q = G(), k = q.on(); q.wait(180); q.up(k); q.wait(100); assert.deepEqual(q.acts(), ['punch straight R'], 'a slow tap'); const s = G(), z = s.on(); s.wait(400); s.up(z); assert.deepEqual(s.acts(), []); const l = G(), w = l.on('left'); l.wait(900); l.up(w); assert.equal(l.said('guard').length, 0, 'the left one walks');
});

test('his own way: which thumb walks, where the halves meet, how far and how long', () => {
  const L = hand(390, 844, {}, { flip: true }), a = L.down(300, 650); L.wait(150); L.go(a, 0, -44, 120); assert.ok(L.last('move').y > 0.9, 'the right thumb walks, for whoever wants that'); L.up(a); for (const [what, s, dx, dy, want] of EIGHT) assert.deepEqual(hand(390, 844, {}, { flip: true }).flick(s, dx, dy), [want], `${what}: the hands stay where they are`); const n = hand(390, 844, {}, { flip: true }), b = walks(n, 0, -44); n.up(b); assert.equal(n.said('move').length, 0);
  const S = hand(390, 844, {}, { split: 0.35 }), c = S.down(170, 600); S.go(c, -50, 0, 64); S.up(c); assert.deepEqual(S.acts(), ['punch hook R'], 'a narrower left half');
  for (const [reach, want] of [[30, 0.80], [42, 0.52], [56, 0.36]]) { const o = hand(390, 844, {}, { reach }), f = o.down(90, 650); o.wait(150); o.go(f, 0, -22, 200); assert.ok(Math.abs(o.last('move').y - want) < 0.08, `reach ${reach}: ${o.last('move').y.toFixed(2)}`); }
  for (const hold of [100, 130, 170, 220]) { const go = (wait) => { const o = hand(390, 844, {}, { hold }), f = o.on('left'); o.wait(wait); o.go(f, 0, -44, 100); o.wait(300); return o; }; assert.ok(go(hold + 8).last('move')?.y > 0.8, `after ${hold}`); assert.deepEqual(go(hold - 50).acts(), ['punch upper L'], `before ${hold}`); }
  { const o = hand(390, 844, {}, { gain: 1.3 }); o.T.lay(); assert.deepEqual(o.flick('R', 0, -24, 60), ['punch straight R']); const q = hand(390, 844, {}, { gain: 0.75 }); q.T.lay(); assert.deepEqual(q.flick('R', -18, 0, 50), ['punch hook R'], 'shorter swipes for whoever asks'); }
});

test('an exercise of the legs: the left thumb walks at once; where there is nothing to walk for it is only a hand', () => {
  const o = hand(390, 844, {}, { walk: 2 }), f = o.on('left'); o.go(f, 0, -44, 90); assert.ok(o.last('move').y > 0.9); o.up(f); o.wait(200); assert.deepEqual(o.acts(), []); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]); assert.deepEqual(o.flick('L', 0, 0), ['punch straight L'], 'and still taps'); assert.deepEqual(hand(390, 844, {}, { walk: 2 }).flick('R', -56, 0), ['punch hook R']);
  const q = hand(390, 844, {}, { walk: 0 }), g = walks(q, 0, -44, 300); q.wait(100); assert.equal(q.said('move').length, 0); q.go(g, 56, 0, 64); q.up(g); assert.deepEqual(q.acts(), ['punch hook L'], 'a rested thumb may swipe, as the right one does');
});

test('while one thumb walks, any other finger is a hand', () => { const o = hand(), a = walks(o, 0, -44); const b = o.down(170, 600); o.go(b, 44, 0, 64); o.up(b); const c = o.on(); o.go(c, 0, 50, 64); o.up(c); assert.deepEqual(o.acts(), ['punch hook L', 'punch body R']); assert.ok(o.last('move').y > 0.9, 'and the legs go on'); o.up(a); assert.equal(o.last('move').y, 0); });

test('two thumbs together are two punches, also when a special move is ready', () => {
  for (const full of [false, true]) for (const gap of [0, 16, 60, 260]) { const o = hand(390, 844, {}, { full }), a = o.on('left'); o.wait(gap); const b = o.on('right'); o.wait(48); o.up(b); o.up(a); o.wait(300); assert.deepEqual(gap < 100 ? o.acts() : o.acts().sort(), ['punch straight L', 'punch straight R'], `${gap} ms`); }
});

test('every combination can be drawn, by both stances; and where a key does not say which hand, it comes by itself', () => {
  const quiet = () => { const f = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], hp: 5000, guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }; return f; }, NAME = Object.fromEntries(Object.values(WAYS).map(([dx, dy, type]) => [type, [dx, dy]]));
  for (const south of [false, true]) for (const c of COMBOS) {
    const m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: quiet(), seed: 4, size: { p: 1, f: 1 }, playerSouth: south }), o = hand(390, 844, {}, { south }); m.start(); m.stand(1.25); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain(); let said = 0; const ev = [];
    const live = (ms) => { for (let i = 0; i < ms / 8; i++) { o.t += 8; o.T.tick(o.t); while (said < o.log.length) obey(m, o.log[said++]); m.step(); ev.push(...m.drain()); } };
    for (const x of c.seq) { const [type, side] = x.split(' '), s = south ? (side === 'L' ? 'R' : 'L') : side, dx = NAME[type][0] * sx(s), dy = NAME[type][1], f = o.on(s === 'L' ? 'left' : 'right'); for (let i = 1; i <= 9; i++) { o.T.move(f.id, f.x + (dx * i) / 9, f.y + (dy * i) / 9, o.t); live(8); } o.up(f); live(250); } live(500);
    const thrown = ev.filter((e) => e.ev === 'punch' && e.who === 'p').map((e) => `${e.type} ${south ? (e.side === 'L' ? 'R' : 'L') : e.side}`); assert.deepEqual(thrown, c.seq, `${c.name}, south ${south}`); assert.ok(m.combosSeen[c.id], `${c.name}: ${ev.filter((e) => e.ev === 'hit').map((e) => e.combo || e.type)}`);
  }
  const m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: quiet(), seed: 1 }); m.start(); assert.equal(m.hand('upper'), 'R'); assert.equal(m.hand('body'), 'L'); Object.assign(m.p, { counter: 1, loaded: 'L' }); assert.equal(m.hand('upper'), 'L', 'after a dodge, the loaded one'); m.wish = 'R'; assert.equal(m.hand('upper'), 'R', 'in an exercise, the one that is asked for');
});

test('both hands at once, in a real fight: walk in, dodge, answer', () => {
  const f = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }, m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: f, seed: 4, size: { p: 1, f: 1 } }), o = hand(); o.T.knobs = knobs(390, 844, { bottom: 34 }); o.T.shown.dodge = true; m.start(); m.stand(1.9); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain();
  let said = 0, ev = []; const live = (ms) => { for (let i = 0; i < ms / 8; i++) { o.t += 8; o.T.tick(o.t); while (said < o.log.length) obey(m, o.log[said++]); m.step(); ev.push(...m.drain()); } }, slide = (k, dx, dy, ms) => { const n = Math.round(ms / 8), x = k.x, y = k.y; for (let i = 1; i <= n; i++) { k.x = x + (dx * i) / n; k.y = y + (dy * i) / n; o.T.move(k.id, k.x, k.y, o.t); live(8); } };
  let a = o.down(90, 650); live(150); slide(a, 0, -46, 100); live(450); assert.ok(m.gap < 1.6, `${m.gap.toFixed(2)} m`); o.up(a); live(200);
  m.throwPunch(m.f, 'straight', 'R', { tell: 0.6 }); live(340); let b = o.down(o.T.knobs.dodge.x, o.T.knobs.dodge.y); live(64); o.up(b); live(56); const t = m.clock; b = o.on(); live(40); o.up(b); live(420);
  const slip = ev.find((e) => e.ev === 'slip'), hit = ev.find((e) => e.ev === 'hit'); assert.ok(slip && slip.who === 'p', 'dodged'); assert.equal(hit?.who, 'f'); assert.equal(hit.tag, 'counter'); assert.equal(hit.side, 'R'); assert.ok(m.clock - t < 0.55);
});

test('keys and gamepad: guard, low guard and legs last as long as somebody holds them', () => {
  const o = hand(); o.T.brace = true; o.T.feet = [1, 0]; o.T.sync(); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: false }); assert.equal(o.last('move').x, 1); o.T.brace = false; o.T.sit = true; o.T.sync(); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: true });
  o.T.clear(); assert.equal(o.last('guard').on, false); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]);
});

test('a finger taken away by the system says nothing, but for a hook that had begun at the edge of the glass', () => {
  const o = hand(), f = o.on(); o.go(f, 0, -16, 50); o.T.up(f.id, o.t, true); o.wait(300); assert.deepEqual(o.acts(), []); const l = hand(), w = walks(l, 0, -44); l.T.up(w.id, l.t, true); assert.deepEqual([l.last('move').x, l.last('move').y], [0, 0]);
  for (const [x, s] of [[12, 'L'], [378, 'R']]) { const q = hand(), k = q.down(x, 600); q.go(k, 14 * sx(s), 0, 24); q.T.up(k.id, q.t, true); assert.deepEqual(q.acts(), [`punch hook ${s}`], 'the gesture of the phone that goes back'); const n = hand(), z = n.down(x, 600); n.go(z, 0, -14, 24); n.T.up(z.id, n.t, true); assert.deepEqual(n.acts(), []); const t = hand(), y = t.down(x, 600); t.T.up(y.id, t.t, true); assert.deepEqual(t.acts(), []); }
});

// ---- faster than arms --------------------------------------------------------------------------------------------------------
/** A real fight behind the glass, with somebody in front who does nothing. */
function arms(seed = 4) {
  const f = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], hp: 5000, guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }, m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: f, seed, size: { p: 1, f: 1 } }), o = hand(); m.start(); m.stand(1.2); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain(); o.T.room = (s) => room(m, s);
  let said = 0; const ev = []; o.live = (ms) => { for (let i = 0; i < ms / 8; i++) { o.t += 8; o.T.tick(o.t); while (said < o.log.length) obey(m, o.log[said++]); m.step(); ev.push(...m.drain()); } }; o.thrown = () => ev.filter((e) => e.ev === 'punch' && e.who === 'p').map((e) => `${e.type} ${e.side}`); o.m = m; return o;
}
test('a combination drawn faster than arms can go: every punch comes, in its order, once', () => {
  for (const list of [['tapL', 'tapR'], ['tapL', 'tapR', 'inL'], ['tapL', 'tapR', 'inL', 'tapR'], ['tapR', 'inL', 'downR'], ['downL', 'upR', 'inL'], ['tapL', 'tapL', 'tapR'], ['tapL', 'tapL', 'tapL'], ['tapL', 'tapR', 'tapL', 'tapR']]) for (const gap of [96, 128, 160, 200]) {
    if (list[0] === list[1] && gap < 128) continue; const o = arms(); for (const k of list) { const [, s, dx, dy] = EIGHT.find((e) => e[0] === k), f = o.on(s === 'L' ? 'left' : 'right'); for (let i = 1; i <= 7; i++) { o.T.move(f.id, f.x + (dx * i) / 7, f.y + (dy * i) / 7, o.t); o.live(8); } o.up(f); o.live(gap - 56); } o.live(1500); assert.deepEqual(o.thrown(), list.map((k) => EIGHT.find((e) => e[0] === k)[4].slice(6)), `${list} every ${gap} ms`);
  }
});
test('nor is one lost behind a punch that has been slipped, which takes much longer to come back', () => {
  let slips = 0; for (const to of [-1, 1]) for (const at of [0.10, 0.16, 0.22, 0.30]) for (const list of [['inR', 'upL'], ['tapR', 'inL'], ['tapL', 'tapR'], ['inL', 'inL'], ['downL', 'inR', 'upL']]) for (const gap of [96, 128, 160]) {
    if (list[0] === list[1] && gap < 128) continue; const o = arms(); let was = null; const step = o.m.step.bind(o.m); o.m.step = () => { const a = o.m.p.act; if (a?.k === 'punch' && a !== was && a.type !== 'body' && !a.done && a.hit - a.t < at) { was = a; o.m.dodge(o.m.f, 'slip', to); } step(); if (was?.missed) { slips++; was = {}; } };
    for (const k of list) { const [, s, dx, dy] = EIGHT.find((e) => e[0] === k), f = o.on(s === 'L' ? 'left' : 'right'); for (let i = 1; i <= 7; i++) { o.T.move(f.id, f.x + (dx * i) / 7, f.y + (dy * i) / 7, o.t); o.live(8); } o.up(f); o.live(gap - 56); } o.live(1800); assert.deepEqual(o.thrown(), list.map((k) => EIGHT.find((e) => e[0] === k)[4].slice(6)), `${list} every ${gap} ms, slipped ${at} s before`);
  }
  assert.ok(slips > 20, String(slips));
});
test('drumming on the glass does not go on by itself: a moment after the last touch he has stopped, and guard or dodge stop him at once', () => {
  const drum = (o, both, n = 14) => { for (let i = 0; i < n; i++) { const f = o.on(both && i % 2 ? 'right' : 'left'); o.live(48); o.up(f); o.live(56); } };
  for (const both of [false, true]) { const o = arms(); drum(o, both); const n = o.thrown().length; assert.ok(n >= 3, String(n)); o.live(1000); const all = o.thrown().length; assert.ok(all - n <= 2, `${all - n} more`); o.live(1500); assert.equal(o.thrown().length, all); }
  for (const b of ['guard', 'dodge']) { const o = arms(); o.T.knobs = knobs(390, 844, { bottom: 34 }); o.T.shown[b] = true; drum(o, true); assert.ok(o.T.line.length > 0); const q = o.T.knobs[b], f = o.down(q.x, q.y); o.live(150); assert.equal(o.T.line.length, 0, b); o.up(f); }
  // The guard stops him where he is, before it is known to be a guard; and if that thumb was only swiping from there, the line goes on.
  for (const flick of [false, true]) { const o = arms(); o.T.knobs = knobs(390, 844, { bottom: 34 }); o.T.shown.guard = true; drum(o, true, 5); const wait = o.T.line.length; assert.ok(wait > 0); const was = o.said('punch').length, sent = () => o.said('punch').length - was, q = o.T.knobs.guard, f = o.down(q.x, q.y); if (flick) { o.t += 8; o.T.move(f.id, q.x, q.y - 20, o.t); o.t += 8; o.T.move(f.id, q.x, q.y - 50, o.t); o.up(f); o.live(900); assert.equal(sent(), wait + 1, 'the ones that were waiting, and this one'); } else { o.live(120); assert.equal(sent(), 0, 'nothing is thrown under a guard that is coming up'); o.live(400); o.up(f); o.live(900); assert.equal(sent(), 0); } }
  const o = arms(); drum(o, true); o.T.clear(); assert.equal(o.T.line.length, 0);
});
