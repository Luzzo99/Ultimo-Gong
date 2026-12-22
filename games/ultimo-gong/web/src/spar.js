// A fight with a script, for the gym: the rules, the legs and the punches of the real thing, but the one in front is Ada.
// She does only what the lesson asks for, takes your blows on the mitts and never hurts. No graphics in here: the second
// lesson can be played by a test. The gym (gym.js) shows it.
import { DT, Match, playerSpec } from './sim.js';
import { clamp } from './moves.js';
import { angleTo, ROPES, span } from './feet.js';
import { steer } from './camera.js';

/** What thumbs, keys and gamepad say, told to a match. az: where the camera is, see steer(). */
export function obey(m, c, az = 0) {
  if (c.k === 'punch') m.punch(c.type, c.side);
  else if (c.k === 'slip') m.slip(c.dir, c.long);
  else if (c.k === 'duck') m.duck(c.both);
  else if (c.k === 'pivot') m.pivot(c.dir, c.both);
  else if (c.k === 'guard') m.guard(c.on, c.low);
  else if (c.k === 'move') { const g = steer(c.x, c.y, az); m.move(g.r, g.f); }
}

/** Ada's numbers: she weighs a lot, and her punches weigh nothing. */
const COACH = {
  hp: 9999, power: 0.2, speed: 1, chin: 99, stamina: 999, tell: 1300, gap: [1e9, 1e9], heart: 1, poise: 999, nerve: 999, rounds: 1, guard: { hi: 1, lo: 0, react: 1, slip: 0, adapt: 0, counter: 0 },
  seqs: [[1, 'L']], sig: { name: '', tip: '', script: 'L' }, feet: { pace: 0.85, mass: 4, turn: 150, lag: 0.16, commit: 0.36 },
};
/** In the place of an opponent's mind (brain.js): she stops every punch, keeps her distance and otherwise waits for orders. */
class Coach {
  constructor(m) { Object.assign(this, { m, wall: 0, sig: false, plan: [], shaken: 0, wait: 0, beatT: 0, walks: true, far: 1.44 }); }
  reset() {} quiet() {} blocked() {} dodged() {} stopped() {} saw() {}
  took() { return true; }
  covers() { return true; }
  reacts(a) { const f = this.m.f; if (f.act && f.act.done) f.act = null; f.guardOn = true; f.guardLow = a.type === 'body'; } // the mitts are back at once
  step() { const { m } = this, g = m.f.go, e = m.gap - (this.far * (m.p.size + m.f.size)) / 2; g.r = 0; g.f = !this.walks || Math.abs(e) < 0.07 ? 0 : clamp(e * 3, -1, 1); }
}

const DOWN = { L: ['down', 'L'], R: ['down', 'R'] }, SINK = { L: ['sink', 'L'], R: ['sink', 'R'] }, TAP = { L: ['tap', 'L'], R: ['tap', 'R'] };
/**
 * The second lesson. tap: goes on with a touch. marks: places to reach, [right, forwards] from where he is. foe: the punch she
 * throws. moves: the dodges that count. low: it has to be stopped with the low guard. then: what has to follow (side: a blow from
 * the side; counter: a blow after the dodge). show: gestures for the two halves of the screen, after: once the first part is done.
 */
export const STEPS = [
  { id: 'hello', tap: true },
  { id: 'walk', marks: [[0.72, 0.06], [-0.40, -0.62], [0.10, 0.62]], show: { R: ['drag', 'R'] } },
  { id: 'side', moves: ['side'], show: { R: ['far', 'R'] } },
  { id: 'duck', foe: ['hook', 'L'], moves: ['duck', 'weave'], show: DOWN },
  { id: 'low', foe: ['body', 'R'], low: true, show: SINK },
  { id: 'weave', moves: ['weave'], show: { L: ['out', 'L', '1'], R: ['out', 'R', '2'] } },
  { id: 'pivot', moves: ['pivot'], then: 'side', show: { L: ['out', 'R'], R: ['out', 'R'] }, after: TAP },
  { id: 'counter', foe: ['straight', 'R'], moves: ['slip', 'side', 'duck', 'weave'], then: 'counter', show: { R: ['out', 'R'] }, after: { R: ['tap', 'R'] } },
  { id: 'bye', tap: true },
];

export class Spar {
  /** player: { stats, perks }; size: { p, f }, how tall the two bodies are. */
  constructor({ player, south = false, size, seed = 7 }) {
    const m = (this.m = new Match({ player: playerSpec(player.stats, player.perks), foe: COACH, seed, rounds: 1, roundTime: 1e9, playerSouth: south, size, assist: false }));
    m.ai = this.ada = new Coach(m); m.start(); m.stand(1.5); m.drain();
    this.acc = this.rem = 0; this.i = -1; this.s = null; this.mark = null; this.out = [];
  }
  emit(ev, o) { this.out.push({ ...o, ev }); }

  /** Moves the two of them and the lesson; returns what happened. */
  step(dt) {
    const { m } = this, { p, f } = m; this.acc = Math.min(0.25, this.acc + dt);
    while (this.acc >= DT) {
      this.acc -= DT; Object.assign(p, { hp: p.max, cap: p.max, daze: 0, grit: 0, stCap: p.stMax, st: Math.max(p.st, p.stMax * 0.45), guard: p.guardMax }); Object.assign(f, { hp: f.max, cap: f.max, st: f.stMax, stCap: f.stMax, guard: f.guardMax, open: 0 });
      m.step(); for (const e of m.drain()) { this.out.push(e); this.judge(e); } this.lead();
    }
    this.rem = this.acc; const o = this.out; this.out = []; return o;
  }

  // ---- the lesson ---------------------------------------------------------------------------
  next() {
    const s = (this.s = STEPS[++this.i]), { m, ada } = this; if (!s) return this.emit('lessonEnd');
    Object.assign(this, { ok: false, t: 0, at: 1.5, tell: 1.35, did: null, open: 0, mark: null, n: 0 }); ada.walks = !s.marks && !s.tap;
    if (s.marks) this.place(); this.emit('lesson', { id: s.id, step: s });
  }
  tap() { if (this.s && this.s.tap && this.t > 0.35) this.next(); }
  place() { const { p, f } = this.m, [r, a] = this.s.marks[this.n], s = span(p, f), k = ROPES - 0.4; this.mark = { x: clamp(p.x - s.z * r + s.x * a, -k, k), z: clamp(p.z + s.x * r + s.z * a, -k, k) }; }
  done() { this.ok = true; this.mark = null; this.wait = 1.1; this.emit('lessonOk'); }
  again(why) { this.t = 0; this.at = 1.3; this.did = null; this.open = 0; this.tell = Math.min(1.8, this.tell + 0.12); this.emit('lessonAgain', { why, step: this.s }); }
  /** Time passes: marks that are reached, punches that are due, answers that never come. */
  lead() {
    const s = this.s, { m } = this, { p, f } = m; if (!s) return; this.t += DT;
    f.turn = s.then === 'side' && this.open > 0 && !this.ok ? 0.1 : 2.6; // she lets herself be caught from the side
    if (this.ok) { if ((this.wait -= DT) <= 0) this.next(); return; }
    if (this.mark && Math.hypot(p.x - this.mark.x, p.z - this.mark.z) < 0.28) { if (++this.n < s.marks.length) { this.place(); this.emit('lessonMark'); } else this.done(); return; }
    if (this.open > 0 && (this.open -= DT) <= 0) return this.again('slow');
    if (s.foe && this.at > 1e8 && !f.act && !this.open) return this.again('other'); // it went by, but not in the way the lesson wants
    if (s.foe && !f.act && !this.open && this.t > this.at && m.gap < 1.75) { this.t = 0; this.at = 1e9; m.throwPunch(f, s.foe[0], s.foe[1], { tell: this.tell, commit: 0.36 }); }
  }
  /** Was this what the lesson had asked for? */
  judge(e) {
    const s = this.s, { m } = this; if (!s || this.ok) return; const me = e.who === 'p';
    if (e.ev === 'dodge' && me) {
      this.did = { move: e.move, t: m.clock }; if (s.foe || !s.moves || !s.moves.includes(e.move)) return;
      if (s.then) { this.open = 2.6; this.emit('lessonHalf', { step: s }); } else this.done();
    } else if (e.ev === 'slip' && me && s.foe && s.moves) {
      if (!s.moves.includes(e.move)) this.again('other'); else if (s.then) { this.open = 1.5; this.emit('lessonHalf', { step: s }); } else this.done();
    } else if ((e.ev === 'block' || e.ev === 'parry') && me && s.foe) { if (s.low && e.low) this.done(); else this.again(s.low ? 'high' : 'guard'); } else if (e.ev === 'hit' && me) this.again(s.low ? (e.guarded ? 'high' : 'late') : this.did && m.clock - this.did.t > 0.34 && m.clock - this.did.t < 1.2 ? 'early' : 'late');
    else if ((e.ev === 'hit' || e.ev === 'block') && !me && s.then && this.open > 0) { if (s.then === 'counter' ? e.tag === 'counter' : angleTo(m.f, m.p) > 0.3) this.done(); } else if (e.ev === 'whiff' && !me && s.foe) this.again('far');
  }
}
