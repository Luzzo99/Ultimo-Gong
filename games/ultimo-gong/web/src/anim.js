// Turns the state of the simulation into motion: punches built on a kinetic chain,
// footwork that plants and steps, spring reactions, falls and get-ups.
import * as THREE from 'three';
import { CH, NCH, newPose } from './rig.js';
import { make, POSE, STRIKE, STYLE } from './poses.js';
import { Ragdoll } from './ragdoll.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const outCubic = (x) => 1 - (1 - clamp(x)) ** 3;
const inQuad = (x) => clamp(x) ** 2;
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion();

// Which part of the chain moves when: hips first, fist last (fractions of the strike).
const LAG = new Float32Array(NCH).fill(0);
for (const [k, n, l] of [['pel', 3, -0.55], ['pelR', 3, -0.55], ['spn', 3, -0.25], ['hed', 3, -0.2]]) for (let i = 0; i < n; i++) LAG[CH[k] + i] = l;
for (const s of 'LR') for (const [k, n, l] of [['foo', 3, -0.6], ['hee', 2, -0.6], ['cla', 2, -0.1]]) for (let i = 0; i < n; i++) LAG[CH[k + s] + i] = l;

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
    this.sm = {}; this.guardK = 0; this.lowK = 0; this.openK = 0; this.breath = 0; this.tired = 0; this.eyes = 0;
    this.hold = null;     // forced pose: win, sit, pose, or an array of channels
    this.hop = 0;         // both feet off the floor (metres), for the rope
    this.fall = null;     // knockdown in progress
    this.aimFrom = new THREE.Vector3(); this.aimPos = new THREE.Vector3(); this.aimW = 0; this.aimSide = 'L';
    this.missed = false;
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
  }

  place(x, z, yaw) {
    Object.assign(this.base, { x, z, yaw });
    this.push.x = this.push.z = this.push.vx = this.push.vz = 0; this.lunge = 0;
    for (const s of 'LR') { const i = this.ideal(s, x, z, yaw); Object.assign(this.feet[s], i, { t: 1, lift: 0 }); }
    this.lastX = x; this.lastZ = z; this.vel.x = this.vel.z = this.sup.x = this.sup.z = 0; this.wt = 0; this.next = null; this.wasOk = 0;
  }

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
      if (e.type === 'hook') { S.hed.kick(-0.15 * k, from * 1.35 * k, -from * 0.75 * k); S.spn.kick(-0.05 * k, from * 0.55 * k, -from * 0.38 * k); S.pel.kick(from * 0.07 * k, 0, -0.05 * k); }
      if (e.type === 'upper') { S.hed.kick(-1.55 * k, 0, from * 0.2 * k); S.spn.kick(-0.62 * k, 0, 0); S.pel.kick(0, 0.05 * k, -0.10 * k); }
      if (e.type === 'body') { S.spn.kick(0.95 * k, from * 0.15 * k, -from * 0.15 * k); S.hed.kick(0.45 * k, 0, 0); S.pel.kick(0, -0.05 * k, -0.17 * k); }
      this.shove(0.35 + p * 1.25);
      this.pain = Math.max(this.pain, 0.45 + p * 0.6);
      this.mouth = Math.max(this.mouth, 0.35 + p * 0.6);
      this.blink = 1;
    }
    if (e.ev === 'block') { S.spn.kick(-1.2 - p * 0.10, from * 0.6, 0); S.hed.kick(-0.8, 0, 0); this.shove(0.30); this.blink = 0.7; }
    if (e.ev === 'parry') { S.spn.kick(0.8, -from * 1.6, 0); }
    if (e.ev === 'guardbreak') { S.spn.kick(-4.5, 0, 0); S.hed.kick(-5, 0, 0); this.shove(1.5); this.pain = 0.8; }
    if (e.ev === 'shove') this.shove(-0.3);
  }
  /** The blow comes back through the arm that threw it. */
  recoil(e) {
    const k = 2 + 4 * Math.min(1.2, e.power ?? 0.4), s = e.side === 'L' ? 1 : -1, S = this.sp; // his left arm is on +x
    S.spn.kick(-0.22 * k, s * (e.type === 'hook' ? -0.28 : 0.20) * k, 0); S.pel.kick(0, 0, -0.035 * k); S.hed.kick(0.10 * k, 0, 0);
  }
  shove(s) { this.push.vx -= Math.sin(this.base.yaw) * s * 1.6; this.push.vz -= Math.cos(this.base.yaw) * s * 1.6; }

  /** Knockdown: hands the body over to physics. */
  drop(e, power = 1) {
    const from = e.side === 'L' ? 1 : -1, y = this.base.yaw, c = Math.cos(y), n = Math.sin(y);
    const back = e.type === 'body' ? -0.5 : e.type === 'hook' ? 1.0 : e.type === 'upper' ? 2.1 : 1.9;
    const side = e.type === 'hook' ? from * 2.0 : from * 0.35, up = e.type === 'upper' ? 1.5 : 0.1;
    this.fall = { rag: new Ragdoll(this.rig), t: 0, up: 0, stiff: e.type === 'body' ? 0.12 : e.type === 'hook' ? 0.20 : 0.42 };
    // local +x (his left) and +z (forward) to world
    this.fall.rag.kick((side * c - back * n) * power, up * power, (-side * n - back * c) * power, this.fall.stiff);
    this.pain = 1; this.blink = 1;
    this.hold = null;
  }
  rise(dur = 1.5) {
    if (!this.fall) return;
    const r = this.fall.rag;
    this.fall.up = 1e-4; this.fall.dur = dur;
    this.fall.snap = this.rig.capture();
    // Stand up where the body lies, facing the same way as before.
    this.fall.x = r.at('pelvis').x; this.fall.z = r.at('pelvis').z;
  }

  update(dt, b, foe, opt = {}) {
    this.t += dt;
    const { T, rig } = this, a = b && b.act, act = a && (a.k === 'punch' || a.k === 'special') ? a : null, G = POSE;
    // ---- expressions of the state: guard, fatigue
    const ease = (cur, to, sp) => cur + (to - cur) * (1 - Math.exp(-sp * dt));
    const soft = (n, to, sp) => { const e = Math.exp(-sp * dt), d = this[n] - to, q = this.sm[n] || 0, u = (q + sp * d) * dt; this.sm[n] = (q - sp * u) * e; this[n] = to + (d + u) * e; }; // starts and ends gently
    const guardOn = b && b.guardOn && !(a && a.k !== 'hit');
    soft('guardK', guardOn && !b.guardLow ? 1 : 0, guardOn ? 40 : 24);
    soft('lowK', guardOn && b.guardLow ? 1 : 0, guardOn ? 40 : 24);
    soft('openK', b && (b.open > 0 || (b.who === 'f' && !guardOn && !act)) ? 1 : 0, 16);
    this.eyes = ease(this.eyes, foe && b && !this.fall && !foe.fall ? clamp(foe.rig.anchor.head.y - rig.anchor.head.y, -0.15, 0.13) : 0, 2.2);
    this.tired = ease(this.tired, b ? clamp(1.15 - b.st / b.stMax * 1.6) : 0, 2);

    // ---- which pose should the body be in?
    const key = this.hold || (a ? (a.k === 'slip' ? 'slip' + a.t0 : a.k === 'gasp' ? 'gasp' : a.k === 'hit' ? 'hit' : 'act') : b && b.stun > 0 ? 'stun' : 'ready');
    const fresh = a !== this.wasAct || key !== this.key;
    if (this.hold) T.set(typeof this.hold === 'string' ? G[this.hold] : this.hold);
    else if (a && a.k === 'slip') this.slipPose(T, { dir: a.dir, t: a.t + (opt.rem || 0) });
    else if (a && a.k === 'gasp') T.set(G.gasp);
    else if (!a && b && b.stun > 0) T.set(G.stun);
    else {
      T.set(this.style.pose);
      // Nobody covers his own sight: the guard goes where the other one's eyes are, lower against a crouching boxer, higher against a tall one.
      T[CH.hanL + 1] += this.eyes * 0.55; T[CH.hanR + 1] += this.eyes * 0.25;
      if (this.openK > 0.01) this.mix(T, G.open, this.openK * (b && b.open > 0 ? 1 : 0.45));
      if (this.guardK > 0.01) this.mix(T, G.high, this.guardK);
      if (this.lowK > 0.01) this.mix(T, G.low, this.lowK);
      if (this.tired > 0.05 && !act) { T[CH.hanL + 1] -= 0.05 * this.tired; T[CH.hanR + 1] -= 0.05 * this.tired; T[CH.spn] += 0.10 * this.tired; }
    }
    let lunge = 0;
    this.aimW = 0;
    this.rem = opt.rem || 0;
    if (act) lunge = this.punchPose(T, act, b, foe, fresh);
    // Inertial blend: a new action starts from the pose and from the speed of the old one, and the difference melts away.
    const Q = this.pre, V = this.pv, O = this.off, W = this.ov, D = this.od;
    if (fresh) {
      const d = act ? Math.min(0.14, act.hit * 0.5) : a && a.k === 'slip' ? 0.12 : this.hold ? (this.holdD ?? 0.45) : a && a.k === 'hit' ? 0.11 : 0.24;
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
    const P = this.P, st = this.style, calm = this.hold ? 0.25 : act ? 0.2 : a ? 0.45 : 1, rate = (st.rate || 1.6) * (1 - this.tired * 0.35);
    const ph = (opt.beat !== undefined ? opt.beat : this.t * rate) * Math.PI * 2, bo = (st.bounce ?? 1) * calm * (1 - this.tired * 0.45), sw = (st.sway || 1) * calm;
    const up = 0.5 - 0.5 * Math.cos(ph), rock = (this.rock = Math.sin(ph / 2 + 0.5) * Math.min(1, 0.45 + bo * 0.5) * (this.hold ? 0.5 : calm));
    P[CH.pel + 1] += (up - 0.62) * 0.030 * bo; P[CH.pelR + 1] += rock * 0.035;
    P[CH.heeR] += (up - 0.5) * 0.26 * bo; P[CH.heeL] += Math.max(0, up - 0.3) * 0.20 * bo;
    P[CH.spn] -= (up - 0.5) * 0.030 * bo; P[CH.spn + 1] += Math.sin(ph / 2 - 0.3) * 0.050 * bo + Math.sin(this.t * 0.9 + 2) * 0.035 * sw;
    P[CH.spn + 2] += Math.sin(this.t * 1.1 + 1) * 0.030 * sw; P[CH.pel] += Math.sin(this.t * 1.3) * 0.012 * sw;
    P[CH.claL] += Math.sin(ph / 2 - 0.6) * 0.045 * bo; P[CH.claR] -= Math.sin(ph / 2 - 0.6) * 0.045 * bo;
    P[CH.hanL + 1] += Math.sin(ph - 0.9) * 0.007 * bo; P[CH.hanR + 1] += Math.sin(ph - 1.3) * 0.006 * bo; P[CH.hanL + 2] += Math.sin(ph / 2 + 0.2) * 0.012 * bo;
    this.weave(dt, P, calm === 1 ? st.sway || 1 : 0);
    const br = Math.sin(this.t * (2.2 + this.tired * 5.5)), ba = 0.013 + this.tired * 0.048;
    this.air = (0.5 + 0.5 * br) * (0.010 + this.tired * 0.020);
    P[CH.spn] += br * ba; P[CH.claL] += br * ba * 1.3; P[CH.claR] += br * ba * 1.3; P[CH.hed] -= br * ba * 0.7;
    { // the gloves have a weight: they stay behind when the body starts, and arrive late when it stops
      const g = Math.exp(-this.guardK * 1.1) * (1 - 0.6 * this.aimW), l = this.lag, lx = l.x * this.g;
      this.lagS.step(dt); l.clampLength(0, 0.05);
      for (const s of 'LR') { const k = g * (act && this.aimSide === s ? 0.3 : 1), H = CH['han' + s]; P[H] += lx * k; P[H + 1] += l.y * k; P[H + 2] += l.z * k; }
    }
    if (key === 'stun') {
      const s = this.t * 3.1;
      P[CH.spn] += Math.sin(s) * 0.12; P[CH.spn + 2] += Math.cos(s * 0.8) * 0.17; P[CH.hed + 2] += Math.sin(s * 1.1 + 1) * 0.24; P[CH.hed] += Math.cos(s * 0.9) * 0.16;
      P[CH.pel] += Math.sin(s * 0.8) * 0.05; P[CH.pel + 1] -= 0.03 + 0.03 * Math.abs(Math.sin(s));
    }
    for (const k in this.sp) this.sp[k].step(dt);

    // ---- body position
    const pu = this.push;
    pu.vx += -pu.x * 30 * dt; pu.vz += -pu.z * 30 * dt;
    const drag = Math.exp(-7.5 * dt); pu.vx *= drag; pu.vz *= drag; pu.x += pu.vx * dt; pu.z += pu.vz * dt;
    if (act) { if (fresh) this.lu0 = this.lunge - lunge; this.lu0 *= Math.exp(-dt * 13); this.lunge = lunge + this.lu0; } else this.lunge = ease(this.lunge, 0, 7);
    const B = this.base, n = Math.sin(B.yaw), c = Math.cos(B.yaw); let L = this.lunge * rig.scale;
    if (L > 0 && foe && foe.rig.root) { const r = foe.rig.root, room = (r.x - B.x) * n + (r.z - B.z) * c - 0.74 * rig.scale; if (room > -0.3 && L > room) L = Math.max(0, room); } // chest to chest, nobody walks through
    const x = B.x + pu.x + n * L, z = B.z + pu.z + c * L;
    this.walk(dt, x, z, B.yaw, act);
    if (bo > 1.05 && !this.hop && up > 0.55) { const h = (up - 0.55) * 0.05 * (bo - 1.05); P[CH.heeL + 1] += h; P[CH.heeR + 1] += h; } // light feet leave the floor
    if (this.hop > 0) { P[CH.pel + 1] += this.hop; P[CH.heeL + 1] += this.hop * (this.hopL ?? 1); P[CH.heeR + 1] += this.hop * (this.hopR ?? 1); P[CH.heeL] = Math.max(P[CH.heeL], 0.5); P[CH.heeR] = Math.max(P[CH.heeR], 0.5); }
    rig.root.x = x + this.sup.x; rig.root.z = z + this.sup.z; rig.root.yaw = B.yaw; rig.puff = this.air;

    // ---- solve
    const mine = act ? rig.aim[this.aimSide] : null;
    for (const s of 'LR') { // a punch cut short lets go of its target gradually
      const m = rig.aim[s], left = m.w0 > 0 ? m.w0 * (1 - ss((m.t += dt) / 0.15)) : 0;
      if (m === mine && this.aimW >= left) { m.p.copy(this.aimPos); m.w = m.w0 = this.aimW; m.t = 0; } else m.w = left;
    }
    if (this.fall) this.fallUpdate(dt);
    else rig.solve(P);
    this.weigh(dt); this.flex(dt, act);
    this.face(dt, act, foe, opt);
    for (const s of 'LR') { this.squash[s] = ease(this.squash[s], 0, 16); this.f.squash[s] = this.squash[s]; }
    this.f.sync();
  }

  mix(T, P, k) { for (let i = 0; i < NCH; i++) T[i] += (P[i] - T[i]) * k; }

  slipPose(T, a) {
    // Physical left/right: for a southpaw the lead side is the right one.
    const lead = (a.dir < 0) === (this.g > 0), P = lead ? POSE.slipL : POSE.slipR;
    T.set(this.style.pose);
    this.mix(T, P, a.t < 0.12 ? outCubic(clamp((a.t + 0.02) / 0.12)) : 1 - ss((a.t - 0.27) / 0.19));
  }

  punchPose(T, real, b, foe, fresh) {
    const a = this.rem ? { ...real, t: real.t + this.rem } : real; // smooth between fixed steps
    const c = a.side === b.lead ? 'L' : 'R', S = a.k === 'special' ? STRIKE.special : STRIKE[a.type + c], hit = a.hit;
    const sd = a.k === 'special' ? 0.17 : Math.min(hit * 0.62, a.type === 'straight' ? 0.105 : 0.135); // the snap itself
    const t0 = hit - sd;
    const thru = !a.feint && (a.type === 'hook' || a.type === 'upper');
    // Aim: follows the target until the strike starts, then the punch is committed.
    this.aimSide = c;
    if (foe && !a.feint) {
      const an = foe.rig.anchor, tgt = a.type === 'body' ? an.body : an.head, n = Math.sin(this.base.yaw), co = Math.cos(this.base.yaw), k = foe.rig.scale;
      const slipping = foe.lastAct && foe.lastAct.k === 'slip';
      const covered = foe.guardK > 0.5 || (a.type === 'body' && foe.lowK > 0.5) || foe.guardK > 0.5;
      if (foe.spot) { if (fresh || a.t < hit + 0.05) this.aimPos.copy(foe.spot); } // a mitt, the bag, the gong
      else if (fresh || (!slipping && a.t < hit + 0.05)) {
        const near = (a.type === 'straight' ? 0.148 : a.type === 'body' ? 0.135 : a.type === 'hook' ? 0.02 : 0.045) + (covered ? (a.type === 'hook' ? 0.05 : 0.10) : 0);
        const sideways = a.type === 'hook' ? (a.side === 'L' ? 1 : -1) * (0.135 + (covered ? 0.05 : 0)) : 0;
        const down = a.type === 'upper' ? -0.165 - (covered ? 0.03 : 0) : a.type === 'body' ? 0 : -0.005;
        // -n,-co points back to the attacker; his left is (co, -n)
        this.aimPos.set(tgt.x - n * near * k + co * sideways * k, tgt.y + down * k, tgt.z - co * near * k - n * sideways * k);
        const sh = this.rig.p['arm' + (this.g > 0 ? c : c === 'L' ? 'R' : 'L')], room = (this.aimPos.x - sh.x) * n + (this.aimPos.z - sh.z) * co - 0.34 * this.rig.scale; // too close to stretch the arm: hit from where the fist can be
        if (room < 0) { this.aimPos.x -= n * room; this.aimPos.z -= co * room; }
      }
    }
    let load, strike, back = 0;
    if (a.t < hit) { load = ss(a.t / Math.max(0.05, t0 * (a.opt && a.opt.tell ? 0.55 : 0.9))); strike = (a.t - t0) / sd; } else {
      load = 1; strike = 1;
      const r = (a.t - hit) / Math.max(0.08, a.end - hit);
      back = ss((r - 0.12) / 0.80);
    }
    if (a.feint) { load = Math.sin(Math.PI * clamp(a.t / hit)) * 0.95; strike = 0; back = 0; }
    const over = a.t > hit ? outCubic((a.t - hit) / 0.13) : 0;
    for (let i = 0; i < NCH; i++) {
      const g = T[i];
      let x = g + (S.loadP[i] - g) * load;
      if (strike > -1) { const k = clamp(strike - LAG[i] * (a.t < hit ? 1 : 0)); x += (S.hitP[i] - x) * (LAG[i] < 0 ? ss(k) : inQuad(k) * 0.6 + k * 0.4); }
      if (over > 0 && thru) x += (S.thruP[i] - x) * over;
      T[i] = x + (g - x) * back;
    }
    // Bend the path of the fist, then lock it onto the target.
    if (!a.feint && strike > 0) {
      const k = clamp(strike), bow = Math.sin(Math.PI * k) * (a.t < hit ? 1 : 0), H = CH['han' + c];
      for (let i = 0; i < 3; i++) T[H + i] += S.arc[i] * bow;
      this.aimW = a.t < hit ? k * k * (3 - 2 * k) : (1 - ss((a.t - hit) / (thru ? 0.10 : 0.12)));
      if (a.missed) this.aimW *= a.t < hit ? 1 : 0.6;
    }
    this.effort = Math.max(this.effort, a.t > t0 * 0.6 && a.t < hit + 0.1 ? 1 : 0.4);
    const inn = a.feint ? load * 0.25 : a.t < hit ? ss((a.t - t0 + 0.09) / (sd + 0.09)) : 1 - back;
    return S.step * inn - (a.feint ? 0 : 0.045 * load * (1 - clamp(strike + 0.5)));
  }

  /** Between one action and the next the head never stays still: small dips to either side, never in time. */
  weave(dt, P, k) {
    const b = this.bob;
    if (b.t < b.d) b.t += dt; else if ((b.wait -= dt) < 0 && k > 0) { const r = this.rnd; b.wait = 0.5 + r() * 2.2; b.t = 0; b.d = 0.42 + r() * 0.30; b.x = (r() < 0.5 ? -1 : 1) * (0.35 + 0.65 * r()) * Math.min(1.3, k); b.y = r() * Math.min(1.3, k); }
    if (b.t >= b.d) return;
    const u = b.t / b.d, w = Math.sin(Math.PI * ss(u)) ** 2 * Math.min(1, k), x = b.x * w;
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
        f.x = f.fx + (i.x + dx * ahead - f.fx) * k; f.z = f.fz + (i.z + dz * ahead - f.fz) * k; f.yaw = f.fy + (i.yaw - f.fy) * k;
        f.lift = Math.sin(Math.PI * f.t) * f.h;
      } else f.lift = 0;
      f.e = Math.hypot(f.x - i.x, f.z - i.z) + Math.abs(Math.atan2(Math.sin(f.yaw - i.yaw), Math.cos(f.yaw - i.yaw))) * 0.14;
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

  fallUpdate(dt) {
    const F = this.fall, rig = this.rig;
    F.t += dt;
    if (!F.up) { F.rag.step(dt); F.rag.apply(); return; }
    F.up += dt;
    const u = F.up / F.dur;
    // Stand-up in two halves: roll onto a knee, then push up into the stance.
    const B = this.base;
    B.x += (F.x - B.x) * Math.min(1, dt * 20); B.z += (F.z - B.z) * Math.min(1, dt * 20);
    this.push.x = this.push.z = 0; this.lunge = 0;
    if (!F.set) { F.set = true; this.place(F.x, F.z, B.yaw); }
    const P = make(POSE.kneel, {});
    this.mix(P, this.P, ss((u - 0.45) / 0.50));
    rig.root.x = B.x; rig.root.z = B.z;
    rig.solve(P);
    rig.mix(F.snap, 1 - ss(u / 0.42));
    if (u >= 1) { this.fall = null; this.key = ''; }
  }

  face(dt, act, foe, opt) {
    const f = this.f, out = !!(this.fall && !this.fall.up), glad = this.hold === 'win' || this.hold === 'roar';
    this.pain = Math.max(0, this.pain - dt * 1.9);
    this.effort = Math.max(0, this.effort - dt * 3.2);
    this.mouth = Math.max(0, this.mouth - dt * 1.6);
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 1.6 + Math.abs(Math.sin(this.t * 7.3)) * 3; this.blink = 1; }
    this.blink = Math.max(out ? 1 : 0, this.blink - dt * 7);
    f.set('pain', clamp(this.pain) * 0.95);
    f.set('effort', clamp(Math.max(this.effort, glad ? 0 : 0.18) * (1 - this.pain * 0.6)));
    f.set('open', clamp(Math.max(this.mouth, this.tired * (0.32 + 0.22 * Math.sin(this.t * 7)), this.key === 'gasp' || this.key === 'stun' ? 0.6 : 0, out ? 0.5 : 0, glad ? 0.75 : 0, act ? this.effort * 0.22 : 0)));
    f.set('blink', clamp(this.blink * 1.3));
    if (foe) {
      v.copy(opt.look || foe.rig.anchor.head).sub(this.rig.anchor.head).applyQuaternion(q.copy(this.rig.q.head).invert());
      const gx = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.24, 0.20), gy = clamp(Math.atan2(v.x, v.z), -0.45, 0.45); // the lids do not follow: farther than this only the white is left
      const k = 1 - Math.exp(-18 * dt);
      f.gaze.x += ((this.key === 'stun' ? Math.sin(this.t * 4) * 0.2 : gx) - f.gaze.x) * k;
      f.gaze.y += ((this.key === 'stun' ? Math.cos(this.t * 3.1) * 0.3 : gy) - f.gaze.y) * k;
    }
    this.lastAct = null;
  }
}
