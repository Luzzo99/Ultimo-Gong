// What the hands say: the stick on the left, gloves, dodges and guard on the right. Played with numbers, no page.
// Run: node --test tests/thumbs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, playerSpec } from '../web/src/sim.js';
import { obey } from '../web/src/spar.js';
import { foe } from '../web/src/roster.js';
const { Thumbs, pad } = await import('../web/src/thumbs.js');

const SCREENS = [['iPhone', 390, 844, { bottom: 34 }], ['iPhone lying down', 844, 390, { bottom: 21, right: 47, left: 47 }], ['small', 320, 568, {}], ['small lying down', 568, 320, {}], ['large', 430, 932, { bottom: 34 }], ['iPad', 820, 1180, { bottom: 20 }], ['iPad lying down', 1180, 820, { bottom: 20 }]];
/** A hand: commands heard in `log`; time goes on in frames of 8 ms. */
function hand(w = 390, h = 844, inset = { bottom: 34 }) {
  const log = [], T = new Thumbs((c) => log.push(c)), at = pad(w, h, inset); T.lay(at, w, h);
  const o = { T, log, at, t: 1000, id: 0,
    down(x, y) { const id = ++o.id; T.down(id, x, y, o.t); return { id, x, y }; },
    on(b, dx = 0, dy = 0) { return o.down(at[b].x + dx, at[b].y + dy); },
    /** Moves in a straight line at an even speed. */
    go(f, dx, dy, ms) { const n = Math.max(1, Math.round(ms / 8)), x = f.x, y = f.y; for (let i = 1; i <= n; i++) { o.t += ms / n; f.x = x + (dx * i) / n; f.y = y + (dy * i) / n; T.move(f.id, f.x, f.y, o.t); T.tick(o.t); } },
    wait(ms) { for (let i = 0; i < ms / 8; i++) { o.t += 8; T.tick(o.t); } },
    up(f) { T.up(f.id, o.t); },
    acts: () => log.filter((c) => !['guard', 'move'].includes(c.k)).map((c) => [c.k, c.type, c.side, c.dir, c.swap && 'swap'].filter((v) => v !== undefined && v !== false).join(' ')), last: (k) => log.filter((c) => c.k === k).pop(), said: (k) => log.filter((c) => c.k === k) };
  return o;
}

test('the buttons fit every screen: inside it, on the right half, apart from each other, large enough for a thumb', () => {
  for (const [name, w, h, inset] of SCREENS) {
    const A = pad(w, h, inset), B = ['L', 'R', 'left', 'right', 'guard', 'medal'].map((k) => [k, A[k]]);
    for (const [k, b] of B) { assert.ok(b.x - b.r >= w / 2 - 6 && b.x + b.r <= w - (inset.right || 0) && b.y + b.r <= h - (inset.bottom || 0) && b.y - b.r > h * 0.27, `${name}: ${k} ${JSON.stringify(b)}`); assert.ok(b.r * 2 >= 42, `${name}: ${k} is ${Math.round(b.r * 2)} px`); }
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(B[i][1].x - B[j][1].x, B[i][1].y - B[j][1].y) > B[i][1].r + B[j][1].r + 3, `${name}: ${B[i][0]} and ${B[j][0]}`);
    assert.ok(A.left.x < A.right.x && A.L.x < A.R.x, 'left is on the left'); assert.ok(A.L.y - A.L.r > h * 0.5 || w > h, `${name}: the boxers keep the upper half`);
    assert.ok(A.stick.x + A.stick.r < A.L.x - A.L.r + 12 && A.stick.x - A.stick.r > 0, `${name}: the stick has its own place`);
  }
});

test('a glove: tap, up, down, either side', () => {
  for (const [, w, h, inset] of SCREENS) for (const side of 'LR') {
    for (const [dx, dy, want] of [[0, -44, 'upper'], [0, 44, 'body'], [-44, 0, 'hook'], [44, 0, 'hook'], [30, 30, 'body']]) for (const ms of [40, 70, 110]) {
      const o = hand(w, h, inset), f = o.on(side, 4, -3); o.t += 8; o.go(f, dx, dy, ms); o.up(f); o.wait(300); assert.deepEqual(o.acts(), [`punch ${want} ${side}`], `${want} in ${ms} ms on ${w} x ${h}`);
    }
    const o = hand(w, h, inset), f = o.on(side); o.go(f, 4, 3, 30); o.up(f); o.wait(300); assert.deepEqual(o.acts(), [`punch straight ${side}`], 'a shaky tap');
  }
});

test('a tap counts before the thumb leaves, and can still become another punch', () => {
  const o = hand(), f = o.on('L'), t = o.t; while (!o.acts().length) o.wait(8); assert.ok(o.t - t <= 56, `${o.t - t} ms`); o.wait(400); o.up(f); assert.deepEqual(o.acts(), ['punch straight L'], 'and it is one punch only');
  const s = hand(), g = s.on('R'); s.wait(56); s.go(g, 0, -40, 60); s.up(g); assert.deepEqual(s.acts(), ['punch straight R', 'punch upper R swap']);
  const n = hand(); n.T.quick = false; const k = n.on('R'); n.wait(80); n.go(k, 0, -40, 60); n.up(k); assert.deepEqual(n.acts(), ['punch upper R'], 'in the exercises it waits, so that no punch is the wrong one');
});

test('a thumb left on a glove goes on punching with flicks', () => {
  const o = hand(), f = o.on('L'); o.go(f, 0, -34, 48); o.wait(260); o.go(f, 34, 0, 48); o.wait(260); o.go(f, 0, 34, 48); o.up(f); assert.deepEqual(o.acts(), ['punch upper L', 'punch hook L', 'punch body L']);
});

test('fast hands: two thumbs, two fingers, as many punches as touches', () => {
  const o = hand(); for (let i = 0; i < 8; i++) { const f = o.on(i % 2 ? 'R' : 'L', (i * 7) % 11 - 5, (i * 5) % 9 - 4); o.wait(40); o.up(f); o.wait(40); } assert.equal(o.acts().length, 8); assert.equal(o.acts().filter((a) => a.endsWith('L')).length, 4);
});

test('dodges leave at the first touch, and slide into the answer', () => {
  for (const [b, dir, glove] of [['left', -1, 'L'], ['right', 1, 'R']]) {
    const o = hand(), f = o.on(b); assert.deepEqual(o.acts(), [`dodge ${dir}`]); const A = o.at; o.go(f, A[glove].x - f.x, A[glove].y - f.y, 90); o.up(f); o.wait(300); assert.deepEqual(o.acts(), [`dodge ${dir}`, `punch straight ${glove}`]);
    const q = hand(), g = q.on(b, 5, 5); q.go(g, 6, -8, 60); q.wait(300); q.up(g); assert.deepEqual(q.acts(), [`dodge ${dir}`], 'a thumb that rests there says nothing more');
  }
});

test('the stick: any direction, as fast as it is far, from wherever the thumb lands', () => {
  for (const [x, y] of [[86, 660], [150, 520], [40, 760]]) for (let a = 0; a < 360; a += 30) {
    const o = hand(), f = o.down(x, y), dx = Math.cos((a * Math.PI) / 180), dy = Math.sin((a * Math.PI) / 180), far = dx < 0 ? Math.min(46, x - 4) : 46; o.go(f, dx * far, -dy * far, 260); o.wait(40); const m = o.last('move');
    assert.ok(Math.hypot(m.x, m.y) > 0.9, `${a}° from ${x}: ${JSON.stringify(m)}`); assert.ok(Math.abs(Math.atan2(m.y * dx - m.x * dy, m.x * dx + m.y * dy)) < 0.06, `${a}°: ${JSON.stringify(m)}`); o.up(f); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]); assert.deepEqual(o.acts(), []);
  }
  const o = hand(), f = o.down(90, 650); o.go(f, 0, -20, 200); const slow = o.last('move').y; assert.ok(slow > 0.25 && slow < 0.7, `half way: ${slow}`); o.go(f, 0, -70, 200); assert.ok(o.T.stick.y < 650 - 40, 'the base follows a thumb that goes far'); o.go(f, 44, 44, 120); assert.ok(o.last('move').x > 0.6, 'and it turns at once'); assert.equal(o.said('guard').length, 0, 'walking is not a guard');
});

test('the stick thrown aside is a dodge; pushed and kept there, it is walking', () => {
  for (const dir of [-1, 1]) { const o = hand(), f = o.down(95, 650); o.go(f, dir * 48, 6, 90); assert.ok(o.last('move').x * dir > 0.8, 'the feet are already on their way'); o.up(f); assert.deepEqual(o.acts(), [`dodge ${dir}`]); }
  const slow = hand(), f = slow.down(95, 650); slow.go(f, 48, 0, 90); slow.wait(400); slow.up(f); assert.deepEqual(slow.acts(), []); const up = hand(), g = up.down(95, 650); up.go(g, 10, -48, 90); up.up(g); assert.deepEqual(up.acts(), [], 'forwards it is a step'); const tap = hand(), k = tap.down(95, 650); tap.wait(60); tap.up(k); assert.deepEqual(tap.log, [], 'a tap there does nothing');
});

test('the guard lasts as long as the thumb; lower, it covers the body', () => {
  const o = hand(), f = o.on('guard'); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: false }); o.go(f, 0, 30, 60); assert.equal(o.last('guard').low, true); o.go(f, 0, -26, 60); assert.equal(o.last('guard').low, false);
  const g = o.down(90, 650); o.go(g, 0, 44, 120); assert.ok(o.last('move').y < -0.9, 'stepping back behind the gloves'); assert.equal(o.last('guard').on, true); o.up(f); assert.equal(o.last('guard').on, false); assert.deepEqual(o.acts(), []);
});

test('nothing is lost: every touch on the right half does something, the stick never punches', () => {
  for (const [, w, h, inset] of SCREENS) for (let x = 6; x < w; x += 23) for (let y = h * 0.3; y < h - 4; y += 23) { const o = hand(w, h, inset), f = o.down(x, y); o.wait(40); o.up(f); if (x > w / 2) assert.ok(o.acts().length === 1 || o.said('guard').length, `${x} ${y} on ${w} x ${h}`); else assert.ok(!o.acts().some((a) => a.startsWith('punch')) || Math.hypot(x - o.at.L.x, y - o.at.L.y) < o.at.L.r + 7, `${x} ${y} on ${w} x ${h}`); }
});

test('both hands at once, in a real fight: walk in, dodge with the left thumb, answer with the right', () => {
  const f = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }, m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: f, seed: 4, size: { p: 1, f: 1 } }), o = hand(); m.start(); m.stand(1.9); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain();
  let said = 0, ev = []; const live = (ms) => { for (let i = 0; i < ms / 8; i++) { o.t += 8; o.T.tick(o.t); while (said < o.log.length) obey(m, o.log[said++]); m.step(); ev.push(...m.drain()); } }, slide = (k, dx, dy, ms) => { const n = Math.round(ms / 8), x = k.x, y = k.y; for (let i = 1; i <= n; i++) { k.x = x + (dx * i) / n; k.y = y + (dy * i) / n; o.T.move(k.id, k.x, k.y, o.t); live(8); } };
  let a = o.down(90, 650); slide(a, 0, -46, 100); live(450); assert.ok(m.gap < 1.6, `${m.gap.toFixed(2)} m`); o.up(a); live(200);
  m.throwPunch(m.f, 'straight', 'R', { tell: 0.6 }); live(340); a = o.down(90, 650); slide(a, 46, 0, 80); o.up(a); const t = m.clock, b = o.on('R'); live(60); o.up(b); live(420);
  const slip = ev.find((e) => e.ev === 'slip'), hit = ev.find((e) => e.ev === 'hit'); assert.ok(slip && slip.who === 'p', 'dodged'); assert.equal(hit?.who, 'f'); assert.equal(hit.tag, 'counter'); assert.ok(m.clock - t < 0.55);
});

test('keys and gamepad: guard, low guard and legs last as long as somebody holds them', () => {
  const o = hand(); o.T.brace = true; o.T.feet = [1, 0]; o.T.sync(); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: false }); assert.equal(o.last('move').x, 1); o.T.brace = false; o.T.sit = true; o.T.sync(); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: true });
  o.T.clear(); assert.equal(o.last('guard').on, false); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]);
});
