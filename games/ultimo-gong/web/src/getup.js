// From the canvas to his feet. A body that lies there does not come out of the poses of a boxer, that are built from the feet and the hips: here a pose is made of the joints themselves.
// Where the seat is and how the trunk lies over it, the spots of the canvas that gloves and feet are on, and the arms and the legs that reach them. The poses are in poses.js (FLOOR).
import * as THREE from 'three';
import { twoBone } from './rig.js';
import { FLOOR } from './poses.js';
import { clamp, smooth as ss, turnOf } from './moves.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), tip = V(), pole = V(), hinge = V(), q1 = Q(), q2 = Q(), one = Q(), e1 = new THREE.Euler();
const eul = (a, b, c, o, q) => q.setFromEuler(e1.set(a, b, c, o)), side = (s) => (s === 'L' ? 1 : -1), short = (q) => (q.w < 0 ? q.set(-q.x, -q.y, -q.z, -q.w) : q);
// The numbers of a pose, metres on a body of 1.80 m from the spot of the canvas where his seat lay. pel: the hips; lie: which way he points, pitch (-90 degrees on his back, 90 on his face), lean, roll about his own
// spine; spn, hed: chest against hips, head against chest; arm: middle of the glove, how it is turned, elbow, collar bone; leg: ankle, how the foot is turned, knee, bend of the toes.
const AT = { pel: 0, lie: 3, spn: 7, hed: 11, armL: 15, armR: 27, legL: 39, legR: 50 }, N = 61, TURNS = [AT.spn, AT.hed, AT.armL + 3, AT.armR + 3, AT.legL + 3, AT.legR + 3];
const BONES = ['neck', 'clavL', 'armL', 'foreL', 'clavR', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR'], BACK = ['spineA', 'spineB', 'chest'], TRUNK = ['pelvis', ...BACK, 'neck', 'head', 'thighL', 'thighR', 'clavL', 'clavR', 'armL', 'armR'];
const ON = { seat: 0.115, hip: 0.10, arm: 0.075, head: 0.085, elbow: 0.047, knee: 0.060 }; // how high the middle of a joint is when it lies on the canvas
/** The place at a distance l from a, towards b, but no lower than that. */
const along = (a, b, l, low, out) => { out.subVectors(b, a).setLength(l); const y = low - a.y, h = Math.hypot(out.x, out.z) || 1, r = Math.sqrt(Math.max(0, l * l - y * y)) / h; if (out.y < y) out.set(out.x * r, y, out.z * r); return out.add(a); };
/** A curve from a to b, u from 0 to 1, that leaves and arrives with these slopes; and the slope between two stretches, nought where it turns back: nothing goes farther than it was told. */
const arc = (a, b, m, n, u) => a + u * (m + u * (3 * (b - a) - 2 * m - n + u * (m + n - 2 * (b - a)))), slope = (p, q, w = 1, v = 1) => (p * q <= 0 ? 0 : (3 * (w + v)) / ((2 * v + w) / p + (v + 2 * w) / q));
const LOW = [['pelvis', ON.seat], ['thighL', ON.hip], ['thighR', ON.hip], ['armL', ON.arm], ['armR', ON.arm]], PALM = 0.075, FIST = V(0.082, 0.068, 0.10), ROPES = 2.86; // a glove: how far from the wrist its middle is, and how thick it is from there

export class Getup {
  /** rig: a body that lies still. base: where he will look. g: 1 with the left foot forward, -1 with the right one. feet: where they belong in his stance. */
  constructor(rig, base, g, feet) {
    this.r = rig; this.k = rig.scale; this.x = rig.p.pelvis.x; this.z = rig.p.pelvis.z; this.yaw = base.yaw; this.g = g; this.feet = feet; this.now = new Float64Array(N); this.end = new Float64Array(N);
    this.palm = { L: 0.5 + 0.5 * (rig.len.handL / 0.1158), R: 0.5 + 0.5 * (rig.len.handR / 0.1158) }; this.sort(); this.lay();
    this.p = this.v = this.stir = this.c = 0; this.way = null; // how far he is, in poses, and how fast he goes on; how much he stirs; the clock of the count; when he passes each pose
  }

  /** The way he lies, from what is measured on him. face: on his face. sit: his feet are towards where he will look, or nearly: he sits up over an arm; otherwise his head is, and he pushes himself up from the canvas.
   *  arm: the one that carries him. turn: how far he has to turn, meanwhile. */
  sort() {
    const { q } = this.r, up = v1.copy(UP).applyQuaternion(q.pelvis), head = turnOf(Math.atan2(up.x, up.z) - this.yaw), left = v2.copy(RIGHT).applyQuaternion(q.pelvis).y; this.face = v3.set(0, 0, 1).applyQuaternion(q.pelvis).y < 0;
    this.toHead = head; this.toFeet = turnOf(head + PI); this.sit = Math.abs(this.toFeet) + (this.face ? 0.6 : 0) < Math.abs(head) + (this.face ? 0 : 1.2); this.turn = this.sit ? this.toFeet : head;
    // The arm of the side that is already the lower one, of the side that he turns to, rather the one of the foot behind; and not where the ropes are.
    const out = (s) => { const a = this.yaw + this.toFeet, x = this.x + (side(s) * 0.5 * Math.cos(a) - 0.4 * Math.sin(a)) * this.k, z = this.z - (side(s) * 0.5 * Math.sin(a) + 0.4 * Math.cos(a)) * this.k; return Math.max(0, Math.abs(x) - ROPES, Math.abs(z) - ROPES) * 3; };
    const over = (s) => left * side(s) + this.turn * side(s) * 0.6 + (side(s) === this.g ? 0.25 : 0) + out(s); this.arm = over('L') < over('R') ? 'L' : 'R'; this.over = v2.copy(RIGHT).applyQuaternion(q.pelvis).setY(0).multiplyScalar(this.face === this.sit ? side(this.arm) * 0.35 * this.k : 0).clone(); // rolling over takes him to that side
  }

  /** The poses of his way up, on this body, from where he lies. */
  lay() {
    const { r, arm, g } = this, F = FLOOR, near = this.face ? F.face : F.back, m = -side(arm), lay = BACK.map((n) => r.p[n].clone()), was = BONES.map((n) => r.q[n].clone()), K = (this.keys = []), T = (this.t = [0]), add = (P, by) => { K.push(this.make(P, by, K.at(-1))); T.push(P.t); };
    K.push(this.read(new Float64Array(N), this.face ? this.toHead : this.toFeet, this.face)); this.next = this.sit ? F.sit : F.push; add(near.head, m); add(this.face && !this.sit ? near.elbow : F.back.elbow, m); add(this.next, m); add(this.sit && m === g ? F.lift : F.fours, g); add(F.kneel, g); add(F.knee, g);
    // One way of saying which way he points for all of them, and he rolls over the arm that carries him.
    for (let i = K.length - 2; i >= 0; i--) {
      const a = K[i], b = K[i + 1]; if (Math.abs(a[3] - b[3]) > 2.2) { a[3] += a[3] < b[3] ? PI : -PI; a[4] *= -1; a[5] *= -1; a[6] += PI; }
      let d = turnOf(a[6] - b[6]); if (Math.abs(d) > 1.2 && d * m > 0 === this.sit) d -= Math.sign(d) * 2 * PI; a[6] = b[6] + d;
    }
    K.forEach((a, i) => i && this.near(a, K[i - 1])); this.nail = K.map((a, i) => { const b = K[i + 1] || a, o = {}; for (const n of ['armL', 'armR', 'legL', 'legR']) o[n] = i > 0 && Math.hypot(a[AT[n]] - b[AT[n]], a[AT[n] + 1] - b[AT[n] + 1], a[AT[n] + 2] - b[AT[n] + 2]) < 0.015; return o; }); K.push(this.end); T.push(F.up);
    // What the way of falling has that these poses have not (a chest off its spine, a neck, an elbow that points elsewhere) melts away in the first moments.
    const L = (this.rest = { back: BACK.map(V), deep: {} }); for (const n of BONES) L[n] = Q(); this.trunk(K[0]); BACK.forEach((n, i) => L.back[i].subVectors(lay[i], r.p[n]).applyQuaternion(q1.copy(r.q.pelvis).invert())); this.set(K[0], 1, {}); BONES.forEach((n, i) => L[n].copy(r.q[n]).invert().multiply(was[i]));
  }
  near(F, was) { for (const i of TURNS) if (F[i] * was[i] + F[i + 1] * was[i + 1] + F[i + 2] * was[i + 2] + F[i + 3] * was[i + 3] < 0) for (let j = 0; j < 4; j++) F[i + j] *= -1; return F; }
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
      const A = AT['arm' + s], G = AT['leg' + s]; this.mark(F, A, this.fist(s, v1).add(p['hand' + s])); this.put(F, A + 3, q['hand' + s]); this.mark(F, A + 7, p['fore' + s]); e1.setFromQuaternion(q1.copy(q.chest).invert().multiply(q['clav' + s]), 'YXZ'); F[A + 10] = e1.z * side(s); F[A + 11] = -e1.y * side(s);
      this.mark(F, G, p['foot' + s]); this.put(F, G + 3, q['foot' + s]); this.mark(F, G + 7, p['shin' + s]); q1.copy(q['foot' + s]).invert().multiply(q['toe' + s]); F[G + 10] = 2 * Math.atan2(q1.x, q1.w);
    }
    return F;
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
    for (const s of 'LR') { const A = AT['arm' + s]; place('thigh' + s, 'pelvis'); q['clav' + s].copy(q.chest).multiply(eul(0, -side(s) * F[A + 11], side(s) * F[A + 10], 'YXZ', q1)); place('clav' + s, 'chest'); place('arm' + s, 'clav' + s); }
  }

  /** An elbow or a knee that would be under the canvas goes round the line of its limb until it lies on it. */
  above(a, mid, end, least) {
    if (mid.y >= least) return; const n = v1.subVectors(end, a).normalize(), c = v2.copy(a).addScaledVector(n, v3.subVectors(mid, a).dot(n)), e = v3.subVectors(mid, c), rad = e.length(), u = v4.set(0, 1, 0).addScaledVector(n, -n.y), m = u.length(); if (rad < 1e-4 || m < 1e-3) return;
    u.multiplyScalar(1 / m); const cos = Math.min(1, (least - c.y) / (rad * m)), w = e.addScaledVector(u, -e.dot(u)); if (w.lengthSq() < 1e-8) w.crossVectors(n, u); w.normalize(); mid.copy(c).addScaledVector(u, rad * cos).addScaledVector(w, rad * Math.sqrt(Math.max(0, 1 - cos * cos)));
  }
  /** A limb of two bones from its joint to its end, the middle one towards `via`, and the two bones turned to match. nailed: the end stays exactly where it is told. Otherwise elbow and knee come first, and the end is as near
   *  its place as the bones let it, at most `room` lower: so on the way from one pose to the next nothing turns over. */
  limb(a, b, c, s, via, least, w, room, nailed) {
    const { p, q, len } = this.r, A = p[a + s], M = p[b + s], E = p[c + s], low = via.y + this.under(b + s, via.y, least, w); // how low the middle one may be
    if (nailed) { twoBone(A, E, len[a + s], len[b + s], pole.subVectors(via, A), M, hinge); this.above(A, M, E, low); } else { const l = E.y - room; along(A, via, len[a + s], low, M); along(M, v1.copy(E), len[b + s], l, E); }
    hinge.crossVectors(v1.subVectors(M, A), v2.subVectors(E, M)); if (hinge.lengthSq() < 1e-7) hinge.copy(RIGHT).applyQuaternion(q.pelvis); hinge.normalize(); this.r.orient(a + s, v1, hinge); this.r.orient(b + s, v2, hinge);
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
      const A = AT['arm' + s], G = AT['leg' + s], f = p['foot' + s]; this.limb('arm', 'fore', 'hand', s, this.spot(F, A + 7, v5), ON.elbow, w, room[s], nailed('arm' + s));
      this.get(F, G + 3, q['foot' + s]); this.spot(F, G, f); const d = this.under('foot' + s, r.sole(s), -0.005, w); if (d > 0) f.y += d; this.limb('thigh', 'shin', 'foot', s, this.spot(F, G + 7, v5), ON.knee, w, Math.max(0, -d), nailed('leg' + s));
      q['toe' + s].copy(q['foot' + s]).multiply(q1.setFromAxisAngle(RIGHT, F[G + 10])); p['toe' + s].copy(off['toe' + s]).applyQuaternion(q['foot' + s]).add(f); if (w > 0) for (const n of ['clav', 'arm', 'fore', 'thigh', 'shin']) q[n + s].multiply(q1.copy(one).slerp(L[n + s], w));
    }
    return this;
  }

  /** The numbers p poses along his way (0: as he lies, 3: his trunk is over the arm, the last: his stance), from one to the next without stopping; what is on the same spot of the canvas in two of them does not move between
   *  them. from, to: only these numbers. */
  at(p, from = 0, to = N, F = this.now) {
    const K = this.keys, i = clamp(Math.floor(p), 0, K.length - 2), u = Math.min(1, p - i), A = K[i - 1], B = K[i], C = K[i + 1], D = K[i + 2];
    for (let j = from; j < to; j++) { const s = C[j] - B[j]; F[j] = arc(B[j], C[j], A ? slope(B[j] - A[j], s) : s, D ? slope(s, D[j] - C[j]) : s, u); } return F;
  }

  // ---- where he is on that way
  /** From where he is, and as fast as he goes, to pose `to` in D seconds: when he passes each of them. The road starts slowly if he lies still. */
  plan(to, D) {
    const T = [0], P = [this.p]; for (let i = Math.floor(this.p) + 1; i <= to; i++) { T.push(T.at(-1) + this.t[i] * (i - P.at(-1))); P.push(i); } const E = T.at(-1), r = (P[1] - P[0]) / T[1], q = 0.09, d = (D - q) / (1 - (q * this.v) / (E * r)), a = 1 - (this.v * d) / (E * r), end = to === this.keys.length - 1 ? 0 : 1;
    this.way = (s) => {
      const t = Math.min(E, ((s - q * a * (1 - Math.exp(-s / q))) * E) / d); let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++; const h = T[i + 1] - T[i], g = (j) => (P[j + 1] - P[j]) / (T[j + 1] - T[j]), l = g(i);
      return arc(P[i], P[i + 1], h * (i ? slope(g(i - 1), l, T[i] - T[i - 1], h) : l), h * (i < T.length - 2 ? slope(l, g(i + 1), h, T[i + 2] - T[i + 1]) : l * end), (t - T[i]) / h);
    };
    return this;
  }
  go(s) { this.p = this.way(s); this.v = (this.way(s + 0.004) - this.way(Math.max(0, s - 0.004))) / (0.004 + Math.min(s, 0.004)); return this; }

  /** While the count goes on, dt seconds more of it. The player is where his bar is, up and down. Of the other one the rules know when he will be up, and nobody else must: he stirs in the same way whatever happens, his
   *  head, a hand, a leg, and only in the last second he comes up on his arm. */
  wait(dt, c) {
    if (c.who === 'p') { const to = 3 * clamp(c.fill), e = Math.exp(-6 * dt), d = this.p - to, u = (this.v + 6 * d) * dt; this.v = (this.v - 6 * u) * e; this.p = to + (d + u) * e; return; }
    this.c = Math.abs(this.c + dt - c.t) < 0.1 ? this.c + dt : c.t; const s = this.c - (c.delay + c.at * 0.95 - 1); this.stir = 1 - ss(s * 3) || 0; if (s > 0) { if (!this.way) this.plan(3, 1); this.go(s); }
  }
  /** The pose of now, on the rig. */
  show() {
    const { p, stir: k, c: t } = this, one = (a, b, c, d) => ss((t - a) / (b - a)) * (1 - ss((t - c) / (d - c))), more = (n, i, l) => { if (n > 0) this.at(p + k * n, i, i + l); }; this.at(p);
    if (k > 0) { more(one(2.4, 3.3, 3.9, 5.2) + one(6.0, 6.8, 7.7, 8.9), AT.hed, 4); more(one(3.4, 4.5, 5.4, 6.9) + one(7.8, 8.9, 9.6, 11), AT['arm' + this.arm], 12); more(one(4.6, 5.9, 7.2, 8.8), AT['leg' + (this.arm === 'L' ? 'R' : 'L')], 11); }
    return this.set(this.now, 1 - ss(p / 0.9), this.nail[clamp(Math.floor(p), 0, 6)]);
  }

  // ---- a pose of the list on this body
  /** m: 1 as it is written, -1 mirrored. was: the numbers of the pose before. */
  make(K, m, was) {
    const { r, k, g } = this, { p, q, off, len } = r, F = new Float64Array(N), name = (c) => ((c === 'l') === m > 0 ? 'L' : 'R'), left = (K.z === 'feet' ? this.toFeet : K.z === 'head' ? this.toHead : this.turn) * (1 - K.turn), yaw = this.yaw + left, cs = Math.cos(yaw), sn = Math.sin(yaw), ox = this.x + this.over.x * (K.roll || 0), oz = this.z + this.over.z * (K.roll || 0);
    const dir = (a, o) => o.set(m * a[0] * cs + a[2] * sn, a[1], -m * a[0] * sn + a[2] * cs), spot = (a, y, o) => { dir([a[0], y, a.at(-1)], o).multiplyScalar(k); o.x = clamp(o.x + ox, -ROPES, ROPES); o.z = clamp(o.z + oz, -ROPES, ROPES); return o; };
    if (K.only) return spot(K.only, 0.085, was); // where a glove is in another pose
    /** One number of the pose, no farther than d from what is written, so that f is nought. */
    const fit = (i, d, f) => { let a = F[i] - d, b = F[i] + d; F[i] = a; const fa = f(); F[i] = b; const fb = f(); if (fa * fb > 0) { F[i] = Math.abs(fa) < Math.abs(fb) ? a : b; f(); return; } for (let n = 0; n < 12; n++) { const c = (F[i] = (a + b) / 2); if (f() * fa > 0) a = c; else b = c; } };
    this.mark(F, 0, dir([K.pel[0], K.pel.length > 2 ? K.pel[1] : 0.3, K.pel.at(-1)], v1).multiplyScalar(k).add(v2.set(ox, 0, oz))); F[3] = yaw; F[4] = K.lie[0]; F[5] = m * K.lie[1]; F[6] = m * K.lie[2]; const third = eul(K.spn[0] / 3, (m * K.spn[1]) / 3, (m * K.spn[2]) / 3, 'YXZ', Q()); this.put(F, AT.spn, q1.copy(third).multiply(third).multiply(third)); F[AT.hed + 3] = 1;
    for (const c of 'lr') { const A = AT['arm' + name(c)], cla = K['a' + c].cla || [0, 0]; F[A + 10] = cla[0]; F[A + 11] = cla[1]; }

    // The foot of the knee that carries him: its ball on the canvas, the heel up. The hips are as high as that knee lets them be, or they lie on the canvas themselves.
    const rear = K.lr.toes && name('r'), R = AT['leg' + rear], shin = () => { twoBone(p['thigh' + rear], this.spot(F, R, tip), len['thigh' + rear], len['shin' + rear], dir([-0.12, -0.3, 1], pole), v3, hinge); return v3.y / k - ON.knee; };
    if (rear) { const [x, z, up] = K.lr.toes; eul(up, this.yaw - g * 0.3 - r.bind['yaw' + rear], 0, 'YXZ', q2); spot([x, z], 0, v1).y = r.J['toe' + rear].y + r.lift; this.mark(F, R, v1.sub(v2.copy(off['toe' + rear]).applyQuaternion(q2))); this.put(F, R + 3, q2); F[R + 10] = -up; }
    const hips = () => { if (rear) fit(1, 0.10, () => { this.trunk(F); return shin(); }); else { this.trunk(F); if (K.pel.length < 3) { F[1] = Math.max(ON.seat, ON.hip - Math.min(p.thighL.y, p.thighR.y) / k + F[1]); this.trunk(F); } } }; hips();

    // The trunk comes as low as the arm that carries him needs: on its elbow, or straight.
    const glove = (c, o) => { const S = K['a' + c].at, n = this.next; return S === 'stay' ? this.spot(was, AT['arm' + name(c)], o) : S === 'next' ? this.make({ ...n, only: n['a' + c].at }, m, o) : spot(S, S.length > 2 ? S[1] : 0.085, o); };
    if (K.on) fit(K.lean ? 5 : 4, 0.6, () => { hips(); let most = -9; for (const c of K.on) { const s = name(c), l1 = len['arm' + s]; most = Math.max(most, K['a' + c].low ? p['arm' + s].y - ON.elbow * k - l1 * 0.97 : p['arm' + s].distanceTo(glove(c, v3)) - (l1 + len['fore' + s] + PALM * this.palm[s] * k) * (K.long || 0.95)); } return most; });
    this.trunk(F); eul(K.hed[0], this.yaw + left * (K.look ?? 1) + m * K.hed[1], m * K.hed[2], 'YXZ', q2); this.put(F, AT.hed, short(q1.copy(q.chest).invert().multiply(q2))); this.trunk(F);

    for (const c of 'lr') {
      const s = name(c), S = K['l' + c], G = AT['leg' + s], hip = p['thigh' + s], l1 = len['thigh' + s], l2 = len['shin' + s], bend = (to, via) => { twoBone(hip, to, l1, l2, via, v3, hinge); this.mark(F, G, to); this.mark(F, G + 7, v3); };
      if (S.toes) { shin(); this.mark(F, G + 7, v3); continue; }
      if (S.flat || S.own) { // on its sole
        const f = this.feet[s], own = S.own && (m === g || !S.flat); if (own) v1.set(f.x, 0, f.z); else spot(S.flat, 0, v1); eul(0, (own ? f.yaw : yaw + m * 0.1) - r.bind['yaw' + s], 0, 'YXZ', q2); v1.y = r.J['toe' + s].y + r.lift; tip.copy(v1).sub(v2.copy(off['toe' + s]).applyQuaternion(q2)); bend(tip, dir(S.knee || [0.12, 1, 0.6], pole)); this.put(F, G + 3, q2); continue; }
      if (S.down) { // knee and shin on the canvas: which way the thigh points, and which way the shin
        const y = ON.knee * k, fy = 0.078 * k, a = yaw + m * S.down[0], b = yaw + m * S.down[1], h1 = Math.sqrt(Math.max(1e-4, l1 * l1 - (hip.y - y) ** 2)), h2 = Math.sqrt(l2 * l2 - (fy - y) ** 2); v3.set(hip.x + Math.sin(a) * h1, y, hip.z + Math.cos(a) * h1); tip.set(v3.x + Math.sin(b) * h2, fy, v3.z + Math.cos(b) * h2); hinge.crossVectors(v1.subVectors(v3, hip), v2.subVectors(tip, v3)).normalize(); this.mark(F, G, tip); this.mark(F, G + 7, v3);
      } else bend(spot(S.at, S.at[1], tip), dir(S.knee, pole));
      r.orient('shin' + s, v2.subVectors(tip, v3), hinge); this.put(F, G + 3, q2.copy(q['shin' + s]).multiply(q1.setFromAxisAngle(RIGHT, S.flex ?? 0.5)));
    }
    for (const c of 'lr') { // the hand goes on where the forearm points
      const s = name(c), S = K['a' + c], A = AT['arm' + s], h = 'hand' + s, sh = p['arm' + s], low = S.at === 'stay' || S.at === 'next' || S.at.length === 2, C = S.at === 'l' ? this.spot(F, AT['leg' + name('l')] + 7, v5).add(dir(S.off, v1).multiplyScalar(k)) : glove(c, v5), dor = dir(S.dor, V());
      for (let n = 0; n < (low ? 4 : 1); n++) { twoBone(sh, tip.copy(C), len['arm' + s], len['fore' + s] + PALM * this.palm[s] * k, dir(S.elb, pole), v3, hinge); this.above(sh, v3, tip, ON.elbow * k); this.mark(F, A + 7, v3); v1.subVectors(tip, v3).normalize(); if (S.low) v1.y = 0; r.orient(h, v1.normalize(), dor); if (low) C.y = this.thick(s) * k; else C.copy(tip); }
      this.mark(F, A, C); this.put(F, A + 3, q[h]);
    }
    return F;
  }
}
