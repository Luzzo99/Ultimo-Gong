// How an opponent thinks: where he wants to stand, when he attacks, what he does about the punches he sees coming.
// He lives by the player's own rules: the same legs, the same reach, the same dodges, begun at the right moment or
// too late. What makes him different is his judgement: numbers and scripts in roster.js, and his head in traits.js:
// how he begins, what he does when he is hurt or ahead, and what he learns of whoever is in front of him.
import { clamp, DT, PUNCH, REACH, smooth, TUNE } from './moves.js';
import { angleTo, shove, span } from './feet.js';

const CODE = { L: ['straight', 'L'], R: ['straight', 'R'], HL: ['hook', 'L'], HR: ['hook', 'R'], UL: ['upper', 'L'], UR: ['upper', 'R'], BL: ['body', 'L'], BR: ['body', 'R'] };
const other = (s) => (s === 'L' ? 'R' : 'L');
/** Legs and habits of somebody without any of his own. range: the distance he likes, from feet to feet; press: how much he walks
 *  you down; circ: how much he goes round; out: how often he leaves after an attack; moves: which dodges he knows, and how much he likes them. */
const PLAIN = { range: 1.58, press: 0.4, circ: 0.4, out: 0.15, moves: { slip: 1 } };
const WORKS = { straight: { slip: 1, side: 0.8, sway: 0.8 }, hook: { side: 1, slip: 0.8, sway: 0.5 }, upper: { slip: 1, side: 0.8, sway: 1 } }; // what is any good against each punch
const edge = (b) => Math.max(Math.abs(b.x), Math.abs(b.z));
/** What he keeps in mind of the last things seen, how many of them make a habit, and when a habit is not one any more. `side`: which way a
 *  dodge went; `guard`: what his punches found (gloves high, gloves low, nothing); `series`: how many punches at a time; `step`: whether you
 *  were walking in when you threw. STUDY: whoever begins by watching needs one thing less to be sure. */
const EYE = { side: { keep: 6, from: 4, sure: 0.8, lost: 0.5 }, guard: { keep: 8, from: 5, sure: 0.5, lost: 0.25 }, series: { keep: 6, from: 5, sure: 0.8, lost: 0.34 }, step: { keep: 8, from: 5, sure: 0.6, lost: 0.38 } };
const HURT = 0.35, WELL = 0.45, STUDY = 20, RUSH = 12, SERIES = 0.75, SURE = 5; // shares of his health; seconds of watching and of hurry; the longest pause inside a series; seconds an idea lasts at least
/** How a state of mind changes him. gap: the pauses between attacks; press, out, circ, range: added to his legs; react, hi: to his guard; counter: times;
 *  probe: of every attack only the first punch, to see what the other does about it. */
const MOOD = {
  study: { gap: 1.5, range: 0.10, hi: 0.15, probe: true }, rush: { gap: 0.45, press: 0.5 }, coast: { gap: 1.35, out: 0.3, range: 0.08 }, press: { gap: 0.8, press: 0.3 }, gamble: { gap: 0.6, press: 0.6, react: -0.10 },
  rage: { gap: 0.55, press: 0.6, react: -0.12, out: -1 }, shell: { gap: 1.5, hi: 0.25, react: 0.12, counter: 1.5 }, flee: { gap: 1.2, out: 1, range: 0.32, circ: 0.4 }, cold: {},
};
const CALM = { gap: 1, press: 0, out: 0, circ: 0, range: 0, react: 0, hi: 0, counter: 1, probe: false };

export class Brain {
  constructor(m) {
    this.m = m; this.F = { ...PLAIN, ...(m.spec.feet || {}) }; this.L = this.F; this.k = CALM; this.M = m.spec.mind || null;
    this.habit = []; this.sigs = 0; this.beatT = 0; this.last = ''; this.hits = 0; this.tookT = -9; this.shaken = 0;
    // His head. eye: the last things seen of the player; read: what he has understood from them; state: his state of mind, for whoever watches;
    // burst: the punches of the series the player is throwing; told: how often each thing he does on purpose has happened
    this.eye = { side: [], guard: [], series: [], step: [] }; this.read = {}; this.readT = {}; this.state = ''; this.sore = false; this.tT = 0; this.burst = 0; this.burstT = -9; this.walkT = -9; this.stopT = 0; this.killT = 0; this.told = {};
    this.side = 1; this.reset(1.2);
  }
  /** A new round, or a new start after a count. */
  reset(wait) { this.wait = wait; this.quiet(); this.cover = this.shift = 0; this.hits = 0; this.mood = 'hold'; this.moodT = 0; this.range = this.F.range; this.spin = 0; this.tT = 0; }
  quiet() { this.plan = []; this.sig = false; this.wall = 0; this.wallHit = false; this.reply = null; this.chase = 0; }

  // ---- defence ------------------------------------------------------------------------------
  /** Does the present guard stop this punch? */
  covers(a) {
    const f = this.m.f;
    if (this.wall > 0) return true;
    if (f.stun > 0 || f.open > 0 || f.act) return false;
    return f.guardOn && (a.type === 'body') === f.guardLow;
  }
  /** The punch he had just seen begin was the start of another one. */
  forget() { this.habit.pop(); this.reply = null; this.burst = Math.max(0, this.burst - 1); }
  /** The player throws: he reads habits, repeated punches are answered more and more. */
  reacts(a) {
    const { m } = this, { p, f } = m, g = m.spec.guard, key = a.type + a.side;
    this.habit.push(key); if (this.habit.length > 8) this.habit.shift();
    if (this.M) { if (m.clock - this.burstT > SERIES) { this.closes(); this.learn('step', m.clock - this.walkT < 0.3 ? 1 : 0); } this.burst++; this.burstT = m.clock; } // how he came to the first punch of a series
    if (f.stun > 0 || f.open > 0 || this.wall > 0 || (f.act && f.act.k !== 'hit')) return;
    if (m.clock - this.tookT > 1.2) this.hits = 0;
    const same = this.habit.filter((h) => h === key).length - 1;
    const chance = g.react + TUNE.react + this.k.react + same * g.adapt + Math.min(0.5, this.hits * 0.10) - (f.st < f.stMax * 0.2 ? 0.15 : 0);
    if (p.counter > 0 || m.rnd() > chance) return;
    if (f.act) f.act = null;
    const k = m.rnd() < g.slip / (g.slip + 0.35) ? this.choose(a) : null;
    // A dodge begins when the punch cannot change direction any more; now and then a moment late.
    if (k) { f.guardOn = false; const from = a.side === 'L' ? 1 : -1; this.reply = { a, k, dir: (k === 'slip' || k === 'side') && a.type === 'hook' ? -from : m.rnd() < 0.5 ? 1 : -1, at: m.clock + Math.max(0.03, a.hit - a.commit) + 0.034 * m.rnd() ** 2 }; return; }
    f.guardOn = true; f.guardLow = a.type === 'body'; f.guardT = 0; this.cover = m.clock + a.hit + 0.35;
  }
  /** Which of the dodges he knows suits this punch. */
  choose(a) {
    const { m } = this, W = WORKS[a.type], M = this.F.moves; if (!W) return null;
    const list = Object.keys(W).filter((k) => M[k] && (k !== 'sway' || m.gap > a.best - 0.06)).map((k) => [k, W[k] * M[k]]); if (!list.length) return null;
    let r = m.rnd() * list.reduce((s, x) => s + x[1], 0); for (const [k, w] of list) if ((r -= w) <= 0) return k; return list[0][0];
  }
  /** The gloves stopped it: he may answer from behind them. */
  blocked(a) { const { m } = this, g = m.spec.guard; if (m.rnd() < g.counter * 1.3 * this.timed() && !this.plan.length && m.f.st > 25) { this.plan = this.parse(m.rnd() < 0.5 ? other(a.side) : 'HL', 0.86); this.wait = 0.05; this.tell('answer'); } }
  /** The punch went by: he may answer from the side he went to. */
  dodged(a, by) { const { m } = this, g = m.spec.guard, s = by.dir > 0 ? 'R' : 'L'; if (m.rnd() < g.counter * this.timed() && !this.plan.length && m.f.st > 25) { this.plan = this.parse(s, 0.86); this.wait = 0.03; this.tell('answer'); } }
  /** How much more, or less, he answers now. Whoever knows how long your series are waits for the last punch of one, and then does not miss it. */
  timed() { const n = this.read.series; return this.k.counter * (!n ? 1 : this.burst >= n ? 3 : 0.4); }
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
  /** The player's air has gone, and it shows: he does not wait for it to come back. */
  smells() { if (this.sig || this.m.f.stun > 0) return; this.wait = Math.min(this.wait, 0.15 + 0.25 * this.m.rnd()); this.tell('tired'); }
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
    if (this.M) this.thinks();
    this.legs();
    if (f.stun > 0) { f.guardOn = false; this.plan = []; return; }
    if (f.act) return;
    this.beatT += DT; this.wait -= DT;
    if (this.M && this.wait > 0.12 && !this.plan.length && this.cuts()) return;
    if (this.wait > 0) return this.cover < m.clock && this.shift < m.clock ? this.hands() : undefined;
    if (this.plan.length) return this.act();
    if (p.act && p.act.k === 'special') return;
    if (f.grit >= 100 && m.rnd() < 0.6) return this.signature();
    if (f.st < f.stMax * 0.14) { this.wait = 0.8; f.guardOn = true; f.guardLow = false; this.go('out', 0.8); return; }
    this.plan = this.parse(this.M ? this.suits(this.k.probe ? this.probe(this.pick()) : this.pick()) : this.pick(), f.hp < f.max * 0.3 ? 0.92 : 1); this.wait = 0; this.chase = 0;
  }

  // ---- his head -----------------------------------------------------------------------------
  /** Says what he has just done on purpose: the screen may show it, and whoever measures him counts it. */
  tell(k, more) { this.told[k] = (this.told[k] || 0) + 1; this.m.emit('mind', { k, ...more }); }
  /** Something seen of the player is added to what he remembers, and a habit is made of it or stops being one. what: see EYE. */
  learn(what, v) {
    const M = this.M; if (!M || !M.reads || !M.reads.includes(what)) return;
    const E = EYE[what], l = this.eye[what]; l.push(v); if (l.length > E.keep) l.shift();
    // The commonest thing seen, and how much of everything it is. For the guard and the feet, "nothing" is not a habit.
    const n = {}; for (const x of l) n[x] = (n[x] || 0) + 1;
    let top = null; for (const x in n) if (x !== '0' && (top === null || n[x] > n[top])) top = x;
    const share = top === null ? 0 : (what === 'guard' ? l.filter((x) => x !== '0').length : n[top]) / l.length, was = this.read[what], now = what === 'series' ? +top : what === 'side' ? +top : what === 'step' ? true : top;
    const ok = was === undefined ? l.length >= E.from - (M.start === 'study' ? 1 : 0) && share >= E.sure : share > E.lost; if (ok ? was === now : was === undefined) return;
    if (this.m.clock - (this.readT[what] ?? -9) < SURE) return; this.readT[what] = this.m.clock; // he does not change his mind every other second
    if (ok) { this.read[what] = now; this.tell('read', { what, v: now }); } else { delete this.read[what]; this.tell('lost', { what }); }
  }
  /** The series the player was throwing is over: he takes note of how long it was. */
  closes() { if (this.burst > 0) this.learn('series', Math.min(4, this.burst)); this.burst = 0; }
  /** Five times a second: where the fight is, and what that does to him. The states of his mind are in MOOD. */
  thinks() {
    const { m, M } = this, { p, f } = m; if (p.go.f > 0.25) this.walkT = m.clock; if (this.burst && m.clock - this.burstT > SERIES) this.closes();
    if ((this.tT -= DT) > 0) return; this.tT = 0.2;
    const t = m.roundTime - m.time, last = m.round >= m.rounds, cards = m.cards.reduce((s, r) => s + r.reduce((a, [x, y]) => a + y - x, 0), 0); // by how many cards and rounds he leads
    if (f.hp < f.max * HURT) this.sore = true; else if (f.hp > f.max * WELL) this.sore = false;
    let now = '', k = CALM;
    if (this.sore && M.hurt) now = M.hurt;
    else if (M.trail === 'gamble' && (cards <= -5 || (cards <= -2 && last))) now = 'gamble';
    else if (M.lead && cards >= 2) now = M.lead;
    else if (M.start === 'study' && m.round === 1 && t < STUDY) now = 'study';
    else if (M.start === 'rush' && t < RUSH) now = 'rush';
    if (now) k = { ...CALM, ...MOOD[now] };
    if (M.start === 'slow' && !this.sore) { const r = m.rounds > 1 ? (m.round - 1) / (m.rounds - 1) : 1; k = { ...k, gap: k.gap * (1.5 - 0.75 * r) }; if (!now) now = r < 0.34 ? 'slow' : r > 0.66 ? 'grown' : ''; }
    const F = this.F; this.k = k; this.L = k === CALM ? F : { ...F, range: F.range + k.range, press: clamp(F.press + k.press, 0, 1), circ: clamp(F.circ + k.circ, 0, 1 - 0.8 * Math.max(0, k.press)), out: clamp(F.out + k.out, 0, 1) };
    if (now !== this.state) { this.state = now; this.tell('state', { v: now }); }
  }
  /** Something that cannot wait for the pause to end: somebody shaken in front of him, or somebody he knows will walk straight in. */
  cuts() {
    const { m, M } = this, { p, f } = m; if (f.st < 25 || m.clock - this.tookT < 0.3) return false;
    if (M.kill && p.stun > 0.25 && m.clock > this.killT) { this.killT = m.clock + 4; this.plan = this.parse(M.kill, 0.9); this.wait = 0; this.chase = 0; this.tell('kill'); return true; }
    if (this.read.step && p.go.f > 0.25 && !p.act && m.clock > this.stopT) { const q = this.parse(f.lead, 0.8); if (m.gap < this.from(q[0]) - 0.05 && angleTo(f, p) < 0.5) { this.stopT = m.clock + 1.6; this.plan = q; this.wait = 0; this.chase = 0; this.tell('stop'); return true; } }
    return false;
  }
  /** Only the beginning of an attack, feints included, as far as the first punch that is meant. */
  probe(script) { const t = script.split(' '), i = t.findIndex((x) => /^[LRHUB]/.test(x)); return i < 0 ? script : t.slice(0, i + 1).join(' '); }
  /** An attack of his, changed by what he knows: the hook that waits where you always dodge to, the punch that goes where your gloves usually are not. */
  suits(script) {
    const { m } = this, R = this.read, D = R.side, g = R.guard; if (D === undefined && g === undefined) return script;
    const t = script.split(' '), plain = (x) => /^[LR]\*?$/.test(x); let did = '';
    if (g === 'hi') { let p = 0.6; for (let i = 0; i < t.length; i++) if (plain(t[i])) { if (m.rnd() < p) { t[i] = 'B' + t[i]; did = 'low'; } p = 0.3; } } // under the gloves: the first one above all
    else if (g === 'lo' && m.rnd() < 0.5) for (let i = 0; i < t.length; i++) if (t[i][0] === 'B') { t[i] = 'H' + t[i].slice(1); did = 'high'; } // none of them into the gloves
    if (D !== undefined) {
      // No hook from the side he gets away from; and of the straight ones, some become the hook that is waiting for him.
      const to = 'H' + (D > 0 ? 'L' : 'R'); let n = 0, last = '';
      for (let i = 0; i < t.length; i++) {
        const x = t[i].replace('*', ''); if (!/^[LRHUB]/.test(x)) continue;
        if (/^H[LR]$/.test(x) ? x !== to : plain(x) && last !== to && m.rnd() < 0.5) { t[i] = to + (t[i].endsWith('*') ? '*' : ''); did = 'catch'; }
        last = t[i].replace('*', ''); n++;
      }
    }
    if (did) this.tell(did);
    return t.join(' ');
  }
  /** Between attacks: hands up, low, or open for a moment. */
  hands() {
    const { m } = this, f = m.f, g = m.spec.guard, r = m.rnd(), tired = f.st < f.stMax * 0.25 ? 0.6 : 1, hi = Math.min(0.85, g.hi + TUNE.guard + this.k.hi);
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
    if (this.plan.length) this.wait = 0; else { this.pause(); this.sig = false; if (m.rnd() < this.L.out) this.go('out', 0.7 + m.rnd() * 0.6); }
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
    const { m } = this, p = m.p, S = m.spec, held = p.guardOn && p.guardT > 0.5, w = ([w, s]) => w * (s === this.last ? 0.4 : 1) * (!held ? 1 : /B/.test(s) === !p.guardLow ? 1.5 : 0.8);
    if (this.M && this.M.ropes && edge(p) > 1.9 && this.last !== this.M.ropes && m.rnd() < 0.6) { this.tell('ropes'); return (this.last = this.M.ropes); } // with your back to the ropes he has something ready
    let r = m.rnd() * S.seqs.reduce((t, q) => t + w(q), 0), out = S.seqs[0][1];
    for (const q of S.seqs) { r -= w(q); if (r <= 0) { out = q[1]; break; } }
    return (this.last = out);
  }
  pause() {
    const S = this.m.spec, f = this.m.f, tired = 1 + (1 - f.st / f.stMax) * 0.5;
    this.wait = ((S.gap[0] + this.m.rnd() * (S.gap[1] - S.gap[0])) / 1000) * tired * TUNE.gap * this.k.gap;
    if (S.beat) this.wait = Math.ceil((this.beatT + this.wait) / S.beat) * S.beat - this.beatT;
  }

  // ---- legs ---------------------------------------------------------------------------------
  go(mood, t) { this.mood = mood; this.moodT = t; this.spin = 0; this.range = mood === 'out' ? Math.max(1.86, this.L.range + 0.22) : this.L.range; }
  /** What the legs do next: stay, go round, leave, close the way out. */
  route() {
    const { m } = this, { p, f } = m, F = this.L, r = m.rnd, s = span(f, p), in2 = (b) => (b.x * -s.z + b.z * s.x > 0 ? -1 : 1); // the way round that leads back to the middle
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
    if ((this.moodT -= DT) <= 0) this.route();
    const want = goes && this.wait <= 0.1 ? Math.min(this.range * k, this.from(q) - 0.10) : this.range * k, e = m.gap - want;
    g.f = Math.abs(e) < 0.05 ? 0 : clamp(e * 4, -1, 1); if (this.mood === 'out' && g.f > 0) g.f = 0; // he lets you come
    if (g.f < 0) g.f *= (this.mood === 'out' ? 1 : 1 - 0.65 * this.L.press) * (1 - smooth((edge(f) - 1.1) / 0.8)); // but he does not back into the ropes
    g.r = this.side * this.spin; if (this.mood === 'cut') { const s = span(f, p), v = p.vx * -s.z + p.vz * s.x; g.r = clamp(v * 1.6, -1, 1); }
    if (this.chase > 0.05 && q && q.type) { g.f = m.gap > this.from(q) ? 1 : 0; g.r *= 0.4; }
  }
}
