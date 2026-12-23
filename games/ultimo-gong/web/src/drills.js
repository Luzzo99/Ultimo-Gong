// The exercises that go by the clock, as pure timing: heavy bag, speed bag, rope, mitts. No graphics here, so they can be tested alone.
// A note is something to do at a given moment; every command is judged against the next one.
import { COMBOS, rng } from './sim.js';
import { DODGE } from './moves.js';
import { Tally } from './games.js';

export const LAND = 0.17, FLICK = 0.05; // from the tap to the glove touching, at the end of the arm and on the small bag
const other = (s) => (s === 'L' ? 'R' : 'L');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * clamp(k);

// s straight, h hook, u uppercut, b body; written for whoever has the left hand in front.
const NAME = { s: 'straight', h: 'hook', u: 'upper', b: 'body' };
const seq = (t) => t.split(' ').map((x) => ({ type: NAME[x[0]], side: x[1] })), known = COMBOS.map((c) => ({ name: c.name, key: c.seq.join() }));
const nameOf = (s) => (known.find((c) => c.key === s.map((x) => `${x.type} ${x.side}`).join()) || { name: '' }).name;
const R = { unodue: 'sL sR', gancio: 'sL sR hL', bassoalto: 'bL hR', trivella: 'bL bR uL', montagna: 'uR hL sR', campana: 'hL hR uL uR' };

/**
 * One row for each level. len: seconds of work. good, ok: how far from the beat a touch may be. The others from the beginning to the
 * end of the exercise: beat, between two blows of a series; rest, between two series.
 * bag: the leather comes back by itself, and that is the moment. ball: gap between two blows, slow and fast: the player earns the speed.
 * heavy: from how many kilos a blow is a heavy one. rope: turn, seconds; steps: what Ada asks for (alt one foot after the other, both, twice); cost and trip, the breath that a jump and a mistake take away. mitts: slip, how often she throws one
 * herself; show, seconds between the mitt that opens and the blow.
 */
export const LV = {
  bag: [
    { len: 38, good: 0.105, ok: 0.22, beat: [0.66, 0.60], rest: [1.50, 1.30], heavy: 250, pool: ['sL', 'sR', R.unodue] },
    { len: 40, good: 0.100, ok: 0.21, beat: [0.62, 0.54], rest: [1.45, 1.20], heavy: 280, pool: [R.unodue, 'sL hR', 'bL sR', R.bassoalto, 'sL sL'] },
    { len: 42, good: 0.095, ok: 0.20, beat: [0.57, 0.50], rest: [1.40, 1.10], heavy: 300, pool: [R.gancio, R.trivella, R.bassoalto, R.montagna, 'sL bR hL'] },
    { len: 44, good: 0.090, ok: 0.18, beat: [0.53, 0.46], rest: [1.35, 1.05], heavy: 320, pool: [R.gancio, R.trivella, R.montagna, R.campana, 'sL sR hL bR', 'bL hL sR'] },
    { len: 46, good: 0.085, ok: 0.17, beat: [0.49, 0.42], rest: [1.30, 0.95], heavy: 340, pool: [R.montagna, R.campana, 'sL sR hL bR', 'sL sR bL uR hL', 'bR hL sR uL', 'hL hR bL uR'] },
  ],
  ball: [
    { len: 30, good: 0.095, ok: 0.19, gap: [0.62, 0.42], runs: [1] },
    { len: 32, good: 0.085, ok: 0.17, gap: [0.54, 0.36], runs: [2] },
    { len: 34, good: 0.080, ok: 0.15, gap: [0.48, 0.31], runs: [1, 2] },
    { len: 36, good: 0.072, ok: 0.135, gap: [0.42, 0.27], runs: [2, 3, 1] },
    { len: 38, good: 0.065, ok: 0.115, gap: [0.37, 0.235], runs: [1, 2, 3, 4] },
  ],
  rope: [
    { len: 36, good: 0.090, ok: 0.17, turn: [0.66, 0.54], steps: ['alt'], cost: 0.9, trip: 4 },
    { len: 40, good: 0.085, ok: 0.16, turn: [0.60, 0.47], steps: ['alt', 'both'], cost: 1.0, trip: 4.5 },
    { len: 44, good: 0.080, ok: 0.15, turn: [0.56, 0.43], steps: ['alt', 'both', 'twice'], cost: 1.0, trip: 4.8 },
    { len: 48, good: 0.075, ok: 0.14, turn: [0.52, 0.39], steps: ['alt', 'twice', 'both', 'twice'], cost: 1.0, trip: 5 },
    { len: 54, good: 0.070, ok: 0.13, turn: [0.48, 0.35], steps: ['twice', 'alt', 'twice', 'both'], cost: 1.0, trip: 5.2 },
  ],
  mitts: [
    { len: 38, good: 0.125, ok: 0.25, beat: [0.72, 0.62], rest: [1.15, 1.00], pool: ['sL', 'sR', R.unodue, 'sL sL sR'], slip: 0, show: 0.9 },
    { len: 40, good: 0.115, ok: 0.23, beat: [0.64, 0.55], rest: [1.05, 0.90], pool: [R.unodue, R.gancio, R.bassoalto, 'hL sR', 'uR hL'], slip: 0, show: 0.8 },
    { len: 42, good: 0.105, ok: 0.21, beat: [0.58, 0.49], rest: [1.00, 0.82], pool: Object.values(R), slip: 0.45, show: 0.7 },
    { len: 44, good: 0.095, ok: 0.19, beat: [0.53, 0.44], rest: [0.95, 0.75], pool: [R.gancio, R.trivella, R.montagna, R.campana, 'sL sR hL bR', 'uL sR hL'], slip: 0.55, show: 0.55 },
    { len: 46, good: 0.088, ok: 0.17, beat: [0.48, 0.40], rest: [0.90, 0.70], pool: [R.montagna, R.campana, 'sL sR hL bR', 'sL sR bL uR hL', 'bR hL sR uL'], slip: 0.60, show: 0.42 },
  ],
};
/** Kilos of a blow on the heavy bag, front and back hand, thrown on the beat. */
const FORCE = { straight: [170, 250], body: [210, 280], hook: [270, 310], upper: [280, 330] };

export class Drill {
  constructor(kind, { level = 0, seed = 1, south = false } = {}) {
    Object.assign(this, { kind, level, south, L: LV[kind][level], y: new Tally(kind, level), t: -1.7, notes: [], over: false, side: south ? 'R' : 'L', seq: 0, slip: null, breath: 100, run: 0 });
    this.len = this.L.len; this.r = rng(seed); this.out = []; this.last = 0.4; // when the newest note is due
    this.gap = this.L.gap ? this.L.gap[0] : 0; this.step1 = -1; this.fill();
  }
  emit(ev, o) { this.out.push({ ...o, ev }); }
  drain() { const e = this.out; this.out = []; return e; }
  get p() { return Math.max(0, this.t) / this.len; }
  get score() { return this.y.score; }
  get streak() { return this.y.streak; }
  /** First note still to be judged. */
  get next() { return this.notes.find((x) => !x.done) || null; }
  /** Hits a minute on the small bag. */
  get pace() { return this.gap ? 60 / this.gap : 0; }
  pick(list) { return list[Math.floor(this.r() * list.length)]; }

  /** Adds notes until the near future is covered. */
  fill() {
    const K = this.kind, L = this.L, end = this.len;
    if ((K === 'bag' || K === 'mitts') && !this.notes.some((x) => !x.done && x.seq === this.seq - 1 && x.j < x.of - 1) && this.last < Math.min(end - 0.8, this.t + 1.0)) this.series();
    if (K === 'ball') while (this.last < Math.min(end, this.t + 1.3) && this.notes.filter((x) => !x.done).length < 5) {
      if (!this.left) { this.left = L.runs[this.seq % L.runs.length]; if (this.seq++) this.side = other(this.side); }
      this.left--; this.add({ at: this.last + this.gap, side: this.side, type: 'straight' });
    }
    if (K === 'rope') while (this.last < Math.min(end, this.t + 1.6)) {
      const i = Math.floor(this.last / 7.5), S = L.steps[i % L.steps.length], u = mix(...L.turn, this.last / end); if (i !== this.step1) { this.step1 = i; this.emit('call', { step: S }); }
      const twice = S === 'twice' && this.seq % 4 === 3, side = twice ? 'B' : S === 'both' ? 'A' : this.side; // B: both thumbs together, the rope passes twice; A: either
      this.add({ at: this.last + u, per: u, side, type: 'straight', twice }); if (twice) this.last += u * 0.45; this.side = other(this.side); this.seq++;
    }
  }
  /** Bag and mitts: a handful of blows with a name. */
  series() {
    const L = this.L, first = this.seq < 2, s = seq(first ? L.pool[this.seq % L.pool.length] : this.pick(L.pool)), beat = mix(...L.beat, this.p), name = nameOf(s), slip = L.slip && !first && (this.owed = (this.owed || 0.5) + L.slip) >= 1;
    let at = Math.max(this.last, this.t) + mix(...L.rest, this.p) * (this.seq ? 1 : 0.7); const id = this.seq++, of = s.length + (slip ? 1 : 0); if (slip) { at += 0.15; this.owed--; }
    if (slip) { // she throws first: a step to the side, and then the answer
      const type = this.r() < 0.6 ? 'straight' : 'hook', side = this.r() < 0.5 ? 'L' : 'R', tell = mix(0.82, 0.60, (this.level - 2) / 2); this.add({ at, side, type, act: 'slip', tell, seq: id, j: 0, of }); at += beat * 0.95;
    }
    s.forEach((x, j) => { this.add({ at, type: x.type, side: this.south ? other(x.side) : x.side, seq: id, j: j + (slip ? 1 : 0), of, name }); at += beat + (x.type === 'upper' ? 0.04 : 0); });
    this.emit('call', { name, seq: id });
  }
  add(n) { this.notes.push(n); this.last = n.at; this.emit('note', { note: n }); }

  judge(n, q, tag) {
    const K = this.kind, y = this.y; n.done = true; n.q = q; let worth = 100, kg = 0;
    if (K === 'bag') { // timing makes the weight, and a series that has been clean so far adds to it
      const clean = this.notes.filter((x) => x.seq === n.seq && x.j < n.j).every((x) => x.q > 0.3), rear = (n.side === 'L') === this.south; worth = FORCE[n.type][rear ? 1 : 0] * (clean ? 1 + 0.14 * n.j : 0.85);
      kg = q > 0.3 ? Math.round(worth * (q >= 1 ? 1 : 0.55 + 0.35 * q)) : 0; y.c.force = Math.max(y.c.force, kg); if (kg >= this.L.heavy) y.c.heavy++;
    }
    if (K === 'ball') worth = 40 + this.pace * 0.25; if (K === 'rope') worth = n.twice ? 220 : 55; if (n.act === 'slip') worth = 150;
    const pts = y.add(q, worth); this.run = q >= 1 ? this.run + 1 : 0; y.c.run = Math.max(y.c.run, this.run);
    if (K === 'ball') { if (q > 0.3) y.c.hits++; const [slow, fast] = this.L.gap; this.gap = q > 0.3 ? Math.max(fast, this.gap * (q >= 1 ? 0.982 : 0.992)) : Math.min(slow, this.gap * 1.22); if (q > 0.3) y.c.pace = Math.max(y.c.pace, this.pace); }
    if (n.act === 'slip' && q > 0.3) y.c.slips++; if (n.twice && q > 0.5) y.c.doubles++;
    this.emit('judge', { note: n, q, tag, streak: y.streak, pts, kg });
    if (n.of && n.j === n.of - 1 && n.of > 0) { const all = this.notes.filter((x) => x.seq === n.seq); if (all.every((x) => x.q > 0.3)) { y.c.series++; const bonus = n.of > 1 ? y.pay(n.of * (K === 'bag' ? 90 : 60)) : 0; this.emit('series', { of: n.of, pts: bonus, name: n.name }); } }
    if (K === 'rope') {
      this.breath = clamp(this.breath - this.L.cost + (q >= 1 ? this.L.cost * 0.75 : q > 0.3 ? 0.25 : -this.L.trip) - (n.twice ? 1.2 : 0), 0, 100); y.c.breath = this.breath;
      if (!q) { for (const x of this.notes) if (!x.done) x.at += 0.75; this.last += 0.75; this.notes = this.notes.filter((x) => x.done || x.at < this.len + 0.4); } // untangle the rope; what no longer fits in the exercise is dropped
      if (this.breath <= 0) { y.dropped = true; this.finish('breath'); }
    }
    if (this.notes.length > 30) this.notes.splice(0, 8);
  }

  /** Same commands as in a fight. ago: seconds since the thumb came down, for a touch that counts when it leaves. Returns true when it was meant for a note. */
  command(c) {
    if (this.over || this.t < -0.2) return false; let n = this.next; if (!n) return false;
    if (c.k === 'dodge') { if (n.act !== 'slip' || (this.slip && this.t - this.slip.t < DODGE.side.again)) return false; this.slip = { t: this.t, dir: c.dir }; return true; } // one step at a time, as in the ring
    if (c.k !== 'punch' || n.act === 'slip') return false;
    const { good, ok } = this.L, hi = this.t - n.at, lo = hi - (c.ago || 0), d = lo <= 0 && hi >= 0 ? 0 : Math.abs(lo) < Math.abs(hi) ? lo : hi, off = Math.abs(d), late = d > 0;
    if (d < -ok - Math.min(0.12, this.gap ? this.gap * 0.18 : 0.12)) return false; // far too early: just a punch in the air
    if (n.side === 'B') { // both together: the second thumb decides
      if (!n.half) { n.half = c.side; n.halfT = this.t; n.halfD = d; return true; } if (n.half === c.side) return false;
      const w = Math.max(off, Math.abs(n.halfD)); this.judge(n, this.t - n.halfT > 0.16 ? 0.4 : w <= good ? 1 : w <= ok ? 0.62 : 0.2, w <= good ? 'perfect' : w <= ok ? 'good' : late ? 'late' : 'early'); return true;
    }
    if ((n.side !== 'A' && n.side !== c.side) || (n.of && n.type !== c.type)) this.judge(n, 0, 'wrong');
    else if (off <= good) this.judge(n, 1, 'perfect');
    else if (off <= ok) this.judge(n, 0.62, 'good');
    else this.judge(n, 0.2, late ? 'late' : 'early');
    return true;
  }

  step(dt) {
    if (this.over) return; this.t += dt; const n = this.next;
    if (n) { if (n.act === 'slip') { if (this.t >= n.at) this.contact(n); } else if (this.t > n.at + this.L.ok) this.judge(n, n.half ? 0.4 : 0, n.half ? 'half' : 'miss'); }
    if (this.over) return; if (this.t >= this.len && !this.next) return this.finish(); this.fill();
  }
  finish(why = '') { this.over = this.y.over = true; this.emit('end', { ...this.y.result, why }); }

  /** Same rules as the fight, see DODGE in moves.js: 1 for a dodge at the last moment, 0.7 for one in time, 0 if the punch arrives. */
  dodged(n) {
    const s = this.slip, d = s ? n.at - s.t : 9; if (d < 0.07 || d > 0.36 || (n.type === 'hook' && s.dir === (n.side === 'L' ? 1 : -1))) return 0;
    return d <= DODGE.side.perfect ? 1 : 0.7;
  }
  contact(n) { const q = this.dodged(n); this.judge(n, q, q === 1 ? 'perfect' : q ? 'good' : 'hit'); }

  /** What comes next, for the strip on the screen: the series in progress, or the next few. */
  ahead(k = 5) {
    const n = this.next; if (!n) return []; if (n.of) return this.notes.filter((x) => x.seq === n.seq);
    return this.notes.filter((x) => !x.done).slice(0, k);
  }
  /** Where the heavy bag is: 0 = at arm's length, + away from the boxer (metres). */
  bag(t = this.t) {
    const i = this.notes.findIndex((x) => !x.done), n = this.notes[i], b = this.notes[i - 1]; if (!n) return b ? 0.3 * Math.sin((t - b.at) * 2.6) * Math.exp(-(t - b.at) * 0.8) : 0;
    if (!b) return 0.30 * Math.sin((n.at + LAND - t) * 2.4) * clamp(n.at + LAND - t);
    const a = b.at + LAND, w = n.at + LAND - a, u = clamp((t - a) / w), far = Math.min(1, w / 1.1);
    if (b.q > 0) return (0.24 + 0.26 * b.q) * far * Math.sin(Math.PI * u);
    return (u < 0.32 ? -0.15 * Math.sin((Math.PI * u) / 0.32) : 0.26 * Math.sin((Math.PI * (u - 0.32)) / 0.68)) * far;
  }
  /** Swing of the small bag, -1..1: it knocks the board three times between two blows. knock: how many so far. */
  ball(t = this.t) {
    const i = this.notes.findIndex((x) => !x.done), n = this.notes[i], b = this.notes[i - 1]; if (!b) return { x: 0, knock: 0 };
    const a = b.at + FLICK, w = (n ? n.at + FLICK : a + 0.6) - a, u = (t - a) / w; if (u < 0) return { x: 0, knock: 0 };
    if (!(b.q > 0.3)) return { x: 0.30 * Math.sin(u * 9) * Math.exp(-u * 1.8), knock: 0 };
    const f = 1.5 * Math.min(u, n ? 1 : 3), v = f - Math.floor(f), x = v < 0.25 ? v * 4 : v < 0.75 ? 2 - v * 4 : v * 4 - 4; return { x: x * (n ? 1 : Math.exp(-u)), knock: Math.floor(f * 2 + 0.5) };
  }
  /** Turn of the rope, whole number = under the feet. */
  turn(t = this.t) {
    const N = this.notes, i = N.findIndex((x) => x.at + 0.05 > t); if (i < 0) return 0;
    const b = N[i - 1], e = N[i].at + 0.05, per = N[i].per, a = b ? b.at + 0.05 : e - per;
    if (b && b.done && !b.q) return t < e - per ? 0.93 : (t - e + per) / per;
    if (b && b.twice) { const q = 0.17; if (t < a + q) return (t - a) / q; return clamp((t - a - q) / (e - a - q)); } // it passes again while he is still in the air
    return clamp((t - a) / (e - a));
  }
}
