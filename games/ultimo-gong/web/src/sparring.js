// Sparring: a real round with a mate of the gym. The rules, the legs, the punches and the head of the one in front are those of a fight (sim.js,
// brain.js, mates.js). What is different is said in here: gloves so big that nobody goes down, is dazed or bleeds, breath that comes back sooner, no
// signature punch and no finishing move, one round and no judges; and a mark for everything that is done, because this is an exercise.
// Every order the player gives is written down with the tick it came in: the same seed, player and tape make the same round again, blow for blow,
// which is how somebody who was not there can check a score (replay). No graphics, no clock, no chance outside the seed.
import { DT, Match, playerSpec, rng } from './sim.js';
import { Tally } from './games.js';
import { mate, MATES } from './mates.js';
import { clamp } from './moves.js';
import { give, order } from './net.js';

/**
 * One row for each level. len: seconds of work. lv: how much stronger or weaker than the career the mate is, in levels of the career. tell: how much longer
 * than in a fight his punches show before they land; gap: how much longer he waits between one attack and the next; react: how much sooner, or later, he
 * answers with his gloves. Whoever is at the beginning finds the same mates as a champion does, brought to his level: what changes from row to row is what they do.
 */
export const LS = [
  { len: 45, lv: -2.0, tell: 1.22, gap: 1.25, react: -0.08 },
  { len: 48, lv: -1.2, tell: 1.08, gap: 1.05, react: -0.04 },
  { len: 50, lv: -0.4, tell: 0.96, gap: 0.90, react: 0 },
  { len: 52, lv: 0.4, tell: 0.86, gap: 0.76, react: 0.04 },
  { len: 55, lv: 1.2, tell: 0.78, gap: 0.64, react: 0.08 },
];
/** Big gloves. power: what is left of a punch, for both; stone: a chin that nothing dazes; air: how much sooner breath comes back; grit: what one comes in with, enough for a special counter. */
export const GLOVES = { power: 0.55, stone: 1e6, air: 1.5, grit: 40 };
const CLIMB = 0.5; // the career goes up twelve levels and so do the opponents; the mates only half of the way, because the five rows ask for the rest
const LEAD = 1.7; // seconds face to face before the bell
const HAMMER = 0.30; // seconds: a guard raised again so soon is hammering, and what it turns aside is luck (as in floor.js)
const BLIND = 0.8; // seconds: a dodge that comes so soon after one that has dodged nothing is a dodge at random
const RUSH = { n: 5, t: 1.3 }; // so many touches in the seconds before a defence, and it was not a defence: it was one touch among many
const TRADE = 1.0; // seconds after a blow taken in which one's own is worth less: hitting while being hit is not what is learned here
const HELD = 0.9; // seconds: gloves up for longer than this were not raised for this blow: it is stopped, and that is all
/** What each thing is worth: [quality, points]. The quality makes the mark of the round, see score in games.js. */
export const WORTH = { clean: [1, 70], again: [0.6, 30], same: [0.25, 5], graze: [0.4, 20], gloves: 0.5, dodged: 0.4, air: 0, counter: [1, 190], combo: 120, perfect: [1, 120], slip: [0.75, 80], parry: [1, 150], lucky: [0.5, 30], block: [0.62, 50], held: 0.4, leak: 0.2 };
const fine = (v) => Math.round(clamp(v, -1, 1) * 20) / 20 || 0; // a thumb is not finer than this, and the tape stays short

/** The mate for this seed: any of the four, but not the player himself. */
export function partner(me, seed) { const L = Object.keys(MATES).filter((id) => id !== me); return L[Math.floor(rng(seed ^ 0x3a7e)() * L.length)]; }
/** That mate, at the level of the career `lv`, as the row of the exercise wants him. */
export function opponent(id, lv, L) {
  const f = mate(id, lv * CLIMB + L.lv);
  return { ...f, power: f.power * GLOVES.power, chin: GLOVES.stone, poise: f.poise * GLOVES.power, tell: f.tell * L.tell, gap: f.gap.map((x) => x * L.gap), guard: { ...f.guard, react: clamp(f.guard.react + L.react, 0.08, 0.66) }, mind: { ...f.mind, start: '' }, rounds: 1 }; // no studying each other for half of the only round there is
}

/** The round itself. work: the exercise, which is told of everything that happens. */
export class Round extends Match {
  tape = []; calls = true; // calls: whoever moves him now is the player, not the bell
  constructor(work, { player, foe, seed, south, size, time }) {
    const s = player.spec || playerSpec(player.stats, player.perks);
    super({ player: { ...s, power: s.power * GLOVES.power, chin: GLOVES.stone, regen: (s.regen || 1) * GLOVES.air, finish: '' }, foe, seed, rounds: 1, roundTime: time, playerSouth: south, size });
    this.f.regen *= GLOVES.air; this.p.grit = GLOVES.grit; this.work = work; this.stand(2.3);
  }

  // ---- what the player asks, on the tape ----------------------------------------------------------
  note(c) { this.tape.push([this.ticks, c]); }
  ask(c, b = this.p) { if (b !== this.p) return super.ask(c, b); const o = this.phase === 'fight' && order(c); if (!o) return; this.note(o); if (!o.swap) this.work.touch(); super.ask(o, b); }
  guard(on, low = false, b = this.p) { on = !!on; low = on && !!low; if (b === this.p && (on !== b.guardOn || low !== b.guardLow)) { this.note({ k: 'guard', on, low }); if (on) this.work.touch(); } super.guard(on, low, b); }
  move(r, f, b = this.p) { if (b === this.p && this.phase !== 'over') { r = fine(r); f = fine(f); if (this.calls && (r !== b.go.r || f !== b.go.f)) this.note({ k: 'move', r, f }); } super.move(r, f, b); }
  tap() {} // nothing to get up from

  // ---- what big gloves change ---------------------------------------------------------------------
  hurt() {}
  knockdown() {}
  /** Grit for the special counters, never enough for the signature punch, on either side. */
  gain(b, x) { b.grit = Math.min(b.human ? 99 : 90, b.grit + x * b.gritRate); }

  start() { this.calls = false; super.start(); this.calls = true; }
  step() {
    if (this.phase === 'over') return;
    if (this.phase === 'ready' && this.ticks >= LEAD / DT) this.start();
    super.step(); this.work.beat();
    if (this.phase === 'fight') for (const b of [this.p, this.f]) b.stCap = Math.min(b.stMax, b.stCap + 2.5 * DT); // the breath that body blows take away comes back too
  }
  /** The exercise hears it after the ring. A square of tape on the floor is nothing to be thrown against: of the ropes nobody is told. */
  emit(ev, data) { if (ev === 'ropes') return; super.emit(ev, data); if (this.work) this.work.judge(ev, data); }
  /** The bell, and nobody to say who has won. */
  endRound() {
    const { p, f } = this; this.time = 0; this.phase = 'over'; p.act = f.act = null; p.guardOn = f.guardOn = false; p.go.r = p.go.f = f.go.r = f.go.f = 0; p.io.queue = []; this.ai.quiet();
    this.emit('bell', { round: 1, start: false }); this.work.end();
  }
}

/** The exercise, as the gym, the page over it and the tests see it: the same things as the others that are played on the rules of the ring (floor.js). */
export class Sparring {
  /** player: { id, spec } or { id, stats, perks }; size: { p }, how tall his body is; lv: where his career is, 0 to 11.5 (levelFor in mates.js); mate: whom to meet, if it is not left to the seed. */
  constructor(kind, { level = 0, seed = 1, south = false, player, size = {}, lv = 0, mate: id = '' }) {
    const L = LS[level]; Object.assign(this, { kind, level, south, seed, lv, L, len: L.len, y: new Tally(kind, level), over: false, now: null, next: null, rem: 0, acc: 0, up: 9, calm: 9, blind: -9, dodged: -9, used: true, struck: -9, touches: [], lucky: false, countered: 0, thrown: [], combo: '' });
    this.foe = opponent(id || partner(player.id, seed), lv, L); this.m = new Round(this, { player, foe: this.foe, seed, south, size: { p: size.p || 1 }, time: L.len });
  }
  /** Seconds since the bell; before it, how many are left, with a minus. */
  get t() { const m = this.m; return m.phase === 'ready' ? m.ticks * DT - LEAD : this.len - m.time; }
  get p() { return clamp(this.t / this.len); }
  get score() { return this.y.score; }
  get streak() { return this.y.streak; }
  get tape() { return this.m.tape; }
  obeys() { return !this.over; }

  /** Seconds go by, in whatever pieces they come. Returns what has happened. Whoever shows the round steps the match by himself (bout.js). */
  step(dt) { this.acc += dt; while (this.acc >= DT) { this.acc -= DT; this.m.step(); } this.rem = this.acc; return this.m.drain(); }
  end() { this.over = this.y.over = true; this.m.emit('end', { ...this.y.result, why: '' }); }

  /** Something done well, or a blow taken. A tag of '': only the mark changes, there is nothing to read. */
  mark([q, worth], tag = '', more = 0) { const y = this.y, pts = y.add(q, worth) + (more ? y.pay(more) : 0); if (tag) this.m.emit('judge', { q, tag, streak: y.streak, pts }); return pts; }
  /** Something that says how good the work is and nothing else: a punch on the gloves is no reason to start the streak again. */
  weigh(q) { const y = this.y; y.n++; y.sum += q; }
  /** A touch of the player that asks for something, and whether there have been too many just now for this one to have been meant. */
  touch() { const L = this.touches; L.push(this.m.clock); if (L.length > RUSH.n + 1) L.shift(); }
  get hurry() { const L = this.touches; return L.length > RUSH.n && L[RUSH.n] - L[0] < RUSH.t; }
  /** Every tick: how long ago the gloves had come up before this time, to know a parry from a thumb that hammers. */
  beat() { const up = this.m.p.guardT; if (up < this.up) this.calm = this.up; this.up = up; }

  /** What the rules have just said, seen from the exercise. */
  judge(ev, e) {
    if (this.over) return; const { m, y } = this, me = e.who === 'p', W = WORTH;
    if (ev === 'hit' && !me) {
      // After a dodge or a parry: the thing this round is for. (Meeting a punch on its way is a good blow like the others: whoever hammers does it all the time.)
      const back = m.p.stat.countered > this.countered; this.countered = m.p.stat.countered;
      if (back && !this.lucky) { y.c.counters++; this.combo = ''; this.told(e); return this.mark(W.counter, 'counter'); }
      const n = this.told(e), fresh = e.combo && e.combo !== this.combo, trade = m.clock - this.struck < TRADE || this.hurry; if (e.combo) this.combo = e.combo; if (e.graze) return this.mark(W.graze);
      if (trade || (n && !fresh)) return this.mark(n > 1 || (n && trade) ? W.same : W.again, n > 1 ? '' : 'good');
      return this.mark(W.clean, 'good', fresh ? W.combo : 0);
    }
    if (ev === 'hit') { if (e.guarded) { this.weigh(W.leak); return; } if (e.graze) return this.weigh(W.leak); y.c.taken++; this.struck = m.clock; return this.mark([0, 0], 'hit'); }
    if (ev === 'block' && !me) { this.told(e); return this.weigh(W.gloves); }
    if (ev === 'slip' && !me) { this.told(e); return this.weigh(W.dodged); }
    if (ev === 'whiff' && me) { this.told(e); return this.weigh(W.air); }
    if (ev === 'dodge' && me) { if (!this.used) this.blind = this.dodged; this.dodged = m.clock; this.used = false; return; }
    if (ev === 'slip') { this.used = true; if (this.lucky = this.dodged - this.blind < BLIND || this.hurry) return this.mark(W.lucky, 'good'); y.c.slips++; if (e.perfect) y.c.perfect++; return this.mark(e.perfect ? W.perfect : W.slip, e.perfect ? 'perfect' : 'good'); }
    if (ev === 'parry') { if (this.lucky = this.calm < HAMMER || this.hurry) return this.mark(W.lucky, 'good'); y.c.parries++; return this.mark(W.parry, 'parry'); }
    if (ev === 'block') { if (m.p.guardT > HELD) return this.weigh(W.held); return this.mark(W.block, 'good'); }
    if (ev === 'guardbreak' && me) return this.mark([0, 0], 'hit');
  }
  /** The last punches, to see whether they are always the same one: how many of the last three were like this. */
  told(e) { const k = e.type + e.side, L = this.thrown, n = L.filter((x) => x === k).length; L.push(k); if (L.length > 3) L.shift(); return n; }
}

/**
 * The same round again from its tape, without anybody playing: o as it was given to Sparring, tape as it came out of it. For whoever has to check a result he has not seen.
 * What is on the tape goes through the same gate as an order in a match between two people (net.js): whatever is not an order is left out.
 */
export function replay(o, tape) {
  const S = new Sparring('spar', o), m = S.m, last = (S.len + LEAD + 2) / DT; let i = 0;
  while (!S.over && m.ticks < last) { while (i < tape.length && tape[i][0] <= m.ticks) { const c = order(tape[i++][1]); if (c) give(m, m.p, c); } m.step(); m.drain(); }
  return S;
}
