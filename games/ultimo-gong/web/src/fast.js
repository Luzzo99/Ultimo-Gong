// The double-end ball: flurries with both thumbs on the green light, and stopping at once on the red one. No graphics here, so it can be tested alone.
// What a flurry has earned beside its blows stays in a pot: it is paid when the light turns green again, if the hands have been still through the whole red.
import { Beat } from './beat.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const STILL = 0.62; // seconds without a blow before the light can leave the red after a mistake: whoever hammers never sees another green
export const TOGETHER = 0.045; // two thumbs closer than this came down together: that is one blow and a half, not two
const AGAIN = 0.4; // one mistake is counted, and said, once: the blows right behind it only hold the red
const TOP = 11; // blows a second: beyond this nothing more is paid

/**
 * One row for each level. len: seconds of work. n: blows of a flurry, from the first to the last one of the exercise. gap: seconds between two blows,
 * the slowest that still fills a flurry in time and the one from which the work is perfect. rest: the red, from and to. warn: the amber before the
 * green. grace: how long after the red a blow is forgiven. The others are shares of all the flurries: bait, those that come after a false start; side,
 * those that begin with a given hand; cut, those that are stopped before their end; twin, those with another one right behind, and short, the red in between.
 */
export const BURSTS = [
  { len: 34, n: [7, 9], gap: [0.46, 0.27], rest: [1.10, 1.50], warn: 0.75, grace: 0.52, bait: 0, side: 0, cut: 0, twin: 0, short: 0.9 },
  { len: 36, n: [9, 11], gap: [0.38, 0.23], rest: [1.05, 1.50], warn: 0.65, grace: 0.46, bait: 0.30, side: 0, cut: 0.15, twin: 0, short: 0.9 },
  { len: 38, n: [10, 13], gap: [0.32, 0.20], rest: [1.00, 1.50], warn: 0.55, grace: 0.41, bait: 0.40, side: 0.35, cut: 0.25, twin: 0, short: 0.9 },
  { len: 40, n: [12, 15], gap: [0.28, 0.175], rest: [0.95, 1.50], warn: 0.48, grace: 0.37, bait: 0.45, side: 0.50, cut: 0.30, twin: 0.30, short: 0.85 },
  { len: 42, n: [13, 17], gap: [0.25, 0.155], rest: [0.90, 1.50], warn: 0.42, grace: 0.34, bait: 0.50, side: 0.60, cut: 0.35, twin: 0.45, short: 0.8 },
];

export class Fast extends Beat {
  constructor(kind = 'fast', o = {}) {
    super(kind, BURSTS[o.level || 0], o);
    // lamp: what is lit, since when and until when. turn: how many times it has changed. fake: this amber is a false start. free: until when a late blow is
    // forgiven. b: the flurry that is going on, or the next one; done: the one before. paid: what the last pot has brought, 0 if it was lost. bell: when it all ends, unless the light is green.
    Object.assign(this, { lamp: 'red', since: this.t, until: 0.35, turn: 0, fake: false, free: 0, b: null, done: null, pot: 0, paid: 0, clean: false, wrongT: -9, count: 0, bell: this.len });
    this.now = { at: 0, side: '', type: 'straight' }; this.plan();
  }
  /** Rolled when a flurry is over: what the next one will be. want: how many blows it announces; n: after how many the light really goes out. */
  plan(twin = false) {
    const L = this.L, r = this.r, first = !this.count, want = Math.round(mix(L.n[0], L.n[1], clamp(this.p)) * (twin ? 0.7 : 1)), cut = !first && !twin && r() < L.cut;
    this.b = { want, n: cut ? Math.ceil(want * mix(0.45, 0.8, r())) : want, side: !first && r() < L.side ? (r() < 0.5 ? 'L' : 'R') : 'A', twin, more: !first && !twin && r() < L.twin, bait: !first && !twin && r() < L.bait, fill: 0, blows: 0, whole: 0, hand: '', from: 0, to: 0 };
  }
  turnTo(lamp, time) { this.lamp = lamp; this.since = this.t; this.until = this.t + time; this.turn++; this.emit('lamp', { lamp, side: lamp === 'green' ? this.b.side : '', twin: this.b.twin }); }
  /** Blows a minute of the flurry that is going on, or of the last one. */
  get pace() { const b = this.lamp === 'green' || !this.done ? this.b : this.done; return b.whole > 2 ? ((b.whole - 1) / (b.to - b.from)) * 60 : 0; }
  /** The shared screen lights the half whose turn it is: one if the flurry begins with a given hand, both while they go one after the other, none on the red. */
  get next() { if (this.lamp !== 'green' || this.over) return null; const n = this.now; n.at = this.t; n.side = this.b.blows ? 'A' : this.b.side; return n; }
  ahead() { return []; }

  step(dt) {
    if (this.over) return; this.t += dt; const { t, L, b } = this;
    if (this.lamp !== 'green' && t >= this.bell) { this.bank(); return this.finish(); }
    if (t < this.until) return;
    if (this.lamp === 'green') return this.stop();
    if (this.lamp === 'amber') { if (!this.fake) return this.go(); this.fake = b.bait = false; return this.turnTo('red', mix(0.45, 0.95, this.r())); }
    if (b.twin && this.clean) return this.go(); // the second of two: no warning
    const left = this.len - t - L.warn; if (left < 1.5) { this.until = 1e9; return; } // no room for another one: hands still until the bell
    const fit = Math.ceil(left / mix(L.gap[0], L.gap[1], 0.6)); if (fit < b.n) b.want = b.n = fit;
    this.fake = b.bait; this.turnTo('amber', this.fake ? mix(0.22, 0.40, this.r()) : L.warn * mix(0.85, 1.25, this.r()));
  }
  go() { this.bank(); this.count++; this.turnTo('green', Math.min(0.9 + this.b.n * this.L.gap[0], Math.max(2, this.len + 1.2 - this.t))); }
  /** The flurry is over: all its blows are in, or its time is up. */
  stop() {
    const b = this.b, L = this.L, y = this.y, lost = Math.floor(b.n - b.fill); this.done = b; this.free = this.t + L.grace; this.clean = b.fill >= b.n * 0.5 && b.whole >= b.n * 0.3; if (b.whole > 4) y.c.pace = Math.max(y.c.pace, this.pace);
    if (lost > 0) { y.n += lost; if (b.fill < b.n * 0.6) { y.n--; this.judge(0, 0, 'short', ''); } } // what is missing weighs on the quality; if it is a lot, the streak is gone too
    this.plan(b.more); this.turnTo('red', b.more ? L.short : mix(L.rest[0], L.rest[1], this.r())); this.bell = Math.max(this.len, this.t + 0.9);
  }
  /** The hands have been still through the whole red: what was in the pot is his. */
  bank() {
    if (!this.pot) return; const clean = this.clean, pts = this.y.pay(this.pot); this.pot = 0; this.paid = pts; this.clean = false; if (clean) this.y.c.stops++; this.emit('stop', { pts, clean });
  }
  judge(q, worth, tag, side, run = true) { const pts = this.y.add(q, worth, run); this.emit('judge', { note: { side, type: 'straight' }, q, tag, streak: this.y.streak, pts }); }

  command(c) {
    if (this.over || c.k !== 'punch' || this.t < 0) return false; const t = this.t, b = this.b;
    if (this.lamp !== 'green') { if (t > this.free) this.fault(c.side); return true; }
    if (!b.blows && b.side !== 'A' && c.side !== b.side) { this.judge(0, 0, 'swap', c.side); return true; } // the hand that is lit begins
    const first = !b.blows, gap = t - b.to, half = !first && (c.side === b.hand || gap < TOGETHER), [slow, quick] = this.L.gap;
    const q = half ? 0.5 : first ? 1 : mix(0.6, 1, clamp((slow - gap) / (slow - quick))), worth = half ? 20 : first ? 40 : 10 * Math.min(TOP, 1 / gap);
    if (first) b.from = t; b.blows++; b.hand = c.side; b.to = t; b.fill += half ? 0.5 : 1; if (!half) { b.whole++; this.y.c.hits++; } this.pot += worth * q;
    this.judge(q, worth, half ? 'same' : q >= 1 ? 'perfect' : 'good', c.side, !half); // half a blow leaves the streak where it is
    if (b.fill >= b.n) this.stop(); return true;
  }
  /** A blow on the red, or on the amber: the pot and the streak are gone, and the light does not leave the red until the hands are still. */
  fault(side) {
    const t = this.t, early = this.lamp === 'amber', lost = Math.round(this.pot); if (early) { if (this.fake) this.fake = this.b.bait = false; this.turnTo('red', STILL); }
    this.until = Math.max(this.until, t + STILL); this.b.twin = false; this.pot = this.paid = 0; this.clean = false;
    if (t - this.wrongT < AGAIN) return; this.wrongT = t; this.judge(0, 0, early ? 'early' : 'red', side); if (lost) this.emit('lost', { pts: lost });
  }
}
