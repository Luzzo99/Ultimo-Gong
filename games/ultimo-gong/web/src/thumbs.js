// What the thumbs mean: places and times in, commands out. No page in here, so the tests can play it like a hand.
//
// Two buttons, and nothing else to aim at. The guard, on the side of the legs: kept down it keeps the gloves up, and the thumb that
// holds it still walks; touched twice, the second time kept down, it is the low guard. The dodge, on the side of the hands: one touch, at
// once, and where to is for the rules to say (flow.js): where the left thumb is going, or away from the glove that comes.
// Everything else is a gesture, and counts for its shape, wherever it is made.
// A third button comes and goes with the moment: it is there only while a special move, a series or a finishing move can really be done, and
// touched it does that. It never takes a touch that was not meant for it: a flick that begins on it is still a flick, and a thumb that was
// tapping there before it came goes on throwing jabs for a moment.
// Left thumb: drag, and the feet go that way, as fast as the drag is long. Thrown to one side and lifted, it is the dodge; thrown
// back and lifted, the quick step back.
// Right thumb, six punches: a tap is the jab; a short flick upwards the straight of the other hand; a short slanting one the hook
// of the hand on that side; a long one the uppercut, of the hand on the side it slants to, or of the one that comes by itself when
// it goes straight up. Downwards a blow to the body; to one side the dodge. A thumb that stays where it is holds the guard, and
// the gloves gather the next punch while they are up; drawn lower it covers the body, and from there it may flick again without lifting.
// Down and up without lifting, or two fingers together, when there is a special move to throw: that move.
// Keys and gamepad speak through brace, sit and feet; what they throw goes straight to whoever listens.
const DEAD = 7, FULL = 42;  // px: from where the feet begin to move, and full speed
const FLING = 230;          // ms: the left thumb thrown aside or back and lifted within this time is a dodge too
const STILL = 10, TINY = 13; // px: a thumb that has not moved; a flick shorter than this is only a shaky tap
const HOLD = 130, DRIFT = 70; // ms: a still thumb becomes the guard; one that drifts slowly, a little later
const TAP = 220;            // ms: a thumb lifted before this was a slow tap, even if the gloves had begun to go up
const STOP = 45;            // ms: a thumb that has come to rest at the end of a flick
const AGAIN = 170, BACK = 250; // ms after a gesture: a thumb left on the glass may flick again, and then goes back to the guard
const LATELY = 100;         // ms: a flick from the guard is a movement this quick
const DOWN = 24;            // px: the thumb of the guard this much lower covers the body
const TOGETHER = 140;       // ms: two fingers that come down this close are one gesture
const QUICK = 0.6;          // px a ms: a thumb this fast starts its punch before the flick is over, and the end may still change it
const PLANT = 14;           // px: the thumb that holds the guard may roll this much before the feet begin to move
const TWICE = 170, SHORT = 170; // ms: the guard let go and taken again this soon, after a touch this short, is the low one
const LEAVE = 12, BARRED = 320; // px: from here the thumb that has dodged is making a gesture; ms: for this long it cannot be another dodge
const MEANT = 45;           // ms: a thumb still for this long on the button that comes and goes has touched it
const SEEN = 120, BUSY = 420, DRAWN = 260, LATER = 600; // ms: from its coming, before nobody can have seen it; the same for a thumb that was already tapping there, or drawing there; and how lately
const RISE = 1.1, DIP = 620;    // down and up: how much of a flick the way up has to be, and within how many ms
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

/** The two buttons on a screen of w × h pixels, inside the safe area: { guard, dodge }, each { x, y, r }. They sit lower and more to the
 *  side than the thumbs at rest, so that the glass where gestures begin stays free. deed: the one that comes and goes, above the dodge; last:
 *  the same place for a finishing move, larger. size: 1 = the usual; flip: legs on the right. */
export function knobs(w, h, { right = 0, bottom = 0, left = 0, top = 0 } = {}, { size = 1, flip = false } = {}) {
  const tall = h > w, r = clamp(Math.min(w, h) * 0.093, 31, 46) * clamp(size, 0.8, 1.35), gap = tall ? clamp(w * 0.045, 12, 40) : clamp(w * 0.022, 12, 34);
  const low = h - Math.max(bottom, 10) - r - (tall ? clamp(h * 0.035, 14, 60) : clamp(h * 0.04, 10, 60)), a = { x: left + gap + r, y: Math.max(top + r, low), r }, b = { x: w - right - gap - r, y: a.y, r };
  const s = Math.min(r * 1.12, 52), S = Math.min(r * 1.34, 62), y = Math.max(b.y - r - (tall ? 48 : 32) - S, h * 0.27 + S), // clear of the thumb at rest, that throws jabs there, and of the strip of the camera
    at = (q) => ({ x: flip ? left + gap + S : w - right - gap - S, y, r: q });
  return { ...(flip ? { guard: b, dodge: a } : { guard: a, dodge: b }), deed: at(s), last: at(S) };
}

// Where one gesture ends and the next begins, in degrees: 0 to the right, 90 up. Dodges have the most room, and a thumb that
// goes away from the palm leans to the left, so upwards does too.
const WAYS = [['right', -38, 27], ['upright', 27, 62], ['up', 62, 120], ['upleft', 120, 153], ['left', 153, 218], ['downleft', 218, 255], ['down', 255, 285], ['downright', 285, 322]];
const UPS = ['up', 'upleft', 'upright'], LONG = { up: 'long', upleft: 'longleft', upright: 'longright' }; // upwards a flick may be short or long
/** What each sign of the thumbs does until somebody changes it. tap…downright: the right thumb; fling, pull: the left one, thrown aside or back. */
export const SIGNS = { tap: 'jab', up: 'cross', upleft: 'hookL', upright: 'hookR', long: 'upper', longleft: 'upperL', longright: 'upperR', left: 'dodgeL', right: 'dodgeR', down: 'body', downleft: 'bodyL', downright: 'bodyR', fling: 'dodge', pull: 'back' };
/** Everything a sign may be asked to do. lead, rear: the hand in front and the other; '': the hand that comes by itself; dodge 0: to the side of the gesture. */
export const DOES = {
  jab: ['punch', 'straight', 'lead'], cross: ['punch', 'straight', 'rear'], hookL: ['punch', 'hook', 'L'], hookR: ['punch', 'hook', 'R'], upper: ['punch', 'upper', ''], upperL: ['punch', 'upper', 'L'], upperR: ['punch', 'upper', 'R'],
  body: ['punch', 'body', ''], bodyL: ['punch', 'body', 'L'], bodyR: ['punch', 'body', 'R'], special: ['special'], dodgeL: ['dodge', -1], dodgeR: ['dodge', 1], dodge: ['dodge', 0], back: ['back'], none: [],
};
/** What a player has changed, as it is saved: "down:back,long:upperR". What is not understood, or is the usual, is left out. */
export function parseSigns(text) {
  const m = {}; if (typeof text !== 'string') return m;
  for (const part of text.slice(0, 400).split(',')) { const [s, f] = part.split(':'); if (SIGNS[s] && DOES[f] && f !== SIGNS[s] && (f !== 'dodge' || s === 'fling')) m[s] = f; } // "to the side of the gesture" means something only for the thumb thrown aside
  return m;
}
export const printSigns = (m) => Object.keys(SIGNS).filter((s) => m[s] && DOES[m[s]] && m[s] !== SIGNS[s]).map((s) => `${s}:${m[s]}`).join(',');
export const REACH = FULL, STAY = HOLD;
/** Which way a flick goes, and whether it is far enough from the next one to be sure at once. */
export function way(dx, dy) {
  let a = (Math.atan2(-dy, dx) * 180) / Math.PI; if (a < -38) a += 360;
  const [k, from, to] = WAYS.find((w) => a >= w[1] && a < w[2]) || WAYS[0]; return { k, a, sure: a - from > 8 && to - a > 8 };
}

export class Thumbs {
  /** send(command): { k: 'punch', type, side, ago, g, swap }, { k: 'dodge', dir }, { k: 'back' }, { k: 'dash', x, y } (the button of the dodge, and where the
   *  legs are going), { k: 'guard', on, low }, { k: 'move', x, y } (right and up on the screen, -1 to 1), { k: 'special' }.
   *  side is '' where the gesture does not say which hand: the rules choose the one that comes naturally. ago: seconds since the finger had come down.
   *  g: the number of the gesture; swap: the same gesture, which has turned out to be this and not what it had begun as. */
  constructor(send) {
    this.send = send; this.south = false; this.full = false; this.sweep = 1; this.free = false; this.last = null; this.n = 0;
    // What a player may change: where the feet begin to move and their full speed (px), how long a flick is (1 = as measured on this glass), how long
    // a thumb has to stay for the guard (ms), where the half of the legs ends and whether it is the right one, what each sign does, and whether a
    // quick flick starts its punch at once.
    this.dead = DEAD; this.reach = FULL; this.gain = 1; this.hold = HOLD; this.split = 0.5; this.flip = false; this.map = {}; this.early = false;
    // The two buttons: where they are, and which ones are there now. Whoever is not shown a button cannot touch it by mistake.
    this.knobs = null; this.shown = { guard: false, dodge: false, deed: '' }; this.came = { k: '', t: -1e9 }; this.hand = null; this.twin = true; this.let = { t: -1e9, kept: 1e9 }; // let: when the guard was let go, and how long it had been held; deed: what the third one would do now, came: since when; hand: the last finger of the hands that came down, bx, by: where; twin: whether a finger on each side, together, asks for the special move too (not where there is a button for it: a jab beside a thumb that comes down to walk has to be a jab)
    this.lay(390, 844); this.fingers = new Map(); this.clear(true);
  }
  /** The button at a place of the glass, or ''. A thumb is larger than what is drawn. */
  over(x, y) { const K = this.knobs; let best = '', far = 1.22; if (K) for (const k of ['guard', 'dodge', 'deed']) if (this.shown[k]) { const q = k === 'deed' ? this.third : K[k], d = Math.hypot(x - q.x, y - q.y) / q.r; if (d <= far) { best = k; far = d; } } return best; }
  /** The place of the third button, as large as what it does. */
  get third() { return this.shown.deed.startsWith('finish') ? this.knobs.last : this.knobs.deed; }
  /** What it would do now, or ''. Another thing in its place is another button. */
  offer(k, t = this.now) { if (k === this.shown.deed) return; this.shown.deed = k; if (k) this.came = { k, t }; }
  /** Whether a touch on it at time t can have been meant for it. */
  meant(x, y, t) {
    const h = this.hand, q = this.third, there = h && t - h.born < LATER && Math.hypot(h.bx - x, h.by - y) < q.r * 1.6 && Math.hypot(h.bx - q.x, h.by - q.y) <= q.r * 1.22;
    return t - this.came.t >= (!there ? SEEN : h.far < STILL ? BUSY : DRAWN);
  }
  /** Whether a finger is on that button. */
  held(k) { for (const q of this.fingers.values()) if (q.key === k) return true; return false; }
  /** The size of the glass. */
  lay(w = this.w, h = this.h) { this.w = w; this.h = h; this.step = flick(w, h) * this.gain; }
  /** From here on, upwards, it is an uppercut. free: no uppercuts, however long the flick (the lesson is measuring it). */
  get long() { return this.free ? 1e9 : Math.min(SWEEPS[this.sweep] || SWEEPS[1], this.h * 0.36); }
  /** Which side of the glass a place is on: the legs' or the hands'. */
  legs(x) { return this.flip ? x > this.w * (1 - this.split) : x < this.w * this.split; }
  clear(quiet) {
    this.fingers.clear(); this.brace = false; this.sit = false; this.feet = [0, 0]; // guard, low guard and legs asked by keys or triggers
    if (quiet) { this.on = this.low = false; this.go = [0, 0]; this.stick = null; } else this.sync();
  }
  /** Whether a finger is on the glass. */
  get busy() { return this.fingers.size > 0; }

  down(id, x, y, t) {
    this.now = t; const all = [...this.fingers.values()], on = this.over(x, y), key = on === 'deed' && !this.meant(x, y, t) ? '' : on, walks = !all.some((q) => q.k === 'stick'), legs = (key === 'guard' || (!key && this.legs(x))) && walks; // the legs have one thumb; any other finger is a hand
    const q = { k: legs ? 'stick' : key === 'guard' ? 'still' : 'hand', at: key === 'dodge' ? 'knob' : key === 'deed' ? 'deed' : 'new', key, x, y, t, x0: x, y0: y, t0: t, born: t, ax: x, ay: y, far: 0, sent: 0, low: false, fresh: true, mate: null, trail: [[t, x, y]], g: ++this.n, pre: '', bar: 0 };
    if (key === 'guard') q.low = t - this.let.t < TWICE && this.let.kept < SHORT;
    else if (key === 'dodge') { q.bar = t + BARRED; for (const o of all) if (o.k === 'stick') o.told = true; this.sync(); this.send({ k: 'dash', x: this.go[0], y: this.go[1] }); }
    else if (this.full) for (const o of all) if (!o.key && (this.twin || (o.k === 'hand' && q.k === 'hand')) && t - o.born < TOGETHER && o.far < STILL && o.at === 'new' && !o.mate) { o.mate = q; q.mate = o; break; }
    if (q.k === 'hand' && !key) this.hand = Object.assign(q, { bx: x, by: y }); this.fingers.set(id, q); this.sync();
  }
  move(id, x, y, t) {
    const q = this.fingers.get(id); if (!q) return; this.now = t; if (Math.hypot(x - q.x, y - q.y) < 0.5) return; q.x = x; q.y = y; q.t = t; q.far = Math.max(q.far, Math.hypot(x - q.x0, y - q.y0));
    if (q.mate && q.far >= STILL) { q.mate.mate = null; q.mate = null; }
    if (q.k === 'stick') { const sx = x - q.ax, sy = y - q.ay, s = Math.hypot(sx, sy), R = this.reach + (q.key ? PLANT - DEAD : 0); if (s > R) { q.ax += sx * (1 - R / s); q.ay += sy * (1 - R / s); } } // it follows the thumb
    else if (q.k === 'hand') {
      q.trail.push([t, x, y]); while (q.trail.length > 2 && t - q.trail[1][0] > LATELY) q.trail.shift();
      if (q.at === 'deed' && q.far >= STILL) { q.at = 'new'; q.key = ''; } // it was the beginning of a gesture
      if (q.at === 'knob' && q.far >= LEAVE) { q.at = 'new'; q.t0 = t; q.fresh = false; } // the thumb that has dodged goes on: what it draws now is the answer
      if (q.at === 'guard' || q.at === 'ready') this.again(q, t); if (q.at === 'dip') this.rise(q, t); else if (q.at === 'new' || q.at === 'up') this.read(q, t); else if (q.at === 'early' && Math.hypot(x - q.x0, y - q.y0) >= this.long) this.settle(q);
    }
    this.sync();
  }
  up(id, t, lost = false) {
    const q = this.fingers.get(id); if (!q) return; this.now = t; this.fingers.delete(id); if (q.key === 'guard') this.let = { t, kept: t - q.born }; this.sync(); if (lost) return;
    if (q.mate) return this.both(q);
    if (q.k === 'hand') { const l = Math.hypot(q.x - q.x0, q.y - q.y0); if (q.at === 'deed') this.deed(q); else if (q.at === 'early') this.settle(q); else if (q.at === 'dip') this.act(q); else if (q.at === 'up' || (q.at === 'new' && l >= (q.key ? this.step : TINY))) this.act(q); else if (q.key) return; else if ((q.at === 'new' && t - q.t0 < this.hold + DRIFT) || (q.at === 'guard' && q.fresh && q.far < STILL && t - q.born < Math.max(TAP, this.hold + 90))) this.fire('tap', q); }
    if (q.k === 'stick' && !q.key && !q.told && t - q.t0 <= FLING) { // thrown and let go: to one side the dodge, backwards the quick step back. Not if it has just told the button of the dodge where to go
      const dx = q.x - q.x0, dy = q.y - q.y0, far = this.step * 1.1;
      if (Math.abs(dx) >= far && Math.abs(dx) > Math.abs(dy) * 1.3) this.fire('fling', q, false, dx < 0 ? -1 : 1); else if (dy >= far && dy > Math.abs(dx) * 1.3) this.fire('pull', q);
    }
  }

  /** A flick on its way. A dodge leaves as soon as it is clear, a blow to the body a moment later. Upwards everything depends on how far
   *  the thumb goes, so it is read at its end; but a quick thumb starts its punch at once (early), and the end may still change it. */
  read(q, t) {
    const dx = q.x - q.x0, dy = q.y - q.y0, l = Math.hypot(dx, dy); if (l < this.step) return; const w = way(dx, dy), aside = w.k === 'left' || w.k === 'right', up = UPS.includes(w.k);
    if (q.at === 'up') { if (l >= this.long) this.act(q); return; }
    if (up && l >= this.step * 1.6) {
      if (this.early && !this.free && w.sure && l < this.long && this.pace(q) >= QUICK) { q.at = 'early'; q.fresh = false; q.sent = this.now; q.pre = this.fire(w.k, q); } else { q.at = 'up'; if (l >= this.long) this.act(q); }
      return;
    }
    if (aside && t < q.bar) return; // he has just dodged with this thumb
    if (!up && !aside && this.full) { Object.assign(q, { at: 'dip', xd: q.x, yd: q.y }); return; } // it may come up again: it is read when it stops, lifts or turns
    if (!up && (l >= this.step * 1.6 || (aside && w.sure))) this.act(q);
  }
  /** Down and up without lifting: the special move. Until the thumb turns it is a blow to the body like any other. */
  rise(q, t) {
    if (q.y >= q.yd) { q.yd = q.y; q.xd = q.x; return; }
    if (q.yd - q.y >= this.step * RISE && this.full && t - q.t0 <= DIP) { Object.assign(q, { at: 'spent', sent: this.now, fresh: false }); this.send({ k: 'special' }); }
  }
  /** Pixels a millisecond, over the last tenth of a second. */
  pace(q) { const [t, x, y] = q.trail[0]; return Math.hypot(q.x - x, q.y - y) / Math.max(4, q.t - t); }
  /** Which sign a flick is: its direction, and upwards its length too. */
  sign(q) { const dx = q.x - q.x0, dy = q.y - q.y0, w = way(dx, dy).k, l = Math.hypot(dx, dy); if (w === 'up') this.last = { long: l >= this.long, l, q }; return UPS.includes(w) && l >= this.long ? LONG[w] : w; }
  /** What the flick was. */
  act(q) {
    if (q.at === 'dip') { q.x = q.xd; q.y = q.yd; if (Math.hypot(q.x - q.x0, q.y - q.y0) < TINY) return; } // as far down as it went
    Object.assign(q, { at: 'spent', sent: this.now, fresh: false }); const s = this.sign(q); if (this.now < q.bar && (s === 'left' || s === 'right')) return; this.fire(s, q);
  }
  /** The end of a flick that had started its punch already: if it has turned out to be something else, that takes its place. */
  settle(q) {
    const l = Math.hypot(q.x - q.x0, q.y - q.y0); Object.assign(q, { at: 'spent', sent: this.now }); if (l < this.step * 1.6) return;
    const s = this.sign(q), f = this.does(s); if (f !== q.pre) this.fire(s, q, true);
  }
  /** What a sign does: the player's own choice, or the usual one. */
  does(sign) { const f = this.map[sign]; return DOES[f] ? f : SIGNS[sign]; }
  /** Sends what a sign does. swap: in the place of what the same gesture had begun as. dir: the side of a gesture that has one. Returns what it was. */
  fire(sign, q, swap = false, dir = 0) {
    const f = this.does(sign), D = DOES[f];
    if (D[0] === 'punch') { const side = D[2] === 'lead' ? (this.south ? 'R' : 'L') : D[2] === 'rear' ? (this.south ? 'L' : 'R') : D[2]; this.send({ k: 'punch', type: D[1], side, ago: clamp((this.now - q.t0) / 1000, 0, 0.3), g: q.g, ...(swap ? { swap: true } : {}) }); }
    else if (D[0] === 'dodge') this.send({ k: 'dodge', dir: D[1] || dir || 1 }); else if (D[0] === 'back') this.send({ k: 'back' }); else if (D[0] === 'special') this.send({ k: 'special' });
    return f;
  }
  /** A thumb that rests on the glass, or holds the guard: a quick movement is a new gesture. From the guard, downwards is the low guard and nothing else. */
  again(q, t) {
    const [t1, x1, y1] = q.trail[0], dx = q.x - x1, dy = q.y - y1, w = way(dx, dy).k, aside = w === 'left' || w === 'right';
    if (Math.hypot(dx, dy) >= this.step && !(q.at === 'guard' && ((dy > 0 && !aside) || (!aside && t - (q.lowT || 0) < 200)))) { Object.assign(q, { at: 'new', x0: x1, y0: y1, t0: t1, low: false, g: ++this.n, pre: '' }); return; }
    if (q.at !== 'guard') return; q.low = q.y - q.y1 > (q.low ? DOWN * 0.5 : DOWN); if (q.low) q.lowT = t; else if (q.y < q.y1) q.y1 = q.y;
  }
  /** The third button has been touched. */
  deed(q) { Object.assign(q, { at: 'spent', sent: this.now, fresh: false }); this.send({ k: 'special' }); }
  /** Two fingers together. */
  both(q) { const o = q.mate; for (const f of [q, o]) { f.mate = null; f.k = 'hand'; f.at = 'spent'; f.sent = this.now; f.fresh = false; } this.sync(); this.send({ k: 'special' }); }

  /** Once a frame: things that happen while nobody moves. */
  tick(t) {
    this.now = t;
    for (const q of [...this.fingers.values()]) {
      if (q.mate) { if (t - Math.max(q.born, q.mate.born) >= 60) this.both(q); continue; } if (q.k !== 'hand') continue;
      if (q.at === 'deed') { if (t - q.born >= MEANT) this.deed(q); continue; }
      const l = Math.hypot(q.x - q.x0, q.y - q.y0), idle = t - q.t;
      if (q.at === 'new' && l >= this.step && idle >= STOP) this.act(q);
      else if (q.at === 'new' && q.key) continue; // the button of the dodge kept down is nothing else
      else if (q.at === 'new' && ((t - q.t0 >= this.hold && q.far < STILL) || (t - q.t0 >= this.hold + DRIFT && l < this.step))) { q.at = 'guard'; q.y1 = q.y; }
      else if ((q.at === 'up' || q.at === 'dip') && idle >= STOP) this.act(q);
      else if (q.at === 'early' && idle >= STOP) this.settle(q);
      else if (q.at === 'spent' && idle > 60 && t - q.sent > AGAIN) { q.at = 'ready'; q.trail = [[t, q.x, q.y]]; }
      else if (q.at === 'ready' && q.key !== 'deed' && idle > 60 && t - q.sent > BACK) { // left on the third button it is not a guard: that would call off what it has just asked for
        q.at = 'guard'; q.y1 = q.y; }
    }
    this.sync();
  }
  /** Tells who listens what guard and legs are, when they change. */
  sync() {
    let on = this.sit || this.brace, low = this.sit, x = this.feet[0], y = this.feet[1]; this.stick = null; this.keep = null; // keep: the finger that holds the guard up, for whoever draws something around it
    for (const q of this.fingers.values()) {
      if (q.key === 'guard') { on = true; low = low || q.low; this.keep = this.knobs.guard; } else if (q.at === 'guard') { on = true; low = low || q.low; this.keep = this.keep || q; } if (q.k !== 'stick') continue;
      const dead = this.dead + (q.key ? PLANT - DEAD : 0), sx = q.x - q.ax, sy = q.y - q.ay, l = Math.hypot(sx, sy) || 1, R = this.reach + dead - this.dead, room = clamp((sx < 0 ? q.x0 : this.w - q.x0) - 6, Math.min(20, R), R), full = R + (room - R) * Math.abs(sx / l), k = clamp((l - dead) / (full * 0.86 - dead)); // near the edge of the glass the way is shorter
      this.stick = { x: q.ax, y: q.ay, dx: sx, dy: sy }; if (k > Math.hypot(x, y)) { x = (sx / l) * k; y = (-sy / l) * k; }
    }
    if (on !== this.on || low !== this.low) { this.on = on; this.low = low; this.send({ k: 'guard', on, low }); }
    const g = this.go; if (Math.abs(x - g[0]) + Math.abs(y - g[1]) > 0.04 || (!x && !y && (g[0] || g[1]))) { this.go = [x, y]; this.send({ k: 'move', x, y }); }
  }
}
