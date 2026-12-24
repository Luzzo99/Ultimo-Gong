// The eleven exercises on paper: levels, what each one asks, how points are counted and what they pay. No timing in here (drills.js,
// fast.js, run.js, circuit.js, floor.js, sparring.js) and no graphics: the same numbers serve the game, the pages, the tests and the server.

/** In the order of the gym wall. dodge is the reflex trainer: the name it had in the first careers. */
export const KINDS = ['bag', 'fast', 'ball', 'spar', 'run', 'dodge', 'circuit', 'rope', 'mitts', 'feet', 'block'];
export const LEVELS = 5;
/** What each exercise makes stronger of the four old qualities, and in what share: all of it, or half where the rest of the work goes into the
 *  finer stats (DRILL_SKILLS in stats.js). */
export const TRAINS = {
  bag: { power: 1 }, fast: { speed: 1 }, ball: { speed: 1 }, spar: { chin: 0.5 }, run: { wind: 1 }, circuit: { power: 0.25, speed: 0.25, wind: 0.25, chin: 0.25 }, dodge: { chin: 1 }, rope: { wind: 1 }, mitts: { speed: 0.5, power: 0.5 }, feet: { wind: 0.5, speed: 0.5 }, block: { chin: 0.5, power: 0.5 },
};
/** The exercises that use the rules of the ring: three are a fight with a script (floor.js), sparring is a round with a mate (sparring.js). The others go by the clock. */
export const LIVE = ['dodge', 'feet', 'block', 'spar'];
/** The ones played with a thumb on each half of the screen. */
export const HALVES = ['fast', 'ball', 'rope', 'run'];
/** The buttons that are of any use in each of the others: the bag does not hit back. */
export const BUTTONS = { mitts: ['dodge'], dodge: ['dodge'], feet: ['guard', 'dodge'], block: ['guard', 'dodge'], spar: ['guard', 'dodge'] };

/**
 * Three goals for each level: [what, how much]. The first is always the score, and opens the next level.
 * react and taken are ceilings, the others are to be reached.
 */
export const GOALS = {
  bag: [[['points', 7500], ['series', 19], ['heavy', 8]], [['points', 15000], ['series', 17], ['heavy', 10]], [['points', 24000], ['series', 14], ['heavy', 12]], [['points', 33000], ['series', 13], ['heavy', 14]], [['points', 48000], ['series', 14], ['heavy', 18]]],

  fast: [[['points', 3500], ['hits', 54], ['stops', 5]], [['points', 7000], ['hits', 66], ['stops', 6]], [['points', 10000], ['hits', 78], ['stops', 7]], [['points', 15000], ['hits', 98], ['stops', 8]], [['points', 24000], ['hits', 116], ['stops', 9]]],

  ball: [[['points', 2400], ['hits', 48], ['pace', 135]], [['points', 5000], ['hits', 62], ['pace', 160]], [['points', 7000], ['hits', 78], ['pace', 185]], [['points', 9000], ['hits', 95], ['pace', 210]], [['points', 14500], ['hits', 115], ['pace', 245]]],

  spar: [[['points', 2500], ['counters', 5], ['taken', 5]], [['points', 5000], ['counters', 9], ['taken', 5]], [['points', 8500], ['counters', 13], ['taken', 5]], [['points', 12000], ['counters', 17], ['taken', 5]], [['points', 16000], ['counters', 23], ['taken', 5]]],

  run: [[['points', 9000], ['metres', 100], ['breath', 60]], [['points', 14500], ['metres', 136], ['breath', 55]], [['points', 18000], ['metres', 151], ['breath', 50]], [['points', 21000], ['metres', 178], ['breath', 42]], [['points', 27000], ['metres', 214], ['breath', 32]]],

  circuit: [[['points', 3600], ['stations', 2], ['streak', 15]], [['points', 8000], ['stations', 3], ['streak', 20]], [['points', 14000], ['stations', 3], ['streak', 26]], [['points', 17500], ['stations', 4], ['streak', 42]], [['points', 30000], ['stations', 5], ['streak', 50]]],

  dodge: [[['points', 2400], ['perfect', 8], ['react', 620]], [['points', 3800], ['perfect', 10], ['react', 560]], [['points', 4600], ['perfect', 13], ['react', 510]], [['points', 5600], ['perfect', 15], ['react', 470]], [['points', 7000], ['perfect', 17], ['react', 430]]],
  rope: [[['points', 2000], ['streak', 20], ['breath', 60]], [['points', 4200], ['streak', 32], ['breath', 50]], [['points', 6000], ['doubles', 5], ['breath', 40]], [['points', 8500], ['doubles', 9], ['breath', 30]], [['points', 13000], ['doubles', 12], ['breath', 20]]],
  mitts: [[['points', 6000], ['series', 20], ['run', 9]], [['points', 10000], ['series', 17], ['run', 13]], [['points', 13500], ['series', 13], ['slips', 6]], [['points', 18000], ['series', 13], ['slips', 7]], [['points', 25000], ['series', 13], ['slips', 8]]],
  feet: [[['points', 10000], ['quick', 26], ['streak', 26]], [['points', 10000], ['quick', 20], ['strikes', 7]], [['points', 10000], ['quick', 20], ['taken', 3]], [['points', 11000], ['quick', 20], ['taken', 3]], [['points', 12000], ['quick', 20], ['taken', 2]]],
  block: [[['points', 4200], ['parries', 7], ['counters', 9]], [['points', 6500], ['parries', 11], ['counters', 10]], [['points', 8500], ['parries', 14], ['counters', 11]], [['points', 11000], ['parries', 18], ['counters', 12]], [['points', 16000], ['parries', 27], ['counters', 13]]],
};
const CEILING = ['react', 'taken'];
/** Euros for every star, the first time, by level; and what a level passed for the first time adds to a quality. */
export const PAY = [8, 12, 16, 24, 32], STEP = 0.1;

const STEPS = [6, 14, 26]; // how many in a row for ×2, ×3, ×4
/** A ceiling is a merit only for whoever has worked: this much of the points of the first goal. Whoever stands still takes no blows, and whoever hammers is quick now and then. */
const EARNED = { taken: 1 / 4, react: 1 / 2 };
/** Points, streak and everything that goals look at. q: 1 perfect, 0 missed, in between what is only good. */
export class Tally {
  constructor(kind, level = 0) { Object.assign(this, { kind, level, points: 0, streak: 0, best: 0, n: 0, sum: 0, perfects: 0, c: { series: 0, force: 0, heavy: 0, hits: 0, pace: 0, perfect: 0, doubles: 0, breath: 100, run: 0, slips: 0, quick: 0, strikes: 0, taken: 0, parries: 0, counters: 0, stops: 0, metres: 0, stations: 0 }, ms: [], over: false }); }
  get mult() { let k = 1; for (const s of STEPS) if (this.streak >= s) k++; return k; }
  /** How far the next multiplier is, 0..1. */
  get rise() { const i = this.mult - 1; return i >= STEPS.length ? 1 : (this.streak - (STEPS[i - 1] || 0)) / (STEPS[i] - (STEPS[i - 1] || 0)); }
  /** Average quality of the work, 0..100: it decides how much the body learns. */
  get score() { return this.n ? Math.round((this.sum / this.n) * 100) : 0; }
  /** One thing done, or not done. worth: points when it is perfect, before the multiplier. run: false leaves the streak as it is. Returns the points it brought. */
  add(q, worth = 100, run = true) {
    this.n++; this.sum += q; if (q >= 1) this.perfects++;
    if (run) this.streak = q > 0.3 ? this.streak + 1 : 0; this.best = Math.max(this.best, this.streak); return this.pay(worth * q);
  }
  pay(worth) { const v = Math.round((worth * this.mult) / 5) * 5; this.points += v; return v; }
  /** Reaction times, in seconds. */
  time(s) { this.ms.push(s * 1000); }
  get react() { return this.ms.length ? Math.round(this.ms.reduce((a, b) => a + b, 0) / this.ms.length) : 0; }
  value(what) { return what === 'points' ? this.points : what === 'streak' ? this.best : what === 'react' ? this.react : Math.round(this.c[what]); }
  /** Is this goal reached? Ceilings, and the breath that is left, are decided at the end. */
  met([what, n]) {
    const v = this.value(what); if (what === 'breath') return this.over && v >= n && !this.dropped;
    if (CEILING.includes(what)) return this.over && this.n > 5 && v <= n && (what !== 'react' || this.ms.length > 3) && this.points >= GOALS[this.kind][this.level][0][1] * EARNED[what]; return v >= n;
  }
  /** One bit for each goal reached. */
  get stars() { return GOALS[this.kind][this.level].reduce((m, g, i) => m | (this.met(g) ? 1 << i : 0), 0); }
  /** What the career wants to know. */
  get result() { return { kind: this.kind, level: this.level, points: this.points, score: this.score, stars: this.stars }; }
}
export const count = (mask) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
