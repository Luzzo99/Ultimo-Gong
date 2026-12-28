// What the thumbs mean: places and times in, commands out. No page in here, so the tests can play it like a hand.
//
// The half of the glass where a finger comes down is the hand: the left one the left glove, the right one the right glove, whichever is in front.
// Each finger lives by itself. A tap is the straight of that hand; upwards its uppercut; downwards its blow to the body; towards the middle its hook.
// Away from the middle there is nothing, until the player gives it a punch; away and back in one movement, the arm that winds up and swings, is
// the hook again. A swipe is read while the thumb is still going, as soon as it is clear, and a gesture is one punch.
// Two buttons with a place of their own. The guard, on the left: kept down it keeps the gloves up; touched twice, the second time kept down, it
// is the low guard. The dodge, on the right: one touch, at once, and where to is for the rules to say (flow.js): where a thumb is walking to, or
// away from the glove that comes. On the glass nothing else dodges. A gesture may begin on either of them and be the punch it draws.
// A third button comes and goes with the moment: it is there only while a special move, a series or a finishing move can really be done, and
// touched it does that. It never takes a touch that was not meant for it: a swipe that begins on it is still a swipe, and a thumb that was
// tapping there before it came goes on throwing straights for a moment. Without it, down and up without lifting is that move.
// To walk: the left thumb, or the one that keeps the guard, stays still for a moment and then drags. The feet go that way, as fast as the drag is
// long, until it lifts. A flick is a punch all the same, however long the thumb had rested: one that lifts right after it has set off was not
// walking. A thumb that lifts without having walked has thrown its straight, however slowly.
// Punches wait here in a line when they come faster than arms can throw them: in the order of the touches, none lost and none twice.
// Keys and gamepad speak through brace, sit and feet; what they throw goes straight to whoever listens.
const DEAD = 7, FULL = 42;  // px: from where the feet begin to move, and full speed
const STILL = 10;           // px: a thumb that has not moved
const HOLD = 130, DRIFT = 70; // ms: a thumb that has been still for this long may walk; one that drifts slowly, a little later
const LAST = 600;           // ms: a thumb lifted before this has tapped; after, it was only resting there
const STOP = 45, WOUND = 250; // ms: a thumb that has come to rest at the end of a swipe; one that had gone away from the middle, and does not come back
const AGAIN = 170, BACK = 250; // ms after a gesture: a thumb left on the glass may begin another one, and then goes back to the guard, where a still thumb is one
const LATELY = 100;         // ms: a swipe from a thumb at rest is a movement this quick
const DOWN = 24;            // px: the thumb of the guard this much lower covers the body
const PLANT = 14;           // px: the thumb that holds the guard may roll this much before the feet begin to move
const TWICE = 170, SHORT = 170; // ms: the guard let go and taken again this soon, after a touch this short, is the low one
const LEAVE = 6;            // px: how much longer a swipe has to be that begins on the button of the dodge: a thumb slips off it
const QUICK = 0.35, FLUNG = 220; // px a ms, ms: a thumb that leaves the guard this fast is swiping, not walking; so is one that sets off from a rest this fast, and lifts this soon
const LONG = 1.8, DOUBT = 14; // steps, degrees: a short swipe has to be this far from the next direction to be read; from LONG on, any side of the border will do
const LATE = 750, CROWD = 3; // ms: a punch that has waited this long in the line is not thrown any more; and how many may wait: a combination of five, as fast as fingers go
const DRUM = 6, PAUSE = 500; // more punches than this in a row, without this many ms between one and the next: he is drumming on the glass, and only one waits, so that he does not go on by himself after
const FEEL = 1.22, FREE = 42; // how much larger than it looks a button is for a thumb; px of glass left free between that and the place where a thumb rests
const EDGE = 30;            // px: near the sides of the glass the system may take a finger away for a gesture of its own
const MEANT = 45;           // ms: a thumb still for this long on the button that comes and goes has touched it
const SEEN = 120, BUSY = 420, DRAWN = 260, LATER = 600; // ms: from its coming, before nobody can have seen it; the same for a thumb that was already tapping there, or drawing there; and how lately
const RISE = 1.1, DIP = 620;    // down and up: how much of a swipe the way up has to be, and within how many ms
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Length of a swipe in pixels: short enough for a thumb, long enough for a shaky tap. */
export const flick = (w, h) => clamp(Math.min(w, h) * 0.055, 20, 26);
/** Where the two thumbs rest on a screen of w × h pixels, inside the safe area: only the lesson draws something there, and who learns goes on touching
 *  there. Never so near to the two buttons that a thumb which lands a little off touches one of them: where there is no room, higher and more to the middle. */
export function rest(w, h, inset = {}, o) {
  const { right = 0, bottom = 0, left = 0 } = inset, tall = h > w, y = h - bottom - (tall ? clamp(h * 0.17, 96, 190) : clamp(h * 0.27, 78, 200)), K = knobs(w, h, inset, { ...o, flip: false });
  const off = (x, b, s) => { const R = b.r * FEEL + FREE, dx = Math.min(R * 0.82, Math.abs(w / 2 - b.x) - 48); return Math.hypot(x - b.x, y - b.y) >= R ? { x, y } : { x: b.x + s * dx, y: b.y - Math.sqrt(R * R - dx * dx) }; };
  return { left: off(clamp(w * (tall ? 0.24 : 0.15), left + 66, w * 0.4), K.guard, 1), right: off(w - clamp(w * (tall ? 0.26 : 0.17), right + 76, w * 0.4), K.dodge, -1) };
}

/** The two buttons on a screen of w × h pixels, inside the safe area: { guard, dodge }, each { x, y, r }. They sit lower and more to the
 *  side than the thumbs at rest, so that the glass where gestures begin stays free. deed: the one that comes and goes, above the dodge; last:
 *  the same place for a finishing move, larger. size: 1 = the usual; flip: the two change places. */
export function knobs(w, h, { right = 0, bottom = 0, left = 0, top = 0 } = {}, { size = 1, flip = false } = {}) {
  const tall = h > w, r = clamp(Math.min(w, h) * 0.093, 31, 46) * clamp(size, 0.8, 1.35), gap = tall ? clamp(w * 0.045, 12, 40) : clamp(w * 0.022, 12, 34);
  const low = h - Math.max(bottom, 10) - r - (tall ? clamp(h * 0.035, 14, 60) : clamp(h * 0.04, 10, 60)), a = { x: left + gap + r, y: Math.max(top + r, low), r }, b = { x: w - right - gap - r, y: a.y, r };
  const s = Math.min(r * 1.12, 52), S = Math.min(r * 1.34, 62), y = Math.max(b.y - r - (tall ? 48 : 32) - S, h * 0.27 + S), // clear of the thumb at rest, that throws jabs there, and of the strip of the camera
    at = (q) => ({ x: flip ? left + gap + S : w - right - gap - S, y, r: q });
  return { ...(flip ? { guard: b, dodge: a } : { guard: a, dodge: b }), deed: at(s), last: at(S) };
}

// Where one direction ends and the next begins, in degrees, as each hand sees it: 0 towards the middle, 90 up, 180 away from it. A thumb turns
// around its root, in the lower corner: upwards and downwards it leans outwards, and towards the middle it falls. Outwards there is less to say.
const WAYS = [['in', -50, 45], ['up', 45, 145], ['out', 145, 222], ['down', 222, 310]];
/** What each sign does until somebody changes it: the way of the finger and the half of the glass, which is the hand. still: a thumb that stays where it is, on the half where nobody walks: the right one, unless the two have changed places. */
export const SIGNS = { tapL: 'straightL', tapR: 'straightR', inL: 'hookL', inR: 'hookR', upL: 'upperL', upR: 'upperR', downL: 'bodyL', downR: 'bodyR', outL: 'none', outR: 'none', stillR: 'none' };
/** Everything a sign may be asked to do: no dodge among them, that has its button. guard: only for a thumb that stays, which can do nothing else. */
export const DOES = {
  straightL: ['punch', 'straight', 'L'], straightR: ['punch', 'straight', 'R'], hookL: ['punch', 'hook', 'L'], hookR: ['punch', 'hook', 'R'], upperL: ['punch', 'upper', 'L'], upperR: ['punch', 'upper', 'R'], bodyL: ['punch', 'body', 'L'], bodyR: ['punch', 'body', 'R'],
  special: ['special'], guard: ['guard'], none: [],
};
/** What this sign may be asked to do. */
export const choices = (sign) => (sign === 'stillR' ? ['none', 'guard'] : Object.keys(DOES).filter((f) => f !== 'guard'));
/** What a player has changed, as it is saved: "outL:bodyL,stillR:guard". What is not understood, is the usual, or belonged to the gestures of before is left out. */
export function parseSigns(text) {
  const m = {}; if (typeof text !== 'string') return m;
  for (const part of text.slice(0, 400).split(',')) { const [s, f] = part.split(':'); if (Object.hasOwn(SIGNS, s) && choices(s).includes(f) && f !== SIGNS[s]) m[s] = f; }
  return m;
}
export const printSigns = (m) => Object.keys(SIGNS).filter((s) => choices(s).includes(m[s]) && m[s] !== SIGNS[s]).map((s) => `${s}:${m[s]}`).join(',');
export const REACH = FULL;
/** Which way a swipe of that hand goes, and how many degrees are left to the nearest of the others. */
export function way(dx, dy, side = 'R') {
  let a = (Math.atan2(-dy, side === 'L' ? dx : -dx) * 180) / Math.PI; if (a < WAYS[0][1]) a += 360;
  const [k, from, to] = WAYS.find((w) => a >= w[1] && a < w[2]) || WAYS[3]; return { k, a, far: Math.min(a - from, to - a) };
}

export class Thumbs {
  /** send(command): { k: 'punch', type, side, ago, g }, { k: 'dash', x, y } (the button of the dodge, and where the legs are going),
   *  { k: 'guard', on, low }, { k: 'move', x, y } (right and up on the screen, -1 to 1), { k: 'special' }, { k: 'empty' } (a gesture that does
   *  nothing: only the lesson has something to say about it). ago: seconds since the finger had come down; g: the number of the gesture. */
  constructor(send) {
    this.send = send; this.south = false; this.full = false; this.n = 0;
    // What a player may change: where the feet begin to move and their full speed (px), how long a swipe is (1 = as measured on this glass), how long
    // a thumb has to stay before it may walk (ms), where the two halves meet, whether the two buttons have changed places, and the thumb that walks with them, and what each sign does.
    this.dead = DEAD; this.reach = FULL; this.gain = 1; this.hold = HOLD; this.split = 0.5; this.flip = false; this.map = {};
    this.walk = 1; // how one walks: 1 after a still moment, 2 at once (the exercises of the legs), 0 not at all (nothing to walk for)
    this.vee = true; // whether down and up asks for the special move, when there is one (full): not where there is a button for it, a blow to the body has to start at once
    this.room = null; this.line = []; this.row = { n: 0, t: -1e9 }; // room(side): whether the rules can take a punch of that hand now, see spar.js; the punches that wait for it, { type, side, q: the finger, at }
    // The two buttons: where they are, and which ones are there now. Whoever is not shown a button cannot touch it by mistake.
    this.knobs = null; this.shown = { guard: false, dodge: false, deed: '' }; this.came = { k: '', t: -1e9 }; this.hands = {}; this.let = { t: -1e9, kept: 1e9 }; // let: when the guard was let go, and how long it had been held; deed: what the third one would do now, came: since when; hands: the last finger of each hand, bx, by: where
    this.lay(390, 844); this.fingers = new Map(); this.clear(true);
  }
  /** The button at a place of the glass, or ''. A thumb is larger than what is drawn. */
  over(x, y) { const K = this.knobs; let best = '', far = FEEL; if (K) for (const k of ['guard', 'dodge', 'deed']) if (this.shown[k]) { const q = k === 'deed' ? this.third : K[k], d = Math.hypot(x - q.x, y - q.y) / q.r; if (d <= far) { best = k; far = d; } } return best; }
  /** The place of the third button, as large as what it does. */
  get third() { return this.shown.deed.startsWith('finish') ? this.knobs.last : this.knobs.deed; }
  /** What it would do now, or ''. Another thing in its place is another button. */
  offer(k, t = this.now) { if (k === this.shown.deed) return; this.shown.deed = k; if (k) this.came = { k, t }; }
  /** Whether a touch on it at time t can have been meant for it. */
  meant(x, y, t) {
    const h = this.hands[this.half(x)], q = this.third, there = h && t - h.born < LATER && Math.hypot(h.bx - x, h.by - y) < q.r * 1.6 && Math.hypot(h.bx - q.x, h.by - q.y) <= q.r * FEEL;
    return t - this.came.t >= (!there ? SEEN : h.far < STILL ? BUSY : DRAWN);
  }
  /** Whether a finger is on that button. */
  held(k) { for (const q of this.fingers.values()) if (q.key === k) return true; return false; }
  /** The size of the glass. */
  lay(w = this.w, h = this.h) { this.w = w; this.h = h; this.step = flick(w, h) * this.gain; }
  /** The hand of a place of the glass. */
  half(x) { return x < this.w * this.split ? 'L' : 'R'; }
  /** The hand whose thumb walks. */
  get leg() { return this.flip ? 'R' : 'L'; }
  /** Whether this finger may walk: the legs have one thumb. */
  legs(q) { if (!this.walk || !(q.key === 'guard' || (!q.key && q.side === this.leg))) return false; for (const o of this.fingers.values()) if (o !== q && o.at === 'walk') return false; return true; }
  clear(quiet) {
    this.fingers.clear(); this.line.length = 0; this.brace = false; this.sit = false; this.feet = [0, 0]; // guard, low guard and legs asked by keys or triggers
    if (quiet) { this.on = this.low = false; this.go = [0, 0]; this.stick = null; } else this.sync();
  }
  /** Whether a finger is on the glass. */
  get busy() { return this.fingers.size > 0; }

  // What a finger is (at): new, nothing is decided yet; still, it has stayed; walk, the feet follow it; guard, a still thumb where that is one; out, gone away
  // from the middle; dip, downwards, and it may come up again; deed, on the third button; spent, it has said its thing; ready, and has come to rest after.
  down(id, x, y, t) {
    this.now = t; const on = this.over(x, y), key = on === 'deed' && !this.meant(x, y, t) ? '' : on, side = this.half(x);
    const q = { side, key, at: key === 'deed' ? 'deed' : 'new', x, y, t, x0: x, y0: y, t0: t, born: t, ax: x, ay: y, far: 0, sent: 0, low: false, trail: [[t, x, y]], no: ++this.n, g: this.n }; // no: which touch it is; g: which gesture
    if (key === 'guard') q.low = t - this.let.t < TWICE && this.let.kept < SHORT;
    else if (key === 'dodge') { this.line.length = 0; for (const o of this.fingers.values()) if (o.at === 'walk') o.went = -1e9; this.sync(); this.send({ k: 'dash', x: this.go[0], y: this.go[1] }); } // what was still waiting has been thought better of; and a thumb that has said which way was walking, however soon it lifts
    if (!key) this.hands[side] = Object.assign(q, { bx: x, by: y }); this.fingers.set(id, q); this.sync();
  }
  move(id, x, y, t) {
    const q = this.fingers.get(id); if (!q) return; this.now = t; this.stay(q, t); if (Math.hypot(x - q.x, y - q.y) < 0.5) return; q.x = x; q.y = y; q.t = t; const l = Math.hypot(x - q.x0, y - q.y0); q.far = Math.max(q.far, l);
    q.trail.push([t, x, y]); while (q.trail.length > 2 && t - q.trail[1][0] > LATELY) q.trail.shift();
    if (q.at === 'deed' && q.far >= STILL) { q.at = 'new'; q.key = ''; } // it was the beginning of a gesture
    if (((q.at === 'still' || q.at === 'ready') && l > STILL && this.legs(q)) || (q.at === 'new' && this.walk > 1 && !q.key && l > this.dead && this.legs(q))) { q.at = 'walk'; q.went = t; }
    if (q.at === 'walk') { const sx = x - q.ax, sy = y - q.ay, s = Math.hypot(sx, sy), R = this.reach + (q.key ? PLANT - DEAD : 0); if (s > R) { q.ax += sx * (1 - R / s); q.ay += sy * (1 - R / s); } } // it follows the thumb
    else { if (q.at === 'still' || q.at === 'guard' || q.at === 'ready') this.again(q, t); if (q.at === 'dip') this.rise(q, t); else if (q.at === 'out') this.swing(q); else if (q.at === 'new') this.read(q); }
    this.sync(); this.flush();
  }
  up(id, t, lost = false) {
    const q = this.fingers.get(id); if (!q) return; this.now = t; if (!lost) this.stay(q, t); this.fingers.delete(id); const l = Math.hypot(q.x - q.x0, q.y - q.y0), told = q.at === 'spent' || q.at === 'ready', tap = !q.key && l < this.step && t - q.born < LAST;
    if (q.key === 'guard') this.let = { t, kept: t - q.born }; this.sync();
    if (lost) { if (q.at === 'new' && Math.min(q.x0, this.w - q.x0) < EDGE && l >= STILL && way(q.x - q.x0, q.y - q.y0, q.side).k === 'in') this.fire('in', q); } // the system has taken a hook that began at the edge for a gesture of its own
    else if (q.at === 'deed') this.deed(q);
    else if (q.at === 'walk') { if (t - q.went >= FLUNG) { /* it has walked */ } else if (tap) { if (!q.sent) this.fire('tap', q); } else if (l >= this.step && l > (t - q.went) * QUICK && this.walk < 2) this.act(q); } // it had hardly begun: a swipe, however long the thumb had rested, or a tap that has rolled
    else if (q.at === 'dip' || q.at === 'out' || (l >= this.least(q) && (q.at === 'new' || (q.at === 'still' && !q.key && t - q.born < this.hold + FLUNG)))) this.act(q);
    else if (q.key === 'guard') this.cover(q); else if (tap && !told && (q.at !== 'guard' || t - q.born < Math.max(220, this.hold + 90))) this.fire('tap', q);
    this.flush();
  }

  /** How far a swipe has to go. */
  least(q) { return this.step + (q.key === 'dodge' ? LEAVE : 0); }
  /** A thumb that has not gone anywhere for a while. */
  stay(q, t) {
    if (q.at !== 'new' || !((t - q.t0 >= this.hold && q.far < STILL) || (t - q.t0 >= this.hold + DRIFT && Math.hypot(q.x - q.x0, q.y - q.y0) < this.step))) return;
    if (q.key === 'guard') this.cover(q);
    if (!q.key && q.side !== this.leg && this.does('still', q) === 'guard') { q.at = 'guard'; q.y1 = q.y; } else q.at = 'still';
  }
  /** He covers up: what was still waiting is over, but not a punch asked for together with the guard. */
  cover(q) { this.line = this.line.filter((w) => w.q.no > q.no || (this.row.n < 3 && q.born - w.q.born < 90)); }
  /** A swipe on its way: read as soon as it is clear, during the movement. */
  read(q) {
    const dx = q.x - q.x0, dy = q.y - q.y0, l = Math.hypot(dx, dy), n = this.least(q); if (l < n) return; const w = way(dx, dy, q.side);
    if (q.key === 'guard' && (w.k === 'out' || this.pace(q) < QUICK)) { if (l >= this.step * LONG || this.now - q.t0 >= this.hold) { this.cover(q); q.at = 'still'; if (this.legs(q)) { q.at = 'walk'; q.went = this.now; } } return; } // he covers up and goes: the guard stays
    if (w.k === 'out' && this.does('out', q) === 'none') { Object.assign(q, { at: 'out', u: 0, xd: q.x0, yd: q.y0 }); return this.swing(q); }
    if (w.far < DOUBT * clamp((this.step * LONG - l) / (this.step * LONG - n))) return;
    if (w.k === 'down' && this.vee && this.full) { Object.assign(q, { at: 'dip', xd: q.x, yd: q.y }); return; } // it may come up again: it is read when it stops, lifts or turns
    this.act(q);
  }
  /** Away from the middle: when it comes back it is the hook; a small spring back is not. When it turns upwards or downwards it was that. */
  swing(q) {
    const s = q.side === 'L' ? 1 : -1, u = (q.x - q.x0) * s; if (u <= q.u) { q.u = u; q.xd = q.x; q.yd = q.y; }
    if (u - q.u >= Math.max(this.step, -q.u * 0.6) && way(q.x - q.xd, q.y - q.yd, q.side).k === 'in') { if (this.now - q.t0 > LAST) { q.at = 'spent'; q.sent = this.now; } else this.fire('in', this.done(q)); return; }
    const w = way(q.x - q.x0, q.y - q.y0, q.side); if (w.k !== 'out' && w.far > DOUBT / 2 && Math.hypot(q.x - q.x0, q.y - q.y0) >= this.least(q)) { q.at = 'new'; this.read(q); }
  }
  /** Down and up without lifting: the special move. Until the thumb turns it is a blow to the body like any other. */
  rise(q, t) {
    if (q.y >= q.yd) { q.yd = q.y; q.xd = q.x; return; }
    if (q.yd - q.y >= this.step * RISE && this.full && t - q.t0 <= DIP) this.deed(q);
  }
  /** Pixels a millisecond, lately. */
  pace(q) { const n = q.trail.length, i = Math.max(0, q.trail.findLastIndex((p) => q.t - p[0] >= 24)), [t, x, y] = q.trail[Math.min(i, n - 1)]; return Math.hypot(q.x - x, q.y - y) / Math.max(4, q.t - t); }
  /** This finger has said its thing. It is no longer on a button. */
  done(q) { const was = q.key; Object.assign(q, { at: 'spent', sent: this.now, low: false, key: was === 'guard' ? '' : was }); if (was === 'guard') this.sync(); return q; }
  /** What the swipe was. */
  act(q) {
    if (q.at === 'dip') { q.x = q.xd; q.y = q.yd; } // as far down as it went
    const k = way(q.x - q.x0, q.y - q.y0, q.side).k; this.fire(k, this.done(q));
  }
  /** What a sign does: the player's own choice, or the usual one. */
  does(k, q) { const s = k === 'still' ? 'stillR' : k + q.side, f = this.map[s]; return DOES[f] ? f : SIGNS[s] || 'none'; }
  /** Sends what a sign does. A punch goes into the line, in the order of the touches. */
  fire(k, q) {
    const D = DOES[this.does(k, q)]; if (D[0] !== 'punch') { if (D[0] === 'special') this.line.length = 0; return this.send({ k: D[0] || 'empty' }); }
    const L = this.line, w = { type: D[1], side: D[2], q, at: this.now }, i = L.findIndex((o) => o.q.no > q.no), R = this.row; R.n = this.now - R.t < PAUSE ? R.n + 1 : 1; R.t = this.now; if (L.length >= (R.n > DRUM ? 1 : CROWD) || (L.length > 1 && L.every((o) => o.type === w.type && o.side === w.side))) return;
    L.splice(i < 0 ? L.length : i, 0, w); this.flush();
  }
  /** Whether this finger may be about to throw something: one that rests on a button is not. */
  about(q) { return (q.at === 'new' || q.at === 'dip') && (!q.key || q.far > STILL / 2) && this.now - q.t0 < this.hold + DRIFT * 2; }
  /** The first of the line goes, if a finger that had come down before it is not about to say something, and if there is room for it. A thumb on the guard
   *  stops it there and then; if it was only the beginning of a gesture, the line goes on. */
  flush() {
    for (let w; (w = this.line[0]); ) {
      if (this.now - w.at <= LATE) { for (const q of this.fingers.values()) if (q.no < w.q.no ? this.about(q) : q.key === 'guard' && q.at === 'new') return; if (this.room && !this.room(w.side)) return; }
      this.line.shift(); if (this.now - w.at <= LATE) this.send({ k: 'punch', type: w.type, side: w.side, ago: clamp((this.now - w.q.t0) / 1000, 0, 0.3), g: w.q.g });
    }
  }
  /** A thumb that rests on the glass, or holds the guard: a quick movement is a new gesture. From the guard, downwards is the low guard and nothing else. */
  again(q, t) {
    const [t1, x1, y1] = q.trail[0], dx = q.x - x1, dy = q.y - y1, k = way(dx, dy, q.side).k, aside = k === 'in' || k === 'out';
    if (q.key !== 'guard' && Math.hypot(dx, dy) >= this.step && !(q.at === 'guard' && ((dy > 0 && !aside) || (!aside && t - (q.lowT || 0) < 200)))) { Object.assign(q, { at: 'new', x0: x1, y0: y1, t0: t1, low: false, g: q.at === 'still' ? q.g : ++this.n }); return; }
    if (q.at !== 'guard') return; q.low = q.y - q.y1 > (q.low ? DOWN * 0.5 : DOWN); if (q.low) q.lowT = t; else if (q.y < q.y1) q.y1 = q.y;
  }
  /** The special move has been asked for: what was waiting gives way. */
  deed(q) { this.line.length = 0; Object.assign(q, { at: 'spent', sent: this.now }); this.send({ k: 'special' }); }

  /** Once a frame: things that happen while nobody moves. */
  tick(t) {
    this.now = t;
    for (const q of [...this.fingers.values()]) {
      if (q.at === 'deed') { if (t - q.born >= MEANT) this.deed(q); continue; }
      const idle = t - q.t; this.stay(q, t);
      if ((q.at === 'new' && idle >= STOP && Math.hypot(q.x - q.x0, q.y - q.y0) >= this.least(q)) || (q.at === 'dip' && idle >= STOP) || (q.at === 'out' && idle >= WOUND)) this.act(q);
      else if (q.at === 'spent' && idle > 60 && t - q.sent > AGAIN) Object.assign(q, { at: 'ready', x0: q.x, y0: q.y, ax: q.x, ay: q.y, trail: [[t, q.x, q.y]] });
      else if (q.at === 'ready' && !q.key && idle > 60 && t - q.sent > BACK && q.side !== this.leg && this.does('still', q) === 'guard') { q.at = 'guard'; q.y1 = q.y; }
    }
    this.sync(); this.flush();
  }
  /** Tells who listens what guard and legs are, when they change. */
  sync() {
    let on = this.sit || this.brace, low = this.sit, x = this.feet[0], y = this.feet[1]; this.stick = null; this.keep = null; // stick: where the finger that walks is, and from where; keep: the finger that holds the guard up, for whoever draws something around it
    for (const q of this.fingers.values()) {
      if (q.key === 'guard') { on = true; low = low || q.low; this.keep = this.knobs.guard; } else if (q.at === 'guard') { on = true; low = low || q.low; this.keep = this.keep || q; } if (q.at !== 'walk') continue;
      const dead = this.dead + (q.key ? PLANT - DEAD : 0), sx = q.x - q.ax, sy = q.y - q.ay, l = Math.hypot(sx, sy) || 1, R = this.reach + dead - this.dead, room = clamp((sx < 0 ? q.x0 : this.w - q.x0) - 6, Math.min(20, R), R), full = R + (room - R) * Math.abs(sx / l), k = clamp((l - dead) / (full * 0.86 - dead)); // near the edge of the glass the way is shorter
      this.stick = { x: q.ax, y: q.ay, dx: sx, dy: sy }; if (k > Math.hypot(x, y)) { x = (sx / l) * k; y = (-sy / l) * k; }
    }
    if (on !== this.on || low !== this.low) { this.on = on; this.low = low; this.send({ k: 'guard', on, low }); }
    const g = this.go; if (Math.abs(x - g[0]) + Math.abs(y - g[1]) > 0.04 || (!x && !y && (g[0] || g[1]))) { this.go = [x, y]; this.send({ k: 'move', x, y }); }
  }
}
