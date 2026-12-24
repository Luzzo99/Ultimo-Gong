// The seven exercises on paper: levels, what each one asks, how points are counted and what they pay. No timing in here
// (drills.js, floor.js) and no graphics: the same numbers serve the game, the pages and the tests.

/** In the order of the gym wall. dodge is the reflex trainer: the name it had in the first careers. */
export const KINDS = ['bag', 'ball', 'dodge', 'rope', 'mitts', 'feet', 'block'];
export const LEVELS = 5;
/** What each exercise makes stronger, and in what share. */
export const TRAINS = { bag: { power: 1 }, ball: { speed: 1 }, dodge: { chin: 1 }, rope: { wind: 1 }, mitts: { speed: 0.5, power: 0.5 }, feet: { wind: 0.5, speed: 0.5 }, block: { chin: 0.5, power: 0.5 } };
/** The exercises that are a fight with a script (floor.js); the others go by the clock (drills.js). */
export const LIVE = ['dodge', 'feet', 'block'];
/** The ones played with a thumb on each half of the screen. */
export const HALVES = ['ball', 'rope'];
/** The buttons that are of any use in each of the others: the bag does not hit back. */
export const BUTTONS = { mitts: ['dodge'], dodge: ['dodge'], feet: ['guard', 'dodge'], block: ['guard', 'dodge'] };

/**
 * Three goals for each level: [what, how much]. The first is always the score, and opens the next level.
 * react and taken are ceilings, the others are to be reached.
 */
export const GOALS = {
  bag: [[['points', 7500], ['series', 19], ['heavy', 8]], [['points', 15000], ['series', 17], ['heavy', 10]], [['points', 24000], ['series', 14], ['heavy', 12]], [['points', 33000], ['series', 13], ['heavy', 14]], [['points', 48000], ['series', 14], ['heavy', 18]]],
  ball: [[['points', 2400], ['hits', 48], ['pace', 135]], [['points', 5000], ['hits', 62], ['pace', 160]], [['points', 7000], ['hits', 78], ['pace', 185]], [['points', 9000], ['hits', 95], ['pace', 210]], [['points', 14500], ['hits', 115], ['pace', 245]]],
  dodge: [[['points', 2400], ['perfect', 8], ['react', 620]], [['points', 3800], ['perfect', 10], ['react', 560]], [['points', 4600], ['perfect', 13], ['react', 510]], [['points', 5600], ['perfect', 15], ['react', 470]], [['points', 7000], ['perfect', 17], ['react', 430]]],
  rope: [[['points', 2000], ['streak', 20], ['breath', 60]], [['points', 4200], ['streak', 32], ['breath', 50]], [['points', 6000], ['doubles', 5], ['breath', 40]], [['points', 8500], ['doubles', 9], ['breath', 30]], [['points', 13000], ['doubles', 12], ['breath', 20]]],
  mitts: [[['points', 6000], ['series', 20], ['run', 9]], [['points', 10000], ['series', 17], ['run', 13]], [['points', 13500], ['series', 13], ['slips', 6]], [['points', 18000], ['series', 13], ['slips', 7]], [['points', 25000], ['series', 13], ['slips', 8]]],
  feet: [[['points', 10000], ['quick', 26], ['streak', 26]], [['points', 10000], ['quick', 20], ['strikes', 7]], [['points', 10000], ['quick', 20], ['taken', 3]], [['points', 11000], ['quick', 20], ['taken', 3]], [['points', 12000], ['quick', 20], ['taken', 2]]],
  block: [[['points', 4200], ['parries', 7], ['counters', 9]], [['points', 6500], ['parries', 11], ['counters', 10]], [['points', 8500], ['parries', 14], ['counters', 11]], [['points', 11000], ['parries', 18], ['counters', 12]], [['points', 16000], ['parries', 27], ['counters', 13]]],
};
const CEILING = ['react', 'taken'];
/** Euros for every star, the first time, by level; and what a level passed for the first time adds to a quality. */
export const PAY = [10, 15, 20, 30, 40], STEP = 0.1;

const STEPS = [6, 14, 26]; // how many in a row for ×2, ×3, ×4
/** Points, streak and everything that goals look at. q: 1 perfect, 0 missed, in between what is only good. */
export class Tally {
  constructor(kind, level = 0) { Object.assign(this, { kind, level, points: 0, streak: 0, best: 0, n: 0, sum: 0, perfects: 0, c: { series: 0, force: 0, heavy: 0, hits: 0, pace: 0, perfect: 0, doubles: 0, breath: 100, run: 0, slips: 0, quick: 0, strikes: 0, taken: 0, parries: 0, counters: 0 }, ms: [], over: false }); }
  get mult() { let k = 1; for (const s of STEPS) if (this.streak >= s) k++; return k; }
  /** How far the next multiplier is, 0..1. */
  get rise() { const i = this.mult - 1; return i >= STEPS.length ? 1 : (this.streak - (STEPS[i - 1] || 0)) / (STEPS[i] - (STEPS[i - 1] || 0)); }
  /** Average quality of the work, 0..100: it decides how much the body learns. */
  get score() { return this.n ? Math.round((this.sum / this.n) * 100) : 0; }
  /** One thing done, or not done. worth: points when it is perfect, before the multiplier. Returns the points it brought. */
  add(q, worth = 100) {
    this.n++; this.sum += q; if (q >= 1) this.perfects++;
    this.streak = q > 0.3 ? this.streak + 1 : 0; this.best = Math.max(this.best, this.streak); return this.pay(worth * q);
  }
  pay(worth) { const v = Math.round((worth * this.mult) / 5) * 5; this.points += v; return v; }
  /** Reaction times, in seconds. */
  time(s) { this.ms.push(s * 1000); }
  get react() { return this.ms.length ? Math.round(this.ms.reduce((a, b) => a + b, 0) / this.ms.length) : 0; }
  value(what) { return what === 'points' ? this.points : what === 'streak' ? this.best : what === 'react' ? this.react : Math.round(this.c[what]); }
  /** Is this goal reached? Ceilings, and the breath that is left, are decided at the end. */
  met([what, n]) {
    const v = this.value(what); if (what === 'breath') return this.over && v >= n && !this.dropped;
    if (CEILING.includes(what)) return this.over && this.n > 5 && v <= n && (what !== 'react' || this.ms.length > 3); return v >= n;
  }
  /** One bit for each goal reached. */
  get stars() { return GOALS[this.kind][this.level].reduce((m, g, i) => m | (this.met(g) ? 1 << i : 0), 0); }
  /** What the career wants to know. */
  get result() { return { kind: this.kind, level: this.level, points: this.points, score: this.score, stars: this.stars }; }
}
export const count = (mask) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
