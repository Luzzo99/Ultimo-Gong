// What the thumbs mean: places and times in, commands out. No page in here, so the tests can play it like a hand.
//
// Nothing is drawn on the glass and there is nothing to aim at: a gesture counts for its shape, wherever it is made.
// Left thumb: drag, and the feet go that way, as fast as the drag is long.
// Right thumb: a tap is the jab; a short flick upwards the straight of the other hand; a long one, from the bottom to the top,
// the uppercut; a slanting one the hook, of the hand on that side; downwards a blow to the body; to one side the dodge. A thumb
// that stays where it is holds the guard, drawn lower it covers the body, and from there it may flick again without lifting.
// Two fingers together, when the grit is full: the signature punch.
// Keys and gamepad speak through brace, sit and feet; what they throw goes straight to whoever listens.
const DEAD = 7, FULL = 42;  // px: from where the feet begin to move, and full speed
const FLING = 230;          // ms: the left thumb thrown aside and lifted within this time is a dodge too
const STILL = 10, TINY = 13; // px: a thumb that has not moved; a flick shorter than this is only a shaky tap
const HOLD = 130, DRIFT = 70; // ms: a still thumb becomes the guard; one that drifts slowly, a little later
const TAP = 220;            // ms: a thumb lifted before this was a slow tap, even if the gloves had begun to go up
const STOP = 45;            // ms: a thumb that has come to rest at the end of a flick
const AGAIN = 170, BACK = 250; // ms after a gesture: a thumb left on the glass may flick again, and then goes back to the guard
const LATELY = 100;         // ms: a flick from the guard is a movement this quick
const DOWN = 24;            // px: the thumb of the guard this much lower covers the body
const TOGETHER = 140;       // ms: two fingers that come down this close are one gesture
/** Length in pixels from which a flick upwards is an uppercut: short, middle, long. */
export const SWEEPS = [100, 130, 165];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Length of a flick in pixels: short enough for a thumb, long enough for a shaky tap. */
export const flick = (w, h) => clamp(Math.min(w, h) * 0.055, 20, 26);
/** Where the two thumbs rest on a screen of w × h pixels, inside the safe area: only the lesson draws something there. */
export function rest(w, h, { right = 0, bottom = 0, left = 0 } = {}) {
  const tall = h > w, y = h - bottom - (tall ? clamp(h * 0.17, 96, 190) : clamp(h * 0.27, 78, 200));
  return { left: { x: clamp(w * (tall ? 0.24 : 0.15), left + 66, w * 0.4), y }, right: { x: w - clamp(w * (tall ? 0.26 : 0.17), right + 76, w * 0.4), y } };
}

// Where one gesture ends and the next begins, in degrees: 0 to the right, 90 up. Dodges have the most room, and a thumb that
// goes away from the palm leans to the left, so upwards does too.
const WAYS = [['right', -38, 27], ['upright', 27, 62], ['up', 62, 120], ['upleft', 120, 153], ['left', 153, 218], ['downleft', 218, 255], ['down', 255, 285], ['downright', 285, 322]];
/** Which way a flick goes, and whether it is far enough from the next one to be sure at once. */
export function way(dx, dy) {
  let a = (Math.atan2(-dy, dx) * 180) / Math.PI; if (a < -38) a += 360;
  const [k, from, to] = WAYS.find((w) => a >= w[1] && a < w[2]) || WAYS[0]; return { k, a, sure: a - from > 8 && to - a > 8 };
}

export class Thumbs {
  /** send(command): { k: 'punch', type, side, ago }, { k: 'dodge', dir }, { k: 'guard', on, low }, { k: 'move', x, y } (right and up on the screen, -1 to 1), { k: 'special' }.
   *  side is '' where the gesture does not say which hand: the rules choose the one that comes naturally. ago: seconds since the finger had come down. */
  constructor(send) { this.send = send; this.south = false; this.full = false; this.sweep = 1; this.free = false; this.last = null; this.lay(390, 844); this.fingers = new Map(); this.clear(true); }
  /** The size of the glass. */
  lay(w, h) { this.w = w; this.h = h; this.step = flick(w, h); }
  /** From here on, upwards, it is an uppercut. free: no uppercuts, however long the flick (the lesson is measuring it). */
  get long() { return this.free ? 1e9 : Math.min(SWEEPS[this.sweep] || SWEEPS[1], this.h * 0.36); }
  clear(quiet) {
    this.fingers.clear(); this.brace = false; this.sit = false; this.feet = [0, 0]; // guard, low guard and legs asked by keys or triggers
    if (quiet) { this.on = this.low = false; this.go = [0, 0]; this.stick = null; } else this.sync();
  }
  /** Whether a finger is on the glass. */
  get busy() { return this.fingers.size > 0; }

  down(id, x, y, t) {
    this.now = t; const all = [...this.fingers.values()], legs = x < this.w / 2 && !all.some((q) => q.k === 'stick'); // the legs have one thumb; any other finger is a hand
    const q = { k: legs ? 'stick' : 'hand', at: 'new', x, y, t, x0: x, y0: y, t0: t, born: t, ax: x, ay: y, far: 0, sent: 0, low: false, fresh: true, mate: null, trail: [[t, x, y]] };
    if (this.full) for (const o of all) if (t - o.born < TOGETHER && o.far < STILL && o.at === 'new' && !o.mate) { o.mate = q; q.mate = o; break; }
    this.fingers.set(id, q); this.sync();
  }
  move(id, x, y, t) {
    const q = this.fingers.get(id); if (!q) return; this.now = t; if (Math.hypot(x - q.x, y - q.y) < 0.5) return; q.x = x; q.y = y; q.t = t; q.far = Math.max(q.far, Math.hypot(x - q.x0, y - q.y0));
    if (q.mate && q.far >= STILL) { q.mate.mate = null; q.mate = null; }
    if (q.k === 'stick') { const sx = x - q.ax, sy = y - q.ay, s = Math.hypot(sx, sy); if (s > FULL) { q.ax += sx * (1 - FULL / s); q.ay += sy * (1 - FULL / s); } } // it follows the thumb
    else if (q.k === 'hand') {
      q.trail.push([t, x, y]); while (q.trail.length > 2 && t - q.trail[1][0] > LATELY) q.trail.shift();
      if (q.at === 'guard' || q.at === 'ready') this.again(q, t); if (q.at === 'new' || q.at === 'up') this.read(q, t);
    }
    this.sync();
  }
  up(id, t, lost = false) {
    const q = this.fingers.get(id); if (!q) return; this.now = t; this.fingers.delete(id); this.sync(); if (lost) return;
    if (q.mate) return this.both(q);
    if (q.k === 'hand') { const l = Math.hypot(q.x - q.x0, q.y - q.y0); if (q.at === 'up' || (q.at === 'new' && l >= TINY)) this.act(q); else if ((q.at === 'new' && t - q.t0 < HOLD + DRIFT) || (q.at === 'guard' && q.fresh && q.far < STILL && t - q.born < TAP)) this.punch('straight', this.south ? 'R' : 'L', q); }
    if (q.k === 'stick') { const dx = q.x - q.x0, dy = q.y - q.y0; if (t - q.t0 <= FLING && Math.abs(dx) >= this.step * 1.1 && Math.abs(dx) > Math.abs(dy) * 1.3) this.dodge(dx < 0 ? -1 : 1); }
  }

  /** A flick on its way: a dodge leaves as soon as it is clear, hooks and blows to the body a moment later; upwards everything depends on how far it goes. */
  read(q, t) {
    const dx = q.x - q.x0, dy = q.y - q.y0, l = Math.hypot(dx, dy); if (l < this.step) return; const w = way(dx, dy), aside = w.k === 'left' || w.k === 'right';
    if (q.at === 'up' || (w.k === 'up' && l >= this.step * 1.6)) { q.at = 'up'; if (l >= this.long) this.act(q); return; }
    if (l >= this.step * 1.6 || (aside && w.sure)) this.act(q);
  }
  /** What the flick was. */
  act(q) {
    const dx = q.x - q.x0, dy = q.y - q.y0, w = way(dx, dy).k, l = Math.hypot(dx, dy); Object.assign(q, { at: 'spent', sent: this.now, fresh: false });
    if (w === 'left' || w === 'right') this.dodge(w === 'left' ? -1 : 1);
    else if (w === 'up') { this.last = { long: l >= this.long, l, q }; if (l >= this.long) this.punch('upper', '', q); else this.punch('straight', this.south ? 'L' : 'R', q); } else if (w.startsWith('up')) this.punch('hook', w === 'upleft' ? 'L' : 'R', q);
    else this.punch('body', w === 'downleft' ? 'L' : w === 'downright' ? 'R' : '', q);
  }
  /** A thumb that rests on the glass, or holds the guard: a quick movement is a new gesture. From the guard, downwards is the low guard and nothing else. */
  again(q, t) {
    const [t1, x1, y1] = q.trail[0], dx = q.x - x1, dy = q.y - y1, w = way(dx, dy).k, aside = w === 'left' || w === 'right';
    if (Math.hypot(dx, dy) >= this.step && !(q.at === 'guard' && ((dy > 0 && !aside) || (!aside && t - (q.lowT || 0) < 200)))) { Object.assign(q, { at: 'new', x0: x1, y0: y1, t0: t1, low: false }); return; }
    if (q.at !== 'guard') return; q.low = q.y - q.y1 > (q.low ? DOWN * 0.5 : DOWN); if (q.low) q.lowT = t; else if (q.y < q.y1) q.y1 = q.y;
  }
  dodge(dir) { this.send({ k: 'dodge', dir }); }
  punch(type, side, q) { this.send({ k: 'punch', type, side, ago: clamp((this.now - q.t0) / 1000, 0, 0.3) }); }
  /** Two fingers together. */
  both(q) { const o = q.mate; for (const f of [q, o]) { f.mate = null; f.k = 'hand'; f.at = 'spent'; f.sent = this.now; f.fresh = false; } this.sync(); this.send({ k: 'special' }); }

  /** Once a frame: things that happen while nobody moves. */
  tick(t) {
    this.now = t;
    for (const q of [...this.fingers.values()]) {
      if (q.mate) { if (t - Math.max(q.born, q.mate.born) >= 60) this.both(q); continue; } if (q.k !== 'hand') continue;
      const l = Math.hypot(q.x - q.x0, q.y - q.y0), idle = t - q.t;
      if (q.at === 'new' && l >= this.step && idle >= STOP) this.act(q);
      else if (q.at === 'new' && ((t - q.t0 >= HOLD && q.far < STILL) || (t - q.t0 >= HOLD + DRIFT && l < this.step))) { q.at = 'guard'; q.y1 = q.y; }
      else if (q.at === 'up' && idle >= STOP) this.act(q);
      else if (q.at === 'spent' && idle > 60 && t - q.sent > AGAIN) { q.at = 'ready'; q.trail = [[t, q.x, q.y]]; }
      else if (q.at === 'ready' && idle > 60 && t - q.sent > BACK) { q.at = 'guard'; q.y1 = q.y; }
    }
    this.sync();
  }
  /** Tells who listens what guard and legs are, when they change. */
  sync() {
    let on = this.sit || this.brace, low = this.sit, x = this.feet[0], y = this.feet[1]; this.stick = null;
    for (const q of this.fingers.values()) {
      if (q.at === 'guard') { on = true; low = low || q.low; } if (q.k !== 'stick') continue;
      const sx = q.x - q.ax, sy = q.y - q.ay, l = Math.hypot(sx, sy) || 1, room = sx < 0 ? clamp(q.x0 - 6, 20, FULL) : FULL, full = FULL + (room - FULL) * Math.abs(sx / l), k = clamp((l - DEAD) / (full * 0.86 - DEAD)); // near the edge of the glass the way is shorter
      this.stick = { x: q.ax, y: q.ay, dx: sx, dy: sy }; if (k > Math.hypot(x, y)) { x = (sx / l) * k; y = (-sy / l) * k; }
    }
    if (on !== this.on || low !== this.low) { this.on = on; this.low = low; this.send({ k: 'guard', on, low }); }
    const g = this.go; if (Math.abs(x - g[0]) + Math.abs(y - g[1]) > 0.04 || (!x && !y && (g[0] || g[1]))) { this.go = [x, y]; this.send({ k: 'move', x, y }); }
  }
}
