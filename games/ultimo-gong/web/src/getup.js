// From the canvas to his feet. A body that lies there does not come out of the poses of a boxer, that are built from the feet and the hips: here a pose is made of the joints themselves.
// Where the seat is and how the trunk lies over it, the spots of the canvas that gloves and feet are on, and the arms and the legs that reach them. The poses are in poses.js (FLOOR).
// The way over them is reckoned once, when he lies still and again when he gets up: in small steps, each one a picture of all his joints that touches the canvas and goes through nothing. After that pictures are only blended.
import * as THREE from 'three';
import { twoBone } from './rig.js';
import { FLOOR } from './poses.js';
import { clamp, smooth as ss, turnOf } from './moves.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), u1 = V(), u2 = V(), u3 = V(), u4 = V(), u5 = V(), tip = V(), pole = V(), hinge = V(), q1 = Q(), q2 = Q(), one = Q(), e1 = new THREE.Euler();
const eul = (a, b, c, o, q) => q.setFromEuler(e1.set(a, b, c, o)), side = (s) => (s === 'L' ? 1 : -1), short = (q) => (q.w < 0 ? q.set(-q.x, -q.y, -q.z, -q.w) : q);
// The numbers of a pose, metres on a body of 1.80 m from the spot of the canvas where his seat lay. pel: the hips; lie: which way he points, pitch (-90 degrees on his back, 90 on his face), lean, roll about his own
// spine; spn, hed: chest against hips, head against chest; arm: middle of the glove, how it is turned, the elbow, collar bone, the bend of the wrist; leg: ankle, how the foot is turned, the knee, the bend of the toes, and for the way from one
// pose to the next how the thigh is turned against the hips, how much the knee is bent, which way each of the two bones goes over the canvas, whether the knee is on it.
const AT = { pel: 0, lie: 3, spn: 7, hed: 11, armL: 15, armR: 28, legL: 41, legR: 60 }, N = 79, TURNS = [AT.spn, AT.hed, AT.armL + 3, AT.armR + 3, AT.legL + 3, AT.legL + 11, AT.legR + 3, AT.legR + 11], WAYS = [AT.legL + 16, AT.legL + 17, AT.legR + 16, AT.legR + 17], HIGH = [1, ...[AT.armL, AT.armR, AT.legL, AT.legR].flatMap((i) => [i + 1, i + 8])];
const BONES = ['neck', 'clavL', 'armL', 'foreL', 'clavR', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR'], BACK = ['spineA', 'spineB', 'chest'], TRUNK = ['pelvis', ...BACK, 'neck', 'head', 'thighL', 'thighR', 'clavL', 'clavR', 'armL', 'armR'];
// The joints that a picture of him is made of: where each of them is and how it is turned, seven numbers.
const JOINTS = ['pelvis', ...BACK, 'neck', 'head', ...['clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe'].flatMap((n) => [n + 'L', n + 'R'])];
const ON = { seat: 0.115, hip: 0.10, arm: 0.075, head: 0.085, elbow: 0.047, knee: 0.060 }; // how high the middle of a joint is when it lies on the canvas
/** Where a bone of length l ends that starts at a and points along d; no lower than `low`: then it lies along the canvas, the way it was going or, if it would stand on end there, the way `way`: so it never turns over. */
const lies = (a, d, l, low, way, out) => { const y = Math.max(-1, (low - a.y) / l); if (d.y < y) { const c = clamp((y - d.y) * 4) * 0.5, x = d.x + c * Math.sin(way), z = d.z + c * Math.cos(way), h = Math.sqrt(Math.max(0, 1 - y * y)) / (Math.hypot(x, z) || 1); d.set(x * h, y, z * h); } return out.copy(a).addScaledVector(d, l); };
/** A curve from a to b, u from 0 to 1, that leaves and arrives with these slopes; and the slope between two stretches, nought where it turns back: nothing goes farther than it was told. */
const arc = (a, b, m, n, u) => a + u * (m + u * (3 * (b - a) - 2 * m - n + u * (m + n - 2 * (b - a)))), slope = (p, q, w = 1, v = 1) => (p * q <= 0 ? 0 : (3 * (w + v)) / ((2 * v + w) / p + (v + 2 * w) / q));
// How fast what goes on this way, metres a second: a head as a man lifts it; hands and feet RUSH times as fast when there is no other way. SPIN: how fast it turns, radians a second.
const PACE = { top: 2.16, pelvis: 2.4, fistL: 3.3, fistR: 3.3, foreL: 3.3, foreR: 3.3, shinL: 3.3, shinR: 3.3, footL: 3.7, footR: 3.7, toeL: 3.7, toeR: 3.7 }, RUSH = 1.4, SPIN = { head: 12, ...Object.fromEntries(['arm', 'fore', 'hand', 'thigh', 'shin', 'foot'].flatMap((n) => [[n + 'L', 16.4], [n + 'R', 16.4]])) };
const MARKS = { top: JOINTS.length * 7, fistL: JOINTS.length * 7 + 3, fistR: JOINTS.length * 7 + 6 }, FAST = [...Object.entries(PACE).map(([n, c]) => [MARKS[n] ?? JOINTS.indexOf(n) * 7, 3, c, n === 'top' || n === 'pelvis' ? c : c * RUSH]), ...Object.entries(SPIN).map(([n, c]) => [JOINTS.indexOf(n) * 7 + 3, 4, c / 2, (n === 'head' ? c : c * RUSH) / 2])];
// The poses that he leaves out when he is in a hurry; into how many steps the way from one pose to the next is cut, and into how many parts a step when it is measured.
const SKIP = { sit: [[], [5], [1, 5], [1, 2, 5]], push: [[], [1], [1, 4], [1, 2], [1, 2, 4]], free: [[], [4], [2], [2, 4], [1, 4], [1, 2, 4]] }, S = 8, R = 4;
/** How long it takes to go x seconds' worth of a way from a standstill, when full speed comes after 2 h; where s is in a table that never goes back, a whole number and a part. */
const from = (x, h) => (x < h ? 2 * Math.sqrt(h * x) : x + h), find = (T, s) => { let a = 0, b = T.length - 1; if (s >= T[b]) return b; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] > s) b = m; else a = m; } return a + clamp((s - T[a]) / Math.max(1e-9, T[b] - T[a])); };
// What a glove cannot go through: its own shoulder, his head, trunk, thighs and shins, thick at one end and at the other. In a narrow place the last ones count most. MIDDLE: how far in front of its joint the middle of a part of the trunk is: the bones of the back lie behind it.
const MIDDLE = { chest: 0.075, pelvis: 0.015 }, SOLID = [['arm', 'arm', 0.15, 0.15], ['head', 'head', 0.075, 0.075], ['pelvis', 'chest', 0.11, 0.12], ['chest', 'neck', 0.125, 0.07], ['thighL', 'shinL', 0.085, 0.055], ['thighR', 'shinR', 0.085, 0.055], ['shinL', 'footL', 0.055, 0.045], ['shinR', 'footR', 0.055, 0.045]];
// Of all the ways that an elbow can take the best one is where least of this is, step by step: how far it is from where the poses have it (radians, squared), under the canvas, farther behind his back than a shoulder lets it (BEHIND: in lengths of the
// upper arm, 50 degrees), forearm and elbow in his head, his trunk or a leg (metres, squared), the elbow higher than both ends of its arm, or past both of them towards his head, where the arm looks like a stump (times how high off the canvas: on it an
// elbow may), a wrist more bent than it is taped (radians), and how far it goes round in a step (radians, squared).
const COST = { far: 0.3, under: 30000, behind: 6000, through: 60000, high: 600, past: 4000, wrist: 1.5, fast: 640 }, BEHIND = 0.77;
/** The spot o of one of SOLID, that goes from a to b, that is the nearest to c; and how thick it is there. */
const closest = ([a, b], [, , ra, rb], c, o) => { const t = clamp(o.subVectors(b, a).dot(tip.subVectors(c, a)) / (o.lengthSq() || 1)); o.multiplyScalar(t).add(a); return ra + (rb - ra) * t; };
const LOW = [['pelvis', ON.seat], ['thighL', ON.hip], ['thighR', ON.hip], ['armL', ON.arm], ['armR', ON.arm]], PALM = 0.075, FIST = V(0.088, 0.074, 0.099), CUFF = V(0.059, 0.054, 0.189), ROPES = 2.86; // a glove: how far from the wrist its middle is, how thick it is from there, and its cuff, that far behind

export class Getup {
  /** rig: a body that lies still. base: where he will look. g: 1 with the left foot forward, -1 with the right one. feet: where they belong in his stance. */
  constructor(rig, base, g, feet) {
    this.r = rig; this.k = rig.scale; this.x = rig.p.pelvis.x; this.z = rig.p.pelvis.z; this.yaw = base.yaw; this.g = g; this.feet = feet; this.end = new Float64Array(N); this.pic = this.shot();
    // palm: how big his gloves are for his size: those of a small man are not as much smaller.
    this.palm = { L: (0.5 + 0.5 * (rig.len.handL / 0.1158)) / this.k, R: (0.5 + 0.5 * (rig.len.handR / 0.1158)) / this.k }; this.sort(); this.lay(); this.tries = this.plan(this.keys, 3, (x) => 1 - ss(x / 0.9), this.pic.slice());
    this.on = this.tries; this.at = this.p = this.s = this.to = this.u = this.c = 0; this.run = this.lie = null; // the way that he is on, how many steps down it and how many poses; how much of it he has done, as seconds at full speed, how much he wants to, and his speed, 1 the full one; the clock of the count; the road to his feet; what he does while he lies there
  }

  /** The way he lies, from what is measured on him. face: on his face. sit: his feet are towards where he will look, or nearly: he sits up over an arm; otherwise his head is, and he pushes himself up from the canvas.
   *  arm: the one that carries him. turn: how far he has to turn, meanwhile. */
  sort() {
    const { q } = this.r, up = v1.copy(UP).applyQuaternion(q.pelvis), head = turnOf(Math.atan2(up.x, up.z) - this.yaw), left = v2.copy(RIGHT).applyQuaternion(q.pelvis).y; this.face = v3.set(0, 0, 1).applyQuaternion(q.pelvis).y < 0;
    this.toHead = head; this.toFeet = turnOf(head + PI); this.sit = Math.abs(this.toFeet) + (this.face ? 0.6 : 0) < Math.abs(head) + (this.face ? 0 : 0.2); this.turn = this.sit ? this.toFeet : head;
    // The arm of the side that is already the lower one, of the side that he turns to, rather the one of the foot behind; and not where the ropes are.
    const out = (s) => { const a = this.yaw + this.toFeet, x = this.x + (side(s) * 0.5 * Math.cos(a) - 0.4 * Math.sin(a)) * this.k, z = this.z - (side(s) * 0.5 * Math.sin(a) + 0.4 * Math.cos(a)) * this.k; return Math.max(0, Math.abs(x) - ROPES, Math.abs(z) - ROPES) * 3; };
    const far = (s) => { const [x, z] = FLOOR.back.elbow.ar.at, a = this.yaw + this.toFeet, h = this.r.p['hand' + s], d = -side(s) * x; return Math.hypot(h.x - this.x - (d * side(s) * Math.cos(a) + z * Math.sin(a)) * this.k, h.z - this.z - (-d * side(s) * Math.sin(a) + z * Math.cos(a)) * this.k) / this.k; };
    const over = (s) => left * side(s) + this.turn * side(s) * 0.3 + (side(s) === this.g ? 0.15 : 0) + out(s) + (this.sit && !this.face ? far(s) * 0.8 : 0); this.arm = over('L') < over('R') ? 'L' : 'R'; this.over = v2.copy(RIGHT).applyQuaternion(q.pelvis).setY(0).multiplyScalar(this.face === this.sit ? side(this.arm) * 0.25 * this.k : 0).clone(); // rolling over takes him to that side
  }

  /** An arm lies under him: elbow or glove between his hips and his shoulders, and not out on its own side; nor is that shoulder up already. */
  pinned(s) {
    const { p, q } = this.r, A = p.pelvis, n = v1.subVectors(p.neck, A).setY(0), l = n.length(), out = v2.copy(RIGHT).applyQuaternion(q.chest).setY(0).normalize().multiplyScalar(side(s)); n.multiplyScalar(1 / l);
    return p['arm' + s].y < p.chest.y + 0.15 * this.k && [p['fore' + s], v3.copy(p['hand' + s]).add(this.fist(s, v4))].some((x) => { const d = u1.subVectors(x, A), t = d.dot(n); return t > -0.1 * this.k && t < l && d.dot(out) < 0.15 * this.k && x.y < A.y + ((p.neck.y - A.y) * clamp(t / l)); });
  }

  /** The poses of his way up, on this body, from where he lies. */
  lay() {
    const { r, arm, g } = this, far = arm === 'L' ? 'R' : 'L', F = FLOOR, near = this.face ? F.face : F.back, m = -side(arm), lay = BACK.map((n) => r.p[n].clone()), was = BONES.map((n) => r.q[n].clone()), K = (this.keys = []), add = (P, by) => K.push(this.make(P, by, K.at(-1)));
    K.push(this.chest(this.read(new Float64Array(N), this.face ? this.toHead : this.toFeet, this.face))); const elbow = this.sit ? F.back.elbow : near.over || near.elbow; this.next = this.sit ? elbow : F.push;
    // On his face with an arm under him: that shoulder comes up first and the arm comes out; of two, one after the other.
    const free = this.face && (this.pinned(arm) ? arm : this.pinned(far) ? far : ''), wait = free === arm && this.pinned(far); this.free = !this.sit && free; add(this.face && this.sit ? { ...near.head, ar: { ...near.head.ar, at: [-0.42, 0.44] }, ...(free && { lie: [1.35, 0, m * side(free) * 0.5] }) } : free ? { ...near.head, lie: [1.35, 0, m * side(free)], ...(wait && { al: { ...near.head.al, at: 'stay' } }) } : { ...near.head, legs: elbow.legs }, m); add(this.face && this.sit ? { ...elbow, ar: { ...elbow.ar, at: 'stay' } } : elbow, m); add(!this.sit ? F.push : this.face ? { ...F.sit, ar: { ...F.sit.ar, at: elbow.ar.at } } : F.sit, m); const [n, up] = this.sit ? [m, F.lift] : [g, F.fours]; add(up, n); add(this.sit ? F.kneel : { ...F.kneel, on: 'lr', al: up.al, ar: up.ar }, n); add(F.knee, n);
    // One way of saying which way he points for all of them, and he rolls over the arm that carries him.
    for (let i = K.length - 2; i >= 0; i--) {
      const a = K[i], b = K[i + 1]; if (Math.abs(a[3] - b[3]) > 2.2) { a[3] += a[3] < b[3] ? PI : -PI; a[4] *= -1; a[5] *= -1; a[6] += PI; }
      let d = turnOf(a[6] - b[6]); if (Math.abs(d) > 1.2 && d * m > 0 === this.sit) d -= Math.sign(d) * 2 * PI; a[6] = b[6] + d;
    }
    for (const i of WAYS) if (K[0][i] !== K[0][i]) K[0][i] = K.find((a) => a[i] === a[i])?.[i] ?? 0; K.forEach((a, i) => i && this.near(a, K[i - 1])); K.push(this.end);
    // What the way of falling has that these poses have not (a chest off its spine, a neck, an elbow that points elsewhere) melts away in the first moments.
    const L = (this.rest = { back: BACK.map(V), deep: {} }); for (const n of BONES) L[n] = Q(); this.trunk(K[0]); BACK.forEach((n, i) => L.back[i].subVectors(lay[i], r.p[n]).applyQuaternion(q1.copy(r.q.pelvis).invert())); this.set(K[0], 1); BONES.forEach((n, i) => L[n].copy(r.q[n]).invert().multiply(was[i]));
  }
  /** A pose that remembers where its chest is: a free arm goes along with it. */
  chest(F) { const { p, q } = this.r; return Object.assign(F, { chest: { p: p.chest.clone(), q: q.chest.clone() } }); }
  /** The same pose, said so that the way to it from the one before is the short one. */
  near(F, was) { for (const i of TURNS) if (F[i] * was[i] + F[i + 1] * was[i + 1] + F[i + 2] * was[i + 2] + F[i + 3] * was[i + 3] < 0) for (let j = 0; j < 4; j++) F[i + j] *= -1; for (const i of WAYS) F[i] = F[i] === F[i] ? was[i] + turnOf(F[i] - was[i]) : was[i]; return F; }
  /** Where he goes: the stance that the rig has now. */
  aim() { const way = this.run && this.run.to === 7 && this.run.pics; if (!way) this.near(this.read(this.end), this.keys.at(-2)); this.live = this.shot(way && way.at(-1)); return this; }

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
      const A = AT['arm' + s], G = AT['leg' + s]; this.mark(F, A, this.fist(s, v1).add(p['hand' + s])); this.put(F, A + 3, q['hand' + s]); this.joint(F, A + 7, 'arm', 'fore', 'hand', s); e1.setFromQuaternion(q1.copy(q.chest).invert().multiply(q['clav' + s]), 'YXZ'); F[A + 10] = e1.z * side(s); F[A + 11] = -e1.y * side(s); F[A + 12] = this.bend(s);
      this.mark(F, G, p['foot' + s]); this.put(F, G + 3, q['foot' + s]); this.bent(F, s); q1.copy(q['foot' + s]).invert().multiply(q['toe' + s]); F[G + 10] = 2 * Math.atan2(q1.x, q1.w);
    }
    return F;
  }
  /** An elbow or a knee as the rig has it, or rather which side of its limb it is on: of a limb that is nearly straight, a spot farther out that way; of a straight one, out to where it would bend. */
  joint(F, i, a, b, c, s) {
    const { p, q, bind } = this.r, n = u1.subVectors(p[c + s], p[a + s]).normalize(), m = u2.subVectors(p[b + s], p[a + s]), e = u3.copy(m).addScaledVector(n, -m.dot(n)), l = e.length(), far = 0.12 * this.k; m.copy(p[b + s]);
    if (l < 0.012 * this.k) e.set(1, 0, 0).applyQuaternion(q1.copy(q[a + s]).multiply(q2.copy(bind[a + s]).invert())).cross(n).negate().setLength(l || 1e-9); if (l < far) m.addScaledVector(e, far / Math.max(l, 1e-9) - 1); this.mark(F, i, m);
  }
  /** A leg as the rig has it. A bone that stands on end goes nowhere over the canvas. */
  bent(F, s) {
    const { p, q } = this.r, i = AT['leg' + s], way = (d) => (Math.hypot(d.x, d.z) < 0.2 ? NaN : Math.atan2(d.x, d.z)); this.joint(F, i + 7, 'thigh', 'shin', 'foot', s); v1.subVectors(p['shin' + s], p['thigh' + s]).normalize(); v2.subVectors(p['foot' + s], p['shin' + s]).normalize();
    this.put(F, i + 11, q1.copy(q.pelvis).invert().multiply(q['thigh' + s])); F[i + 15] = v1.angleTo(v2); F[i + 16] = way(v1); F[i + 17] = way(v2); F[i + 18] = p['shin' + s].y < (ON.knee + 0.03) * this.k ? 1 : 0;
  }
  /** From the wrist to the middle of the glove. */
  fist(s, out) { return out.copy(this.r['kn' + s]).normalize().applyQuaternion(this.r.q['hand' + s]).multiplyScalar(PALM * this.palm[s] * this.k); }
  /** How high that middle is when the glove lies on the canvas as it is turned now. */
  thick(s) { q2.copy(this.r.q['hand' + s]).multiply(this.r['glove' + s]).invert(); const { x, y, z } = v4.copy(UP).applyQuaternion(q2); return this.palm[s] * (0.004 * side(s) * x + Math.max(Math.hypot(x * FIST.x, y * FIST.y, z * FIST.z), z * CUFF.z + Math.hypot(x * CUFF.x, y * CUFF.y))); }
  /** How much a hand is bent against its forearm; most: and it is turned back if it is more, because the wrists are taped. */
  bend(s, most = 9) { const { p, q } = this.r, h = q['hand' + s], a = u1.copy(this.r['kn' + s]).normalize().applyQuaternion(h), d = u2.subVectors(p['hand' + s], p['fore' + s]).normalize(), x = a.angleTo(d); if (x > most) h.premultiply(q1.setFromAxisAngle(u3.crossVectors(a, d).normalize(), x - most)); return x; }

  /** Hips, back, shoulders and head of a pose. */
  trunk(F, w = 0) {
    const { r, rest: L } = this, { p, q, off } = r, place = (n, a) => p[n].copy(off[n]).applyQuaternion(q[a]).add(p[a]); this.spot(F, 0, p.pelvis); eul(F[4], F[3], F[5], 'YZX', q.pelvis).multiply(q1.setFromAxisAngle(UP, F[6]));
    q.chest.copy(q.pelvis).multiply(this.get(F, AT.spn, q1)); q.spineA.copy(q.pelvis).slerp(q.chest, 1 / 3); q.spineB.copy(q.pelvis).slerp(q.chest, 2 / 3); place('spineA', 'pelvis'); place('spineB', 'spineA'); place('chest', 'spineB'); if (w > 0) BACK.forEach((n, i) => p[n].addScaledVector(v1.copy(L.back[i]).applyQuaternion(q.pelvis), w));
    q.head.copy(q.chest).multiply(this.get(F, AT.hed, q1)); q.neck.copy(q.chest).slerp(q.head, 0.45); if (w > 0) q.neck.multiply(q1.copy(one).slerp(L.neck, w)); place('neck', 'chest'); place('head', 'neck');
    for (const s of 'LR') { const A = AT['arm' + s]; place('thigh' + s, 'pelvis'); q['clav' + s].copy(q.chest).multiply(eul(0, -side(s) * F[A + 11], side(s) * F[A + 10], 'YXZ', q1)); place('clav' + s, 'chest'); place('arm' + s, 'clav' + s); }
  }

  /** An elbow or a knee that would be under the canvas goes round the line of its limb until it lies on it: on the side where it was a moment ago, if that is said. */
  above(a, mid, end, least, was) {
    if (mid.y >= least) return; const n = u1.subVectors(end, a).normalize(), c = u2.subVectors(mid, a), e = u3.copy(c).addScaledVector(n, -c.dot(n)), rad = e.length(), up = u4.set(0, 1, 0).addScaledVector(n, -n.y), m = up.length(); if (rad < 1e-4 || m < 1e-3) return;
    c.subVectors(mid, e); up.multiplyScalar(1 / m); const h = u1.cross(up), cos = clamp((least - c.y) / (rad * m), -1, 1); if (was) e.subVectors(was, c); mid.copy(c).addScaledVector(up, rad * cos).addScaledVector(h, (e.dot(h) < 0 ? -1 : 1) * rad * Math.sqrt(1 - cos * cos));
  }
  /** A limb of two bones: its end is where it has to be, elbow or knee on the side where the numbers say (i). was: the numbers of a moment ago. */
  limb(a, b, c, s, F, i, least, w, was) {
    const { p, len } = this.r, A = p[a + s], M = p[b + s], E = p[c + s]; twoBone(A, E, len[a + s], len[b + s], this.spot(F, i, pole).sub(A), M, hinge); this.above(A, M, E, M.y + this.under(b + s, M.y, least, w), was && this.spot(was, i, u5));
    v1.subVectors(M, A).normalize(); v2.subVectors(E, M).normalize(); v3.crossVectors(v1, v2); const f = Math.min(1, v3.length() * 4); hinge.multiplyScalar(1 - f).add(v3.normalize().multiplyScalar(f)); this.r.orient(a + s, v1, hinge); this.r.orient(b + s, v2, hinge); if (w > 0) for (const n of [a + s, b + s]) this.fell(n, w);
  }
  /** A bone is rolled as in the fall, as much as there still is of it. */
  fell(n, w) { this.r.q[n].multiply(q1.copy(one).slerp(this.rest[n], w)); }
  /** The whole of him but arms and legs goes a little that way. */
  shift(d) { const { p } = this.r; for (const n of TRUNK) p[n].add(d); }
  /** How high the lowest part of him is over the canvas, but for the elbows. */
  clear() { const { r, k } = this, { p, q } = r, h = LOW.map(([n, y]) => p[n].y - y * k); h.push(r.brow(v1).y - ON.head * k); for (const s of 'LR') h.push(p['shin' + s].y - ON.knee * k, r.sole(s), p['hand' + s].y + this.fist(s, v1).y - this.thick(s) * k); return Math.min(...h); }
  /** How far something is under the canvas, metres: h its own thickness; as deep as he lay, at first (w). */
  under(n, y, h, w) { return h * this.k - (w > 0.5 ? (2 * w - 1) * (this.rest.deep[n] ??= Math.max(0, h * this.k - y)) : 0) - y; }

  /** Puts a pose on the rig. w: how much there is still of the way he fell. on: he is on his way from one pose to the next (see steps) and was there a moment ago: only the trunk and the legs, and where the gloves would be. */
  set(F, w = 0, on = null, was = null) {
    const { r, k } = this, { p, q, off, len } = r; this.trunk(F, w);
    for (const s of 'LR') {
      const h = p['hand' + s], c = this.spot(F, AT['arm' + s], v5); this.get(F, AT['arm' + s] + 3, q['hand' + s]); c.y += Math.max(0, this.under('hand' + s, c.y, this.thick(s), w)); h.copy(c).sub(this.fist(s, v1));
      // A glove that carries him stays where it is: he goes with it if the arm is too short.
      const over = on?.['hand' + s] ? p['arm' + s].distanceTo(h) - (len['arm' + s] + len['fore' + s]) * 0.9985 : 0; if (over > 0) this.shift(v1.subVectors(h, p['arm' + s]).setLength(Math.min(over, 0.02 * k))); else if (on) h.y += on['up' + s] * k;
    }
    const up = Math.max(0, ...LOW.map(([n, h]) => this.under(n, p[n].y, h, w)), this.under('top', r.brow(v1).y, ON.head, w)); if (up) this.shift(v1.set(0, up, 0));
    const air = Math.min(...LOW.slice(0, 3).map(([n, h]) => p[n].y / k - h)); // while he turns over from where he fell a leg goes no higher than a man lifts it, and not at all if his hips are off the canvas: it carries them
    for (const s of 'LR') {
      const G = AT['leg' + s], f = p['foot' + s]; this.get(F, G + 3, q['foot' + s]); this.spot(F, G, f); const d = this.under('foot' + s, r.sole(s), -0.005, w); if (d > 0) f.y += d; if (on && !on['foot' + s]) this.swing(s, F, w, f.y - Math.max(0, -d), w > 0 ? f.y + 0.3 * clamp(1 - air / 0.06) * k : 9, on['knee' + s]); this.limb('thigh', 'shin', 'foot', s, F, G + 7, ON.knee, w, on && !on['foot' + s] ? null : was);
      q['toe' + s].copy(q['foot' + s]).multiply(q1.setFromAxisAngle(RIGHT, F[G + 10])); p['toe' + s].copy(off['toe' + s]).applyQuaternion(q['foot' + s]).add(f);
    }
    if (on) return this; for (const s of 'LR') this.limb('arm', 'fore', 'hand', s, F, AT['arm' + s] + 7, ON.elbow, w);
    if (w > 0) for (const s of 'LR') this.fell('clav' + s, w); return this;
  }

  // ---- the way from one pose to the next
  /** The numbers between pose i of a list and the next, u from 0 to 1: from one to the other without stopping at them; what is on the same spot of the canvas in both does not move. from, to: only these numbers. */
  mix(K, i, u, F, from = 0, to = F.length) {
    const A = K[i - 1] || K.start, B = K[i], C = K[i + 1], D = K[i + 2];
    for (let j = from; j < to; j++) { const s = C[j] - B[j]; F[j] = arc(B[j], C[j], A === K.start ? (A ? (A[j] * s > 0 ? Math.sign(s) * Math.min(Math.abs(A[j]), 2 * Math.abs(s)) : 0) : s) : slope(B[j] - A[j], s), D ? slope(s, D[j] - C[j]) : s, u); } return F;
  }
  /** From pose a to pose b, u from 0 to 1: gloves and feet that stay where they are, or slide a little, knees that stay on the canvas, and how far a glove that goes to another spot of it is lifted: one that carries him slides. */
  steps(a, b, u) { const o = {}, far = (i) => Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]); for (const s of 'LR') { const A = AT['arm' + s], G = AT['leg' + s], low = Math.max(a[A + 1], b[A + 1]) < 0.2; o['foot' + s] = far(G) < 0.17; o['knee' + s] = a[G + 18] > 0.5 && b[G + 18] > 0.5; o['hand' + s] = low && far(A) < 0.17; o['up' + s] = low && s !== this.arm && b[1] < 0.25 ? clamp((far(A) - 0.17) * 0.5, 0, 0.12) * Math.sin(PI * u) ** 2 : 0; } return o; }
  /** A leg that goes elsewhere: thigh and shin are turned as they are told, and the foot is where they bring it, but no lower than `low` and no higher than `high`. on: the knee stays on the canvas. The numbers get foot and knee. */
  swing(s, F, w, low, high, on) {
    const { p, len, bind } = this.r, G = AT['leg' + s], A = p['thigh' + s], M = p['shin' + s], E = p['foot' + s], l1 = len['thigh' + s], up = this.get(F, G + 11, q1).premultiply(this.r.q.pelvis).multiply(q2.copy(bind['thigh' + s]).invert()), axis = hinge.set(1, 0, 0).applyQuaternion(up);
    v1.set(0, 1, 0).applyQuaternion(up); const y = A.y + v1.y * l1, floor = y + this.under('shin' + s, y, ON.knee, w), dir = (o, a, d) => o.set(Math.sin(a) * Math.sqrt(1 - d * d), d, Math.cos(a) * Math.sqrt(1 - d * d));
    if (on) { M.copy(A).addScaledVector(dir(v1, F[G + 16], clamp((ON.knee * this.k - A.y) / l1, -1, 1)), l1); E.copy(M).addScaledVector(dir(v2, F[G + 17], clamp((low - M.y) / len['shin' + s], -0.95, 0.95)), len['shin' + s]); }
    else { v2.copy(v1).applyAxisAngle(axis, Math.min(2.75, F[G + 15])); lies(A, v1, l1, floor, F[G + 16], M); lies(M, v2, len['shin' + s], low, F[G + 17], E); if (E.y > high) { const l = (l1 + len['shin' + s]) * 0.998, d = A.y - high, h = v1.subVectors(E, A).setY(0).clampLength(0, Math.sqrt(Math.max(0, l * l - d * d))); E.set(A.x + h.x, high, A.z + h.z); } }
    const n = v1.subVectors(E, A).normalize(), e = v2.subVectors(M, A); e.addScaledVector(n, -e.dot(n)); v3.copy(M); if (e.length() < 0.02 * this.k) v3.addScaledVector(e.crossVectors(n, axis).normalize(), 0.03 * this.k); this.mark(F, G + 7, v3);
  }
  /** Which way out is for a hand: on its own side (x), in front of him or behind (z), and up; never down. */
  out(s, x, z, up, o) { o.set(side(s) * x, 0, z).applyQuaternion(this.r.q.chest); o.y = Math.max(0, o.y) + up; return o; }
  /** Where one end of one of SOLID is, for the hand s. */
  core(n, s, o) { const { p, q } = this.r; return n === 'head' ? this.r.brow(o) : MIDDLE[n] ? o.set(0, 0, MIDDLE[n] * this.k).applyQuaternion(q[n]).add(p[n]) : o.copy(p[n === 'arm' ? n + s : n]); }
  /** A glove one step farther, from `was` to c: not through him but round him, over the way out and never beneath him; one that is on its spot (on) stays on the canvas. What the fall left inside him comes out little by little (w). */
  glide(s, c, was, low, w, on) {
    const { p } = this.r, k = this.k; c.sub(was).clampLength(0, 0.17 * k).add(was);
    for (let n = 0; n < 4; n++) for (const [a_, b_, ra, rb] of SOLID) {
      const own = a_ === 'arm', a = this.core(a_, s, u1), b = this.core(b_, s, u2), u = v1.subVectors(b, a), uu = u.lengthSq() || 1, off = (x, o) => { const t = clamp(o.subVectors(x, a).dot(u) / uu); o.addScaledVector(u, -t); return t; }, key = a_ + b_ + s;
      let r = 0, t = 0, hit = false; for (let m = n ? 4 : 1; m <= 4 && !hit; m++) { t = off(v3.copy(was).lerp(c, m / 4), v2); const l = v2.length(); r = (ra + (rb - ra) * t + 0.066) * k; if (w > 0) r -= w * (this.rest.deep[key] ??= Math.max(0, r - l)); hit = l < (m < 4 ? 0.85 : 1) * r; }
      if (!hit) continue; const d = v4, e = v2, high = a.y + u.y * t - low; off(was, d); off(c, e);
      // On the canvas, for one who is on his face, for the glove that will carry him, or where it is on its spot or under something that is high enough over it: out by the shortest way that is flat, on the side where it was, or where it goes if the fall left it inside; round a shoulder or a head little by little.
      const same = d.x * e.x + d.z * e.z > 0.1 * (d.x * d.x + d.z * d.z);
      if (Math.max(was.y, c.y) < low + 0.05 * k && (this.face || s === this.arm || (same && (on || high > 0.09 * k)))) { const far = turnOf(Math.atan2(e.x, e.z) - Math.atan2(d.x, d.z)), h = u3.copy(d).setY(0).normalize().applyAxisAngle(UP, a_ === b_ ? clamp(far, -0.7, 0.7) : same || this.rest.deep[key] > 0 ? far : 0), x = e.dot(h), g = 1 - h.dot(u) ** 2 / uu; c.addScaledVector(h, (Math.sqrt(Math.max(0, x * x + g * (r * r - e.lengthSq()))) - x) / g); continue; }
      // Past his own shoulder in front of the chest, where a spot behind it is brought to the edge first, and in front of his trunk when he is up and there is room for it; else over him.
      const via = own ? u3.set(side(s) * 0.3, 0, 1).applyQuaternion(this.r.q.chest) : this.out(s, 1, 0.7, 0.5, u3); via.addScaledVector(u, -via.dot(u) / uu).normalize(); d.normalize(); e.normalize(); if (own && e.dot(via) < -0.3) e.addScaledVector(via, -e.dot(via)).setLength(0.954).addScaledVector(via, -0.3); const f = u4.set(0, 0, 1).applyQuaternion(this.r.q.chest); f.addScaledVector(u, -f.dot(u) / uu).normalize(); const front = (a_ === 'pelvis' || a_ === 'chest') && high > r && d.dot(f) > -0.2 && e.dot(f) > -0.2;
      if (front ? d.dot(e) < -0.7 : d.dot(e) < -0.7 || v3.copy(d).add(e).normalize().dot(via) < -0.3) e.copy(front ? f : via); if (!own && !front && d.dot(e) < -0.2) e.set(0, 1, 0).addScaledVector(u, -u.y / uu).normalize(); const x = d.angleTo(e); if (x > 1e-3) { const f = Math.min(1, 0.7 / x), g = Math.sin(x) || 1; d.multiplyScalar(Math.sin((1 - f) * x) / g).addScaledVector(e, Math.sin(f * x) / g).normalize(); }
      const o = v3.copy(a).addScaledVector(u, t), y = (low - o.y) / r; if ((on || d.y < y) && Math.abs(y) < 1) { const h = Math.hypot(d.x, d.z) || 1, g = Math.sqrt(1 - y * y) / h; d.set(d.x * g, y, d.z * g); } c.copy(o).addScaledVector(d, r);
    }
    if (c.y < low) c.y = low; return c;
  }
  /** A hand that is too far comes nearer over the canvas, as long as it can; then it leaves it. */
  reach(h, a, far) { const y = h.y - a.y, d = Math.hypot(h.x - a.x, h.z - a.z), l = Math.sqrt(Math.max(0, far * far - y * y)); if (d > l) { h.x = a.x + ((h.x - a.x) * l) / d; h.z = a.z + ((h.z - a.z) * l) / d; } if (Math.abs(y) > far) h.y = a.y + Math.sign(y) * far; return h; }
  /** A knee one step farther, from the side of the leg where it was towards the side where it should be (via), round the line of the leg and only so far at a time; the long way round if that is the way out. Where it would be under the canvas the leg
   *  straightens a little and it passes, or it slides past on the canvas. */
  crook(s, via, was, w, most) {
    const { p, q, len } = this.r, A = p['thigh' + s], M = p['shin' + s], E = p['foot' + s], l1 = len['thigh' + s], l2 = len['shin' + s], n = v1.subVectors(E, A).normalize(), perp = (v) => v.addScaledVector(n, -v.dot(n)), d = perp(v2.subVectors(was, A)).normalize(), e = perp(v3.subVectors(via, A)).normalize();
    const to = (v) => Math.atan2(v4.crossVectors(d, v).dot(n), d.dot(v)); let x = to(e); twoBone(A, E, l1, l2, d, M, hinge); const mid = u4.copy(A).addScaledVector(n, u3.subVectors(M, A).dot(n)), rad = mid.distanceTo(M), low = M.y + this.under('shin' + s, M.y, ON.knee, w);
    if (Math.abs(x) > 2.4) { const out = to(perp(u5.set(side(s), 0, 0.3).applyQuaternion(q.pelvis))); if (out * x < 0 || Math.abs(out) > Math.abs(x)) x -= Math.sign(x) * 2 * PI; }
    d.applyAxisAngle(n, clamp(x, -most, most)); if (mid.y + rad * d.y < low) { const h = Math.max(0, mid.y - low) / Math.max(1e-6, -d.y), l = Math.sqrt(l1 * l1 - h * h) + Math.sqrt(l2 * l2 - h * h) - 1e-5; if (l - E.distanceTo(A) < 0.04 * this.k) E.copy(A).addScaledVector(n, l); } // l: how long the leg has to be for the knee to pass on that side
    twoBone(A, E, l1, l2, d, M, hinge); this.above(A, M, E, low, was); return M;
  }
  /** The whole way over a list of poses, up to number `to`, cut into steps: S of them from one pose to the next, each one a pose that holds, in numbers and as a picture of him; and how long each step takes, at least. W: how much there is still of the
   *  way he fell. first: the picture that he starts from. */
  plan(K, to, W, first) {
    const { p, len } = this.r, nums = [Float64Array.from(K[0])], pics = [first], stay = { L: [], R: [] }, walls = { L: [], R: [] };
    for (let j = 1; j <= to * S; j++) {
      const i = Math.min(to - 1, Math.floor(j / S)), u = j / S - i, w = W(j / S), was = nums[j - 1], F = new Float64Array(N), most = Math.min(0.45, 0.15 * j);
      if (j === to * S && K.stands) F.set(K[to]);
      else {
        const on = this.steps(K[i], K[i + 1], u); this.mix(K, i, u, F); for (const A of [AT.armL + 3, AT.armR + 3]) this.put(F, A, this.get(was, A, q1).rotateTowards(this.get(F, A, q2), 0.7)); this.set(F, w, on, was); this.mark(F, 0, p.pelvis); // a glove that has to turn right round does it little by little
        for (const s of 'LR') { const G = AT['leg' + s]; this.joint(F, G + 7, 'thigh', 'shin', 'foot', s); if (on['foot' + s]) this.crook(s, this.spot(F, G + 7, V()), this.spot(was, G + 7, v6), w, most); this.joint(F, G + 7, 'thigh', 'shin', 'foot', s); this.mark(F, G, p['foot' + s]); }
        for (const s of 'LR') { const A = AT['arm' + s], h = p['hand' + s], f = this.fist(s, V()), b = this.spot(was, A, v6), c = V().copy(h).add(f), there = on['hand' + s] && b.distanceTo(c) < 0.1 * this.k; this.glide(s, c, b, this.under('hand' + s, 0, this.thick(s), w), w, there); this.reach(h.copy(c).sub(f), p['arm' + s], (len['arm' + s] + len['fore' + s]) * 0.9985); this.mark(F, A, c.copy(h).add(f)); stay[s][j] = there; }
        const d = this.clear(); if (d > 0) for (const i of HIGH) F[i] -= d / this.k; // nothing carries him here: he comes down until something does
      }
      this.set(F, w); for (const s of 'LR') { this.bent(F, s); walls[s][j] = SOLID.map(([a, b]) => [this.core(a, s, V()), this.core(b, s, V())]); } nums.push(F);
    }
    for (const s of 'LR') { this.band(s, nums, stay[s], walls[s], W); this.elbow(s, nums, K, to, W, walls[s]); } nums.forEach((F, j) => { if (j) { this.set(this.near(F, nums[j - 1]), W(j / S)); pics.push(this.shot(pics[j - 1])); } });
    return this.measure({ nums, pics, W });
  }
  /** The way of a glove is a band drawn tight over what it had to go round: a curve, and still through nothing. stay: the steps in which it does not move. walls: where SOLID was at each step. */
  band(s, nums, stay, walls, W) {
    const { q } = this.r, k = this.k, A = AT['arm' + s], way = nums.map((F) => this.spot(F, A, V())), low = nums.map((F, j) => { this.get(F, A + 3, q['hand' + s]); return this.under('hand' + s, 0, this.thick(s), W(j / S)); });
    for (let n = 0; n < 8; n++) for (let j = 1, was = way[0]; j < way.length - 1; j++) {
      const c = way[j], here = c.clone(); if (!stay[j]) c.multiplyScalar(2).add(was).add(way[j + 1]).multiplyScalar(0.25); was = here; if (stay[j]) continue;
      walls[j].forEach((w, i) => { const [a, b] = SOLID[i], r = (closest(w, SOLID[i], c, v1) + 0.066) * k - W(j / S) * (this.rest.deep[a + b + s] || 0), d = v2.subVectors(c, v1), l = d.length() || 1; if (l < r) c.copy(v1).addScaledVector(d, r / l); }); c.y = Math.max(c.y, low[j]);
    }
    nums.forEach((F, j) => this.mark(F, A, way[j]));
  }
  /** Where an elbow can be when shoulder and glove are where the numbers say and the wrist is straight: on a ring round the line from one to the other. last: the ring of the step before; what was nought on it is nought on this one, as far as his chest and
   *  the arm let it. */
  ring(s, F, w, last) {
    const { p, q, len } = this.r, A = AT['arm' + s], l1 = len['arm' + s], l2 = len['fore' + s] + PALM * this.palm[s] * this.k; this.trunk(F, w); const a = p['arm' + s].clone(), h = this.spot(F, A, V()), n = v2.subVectors(h, a), d = Math.min(n.length(), (l1 + l2) * 0.9985), x = (d * d + l1 * l1 - l2 * l2) / (2 * d), e = last ? last.own.clone().applyQuaternion(q.chest) : this.spot(F, A + 7, V()).sub(a); n.normalize(); e.addScaledVector(n, -e.dot(n)).normalize();
    return { a, h, e, g: V().crossVectors(n, e), c: a.clone().addScaledVector(n, x), rad: Math.sqrt(Math.max(1e-8, l1 * l1 - x * x)), own: e.clone().applyQuaternion(q1.copy(q.chest).invert()), front: V(0, 0, 1).applyQuaternion(q.chest), up: V(0, 1, 0).applyQuaternion(q.chest), hand: V().copy(this.r['kn' + s]).normalize().applyQuaternion(this.get(F, A + 3, q1)), wrist: F[A + 12] + 0.25 };
  }
  /** The way of an elbow, when those of shoulder and glove are known: of all of them the best (COST), looked for at every 7.5 degrees of the rings; the glove is turned with it as far as the wrist needs, and
   *  goes round with its forearm: turned half a turn against it a glove wrings the skin of the forearm to a needle. */
  elbow(s, nums, K, to, W, walls) {
    const { p, q, len } = this.r, k = this.k, A = AT['arm' + s], n = nums.length, M = 48, D = (2 * PI) / M, rings = [], put = (o, x, v, r = o.rad) => v.copy(o.c).addScaledVector(o.e, Math.cos(x) * r).addScaledVector(o.g, Math.sin(x) * r), at = (o, F) => { const d = this.spot(F, A + 7, v1).sub(o.a); return Math.atan2(d.dot(o.g), d.dot(o.e)); }; nums.forEach((F, j) => rings.push(this.ring(s, F, W(j / S), rings[j - 1])));
    const goals = K.slice(0, to + 1).map((F, i) => at(this.ring(s, F, i ? 0 : W(0), rings[i * S]), F)), spokes = Array.from({ length: M }, (_, i) => [Math.cos(i * D), Math.sin(i * D)]), haste = [-3, -2, -1, 0, 1, 2, 3].map((m) => COST.fast * (m * D) ** 2);
    /** What every spot of the ring of step j costs. near: of SOLID what elbow (0) or forearm (1) can touch at all. */
    const price = (j) => {
      const { a, h, c, e, g, rad, front, up, hand, wrist } = rings[j], i = Math.min(to - 1, Math.floor(j / S)), goal = goals[i] + turnOf(goals[i + 1] - goals[i]) * (j / S - i), floor = this.under('fore' + s, 0, ON.elbow, W(j / S)), top = Math.max(a.y, h.y) + 0.05 * k, head = Math.max(a.dot(up), h.dot(up)) + 0.05 * k, back = BEHIND * len['arm' + s], far = COST.far * Math.min(1, rad / (0.1 * k)), half = v4.addVectors(c, h).multiplyScalar(0.5), near = [[], []];
      for (let i = 1; i < 6; i++) for (const m of [0, 1]) { const b = m ? half : c; closest(walls[j][i], SOLID[i], b, v3); if (v3.distanceTo(b) < (Math.max(SOLID[i][2], SOLID[i][3]) + 0.035) * k + rad / (m + 1)) near[m].push(i); }
      return spokes.map(([x, y], i) => {
        const t = turnOf(i * D - goal), E = v1.copy(c).addScaledVector(e, x * rad).addScaledVector(g, y * rad), low = floor - E.y, high = E.y - top, past = E.dot(up) - head, behind = -v2.subVectors(E, a).dot(front) - back, bent = v2.subVectors(h, E).angleTo(hand) - wrist; let deep = 0; v2.addVectors(E, h).multiplyScalar(0.5);
        for (const m of [0, 1]) for (const i of near[m]) { const b = m ? v2 : E, r = (closest(walls[j][i], SOLID[i], b, v3) + 0.035) * k, l = v3.distanceToSquared(b); if (l < r * r) deep += (r - Math.sqrt(l)) ** 2 / k; }
        return far * t * t + (COST.under * Math.max(0, low) + COST.behind * Math.max(0, behind) + COST.through * deep + COST.high * Math.max(0, high) + (COST.past * Math.max(0, past) * Math.max(0, -low)) / k) / k + COST.wrist * Math.max(0, bent);
      });
    };
    let sum = Array.from({ length: M }, (_, i) => (i ? 1e9 : 0)); const came = [];
    for (let j = 1; j < n; j++) { const was = sum, cost = price(j); came[j] = []; sum = cost.map((c, i) => { let best = 1e12; for (let m = -3; m <= 3; m++) { const x = was[(i + m + M) % M] + haste[m + 3]; if (x < best) { best = x; came[j][i] = m; } } return best + c; }); }
    let i = K.stands ? (Math.round(at(rings[n - 1], nums[n - 1]) / D) + M) % M : sum.indexOf(Math.min(...sum)); const way = [i * D]; for (let j = n - 1; j; j--) { const m = came[j][i]; i = (i + m + M) % M; way.unshift(way[0] + m * D); }
    for (let n = 0; n < 8; n++) for (let j = 1, was = way[0]; j < way.length - 1; j++) { const x = way[j]; way[j] = (was + 2 * x + way[j + 1]) / 4; was = x; }
    const twist = (j) => { this.set(nums[j], W(j / S)); return this.r.twist(s); }, t0 = twist(0), t1 = K.stands ? twist(n - 1) : t0;
    nums.forEach((F, j) => {
      if (!j || (K.stands && j === n - 1)) return; const o = rings[j], glove = q['hand' + s]; p['arm' + s].copy(o.a); p['hand' + s].copy(o.h); put(o, way[j], p['fore' + s]); this.get(F, A + 3, glove); this.bend(s, o.wrist); this.mark(F, A + 7, put(o, way[j], v1, Math.max(o.rad, 0.12 * k)));
      p['hand' + s].sub(this.fist(s, v1)); this.limb('arm', 'fore', 'hand', s, F, A + 7, ON.elbow, W(j / S)); this.bend(s, o.wrist); this.put(F, A + 3, glove.multiply(q1.setFromAxisAngle(v1.copy(this.r['kn' + s]).normalize(), t0 + (t1 - t0) * ss(j / (n - 1)) - this.r.twist(s))));
    });
  }
  /** How long a way is, at every quarter of a step, in seconds for one who goes as fast as he may: T; and for one whose hands and feet are in a hurry: H. */
  measure(way) {
    const { pics } = way, n = (pics.length - 1) * R, F = new Float64Array(pics[0].length), was = new Float64Array(F.length), T = (way.T = new Float64Array(n + 1)), H = (way.H = new Float64Array(n + 1));
    for (let j = 0; j <= n; j++) { const i = Math.min(pics.length - 2, Math.floor(j / R)); let t = 0, h = 0; for (const [q, m, a, b] of FAST) { this.mix(pics, i, j / R - i, F, q, q + m); const l = m === 3 ? this.k : Math.hypot(F[q], F[q + 1], F[q + 2], F[q + 3]); let d = 0; for (let e = q; e < q + m; e++) { F[e] /= l; d += (F[e] - was[e]) ** 2; was[e] = F[e]; } d = Math.sqrt(d); t = Math.max(t, d / a); h = Math.max(h, d / b); } if (j) { T[j] = T[j - 1] + t; H[j] = H[j - 1] + h; } }
    return way;
  }
  /** A picture of him as the rig has him now: every joint, where it is and how it is turned, said so that the way from picture `was` is the short one. */
  shot(was) {
    const { p, q, scale: k } = this.r, F = new Float64Array(JOINTS.length * 7 + 9), at = (i, v) => { F[i] = v.x; F[i + 1] = v.y; F[i + 2] = v.z; };
    JOINTS.forEach((n, j) => { const i = j * 7, b = q[n], m = was && was[i + 3] * b.x + was[i + 4] * b.y + was[i + 5] * b.z + was[i + 6] * b.w < 0 ? -1 : 1; at(i, p[n]); F[i + 3] = b.x * m; F[i + 4] = b.y * m; F[i + 5] = b.z * m; F[i + 6] = b.w * m; });
    at(MARKS.top, this.r.brow(v1)); for (const s of 'LR') at(MARKS['fist' + s], v1.copy(this.r['kn' + s]).applyQuaternion(q['hand' + s]).add(p['hand' + s])); return F;
  }
  /** x steps down a way: him between two pictures, on the rig. No limb is reckoned here, so none can turn over. live: he is coming into his stance, and that goes on living while he comes up. */
  see(way, x, live) {
    const { p, q } = this.r, { pics } = way, F = this.pic, n = pics.length - 1, i = Math.min(n - 1, Math.floor((this.at = clamp(x, 0, n)))); this.on = way; this.mix(pics, i, this.at - i, F);
    if (live && x > n - S) { const k = ss((x - n) / S + 1), end = pics[n]; for (let j = 0; j < F.length; j++) F[j] += (live[j] - end[j]) * k; }
    JOINTS.forEach((n, j) => { const i = j * 7; p[n].set(F[i], F[i + 1], F[i + 2]); this.get(F, i + 3, q[n]); }); return this.hold();
  }
  /** A glove or a foot that turns while it lies on the canvas stays on it. */
  hold() {
    const { r } = this, { p } = r, w = this.on.W(this.at / S);
    for (const s of 'LR') { const h = p['hand' + s], d = Math.max(0, this.under('foot' + s, r.sole(s), -0.005, w)); h.y += Math.max(0, this.under('hand' + s, h.y + this.fist(s, v1).y, this.thick(s), w)); p['foot' + s].y += d; p['toe' + s].y += d; } return this;
  }
  /** What the fall has gone on moving since the way began (now: a picture of it), so much of it (w), on top of the way; no lower than either. A limb points from joint to joint: how it is rolled in the fall means nothing;
   *  toes go along with their foot: so near to it, whatever an ankle still does would turn it right round. */
  melt(now, w) {
    const { p, q } = this.r, was = this.tries.pics[0], way = this.pic, at = (n) => JOINTS.indexOf(n) * 7;
    JOINTS.forEach((n, j) => {
      const i = j * 7, m = j < JOINTS.length - 2 ? i : i - 14, v = p[n], y = Math.min(v.y, now[i + 1]); v.x += (now[m] - was[m]) * w; v.y = Math.max(y, v.y + (now[m + 1] - was[m + 1]) * w); v.z += (now[m + 2] - was[m + 2]) * w;
      if (j < 6) { const d = this.get(now, i + 3, q1).multiply(this.get(was, i + 3, q2).invert()); q[n].premultiply(q2.copy(one).slerp(d, w)); }
    });
    for (const s of 'LR') for (const [a, b, c] of [['clav', 'arm'], ['arm', 'fore'], ['fore', 'hand', 'hand'], ['thigh', 'shin'], ['shin', 'foot'], ['foot', 'toe', 'toe']]) {
      const i = at(a + s), j = at(b + s); q1.setFromUnitVectors(v1.set(way[j] - way[i], way[j + 1] - way[i + 1], way[j + 2] - way[i + 2]).normalize(), v2.subVectors(p[b + s], p[a + s]).normalize()); q[a + s].premultiply(q1); if (c) q[c + s].premultiply(q1);
    }
    return this.hold();
  }

  // ---- where he is on that way
  /** While the count goes on, dt seconds more of it. The player is where his bar is, up and down: 0 he lies as he fell, 1 his trunk is over his arm. Of the other one the rules know when he will be up, and nobody else must: he stirs in the
   *  same way whatever happens, and only in the last second he comes up on his arm; a clock that jumps, on the second phone, he catches up with twice as fast, or waits for it. Nobody counts any more: he sinks back. */
  wait(dt, c) {
    if (c ? c.who === 'p' : !this.lie) {
      // After the bar, never faster than he may, and smoothly: the way is the same whatever the pictures a second.
      const { T } = this.tries, w = 7, e = Math.exp(-w * dt), top = (c ? 1 : 0.5) * dt, v = clamp((c ? clamp(c.fill) * T.at(-1) : 0) - this.to, -top, top) / (dt || 1), a = this.s - this.to + (2 * v) / w, b = this.u - v + w * a; this.to += v * dt; this.s = Math.max(0, this.to - (2 * v) / w + (a + b * dt) * e); this.u = v + (b - w * (a + b * dt)) * e;
      const x = find(T, this.s) / R; this.p = x / S; return this.see(this.tries, x);
    }
    const late = c ? c.t - this.c - dt : 0; this.c += Math.abs(late) < 0.1 ? dt : this.lie ? (late > 0 ? 2 * dt : 0) : dt + late; const s = c?.at < 99 ? this.c - (c.delay + c.at * 0.95 - 1) : 0; this.lie ||= this.stirs(); if (s <= 0) return this.see(this.lie, this.c / 0.15); if (!this.run) this.road(3, 1); return this.go(s);
  }
  /** How much he is himself again: 0 his eyes are shut. */
  get awake() { return this.run ? 1 : this.lie ? ss((this.c - 2.4) / 1.2) * (1 - ss((this.c - 9) / 2)) : ss(this.p / 0.8); }
  /** Where the top of his head will be when he has come to as far as he can. */
  will(o) { const F = this.tries.pics.at(-1), i = MARKS.top; return o.set(F[i], F[i + 1], F[i + 2]); }
  /** What he does while he lies there and nobody can tell: the head, a hand, a leg, one after the other, each as in the first of his poses and back. A picture every 0.15 seconds of the count. */
  stirs() {
    const { nums } = this.tries, F0 = nums[0], first = this.tries.pics[0], N0 = [F0], pics = [first], one = (t, a, b, c, d) => ss((t - a) / (b - a)) * (1 - ss((t - c) / (d - c))), leg = AT['leg' + (this.arm === 'L' ? 'R' : 'L')];
    for (let j = 1; j <= 76; j++) {
      const t = j * 0.15, F = Float64Array.from(F0), part = (k, i, l) => { if (k > 0) { const x = Math.min(k * S, S - 1e-6), n = Math.floor(x); this.mix(nums, n, x - n, F, i, i + l); } return k; };
      const k = part(one(t, 2.4, 3.3, 3.9, 5.2) + one(t, 6.0, 6.8, 7.7, 8.9), AT.hed, 4) + part(one(t, 3.4, 4.5, 5.4, 6.9) + one(t, 7.8, 8.9, 9.6, 11), AT['arm' + this.arm], 12) + part(one(t, 4.6, 5.9, 7.2, 8.8), leg, 19);
      if (k) this.set(F, 1); N0.push(F); pics.push(k ? this.shot(pics[j - 1]) : first);
    }
    return { nums: N0, pics, W: () => 1 };
  }

  /** From where he is to pose `to` in D seconds. What has the farthest to go says how long it is from one pose to the next; if there is time left he stays on one knee, to breathe and to look, if there is not he leaves out what he can. */
  road(to, D) {
    const { p, u, on, at } = this, nums = (x) => { const i = Math.min(on.nums.length - 2, Math.floor(clamp(x, 0, on.nums.length - 1))); return this.mix(on.nums, i, clamp(x, 0, on.nums.length - 1) - i, new Float64Array(N)); }, w = on.W(at / S), now = nums(at), first = this.pic.slice(), all = []; for (let j = Math.ceil(p + 0.1); j <= to; j++) all.push(j);
    let start = null; if (u > 0.05) { const a = nums(at - 0.1), b = nums(at + 0.1), d = Math.min(at + 0.1, on.nums.length - 1) - Math.max(0, at - 0.1); start = b.map((x, j) => ((x - a[j]) / d) * S); }
    const walk = (ids) => {
      const K = [now]; for (const j of ids) K.push(this.near(this.keys[j].slice(), K.at(-1))); K.stands = to === 7; if (start) K.start = start; const W = this.plan(K, ids.length, (x) => (x < 1 ? w * (1 - ss(x)) : 0), first), l = W.T.at(-1), hurry = W.H.at(-1), h = clamp((D - l) / 2, 0.05, 0.12), ends = h * (1 - u) ** 2 + (to < 7 ? 0 : h), k = clamp((l + ends - D) / Math.max(1e-6, l - hurry)); // he sets off and arrives little by little, less so in a hurry
      return Object.assign(W, { ids, h, k, need: l + (hurry - l) * k + ends });
    };
    let W = null; for (const out of SKIP[this.sit ? 'sit' : this.free ? 'free' : 'push']) { const ids = all.filter((j) => !out.includes(j)); if (W && ids.length === W.ids.length) continue; const r = walk(ids); if (!W || r.need < W.need) W = r; if (W.need <= D) break; }
    const { T, H, ids, h, k, need } = W, c = Math.min(1.25, D / need), more = D - c * need, s = T.map((t, j) => t + (H[j] - t) * k), l = s.at(-1), e = Math.min(1, u * c) ** 2 * h, knees = [5, 6].map((j) => ids.indexOf(j) + 1).filter((j) => j).map((j) => s[j * S * R]), rest = (x) => (knees.length ? knees.reduce((a, y) => a + ss(clamp((x - y) / 0.3 + 0.5)), 0) / knees.length : x / l);
    this.run = Object.assign(W, { to, ids: [p, ...ids], s, time: s.map((x) => c * (from(x + e, h) - from(e, h) + (to < 7 ? 0 : l - x + h - from(l - x, h))) + more * rest(x)) }); return this;
  }
  /** s seconds down that road. */
  go(s) {
    const { run } = this, { ids, to, time: T } = run, y = find(T, s), j = Math.min(T.length - 2, Math.floor(y)), x = y / R, m = Math.min(ids.length - 2, Math.floor(x / S)); this.p = ids[m] + (ids[m + 1] - ids[m]) * (x / S - m); this.u = (run.s[j + 1] - run.s[j]) / Math.max(1e-6, T[j + 1] - T[j]); return this.see(run, x, to === 7 && this.live);
  }

  // ---- a pose of the list on this body
  /** m: 1 as it is written, -1 mirrored. was: the numbers of the pose before. */
  make(K, m, was) {
    const { r, k } = this, g = K.legs ? m : this.g, { p, q, off, len } = r, F = new Float64Array(N), name = (c, m_ = m) => ((c === 'l') === m_ > 0 ? 'L' : 'R'), leg = (c) => name(c, g), left = !K.z || (K.z === 'feet') === this.sit ? this.turn * (1 - K.turn) : K.z === 'feet' ? this.toFeet : this.toHead, yaw = this.yaw + left, cs = Math.cos(yaw), sn = Math.sin(yaw), ox = this.x + this.over.x * (K.roll || 0), oz = this.z + this.over.z * (K.roll || 0);
    const dir = (a, o, m_ = m) => o.set(m_ * a[0] * cs + a[2] * sn, a[1], -m_ * a[0] * sn + a[2] * cs), spot = (a, y, o, m_ = m) => { dir([a[0], y, a.at(-1)], o, m_).multiplyScalar(k); o.x = clamp(o.x + ox, -ROPES, ROPES); o.z = clamp(o.z + oz, -ROPES, ROPES); return o; };
    if (K.only) return spot(K.only, 0.085, was); // where a glove is in another pose
    /** One number of the pose, no farther than d from what is written, so that f is nought. */
    const fit = (i, d, f) => { let a = F[i] - d, b = F[i] + d; F[i] = a; const fa = f(); F[i] = b; const fb = f(); if (fa * fb > 0) { F[i] = Math.abs(fa) < Math.abs(fb) ? a : b; f(); return; } for (let n = 0; n < 12; n++) { const c = (F[i] = (a + b) / 2); if (f() * fa > 0) a = c; else b = c; } };
    this.mark(F, 0, dir([K.pel[0], K.pel.length > 2 ? K.pel[1] : 0.3, K.pel.at(-1)], v1, g).multiplyScalar(k).add(v2.set(ox, 0, oz))); F[3] = yaw; F[4] = K.lie[0]; F[5] = m * K.lie[1]; F[6] = m * K.lie[2]; const third = eul(K.spn[0] / 3, (m * K.spn[1]) / 3, (m * K.spn[2]) / 3, 'YXZ', Q()); this.put(F, AT.spn, q1.copy(third).multiply(third).multiply(third)); F[AT.hed + 3] = 1;
    for (const c of 'lr') { const A = AT['arm' + name(c)], cla = K['a' + c].cla || [0, 0]; F[A + 10] = cla[0]; F[A + 11] = cla[1]; }

    // Knees on the canvas: the ball of that foot too, the heel up. The hips are as high as the knee of the foot behind lets them be, or they lie on the canvas themselves.
    const rear = K.lr.toes && leg('r'), shin = (s) => { twoBone(p['thigh' + s], this.spot(F, AT['leg' + s], tip), len['thigh' + s], len['shin' + s], dir([side(s) * 0.12, -0.5, 1], pole, 1), v3, hinge); return v3.y / k - ON.knee; };
    for (const c of 'lr') if (K['l' + c].toes) { const s = leg(c), G = AT['leg' + s], [x, z, up] = K['l' + c].toes; eul(up, this.yaw + side(s) * 0.25 - r.bind['yaw' + s], 0, 'YXZ', q2); spot([x, z], 0, v1, g).y = r.J['toe' + s].y + r.lift; this.mark(F, G, v1.sub(v2.copy(off['toe' + s]).applyQuaternion(q2))); this.put(F, G + 3, q2); F[G + 10] = -up; }
    const hips = () => { if (rear) { F[1] = K.pel[1]; fit(1, 0.12, () => { this.trunk(F); return shin(rear); }); } else { this.trunk(F); if (K.pel.length < 3) { F[1] = Math.max(ON.seat, ON.hip - Math.min(p.thighL.y, p.thighR.y) / k + F[1]); this.trunk(F); } } }; hips();

    // The trunk comes as low as the arm that carries him needs: on its elbow, or straight.
    const back = (o, i, d) => { this.spot(was, i, v4).sub(o).setY(0); return d ? o.add(v4.clampLength(0, d * k)) : o; };
    const glove = (c, o) => { const { at: S, by, go } = K['a' + c], n = this.next, i = AT['arm' + name(c)]; if (S === 'stay') return this.spot(was, i, o); if (S === 'next') this.make({ ...n, only: n['a' + c].at }, m, o); else spot(S, S.length > 2 ? S[1] : 0.085, o); if (!go) return back(o, i, by); const B = was.chest; this.spot(was, i, v4).sub(B.p).applyQuaternion(q1.copy(B.q).invert().premultiply(q.chest)).add(p.chest); return o.sub(v4).clampLength(0, go * k).add(v4); };
    if (K.on) fit(K.lean ? 5 : 4, 0.6, () => { hips(); let most = -9; for (const c of K.on) { const s = name(c), l1 = len['arm' + s]; most = Math.max(most, K['a' + c].low ? p['arm' + s].y - ON.elbow * k - l1 * 0.97 : p['arm' + s].distanceTo(glove(c, v3)) - (l1 + len['fore' + s] + PALM * this.palm[s] * k) * (K.long || 0.95)); } return most; });
    this.trunk(F); eul(K.hed[0], this.yaw + left * (K.look ?? 1) + m * K.hed[1], m * K.hed[2], 'YXZ', q2); this.put(F, AT.hed, short(q1.copy(q.chest).invert().multiply(q2))); this.trunk(F);

    for (const c of 'lr') {
      const s = leg(c), S = K['l' + c], G = AT['leg' + s], hip = p['thigh' + s], l1 = len['thigh' + s], l2 = len['shin' + s], bend = (to, via) => { twoBone(hip, to, l1, l2, via, v3, hinge); this.mark(F, G, to); keep(to); }, keep = (to) => { r.orient('thigh' + s, v1.subVectors(v3, hip), hinge); p['shin' + s].copy(v3); p['foot' + s].copy(to); this.bent(F, s); F[G + 18] = S.toes || S.down ? 1 : 0; };
      if (S.toes) { shin(s); this.above(hip, v3, tip, ON.knee * k); keep(tip); continue; }
      if (S.flat || S.own) { // on its sole
        const f = this.feet[s]; if (S.own) v1.set(f.x, 0, f.z); else back(spot(S.flat, 0, v1, g), G, S.by); eul(0, (S.own ? f.yaw : yaw + g * 0.1) - r.bind['yaw' + s], 0, 'YXZ', q2); v1.y = r.J['toe' + s].y + r.lift; tip.copy(v1).sub(v2.copy(off['toe' + s]).applyQuaternion(q2)); bend(tip, dir(S.knee, pole, g)); this.put(F, G + 3, q2); continue; }
      if (S.down) { // knee and shin on the canvas: which way the thigh points, and which way the shin
        const y = ON.knee * k, fy = 0.078 * k, a = yaw + g * S.down[0], b = yaw + g * S.down[1], h1 = Math.sqrt(Math.max(1e-4, l1 * l1 - (hip.y - y) ** 2)), h2 = Math.sqrt(l2 * l2 - (fy - y) ** 2); v3.set(hip.x + Math.sin(a) * h1, y, hip.z + Math.cos(a) * h1); tip.set(v3.x + Math.sin(b) * h2, fy, v3.z + Math.cos(b) * h2); hinge.crossVectors(v1.subVectors(v3, hip), v2.subVectors(tip, v3)).normalize(); this.mark(F, G, tip); keep(tip);
      }
      r.orient('shin' + s, v2.subVectors(tip, v3), hinge); this.put(F, G + 3, q2.copy(q['shin' + s]).multiply(q1.setFromAxisAngle(RIGHT, S.flex ?? 0.5)));
    }
    for (const c of 'lr') { // the hand goes on where the forearm points, one that lies flat as far as the tape lets it; an arm that comes across holds the knee from the inside: between knee and chest there is no room
      const s = name(c), S = K['a' + c], A = AT['arm' + s], h = 'hand' + s, sh = p['arm' + s], low = S.at === 'stay' || S.at === 'next' || S.at.length === 2, C = S.at === 'knee' ? v5.copy(p['shin' + leg('l')]).add(dir([S.off[0] + (m === g ? 0 : 0.08), S.off[1], S.off[2]], v1).multiplyScalar(k)) : glove(c, v5), dor = dir(S.dor, V());
      if (low) for (const T of SOLID) { const o = v3, r = (closest([this.core(T[0], s, u1), this.core(T[1], s, u2)], T, C, o) + 0.066) * k, l = Math.hypot(C.x - o.x, C.z - o.z) || 1, h = Math.sqrt(Math.max(0, r * r - (C.y - o.y) ** 2)); if (l < h) { C.x = o.x + ((C.x - o.x) * h) / l; C.z = o.z + ((C.z - o.z) * h) / l; } } // not under him, not where a knee is
      for (let n = 0; n < (low ? 4 : 1); n++) { twoBone(sh, tip.copy(C), len['arm' + s], len['fore' + s] + PALM * this.palm[s] * k, dir(S.elb, pole), v3, hinge); this.above(sh, v3, tip, ON.elbow * k); v1.subVectors(tip, v3).normalize(); hinge.crossVectors(v2.subVectors(v3, sh), v1.subVectors(tip, v3)); r.orient('arm' + s, v2, hinge); p['fore' + s].copy(v3); p['hand' + s].copy(tip); this.joint(F, A + 7, 'arm', 'fore', 'hand', s); v1.subVectors(tip, p['fore' + s]).normalize(); if (S.low) v1.y = 0; r.orient(h, v1.normalize(), dor); this.bend(s, 0.46); if (low) C.y = this.thick(s) * k; else C.copy(tip); }
      this.mark(F, A, C); this.put(F, A + 3, q[h]); F[A + 12] = this.bend(s);
    }
    return this.chest(F);
  }
}
