// How much picture this device draws in time, and how often its screen shows a new one.
// The scale of the drawing moves first, a little at a time: nobody sees it change and nothing is rebuilt.
// The tier of detail moves last. It goes down as soon as pictures come late and up only when nobody is fighting.
// A screen faster than sixty pictures a second gets them all only once the picture is at its best.
const RATES = [240, 165, 144, 120, 100, 90, 75, 60, 50, 30];
/** A measured gap between two pictures, as the screen's own: 16.9 ms is a sixtieth of a second. */
export const snap = (ms) => { for (const r of RATES) if (Math.abs((ms * r) / 1000 - 1) < 0.06) return 1000 / r; return ms; };
/** The pace of a screen from the gaps between beats on which nothing was drawn, or 0 when they do not agree. */
export function pace(list) {
  const s = [...list].sort((a, b) => a - b), q = s[s.length >> 1], near = s.filter((x) => Math.abs(x - q) < q * 0.15);
  return near.length * 2 > s.length ? snap(near.reduce((a, b) => a + b, 0) / near.length) : 0;
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const WAIT = 45000;

export class Pacer {
  /** ratio[tier]: points of the drawing for each point of the page, at full scale. memo: what `kept` gave the last time. */
  constructor(ratio, { tier = 2, scale = 1, top = ratio.length - 1, auto = true, sync = 1000 / 60, min = 0.7, memo = null } = {}) {
    Object.assign(this, { ratio, tier, top, auto, min, div: 1, fail: null, failT: 0, wait: WAIT, err: 0, quick: 0, quickSum: 0, twice: 0, rest: [], probe: 0, sureAt: -1e9, noDiv: 0, divWait: 120000, mute: 0, long: 0, t: 0, upT: -1e9, at: 0, shown: -1e9, rested: false, kind: '', memo: {}, best: null, stable: 0, first: tier });
    for (const [k, m] of Object.entries(memo || {})) if (Array.isArray(m)) this.memo[k] = { tier: m[0], scale: m[1], fresh: true };
    this.scale = clamp(scale, min, 1); this.sync = sync; this.fit(); this.again();
  }
  /** The gap between two pictures it aims for. */
  get gap() { return this.sync * this.div; }
  /** Points drawn for each point of the page. */
  get load() { return this.ratio[this.tier] * this.scale; }
  again() { this.ema = this.gap; this.slowT = 0; this.fastT = 0; this.twice = 0; }
  /** A new scene: its first pictures say nothing about the ones that follow. */
  calm(ms = 500) { this.mute = ms; this.again(); }
  /** On a screen much faster than sixty pictures a second, one picture every two or more of its own, to begin with. */
  fit() { this.div = Math.max(1, Math.round(1000 / 60 / this.sync - 0.3)); }
  /** The screen has another pace than the one believed. */
  retime(sync) { this.sync = sync; this.fit(); this.fail = null; this.wait = WAIT; this.err = 0; this.again(); }
  /** A setting chosen by hand. */
  set(tier, auto) { Object.assign(this, { tier, auto, scale: 1, fail: null, wait: WAIT, memo: {}, best: null, stable: 0, first: tier }); this.again(); }
  /** Another kind of scene (a fight, the gym, the map): it begins from what this device held in the last one like it. True when the tier is another. */
  scene(kind) {
    const was = this.tier, num = (x, d) => (Number.isFinite(+x) ? +x : d);
    if (this.kind) this.memo[this.kind] = { tier: this.tier, scale: this.scale, fail: this.fail, failT: this.failT, wait: this.wait, best: this.best };
    this.kind = kind; const m = this.auto && this.memo[kind];
    if (m) {
      Object.assign(this, { tier: clamp(Math.round(num(m.tier, this.tier)), 0, this.top), scale: clamp(num(m.scale, 1), this.min, 1), fail: m.fail || null, failT: m.failT || 0, wait: m.wait || WAIT, best: m.best || null });
      if (m.fresh) { m.fresh = false; this.fail = { tier: this.tier, load: this.load + 0.04 }; this.failT = WAIT; } // kept from another day: it was the most this device held, so nothing heavier is tried at once
    } else if (this.auto) { if (this.tier > this.first) { this.tier = this.first; this.scale = 1; } Object.assign(this, { fail: null, failT: 0, wait: WAIT, best: null }); } // a kind of scene never seen begins in the middle
    this.stable = 0; this.calm(); return this.tier !== was;
  }
  /** What to keep for the next time the game is opened on this device: the most it held for ten seconds of action, or else where it is now. */
  get kept() { const o = {}; for (const [k, m] of Object.entries({ ...this.memo, ...(this.kind ? { [this.kind]: this } : {}) })) { const b = m.best || [m.tier, m.scale]; o[k] = [b[0], Math.round(b[1] * 100) / 100]; } return o; }

  /** Every beat of the screen passes here, at `now` ms. busy: a picture is wanted. True when this beat is to be left without one. */
  tick(now, busy = true) {
    const ms = now - this.at; this.at = now; if (this.rested) this.idle(ms);
    if (this.probe > 0) { if (--this.probe === 0) this.judge(); return (this.rested = true); }
    this.rested = !busy || (this.div > 1 && now - this.shown < this.gap - this.sync * 0.5); if (!this.rested) this.shown = now; // an even pace on a fast screen
    return this.rested;
  }
  /** A beat that followed one on which nothing was drawn, `ms` later: only there the screen shows its own pace. */
  idle(ms) {
    if (!(ms > 2 && ms < 120)) return;
    if (this.probe > 0) { if (this.probe < 7) this.rest.push(ms); return; } // the first gap may still carry the work that came before
    this.rest.push(ms); if (this.rest.length < 15) return;
    const sync = pace(this.rest); this.rest = []; if (!sync) return;
    this.sureAt = this.at; if (Math.abs(sync / this.sync - 1) > 0.08) this.retime(sync);
  }
  /** The beats left empty on purpose have told the pace of the screen. */
  judge() {
    const sync = pace(this.rest); this.rest = []; this.sureAt = this.at; this.mute = 1; // the long gap of the empty beats is not a slow picture
    if (sync && Math.abs(sync / this.sync - 1) > 0.08) this.retime(sync); else this.slowT = 1e6; // it is the device that is slow: the picture gets lighter now
  }
  /** The time to give to the game for a picture that came `ms` after the one before: the screen's own gaps, not the clock's jitter. */
  smooth(ms) {
    const s = this.sync, k = Math.round(ms / s); if (k < 1 || k > 6 || Math.abs(ms / s - k) > 0.12) return ms;
    const dt = k * s + this.err * 0.05; this.err = clamp(this.err + ms - dt, -40, 40); return dt; // what is left over is given back little by little: the game never runs fast or slow
  }

  /** A picture came `ms` after the one before. quiet: nothing is missed if the next ones come late. Returns 'scale' or 'tier' when it changed something, else ''. */
  step(ms, quiet = true) {
    if (!(ms > 0)) return '';
    if (ms >= 250) { if (++this.long < 4) return ''; ms = 250; } else this.long = 0; // one very long gap is an accident; four in a row are the device
    if (this.mute > 0) { this.mute -= ms; return ''; }
    // a pace quicker than the one known: the screen can do more (power saving has ended, another screen)
    if (ms < this.sync * 0.8 && ms > 3) { this.quickSum += ms; if (++this.quick >= 5) { const s = snap(this.quickSum / 5); this.quick = this.quickSum = 0; this.retime(s); return ''; } } else this.quick = this.quickSum = 0;
    this.t += ms; this.failT -= ms; this.noDiv -= ms; if (this.fail && this.failT <= 0) this.fail = null;
    if (!quiet && (this.stable += ms) > 10000) { const b = this.best; if (!b || this.tier > b[0] || (this.tier === b[0] && this.scale > b[1])) this.best = [this.tier, this.scale]; }
    const g = this.gap; this.ema += (ms - this.ema) * 0.08;
    this.twice = Math.abs(ms / (2 * g) - 1) < 0.1 ? this.twice + 1 : 0;
    this.slowT = this.ema > g * 1.17 ? this.slowT + ms : 0;
    this.fastT = this.ema < g * 1.045 ? this.fastT + ms : 0;
    const heavy = this.ema > g * 2.6;
    if (this.slowT > (this.scale > this.min + 1e-3 || heavy || !this.auto ? 600 : 1500)) return this.down(heavy);
    if (this.fastT > 2500) return this.up(quiet);
    return '';
  }
  down(heavy) {
    // Every picture at exactly half the pace: it may be the screen (power saving) and not the device. A few beats left empty tell which.
    if (this.twice >= 10 && this.at - this.sureAt > 20000 && this.t - this.upT > 5000) { this.probe = 8; this.rest = []; this.slowT = 0; return ''; }
    // A fast screen first: one picture every two of its own, even, is better than a lighter picture.
    if (this.sync * (this.div + 1) <= 1000 / 59) { this.div++; this.noDiv = this.divWait; this.divWait = Math.min(this.divWait * 2, 1800000); this.again(); return ''; }
    if (!this.auto) { this.slowT = 0; return ''; }
    if (this.t - this.upT < 15000) this.wait = Math.min(this.wait * 2, 600000); // it had just been raised: the next try comes twice as late
    this.fail = { tier: this.tier, load: this.load }; this.failT = this.wait; this.stable = 0;
    if (this.scale > this.min + 1e-3) { this.scale = heavy ? this.min : Math.max(this.min, this.scale - 0.1); this.again(); return 'scale'; }
    if (this.tier > 0) { const was = this.load; this.tier--; this.scale = heavy ? this.min : clamp(was / this.ratio[this.tier], this.min, 1); this.again(); return 'tier'; }
    this.slowT = 0; return '';
  }
  up(quiet) {
    this.fastT = 0; if (!quiet) return '';
    if (this.auto) {
      const free = (tier, load) => !this.fail || tier < this.fail.tier || load < this.fail.load - 1e-3;
      if (this.scale < 1 - 1e-3) { const s = Math.min(1, this.scale + 0.05); if (!free(this.tier, this.ratio[this.tier] * s)) return ''; this.scale = s; this.slowT = 0; this.upT = this.t; this.stable = 0; return 'scale'; }
      if (this.tier < this.top) { if (!free(this.tier + 1, this.load + 0.01)) return ''; const was = this.load; this.tier++; this.scale = clamp(was / this.ratio[this.tier], this.min, 1); this.upT = this.t; this.stable = 0; this.again(); return 'tier'; }
    }
    // Everything is at its best: a fast screen may have all its pictures.
    if (this.div > 1 && this.noDiv <= 0) { this.div--; this.upT = this.t; this.again(); }
    return '';
  }
}
