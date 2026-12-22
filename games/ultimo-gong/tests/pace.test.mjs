// Adaptive quality against simulated devices: cost in ms per tier, display limited to a frame rate.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../web/src/stage.js', import.meta.url), 'utf8');
const pace = new Function(`return ({ ${src.slice(src.indexOf('pace(ms)'), src.lastIndexOf('}'))} }).pace`)();
/** Seconds of play on a device: `cost[tier]` ms of work per frame, shown at multiples of `sync` ms. */
function play(cost, sync, sec = 60, tier = 2) {
  const s = { auto: true, tier, ema: 16, slowT: 0, fastT: 0, changes: 0, resize() { this.changes++; }, pace };
  for (let t = 0; t < sec * 1000;) { const ms = Math.max(1, Math.ceil(cost[s.tier] / sync - 1e-6)) * sync; s.pace(ms); t += ms; }
  return s;
}

test('a fast phone keeps the best tier', () => { const s = play([4, 6, 9], 16.67); assert.equal(s.tier, 2); assert.equal(s.changes, 0); });
test('a 120 Hz phone keeps the best tier', () => assert.equal(play([4, 6, 9], 8.33).tier, 2));
test('a slow phone settles where it holds 60 and never swings back', () => { const s = play([8, 14, 24], 16.67); assert.equal(s.tier, 1); assert.equal(s.changes, 1); });
test('a very slow phone ends on the lightest tier', () => { const s = play([26, 45, 70], 16.67); assert.equal(s.tier, 0); assert.ok(s.changes <= 6, `${s.changes} changes`); });
test('low power mode gets its quality back', () => { const s = play([4, 6, 9], 33.33); assert.equal(s.tier, 2); assert.ok(s.changes <= 3, `${s.changes} changes`); });
test('low power mode on a slow phone stays light', () => { const s = play([8, 14, 42], 33.33); assert.ok(s.tier < 2); assert.ok(s.changes <= 5, `${s.changes} changes`); });
