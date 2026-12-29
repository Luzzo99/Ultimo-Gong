// What the boxers do in the scenes of the menu: waiting, shadow boxing, the heavy bag, the rope, the walk to the ring; those
// that need company, or a page of their own, are in moments.js. An act knows nothing of places and cameras: it is given a
// spot on a floor at y = 0 and one or two boxers { fighter, animator }, plays for as long as it is asked to, never twice the same, and
// gives them back as it found them. It draws no picture and keeps no clock: step(dt) is all there is, and a seed decides the rest.
import * as THREE from 'three';
import { CH, NCH, newPose, Rig } from './rig.js';
import { Animator } from './anim.js';
import { make, POSE, STRIKE } from './poses.js';
import { clamp, DODGE, ground, headPath, PUNCH, smooth as ss } from './moves.js';

const TUNING = { long: 0.705, beat: 0.585, hip: -0.07, wave: 0.008, soft: 0.013, knee: 13 };
const PI = Math.PI, TAU = PI * 2, DEG = PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k;
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const t1 = V(), t2 = V(), t3 = V(), e1 = new THREE.Euler(), t1q = new THREE.Quaternion();

// Which channels belong to which part of the body.
const part = (...names) => { const L = []; for (const [k, n] of names) for (let i = 0; i < n; i++) L.push(CH[k] + i); return L; };
const ARM = { L: part(['claL', 2], ['hanL', 3], ['dirL', 3], ['dorL', 3], ['polL', 3]), R: part(['claR', 2], ['hanR', 3], ['dirR', 3], ['dorR', 3], ['polR', 3]) };
const ARMS = [...ARM.L, ...ARM.R], TRUNK = part(['pel', 3], ['pelR', 3], ['spn', 3]), FEET = part(['fooL', 3], ['heeL', 2], ['fooR', 3], ['heeR', 2]);
const mix = (T, P, k, list) => { if (k <= 0) return; if (list) { for (const i of list) T[i] += (P[i] - T[i]) * k; return; } for (let i = 0; i < NCH; i++) T[i] += (P[i] - T[i]) * k; };

const put = (T, P) => { T.set(P); return T; };

/** Values at equal steps with a smooth line through them. x from 0 to 1. */
const tab = (T, x) => { const n = T.length - 1, u = clamp(x) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(n, i + 2)]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
/** Stations in time, [t, value]: it rests at each one and glides to the next. */
class Track {
  constructor() { this.t = []; this.v = []; this.i = 0; }
  add(t, v) { this.t.push(t); this.v.push(v); return this; }
  at(x) { const { t, v } = this, n = t.length - 1; if (x <= t[0]) return v[0]; if (x >= t[n]) return v[n]; let i = this.i; if (t[i] > x) i = 0; while (t[i + 1] <= x) i++; this.i = i; return lerp(v[i], v[i + 1], ss((x - t[i]) / (t[i + 1] - t[i]))); }
}
/** The same, but it runs through its stations without stopping. */
class Path extends Track {
  end() { const { t, v } = this, n = t.length; this.m = v.map((_, i) => (i === 0 || i === n - 1 ? 0 : (v[i + 1] - v[i - 1]) / (t[i + 1] - t[i - 1]))); return this; }
  at(x) { const { t, v, m } = this, n = t.length - 1; if (x <= t[0]) return v[0]; if (x >= t[n]) return v[n]; let i = this.i; if (t[i] > x) i = 0; while (t[i + 1] <= x) i++; this.i = i; const h = t[i + 1] - t[i], u = (x - t[i]) / h, a = u * u, b = a * u; return (2 * b - 3 * a + 1) * v[i] + (b - 2 * a + u) * h * m[i] + (3 * a - 2 * b) * v[i + 1] + (b - a) * h * m[i + 1]; }
}

// ------------------------------------------------------------------------------------------------ a boxer on the stage
const QUIET = { bounce: 0, rate: 1e-4, sway: 1e-3 }; // the rhythm of the fights is switched off: an act brings its own
const FACES = ['blink', 'open', 'pain', 'effort'];

/** Lays an arm out from the shoulder: how far the upper arm goes forwards (a) and away from the side (out), how much the elbow bends (e)
 *  and how far the forearm turns in. Written on a body of 1.80 m into the channels of side c. */
function arm(P, c, a, out, e, inn = 0, yaw = 0, wrist = 0) {
  const g = c === 'L' ? 1 : -1, H = CH['han' + c], D = CH['dir' + c], O = CH['pol' + c], ca = Math.cos(a), cb = Math.cos(a + e);
  const ux = g * Math.sin(out) * ca, uy = -Math.cos(out) * ca, uz = Math.sin(a), o2 = out - inn, fx = g * Math.sin(o2) * cb - g * Math.sin(inn) * Math.sin(a + e) * 0.6, fy = -Math.cos(o2) * cb, fz = Math.sin(a + e), fl = Math.hypot(fx, fy, fz);
  const sx = g * 0.205 * Math.cos(yaw), sz = -g * 0.205 * Math.sin(yaw), wx = 0.266 * ux + 0.27 * fx / fl, wy = 0.266 * uy + 0.27 * fy / fl, wz = 0.266 * uz + 0.27 * fz / fl;
  const cw = Math.cos(wrist), sw = Math.sin(wrist), dy = (fy * cw - fz * sw) / fl, dz = (fz * cw + fy * sw) / fl, dx = fx / fl;
  P[H] = sx + wx + 0.116 * dx; P[H + 1] = wy + 0.116 * dy; P[H + 2] = sz + wz + 0.116 * dz; P[D] = dx; P[D + 1] = dy; P[D + 2] = dz;
  // the elbow as the solver wants it: where it would point with the arm straight ahead (see bend in rig.js)
  const l = Math.hypot(wx, wy, wz), x = wx / l, y = wy / l, z = wz / l, k = ux * x + uy * y + uz * z; let ex = ux - x * k, ey = uy - y * k, ez = uz - z * k; const m = Math.hypot(ex, ey, ez) || 1; ex /= m; ey /= m; ez /= m;
  const q = ez / Math.max(0.05, 1 + z), X = ex - q * x, Y = ey - q * y, r = Math.hypot(X, Y) || 1; P[O] = X / r; P[O + 1] = Y / r; P[O + 2] = 0;
}

/** The boot seen from the ball of the foot: how high that is, and where the edges are on which it rolls, behind (h, hy) and in front (t, ty). */
function sole(rig, geometry) {
  const J = rig.J, ab = J.toeL.z - J.footL.z, B = { ball: J.toeL.y + rig.lift, h: ab * 1.5, hy: J.toeL.y + rig.lift, t: ab * 0.57, ty: J.toeL.y + rig.lift }; if (!geometry) return B;
  const p = geometry.attributes.position.array, ch = Math.cos(0.2), sh = Math.sin(-0.2), ct = Math.cos(0.5), st = Math.sin(0.5); let lh = 9, lt = 9;
  for (let i = 0; i < p.length; i += 3) { const z = p[i + 2] - J.toeL.z, y = p[i + 1] - J.toeL.y; if (y > 0.02) continue; const a = y * ch - z * sh, b = y * ct - z * st; if (z < 0 && a < lh) { lh = a; B.h = -z; B.hy = -y; } if (z > 0 && b < lt) { lt = b; B.t = z; B.ty = -y; } }
  return B;
}

/** One boxer in an act: the pose he holds, written again at every picture, and all that lives on top of it: breath, eyes, face, muscles. */
class Role {
  constructor(actor, seed = 1) {
    this.f = actor.fighter; this.a = actor.animator; this.rig = this.a.rig; this.g = this.a.g; this.k = this.rig.scale; this.rnd = dice(seed * 7717 + 5);
    this.P = newPose(); this.south = this.g < 0;
    this.b = { who: 'p', act: null, guardOn: false, guardLow: false, stun: 0, open: 0, counter: 0, st: 100, stMax: 100, lead: this.south ? 'R' : 'L', south: this.south };
    this.eye = V(); this.head = { yaw: 0, pitch: 0, roll: 0, vy: 0, vp: 0, w: 1, tilt: 0 }; // what he looks at, and how the head follows
    this.foe = { rig: { anchor: { head: V(), body: V() }, scale: 1 }, guardK: 0, lowK: 0, spot: null };
    this.air = { ph: this.rnd() * TAU, rate: 1.6, deep: 0.25, up: 0 }; this.puff = 0;
    this.mood = { effort: 0.25, open: 0, pain: 0, lid: 0.06 }; this.now = { effort: 0.25, open: 0, pain: 0, lid: 0.06 }; this.wink = 2; this.lid = 9; // what the face says; time to the next blink
    this.tense = { L: 0.15, R: 0.15 }; this.toe = null; this.legs = null; this.over = null; this.fend = null; this.held = true;
    this.boot = sole(this.rig, this.f.boots && this.f.boots[0] && this.f.boots[0].geometry);
  }

  /** Takes the boxer from wherever he was, in whatever he was doing, and puts him in the first picture of the act. */
  take(x, z, yaw, pose = null) {
    const a = this.a, f = this.f; clean(a, f); this.marks(); this.style = a.style; a.style = { ...a.style, ...(this.held ? QUIET : {}) }; a.place(x, z, yaw); if (pose) this.P.set(pose);
    if (this.held) { a.hold = this.P; a.pre.set(this.P); a.key = this.P; }
    const walk = Animator.prototype.walk, solve = Rig.prototype.solve, rig = this.rig;
    // For as long as the act lasts the legs may be led by somebody else, and the lungs too: both come just before the solver.
    a.walk = (...o) => { if (!this.held) this.lungs(a.P); if (this.over) this.over(a.P); if (this.legs) this.legs(...o); else walk.apply(a, o); a.air = this.puff; };
    rig.solve = (P) => { if (this.fend) this.fend(P); solve.call(rig, P); if (this.fend) this.fend(null); if (this.toe) for (const s of 'LR') rig.q['toe' + s].setFromEuler(e1.set(this.toe[s], rig.plant[s].yaw - rig.bind['yaw' + s], 0, 'YXZ')); return rig; };
    this.eye.set(x + Math.sin(yaw) * 4, 1.6, z + Math.cos(yaw) * 4); Object.assign(this.head, { yaw: 0, pitch: 0, roll: 0, vy: 0, vp: 0, w: 1, tilt: 0 });
  }
  give() { const a = this.a; delete a.walk; delete this.rig.solve; if (this.style) a.style = this.style; clean(a, this.f); this.legs = this.toe = this.over = this.fend = null; this.foe.spot = null; Object.assign(this.b, { act: null, guardOn: false, guardLow: false, open: 0, spent: 0, st: 100 }); }

  /** The rest of the picture: P holds the pose, `foe` whom he is fighting, if anybody. */
  step(dt, foe = null, opt = null) {
    const { a, f, P, air, head: h, rig } = this, B = a.base;
    // Breath: in quicker than out, and a rest before the next one.
    air.ph = (air.ph + dt * air.rate) % TAU; const u = air.ph / TAU, br = u < 0.42 ? ss(u / 0.42) : 1 - ss((u - 0.42) / 0.50), d = air.deep; air.up = br;
    this.puff = 0.004 + br * (0.012 + 0.030 * d);
    if (this.held) {
      this.lungs(P);
      // The eyes go first, the head follows part of the way, as far as a neck goes.
      const H = rig.anchor.head, dx = this.eye.x - H.x, dz = this.eye.z - H.z, dist = Math.hypot(dx, dz), ty = turn(Math.atan2(dx, dz) - B.yaw), tp = -Math.atan2(this.eye.y - H.y, Math.max(0.2, dist));
      const far = Math.abs(ty), wy = Math.sign(ty) * Math.min(1.15, far < 0.2 ? far * 0.55 : 0.11 + (far - 0.2) * 0.86) * h.w, wp = clamp(tp * 0.7, -0.5, 0.6) * h.w;
      const S = 62, C = 14.5; for (let n = Math.max(1, Math.ceil(dt / 0.017)), e = dt / n; n > 0; n--) { h.vy += (S * (wy - h.yaw) - C * h.vy) * e; h.yaw += h.vy * e; h.vp += (S * (wp - h.pitch) - C * h.vp) * e; h.pitch += h.vp * e; }
      P[CH.hed] += h.pitch; P[CH.hed + 1] += h.yaw * this.g; P[CH.hed + 2] += h.tilt - h.yaw * this.g * 0.10; P[CH.spn + 1] += h.yaw * this.g * 0.10;
    }
    a.breath = -dt * (2.2 + a.tired * 2.9); // the animator's own breath stands still: this one is seen better
    const F = foe || this.foe; if (F === this.foe) { F.rig.anchor.head.copy(this.eye).setY(rig.anchor.head.y); F.rig.anchor.body.copy(this.eye).setY(rig.anchor.body.y); }
    a.update(dt, this.b, F, opt || { look: this.eye });
    this.face(dt);
  }

  /** What a breath does to a body: the back straightens, the shoulders rise. */
  lungs(P) { const d = this.air.deep, r = this.air.up - 0.4; P[CH.spn] -= r * (0.012 + 0.055 * d); P[CH.claL] += r * (0.018 + 0.095 * d); P[CH.claR] += r * (0.018 + 0.095 * d); P[CH.pel + 1] += r * 0.004 * d; }

  /** Lids, brows and mouth: a man, not a mask. What an act asks for (mood) arrives in a few tenths of a second. */
  face(dt) {
    const { now: n, mood: m, a, f } = this, e = 1 - Math.exp(-dt * 7);
    for (const k in n) n[k] += (m[k] - n[k]) * e;
    this.wink -= dt; if (this.wink < 0) { this.wink = this.rnd() < 0.16 ? 0.24 : 1.7 + this.rnd() * 4.2; this.lid = 0; }
    this.lid += dt; const q = this.lid, shut = q < 0.07 ? ss(q / 0.07) : q < 0.10 ? 1 : 1 - ss((q - 0.10) / 0.13); // down fast, up slower
    f.set('blink', clamp(Math.max(shut, n.lid, a.blink * 1.3))); f.set('effort', clamp(Math.max(n.effort, a.effort * 0.9) * (1 - a.pain * 0.5)));
    f.set('open', clamp(Math.max(n.open, a.mouth * 0.8, a.effort > 0.6 ? 0.10 : 0))); f.set('pain', clamp(Math.max(n.pain, a.pain * 0.95)));
    if (this.held && f.flex) { const l = Math.max(this.tense.L, a.ten.L), r = Math.max(this.tense.R, a.ten.R); this.g > 0 ? f.flex(l, r) : f.flex(r, l); }
  }
  /** Starts a punch: type, the hand (L lead, R rear), and how much of the usual time it takes to come back. */
  punch(type, c, rec = 0.9) {
    const a = (this.hits ||= [0, 1].map(() => ({ k: 'punch', opt: {}, feint: false })))[(this.n = 1 - (this.n | 0))], t = PUNCH[type][c === 'L' ? 'lead' : 'rear'];
    a.type = type; a.side = (c === 'L') === (this.g > 0) ? 'L' : 'R'; a.rear = c === 'R'; a.t = 0; a.hit = t.hit; a.end = t.hit + t.rec * rec; a.done = false; this.b.act = a; return a;
  }
  /** The punch on its way goes on; true in the picture in which it lands. */
  goes(dt) { const a = this.b.act; if (!a || a.k !== 'punch') return false; a.t += dt; const now = !a.done && a.t >= a.hit; if (now) a.done = true; if (a.t >= a.end) this.b.act = null; return now; }

  /** Where every punch ends when nothing stands in its way, seen from the place he stands on (metres, x to the lead side): the fist, where it points,
   *  and the shoulder behind it. Found once by trying the poses on. */
  marks() {
    if (this.M) return this.M; const { a, rig, g, k } = this, M = (this.M = {}), w = V(); a.place(0, 0, 0);
    for (const n in STRIKE) { const S = STRIKE[n], c = n.slice(-1), s = g > 0 ? c : c === 'L' ? 'R' : 'L'; if (c !== 'L' && c !== 'R') continue; rig.root.x = rig.root.yaw = 0; rig.root.z = S.step * k; for (const q of 'LR') { const i = a.ideal(q, 0, rig.root.z, 0); Object.assign(rig.plant[q], { x: i.x, z: i.z, yaw: i.yaw }); rig.aim[q].w = 0; }
      rig.solve(S.hitP); w.set(0, 0, 1).applyQuaternion(t1q.copy(rig.q['hand' + s]).multiply(rig['glove' + s])); const h = rig.len['hand' + s], p = rig.p['hand' + s], q = rig.p['arm' + s]; M[n] = { x: (p.x + w.x * h) * g, y: p.y + w.y * h, z: p.z + w.z * h, dx: w.x * g, dy: w.y, dz: w.z, sx: q.x * g, sy: q.y, sz: q.z }; }
    return M;
  }
  /** How far ahead the fist of that punch is (at x, y) when the elbow is at `deg`. */
  far(m, deg, x = m.x, y = m.y) { const l = this.rig.len, h = l.handL, w2 = l.armL ** 2 + l.foreL ** 2 - 2 * l.armL * l.foreL * Math.cos(deg * DEG), X = x - m.dx * h - m.sx, Y = y - m.dy * h - m.sy; return m.sz + m.dz * h + Math.sqrt(Math.max(0.01, w2 - X * X - Y * Y)); }

  /** A point straight ahead of him, y high and d away. */
  front(y, d, out) { const B = this.a.base; return out.set(B.x + Math.sin(B.yaw) * d * this.k, y * this.k, B.z + Math.cos(B.yaw) * d * this.k); }
  /** Where a punch at nobody ends: as far as the arm goes, at the height of a chin or of a belt. z: how far ahead of the spot his feet are. */
  thinAir(type, z = 0) {
    const f = this.foe, a = this.b.act, m = this.M[type + (a && a.rear ? 'R' : 'L')], B = this.a.base, n = Math.sin(B.yaw), c = Math.cos(B.yaw), x = m.x * this.g, d = (type === 'straight' ? Math.max(m.z, this.far(m, 152)) : m.z) + z * this.k;
    f.spot = (this.end ||= V()).set(B.x + x * c + d * n, m.y, B.z - x * n + d * c); f.rig.anchor.head.copy(this.eye); return f;
  }

  /** Blinks now: with a turn of the head, a blow, a thought. */
  blink() { if (this.lid > 0.4) { this.lid = 0; this.wink = 1.4 + this.rnd() * 3.5; } }

  /** Takes a glove (channel side c) exactly to a point of the world, with weight w, in the next picture only. */
  touch(c, p, w, dt) { const m = this.rig.aim[c]; m.p.copy(p); m.w0 = w; m.t = -dt; }
}

/** An animator and its boxer as they were on the first day: no pose, no springs, no expressions, no blows on their way. */
export function clean(a, f) {
  for (const k in a.sp) { a.sp[k].x.set(0, 0, 0); a.sp[k].v.set(0, 0, 0); }
  a.lag.set(0, 0, 0); a.lagS.v.set(0, 0, 0); a.hem.set(0, 0, 0); a.hemS.v.set(0, 0, 0); a.wasOk = 0;
  Object.assign(a, { hold: null, holdD: undefined, hop: 0, hopL: undefined, hopR: undefined, fall: null, pain: 0, effort: 0, mouth: 0, blink: 0, guardK: 0, lowK: 0, openK: 0, tired: 0, spentK: 0, loadK: 0, eyes: 0, thrust: 0, swatT: 0, reel: 0, calm: 1, idle: 1, rock: 0, lunge: 0, lu0: 0, aimW: 0, gone: false, key: 'ready', wasAct: null, offT: 1, offD: 0.14, stepped: null, sm: {} });
  Object.assign(a.bob, { t: 1, d: 1, x: 0, y: 0 }); a.pre.set(a.style.pose); a.pv.fill(0); a.P.set(a.style.pose); a.place(a.base.x, a.base.z, a.base.yaw);
  for (const s of 'LR') { const m = a.rig.aim[s]; m.w = m.w0 = 0; m.t = 9; a.squash[s] = f.squash[s] = 0; a.ten[s] = 0; }
  a.rig.puff = 0; f.gaze.x = f.gaze.y = 0; for (const k of FACES) f.set(k, 0); if (f.flex) f.flex(0, 0); if (f.swing) f.swing(a.hem);
  if (f.gloveMat) for (const s of 'LR') { const u = f.gloveMat[s].userData.u; if (u && u.uGlow) u.uGlow.value = 0; }
}

// ------------------------------------------------------------------------------------------------ the walk
// A stride is written in fractions of itself, as those who study walking do: 0 the heel lands, .10 the foot is flat, .30 the heel leaves the
// floor, .62 the toes do, 1 the same heel lands again. Degrees, from .30 to 1.10 in steps of .05: how the foot is pitched (heel up +) and its toes.
const PITCH = [0, 3, 8, 15, 26, 41, 56, 61, 52, 33, 13, -3, -14, -20, -20, -7, 0].map((x) => x * DEG);
const TOES = [0, 0, 0, 0, 0, 0, 22, 44, 44, 29, 9, -8, -20, -26, -24, -8, 0].map((x) => x * DEG);
// The foot in the air, from the toes that leave to the heel that lands: how far it has come, and its height above the straight line, in metres.
const GONE = [0, 0.028, 0.131, 0.255, 0.4, 0.554, 0.714, 0.859, 0.956, 0.995, 1], RISE = [0, 0.036, 0.067, 0.060, 0.029, -0.002, -0.021, -0.014, 0.010, 0.019, 0];

/** Where the feet fall between two points, and when: from there every part of the body knows what it has to do at any time. */
class Steps {
  constructor(role) { this.r = role; this.foot = { L: { x: 0, y: 0, s: 0, pitch: 0, toe: 0, yaw: 0, air: 0 }, R: { x: 0, y: 0, s: 0, pitch: 0, toe: 0, yaw: 0, air: 0 } }; }

  /** dist: metres to walk. pace: 1 a champion's, unhurried. stand: where the feet rest at the two ends { L: [x, s, yaw], R }. goal: where they come to rest, when it is not as they
   *  started; goal.hip: how far the hips are then from the end of the line, goal.last: the foot that closes. quick: only to know how long it takes. most: no step longer than this: with short legs he takes more of them, or makes them more alike. */
  plan(dist, pace, stand, goal = stand, quick = false, most = 9) {
    const { rig, boot } = this.r, k = rig.scale, J = rig.J, S = (this.S = []); this.i = 0; const long = TUNING.long * k * Math.sqrt(pace), beat = (TUNING.beat * Math.sqrt(k)) / Math.sqrt(pace); // length and time of a full step: they grow together
    const put = (c, s, x, yaw) => S.push({ c, s, x, yaw, t: 0, off: 1e9, len: 0, a: 1 });
    // How many steps? The first is short, the second nearly full, the last but one shorter, and one foot closes beside the other.
    const Z = { L: stand.L[1] * k, R: stand.R[1] * k }, E = { L: goal.L[1] * k, R: goal.R[1] * k }, W = (n, top = 1) => [0.68, 0.92, ...Array(Math.max(0, n - 3)).fill(1), 0.80].slice(0, Math.max(1, n)).map((x) => Math.min(x, top)), sum = (w) => w.reduce((p, q) => p + q, 0);
    let best = null; for (const first of most < 9 ? 'RL' : 'R') for (const last of goal.last || 'LR') for (let n = 2; n < 80; n++) { // n: steps before the one that closes; the foot behind starts, or the other one where there is a longest step; `last` closes
      const c = (n % 2 > 0) === (first === 'R') ? 'R' : 'L'; if (c === last) continue; // the foot of step n is the one that stands while the other closes
      const D = dist + E[c] - Z[first === 'R' ? 'L' : 'R']; let w = W(n), l = D / sum(w); if (l > most) { w = W(n, 0.92); l = D / sum(w); if (l * 0.92 > most) continue; } const e = Math.abs(Math.log(l / long)); if (!best || e < best.e) best = { e, n, l, c, last, w, first }; else if (l < long * 0.3) break; // from here on they are only shorter
    }
    const { n, l, w, first: one } = best, two = one === 'R' ? 'L' : 'R'; this.long = l; for (const c of [one, two]) put(c, Z[c], stand[c][0] * k, stand[c][2]);
    const side = (c) => (c === 'L' ? 1 : -1); let s = Z[two]; for (let i = 0; i < n; i++) { const c = i % 2 ? two : one, end = i === n - 1; s += l * w[i]; put(c, s, end ? goal[c][0] * k : side(c) * 0.074 * k, end ? goal[c][2] : side(c) * 0.13); }
    { const c = best.last; put(c, dist + E[c], goal[c][0] * k, goal[c][2]); }
    // When: time goes with the length of the step, never in proportion.
    const T = (this.T = beat * Math.sqrt(l / long)), N = S.length - 1; let t = 0.42 + 0.72 * T; for (let j = 2; j <= N; j++) { const len = Math.abs(S[j].s - S[j - 1].s); S[j].len = len; S[j].a = clamp(len / (0.735 * k), 0, 1.15); if (j > 2) t += T * (0.58 + 0.42 * Math.min(1.1, len / l)); S[j].t = t; }
    S[0].off = S[2].t - 0.76 * T; for (let j = 1; j < N - 1; j++) S[j].off = S[j + 1].t + 0.25 * T;
    S[0].t = S[1].t = -9; S[0].a = S[1].a = 0; this.end = S[N].t; this.settle = this.end + 0.75 * T + 0.10; if (quick) return this;
    // The hips. Forwards: between the feet when a heel lands, a little behind; never stopping on the way.
    const rest = -(J.toeL.z - J.pelvis.z) , hip = (j) => { const q = S[j], p = S[j - 1]; return (q.s + p.s) / 2 + lerp(rest, TUNING.hip * k, clamp(q.a)); };
    const F = (this.F = new Path()), X = (this.X = new Track()), U = (this.U = new Track()), R = (this.R = new Track()), A = (this.A = new Track());
    F.add(0, (Z.L + Z.R) / 2 + rest).add(S[0].off - 0.10, (Z.L + Z.R) / 2 + rest + 0.006 * k); for (let j = 2; j <= N; j++) F.add(S[j].t, hip(j)); F.add(this.settle, goal.hip === undefined ? (S[N].s + S[N - 1].s) / 2 + rest : dist + goal.hip * k); F.end();
    // Sideways: towards the foot that carries him. Turning: the hip of the foot that lands goes with it. The free side hangs a little.
    X.add(0, 0); U.add(0, 0); R.add(0, 0).add(0.12, 0); A.add(0, 0);
    X.add(S[0].off + 0.02, S[1].x * 0.50); R.add(S[0].off + 0.10 * T, side(S[1].c) * 0.05);
    for (let j = 2; j <= N; j++) {
      const q = S[j], g = side(q.c), a = clamp(q.a), next = S[j + 1], lift = S[j - 1].off < 1e8 ? S[j - 1].off : q.t + 0.25 * T; U.add(q.t, -g * 0.098 * a); A.add(q.t + 0.03 * T, g * a);
      if (next) { X.add((lift + next.t) / 2, q.x * lerp(0.62, 0.36, a)); R.add(lift + 0.10 * T, g * 0.072 * (0.35 + 0.65 * a)); }
    }
    X.add(this.settle, 0); U.add(this.settle, 0); R.add(this.settle, 0); A.add(this.settle, 0);
    return this;
  }

  /** How far the hips have come at time t: quicker with both feet on the floor, slower over the one that stands. */
  gone(t) { const { S, F, T } = this; let i = this.i || 2; if (S[i].t > t) i = 2; while (i + 1 < S.length && S[i + 1].t <= t) i++; this.i = i; const q = S[i], n = S[i + 1]; return F.at(t) + (n && t > q.t ? TUNING.wave * this.r.k * Math.sin(TAU * clamp((t - q.t) / (n.t - q.t))) * Math.min(q.a, n.a) : 0); }

  /** How high the hips are at time t: as high as two legs that are never quite straight allow, now that the feet are where they are. He goes over
   *  the one that stands as over a stilt, and comes down softly between two open legs. x, s: the hips on the floor; yaw, roll: of the hips. */
  rise(t, x, s, yaw, roll) {
    const { rig } = this.r, J = rig.J, l = rig.len, L2 = l.thighL ** 2 + l.shinL ** 2 + 2 * l.thighL * l.shinL * Math.cos(TUNING.knee * DEG), ab = J.toeL.z - J.footL.z, ah = J.footL.y - J.toeL.y, w = J.thighL.x, hz = J.thighL.z - J.pelvis.z, soft = TUNING.soft * this.r.k; let sum = 0;
    for (const c of 'LR') { const o = this.foot[c], g = c === 'L' ? 1 : -1, cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), back = ab * cp - ah * sp, dx = x + g * w * Math.cos(yaw) - (o.x - back * Math.sin(o.yaw)), dz = s + hz - g * w * Math.sin(yaw) - (o.s - back * Math.cos(o.yaw));
      sum += Math.exp(-(Math.sqrt(Math.max(0.04, L2 - dx * dx - dz * dz)) + o.y + ah * cp + ab * sp - g * w * Math.sin(roll) + J.pelvis.y - J.thighL.y) / soft); }
    const walk = -soft * Math.log(sum), still = J.pelvis.y + rig.lift - 0.014 * this.r.k, k = ss((t - this.S[0].off + 0.25) / 0.6) * (1 - ss((t - this.end) / (this.settle - this.end))); return (lerp(Math.min(still, walk), walk, k) - J.pelvis.y - rig.lift) / this.r.k;
  }

  /** The foot of side c at time t. */
  at(c, t) {
    const { S, T, foot } = this, { boot } = this.r, o = foot[c]; let j = S[0].c === c ? 0 : 1; while (j + 1 < S.length) { let i = j + 1; while (i < S.length && S[i].c !== c) i++; if (i < S.length && S[i].t <= t) j = i; else { o.next = i < S.length ? i : -1; break; } if (i + 1 >= S.length) { o.next = -1; break; } }
    const q = S[o.on = j], n = o.next > 0 ? S[o.next] : null; // on: the footfall it stands on, or has left; next: the one it goes to
    const push = n ? clamp((n.s - q.s) / (1.47 * this.r.k), 0, 1.1) ** 0.6 : 0, land = q.a;
    const roll = (pitch, toe) => { // the point of the boot that touches the floor stays where it is: the heel, then the whole foot, then the toes
      const back = pitch < 0, cp = Math.cos(back ? pitch : toe), sp = Math.sin(back ? pitch : toe), d = back ? boot.hy * sp + boot.h * (cp - 1) : boot.t * (1 - cp) + boot.ty * sp;
      o.y = Math.max(boot.ball * cp, back ? boot.hy * cp - boot.h * sp : boot.ty * cp + boot.t * sp) + (back ? 0 : 0.0045 * Math.sin(pitch - toe)); o.s = q.s + d * Math.cos(q.yaw); o.x = q.x + d * Math.sin(q.yaw); o.pitch = pitch; o.toe = toe; o.yaw = q.yaw;
    };
    if (!n || t <= q.off) {
      const a = (t - q.t) / T * 0.5, b = 0.62 - (q.off - t) / T * 0.5; o.air = 0;
      if (a < 0.10) { const x = (0.70 + a) / 0.80; roll(Math.min(0, tab(PITCH, x)) * land, Math.min(0, tab(TOES, x)) * land); } else if (b > 0.30) { const x = (b - 0.30) / 0.80; roll(Math.max(0, tab(PITCH, x)) * push, Math.max(0, tab(TOES, x)) * push); } else roll(0, 0);
      return o;
    }
    const v = (t - q.off) / (n.t - q.off), x = (0.32 + 0.38 * v) / 0.80; // in the air
    const X = 0.32 / 0.80, p0 = Math.max(0, tab(PITCH, X)) * push, e0 = Math.max(0, tab(TOES, X)) * push; roll(p0, e0); const s0 = o.s, x0 = o.x, h0 = o.y, w = n.a;
    const pn = PITCH[14] * w, cp = Math.cos(pn), sp = Math.sin(pn), d = boot.hy * sp + boot.h * (cp - 1), s1 = n.s + d * Math.cos(n.yaw), h1 = Math.max(boot.ball * cp, boot.hy * cp - boot.h * sp);
    const P0 = tab(PITCH, x), E0 = tab(TOES, x); o.pitch = P0 * (P0 > 0 ? push : w); o.toe = E0 * (E0 > 0 ? push : w); o.s = lerp(s0, s1, tab(GONE, v)); o.yaw = lerp(q.yaw, n.yaw, ss(v)); o.x = lerp(x0, n.x + d * Math.sin(n.yaw), ss(v)) - Math.sign(n.x) * 0.012 * this.r.k * Math.sin(PI * v);
    const m = clamp(push), bell = Math.sin(PI * v); o.y = lerp(h0, h1, v) + this.r.k * (tab(RISE, v) * m + 0.022 * bell * (1 - m));
    const low = Math.min(-boot.t * Math.sin(o.toe) - boot.ty * Math.cos(o.toe), boot.h * Math.sin(o.pitch) - boot.hy * Math.cos(o.pitch), -boot.ball), clear = 0.016 * this.r.k * Math.min(1, bell * 2.2); if (o.y + low < clear) o.y = clear - low; // never through the floor
    o.air = bell; return o;
  }
}

// ------------------------------------------------------------------------------------------------ the acts
/** What all the acts have in common. */
class Act {
  /** A (and B): { fighter, animator }. spot: { x, z, yaw } on the floor. props: what `need` asks for. fx, sound: those of the game, both may miss.
   *  on(name, data): told of what happens (a blow, a step, the end of a walk). */
  constructor({ A, B = null, spot = { x: 0, z: 0, yaw: 0 }, props = {}, fx = null, sound = null, on = null, seed = 1, room = 0.3, ...rest }) {
    Object.assign(this, { spot, props, fx, sound, on, seed, room, opt: rest, t: 0, live: false, rnd: dice(seed * 9973 + 3) });
    this.r = new Role(A, seed); this.o = B ? new Role(B, seed + 50) : null; this.look = null; this.pts = { head: V(), chest: V(), middle: V() };
  }
  /** Things of the place this act works with: 'bag', 'rope', 'stool'. */
  get need() { return []; }
  say(name, data) { if (this.on) this.on(name, data); }
  hear(name, v, r = 1, at) { if (this.sound) this.sound.play(name, { v, r, room: this.room, at }); }
  start() { this.t = 0; this.live = true; this.begin(); for (let i = 0; i < 3; i++) this.play(1 / 60); this.t = 0; return this; }
  /** One picture of the act, dt seconds after the last. look: where the camera is. */
  step(dt, { look = null } = {}) { if (!this.live) return; this.look = look; dt = Math.min(dt, 0.1); this.t += dt; this.play(dt); }
  end() { if (!this.live) return; this.live = false; this.close(); this.r.give(); if (this.o) this.o.give(); }
  close() {}
  /** What a camera follows: his head, his chest, and the middle of the action. */
  points() { const a = this.r.rig.anchor, p = this.pts; p.head.copy(a.head); p.chest.copy(a.body); if (this.o) p.middle.addVectors(a.body, this.o.rig.anchor.body).multiplyScalar(0.5); else p.middle.copy(this.r.rig.p.pelvis).lerp(a.head, 0.45); return p; }
}

const UP = make(POSE.pose, { pel: [0, -0.014, 0], pelR: [0.02, 0, 0], spn: [0.03, 0, 0], hed: [0.03, 0, 0], fooR: [0, 0, 0], heeR: [0, 0] }); // upright, square to the front
const HOLD = { // what the arms do on the way
  chest: make(UP, { claL: [0.02, 0.10], claR: [0.02, 0.10], hanL: [0.105, 0.015, 0.33], dirL: [-0.42, 0.80, 0.42], dorL: [0.70, 0.05, 0.70], polL: [0.75, -1, 0], hanR: [-0.105, 0.005, 0.32], dirR: [0.42, 0.80, 0.42], dorR: [-0.70, 0.05, 0.70], polR: [-0.75, -1, 0] }),
  knock: make(UP, { claL: [0.10, 0.16], claR: [0.10, 0.16], hanL: [0.060, -0.02, 0.36], dirL: [-0.97, 0.10, 0.12], dorL: [0.10, 0.30, 1], polL: [1, -0.45, -0.1], hanR: [-0.060, -0.02, 0.36], dirR: [0.97, 0.10, 0.12], dorR: [-0.10, 0.30, 1], polR: [-1, -0.45, -0.1] }),
  apart: make(UP, { claL: [0.06, 0.06], claR: [0.06, 0.06], hanL: [0.200, -0.02, 0.35], dirL: [-0.90, 0.28, 0.25], dorL: [0.25, 0.30, 1], polL: [1, -0.5, -0.2], hanR: [-0.200, -0.02, 0.35], dirR: [0.90, 0.28, 0.25], dorR: [-0.25, 0.30, 1], polR: [-1, -0.5, -0.2] }),
  roar: make(POSE.roar, { fooL: [0, 0, 0], fooR: [0, 0, 0] }), win: make(POSE.win, { fooL: [0, 0, 0], fooR: [0, 0, 0] }),
};
const REST = { L: [0.150, 0.075, 0.04], R: [-0.165, -0.055, -0.38] }; // where the feet stop: hip wide, the lead one a little ahead

/** The entrance: from one point to another on a straight line, as a champion walks: heel, foot, toes; hips that rise, sway and turn, the
 *  shoulders against them, the head still. On the way he knocks his gloves, rolls his shoulders, looks at the people; at the end he roars.
 *  spot: { from: { x, z }, to: { x, z } } (yaw comes from the line). pace: 1. rolling: he is already on his way in the first picture.
 *  finish: 'roar', 'guard' or 'stand'. */
export class Walk extends Act {
  /** The line he walks on, and his feet on it. */
  route() {
    const r = this.r, { from, to } = this.spot, dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), pace = this.opt.pace || 1;
    this.yaw = yaw; this.way = [Math.sin(yaw), Math.cos(yaw)]; this.pre = this.opt.rolling ? 2.6 * r.k : 0; this.at = [from.x - this.way[0] * this.pre, from.z - this.way[1] * this.pre];
    this.S = (this.S || new Steps(r)).plan(L + this.pre, pace, REST);
  }
  begin() {
    const r = this.r, rnd = this.rnd; this.route(); r.held = true; r.take(this.at[0], this.at[1], this.yaw, UP); r.toe = { L: 0, R: 0 };
    this.t0 = 0; if (this.pre) { let t = 0; while (this.S.F.at(t) < this.pre && t < 20) t += 1 / 60; this.t0 = t; }
    const e = this.S.end - this.t0, w = (a, b) => this.t0 + e * lerp(a, b, rnd()); // the little things he does on the way, each at its moment
    this.plan = { raise: w(0.16, 0.22), knock: w(0.27, 0.33), roll: w(0.50, 0.56), drop: w(0.64, 0.70), glance: w(0.40, 0.46), side: rnd() < 0.5 ? 1 : -1, glance2: w(0.74, 0.80) };
    this.beats = [0, 0.30, 0.62].map((x) => this.plan.knock + x); this.hit = 0; this.last = -1; this.done = false; this.steps = { L: 0, R: 0 };
    r.legs = (dt) => this.lay(dt); r.air.rate = 1.9; r.air.deep = 0.3; Object.assign(r.mood, { effort: 0.45, open: 0, lid: 0.10, pain: 0 }); r.tense.L = r.tense.R = 0.32;
  }
  /** The body of this picture. */
  play(dt) {
    const r = this.r, { S, plan: p } = this, P = r.P, t = this.t + this.t0, k = r.k, side = (c) => (c === 'L' ? 1 : -1); this.now = t;
    P.set(UP); const T = S.T, u = S.U.at(t), roll = S.R.at(t), sw = S.A.at(t - 0.06), stop = ss((t - S.end + 0.25 * T) / (0.9 * T)), going = ss((t - S.S[0].off + 0.2) / 0.6) * (1 - stop);
    P[CH.pel] = S.X.at(t) / k; S.at('L', t); S.at('R', t); const s = S.gone(t); P[CH.pel + 1] = S.rise(t, S.X.at(t), s, u, roll); P[CH.pel + 2] = s / k; P[CH.pelR] = 0.05 * going; P[CH.pelR + 1] = u; P[CH.pelR + 2] = roll;
    // The trunk against the hips; it leans over the foot that carries him, and into the way he goes.
    P[CH.spn] = 0.03 + 0.045 * going + 0.012 * Math.sin((t - S.end) / T * TAU); P[CH.spn + 1] = -u * 1.95; P[CH.spn + 2] = -roll * 1.35; P[CH.hed] = 0.04; P[CH.hed + 2] = 0;
    // Arms: opposite to the legs, a hand's breadth away from the body, heavier in front than behind.
    for (const c of 'LR') { const f = -sw * side(c), a = 0.06 + 0.30 * f * going + 0.03 * f * f, e = 0.42 + 0.20 * Math.max(-0.6, f) * going; arm(P, c, a, 0.235, e, 0.15, -u * 0.95, 0.05); P[CH['cla' + c]] = -0.05 + 0.03 * side(c) * -roll * 10; P[CH['cla' + c] + 1] = 0.05 + 0.10 * f * going; const D = CH['dor' + c]; P[D] = side(c); P[D + 1] = 0.05; P[D + 2] = 0.42; }
    // Gloves up: they ride on the steps.
    const up = ss((t - p.raise) / 0.75) * (1 - ss((t - p.drop) / 0.9)), step = Math.sin((t - S.end) / T * TAU); let near = 0; for (const b of this.beats) near = Math.max(near, 1 - ss(Math.abs(t - b) / (t < b ? 0.16 : 0.13)));
    if (up > 0) { const kn = ss((t - p.raise - 0.25) / 0.4) * (1 - ss((t - this.beats[2] - 0.12) / 0.45)); mix(put(TMP, HOLD.chest), HOLD.apart, kn); mix(TMP, HOLD.knock, near * kn); TMP[CH.hanL + 1] += 0.010 * step - 0.030 * (1 - kn) * sw; TMP[CH.hanR + 1] += 0.010 * step + 0.030 * (1 - kn) * sw; TMP[CH.hanL + 2] -= 0.030 * sw * (1 - kn); TMP[CH.hanR + 2] += 0.030 * sw * (1 - kn); mix(P, TMP, up, ARMS); }
    if (this.hit < 3 && t >= this.beats[this.hit]) { this.hit++; const f = t1.addVectors(r.rig.anchor.fistL, r.rig.anchor.fistR).multiplyScalar(0.5); this.hear('thud', 0.45, 1.5, f); this.say('knock', f); r.a.squash.L = r.a.squash.R = 0.12; }
    // Shoulders rolled, once each: up, back and down.
    for (const c of 'LR') { const x = (t - p.roll - (c === 'L' ? 0 : 0.34)) / 0.80; if (x > 0 && x < 1) { const b = Math.sin(PI * x) ** 2; P[CH['cla' + c]] += 0.34 * b; P[CH['cla' + c] + 1] += 0.26 * Math.sin(TAU * x) * Math.sin(PI * x); P[CH.spn + 2] += side(c) * 0.05 * b; r.head.tilt = 0; P[CH.hed + 2] += side(c) * 0.10 * b; } }
    this.finale(t, stop, P);
    this.eyes(t, p);
    for (const c of 'LR') { const f = S.foot[c]; if (f.air) this.steps[c] = 1; else if (this.steps[c]) { this.steps[c] = 0; const q = t2.copy(r.rig.p['toe' + (r.g > 0 ? c : c === 'L' ? 'R' : 'L')]); this.hear('step', 0.45, 0.8, q); this.say('step', q); } }
    r.step(dt);
  }
  /** On the ring, with a look at the people. */
  eyes(t, p) {
    const r = this.r, k = r.k, H = r.rig.anchor.head, g1 = t > p.glance && t < p.glance + 1.0, g2 = t > p.glance2 && t < p.glance2 + 0.8, a = this.yaw + (g1 ? 0.85 * p.side : g2 ? -0.7 * p.side : 0); if (g1 !== this.g1 || g2 !== this.g2) r.blink(); this.g1 = g1; this.g2 = g2;
    if (this.done && this.look) r.eye.copy(this.look); else r.eye.set(H.x + Math.sin(a) * 6, 1.62 * k + (g1 || g2 ? 0.5 : 0), H.z + Math.cos(a) * 6);
  }
  /** The end of the line: a breath, both arms to the lamps, then one glove for everybody. */
  finale(t, stop, P) {
    const S = this.S, r = this.r, end = this.opt.finish || 'roar', x = t - S.settle - 0.10; if (stop > 0) { mix(P, REST_UP, stop, SPINE); }
    if (x < 0) return;
    if (end === 'guard') { mix(P, HOLD.chest, ss(x / 0.6), ARMS); }
    if (end === 'roar') { const a = ss(x / 0.50), b = ss((x - 2.3) / 0.75), y = Math.sin(this.t * 2.1); mix(P, HOLD.roar, a, NOFEET); mix(P, HOLD.win, b, NOFEET); if (x > 0.12 && !this.cry) { this.cry = true; this.say('roar', r.rig.anchor.head); }
      P[CH.hanL + 1] += 0.012 * y * a * (1 - b); P[CH.hanR + 1] += 0.012 * Math.sin(this.t * 2.1 + 0.8) * a; Object.assign(r.mood, x < 2.0 ? { open: 0.85 * a, effort: 0.75, pain: 0.10 } : { open: 0.12, effort: 0.35, pain: 0 }); r.tense.L = r.tense.R = lerp(0.32, x < 2.2 ? 0.9 : 0.5, a); }
    if (x > (end === 'roar' ? 3.1 : 0.7) && !this.done) { this.done = true; this.say('there', null); }
  }
  /** Feet and hips, just before the solver: nobody else touches them. */
  lay() {
    const { S, at, way } = this, r = this.r, { rig, g, k } = r, P = r.a.P; rig.root.x = r.a.base.x = at[0]; rig.root.z = r.a.base.z = at[1];
    P[CH.pel] = r.P[CH.pel]; P[CH.pel + 1] = r.P[CH.pel + 1]; P[CH.pel + 2] = r.P[CH.pel + 2]; P[CH.pelR + 1] = r.P[CH.pelR + 1]; P[CH.pelR + 2] = r.P[CH.pelR + 2];
    for (const c of 'LR') {
      const o = S.foot[c], s = g > 0 ? c : c === 'L' ? 'R' : 'L', q = rig.plant[s], F = CH['foo' + c], H = CH['hee' + c], x = o.x * g; // the side a southpaw leads with is the other one
      q.x = at[0] + way[0] * o.s + way[1] * x; q.z = at[1] + way[1] * o.s - way[0] * x; q.yaw = this.yaw + o.yaw * g; P[F] = P[F + 1] = P[F + 2] = 0;
      P[H] = o.pitch; P[H + 1] = (o.y - r.boot.ball - (o.pitch < 0 ? Math.sin(-o.pitch) * 0.12 : 0)) / k; r.toe[s] = o.toe;
    }
    r.a.sup.x = r.a.sup.z = 0;
  }
}
const TMP = newPose(), REST_UP = make(UP, { spn: [0.03, 0, 0], hed: [0.02, 0, 0] }), SPINE = part(['spn', 3], ['hed', 3]), NOFEET = [...ARMS, ...part(['pelR', 3], ['spn', 3], ['hed', 3])];


// ------------------------------------------------------------------------------------------------ waiting
/** Leaves gently and arrives gently. */
const glide = (x) => { x = clamp(x); return x * x * x * (10 + x * (6 * x - 15)); };
/** 0, up to 1 in `a` seconds, there until `d` minus `z`, and back to 0 at `d`. */
const hump = (t, d, a, z = a) => (t <= 0 || t >= d ? 0 : Math.min(glide(t / a), glide((d - t) / z)));
/** Slow wandering between -1 and 1, never the same; k: which one. */
const drift = (t, k) => (Math.sin(t * 0.61 + k * 2.4) + Math.sin(t * 0.97 + k * 4.1 + 1.3) * 0.7 + Math.sin(t * 1.73 + k * 1.7 + 0.4) * 0.35) / 2.05;

/** Feet that stay where they are put until they are asked to step. Places are [x to the lead side, z forwards, yaw] from the spot, on a body of 1.80 m. */
class Feet {
  constructor(role) { this.r = role; for (const c of 'LR') this[c] = { x: 0, z: 0, yaw: 0, fx: 0, fz: 0, fy: 0, tx: 0, tz: 0, ty: 0, t: 1, d: 1, h: 0, up: 0 }; this.ready = this.lay.bind(this); }
  put(S) { for (const c of 'LR') { const f = this[c]; f.x = f.tx = S[c][0]; f.z = f.tz = S[c][1]; f.yaw = f.ty = S[c][2]; f.t = 1; f.up = 0; } this.r.legs = this.ready; return this; }
  /** One foot goes to a new place in d seconds, h metres off the floor. */
  step(c, to, d = 0.30, h = 0.035) { const f = this[c]; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.tx = to[0]; f.tz = to[1]; f.ty = to[2]; f.t = 0; f.d = d; f.h = h; }
  get busy() { return this.L.t < 1 || this.R.t < 1; }
  lay(dt) {
    const { rig, g, k, a } = this.r, B = a.base, n = Math.sin(B.yaw), o = Math.cos(B.yaw), P = a.P; rig.root.x = B.x; rig.root.z = B.z;
    for (const c of 'LR') {
      const f = this[c], q = rig.plant[g > 0 ? c : c === 'L' ? 'R' : 'L'], F = CH['foo' + c], H = CH['hee' + c]; let up = 0;
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.d); const e = ss(f.t); f.x = lerp(f.fx, f.tx, e); f.z = lerp(f.fz, f.tz, e); f.yaw = lerp(f.fy, f.ty, e); up = Math.sin(PI * f.t); if (f.t === 1) this.down = c; }
      const x = f.x * k * g, z = f.z * k; q.x = B.x + x * o + z * n; q.z = B.z - x * n + z * o; q.yaw = B.yaw + f.yaw * g; P[F] = P[F + 1] = 0; P[F + 2] = clamp(P[F + 2], -0.62, 0.62); // it turns on its ball, it does not slide
      P[H] = Math.max(P[H], 0.40 * up); P[H + 1] = Math.max(0, P[H + 1]) + f.h * up;
    }
    a.sup.x = a.sup.z = 0;
  }
}
/** Arms that travel from one key pose to the next, the lead one a little before the other or after it. */
class Arms {
  constructor() { this.a = newPose(); this.b = newPose(); this.P = newPose(); this.t = 9; this.d = 1; this.lag = 0; this.arc = 0; }
  put(K) { for (const X of [this.a, this.b, this.P]) X.set(K); this.t = 9; return this; }
  go(K, d = 1.2, lag = 0.1, arc = 0.03) { this.a.set(this.P); this.b.set(K); this.t = 0; this.d = d; this.lag = lag; this.arc = arc; }
  lay(P, dt) { this.t += dt; const { a, b } = this; for (const c of 'LR') { const x = (this.t - Math.max(0, c === 'L' ? this.lag : -this.lag)) / this.d, k = glide(x), H = CH['han' + c]; for (const i of ARM[c]) this.P[i] = a[i] + (b[i] - a[i]) * k; const s = x > 0 && x < 1 ? Math.sin(PI * k) * this.arc : 0; this.P[H] += (c === 'L' ? s : -s) * 0.6; this.P[H + 2] += s; for (const i of ARM[c]) P[i] = this.P[i]; } }
}
/** Swings from one foot to the other: -1 all on the rear one, 1 all on the lead one. The hip of the leg that carries comes up, the back bends the other way. */
function lean(P, w, L, R, soft = 1) {
  const x = (L.x + R.x) / 2 + (w * 0.56 * (L.x - R.x)) / 2, z = (L.z + R.z) / 2 + (w * 0.42 * (L.z - R.z)) / 2, a = Math.abs(w); P[CH.pel] += x; P[CH.pel + 2] += z; P[CH.pel + 1] += 0.006 * a - 0.008 * soft; P[CH.pelR + 2] += 0.105 * w; P[CH.pelR + 1] -= 0.07 * w; P[CH.spn + 2] -= 0.175 * w; P[CH.spn + 1] += 0.06 * w; P[CH.hed + 2] += 0.022 * w;
  P[CH.claL] -= 0.035 * Math.max(0, w); P[CH.claR] -= 0.035 * Math.max(0, -w); P[CH[w > 0 ? 'heeR' : 'heeL']] += 0.10 * ss((a - 0.45) / 0.5); // the shoulder drops over the hip that is up, the free heel hardly weighs
}

const LOOSE = { L: [0.145, 0.105, -0.06], R: [-0.160, -0.085, -0.56] }, FIGHT = { L: [0.135, 0.205, -0.30], R: [-0.155, -0.195, -0.92] }; // feet: waiting, and ready to box
const hang = (P, a, out, e) => { for (const c of 'LR') { arm(P, c, a, out, e, 0.12); const D = CH['dor' + c]; P[D] = c === 'L' ? 1 : -1; P[D + 1] = 0.05; P[D + 2] = 0.45; P[CH['cla' + c]] = -0.06; P[CH['cla' + c] + 1] = 0.05; } return P; };
const loose = (P) => { hang(P, 0.10, 0.17, 0.44); arm(P, 'L', 0.16, 0.20, 0.58, 0.20); P[CH.dorL] = 0.9; P[CH.dorL + 1] = 0.1; P[CH.dorL + 2] = 0.62; for (const c of 'LR') { P[CH['cla' + c]] = -0.09; P[CH['cla' + c] + 1] = 0.13; } return P; }; // the arms of a man at rest are never two of the same
const WAIT = {
  low: loose(make(UP, {})),
  belt: make(UP, { claL: [-0.06, 0.16], claR: [-0.06, 0.16], hanL: [0.066, -0.315, 0.285], dirL: [-0.86, -0.30, 0.42], dorL: [0.40, 0.25, 0.90], polL: [1, -0.55, -0.35], hanR: [-0.066, -0.325, 0.275], dirR: [0.86, -0.30, 0.42], dorR: [-0.40, 0.25, 0.90], polR: [-1, -0.55, -0.35] }),
  chest: make(UP, { claL: [-0.03, 0.12], claR: [-0.03, 0.12], hanL: [0.105, -0.075, 0.325], dirL: [-0.50, 0.70, 0.45], dorL: [0.70, 0.05, 0.70], polL: [0.70, -1, 0], hanR: [-0.115, -0.090, 0.305], dirR: [0.48, 0.72, 0.45], dorR: [-0.70, 0.05, 0.70], polR: [-0.70, -1, 0] }),
  half: make(UP, { claL: [-0.02, 0.14], claR: [-0.04, 0.10], hanL: [0.135, -0.130, 0.375], dirL: [-0.42, 0.42, 0.80], dorL: [0.80, 0.20, 0.50], polL: [0.65, -1, -0.1], hanR: [-0.110, -0.010, 0.290], dirR: [0.36, 0.84, 0.40], dorR: [-0.85, 0.05, 0.50], polR: [-0.55, -1, 0] }),
  guard: make(POSE.ready, { heeR: [0.30, 0], heeL: [0.02, 0], pel: [0, -0.060, 0] }),
};
const COMBOS = [[['straight', 'L']], [['straight', 'L'], ['straight', 'R']], [['straight', 'L'], ['straight', 'L'], ['straight', 'R']], [['straight', 'L'], ['straight', 'R'], ['hook', 'L']], [['hook', 'L']], [['straight', 'R'], ['hook', 'L']], [['upper', 'R'], ['hook', 'L']]];

/** The hero of the menu, for minutes on end. The weight goes from one foot to the other, the chest breathes, the eyes go to the camera, to the ring,
 *  to nothing; and now and then he does one of the things boxers do while they wait, never the same one twice in a minute.
 *  ring: { x, y, z } what he turns to. cue(name) asks for one of the gestures now: see DECK. */
export class Idle extends Act {
  begin() {
    const r = this.r, { x, z, yaw } = this.spot; r.held = true; this.feet ||= new Feet(r); this.arms ||= new Arms(); this.legs = 0; // 0 loose, 1 in his fighting stance
    r.take(x, z, yaw, WAIT.chest); this.feet.put(LOOSE); this.arms.put(WAIT.chest); this.pose = 'chest'; this.w = this.w0 = 0.5; this.w1 = 0.5; this.wt = 9; this.wd = 1; this.wn = 1.5 + this.rnd() * 2; this.pn = 3.5 + this.rnd() * 3;
    this.deck = []; this.past = []; this.g = null; this.gn = 1.2 + this.rnd() * 1.4; this.see = 'camera'; this.sn = 2.2; this.aim = V(); this.sigh = 0; Object.assign(r.air, { rate: 1.55, deep: 0.30 }); Object.assign(r.mood, { effort: 0.34, open: 0, lid: 0.10, pain: 0 }); r.tense.L = r.tense.R = 0.28; this.spot0 = null;
  }
  /** Asks for a gesture: it starts as soon as the one of now is over. */
  cue(name) { if (DECK[name]) this.next = name; }
  draw() { // the next card: never one of the last seven
    if (!this.deck.length) { this.deck = Object.keys(DECK).filter((k) => !DECK[k].rare || this.rnd() < 0.5); for (let i = this.deck.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)), q = this.deck[i]; this.deck[i] = this.deck[j]; this.deck[j] = q; } }
    let i = this.deck.findIndex((k) => !this.past.includes(k)); if (i < 0) i = 0; const k = this.deck.splice(i, 1)[0]; return k;
  }
  to(pose, d = 1.3) { if (pose === this.pose && this.arms.t > this.arms.d) return; this.pose = pose; this.arms.go(WAIT[pose], d, (this.rnd() - 0.5) * 0.30, 0.02 + this.rnd() * 0.03); }
  shift(w, d = 1.1) { this.w0 = this.w; this.w1 = w; this.wt = 0; this.wd = d; }
  play(dt) {
    const { r, rnd } = this, P = put(r.P, UP), t = this.t, m = r.mood, F = this.feet;
    // Weight: from one foot to the other every few seconds, seldom the same way.
    this.wt += dt; if (!this.g && (this.wn -= dt) < 0) { this.wn = 2.8 + rnd() * 4.5; const side = this.w1 > 0 ? -1 : 1; this.shift(side * (0.35 + 0.60 * rnd()) * (rnd() < 0.15 ? -0.4 : 1), 0.9 + rnd() * 0.7); }
    this.w = lerp(this.w0, this.w1, glide(this.wt / this.wd));
    if (!this.g && (this.pn -= dt) < 0) { this.pn = 6 + rnd() * 7; const L = ['chest', 'belt', 'low', 'half', 'chest'].filter((k) => k !== this.pose); this.to(L[Math.floor(rnd() * L.length)], 1.1 + rnd() * 0.7); }
    // The next thing to do.
    if (!this.g) { if (this.next || (this.gn -= dt) < 0) { const k = this.next || this.draw(); this.next = null; this.past.push(k); if (this.past.length > 7) this.past.shift(); this.g = { k, t: 0, s: rnd() < 0.5 ? 1 : -1, a: rnd(), b: rnd(), i: 0, n: 0, ...DECK[k].set(this) }; this.say('gesture', k); } }
    m.effort = 0.30 + 0.12 * drift(t * 0.5, 7); m.open = 0.02 + 0.05 * (1 - r.air.up); m.lid = 0.09 + 0.05 * drift(t * 0.4, 5); m.pain = 0; r.head.w = 1; r.head.tilt = 0.035 * drift(t * 0.5, 9); r.air.rate = 1.5; r.air.deep = 0.30;
    this.arms.lay(P, dt); lean(P, this.w * (1 - this.legs), F.L, F.R);
    { const k = 1 - this.legs * 0.6; P[CH.spn] += 0.014 * drift(t, 1) * k; P[CH.spn + 1] += 0.040 * drift(t * 0.8, 2) * k; P[CH.spn + 2] += 0.014 * drift(t, 3) * k; P[CH.pelR + 1] += -0.16 + 0.025 * drift(t * 0.7, 4); P[CH.spn + 1] += 0.13; for (const c of 'LR') { const H = CH['han' + c], q = c === 'L' ? 11 : 12; P[H] += 0.006 * drift(t * 1.3, q); P[H + 1] += 0.008 * drift(t * 1.1, q + 3); P[H + 2] += 0.006 * drift(t * 1.2, q + 6); } }
    this.eyes(dt);
    if (this.g) { const g = this.g; g.t += dt; if (DECK[g.k].go(this, g, P, dt, r) || g.t > 14) { this.g = null; this.gn = 1.1 + rnd() * 2.6; this.wn = Math.min(this.wn, 0.6 + rnd()); r.b.act = null; } }
    r.goes(dt); r.step(dt, this.spot0);
    if (F.down) { this.hear('step', 0.3, 0.9, r.rig.p.toeL); F.down = null; }
  }
  /** What he looks at when nobody tells him. */
  eyes(dt) {
    const { r, rnd } = this, H = r.rig.anchor.head, y = r.a.base.yaw, at = (a, up, d = 5) => this.aim.set(H.x + Math.sin(y + a) * d, H.y + up, H.z + Math.cos(y + a) * d);
    if ((this.sn -= dt) < 0 && !this.g) { const q = rnd(), was = this.see; this.see = q < 0.46 ? 'camera' : q < 0.62 ? 'ring' : q < 0.74 ? 'left' : q < 0.86 ? 'right' : 'floor'; if (this.see === was) this.see = 'camera'; this.sn = this.see === 'camera' ? 2.6 + rnd() * 3.4 : 1.0 + rnd() * 1.6; this.sv = rnd(); if (rnd() < 0.7) r.blink(); }
    const s = this.see, v = this.sv || 0; if (s === 'camera' && this.look) this.aim.copy(this.look); else if (s === 'ring' && this.opt.ring) this.aim.set(this.opt.ring.x, this.opt.ring.y ?? 1.4, this.opt.ring.z); else if (s === 'left') at(0.55 + v * 0.5, 0.1); else if (s === 'right') at(-0.55 - v * 0.5, 0.05); else if (s === 'floor') at(0.3 * (v - 0.5), -1.5, 1.6); else at(0, 0);
    r.eye.copy(this.aim);
  }
}

/** The things a boxer does while he waits. set: what it needs to know; go(act, g, P, dt, r): one picture of it, true when it is over. g.t is its time, g.s a side, g.a and g.b dice. */
const DECK = {
  knock: { set: (o) => ({ n: o.rnd() < 0.5 ? 2 : 3, gap: 0.27 + o.rnd() * 0.10 }), go: (o, g, P, dt, r) => {
    const d = 0.55 + g.n * g.gap + 0.55, w = hump(g.t, d, 0.42, 0.55); let near = 0; for (let i = 0; i < g.n; i++) { const b = 0.55 + i * g.gap; near = Math.max(near, 1 - ss(Math.abs(g.t - b) / (g.t < b ? 0.15 : 0.12))); if (g.i === i && g.t >= b) { g.i++; const p = t1.addVectors(r.rig.anchor.fistL, r.rig.anchor.fistR).multiplyScalar(0.5); o.hear('thud', 0.5, 1.5, p); o.say('knock', p); r.a.squash.L = r.a.squash.R = 0.13; r.a.sp.spn.kick(-0.5, 0, 0); } }
    mix(put(TMP, HOLD.apart), HOLD.knock, near); mix(P, TMP, w, ARMS); P[CH.spn] += 0.05 * w + 0.03 * near; r.mood.effort = 0.45; if (g.a < 0.6 && o.look) r.eye.copy(o.look); return g.t > d; } },
  shoulders: { set: (o) => ({ n: 1 + Math.round(o.rnd()), lag: o.rnd() < 0.5 ? 0 : 0.42 }), go: (o, g, P) => { // one after the other, or both together: up, back, down
    const one = 0.95, d = g.n * one + g.lag + 0.2; for (const c of 'LR') { const x = g.t - (c === (g.s > 0 ? 'L' : 'R') ? 0 : g.lag); if (x < 0 || x > g.n * one) continue; const e = Math.min(1, x / 0.3, (g.n * one - x) / 0.3), a = (x / one) * TAU, C = CH['cla' + c]; P[C] += (0.21 - 0.21 * Math.cos(a)) * e; P[C + 1] += 0.24 * Math.sin(a) * e; P[CH['han' + c] + 1] += 0.028 * (1 - Math.cos(a)) * e; if (g.lag) { P[CH.spn + 2] += (c === 'L' ? 1 : -1) * 0.045 * (1 - Math.cos(a)) * 0.5 * e; P[CH.hed + 2] += (c === 'L' ? 1 : -1) * 0.09 * (1 - Math.cos(a)) * 0.5 * e; } } P[CH.hed] -= 0.05 * hump(g.t, d, 0.4); return g.t > d; } },
  neck: { set: () => ({}), go: (o, g, P, dt, r) => { // ear to shoulder, chin to chest, to the other side
    const d = 2.9 + g.a * 0.5, w = hump(g.t, d, 0.5, 0.6), a = g.s * lerp(1, -1, glide((g.t - 0.75) / (d - 1.55))); r.head.w = 1 - w; P[CH.hed + 2] += 0.44 * a * w; P[CH.hed] += (0.16 + 0.24 * (1 - a * a)) * w; P[CH.hed + 1] += 0.12 * a * w; P[CH.spn + 2] -= 0.05 * a * w; P[CH['cla' + (a > 0 ? 'L' : 'R')]] -= 0.05 * w; r.mood.lid = 0.09 + 0.60 * w; r.mood.effort = 0.22; return g.t > d; } },
  box: { set: (o) => ({ q: COMBOS[Math.floor(o.rnd() * COMBOS.length)], q2: COMBOS[Math.floor(o.rnd() * COMBOS.length)], two: o.rnd() < 0.45, wait: 1.0 + o.rnd() * 0.9 }), go: (o, g, P, dt, r) => { // into his stance, on his toes, a few quick ones, and back to the wait
    const F = o.feet; if (!g.n) { g.n = 1; o.shift(0.1, 0.35); } if (g.n === 1 && g.t > 0.12) { g.n = 2; F.step('R', FIGHT.R, 0.26); } if (g.n === 2 && g.t > 0.34) { g.n = 3; F.step('L', FIGHT.L, 0.22); }
    g.w = ss((g.t - 0.08) / 0.5) * (1 - ss((g.t - (g.out ?? 99)) / 0.55)); o.legs = g.w; const beat = g.t * 1.9 * TAU, up = 0.5 - 0.5 * Math.cos(beat), z = (F.L.z + F.R.z) / 2;
    mix(put(TMP, WAIT.guard), P, 0, null); TMP[CH.pel] = 0; TMP[CH.pel + 2] = z; TMP[CH.pel + 1] += 0.030 * (up - 0.7); TMP[CH.heeR] += 0.20 * up; TMP[CH.heeL] += 0.12 * Math.max(0, up - 0.3); TMP[CH.spn + 2] += 0.05 * Math.sin(beat / 2); TMP[CH.pel] += 0.018 * Math.sin(beat / 2 + 0.4); TMP[CH.hanL + 1] += 0.012 * Math.sin(beat - 0.9); TMP[CH.hanR + 1] += 0.010 * Math.sin(beat - 1.3); mix(P, TMP, g.w);
    r.mood.effort = 0.30 + 0.35 * g.w; r.air.rate = 2.6; r.tense.L = r.tense.R = 0.28 + 0.2 * g.w; if (o.look && g.t < 1.4) r.eye.copy(o.look); else if (g.w > 0.3) r.front(1.55, 4, r.eye);
    o.spot0 = null; const list = g.i2 ? g.q2 : g.q; if (g.w > 0.98 && !r.b.act) { if (g.t > g.wait && g.i < list.length) { const [type, c] = list[g.i++]; r.punch(type, c, 0.82); r.blow = type; o.hear('whoosh', 0.32, 1.25, r.rig.anchor.head); } else if (g.i >= list.length && !g.i2 && g.two) { g.i2 = 1; g.i = 0; g.wait = g.t + 0.7 + g.a * 0.6; } else if (g.i >= list.length && !g.out) g.out = g.t + 0.45 + g.b * 0.7; }
    if (r.b.act) o.spot0 = r.thinAir(r.blow, (F.L.z + F.R.z) / 2); if (g.out && g.t > g.out + 0.20 && g.n === 3) { g.n = 4; F.step('L', LOOSE.L, 0.26); } if (g.n === 4 && g.t > g.out + 0.46) { g.n = 5; F.step('R', LOOSE.R, 0.28); o.shift(0.6 * g.s, 0.8); o.to(g.a < 0.5 ? 'half' : 'low', 0.5); } if (g.out && g.t > g.out + 0.85) { o.legs = 0; r.tense.L = r.tense.R = 0.28; return true; } return false; } },
  wipe: { set: () => ({}), go: (o, g, P, dt, r) => { // the thumb of the glove under the nose
    const d = 1.45, w = hump(g.t, d, 0.38, 0.45), x = ss((g.t - 0.42) / 0.42), c = g.s > 0 ? 'R' : 'L', i = g.s > 0 ? -1 : 1; if (w > 0) { put(TMP, P); const H = CH['han' + c], D = CH['dir' + c], O = CH['dor' + c]; TMP[H] = i * lerp(0.005, 0.10, x); TMP[H + 1] = lerp(0.150, 0.165, Math.sin(PI * x)); TMP[H + 2] = lerp(0.235, 0.225, x) + 0.02 * P[CH.spn]; TMP[D] = i * -0.62; TMP[D + 1] = 0.78; TMP[D + 2] = 0.05; TMP[O] = i * -0.35; TMP[O + 1] = -0.30; TMP[O + 2] = 0.88; TMP[CH['cla' + c]] = 0.10; TMP[CH['cla' + c] + 1] = 0.20; mix(P, TMP, w, ARM[c]); } P[CH.hed] += 0.10 * w; P[CH.hed + 1] += i * 0.14 * (0.5 - x) * w; r.mood.lid = 0.09 + 0.35 * w; return g.t > d; } },
  hops: { set: (o) => ({ d: 1.9 + o.rnd() * 0.9, f: 2.3 + o.rnd() * 0.3 }), go: (o, g, P, dt, r) => { // loosens his legs: small hops from foot to foot, the arms shaken out
    const w = hump(g.t, g.d, 0.35, 0.45), a = g.t * g.f * PI, s = Math.sin(a), up = Math.abs(s); if (!g.n) { g.n = 1; o.to('low', 0.5); } o.legs = 0.8 * w; P[CH.pel + 1] += (0.026 * up - 0.022) * w; P[CH.pel] += 0.03 * Math.cos(a) * w; for (const c of 'LR') { const m = c === 'L' ? s : -s; P[CH['hee' + c]] += (0.25 + 0.25 * Math.max(0, m)) * w; P[CH['hee' + c] + 1] += 0.045 * Math.max(0, m) * w; P[CH['han' + c] + 1] += 0.018 * Math.sin(a * 2 + 1) * w; P[CH['han' + c] + 2] += 0.025 * Math.sin(a * 2 + (c === 'L' ? 0 : 1.6)) * w; P[CH['cla' + c]] += 0.04 * Math.sin(a * 2 - 0.6) * w; } P[CH.spn + 2] += 0.03 * Math.cos(a) * w; P[CH.hed + 2] += 0.05 * Math.sin(a * 0.5) * w; r.air.rate = 2.2; if (g.t > g.d) { o.legs = 0; return true; } return false; } },
  shake: { set: (o) => ({ d: 1.7 + o.rnd() * 0.6 }), go: (o, g, P) => { // the arms hang and are shaken loose, the shoulders with them
    const w = hump(g.t, g.d, 0.55, 0.4); if (!g.n) { g.n = 1; o.to('low', 0.55); } for (const c of 'LR') { const q = c === 'L' ? 0 : 1.9, H = CH['han' + c], x = g.t * 21 + q; P[H] += 0.014 * Math.sin(x) * w; P[H + 2] += 0.022 * Math.sin(x * 0.93 + 1) * w; P[H + 1] += 0.010 * Math.sin(x * 1.1) * w; P[CH['dir' + c]] += 0.16 * Math.sin(x + 0.6) * w; P[CH['cla' + c]] += 0.025 * Math.sin(x * 0.5) * w - 0.03 * w; } P[CH.hed] += 0.10 * w; return g.t > g.d; } },
  ring: { set: (o) => ({ d: 2.6 + o.rnd() * 1.2 }), go: (o, g, P, dt, r) => { // over his shoulder, to where he is going to fight
    const w = hump(g.t, g.d, 0.65, 0.65), H = r.rig.anchor.head, y = r.a.base.yaw, R = o.opt.ring, a = R ? clamp(turn(Math.atan2(R.x - H.x, R.z - H.z) - y), -1.75, 1.75) : g.s * 1.5; if (g.t < g.d - 0.55) r.eye.set(H.x + Math.sin(y + a) * 6, R ? R.y ?? 1.4 : 1.4, H.z + Math.cos(y + a) * 6); P[CH.spn + 1] += a * r.g * 0.24 * w; P[CH.pelR + 1] += a * r.g * 0.10 * w; if (!g.n) { g.n = 1; r.blink(); o.shift(a * r.g > 0 ? -0.6 : 0.6, 0.9); } return g.t > g.d; } },
  stare: { set: (o) => ({ d: 3.0 + o.rnd() * 1.6 }), go: (o, g, P, dt, r) => { // chin down, eyes up, nothing else moves
    const w = hump(g.t, g.d, 0.9, 0.8); P[CH.hed] += 0.15 * w; P[CH.spn] += 0.05 * w; P[CH.claL] += 0.03 * w; P[CH.claR] += 0.03 * w; r.mood.effort = 0.34 + 0.50 * w; r.mood.lid = 0.09 + 0.10 * w; r.mood.open = 0; r.wink = Math.max(r.wink, 0.5); if (o.look) r.eye.copy(o.look); return g.t > g.d; } },
  sigh: { set: () => ({ d: 3.1 }), go: (o, g, P, dt, r) => { // one deep breath through the nose, and out through the mouth
    if (!g.n) { g.n = 1; r.air.ph = 0; } r.air.rate = TAU / 3.3; r.air.deep = 1.15 * hump(g.t, g.d, 0.3, 0.5); const out = ss((g.t - 1.45) / 0.3) * (1 - ss((g.t - 2.5) / 0.5)); r.mood.open = 0.20 * out; r.mood.effort = 0.15; P[CH.hed] -= 0.10 * r.air.up * hump(g.t, g.d, 0.4); r.mood.lid = 0.10 + 0.25 * r.air.up * hump(g.t, g.d, 0.4); return g.t > g.d; } },
  point: { rare: true, set: () => ({ d: 2.5 }), go: (o, g, P, dt, r) => { // the lead glove, straight at whoever is looking
    const w = hump(g.t, g.d, 0.55, 0.65), L = o.look, H = r.rig.mid; if (!L || !H) return true; const y = r.a.base.yaw, dx = L.x - H.x, dz = L.z - H.z, a = clamp(turn(Math.atan2(dx, dz) - y) * r.g, -0.8, 1.0), p = clamp(Math.atan2(L.y - H.y, Math.hypot(dx, dz)), -0.4, 0.3), l = 0.60 / r.k * r.rig.reach / 0.536, n = Math.sin(a), c = Math.cos(a); put(TMP, P); TMP[CH.hanL] = 0.10 + n * l; TMP[CH.hanL + 1] = Math.sin(p) * l - 0.02; TMP[CH.hanL + 2] = c * l; TMP[CH.dirL] = n; TMP[CH.dirL + 1] = Math.sin(p) + 0.05; TMP[CH.dirL + 2] = c; TMP[CH.dorL] = 0.25; TMP[CH.dorL + 1] = 1; TMP[CH.dorL + 2] = 0; TMP[CH.claL] = 0.10; TMP[CH.claL + 1] = 0.30; mix(P, TMP, w, ARM.L); P[CH.spn + 1] -= 0.22 * w; P[CH.spn + 2] += 0.03 * w; P[CH.hed] += 0.07 * w; r.eye.copy(L); r.mood.effort = 0.34 + 0.35 * w; return g.t > g.d; } },
  laces: { set: (o) => ({ d: 2.7 + o.rnd() * 0.6 }), go: (o, g, P, dt, r) => { // looks at one of his gloves, turns it over, and gives it a pat with the other
    const w = hump(g.t, g.d, 0.55, 0.6), c = g.s > 0 ? 'L' : 'R', i = g.s > 0 ? 1 : -1, x = Math.sin((g.t - 0.5) * 3.2) * 0.55, O = c === 'L' ? 'R' : 'L', tap = 1 - ss(Math.abs(g.t - g.d * 0.62) / 0.16); put(TMP, P); const H = CH['han' + c], D = CH['dir' + c], N = CH['dor' + c]; TMP[H] = i * 0.075; TMP[H + 1] = -0.055; TMP[H + 2] = 0.355; TMP[D] = i * -0.45; TMP[D + 1] = 0.80; TMP[D + 2] = 0.35; TMP[N] = i * (0.55 + x); TMP[N + 1] = 0.1; TMP[N + 2] = 0.80 - Math.abs(x) * 0.5; TMP[CH['cla' + c]] = 0.02; TMP[CH['cla' + c] + 1] = 0.16; const h = CH['han' + O], q = CH['dir' + O], z = CH['dor' + O]; TMP[h] = -i * lerp(0.155, 0.055, tap); TMP[h + 1] = lerp(-0.15, -0.075, tap); TMP[h + 2] = 0.335; TMP[q] = i * 0.86; TMP[q + 1] = 0.30; TMP[q + 2] = 0.40; TMP[z] = -i * 0.35; TMP[z + 1] = 0.45; TMP[z + 2] = 0.8; mix(P, TMP, w, ARMS); if (!g.n && g.t > g.d * 0.62) { g.n = 1; o.hear('thud', 0.35, 1.7, r.rig.anchor['fist' + c]); } if (g.t < g.d - 0.5) r.eye.copy(r.rig.anchor['fist' + (r.g > 0 ? c : O)]); r.mood.lid = 0.12; return g.t > g.d; } },
};



// ------------------------------------------------------------------------------------------------ boxing alone, and at the bag
/** Combinations. Punches are [type, hand]; words are what the rest of the body does: slip and roll (sign: 1 his right), step round, pivot, back, cover. */
const J = ['straight', 'L'], C = ['straight', 'R'], LH = ['hook', 'L'], RH = ['hook', 'R'], LU = ['upper', 'L'], RU = ['upper', 'R'], LB = ['body', 'L'], RB = ['body', 'R'];
const AIRY = [ // what he does with nobody in front
  [J], [J, J], [J, C], [J, J, C], [J, C, LH], [J, C, LH, C], [J, ['slip', 1], C, LH], [J, C, ['slip', -1], LH, C], [LB, C], [J, RU, LH], [LB, LH, C], [J, C, LU, C], [['slip', 1], RB, LH], [J, ['feint', 'R'], LH], [['slip', -1], LH, C, LH], [J, C, ['roll', 1], C, LH], [LH, C], [J, RB, LH],
];
const HEAVY = [ // what he does to the bag
  [J], [J, J], [J, C], [J, J, C], [J, C, LH], [C, LH, C], [LB, RB, LH], [J, C, LH, RB], [LH, LH], [J, RB, LH, C], [LB, LH], [C, LH, RB, LH], [J, LU, C], [RB, LH, C, LH, RB], [J, C, ['slip', 1], RB, LH], [LH, RH, LH, RH], [J, C, ['roll', 1], RH, LH], [RU, LH, C],
];

/** Footwork and fists round something: he faces it at a distance, circles it, goes in with a combination and comes out again. */
class Boxing extends Act {
  enter(book, want, yaw) {
    const r = this.r; r.held = false; this.book = book; this.c = V(); this.v = { x: 0, z: 0, yaw: 0 }; this.want = want; this.go = this.om = 0; this.q = []; this.old = []; this.haste = 1; this.move = null; this.cover = this.rest = 0; this.busy = false; this.arc = this.opt.arc ?? 0.9; this.reach = null;
  }
  /** The way from him to what he faces, and how far it is; `side`: how far round it he has gone from where he began. */
  get way() { const B = this.r.a.base; return Math.atan2(this.c.x - B.x, this.c.z - B.z); }
  get dist() { const B = this.r.a.base; return Math.hypot(this.c.x - B.x, this.c.z - B.z); }
  get side() { return turn(this.way - (this.spot.yaw || 0)); }
  /** A combination he has not done for a while. */
  pick() { let i = 0; for (let n = 0; n < 12; n++) { i = Math.floor(this.rnd() * this.book.length); if (!this.old.includes(i)) break; } this.old.push(i); if (this.old.length > Math.min(9, this.book.length - 3)) this.old.shift(); for (const x of this.book[i]) this.q.push(x); return this.book[i]; }
  /** Head, trunk and feet of a dodge: the paths of the fights. */
  dodge(k, dir, quick = 1) { const b = this.r.b; this.move = b.act = { k, dir, t: 0, end: DODGE[k].path[DODGE[k].path.length - 1][0] / quick, quick, from: b.off ? b.off.slice() : [0, 0, 0] }; this.moved = 0; }
  /** Feet: he glides to the distance he wants and round what he faces, and turns to it; or he is on his way to where a punch has to land. */
  feet(dt) {
    const B = this.r.a.base, v = this.v, k = this.r.k, P = this.reach; this.om += (this.go - this.om) * (1 - Math.exp(-dt * 5));
    if (P) { P.t += dt; const u = Math.min(1, P.t / P.T), a = u * u, b = a * u, h0 = 2 * b - 3 * a + 1, h1 = b - 2 * a + u, h2 = 1 - h0, h3 = b - a, x = h0 * P.x0 + h1 * P.T * P.vx + h2 * P.x + h3 * P.T * P.ex, z = h0 * P.z0 + h1 * P.T * P.vz + h2 * P.z + h3 * P.T * P.ez, y = P.y0 + P.dy * ss(u), A = this.r.a, w = a * 0.9; const X = x - (A.sup.x + A.push.x) * w, Z = z - (A.sup.z + A.push.z) * w; v.x = (x - B.x) / dt; v.z = (z - B.z) / dt; v.yaw = (y - B.yaw) / dt; B.x = X; B.z = Z; B.yaw = y; if (u >= 1) { this.reach = null; v.x = P.ex; v.z = P.ez; v.yaw = 0; } return; }
    const w = this.way, d = this.dist, n = Math.sin(w), c = Math.cos(w), near = clamp((d - this.want) * 6.5, -1.25, 1.25) * k, e = 1 - Math.exp(-dt * 11); v.x += (near * n - this.om * d * c - v.x) * e; v.z += (near * c + this.om * d * n - v.z) * e; B.x += v.x * dt; B.z += v.z * dt;
    const m = this.move; if (m) { const o = DODGE[m.k].go; if (o) { const s = ground(m.k, m.t * m.quick), q = s - this.moved; this.moved = s; if (o.lat) { const l = q * m.dir * o.lat * k * 0.8; B.x -= l * c; B.z += l * n; } if (o.fwd) { const l = q * o.fwd * k * 0.75; B.x += l * n; B.z += l * c; this.want -= l; } if (o.turn) { const l = Math.min(o.turn, 0.52 * k / d), y = w + q * m.dir * l; B.x = this.c.x - Math.sin(y) * d; B.z = this.c.z - Math.cos(y) * d; B.yaw += q * m.dir * l; } } }
    const far = turn(this.way - B.yaw); for (let i = Math.max(1, Math.ceil(dt / 0.017)), h = dt / i; i > 0; i--) { v.yaw += (far * 90 - v.yaw * 19) * h; B.yaw += v.yaw * h; }
  }
  /** The orders of the combination, one after the other. Returns the punch that lands in this picture. */
  orders(dt) {
    const r = this.r, b = r.b, a = b.act; let hit = null; dt *= this.haste;
    if (this.cover > 0) { this.cover -= dt; b.guardOn = this.cover > 0; }
    if (a && a.k === 'punch') { if (r.goes(dt)) hit = a.feint ? null : a; } else if (a) { a.t += dt; b.off = headPath(a.k, a.dir, a.t * a.quick, a.from, [0, 0, 0], 1); if (a.t >= a.end) { b.act = this.move = null; b.off = null; } }
    const now = b.act, free = !now || (now.k === 'punch' ? now.t > now.hit + (now.end - now.hit) * this.link : now.t * now.quick > DODGE[now.k].free * 0.92);
    if (this.q.length && free && this.cover <= 0 && this.may(this.q[0], dt)) {
      const [k, d, x] = this.q.shift(); if (PUNCH[k]) { this.move = null; b.off = null; r.punch(k, d, this.back || 0.95); this.thrown(k, d); } else if (k === 'slip') this.dodge('slip', d, 1.15); else if (k === 'roll') { this.dodge('slip', d, 1.05); this.q.unshift(['slip', -d]); } else if (k === 'feint') { r.punch('straight', d); b.act.feint = true; b.act.end = b.act.hit * 1.05; } else if (k === 'cover') this.cover = d; else if (DODGE[k]) this.dodge(k, d, x || 1);
    }
    this.busy = !!(this.q.length || b.act || this.cover > 0); return hit;
  }
  may() { return true; }
  thrown() {}
  /** Sweat on the skin while he works; it goes away with the act. */
  shine(v) { const u = this.r.f.skinMat && this.r.f.skinMat.userData.u.uSweat; if (u) { this.wet ??= u.value; u.value = v; } }
  close() { const u = this.r.f.skinMat && this.r.f.skinMat.userData.u.uSweat; if (u && this.wet !== undefined) u.value = this.wet; this.wet = undefined; }
  /** The sound of a boot that comes down, and of the breath that goes with a punch. */
  sounds(dt, a) { const r = this.r; if (r.a.stepped) { r.a.stepped = null; if (Math.hypot(r.a.vel.x, r.a.vel.z) > 0.25) this.hear('step', 0.11); } if (a && a.k === 'punch' && !a.feint && a.t < dt * 1.5) { if (this.airy) this.hear('whoosh', 0.28, 1.2, r.rig.anchor.head); if (this.rnd() < 0.65) this.hear('gasp', 0.13, 1.9, r.rig.anchor.head); } }
}

/** Alone with an opponent only he can see: he goes in and out, round to both sides, changes pace, slips what is not there, and breathes. */
export class Shadow extends Boxing {
  begin() {
    const r = this.r, { x, z, yaw = 0 } = this.spot, k = r.k; this.enter(AIRY, 1.30 * k); this.airy = true; this.c.set(x + Math.sin(yaw) * this.want, 0, z + Math.cos(yaw) * this.want); r.take(x, z, yaw); r.b.off = null; this.link = 0.42; this.mode = 'move'; this.wait = 0.45; this.idle = 9; this.go = 0.35; this.rests = 3 + Math.floor(this.rnd() * 3); this.roll = 9;
    Object.assign(r.air, { rate: 2.7, deep: 0.55 }); Object.assign(r.mood, { effort: 0.42, open: 0.05, lid: 0.10, pain: 0 }); r.over = (P) => this.loosen(P); this.shine(0.45);
  }
  play(dt) {
    const { r, rnd } = this, k = r.k, b = r.b, B = r.a.base, S = this.spot, side = this.side; this.wait -= dt;
    // He never leaves his piece of floor, and shows his face more than his back.
    this.c.x += (S.x - B.x) * dt * 0.60; this.c.z += (S.z - B.z) * dt * 0.60; if (this.mode === 'move' && Math.abs(side) > this.arc && side * this.go > 0) this.go *= -1;
    if (!this.busy && this.wait < 0) {
      if (this.mode === 'move') { // in with a combination, quick or thoughtful
        this.mode = 'work'; const n = this.pick().length; this.haste = rnd() < 0.3 ? 0.90 : 1.0 + 0.16 * rnd(); this.link = rnd() < 0.25 ? 0.75 : 0.30 + 0.2 * rnd(); this.want = (n > 1 ? 1.12 : 1.18) * k; this.go = (rnd() - 0.5) * 0.3;
        const e = rnd(); if (e < 0.20) this.q.push(['back', 0]); else if (e < 0.42) this.q.push(['pivot', side > 0 ? -1 : 1]); else if (e < 0.58) this.q.push(['side', side > 0 ? -1 : 1]); else if (e < 0.72) this.q.push(['cover', 0.30 + rnd() * 0.3], ['slip', rnd() < 0.5 ? 1 : -1]); else if (e < 0.84) this.q.push(['roll', rnd() < 0.5 ? 1 : -1]);
      } else { // out, and round: on his toes, now and then a rest of two breaths
        this.mode = 'move'; this.want = (1.30 + 0.14 * rnd()) * k; const dir = Math.abs(side) > this.arc * 0.5 ? -Math.sign(side) : rnd() < 0.5 ? 1 : -1; this.go = dir * (0.25 + 0.45 * rnd()); this.wait = 0.40 + rnd() * rnd() * 1.5; this.idle = 0.25 + rnd() * 0.35;
        if (--this.rests < 0) { this.rests = 4 + Math.floor(rnd() * 4); this.rest = 2.0 + rnd() * 1.2; this.wait = this.rest + 0.2; this.go = dir * 0.16; this.roll = 0; }
      }
    }
    if (this.mode === 'move' && !this.busy && this.rest <= 0 && (this.idle -= dt) < 0) { this.idle = 0.6 + rnd() * 0.8; const e = rnd(); this.q.push(e < 0.30 ? ['slip', rnd() < 0.5 ? 1 : -1] : e < 0.50 ? ['feint', rnd() < 0.6 ? 'L' : 'R'] : e < 0.66 ? ['roll', rnd() < 0.5 ? 1 : -1] : e < 0.86 ? J : ['sway', 0]); } // never just standing there: a slip, a feint, a jab to measure
    if (this.rest > 0) this.rest -= dt; b.open = this.rest > 0.3 ? 1 : 0; r.mood.open = this.rest > 0 ? 0.12 : 0.03 + 0.06 * (1 - r.air.up); r.mood.effort = this.busy ? 0.55 : 0.36; r.air.rate = this.busy ? 3.2 : 2.6;
    this.feet(dt); const hit = this.orders(dt), a = b.act; r.eye.set(this.c.x, r.rig.anchor.head.y - 0.02, this.c.z); if (this.rest > 0.4 && this.look) r.eye.copy(this.look);
    const f = r.thinAir((a && a.type) || 'straight'); f.rig.anchor.head.copy(r.eye); f.rig.anchor.body.copy(r.eye).setY(1.14 * k); if (hit) this.say('punch', hit); r.step(dt, f); this.sounds(dt, a);
  }
  /** While he rests the shoulders are rolled, once. */
  loosen(P) { this.roll += 1 / 60; for (const c of 'LR') { const x = (this.roll - 0.5 - (c === 'L' ? 0 : 0.3)) / 0.95; if (x > 0 && x < 1) { P[CH['cla' + c]] += 0.32 * Math.sin(PI * x) ** 2; P[CH['cla' + c] + 1] += 0.22 * Math.sin(TAU * x) * Math.sin(PI * x); } } }
}

const DOWN = V(0, -1, 0), BAG = { top: 3.4, deep: 2.12, r: 0.194 }, GLOVE = { r: 0.0735, back: 0.018 }; // the leather; and a glove seen as a ball, its middle a little behind the knuckles
/** The heavy bag: a weight on a chain that swings both ways and turns. A blow gives it speed, and spin when it does not go through the middle. */
class Swing {
  constructor() { this.dir = V(0, -1, 0); this.still(); }
  still() { this.x = this.z = this.vx = this.vz = this.tw = this.tv = this.jx = this.jz = this.jvx = this.jvz = this.drag = 0; return this; }
  step(dt) { for (let n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n; n > 0; n--) { const w = 4.63, d = Math.exp(-(0.42 + this.drag) * h); this.vx = (this.vx - this.x * w * h) * d; this.vz = (this.vz - this.z * w * h) * d; this.x += this.vx * h; this.z += this.vz * h; this.tv = (this.tv - this.tw * 3.2 * h) * Math.exp(-(0.75 + this.drag) * h); this.tw += this.tv * h; const e = Math.exp(-6 * h); this.jvx = (this.jvx - this.jx * 210 * h) * e; this.jvz = (this.jvz - this.jz * 210 * h) * e; this.jx += this.jvx * h; this.jz += this.jvz * h; } }
  /** Where the middle of the bag will be in t seconds if nobody touches it. */
  ahead(t, out) { const w = 2.142, c = Math.cos(w * t), s = Math.sin(w * t) / w, d = Math.exp(-0.21 * t); out.x = (this.x * (c + 0.21 * s) + this.vx * s) * d; out.z = (this.z * (c + 0.21 * s) + this.vz * s) * d; return out; }
  /** Shows it. px, pz: the hook in the ceiling. */
  show(mesh, px, pz) { const L = BAG.deep, y = -Math.sqrt(Math.max(0.1, L * L - this.x * this.x - this.z * this.z)); this.dir.set(this.x / L, y / L, this.z / L); if (!mesh) return; mesh.position.set(px, BAG.top, pz); mesh.quaternion.setFromUnitVectors(DOWN, this.dir); const b = mesh.userData.body; if (b) b.rotation.set(this.jz, this.tw, -this.jx); }
  /** Its axis at height y, seen from the hook; x, z: the middle of the bag, now or in a moment. */
  axis(y, out, x = this.x, z = this.z) { const s = (BAG.top - y) / BAG.deep, h = y - (BAG.top - BAG.deep); return out.set(x * s + (x === this.x ? this.jx * h : 0), y, z * s + (x === this.x ? this.jz * h : 0)); }
}
// For every punch: the speed it gives to the bag (lead, rear), how bent the elbow may be when it lands, on which side of the leather (0 in front, 1 at his side), and how high.
const BLOW = { straight: { v: [0.11, 0.24], bend: [112, 150], round: 0.0, y: 0 }, hook: { v: [0.24, 0.27], bend: [74, 104], round: 0.78, y: -0.02 }, upper: { v: [0.17, 0.19], bend: [64, 100], round: 0.12, y: -0.13 }, body: { v: [0.16, 0.22], bend: [98, 146], round: 0.0, y: 0.02 } };

/** At the heavy bag: combinations to the head and to the body, always on the leather, wherever it has gone; he waits for it when it swings, stops it
 *  with his gloves, steps in and goes round it. spot: { x, z } under the hook, yaw: the way he faces in the first picture. props.bag: a bagMesh(). */
export class Bag extends Boxing {
  get need() { return ['bag']; }
  begin() {
    const r = this.r, { x, z, yaw = 0 } = this.spot, k = r.k; this.enter(HEAVY, 1.34 * k); this.size = r.rig.len.handL / 0.1158; this.c.set(x, 0, z); this.bag = (this.bag || new Swing()).still(); this.bag.vx = Math.sin(yaw) * 0.12; this.bag.vz = Math.cos(yaw) * 0.12; this.bag.tv = 0.4; r.take(x - Math.sin(yaw) * this.want, z - Math.cos(yaw) * this.want, yaw); r.b.off = null;
    this.link = 0.45; this.mode = 'move'; this.wait = 0.35; this.catch = this.hold = 0; this.at = V(); this.p = V(); this.waited = 0; this.rests = 5; this.m0 = V(); this.m1 = V(); this.kept = { L: V(), R: V(), wL: -1, wR: -1 }; r.fend = (P) => this.fend(P); r.over = (P) => { const w = ss(this.hold); if (w > 0) { mix(P, POSE.push, w, ARMS); mix(P, POSE.push, w * 0.5, TRUNK); } };
    Object.assign(r.air, { rate: 3.0, deep: 0.65 }); Object.assign(r.mood, { effort: 0.5, open: 0.05, lid: 0.08, pain: 0 }); this.shine(0.6); this.bag.show(this.props.bag, x, z);
  }
  /** Where he has to be when this punch lands, with the bag where it will be by then and the arm as long as it likes to be. */
  plan(type, c) {
    const r = this.r, B = r.a.base, m = r.M[type + c], W = BLOW[type], T = PUNCH[type][c === 'L' ? 'lead' : 'rear'].hit / this.haste, q = this.bag.ahead(T, t1), y = m.y + W.y * r.k + this.high, far = BAG.r + GLOVE.r * this.size - 0.010, i = c === 'L' ? 1 : -1; this.bag.axis(y, t2, q.x, q.z); const X = this.spot.x + t2.x, Z = this.spot.z + t2.z;
    const nx = i * Math.sin(W.round) + (W.round ? 0 : -m.dx), nz = -Math.cos(W.round), fx = m.x + (W.round > 0.5 ? i * 0.07 * r.k : 0), ax = fx - nx * far, lo = r.far(m, W.bend[0], fx, y) - nz * far, hi = r.far(m, W.bend[1], fx, y) - nz * far, dx = X - B.x, dz = Z - B.z, az = clamp(Math.sqrt(Math.max(0.01, dx * dx + dz * dz - ax * ax)), lo, hi), yaw = Math.atan2(dx, dz) - Math.atan2(ax * r.g, az), n = Math.sin(yaw), o = Math.cos(yaw);
    const P = (this.next ||= {}); P.T = T; P.y = y; P.nx = nx; P.nz = nz; P.x = X - ax * r.g * o - az * n; P.z = Z + ax * r.g * n - az * o; P.yaw = yaw; P.dy = turn(yaw - B.yaw); P.go = Math.hypot(P.x - B.x, P.z - B.z); return P;
  }
  may([k, c], dt) { // he does not throw at a bag that is out of reach, or on its way to his nose
    if (!PUNCH[k]) return true; this.high = 0.03 * (this.rnd() * 2 - 1.2); const P = this.plan(k, c), ok = P.go < 0.05 + 0.80 * P.T && Math.abs(P.dy) < 0.55; if (ok) { this.waited = 0; return true; }
    this.want = this.dist + clamp(Math.hypot(this.spot.x + this.bag.x - P.x, this.spot.z + this.bag.z - P.z) - this.dist, -0.12, 0.12); this.waited += dt; if (this.waited > 1.3) { this.q.length = 0; this.waited = 0; } return false; // too long: he lets it go
  }
  thrown() { const P = this.next, B = this.r.a.base, v = this.v; this.reach = { t: 0, T: P.T, x0: B.x, z0: B.z, y0: B.yaw, vx: v.x, vz: v.z, x: P.x, z: P.z, dy: P.dy, ex: this.bag.vx * 0.3, ez: this.bag.vz * 0.3 }; this.n = { x: P.nx, z: P.nz, y: P.y }; this.want = this.dist; }
  /** The knuckles of the punch on its way when the front of the glove touches the leather; press: how deep it goes in. */
  touchAt(out, press = 0.010) {
    const { r, n, spot: S } = this, B = r.a.base, s = Math.sin(B.yaw), c = Math.cos(B.yaw), d = BAG.r + GLOVE.r * this.size - press, x = n.x * r.g, m = r.M[r.b.act ? r.b.act.type + (r.b.act.rear ? 'R' : 'L') : 'straightL'], l = GLOVE.back * this.size; this.bag.axis(n.y, out);
    out.x += S.x + d * (x * c + n.z * s) + l * (m.dx * r.g * c + m.dz * s); out.z += S.z + d * (-x * s + n.z * c) + l * (-m.dx * r.g * s + m.dz * c); out.y += l * m.dy; return out;
  }
  /** Just before the solver: no glove goes through the leather, neither on its way nor after the blow. Called again with nothing when it is done. */
  fend(P) {
    const { r, kept, spot: S } = this, { rig, g, k } = r; if (!P) { for (const c of 'LR') if (kept['w' + c] >= 0) { rig.aim[c].w = kept['w' + c]; rig.aim[c].p.copy(kept[c]); kept['w' + c] = -1; } return; }
    if (!rig.mid) return; this.m0.copy(this.m1); this.m1.copy(rig.mid); const Y = rig.root.yaw, n = Math.sin(Y), o = Math.cos(Y), far = BAG.r + GLOVE.r * this.size - 0.014; if (this.m0.distanceToSquared(this.m1) > 0.02) this.m0.copy(this.m1);
    for (const c of 'LR') {
      const H = CH['han' + c], D = CH['dir' + c], a = rig.aim[c], x = P[H] * g * k, y = P[H + 1] * k, z = P[H + 2] * k, l = GLOVE.back * this.size, dx = P[D] * g, dy = P[D + 1], dz = P[D + 2], q = l / (Math.hypot(dx, dy, dz) || 1), ox = (dx * o + dz * n) * q, oy = dy * q, oz = (-dx * n + dz * o) * q; // the shoulders are where they were going in the last picture
      t1.set(2 * this.m1.x - this.m0.x + x * o + z * n, 2 * this.m1.y - this.m0.y + y, 2 * this.m1.z - this.m0.z - x * n + z * o); if (a.w > 0) t1.lerp(a.p, a.w); t1.x -= ox; t1.y -= oy; t1.z -= oz; if (t1.y > 1.98 || t1.y < 0.60) continue;
      this.bag.axis(t1.y, t2); const ex = t1.x - S.x - t2.x, ez = t1.z - S.z - t2.z, d = Math.hypot(ex, ez); if (d >= far) continue; const m = d > 0.02 ? far / d : 0; kept[c].copy(a.p); kept['w' + c] = a.w; a.w = 1; a.p.set(S.x + t2.x + (m ? ex * m : -n * far) + ox, t1.y + oy, S.z + t2.z + (m ? ez * m : -o * far) + oz);
    }
  }
  play(dt) {
    const { r, rnd, bag } = this, k = r.k, b = r.b, S = this.spot, side = this.side; this.wait -= dt; if (this.mode === 'move' && Math.abs(side) > this.arc && side * this.go > 0) this.go *= -1;
    if (!this.busy && this.wait < 0 && this.catch <= 0) {
      if (this.mode === 'move') { this.mode = 'work'; this.pick(); this.haste = 0.96 + 0.16 * rnd(); this.link = rnd() < 0.25 ? 0.8 : 0.34 + 0.22 * rnd(); this.go = (rnd() - 0.5) * 0.25; const e = rnd(); if (e < 0.16) this.q.push(['slip', rnd() < 0.5 ? 1 : -1]); else if (e < 0.34) this.q.push(['pivot', side > 0 ? -1 : 1]); else if (e < 0.46) this.q.push(['side', side > 0 ? -1 : 1]); else if (e < 0.56) this.q.push(['back', 0]); } else {
        this.mode = 'move'; const wild = Math.hypot(bag.x, bag.z) + 0.45 * Math.hypot(bag.vx, bag.vz), dir = Math.abs(side) > this.arc * 0.5 ? -Math.sign(side) : rnd() < 0.5 ? 1 : -1; this.want = (1.36 + 0.14 * rnd()) * k; this.go = dir * (0.22 + 0.45 * rnd()); this.wait = 0.22 + rnd() * rnd() * 1.1;
        if (wild > 0.20 && rnd() < 0.6) { this.catch = 1.0 + 0.3 * rnd(); this.go = 0; this.wait = 0.3; } else if (--this.rests < 0) { this.rests = 4 + Math.floor(rnd() * 3); this.rest = 1.8 + rnd(); this.wait = this.rest + 0.2; this.go = dir * 0.12; this.want = 1.48 * k; }
      }
    }
    if (this.rest > 0) this.rest -= dt; b.open = this.rest > 0.3 ? 1 : 0;
    // The bag comes back: both gloves on the leather, the weight behind them, until it hangs still.
    const n = Math.sin(r.a.base.yaw), o = Math.cos(r.a.base.yaw), gone = bag.x * n + bag.z * o; if (this.catch > 0) { this.catch -= dt; this.want = 1.04 * k + clamp(gone, -0.14, 0.10); const near = this.dist + gone < 1.20 * k; if (this.hold > 0 || near) this.hold = this.catch > 0.30 ? Math.min(1, this.hold + dt / 0.17) : Math.max(0, this.hold - dt / 0.26); } else this.hold = Math.max(0, this.hold - dt / 0.2);
    bag.drag = this.hold > 0.6 ? 5 : 0; this.feet(dt); const hit = this.orders(dt), a = b.act; if (hit) this.land(hit); bag.step(dt); bag.show(this.props.bag, S.x, S.z);
    if (this.hold > 0) {
      const d = BAG.r + GLOVE.r * this.size - 0.008; for (const s of 'LR') { const i = s === 'L' ? 1 : -1, p = bag.axis(1.30 * k - (s === 'L' ? 0 : 0.03), this.p), x = i * r.g * Math.sin(0.36), z = -Math.cos(0.36); p.x += S.x + d * (x * o + z * n); p.z += S.z + d * (-x * n + z * o); r.touch(s, p, ss(this.hold), dt); }
      if (this.hold > 0.9 && !this.held) { this.held = true; this.hear('body', 0.22, 0.8, this.p); this.say('stop', this.p); }
    } else this.held = false;
    const f = r.foe; f.spot = this.at; if (a && a.k === 'punch' && !a.feint) this.touchAt(this.at, a.done ? 0.004 : 0.010);
    r.mood.effort = this.busy ? 0.6 : 0.4; r.mood.open = this.rest > 0 ? 0.16 : 0.04 + 0.08 * (1 - r.air.up); r.air.rate = this.busy ? 3.6 : 3.0; bag.axis(1.42 * k, r.eye); r.eye.x += S.x; r.eye.z += S.z; if (this.rest > 0.4 && this.look) r.eye.copy(this.look);
    f.rig.anchor.head.copy(r.eye).setY(r.rig.anchor.head.y); f.rig.anchor.body.copy(r.eye).setY(1.1); r.step(dt, f); this.sounds(dt, a);
  }
  /** The blow lands: speed and spin for the bag, a shock for the arm, sweat, and a sound with the weight of the punch. */
  land(a) {
    const { r, bag } = this, B = r.a.base, n = Math.sin(B.yaw), c = Math.cos(B.yaw), W = BLOW[a.type], s = a.side === 'L' ? 1 : -1, v = W.v[a.rear ? 1 : 0] * (0.9 + 0.2 * this.rnd()) * lerp(1, r.k, 1.6), hook = a.type === 'hook', dx = hook ? n * 0.25 - s * c * 0.85 : n, dz = hook ? c * 0.25 + s * n * 0.85 : c, j = a.type === 'body' ? -2.4 : 2.0; // a hook sends it to the other side, and turns the leather with the glove
    bag.vx += dx * v; bag.vz += dz * v; bag.tv += (hook ? s * 1.5 : s * 0.4) * (a.rear ? 1.15 : 1); bag.jvx += dx * v * j; bag.jvz += dz * v * j; r.a.squash[a.side] = 0.26; r.a.recoil({ side: a.side, type: a.type, power: 0.2 + v * 1.6 }); const p = this.touchAt(t2); this.say('hit', a);
    if (this.fx) this.fx.impact(p, t3.set(-dx, 0.35, -dz), 0.22 + v * 1.7, { wet: 0.8 }); this.hear(a.type === 'body' ? 'body' : v > 0.20 ? 'heavy' : 'jab', 0.32 + v * 1.5, 0.95 + 0.1 * this.rnd(), p);
  }
  points() { const p = super.points(); p.middle.lerp(t1.set(this.spot.x + this.bag.x, 1.28, this.spot.z + this.bag.z), 0.45); return p; }
}

// ------------------------------------------------------------------------------------------------ the rope
// Ways of skipping. f: which foot lands, turn after turn (B both); C, F: seconds on the floor and in the air; the free foot: how high (up), how far
// ahead (z) and how it is pitched (heel); x: how far the hips go over the foot that lands; n: for how many turns.
const SKIP = {
  run: { f: 'LR', C: 0.355, F: 0.105, up: 0.080, z: -0.085, heel: 0.95, x: 0.024, n: [10, 22] },
  shuffle: { f: 'LLRR', C: 0.350, F: 0.108, up: 0.060, z: 0.170, heel: 0.10, x: 0.034, n: [8, 17] },
  both: { f: 'B', C: 0.340, F: 0.118, up: 0.034, z: 0, heel: 0.70, x: 0, n: [4, 9] },
  sides: { f: 'B', C: 0.335, F: 0.122, up: 0.036, z: 0, heel: 0.70, x: 0, n: [6, 11], hop: 0.07 },
  fast: { f: 'LR', C: 0.255, F: 0.100, up: 0.115, z: 0.050, heel: 0.75, x: 0.020, n: [14, 25] },
  twice: { f: 'B', C: 0.345, F: 0.122, up: 0.036, z: 0, heel: 0.70, x: 0, n: [3, 8], twice: true },
};
const TURN = make(UP, { pel: [0, 0, 0], pelR: [0.03, 0, 0], spn: [0.05, 0, 0], hed: [0.02, 0, 0], claL: [-0.10, -0.02], claR: [-0.10, -0.02], hanL: [0.350, -0.375, 0.115], dirL: [0.70, -0.16, 0.68], dorL: [0.25, 0.95, 0], polL: [-0.05, -0.65, -1], hanR: [-0.350, -0.375, 0.115], dirR: [-0.70, -0.16, 0.68], dorR: [-0.25, 0.95, 0], polR: [0.05, -0.65, -1], fooL: [0, 0, 0], fooR: [0, 0, 0], heeL: [0, 0], heeR: [0, 0] });

/** Skips rope like somebody who has done it for ten years: on the balls of his feet, with his ankles for springs and his knees hardly bent, the rope
 *  turned by the wrists, and under his boots just when he is in the air. Now and then he changes step, goes faster, or lets it pass twice.
 *  spot: { x, z, yaw }. props.rope: a Rope of props.js. cue(name) asks for one of the ways of SKIP. */
export class Skip extends Act {
  get need() { return ['rope']; }
  begin() {
    const r = this.r, { x, z, yaw = 0 } = this.spot; r.held = true; r.take(x, z, yaw, TURN); r.toe = { L: 0, R: 0 }; r.legs = () => this.lay(); this.jumps = []; this.under = []; this.count = 0; this.kind = 'run'; this.left = 7 + Math.floor(this.rnd() * 6); this.beat = 0; this.T = 0; this.foot = { L: { x: 0, z: 0, lift: 0, heel: 0, toe: 0 }, R: { x: 0, z: 0, lift: 0, heel: 0, toe: 0 } };
    this.next = null; this.was = 'run'; while (this.jumps.length < 9) this.plan(); this.T = this.jumps[2].t + 0.12; this.at = 2; this.sn = 2; this.see = 0; Object.assign(r.air, { rate: 2.75, deep: 0.45 }); Object.assign(r.mood, { effort: 0.16, open: 0.06, lid: 0.14, pain: 0 }); r.tense.L = r.tense.R = 0.25;
  }
  cue(name) { if (SKIP[name]) { this.next = name; this.left = Math.min(this.left, 1); } }
  /** One more jump at the end of the list. */
  plan() {
    const J = this.jumps, rnd = this.rnd, p = J[J.length - 1]; if (this.left <= 0) { // another way of doing it: he always comes back to the first
      const L = ['shuffle', 'both', 'fast', 'twice', 'shuffle', 'twice', 'sides'].filter((k) => k !== this.was); this.kind = this.next || (this.kind === 'run' ? L[Math.floor(rnd() * L.length)] : 'run'); if (this.kind !== 'run') this.was = this.kind; this.next = null; const n = SKIP[this.kind].n; this.left = n[0] + Math.floor(rnd() * (n[1] - n[0])); this.beat = 0;
    }
    const S = SKIP[this.kind], old = J.length > 11, e = old ? J.shift() : {}; if (old) this.at--; let f = S.f[this.beat % S.f.length]; if (this.beat === 0 && p && f !== 'B' && p.f === f && S.f.length === 2) { this.beat = 1; f = S.f[1]; } // never twice on the same foot by mistake
    e.S = S; e.f = f; e.twice = !!S.twice && this.beat % 2 === 1; e.t = p ? p.t + p.C + p.F : 0; e.C = S.C * (0.985 + 0.03 * rnd()) + (e.twice ? 0.02 : 0); e.F = e.twice ? 0.375 : S.F; e.side = S.hop ? (this.beat % 2 ? 1 : -1) * S.hop : 0; e.v = 4.905 * e.F; e.x = e.side + (f === 'L' ? S.x : f === 'R' ? -S.x : 0); e.dx = (rnd() - 0.5) * 0.012; e.dz = (rnd() - 0.5) * 0.024; J.push(e); this.beat++; this.left--;
    const U = this.under, m = e.t + e.C + e.F / 2; if (e.twice) U.push(m - 0.098, m + 0.098); else U.push(m); while (U.length > 16) { U.shift(); this.count--; }
  }
  /** Where the rope is, 0 to 1: under the boots at every whole number, never still and never in a hurry. */
  turn(t) { const U = this.under; let i = Math.max(1, this.count); while (i < U.length - 3 && U[i + 1] <= t) i++; while (i > 1 && U[i] > t) i--; this.count = i; const h = U[i + 1] - U[i], u = clamp((t - U[i]) / h), a = Math.min(2.8, (2 * h) / (U[i + 1] - U[i - 1])), b = Math.min(2.8, (2 * h) / (U[i + 2] - U[i])), q = u * u, c = q * u; this.speed = 1 / h; return (c - 2 * q + u) * a + (3 * q - 2 * c) + (c - q) * b; }
  play(dt) {
    const { r, rnd, jumps: J } = this, P = put(r.P, TURN); this.T += dt; while (this.at < J.length - 1 && J[this.at + 1].t <= this.T) { this.at++; const e = J[this.at]; this.hear('step', e.v > 1 ? 0.4 : 0.22, 1.15, r.rig.p.toeL); if (e.twice) this.hear('swish', 0.35, 1.4, r.rig.anchor.body); this.say('jump', e); } while (J.length - this.at < 7) this.plan();
    const t = this.T, i = this.at, e = J[i], p = J[i - 1], n = J[i + 1], x = t - e.t, k = r.k, Y = 0.058, up = x < e.C;
    // The hips: thrown up, a stone in the air, caught by the ankles.
    let y; if (up) { const u = x / e.C, q = u * u, c = q * u; y = e.C * ((c - 2 * q + u) * -p.v + (c - q) * e.v); } else { const a = x - e.C; y = e.v * a - 4.905 * a * a; } P[CH.pel + 1] = Y + y; this.fly = Math.max(0, y);
    const m0 = e.t + e.C * 0.5, a = t < m0 ? p : e, b = t < m0 ? e : n, m1 = a.t + a.C * 0.5, w = ss((t - m1) / (b.t + b.C * 0.5 - m1)), X = lerp(a.x, b.x, w); P[CH.pel] = X; P[CH.pelR + 2] = (X - lerp(a.side, b.side, w)) * 0.9; P[CH.pelR + 1] = -X * 0.9; P[CH.spn + 1] = X * 1.3; P[CH.spn + 2] = -(X - lerp(a.side, b.side, w)) * 1.1; P[CH.pelR] = 0.03 - y * 0.35; P[CH.spn] = 0.05 + y * 0.45; P[CH.hed + 2] = X * 0.35;
    for (const c of 'LR') this.leg(c, t);
    // The wrists: small circles, a quarter of a turn ahead of the rope; the elbows stay where they are.
    const turns = this.turn(t), th = turns * TAU + 1.15, s = Math.sin(th), o = Math.cos(th), R = 0.034 + 0.006 * Math.min(3, this.speed - 1.6), hop = clamp(-y / 0.05, -1, 1.6); for (const c of 'LR') { const H = CH['han' + c], D = CH['dir' + c], j = c === 'L' ? 1 : -1; P[H] += j * 0.006 * drift(t, c === 'L' ? 21 : 22) - (X - lerp(a.side, b.side, w)) * 0.8; P[H + 1] -= R * o + 0.008 * hop; P[H + 2] -= R * s; P[D + 1] -= 0.36 * o; P[D + 2] -= 0.30 * s; P[CH['cla' + c]] += 0.020 * hop + 0.012 * o; }
    // His eyes rest on something ahead; now and then on whoever is looking.
    if ((this.sn -= dt) < 0) { this.see = this.see ? 0 : 1; this.sn = this.see ? 1.6 + rnd() * 2 : 3 + rnd() * 4; r.blink(); } if (this.see && this.look) r.eye.copy(this.look); else r.front(1.50, 5, r.eye); r.mood.open = 0.05 + 0.10 * (1 - r.air.up) * (e.S === SKIP.fast ? 1.5 : 1); r.mood.effort = e.twice || n.twice ? 0.42 : e.S === SKIP.fast ? 0.32 : 0.16; r.tense.L = r.tense.R = e.twice || n.twice ? 0.45 : 0.25;
    r.step(dt); const f = r.rig.anchor; if (this.props.rope) this.props.rope.set(f.fistL, f.fistR, turns % 1, r.a.base.yaw, 0.07);
  }
  /** One foot at time t: on its ball while it carries him, the heel giving and pushing; then off the floor before the rope arrives, and back after it. */
  leg(c, t) {
    const { jumps: J, at } = this, o = this.foot[c], g = c === 'L' ? 1 : -1, mine = (e) => e.f === c || e.f === 'B'; let i = at, n = at + 1; while (i > 0 && !mine(J[i])) i--; while (n < J.length - 1 && !mine(J[n])) n++; const e = J[i], q = J[n], x = t - e.t, X = (j) => g * 0.070 + j.side + j.dx, Z = (j) => 0.025 + j.dz + g * 0.012;
    if (i === at && x < e.C) { const u = x / e.C, deep = clamp(0.62 - 1.04 * e.C * (J[at - 1].v + e.v), 0.10, 0.45); o.heel = u < 0.46 ? lerp(0.60, deep, ss(u / 0.46)) : lerp(deep, 0.80, ss((u - 0.46) / 0.54)); o.lift = 0.0055 * Math.sin(o.heel); o.toe = 0; o.x = X(e); o.z = Z(e); return; }
    const off = e.t + e.C, T = q.t - off, s = clamp((t - off) / T), S = n - i > 1 || e.f !== q.f ? e.S : SKIP.both, bell = Math.sin(PI * s), high = e.twice ? 0.195 : S.up, m = 1 - Math.abs(2 * s - 1) ** (e.twice ? 2.3 : T > 0.3 ? 4.4 : 2.2), soft = 0.02 * bell, own = high * m, fly = this.fly * 1.02; o.lift = 0.0045 + (own + fly + Math.sqrt((own - fly) ** 2 + soft * soft) - soft * 0.6) / 2; o.heel = lerp(0.80, 0.60, ss(s)) + (S.heel - 0.70) * bell * (T > 0.3 ? 1 : 0.3); o.toe = 0.20 * bell; o.x = lerp(X(e), X(q), ss(s)); o.z = lerp(Z(e), Z(q), ss(s)) + S.z * bell * bell;
  }
  lay() {
    const { r } = this, { rig, g, k, a } = r, P = a.P, B = a.base, n = Math.sin(B.yaw), o = Math.cos(B.yaw); rig.root.x = B.x; rig.root.z = B.z; a.sup.x = a.sup.z = 0;
    for (const c of 'LR') { const f = this.foot[c], s = g > 0 ? c : c === 'L' ? 'R' : 'L', q = rig.plant[s], x = f.x * k * g, z = f.z * k; q.x = B.x + x * o + z * n; q.z = B.z - x * n + z * o; q.yaw = B.yaw + (c === 'L' ? 0.10 : -0.10) * g; P[CH['hee' + c]] = f.heel; P[CH['hee' + c] + 1] = f.lift; r.toe[s] = f.toe; }
  }
}

export const ACTS = { idle: Idle, shadow: Shadow, bag: Bag, rope: Skip, walk: Walk };
export { Act, ARM, Arms, ARMS, arm, dice, drift, Feet, FIGHT, glide, HOLD, hump, lean, lerp, LOOSE, mix, NOFEET, part, put, REST, Role, Steps, turn, UP, V, WAIT }; // what moments.js and entrance.js are made with
