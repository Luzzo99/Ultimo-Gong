// Skeleton solver. A pose is a flat array of channels (see CH); the solver turns it
// into world transforms with inverse kinematics for arms and legs.
// Bind pose: every bone has identity rotation and sits on its joint, facing +Z.
import * as THREE from 'three';
import { BONES } from './mesh.js';

export const CH = {};
let count = 0;
const def = (name, len) => { CH[name] = count; count += len; };
def('pel', 3);  // pelvis offset from standing: x, y, z (metres on a 1.80 m body)
def('pelR', 3); // pelvis pitch, yaw, roll
def('spn', 3);  // upper body against the pelvis: pitch, yaw, roll
def('hed', 3);  // head pitch, yaw, roll against the direction the boxer faces
for (const s of ['L', 'R']) { // L = lead side, R = rear side (mirrored for southpaws)
  def('cla' + s, 2); // shoulder up, forward
  def('han' + s, 3); // knuckles, from the middle of the shoulders
  def('dir' + s, 3); // where the knuckles point
  def('dor' + s, 3); // where the back of the hand points
  def('pol' + s, 3); // where the elbow would point if the arm were straight ahead: x, y (see bend)
  def('foo' + s, 3); // foot offset from its planted spot: x, z, yaw
  def('hee' + s, 2); // heel raise (radians), foot lift (metres)
}
export const NCH = count;
export const newPose = () => new Float32Array(NCH);

export const PARENT = {
  pelvis: null, spineA: 'pelvis', spineB: 'spineA', chest: 'spineB', neck: 'chest', head: 'neck',
  clavL: 'chest', armL: 'clavL', foreL: 'armL', handL: 'foreL', clavR: 'chest', armR: 'clavR', foreR: 'armR', handR: 'foreR',
  thighL: 'pelvis', shinL: 'thighL', footL: 'shinL', toeL: 'footL', thighR: 'pelvis', shinR: 'thighR', footR: 'shinR', toeR: 'footR',
};
const MAIN = Object.keys(PARENT);
const SOLE = [[-0.035, -0.015, 0.047], [-0.045, 0.115, 0.045]]; // heel and ball of the foot: height and depth from the ankle, half the thickness under them
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const m4 = new THREE.Matrix4(), one = V(1, 1, 1), ax = V(), ay = V(), az = V();
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), q1 = Q(), q2 = Q(), q3 = Q(), e1 = new THREE.Euler(), f1 = V(), f2 = V(), f3 = V(), f4 = V();

/** Quaternion of the frame with Y along `dir` and X close to `nor`. */
function frame(dir, nor, out) {
  ay.copy(dir).normalize();
  ax.copy(nor).addScaledVector(ay, -nor.dot(ay));
  if (ax.lengthSq() < 1e-8) ax.set(ay.y, -ay.x, 0.001);
  ax.normalize();
  az.crossVectors(ax, ay);
  return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az));
}

/** Two-bone IK. Returns the elbow in `mid` and the hinge axis in `hinge`; clamps `tip`. */
export function twoBone(a, tip, l1, l2, pole, mid, hinge) {
  const dir = t1.subVectors(tip, a);
  let d = dir.length() || 1e-4;
  dir.multiplyScalar(1 / d);
  const max = (l1 + l2) * 0.9985, min = Math.abs(l1 - l2) + 0.03;
  if (d > max || d < min) { d = Math.min(max, Math.max(min, d)); tip.copy(a).addScaledVector(dir, d); }
  const c = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const perp = t2.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (perp.lengthSq() < 1e-6) perp.set(dir.y, -dir.x, 0.01);
  perp.normalize();
  mid.copy(a).addScaledVector(dir, l1 * c).addScaledVector(perp, l1 * Math.sqrt(1 - c * c));
  hinge.crossVectors(perp, dir);
}

/** Elbow directions are written by hand for the pose they belong to. Here they become the direction the elbow would
 *  have with the arm straight ahead: the solver turns it along with the arm, so the elbow travels smoothly whatever
 *  the hand does, instead of flipping over when the hand passes in front of it. */
export function bend(P, sides = 'LR') {
  const chest = q1.setFromEuler(e1.set(P[CH.pelR], P[CH.pelR + 1], P[CH.pelR + 2], 'YXZ')), third = q2.setFromEuler(e1.set(P[CH.spn] / 3, P[CH.spn + 1] / 3, P[CH.spn + 2] / 3, 'YXZ'));
  for (let i = 0; i < 3; i++) chest.multiply(third);
  for (const c of sides) {
    const g = c === 'L' ? 1 : -1, H = CH['han' + c], D = CH['dir' + c], O = CH['pol' + c], C = CH['cla' + c];
    const sh = t1.set(g * 0.193, -0.029, -0.006).applyQuaternion(q3.setFromEuler(e1.set(0, -g * P[C + 1], g * P[C], 'YXZ'))).add(t2.set(g * 0.024, 0.029, 0.006)).applyQuaternion(chest);
    const d = t3.set(P[D], P[D + 1], P[D + 2]).normalize().multiplyScalar(-0.116).add(t2.set(P[H], P[H + 1], P[H + 2])).sub(sh).normalize();
    const e = t4.set(P[O], P[O + 1], P[O + 2]).normalize(), k = e.dot(d); e.addScaledVector(d, -k);
    if (e.length() < 0.12) e.set(g * 0.4, -1, 0).addScaledVector(d, -(g * 0.4 * d.x - d.y));
    e.normalize(); const z = e.z / Math.max(0.05, 1 + d.z), x = e.x - z * d.x, y = e.y - z * d.y, l = Math.hypot(x, y) || 1;
    P[O] = x / l; P[O + 1] = y / l; P[O + 2] = 0;
  }
  return P;
}

export class Rig {
  constructor(J) {
    this.J = J;
    this.scale = J.head.y / 1.65;
    this.lift = 0.012; // boot sole
    const at = (n) => J[n] || J[{ sho: 'arm', elb: 'fore', twi: 'hand', hip: 'thigh', kne: 'shin' }[n.slice(0, 3)] + n.slice(-1)];
    this.bones = BONES.map((n) => {
      const b = new THREE.Bone();
      b.name = n;
      b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false;
      return b;
    });
    this.skeleton = new THREE.Skeleton(this.bones, BONES.map((n) => { const p = at(n); return new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z); }));
    this.p = {};
    this.q = {};
    for (const n of BONES) { this.p[n] = V().copy(at(n)); this.q[n] = Q(); }
    this.off = {};
    for (const n of MAIN) if (PARENT[n]) this.off[n] = V().subVectors(J[n], J[PARENT[n]]);
    this.neckTop = V().subVectors(J.armL, J.chest).setX(0);
    // Bind frames of the limbs, inverted.
    const inv = (dir, nor) => frame(dir, nor, Q()).invert();
    this.len = {};
    this.bind = {};
    for (const s of ['L', 'R']) {
      const g = s === 'L' ? 1 : -1;
      const ua = V().subVectors(J['fore' + s], J['arm' + s]), fa = V().subVectors(J['hand' + s], J['fore' + s]);
      const hinge = V().crossVectors(ua, fa);
      const th = V().subVectors(J['shin' + s], J['thigh' + s]), sh = V().subVectors(J['foot' + s], J['shin' + s]);
      const kn = V().subVectors(J['knu' + s], J['hand' + s]);
      const radial = V().subVectors(J['knu' + s], J['pinky' + s]);
      const dorsal = V().crossVectors(radial, kn).multiplyScalar(g).normalize();
      this.bind['arm' + s] = inv(ua, hinge);
      this.bind['fore' + s] = inv(fa, hinge);
      this.bind['hand' + s] = inv(kn, dorsal);
      this.bind['thigh' + s] = inv(th, V(1, 0, 0));
      this.bind['shin' + s] = inv(sh, V(1, 0, 0));
      this.bind['yaw' + s] = Math.atan2(J['toe' + s].x - J['foot' + s].x, J['toe' + s].z - J['foot' + s].z);
      this.len['arm' + s] = ua.length();
      this.len['fore' + s] = fa.length();
      this.len['thigh' + s] = th.length();
      this.len['shin' + s] = sh.length();
      this.len['hand' + s] = kn.length();
      this['kn' + s] = kn;
      // Orientation of the glove model (+Z knuckles, +Y back of the hand) in the bind pose.
      const gz = kn.clone().normalize(), gx = V().crossVectors(dorsal, gz).normalize(), gy = V().crossVectors(gz, gx);
      this['glove' + s] = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(gx, gy, gz));
    }
    this.reach = this.len.armL + this.len.foreL;
    // World anchors other systems read: centre of the head, solar plexus, knuckles.
    this.anchor = { head: V(), body: V(), fistL: V(), fistR: V() };
    this.aim = { L: { p: V(), w: 0, solid: V(), head: V(), seen: 0, r: 0, wall: 0, held: 0, slip: 0 }, R: { p: V(), w: 0, solid: V(), head: V(), seen: 0, r: 0, wall: 0, held: 0, slip: 0 } }; this.half = { L: 1, R: 1 };
    this.plant = { L: { x: 0, z: 0, yaw: 0 }, R: { x: 0, z: 0, yaw: 0 } };
    this.root = { x: 0, z: 0, yaw: 0, mirror: 1 };
    this.spring = { hed: V(), spn: V(), pel: V() }; // additive reactions, set by the animator
    this.puff = 0; // breath in the chest
    // A wrist bends only so far, a taped one in a glove less still: free up to `free` radians, never past `max` (null: as the pose says).
    this.wrist = { free: 0.3, max: 0.6, turns: 3 };
  }

  /** Where a pose puts the centre of the head: in the frame of the boxer (x towards the lead side), on a body of 1.80 m. The spine only: cheap enough to be asked a few times a frame. mid: also the middle of the shoulders, from where the hands are measured. */
  headOf(P, out, mid) {
    const { J, off, scale: k } = this, eul = (i, d, q) => q.setFromEuler(e1.set(P[i] / d, P[i + 1] / d, P[i + 2] / d, 'YXZ'));
    out.set(P[CH.pel] * k, J.pelvis.y + this.lift + P[CH.pel + 1] * k, P[CH.pel + 2] * k); const q = eul(CH.pelR, 1, q1), third = eul(CH.spn, 3, q2), add = (n) => out.add(t1.copy(off[n]).applyQuaternion(q));
    add('spineA'); q.multiply(third); add('spineB'); q.multiply(third); add('chest'); q.multiply(third); if (mid) mid.copy(this.neckTop).applyQuaternion(q).add(out).multiplyScalar(1 / k); add('neck');
    const h = eul(CH.hed, 1, q3); q.slerp(h, 0.45); add('head'); out.add(t1.set(0, 0.055 * k, 0.03 * k).applyQuaternion(h));
    return out.multiplyScalar(1 / k);
  }

  /** Fills world positions and rotations of all bones from a pose. */
  solve(P) {
    const { J, p, q, off, scale: k, root } = this, g = root.mirror;
    const sn = Math.sin(root.yaw), cs = Math.cos(root.yaw);
    const world = (x, z, out) => { out.x = root.x + x * cs + z * sn; out.z = root.z - x * sn + z * cs; return out; };
    const facing = q3.setFromAxisAngle(t1.set(0, 1, 0), root.yaw).clone();
    const eul = (a, b, c, out) => out.setFromEuler(e1.set(a, b, c, 'YXZ'));
    const sp = this.spring;

    // Pelvis and spine.
    world((P[CH.pel] * g + sp.pel.x) * k, (P[CH.pel + 2] + sp.pel.z) * k, p.pelvis);
    p.pelvis.y = J.pelvis.y + this.lift + (P[CH.pel + 1] + sp.pel.y) * k;
    eul(P[CH.pelR], P[CH.pelR + 1] * g, P[CH.pelR + 2] * g, q.pelvis).premultiply(facing);
    const px = (P[CH.spn] + sp.spn.x) / 3, py = (P[CH.spn + 1] * g + sp.spn.y) / 3, pz = (P[CH.spn + 2] * g + sp.spn.z) / 3;
    const third = eul(px, py, pz, q1).clone();
    q.spineA.copy(q.pelvis).multiply(third);
    q.spineB.copy(q.spineA).multiply(third);
    q.chest.copy(q.spineB).multiply(third);
    const place = (n) => p[n].copy(off[n]).applyQuaternion(q[PARENT[n]]).add(p[PARENT[n]]);
    place('spineA'); place('spineB'); place('chest'); place('neck');

    // Head: absolute direction, the neck takes half of the difference.
    eul(P[CH.hed] + sp.hed.x, P[CH.hed + 1] * g + sp.hed.y, P[CH.hed + 2] * g + sp.hed.z, q.head).premultiply(facing);
    q.neck.copy(q.chest).slerp(q.head, 0.45);
    place('head');

    // Legs first find out whether the pelvis has to drop to keep both feet planted.
    const ank = {};
    for (const [c, s] of g > 0 ? [['L', 'L'], ['R', 'R']] : [['L', 'R'], ['R', 'L']]) {
      const pl = this.plant[s], f = CH['foo' + c], h = CH['hee' + c];
      const yaw = pl.yaw + P[f + 2] * g, heel = P[h], lift = P[h + 1] * k;
      const ox = P[f] * g * k, oz = P[f + 1] * k;
      const bindYaw = this.bind['yaw' + s];
      eul(heel, yaw - bindYaw, 0, q['foot' + s]);
      eul(Math.min(0, heel) * 0.6, yaw - bindYaw, 0, q['toe' + s]);
      // The ball of the foot stays put, the ankle rises around it.
      const ball = p['toe' + s];
      ball.set(pl.x + ox * cs + oz * sn, J['toe' + s].y + this.lift + lift + (heel < 0 ? Math.sin(-heel) * 0.12 : 0), pl.z - ox * sn + oz * cs);
      p['foot' + s].copy(off['toe' + s]).applyQuaternion(q['foot' + s]).negate().add(ball);
      ank[s] = yaw;
    }
    for (let it = 0; it < 2; it++)
      for (const s of ['L', 'R']) {
        place('thigh' + s);
        const max = (this.len['thigh' + s] + this.len['shin' + s]) * 0.995, a = p['thigh' + s], b = p['foot' + s];
        const hx = a.x - b.x, hz = a.z - b.z, hy = a.y - b.y, flat = hx * hx + hz * hz;
        if (flat + hy * hy > max * max) p.pelvis.y -= hy - Math.sqrt(Math.max(0.01, max * max - flat));
      }
    place('spineA'); place('spineB'); place('chest'); place('neck'); place('head');
    for (const s of ['L', 'R']) {
      place('thigh' + s);
      const side = s === 'L' ? 1 : -1, hip = q.pelvis;
      const pole = t3.set(Math.sin(ank[s]), 0, Math.cos(ank[s])).multiplyScalar(1.1).add(t4.set(side * 0.18, 0, 1).applyQuaternion(hip));
      twoBone(p['thigh' + s], p['foot' + s], this.len['thigh' + s], this.len['shin' + s], pole, p['shin' + s], t4);
      const hinge = t4;
      frame(t1.subVectors(p['shin' + s], p['thigh' + s]), hinge, q['thigh' + s]).multiply(this.bind['thigh' + s]);
      frame(t1.subVectors(p['foot' + s], p['shin' + s]), hinge, q['shin' + s]).multiply(this.bind['shin' + s]);
    }

    // Arms.
    const mid = t3.copy(this.neckTop).applyQuaternion(q.chest).add(p.chest).clone();
    this.mid = mid;
    for (const [c, s] of g > 0 ? [['L', 'L'], ['R', 'R']] : [['L', 'R'], ['R', 'L']]) {
      const side = s === 'L' ? 1 : -1;
      const rot = (i, out) => { const x = P[i] * g, y = P[i + 1], z = P[i + 2]; return out.set(x * cs + z * sn, y, -x * sn + z * cs); };
      const dir = rot(CH['dir' + c], V()).normalize(), dor = rot(CH['dor' + c], V());
      const fist = rot(CH['han' + c], V()).multiplyScalar(k).add(mid);
      const aim = this.aim[c];
      const rise = Math.max(aim.w, aim.h || 0) * (aim.p.y - fist.y) + fist.y; // a hook is at the height of its target before it is on its way
      if (aim.w > 0 || aim.h > 0) fist.lerp(aim.p, aim.w).setY(rise);
      if (aim.r > 0 || aim.held > 0) { const d = t1.subVectors(fist, aim.solid), f = d.x * sn + d.z * cs, i = aim.r * aim.r - d.lengthSq(), b = (aim.held = Math.max(aim.r > 0 && i > 0 ? f + Math.sqrt(f * f + i) : 0, aim.held - aim.slip)); fist.x -= sn * b; fist.z -= cs * b; } // a head is solid: the glove goes round it, on the side he comes from, and slides off it (slip: metres in this picture)
      const wrist = V().copy(fist).addScaledVector(dir, -this.len['hand' + s]);
      // an arm folds only so far: a hand too near its shoulder moves forward
      const folds = () => { t1.subVectors(wrist, p['arm' + s]); const near = 0.235 * k, d2 = t1.lengthSq(); if (d2 < near * near) { const f = t1.x * sn + t1.z * cs, m = Math.sqrt(f * f + near * near - d2) - f; wrist.x += sn * m; wrist.z += cs * m; } };
      // The collar bone follows the hand when it reaches far.
      place('clav' + s);
      let up = P[CH['cla' + c]], fwd = P[CH['cla' + c] + 1];
      for (let it = 0; it < 2; it++) {
        eul(0, -side * fwd, side * up, q2);
        q['clav' + s].copy(q.chest).multiply(q2);
        place('arm' + s);
        folds();
        const over = p['arm' + s].distanceTo(wrist) - this.reach * 0.97;
        if (over <= 0 || it) break;
        fwd = Math.min(0.75, fwd + over * 4.5);
      }
      const px = P[CH['pol' + c]] * g, py = P[CH['pol' + c] + 1], pl = Math.hypot(px, py) || 1, pole = V(), hinge = V();
      const W = this.wrist, hl = this.len['hand' + s], knuckles = t4.copy(wrist).addScaledVector(dir, hl);
      const elbow = (to, len) => {
        pole.set((px * cs) / pl, py / pl, (-px * sn) / pl);
        { const d = t1.subVectors(to, p['arm' + s]).normalize(), h = pole.dot(d) / Math.max(0.05, 1 + d.x * sn + d.z * cs); pole.set(pole.x - h * (d.x + sn), pole.y - h * d.y, pole.z - h * (d.z + cs)); }
        twoBone(p['arm' + s], to, this.len['arm' + s], len, pole, p['fore' + s], hinge);
      };
      // The fist of a hook is in line with its forearm, wherever the target is: as if they were one bone, from the elbow to the knuckles.
      if (aim.h > 0) { elbow(knuckles, this.len['fore' + s] + hl); dir.lerp(t1.subVectors(knuckles, p['fore' + s]).normalize(), aim.h).normalize(); wrist.copy(knuckles).addScaledVector(dir, -hl); folds(); }
      for (let it = 0, want = 0; ; it++) {
        elbow(wrist, this.len['fore' + s]);
        if (!W || it === W.turns) break;
        // A wrist bends only so far. A pose can ask for more (a hook pulled onto its target, a fist turned in by the chin): the hand then turns
        // back towards its forearm about the knuckles, which stay where the pose put them, and the arm is solved again behind them.
        const f = t1.subVectors(wrist, p['fore' + s]).normalize(), bend = Math.acos(Math.min(1, Math.max(-1, dir.dot(f))));
        if (!it) { if (bend <= W.free) break; want = W.free + (W.max - W.free) * (1 - Math.exp(-(bend - W.free) / (W.max - W.free))); }
        if (t3.crossVectors(dir, f).lengthSq() < 1e-8) break;
        t3.normalize(); dir.applyAxisAngle(t3, bend - want); dor.applyAxisAngle(t3, bend - want);
        wrist.copy(knuckles).addScaledVector(dir, -hl); folds();
      }
      p['hand' + s].copy(wrist);
      frame(t1.subVectors(p['fore' + s], p['arm' + s]), hinge, q['arm' + s]).multiply(this.bind['arm' + s]);
      frame(t1.subVectors(wrist, p['fore' + s]), hinge, q['fore' + s]).multiply(this.bind['fore' + s]);
      frame(dir, dor, q['hand' + s]).multiply(this.bind['hand' + s]);
    }
    return this;
  }

  /** Points a limb bone along `dir` with its hinge axis close to `hinge`. */
  orient(name, dir, hinge) { frame(dir, hinge, this.q[name]).multiply(this.bind[name]); }

  /** Local rotations of the main bones, used to blend towards falls and get-ups. */
  capture(out = {}) {
    out.root = (out.root || V()).copy(this.p.pelvis);
    for (const n of MAIN) {
      const l = out[n] || (out[n] = Q());
      if (PARENT[n]) l.copy(this.q[PARENT[n]]).invert().multiply(this.q[n]); else l.copy(this.q[n]);
    }
    return out;
  }

  /** Blend the current pose towards a captured one, keeping limb lengths. */
  mix(snap, w) {
    if (w <= 0) return this;
    const cur = this.capture(this._tmp || (this._tmp = {}));
    this.p.pelvis.lerp(snap.root, w);
    for (const n of MAIN) {
      cur[n].slerp(snap[n], w);
      if (!PARENT[n]) { this.q[n].copy(cur[n]); continue; }
      this.q[n].copy(this.q[PARENT[n]]).multiply(cur[n]);
      this.p[n].copy(this.off[n]).applyQuaternion(this.q[PARENT[n]]).add(this.p[PARENT[n]]);
    }
    return this;
  }

  /** The height of the lowest point of a sole, metres from the canvas. */
  sole(s) { const { q, scale: k } = this; let low = 9; for (const [y, z, w] of SOLE) low = Math.min(low, t1.set(0, y * k, z * k).applyQuaternion(q['foot' + s]).y - w * k); return low + this.p['foot' + s].y; }
  /** After mix: legs that swing from lying to kneeling would pass through the canvas. A foot comes up until its sole lies on it, the knee bends the way it
   *  points, and if a knee is then the lowest thing of all (he lay on his face) the whole body is pushed up on it. Bones are turned by as little as that
   *  takes, so nothing jumps when it begins or ends. allow: how deep he may be, metres. */
  ashore(allow = 0) {
    const { p, q, off, len } = this, least = 0.055 * this.scale - allow, was = this._sole || (this._sole = { L: 0, R: 0 }); for (const s of 'LR') was[s] = this.sole(s);
    const leg = (s, up) => { const hip = p['thigh' + s], shin = p['shin' + s], foot = f1.copy(p['foot' + s]); foot.y += Math.max(0, -allow - up - was[s]); const out = f2.subVectors(shin, hip), way = f3.subVectors(foot, hip).normalize(); out.addScaledVector(way, -out.dot(way)); if (out.lengthSq() < 1e-6) out.set(0, 1, 0); twoBone(hip, foot, len['thigh' + s], len['shin' + s], out, f4, t4); return least - up - f4.y; };
    let up = Math.max(0, leg('L', 0), leg('R', 0)); if (up) for (let a = 0, b = (up = Math.min(0.5, up)), i = 0; i < 9; i++) { const c = (a + b) / 2; if (Math.max(leg('L', c), leg('R', c)) > 0) a = c; else b = up = c; }
    for (const s of 'LR') {
      if (was[s] + up >= -allow) continue; leg(s, up); const knee = p['shin' + s], foot = p['foot' + s];
      q['thigh' + s].premultiply(q1.setFromUnitVectors(t1.subVectors(knee, p['thigh' + s]).normalize(), t2.subVectors(f4, p['thigh' + s]).normalize()));
      q['shin' + s].premultiply(q1.setFromUnitVectors(t1.subVectors(foot, knee).normalize(), t2.subVectors(f1, f4).normalize())); knee.copy(f4); foot.copy(f1); p['toe' + s].copy(off['toe' + s]).applyQuaternion(q['foot' + s]).add(foot);
    }
    if (up) for (const n of MAIN) p[n].y += up;
    return this;
  }

  /** Helper bones and matrices. Call once per frame after solve/mix. */
  commit() {
    const { p, q } = this;
    for (const s of ['L', 'R']) {
      // Half way between collar bone and arm. Near half a turn both ways round are as short: it keeps the one it was on, or the shoulder would flip.
      const up = q['arm' + s], b = q['clav' + s]; if (up.dot(b) * this.half[s] < -0.3) this.half[s] *= -1;
      const h = this.half[s]; q['sho' + s].set(b.x + h * up.x, b.y + h * up.y, b.z + h * up.z, b.w + h * up.w).normalize();
      p['sho' + s].copy(p['arm' + s]);
      q['elb' + s].copy(q['arm' + s]).slerp(q['fore' + s], 0.5);
      p['elb' + s].copy(p['fore' + s]);
      q['hip' + s].copy(q.pelvis).slerp(q['thigh' + s], 0.5);
      p['hip' + s].copy(p['thigh' + s]);
      q['kne' + s].copy(q['thigh' + s]).slerp(q['shin' + s], 0.5);
      p['kne' + s].copy(p['shin' + s]);
      // Forearm twist: the part of the hand rotation around the forearm.
      const axis = t1.subVectors(this.J['hand' + s], this.J['fore' + s]).normalize();
      const rel = q1.copy(q['fore' + s]).invert().multiply(q['hand' + s]);
      const d = rel.x * axis.x + rel.y * axis.y + rel.z * axis.z;
      const ang = 2 * Math.atan2(d, rel.w), a = ang > Math.PI ? ang - 2 * Math.PI : ang < -Math.PI ? ang + 2 * Math.PI : ang;
      q['twi' + s].copy(q['fore' + s]).multiply(q2.setFromAxisAngle(axis, a * 0.85));
      p['twi' + s].copy(p['hand' + s]);
      this.anchor['fist' + s].copy(this['kn' + s]).applyQuaternion(q['hand' + s]).add(p['hand' + s]);
    }
    this.anchor.head.set(0, 0.055 * this.scale, 0.03 * this.scale).applyQuaternion(q.head).add(p.head);
    this.anchor.body.set(0, 0.02 * this.scale, 0.1 * this.scale).applyQuaternion(q.spineB).add(p.spineB);
    for (let i = 0; i < BONES.length; i++) this.bones[i].matrixWorld.compose(p[BONES[i]], q[BONES[i]], BONES[i] === 'chest' ? t2.set(1 + this.puff * 0.6, 1, 1 + this.puff * 1.6) : one);
    return this;
  }
}
