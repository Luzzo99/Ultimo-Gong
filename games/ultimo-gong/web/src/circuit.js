// The full circuit: one station after the other, without a rest, with one score. No graphics here, so it can be tested alone.
// The stations are the real exercises, a few seconds of each: they share one tally, so that the streak goes on from one to the next.
import { Beat } from './beat.js';
import { Drill } from './drills.js';
import { Fast } from './fast.js';
import { Tally } from './games.js';

const MAKE = { bag: Drill, ball: Drill, rope: Drill, mitts: Drill, fast: Fast };
export const SETTLE = 0.45;  // the last blow lands, the bag swings away: seconds before the next station is in front of him
const ENTER = 2.9;           // before the first one: the name of the exercise, then what this station asks
const MARK = 400, SURE = 4;  // points for a clean station; things done before it can be called clean or not
/** What a point of each exercise is worth here, so that a perfect station brings about the same, whichever it is: a blow on the heavy bag pays three times a jump. */
export const SHARE = { bag: 0.6, ball: 1.1, rope: 1.8, mitts: 1, fast: 0.62 };

/**
 * One row for each level. stations: [exercise, which of its own rows it uses]; work: seconds of each; change: seconds from the end of one
 * to the first moment of the next; clean: average quality from which a station is a clean one.
 */
export const TOURS = [
  { work: 12, change: 2.4, clean: 0.75, stations: [['bag', 0], ['ball', 0], ['rope', 0]] },
  { work: 12, change: 2.3, clean: 0.75, stations: [['mitts', 1], ['rope', 1], ['bag', 1]] },
  { work: 12, change: 2.2, clean: 0.78, stations: [['bag', 2], ['ball', 2], ['mitts', 2], ['rope', 2]] },
  { work: 12, change: 2.1, clean: 0.78, stations: [['rope', 3], ['bag', 3], ['fast', 3], ['mitts', 3]] },
  { work: 12, change: 2.0, clean: 0.80, stations: [['bag', 4], ['ball', 4], ['mitts', 4], ['rope', 4], ['fast', 4]] },
];

/** The same tally as everywhere, where each station has its own weight. */
class Score extends Tally {
  constructor(kind, level) { super(kind, level); this.share = 1; }
  pay(worth) { return super.pay(worth * this.share); }
}

export class Circuit extends Beat {
  constructor(kind = 'circuit', o = {}) {
    const level = o.level || 0, L = TOURS[level], of = L.stations.length;
    super(kind, L, { wait: ENTER, ...o, y: new Score(kind, level), len: L.work * of + L.change * (of - 1) });
    this.marks = []; this.of = of; this.i = -1; this.tail = 0; this.station = null; this.open(-this.t); // marks: true for every clean station so far, false for the others
  }
  /** The next station, wait seconds before its first moment. */
  open(wait) {
    const [kind, row] = this.L.stations[++this.i], y = this.y; y.share = SHARE[kind]; this.n0 = y.n; this.sum0 = y.sum;
    this.station = new MAKE[kind](kind, { level: row, seed: Math.floor(this.r() * 1e9), south: this.south, part: true, y, len: this.L.work, wait });
  }
  /** How much of the whole circuit is behind him: every station is worth the same, however long its last series takes. */
  get p() { return (this.i + (this.station.over ? 1 : Math.min(1, this.station.p))) / this.of; }
  /** Seconds before the next station begins, 0 while he works. */
  get left() { const S = this.station; return this.tail > 0 ? (this.i + 1 < this.of ? this.tail + this.L.change - SETTLE : 0) : Math.max(0, -S.t); }
  /** Which station is being got ready for, or done. */
  get due() { return this.tail > 0 && this.i + 1 < this.of ? this.i + 1 : this.i; }
  /** Average quality of this station so far, 0 to 1. */
  get quality() { const n = this.y.n - this.n0; return n ? (this.y.sum - this.sum0) / n : 0; }
  /** Whether this station would be a clean one if it ended now. */
  get neat() { return this.y.n - this.n0 >= SURE && this.quality >= this.L.clean; }
  get next() { return this.station.next; }
  ahead(k) { return this.station.ahead(k); }

  /** What the station has said becomes what the circuit says. */
  take() { const S = this.station; if (S.out.length) this.out.push(...S.drain()); }
  drain() { this.take(); return super.drain(); }
  /** Between two ticks the station keeps moving too: it is the circuit that has the time. */
  advance(dt) { super.advance(dt); this.station.rem = this.rem; }
  /** Written on the tape of the circuit, obeyed by the station: between one and the next nobody listens, and it costs nothing. */
  command(c) { return this.station.command(c); }

  step(dt) {
    if (this.over) return; this.t += dt; const S = this.station;
    if (this.tail > 0) { S.t += dt; if ((this.tail -= dt) <= 1e-9) this.pass(); return; }
    const before = S.t; S.step(dt); this.take(); if (S.over) this.close(); else if (this.i && before < 0 && S.t >= 0) this.emit('go', { kind: S.kind });
  }
  /** The end of a station. Whoever has no breath left on the rope loses that station, not the circuit: he has the next one to get up from. */
  close() {
    const y = this.y, q = this.quality, clean = this.neat && !y.dropped; y.dropped = false; y.share = 1; this.marks.push(clean); this.tail = SETTLE; if (clean) y.c.stations++;
    this.emit('done', { kind: this.station.kind, i: this.i, of: this.of, q, clean, pts: clean ? y.pay(MARK) : 0 });
  }
  pass() { this.tail = 0; if (this.i + 1 >= this.of) return this.finish(); this.open(this.L.change - SETTLE); this.emit('station', { kind: this.station.kind, i: this.i, of: this.of }); }
}
