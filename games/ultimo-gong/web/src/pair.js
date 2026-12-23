// The two boxers as one thing: what the camera and the lamps look at. Numbers only, no graphics.
import { turnOf } from './moves.js';

/** x, z: the middle; yaw: from the opponent to the player; gap: metres between their feet. */
export const newPair = () => ({ x: 0, z: 0, yaw: 0, gap: 1.28 });

/**
 * Follows the two of them, p the player and f the opponent ({ x, z }), like an eye: not every step deserves a turn of the
 * head. dt = 0 looks at them at once (a cut, a new round). haste: 1 while the player steps aside in a hurry, and the eye goes with him.
 */
export function watch(c, p, f, dt = 0, haste = 0) {
  const x = p.x - f.x, z = p.z - f.z, d = Math.sqrt(x * x + z * z), e = (k) => (dt ? 1 - Math.exp(-k * dt) : 1), yaw = turnOf(Math.atan2(x, z) - c.yaw);
  c.yaw = turnOf(c.yaw + yaw * e((4 + 3 * Math.min(1, Math.abs(yaw) / 0.4)) * (1 + 0.8 * haste))); c.gap += (d - c.gap) * e(d > c.gap ? 3.6 : 2.4);
  c.x += ((p.x + f.x) / 2 - c.x) * e(8 + 6 * haste); c.z += ((p.z + f.z) / 2 - c.z) * e(8 + 6 * haste);
  return c;
}
/** How much of a hurry boxer b is in: from the start of a dodge until a little after it. */
export const hasteOf = (b, clock) => (b.last && b.last.k === 'side' ? Math.max(0, 1 - Math.max(0, clock - b.last.at - 0.30) / 0.35) : 0);
