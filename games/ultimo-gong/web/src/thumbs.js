// What the thumbs mean: places and times in, commands out. No page in here, so the tests can play it like a hand.
//
// Left half of the screen: a stick is born under the thumb and leads the feet, in every direction. Thrown to one side and let
// go at once it is a dodge, so the right thumb is free to answer.
// Right half: two gloves, two dodges, the guard. A tap on a glove is a straight; drawn from there upwards it is an uppercut,
// downwards a blow to the body, to either side a hook. From a dodge the thumb may slide onto a glove: that is the counter.
// Keys and gamepad speak through brace, sit and feet; what they throw goes straight to whoever listens.
const DEAD = 7, FULL = 42;    // px: from where the feet begin to move, and full speed
const FLING = 230;            // ms: a stick thrown aside and let go within this time is a dodge
const STILL = 50, SLOW = 120; // ms: a thumb that has not moved on a glove is a tap; if it has moved a little, a while longer
const SWAP = 150;             // ms after the straight has left: the same thumb may still turn it into another punch
const AGAIN = 170;            // ms: a thumb left on a glove is ready for the next flick
const DOWN = 24;              // px: the guard thumb this much lower covers the body
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/**
 * Where everything is on a screen of w × h pixels, inside the safe area: { L, R, left, right, guard, medal, stick }, each { x, y, r }.
 * Two columns under the right thumb, so that left is always on the left; the gloves in the middle, where it rests.
 */
export function pad(w, h, { right = 0, bottom = 0, left = 0 } = {}) {
  const gap = Math.max(8, Math.min(w, h) * 0.022), R = w - Math.max(12, right + 4), B = h - Math.max(14, bottom);
  const r = clamp(Math.min((w / 2 - (w - R) - gap * 1.6) / 4, h * 0.1), 27, 52), d = r * 0.84, g = r * 0.78, x2 = R - r, x1 = x2 - 2 * r - gap;
  const y3 = B - d, y2 = y3 - d - gap - r, y1 = y2 - r - gap - g;
  return { L: { x: x1, y: y2, r }, R: { x: x2, y: y2, r }, left: { x: x1, y: y3, r: d }, right: { x: x2, y: y3, r: d }, guard: { x: x2, y: y1, r: g }, medal: { x: x1, y: y1, r: g }, stick: { x: Math.max(left + 14 + r * 1.5, w * 0.22), y: y2 + d * 0.5, r: r * 1.35 } };
}
/** Length of a flick in pixels: short enough for a thumb, long enough for a shaky tap. */
export const flick = (w, h) => clamp(Math.min(w, h) * 0.045, 15, 24);

export class Thumbs {
  /** send(command): { k: 'punch', type, side, swap, tap }, { k: 'dodge', dir }, { k: 'guard', on, low }, { k: 'move', x, y } (right and up on the screen, -1 to 1). */
  constructor(send) { this.send = send; this.quick = true; this.lay(pad(390, 844), 390, 844); this.fingers = new Map(); this.clear(true); }
  /** The places of the buttons, see pad(). */
  lay(at, w, h) { this.at = at; this.w = w; this.h = h; this.step = flick(w, h); }
  clear(quiet) {
    this.fingers.clear(); this.brace = false; this.sit = false; this.feet = [0, 0]; // guard, low guard and legs asked by keys or triggers
    if (quiet) { this.on = this.low = false; this.go = [0, 0]; this.stick = null; } else this.sync();
  }
  /** Whether a finger is on this button now. */
  holds(b) { for (const q of this.fingers.values()) if (q.b === b) return true; return false; }

  /** The button meant by a touch: the nearest one; from far away, the nearest glove. null: the side of the stick. */
  hit(x, y) {
    const A = this.at, off = (k) => Math.hypot(x - A[k].x, y - A[k].y) - A[k].r, near = (l) => l.reduce((a, b) => (off(b) < off(a) ? b : a)), k = near(['L', 'R', 'left', 'right', 'guard']), half = x < this.w / 2;
    return off(k) < (half ? 6 : A.L.r * 0.7) ? k : half ? null : near(['L', 'R']);
  }
  down(id, x, y, t) {
    const b = this.hit(x, y), k = b === null ? 'stick' : b === 'guard' ? b : b.length > 1 ? 'dodge' : 'glove';
    if (k === 'stick') for (const o of this.fingers.values()) if (o.k === k) return; // one stick is enough
    this.fingers.set(id, { k, b, x, y, t, x0: x, y0: y, t0: t, ax: x, ay: y, far: 0, sent: 0, done: false, idle: false, low: false });
    if (k === 'dodge') this.dodge(b); this.sync();
  }
  move(id, x, y, t) {
    const q = this.fingers.get(id); if (!q) return; this.now = t; q.x = x; q.y = y; q.t = t; const dx = x - q.x0, dy = y - q.y0, l = Math.hypot(dx, dy); q.far = Math.max(q.far, l);
    if (q.k === 'stick') { const sx = x - q.ax, sy = y - q.ay, s = Math.hypot(sx, sy); if (s > FULL) { q.ax += sx * (1 - FULL / s); q.ay += sy * (1 - FULL / s); } } // it follows the thumb
    else if (q.k === 'guard') q.low = dy > (q.low ? DOWN * 0.5 : DOWN);
    else if (q.k === 'dodge') { const b = this.hit(x, y), A = this.at[b]; if (b && b !== q.b && Math.hypot(x - A.x, y - A.y) < A.r) this.slide(q, b, t); }
    else if (!q.done && l >= this.step) this.draw(q, dx, dy, t);
    this.sync();
  }
  up(id, t, lost = false) {
    const q = this.fingers.get(id); if (!q) return; this.now = t; this.fingers.delete(id); this.sync(); if (lost) return;
    if (q.k === 'glove' && !q.done && !q.sent && !q.idle) this.punch('straight', q);
    if (q.k === 'stick') { const dx = q.x - q.x0, dy = q.y - q.y0; if (t - q.t0 <= FLING && Math.abs(dx) >= this.step * 1.15 && Math.abs(dx) > Math.abs(dy) * 1.3) this.dodge(dx < 0 ? 'left' : 'right'); }
  }
  /** From a dodge onto another button, without lifting. */
  slide(q, b, t) {
    q.b = b; if (b === 'guard') { q.k = b; q.y0 = q.y; return; } if (b.length > 1) return this.dodge(b);
    Object.assign(q, { k: 'glove', x0: q.x, y0: q.y, t0: t, sent: t, done: true }); this.punch('straight', q);
  }
  /** A flick from a glove. */
  draw(q, dx, dy, t) {
    const up = Math.abs(dy) > Math.abs(dx) * 0.95; q.done = true; if (q.sent && t - q.sent > SWAP) return; // thumbs move in arcs: a bit of extra room for up and down
    this.punch(up ? (dy < 0 ? 'upper' : 'body') : 'hook', q, !!q.sent); q.sent = t;
  }
  dodge(b) { this.send({ k: 'dodge', dir: b === 'left' ? -1 : 1 }); }
  /** ago: for who waits for the thumb to leave, how long before it had come down, in seconds. */
  punch(type, q, swap = false) { this.send({ k: 'punch', type, side: q.b, ...(swap ? { swap } : {}), ...(this.quick ? {} : { ago: Math.max(0, (this.now - q.t0) / 1000) }), ...(type === 'straight' ? { tap: true } : {}) }); }

  /** Once a frame: things that happen while nobody moves. quick: a tap counts before the thumb leaves. */
  tick(t) {
    this.now = t;
    for (const q of this.fingers.values()) if (q.k === 'glove') {
      if (!q.done && !q.sent && !q.idle && t - q.t0 >= (this.quick ? (q.far < 4 ? STILL : SLOW) : AGAIN * 1.4)) { this.punch('straight', q); q.sent = t; }
      if ((q.done || (q.sent && t - q.sent > SWAP)) && t - q.t > 60 && t - q.sent > AGAIN) Object.assign(q, { done: false, sent: 0, idle: true, x0: q.x, y0: q.y, t0: t, far: 0 });
    }
    this.sync();
  }
  /** Tells who listens what guard and legs are, when they change. */
  sync() {
    let on = this.sit || this.brace, low = this.sit, x = this.feet[0], y = this.feet[1]; this.stick = null;
    for (const q of this.fingers.values()) {
      if (q.k === 'guard') { on = true; low = q.low; } if (q.k !== 'stick') continue;
      const sx = q.x - q.ax, sy = q.y - q.ay, l = Math.hypot(sx, sy) || 1, room = sx < 0 ? clamp(q.x0 - 6, 20, FULL) : FULL, full = FULL + (room - FULL) * Math.abs(sx / l), k = clamp((l - DEAD) / (full * 0.86 - DEAD)); // near the edge of the glass the way is shorter
      this.stick = { x: q.ax, y: q.ay, dx: sx, dy: sy }; if (k > Math.hypot(x, y)) { x = (sx / l) * k; y = (-sy / l) * k; }
    }
    if (on !== this.on || low !== this.low) { this.on = on; this.low = low; this.send({ k: 'guard', on, low }); }
    const g = this.go; if (Math.abs(x - g[0]) + Math.abs(y - g[1]) > 0.04 || (!x && !y && (g[0] || g[1]))) { this.go = [x, y]; this.send({ k: 'move', x, y }); }
  }
}
