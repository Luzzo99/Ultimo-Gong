// A boxer's fall: particles on the joints, kept together by distance constraints.
// Starts from the current pose and speed, keeps some stiffness at first, then lets go.
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), m = new THREE.Matrix4(), q1 = new THREE.Quaternion();
const RING = 2.90; // nobody falls through the ropes: they give a little, and hold
const RAD = { pelvis: 0.115, chest: 0.12, neck: 0.075, top: 0.075, nose: 0.05, armL: 0.075, armR: 0.075, foreL: 0.05, foreR: 0.05, fistL: 0.065, fistR: 0.065, thighL: 0.10, thighR: 0.10, shinL: 0.065, shinR: 0.065, footL: 0.075, footR: 0.075, tipL: 0.03, tipR: 0.03 };

function basis(x, y, out) { // X towards the left side, Y up along the body
  a4.crossVectors(x, y).normalize();
  a3.crossVectors(y, a4).normalize();
  return out.setFromRotationMatrix(m.makeBasis(a3, a1.copy(y).normalize(), a4));
}

export class Ragdoll {
  constructor(rig) {
    this.rig = rig;
    const { p, q, J } = rig, k = rig.scale;
    this.pt = {};
    const add = (n, pos) => { this.pt[n] = { n, x: pos.clone(), o: pos.clone(), r: RAD[n] * k, w: n === 'pelvis' ? 0.5 : n === 'chest' ? 0.55 : /foot|tip|fist/.test(n) ? 1.2 : 1 }; };
    add('pelvis', p.pelvis); add('chest', p.chest); add('neck', p.neck);
    add('top', a1.subVectors(J.headTop, J.head).applyQuaternion(q.head).add(p.head));
    add('nose', a1.set(0, 0.02 * k, 0.11 * k).applyQuaternion(q.head).add(p.head));
    for (const s of ['L', 'R']) {
      add('arm' + s, p['arm' + s]); add('fore' + s, p['fore' + s]); add('fist' + s, rig.anchor['fist' + s]);
      add('thigh' + s, p['thigh' + s]); add('shin' + s, p['shin' + s]); add('foot' + s, p['foot' + s]); add('tip' + s, p['toe' + s]);
    }
    this.list = Object.values(this.pt);
    const P = this.pt;
    this.c = [];
    // [a, b, length, stiffness, kind] kind: 0 keep, 1 at least, 2 only while stiff, 3 at least, once limp
    const link = (a, b, s = 1, kind = 0, k2 = 1) => this.c.push([P[a], P[b], P[a].x.distanceTo(P[b].x) * k2, s, kind]);
    const rest = (a, b, d) => { this.c.push([P[a], P[b], d, 1, 0]); };
    const D = (a, b) => J[a].distanceTo(J[b]);
    rest('pelvis', 'thighL', D('pelvis', 'thighL')); rest('pelvis', 'thighR', D('pelvis', 'thighR')); rest('thighL', 'thighR', D('thighL', 'thighR'));
    rest('pelvis', 'chest', D('pelvis', 'chest')); rest('chest', 'neck', D('chest', 'neck'));
    rest('chest', 'armL', D('chest', 'armL')); rest('chest', 'armR', D('chest', 'armR')); rest('armL', 'armR', D('armL', 'armR')); rest('neck', 'armL', D('neck', 'armL')); rest('neck', 'armR', D('neck', 'armR'));
    link('thighL', 'chest', 0.6); link('thighR', 'chest', 0.6);
    for (const [a, b] of [['thighL', 'armL'], ['thighR', 'armR'], ['thighL', 'armR'], ['thighR', 'armL']]) this.c.push([P[a], P[b], D(a, b), 0.12, 0]);
    link('neck', 'top'); link('neck', 'nose'); link('top', 'nose');
    for (const s of ['L', 'R']) { link('arm' + s, 'top', 0.18); link('arm' + s, 'nose', 0.10); link('chest', 'nose', 0.12); }
    for (const s of ['L', 'R']) {
      rest('arm' + s, 'fore' + s, D('arm' + s, 'fore' + s)); link('fore' + s, 'fist' + s);
      rest('thigh' + s, 'shin' + s, D('thigh' + s, 'shin' + s)); rest('shin' + s, 'foot' + s, D('shin' + s, 'foot' + s)); link('foot' + s, 'tip' + s); link('shin' + s, 'tip' + s, 0.35);
      // Joints do not fold flat.
      this.c.push([P['arm' + s], P['fist' + s], 0.22 * k, 1, 1], [P['thigh' + s], P['foot' + s], 0.34 * k, 1, 1], [P['fist' + s], P.pelvis, 0.20 * k, 1, 1], [P['fist' + s], P.chest, 0.19 * k, 1, 1], [P['fore' + s], P.chest, 0.17 * k, 1, 1]);
      // Limp limbs slide open instead of staying folded.
      const leg = D('thigh' + s, 'shin' + s) + D('shin' + s, 'foot' + s);
      this.c.push([P['thigh' + s], P['foot' + s], leg * (s === 'L' ? 0.93 : 0.84), 0.05, 3], [P['foot' + s], P.chest, leg * (s === 'L' ? 1.42 : 1.30), 0.035, 3]);
      this.c.push([P['fist' + s], P.chest, (s === 'L' ? 0.46 : 0.38) * k, 0.03, 3], [P['fore' + s], P['thigh' + s], 0.40 * k, 0.03, 3]);
      // While still "awake": the shape of the pose.
      link('thigh' + s, 'foot' + s, 0.5, 2); link('foot' + s, 'chest', 0.35, 2); link('arm' + s, 'fist' + s, 0.12, 2); link('fist' + s, 'chest', 0.10, 2);
    }
    this.c.push([P.shinL, P.shinR, 0.13 * k, 1, 1], [P.footL, P.footR, 0.14 * k, 1, 1], [P.fistL, P.fistR, 0.13 * k, 1, 1]);
    this.t = 0; this.acc = 0; this.stiff = 0.3; this.still = 0;
    this.thud = 0;
    this.ring = Math.max(RING, ...this.list.map((p) => Math.max(Math.abs(p.x.x), Math.abs(p.x.z)))); // whoever is already leaning on them is not thrown back in one step
  }
  at(n) { return this.pt[n].x; }

  /** Velocity (m/s) mostly to the head and shoulders. */
  kick(x, y, z, stiff) {
    this.stiff = stiff;
    const h = 1 / 120, W = { top: 1.25, nose: 1.25, neck: 1.1, armL: 0.95, armR: 0.95, chest: 0.85, pelvis: 0.45, thighL: 0.40, thighR: 0.40, foreL: 0.6, foreR: 0.6, fistL: 0.5, fistR: 0.5 };
    for (const p of this.list) { const k = W[p.n] || 0.05; p.o.x -= x * k * h; p.o.y -= y * k * h; p.o.z -= z * k * h; }
  }

  /** from: true as soon as he lies still, not before that many seconds; the longer it lasts, the less still he has to be. Whoever slides down the ropes does not lie yet. */
  step(dt, from = Infinity) {
    this.acc = Math.min(this.acc + dt, 0.05);
    const h = 1 / 120;
    while (this.acc >= h) { this.acc -= h; this.tick(h); const late = this.t - from; if (late > 0 && this.pt.pelvis.x.y < 0.45 * this.rig.scale && !this.list.some((p) => p.x.distanceTo(p.o) > (0.5 + 0.6 * late) * h)) return true; }
    return false;
  }
  tick(h) {
    this.t += h;
    const hold = Math.max(0, 1 - this.t / this.stiff), limp = Math.min(1, Math.max(0, (this.t - this.stiff - 0.12) / 0.45)), g = 9.8 * h * h, P = this.pt;
    for (const p of this.list) {
      const vx = p.x.x - p.o.x, vy = p.x.y - p.o.y, vz = p.x.z - p.o.z, d = 0.996;
      p.o.copy(p.x);
      p.x.x += vx * d; p.x.y += vy * d - g; p.x.z += vz * d;
    }
    for (let it = 0; it < 10; it++) {
      for (const [a, b, len, s, kind] of this.c) {
        if ((kind === 2 && hold <= 0) || (kind === 3 && limp <= 0)) continue;
        a1.subVectors(b.x, a.x);
        const d = a1.length() || 1e-5;
        if ((kind === 1 || kind === 3) && d >= len) continue;
        const k = ((d - len) / d) * (kind === 2 ? s * hold : kind === 3 ? s * limp : s) / (a.w + b.w);
        a.x.addScaledVector(a1, k * a.w); b.x.addScaledVector(a1, -k * b.w);
      }
      // Knees bend forward, elbows backward (relative to the pelvis and chest).
      this.side(a2.subVectors(P.thighL.x, P.thighR.x), a3.subVectors(P.chest.x, P.pelvis.x));
      const f = a4;
      for (const s of ['L', 'R']) {
        this.hinge(P['thigh' + s], P['shin' + s], P['foot' + s], f, 0.012);
        this.hinge(P['arm' + s], P['fore' + s], P['fist' + s], f, -0.004);
      }
      // The back of a limp man does not stay bent backward: on his back or on his side, his own weight takes his chest down until it is no more than flat between hips and neck. Nobody lies like a bridge.
      const arch = limp * Math.min(1, Math.max(0, 0.5 + 2.5 * f.y)) * (a1.subVectors(P.chest.x, P.neck.x).dot(f) - 0.05 * this.rig.scale);
      if (arch > 0) { P.chest.x.y -= 0.016 * arch; P.neck.x.addScaledVector(f, 0.01 * arch); }
      if (!it) { const R = (this.ring = Math.max(RING, this.ring - h * 0.5)); for (const p of this.list) { p.x.x = Math.min(R, Math.max(-R, p.x.x)); p.x.z = Math.min(R, Math.max(-R, p.x.z)); } }
      for (const p of this.list) if (p.x.y < p.r) {
        if (!it) { const v = p.o.y - p.x.y; if (v > 0.014 && (p.n === 'chest' || p.n === 'pelvis' || p.n === 'top')) this.thud = Math.max(this.thud, v * 60); }
        p.x.y = p.r;
        const k = 0.42; p.o.x += (p.x.x - p.o.x) * k; p.o.z += (p.x.z - p.o.z) * k; // friction
        p.o.y += (p.x.y - p.o.y) * 0.85;
      }
    }
  }
  side(x, y) { a4.crossVectors(x, y).normalize(); }
  hinge(a, b, c, f, min) {
    const mx = (a.x.x + c.x.x) / 2, my = (a.x.y + c.x.y) / 2, mz = (a.x.z + c.x.z) / 2;
    const d = (b.x.x - mx) * f.x + (b.x.y - my) * f.y + (b.x.z - mz) * f.z, e = min > 0 ? min - d : d - min;
    if (min > 0 ? d < min : d > -min) { const k = (min > 0 ? e : -e) * 0.35; b.x.addScaledVector(f, k); a.x.addScaledVector(f, -k * 0.5); c.x.addScaledVector(f, -k * 0.5); }
  }

  /** Writes bones from the particles. */
  apply() {
    const { rig, pt: P } = this, { p, q, J, off } = rig;
    basis(a2.subVectors(P.thighL.x, P.thighR.x), a3.subVectors(P.chest.x, P.pelvis.x).clone(), q.pelvis);
    // In the bind pose pelvis -> chest is not exactly vertical: remove that lean.
    fix(q.pelvis, J.pelvis, J.chest);
    basis(a2.subVectors(P.armL.x, P.armR.x), a3.subVectors(P.neck.x, P.chest.x).clone(), q.chest);
    fix(q.chest, J.chest, J.neck);
    p.pelvis.copy(P.pelvis.x);
    q.spineA.copy(q.pelvis).slerp(q.chest, 0.33); q.spineB.copy(q.pelvis).slerp(q.chest, 0.66);
    const put = (n, par) => p[n].copy(off[n]).applyQuaternion(q[par]).add(p[par]);
    put('spineA', 'pelvis'); put('spineB', 'spineA'); put('chest', 'spineB');
    // Bent from bone to bone the spine does not end where the chest lies: up to a hand lower, and neck and head went under the canvas after it. The chest is where it fell, and what was missing is shared out along the back.
    a1.subVectors(P.chest.x, p.chest); p.spineA.addScaledVector(a1, 0.33); p.spineB.addScaledVector(a1, 0.66); p.chest.copy(P.chest.x); put('neck', 'chest');
    // Head from top and nose.
    a2.subVectors(P.top.x, P.neck.x).normalize(); a3.subVectors(P.nose.x, P.neck.x);
    const x = a1.crossVectors(a2, a3).normalize().clone(), z = V().crossVectors(x, a2);
    q.head.setFromRotationMatrix(m.makeBasis(x, a2, z));
    q.neck.copy(q.chest).slerp(q.head, 0.5);
    put('head', 'neck');
    for (const s of ['L', 'R']) {
      q['clav' + s].copy(q.chest); put('clav' + s, 'chest'); put('arm' + s, 'clav' + s); put('thigh' + s, 'pelvis');
      this.limb('arm' + s, 'fore' + s, 'hand' + s, P['fore' + s].x, P['fist' + s].x, q.chest, -1);
      q['hand' + s].copy(q['fore' + s]);
      this.limb('thigh' + s, 'shin' + s, 'foot' + s, P['shin' + s].x, P['foot' + s].x, q.pelvis, 1);
      // Foot follows its tip.
      a1.subVectors(P['tip' + s].x, P['foot' + s].x).normalize(); a2.copy(off['toe' + s]).normalize();
      q1.copy(q['shin' + s]); a2.applyQuaternion(q1);
      q['foot' + s].setFromUnitVectors(a2, a1).multiply(q1);
      q['toe' + s].copy(q['foot' + s]);
      p['toe' + s].copy(off['toe' + s]).applyQuaternion(q['foot' + s]).add(p['foot' + s]);
    }
  }
  limb(a, b, c, mid, end, body, dir) {
    const { rig } = this, { p, q } = rig, s = a.slice(-1), l1 = rig.len[a], l2 = rig.len[b];
    a1.subVectors(mid, p[a]).normalize();
    const u = a1.clone();
    p[b].copy(p[a]).addScaledVector(u, l1);
    const f = a2.subVectors(end, p[b]).normalize().clone();
    p[c].copy(p[b]).addScaledVector(f, l2);
    // Hinge axis: from the bend itself, or sideways when the limb is straight.
    const side = V().set(dir > 0 ? 1 : (s === 'L' ? -1 : 1) * 0 - 1, 0, 0).applyQuaternion(body), h = V().crossVectors(u, f), w = Math.min(1, h.length() * 4);
    if (dir > 0 ? h.dot(side) < 0 : false) h.negate();
    h.normalize().multiplyScalar(w).addScaledVector(side, 1 - w);
    rig.orient(a, u, h); rig.orient(b, f, h);
  }
}

const tilt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
function fix(q, a, b) { q.multiply(tilt.setFromUnitVectors(a2.subVectors(b, a).normalize(), up)); }
