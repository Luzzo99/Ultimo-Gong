// The four exercises as pure timing logic: no graphics here, so they can be tested alone.
// A note is something to do at a given moment; every command is judged against the next one.
import { COMBOS, rng } from './sim.js';
import { DODGE } from './moves.js';

export const LEN = 28;                 // seconds of work
export const LAND = 0.17;              // from the tap to the glove touching
const WINDOW = { bag: [0.10, 0.21], mitts: [0.12, 0.24], rope: [0.085, 0.165] };
const other = (s) => (s === 'L' ? 'R' : 'L');
const mix = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));

export class Drill {
  constructor(kind, { seed = 1, south = false } = {}) {
    Object.assign(this, { kind, south, t: -1.7, notes: [], sum: 0, n: 0, streak: 0, best: 0, perfect: 0, over: false, side: 'L', seq: 0, slip: null, guard: -1 });
    this.r = rng(seed);
    this.out = [];
    this.last = 0.4; // when the newest note is due
    this.fill();
  }
  emit(ev, o) { this.out.push({ ...o, ev }); }
  drain() { const e = this.out; this.out = []; return e; }
  get p() { return Math.max(0, this.t) / LEN; }
  get score() { return this.n ? Math.round((this.sum / this.n) * 100) : 0; }
  /** First note still to be judged. */
  get next() { return this.notes.find((x) => !x.done) || null; }

  /** Adds notes until the near future is covered. */
  fill() {
    const K = this.kind;
    if (K === 'bag') { if (!this.next && this.last < LEN) this.add({ at: this.last + (this.n ? mix(1.22, 0.74, this.p) * (this.missed ? 1.3 : 1) : 0.6), side: this.side }), (this.side = other(this.side)); }
    if (K === 'rope') while (this.last < Math.min(LEN, this.t + 1.6)) { this.add({ at: this.last + mix(0.62, 0.37, this.last / LEN), side: this.side }); this.side = other(this.side); }
    if (K === 'mitts' && this.last < LEN - 1 && this.last < this.t + 1.0) {
      const easy = [['straight L'], ['straight L', 'straight R'], ['straight L', 'straight R', 'hook L']], pool = COMBOS.map((c) => c.seq);
      const s = this.seq < 3 ? easy[this.seq] : pool[Math.floor(this.r() * pool.length)], combo = COMBOS.find((c) => c.seq === s || c.seq.join() === s.join());
      const gap = mix(0.66, 0.42, this.p), lead = mix(1.05, 0.72, this.p);
      let at = this.last + lead;
      s.forEach((x, j) => { const [type, sd] = x.split(' '); this.add({ at, type, side: this.south ? other(sd) : sd, seq: this.seq, j, of: s.length, name: combo ? combo.name : '' }); at += gap + (type === 'upper' ? 0.05 : 0); });
      this.emit('call', { name: combo ? combo.name : '', seq: this.seq });
      this.seq++;
    }
    if (K === 'dodge' && !this.next && this.last < LEN) {
      const hard = this.p, tell = mix(1.0, 0.54, hard), q = this.r(), type = this.seq < 3 ? 'straight' : q < 0.45 ? 'straight' : q < 0.75 ? 'hook' : 'body';
      this.add({ at: Math.max(this.last, this.t) + mix(0.75, 0.40, hard) + tell, tell, type, side: this.seq < 2 ? 'RL'[this.seq] : this.r() < 0.5 ? 'L' : 'R' });
      this.seq++;
    }
  }
  add(n) { this.notes.push(n); this.last = n.at; this.emit('note', { note: n }); }

  judge(n, q, tag) {
    n.done = true; n.q = q; this.n++; this.sum += q; this.missed = q === 0;
    if (q >= 1) this.perfect++;
    this.streak = q > 0 ? this.streak + 1 : 0;
    this.best = Math.max(this.best, this.streak);
    this.emit('judge', { note: n, q, tag, streak: this.streak });
    if (this.kind === 'rope' && !q) { // untangle the rope; what no longer fits in the exercise is dropped
      for (const x of this.notes) if (!x.done) x.at += 0.75;
      this.last += 0.75;
      this.notes = this.notes.filter((x) => x.done || x.at < LEN + 0.4);
    }
    if (this.notes.length > 24) this.notes.splice(0, 8);
  }

  /** Same commands as in a fight. Returns true when it was meant for a note. */
  command(c) {
    if (this.over || this.t < -0.2) return false;
    if (this.kind === 'dodge') {
      if (c.k === 'dodge') { if (this.slip && this.t - this.slip.t < DODGE.side.again) return false; this.slip = { t: this.t, dir: c.dir }; } // one step at a time, as in the ring
      if (c.k === 'guard') this.guard = c.on ? this.t : -1;
      return true;
    }
    if (c.k !== 'punch') return false;
    const n = this.next; if (!n) return false;
    const [good, ok] = WINDOW[this.kind], d = this.t - n.at;
    if (d < -ok - 0.12) return false; // far too early: just a punch in the air
    const right = n.side === c.side && (this.kind !== 'mitts' || n.type === c.type);
    if (!right) this.judge(n, 0, 'wrong');
    else if (Math.abs(d) <= good) this.judge(n, 1, 'perfect');
    else if (Math.abs(d) <= ok) this.judge(n, 0.62, 'good');
    else this.judge(n, 0.2, d < 0 ? 'early' : 'late');
    return true;
  }

  step(dt) {
    if (this.over) return;
    this.t += dt;
    const n = this.next;
    if (n) {
      if (this.kind === 'dodge') { if (this.t >= n.at) this.contact(n); } else if (this.t > n.at + WINDOW[this.kind][1]) this.judge(n, 0, 'miss');
    }
    if (this.t >= LEN && !this.next) { this.over = true; this.emit('end', { score: this.score, best: this.best }); return; }
    this.fill();
  }

  /** Same rules as the fight, see DODGE in moves.js: 1 for a dodge at the last moment, 0.7 for one in time, 0 if the punch arrives. */
  dodged(n) {
    const s = this.slip, d = s ? n.at - s.t : 9; if (d < (n.type === 'body' ? 0.12 : 0.07) || d > 0.36 || (n.type === 'hook' && s.dir === (n.side === 'L' ? 1 : -1))) return 0;
    return d <= DODGE.side.perfect ? 1 : 0.7;
  }
  contact(n) {
    const q = this.dodged(n); if (q) return this.judge(n, q, q === 1 ? 'perfect' : 'good');
    if (this.guard >= 0) return this.judge(n, n.type === 'body' || this.t - this.guard < 0.15 ? 1 : 0.55, n.type === 'body' || this.t - this.guard < 0.15 ? 'perfect' : 'good');
    this.judge(n, 0, 'miss');
  }

  /** Where the heavy bag is: 0 = at arm's length, + away from the boxer (metres). */
  bag(t = this.t) {
    const i = this.notes.findIndex((x) => !x.done), n = this.notes[i], b = this.notes[i - 1];
    if (!n) return 0;
    if (!b) return 0.30 * Math.sin((n.at + LAND - t) * 2.4) * Math.min(1, Math.max(0, n.at + LAND - t));
    const a = b.at + LAND, u = Math.min(1, Math.max(0, (t - a) / (n.at + LAND - a)));
    if (b.q > 0) return (0.24 + 0.26 * b.q) * Math.sin(Math.PI * u);
    return u < 0.32 ? -0.15 * Math.sin((Math.PI * u) / 0.32) : 0.26 * Math.sin((Math.PI * (u - 0.32)) / 0.68);
  }
  /** Turn of the rope, whole number = under the feet. */
  turn(t = this.t) {
    const N = this.notes, i = N.findIndex((x) => x.at + 0.05 > t); if (i < 0) return 0;
    const b = N[i - 1], a = b ? b.at + 0.05 : N[i].at + 0.05 - 0.62;
    if (b && b.done && !b.q) { const s = N[i].at + 0.05 - 0.62; if (t < s) return 0.93; return (t - s) / 0.62; }
    return Math.max(0, (t - a) / (N[i].at + 0.05 - a));
  }
}
