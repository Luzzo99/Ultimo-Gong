// The two buttons: the guard and the dodge. Where they are, what a thumb on them says, and which dodge the fight makes of a touch.
// Run: node --test tests/flow.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DODGE, isDodge } from '../web/src/moves.js';
import { Match, playerSpec } from '../web/src/sim.js';
import { obey } from '../web/src/spar.js';
import { foe } from '../web/src/roster.js';
import { aside, dash, sight } from '../web/src/flow.js';
import { LIMITS, CONTROLS, repair } from '../web/src/career.js';
import { knobs, rest, Thumbs } from '../web/src/thumbs.js';

const SCREENS = [['iPhone', 390, 844, { bottom: 34, top: 59 }], ['iPhone lying down', 844, 390, { bottom: 21, right: 59, left: 59 }], ['small', 320, 568, {}], ['small lying down', 568, 320, {}], ['large', 430, 932, { bottom: 34, top: 59 }], ['iPad', 820, 1180, { bottom: 20 }], ['iPad lying down', 1180, 820, { bottom: 20 }]];
const both = () => ({ guard: true, dodge: true });
function hand(w = 390, h = 844, inset = { bottom: 34, top: 59 }, more = {}) {
  const log = [], T = Object.assign(new Thumbs((c) => log.push(c)), more); T.lay(w, h); T.knobs = knobs(w, h, inset, { flip: T.flip }); if (!more.shown) T.shown = both(); const at = { ...rest(w, h, inset), ...T.knobs };
  const o = { T, log, at, t: 1000, id: 0, down(b, dx = 0, dy = 0) { const id = ++o.id, f = { id, x: at[b].x + dx, y: at[b].y + dy }; T.down(id, f.x, f.y, o.t); return f; },
    go(f, dx, dy, ms) { const n = Math.max(1, Math.round(ms / 8)), { x, y } = f; for (let i = 1; i <= n; i++) { o.t += ms / n; f.x = x + (dx * i) / n; f.y = y + (dy * i) / n; T.move(f.id, f.x, f.y, o.t); T.tick(o.t); } }, wait(ms) { for (let i = 0; i < ms / 8; i++) { o.t += 8; T.tick(o.t); } }, up(f) { T.up(f.id, o.t); }, touch(b, ms = 60) { const f = o.down(b); o.wait(ms); o.up(f); },
    acts: () => log.filter((c) => !['guard', 'move', 'empty'].includes(c.k)).map((c) => [c.k, c.type, c.side, c.dir].filter((v) => v !== undefined && v !== '').join(' ')), said: (k) => log.filter((c) => c.k === k), last: (k) => log.filter((c) => c.k === k).pop() };
  return o;
}

test('the two buttons are on the glass, one on each side, large enough and out of the way, on every screen and at every size', () => {
  for (const [name, w, h, inset] of SCREENS) for (const size of [LIMITS.tKnob[0], 1, LIMITS.tKnob[1]]) for (const flip of [false, true]) {
    const K = knobs(w, h, inset, { size, flip }), R = rest(w, h, inset), l = flip ? K.dodge : K.guard, r = flip ? K.guard : K.dodge, say = `${name} ${size}`;
    for (const q of [l, r]) { assert.ok(q.x - q.r >= (inset.left || 0) + 8 && q.x + q.r <= w - (inset.right || 0) - 8 && q.y + q.r <= h - (inset.bottom || 0) - 8 && q.y - q.r > h * 0.38, `${say}: inside`); assert.ok(q.r * 2 >= 49, `${say}: a thumb finds it`); }
    assert.ok(l.x < w * 0.3 && r.x > w * 0.7, `${say}: one on each side`); assert.ok(r.x - l.x - l.r - r.r > w * 0.36, `${say}: the ring stays free`); assert.equal(l.y, r.y);
    if (size === 1) for (const [q, a] of [[l, R.left], [r, R.right]]) assert.ok(Math.hypot(q.x - a.x, q.y - a.y) > q.r * 0.9, `${say}: where a thumb rests there is no button`);
  }
  assert.ok(CONTROLS.tKnob === 1 && CONTROLS.tShade > 0.5); assert.deepEqual([repair({ set: { tKnob: 9, tShade: -1 } }).set.tKnob, repair({ set: { tKnob: 9, tShade: -1 } }).set.tShade], [LIMITS.tKnob[1], LIMITS.tShade[0]]);
});

test('the guard: at once under the thumb, as long as it is held, and the feet still walk with it', () => {
  const o = hand(), f = o.down('guard'); assert.deepEqual(o.said('guard'), [{ k: 'guard', on: true, low: false }], 'without waiting'); assert.deepEqual(o.T.keep, o.at.guard); assert.ok(o.T.held('guard'));
  o.wait(900); o.go(f, 6, 5, 60); assert.equal(o.said('move').length, 0, 'a thumb that rolls does not walk'); o.go(f, 40, 0, 120); let m = o.last('move'); assert.ok(m.x > 0.9 && Math.abs(m.y) < 0.25, JSON.stringify(m)); o.go(f, -46, -60, 160); m = o.last('move'); assert.ok(m.y > 0.8, JSON.stringify(m)); assert.equal(o.said('guard').length, 1, 'and it stays up');
  o.up(f); assert.deepEqual([o.last('guard').on, o.last('move').x, o.last('move').y], [false, 0, 0]); assert.equal(o.T.keep, null); assert.deepEqual(o.acts(), [], 'nothing else happens, however quickly it moved');
  // The other thumb throws while this one holds.
  const q = hand(), g = q.down('guard'); q.wait(300); const r = q.down('right'); q.go(r, 0, -56, 80); q.up(r); q.wait(100); q.touch('right', 40); assert.deepEqual(q.acts(), ['punch upper R', 'punch straight R']); assert.ok(q.last('guard').on); q.up(g);
  // The left thumb already walks: whichever finger takes the button is the guard and nothing else.
  const s = hand(), w = s.down('left'); s.wait(150); s.go(w, 0, -44, 100); const k = s.down('guard'); s.wait(200); s.go(k, 30, 0, 60); assert.ok(s.last('guard').on && s.last('move').y > 0.9); s.up(k); assert.equal(s.last('guard').on, false); assert.ok(s.last('move').y > 0.9, 'the feet go on'); assert.deepEqual(s.acts(), []);
});
test('the guard never eats a punch: a swipe that begins on it is the punch that it draws, wherever on the button it begins; one that waits, or goes slowly, walks', () => {
  const map = {}; for (const [w, h, e] of [[390, 844, { bottom: 34, top: 59 }], [844, 390, { bottom: 21, right: 59, left: 59 }], [320, 568, {}]]) for (const flip of [false, true]) for (const [dx, dy, type] of [[0, -60, 'upper'], [-14, -52, 'upper'], [58, 0, 'hook'], [50, 18, 'hook'], [0, 50, 'body']]) for (const [ox, oy] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) for (const [wait, ms] of [[0, 60], [0, 110], [60, 90], [100, 70]]) {
    const o = hand(w, h, e, { flip, map }), r = o.at.guard.r, f = o.down('guard', ox * r, oy * r); o.wait(wait); o.go(f, dx * (flip ? -1 : 1), dy, ms); const at = o.acts(); o.up(f); o.wait(300); assert.deepEqual(o.acts(), [`punch ${type} ${flip ? 'R' : 'L'}`], `${type} from ${ox} ${oy}, after ${wait} in ${ms} ms, on ${w}`); if (wait < 100) assert.equal(at.length, 1, `before the thumb lifts, on ${w}`); assert.deepEqual(o.said('guard').map((c) => c.on), [true, false], 'the gloves come down to throw it'); const m = o.last('move'); assert.ok(!m || (!m.x && !m.y));
  }
  for (const [wait, ms] of [[150, 90], [400, 60], [0, 420]]) { const o = hand(), f = o.down('guard'); o.wait(wait); o.go(f, 0, -60, ms); o.wait(260); assert.ok(o.last('move').y > 0.8, `${wait} ${ms}`); assert.ok(o.last('guard').on); o.up(f); assert.deepEqual(o.acts(), []); }
  const t = hand(); for (let i = 0; i < 3; i++) { t.touch('guard', 60); t.wait(300); } assert.deepEqual(t.acts(), [], 'touched, it is only the guard'); const u = hand(); for (let i = 0; i < 2; i++) { const f = u.down('guard'); u.go(f, 0, -56, 70); u.up(f); u.wait(60); } assert.deepEqual(u.acts(), ['punch upper L', 'punch upper L']); assert.ok(!u.said('guard').some((c) => c.low), 'two quick uppercuts are not two touches of the guard');
});
test('two touches, the second one kept: the low guard; anything slower is the high one again', () => {
  const o = hand(); o.touch('guard', 70); o.wait(70); const f = o.down('guard'); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: true }); o.wait(800); assert.ok(o.last('guard').low); o.up(f); assert.equal(o.last('guard').on, false);
  const s = hand(); s.touch('guard', 70); s.wait(260); s.down('guard'); assert.equal(s.last('guard').low, false, 'too late'); const l = hand(); l.touch('guard', 400); l.wait(70); l.down('guard'); assert.equal(l.last('guard').low, false, 'it had been held'); assert.deepEqual([...o.acts(), ...s.acts(), ...l.acts()], []);
});

test('the dodge: one order at the touch, none while it is kept down, and it tells where the legs are going', () => {
  const o = hand(), f = o.down('dodge'); assert.deepEqual(o.log, [{ k: 'dash', x: 0, y: 0 }], 'before the thumb lifts'); o.wait(900); o.up(f); o.wait(300); assert.deepEqual(o.log, [{ k: 'dash', x: 0, y: 0 }], 'kept down it is nothing else');
  for (const [dx, dy, x, y] of [[-60, 0, -1, 0], [60, 0, 1, 0], [0, 60, 0, -1], [0, -60, 0, 1]]) { const s = hand(), w = s.down('left'); s.wait(150); s.go(w, dx, dy, 100); s.touch('dodge'); const c = s.last('dash'); assert.ok(Math.abs(c.x - x) < 0.05 && Math.abs(c.y - y) < 0.05, JSON.stringify(c)); assert.equal(s.said('dash').length, 1); }
  const g = hand(), k = g.down('guard'); g.wait(150); g.go(k, -60, 0, 100); g.touch('dodge'); assert.ok(g.last('dash').x < -0.9, 'the thumb of the guard says it too'); for (let i = 0; i < 6; i++) { g.touch('dodge', 40); g.wait(40); } assert.equal(g.said('dash').length, 7, 'as many as the touches: how often he may dodge is for the rules');
});
test('the thumb that has dodged answers without lifting, and what it draws is never a second dodge', () => {
  for (const wait of [16, 60, 500]) for (const [dx, dy, want] of [[0, -58, 'punch upper R'], [-60, 0, 'punch hook R'], [-50, 16, 'punch hook R'], [4, -175, 'punch upper R'], [0, 52, 'punch body R']]) { const o = hand(), f = o.down('dodge'); o.wait(wait); o.go(f, dx, dy, 90); o.up(f); o.wait(300); assert.deepEqual(o.acts(), ['dash', want], `after ${wait} ms`); }
  // A thumb that only slips off the button has not drawn anything, nor one that drifts there; and with a new touch the hook is there at once.
  for (const [dx, dy] of [[-24, 3], [2, -26], [20, 10], [60, 0]]) { const o = hand(), f = o.down('dodge'); o.wait(30); o.go(f, dx, dy, 80); o.up(f); o.wait(200); assert.deepEqual(o.acts(), ['dash'], `${dx} ${dy}`); } const s = hand(), q = s.down('dodge'); s.wait(200); s.go(q, -40, 0, 900); s.up(q); assert.deepEqual(s.acts(), ['dash']);
  for (const pause of [16, 48, 120]) { const w = hand(); w.touch('dodge', 48); w.wait(pause); const k = w.down('right'); w.go(k, -58, 0, 72); assert.deepEqual(w.acts(), ['dash', 'punch hook R']); w.up(k); w.wait(40); w.touch('dodge', 40); const z = w.down('dodge'); w.go(z, -60, 0, 72); w.up(z); assert.deepEqual(w.acts().slice(2), ['dash', 'dash', 'punch hook R']); }
});

test('the left thumb says where to and never dodges by itself: one order for a touch of the button, and none without it', () => {
  for (const [dx, dy] of [[0, 60], [-60, 0], [60, 0]]) { const o = hand(), w = o.down('left'); o.wait(140); o.go(w, dx, dy, 60); o.touch('dodge', 20); o.wait(200); o.up(w); o.wait(200); assert.deepEqual(o.acts(), ['dash'], `${dx},${dy}`); const w2 = o.down('left'); o.go(w2, dx, dy, 40); o.up(w2); o.wait(200); assert.ok(o.acts().slice(1).every((x) => x.startsWith('punch')), 'thrown on its own it is a punch, or nothing'); }
  // All over the glass, with the buttons there: whatever a thumb does, a dodge has begun on the button.
  let on = 0; for (const [w, h] of [[390, 844], [844, 390]]) for (let x = 8; x < w; x += 24) for (let y = h * 0.26; y < h; y += 24) for (const [dx, dy] of [[0, 0], [-60, 0], [60, 0], [0, 60], [-40, 30]]) { const o = hand(w, h), k = o.T.over(x, y) === 'dodge', f = 900; o.T.down(f, x, y, o.t); for (let i = 1; i <= 8; i++) { o.t += 8; o.T.move(f, x + (dx * i) / 8, y + (dy * i) / 8, o.t); o.T.tick(o.t); } o.T.up(f, o.t); o.wait(200); on += k; assert.deepEqual(o.log.filter((c) => ['dash', 'dodge', 'back'].includes(c.k)).map((c) => c.k), k ? ['dash'] : [], `${Math.round(x)} ${Math.round(y)} towards ${dx} ${dy} on ${w}`); }
  assert.ok(on > 40, String(on));
});
test('a button that is not shown is glass like the rest; whoever walks with the right thumb has the two swapped', () => {
  const o = hand(390, 844, {}, { shown: { guard: false, dodge: false } }); o.touch('dodge', 60); o.wait(100); assert.deepEqual(o.acts(), ['punch straight R']); o.touch('guard', 60); assert.deepEqual(o.acts(), ['punch straight R', 'punch straight L']); o.touch('guard', 900); assert.equal(o.said('guard').length, 0);
  const f = hand(390, 844, {}, { flip: true }); assert.ok(f.T.knobs.guard.x > f.T.knobs.dodge.x); f.touch('guard', 60); assert.equal(f.said('guard').length, 2); f.touch('dodge'); assert.equal(f.said('dash').length, 1);
  const h = hand(); h.T.full = true; const a = h.down('dodge'); h.t += 20; const b = h.down('right'); h.wait(100); h.up(a); h.up(b); assert.deepEqual(h.acts(), ['dash', 'punch straight R'], 'a dodge and a tap are two things'); const l = hand(), c = l.down('guard'); l.T.up(c.id, l.t, true); assert.equal(l.last('guard').on, false, 'taken away by the system');
});

test('down and up without lifting is the special move, when there is one; without it, a blow to the body as always', () => {
  const vee = (full, down = 46, up = 60, ms = 90, b = 'right') => { const o = hand(390, 844, {}, { full }), f = o.down(b); o.go(f, 0, down, ms); o.go(f, 4, -up, ms); o.up(f); o.wait(300); return o.acts(); };
  for (const [d, u, ms] of [[30, 40, 60], [46, 60, 90], [80, 110, 160], [60, 200, 140]]) for (const b of ['left', 'right']) { assert.deepEqual(vee(true, d, u, ms, b), ['special']); assert.deepEqual(vee(false, d, u, ms, b), [`punch body ${b === 'left' ? 'L' : 'R'}`]); }
  const o = hand(390, 844, {}, { full: true }), f = o.down('right'); o.go(f, 0, 56, 90); o.up(f); o.wait(200); assert.deepEqual(o.acts(), ['punch body R']); const s = hand(390, 844, {}, { full: true }), q = s.down('right'); s.go(q, 0, 56, 90); s.wait(120); assert.deepEqual(s.acts(), ['punch body R'], 'as soon as the thumb stops'); assert.ok(!vee(true, 46, 60, 620).includes('special'), 'slowly it is not that gesture');
  const d = hand(390, 844, {}, { full: true }), k = d.down('dodge'); d.wait(40); d.go(k, 0, 40, 60); d.go(k, 0, -60, 80); d.up(k); d.wait(200); assert.deepEqual(d.acts(), ['dash', 'special'], 'with the thumb that has just dodged');
  const b = hand(390, 844, {}, { full: true, vee: false }), z = b.down('right'); b.go(z, 0, 36, 56); assert.deepEqual(b.acts(), ['punch body R'], 'where a button asks for it, the blow to the body does not wait to see whether the thumb comes back'); b.go(z, 0, -60, 80); b.up(z); assert.equal(b.acts().length, 1);
});

// ---- which dodge it is -------------------------------------------------------------------------------
const quiet = () => ({ ...structuredClone(foe('bullone')), gap: [1e6, 1e6], hp: 5000, guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } });
const spec = playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 });
function ring(d = 1.4, x = 0, z = 0, yaw = 0, south = false) { const m = new Match({ player: spec, foe: { ...quiet(), south }, seed: 4, size: { p: 1, f: 1 }, assist: false }); m.start(); m.stand(d, x, z, yaw); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain(); return m; }
const run = (m, s) => { const out = []; for (let i = 0; i < s * 120; i++) { m.step(); out.push(...m.drain()); } return out; };

test('with the thumb still, the button takes him away from the glove that comes, in time, whichever it is', () => {
  for (const type of ['straight', 'hook', 'upper', 'body']) for (const side of ['L', 'R']) for (const early of type === 'body' ? [0.15, 0.18, 0.24] : [0.1, 0.18, 0.24]) { // under the ribs it takes a moment more, as with every dodge
    const m = ring(1.32); m.throwPunch(m.f, type, side, { tell: 0.9 }); while (m.f.act.hit - m.f.act.t > early) m.step(); m.drain(); obey(m, { k: 'dash', x: 0, y: 0 }); const ev = run(m, 0.6), said = `${type} ${side} at ${early}`;
    assert.equal(ev.filter((e) => e.ev === 'dodge' && e.who === 'p').length, 1, said); assert.equal(ev.find((e) => e.ev === 'dodge').dir, side === 'R' ? 1 : -1, said); assert.ok(!ev.some((e) => e.ev === 'hit'), `${said}: ${ev.map((e) => e.ev)}`); assert.ok(ev.some((e) => e.ev === 'slip' && e.who === 'p'), said); assert.ok(m.p.counter > 0 || ev.length, said);
  }
});
test('the left thumb decides whenever it is going somewhere; the rest comes from where the two of them are', () => {
  const m = ring(1.5), kind = (x, y) => { const c = dash(m, x, y); return c.k + (c.dir || ''); };
  assert.deepEqual([kind(-1, 0), kind(1, 0), kind(0.7, 0.7), kind(-0.5, 0.8), kind(0, -1), kind(0.3, -0.9), kind(0.8, -0.6)], ['dodge-1', 'dodge1', 'dodge1', 'dodge-1', 'back', 'back', 'dodge1']); m.throwPunch(m.f, 'hook', 'R', { tell: 0.9 }); assert.equal(kind(-1, 0), 'dodge-1', 'even towards the glove: it is his choice'); assert.equal(kind(0, -1), 'back');
  // Forwards and near: round him, which is what the rules make of it.
  const near = ring(1.5); near.move(0, 1); near.step(); near.drain(); obey(near, { k: 'dash', x: 0, y: 1 }); assert.equal(run(near, 0.1).find((e) => e.ev === 'dodge').move, 'pivot'); assert.equal(sight(ring(1.5), 0, 1)[0], 'T'); assert.equal(sight(ring(2.4), 0, 1).length, 1);
  // Off the ropes, towards the middle; chest to chest, a step back; and never into the ropes behind him.
  for (const [x, z, yaw] of [[1.9, 0, 0], [-1.9, 0, 0], [0, 1.9, Math.PI / 2], [0, -1.9, Math.PI / 2]]) { const r = ring(1.4, x, z, yaw), was = Math.hypot(r.p.x, r.p.z); obey(r, { k: 'dash', x: 0, y: 0 }); run(r, 0.5); assert.ok(Math.hypot(r.p.x, r.p.z) < was - 0.1, `from ${x}, ${z}`); }
  assert.equal(dash(ring(1.0)).k, 'back'); assert.equal(dash(ring(1.0, 0, 2.1)).k, 'dodge', 'the ropes are behind him'); const s = ring(1.4); assert.equal(aside(s.p), 1); assert.equal(aside(ring(1.4, 0, 0, 0, true).p), -1, 'away from the stronger hand of a south paw');
  for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = ring(1.5), c = dash(q, x, y); assert.equal(sight(q, x, y).at(-1), c.k === 'back' ? 'B' : c.dir > 0 ? 'R' : 'L', 'what is drawn is what happens'); }
});
test('it is a dodge like the others: same cost, same times, and no more of them', () => {
  const a = ring(), b = ring(); a.evade(1); obey(b, { k: 'dash', x: 1, y: 0 }); run(a, 0.6); run(b, 0.6); assert.deepEqual([b.p.st, b.p.x, b.p.z, b.p.stat.moves], [a.p.st, a.p.x, a.p.z, a.p.stat.moves]);
  const m = ring(); let n = 0, last = -9; for (let i = 0; i < 240; i++) { obey(m, { k: 'dash', x: 1, y: 0 }); m.step(); for (const e of m.drain()) if (e.ev === 'dodge') { n++; assert.ok(m.clock - last >= DODGE.side.again * 0.95, 'not before the last one is over'); last = m.clock; } } assert.ok(n >= 3 && n <= 9, String(n)); assert.ok(m.p.st < m.p.stMax - 20, 'and they tire him');
  // Without a touch nobody moves, whatever comes.
  const s = ring(1.32); s.throwPunch(s.f, 'straight', 'R', { tell: 0.9 }); for (let i = 0; i < 160; i++) { sight(s, 0, 0); s.step(); assert.ok(!isDodge(s.p.act)); } assert.ok(s.p.hp < s.p.max);
  // A dodge, and the answer of the same thumb.
  const h = hand(), f = ring(1.32); let told = 0; const live = (ms) => { const ev = []; for (let i = 0; i < ms / 8; i++) { h.t += 8; h.T.tick(h.t); while (told < h.log.length) obey(f, h.log[told++]); f.step(); ev.push(...f.drain()); } return ev; }; f.throwPunch(f.f, 'straight', 'R', { tell: 0.9 }); while (f.f.act.hit - f.f.act.t > 0.18) live(8); const q = h.down('dodge'), ev = live(160); for (let i = 1; i <= 7; i++) { h.T.move(q.id, q.x, q.y - 9 * i, h.t); ev.push(...live(8)); } h.up(q); ev.push(...live(500)); assert.ok(ev.some((e) => e.ev === 'slip')); assert.equal(ev.find((e) => e.ev === 'hit' && e.who === 'f')?.tag, 'counter');
});

test('nothing else on the glass all the time: two buttons, and a third that is hidden until there is something to do with it', () => {
  const hud = readFileSync(new URL('../web/src/hud.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../web/src/main.js', import.meta.url), 'utf8'); assert.equal((hud.match(/\bknob\('/g) || []).length, 2); assert.deepEqual([...hud.matchAll(/<button/g)].length, 1, 'the clock, that pauses'); assert.match(main, /FULL = \['guard', 'dodge'\]/); assert.match(hud, /const DEED = `<div class="knob once" hidden>/); assert.equal((hud.match(/node\(DEED\)/g) || []).length, 1);
});
