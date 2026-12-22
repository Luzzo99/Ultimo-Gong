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

export class Animator {
  constructor(fighter, { south = false, style = 'default', seed = 0 } = {}) {
    this.f = fighter;
    this.rig = fighter.rig;
    this.style = STYLE[style] || STYLE.default;
    this.g = south ? -1 : 1;
    this.rig.root.mirror = this.g;
    this.P = newPose();
    this.T = newPose();
    this.off = newPose();
    this.offT = 1; this.offD = 0.14;
    this.P.set(this.style.pose);
    this.key = 'ready';
    this.t = seed * 3.7;
    this.base = { x: 0, z: 0, yaw: 0 };
    this.lunge = 0; this.push = { x: 0, z: 0, vx: 0, vz: 0 };
    const S = this.rig.spring;
    this.sp = { hed: new Spring(S.hed, 210, 13), spn: new Spring(S.spn, 150, 12), pel: new Spring(S.pel, 130, 11) };
    this.feet = { L: { x: 0, z: 0, yaw: 0, t: 1, lift: 0 }, R: { x: 0, z: 0, yaw: 0, t: 1, lift: 0 } };
    this.pain = 0; this.effort = 0; this.mouth = 0; this.blinkT = 1 + seed; this.blink = 0;
    this.guardK = 0; this.lowK = 0; this.openK = 0; this.breath = 0; this.tired = 0;
    this.hold = null;     // forced pose: win, sit, pose, or an array of channels
    this.hop = 0;         // both feet off the floor (metres), for the rope
    this.fall = null;     // knockdown in progress
    this.aimFrom = new THREE.Vector3(); this.aimPos = new THREE.Vector3(); this.aimW = 0; this.aimSide = 'L';
    this.missed = false;
    this.wasAct = null;
    this.squash = { L: 0, R: 0 };
  }

  place(x, z, yaw) {
    Object.assign(this.base, { x, z, yaw });
    this.push.x = this.push.z = this.push.vx = this.push.vz = 0; this.lunge = 0;
    for (const s of 'LR') { const i = this.ideal(s, x, z, yaw); Object.assign(this.feet[s], i, { t: 1, lift: 0 }); }
    this.lastX = x; this.lastZ = z;
  }

  /** Where a foot belongs for a given body position. s = anatomical side. */
  ideal(s, x, z, yaw) {
    const lead = (s === 'L') === (this.g > 0), k = this.rig.scale, c = Math.cos(yaw), n = Math.sin(yaw);
    const wide = this.hold === 'win' || this.hold === 'pose' ? 0.8 : 1;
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
    const guardOn = b && b.guardOn && !(a && a.k !== 'hit');
    this.guardK = ease(this.guardK, guardOn && !b.guardLow ? 1 : 0, 26);
    this.lowK = ease(this.lowK, guardOn && b.guardLow ? 1 : 0, 26);
    this.openK = ease(this.openK, b && (b.open > 0 || (b.who === 'f' && !guardOn && !act)) ? 1 : 0, 12);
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
      if (this.openK > 0.01) this.mix(T, G.open, this.openK * (b && b.open > 0 ? 1 : 0.45));
      if (this.guardK > 0.01) this.mix(T, G.high, this.guardK);
      if (this.lowK > 0.01) this.mix(T, G.low, this.lowK);
      if (this.tired > 0.05 && !act) { T[CH.hanL + 1] -= 0.05 * this.tired; T[CH.hanR + 1] -= 0.05 * this.tired; T[CH.spn] += 0.10 * this.tired; }
    }
    let lunge = 0;
    this.aimW = 0;
    this.rem = opt.rem || 0;
    if (act) lunge = this.punchPose(T, act, b, foe, fresh);
    // Inertial blend: keep the current pose and let the difference melt away.
    if (fresh) {
      for (let i = 0; i < NCH; i++) this.off[i] = this.P[i] - T[i];
      this.offT = 0;
      this.offD = act ? Math.min(0.13, act.hit * 0.45) : a && a.k === 'slip' ? 0.11 : this.hold ? (this.holdD ?? 0.45) : a && a.k === 'hit' ? 0.09 : 0.20;
    }
    this.offT += dt;
    const left = (1 - ss(this.offT / this.offD));
    for (let i = 0; i < NCH; i++) this.P[i] = T[i] + (left > 0 ? this.off[i] * left : 0);
    this.key = key; this.wasAct = a;

    // ---- life: bounce, sway, breath, wobble
    const P = this.P, st = this.style, calm = this.hold ? 0.25 : act ? 0.25 : 1, rate = (st.rate || 1.6) * (1 - this.tired * 0.35);
    const ph = (opt.beat !== undefined ? opt.beat : this.t * rate) * Math.PI * 2, bo = (st.bounce ?? 1) * calm * (1 - this.tired * 0.5);
    P[CH.pel + 1] += (Math.abs(Math.sin(ph / 2)) - 0.6) * 0.020 * bo;
    P[CH.pel] += Math.sin(this.t * 1.3) * 0.016 * (st.sway || 1) * calm;
    P[CH.spn + 2] += Math.sin(this.t * 1.1 + 1) * 0.035 * (st.sway || 1) * calm;
    P[CH.spn + 1] += Math.sin(this.t * 0.9 + 2) * 0.04 * (st.sway || 1) * calm;
    P[CH.heeR] += (Math.abs(Math.sin(ph / 2)) - 0.4) * 0.12 * bo;
    const br = Math.sin(this.t * (2.2 + this.tired * 5.5)), ba = 0.012 + this.tired * 0.045;
    P[CH.spn] += br * ba; P[CH.claL] += br * ba * 1.2; P[CH.claR] += br * ba * 1.2; P[CH.hed] -= br * ba * 0.7;
    P[CH.hanL + 1] += Math.sin(ph / 2 + 0.6) * 0.008 * bo; P[CH.hanR + 1] += Math.sin(ph / 2 + 1.4) * 0.006 * bo;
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
    this.lunge = act ? lunge : ease(this.lunge, 0, 7);
    const B = this.base, n = Math.sin(B.yaw), c = Math.cos(B.yaw), L = this.lunge * rig.scale;
    const x = B.x + pu.x + n * L, z = B.z + pu.z + c * L;
    this.walk(dt, x, z, B.yaw, act);
    if (this.hop > 0) { P[CH.pel + 1] += this.hop; P[CH.heeL + 1] += this.hop * (this.hopL ?? 1); P[CH.heeR + 1] += this.hop * (this.hopR ?? 1); P[CH.heeL] = Math.max(P[CH.heeL], 0.5); P[CH.heeR] = Math.max(P[CH.heeR], 0.5); }
    rig.root.x = x; rig.root.z = z; rig.root.yaw = B.yaw;

    // ---- solve
    const aimC = this.aimSide;
    rig.aim.L.w = rig.aim.R.w = 0;
    if (this.aimW > 0) { rig.aim[aimC].p.copy(this.aimPos); rig.aim[aimC].w = this.aimW; }
    if (this.fall) this.fallUpdate(dt);
    else rig.solve(P);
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

  walk(dt, x, z, yaw, act) {
    const F = this.feet, vx = (x - (this.lastX ?? x)) / Math.max(dt, 1e-3), vz = (z - (this.lastZ ?? z)) / Math.max(dt, 1e-3);
    this.lastX = x; this.lastZ = z;
    const speed = Math.hypot(vx, vz);
    let worst = null, err = 0;
    for (const s of 'LR') {
      const f = F[s], i = this.ideal(s, x, z, yaw);
      f.i = i;
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / f.d);
        const k = ss(f.t);
        f.x = f.fx + (i.x + clamp(vx, -1.5, 1.5) * 0.03 - f.fx) * k; f.z = f.fz + (i.z + clamp(vz, -1.5, 1.5) * 0.03 - f.fz) * k; f.yaw = f.fy + (i.yaw - f.fy) * k;
        f.lift = Math.sin(Math.PI * f.t) * f.h;
      } else {
        f.lift = 0;
        const e = Math.hypot(f.x - i.x, f.z - i.z) + Math.abs(Math.atan2(Math.sin(f.yaw - i.yaw), Math.cos(f.yaw - i.yaw))) * 0.14;
        if (e > err) { err = e; worst = s; }
      }
    }
    const moving = F.L.t < 1 || F.R.t < 1, limit = act ? 0.11 : speed > 0.25 ? 0.075 : 0.055;
    if (worst && err > limit && (!moving || err > 0.24)) {
      const f = F[worst];
      f.t = 0; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.d = clamp(0.24 - err * 0.35, 0.10, 0.24); f.h = Math.min(0.055, 0.018 + err * 0.16);
      this.stepped = worst;
    }
    for (const s of 'LR') {
      Object.assign(this.rig.plant[s], { x: F[s].x, z: F[s].z, yaw: F[s].yaw });
      const c = (s === 'L') === (this.g > 0) ? 'L' : 'R';
      this.P[CH['hee' + c] + 1] = F[s].lift;
      if (F[s].t < 1) this.P[CH['hee' + c]] = Math.max(this.P[CH['hee' + c]], 0.35 * Math.sin(Math.PI * F[s].t));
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
    const f = this.f, out = !!(this.fall && !this.fall.up);
    this.pain = Math.max(0, this.pain - dt * 1.9);
    this.effort = Math.max(0, this.effort - dt * 3.2);
    this.mouth = Math.max(0, this.mouth - dt * 1.6);
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 1.6 + Math.abs(Math.sin(this.t * 7.3)) * 3; this.blink = 1; }
    this.blink = Math.max(out ? 1 : 0, this.blink - dt * 7);
    f.set('pain', clamp(this.pain) * 0.95);
    f.set('effort', clamp(Math.max(this.effort, this.hold === 'win' ? 0 : 0.18) * (1 - this.pain * 0.6)));
    f.set('open', clamp(Math.max(this.mouth, this.tired * (0.32 + 0.22 * Math.sin(this.t * 7)), this.key === 'gasp' || this.key === 'stun' ? 0.6 : 0, out ? 0.5 : 0, this.hold === 'win' ? 0.75 : 0, act ? this.effort * 0.22 : 0)));
    f.set('blink', clamp(this.blink * 1.3));
    if (foe) {
      v.copy(opt.look || foe.rig.anchor.head).sub(this.rig.anchor.head).applyQuaternion(q.copy(this.rig.q.head).invert());
      const gx = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.35, 0.35), gy = clamp(Math.atan2(v.x, v.z), -0.5, 0.5);
      const k = 1 - Math.exp(-18 * dt);
      f.gaze.x += ((this.key === 'stun' ? Math.sin(this.t * 4) * 0.2 : gx) - f.gaze.x) * k;
      f.gaze.y += ((this.key === 'stun' ? Math.cos(this.t * 3.1) * 0.3 : gy) - f.gaze.y) * k;
    }
    this.lastAct = null;
  }
}
