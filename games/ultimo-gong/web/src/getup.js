// From the canvas to his feet. A body that lies there does not come out of the poses of a boxer, that are built from the feet and the hips: here a pose is made of the joints themselves.
// Where the seat is and how the trunk lies over it, the spots of the canvas that gloves and feet are on, and the arms and the legs that reach them. The poses are in poses.js (FLOOR).
import * as THREE from 'three';
import { twoBone } from './rig.js';
import { FLOOR } from './poses.js';
import { clamp, smooth as ss, turnOf } from './moves.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), u1 = V(), u2 = V(), u3 = V(), u4 = V(), tip = V(), pole = V(), hinge = V(), q1 = Q(), q2 = Q(), one = Q(), e1 = new THREE.Euler();
const eul = (a, b, c, o, q) => q.setFromEuler(e1.set(a, b, c, o)), side = (s) => (s === 'L' ? 1 : -1), short = (q) => (q.w < 0 ? q.set(-q.x, -q.y, -q.z, -q.w) : q);
// The numbers of a pose, metres on a body of 1.80 m from the spot of the canvas where his seat lay. pel: the hips; lie: which way he points, pitch (-90 degrees on his back, 90 on his face), lean, roll about his own
// spine; spn, hed: chest against hips, head against chest; arm: middle of the glove, how it is turned, how the upper arm is turned, how much the elbow is bent, which way each of the two bones goes over the canvas, how far
// from straight up the elbow sticks out, collar bone; leg: the same of ankle, foot, thigh, knee, the bend of the toes, and whether the knee is on the canvas.
const AT = { pel: 0, lie: 3, spn: 7, hed: 11, armL: 15, armR: 32, legL: 49, legR: 66 }, N = 83, LIMBS = ['armL', 'armR', 'legL', 'legR'], TURNS = [AT.spn, AT.hed, ...LIMBS.flatMap((n) => [AT[n] + 3, AT[n] + 7])], WAYS = LIMBS.flatMap((n) => [AT[n] + 12, AT[n] + 13]), OUT = LIMBS.map((n) => AT[n] + 14), BONE = { arm: ['arm', 'fore', 'hand'], leg: ['thigh', 'shin', 'foot'] };
const BONES = ['neck', 'clavL', 'armL', 'foreL', 'clavR', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR'], BACK = ['spineA', 'spineB', 'chest'], TRUNK = ['pelvis', ...BACK, 'neck', 'head', 'thighL', 'thighR', 'clavL', 'clavR', 'armL', 'armR'];
const ON = { seat: 0.115, hip: 0.10, arm: 0.075, head: 0.085, elbow: 0.047, knee: 0.060 }; // how high the middle of a joint is when it lies on the canvas
/** Where a bone of length l ends that starts at a and points along d; no lower than `low`: then it lies along the canvas, the way it was going or, if it would stand on end there, the way `way`: so it never turns over. on: it ends exactly at `low`. */
const lies = (a, d, l, low, way, out, on) => { const y = Math.max(-1, (low - a.y) / l); if (d.y < y || on) { const c = clamp((y - d.y) * 4) * 0.5, x = d.x + c * Math.sin(way), z = d.z + c * Math.cos(way), h = Math.sqrt(Math.max(0, 1 - y * y)) / (Math.hypot(x, z) || 1); d.set(x * h, y, z * h); } return out.copy(a).addScaledVector(d, l); };
/** A curve from a to b, u from 0 to 1, that leaves and arrives with these slopes; and the slope between two stretches, nought where it turns back: nothing goes farther than it was told. */
const arc = (a, b, m, n, u) => a + u * (m + u * (3 * (b - a) - 2 * m - n + u * (m + n - 2 * (b - a)))), slope = (p, q, w = 1, v = 1) => (p * q <= 0 ? 0 : (3 * (w + v)) / ((2 * v + w) / p + (v + 2 * w) / q));
// How fast what goes on this way, metres a second; and the poses that he leaves out when he is in a hurry.
const PACE = [['head', 1.9], ['handL', 2.7], ['handR', 2.7], ['foreL', 2.4], ['foreR', 2.4], ['shinL', 2.4], ['shinR', 2.4], ['footL', 2.6], ['footR', 2.6], ['pelvis', 2]], SKIP = [1, 5];
// What a glove cannot go through: trunk, thighs and shins, thick at one end and at the other.
const SOLID = [['pelvis', 'chest', 0.125, 0.115], ['chest', 'neck', 0.13, 0.07], ['thighL', 'shinL', 0.085, 0.055], ['thighR', 'shinR', 0.085, 0.055], ['shinL', 'footL', 0.055, 0.045], ['shinR', 'footR', 0.055, 0.045]];
const LOW = [['pelvis', ON.seat], ['thighL', ON.hip], ['thighR', ON.hip], ['armL', ON.arm], ['armR', ON.arm]], PALM = 0.075, FIST = V(0.082, 0.068, 0.10), ROPES = 2.86; // a glove: how far from the wrist its middle is, and how thick it is from there

export class Getup {
  /** rig: a body that lies still. base: where he will look. g: 1 with the left foot forward, -1 with the right one. feet: where they belong in his stance. */
  constructor(rig, base, g, feet) {
    this.r = rig; this.k = rig.scale; this.x = rig.p.pelvis.x; this.z = rig.p.pelvis.z; this.yaw = base.yaw; this.g = g; this.feet = feet; this.now = new Float64Array(N); this.end = new Float64Array(N);
    this.palm = { L: 0.5 + 0.5 * (rig.len.handL / 0.1158), R: 0.5 + 0.5 * (rig.len.handR / 0.1158) }; this.sort(); this.lay();
    this.p = this.v = this.stir = this.c = 0; this.w = 1; this.run = null; // how far he is, in poses, and how fast he goes on; how much he stirs; the clock of the count; how much there is still of the way he fell; the road that he is on
  }

  /** The way he lies, from what is measured on him. face: on his face. sit: his feet are towards where he will look, or nearly: he sits up over an arm; otherwise his head is, and he pushes himself up from the canvas.
   *  arm: the one that carries him. turn: how far he has to turn, meanwhile. */
  sort() {
    const { q } = this.r, up = v1.copy(UP).applyQuaternion(q.pelvis), head = turnOf(Math.atan2(up.x, up.z) - this.yaw), left = v2.copy(RIGHT).applyQuaternion(q.pelvis).y; this.face = v3.set(0, 0, 1).applyQuaternion(q.pelvis).y < 0;
    this.toHead = head; this.toFeet = turnOf(head + PI); this.sit = Math.abs(this.toFeet) + (this.face ? 0.6 : 0) < Math.abs(head) + (this.face ? 0 : 1.2); this.turn = this.sit ? this.toFeet : head;
    // The arm of the side that is already the lower one, of the side that he turns to, rather the one of the foot behind; and not where the ropes are.
    const out = (s) => { const a = this.yaw + this.toFeet, x = this.x + (side(s) * 0.5 * Math.cos(a) - 0.4 * Math.sin(a)) * this.k, z = this.z - (side(s) * 0.5 * Math.sin(a) + 0.4 * Math.cos(a)) * this.k; return Math.max(0, Math.abs(x) - ROPES, Math.abs(z) - ROPES) * 3; };
    const over = (s) => left * side(s) + this.turn * side(s) * 0.3 + (side(s) === this.g ? 0.15 : 0) + out(s); this.arm = over('L') < over('R') ? 'L' : 'R'; this.over = v2.copy(RIGHT).applyQuaternion(q.pelvis).setY(0).multiplyScalar(this.face === this.sit ? side(this.arm) * 0.35 * this.k : 0).clone(); // rolling over takes him to that side
  }

  /** The poses of his way up, on this body, from where he lies. */
  lay() {
    const { r, arm, g } = this, F = FLOOR, near = this.face ? F.face : F.back, m = -side(arm), lay = BACK.map((n) => r.p[n].clone()), was = BONES.map((n) => r.q[n].clone()), K = (this.keys = []), add = (P, by) => K.push(this.make(P, by, K.at(-1)));
    K.push(this.read(new Float64Array(N), this.face ? this.toHead : this.toFeet, this.face)); this.next = this.sit ? F.sit : F.push; add(near.head, m); add(this.face && !this.sit ? near.elbow : F.back.elbow, m); add(this.next, m); const [n, up] = this.sit ? [m, F.lift] : [g, F.fours]; add(up, n); add(this.sit ? F.kneel : { ...F.kneel, on: 'lr', al: up.al, ar: up.ar }, n); add(F.knee, n);
    // One way of saying which way he points for all of them, and he rolls over the arm that carries him.
    for (let i = K.length - 2; i >= 0; i--) {
      const a = K[i], b = K[i + 1]; if (Math.abs(a[3] - b[3]) > 2.2) { a[3] += a[3] < b[3] ? PI : -PI; a[4] *= -1; a[5] *= -1; a[6] += PI; }
      let d = turnOf(a[6] - b[6]); if (Math.abs(d) > 1.2 && d * m > 0 === this.sit) d -= Math.sign(d) * 2 * PI; a[6] = b[6] + d;
    }
    for (const i of [...WAYS, ...OUT]) if (K[0][i] !== K[0][i]) K[0][i] = K.find((a) => a[i] === a[i])?.[i] ?? 0; K.forEach((a, i) => i && this.near(a, K[i - 1])); K.push(this.end); this.now.set(K[0]);
    // What the way of falling has that these poses have not (a chest off its spine, a neck, an elbow that points elsewhere) melts away in the first moments.
    const L = (this.rest = { back: BACK.map(V), deep: {} }); for (const n of BONES) L[n] = Q(); this.trunk(K[0]); BACK.forEach((n, i) => L.back[i].subVectors(lay[i], r.p[n]).applyQuaternion(q1.copy(r.q.pelvis).invert())); this.set(K[0], 1, {}); BONES.forEach((n, i) => L[n].copy(r.q[n]).invert().multiply(was[i]));
  }
  /** The same pose, said so that the way to it from the one before is the short one. */
  near(F, was) { for (const i of TURNS) if (F[i] * was[i] + F[i + 1] * was[i + 1] + F[i + 2] * was[i + 2] + F[i + 3] * was[i + 3] < 0) for (let j = 0; j < 4; j++) F[i + j] *= -1; for (const i of WAYS) F[i] = F[i] === F[i] ? was[i] + turnOf(F[i] - was[i]) : was[i]; for (const i of OUT) if (F[i] !== F[i]) F[i] = was[i]; return F; }
  /** Where he goes: the stance that the rig has now. */
  aim() { this.near(this.read(this.end), this.keys.at(-2)); return this; }

  // ---- from numbers to joints and back
  get(F, i, q) { return q.set(F[i], F[i + 1], F[i + 2], F[i + 3]).normalize(); }
  put(F, i, q) { F[i] = q.x; F[i + 1] = q.y; F[i + 2] = q.z; F[i + 3] = q.w; }
  spot(F, i, v) { return v.set(this.x + F[i] * this.k, F[i + 1] * this.k, this.z + F[i + 2] * this.k); }
  mark(F, i, v) { F[i] = (v.x - this.x) / this.k; F[i + 1] = v.y / this.k; F[i + 2] = (v.z - this.z) / this.k; }

  /** The numbers of the pose that the rig has now. to: which way he points when he lies, against where he will look; nothing: he stands. */
  read(F, to, face) {
    const { r } = this, { p, q } = r; this.mark(F, 0, p.pelvis);
    if (to === undefined) { e1.setFromQuaternion(q.pelvis, 'YZX'); F[3] = this.yaw + turnOf(e1.y - this.yaw); F[4] = e1.x; F[5] = e1.z; F[6] = 0; }
    else { const a = Math.acos(clamp(v1.copy(UP).applyQuaternion(q.pelvis).y, -1, 1)) * (face ? 1 : -1); F[3] = this.yaw + to; F[4] = a; F[5] = 0; eul(a, F[3], 0, 'YZX', q1).invert().multiply(q.pelvis); F[6] = 2 * Math.atan2(q1.y, q1.w); }
    const rel = (i, a, b) => this.put(F, i, short(q1.copy(q[a]).invert().multiply(q[b]))); rel(AT.spn, 'pelvis', 'chest'); rel(AT.hed, 'chest', 'head');
    for (const s of 'LR') {
      const A = AT['arm' + s], G = AT['leg' + s]; this.mark(F, A, this.fist(s, v1).add(p['hand' + s])); this.put(F, A + 3, q['hand' + s]); this.bent(F, 'arm', s); e1.setFromQuaternion(q1.copy(q.chest).invert().multiply(q['clav' + s]), 'YXZ'); F[A + 15] = e1.z * side(s); F[A + 16] = -e1.y * side(s);
      this.mark(F, G, p['foot' + s]); this.put(F, G + 3, q['foot' + s]); this.bent(F, 'leg', s); q1.copy(q['foot' + s]).invert().multiply(q['toe' + s]); F[G + 15] = 2 * Math.atan2(q1.x, q1.w); F[G + 16] = p['shin' + s].y < (ON.knee + 0.03) * r.scale ? 1 : 0;
    }
    return F;
  }
  /** A limb as the rig has it. A bone that stands on end goes nowhere over the canvas. */
  bent(F, what, s) {
    const [a, b, c] = BONE[what], { p, q } = this.r, i = AT[what + s] + 7, way = (d) => (Math.hypot(d.x, d.z) < 0.2 ? NaN : Math.atan2(d.x, d.z)); v1.subVectors(p[b + s], p[a + s]).normalize(); v2.subVectors(p[c + s], p[b + s]).normalize();
    this.put(F, i, q[a + s]); F[i + 4] = v1.angleTo(v2); F[i + 5] = way(v1); F[i + 6] = way(v2); const n = u1.subVectors(p[c + s], p[a + s]).normalize(), e = v1.addScaledVector(n, -v1.dot(n)), o = u2.crossVectors(n, UP); F[i + 7] = e.length() < 0.1 || o.length() < 0.4 ? NaN : Math.atan2(e.dot(o) / o.length(), e.y / o.length());
  }
  /** From the wrist to the middle of the glove. */
  fist(s, out) { return out.copy(this.r['kn' + s]).normalize().applyQuaternion(this.r.q['hand' + s]).multiplyScalar(PALM * this.palm[s]); }
  /** How high that middle is when the glove lies on the canvas as it is turned now. */
  thick(s) { q2.copy(this.r.q['hand' + s]).multiply(this.r['glove' + s]).invert(); v4.copy(UP).applyQuaternion(q2); return this.palm[s] * Math.hypot(v4.x * FIST.x, v4.y * FIST.y, v4.z * FIST.z); }

  /** Hips, back, shoulders and head of a pose. */
  trunk(F, w = 0) {
    const { r, k, rest: L } = this, { p, q, off } = r, place = (n, a) => p[n].copy(off[n]).applyQuaternion(q[a]).add(p[a]); this.spot(F, 0, p.pelvis); eul(F[4], F[3], F[5], 'YZX', q.pelvis).multiply(q1.setFromAxisAngle(UP, F[6]));
    q.chest.copy(q.pelvis).multiply(this.get(F, AT.spn, q1)); q.spineA.copy(q.pelvis).slerp(q.chest, 1 / 3); q.spineB.copy(q.pelvis).slerp(q.chest, 2 / 3); place('spineA', 'pelvis'); place('spineB', 'spineA'); place('chest', 'spineB'); if (w > 0) BACK.forEach((n, i) => p[n].addScaledVector(v1.copy(L.back[i]).applyQuaternion(q.pelvis), w));
    q.head.copy(q.chest).multiply(this.get(F, AT.hed, q1)); q.neck.copy(q.chest).slerp(q.head, 0.45); if (w > 0) q.neck.multiply(q1.copy(one).slerp(L.neck, w)); place('neck', 'chest'); place('head', 'neck');
    for (const s of 'LR') { const A = AT['arm' + s]; place('thigh' + s, 'pelvis'); q['clav' + s].copy(q.chest).multiply(eul(0, -side(s) * F[A + 16], side(s) * F[A + 15], 'YXZ', q1)); place('clav' + s, 'chest'); place('arm' + s, 'clav' + s); }
  }

  /** An elbow or a knee that would be under the canvas goes round the line of its limb until it lies on it. */
  above(a, mid, end, least) {
    if (mid.y >= least) return; const n = u1.subVectors(end, a).normalize(), c = u2.subVectors(mid, a), e = u3.copy(c).addScaledVector(n, -c.dot(n)), rad = e.length(), up = u4.set(0, 1, 0).addScaledVector(n, -n.y), m = up.length(); if (rad < 1e-4 || m < 1e-3) return;
    c.subVectors(mid, e); up.multiplyScalar(1 / m); const cos = Math.min(1, (least - c.y) / (rad * m)); e.addScaledVector(up, -e.dot(up)); if (e.lengthSq() < 1e-8) e.crossVectors(n, up); mid.copy(c).addScaledVector(up, rad * cos).addScaledVector(e.normalize(), rad * Math.sqrt(Math.max(0, 1 - cos * cos)));
  }
  /** A limb of two bones. nailed: its end stays exactly where it is, and elbow or knee point where the upper bone says. Otherwise the two bones are turned as they are told and the end is where they bring it, but no lower than `low`. */
  limb(what, s, F, least, w, low, nailed, on) {
    const [a, b, c] = BONE[what], { p, q, len, bind } = this.r, i = AT[what + s] + 7, A = p[a + s], M = p[b + s], E = p[c + s], l1 = len[a + s], l2 = len[b + s], up = this.get(F, i, q1).multiply(q2.copy(bind[a + s]).invert()), axis = hinge.set(1, 0, 0).applyQuaternion(up);
    if (nailed) {
      const n = v1.subVectors(E, A).normalize(), o = v3.crossVectors(n, UP), h = o.length(), t = what === 'arm' ? ss((h - 0.45) / 0.35) : 0; pole.crossVectors(n, axis).normalize().multiplyScalar(1 - t); if (t > 0) pole.addScaledVector(o, (t * Math.sin(F[i + 7])) / h).addScaledVector(v2.set(0, 1, 0).addScaledVector(n, -n.y), (t * Math.cos(F[i + 7])) / h);
      twoBone(A, E, l1, l2, pole, M, v2); this.above(A, M, E, M.y + this.under(b + s, M.y, least, w)); v1.subVectors(M, A).normalize(); v2.subVectors(E, M).normalize();
    } else { v1.set(0, 1, 0).applyQuaternion(up); v2.copy(v1).applyAxisAngle(axis, F[i + 4]); const y = A.y + v1.y * l1, d = this.under(b + s, y, least, w); lies(A, v1, l1, y + d, F[i + 5], M, on); lies(M, v2, l2, low, F[i + 6], E); }
    v3.crossVectors(v1, v2); const f = Math.min(1, v3.length() * 4); hinge.multiplyScalar(1 - f).add(v3.normalize().multiplyScalar(f)); this.r.orient(a + s, v1, hinge); this.r.orient(b + s, v2, hinge);
  }
  /** A glove on its way does not go through him: it goes round, on the side of its own shoulder. much: how much of that. */
  clear(s, much) {
    const { p, q, len } = this.r, low = this.thick(s) * this.k, c = u1.copy(p['hand' + s]).add(this.fist(s, v1)), was = u2.copy(c), own = u3.set(side(s), 0, 0).applyQuaternion(q.chest), axis = u4.copy(hinge), A = p['arm' + s], M = p['fore' + s], E = p['hand' + s];
    for (let n = 0; n < 2; n++) for (const [a, b, ra, rb] of SOLID) {
      const u = v1.subVectors(p[b], p[a]), t = clamp(v2.subVectors(c, p[a]).dot(u) / u.lengthSq()), d = v2.addScaledVector(u, -t), l = d.length(), r = (ra + (rb - ra) * t + 0.066) * this.k; if (l >= r) continue;
      const out = v3.copy(d).multiplyScalar(1 / r).addScaledVector(own, 1 - l / r); if (c.y < low + 0.05 * this.k && out.y < 0) out.y = 0; const x = d.dot(out.normalize()); c.addScaledVector(out, Math.sqrt(x * x + r * r - l * l) - x);
    }
    if (c.distanceToSquared(was) < 1e-8) return; E.addScaledVector(c.sub(was), much); twoBone(A, E, len['arm' + s], len['fore' + s], pole.crossVectors(v1.subVectors(E, A), axis), M, v2); this.above(A, M, E, ON.elbow * this.k);
    v1.subVectors(M, A).normalize(); v2.subVectors(E, M).normalize(); this.r.orient('arm' + s, v1, axis); this.r.orient('fore' + s, v2, axis);
  }
  /** The whole of him but arms and legs goes a little that way. */
  shift(d) { const { p } = this.r; for (const n of TRUNK) p[n].add(d); }
  /** How far something is under the canvas, metres: h its own thickness; as deep as he lay, at first (w). */
  under(n, y, h, w) { return h * this.k - (w > 0 ? w * (this.rest.deep[n] ??= Math.max(0, h * this.k - y)) : 0) - y; }

  /** Puts a pose on the rig. w: how much there is still of the way he fell. nail: gloves and feet that stay where they are, all of them if it is not said. */
  set(F, w = 0, nail = null) {
    const { r, k, rest: L } = this, { p, q, off, len } = r, room = {}, nailed = (n) => !nail || nail[n]; this.trunk(F, w);
    // A glove that carries him stays where it is: he goes with it if the arm is too short. And nothing of him is under the canvas.
    for (const s of 'LR') {
      const h = p['hand' + s], c = this.spot(F, AT['arm' + s], v5); this.get(F, AT['arm' + s] + 3, q['hand' + s]); const d = this.under('hand' + s, c.y, this.thick(s), w); if (d > 0) c.y += d; room[s] = Math.max(0, -d); h.copy(c).sub(this.fist(s, v1));
      const over = nailed('arm' + s) ? p['arm' + s].distanceTo(h) - (len['arm' + s] + len['fore' + s]) * 0.9985 : 0; if (over > 0) this.shift(v1.subVectors(h, p['arm' + s]).setLength(over));
    }
    const up = Math.max(0, ...LOW.map(([n, h]) => this.under(n, p[n].y, h, w)), this.under('top', v1.set(0, 0.055 * k, 0.03 * k).applyQuaternion(q.head).add(p.head).y, ON.head, w)); if (up) this.shift(v1.set(0, up, 0));
    for (const s of 'LR') {
      const G = AT['leg' + s], f = p['foot' + s]; this.get(F, G + 3, q['foot' + s]); this.spot(F, G, f); const d = this.under('foot' + s, r.sole(s), -0.005, w); if (d > 0) f.y += d; this.limb('leg', s, F, ON.knee, w, f.y - Math.max(0, -d), nailed('leg' + s), nail?.['lowleg' + s]);
      q['toe' + s].copy(q['foot' + s]).multiply(q1.setFromAxisAngle(RIGHT, F[G + 15])); p['toe' + s].copy(off['toe' + s]).applyQuaternion(q['foot' + s]).add(f);
    }
    for (const s of 'LR') { const n = nailed('arm' + s); this.limb('arm', s, F, ON.elbow, w, p['hand' + s].y - room[s], n); if (!n || room[s] > 0.03 * k) this.clear(s, clamp((1 - w) * 2.5)); }
    if (w > 0) for (const s of 'LR') for (const n of ['clav', 'arm', 'fore', 'thigh', 'shin']) q[n + s].multiply(q1.copy(one).slerp(L[n + s], w));
    return this;
  }

  /** The numbers between pose i of a list and the next, u from 0 to 1: from one to the other without stopping at them; what is on the same spot of the canvas in both does not move. from, to: only these numbers. */
  mix(K, i, u, F = this.now, from = 0, to = N) {
    const A = K[i - 1] || K.start, B = K[i], C = K[i + 1], D = K[i + 2];
    for (let j = from; j < to; j++) { const s = C[j] - B[j]; F[j] = arc(B[j], C[j], A === K.start ? (A ? A[j] : s) : slope(B[j] - A[j], s), D ? slope(s, D[j] - C[j]) : s, u); } return F;
  }
  /** What has a place to go to, from one pose to the next: gloves and feet that stay where they are or slide a little, gloves as soon as the trunk is up; and knees that are on the canvas in both. */
  same(a, b) { const o = {}, up = Math.max(Math.abs(a[4]), Math.abs(b[4])) < 1.35; for (const n of LIMBS) { const i = AT[n]; o[n] = (up && n[0] === 'a') || Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) < 0.17; if (n[0] === 'l') o['low' + n] = a[i + 16] > 0.5 && b[i + 16] > 0.5; } return o; }

  // ---- where he is on that way
  /** While the count goes on, dt seconds more of it. The player is where his bar is, up and down: 0 he lies as he fell, 3 his trunk is over his arm. Of the other one the rules know when he will be up, and nobody else must: he stirs in the
   *  same way whatever happens, his head, a hand, a leg, and only in the last second he comes up on his arm. Nobody counts any more: he sinks back. */
  wait(dt, c) {
    if (!c || c.who === 'p') { const to = c ? 3 * clamp(c.fill) : 0, e = Math.exp(-6 * dt), d = this.p - to, u = (this.v + 6 * d) * dt; this.v = (this.v - 6 * u) * e; this.p = to + (d + u) * e; this.stir *= Math.exp(-3 * dt); return this.show(); }
    this.c = Math.abs(this.c + dt - c.t) < 0.1 ? this.c + dt : c.t; const s = this.c - (c.delay + (c.at ?? 99) * 0.95 - 1); this.stir = 1; if (s <= 0) return this.show(); if (!this.run) this.road(3, 1); return this.go(s);
  }
  /** The pose of now, on the rig. */
  show() {
    const { p, stir: k, c: t, keys: K } = this, one = (a, b, c, d) => ss((t - a) / (b - a)) * (1 - ss((t - c) / (d - c))), at = (p, i = 0, l = N) => { const n = clamp(Math.floor(p), 0, 3); this.mix(K, n, p - n, this.now, i, i + l); }, more = (n, i, l) => { if (n > 0) at(p + k * n, i, l); }; at(p); this.w = 1 - ss(p / 0.9);
    if (k > 0) { more(one(2.4, 3.3, 3.9, 5.2) + one(6.0, 6.8, 7.7, 8.9), AT.hed, 4); more(one(3.4, 4.5, 5.4, 6.9) + one(7.8, 8.9, 9.6, 11), AT['arm' + this.arm], 17); more(one(4.6, 5.9, 7.2, 8.8), AT['leg' + (this.arm === 'L' ? 'R' : 'L')], 17); }
    const n = clamp(Math.floor(p), 0, 3); return this.set(this.now, this.w, this.same(K[n], K[n + 1]));
  }

  /** From where he is to pose `to` in D seconds. The part of him that has the farthest to go says how long it is from one pose to the next; if there is time left he stays on one knee, to breathe and to look, if there is not he leaves out what he can. */
  road(to, D) {
    const { p, v, k, w } = this, r = this.r, now = Float64Array.from(this.now), F = new Float64Array(N), tip = [], all = []; for (let i = Math.ceil(p + 0.3); i <= to; i++) all.push(i); let ids = all, K, T;
    const start = v > 0.05 && Float64Array.from(this.mix(this.keys, Math.floor(p), p - Math.floor(p) + 0.02, F)).map((x, j) => (x - now[j]) / 0.02);
    const need = () => {
      K = [now, ...ids.map((i) => this.keys[i])]; if (start) K.start = start; T = [0];
      for (let j = 0; j <= ids.length * 4; j++) { const i = Math.min(ids.length - 1, j >> 2), u = j / 4 - i; this.set(this.mix(K, i, u, F), i ? 0 : w * (1 - ss(u)), this.same(K[i], K[i + 1])); let most = 0; PACE.forEach(([n, c], h) => { const q = r.p[n]; if (tip[h]) { if (j) most = Math.max(most, tip[h].distanceTo(q) / (c * k)); tip[h].copy(q); } else tip[h] = q.clone(); }); if (j) T.push(most); }
      T.forEach((x, j) => { const a = v > 0.05 ? 0 : j === 1 ? 1 : j === 2 ? 0.25 : 0, b = to < 7 ? 0 : j === T.length - 1 ? 1.2 : j === T.length - 2 ? 0.4 : 0; T[j] *= 1 + a + b; }); return T.reduce((a, b) => a + b);
    };
    let all_ = need(); if (all_ > D * 0.95) { ids = all.filter((i) => !SKIP.includes(i)); all_ = need(); }
    const c = Math.min(1.25, D / all_), more = D - c * all_, knees = [5, 6].map((i) => ids.indexOf(i) + 1).filter((i) => i); for (let j = 1; j < T.length; j++) T[j] = T[j - 1] + c * T[j] + (knees.some((i) => j === i * 4 || j === i * 4 + 1) ? more / knees.length / 2 : knees.length ? 0 : more / (T.length - 1));
    this.run = { K, T, w, ids: [p, ...ids], v: v > 0.05 ? v : 0, end: to < 7 ? null : 0 }; return this;
  }
  /** s seconds down that road. */
  go(s) {
    const { K, T, w, ids, v, end } = this.run, n = T.length - 1; let j = 0; while (j < n - 1 && s > T[j + 1]) j++; const h = T[j + 1] - T[j], g = (i) => 0.25 / (T[i + 1] - T[i]), l = g(j), S = (i) => (i ? (i < n ? slope(g(i - 1), g(i), T[i] - T[i - 1], T[i + 1] - T[i]) : end ?? g(n - 1)) : Math.min(v, 3 * g(0)));
    const x = arc(j / 4, (j + 1) / 4, h * S(j), h * S(j + 1), Math.min(1, (s - T[j]) / h)), i = Math.min(K.length - 2, Math.floor(x)); this.p = ids[i] + (ids[i + 1] - ids[i]) * (x - i); this.v = 0; this.w = i ? 0 : w * (1 - ss(x)); return this.set(this.mix(K, i, x - i), this.w, this.same(K[i], K[i + 1]));
  }

  // ---- a pose of the list on this body
  /** m: 1 as it is written, -1 mirrored. was: the numbers of the pose before. */
  make(K, m, was) {
    const { r, k, g } = this, { p, q, off, len } = r, F = new Float64Array(N), name = (c, m_ = m) => ((c === 'l') === m_ > 0 ? 'L' : 'R'), leg = (c) => name(c, g), left = !K.z || (K.z === 'feet') === this.sit ? this.turn * (1 - K.turn) : K.z === 'feet' ? this.toFeet : this.toHead, yaw = this.yaw + left, cs = Math.cos(yaw), sn = Math.sin(yaw), ox = this.x + this.over.x * (K.roll || 0), oz = this.z + this.over.z * (K.roll || 0);
    const dir = (a, o, m_ = m) => o.set(m_ * a[0] * cs + a[2] * sn, a[1], -m_ * a[0] * sn + a[2] * cs), spot = (a, y, o, m_ = m) => { dir([a[0], y, a.at(-1)], o, m_).multiplyScalar(k); o.x = clamp(o.x + ox, -ROPES, ROPES); o.z = clamp(o.z + oz, -ROPES, ROPES); return o; };
    if (K.only) return spot(K.only, 0.085, was); // where a glove is in another pose
    /** One number of the pose, no farther than d from what is written, so that f is nought. */
    const fit = (i, d, f) => { let a = F[i] - d, b = F[i] + d; F[i] = a; const fa = f(); F[i] = b; const fb = f(); if (fa * fb > 0) { F[i] = Math.abs(fa) < Math.abs(fb) ? a : b; f(); return; } for (let n = 0; n < 12; n++) { const c = (F[i] = (a + b) / 2); if (f() * fa > 0) a = c; else b = c; } };
    this.mark(F, 0, dir([K.pel[0], K.pel.length > 2 ? K.pel[1] : 0.3, K.pel.at(-1)], v1, g).multiplyScalar(k).add(v2.set(ox, 0, oz))); F[3] = yaw; F[4] = K.lie[0]; F[5] = m * K.lie[1]; F[6] = m * K.lie[2]; const third = eul(K.spn[0] / 3, (m * K.spn[1]) / 3, (m * K.spn[2]) / 3, 'YXZ', Q()); this.put(F, AT.spn, q1.copy(third).multiply(third).multiply(third)); F[AT.hed + 3] = 1;
    for (const c of 'lr') { const A = AT['arm' + name(c)], cla = K['a' + c].cla || [0, 0]; F[A + 15] = cla[0]; F[A + 16] = cla[1]; }

    // Knees on the canvas: the ball of that foot too, the heel up. The hips are as high as the knee of the foot behind lets them be, or they lie on the canvas themselves.
    const rear = K.lr.toes && leg('r'), shin = (s) => { twoBone(p['thigh' + s], this.spot(F, AT['leg' + s], tip), len['thigh' + s], len['shin' + s], dir([side(s) * 0.12, -0.3, 1], pole, 1), v3, hinge); return v3.y / k - ON.knee; };
    for (const c of 'lr') if (K['l' + c].toes) { const s = leg(c), G = AT['leg' + s], [x, z, up] = K['l' + c].toes; eul(up, this.yaw + side(s) * 0.25 - r.bind['yaw' + s], 0, 'YXZ', q2); spot([x, z], 0, v1, g).y = r.J['toe' + s].y + r.lift; this.mark(F, G, v1.sub(v2.copy(off['toe' + s]).applyQuaternion(q2))); this.put(F, G + 3, q2); F[G + 15] = -up; }
    const hips = () => { if (rear) fit(1, 0.12, () => { this.trunk(F); return shin(rear); }); else { this.trunk(F); if (K.pel.length < 3) { F[1] = Math.max(ON.seat, ON.hip - Math.min(p.thighL.y, p.thighR.y) / k + F[1]); this.trunk(F); } } }; hips();

    // The trunk comes as low as the arm that carries him needs: on its elbow, or straight.
    const back = (o, i, d) => { this.spot(was, i, v4).sub(o).setY(0); return d ? o.add(v4.clampLength(0, d * k)) : o; };
    const glove = (c, o) => { const { at: S, by } = K['a' + c], n = this.next, i = AT['arm' + name(c)]; return S === 'stay' ? this.spot(was, i, o) : back(S === 'next' ? this.make({ ...n, only: n['a' + c].at }, m, o) : spot(S, S.length > 2 ? S[1] : 0.085, o), i, by); };
    if (K.on) fit(K.lean ? 5 : 4, 0.6, () => { hips(); let most = -9; for (const c of K.on) { const s = name(c), l1 = len['arm' + s]; most = Math.max(most, K['a' + c].low ? p['arm' + s].y - ON.elbow * k - l1 * 0.97 : p['arm' + s].distanceTo(glove(c, v3)) - (l1 + len['fore' + s] + PALM * this.palm[s] * k) * (K.long || 0.95)); } return most; });
    this.trunk(F); eul(K.hed[0], this.yaw + left * (K.look ?? 1) + m * K.hed[1], m * K.hed[2], 'YXZ', q2); this.put(F, AT.hed, short(q1.copy(q.chest).invert().multiply(q2))); this.trunk(F);

    for (const c of 'lr') {
      const s = leg(c), S = K['l' + c], G = AT['leg' + s], hip = p['thigh' + s], l1 = len['thigh' + s], l2 = len['shin' + s], bend = (to, via) => { twoBone(hip, to, l1, l2, via, v3, hinge); this.mark(F, G, to); keep(to); }, keep = (to) => { r.orient('thigh' + s, v1.subVectors(v3, hip), hinge); p['shin' + s].copy(v3); p['foot' + s].copy(to); this.bent(F, 'leg', s); F[G + 16] = S.toes || S.down ? 1 : 0; };
      if (S.toes) { shin(s); this.above(hip, v3, tip, ON.knee * k); keep(tip); continue; }
      if (S.flat || S.own) { // on its sole
        const f = this.feet[s]; if (S.own) v1.set(f.x, 0, f.z); else back(spot(S.flat, 0, v1, g), G, S.by); eul(0, (S.own ? f.yaw : yaw + g * 0.1) - r.bind['yaw' + s], 0, 'YXZ', q2); v1.y = r.J['toe' + s].y + r.lift; tip.copy(v1).sub(v2.copy(off['toe' + s]).applyQuaternion(q2)); bend(tip, dir(S.knee, pole, g)); this.put(F, G + 3, q2); continue; }
      if (S.down) { // knee and shin on the canvas: which way the thigh points, and which way the shin
        const y = ON.knee * k, fy = 0.078 * k, a = yaw + g * S.down[0], b = yaw + g * S.down[1], h1 = Math.sqrt(Math.max(1e-4, l1 * l1 - (hip.y - y) ** 2)), h2 = Math.sqrt(l2 * l2 - (fy - y) ** 2); v3.set(hip.x + Math.sin(a) * h1, y, hip.z + Math.cos(a) * h1); tip.set(v3.x + Math.sin(b) * h2, fy, v3.z + Math.cos(b) * h2); hinge.crossVectors(v1.subVectors(v3, hip), v2.subVectors(tip, v3)).normalize(); this.mark(F, G, tip); keep(tip);
      }
      r.orient('shin' + s, v2.subVectors(tip, v3), hinge); this.put(F, G + 3, q2.copy(q['shin' + s]).multiply(q1.setFromAxisAngle(RIGHT, S.flex ?? 0.5)));
    }
    for (const c of 'lr') { // the hand goes on where the forearm points
      const s = name(c), S = K['a' + c], A = AT['arm' + s], h = 'hand' + s, sh = p['arm' + s], low = S.at === 'stay' || S.at === 'next' || S.at.length === 2, C = S.at === 'knee' ? v5.copy(p['shin' + leg('l')]).add(dir(S.off, v1).multiplyScalar(k)) : glove(c, v5), dor = dir(S.dor, V());
      for (let n = 0; n < (low ? 4 : 1); n++) { twoBone(sh, tip.copy(C), len['arm' + s], len['fore' + s] + PALM * this.palm[s] * k, dir(S.elb, pole), v3, hinge); this.above(sh, v3, tip, ON.elbow * k); v1.subVectors(tip, v3).normalize(); hinge.crossVectors(v2.subVectors(v3, sh), v1); r.orient('arm' + s, v2, hinge); p['fore' + s].copy(v3); p['hand' + s].copy(tip); this.bent(F, 'arm', s); v1.subVectors(tip, v3).normalize(); if (S.low) v1.y = 0; r.orient(h, v1.normalize(), dor); if (low) C.y = this.thick(s) * k; else C.copy(tip); }
      this.mark(F, A, C); this.put(F, A + 3, q[h]);
    }
    return F;
  }
}
