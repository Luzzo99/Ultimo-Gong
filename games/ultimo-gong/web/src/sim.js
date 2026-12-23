// The fight itself: no graphics, no clock, no randomness outside the seed.
// The page feeds commands and calls step(); everything that happens comes out as events.
// Punches and dodges are bodies in space (moves.js), standing on legs that walk (feet.js): a blow lands when the glove
// meets the head, not because a window of time says so. The opponent thinks in brain.js.
import { bodyOf, clamp, DODGE, DT, fit, headPath, isDodge, LOAD, LOADS, LOW, meet, PUNCH, REACH, smooth, TARGET, TUNE, WEIGH } from './moves.js';
import { ahead, angleTo, collide, glide, legs, shove, span, walk } from './feet.js';
import { Brain } from './brain.js';

export { DT, PUNCH, TUNE };

// What goes through a guard: [high, low], and what it does to the arms.
const BLOCK = { straight: { leak: [0.08, 0.55], wear: 1.0 }, hook: { leak: [0.32, 0.62], wear: 1.5 }, upper: { leak: [0.45, 1.1], wear: 3.0 }, body: { leak: [0.42, 0.10], wear: 1.1 } };
const PARRY = 0.15, SNAP = 0.11, SIDE = 0.30; // a guard raised this late turns the blow away; the last stretch of a punch, when it cannot change direction any more; from this angle (radians) a blow comes from the side

export const COMBOS = [
  { id: 'unodue', name: 'Uno-Due', seq: ['straight L', 'straight R'], bonus: 1.15 },
  { id: 'unoduegancio', name: 'Uno-Due-Gancio', seq: ['straight L', 'straight R', 'hook L'], bonus: 1.4 },
  { id: 'bassoalto', name: 'Basso-Alto', seq: ['body L', 'hook R'], bonus: 1.3 },
  { id: 'altobasso', name: 'Trivella', seq: ['body L', 'body R', 'upper L'], bonus: 1.5 },
  { id: 'montagna', name: 'Montagna Russa', seq: ['upper R', 'hook L', 'straight R'], bonus: 1.5 },
  { id: 'campana', name: 'Suona la Campana', seq: ['hook L', 'hook R', 'upper L', 'upper R'], bonus: 1.7 },
];

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const other = (s) => (s === 'L' ? 'R' : 'L');
/** Balance lost, less for whoever stands well. */
const shake = (b, x) => { b.bal = Math.max(0, b.bal - x * b.steady); };
/** The combinations that a boxer can throw: everybody's, and his own. */
const book = (b) => (b.recipes.length ? [...COMBOS, ...b.recipes] : COMBOS);
/** Where the head of b is `dt` seconds from now, against its place at rest: [right, up, forwards]. In a dodge it follows
 *  its path; when the dodge is over, or cut short by a punch, it comes back by itself. */
export function leanOf(b, dt = 0) {
  const a = b.act, L = b.low * (b.who === 'f' ? 0.6 : 1), rest = [LOW.lat * L, LOW.up * L, LOW.fwd * L]; if (isDodge(a) && !b.stun) return headPath(a.k, a.dir, (a.t + dt) * (a.quick || 1), a.from, rest, b.slipK);
  const h = b.head, k = Math.exp(-15 * dt); return h ? [rest[0] + (h[0] - rest[0]) * k, rest[1] + (h[1] - rest[1]) * k, rest[2] + (h[2] - rest[2]) * k] : rest;
}

/** Player numbers from training levels 0..10 and gear perks. What the ten stats add to these is in stats.js. */
export function playerSpec(stats, perks = {}) {
  return {
    hp: 100 + stats.chin * 7 + (perks.hp || 0), power: 1 + stats.power * 0.07 + (perks.power || 0), speed: 1 + stats.speed * 0.028 + (perks.speed || 0),
    chin: 1 + stats.chin * 0.06 + (perks.chin || 0), stamina: 100 + stats.wind * 8 + (perks.stamina || 0), regen: 1 + stats.wind * 0.05, grit: 1 + (perks.grit || 0), guardMax: 60 + stats.chin * 2.5 + (perks.guard || 0),
  };
}

function makeBoxer(s, south, body) {
  return {
    max: s.hp, hp: s.hp, cap: s.hp, st: s.stamina, stMax: s.stamina, stCap: s.stamina, power: s.power, speed: s.speed, chin: s.chin, regen: s.regen || 1, gritRate: s.grit || 1,
    guard: s.guardMax || 60, guardMax: s.guardMax || 60, lead: south ? 'R' : 'L', south: !!south,
    act: null, last: null, guardOn: false, guardLow: false, guardT: 9, stun: 0, daze: 0, counter: 0, counterK: 1, loaded: '', suits: [], open: 0, grit: 0, rest: 0, invul: 0, streak: 0, streakT: 0,
    downs: 0, downsRound: 0, getup: 0, chain: [], chainT: 0, armor: 0, low: 0, head: [0, 0, 0], dodges: 0, dodgeT: 0,
    bal: 1, coil: '', coilK: 0, coilT: 0, load: 0, held: 0, loadT: 0, // balance; the hand that the last punch has wound up; the punch gathered behind the gloves
    stat: { thrown: 0, landed: 0, dmg: 0, power: 0, dodged: 0, parried: 0, best: 0, countered: 0, blocked: 0, combos: 0, moves: {} }, card: { dmg: 0, landed: 0, downs: 0 },
    // What the ten stats change besides (see engine() in stats.js); left alone, none of it does anything. recipes: combinations of his own.
    aim: s.aim || 0, costK: s.cost ?? 1, comboK: s.combo ?? 1, leakK: s.leak ?? 1, slipK: s.slip ?? 1, windowK: s.window ?? 1, dodgeK: s.dodge ?? 1, steady: s.steady ?? 1, recipes: s.recipes || [],
    ...legs(body),
  };
}

export class Match {
  /** size: how tall each body is, 1 = 1.80 m. assist: the player's boxer walks in by himself after the bell and leaves the ropes.
   *  carry: the share of health the player comes in with. rule: what is different tonight, { k }: blitz (won only by knocking him out before the
   *  last bell), body (only body blows of the player count), bare (no guard, for either), clean (lost after `max` clean blows taken),
   *  sudden (the first knockdown decides). Other names (dark, chain) change nothing here. */
  constructor({ player, foe, seed = 1, rounds, roundTime = 60, playerSouth = false, ease = 0, size = {}, assist = true, carry = 1, rule = null }) {
    this.rnd = rng(seed);
    const F = foe.feet || {}, quick = (v) => 1.1 * (1 + (v - 1) * 0.8);
    this.p = makeBoxer(player, playerSouth, { size: size.p || 1, legs: quick(player.speed) });
    this.f = makeBoxer({ hp: foe.hp * TUNE.hp * (1 - ease * 0.12), power: foe.power * TUNE.power * (1 - ease * 0.14), speed: foe.speed, chin: foe.chin, stamina: foe.stamina, guardMax: 62 + foe.guard.hi * 80 }, foe.south, { size: size.f || foe.size || 1, legs: F.pace ?? 1, mass: F.mass ?? 1, turn: ((F.turn ?? 200) * Math.PI) / 180, lag: F.lag ?? 0.14 });
    this.p.foe = this.f; this.f.foe = this.p;
    this.p.who = 'p'; this.f.who = 'f';
    this.spec = foe; this.rule = rule?.k || ''; this.max = rule?.max ?? 99; this.taken = 0;
    if (carry < 1) { this.p.hp = this.p.max * Math.max(0.05, carry); this.p.cap = Math.min(this.p.max, this.p.hp + this.p.max * 0.12); }
    this.tellK = 1 + ease * 0.16; this.ease = ease;
    this.rounds = rounds || foe.rounds;
    this.roundTime = roundTime;
    this.round = 1;
    this.time = roundTime;
    this.clock = 0;
    this.phase = 'ready'; // ready, fight, count, break, over
    this.events = [];
    this.queue = []; this.flow = []; this.wish = ''; // orders waiting; the last punches thrown; the hand that somebody is waiting for
    this.ai = new Brain(this);
    this.cards = [];
    this.count = null;
    this.result = null;
    this.combosSeen = {};
    this.assist = assist; this.idle = 9; this.strolls = 0; // seconds since the player last moved the feet, and how much he did it
    this.stand(2.5);
  }

  /** `ev` names the event; `type` stays free for the kind of punch. */
  emit(ev, data) { this.events.push({ ...data, ev }); }
  drain() { const e = this.events; this.events = []; return e; }

  /** Puts the two face to face at a distance, around a point of the ring. yaw: from the opponent to the player. */
  stand(d, x = 0, z = 0, yaw = 0) { const s = (Math.sin(yaw) * d) / 2, c = (Math.cos(yaw) * d) / 2; this.put('p', x + s, z + c); this.put('f', x - s, z - c); this.face(); }
  put(who, x, z) { Object.assign(this[who], { x, z, vx: 0, vz: 0, px: 0, pz: 0, lunge: null, pushed: null, stride: false }); }
  face() { for (const b of [this.p, this.f]) b.yaw = b.see = span(b, b.foe).yaw; }
  get gap() { const x = this.p.x - this.f.x, z = this.p.z - this.f.z; return Math.sqrt(x * x + z * z); }

  start() {
    this.phase = 'fight';
    this.time = this.roundTime;
    for (const b of [this.p, this.f]) { b.downsRound = 0; b.act = b.last = null; b.guardOn = b.guardLow = false; b.stun = b.daze = b.low = b.counter = 0; b.guard = b.guardMax; b.card = { dmg: 0, landed: 0, downs: 0 }; b.bal = 1; b.coil = ''; b.load = b.held = b.loadT = 0; }
    if (this.round > 1) this.stand(2.7, 0, 0, Math.PI / 4); // out of the corners
    this.ai.reset(0.9); this.queue = []; this.walkIn = 2.2; this.move(0, 0); this.idle = 9;
    this.emit('bell', { round: this.round, start: true });
  }

  // ---- commands from the player -------------------------------------------------
  /** The latest command waits for its turn. A punch asked for while a dodge is still waiting comes after it: step first, then answer. */
  ask(c) { if (this.phase !== 'fight') return; const w = this.queue[0]; this.queue = [...(w && c.k === 'punch' && (w.k === 'side' || w.k === 'pivot' || w.k === 'back') ? [w] : []), { ...c, t: this.clock }]; }
  /** g: the gesture it comes from, if it has a number. swap: the same gesture going on, and this is what it has turned out to be:
   *  it takes the place of the punch that the gesture had started as, if that has not landed yet. */
  punch(type, side = '', swap = false, g = 0) { this.ask({ k: 'punch', type, side, swap, g }); }
  /** The hand for a punch that was asked for without saying which: the one that a dodge has loaded, the one that goes on with a
   *  combination, the other one from the punch before, or the one that opens a combination with it. wish: what an exercise is waiting for. */
  hand(type) {
    const { p, flow } = this, turn = (s) => (p.south ? other(s) : s); if (this.wish) return this.wish; if (p.counter > 0 && p.loaded.length === 1) return p.loaded;
    const F = flow.length && this.clock - flow.t < 1 ? flow : []; let best = null;
    for (const { seq } of book(p)) for (let n = Math.min(F.length, seq.length - 1); n >= 0; n--) if (seq[n].startsWith(type) && seq.slice(0, n).every((x, i) => x === F[F.length - n + i])) { if (!best || n > best.n) best = { n, s: seq[n].slice(-1) }; break; }
    if (best && best.n) return turn(best.s); if (F.length) return other(turn(F.at(-1).slice(-1))); return turn(best ? best.s : type === 'upper' ? 'R' : 'L');
  }
  /** The dodge: a quick step to one side, dir 1 = right. With the feet on their way forwards it goes round the other one. */
  evade(dir) { this.ask({ k: 'side', dir }); }
  pivot(dir) { this.ask({ k: 'pivot', dir }); }
  /** The quick step back: out of reach, and back in with the straight. */
  back() { this.ask({ k: 'back', dir: 0 }); }
  guard(on, low = false) { const p = this.p; if (this.rule === 'bare') on = false; if (on !== p.guardOn || low !== p.guardLow) { if (on && (!p.guardOn || low !== p.guardLow)) p.guardT = 0; p.guardOn = on; p.guardLow = on && low; } }
  /** Where the feet should go: right and forwards, from -1 to 1. It holds until the next one. */
  move(r, f) { const g = this.p.go; if (r || f) this.idle = 0; g.r = r; g.f = f; }
  special() { if (this.p.grit >= 100) this.ask({ k: 'special' }); }
  /** Alternate taps while down; also the timing tap of the signature punch. */
  tap(side) {
    const c = this.count;
    if (this.phase === 'count' && c && c.who === 'p' && !c.up) { c.fill += side !== c.last ? c.gain : c.gain * 0.35; c.last = side; }
    const a = this.p.act;
    if (a && a.k === 'special' && !a.tapped && a.t > 0.25) { a.tapped = true; a.quality = clamp(1 - Math.abs(a.t - a.sweet) / 0.22, 0, 1); this.emit('tapped', { quality: a.quality }); }
  }
  corner(choice) {
    if (this.phase !== 'break') return;
    const p = this.p, f = this.f;
    for (const b of [p, f]) { b.hp = Math.min(b.cap, b.hp + b.max * 0.12); b.stCap = Math.min(b.stMax, b.stCap + b.stMax * 0.15); b.st = Math.min(b.stCap, b.stMax * 0.9); }
    if (choice === 'ice') { p.cap = Math.min(p.max, p.cap + p.max * 0.10); p.hp = Math.min(p.cap, p.hp + p.max * 0.16); }
    if (choice === 'water') { p.st = p.stCap = p.stMax; p.fresh = 1; } else p.fresh = 0;
    if (choice === 'grit') p.grit = Math.min(100, p.grit + 40);
    this.round++;
    this.start();
  }

  // ---- main step -------------------------------------------------------------------
  step() {
    this.clock += DT;
    if (this.phase === 'count') return this.stepCount();
    if (this.phase !== 'fight') return;
    this.time -= DT;
    this.stepInput();
    this.ai.step(); if (this.rule === 'bare') this.f.guardOn = false;
    this.stepBoxer(this.p);
    if (this.phase === 'fight') this.stepBoxer(this.f);
    if (this.phase === 'fight') this.stepLegs();
    if (this.phase === 'fight' && this.time <= 0) this.endRound();
  }

  stepBoxer(b) {
    b.guardT += DT;
    for (const k of ['stun', 'counter', 'open', 'invul', 'streakT', 'chainT', 'armor', 'dodgeT']) if (b[k] > 0) b[k] = Math.max(0, b[k] - DT);
    if (b.streakT === 0) b.streak = 0;
    if (b.chainT === 0) b.chain.length = 0;
    if (b.dodgeT === 0) b.dodges = 0;
    b.daze = Math.max(0, b.daze - 7 * DT);
    b.rest += DT;
    const busy = b.act && b.act.k !== 'hit', d = this.gap;
    if (b.who === 'f') this.gain(b, 1.5 * DT); // every opponent shows his signature sooner or later
    // Breath comes back behind the lines, slowly behind the gloves, and body blows take away some of it for good.
    const rate = (b.rest > 0.45 ? 22 : 3) * b.regen * (b.guardOn ? 0.5 : 1) * (b.fresh ? 1.25 : 1) * (busy ? 0.3 : 1) * (d > 1.75 ? 1.3 : 1) * (b.stride ? 0.7 : 1);
    if (b.rest > 1) b.stCap = Math.min(b.stMax, b.stCap + (d > 1.75 ? 1.6 : 0.7) * b.regen * DT);
    b.st = Math.min(b.stCap, b.st + rate * DT); b.tired = clamp(1.15 - (b.st / b.stMax) * 1.6);
    if (!b.guardOn || b.guardT > 0.8) b.guard = Math.min(b.guardMax, b.guard + (b.guardOn ? 3 : 15) * DT);
    const low = b.guardOn && b.guardLow && !b.stun && !(b.act && (b.act.k === 'punch' || b.act.k === 'special')); b.low += clamp((low ? 1 : 0) - b.low, -DT / 0.16, DT / 0.13);
    // Balance comes back by itself, sooner on still feet; the hand that a punch had wound up lets go.
    b.bal = Math.min(1, b.bal + (WEIGH.back * (b.stride ? 0.7 : 1) * (b.stun > 0 ? 0.35 : 1) * DT) / b.steady);
    if (b.coilT > 0 && (b.coilT -= DT) <= 0) b.coil = '';
    if (b.who === 'p') this.loads(b);
    b.lunge = null;
    const a = b.act; if (a && b.stun <= 0) a.t += DT;
    { const h = leanOf(b, a && b.stun <= 0 && isDodge(a) ? 0 : DT); b.head[0] = h[0]; b.head[1] = h[1]; b.head[2] = h[2]; }
    if (b.stun > 0 || !a) return;
    if (a.k === 'punch' && !a.feint) this.fly(b, a);
    if (a.k === 'special') { const s = span(b, b.foe); b.lunge = a.t < a.hit ? clamp((s.d - 1.12) / Math.max(0.1, a.hit - a.t), -0.8, 1.6) : null; }
    if ((a.k === 'punch' || a.k === 'special') && !a.done && a.t >= a.hit) {
      a.done = true; if (a.feint) this.emit('feint', { who: b.who }); else { if (a.k === 'punch') { b.coil = other(a.side); b.coilK = a.rear ? 1 : 0.7; b.coilT = 0.8; } this.resolve(b, a); } // the trunk has turned: the other hand is the loaded one
    }
    if (b.act === a && a.t >= a.end) {
      b.act = null;
      if (a.gasp) { b.act = { k: 'gasp', t: 0, end: 1.25 }; b.st = b.stMax * 0.12; b.stCap = Math.max(b.stMax * 0.4, b.stCap - b.stMax * 0.05); this.queue = []; this.emit('gasp', { who: b.who }); } else this.emit('ready', { who: b.who });
    }
  }

  /** Gloves kept up gather the next punch: it leaves with more weight, if it leaves soon after they come down. */
  loads(b) {
    const up = b.guardOn && b.stun <= 0 && !(b.act && b.act.k !== 'hit');
    if (up) { const was = b.load; b.held += DT; b.loadT = LOAD.keep; b.load = clamp((b.held - LOAD.from) / (LOAD.full - LOAD.from)); if (was < 1 && b.load >= 1) this.emit('loaded', { who: b.who }); }
    else if (b.loadT > 0 && (b.loadT -= DT) <= 0) b.load = b.held = 0;
  }

  // ---- bodies in space ------------------------------------------------------------------
  /** The head against its place at rest, `dt` seconds from now if nothing new happens: [right, up, forwards]. */
  lean(b, dt = 0) { return leanOf(b, dt); }
  /** Where a target is, or will be: head or body, in metres of the ring. */
  target(b, what, dt = 0) {
    const q = dt ? ahead(b, dt) : b, o = this.lean(b, dt), l = what === 'body' ? bodyOf(o) : o, T = TARGET[what], s = Math.sin(q.yaw), c = Math.cos(q.yaw), k = b.size;
    return { x: q.x + (s * (T.fwd + l[2]) - c * l[0]) * k, y: (T.up + l[1]) * k, z: q.z + (c * (T.fwd + l[2]) + s * l[0]) * k };
  }
  /** A punch on its way: it follows the target and closes the distance until the last stretch, then it goes where it was sent. */
  fly(b, a) {
    const T = a.hit - a.t; if (T <= 0) return;
    if (!a.aim) {
      const q = ahead(b.foe, T), need = clamp(Math.hypot(q.x - b.x, q.z - b.z) - a.best, 0, a.ground); a.speed = Math.min(a.pace, need / Math.max(0.05, T));
      if (T <= a.commit) this.commit(b, a, T);
    }
    if (a.speed > 0.02) { b.lunge = a.speed; a.ground = Math.max(0, a.ground - a.speed * DT); }
  }
  commit(b, a, T) {
    const t = this.target(b.foe, a.type === 'body' ? 'body' : 'head', T), x = t.x - b.x, z = t.z - b.z, far = Math.hypot(x, z) || 1, off = Math.atan2(x, z) - b.yaw, w = clamp(Math.atan2(Math.sin(off), Math.cos(off)), -0.45, 0.45), y = b.yaw + w; // the arm follows the chest: whoever is to one side is out of its reach
    const n = this.target(b.foe, a.type === 'body' ? 'body' : 'head');
    a.dx = Math.sin(y); a.dz = Math.cos(y); a.aim = { x: b.x + a.dx * far, y: t.y, z: b.z + a.dz * far }; a.lead = { x: a.aim.x - n.x, y: a.aim.y - n.y, z: a.aim.z - n.z };
  }

  stepLegs() {
    const { p, f } = this; this.idle += DT; if (p.go.r || p.go.f) { this.idle = 0; this.strolls += DT; }
    const own = { r: p.go.r, f: p.go.f }; if (this.assist && this.idle > 0.5) this.legsAlone(p);
    for (const b of [p, f]) {
      const a = b.act, hold = b.stun > 0 ? 0.45 : !a || (isDodge(a) && a.t > (DODGE[a.k].go?.t ?? 9)) ? 1 : a.k === 'punch' ? (a.done ? 0.55 : 0.35) : a.k === 'gasp' ? 0.45 : a.k === 'special' || a.k === 'hit' ? 0 : 0.25, turn = b.stun > 0 ? 0.4 : a && (a.k === 'punch' || a.k === 'special') && a.aim ? (!a.done ? 0 : a.missed ? 0.25 : 1) : 1; // whoever misses has to find his balance before he can turn
      walk(b, DT, { hold, turn });
      if (b.stepped) { b.stepped = false; this.emit('step', { who: b.who, r: b.pushed.r, f: b.pushed.f }); }
    }
    p.go.r = own.r; p.go.f = own.f;
    const r = collide(p, f, DT); if (r) { shake(this[r.who], 0.25); this.emit('ropes', r); }
  }
  /** Instinct, while the player leaves the feet alone: he comes out after the bell, gives ground towards the middle
   *  of the ring, and does not stay on the ropes. Whoever moves by himself is left in peace. */
  legsAlone(p) {
    const g = p.go, d = this.gap; this.walkIn = Math.max(0, this.walkIn - DT); if (g.r || g.f) return;
    if (this.walkIn > 0) { if (d > 1.72) g.f = 0.55; else this.walkIn = 0; return; }
    if (this.strolls > 1.5 && this.idle < 5) return;
    if (p.act || p.stun > 0 || p.rest < 0.7 || this.f.act?.k === 'punch' || this.f.stun > 0) return;
    const x = (p.x + this.f.x) / 2, z = (p.z + this.f.z) / 2, far = Math.sqrt(x * x + z * z), s = span(p, this.f), k = 0.42 * smooth((far - 0.45) / 0.7); if (k < 0.02) return;
    const back = (x * s.x + z * s.z) / far, side = (x * s.z - z * s.x) / far; // is the middle behind him, or on one side?
    g.f = back > 0 ? -k * back : 0; g.r = k * 1.3 * side;
  }

  throwPunch(b, type, side, opt = {}) {
    const rear = side !== b.lead, base = PUNCH[type][rear ? 'rear' : 'lead'], tired = b.st < b.stMax * 0.18, ready = b.counter > 0 && this.natural(b, type, side) > 1, R = REACH[type];
    const slow = ((tired ? TUNE.tiredSlow : 1) * (ready ? 0.88 : 1)) / b.speed;
    const hit = opt.tell ? opt.tell : base.hit * slow, back = b.who === 'p' && b.go.f < -0.3, load = b.who === 'p' && !opt.feint ? b.load : 0;
    // What it weighs besides the arm: the air left, how well he stands, and whether the punch before has turned the trunk for this hand.
    const w = (WEIGH.breath[0] + (WEIGH.breath[1] - WEIGH.breath[0]) * smooth((b.st / b.stMax - 0.18) / 0.5)) * (WEIGH.feet + (1 - WEIGH.feet) * b.bal) * (b.coil === side ? 1 + WEIGH.twist * b.coilK : b.coil && (rear || type !== 'straight') ? WEIGH.same : 1);
    const a = { k: 'punch', type, side, rear, t: 0, hit, end: hit + base.rec * slow * (opt.rec || 1), done: false, dmg: base.dmg, st: base.st, tired, feint: !!opt.feint, opt, w, load, paid: 0,
      best: R.best[rear ? 1 : 0] * b.size, far: R.far[rear ? 1 : 0] * b.size, ground: back ? 0 : opt.tell ? Math.min(0.62, 1.2 * hit) * b.size : (R.step + (this.assist ? 0.12 : 0) + (ready && b.after === 'back' ? 0.30 : 0)) * b.size, pace: opt.tell ? 1.7 : type === 'straight' ? 3.0 : 2.3, speed: 0, commit: opt.tell ? Math.min(hit - 0.02, opt.commit || this.spec.feet?.commit || 0.30) : SNAP * slow * (1 - b.aim), aim: null, dx: 0, dz: 0 }; // an accurate punch can still be corrected a little later
    b.act = a;
    b.rest = 0;
    b.guardOn = b.who === 'p' ? b.guardOn : false;
    if (!a.feint) { a.paid = Math.min(b.st, base.st * (b.who === 'f' ? 0.7 : 1) * (1 + LOAD.cost * load) * b.costK); b.st -= a.paid; b.stat.thrown++; if (tired) b.stCap = Math.max(b.stMax * 0.4, b.stCap - 0.6); shake(b, 0.05); }
    if (load) { b.load = b.held = b.loadT = 0; if (load > 0.5) b.stat.loaded = (b.stat.loaded || 0) + 1; }
    // Out of breath: the arms drop and you are open for more than a second.
    if (b.who === 'p' && b.st <= 0 && b.stun <= 0) a.gasp = true;
    if (b.who === 'f') this.ai.shaken = 0;
    this.emit('punch', { who: b.who, type, side, rear, hit, feint: a.feint, heavy: !!opt.heavy, pierce: !!opt.pierce, tell: !!opt.tell, commit: a.commit, load, again: !!opt.again });
    if (b.who === 'p') this.ai.reacts(a);
    return a;
  }

  /** Starts a dodge from wherever the head is. Several in a row cost more and more. */
  dodge(b, k, dir) {
    const D = DODGE[k], n = b.dodges, quick = Math.pow(b.speed, 0.5) * (1 - 0.18 * b.tired) / (1 + 0.10 * Math.max(0, n - 1)), from = b.head.slice();
    glide(b); b.act = { k, dir, t: 0, quick, end: D.path[D.path.length - 1][0] / quick, from, dodge: true }; b.last = { k, dir, at: this.clock, quick };
    b.st = Math.max(0, b.st - D.cost * (1 + 0.45 * n) * b.dodgeK); b.dodges = n + 1; b.dodgeT = 0.95; b.rest = Math.min(b.rest, 0.2);
    b.stat.moves[k] = (b.stat.moves[k] || 0) + 1;
    this.emit('dodge', { who: b.who, dir, move: k }); if (b.who === 'p' && k === 'side') this.ai.learn?.('side', dir);
  }

  // ---- contact ------------------------------------------------------------------------
  resolve(b, a) {
    const d = b.foe;
    if (this.phase !== 'fight') return;
    if (a.k === 'special') return this.land(b, d, a, { special: true });
    if (!a.aim) this.commit(b, a, 0);
    const t = this.target(d, a.type === 'body' ? 'body' : 'head'), room = a.far - TARGET[a.type === 'body' ? 'body' : 'head'].fwd * d.size - ((t.x - b.x) * a.dx + (t.z - b.z) * a.dz), m = meet(a, t, room, d.size), s = d.act;
    if (!m.hit) {
      a.missed = true;
      // It was beaten by a move if one was under way: how late it began says how good it was.
      // Whoever is already answering has dodged it all the same.
      const L = d.last, late = L ? this.clock - L.at : 9, step = d.pushed && d.pushed.at < 0.5 ? { k: 'step', t: d.pushed.at, dir: d.pushed.r < 0 ? -1 : 1 } : null, by = isDodge(s) ? s : late < 0.5 ? { ...L, t: late } : step;
      if (by) {
        const perfect = by.k === 'step' ? by.t < 0.24 * d.windowK : by.t * by.quick <= DODGE[by.k].perfect * d.windowK;
        d.stat.dodged++; b.st = Math.max(0, b.st - a.st * 0.25); shake(b, 0.40); // nothing throws a boxer off his feet like the air
        a.end += (perfect ? 0.42 : 0.20) + (a.opt.open || 0);
        if (a.opt.open) b.open = a.opt.open;
        if (d.who === 'p') this.ready(d, perfect ? 1.15 : 0.6, perfect ? 1.5 : 1.2, by.k, by.dir);
        if (perfect) { this.gain(d, by.k === 'step' ? 5 : 9); if (d.who === 'p') b.open = Math.max(b.open, 0.6); }
        if (by.end) by.end = Math.max(by.t + 0.02, Math.min(by.end, by.t + 0.24 / by.quick)); // the head may come back
        if (d.who === 'f') this.ai.dodged(a, by); else this.ai.learn?.('guard', '0');
        return this.emit('slip', { who: d.who, perfect: perfect && d.who === 'p', dir: by.dir, type: a.type, side: a.side, move: by.k, why: m.why });
      }
      a.end += 0.12; b.st = Math.max(0, b.st - a.st * 0.25); b.streak = 0; b.chain.length = 0; shake(b, 0.30);
      return this.emit('whiff', { who: b.who, type: a.type, side: a.side, why: m.why });
    }
    // The gloves of a guard look ahead: from one side they cover little.
    const angle = angleTo(d, b), cover = 1 - smooth((angle - 0.24) / 0.42);
    const guarding = cover > 0.4 && (d.who === 'p' ? d.guardOn && !(s && (s.k === 'punch' || s.k === 'special' || s.k === 'gasp' || isDodge(s))) && !d.stun : this.ai.covers(a));
    if (guarding && !(b.counter > 0 && b.who === 'p')) {
      const low = d.guardLow ? 1 : 0, right = (a.type === 'body') === !!low;
      if (d.who === 'p' && d.guardT < PARRY * d.windowK && !a.opt.pierce && right) {
        d.stat.parried++;
        this.ready(d, 0.85, 1.5, 'parry', a.side === 'L' ? 1 : -1);
        this.gain(d, 6);
        a.end += 0.34;
        b.open = Math.max(b.open, 0.5); shake(b, 0.35); this.ai.learn?.('guard', '0'); // turned aside, his weight goes where the punch went
        return this.emit('parry', { who: d.who, type: a.type, side: a.side, low: !!low });
      }
      if (d.who === 'p') this.ai.learn?.('guard', low ? 'lo' : 'hi'); // what his punch found: he remembers
      const B = BLOCK[a.type], pow = a.dmg * b.power * (a.opt.dmg || 1) * (a.tired ? TUNE.tiredDmg : 1) * (0.4 + 0.6 * m.clean) * a.w * (1 + LOAD.pay * a.load), leak = Math.min(1, (d.who === 'p' ? B.leak[low] : B.leak[a.type === 'body' ? 1 : 0]) + (1 - cover) * 0.6);
      d.guard -= pow * B.wear * (a.opt.pierce ? 99 : 1) * (d.who === 'f' ? 1.15 : 1) * (1 + (LOAD.wear - LOAD.pay) * a.load); shake(b, 0.08);
      d.st = Math.max(0, d.st - pow * 0.5);
      shove(d, a.dx * (0.22 + pow * 0.03), a.dz * (0.22 + pow * 0.03));
      if (d.guard <= 0) {
        d.guard = d.guardMax * 0.6;
        d.guardOn = false; d.bal = Math.min(d.bal, 0.3);
        if (a.opt.pierce) { this.emit('guardbreak', { who: d.who }); return this.land(b, d, a, { m, angle }); }
        d.stun = Math.max(d.stun, d.who === 'p' ? 0.75 * d.steady : 1.25);
        d.act = null; shove(d, a.dx * 0.9, a.dz * 0.9);
        this.gain(b, 10);
        return this.emit('guardbreak', { who: d.who });
      }
      // The wrong guard: it only takes the edge off.
      if (leak > 0.5) return this.land(b, d, a, { m, angle, through: Math.min(1, leak * d.leakK) });
      this.hurt(d, pow * leak * d.leakK, b);
      d.stat.blocked++;
      this.gain(d, 1.5);
      // Hitting gloves slows the puncher down: hammering a closed guard does not pay.
      if (b.who === 'p') { a.end += a.type === 'straight' ? 0.10 : 0.17; b.streak = 0; b.chain.length = 0; }
      this.emit('block', { who: d.who, type: a.type, side: a.side, power: pow, low: !!low, leak, loaded: a.load > 0.5 });
      if (d.who === 'f') this.ai.blocked(a);
      if (d.hp <= 0) this.knockdown(d, a);
      return;
    }
    if (d.invul > 0) { a.end += 0.12; return this.emit('whiff', { who: b.who, type: a.type, side: a.side, why: '' }); }
    if (d.who === 'p') this.ai.learn?.('guard', '0');
    this.land(b, d, a, { m, angle });
  }
  /** After a good defence the next punch is worth more: the most if it is one of those that the move has prepared. */
  ready(b, t, k, move, dir) { const L = LOADS[move]; k *= L.pay; if (b.counter > 0 && b.counterK > k) return; b.counter = t; b.counterK = k; b.loaded = !L.hand ? 'LR' : dir > 0 ? 'R' : 'L'; b.suits = L.punch; b.after = move; }
  /** 1.12 the right hand and the right punch, 0.92 neither, 1 half and half. */
  natural(b, type, side) { const n = b.loaded.includes(side) + b.suits.includes(type); return n === 2 ? 1.12 : n ? 1 : 0.92; }

  land(b, d, a, { special, m = null, angle = 0, through = 1 }) {
    if (this.rule === 'body' && b.who === 'p' && !special && a.type !== 'body') { b.streak = 0; return this.emit('void', { who: d.who, type: a.type, side: a.side }); }
    let k = b.power * (a.opt?.dmg || 1) * (a.tired ? TUNE.tiredDmg : 1) * through * (special ? 1 : a.w), tag = '';
    const winding = d.act && d.act.k === 'punch' && !d.act.done && !d.act.feint, dodging = isDodge(d.act), s = span(b, d), load = special ? 0 : a.load, reel = 1 - d.bal;
    if (b.counter > 0) { k *= b.counterK * (special ? 1 : this.natural(b, a.type, a.side)) * (1 + LOAD.pay * 0.5 * load); b.counter = 0; tag = 'counter'; b.stat.countered++; } else { k *= 1 + LOAD.pay * load; if (winding) { k *= b.who === 'p' ? 1.3 : 1.2; tag = b.who === 'p' ? 'counter' : 'caught'; } }
    let graze = false;
    if (m) {
      // Full on the chin or just a graze, from the right distance or not, with the weight going forwards or away.
      const clean = m.clean + (1 - m.clean) * b.aim, reach = fit(a.type, a.rear, s.d / b.size);
      graze = clean < 0.45; k *= 0.32 + 0.68 * clean; k *= reach + (1 - reach) * b.aim;
      const c = (b.vx - d.vx - d.px) * a.dx + (b.vz - d.vz - d.pz) * a.dz; k *= 1 + clamp((c - 0.35) * 0.12, -0.14, 0.20);
      if (m.into) { k *= a.type === 'upper' ? 1.25 : 1.10; if (dodging && !tag) tag = 'caught'; }
      if (angle > SIDE) k *= 1.15;
    }
    if (d.stun > 0) k *= 1.3;
    if (d.open > 0 && b.who === 'p') k *= 1.12;
    // Combinations of the player: fixed recipes pay more on the last punch.
    b.streak++;
    b.streakT = 1.25;
    b.stat.best = Math.max(b.stat.best, b.streak);
    k *= 1 + Math.min(0.4, (b.streak - 1) * 0.06);
    let combo = null;
    if (b.who === 'p' && !special) {
      b.chain.push(`${a.type} ${b.south ? other(a.side) : a.side}`);
      b.chainT = 1.0;
      if (b.chain.length > 4 && !b.recipes.some((r) => r.seq.length >= b.chain.length)) b.chain.shift();
      for (const c of book(b)) if (c.seq.length <= b.chain.length && c.seq.every((x, i) => x === b.chain[b.chain.length - c.seq.length + i]) && (!combo || c.seq.length > combo.seq.length)) combo = c;
      if (combo) { k *= 1 + (combo.bonus - 1) * b.comboK; b.stat.combos++; this.gain(b, 2 + combo.seq.length * 2); this.combosSeen[combo.id] = (this.combosSeen[combo.id] || 0) + 1; }
    }
    if (d.who === 'f') k *= this.ai.wall > 0 ? 0.35 : 1;
    const dmg = (special ? 24 + 14 * (a.quality ?? 0.35) : a.dmg) * k * (0.94 + this.rnd() * 0.12);
    const body = a.type === 'body';
    b.stat.landed++; b.card.landed++;
    b.stat.dmg += dmg; b.card.dmg += dmg;
    if (a.type !== 'straight') b.stat.power++;
    if (body) { d.st = Math.max(0, d.st - dmg * 2.6); d.stCap = Math.max(d.stMax * 0.4, d.stCap - dmg * 1.1); d.st = Math.min(d.st, d.stCap); }
    this.hurt(d, dmg * (body ? 0.85 : 1), b, body ? 0.6 : 0.36);
    if (!body) d.daze += ((dmg * (a.type === 'straight' ? 0.8 : 1.15)) / d.chin) * (1 + 0.25 * reel) * (1 + b.aim); // and finds the point of the chin
    // Grit follows the share of health taken, so long fights do not hand out more of it.
    if (!special) this.gain(b, (dmg / d.max) * 190);
    this.gain(d, (dmg / d.max) * 80);
    if (this.ai.wall > 0 && d.who === 'f') this.ai.wallHit = true;
    const power = clamp(dmg / 13, 0.12, 1.3), strong = dmg > 7.5 || special || !!combo;
    // The blow carries the body away: back for a straight, to the side for a hook.
    if (!a.dx && !a.dz) { a.dx = s.x; a.dz = s.z; }
    // Whoever is caught off his feet goes farther; and every blow taken has to be stood up to again.
    { const v = (special ? 2.3 : 0.20 + power * 0.85) * (1 + 0.5 * reel), h = a.type === 'hook' ? (a.side === 'L' ? 1 : -1) * 0.75 : 0, f = a.type === 'hook' ? 0.6 : a.type === 'upper' ? 0.6 : 1; shove(d, v * (a.dx * f - a.dz * h), v * (a.dz * f + a.dx * h)); }
    shake(d, 0.12 + 0.34 * power); if (through >= 1) d.load = d.held = d.loadT = 0;
    // Being hit breaks whatever the target was doing, unless it is set to walk through it.
    let tough = graze && !strong;
    if (d.who === 'f') tough = this.ai.took(b, a, { dmg, tag, winding, special, tough });
    if (!tough) {
      d.act = { k: 'hit', t: 0, end: (d.who === 'p' ? 0.20 : 0.26) + (strong ? 0.16 : 0), type: a.type, side: a.side };
      if (d.who === 'f') this.ai.stopped();
    }
    this.emit('hit', { who: d.who, by: b.who, type: a.type, side: a.side, rear: a.rear, dmg, power, tag, combo: combo && combo.name, streak: b.streak, special: !!special, body, quality: a.quality, graze, angle: angle > SIDE, guarded: through < 1, loaded: load > 0.5, reel });
    if (d.who === 'p' && ++this.taken > this.max) return this.finish('f', 'COLPI');
    if (d.hp <= 0) return this.knockdown(d, a, special);
    if (!body && d.daze > 24 && d.stun <= 0) { d.stun = d.who === 'p' ? 0.9 * d.steady : 1.6; d.daze = 6; d.bal = Math.min(d.bal, 0.15); d.act = null; shove(d, a.dx * 0.8, a.dz * 0.8); d.guardOn = d.who === 'p' && d.guardOn; if (d.who === 'f') this.ai.plan = []; this.emit('stun', { who: d.who }); }
  }

  hurt(d, x, by, scar = 0.3) { d.hp -= x; d.cap = Math.max(d.max * 0.25, d.cap - x * scar); }
  gain(b, x) { const was = b.grit; b.grit = Math.min(100, b.grit + x * b.gritRate); if (was < 100 && b.grit >= 100) this.emit('grit', { who: b.who }); }

  // ---- knockdowns and the count ----------------------------------------------------------
  knockdown(d, a, special) {
    const b = d.foe;
    d.hp = 0; d.downs++; d.downsRound++; d.act = null; d.stun = 0; d.daze = 0; d.guardOn = false; d.low = 0;
    b.card.downs++;
    b.act = null;
    this.queue = []; this.ai.quiet();
    this.phase = 'count';
    const tko = d.downsRound >= 3 || this.rule === 'sudden';
    // How hard it is to beat the count.
    let up = 99;
    if (d.who === 'f') { const will = this.spec.heart * (1.35 - d.downs * 0.38) - (special ? 0.12 : 0); up = this.rnd() < will ? 3.5 + this.rnd() * 5 : 99; }
    this.count = { who: d.who, t: 0, n: 0, fill: 0, last: '', gain: [0.075, 0.058, 0.044, 0.034][Math.min(3, d.downs - 1)], up: false, at: up, tko, delay: 1.7 };
    this.emit('knockdown', { who: d.who, type: a.type, side: a.side, special: !!special, tko, power: 1 });
  }

  stepCount() {
    const c = this.count, d = c.who === 'p' ? this.p : this.f;
    c.t += DT;
    if (c.up) { if (c.t > c.back) this.resume(d); return; }
    if (c.tko && c.t > 2.6) return this.finish(d.foe.who, 'TKO');
    if (c.who === 'p') { c.fill = Math.max(0, c.fill - (0.05 + d.downs * 0.03) * DT); if (c.fill >= 1 && c.t > c.delay) return this.rise(c, d); }
    const n = Math.floor((c.t - c.delay) / 0.95) + 1;
    if (n > c.n && c.t > c.delay) { c.n = n; if (n <= 10) this.emit('count', { n, who: c.who }); }
    if (c.who === 'f' && !c.tko && c.t > c.delay + c.at * 0.95) return this.rise(c, d);
    if (c.n >= 10 && c.t > c.delay + 9.8 * 0.95) this.finish(d.foe.who, 'KO');
  }
  rise(c, d) { c.up = true; c.back = c.t + 1.7; this.emit('getup', { who: c.who, n: c.n }); d.hp = 1; }
  resume(d) {
    const k = [0.52, 0.40, 0.30, 0.24][Math.min(3, d.downs - 1)], s = span(d, d.foe), far = 1.9 - s.d;
    d.cap = Math.max(d.cap, d.max * 0.34);
    d.hp = Math.min(d.cap, d.max * k);
    d.st = Math.min(d.stCap, d.stMax * 0.75); d.invul = 0.8;
    d.foe.act = null;
    if (far > 0) this.put(d.foe.who, clamp(d.foe.x + s.x * far, -2.4, 2.4), clamp(d.foe.z + s.z * far, -2.4, 2.4)); // he waited farther away
    this.phase = 'fight';
    this.count = null;
    this.ai.wait = 1.1; this.walkIn = 1.5;
    this.emit('resume', {}); this.face();
  }

  endRound() {
    const p = this.p, f = this.f, s = (b, w) => b.card.dmg * w[0] + b.card.landed * w[1] + b.card.downs * 30;
    // Three judges with different tastes: damage, volume, a bit of both.
    const judges = [[1, 0.4], [0.5, 2.0], [0.8, 1.2]].map((w) => {
      const a = s(p, w), b = s(f, w), even = Math.abs(a - b) < 3;
      let pa = 10, pb = 10;
      if (!even) { if (a > b) pb = 9; else pa = 9; }
      pb -= Math.min(2, p.card.downs); pa -= Math.min(2, f.card.downs);
      return [Math.max(6, pa), Math.max(6, pb)];
    });
    this.cards.push(judges);
    this.emit('bell', { round: this.round, start: false });
    p.act = f.act = null; p.guardOn = f.guardOn = false; p.stun = f.stun = 0; this.queue = []; this.ai.quiet();
    if (this.round >= this.rounds) return this.rule === 'blitz' ? this.finish('f', 'TEMPO') : this.decision();
    this.phase = 'break';
  }
  decision() {
    const tot = [0, 1, 2].map((j) => this.cards.reduce((a, r) => [a[0] + r[j][0], a[1] + r[j][1]], [0, 0]));
    const v = tot.reduce((a, [x, y]) => a + Math.sign(x - y), 0);
    this.totals = tot;
    this.finish(v > 0 ? 'p' : v < 0 ? 'f' : null, 'PUNTI');
  }
  finish(winner, how) {
    this.phase = 'over';
    this.result = { winner, how, round: this.round, time: this.roundTime - this.time, totals: this.totals || null };
    this.emit('over', this.result);
  }

  // ---- player input: a command is kept for a moment so chains feel fluid ---------------
  stepInput() {
    const c = this.queue[0], p = this.p;
    if (!c || p.stun > 0) return;
    if (this.clock - c.t > 0.32) { this.queue.shift(); return; }
    const a = p.act, move = c.k === 'side' || c.k === 'pivot' || c.k === 'back';
    // The same gesture, going on: what it has turned out to be takes the place of what it had started as, as long as that has not
    // landed. If it has, the gesture has had its punch.
    let swap = false;
    if (c.k === 'punch' && c.swap && c.g) {
      if (a && a.k === 'punch' && a.g === c.g && !a.done && !a.gasp) { swap = true; p.st = Math.min(p.stCap, p.st + a.paid); p.stat.thrown--; p.bal = Math.min(1, p.bal + 0.05); p.load = a.load; this.ai.forget(); if (this.flow.g === c.g) this.flow.pop(); }
      else if (this.sentG === c.g) { this.queue.shift(); return; }
    }
    const side = c.k === 'punch' ? c.side || this.hand(c.type) : '';
    if (a && !swap) {
      if (a.k === 'special' || a.k === 'gasp' || a.gasp) return;
      if (a.k === 'punch') {
        // A punch not yet sent gives way to a dodge.
        if (!a.done && move && !a.aim) { p.st = Math.min(p.stCap, p.st + a.paid * 0.5); p.stat.thrown--; } else if (!(a.done && a.t > a.hit + (a.end - a.hit) * (move ? 0.2 : side && side !== a.side ? 0.34 : 0.72))) return;
      }
      if (isDodge(a) && a.t * a.quick < DODGE[a.k][move ? 'again' : 'free']) return;
      if (a.k === 'hit' && a.t < a.end * (move ? 0.5 : 0.8)) return;
    }
    this.queue.shift();
    if (c.k === 'punch') {
      if (isDodge(a)) glide(p); this.throwPunch(p, c.type, side, swap ? { again: true } : {}).g = c.g || 0; this.sentG = c.g || 0;
      if (this.clock - (this.flow.t || 0) > 1) this.flow.length = 0; this.flow.push(`${c.type} ${p.south ? other(side) : side}`); if (this.flow.length > 4 && !p.recipes.some((r) => r.seq.length >= this.flow.length)) this.flow.shift(); this.flow.t = this.clock; this.flow.g = c.g || 0;
    }
    if (move) this.dodge(p, c.k === 'side' && p.go.f > 0.55 && this.gap < 1.8 ? 'pivot' : c.k, c.dir);
    if (c.k === 'special') {
      p.grit = 0;
      p.act = { k: 'special', type: 'upper', side: other(p.lead), rear: true, t: 0, hit: 1.05, sweet: 0.80, end: 1.6, done: false, dmg: 0, opt: {}, dx: 0, dz: 0 };
      p.invul = 1.7;
      this.f.act = null; this.ai.quiet(); this.ai.wait = 1.6; this.f.guardOn = false;
      this.emit('special', { who: 'p', hit: 1.05, sweet: 0.80 });
    }
  }
}
