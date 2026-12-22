// What the hands say: taps, flicks, the guard, the feet, two thumbs at once. Played with numbers, no page.
// Run: node --test tests/thumbs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const { Thumbs, TOGETHER } = await import('../web/src/thumbs.js');

/** A hand: commands heard in `log`; time goes on in frames of 8 ms. */
function hand() {
  const log = [], T = new Thumbs((c) => log.push(c)), h = { T, log, t: 1000, id: 0,
    down(x, y, side) { const id = ++h.id; T.down(id, x, y, h.t, side); return { id, x, y }; },
    /** Moves in a straight line at an even speed. */
    go(f, dx, dy, ms) { const n = Math.max(1, Math.round(ms / 8)), x = f.x, y = f.y; for (let i = 1; i <= n; i++) { h.t += ms / n; f.x = x + (dx * i) / n; f.y = y + (dy * i) / n; T.move(f.id, f.x, f.y, h.t); T.tick(h.t); } },
    two(f, g, a, b, ms, late = 0) { const n = Math.max(1, Math.round(ms / 8)), A = [f.x, f.y], B = [g.x, g.y], w = Math.round(late / 8); for (let i = 1; i <= n + w; i++) { h.t += 8; for (const [q, s, d, j] of [[f, A, a, i], [g, B, b, i - w]]) if (j > 0 && j <= n) { q.x = s[0] + (d[0] * j) / n; q.y = s[1] + (d[1] * j) / n; T.move(q.id, q.x, q.y, h.t); } T.tick(h.t); } },
    wait(ms) { for (let i = 0; i < ms / 8; i++) { h.t += 8; T.tick(h.t); } },
    up(f) { T.up(f.id, h.t); },
    said: (k) => log.filter((c) => c.k === k), acts: () => log.filter((c) => !['guard', 'move'].includes(c.k)).map((c) => [c.k, c.type, c.side, c.dir, c.long && 'long', c.both && 'both'].filter((v) => v !== undefined && v !== false).join(' ')), last: (k) => log.filter((c) => c.k === k).pop() };
  return h;
}

test('one thumb: everything it always said, as fast as before', () => {
  for (const [side, x] of [['L', 90], ['R', 300]]) {
    const out = side === 'L' ? -1 : 1;
    for (const [dx, dy, want] of [[0, -40, `punch upper ${side}`], [0, 40, `punch body ${side}`], [-40 * out, 0, `punch hook ${side}`], [40 * out, 0, `slip ${out}`], [-30 * out, 30, `punch body ${side}`]]) for (const ms of [50, 90, 150, 230]) {
      const h = hand(), f = h.down(x, 500, side); h.wait(16); const t = h.t; h.go(f, dx, dy, ms); h.up(f);
      assert.deepEqual(h.acts(), [want], `${want} in ${ms} ms`); assert.ok(h.t - t <= ms + 1);
    }
    const h = hand(), f = h.down(x, 500, side); h.wait(90); h.go(f, 5, 3, 24); h.up(f); assert.deepEqual(h.acts(), [`punch straight ${side}`], 'a shaky tap');
  }
});

test('a thumb that stays is a guard, and still strikes from there', () => {
  const h = hand(), f = h.down(90, 500, 'L'); assert.deepEqual(h.last('guard'), { k: 'guard', on: true, low: false }); h.wait(600);
  h.go(f, -34, 4, 60); assert.deepEqual(h.acts(), ['slip -1'], 'a slip from the guard'); assert.equal(h.last('guard').on, false);
  h.wait(400); assert.equal(h.last('guard').on, true, 'left on the glass, it is a guard again'); assert.equal(h.said('move').length, 0);
  h.go(f, 0, -36, 60); assert.deepEqual(h.acts(), ['slip -1', 'punch upper L'], 'and the next flick needs no lifting'); h.wait(300); h.up(f);
  assert.equal(h.last('guard').on, false); assert.equal(h.acts().length, 2, 'lifting it is not a tap');
});

test('a small tremble of a resting thumb moves nothing', () => {
  const h = hand(), f = h.down(90, 500, 'L'), g = h.down(300, 500, 'R'); h.wait(200);
  for (let i = 0; i < 200; i++) { h.T.move(f.id, 90 + Math.sin(i) * 4 + i * 0.05, 500 + Math.cos(i * 1.7) * 4, (h.t += 30)); h.T.move(g.id, 300 - i * 0.05, 500 + Math.sin(i * 0.7) * 5, h.t); h.T.tick(h.t); }
  assert.deepEqual(h.acts(), []); assert.equal(h.said('move').length, 0, 'ten pixels in six seconds are not a step'); assert.equal(h.said('guard').length, 1);
});

test('dragged slowly it leads the feet, behind the guard', () => {
  const h = hand(), f = h.down(90, 500, 'L'); h.wait(220); h.go(f, 0, -46, 260);
  assert.deepEqual(h.acts(), []); let m = h.last('move'); assert.ok(m.y > 0.9 && Math.abs(m.x) < 0.1, JSON.stringify(m)); assert.equal(h.last('guard').on, true);
  assert.ok(h.T.stick && h.T.stick.dy < -30, 'the page can draw it');
  h.go(f, 46, 46, 260); m = h.last('move'); assert.ok(m.x > 0.9 && Math.abs(m.y) < 0.35, `to the right: ${JSON.stringify(m)}`);
  h.go(f, -92, 0, 130); assert.deepEqual(h.acts(), [], 'a quick change of direction is not a slip'); m = h.last('move'); assert.ok(m.x < -0.9, JSON.stringify(m));
  h.wait(200); h.go(f, 0, 70, 70); assert.deepEqual(h.acts(), ['punch body L'], 'a real flick is'); assert.deepEqual([h.last('move').x, h.last('move').y], [0, 0], 'and the feet stop');
  h.wait(300); h.go(f, 0, -30, 300); assert.ok(h.last('move').y > 0.4); h.up(f); assert.deepEqual([h.last('move').x, h.last('move').y], [0, 0]); assert.equal(h.acts().length, 1);
});

test('the longer flick is a step to the side: one gesture, no waiting', () => {
  const h = hand(), f = h.down(300, 500, 'R'); h.go(f, 96, 6, 130); h.up(f); assert.deepEqual(h.acts(), ['slip 1', 'slip 1 long']);
  const g = hand(), k = g.down(300, 500, 'R'); g.go(k, 40, 0, 60); g.wait(200); g.go(k, 40, 0, 200); g.up(k); assert.deepEqual(g.acts(), ['slip 1'], 'later it is something else');
  const q = hand(), a = q.down(90, 500, 'L'); q.go(a, -40, 0, 60); const b = q.down(300, 500, 'R'); q.wait(16); q.up(b); q.go(a, -40, 0, 60); q.up(a); assert.deepEqual(q.acts(), ['slip -1', 'punch straight R', 'slip -1 long'], 'a tap of the other hand leaves the gesture alone');
});

test('two thumbs: down is a duck, and low guard while they stay', () => {
  for (const late of [0, 24, 64]) {
    const h = hand(), f = h.down(90, 500, 'L'), g = h.down(300, 500, 'R'); h.wait(30); h.two(f, g, [0, 44], [2, 44], 70, late);
    assert.deepEqual(h.acts().slice(-1), ['duck both'], `${late} ms apart: ${h.acts()}`); assert.ok(h.acts().length <= 2); assert.deepEqual(h.last('guard'), { k: 'guard', on: true, low: true });
    h.wait(500); assert.equal(h.last('guard').low, true, 'still down'); h.go(f, -36, 0, 60); assert.equal(h.acts().pop(), 'slip -1', 'from there a slip goes under the punches'); assert.equal(h.last('guard').low, true);
    h.wait(400); h.up(g); assert.deepEqual(h.last('guard'), { k: 'guard', on: true, low: false }, 'one thumb: high guard'); h.up(f); assert.equal(h.last('guard').on, false);
  }
  const h = hand(), f = h.down(90, 500, 'L'), g = h.down(300, 500, 'R'); h.wait(400); h.two(f, g, [0, 40], [0, 40], 60); assert.equal(h.last('duck').both, true, 'from the high guard too'); assert.equal(h.last('guard').low, true);
});

test('two thumbs to the same side are a pivot', () => {
  for (const [dx, dir] of [[42, 1], [-42, -1]]) for (const late of [0, 48]) {
    const h = hand(), f = h.down(150, 500, 'L'), g = h.down(300, 500, 'R'); h.wait(20); h.two(f, g, [dx, 3], [dx, -3], 70, late); h.up(f); h.up(g);
    assert.equal(h.acts().pop(), `pivot ${dir} both`, h.acts().join(', ')); assert.ok(!h.acts().some((a) => a.includes('long')), 'and never a step as well');
  }
  const h = hand(), f = h.down(150, 500, 'L'), g = h.down(300, 500, 'R'); h.two(f, g, [42, 0], [-42, 0], 70); assert.deepEqual(h.acts().sort(), ['punch hook L', 'punch hook R'], 'towards each other they are two hooks');
});

test('quick hands are not taken for two thumbs together', () => {
  const h = hand(); for (const [side, x] of [['L', 90], ['R', 300], ['L', 90], ['R', 300]]) { const f = h.down(x, 500, side); h.go(f, 0, 36, 56); h.up(f); h.wait(TOGETHER - 40); }
  assert.deepEqual(h.acts(), ['punch body L', 'punch body R', 'punch body L', 'punch body R']);
});

test('keys and sticks: the same words', () => {
  const h = hand(), a = { on: true }, b = { on: true }; h.T.press('L', 'left', h.t, a); h.wait(80); a.on = false; h.wait(200); assert.deepEqual(h.acts(), ['slip -1'], 'a short press');
  h.T.press('L', 'left', h.t, (a.on = true, a)); h.wait(200); assert.deepEqual(h.acts().slice(1), ['slip -1', 'slip -1 long'], 'kept down: the step'); a.on = false; h.wait(200); h.log.length = 0;
  const c = { on: true }, d = { on: true }, n = hand(); n.T.press('L', 'left', n.t, c); n.wait(90); n.T.press('R', 'right', n.t, d); n.wait(90); d.on = false; n.wait(200); assert.deepEqual(n.acts(), ['slip -1', 'slip 1'], 'one key still down while the other says something else: no step');
  Object.assign(a, { on: true }); h.T.press('L', 'down', h.t, a); h.wait(40); h.T.press('R', 'down', h.t, b); assert.deepEqual(h.acts(), ['punch body L', 'duck both']); assert.equal(h.last('guard').low, true); b.on = false; h.wait(8); assert.equal(h.last('guard').on, false);
  h.T.brace = true; h.T.feet = [1, 0]; h.T.sync(); assert.equal(h.last('guard').on, true); assert.equal(h.last('move').x, 1); h.T.clear(); assert.equal(h.last('guard').on, false); assert.deepEqual([h.last('move').x, h.last('move').y], [0, 0]);
});
