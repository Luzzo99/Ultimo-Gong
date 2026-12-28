// A fight with a script, for the gym: the rules, the legs and the punches of the real thing, but the one in front is Ada.
// She does only what the lesson asks for, takes your blows on the mitts and never hurts. No graphics in here: the lesson can
// be played by a test. The gym (gym.js) shows it.
import { DT, Match, playerSpec, rng } from './sim.js';
import { clamp } from './moves.js';
import { angleTo, ROPES, span } from './feet.js';
import { steer } from './camera.js';
import { dash } from './flow.js';
import { Steps } from './steps.js';

/** What thumbs, keys and gamepad say, told to a match. az: where the camera is, see steer(). */
export function obey(m, c, az = 0) {
  if (c.k === 'punch') m.punch(c.type, c.side, c.swap, c.g);
  else if (c.k === 'dodge') m.evade(c.dir);
  else if (c.k === 'back') m.back();
  else if (c.k === 'dash') { const g = steer(c.x || 0, c.y || 0, az); obey(m, dash(m, g.r, g.f), az); } // the button: which dodge it is depends on the fight
  else if (c.k === 'pivot') m.pivot(c.dir);
  else if (c.k === 'special' || c.k === 'finish') m.special();
  else if (c.k === 'guard') m.guard(c.on, c.low);
  else if (c.k === 'move') { const g = steer(c.x, c.y, az); m.move(g.r, g.f); }
}

/** Whether a punch of that hand can be asked for now without taking the place of another or being forgotten: the rules keep one order, and not for long
 *  (sim.js, KEPT). Until then it waits in the line of thumbs.js. While he cannot move his arms, or a special move goes on, it is said at once, as ever. */
export function room(m, side) {
  const p = m.p, a = p.act; if (m.phase !== 'fight' || p.stun > 0 || (a && a.k === 'special')) return true; if (p.io.queue.some((c) => c.k === 'punch')) return false;
  return !a || a.k !== 'punch' || a.hit + (a.end - a.hit + (a.done ? 0 : 0.42)) * (side === a.side ? 0.72 : 0.34) - a.t < 0.3; // one that has not landed yet may still be slipped, and takes that much longer to come back
}

/** Ada's numbers: she weighs a lot, and her punches weigh nothing. */
const COACH = {
  hp: 9999, power: 0.2, speed: 1, chin: 99, stamina: 999, tell: 1300, gap: [1e9, 1e9], heart: 1, poise: 999, nerve: 999, rounds: 1, guard: { hi: 1, lo: 0, react: 1, slip: 0, adapt: 0, counter: 0 },
  seqs: [[1, 'L']], sig: { name: '', tip: '', script: 'L' }, feet: { pace: 0.85, mass: 4, turn: 150, lag: 0.16, commit: 0.36 },
};
/** In the place of an opponent's mind (brain.js): she stops every punch, keeps her distance and otherwise waits for orders. */
class Coach {
  constructor(m) { Object.assign(this, { m, wall: 0, sig: false, plan: [], shaken: 0, wait: 0, beatT: 0, walks: true, far: 1.44 }); }
  reset() {} quiet() {} blocked() {} dodged() {} stopped() {} forget() {} smells() {}
  took() { return true; }
  covers() { return true; }
  reacts(a) { const f = this.m.f; if (f.act && f.act.done) f.act = null; f.guardOn = true; f.guardLow = a.type === 'body'; } // the mitts are back at once
  step() { const { m } = this, g = m.f.go, e = m.gap - (this.far * (m.p.size + m.f.size)) / 2; g.r = 0; g.f = !this.walks || Math.abs(e) < 0.07 ? 0 : clamp(e * 3, -1, 1); }
}

/**
 * The lesson. tap: goes on with a touch. alone: seconds in which the feet go by themselves after her, before anything is asked. marks: places to reach, [right, forwards] from where he is. want: a punch, on the
 * mitts, and its hand: L, R, the one in front (lead), the other (rear), or either (''). loaded: any punch, gathered behind the gloves first. foe: the punch she throws. guard: it has to be stopped, low: with the low guard. moves: the dodges that count, dir: to
 * which side. then: what has to follow (side: a blow from the side; counter: a blow after the dodge; special: a special counter, for which there is grit). show: which thumb (left and right are
 * the hands, hand: the one that is wanted, leg: the one that walks), or which of the buttons (deed: the one that comes and goes), and which gesture, see ask() in hud.js; after: once the first part is done.
 */
const DODGES = ['side', 'pivot'];
export const STEPS = [
  { id: 'hello', tap: true, show: [['left', 'name'], ['right', 'name']] },
  { id: 'jab', want: ['straight', 'lead'], show: [['hand', 'tap']] },
  { id: 'cross', want: ['straight', 'rear'], show: [['hand', 'tap']] },
  { id: 'hook', want: ['hook', 'L'], show: [['left', 'in', 'L']] },
  { id: 'hookR', want: ['hook', 'R'], show: [['right', 'in', 'R']] },
  { id: 'upper', want: ['upper', ''], show: [['left', 'up'], ['right', 'up']] },
  { id: 'body', want: ['body', ''], show: [['left', 'down'], ['right', 'down']] },
  { id: 'guard', foe: ['straight', 'L'], guard: true, show: [['guard', 'hold']] },
  { id: 'load', want: ['', ''], loaded: true, show: [['guard', 'gather'], ['right', 'late']] },
  { id: 'right', foe: ['straight', 'R'], moves: DODGES, dir: 1, show: [['dodge', 'tap']] },
  { id: 'walk', alone: 2.4, marks: [[0.72, 0.06], [-0.40, -1.00], [0.10, 0.40]], after: [['leg', 'walk']] },
  { id: 'left', foe: ['hook', 'L'], moves: DODGES, dir: -1, show: [['leg', 'lean', 'L'], ['dodge', 'press']] },
  { id: 'back', foe: ['straight', 'R'], moves: ['back'], show: [['leg', 'lean', 'B'], ['dodge', 'press']] },
  { id: 'counter', foe: ['straight', 'R'], moves: DODGES, dir: 1, then: 'counter', show: [['dodge', 'tap']], after: [['right', 'tap']] },
  { id: 'low', foe: ['body', 'R'], low: true, show: [['guard', 'twice']] },
  { id: 'pivot', moves: ['pivot'], then: 'side', show: [['leg', 'push'], ['dodge', 'press']], after: [['right', 'tap']] },
  { id: 'special', foe: ['straight', 'R'], moves: ['side'], dir: 1, then: 'special', grit: 60, show: [['dodge', 'tap']], after: [['deed', 'tap']] },
  { id: 'bye', tap: true },
];

/** The floor of the gym: a match in which nobody gets hurt and nobody loses breath. Who extends it says what happens on it: judge(e), lead(). */
export class Floor {
  /** player: { stats, perks }; size: { p, f }, how tall the two bodies are. */
  constructor({ player, south = false, size, seed = 7, far = 1.5 }) {
    const m = (this.m = new Match({ player: player.spec || playerSpec(player.stats, player.perks), foe: COACH, seed, rounds: 1, roundTime: 1e9, playerSouth: south, size, assist: false }));
    m.ai = this.ada = new Coach(m); m.start(); m.stand(far); m.drain();
    this.acc = this.rem = 0; this.mark = null; this.out = [];
  }
  emit(ev, o) { this.out.push({ ...o, ev }); }
  /** The hand that is being waited for, where a gesture does not say which: L, R or ''. */
  get wish() { return ''; }
  /** The grit he has: none, but where it is needed. */
  get grit() { return 0; }

  /** Moves the two of them and the lesson; returns what happened. */
  step(dt) {
    const { m } = this, { p, f } = m; this.acc = Math.min(0.25, this.acc + dt);
    while (this.acc >= DT) {
      this.acc -= DT; Object.assign(p, { hp: p.max, cap: p.max, daze: 0, grit: this.grit, stCap: p.stMax, st: Math.max(p.st, p.stMax * 0.45), guard: p.guardMax }); Object.assign(f, { hp: f.max, cap: f.max, st: f.stMax, stCap: f.stMax, guard: f.guardMax, open: 0 });
      m.wish = this.wish; m.step(); for (const e of m.drain()) { this.out.push(e); this.judge(e); } this.lead();
    }
    this.rem = this.acc; const o = this.out; this.out = []; return o;
  }
  /** A place on the floor, [right, forwards] from where he is and looks, inside the taped square. */
  spot(r, a) { const { p, f } = this.m, s = span(p, f), k = ROPES - 0.4; return { x: clamp(p.x - s.z * r + s.x * a, -k, k), z: clamp(p.z + s.x * r + s.z * a, -k, k) }; }
}

/** Ada's lesson. */
export class Spar extends Floor {
  /** auto: his feet go by themselves in a fight (steps.js), and here she shows it. */
  constructor(o) { super(o); this.i = -1; this.s = null; this.auto = o.auto !== false; this.legs = new Steps({ rnd: rng(11) }); const { p } = this.m; p.moves = ['risacca', ...p.moves.filter((x) => x !== 'risacca')]; } // the first one is hers to teach, whatever he has chosen since

  // ---- the lesson ---------------------------------------------------------------------------
  /** The hand of the punch that is wanted, L or R; '' when either will do. */
  get side() { const s = this.s && this.s.want && this.s.want[1], { lead } = this.m.p; return s === 'lead' ? lead : s === 'rear' ? (lead === 'L' ? 'R' : 'L') : s || ''; }
  get wish() { return this.side; }
  get grit() { return (this.s && this.s.grit) || 0; }
  /** Whether the second part of a step is on. */
  get half() { return this.open > 0 || !!(this.s && this.s.alone && this.mark); }
  /** What to draw now, with the hand it is about. */
  get show() { const s = this.s; return ((this.half && s.after) || s.show || []).map(([b, ...x]) => [b === 'hand' ? (this.side === 'R' ? 'right' : 'left') : b, ...x]); }
  /** A swipe, where the feet were asked for: he had dragged at once, or let go, and that is a punch. rushed: when; a mistake that follows soon comes from there (rush). */
  hasty() { if (!this.show.some(([b]) => b === 'leg')) return false; this.rushed = this.m.clock; this.emit('lessonWrong', { step: this.s, why: 'drag' }); return true; }
  /** Another punch than the one that was asked for: what was different in the gesture. half: the other half of the glass; still: a swipe for a tap; swipe: a tap for a swipe; slant, up, down: another way. */
  astray(e) {
    const [type] = this.s.want; if (e.type === type) return 'half';
    return type === 'straight' ? 'still' : e.type === 'straight' ? 'swipe' : type === 'hook' ? 'slant' : type === 'upper' ? 'up' : 'down';
  }
  next() {
    const s = (this.s = STEPS[++this.i]), { m, ada } = this; if (!s) return this.emit('lessonEnd');
    Object.assign(this, { ok: false, t: 0, at: 1.5, tell: 1.35, did: null, open: 0, mark: null, n: 0, rushed: -9 }); ada.walks = !s.marks && !s.tap; ada.far = 1.44;
    if (s.alone && this.auto) { ada.walks = true; ada.far = 2.3; this.legs.clear(); this.last = [0, 0]; m.move(0, 0); } else if (s.marks) this.place(); this.emit('lesson', { id: s.id, step: s });
  }
  tap() { if (this.s && this.s.tap && this.t > 0.35) this.next(); }
  place() { this.mark = this.spot(...this.s.marks[this.n]); }
  done() { this.ok = true; this.mark = null; this.wait = 1.1; this.emit('lessonOk'); }
  again(why) { this.t = 0; this.at = 1.3; this.did = null; this.open = 0; this.tell = Math.min(1.8, this.tell + 0.12); this.emit('lessonAgain', { why, step: this.s, rush: this.m.clock - this.rushed < 2.5 }); }
  /** Time passes: marks that are reached, punches that are due, answers that never come. */
  lead() {
    const s = this.s, { m } = this, { p, f } = m; if (!s) return; this.t += DT;
    f.turn = s.then === 'side' && this.open > 0 && !this.ok ? 0.1 : 2.6; // she lets herself be caught from the side
    if (this.ok) { if ((this.wait -= DT) <= 0) this.next(); return; }
    if (s.alone && !this.mark) {
      if (this.t > 0.5) this.ada.walks = false; // a few steps back, and there she waits for him
      const g = p.go, own = Math.hypot(g.r - this.last[0], g.f - this.last[1]) > 0.01, w = !own && this.t < s.alone && this.legs.step(DT, m); if (w) { m.move(w.r, w.f); this.last = [w.r, w.f]; return; } // until he takes them over, or it is time that he does
      if (!own) m.move(0, 0); this.ada.walks = false; this.place(); this.emit('lessonHalf', { step: s }); return;
    }
    if (this.mark && Math.hypot(p.x - this.mark.x, p.z - this.mark.z) < 0.28) { if (++this.n < s.marks.length) { this.place(); this.emit('lessonMark'); } else this.done(); return; }
    if (this.open > 0 && (this.open -= DT) <= 0) return this.again('slow');
    if (s.then === 'special' && this.open > 0 && p.after) p.counter = Math.max(p.counter, 0.4); // she waits for him, longer than anybody else will
    if (s.foe && this.at > 1e8 && !f.act && !this.open) return this.again('other'); // it went by, but not in the way the lesson wants
    if (s.foe && !f.act && !this.open && this.t > this.at && m.gap < 1.75) { this.t = 0; this.at = 1e9; m.throwPunch(f, s.foe[0], s.foe[1], { tell: this.tell, commit: 0.36 }); }
  }
  /** A gesture that does nothing, away from the middle, where a punch or the feet were asked for. */
  empty() { const s = this.s; if (!s || this.ok || this.hasty()) return; if (s.want) this.emit('lessonWrong', { step: s, why: s.loaded ? 'hold' : { hook: 'out', straight: 'still', upper: 'up', body: 'down' }[s.want[0]] }); }
  /** Was this what the lesson had asked for? */
  judge(e) {
    const s = this.s, { m } = this; if (!s || this.ok) return; const me = e.who === 'p'; if (me && e.ev === 'punch' && e.type !== 'straight' && this.hasty()) return;
    if (s.want) { if ((e.ev === 'hit' || e.ev === 'block') && !me) { if (s.loaded ? e.loaded : e.type === s.want[0] && (!this.side || e.side === this.side)) this.done(); else this.emit('lessonWrong', { step: s, why: s.loaded ? 'hold' : this.astray(e) }); } else if (e.ev === 'whiff' && me) this.emit('lessonWrong', { step: s, why: 'far' }); else if (e.ev === 'dodge' && me) this.emit('lessonWrong', { step: s, why: s.loaded ? 'hold' : 'other' }); return; }
    if (e.ev === 'dodge' && me) {
      this.did = { move: e.move, t: m.clock }; if (s.foe || !s.moves || !s.moves.includes(e.move)) return;
      if (s.then) { this.open = 2.6; this.emit('lessonHalf', { step: s }); } else this.done();
    } else if (e.ev === 'slip' && me && s.foe && s.moves) {
      if (!s.moves.includes(e.move)) this.again(s.moves[0] === 'back' ? 'back' : 'other'); else if (s.dir && e.dir !== s.dir) this.again('side'); else if (s.then) { this.open = s.then === 'special' ? 2.6 : 1.5; this.emit('lessonHalf', { step: s }); } else this.done();
    } else if ((e.ev === 'block' || e.ev === 'parry') && me && s.foe) { if (s.guard || (s.low && e.low)) this.done(); else this.again(s.low ? 'high' : 'guard'); } else if (e.ev === 'hit' && me) this.again(s.low ? (e.guarded ? 'high' : 'late') : this.did && m.clock - this.did.t > 0.34 && m.clock - this.did.t < 1.2 ? 'early' : 'late');
    else if ((e.ev === 'hit' || e.ev === 'block') && !me && s.then && this.open > 0) { if (s.then === 'special' ? e.move || this.emit('lessonWrong', { step: s, why: 'vee' }) : s.then === 'counter' ? e.tag === 'counter' : angleTo(m.f, m.p) > 0.3) this.done(); } else if (e.ev === 'whiff' && !me && s.foe) this.again('far');
  }
}
