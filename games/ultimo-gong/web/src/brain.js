// How an opponent thinks: where he wants to stand, when he attacks, what he does about the punches he sees coming.
// He lives by the player's own rules: the same legs, the same reach, the same dodges, begun at the right moment or
// too late. What makes him different is his judgement: numbers and scripts in roster.js.
import { clamp, DT, PUNCH, REACH, smooth, TUNE } from './moves.js';
import { angleTo, shove, span } from './feet.js';

const CODE = { L: ['straight', 'L'], R: ['straight', 'R'], HL: ['hook', 'L'], HR: ['hook', 'R'], UL: ['upper', 'L'], UR: ['upper', 'R'], BL: ['body', 'L'], BR: ['body', 'R'] };
const other = (s) => (s === 'L' ? 'R' : 'L');
/** Legs and habits of somebody without any of his own. range: the distance he likes, from feet to feet; press: how much he walks
 *  you down; circ: how much he goes round; out: how often he leaves after an attack; moves: which dodges he knows, and how much he likes them. */
const PLAIN = { range: 1.58, press: 0.4, circ: 0.4, out: 0.15, moves: { slip: 1 } };
const WORKS = { straight: { slip: 1, duck: 0.7, sway: 0.8 }, hook: { duck: 1, weave: 1.2, slip: 0.6, sway: 0.5 }, upper: { slip: 1, sway: 1 } }; // what is any good against each punch
const edge = (b) => Math.max(Math.abs(b.x), Math.abs(b.z));

export class Brain {
  constructor(m) {
    this.m = m; this.F = { ...PLAIN, ...(m.spec.feet || {}) };
    this.habit = []; this.dips = 0; this.sigs = 0; this.beatT = 0; this.last = ''; this.hits = 0; this.tookT = -9; this.shaken = 0;
    this.side = 1; this.reset(1.2);
  }
  /** A new round, or a new start after a count. */
  reset(wait) { this.wait = wait; this.quiet(); this.cover = this.shift = 0; this.hits = 0; this.mood = 'hold'; this.moodT = 0; this.range = this.F.range; this.spin = 0; }
  quiet() { this.plan = []; this.sig = false; this.wall = 0; this.wallHit = false; this.reply = null; this.chase = 0; }

  // ---- defence ------------------------------------------------------------------------------
  /** Does the present guard stop this punch? */
  covers(a) {
    const f = this.m.f;
    if (this.wall > 0) return true;
    if (f.stun > 0 || f.open > 0 || f.act) return false;
    return f.guardOn && (a.type === 'body') === f.guardLow;
  }
  /** The player dodges: whoever always goes down will find uppercuts waiting for him. dips: from 0 to 1. */
  saw(k) { this.dips += ((k === 'duck' || k === 'weave' ? 1 : 0) - this.dips) * 0.28; }
  /** The player throws: he reads habits, repeated punches are answered more and more. */
  reacts(a) {
    const { m } = this, { p, f } = m, g = m.spec.guard, key = a.type + a.side;
    this.habit.push(key); if (this.habit.length > 8) this.habit.shift();
    if (f.stun > 0 || f.open > 0 || this.wall > 0 || (f.act && f.act.k !== 'hit')) return;
    if (m.clock - this.tookT > 1.2) this.hits = 0;
    const same = this.habit.filter((h) => h === key).length - 1;
    const chance = g.react + TUNE.react + same * g.adapt + Math.min(0.5, this.hits * 0.10) - (f.st < f.stMax * 0.2 ? 0.15 : 0);
    if (p.counter > 0 || m.rnd() > chance) return;
    if (f.act) f.act = null;
    const k = m.rnd() < g.slip / (g.slip + 0.35) ? this.choose(a) : null;
    // A dodge begins when the punch cannot change direction any more; now and then a moment late.
    if (k) { f.guardOn = false; const from = a.side === 'L' ? 1 : -1; this.reply = { a, k, dir: k === 'weave' ? from : k === 'slip' && a.type === 'hook' ? -from : m.rnd() < 0.5 ? 1 : -1, at: m.clock + Math.max(0.03, a.hit - a.commit) + 0.034 * m.rnd() ** 2 }; return; }
    f.guardOn = true; f.guardLow = a.type === 'body'; f.guardT = 0; this.cover = m.clock + a.hit + 0.35;
  }
  /** Which of the dodges he knows suits this punch. */
  choose(a) {
    const { m } = this, W = WORKS[a.type], M = this.F.moves; if (!W) return null;
    const list = Object.keys(W).filter((k) => M[k] && (k !== 'sway' || m.gap > a.best - 0.06)).map((k) => [k, W[k] * M[k]]); if (!list.length) return null;
    let r = m.rnd() * list.reduce((s, x) => s + x[1], 0); for (const [k, w] of list) if ((r -= w) <= 0) return k; return list[0][0];
  }
  /** The gloves stopped it: he may answer from behind them. */
  blocked(a) { const { m } = this, g = m.spec.guard; if (m.rnd() < g.counter * 1.3 && !this.plan.length && m.f.st > 25) { this.plan = this.parse(m.rnd() < 0.5 ? other(a.side) : 'HL', 0.86); this.wait = 0.05; } }
  /** The punch went by: he may answer from the side he went to. */
  dodged(a, by) { const { m } = this, g = m.spec.guard, s = by.dir > 0 ? 'R' : 'L'; if (m.rnd() < g.counter && !this.plan.length && m.f.st > 25) { this.plan = this.parse(by.k === 'duck' ? 'B' + s : by.k === 'weave' ? 'H' + s : s, 0.86); this.wait = 0.03; } }
  /** A blow landed. Returns true if he goes on with what he was doing. */
  took(b, a, { dmg, tag, winding, special, tough }) {
    const { m } = this, f = m.f, S = m.spec;
    if (m.clock - this.tookT > 1.3) this.hits = 0;
    this.hits++; this.tookT = m.clock; this.reply = null;
    if (winding) { this.shaken += dmg * (tag === 'counter' && a.type !== 'straight' ? 1.35 : 1); if (this.shaken < (S.poise || 10) * (f.act.opt.heavy ? 1.5 : 1)) tough = true; } else this.shaken = 0;
    if (special) tough = false;
    if (f.armor > 0 || this.wall > 0) tough = true;
    // Too many clean shots in a row: he covers up, shoves you off and answers.
    if (!special && f.stun <= 0 && this.hits >= (S.nerve || 5) && f.hp > 0) {
      this.hits = 0; f.armor = 1.1; tough = true; if (!winding) { f.act = null; this.wait = 0.16; this.plan = []; }
      a.end += 0.22; b.chain.length = 0; b.streak = 0; const s = span(f, b); shove(b, s.x * 2.0, s.z * 2.0); m.emit('shove', { who: 'f' });
    }
    return tough;
  }
  /** What he was doing is over. */
  stopped() { this.plan = []; this.sig = false; this.chase = 0; this.wait = Math.max(this.wait, 0.24 + this.m.rnd() * 0.30); }

  // ---- attack -------------------------------------------------------------------------------
  /** Turns a script into timed actions. */
  parse(script, k = 1, extra = {}) {
    const S = this.m.spec, out = [];
    let first = true;
    for (let tok of script.split(' ')) {
      if (tok[0] === 'w') { out.push({ wait: +tok.slice(1) / 1000 }); continue; }
      if (tok[0] === 'W') { out.push({ wall: +tok.slice(1) / 1000 }); continue; }
      const feint = tok[0] === '~', heavy = tok.endsWith('*');
      tok = tok.replace(/[~*]/g, '');
      const [type, side] = CODE[tok], lead = side === this.m.f.lead;
      let tell = ((extra.tell || S.tell) / 1000) * PUNCH[type].tell * (lead ? 0.92 : 1.05) * k * this.m.tellK;
      if (!first) tell *= extra.flow || 0.72; // follow-ups come quicker, but are announced by the first
      if (heavy) tell *= 1.12;
      out.push({ type, side, feint, first, tell: Math.max(0.27, tell), heavy, pierce: heavy && extra.pierce, dmg: extra.dmg && (heavy ? extra.dmg : 0.5 + extra.dmg * 0.5), open: heavy && extra.open ? extra.open / 1000 : 0 });
      first = false;
    }
    return out;
  }
  /** From how far a punch announced for `tell` seconds can still get there: he walks in with it. */
  from(q) { const b = this.m.f; return (REACH[q.type].best[q.side === b.lead ? 0 : 1] + Math.min(0.62, 1.2 * q.tell) * 0.85) * b.size; }

  step() {
    const { m } = this, { p, f } = m, S = m.spec;
    if (this.reply && m.clock >= this.reply.at) { const r = this.reply; this.reply = null; if (!r.a.done && p.act === r.a && !f.act && f.stun <= 0) m.dodge(f, r.k, r.dir); }
    if (this.wall > 0) {
      this.wall -= DT; f.go.r = f.go.f = 0;
      if (this.wallHit) { this.wallHit = false; this.wall = 0; this.wait = 0; f.guardOn = false; if (this.plan[0]) this.plan[0].tell *= 0.62; m.emit('wallbreak', {}); } else if (this.wall <= 0) { this.wall = 0; f.guardOn = false; this.wait = 0.05; }
      return;
    }
    this.legs();
    if (f.stun > 0) { f.guardOn = false; this.plan = []; return; }
    if (f.act) return;
    this.beatT += DT; this.wait -= DT;
    if (this.wait > 0) return this.cover < m.clock && this.shift < m.clock ? this.hands() : undefined;
    if (this.plan.length) return this.act();
    if (p.act && p.act.k === 'special') return;
    if (f.grit >= 100 && m.rnd() < 0.6) return this.signature();
    if (f.st < f.stMax * 0.14) { this.wait = 0.8; f.guardOn = true; f.guardLow = false; this.go('out', 0.8); return; }
    this.plan = this.parse(this.pick(), f.hp < f.max * 0.3 ? 0.92 : 1); this.wait = 0; this.chase = 0;
  }
  /** Between attacks: hands up, low, or open for a moment. */
  hands() {
    const { m } = this, f = m.f, g = m.spec.guard, r = m.rnd(), tired = f.st < f.stMax * 0.25 ? 0.6 : 1, hi = Math.min(0.85, g.hi + TUNE.guard);
    f.guardOn = r < (hi + g.lo) * tired; f.guardLow = r > hi * tired; this.shift = m.clock + 0.45 + m.rnd() * 0.8;
  }
  /** The next thing of the plan. */
  act() {
    const { m } = this, f = m.f, S = m.spec, q = this.plan[0];
    if (q.wait) { this.plan.shift(); this.wait = q.wait; f.guardOn = false; return; }
    if (q.wall) { this.plan.shift(); this.wall = q.wall; this.wallHit = false; f.guardOn = true; f.guardLow = false; return m.emit('wall', { t: q.wall }); }
    // Nobody swings at the air: first he has to be there, and to face you.
    if (m.gap > this.from(q) || angleTo(f, m.p) > 0.55) {
      this.chase += DT; if (this.chase < 1.8 || this.sig) return;
      this.plan = []; this.chase = 0; this.wait = 0.25; return;
    }
    if (this.chase > 0 && S.beat && this.beatT % S.beat > DT * 1.5) return; // he starts on the beat even after a walk
    this.chase = 0; this.plan.shift();
    m.throwPunch(f, q.type, q.side, { tell: q.tell, feint: q.feint, heavy: q.heavy, pierce: q.pierce, dmg: q.dmg || 1, open: q.open, rec: q.feint ? 0.25 : this.plan.length ? 0.30 : 1.25 });
    if (this.plan.length) this.wait = 0; else { this.pause(); this.sig = false; if (m.rnd() < this.F.out) this.go('out', 0.7 + m.rnd() * 0.6); }
  }
  signature() {
    const { m } = this, f = m.f, S = m.spec; f.grit = 0; this.sig = true; this.sigs++;
    let script = S.sig.script;
    if (script === 'MIRROR') {
      const h = this.habit.slice(-3).map((x) => { const q = x.match(/(straight|hook|upper|body)(L|R)/), s = other(q[2]); return { straight: '', hook: 'H', upper: 'U', body: 'B' }[q[1]] + s; });
      while (h.length < 3) h.unshift(h.length % 2 ? 'L' : 'R');
      script = 'w350 ' + h.join(' ') + '*';
    }
    this.plan = this.parse(script, 1, S.sig); this.wait = 0.55; this.chase = 0; f.guardOn = false;
    m.emit('signature', { name: S.sig.name, tip: S.sig.tip, dowse: !!S.sig.dowse, flash: !!S.sig.flash, wall: !!S.sig.wall });
  }
  /** One of his attacks. He looks at where your gloves are, and goes for the other place. */
  pick() {
    const { m } = this, p = m.p, S = m.spec, held = p.guardOn && p.guardT > 0.5, w = ([w, s]) => w * (s === this.last ? 0.4 : 1) * (!held ? 1 : /B/.test(s) === !p.guardLow ? 1.5 : 0.8) * (/U/.test(s) ? 1 + 2.4 * smooth((this.dips - 0.45) / 0.4) : 1);
    let r = m.rnd() * S.seqs.reduce((t, q) => t + w(q), 0), out = S.seqs[0][1];
    for (const q of S.seqs) { r -= w(q); if (r <= 0) { out = q[1]; break; } }
    return (this.last = out);
  }
  pause() {
    const S = this.m.spec, f = this.m.f, tired = 1 + (1 - f.st / f.stMax) * 0.5;
    this.wait = ((S.gap[0] + this.m.rnd() * (S.gap[1] - S.gap[0])) / 1000) * tired * TUNE.gap;
    if (S.beat) this.wait = Math.ceil((this.beatT + this.wait) / S.beat) * S.beat - this.beatT;
  }

  // ---- legs ---------------------------------------------------------------------------------
  go(mood, t) { this.mood = mood; this.moodT = t; this.spin = 0; this.range = mood === 'out' ? Math.max(1.86, this.F.range + 0.22) : this.F.range; }
  /** What the legs do next: stay, go round, leave, close the way out. */
  mind() {
    const { m } = this, { p, f } = m, F = this.F, r = m.rnd, s = span(f, p), in2 = (b) => (b.x * -s.z + b.z * s.x > 0 ? -1 : 1); // the way round that leads back to the middle
    this.range = F.range + (r() - 0.5) * 0.14 - (p.stun > 0 || p.tired > 0.6 ? 0.10 * F.press : 0); this.spin = 0; this.mood = 'hold'; this.moodT = 0.3 + r() * 0.7;
    const back = edge(f); // the nearer the ropes, the sooner he wants to be somewhere else: with a turn, if he knows how
    if (r() < smooth((back - 1.15) / 0.9)) {
      this.side = in2(f); this.mood = 'leave'; this.moodT = 0.40 + r() * 0.45; this.spin = 1; this.range = F.range - 0.05;
      if (F.moves.pivot && back > 2 && m.gap < 1.7 && !f.act && !this.plan.length && f.st > 30 && r() < 0.35) m.dodge(f, 'pivot', this.side);
      return;
    }
    if (edge(p) > 1.9 && r() < F.press) { this.mood = 'cut'; this.range = F.range - 0.06; this.moodT = 0.4; return; } // the player is on the ropes: he keeps him there
    if (f.hp < f.max * 0.22 && r() < 0.35 * (1 - F.press)) return this.go('out', 0.6 + r() * 0.5);
    if (r() < 0.25 + F.circ * 0.6) { if (r() < 0.35) this.side = -this.side; this.mood = 'round'; this.moodT = 0.35 + r() * 0.75; this.spin = 0.45 + 0.55 * F.circ * (0.6 + 0.4 * r()); }
  }
  legs() {
    const { m } = this, { p, f } = m, g = f.go, k = (p.size + f.size) / 2, q = this.plan[0], goes = q && q.type && q.first && !f.act;
    g.r = g.f = 0; if (f.stun > 0 || (p.act && p.act.k === 'special')) return;
    if ((this.moodT -= DT) <= 0) this.mind();
    const want = goes && this.wait <= 0.1 ? Math.min(this.range * k, this.from(q) - 0.10) : this.range * k, e = m.gap - want;
    g.f = Math.abs(e) < 0.05 ? 0 : clamp(e * 4, -1, 1); if (this.mood === 'out' && g.f > 0) g.f = 0; // he lets you come
    if (g.f < 0) g.f *= (this.mood === 'out' ? 1 : 1 - 0.65 * this.F.press) * (1 - smooth((edge(f) - 1.1) / 0.8)); // but he does not back into the ropes
    g.r = this.side * this.spin; if (this.mood === 'cut') { const s = span(f, p), v = p.vx * -s.z + p.vz * s.x; g.r = clamp(v * 1.6, -1, 1); }
    if (this.chase > 0.05 && q && q.type) { g.f = m.gap > this.from(q) ? 1 : 0; g.r *= 0.4; }
  }
}
