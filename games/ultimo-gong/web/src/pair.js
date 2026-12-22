// The two boxers as one thing: what the camera and the lamps look at. Numbers only, no graphics.
import { turnOf } from './moves.js';

/** x, z: the middle; yaw: from the opponent to the player; gap: metres between their feet. */
export const newPair = () => ({ x: 0, z: 0, yaw: 0, gap: 1.28 });

/**
 * Follows the two of them, p the player and f the opponent ({ x, z }), like an eye: not every step deserves a turn of the
 * head. dt = 0 looks at them at once (a cut, a new round).
 */
export function watch(c, p, f, dt = 0) {
  const x = p.x - f.x, z = p.z - f.z, d = Math.sqrt(x * x + z * z), e = (k) => (dt ? 1 - Math.exp(-k * dt) : 1), yaw = turnOf(Math.atan2(x, z) - c.yaw);
  c.yaw = turnOf(c.yaw + yaw * e(4 + 3 * Math.min(1, Math.abs(yaw) / 0.4))); c.gap += (d - c.gap) * e(d > c.gap ? 3.6 : 2.4);
  c.x += ((p.x + f.x) / 2 - c.x) * e(8); c.z += ((p.z + f.z) / 2 - c.z) * e(8);
  return c;
}
