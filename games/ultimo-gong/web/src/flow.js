// The button of the dodge: one touch, and the fight says which dodge it is. No graphics, no state, and nothing that happens by itself:
// without a touch nobody moves. Where the left thumb (or the stick) is going comes first; with the feet still it is what a boxer would
// do from there.
import { angleTo, ROPES } from './feet.js';

const NEAR = 1.8; // m: from here a dodge with the feet going forwards goes round the other one, see stepInput in sim.js
/** The punch that is on its way to b, or nothing. */
export const coming = (b) => { const a = b.foe.act; return a && a.k === 'punch' && !a.done ? a : null; };

/** The side to go to when nobody says which: -1 left, 1 right. Away from the glove that comes; if none does, towards the middle of the
 *  ring when the ropes are close, otherwise away from his stronger hand. */
export function aside(b) {
  const a = coming(b), right = b.x * Math.cos(b.yaw) - b.z * Math.sin(b.yaw); // how far the middle of the ring is to his right
  if (a) { // a straight and a blow to the body can be left on either side: on the ropes the free one is better
    const off = a.side === 'R' ? 1 : -1; return a.type !== 'hook' && a.type !== 'upper' && right * off < 0.55 - ROPES ? -off : off;
  }
  if (Math.abs(right) > 1.1) return right > 0 ? 1 : -1;
  return b.foe.lead === 'L' ? 1 : -1;
}
/** The side on which going round him finds him open sooner: the one where he already is, or the one of his front hand. */
function round(b) {
  const f = b.foe, a = Math.atan2(b.x - f.x, b.z - f.z) - f.yaw, off = Math.atan2(Math.sin(a), Math.cos(a)); return angleTo(f, b) > 0.12 ? (off > 0 ? 1 : -1) : f.lead === 'L' ? 1 : -1;
}
/** Metres between his back and the ropes. */
function room(b) { const x = -Math.sin(b.yaw), z = -Math.cos(b.yaw), far = (p, d) => (d > 1e-6 ? (ROPES - p) / d : d < -1e-6 ? (-ROPES - p) / d : 9); return Math.min(far(b.x, x), far(b.z, z)); }

/** What the button does now for boxer b of match m. x, y: where the legs are asked to go, right and forwards, -1 to 1.
 *  Returns an order as thumbs.js writes them: { k: 'dodge', dir } or { k: 'back' }. */
export function dash(m, x = 0, y = 0, b = m.p) {
  if (Math.abs(x) > 0.3 && Math.abs(x) > -y * 0.8) return { k: 'dodge', dir: x > 0 ? 1 : -1 };
  if (y < -0.45) return { k: 'back' };
  const a = coming(b); if (a) return { k: 'dodge', dir: aside(b) };
  if (y > 0.45 && m.gap < NEAR) return { k: 'dodge', dir: round(b) };
  if (m.gap < 1.12 && room(b) > 0.7) return { k: 'back' }; // chest to chest and nothing in the air: some room
  return { k: 'dodge', dir: aside(b) };
}
/** The same thing for whoever draws the button: L, R (a side step), B (the step back), TL, TR (round him). */
export function sight(m, x = 0, y = 0, b = m.p) { const c = dash(m, x, y, b); return c.k === 'back' ? 'B' : (y > 0.55 && m.gap < NEAR ? 'T' : '') + (c.dir > 0 ? 'R' : 'L'); }
