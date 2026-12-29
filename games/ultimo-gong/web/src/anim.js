// Turns the state of the simulation into motion: punches built on a kinetic chain,
// footwork that plants and steps, spring reactions, falls and get-ups.
import * as THREE from 'three';
import { CH, NCH, newPose } from './rig.js';
import { POSE, STRIKE, STYLE } from './poses.js';
import { Ragdoll } from './ragdoll.js';
import { Getup } from './getup.js';
import { AIR, headPath, isDodge, LOW, turnOf } from './moves.js';
import { MOVES } from './specials.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const outCubic = (x) => 1 - (1 - clamp(x)) ** 3;
const inQuad = (x) => clamp(x) ** 2;
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), goal = new THREE.Vector3(), mid = new THREE.Vector3(), cheek = new THREE.Vector3();
const HANDS = [], ARMS = ['cla', 'han', 'dir', 'dor', 'pol']; // channels of the arms
for (const s of 'LR') for (const k of ARMS) for (let i = 0; i < (k === 'cla' ? 2 : 3); i++) HANDS.push(CH[k + s] + i);

// Which part of the chain moves when: hips first, fist last (fractions of the strike).
const LAG = new Float32Array(NCH).fill(0);
for (const [k, n, l] of [['pel', 3, -0.55], ['pelR', 3, -0.55], ['spn', 3, -0.25], ['hed', 3, -0.2]]) for (let i = 0; i < n; i++) LAG[CH[k] + i] = l;
for (const s of 'LR') for (const [k, n, l] of [['foo', 3, -0.6], ['hee', 2, -0.6], ['cla', 2, -0.1]]) for (let i = 0; i < n; i++) LAG[CH[k + s] + i] = l;
// A hook is a turn: nothing stops when the glove lands. How far ahead of it each part is, in fractions of the swing: the foot, the hips, the chest.
const LEAD = LAG.map((l) => (l < -0.5 ? 0.36 : l < -0.15 ? 0.14 : 0));
const SHOULDER = { L: [0.27, -0.07], R: [0.31, 0.08] }, BENT = 0.50; // m: where the shoulder is when a hook lands, forwards and out to its side, lead and rear; and how far from it the glove is, with the elbow at a right angle or a little more
const LONG = 0.56; // m: how long the arm of a straight is when it lands, from the shoulder to the knuckles, if there is room for it: it is 0.65 altogether
const SKULL = 0.135; // m: from the middle of a head to the middle of a glove that touches it
/** From a through b (u = 1) to c (u = 1 + q), without slowing down in the middle. */
const through = (u, q, a, b, c) => {
  if (u <= 0) return a; if (u >= 1 + q) return c; const d = b - a, e = (c - b) / q, m = d * e > 0 ? Math.sign(d) * Math.min(Math.abs(d), Math.abs(e)) * 1.5 : 0;
  if (u < 1) return a + u * u * (d * (3 - 2 * u) - m * (1 - u)); u = (u - 1) / q; return b + u * u * (3 - 2 * u) * (c - b) + m * q * u * (1 - u) ** 2;
};

/** Damped spring on a vector. */
class Spring {
  constructor(target, k, c) { this.x = target; this.v = new THREE.Vector3(); this.k = k; this.c = c; }
  kick(x, y, z) { this.v.x += x; this.v.y += y; this.v.z += z; }
  step(dt) {
    for (let n = Math.ceil(dt / 0.008), h = dt / n; n > 0; n--) {
      this.v.addScaledVector(this.x, -this.k * h).multiplyScalar(Math.exp(-this.c * h));
      this.x.addScaledVector(this.v, h);
    }
  }
}

const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Offset of the head of boxer b, `rem` seconds after the last step of the rules. In the gym there are no rules: only the move. */
const headNow = (b, rem) => {
  const a = b.act, L = (b.low || 0) * (b.human === false ? 0.6 : 1), rest = [LOW.lat * L, LOW.up * L, LOW.fwd * L];
  return isDodge(a) && !(b.stun > 0) ? headPath(a.k, a.dir, (a.t + rem) * (a.quick || 1), a.from || [0, 0, 0], rest, b.slipK ?? 1) : b.head || rest;
};
/** A finishing move is a string of blows: which one is under way t seconds into it, and that one as if it were a punch by itself. */
const turnTo = (B, i) => (i ? B[i - 1].t + Math.min(0.16, (B[i].t - B[i - 1].t) * 0.4) : 0);
const beatOf = (a, rem = 0) => { let i = 0; while (i < a.beats.length - 1 && a.t + rem > turnTo(a.beats, i + 1)) i++; return i; };
const partOf = (a, t, b) => { const B = a.beats, i = beatOf({ beats: B, t }), q = B[i], from = turnTo(B, i), rear = q.hand !== 'lead', last = i === B.length - 1; return { ...a, t: t - from, hit: q.t - from, end: last ? a.end - from : q.t - from + 0.6, type: q.type, rear, side: rear ? (b.lead === 'L' ? 'R' : 'L') : b.lead, pose: q.pose }; };
const SHOW = new Set(['win', 'roar', 'pose']); // held for the public: feet closer, muscles hard
export class Animator {
  constructor(fighter, { south = false, style = 'default', seed = 0 } = {}) {
    this.f = fighter;
    this.rig = fighter.rig;
    this.style = STYLE[style] || STYLE.default;
    this.g = south ? -1 : 1;
    this.rig.root.mirror = this.g;
    this.P = newPose();
    this.T = newPose();
    this.off = newPose(); this.ov = newPose(); this.od = newPose(); this.pre = newPose(); this.pv = newPose(); // blend between two actions
    this.offT = 1; this.offD = 0.14;
    this.P.set(this.style.pose); this.pre.set(this.style.pose);
    this.key = 'ready';
    this.t = seed * 3.7;
    this.base = { x: 0, z: 0, yaw: 0 };
    this.lunge = 0; this.lu0 = 0; this.push = { x: 0, z: 0, vx: 0, vz: 0 };
    const S = this.rig.spring;
    this.sp = { hed: new Spring(S.hed, 210, 13), spn: new Spring(S.spn, 150, 12), pel: new Spring(S.pel, 130, 11) };
    this.feet = { L: { x: 0, z: 0, yaw: 0, t: 1, lift: 0 }, R: { x: 0, z: 0, yaw: 0, t: 1, lift: 0 } };
    this.pain = 0; this.effort = 0; this.mouth = 0; this.blinkT = 1 + seed; this.blink = 0;
    this.sm = {}; this.guardK = 0; this.lowK = 0; this.openK = 0; this.tired = 0; this.spentK = 0; this.eyes = 0;
    this.beat = this.t * (this.style.rate || 1.6); this.breath = this.t * 2.2; this.calm = 1; this.idle = 1; this.reel = 0; // where the legs and the lungs are in their rhythm: added up picture by picture, see update()
    this.hold = null;     // forced pose: win, sit, pose, or an array of channels
    this.still = null;    // what lives on top of the poses that are held for long, if somebody has given him one: see still.js
    this.hop = 0;         // both feet off the floor (metres), for the rope
    this.tread = null;    // running: how far above the floor each foot is { L, R }, lead and rear; the rest of the stride is in hold
    this.fall = null;     // knockdown in progress
    this.aimPos = new THREE.Vector3(); this.arcAt = new THREE.Vector3(); this.aimW = this.aimH = 0; this.aimSide = 'L'; this.near = this.aside = this.slant = this.across = 0; this.tow = null; this.sent = new THREE.Vector3(); this.gone = false; this.met = null; // where the glove goes, and where the punch was sent
    this.wasAct = null;
    this.squash = { L: 0, R: 0 };
    this.rnd = dice(seed * 7919 + 17);
    this.vel = { x: 0, z: 0 };                       // speed of the body over the floor, smoothed
    this.sup = { x: 0, z: 0 }; this.wt = 0; this.rock = 0; // the hips over the feet; weight: -1 rear foot, +1 lead foot
    this.next = null;                                // the foot that has to follow the one that just stepped
    this.bob = { t: 1, d: 1, x: 0, y: 0, wait: 1 + seed * 0.6 }; // small moves of the head between one action and the next
    this.lag = new THREE.Vector3(); this.lagS = new Spring(this.lag, 260, 15); this.was = new THREE.Vector3(); this.wasV = new THREE.Vector3(); this.wasOk = 0;
    this.hem = new THREE.Vector3(); this.hemS = new Spring(this.hem, 120, 8); this.hip = new THREE.Vector3(); this.hipV = new THREE.Vector3(); // the trunks swing too
    this.ten = { L: 0, R: 0 };                       // tension of the muscles, lead and rear side
    this.air = 0;                                    // breath in the chest
    this.thrust = 0;                                 // both gloves push the other one away: 1 when it starts
    this.loadK = 0;                                  // the weight gathered behind the gloves for the next punch
    this.swatT = 0; this.swatC = 'L';                // a glove that turns a punch aside: 1 when it starts, and which one
  }

  place(x, z, yaw) {
    Object.assign(this.base, { x, z, yaw });
    this.push.x = this.push.z = this.push.vx = this.push.vz = 0; this.lunge = this.across = 0; this.tow = null;
    for (const s of 'LR') { const i = this.ideal(s, x, z, yaw); Object.assign(this.feet[s], i, { t: 1, lift: 0 }); }
    this.lastX = x; this.lastZ = z; this.vel.x = this.vel.z = this.sup.x = this.sup.z = 0; this.wt = 0; this.next = null; this.wasOk = 0;
  }
  /** The picture changes, and in the new one he already is what he has to be: nothing is left of the pose from before. */
  cut() { this.pre.set(typeof this.hold === 'string' ? POSE[this.hold] : this.hold || this.style.pose); this.pv.fill(0); }

  /** Where a foot belongs for a given body position. s = anatomical side. */
  ideal(s, x, z, yaw) {
    const lead = (s === 'L') === (this.g > 0), k = this.rig.scale, c = Math.cos(yaw), n = Math.sin(yaw);
    const wide = SHOW.has(this.hold) ? 0.8 : 1;
    const fx = (lead ? 0.135 : -0.155) * this.g * k, fz = (lead ? 0.25 : -0.21) * k * wide, fy = (lead ? -0.32 : -0.95) * this.g;
    return { x: x + fx * c + fz * n, z: z - fx * n + fz * c, yaw: yaw + fy };
  }

  /** Reaction to something that happened to this boxer. */
  react(e) {
    const from = e.side === 'L' ? 1 : -1; // glove comes from this side of the target (his right for a left glove)
    const p = e.power ?? 0.4, S = this.sp;
    if (e.ev === 'hit') {
      const k = 5 + 12 * Math.min(1.2, p);
      if (e.type === 'straight') { S.hed.kick(-1.05 * k, from * 0.25 * k, from * -0.10 * k); S.spn.kick(-0.42 * k, from * 0.20 * k, 0); S.pel.kick(0, 0, -0.10 * k); }
      // A hook: the jaw goes first and the head turns round it, there and then; the neck pulls the shoulders after it, and they the hips (see pull).
      if (e.type === 'hook') { S.hed.kick(-0.12 * k, from * 1.60 * k, from * 0.20 * k); if (this.tow) this.pull(); this.tow = { t: 0.045, from, k, push: 0.10 + p * 0.34 }; }
      S.hed.c = e.type === 'hook' ? 19 : 13; S.spn.c = e.type === 'hook' ? 15 : 12; // it comes back with its own weight: a neck is not rubber
      if (e.type === 'upper') { S.hed.kick(-1.55 * k, 0, from * 0.2 * k); S.spn.kick(-0.62 * k, 0, 0); S.pel.kick(0, 0.05 * k, -0.10 * k); }
      if (e.type === 'body') { S.spn.kick(0.95 * k, from * 0.15 * k, -from * 0.15 * k); S.hed.kick(0.45 * k, 0, 0); S.pel.kick(0, -0.05 * k, -0.17 * k); }
      this.shove((0.12 + p * 0.38) * (e.type === 'hook' ? 0.5 : 1)); // the rest of the push is in the rules: it moves the feet
      this.pain = Math.max(this.pain, 0.45 + p * 0.6);
      this.mouth = Math.max(this.mouth, 0.35 + p * 0.6);
      this.blink = 1;
    }
    if (e.ev === 'block' && e.type === 'hook') { // on the glove and the forearm of that side: they come in, and he goes with them
      S.hed.kick(-0.3, from * 0.9, -from * 0.8); S.spn.kick(-0.35, from * (1.5 + p), -from * (1.4 + p)); S.pel.kick(from * 0.30, 0, -0.05); this.lagS.kick(from * 1.1, 0, -0.3); this.shove(0.05, from * (0.14 + p * 0.10)); this.blink = 0.7;
    } else if (e.ev === 'block') { S.spn.kick(-1.2 - p * 0.10, from * 0.6, 0); S.hed.kick(-0.8, 0, 0); this.shove(0.10); this.blink = 0.7; }
    if (e.ev === 'parry') { this.met = this.wasAct; S.spn.kick(1.3, -from * 2.6, from * 0.5); S.hed.kick(0.5, -from * 0.8, 0); S.pel.kick(-from * 0.05, 0, 0.05); } // his punch is turned aside, and he goes after it
    if (e.ev === 'guardbreak') { S.spn.kick(-4.5, 0, 0); S.hed.kick(-5, 0, 0); this.shove(0.4); this.pain = 0.8; }
  }
  /** The blow comes back through the arm that threw it. met: the punch that has found a glove, and does not go through it. */
  recoil(e) {
    if (e.ev === 'block') this.met = this.wasAct;
    const k = 2 + 4 * Math.min(1.2, e.power ?? 0.4), s = e.side === 'L' ? 1 : -1, S = this.sp; // his left arm is on +x
    S.spn.kick(-0.22 * k, s * (e.type === 'hook' ? -0.28 : 0.20) * k, 0); S.pel.kick(0, 0, -0.035 * k); S.hed.kick(0.10 * k, 0, 0);
  }
  /** Pushed back, and to a side (+ is his left). */
  shove(s, side = 0) { const n = Math.sin(this.base.yaw) * 1.6, c = Math.cos(this.base.yaw) * 1.6; this.push.vx += side * c - n * s; this.push.vz -= side * n + c * s; }
  /** The body follows a head that a hook has turned, a moment later. */
  pull() { const { from, k, push } = this.tow, S = this.sp; this.tow = null; S.hed.kick(0, 0, -from * 0.72 * k); S.spn.kick(-0.05 * k, from * 0.66 * k, -from * 0.38 * k); S.pel.kick(from * 0.08 * k, 0, -0.03 * k); this.shove(0, from * push); }
  /** Turning a punch aside: the glove of the side it comes to goes to meet it, a short pat forwards and across. */
  swat(e) { this.swatT = 1; this.swatC = (e.side === 'L' ? 1 : -1) * this.g > 0 ? 'R' : 'L'; this.swatLow = !!e.low; this.sp.spn.kick(-0.5, 0, 0); }

  /** Knockdown: hands the body over to physics. */
  drop(e, power = 1) {
    const from = e.side === 'L' ? 1 : -1, y = this.base.yaw, c = Math.cos(y), n = Math.sin(y);
    const back = e.type === 'body' ? -0.5 : e.type === 'hook' ? 1.0 : e.type === 'upper' ? 2.1 : 1.9;
    const side = e.type === 'hook' ? from * 2.0 : from * 0.35, up = e.type === 'upper' ? 1.5 : 0.1;
    this.fall = { rag: new Ragdoll(this.rig), t: 0, up: 0, stiff: e.type === 'body' ? 0.12 : e.type === 'hook' ? 0.20 : 0.42 };
    // local +x (his left) and +z (forward) to world
    this.fall.rag.kick((side * c - back * n) * power, up * power, (-side * n - back * c) * power, this.fall.stiff);
    this.pain = 1; this.blink = 1; this.tow = null;
    this.hold = null;
  }
  /** On his feet in dur seconds, where the body lies, facing the same way as before. */
  rise(dur = 1.5) {
    const F = this.fall; if (!F) return; const { x, z } = F.rag.at('pelvis'); Object.assign(F, { up: 1e-4, dur, x, z }); this.place(x, z, this.base.yaw);
  }
  /** Under the poster: he falls, comes to and gets up once for nobody to see. Code that has never run is slow the first time, and a count is no moment to wait for it. The rig and the place are put right by whoever calls. */
  rehearse() {
    const { hold, pain, blink, tow } = this, c = { who: 'p', t: 1.7, fill: 1 }; this.drop({ type: 'straight', side: 'L' }); for (let i = 0; i < 200; i++) this.fall.rag.tick(1 / 120); for (let i = 0; i < 60; i++) this.fallUpdate(0.05, c, c); this.rise(); this.fallUpdate(0.05); Object.assign(this, { hold, pain, blink, tow, fall: null });
  }

  update(dt, b, foe, opt = {}) {
    this.t += dt;
    let a = b && b.act; const was = this.wasAct, down = foe && foe.fall && !foe.fall.up; // the punch that knocks him down goes all the way round, though for the rules it is over when he falls
    if (!a && b && down && was && was.k === 'punch' && was.t < was.end && !this.hold && !this.fall) { if (was !== this.after) { this.after = this.wasAct = { ...was }; if (this.met === was) this.met = this.after; } a = this.after; a.t += dt; }
    const { T, rig } = this, act = a && (a.k === 'punch' || a.k === 'special') ? a : null, G = POSE;
    // ---- expressions of the state: guard, fatigue
    const ease = (cur, to, sp) => cur + (to - cur) * (1 - Math.exp(-sp * dt));
    const soft = (n, to, sp) => { const e = Math.exp(-sp * dt), d = this[n] - to, q = this.sm[n] || 0, u = (q + sp * d) * dt; this.sm[n] = (q - sp * u) * e; this[n] = to + (d + u) * e; }; // starts and ends gently
    const guardOn = b && b.guardOn && !(a && a.k !== 'hit');
    soft('guardK', guardOn && !b.guardLow ? 1 : 0, guardOn ? 40 : 24);
    soft('lowK', guardOn && b.guardLow ? 1 : 0, guardOn ? 40 : 24);
    soft('openK', b && (b.open > 0 || (b.who === 'f' && !guardOn && !act)) ? 1 : 0, 16);
    soft('loadK', b && b.load > 0 && !act ? b.load : 0, act ? 20 : 9);
    this.eyes = ease(this.eyes, foe && b && !this.fall && !foe.fall ? clamp(foe.rig.anchor.head.y - rig.anchor.head.y, -0.15, 0.13) : 0, 2.2);
    this.tired = ease(this.tired, Math.max(b ? clamp(1.15 - b.st / b.stMax * 1.6) : 0, this.still?.kind ? this.still.worn : 0), 2);
    soft('spentK', b && b.spent > AIR.again - AIR.spent && !a && !guardOn ? 1 : 0, a || guardOn ? 14 : 6); // out of air he sags, and straightens up as soon as he is asked for something

    // ---- which pose should the body be in?
    const key = this.hold || (a ? (isDodge(a) ? a.k : a.k === 'hit' ? 'hit' : 'act') : b && b.stun > 0 ? 'stun' : 'ready');
    const seg = act && act.beats ? beatOf(act, (opt.rem || 0)) : 0, fresh = a !== this.wasAct || key !== this.key || seg !== this.seg; this.seg = seg; // every blow of a finishing move is a punch of its own
    if (this.hold) T.set(typeof this.hold === 'string' ? G[this.hold] : this.hold);
    else if (!a && b && b.stun > 0) T.set(G.stun);
    else {
      T.set(this.style.pose);
      // Nobody covers his own sight: the guard goes where the other one's eyes are, lower against a short boxer, higher against a tall one.
      T[CH.hanL + 1] += this.eyes * 0.55; T[CH.hanR + 1] += this.eyes * 0.25;
      if (this.openK > 0.01) this.mix(T, G.open, this.openK * (b && b.open > 0 ? 1 : 0.45));
      if (this.guardK > 0.01) this.mix(T, G.high, this.guardK);
      if (this.lowK > 0.01) this.mix(T, G.low, this.lowK, HANDS); // the head comes with it, below
      if (this.tired > 0.05 && !act) { T[CH.hanL + 1] -= 0.05 * this.tired; T[CH.hanR + 1] -= 0.05 * this.tired; T[CH.spn] += 0.10 * this.tired; }
      if (this.spentK > 0.01) this.mix(T, G.gasp, this.spentK * 0.55);
      // Gathering a punch: he sits on his legs, the trunk winds up behind the gloves, the shoulders come up.
      if (this.loadK > 0.01) { const k = this.loadK; T[CH.pel + 1] -= 0.030 * k; T[CH.pel + 2] -= 0.012 * k; T[CH.spn] += 0.06 * k; T[CH.pelR + 1] -= 0.10 * k; T[CH.spn + 1] -= 0.06 * k; T[CH.claL] += 0.035 * k; T[CH.claR] += 0.035 * k; T[CH.heeR] += 0.10 * k; }
      if (this.swatT > 0) { this.swatT = Math.max(0, this.swatT - dt / 0.27); const k = Math.sin(Math.PI * Math.min(1, (1 - this.swatT) * 1.5)), H = CH['han' + this.swatC], in_ = this.swatC === 'L' ? -1 : 1; T[H] += in_ * 0.055 * k; T[H + 1] -= (this.swatLow ? 0.01 : 0.04) * k; T[H + 2] += 0.14 * k; T[CH.spn + 1] += in_ * 0.10 * k; T[CH['cla' + this.swatC] + 1] += 0.10 * k; }
    }
    if (this.thrust > 0) { this.thrust = Math.max(0, this.thrust - dt / 0.42); this.mix(T, G.push, Math.sin(Math.PI * Math.min(1, (1 - this.thrust) * 1.6 + 0.15)) ** 1.2 * (this.thrust > 0 ? 1 : 0)); }
    let lunge = 0; this.slant = 0; this.round = false;
    this.aimW = this.aimH = 0; this.arcAt.set(0, 0, 0);
    this.rem = a && a === this.after ? 0 : opt.rem || 0;
    if (act) lunge = this.punchPose(T, act, b, foe, fresh, dt);
    if (b && !this.hold) this.leanTo(T, headNow(b, this.rem), a);
    // Inertial blend: a new action starts from the pose and from the speed of the old one, and the difference melts away.
    const Q = this.pre, V = this.pv, O = this.off, W = this.ov, D = this.od;
    if (fresh) {
      const d = act ? (act.beats && seg ? 0.09 : Math.min(0.14, act.hit * 0.5)) : isDodge(a) ? 0.07 : this.hold ? (this.holdD ?? 0.45) : a && a.k === 'hit' ? 0.11 : 0.24;
      for (let i = 0; i < NCH; i++) { const x = (O[i] = Q[i] - T[i]), q0 = (W[i] = clamp(V[i], -9, 9)); D[i] = x * q0 < 0 ? Math.max(0.03, Math.min(d, (-5 * x) / q0)) : d; }
      this.offT = 0; this.offD = d;
    }
    this.offT += dt;
    const on = this.offT < this.offD, idt = 1 / Math.max(dt, 1e-3);
    for (let i = 0; i < NCH; i++) {
      let x = T[i];
      if (on && this.offT < D[i]) { const d = D[i], u = this.offT / d, x0 = O[i], v0 = W[i] * d; x += x0 + u * (v0 + u * u * (-(12 * v0 + 20 * x0) * 0.5 + u * ((16 * v0 + 30 * x0) * 0.5 - u * (6 * v0 + 12 * x0) * 0.5))); }
      V[i] = (x - Q[i]) * idt; Q[i] = x; this.P[i] = x;
    }
    this.key = key; this.wasAct = a;

    // ---- life: the legs keep a rhythm, the weight rocks between the feet, the shoulders answer half a beat later
    // The rhythm slows down with fatigue, so its phase has to be added up: "time x rate" would throw the whole body somewhere else at every picture
    // in which the rate changes, and the farther into the fight the worse (after three minutes, a jab's worth of stamina was a full turn).
    soft('calm', this.hold ? (this.still?.kind ? 0 : 0.25) : act ? 0.2 : a ? 0.45 : 1, 18);
    soft('idle', !this.hold && !a ? 1 : 0, 18); soft('reel', key === 'stun' ? 1 : 0, 16); // what is added on top of the pose comes and goes in a few pictures, never in one
    const P = this.P, st = this.style, calm = this.calm, rate = (st.rate || 1.6) * (1 - this.tired * 0.35);
    this.beat += dt * rate; this.breath += dt * (2.2 + this.tired * 2.9); // up to fifty breaths a minute, deep: quicker than that it looks like shaking
    const ph = (opt.beat !== undefined ? opt.beat : this.beat) * Math.PI * 2, bo = (st.bounce ?? 1) * calm * (1 - this.tired * 0.45), sw = (st.sway || 1) * calm;
    const up = 0.5 - 0.5 * Math.cos(ph), rock = (this.rock = Math.sin(ph / 2 + 0.5) * Math.min(1, 0.45 + bo * 0.5) * (this.hold ? 0.5 * (1 - (this.still?.k || 0)) : calm));
    P[CH.pel + 1] += (up - 0.62) * 0.030 * bo; P[CH.pelR + 1] += rock * 0.035;
    P[CH.heeR] += (up - 0.5) * 0.26 * bo; P[CH.heeL] += Math.max(0, up - 0.3) * 0.20 * bo;
    P[CH.spn] -= (up - 0.5) * 0.030 * bo; P[CH.spn + 1] += Math.sin(ph / 2 - 0.3) * 0.050 * bo + Math.sin(this.t * 0.9 + 2) * 0.035 * sw;
    P[CH.spn + 2] += Math.sin(this.t * 1.1 + 1) * 0.030 * sw; P[CH.pel] += Math.sin(this.t * 1.3) * 0.012 * sw;
    P[CH.claL] += Math.sin(ph / 2 - 0.6) * 0.045 * bo; P[CH.claR] -= Math.sin(ph / 2 - 0.6) * 0.045 * bo;
    P[CH.hanL + 1] += Math.sin(ph - 0.9) * 0.007 * bo; P[CH.hanR + 1] += Math.sin(ph - 1.3) * 0.006 * bo; P[CH.hanL + 2] += Math.sin(ph / 2 + 0.2) * 0.012 * bo;
    this.weave(dt, P, st.sway || 1, clamp(this.idle), !this.hold && !a);
    const br = Math.sin(this.breath), ba = 0.013 + this.tired * 0.042;
    this.air = (0.5 + 0.5 * br) * (0.010 + this.tired * 0.020);
    P[CH.spn] += br * ba; P[CH.claL] += br * ba * 1.3; P[CH.claR] += br * ba * 1.3; P[CH.hed] -= br * ba * 0.7;
    { // the gloves have a weight: they stay behind when the body starts, and arrive late when it stops
      const g = Math.exp(-this.guardK * 1.1) * (1 - 0.6 * this.aimW), l = this.lag, lx = l.x * this.g;
      this.lagS.step(dt); l.clampLength(0, 0.05);
      for (const s of 'LR') { const k = g * (act && this.aimSide === s ? 0.3 : 1), H = CH['han' + s]; P[H] += lx * k; P[H + 1] += l.y * k; P[H + 2] += l.z * k; }
    }
    if (this.reel > 0.004) {
      const s = this.t * 3.1, k = clamp(this.reel);
      P[CH.spn] += Math.sin(s) * 0.12 * k; P[CH.spn + 2] += Math.cos(s * 0.8) * 0.17 * k; P[CH.hed + 2] += Math.sin(s * 1.1 + 1) * 0.24 * k; P[CH.hed] += Math.cos(s * 0.9) * 0.16 * k;
      P[CH.pel] += Math.sin(s * 0.8) * 0.05 * k; P[CH.pel + 1] -= (0.03 + 0.03 * Math.abs(Math.sin(s))) * k;
    }
    if (this.still) this.still.step(dt, P, foe, opt.look);
    if (this.tow && (this.tow.t -= dt) <= 0) this.pull();
    for (const k in this.sp) this.sp[k].step(dt);

    // ---- body position
    const pu = this.push;
    pu.vx += -pu.x * 30 * dt; pu.vz += -pu.z * 30 * dt;
    const drag = Math.exp(-7.5 * dt); pu.vx *= drag; pu.vz *= drag; pu.x += pu.vx * dt; pu.z += pu.vz * dt;
    if (act) { if (fresh) this.lu0 = this.lunge - lunge; this.lu0 *= Math.exp(-dt * 13); this.lunge = lunge + this.lu0; } else this.lunge = ease(this.lunge, 0, 7);
    this.across += (this.slant - this.across) * (1 - Math.exp(-dt * (this.slant ? 40 : 7)));
    const B = this.base, n = Math.sin(B.yaw), c = Math.cos(B.yaw); let L = this.lunge * rig.scale;
    if (L > 0 && foe && foe.rig.root) { const r = foe.rig.root, room = (r.x - B.x) * n + (r.z - B.z) * c - 0.74 * rig.scale; if (room > -0.3 && L > room) L = Math.max(0, room); } // chest to chest, nobody walks through
    const M = this.across * rig.scale, x = B.x + pu.x + n * L + c * M, z = B.z + pu.z + c * L - n * M;
    this.walk(dt, x, z, B.yaw, act);
    if (bo > 1.05 && !this.hop && up > 0.55) { const h = (up - 0.55) * 0.05 * (bo - 1.05); P[CH.heeL + 1] += h; P[CH.heeR + 1] += h; } // light feet leave the floor
    if (this.hop > 0) { P[CH.pel + 1] += this.hop; P[CH.heeL + 1] += this.hop * (this.hopL ?? 1); P[CH.heeR + 1] += this.hop * (this.hopR ?? 1); P[CH.heeL] = Math.max(P[CH.heeL], 0.5); P[CH.heeR] = Math.max(P[CH.heeR], 0.5); }
    if (this.tread) { P[CH.heeL + 1] = this.tread.L; P[CH.heeR + 1] = this.tread.R; }
    rig.root.x = x + this.sup.x; rig.root.z = z + this.sup.z; rig.root.yaw = B.yaw; rig.puff = this.air;

    // ---- solve
    const mine = act ? rig.aim[this.aimSide] : null;
    for (const s of 'LR') { // a punch cut short lets go of its target gradually
      const m = rig.aim[s], left = m.w0 > 0 ? m.w0 * (1 - ss((m.t += dt) / 0.15)) : 0;
      m.h = m === mine ? this.aimH : 0; m.slip = 2 * dt; m.r = foe && m.wall > 0 ? SKULL * foe.rig.scale : 0; if (m.r) { const h = foe.rig.anchor.head; m.wall -= dt; m.solid.copy(h); if (m.seen && b && b.who !== 'f') m.solid.add(w.subVectors(h, m.head).clampLength(0, 0.05)); m.head.copy(h); m.seen = 1; } else m.seen = 0; // wall: for how long yet the head of the other one is in the way of this glove: the player moves first in every picture, so for him it is where that head is going to be
      if (m === mine && (this.aimW >= left || this.round)) m.p.copy(this.aimPos).add(this.arcAt); // round: a hook that has landed keeps going round while it lets go
      if (m === mine && this.aimW >= left) { m.w = m.w0 = this.aimW; m.t = 0; } else m.w = left;
    }
    if ((rig.lies = !!this.fall)) this.fallUpdate(dt, b, opt.count);
    else rig.solve(P);
    this.weigh(dt); this.flex(dt, act);
    this.face(dt, act, foe, opt);
    for (const s of 'LR') { this.squash[s] = ease(this.squash[s], 0, 16); this.f.squash[s] = this.squash[s]; }
    this.f.sync();
  }

  mix(T, P, k, list) { if (list) { for (const i of list) T[i] += (P[i] - T[i]) * k; return; } for (let i = 0; i < NCH; i++) T[i] += (P[i] - T[i]) * k; }

  /** Takes the head exactly where the rules say it is, `o` = [right, up, forwards] from its place in this pose: the legs give
   *  the height, the hips part of the way, the back all the rest. What you see is what counts. */
  leanTo(T, o, a) {
    const x = -o[0] * this.g, down = Math.max(0, -o[1]), far = Math.hypot(o[0], o[1], o[2]); if (far < 0.004) return;
    const rig = this.rig; rig.headOf(T, goal, mid); cheek.subVectors(goal, mid); goal.x += x; goal.y += o[1]; goal.z += o[2];
    // Gloves by the cheeks, eyes on the other one, the shoulder of that side drawn back: the weight is ready to come up from there.
    const tight = clamp(far / 0.22) * (a && (a.k === 'punch' || a.k === 'special') ? 0 : 1); if (tight > 0.01) { const w = tight * (1 - this.lowK * 0.7) * 0.8; this.mix(T, POSE.cover, w, HANDS); cheek.lerp(rig.headOf(POSE.cover, v, mid).sub(mid), w); }
    // In a step to the side the trunk leads: it leans into it more than the hips do, and winds up for the answer.
    // The stance already leans towards the front hand: on the other side the hips have to stay behind longer for the same bend.
    const step = a && (a.k === 'side' || a.k === 'pivot') ? 1 : 0, back = step * (x < 0 ? 1 : 0.35), away = a && a.k === 'back' ? 1 : 0;
    T[CH.spn + 1] += x * (0.85 + step * 0.75); T[CH.pelR + 1] += x * 0.35; T[CH.pelR + 2] -= x * 0.35;
    T[CH.hed] -= down * 0.42 - Math.max(0, -o[2]) * 0.55; T[CH.hed + 2] -= x * 0.95;
    T[CH.pel] += x * (0.42 - step * 0.30 - back * 0.62); T[CH.pelR + 2] -= x * back * 0.55; T[CH.pel + 2] += o[2] * (o[2] < 0 ? 0.12 : 0.2) - down * 0.12; T[CH.pel + 1] -= down * 0.74; if (o[2] < 0) T[CH.pel + 2] += -o[2] * (0.16 - away * 0.78); // leaning back the hips go forward; stepping back they lead, and the weight sits on the back foot
    if (away) { const k = clamp(-o[2] / 0.12); T[CH.pel + 1] -= 0.022 * k; T[CH.heeL] += 0.30 * k; T[CH.pelR] -= 0.04 * k; }
    T[CH.heeR] += Math.max(0, x) * 1.6 + down * 0.7; T[CH.heeL] += Math.max(0, -x) * 1.1 + down * 0.25;
    for (let n = 0; n < 4; n++) {
      const h = rig.headOf(T, v), ex = goal.x - h.x, ey = goal.y - h.y, ez = goal.z - h.z, y = T[CH.pelR + 1] + T[CH.spn + 1] * 0.45, c = Math.cos(y), s = Math.sin(y);
      T[CH.spn] += (ex * s + ez * c) * 1.55; T[CH.spn + 2] -= (ex * c - ez * s) * 1.55; T[CH.pel + 1] += ey;
      if (Math.abs(ex) + Math.abs(ey) + Math.abs(ez) < 0.004) break;
    }
    // The trunk has bent under the head: the gloves stay by the cheeks they were at.
    if (tight > 0.01) { rig.headOf(T, v, mid).sub(mid).sub(cheek).multiplyScalar(tight); for (const c of 'LR') { const H = CH['han' + c]; T[H] += v.x; T[H + 1] += v.y; T[H + 2] += v.z; } }
  }

  punchPose(T, real, b, foe, fresh, dt) {
    const a = real.beats ? partOf(real, real.t + (this.rem || 0), b) : this.rem ? { ...real, t: real.t + this.rem } : real; // smooth between fixed steps
    const c = a.side === b.lead ? 'L' : 'R', S = a.pose ? STRIKE[a.pose] : a.k === 'special' ? STRIKE.special : (a.move && STRIKE[a.move + c]) || STRIKE[a.type + c], hit = a.hit;
    const sd = a.pose ? Math.min(0.17, hit * 0.5) : a.k === 'special' ? 0.17 : a.move ? Math.min(hit * 0.55, 0.14) : Math.min(hit * 0.62, a.type === 'straight' ? 0.105 : 0.11); // the snap itself
    const t0 = hit - sd;
    const thru = !a.feint && (a.type === 'hook' || a.type === 'upper' || !!S.thruK);
    // Aim: it follows the target until the punch is sent; then the glove goes where it was sent, and meets what it finds there.
    this.aimSide = c; if (fresh) { this.gone = false; this.met = null; this.near = 0; }
    if (foe && !a.feint && (fresh || a.t < hit + (S.turn ? (a.missed ? 0 : 0.012) : 0.05))) { const over = !!MOVES[a.move]?.over;
      if (foe.spot) this.aimPos.copy(foe.spot); // a mitt, the bag, the gong
      else {
        const an = foe.rig.anchor, tgt = a.type === 'body' ? an.body : an.head, k = foe.rig.scale, n = a.aim ? a.dx : Math.sin(this.base.yaw), co = a.aim ? a.dz : Math.cos(this.base.yaw), at = v.copy(tgt);
        if (a.aim && !this.gone) { this.gone = true; this.sent.copy(tgt).add(a.lead); }
        else if (!this.gone && (fresh || a.t < t0)) this.sent.copy(tgt);
        else if (S.turn && a.t < t0 && !isDodge(foe.wasAct)) this.sent.y += (tgt.y - this.sent.y) * (1 - Math.exp(-14 * dt)); // a hook takes its height while the arm is still loading
        if (a.aim) {
          // In the last hundredths it finds the head, if it is there: what the rules call a hit is a glove on the skin.
          const near = a.missed ? 0 : clamp(1 - (hit - a.t) / 0.05) * (1 - ss((a.off || 0) / 0.05)); at.copy(this.sent).lerp(tgt, near); // off: how far from him it is going to pass, said by the rules (sim.js, fly)
        }
        if (S.turn) at.y = clamp(at.y, this.sent.y - 0.05 * k, this.sent.y + 0.05 * k); // and then it goes round level
        const covered = (this.onGlove = a.type === 'body' ? foe.lowK > 0.5 : foe.guardK > 0.5);
        const up = a.type === 'upper' && !covered && !a.missed ? ss((a.t - hit) / 0.12) : 0; // under the chin, and up in front of the face that it has lifted: there the fist ends its way
        const near = (a.type === 'straight' ? 0.148 : a.type === 'body' ? 0.135 : a.type === 'hook' ? 0.02 : 0.055 + 0.13 * up) + (covered ? (a.type === 'hook' ? 0.05 : 0.10) : 0);
        const sideways = a.type === 'hook' ? (a.side === 'L' ? 1 : -1) * (0.135 + (covered ? 0.05 : 0)) : 0;
        const down = a.type === 'upper' ? (covered ? -0.195 : -0.125 + 0.22 * up) : a.type === 'body' ? 0 : over ? 0.05 : S.turn ? -0.01 - clamp((at.y / this.rig.scale - 1.60) * 0.3, 0, 0.065) : -0.005; // a hook at a taller man goes to the jaw
        // -n,-co points back to the attacker; his left is (co, -n)
        this.aimPos.set(at.x - n * near * k + co * sideways * k, at.y + down * k, at.z - co * near * k - n * sideways * k);
        if (!S.turn && a.type !== 'upper' && a.t < hit) { // from close by the step, and then the hips, leave his shoulder where the arm is still long: the glove stops on the face, and does not come out behind it
          const k = this.rig.scale, dx = this.aimPos.x - this.base.x, dz = this.aimPos.z - this.base.z; this.rig.headOf(S.hitP, w, mid); const up = this.aimPos.y / k - mid.y, side = (dx * co - dz * n) * this.g / k - mid.x;
          this.near = clamp((dx * n + dz * co) / k + (covered ? 0.10 : 0) - mid.z - 0.21 - Math.min(0.8 * (S.hitP[CH['han' + c] + 2] - 0.21), Math.sqrt(Math.max(0.34 * 0.34, LONG * LONG - side * side - up * up))) - S.step, -S.step - S.hitP[CH.pel + 2] - 0.06, 0);
        }
        const sh = this.rig.p['arm' + (this.g > 0 ? c : c === 'L' ? 'R' : 'L')], room = (this.aimPos.x - sh.x) * n + (this.aimPos.z - sh.z) * co - 0.34 * this.rig.scale; // too close to stretch the arm: hit from where the fist can be
        if (room < 0) { this.aimPos.x -= n * room; this.aimPos.z -= co * room; }
      }
    }
    let load, strike, back = 0; const F = S.turn, met = !!F && a.t > hit && !a.feint && (this.met === real || !!(foe && foe.spot)); // met: on a glove, a mitt or the bag it stops there and comes back
    if (a.t < hit) { load = ss(a.t / Math.max(0.05, t0 * (a.opt && a.opt.tell ? 0.55 : 0.9))); strike = (a.t - t0) / sd; } else {
      load = 1; strike = 1;
      const r = (a.t - hit) / Math.max(0.08, a.end - hit);
      back = met ? ss((a.t - hit - 0.07) / Math.max(0.10, a.end - hit - 0.07)) : ss((r - (F ? 0.20 : 0.12)) / (F ? 0.74 : 0.80));
    }
    if (a.feint) { load = Math.sin(Math.PI * clamp(a.t / hit)) * 0.95; strike = 0; back = 0; }
    this.effort = Math.max(this.effort, a.t > t0 * 0.6 && a.t < hit + 0.1 ? 1 : 0.4);
    if (F) this.swing(T, a, S, c, load, a.feint ? -1 : (a.t - t0) / sd, (S.thruK ? 0.14 : 0.10) / sd, back, foe, met);
    else {
    const over = a.t > hit ? outCubic((a.t - hit) / 0.13) : 0, less = Math.min(0, S.step + this.near);
    for (let i = 0; i < NCH; i++) {
      const g = T[i], o = i === CH.pel + 2 ? less : 0;
      let x = g + (S.loadP[i] - g) * load;
      if (strike > -1) { const k = clamp(strike - LAG[i] * (a.t < hit ? 1 : 0)); x += (S.hitP[i] + o - x) * (LAG[i] < 0 ? ss(k) : inQuad(k) * 0.6 + k * 0.4); }
      if (over > 0 && thru) x += (S.thruP[i] + o - x) * over;
      T[i] = x + (g - x) * back;
    }
    // Bend the path of the fist, then lock it onto the target.
    if (!a.feint && strike > 0) {
      const k = clamp(strike), bow = Math.sin(Math.PI * k) * (a.t < hit ? 1 : 0), H = CH['han' + c];
      for (let i = 0; i < 3; i++) T[H + i] += S.arc[i] * bow;
      this.aimW = a.t < hit ? k * k * (3 - 2 * k) : (1 - ss((a.t - hit - (a.type === 'upper' ? 0.05 : 0)) / (thru ? 0.10 : 0.12)));
      if (a.missed) this.aimW *= a.t < hit ? 1 : 0.6;
    }
    }
    const inn = a.feint ? load * 0.25 : a.t < hit ? ss(F ? (a.t - t0 + 0.11) / (sd + 0.02) : (a.t - t0 + 0.09) / (sd + 0.09)) : 1 - back; // before a hook the step is made, then he turns on it
    this.slant = F ? this.aside * inn : 0;
    return Math.max(0, S.step + this.near) * inn - (a.feint ? 0 : 0.045 * load * (1 - clamp(strike + 0.5)));
  }

  /** A hook (S.turn: radius, degrees out to his side where it starts, where it lands, where it ends): the wind-up takes glove and elbow to the height of
   *  the target, and from there they go round it level, with the trunk. u: 0 the swing begins, 1 it lands, 1 + q it ends. */
  swing(T, a, S, c, load, u, q, back, foe, met) {
    const late = a.t - a.hit, g = met ? 1 - 0.07 * ss(late / 0.045) : u; if (met) u = 1 + 0.22 * (1 - Math.exp(-late / 0.03)); // g: the arm; on a glove it stops and springs back a little, the trunk comes to rest behind it
    const [R, A0, A1, A2] = S.turn, k = this.rig.scale, s = c === 'L' ? 1 : -1, H = CH['han' + c], D = CH['dir' + c], th = through(g, q, A0, A1, A2) / 57.3, a1 = A1 / 57.3, fi = Math.min(1.45, 0.66 + (a1 - th) * 0.9), x = R * (Math.sin(th) - Math.sin(a1)), z = R * 0.75 * (Math.cos(th) - Math.cos(a1)), on = load * (1 - back), sent = foe && !a.feint;
    // Legs, back and shoulder bring the arm level with a taller or a shorter man: what the arm does not have to climb.
    const need = sent ? clamp(this.aimPos.y / k - this.rig.headOf(S.hitP, v).y + 0.15, -0.16, 0.34) : 0, legs = clamp(need, -0.10, 0.10), up = Math.max(0, need - legs);
    for (let i = 0; i < NCH; i++) {
      let y = through(LEAD[i] ? u + LEAD[i] : g, q, S.loadP[i], S.hitP[i], S.thruP[i]);
      if (i === H) y = S.hitP[i] + s * x; else if (i === H + 2) y = S.hitP[i] + z; else if (i === D) y = -s * Math.sin(fi); else if (i === D + 1) y = 0; else if (i === D + 2) y = Math.cos(fi); // knuckles in line with the forearm, a little inside it
      T[i] += (y - T[i]) * on;
    }
    T[CH.pel + 1] += legs * on; if (legs > 0) { T[CH.heeL] += legs * 3 * on; T[CH.heeR] += legs * 3 * on; } T[CH['cla' + c]] += Math.min(0.32, up * 1.8) * on; T[CH.spn + 2] += s * Math.min(0.24, up * 1.4) * on; T[CH.spn] -= Math.min(0.12, up * 0.6) * on; T[CH['pol' + c] + 1] += clamp(need * 0.9, -0.12, 0.17) * on;
    this.near = this.aside = 0; if (!sent) return; this.round = u > 1;
    // Over the ground it finds the target on the way; at its height it is already.
    this.aimH = u < 1 ? load : 1 - ss((late - (met ? 0.07 : 0.05)) / 0.12); this.aimW = u < 1 ? ss(u) : this.aimH; if (a.missed && u > 1) this.aimW *= 0.6;
    const n = a.aim ? a.dx : Math.sin(this.base.yaw), co = a.aim ? a.dz : Math.cos(this.base.yaw), o = (a.side === 'L' ? x : -x) * k; const dx = this.aimPos.x - this.base.x, dz = this.aimPos.z - this.base.z, own = a.side === 'L' ? 1 : -1, out = (dx * co - dz * n) * own / k - SHOULDER[c][1], aside = clamp(out - 0.26, 0, 0.20), side = out - aside; this.aside = aside * own;
    this.near = clamp((dx * n + dz * co) / k - SHOULDER[c][0] + up * 0.65 - Math.sqrt(Math.max(0.04, BENT * BENT - side * side)) - S.step, -S.step, 0.24); // the step takes his shoulder to where a bent arm reaches: shorter from close by, longer from far away, and out to that side if he is there
    this.arcAt.set(co * o + n * z * k, 0, -n * o + co * z * k); if (!foe.spot) this.rig.aim[c].wall = 0.25;
    if (met && !foe.spot && !this.onGlove) { const w = 0.05 * k * ss(late / 0.03), l = a.side === 'L' ? w : -w; this.arcAt.x += co * l - n * w; this.arcAt.z += -n * l - co * w; } // the guard has come up at the last moment: it is farther from the head than where the glove was going
  }

  /** Between one action and the next the head never stays still: small dips to either side, never in time. */
  weave(dt, P, k, on = 1, may = true) {
    const b = this.bob;
    if (b.t < b.d) b.t += dt; else if ((b.wait -= dt) < 0 && may) { const r = this.rnd; b.wait = 0.5 + r() * 2.2; b.t = 0; b.d = 0.42 + r() * 0.30; b.x = (r() < 0.5 ? -1 : 1) * (0.35 + 0.65 * r()) * Math.min(1.3, k); b.y = r() * Math.min(1.3, k); }
    if (b.t >= b.d || on < 0.004) return;
    const u = b.t / b.d, w = Math.sin(Math.PI * ss(u)) ** 2 * Math.min(1, k) * on, x = b.x * w;
    P[CH.pel] += x * 0.034; P[CH.pel + 1] -= (0.012 + 0.022 * b.y) * w; P[CH.spn + 2] -= x * 0.15; P[CH.spn] += 0.05 * b.y * w; P[CH.spn + 1] += x * 0.05; P[CH.hed + 2] -= x * 0.05;
  }

  /** The gloves are pulled back by every change of speed of the chest. */
  weigh(dt) {
    const p = this.rig.p.chest; if (dt < 1e-4) return;
    v.copy(p).sub(this.was).divideScalar(dt); this.was.copy(p);
    if (this.wasOk > 1 && !this.fall) { w.copy(this.wasV).sub(v).multiplyScalar(0.55).clampLength(0, 0.45); const c = Math.cos(this.base.yaw), n = Math.sin(this.base.yaw); this.lagS.kick(w.x * c - w.z * n, w.y * 0.8, w.x * n + w.z * c); }
    this.wasV.copy(v);
    const h = this.rig.p.pelvis; v.copy(h).sub(this.hip).divideScalar(dt); this.hip.copy(h);
    if (this.wasOk > 1) { w.copy(this.hipV).sub(v).multiplyScalar(0.50).clampLength(0, 0.6); this.hemS.kick(w.x, w.y * 0.7, w.z); }
    this.hipV.copy(v); this.hemS.step(dt); this.hem.clampLength(0, 0.045); if (this.f.swing) this.f.swing(this.hem);
    this.wasOk++;
  }

  /** Muscles harden on the arm that punches, behind the guard and under a blow. */
  flex(dt, act) {
    const now = act ? (this.effort > 0.9 ? 1 : 0.25) : 0;
    for (const s of 'LR') {
      const to = Math.max(this.guardK * 0.30, this.lowK * 0.30, now * (this.aimSide === s ? 0.75 : 0.30), this.pain * 0.35, SHOW.has(this.hold) ? 0.45 : 0) - this.tired * 0.10;
      this.ten[s] += (to - this.ten[s]) * (1 - Math.exp(-dt * (to > this.ten[s] ? 28 : 6)));
    }
    if (this.f.flex) this.g > 0 ? this.f.flex(this.ten.L, this.ten.R) : this.f.flex(this.ten.R, this.ten.L);
  }

  /** Footwork. The foot on the side of the movement goes first and the other one follows it, so the feet never
   *  cross; each stays nailed to the floor until its turn. The hips ride over the feet, not ahead of them. */
  walk(dt, x, z, yaw, act) {
    const F = this.feet, V = this.vel, h = Math.max(dt, 1e-3), e = 1 - Math.exp(-dt * 16);
    V.x += (clamp((x - (this.lastX ?? x)) / h, -3, 3) - V.x) * e; V.z += (clamp((z - (this.lastZ ?? z)) / h, -3, 3) - V.z) * e;
    this.lastX = x; this.lastZ = z;
    const speed = Math.hypot(V.x, V.z), ahead = Math.min(0.10, speed * 0.16), dx = speed > 1e-4 ? V.x / speed : 0, dz = speed > 1e-4 ? V.z / speed : 0;
    let worst = 'L';
    for (const s of 'LR') {
      const f = F[s], i = (f.i = this.ideal(s, x, z, yaw));
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / f.d);
        const k = ss(f.t);
        f.x = f.fx + (i.x + dx * ahead - f.fx) * k; f.z = f.fz + (i.z + dz * ahead - f.fz) * k; f.yaw = f.fy + turnOf(i.yaw - f.fy) * k;
        f.lift = Math.sin(Math.PI * f.t) * f.h;
      } else f.lift = 0;
      f.e = Math.hypot(f.x - i.x, f.z - i.z) + Math.abs(turnOf(f.yaw - i.yaw)) * 0.14;
    }
    if (F.R.e > F.L.e) worst = 'R';
    const up = F.L.t < 1 ? 'L' : F.R.t < 1 ? 'R' : null, limit = act ? 0.075 : 0.045 + Math.min(0.055, speed * 0.20);
    let go = null, low = false;
    if (!up || (F[up].t > ((this.style.bounce ?? 1) > 0.9 ? 0.74 : 0.9) && this.next) || F[worst].e > 0.26) {
      if (this.next && F[this.next].t >= 1) { if (F[this.next].e > (act ? 0.17 : 0.022)) { go = this.next; low = true; } // a punch is thrown from a back foot nailed to the floor
        this.next = null; } else if (F[worst].e > limit && F[worst].t >= 1) {
        const first = (F.L.i.x - F.R.i.x) * dx + (F.L.i.z - F.R.i.z) * dz > 0 ? 'L' : 'R'; // the foot that is already on that side
        go = speed > 0.05 && F[first].t >= 1 && F[first].e > limit * 0.3 ? first : worst; this.next = go === 'L' ? 'R' : 'L';
      }
    }
    if (go) { const f = F[go]; f.t = 0; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.d = clamp((low ? 0.185 : 0.225) - f.e * 0.4 - speed * 0.05, 0.10, 0.22); f.h = Math.min(0.055, (low ? 0.010 : 0.017) + f.e * 0.14); f.low = low; this.stepped = go; }
    // Weight: the foot in the air carries none; otherwise it rocks with the rhythm of the legs.
    const lead = this.g > 0 ? 'L' : 'R', rear = lead === 'L' ? 'R' : 'L', fl = F[lead], fr = F[rear], load = (f) => (f.t < 1 ? Math.sin(Math.PI * Math.min(1, f.t * 1.15 + 0.08)) : 0);
    const want = this.hold === 'sit' ? 0 : clamp(this.rock * 0.45 + load(fr) * 0.8 - load(fl) * 0.8, -1, 1);
    this.wt += (want - this.wt) * (1 - Math.exp(-dt * 13));
    const k = 1 - Math.exp(-dt * 20), S = this.sup, ex = (fl.x - fl.i.x + fr.x - fr.i.x) / 2, ez = (fl.z - fl.i.z + fr.z - fr.i.z) / 2, q0 = act ? 0.25 : 0.6;
    S.x += (clamp(ex * q0, -0.12, 0.12) + (fl.x - fr.x) * this.wt * 0.085 - S.x) * k; S.z += (clamp(ez * q0, -0.12, 0.12) + (fl.z - fr.z) * this.wt * 0.085 - S.z) * k;
    const P = this.P; P[CH.pelR + 2] += this.wt * 0.030; P[CH.spn + 2] -= this.wt * 0.040;
    for (const s of 'LR') {
      const f = F[s], c = s === lead ? 'L' : 'R', H = CH['hee' + c]; Object.assign(this.rig.plant[s], { x: f.x, z: f.z, yaw: f.yaw });
      P[H + 1] = f.lift;
      if (f.t < 1) P[H] = Math.max(P[H], (f.low ? 0.42 : 0.26) * Math.sin(Math.PI * Math.min(1, f.t * 1.25)));
    }
  }

  /** He lies as he fell. As soon as he is still and somebody counts, he comes to as far as the rules say, and goes back; and from there he gets up: one road, from the canvas to his stance (see getup.js). */
  fallUpdate(dt, b, count) {
    const F = this.fall, rig = this.rig, c = count && b && count.who === b.who && !count.tko ? count : null; F.t += dt; let more = dt, pic = null;
    if (!F.way) {
      if (!F.up) { const still = F.rag.step(dt, c ? 1.5 : undefined); F.rag.apply(); if (!still) return; dt = F.rag.acc; more = 0; }
      const { x, z } = rig.p.pelvis; F.way = new Getup(rig, this.base, this.g, { L: this.ideal('L', x, z, this.base.yaw), R: this.ideal('R', x, z, this.base.yaw) }); F.melt = 0.3;
    }
    if (F.melt > 0) { F.melt -= dt; F.rag.step(more); F.rag.apply(); pic = F.way.shot(); } // what is still falling goes on for a moment, and melts into the way
    if (!F.up) { F.way.wait(dt, c); if (pic) F.way.melt(pic, ss(F.melt / 0.3)); return; }
    F.up += dt; this.push.x = this.push.z = 0; this.lunge = 0; rig.root.x = this.base.x + this.sup.x; rig.root.z = this.base.z + this.sup.z; rig.solve(this.P); F.way.aim(); if (!F.goes) { F.goes = true; F.way.road(7, F.dur); } F.way.go(F.up); if (pic) F.way.melt(pic, ss(F.melt / 0.3)); if (F.up >= F.dur) { this.fall = null; this.key = ''; }
  }

  face(dt, act, foe, opt) {
    const f = this.f, out = this.fall && !this.fall.up ? 1 - 0.65 * (this.fall.way?.awake || 0) : 0, glad = this.hold === 'win' || this.hold === 'roar';
    this.pain = Math.max(0, this.pain - dt * 1.9);
    this.effort = Math.max(0, this.effort - dt * 3.2);
    this.mouth = Math.max(0, this.mouth - dt * 1.6);
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 1.6 + Math.abs(Math.sin(this.t * 7.3)) * 3; this.blink = 1; }
    this.blink = Math.max(out, this.blink - dt * 7);
    f.set('pain', clamp(this.pain) * 0.95);
    f.set('effort', clamp(Math.max(this.effort, glad ? 0 : 0.18) * (1 - this.pain * 0.6)));
    f.set('open', clamp(Math.max(this.mouth, this.tired * (0.32 - 0.20 * Math.sin(this.breath)), this.spentK * 0.6, this.key === 'stun' ? 0.6 : 0, out * 0.5, glad ? 0.75 * (this.still ? this.still.joy : 1) : 0, act ? this.effort * 0.22 : 0)));
    f.set('blink', clamp(this.blink * 1.3));
    if (foe) {
      v.copy(this.still?.eye || opt.look || foe.rig.anchor.head).sub(this.rig.anchor.head).applyQuaternion(q.copy(this.rig.q.head).invert());
      const gx = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.24, 0.20), gy = clamp(Math.atan2(v.x, v.z), -0.45, 0.45); // the lids do not follow: farther than this only the white is left
      const k = 1 - Math.exp(-18 * dt);
      f.gaze.x += ((this.key === 'stun' ? Math.sin(this.t * 4) * 0.2 : gx) - f.gaze.x) * k;
      f.gaze.y += ((this.key === 'stun' ? Math.cos(this.t * 3.1) * 0.3 : gy) - f.gaze.y) * k;
    }
  }
}
