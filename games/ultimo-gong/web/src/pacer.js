// How much picture this device draws in time, and how often its screen shows a new one.
// The scale of the drawing moves first, a little at a time: nobody sees it change and nothing is rebuilt.
// The tier of detail moves last. It goes down as soon as pictures come late and up only when nobody is fighting.
// A screen faster than sixty pictures a second gets them all only once the picture is at its best.
// A lighter picture has to earn its place. The first steps down are small ones of scale, which nobody sees. Then:
// - the pace is right again: the whole picture comes back for a moment. Late again? It was the picture, and it goes straight down to where
//   the pace was right. On time? Whatever kept the device busy has passed, and nothing was lost.
// - half the points are gone and pictures stumble as before: it is not the picture (the system, a recording, heat). The whole one comes
//   back and nothing lighter is tried for minutes. Only a device that is late at every single picture goes on to the bottom before it is judged.
// - the bottom is reached and nothing came sooner: back to the whole picture as well.
// Late with nothing left to give up, where the pace was left to the game: an even pace under sixty (thirty on most screens) instead of one
// that stumbles. Sixty are tried again when nobody is fighting, and the first seconds of action after that say whether they hold.
// An app may tell that the phone is hot, or that he has asked it to spare the battery (heat.js). That is a ceiling over all this and not a second judge: what costs nothing (the pace, the points drawn) comes under it at once,
// a tier at a quiet moment, and below it everything goes on as above. What was held without it is put by, and comes back as it was. Where no app tells, limit() is never called and there is no ceiling.
// The battery spared is an answer to the question of who is slow: a picture that has held for a whole minute and comes late is late because the phone wants it (thirty, all alike, and nothing taken away). One that has not is judged as above.
const RATES = [240, 165, 144, 120, 100, 90, 75, 60, 50, 30];
/** A measured gap between two pictures, as the screen's own: 16.9 ms is a sixtieth of a second. */
export const snap = (ms) => { for (const r of RATES) if (Math.abs((ms * r) / 1000 - 1) < 0.06) return 1000 / r; return ms; };
/** The pace of a screen from the gaps between beats on which nothing was drawn, or 0 when they do not agree. */
export function pace(list) {
  const s = [...list].sort((a, b) => a - b), q = s[s.length >> 1], near = s.filter((x) => Math.abs(x - q) < q * 0.15);
  return near.length * 2 > s.length ? snap(near.reduce((a, b) => a + b, 0) / near.length) : 0;
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const WAIT = 45000, HOLD = 180000, EVEN = 45000, TRY = 15000, PROOF = 60000, ACTION = ['fight', 'gym']; // the scenes in which somebody plays

/** The paces to choose from, in the order in which they are offered: how many sixties of a second, with 0 for «as it comes» and 2 for all of them. */
export const CHOICES = [0, 0.5, 1, 2];
/** The one of them that a kept number means. */
export const rateOf = (x) => CHOICES.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), 0);

export class Pacer {
  /** ratio[tier]: points of the drawing for each point of the page, at full scale. memo: what `kept` gave the last time. */
  constructor(ratio, { tier = 2, scale = 1, top = ratio.length - 1, auto = true, sync = 1000 / 60, min = 0.7, memo = null, rate = 0 } = {}) {
    Object.assign(this, { ratio, tier, top, auto, min, rate, div: 1, gave: false, fail: null, failT: 0, wait: WAIT, err: 0, quick: 0, quickSum: 0, twice: 0, rest: [], probe: 0, sureAt: -1e9, noDiv: 0, divWait: 120000, mute: 0, long: 0, t: 0, upT: -1e9, at: 0, shown: -1e9, rested: false, kind: '', memo: {}, best: null, stable: 0, first: tier,
      floor: 0, trial: null, matters: false, holdT: 0, holdWait: HOLD, verdict: '', tried: 0, undone: 0, even: false, evenWait: EVEN, lateN: 0, tryT: 0, evens: 0, work: 0, ring: new Float32Array(128), seen: 0, drop: 0, cap: false, low: false, still: false, held: null, owe: 0, firm: null, same: 0, pic: 0, quiet: true, tells: false });
    for (const [k, m] of Object.entries(memo || {})) if (Array.isArray(m)) this.memo[k] = { tier: m[0], scale: m[1], fresh: true, matters: m[0] < tier || m[1] < 1, firm: m[2] ? [m[0], ratio[m[0]] * m[1]] : null }; // less than the whole picture was kept: it was the picture, that day
    this.scale = clamp(scale, min, 1); this.sync = sync; this.fit(); this.again();
  }
  /** The gap between two pictures it aims for. */
  get gap() { return this.sync * this.div; }
  /** Points drawn for each point of the page. */
  get load() { return this.ratio[this.tier] * this.scale; }
  /** The smallest scale of this tier: `min` of it, and never fewer points than `floor` for each point of the page. */
  lowestOf(tier) { return Math.min(1, Math.max(this.min, this.floor / this.ratio[tier])); }
  get lowest() { return this.lowestOf(this.tier); }
  again() { this.ema = this.gap; this.slowT = 0; this.fastT = 0; this.twice = 0; this.seen = 0; }
  /** How late the last `n` pictures came: 0 on time, 1 when each took twice the gap aimed for. The slowest in twenty is left out: one stumble is not a pace. */
  late(n = 36) {
    const R = this.ring, k = Math.min(n, this.seen, R.length); if (!k) return this.ema / this.gap - 1;
    const a = []; for (let i = 1; i <= k; i++) a.push(R[(this.seen - i) % R.length]);
    a.sort((x, y) => x - y); const m = Math.max(1, k - Math.ceil(k / 20)); let sum = 0; for (let i = 0; i < m; i++) sum += a[i];
    return sum / m / this.gap - 1;
  }
  /** A new scene: its first pictures say nothing about the ones that follow. */
  calm(ms = 500) { this.mute = ms; this.again(); }
  /** How many beats of this screen make thirty pictures a second, or as near as it gets. */
  get thirty() { return Math.max(1, Math.round(1000 / 30 / this.sync - 0.1)); }
  /** On a screen much faster than sixty pictures a second, one picture every two or more of its own, to begin with; all of them at once for whoever asked for that; thirty on any screen for whoever wants to spare the battery. */
  fit() { this.div = Math.max(this.beats, this.rate === 2 ? 1 : this.rate === 0.5 ? this.thirty : Math.max(1, Math.round(1000 / 60 / this.sync - 0.3))); this.even = false; this.lateN = 0; this.tryT = 0; }
  /** How many pictures a second he wants, in sixties. 0: sixty, and all of them only once the picture is at its best (nothing is made lighter for it).
   *  1: sixty, always. 2: all the screen shows, and the picture gets lighter if that is what it takes. 0.5: thirty, on every screen, and only because he said so: the phone works half as much. */
  prefer(rate) { if (rate === this.rate) return; this.rate = rate; this.gave = false; this.fit(); this.noDiv = 0; this.again(); }
  /** The screen has another pace than the one believed. */
  retime(sync) { this.sync = sync; this.gave = false; this.fit(); this.fail = null; this.wait = WAIT; this.err = 0; this.trial = null; this.again(); }
  /** A setting chosen by hand. */
  set(tier, auto) { const beats = this.beats; Object.assign(this, { tier, auto, scale: 1, gave: false, fail: null, wait: WAIT, memo: {}, best: null, stable: 0, first: tier, trial: null, matters: false, holdT: 0, holdWait: HOLD, verdict: '', held: null, owe: 0, firm: null }); if (this.beats !== beats) this.fit(); if (this.drop) this.hold(true); this.again(); }
  /** Another kind of scene (a fight, the gym, the map): it begins from what this device held in the last one like it. True when the tier is another. */
  scene(kind) {
    const was = this.tier, num = (x, d) => (Number.isFinite(+x) ? +x : d); this.free(); // what is kept, and what is looked for, is what this device holds without a ceiling
    if (this.trial) { this.tier = this.trial.tier; this.scale = this.trial.scale; this.trial = null; } // a lighter picture that had not earned its place yet is not what this device held
    if (this.kind) this.memo[this.kind] = { tier: this.tier, scale: this.scale, fail: this.fail, failT: this.failT, wait: this.wait, best: this.best, holdT: this.holdT, holdWait: this.holdWait, matters: this.matters, even: this.even || this.tryT > 0, firm: this.firm, same: [this.pic, this.same] };
    // An even pace under sixty belongs to the scene that needed it: another one begins at sixty, and the same one too, but its first seconds of action decide.
    const even = !!(this.memo[kind] && this.memo[kind].even); if (this.even || this.tryT > 0) this.fit(); this.tryT = even ? TRY : 0;
    this.kind = kind; const m = this.auto && this.memo[kind]; this.holdT = 0; this.holdWait = HOLD; this.matters = false;
    if (m) {
      Object.assign(this, { tier: clamp(Math.round(num(m.tier, this.tier)), 0, this.top), fail: m.fail || null, failT: m.failT || 0, wait: m.wait || WAIT, best: m.best || null, holdT: m.holdT || 0, holdWait: m.holdWait || HOLD, matters: !!m.matters });
      this.scale = clamp(num(m.scale, 1), this.lowest, 1);
      if (m.fresh) { m.fresh = false; this.fail = { tier: this.tier, load: this.load + 0.04 }; this.failT = WAIT; } // kept from another day: it was the most this device held, so nothing heavier is tried at once
    } else if (this.auto) { if (this.tier > this.first) { this.tier = this.first; this.scale = 1; } Object.assign(this, { fail: null, failT: 0, wait: WAIT, best: null }); } // a kind of scene never seen begins in the middle
    this.firm = (m && m.firm) || null; this.stable = 0; this.calm(); if (this.drop) this.hold(true); this.pic = this.look; this.same = m && m.same && m.same[0] === this.pic ? m.same[1] : 0; return this.tier !== was; // the minute that proves a picture (sure) may be of more than one visit
  }
  /** What to keep for the next time the game is opened on this device: the most it held for ten seconds of action, or else where it is now. Where an app tells, with a 1 if it is known() too. */
  get kept() { const H = this.held || this, T = !this.held && this.trial && !this.trial.sure && !this.matters ? this.trial : H, o = {}; for (const [k, m] of Object.entries({ ...this.memo, ...(this.kind ? { [this.kind]: { best: H.best, tier: T.tier, scale: T.scale, firm: this.firm } } : {}) })) { const b = m.best || [m.tier, m.scale], F = m.firm; o[k] = [b[0], Math.round(b[1] * 100) / 100]; if (this.tells && F && b[0] <= F[0] && this.ratio[b[0]] * b[1] <= F[1] + 1e-3) o[k].push(1); } return o; }

  // ---- the ceiling, when an app tells how the phone is ----
  /** The fewest beats for a picture: thirty pictures a second when it is very hot, where tier and pace were left to the game; never more than sixty when it is hot, or when the app asks for it. */
  get beats() { return this.drop > 3 && this.auto && this.rate === 0 ? this.thirty : this.drop || this.cap ? Math.max(1, Math.ceil(1000 / 60 / this.sync - 0.1)) : 1; }
  /** The richest tier, and the largest scale in the one it is in: no more points than that tier would draw. */
  get most() { return this.held ? Math.max(0, this.held.tier - this.drop) : this.top; }
  get peak() { return this.held ? clamp((this.ratio[this.most] * this.held.scale) / this.ratio[this.tier], this.lowest, 1) : 1; }
  /** The ceiling takes something away from what this device was showing. */
  get eased() { return !!this.held && (this.most < this.held.tier || this.beats > 1); }
  /** drop: how many tiers under the one this device was holding, where the tier was left to the game (4: the lightest of all, and thirty pictures a second); cap: never more than sixty; low: he has asked the phone to spare
   *  the battery. The pace and the points follow at once, the tier waits for settle(); when the ceiling rises it is a quiet moment already. True when the tier is another. */
  limit(drop, cap, low) {
    const was = this.tier, T = this.trial, { beats, even } = this, by = drop - this.drop, over = this.low && !low;
    if (low && !this.low && T && !T.sure && !this.matters && T.tier === was) { this.scale = T.scale; this.trial = null; } // it was the phone, then, and not the picture
    Object.assign(this, { drop, cap, low }); if (by > 0) this.hold(false); if (over && this.held) this.held.even = false; // before the pace changes: an even one under sixty is part of what it held, if it was not the battery
    if (this.beats > beats) { if (this.div <= this.beats) { this.div = this.beats; this.even = false; } this.again(); }
    else if (this.beats < beats || (over && even)) { this.fit(); this.again(); } // sixty again, and judged as ever: it was not this picture that needed fewer
    if (by < 0) { this.free(); if (drop) this.hold(true); } // a step at a time
    return this.tier !== was;
  }
  /** What this device holds is put by, the whole picture if a lighter one was only being tried. now: the tier too. */
  hold(now) {
    if (!this.auto) return; const T = this.trial && !this.trial.sure && !this.matters ? this.trial : this;
    if (!this.held) this.held = { tier: T.tier, scale: T.scale, fail: this.fail, failT: this.failT, wait: this.wait, best: this.best, holdT: this.holdT, holdWait: this.holdWait, matters: this.matters, evenWait: this.evenWait, even: this.even || this.tryT > 0 };
    this.trial = null; if (now) this.settle(); this.scale = Math.min(this.scale, this.peak); this.again();
  }
  /** ...and it comes back. */
  free() {
    if (!this.held) return; const { even, ...was } = this.held; Object.assign(this, was, { held: null, trial: null, stable: 0, owe: 0 }); this.scale = clamp(this.scale, this.lowest, 1);
    if (!even && (this.even || this.tryT > 0)) this.fit(); else if (even && !this.even) this.tryT = TRY; this.calm(); // an even pace under sixty comes back only to whoever had it before
  }
  /** Before every picture, where an app tells. rest: a quiet moment. Only there a hot phone changes tier: down to the ceiling, or by one where a round has asked for it (down()). True: the stage has to be made for it. */
  settle(rest = true) {
    const was = this.tier, T = this.trial; this.tells = true; this.still = this.drop > 0 && !rest;
    if (!rest) { if (this.still && T && (T.tier !== was || (T.ok && T.ok[0] !== was))) this.trial = null; return false; } // a try that would end on another tier ends with the quiet moment
    const to = Math.min(this.most, was - (this.owe ? 1 : 0)), load = this.owe || this.load; if (to >= was) return false;
    this.tier = Math.max(0, to); this.scale = clamp(load / this.ratio[this.tier], this.lowest, this.peak); if (this.owe) this.fit(); Object.assign(this, { owe: 0, trial: null, stable: 0 }); this.calm(); return true;
  }
  /** The moments that say what this device holds: the action, and where a scene has none all of them. */
  get counts() { return !this.quiet || !ACTION.includes(this.kind); }
  /** This picture at this pace, as one number. */
  get look() { return Math.round(this.gap * 10) * 8 + this.tier * 2 + this.scale; }
  /** What is drawn now has been left as it is, at sixty, for a whole minute of them... */
  get sure() { return this.same > PROOF && !this.even && this.div < this.thirty; }
  /** ...or it is no more than what has. */
  get known() { const F = this.firm; return !!F && this.tier <= F[0] && this.load <= F[1] + 1e-3; }
  /** He has asked the phone to spare the battery, and what had held comes late: down to thirty pictures a second that is meant, and no weakness of the picture. What has not held yet (a richer one, the first rounds on a new phone) is judged as ever. */
  get will() { return this.low && this.div < this.thirty && this.known; }
  /** The screen need not be asked for its pace: the app has said why pictures are slow. */
  get told() { return this.will || (this.low && this.div >= this.thirty); }
  /** ...so thirty it is, all alike, and nothing is taken from the picture. The screen is not asked either (eight beats without a picture): the next loading or pause shows its pace by itself. Sixty are tried again as after any even pace.
   *  Where the pace was chosen by hand nothing is evened: what the phone gives is taken for the pace of its screen. */
  spare() { if (this.rate) this.retime(snap(this.sync * this.thirty)); else { Object.assign(this, { div: this.thirty, even: true, lateN: 0, tryT: 0, noDiv: EVEN, trial: null }); this.again(); } return 'pace'; }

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

  /** A picture came `ms` after the one before. quiet: nothing is missed if the next ones come late. work: the ms the game itself took for it, when known.
   *  Returns 'scale', 'tier' or 'pace' when it changed something, else ''. */
  step(ms, quiet = true, work = -1) {
    if (!(ms > 0)) return '';
    if (work >= 0) this.work += (work - this.work) * (this.work ? 0.05 : 1);
    const raw = Math.min(ms, 2000);
    if (ms >= 250) { if (++this.long < 4) return ''; ms = 250; } else this.long = 0; // one very long gap is an accident; four in a row are the device
    if (this.mute > 0) { this.mute -= ms; return ''; }
    // a pace quicker than the one known: the screen can do more (power saving has ended, another screen)
    if (ms < this.sync * 0.8 && ms > 3) { this.quickSum += ms; if (++this.quick >= 5) { const s = snap(this.quickSum / 5); this.quick = this.quickSum = 0; this.retime(s); return ''; } } else this.quick = this.quickSum = 0;
    this.t += ms; this.failT -= ms; this.noDiv -= ms; this.holdT -= ms; if (this.fail && this.failT <= 0) this.fail = null;
    if (!quiet && this.tryT > 0) this.tryT -= ms; // sixty tried again: only pictures of the action prove that they hold
    if (quiet !== this.quiet) { this.quiet = quiet; if (this.will) this.again(); } // what was late in the corner says nothing about the round
    this.ring[this.seen++ % this.ring.length] = raw;
    if (!quiet && (this.stable += ms) > 10000) { const b = this.best; if (!b || this.tier > b[0] || (this.tier === b[0] && this.scale > b[1])) this.best = [this.tier, this.scale]; }
    const g = this.gap, pic = this.look; if (pic !== this.pic) { this.pic = pic; this.same = 0; }
    if (this.counts) this.same += ms; if (this.sure && !this.known) this.firm = [this.tier, this.load];
    this.ema += (ms - this.ema) * 0.08;
    this.twice = Math.abs(ms / (2 * g) - 1) < 0.1 ? this.twice + 1 : 0;
    this.slowT = this.ema > g * 1.17 ? this.slowT + ms : Math.max(0, this.slowT - ms); // a pace that stumbles now and then is late too: the time adds up, it does not start again
    this.fastT = this.ema < g * 1.045 ? this.fastT + ms : 0;
    const heavy = this.ema > g * 2.6;
    if (this.slowT > (!this.will && ((this.scale > this.lowest + 1e-3 && this.holdT <= 0) || heavy || !this.auto) ? 600 : 1500)) return this.down(heavy);
    if (this.fastT > 2500) return this.up(quiet);
    return '';
  }
  down(heavy) {
    // Every picture at exactly half the pace: it may be the screen (power saving) and not the device. A few beats left empty tell which.
    if (this.twice >= 10 && !this.told && this.at - this.sureAt > 20000 && this.t - this.upT > 5000) { this.probe = 8; this.rest = []; this.slowT = 0; return ''; }
    // A fast screen first: one picture every two of its own, even, is better than a lighter picture.
    // Whoever asked for all the pictures gives up points first, and the pace only when there is nothing lighter left: then sixty, even, and the picture is free to grow again.
    const can = this.scale > this.lowest + 1e-3 || this.tier > 0, lighter = this.rate === 2 && this.auto && !this.gave && can;
    if (!lighter && this.sync * (this.div + 1) <= 1000 / 59) {
      if (this.rate === 2 && this.auto) { this.gave = true; this.fail = null; this.wait = WAIT; }
      this.div++; this.noDiv = this.divWait; this.divWait = Math.min(this.divWait * 2, 1800000); this.again(); return '';
    }
    if (this.will) { // as much of it as steady() wants, and the second time with pictures of their own: a hiccup is nobody's will
      const late = this.late(96) >= 0.3 && (this.counts || this.tryT > 0); this.lateN = late ? this.lateN + 1 : 0;
      if (late && (this.tryT > 0 || this.lateN > 1)) return this.spare(); this.again(); return '';
    }
    // Sixty had just been tried again after an even pace under them: not yet. Back at once, and the next try comes twice as late.
    if (this.tryT > 0 && this.rate === 0 && this.sync * (this.div + 1) <= 1000 / 29) return this.slower(this.div + 1);
    if (!this.auto) return this.steady(); // a picture chosen by hand stays as chosen
    const T = this.trial, raised = this.t - this.upT < 15000;
    // The whole picture had come back to show whether it was the picture: late again, so it was. Straight down to where the pace was right.
    if (T && T.ok) { this.fail = { tier: this.tier, load: this.load }; this.failT = this.wait; Object.assign(this, { trial: null, matters: true, verdict: 'helped' }); return this.jump(T.ok[0], T.ok[1]); }
    // Nothing lighter to try: the game's own work fills the gap by itself, a lighter picture was no use a moment ago, or this is the bottom.
    const busy = this.work > this.gap * 0.8, idle = busy || this.holdT > 0;
    if (T && busy) return this.undo();
    if (T && !(this.scale > this.lowest + 1e-3)) { // nothing lighter in this tier: did the way down buy anything?
      const late = this.late(96), less = 1 - (this.load / (this.ratio[T.tier] * T.scale)) ** 2;
      if (!can) { if (late > T.late * 0.7) return this.undo(); this.trial = null; this.verdict = 'helped'; } // the bottom
      else if (!T.sure && !this.matters && less >= 0.25 && late < 0.9) { if (late > T.late * 0.7) return this.undo(); this.matters = true; } // a pace that stumbles is judged here; one that is late at every picture, at the bottom
    }
    if (!can || idle) return this.steady();
    if (!T) { this.trial = { tier: this.tier, scale: this.scale, late: this.late(96), sure: raised }; this.tried++; } // sure: the load before the raise was right, this one is not, and that is proof enough
    if (raised) this.wait = Math.min(this.wait * 2, 600000); // it had just been raised: the next try comes twice as late
    this.fail = { tier: this.tier, load: this.load }; this.failT = this.wait; this.stable = 0;
    if (this.scale > this.lowest + 1e-3) { this.scale = heavy ? this.lowest : Math.max(this.lowest, this.scale - 0.1); this.again(); return 'scale'; }
    if (this.still) { this.owe = this.load; return this.steady(); } // hot, and in a round: another tier is textures, and waits for the next quiet moment (settle())
    const was = this.load; this.tier--; this.scale = heavy ? this.lowest : clamp(was / this.ratio[this.tier], this.lowest, 1); this.again(); return 'tier';
  }
  /** Another picture at once, and what it does is measured from its first pictures on. */
  jump(tier, scale) { const was = this.tier; Object.assign(this, { tier, scale, stable: 0 }); this.again(); return tier !== was ? 'tier' : 'scale'; }
  /** The lighter picture came no sooner: it was not the picture. Back to the one it had, and no lighter one for a while (twice as long each time). */
  undo() {
    const T = this.trial, was = this.tier; Object.assign(this, { tier: T.tier, scale: T.scale, trial: null, matters: false, verdict: 'useless', stable: 0, owe: 0 }); this.undone++;
    this.holdT = this.holdWait; this.holdWait = Math.min(this.holdWait * 2, 1800000); this.fail = { tier: this.tier, load: this.load + 0.04 }; this.failT = this.holdT; this.again();
    return this.tier !== was ? 'tier' : 'scale';
  }
  /** Late, and nothing to give up: one picture every two beats, all alike, moves better than a pace that stumbles. Only where the pace was left to the game,
   *  after three seconds in which three pictures in ten or more were late; sixty are tried again when nobody is fighting, and the action that follows proves them. */
  steady() {
    this.slowT = 0;
    const late = this.late(96), to = Math.max(this.div + 1, Math.ceil(this.div * (0.9 + late) - 1e-6)); // as many beats for each picture as the device takes for most of them
    if (this.rate !== 0 || late < 0.3 || this.sync * to > 1000 / 29) { this.lateN = 0; return ''; } // under three late pictures in ten sixty is still the better pace; under thirty no pace is one
    return ++this.lateN < 2 ? '' : this.slower(to);
  }
  slower(to) { this.div = to; this.even = true; this.lateN = 0; this.tryT = 0; this.evens++; this.noDiv = this.evenWait; this.evenWait = Math.min(this.evenWait * 2, 600000); this.again(); return 'pace'; }
  up(quiet) {
    this.fastT = 0; this.lateN = 0; if (!this.even) this.owe = 0;
    const T = this.trial;
    if (T) { // the pace is right again
      const less = this.load < this.ratio[T.tier] * T.scale - 1e-3;
      if (T.ok) { this.trial = null; this.verdict = 'passing'; this.fail = null; } // ...with the whole picture too: whatever made it late has passed
      else if (less && !T.sure && !this.matters) { T.ok = [this.tier, this.scale]; return this.jump(T.tier, T.scale); } // with a lighter one. Was it the picture? The whole one, for a moment
      else { this.trial = null; this.verdict = less ? 'helped' : 'passing'; }
    }
    if (!quiet || this.still) return '';
    if (this.even) { if (this.noDiv > 0) return ''; this.div--; this.even = this.sync * this.div > 1000 / 59; this.tryT = TRY; this.again(); return 'pace'; } // an even pace under sixty: sixty again before anything else, and no richer picture until then
    if (this.auto) {
      const free = (tier, load) => !this.fail || tier < this.fail.tier || load < this.fail.load - 1e-3;
      const peak = this.peak; if (this.scale < peak - 1e-3) { const s = Math.min(peak, this.scale + 0.05); if (!free(this.tier, this.ratio[this.tier] * s)) return ''; this.scale = s; this.slowT = 0; this.upT = this.t; this.stable = 0; return 'scale'; }
      if (this.tier < this.most) { if (!free(this.tier + 1, this.load + 0.01)) return ''; const was = this.load; this.tier++; this.scale = clamp(was / this.ratio[this.tier], this.lowest, this.peak); this.upT = this.t; this.stable = 0; this.again(); return 'tier'; }
    }
    // Everything is at its best: a fast screen may have all its pictures.
    if ((this.rate === 0 || (this.rate === 2 && !this.gave)) && this.div > this.beats && this.noDiv <= 0) { this.div--; this.upT = this.t; this.again(); }
    return '';
  }
}
