// The exercises that are a fight with a script: reflexes, footwork, defence. The rules, the legs and the punches are those of the
// ring (sim.js), so what works here works there. Ada does what the exercise wants. No graphics: a test can play them.
import { DT, rng } from './sim.js';
import { Floor } from './spar.js';
import { Tally } from './games.js';
import { clamp } from './moves.js';
import { ROPES, span } from './feet.js';
import { record } from './tape.js';

const mix = (a, b, k) => a + (b - a) * clamp(k), other = (s) => (s === 'L' ? 'R' : 'L');
/**
 * One row for each level. len: seconds of work; pairs go from the beginning to the end of the exercise; commit: how long before the
 * blow the glove has left and cannot follow any more.
 * dodge: wait, before something happens; tell, how long a blow is on its way; light: seconds to answer a lit mitt, and to be quick;
 * mix: how often a blow, a light, a feint; hook: hooks among the blows.
 * feet: slack, how much more time than it takes; far, metres between a mark and the next; walks, how fast she comes after him; jab: how
 * often she throws one at whoever stays in front of her; hit: marks with a blow to throw.
 * block: of, blows in a series; tell, the first and those after it; open: seconds to answer; kinds of blow; feint.
 */
export const LF = {
  dodge: [
    { len: 38, wait: [1.05, 0.80], tell: [1.00, 0.86], commit: 0.36, light: [1.30, 0.62], mix: [0.62, 0.38, 0], hook: 0.25 },
    { len: 40, wait: [0.95, 0.68], tell: [0.90, 0.76], commit: 0.34, light: [1.10, 0.55], mix: [0.58, 0.32, 0.10], hook: 0.35 },
    { len: 42, wait: [0.85, 0.58], tell: [0.80, 0.66], commit: 0.32, light: [0.95, 0.49], mix: [0.52, 0.30, 0.18], hook: 0.45 },
    { len: 44, wait: [0.75, 0.48], tell: [0.70, 0.57], commit: 0.30, light: [0.82, 0.44], mix: [0.50, 0.28, 0.22], hook: 0.50 },
    { len: 46, wait: [0.65, 0.40], tell: [0.62, 0.50], commit: 0.28, light: [0.72, 0.40], mix: [0.50, 0.26, 0.24], hook: 0.50 },
  ],
  feet: [
    { len: 38, slack: [1.95, 1.55], far: [0.55, 0.95], walks: 0, jab: 0, hit: 0 },
    { len: 40, slack: [1.70, 1.42], far: [0.60, 1.10], walks: 0, jab: 0, hit: 0.35 },
    { len: 42, slack: [1.60, 1.34], far: [0.65, 1.20], walks: 0.45, jab: 5.5, hit: 0.30 },
    { len: 44, slack: [1.50, 1.26], far: [0.70, 1.30], walks: 0.60, jab: 4.5, hit: 0.30 },
    { len: 46, slack: [1.42, 1.18], far: [0.75, 1.40], walks: 0.75, jab: 3.6, hit: 0.30 },
  ],
  block: [
    { len: 40, of: [1, 1], tell: [1.05, 0.90], commit: 0.36, wait: 0.75, open: 1.50, kinds: ['straight', 'straight', 'body'], feint: 0 },
    { len: 42, of: [1, 2], tell: [0.95, 0.74], commit: 0.34, wait: 0.65, open: 1.30, kinds: ['straight', 'body', 'hook'], feint: 0 },
    { len: 44, of: [2, 2], tell: [0.86, 0.64], commit: 0.32, wait: 0.58, open: 1.15, kinds: ['straight', 'body', 'hook'], feint: 0.12 },
    { len: 46, of: [2, 3], tell: [0.76, 0.56], commit: 0.30, wait: 0.50, open: 1.00, kinds: ['straight', 'body', 'hook', 'upper'], feint: 0.18 },
    { len: 48, of: [3, 3], tell: [0.68, 0.48], commit: 0.28, wait: 0.42, open: 0.90, kinds: ['straight', 'body', 'hook', 'upper'], feint: 0.22 },
  ],
};
const HAMMER = 0.30; // seconds: a guard raised again so soon is hammering, and what it stops is not a parry
const STALL = 1.5; // seconds: so long Ada waits for whoever is punching the air or is out of her reach, and then his turn is gone
const ASLEEP = 5; // seconds: longer than any series. A guard kept up for so long with nothing else done is not defending: what lands on it is hardly worth anything
const REACH = 0.27; // metres: whoever is this near to a mark is on it

export class Work extends Floor {
  constructor(kind, { level = 0, seed = 1, south = false, player, size }) {
    super({ player, south, size, seed, far: kind === 'feet' ? 1.9 : 1.44 }); Object.assign(this, { kind, level, south, L: LF[kind][level], y: new Tally(kind, level), t: -1.7, over: false, now: null, wait: 0.5, since: 9, jabT: 0, seq: 0, last: '', way: 1, up: 9, calm: 9, idle: 0, on: false });
    this.len = this.L.len; this.r = rng(seed ^ 0x51ab); this.ada.walks = kind !== 'feet'; this.s = {}; // no lesson step
    this.tape = record(this.m); // what the thumbs ask, for whoever has to check the result (replay.js)
  }
  get p() { return clamp(Math.max(0, this.t) / this.len); }
  get score() { return this.y.score; }
  get streak() { return this.y.streak; }
  pick(l) { return l[Math.floor(this.r() * l.length)]; }
  get wish() { const N = this.now; return N && (N.k === 'light' || N.k === 'strike' || N.k === 'open') ? N.side : ''; }
  /** Feet still where the eyes and the hands do the work. */
  obeys(c) { return !this.over && !(c.k === 'move' && this.kind !== 'feet'); }

  /** Something has been done, or missed. */
  mark1(q, tag, worth = 100, o = {}) { const pts = this.y.add(q, worth); this.emit('judge', { q, tag, streak: this.y.streak, pts, ...o }); return pts; }
  /** What was going on is over. */
  rest(s) { this.now = null; this.mark = null; this.wait = s; this.since = 0; }
  lead() {
    if (this.over) return; const { m } = this, up = m.p.guardT; if (up < this.up) this.calm = this.up; this.up = up; this.idle = m.p.act || m.p.guardOn !== this.on ? 0 : this.idle + DT; this.on = m.p.guardOn; this.t += DT; this.since += DT; if (this.t < 0) return; const N = this.now; if (N) N.t += DT;
    if (this.t >= this.len && (!N || N.k !== 'blow') && !(m.f.act && !m.f.act.done)) { this.over = this.y.over = true; this.mark = null; this.now = null; return this.emit('end', { ...this.y.result, why: '' }); }
    this[this.kind](N);
  }
  throws(type, side, tell, o = {}) { this.m.throwPunch(this.m.f, type, side, { tell, commit: Math.min(this.L.commit || 0.34, tell * 0.62), ...o }); }
  /** Ada waits for him to be ready, but not for ever: whoever goes on punching the air or keeps away has missed his turn. */
  stall() { if (this.wait < -STALL) { this.mark1(0, 'late'); this.rest(0); } }
  get asleep() { return this.idle > ASLEEP; }
  get free() { const a = this.m.f.act; return !a; }

  // ---- reflexes: an orange glove is to be dodged, a green mitt to be hit, and what does not light up is a feint -----------------------
  dodge(N) {
    const L = this.L, { m } = this, tell = mix(...L.tell, this.p);
    if (N) {
      if (N.k === 'light' && N.t > L.light[0]) { this.mark1(0, 'late'); return this.rest(0.5); }
      if (N.k === 'feint' && N.t > N.tell + 0.12) { if (this.y.streak > 0) this.mark1(1, 'calm', 60); this.rest(0.3); } // keeping still is worth something only to whoever is working
      return;
    }
    if ((this.wait -= DT) > 0) return; if (!this.free || m.p.act || m.gap > 1.72) return this.stall();
    const n = this.seq++, x = this.r(), k = n < 2 ? 'blow' : n < 4 ? 'light' : x < L.mix[0] ? 'blow' : x < L.mix[0] + L.mix[1] ? 'light' : 'feint', side = n < 2 ? 'RL'[n] : this.r() < 0.5 ? 'L' : 'R', type = n > 1 && this.r() < L.hook ? 'hook' : 'straight';
    if (k === 'blow') this.throws(type, side, tell); if (k === 'feint') this.throws(type, side, tell * 0.72, { feint: true, rec: 0.4 });
    this.now = { k, side, type, t: 0, tell: k === 'feint' ? tell * 0.72 : tell }; if (k === 'light') this.emit('light', { side });
  }
  // ---- footwork: marks on the floor all around Ada, near and far, each with its time --------------------------------------------------
  feet(N) {
    const L = this.L, { m } = this, { p, f } = m, far = m.gap, W = L.walks * (0.7 + 0.3 * this.p); f.go.r = 0; f.go.f = W && far > 1.5 && !f.act ? W : 0;
    this.jabT = far < 1.72 && !f.act ? this.jabT + DT : Math.max(0, this.jabT - DT * 0.5);
    if (L.jab && this.jabT > 0.55 && (this.jabW = (this.jabW ?? L.jab) - DT) <= 0 && !(N && N.k === 'strike')) { this.jabW = L.jab * (0.7 + 0.6 * this.r()); this.throws('straight', this.r() < 0.5 ? 'L' : 'R', mix(1.0, 0.72, this.level / 4)); }
    if (!N) { if ((this.wait -= DT) <= 0) this.place(); return; }
    if (N.k === 'strike') { if (N.t > 1.5) { this.mark1(0, 'late'); this.rest(0.15); } return; }
    if (Math.hypot(p.x - this.mark.x, p.z - this.mark.z) < REACH) {
      const left = 1 - N.t / N.time, q = left > 0.40 ? 1 : 0.62; if (q === 1) this.y.c.quick++; this.mark1(q, q === 1 ? 'quick' : 'good', 90 + 90 * clamp(left * 1.4)); this.emit('reached', { x: this.mark.x, z: this.mark.z });
      if (N.hit) { this.mark = null; this.now = { k: 'strike', side: N.hit, t: 0 }; return this.emit('light', { side: N.hit }); } return this.rest(0.12);
    }
    if (N.t > N.time) { this.mark1(0, 'late'); this.rest(0.25); }
  }
  place() {
    const L = this.L, { p, f } = this.m, k = ROPES - 0.4, near = this.seq > 1 && this.r() < L.hit; let best = null; if (this.r() < 0.3) this.way = -this.way;
    for (let i = 0; i < 14; i++) { // somewhere on a circle around her, in or out, not under his feet and not behind her back
      const s = span(f, p), a = s.yaw + (i < 9 ? this.way : -this.way) * mix(0.25, 1.05, this.r()), d = near ? 1.18 : 1.25 + 1.0 * this.r(), x = clamp(f.x + Math.sin(a) * d, -k, k), z = clamp(f.z + Math.cos(a) * d, -k, k), w = Math.hypot(x - p.x, z - p.z), want = mix(...L.far, this.r());
      if (Math.hypot(x - f.x, z - f.z) < 1.1 || w < 0.45) continue; const e = Math.abs(w - want); if (!best || e < best.e) best = { x, z, w, e };
    }
    if (!best) { const q = this.spot(0.7 * this.way, 0); best = { ...q, w: Math.hypot(q.x - p.x, q.z - p.z) }; }
    const time = 0.45 + (best.w / 1.05) * mix(...L.slack, this.p); this.seq++; this.mark = { x: best.x, z: best.z, hot: near }; this.now = { k: 'mark', t: 0, time, hit: near ? (this.r() < 0.5 ? 'L' : 'R') : '' }; this.emit('place', { hot: near });
  }
  // ---- defence: stop the series, better at the last moment, and answer on the mitt that opens -----------------------------------------
  block(N) {
    const L = this.L, { m } = this;
    if (N && N.k === 'open') { if (N.t > L.open) { this.mark1(0, 'slow'); this.rest(L.wait); } return; }
    if (N && N.k === 'blow') return; if (!this.free) return;
    if (!this.plan || !this.plan.length) {
      if ((this.wait -= DT) > 0) return; if (m.p.act || m.gap > 1.72) return this.stall();
      const of = L.of[0] + Math.floor(this.r() * (L.of[1] - L.of[0] + 1)), first = this.seq < 3 ? ['straight', 'body', 'straight'][this.seq] : ''; this.seq++; let sd = this.r() < 0.5 ? 'L' : 'R'; this.plan = [...Array(of)].map((_, i) => { sd = other(sd); return { type: (i === 0 && first) || this.pick(L.kinds), side: sd, first: i === 0 }; });
      if (this.seq > 4 && this.r() < L.feint) this.plan.unshift({ type: 'straight', side: sd, feint: true, first: true });
    }
    const q = this.plan.shift(), tell = L.tell[q.first ? 0 : 1] * (1 - 0.08 * this.p); if (q.feint) { this.throws(q.type, q.side, tell * 0.6, { feint: true, rec: 0.3 }); return; }
    this.throws(q.type, q.side, tell, { rec: this.plan.length ? 0.30 : 0.8 }); this.now = { k: 'blow', type: q.type, side: q.side, t: 0, tell, last: !this.plan.length };
  }
  /** After the last blow of a series one mitt opens: the one that suits the loaded hand. */
  opens() { const { p } = this.m, side = p.counter > 0 && p.loaded.length === 1 ? p.loaded : this.r() < 0.5 ? 'L' : 'R'; this.now = { k: 'open', side, t: 0 }; this.emit('light', { side }); }

  /** What the rules have just said, seen from the exercise. */
  judge(e) {
    if (this.over || this.t < 0) return; const N = this.now, me = e.who === 'p', K = this.kind, y = this.y, L = this.L;
    if (K === 'feet') {
      if (e.ev === 'hit' && me) { y.c.taken++; y.streak = 0; this.emit('judge', { q: 0, tag: 'hit', streak: 0, pts: 0 }); }
      if ((e.ev === 'slip' && me) || (e.ev === 'whiff' && !me)) { const pts = y.pay(60); this.emit('dodged', { pts }); }
      if ((e.ev === 'hit' || e.ev === 'block') && !me && N && N.k === 'strike') { const ok = e.side === N.side; if (ok) y.c.strikes++; this.mark1(ok ? 1 : 0, ok ? 'strike' : 'wrong', 140); this.rest(0.1); }
      return;
    }
    if (K === 'dodge') {
      if (e.ev === 'dodge' && me) { if (N && N.k === 'feint') { this.mark1(0, 'bait'); return this.rest(0.5); } if (N && N.k === 'light') { this.mark1(0, 'wrong'); return this.rest(0.5); } if (!N && this.since > 0.45) { y.streak = 0; this.emit('empty', {}); } return; }
      if (e.ev === 'punch' && me) {
        if (N && N.k === 'light') { if (e.side !== N.side) { this.mark1(0, 'wrong'); return this.rest(0.5); } const q = N.t <= L.light[1] ? 1 : 0.62; y.time(N.t); this.mark1(q, q === 1 ? 'quick' : 'good', 110, { ms: Math.round(N.t * 1000) }); return this.rest(mix(...L.wait, this.p) * (0.6 + 0.8 * this.r())); }
        if (N && N.k === 'feint') { this.mark1(0, 'bait'); return this.rest(0.5); } return;
      }
      if (!N || N.k !== 'blow') return; let q = -1, tag = '';
      if (e.ev === 'slip' && me) { q = e.perfect ? 1 : 0.7; tag = e.perfect ? 'perfect' : 'good'; if (e.perfect) y.c.perfect++; } else if ((e.ev === 'block' || e.ev === 'parry') && me) { q = this.asleep ? 0 : 0.3; tag = 'hands'; } else if (e.ev === 'hit' && me) { q = 0; tag = 'hit'; } else if (e.ev === 'whiff' && !me) { q = 0.3; tag = 'far'; }
      if (q >= 0) { this.mark1(q, tag, 120); this.rest(mix(...L.wait, this.p) * (0.6 + 0.8 * this.r())); } return;
    }
    // Defence.
    if (N && N.k === 'open') { if ((e.ev === 'hit' || e.ev === 'block') && !me) { const ok = e.side === N.side; if (ok) y.c.counters++; this.mark1(ok ? 1 : 0.4, ok ? 'counter' : 'wrong', e.tag === 'counter' ? 220 : 150); this.rest(L.wait); } return; }
    if (!N || N.k !== 'blow') return; let q = -1, tag = '', worth = 100;
    if (e.ev === 'parry' && me && this.calm < HAMMER) { q = 0.62; tag = 'good'; worth = 90; } else if (e.ev === 'parry' && me) { q = 1; tag = 'parry'; worth = 160; y.c.parries++; } else if (e.ev === 'slip' && me) { q = e.perfect ? 1 : 0.7; tag = e.perfect ? 'perfect' : 'good'; worth = 110; } else if (e.ev === 'block' && me) { const right = (e.type === 'body') === !!e.low; q = right ? 0.62 : 0.3; tag = right ? 'good' : 'low'; worth = 90; if (this.asleep) { q = 0.1; if (right) tag = 'slow'; } } else if (e.ev === 'hit' && me) { q = e.guarded ? 0.2 : 0; tag = e.guarded ? (N.type === 'body' ? 'low' : 'high') : 'hit'; } else if (e.ev === 'whiff' && !me) { q = 0.3; tag = 'far'; }
    if (q < 0) return; this.mark1(q, tag, worth); if (!N.last) { this.now = null; return; } if (q > 0.3 || tag === 'slow') this.opens(); else this.rest(L.wait);
  }
}
