// The extras of level 4 have to be gone before the picture loses a single point: the pacer of the game on phones made of numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
const { Pacer } = await import('../web/src/pacer.js'), { BOUNCE, EXTRA, Extras, TIER } = await import('../web/src/quality.js');

/** full: ms of a whole picture of level 4 without the extras; hz: of the screen; save: the screen itself goes at thirty. */
function phone({ full, plus = 0.2, sec = 40, hz = 60, auto = true, save = false, rate = 0, latch = true }) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sync = 1000 / hz, beat = save ? 1000 / 30 : sync, out = { value: 0 };
  const P = new Pacer([1, 1.3, 1.7, 2.2], { tier: 3, auto, sync, rate }), X = new Extras(out); P.scene('fight');
  let now = 1000, prev = 0, n = 0, off = null, less = null, with_ = null;
  while (now < sec * 1000) {
    if (P.tick(now, true)) { now += beat; continue; }
    const ms = prev ? now - prev : sync; prev = now; if (latch) X.step(P); if (n++) P.step(ms, false);
    if (X.off) off ??= now; if (less === null && (P.scale < 0.999 || P.tier < 3)) { less = now; with_ = out.value; }
    now += Math.max(1, Math.ceil((full * (P.load / 2.2) ** 2 * (1 + plus * out.value) * (0.97 + 0.06 * rnd())) / beat - 1e-6)) * beat;
  }
  return { P, X, out: out.value, off, less, with: with_, fps: (n / sec) };
}

test('a phone that holds them keeps them, and none is lost to a screen at thirty', () => {
  for (const o of [{ full: 9 }, { full: 9, save: true }, { full: 7, hz: 120 }]) { const r = phone(o); assert.equal(r.out, 1, JSON.stringify(o)); assert.equal(r.less, null, JSON.stringify(o)); }
});
test('a phone that holds level 4 but not them loses them and not one point', () => {
  for (const o of [{ full: 14.5 }, { full: 15 }, { full: 16 }, { full: 15, auto: false }, { full: 7.5, hz: 120, rate: 2 }]) { const r = phone(o); assert.ok(r.off, JSON.stringify(o)); assert.equal(r.out, 0); assert.equal(r.less, null, `${JSON.stringify(o)}: scale moved at ${r.less}`); }
});
test('when the points have to go, the extras are gone before, and the points go at most a second later than they would have', () => {
  for (const full of [18, 19, 22, 30]) { const r = phone({ full }), was = phone({ full, plus: 0, latch: false }); assert.ok(r.off < r.less, `${full}`); assert.equal(r.with, 0, `${full}: ${r.with}`); assert.ok(r.less - was.less <= 1000, `${full}: ${r.less - was.less} ms later`); }
});
test('they come back with the next scene, twice, and then no more', () => {
  const out = { value: 1 }, P = new Pacer([1, 1.3, 1.7, 2.2], { tier: 3, auto: true, sync: 1000 / 60, rate: 0 }), X = new Extras(out); let t = 1000;
  const go = (n, late) => { for (let i = 0; i < n; i++) { P.tick((t += 17), true); if (late) P.slowT = 400; X.step(P); } };
  for (let k = 0; k < 2; k++) { P.scene('fight'); go(200); assert.equal(out.value, 1, `scene ${k}`); go(20, true); assert.equal(out.value, 0); go(200); assert.equal(out.value, 0, 'not while the scene lasts'); P.scene('gym'); go(3); }
  P.scene('fight'); go(200); assert.equal(out.value, 0);
});
test('where nobody writes them they change nothing', () => { assert.equal(EXTRA.value, 0); assert.equal(TIER.value, 2); assert.equal(BOUNCE.value.getHex(), 0); });
