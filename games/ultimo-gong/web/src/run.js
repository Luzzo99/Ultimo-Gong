// Roadwork at dawn: one tap for every stride, a thumb for each leg, at the pace the road asks for. No graphics here, so it can be tested alone.
// The pace is counted in strides a minute and read on a needle; the road says where the needle should be (the band) and moves it with every
// climb, descent and burst. Only sums and products in here: any machine that is given the same taps comes to the same metre.
import { Beat } from './beat.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const other = (s) => (s === 'L' ? 'R' : 'L');
/** What a stretch of road is like. step: metres that a stride covers; slope: how much it rises for every metre; air: breath a second for whoever
 *  is in the band (a climb and a burst take some from everybody); worth: what a stride counts there. */
export const LAND = {
  flat: { step: 1.30, slope: 0, air: 2.6, worth: 1 }, up: { step: 1.04, slope: 0.085, air: -1.3, worth: 1.4 }, down: { step: 1.44, slope: -0.075, air: 3.6, worth: 1.1 }, sprint: { step: 1.70, slope: 0, air: -3.4, worth: 1.7 },
};
/**
 * One row for each level. len: seconds of work. pace: strides a minute on every kind of road. wide: half of the band, as a part of its middle.
 * even: how much a stride may differ from the pace before it breaks the rhythm. hold: seconds between two changes; see: how long before a
 * change is announced; turn: how long the band takes to get there. cost: how dearly the wrong pace is paid in breath. trip: breath that a stumble takes. tick: how loud the pace is heard. mix: what the road is made of.
 */
export const ROADS = [
  { len: 40, pace: { flat: 126, up: 108, down: 142, sprint: 158 }, wide: 0.135, even: 0.24, hold: [6.4, 7.6], see: 2.8, turn: 1.6, cost: 0.5, trip: 4, tick: 1, mix: ['up', 'down', 'flat'] },
  { len: 44, pace: { flat: 140, up: 118, down: 158, sprint: 176 }, wide: 0.110, even: 0.21, hold: [5.8, 7.0], see: 2.5, turn: 1.4, cost: 0.7, trip: 4.5, tick: 0.8, mix: ['up', 'down', 'flat', 'sprint', 'down', 'flat'] },
  { len: 48, pace: { flat: 152, up: 126, down: 170, sprint: 190 }, wide: 0.092, even: 0.18, hold: [5.2, 6.4], see: 2.2, turn: 1.25, cost: 0.85, trip: 5, tick: 0.6, mix: ['up', 'down', 'flat', 'up', 'sprint', 'flat', 'down'] },
  { len: 52, pace: { flat: 162, up: 134, down: 180, sprint: 200 }, wide: 0.081, even: 0.16, hold: [4.7, 5.8], see: 1.9, turn: 1.1, cost: 1, trip: 5.5, tick: 0.45, mix: ['up', 'down', 'sprint', 'up', 'flat', 'down'] },
  { len: 56, pace: { flat: 172, up: 142, down: 190, sprint: 210 }, wide: 0.072, even: 0.145, hold: [4.2, 5.2], see: 1.6, turn: 1.0, cost: 1, trip: 6, tick: 0.3, mix: ['up', 'sprint', 'down', 'up', 'down', 'sprint', 'flat'] },
];
const NEAR = 0.9;   // beyond the band by less than this part of its half: still a good stride
const FAR = 4;      // and by more than this many halves it is not running any more: worth nothing
const STILL = 1.5;  // seconds without a stride: he has stopped, and starts again from nothing
const SAY = 0.9;    // seconds before the same word is said again
const SPARE = 72;   // breath that the road leaves to whoever is always in the band

export class Run extends Beat {
  constructor(kind = 'run', o = {}) {
    super(kind, ROADS[o.level || 0], o); const L = this.L;
    Object.assign(this, { pace: 0, speed: 0, metres: 0, climb: 0, slope: 0, strides: 0, side: '', last: -9, lost: 0, i: 0, c: L.pace.flat, w: L.wide, off: 0, pulse: 0, clean: 0, done: 0, foot: { side: 'A', at: 0, type: 'straight', done: false }, said: '', saidT: -9 });
    this.road = this.plan();
  }
  /** The road of today: flat first, a burst to finish, never the same thing twice in a row; and never a climb or a burst more than somebody who has kept the pace has breath for. */
  plan() {
    const L = this.L, R = [], end = this.len, last = Math.min(5.5, end * 0.3); let t = 0, bag = [], air = 100;
    while (t < end - last - 0.01) {
      const was = R.length ? R[R.length - 1].k : ''; let k = 'flat', d = L.hold[0] + (L.hold[1] - L.hold[0]) * this.r();
      if (was) {
        if (!bag.length) bag = L.mix.slice(); const may = bag.map((x, i) => i).filter((i) => bag[i] !== was && !(was === 'up' && bag[i] === 'sprint') && !(was === 'sprint' && bag[i] === 'up') && air + LAND[bag[i]].air * d > SPARE); if (may.length) k = bag.splice(this.pick(may), 1)[0]; else k = was === 'down' ? 'flat' : 'down';
      }
      if (k === 'sprint') d *= 0.8; if (end - last - t - d < L.hold[0] * 0.6) { d = end - last - t; if (k === 'sprint') k = was === 'down' ? 'flat' : 'down'; } // no scrap of road before the last burst, and not two bursts in a row
      R.push({ k, from: t, to: t + d, c: L.pace[k] }); t += d; air = Math.min(100, air + LAND[k].air * d);
    }
    R.push({ k: 'sprint', from: t, to: end, c: L.pace.sprint }); return R;
  }
  /** The stretch under his feet, and the next one as soon as it is announced. */
  get now() { return this.road[this.i]; }
  get then() { const n = this.road[this.i + 1]; return n && n.from - this.t <= this.L.see ? n : null; }
  /** Which foot comes next, and when: for the half of the glass that lights up. */
  get next() { return this.over || this.t > this.len ? null : this.foot; }

  /** Where the band is now: it glides from one stretch to the next, and is kinder on the way, the more so the farther it goes: the needle comes a stride or two behind. */
  aim() {
    const n = this.road[this.i], b = this.road[this.i - 1], u = b ? ss((this.t - n.from) / this.L.turn) : 1, A = LAND[(b || n).k], B = LAND[n.k];
    this.c = (b || n).c + (n.c - (b || n).c) * u; this.w = this.L.wide + Math.abs(n.c - (b || n).c) / n.c * 0.40 * 4 * u * (1 - u); this.slope = A.slope + (B.slope - A.slope) * u; this.long = A.step + (B.step - A.step) * u; this.air = A.air + (B.air - A.air) * u;
  }
  /** How far the needle is from the band, in halves of the band: 0 inside, + too fast, - too slow. */
  gap(pace = this.pace) { const d = pace / this.c - 1; return d > this.w ? (d - this.w) / this.w : d < -this.w ? (d + this.w) / this.w : 0; }

  /** One stride. The first after a stop only starts the clock: there is no pace yet to be judged. */
  command(c) {
    if (this.over || c.k !== 'punch' || this.t < -0.2 || this.t > this.len) return false; const at = Math.max(this.last + 0.02, this.t - (c.ago || 0)), d = at - this.last, F = this.foot, same = this.side === c.side, fresh = !this.side || d > STILL;
    this.last = at; this.lost = STILL; this.side = c.side; this.strides++; F.side = other(c.side); F.at = at + 60 / this.c;
    { const u = this.pulse - Math.floor(this.pulse); this.pulse -= (u > 0.5 ? u - 1 : u) * 0.4; } // the tick leans towards his feet: when the pace is right the two are one
    if (fresh) { this.pace = 0; this.emit('step', { side: c.side, first: true }); return true; }
    const now = 60 / d, was = this.pace || now;
    if (same) { this.speed *= 0.45; this.breath = Math.max(0, this.breath - this.L.trip); this.judge(c.side, at, 0, 'trip'); return true; }
    this.pace = was + (now - was) * 0.42; const x = this.gap(), far = Math.abs(x), odd = Math.abs(now / was - 1) > this.L.even;
    if (!far) this.judge(c.side, at, odd ? 0.62 : 1, odd ? 'uneven' : 'perfect'); else this.judge(c.side, at, far < NEAR ? 0.62 : far < FAR ? 0.2 : 0, far < NEAR ? 'good' : x > 0 ? 'rush' : 'drag');
    return true;
  }
  judge(side, at, q, tag) {
    const y = this.y, pts = y.add(q, 50 * LAND[this.now.k].worth), quiet = tag === this.said && this.t - this.saidT < SAY; if (!quiet) { this.said = tag; this.saidT = this.t; }
    this.done++; if (q >= 1) this.clean++; else if (q < 0.3) this.clean -= 2;
    this.emit('judge', { note: { side, at, type: 'straight', done: true, q }, q, tag, streak: y.streak, pts, kg: 0, quiet }); // quiet: the same word as a moment ago
  }

  step(dt) {
    if (this.over) return; this.t += dt; const t = this.t, y = this.y, L = this.L; if (t < 0) return; if (t - dt < 0) { if (!this.side) this.last = 0; this.emit('call', { step: 'flat', i: 0 }); }
    if (this.i < this.road.length - 1 && t >= this.road[this.i + 1].from) { this.close(); this.i++; this.emit('call', { step: this.now.k, i: this.i }); }
    const n = this.road[this.i + 1]; if (n && !n.told && n.from - t <= L.see) { n.told = true; this.emit('ahead', { step: n.k }); }
    this.aim();
    // The pace itself, to be heard and seen: whole numbers are the moments when a foot should land.
    { const b = Math.floor(this.pulse); this.pulse += (this.c / 60) * dt; if (Math.floor(this.pulse) > b) this.emit('pulse', { i: b + 1 }); }
    // Nothing for a while: the needle falls, and the strides that were not made are counted too, all of them, as soon as it is clear that he has stopped.
    const gone = Math.max(dt, t - this.last); if (this.pace > 60 / gone) this.pace = gone > STILL ? 0 : 60 / gone;
    if (gone > STILL && this.foot.side !== 'A') { this.side = ''; this.foot.side = 'A'; } if (this.foot.side === 'A') this.foot.at = t;
    if (gone > STILL && (this.lost += dt) >= 90 / this.c) { this.lost -= 90 / this.c; this.judge('A', t, 0, 'still'); }
    // Metres: strides quicker than the band get shorter, and are hardly worth the breath.
    const top = this.c * (1 + this.w), good = this.pace > top ? top + (this.pace - top) * 0.2 : this.pace; this.speed += (this.long * good / 60 - this.speed) * Math.min(1, dt * 2.4); this.metres += this.speed * dt; y.c.metres += this.speed * dt; this.climb += this.slope * this.speed * dt;
    // Breath: it comes back in the band and goes away outside it, faster above than below, and fastest of all on a climb taken too hard.
    const x = this.gap(), out = Math.min(3, Math.abs(x)), hard = 1 + Math.max(0, this.slope) * 7;
    if (this.strides > 2 || t > 2.2) this.breath = clamp(this.breath + dt * (x > 0 ? -(3.5 + 6.5 * out) * hard * L.cost : x < 0 ? -(1.2 + 1.6 * out) * L.cost + Math.min(0, this.air) : this.air), 0, 100);
    y.c.breath = this.breath;
    if (this.breath <= 0) { y.dropped = true; return this.finish('breath'); } if (t >= this.len) { this.close(); this.finish(); }
  }
  /** The end of a stretch: whoever has run nearly all of it in the band is paid for it. */
  close() { const { done, clean, y } = this, s = this.now, of = Math.round((s.to - s.from) * s.c / 60); this.done = this.clean = 0; if (done >= of * 0.6 && clean >= done * 0.8) this.emit('series', { of, k: s.k, pts: y.pay(of * 16) }); }
}
