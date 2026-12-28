// The life of whoever waits: on the stool between two rounds, after the last bell, and the second who talks to him. The pose is the one of poses.js, and he keeps it; on top of it
// the weight goes from one side to the other, the head turns to whoever speaks, to the people, to the floor, a shoulder is rolled, a tired man wipes his forehead with a glove. Every
// pause has a length of its own, nothing is quicker than half a second and no foot leaves its place. bout.js gives one of these to each body; nothing in here knows the rules.
import { CH, NCH, newPose } from './rig.js';
import { ARM, dice, drift, glide, hump, lean, lerp, mix, turn, V } from './acts.js';
import { clamp, smooth as ss } from './moves.js';
import { POSE } from './poses.js';

const PI = Math.PI, TAU = PI * 2, t1 = V(), m1 = V(), m2 = V(), h1 = V();
const FEET = { L: { x: 0.135, z: 0.20 }, R: { x: -0.155, z: -0.17 } }; // where they are in a pose held for the public: see ideal() in anim.js
/** What each of the still poses leaves room for. see: where he looks when nobody speaks to him, and how often; do: the things he does now and then; gap: the seconds between one and the next, the shortest and
 *  the longest: more often short than long; first: before the first one. */
const KIND = {
  sit: { see: { foe: 3, down: 3, crowd: 2, lamps: 1 }, do: ['roll', 'sigh', 'neck', 'wipe'], gap: [1.6, 9], first: [2.4, 5] },
  pose: { see: { foe: 5, far: 2, crowd: 2 }, do: ['roll', 'open', 'sigh'], gap: [2, 11], first: [3, 7] },
  rest: { see: { down: 5, crowd: 1.5, foe: 1.5, lamps: 1 }, do: ['shake', 'sigh', 'wipe', 'roll', 'neck'], gap: [1.4, 7.5], first: [1.2, 3] },
  win: { see: { eye: 4, crowd: 5, lamps: 1 }, do: ['pump', 'both', 'ease', 'roll'], gap: [0.7, 6.5], first: [0.5, 1.6] },
};

/** An arm goes to another place, w of the way: in front of him and a little outwards, because straight there a glove would pass through its own shoulder; the more the hand has to turn, the more it points forwards
 *  on the way. And never so near the shoulder that the arm would have to fold more than an arm can: it would give way all at once. */
function reach(P, X, w, c, out = 0.10, on = 0.20) {
  const H = CH['han' + c], D = CH['dir' + c], i = c === 'L' ? 1 : -1, s = Math.sin(PI * clamp(w)), long = (Q) => Math.hypot(Q[D], Q[D + 1], Q[D + 2]) || 1, turns = 0.5 - (P[D] * X[D] + P[D + 1] * X[D + 1] + P[D + 2] * X[D + 2]) / 2 / (long(P) * long(X)); if (w <= 0) return;
  mix(P, X, w, ARM[c]); P[H] += i * out * s; P[H + 2] += on * s; P[D + 2] += turns * s;
  const l = 0.116 / long(P), y = P[CH.pelR + 1] + P[CH.spn + 1], x = P[H] - P[D] * l - i * 0.205 * Math.cos(y), v = P[H + 1] - P[D + 1] * l, z = P[H + 2] - P[D + 2] * l + i * 0.205 * Math.sin(y), d = Math.hypot(x, v, z), more = (0.29 + 0.05 * Math.log(1 + Math.exp((d - 0.29) / 0.05)) - d) * Math.min(1, 2 * s);
  const a = x + i * 0.05, b = z + 0.12, n = more / Math.hypot(a, v, b); P[H] += a * n; P[H + 1] += v * n; P[H + 2] += b * n;
}

/** an: the animator of the body. talks: he is the one who speaks. bout.js tells it the rest: worn, how tired he is (0..1); heed, the head he speaks to, or that speaks to him; mate, the life of
 *  whoever speaks to him; far, the other corner. */
export class Still {
  constructor(an, { seed = 1, talks = false } = {}) {
    this.a = an; this.rnd = dice(seed * 6151 + 3); this.talks = talks; this.worn = this.tide = 0; this.heed = this.mate = this.far = null; this.kind = ''; this.k = 0; this.eye = null; this.spot = V(); this.joy = 1; // k: how much of it there is; eye: what his eyes are on; joy: how wide the mouth of a winner is open
    this.D = newPose(); this.B = newPose(); this.X = newPose(); this.said = 0; this.phrase = 0;
  }
  /** How tired he is, 0 to 1. He gets half of it back in half a minute. */
  tire(x) { this.worn = this.tide = clamp(x) || 0; }
  /** One of the things he does, now: roll, sigh, neck, wipe, nod, shake, pump, open, lift. left: with the arm of the lead side, or to that side; on the side of whoever stands beside him there is no room for an elbow. */
  gesture(name, left = this.rnd() < 0.5) {
    const q = DO[name], r = this.rnd, H = this.a.rig.anchor.head, h = this.heed; if (q.arm && h && !this.talks) left = (turn(Math.atan2(h.x - H.x, h.z - H.z) - this.a.base.yaw) > 0) !== this.a.g > 0; this.deed = { name, q, t: 0, left: !!left, i: left ? 1 : -1, a: r(), b: r(), d: 0 }; this.deed.d = q.len(this.deed); if (q.see) this.turnTo(q.see, this.deed.d, 0); this.last = name;
  }

  begin(name) {
    const a = this.a, r = this.rnd, T = a.T; this.kind = name; this.t = r() * 60; this.k = 0; this.yaw = T[CH.hed + 1] * a.g; this.pit = T[CH.hed]; this.vy = this.vp = 0; this.hw = 1; this.lid = 0; this.deed = null; this.last = ''; this.heard = this.mate ? this.mate.said : 0; this.hn = this.nn = 0;
    this.w = this.wA = this.wB = 0; this.wt = 9; this.wd = 1; this.wn = 0.7 + r() * 1.8; this.s = this.sA = this.sB = 0; this.st = 9; this.sd = 1; this.sn = 1.6 + r() * 4;
    this.phrase = 0; this.hush = 0.15 + r() * 0.3; this.joy = 1; this.side = r() < 0.5 ? 1 : -1; this.dn = lerp(...KIND[name].first, r()); this.turnTo(name === 'win' ? 'eye' : this.talks ? 'heed' : 'down', 0.7 + r() * 1.4);
  }
  /** Eyes and head go to something else, for so many seconds. */
  turnTo(see, sec, side = null) { const r = this.rnd; this.see = see; this.ln = sec; if (see === 'crowd') this.side = r() < 0.7 ? -this.side : this.side; this.off = side ?? { crowd: this.side * (0.45 + 0.5 * r()), down: (r() - 0.5) * 0.7, lamps: (r() - 0.5) * 0.5 }[see] ?? 0; this.up = r(); if (r() < 0.75) this.a.blinkT = 0; }
  pick(W) { const has = (k) => k !== this.see && (k !== 'far' || this.far); let s = 0; for (const k in W) if (has(k)) s += W[k]; s *= this.rnd(); for (const k in W) if (has(k) && (s -= W[k]) < 0) return k; return 'foe'; }
  /** Where that is in the hall. foe: the other body; look: what the fight would have him look at. */
  find(foe, look) {
    const S = this.spot, B = this.a.base, H = this.a.rig.anchor.head, y = B.yaw + this.off, at = (d, h) => S.set(H.x + Math.sin(y) * d, h, H.z + Math.cos(y) * d), see = this.see;
    if (see === 'heed' && this.heed) return S.copy(this.heed); if (see === 'far' && this.far) return S.copy(this.far); if (see === 'eye' && look) return S.copy(look); if (see === 'foe' && foe) return S.copy(foe.rig.anchor.head);
    return see === 'down' ? at(1.15, 0.1) : see === 'lamps' ? at(5, 5.4) : see === 'crowd' ? at(8, 1.0 + 1.6 * this.up) : at(5, H.y);
  }

  /** One picture: P is the pose as it is, with the breath in it. */
  step(dt, P, foe, look) {
    const an = this.a, name = an.hold, D = this.D, B = this.B, mine = typeof name === 'string' && KIND[name]; if (!mine || (this.kind && name !== this.kind)) this.leave(dt, P); if (!mine || (this.kind && name !== this.kind)) return;
    if (!this.kind) this.begin(name); if (dt <= 0) return; const K = mine, r = this.rnd, g = an.g, T = an.T, t = (this.t += dt), sit = name === 'sit'; this.k = Math.min(1, this.k + dt / 0.6); B.set(P); D.fill(0);
    this.worn += (this.tide * 0.45 - this.worn) * (1 - Math.exp(-dt / 26));
    this.speak(dt); this.listen(dt);
    // Weight, and on the stool also the back: forwards with the elbows on his knees, or against the corner. It goes there, and it stays.
    this.wt += dt; if ((this.wn -= dt) < 0 && this.wt > this.wd) { this.wn = 2.6 + r() * 5; this.wA = this.w; const s = this.wB > 0 ? -1 : 1; this.wB = s * (0.30 + 0.60 * r()) * (r() < 0.2 ? -0.5 : 1); this.wt = 0; this.wd = 1.0 + r() * 0.9; } this.w = lerp(this.wA, this.wB, glide(this.wt / this.wd));
    this.st += dt; if (sit && (this.sn -= dt) < 0) { this.sn = 5 + r() * 9; this.sA = this.s; this.sB = this.s > 0.2 ? -0.7 * r() : 0.35 + 0.65 * r() * (0.5 + 0.5 * this.worn); this.st = 0; this.sd = 1.3 + r() * 0.9; } this.s = lerp(this.sA, this.sB, glide(this.st / this.sd));
    if (sit) { const w = this.w, s = this.s; D[CH.spn] += 0.17 * s; D[CH.pel] += 0.013 * w; D[CH.pelR + 2] += 0.030 * w; D[CH.spn + 2] -= 0.070 * w; D[CH.spn + 1] += 0.055 * w; } else lean(D, this.w, FEET.L, FEET.R, 0);
    D[CH.spn] += 0.010 * drift(t * 0.8, 1); D[CH.spn + 1] += 0.028 * drift(t * 0.6, 2); D[CH.spn + 2] += 0.010 * drift(t * 0.7, 3); for (const c of 'LR') { const H = CH['han' + c], q = c === 'L' ? 11 : 14; D[H] += 0.006 * drift(t, q); D[H + 1] += 0.007 * drift(t * 0.9, q + 1); D[H + 2] += 0.006 * drift(t * 0.95, q + 2); }
    // Breath: the back straightens and the shoulders rise, the more the more tired he is.
    { const b = Math.sin(an.breath) * an.tired; D[CH.claL] += 0.050 * b; D[CH.claR] += 0.050 * b; D[CH.spn] -= 0.075 * b; D[CH.hed] += 0.030 * b; }
    // What he does now and then: never the same thing twice running.
    this.hw = 1; this.lid = 0; const q = this.deed; if (q) { q.t += dt; q.q.go(this, q, D, P); if (q.t > q.d) { this.deed = null; this.dn = lerp(...K.gap, r() ** 1.7); } } else if ((this.dn -= dt) < 0) { const L = K.do.filter((x) => x !== this.last && (x !== 'wipe' || this.worn > 0.4) && (this.phrase <= 0 || DO[x].talk)); if (L.length) this.gesture(L.includes('wipe') && r() < this.worn * 0.6 ? 'wipe' : L[Math.floor(r() * L.length)]); }
    // Eyes first, then the head, as far as a neck goes; the shoulders give a little.
    if ((this.ln -= dt) < 0 && !(q && q.q.see)) { const see = this.phrase > 0 ? 'heed' : this.pick(this.heed && r() < 0.35 ? { heed: 1 } : K.see); this.turnTo(see, { eye: 2.2, foe: 1.8, heed: 1.8, down: 1.4, crowd: 1.3, lamps: 1.2, far: 1.3 }[see] + r() * 2.6); }
    const S = (this.eye = this.find(foe, look)), H = an.rig.anchor.head, dx = S.x - H.x, dz = S.z - H.z, ty = turn(Math.atan2(dx, dz) - an.base.yaw), tp = -Math.atan2(S.y - H.y, Math.max(0.3, Math.hypot(dx, dz))), chest = (T[CH.pelR + 1] + T[CH.spn + 1]) * g, wy = clamp(ty * 0.86, chest - 1, chest + 1), wp = clamp(tp * 0.78, -0.40, 0.52), f = 5.2 - 1.2 * this.worn;
    for (let n = Math.max(1, Math.ceil(dt / 0.017)), e = dt / n; n > 0; n--) { this.vy = clamp(this.vy + (f * f * (wy - this.yaw) - 2 * f * this.vy) * e, -2.2, 2.2); this.yaw += this.vy * e; this.vp += (f * f * (wp - this.pit) - 2 * f * this.vp) * e; this.pit += this.vp * e; }
    const y = this.yaw * g; D[CH.hed] += (this.pit - T[CH.hed]) * this.hw; D[CH.hed + 1] += (y - T[CH.hed + 1]) * this.hw; D[CH.hed + 2] += (0.030 * drift(t * 0.5, 9) - y * 0.10 - T[CH.hed + 2]) * this.hw; D[CH.spn + 1] += (y - T[CH.hed + 1]) * 0.14 * this.hw;
    if (name === 'win') this.joy += (clamp(0.42 + 0.34 * drift(t * 0.8, 6) + (q && q.name === 'pump' ? 0.45 * hump(q.t, q.d, 0.5) : 0), 0.12) - this.joy) * (1 - Math.exp(-dt * 2.5));
    if (this.lid > 0) an.blink = Math.max(an.blink, this.lid / 1.3 + dt * 7);
    const e = glide(this.k); for (let i = 0; i < NCH; i++) P[i] += D[i] * e;
    if (sit) { an.rig.headOf(T, h1, m1); an.rig.headOf(P, h1, m2); m1.sub(m2).multiplyScalar(e); for (const c of 'LR') { const h = CH['han' + c]; P[h] += m1.x; P[h + 1] += m1.y; P[h + 2] += m1.z; } } // the back moves, the gloves stay on his knees
    if (q && q.q.arm) q.q.arm(this, q, P, e); for (let i = 0; i < NCH; i++) D[i] = P[i] - B[i];
  }
  /** Something else is asked of him: what is left of it melts away, and after a cut there is nothing left. */
  leave(dt, P) { if (!this.kind) return; this.eye = null; this.joy = 1; this.k = this.a.wasOk ? Math.max(0, this.k - dt / 0.35) : 0; if (!this.k) { this.kind = ''; return; } const e = glide(this.k); for (let i = 0; i < NCH; i++) P[i] += this.D[i] * e; }

  /** Whoever talks does it in sentences, with silences between them; hands and head go with the words. */
  speak(dt) {
    if (!this.talks) return; const r = this.rnd;
    if (this.phrase > 0) { this.phrase -= dt; if ((this.word -= dt) < -0.15 - 0.3 * this.gasp) { this.word = this.long = 0.5 + r() * 0.35; this.loud = 0.10 + 0.16 * r(); this.gasp = r(); } if (this.word > 0 && this.phrase > 0) this.a.mouth = Math.max(this.a.mouth, this.loud * hump(this.long - this.word, this.long, 0.25)); return; }
    if ((this.hush -= dt) < 0) { this.phrase = 1.5 + r() * 2.1; this.hush = 2.2 + r() * 5; this.word = 0; this.gasp = 0; this.said++; this.turnTo('heed', this.phrase + 0.3 + r()); if (!this.deed && r() < 0.75) this.gesture(r() < 0.65 ? 'open' : 'lift'); }
  }
  /** Whoever is spoken to turns to the voice, a moment later, and now and then says yes. */
  listen(dt) {
    const m = this.mate, r = this.rnd; if (!m) return; if (m.said !== this.heard) { this.heard = m.said; if (r() < 0.85) this.hn = 0.25 + r() * 0.4; }
    if (this.hn > 0 && !(this.deed && this.deed.q.see) && (this.hn -= dt) <= 0) { this.turnTo('heed', Math.max(0.8, m.phrase + 0.3 + r() * 0.9)); this.nn = r() < 0.5 ? Math.max(0.7, m.phrase - 0.5 + r() * 0.8) : 0; }
    if (this.nn > 0 && (this.nn -= dt) <= 0 && !this.deed && this.see === 'heed') this.gesture('nod');
  }
}

/** len: how many seconds it takes; go: what it adds to the pose; arm: where it takes an arm; see: where he looks meanwhile; talk: it is done while speaking too. q.t is its time, q.i 1 on the lead side and -1 on the other, q.a and q.b dice. */
const DO = {
  roll: { talk: true, len: (q) => 1.35 + (q.a < 0.35 ? 0.5 : 0), go(s, q, D) { // a shoulder up, back and down; sometimes the other one after it
    for (const c of 'LR') { const mine = (c === 'L') === q.left, u = (mine ? q.t : q.a < 0.35 ? q.t - 0.5 : 0) / 1.35; if (u <= 0 || u >= 1) continue; const a = TAU * ss(u), up = 0.5 - 0.5 * Math.cos(a), i = c === 'L' ? 1 : -1; D[CH['cla' + c]] += 0.34 * up; D[CH['cla' + c] + 1] += 0.21 * Math.sin(a); D[CH['han' + c] + 1] += 0.022 * up; D[CH.spn + 2] += i * 0.040 * up; D[CH.hed + 2] += i * 0.085 * up; } } },
  sigh: { len: (q) => 3.2 + 0.6 * q.a, go(s, q, D) { // one deep breath, and out through the mouth
    const x = q.t, i = hump(x, 2.2, 1.25, 0.85), o = hump(x - 1.6, q.d - 1.6, 0.6, 1); D[CH.claL] += 0.16 * i - 0.05 * o; D[CH.claR] += 0.15 * i - 0.05 * o; D[CH.spn] += -0.075 * i + 0.05 * o; D[CH.hed] += -0.13 * i + 0.09 * o; s.lid = 0.55 * hump(x - 0.5, 2.2, 0.6, 0.7); s.a.mouth = Math.max(s.a.mouth, 0.34 * o); s.a.breath -= Math.min(0.1, x - (q.was || 0)) * (2.2 + s.a.tired * 2.9) * hump(x, q.d, 0.4); q.was = x; } },
  neck: { see: 'down', len: (q) => 3.3 + 0.8 * q.a, go(s, q, D) { // ear to shoulder, chin to chest, to the other side
    const w = hump(q.t - 0.1, q.d - 0.1, 0.8), a = q.i * lerp(1, -1, glide((q.t - 1.0) / (q.d - 2))); s.hw = 1 - 0.7 * w; D[CH.hed + 2] += 0.38 * a * w; D[CH.hed] += 0.22 * (1 - a * a) * w; D[CH.hed + 1] += 0.10 * a * w; D[CH.spn + 2] -= 0.05 * a * w; s.lid = 0.6 * w; } },
  nod: { talk: true, len: (q) => (q.a < 0.45 ? 1.7 : 0.95), go(s, q, D) { D[CH.hed] += 0.16 * hump(q.t, 0.95, 0.45) + (q.a < 0.45 ? 0.09 * hump(q.t - 0.8, 0.9, 0.43) : 0); } },
  shake: { len: (q) => 2.3 + 0.8 * q.a, go(s, q, D) { D[CH.hed + 1] += (0.13 + 0.05 * q.b) * q.i * Math.sin((TAU * q.t) / (1.2 + 0.25 * q.b)) * hump(q.t, q.d, 0.6, 0.8); D[CH.hed] += 0.07 * hump(q.t, q.d, 0.7); s.lid = 0.35 * hump(q.t, q.d, 0.6); } },
  wipe: { see: 'down', len: (q) => 2.8 + 0.5 * q.a, // the back of a glove across his forehead
    go(s, q, D) { const w = hump(q.t, q.d, 0.95, 1.05); s.hw = 1 - 0.75 * w; D[CH.hed] += 0.20 * w; D[CH.hed + 1] += q.i * 0.16 * (0.5 - ss((q.t - 0.9) / 0.95)) * w; s.lid = 0.75 * hump(q.t - 0.45, q.d - 1.1, 0.45); D[CH.spn] += 0.05 * w; },
    arm(s, q, P, e) { const c = q.left ? 'L' : 'R', i = q.i, X = s.X, w = hump(q.t, q.d, 0.95, 1.05) * e, x = ss((q.t - 0.9) / 0.95), h = CH['han' + c], d = CH['dir' + c], o = CH['dor' + c]; if (w <= 0) return; X.set(P); s.a.rig.headOf(P, h1, m1); h1.sub(m1);
      X[h] = h1.x + i * lerp(-0.075, 0.055, x); X[h + 1] = h1.y + 0.060; X[h + 2] = h1.z + 0.142; X[d] = i * -0.86; X[d + 1] = 0.42; X[d + 2] = 0.28; X[o] = i * 0.25; X[o + 1] = 0.45; X[o + 2] = 0.86; X[CH['cla' + c]] = 0.16; X[CH['cla' + c] + 1] = 0.26; X[CH['pol' + c]] = i * 0.95; X[CH['pol' + c] + 1] = -0.25; reach(P, X, w, c, 0.05, 0.12); } },
  pump: { len: (q) => (q.a < 0.4 ? 2.1 : 1.1) + 0.4 * q.b, go(s, q, D) { const d = 1.1 + 0.4 * q.b, h = hump(q.t, d, 0.5) + (q.a < 0.4 ? 0.7 * hump(q.t - 1, d, 0.5) : 0); D[CH.hanR + 1] += 0.075 * h; D[CH.hanR] += 0.05 * h; D[CH.claR] += 0.10 * h; D[CH.spn + 2] -= 0.03 * h; D[CH.hanL] += 0.03 * h; D[CH.hanL + 2] += 0.05 * h * q.b; D[CH.pel + 1] += 0.006 * h; } }, // the glove goes up once more, or twice
  both: { len: (q) => 2.4 + 1.6 * q.a, go(s, q, D) { D[CH.spn] -= 0.05 * hump(q.t, q.d, 0.8, 0.9); }, arm(s, q, P, e) { const w = hump(q.t, q.d, 0.8, 0.95) * e; reach(P, POSE.roar, w, 'L', 0.12, 0.14); mix(P, POSE.roar, w * 0.6, ARM.R); } }, // both arms to the people again
  ease: { len: (q) => 3.6 + 3.5 * q.a, go(s, q, D) { D[CH.spn] += 0.05 * hump(q.t, q.d, 1.1); }, arm(s, q, P, e) { reach(P, POSE.rest, hump(q.t, q.d, 1.2, 1.1) * e, 'R'); reach(P, POSE.rest, hump(q.t - 0.25, q.d - 0.35, 1.1, 1) * e, 'L', 0.06, 0.05); } }, // an arm gets tired: down with both of them for a while
  open: { talk: true, len: (q) => 1.15 + 0.5 * q.a, go(s, q, D) { // the hands say it too: apart, and together again
    for (const c of 'LR') { const i = c === 'L' ? 1 : -1, h = hump(q.t - ((c === 'L') === q.left ? 0 : 0.14), q.d - 0.14, 0.5, 0.55) * ((c === 'L') === q.left ? 1 : 0.65), H = CH['han' + c]; D[H] += i * 0.075 * h; D[H + 1] -= 0.055 * h; D[H + 2] += 0.065 * h; D[CH['dir' + c]] += i * 0.45 * h; D[CH['cla' + c]] += 0.05 * h; } const h = hump(q.t, q.d, 0.5); D[CH.spn] += 0.035 * h; D[CH.hed] += 0.05 * h; } },
  lift: { talk: true, len: (q) => 2.0 + 0.6 * q.a, go(s, q, D) { D[CH.spn + 1] += q.i * 0.06 * hump(q.t, q.d, 0.6); }, arm(s, q, P, e) { mix(P, POSE.cover, hump(q.t, q.d, 0.65, 0.7) * e, ARM[q.left ? 'L' : 'R']); } }, // a pad by her own cheek: hands up
};
