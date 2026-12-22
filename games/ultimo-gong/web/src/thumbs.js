// What the thumbs mean: places and times in, commands out. No page in here, so the tests can play it like a hand.
//
// One thumb. Tap: straight. Flick up: uppercut, inwards: hook, down: body, outwards: slip; farther outwards: a step to the side.
// A thumb that stays is a guard. Dragged slowly it leads the feet, and a flick from there still punches or slips.
// Both thumbs at once. Down: duck, and low guard for as long as they stay. To the same side: pivot.
// Keys and gamepad sticks speak the same language through flick(), brace and feet.
export const TOGETHER = 95; // ms: two thumbs this close in time are one gesture
export const TAP = 190;
const REST = 170;    // a thumb that has not moved for this long is a guard, and may lead the feet
const WINDOW = 90;   // a flick is judged on the last stretch of its way
const DEAD = 11, FULL = 44; // px: from where the feet begin to move, and full speed
const FAR = 250;     // the flick outwards may still become a step this long after it began
const AGAIN = 230;   // a thumb left on the glass after a punch becomes a guard again
const HELD = 140;    // a key kept down this long: the slip becomes a step
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export class Thumbs {
  /** send(command): { k: 'punch', type, side, tap }, { k: 'slip', dir, long }, { k: 'duck', both }, { k: 'pivot', dir, both }, { k: 'guard', on, low }, { k: 'move', x, y } (right and up on the screen, -1 to 1). */
  constructor(send) { this.send = send; this.step = 20; this.fingers = new Map(); this.clear(true); }
  clear(quiet) {
    for (const q of this.fingers.values()) q.on = false; this.fingers.clear(); this.was = {}; this.crouch = null; this.wait = new Set();
    this.brace = false; this.sit = false; this.feet = [0, 0]; // guard, low guard and legs asked by keys or triggers
    if (quiet) { this.on = this.low = false; this.go = [0, 0]; } else this.sync();
  }
  /** Length of the outward flick that is a step. */
  get long() { return Math.max(62, this.step * 2.9); }

  // ---- fingers ----------------------------------------------------------------------------------
  down(id, x, y, t, side) { this.fingers.set(id, { on: true, side, x, y, t, x0: x, y0: y, t0: t, ax: x, ay: y, max: 0, trail: [[x, y, t]], done: false, held: false, stick: false, turning: false, far: null, at: 0, tap: true }); this.sync(); }
  move(id, x, y, t) {
    const q = this.fingers.get(id); if (!q) return;
    if (!q.held && !q.done && t - q.t0 > REST && q.max < DEAD) q.held = true; // it had come to rest before this move
    const last = q.trail[q.trail.length - 1]; if (t - last[2] > WINDOW) { q.trail = [[last[0], last[1], t - 16]]; q.turning = false; } // it was still until a moment ago
    q.trail.push([x, y, t]); while (q.trail.length > 2 && q.trail[1][2] <= t - WINDOW) q.trail.shift();
    q.x = x; q.y = y; q.t = t; q.max = Math.max(q.max, Math.hypot(x - q.x0, y - q.y0));
    // The same flick going on.
    if (q.far) { if (t - q.far.t > FAR) q.far = null; else if ((x - q.far.x) * q.far.dir >= this.long) { const dir = q.far.dir; q.far = null; this.send({ k: 'slip', dir, long: true }); } }
    if (q.done) return;
    const [px, py, pt] = q.trail[0], wx = x - px, wy = y - py, w = Math.hypot(wx, wy), dx = x - q.x0, dy = y - q.y0;
    if (!q.held) {
      if (Math.hypot(dx, dy) < this.step) return;
      if (t - q.t0 < 240 || w / Math.max(1, t - pt) > 0.12) return this.gesture(q, dx, dy, t, q.x0);
      q.held = true; // so slow that it is a hand looking for the way, not a blow
    }
    // From a stick already bent it takes more to be a flick, and going back through the middle is only a change of direction.
    const bx = px - q.ax, by = py - q.ay, b = Math.hypot(bx, by);
    if (q.turning && w / Math.max(1, t - pt) < 0.16) q.turning = false;
    if (q.stick && b > 16 && bx * wx + by * wy < -0.5 * b * w) q.turning = true;
    if (!q.turning && w >= (q.stick ? Math.max(this.step * 1.9, 38) : this.step)) return this.gesture(q, wx, wy, t, px);
    let sx = x - q.ax, sy = y - q.ay, l = Math.hypot(sx, sy);
    if (!q.stick) { if (l < DEAD) { q.ax += sx * 0.04; q.ay += sy * 0.04; return; } if (w / Math.max(24, t - pt) > this.step / WINDOW) return; q.stick = true; q.tap = false; } // too quick: it may still become a flick
    if (l > FULL) { q.ax += sx * (1 - FULL / l); q.ay += sy * (1 - FULL / l); } // the stick follows the thumb
    this.sync();
  }
  up(id, t, lost = false) {
    const q = this.fingers.get(id); if (!q) return;
    this.fingers.delete(id); q.on = false; this.sync();
    if (!q.done && !lost && q.tap && t - q.t0 < TAP) this.send({ k: 'punch', type: 'straight', side: q.side, tap: true });
  }
  gesture(q, dx, dy, t, from) {
    const way = Math.abs(dy) > Math.abs(dx) * 0.95 ? (dy < 0 ? 'up' : 'down') : dx < 0 ? 'left' : 'right'; // thumbs move in arcs: a bit of extra room for up and down
    q.done = true; q.stick = q.turning = q.tap = false; q.at = t; q.far = null; this.sync();
    if (!this.flick(q.side, way, t, q) && (way === 'left') === (q.side === 'L') && (way === 'left' || way === 'right')) q.far = { x: from, t, dir: way === 'left' ? -1 : 1 };
    this.sync();
  }

  // ---- the language ------------------------------------------------------------------------------------
  /** A flick of one hand: up, down, left or right. With the same one of the other hand it means something else. by: { on }, who is doing it. Returns whether it was a gesture of two. */
  flick(side, way, t, by = { on: false }) {
    const o = this.was[side === 'L' ? 'R' : 'L'], me = (this.was[side] = { way, t, by, free: true });
    if (o) { o.by.far = null; this.wait.delete(o.by); } // the other hand has said something else: that slip stays a slip
    if (o && o.free && o.way === way && way !== 'up' && t - o.t <= TOGETHER) {
      o.free = me.free = false;
      if (way === 'down') { if (o.by.on && by.on) this.crouch = [o.by, by]; this.send({ k: 'duck', both: true }); } else this.send({ k: 'pivot', dir: way === 'right' ? 1 : -1, both: true });
      return true;
    }
    if (way === 'up' || way === 'down') this.send({ k: 'punch', type: way === 'up' ? 'upper' : 'body', side });
    else this.send((way === 'right') === (side === 'L') ? { k: 'punch', type: 'hook', side } : { k: 'slip', dir: side === 'L' ? -1 : 1 });
    return false;
  }
  /** The same for a key or a stick: kept down on the outer side, the slip becomes a step. */
  press(side, way, t, by) { if (!this.flick(side, way, t, by) && (way === 'left') === (side === 'L') && (way === 'left' || way === 'right')) this.hold(way === 'left' ? -1 : 1, t, by); this.sync(); }
  hold(dir, t, by) { for (const b of this.wait) b.far = null; this.wait.clear(); by.far = { t, dir }; this.wait.add(by); }

  /** Once a frame: things that happen while nobody moves. */
  tick(t) {
    for (const q of this.fingers.values()) if (q.done && t - q.at > AGAIN && t - q.t > 60) { Object.assign(q, { done: false, held: true, x0: q.x, y0: q.y, ax: q.x, ay: q.y, max: 0, far: null, trail: [[q.x, q.y, q.t]] }); }
    for (const b of this.wait) { if (!b.on || !b.far) this.wait.delete(b); else if (t - b.far.t > HELD) { const dir = b.far.dir; b.far = null; this.wait.delete(b); this.send({ k: 'slip', dir, long: true }); } }
    this.sync();
  }
  /** Tells who listens what guard and legs are, when they change. */
  sync() {
    if (this.crouch && !(this.crouch[0].on && this.crouch[1].on)) this.crouch = null;
    const low = !!this.crouch || this.sit; let on = low || this.brace, x = this.feet[0], y = this.feet[1], far = Math.hypot(x, y); this.stick = null;
    for (const q of this.fingers.values()) {
      if (!q.done) on = true; if (!q.stick) continue;
      const sx = q.x - q.ax, sy = q.y - q.ay, l = Math.hypot(sx, sy) || 1, k = clamp((l - DEAD * 0.7) / (FULL * 0.86 - DEAD * 0.7)); this.stick = { x: q.ax, y: q.ay, dx: sx, dy: sy };
      if (k > far) { far = k; x = (sx / l) * k; y = (-sy / l) * k; }
    }
    if (on !== this.on || low !== this.low) { this.on = on; this.low = low; this.send({ k: 'guard', on, low }); }
    const g = this.go; if (Math.abs(x - g[0]) + Math.abs(y - g[1]) > 0.04 || (!x && !y && (g[0] || g[1]))) { this.go = [x, y]; this.send({ k: 'move', x, y }); }
  }
}
