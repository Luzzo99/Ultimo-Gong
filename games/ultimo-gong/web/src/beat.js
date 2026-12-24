// What every exercise that goes by the clock has in common: time in ticks of the fight's own length, points, what happened, and the
// tape of what the thumbs did. The same seed and the same tape give the same result on any machine: that is how a server can check one
// (see replay() in exercise.js). No graphics here.
import { DT, rng } from './sim.js';
import { Tally } from './games.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const READY = 1.7; // seconds between the name of the exercise and its first moment

export class Beat {
  /** L: the row of numbers of this level. part: it is a piece of something longer (a circuit), which has given it y, its own points, len, how many
   *  seconds, and wait, how long before it starts: at the end it says nothing, and the points stay open. */
  constructor(kind, L, { level = 0, seed = 1, south = false, part = false, y = null, len = 0, wait = READY } = {}) {
    Object.assign(this, { kind, level, part, south, L, y: y || new Tally(kind, level), len: len || L.len, t: -wait, rem: 0, ticks: 0, tape: [], out: [], notes: [], over: false, breath: 100 });
    this.r = rng(seed);
  }
  emit(ev, o) { this.out.push({ ...o, ev }); }
  drain() { const e = this.out; this.out = []; return e; }
  get p() { return Math.max(0, this.t) / this.len; }
  get score() { return this.y.score; }
  get streak() { return this.y.streak; }
  pick(list) { return list[Math.floor(this.r() * list.length)]; }
  /** First note still to be judged, and those that come next, for the strip on the screen. */
  get next() { return this.notes.find((x) => !x.done) || null; }
  ahead(k = 5) { return this.notes.filter((x) => !x.done).slice(0, k); }

  /** Real time goes by: whole ticks, and what is left over waits for the next frame. */
  advance(dt) { this.rem += dt; while (this.rem >= DT - 1e-9 && !this.over) { this.rem -= DT; this.ticks++; this.step(DT); } }
  /** The moment to draw: between two ticks things keep moving. */
  get shown() { return this.t + clamp(this.rem, 0, DT); }
  /** A command from whoever plays: written on the tape, then obeyed. */
  tell(c) {
    const ago = Math.round(clamp(c.ago || 0, 0, 2) * 1000) / 1000;
    if (c.k === 'punch') this.tape.push([this.ticks, 'p', c.type, c.side, ago]); else if (c.k === 'dodge') this.tape.push([this.ticks, 'd', c.dir]); else return false;
    return this.command(c.k === 'punch' ? { ...c, ago } : c);
  }
  command() { return false; }
  step() {}
  finish(why = '') {
    this.over = true; if (this.part) return; const y = this.y; if (why && this.t < this.len) y.n = Math.round((y.n * this.len) / Math.max(1, this.t)); // whoever stops half way has done half of the work
    y.over = true; this.emit('end', { ...y.result, why });
  }
}
