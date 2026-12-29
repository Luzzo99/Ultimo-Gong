// More of what the boxers do in the scenes of the menu, made with the tools of acts.js: two who spar in the ring by the real rules of a fight,
// the corner before the bell, nose to nose, the mirror where the player chooses what to wear, the gong, the winner.
import { CH, newPose } from './rig.js';
import { make, POSE } from './poses.js';
import { ahead } from './feet.js';
import { clamp, DT, smooth as ss } from './moves.js';
import { Match, playerSpec } from './sim.js';
import { Act, ARM, Arms, ARMS, arm, clean, dice, drift, Feet, HOLD, hump, Idle, lean, lerp, LOOSE, mix, NOFEET, put, Role, turn, UP, V, WAIT } from './acts.js';

const PI = Math.PI, TMP = newPose(), t1 = V(), t2 = V(), t3 = V();

// ------------------------------------------------------------------------------------------------ sparring
const SETS = [ // what gym mates throw at each other: hand L leads
  [['straight', 'L']], [['straight', 'L']], [['straight', 'L'], ['straight', 'L']], [['straight', 'L'], ['straight', 'R']], [['straight', 'L'], ['straight', 'R'], ['hook', 'L']], [['straight', 'L'], ['body', 'R']], [['hook', 'L'], ['straight', 'R']],
  [['body', 'L'], ['hook', 'L']], [['straight', 'R'], ['hook', 'L']], [['straight', 'L'], ['straight', 'R'], ['hook', 'L'], ['straight', 'R']], [['straight', 'L'], ['upper', 'R'], ['hook', 'L']],
];
/** One of the two: he sees a punch coming and does something about it, or not in time; when it is his turn he goes in with a combination, and out again. */
class Mate {
  constructor(m, b, rnd) { Object.assign(this, { m, b, rnd, q: [], wait: 0.5 + rnd() * 0.5, seen: null, at: 0, what: null, up: 0, low: false, turn: rnd() < 0.5 ? 1 : -1, tn: 1, far: 0.1 }); }
  side(c) { return (c === 'L') === (this.b.lead === 'L') ? 'L' : 'R'; }
  step(mine, bend) {
    const { m, b, rnd } = this, f = b.foe, a = f.act, S = (b.size + f.size) / 2, t = m.clock, own = b.act && b.act.k === 'punch' && !b.act.done;
    // What comes at him.
    if (a && a.k === 'punch' && a !== this.seen) { this.seen = a; const r = rnd(); if (!own && !a.feint) { this.at = t + 0.03 + 0.05 * rnd(); this.what = r < 0.42 ? 'guard' : r < 0.60 ? 'slip' : r < 0.70 ? 'sway' : r < 0.78 ? 'back' : null; } }
    if (this.what && t >= this.at) { const k = this.what; this.what = null; if (!b.act || b.act.done) { if (k === 'guard') { this.up = t + 0.42; this.low = !!a && a.type === 'body'; } else if (b.stun <= 0) { m.dodge(b, k, a && a.type === 'hook' ? (a.side === 'L' ? -1 : 1) : rnd() < 0.5 ? 1 : -1); if (rnd() < 0.55 && !this.q.length) { this.q = [['straight', 'R'], ['hook', 'L']].slice(0, rnd() < 0.5 ? 1 : 2); this.wait = 0.16; } } } }
    if (this.up > t !== b.guardOn || (b.guardOn && b.guardLow !== this.low)) m.guard(this.up > t, this.low, b);
    // His own work.
    this.wait -= DT; if (mine && !this.q.length && this.wait < 0 && !b.act && b.stun <= 0 && this.up < t) { this.q = SETS[Math.floor(rnd() * SETS.length)].slice(); if (rnd() < 0.2) this.q.unshift(['straight', 'L']); }
    const busy = this.q.length > 0, reach = 1.34 * S; let gone = false;
    if (busy && b.stun <= 0 && (!b.act || (b.act.done && b.act.t > b.act.hit + 0.02))) { if (m.gap < reach + 0.16) { const [k, c] = this.q.shift(); m.punch(k, this.side(c), false, 0, b); if (!this.q.length) { this.wait = 0.25 + rnd() * 0.75; this.far = rnd() < 0.5 ? 0.30 : 0.12; gone = true; } } }
    // Feet: in to hit, out again, and round each other, never away from the middle.
    const want = busy ? reach - 0.04 : (1.50 + this.far) * S, e = m.gap - want; let r = 0; if ((this.tn -= DT) < 0) { this.tn = 0.6 + rnd() * 1.6; this.turn = rnd() < 0.36 ? 0 : rnd() < 0.5 ? 1 : -1; } r = Math.abs(bend) > 0.35 ? -Math.sign(bend) : this.turn * 0.5; if (busy && Math.abs(bend) < 0.6) r *= 0.3;
    m.move(r, Math.abs(e) < 0.05 ? 0 : clamp(e * 3.4, -0.9, 1), b); if (b.guardOn && rnd() < 0.004) this.up = 0; return gone;
  }
}
/** Two boxers who spar for as long as the scene lasts, with everything the rules of a fight give: hits, guards, slips, recoil. Nobody is ever hurt.
 *  spot: { a, b } where they begin; they stay around the middle of the two and never turn their backs to whoever is looking. The coordinates are those of the ring. */
export class Spar {
  constructor({ A, B, spot, fx = null, sound = null, on = null, seed = 1, fast = 1 }) { Object.assign(this, { A, B, spot, fx, sound, on, fast, rnd: dice(seed * 6271 + 9) }); this.pts = { head: V(), chest: V(), middle: V() }; }
  get need() { return []; }
  start() {
    const { A, B, rnd } = this, a = A.animator, b = B.animator, S = this.spot, st = { power: 4, speed: 5, chin: 5, wind: 8 };
    const m = (this.m = new Match({ player: playerSpec(st), rival: { spec: playerSpec(st), south: b.g < 0 }, playerSouth: a.g < 0, size: { p: a.rig.scale, f: b.rig.scale }, rounds: 1, roundTime: 1e6, assist: false, seed: 1 + Math.floor(rnd() * 1e6) }));
    m.start(); m.drain(); m.put('p', S.a.x, S.a.z); m.put('f', S.b.x, S.b.z); m.face(); this.mid = { x: (S.a.x + S.b.x) / 2, z: (S.a.z + S.b.z) / 2 }; this.axis = Math.atan2(S.b.x - S.a.x, S.b.z - S.a.z); this.go = [new Mate(m, m.p, rnd), new Mate(m, m.f, rnd)]; this.lead = rnd() < 0.5 ? 0 : 1; this.acc = 0; this.live = true;
    for (const X of [A, B]) { clean(X.animator, X.fighter); X.fighter.set('effort', 0); } this.bodies(); for (const x of [a, b]) x.place(x.base.x, x.base.z, x.base.yaw); this.play(1 / 60); return this;
  }
  bodies() { const m = this.m; for (const [an, b] of [[this.A.animator, m.p], [this.B.animator, m.f]]) { const q = ahead(b, this.acc); an.base.x = q.x; an.base.z = q.z; an.base.yaw = q.yaw; } }
  step(dt) { if (this.live) this.play(Math.min(dt, 0.1)); }
  play(dt) {
    const { m, A, B } = this; this.acc += dt * this.fast; let n = 0;
    while (this.acc >= DT && n++ < 14) {
      this.acc -= DT; const p = m.p, f = m.f, bend = turn(Math.atan2(f.x - p.x, f.z - p.z) - this.axis); // how far the pair has turned from where the camera wants it
      for (let i = 0; i < 2; i++) if (this.go[i].step(this.lead === i, bend)) { this.lead = this.rnd() < 0.72 ? 1 - i : i; }
      m.step(); let x = (p.x + f.x) / 2 - this.mid.x, z = (p.z + f.z) / 2 - this.mid.z; const k = (0.7 + 2.2 * Math.hypot(x, z)) * DT; x *= k; z *= k; for (const b of [p, f]) { b.x -= x; b.z -= z; b.hp = b.cap = b.max; b.st = Math.max(b.st, b.stMax * 0.45); b.stCap = b.stMax; b.daze = Math.min(b.daze, 12); b.stun = Math.min(b.stun, 0.4); b.guard = Math.max(b.guard, b.guardMax * 0.5); b.grit = 0; } m.time = 1e6;
    }
    if (n >= 14) this.acc = 0; for (const e of m.drain()) this.event(e); this.bodies(); const o = { rem: this.acc }; A.animator.update(dt, m.p, B.animator, o); B.animator.update(dt, m.f, A.animator, o);
    for (const X of [A, B]) if (X.animator.stepped) { X.animator.stepped = null; if (Math.hypot(X.animator.vel.x, X.animator.vel.z) > 0.25) this.hear('step', 0.12, 1, X.fighter.rig.p.pelvis); }
  }
  hear(k, v, r, at) { if (this.sound) this.sound.play(k, { v, r, at, room: 0.5 }); }
  event(e) {
    if (e.ev !== 'hit' && e.ev !== 'block' && e.ev !== 'parry') return; const T = e.who === 'p' ? this.A : this.B, H = e.who === 'p' ? this.B : this.A, a = H.fighter.rig.anchor['fist' + e.side], y = H.animator.base.yaw;
    if (e.ev === 'hit') { const p = Math.min(0.55, e.power * 0.8); T.animator.react({ ...e, power: p }); H.animator.recoil(e); H.animator.squash[e.side] = 0.28; t1.copy(a).lerp(e.body ? T.fighter.rig.anchor.body : T.fighter.rig.anchor.head, 0.5); t2.set(Math.sin(y), e.type === 'upper' ? 1 : 0.1, Math.cos(y)); if (this.fx) this.fx.impact(t1, t2, 0.18 + p * 0.5, { body: e.body, blood: false, wet: 0.8 }); this.hear(e.body ? 'body' : p > 0.35 ? 'heavy' : 'jab', 0.25 + p * 0.5, 1, a); if (this.on) this.on('hit', e); return; }
    const p = clamp((e.power || 3) / 12); if (e.ev === 'block') { T.animator.react({ ...e, power: p }); H.animator.recoil({ ...e, power: p + 0.3 }); H.animator.squash[e.side] = 0.18; } else { H.animator.react(e); T.animator.swat(e); } this.hear('block', 0.22, 1, a);
  }
  end() { if (!this.live) return; this.live = false; for (const X of [this.A, this.B]) clean(X.animator, X.fighter); }
  points() { const a = this.A.fighter.rig.anchor, b = this.B.fighter.rig.anchor, p = this.pts; p.head.copy(a.head); p.chest.copy(a.body); p.middle.addVectors(a.body, b.body).multiplyScalar(0.5); return p; }
}

// ------------------------------------------------------------------------------------------------ the corner
const SEAT = make(make(POSE.ready, { pel: [0, -0.42, 0], pelR: [-0.08, 0, 0], spn: [0.18, 0, 0], hed: [0, 0, 0], claL: [0, 0.1], claR: [0, 0.1], heeR: [0, 0],
  hanL: [0.30, -0.30, 0.34], dirL: [0.1, -0.1, 1], dorL: [0.4, 0.9, 0], polL: [0.8, -0.6, -0.3], hanR: [-0.30, -0.30, 0.34], dirR: [-0.1, -0.1, 1], dorR: [-0.4, 0.9, 0], polR: [-0.8, -0.6, -0.3] }), { spn: [0.22, 0, 0], hanL: [0.265, -0.335, 0.300], hanR: [-0.265, -0.335, 0.300] });
const BENT = make(UP, { pel: [0, -0.10, -0.03], pelR: [0.16, 0, 0], spn: [0.34, 0, 0], hed: [-0.20, 0, 0] }); // hands on somebody who sits
const FEET2 = { L: [0.155, 0.135, -0.08], R: [-0.170, -0.150, -0.50] };
/** Before the bell: he sits on the stool, breathes, and listens; his coach bends over him, talks with her hands, checks his gloves, taps his chest, shows him
 *  something across the ring. He nods. Never twice in the same order. A: who sits, at spot.stool; B: the coach, at spot.coach. rise: after how many seconds he gets up (0: never). */
export class Corner extends Act {
  begin() {
    const { r, o } = this, S = this.spot; r.held = o.held = true; r.take(S.stool.x, S.stool.z, S.stool.yaw, SEAT); this.feet ||= new Feet(o); o.take(S.coach.x, S.coach.z, S.coach.yaw, BENT); this.feet.put(FEET2);
    Object.assign(r.air, { rate: 3.1, deep: 0.95 }); Object.assign(r.mood, { effort: 0.28, open: 0.22, lid: 0.16, pain: 0 }); r.tense.L = r.tense.R = 0.12; Object.assign(o.air, { rate: 1.9, deep: 0.25 }); Object.assign(o.mood, { effort: 0.45, open: 0, lid: 0.05, pain: 0 });
    this.beat = null; this.list = ['talk']; this.nod = -1; this.see = 'coach'; this.sn = 2.5; this.up = 0;
  }
  draw() { if (!this.list.length) { const L = ['gloves', 'talk', 'chest', 'talk', 'point', 'cheek']; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)), q = L[i]; L[i] = L[j]; L[j] = q; } this.list = L; } return this.list.shift(); }
  play(dt) {
    const { r, o, rnd, t } = this, P = put(r.P, SEAT), Q = put(o.P, BENT), H = r.rig.anchor, K = o.rig.anchor; let b = this.beat;
    if (!b || b.t > b.d) { const last = this.opt.rise && t > this.opt.rise - 1.95, k = last ? 'talk' : this.draw(); if (b && k !== 'talk' && rnd() < 0.7) this.nod = 0; this.beat = b = { k, t: 0, d: { talk: 1.7 + rnd() * 1.1, gloves: 1.9, chest: 1.3, point: 1.9, cheek: 1.5 }[k] + (last ? 9 : 0), s: rnd() < 0.5 ? 1 : -1, a: rnd() * 6 }; if (k === 'talk' && rnd() < 0.6) this.nod = -0.7; }
    b.t += dt; const w = hump(b.t, b.d, 0.34, 0.38), k = b.k;
    // The coach: her hands speak before she does.
    const say = k === 'talk' || k === 'point' ? w : 0.25, x = t * 1.0 + b.a; for (const c of 'LR') { const i = c === 'L' ? 1 : -1, q = c === 'L' ? 0 : 1.7; arm(Q, c, 0.42 + 0.20 * say * Math.sin(x * 5.1 + q), 0.20 + 0.10 * say * Math.sin(x * 3.7 + q), 1.35 + 0.35 * say * Math.sin(x * 6.3 + q * 1.4), 0.25); const D = CH['dor' + c]; Q[D] = i * 0.75; Q[D + 1] = 0.65; Q[D + 2] = 0.1; Q[CH['cla' + c]] += 0.05 * say * Math.sin(x * 5.1 + q + 0.5); }
    Q[CH.hed] += 0.10 * say * Math.sin(x * 6.6) + 0.02; Q[CH.hed + 1] += 0.06 * drift(t, 3); Q[CH.spn] += 0.03 * say * Math.sin(x * 3.3); Q[CH.spn + 1] += 0.08 * drift(t, 6); o.mood.open = say * clamp(0.16 + 0.26 * Math.sin(x * 13.7) * Math.sin(x * 4.9 + 1)); o.mood.effort = 0.35 + 0.35 * say; lean(Q, 0.35 * drift(t * 0.6, 8), this.feet.L, this.feet.R);
    o.eye.copy(H.head); let look = K.head;
    if (k === 'gloves') { for (const c of 'LR') { const i = c === 'L' ? 1 : -1, F = CH['han' + c]; P[F] -= i * 0.05 * w; P[F + 1] += 0.13 * w; P[F + 2] += 0.06 * w; } for (const [s, h] of [['L', 'R'], ['R', 'L']]) { t1.copy(H['fist' + h]); t2.copy(K['fist' + s]).sub(t1).setY(0.05).normalize(); t1.addScaledVector(t2, 0.115 - 0.02 * Math.sin(b.t * 9)); t1.y += 0.03; o.touch(s, t1, ss((b.t - 0.15) / 0.35) * (1 - ss((b.t - b.d + 0.45) / 0.35)), dt); } o.eye.copy(H.fistL).lerp(H.fistR, 0.5); look = o.eye; Q[CH.spn] += 0.08 * w; Q[CH.pel + 1] -= 0.04 * w; }
    if (k === 'chest') { const tap = Math.max(0, Math.sin((b.t - 0.3) * 9.5)); t1.copy(H.body); t1.y += 0.10; t2.copy(K.head).sub(t1).setY(0).normalize(); t1.addScaledVector(t2, 0.19 + 0.05 * (1 - tap)); o.touch('R', t1, w, dt); if (tap > 0.95 && !b.hit) { b.hit = 1; this.hear('thud', 0.25, 1.3, t1); } if (tap < 0.4) b.hit = 0; P[CH.spn] -= 0.02 * tap * w; }
    if (k === 'cheek') { t1.copy(H.head); t1.y -= 0.02; t2.copy(K.head).sub(t1).setY(0).normalize(); t3.set(-t2.z, 0, t2.x); t1.addScaledVector(t3, 0.10 * b.s).addScaledVector(t2, 0.075); t1.y += 0.012 * Math.sin(b.t * 7); o.touch(b.s > 0 ? 'L' : 'R', t1, w, dt); P[CH.hed + 2] += 0.05 * b.s * w; r.mood.lid = 0.16 + 0.55 * w; } else r.mood.lid = 0.14 + 0.05 * drift(t * 0.5, 2);
    if (k === 'point') { // over there: the other corner. Her arm goes as far round as a shoulder lets it, her eyes and his go the rest of the way
      const y = o.a.base.yaw, a = turn(Math.atan2(-2.4 - K.head.x, 2.4 - K.head.z) - y), s = a > 0 ? 'L' : 'R', i = a > 0 ? 1 : -1, n = Math.sin(1.15), e = Math.cos(1.15), l = 0.56; put(TMP, Q); const h = CH['han' + s], D = CH['dir' + s], N = CH['dor' + s]; TMP[h] = i * (0.10 + n * l); TMP[h + 1] = 0.02; TMP[h + 2] = e * l; TMP[D] = i * n; TMP[D + 1] = 0.10; TMP[D + 2] = e; TMP[N] = i * -0.2; TMP[N + 1] = 1; TMP[N + 2] = 0; TMP[CH['cla' + s]] = 0.08; mix(Q, TMP, w, ARM[s]);
      Q[CH.spn + 1] += i * 0.45 * w; if (b.t > 0.35 && b.t < b.d - 0.4) { t3.set(-2.4, 1.5, 2.4); o.eye.copy(t3); look = t3; } }
    // The boxer: his chest goes up and down, less and less; he listens, and says yes with his head.
    const calm = ss(t / 14); r.air.rate = lerp(3.1, 2.0, calm); r.air.deep = lerp(0.95, 0.55, calm); r.mood.open = lerp(0.24, 0.08, calm) * (0.6 + 0.6 * (1 - r.air.up)); r.mood.effort = 0.30 + 0.12 * drift(t * 0.5, 4);
    if (this.nod > -1) { this.nod += dt; const n = this.nod; if (n > 0 && n < 0.95) { P[CH.hed] += 0.17 * Math.sin(PI * clamp(n / 0.95)) * (0.5 - 0.5 * Math.cos(n * 13.2)); } if (n > 1) this.nod = -1; }
    if ((this.sn -= dt) < 0) { this.see = this.see === 'coach' ? (rnd() < 0.5 ? 'ring' : 'camera') : 'coach'; this.sn = this.see === 'coach' ? 2.6 + rnd() * 3 : 1.1 + rnd(); r.blink(); } if (k !== 'talk') r.eye.copy(look); else if (this.see === 'ring') r.eye.set(-2.4, 1.5, 2.4); else if (this.see === 'camera' && this.look) r.eye.copy(this.look); else r.eye.copy(look);
    P[CH.spn + 1] += 0.03 * drift(t, 1); P[CH.spn + 2] += 0.03 * drift(t * 0.7, 5); P[CH.hed + 2] += 0.03 * drift(t * 0.6, 9); for (const c of 'LR') { P[CH['han' + c] + 1] += 0.008 * drift(t * 1.2, c === 'L' ? 3 : 7); }
    // The bell is near: up, gloves together.
    if (this.opt.rise && t > this.opt.rise) { const u = this.up = ss((t - this.opt.rise) / 0.95); put(TMP, HOLD.knock); TMP[CH.spn] += 0.10 * Math.sin(PI * u); mix(P, TMP, u, null); mix(Q, WAIT.low, 0.85 * u, null); P[CH.pel + 2] += 0.10 * u; P[CH.spn] += 0.42 * Math.sin(PI * u) * (1 - u * 0.5); r.mood.effort = 0.3 + 0.4 * u; r.mood.open = 0.05; if (u > 0.5) { if (this.look && !this.said) { this.said = true; this.say('up', null); } if (this.look) r.eye.copy(this.look); } } else this.said = false;
    r.step(dt); o.step(dt);
  }
}

// ------------------------------------------------------------------------------------------------ nose to nose
/** The two of tonight, one breath from each other: nobody looks away. spot: { a, b }. */
export class Face extends Act {
  begin() {
    this.legs = [new Feet(this.r), new Feet(this.o)]; [[this.r, this.spot.a], [this.o, this.spot.b]].forEach(([q, s], i) => {
      q.held = true; q.take(s.x, s.z, s.yaw, WAIT.low); this.legs[i].put({ L: [0.150, 0.060, -0.04], R: [-0.160, -0.060, -0.42] }); Object.assign(q.air, { rate: 1.7 + 0.25 * i, deep: 0.55, ph: i * 2.4 }); Object.assign(q.mood, { effort: 0.72, open: 0, lid: 0.12, pain: 0 }); q.tense.L = q.tense.R = 0.42; });
    this.w = [{ w: 0.2, a: 0.2, b: 0.2, t: 9, n: 1.5 }, { w: -0.2, a: -0.2, b: -0.2, t: 9, n: 2.4 }]; this.arms = this.arms || [new Arms(), new Arms()]; this.arms[0].put(WAIT.low); this.arms[1].put(WAIT.belt); this.an = [4 + this.rnd() * 3, 3 + this.rnd() * 3];
  }
  play(dt) {
    const { rnd, t } = this, two = [this.r, this.o]; two.forEach((q, i) => {
      const P = put(q.P, UP), f = two[1 - i], s = this.w[i], F = this.legs[i], j = i * 3; s.t += dt; if ((s.n -= dt) < 0) { s.n = 3 + rnd() * 4; s.a = s.w; s.b = (rnd() - 0.5) * 1.3; s.t = 0; } s.w = lerp(s.a, s.b, ss(s.t / 1.3)); if ((this.an[i] -= dt) < 0) { this.an[i] = 5 + rnd() * 6; const L = ['low', 'belt', 'low', 'half']; this.arms[i].go(WAIT[L[Math.floor(rnd() * 4)]], 1.2 + rnd() * 0.6, (rnd() - 0.5) * 0.3); }
      this.arms[i].lay(P, dt); lean(P, s.w, F.L, F.R); P[CH.spn] += 0.09 + 0.014 * drift(t, j + 1); P[CH.spn + 1] += 0.05 * drift(t * 0.6, j + 2); P[CH.spn + 2] += 0.02 * drift(t * 0.7, j + 4); P[CH.hed] += 0.05 + 0.03 * drift(t * 0.5, j + 5); P[CH.hed + 2] += 0.07 * drift(t * 0.33, j + 6); P[CH.pelR + 1] -= 0.14; P[CH.spn + 1] += 0.10;
      for (const c of 'LR') P[CH['han' + c] + 1] += 0.007 * drift(t * 1.2, j + (c === 'L' ? 7 : 8)); q.head.w = 1; q.mood.effort = 0.70 + 0.16 * drift(t * 0.4, j + 9); q.wink = Math.max(q.wink, 0.9); q.eye.copy(f.rig.anchor.head); q.eye.y += 0.05; q.step(dt);
    });
  }
}

// ------------------------------------------------------------------------------------------------ the mirror
/** The things for which he looks at whoever is looking at him. */
const FACE = ['face', 'hair', 'beard', 'guard'];
const TALL = { L: [0.150, 0.035, 0.10], R: [-0.150, -0.035, -0.16] };
const SHOW = {
  '': WAIT.low, face: WAIT.low, shorts: WAIT.belt,
  gloves: make(UP, { claL: [0.02, 0.10], claR: [0.02, 0.10], hanL: [0.175, -0.020, 0.370], dirL: [-0.12, 0.93, 0.34], dorL: [0.45, -0.20, 0.88], polL: [0.75, -1, 0], hanR: [-0.175, -0.020, 0.370], dirR: [0.12, 0.93, 0.34], dorR: [-0.45, -0.20, 0.88], polR: [-0.75, -1, 0] }),
};
SHOW.boots = make(UP, { ...POSE.x }); for (let i = 0; i < SHOW.boots.length; i++) SHOW.boots[i] = WAIT.belt[i];
Object.assign(SHOW, { hair: WAIT.low, beard: WAIT.low, guard: WAIT.low, ink: WAIT.low, style: WAIT.low, wraps: SHOW.gloves, trunks: SHOW.gloves }); // the shelf of the online shop: a face, a mouth, a drawing on the skin and a name on the belt want the arms out of the way
/** Standing tall on the turntable, where he is dressed: he holds up what is being chosen. show(slot): 'gloves', 'shorts', 'boots', 'face'. yaw may be changed from outside, for whoever turns him round. */
export class Dress extends Act {
  begin() { const r = this.r, { x, z, yaw } = this.spot; r.held = true; this.feet ||= new Feet(r); this.arms ||= new Arms(); r.take(x, z, yaw, WAIT.low); this.feet.put(TALL); this.what = this.opt.slot || ''; this.arms.put(SHOW[this.what] || WAIT.low); this.w = 0; this.k = 0; Object.assign(r.air, { rate: 1.5, deep: 0.34 }); Object.assign(r.mood, { effort: 0.30, open: 0, lid: 0.09, pain: 0 }); r.tense.L = r.tense.R = 0.30; this.yaw = yaw; this.sn = 2; this.see = true; }
  show(slot) { slot = SHOW[slot] ? slot : ''; if (this.live && slot !== this.what) { this.what = slot; this.arms.go(SHOW[slot], 0.75, 0.07, 0.05); this.r.blink(); this.see = true; this.sn = 2.5; } }
  play(dt) {
    const { r, t, rnd } = this, P = put(r.P, UP), F = this.feet, g = this.what === 'gloves' || this.what === 'wraps', b = this.what === 'boots', bite = this.what === 'guard', near = FACE.includes(this.what), T = r.tense; r.a.base.yaw = this.yaw; this.k += ((b ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 6)); this.w = 0.35 * drift(t * 0.45, 2) * (1 - this.k) + 0.75 * -this.k;
    this.arms.lay(P, dt); lean(P, this.w, F.L, F.R); P[CH.spn] += 0.010 * drift(t, 1) - 0.02; P[CH.spn + 1] += 0.03 * drift(t * 0.7, 3); P[CH.spn + 2] += 0.012 * drift(t * 0.8, 4); P[CH.hed + 2] += 0.03 * drift(t * 0.4, 5); for (const c of 'LR') { const i = c === 'L' ? 1 : -1, H = CH['han' + c]; P[H + 1] += 0.007 * drift(t * 1.2, 6 + i); if (g) { const a = Math.sin(t * 0.9 + (i > 0 ? 0 : 0.5)) * 0.55, D = CH['dor' + c]; P[D] += i * a; P[D + 2] -= Math.abs(a) * 0.4; } }
    { const x = P[CH.heeL] + 0.55 * this.k * (0.75 + 0.25 * Math.sin(t * 1.6)); P[CH.heeL] = x; P[CH.fooL + 2] += 0.35 * this.k * Math.sin(t * 0.8); } // the lead boot, on its toes, turned this way and that
    if ((this.sn -= dt) < 0) { this.see = !this.see; this.sn = this.see ? 3 + rnd() * 3 : 1 + rnd() * 1.4; r.blink(); } const away = this.look ? Math.abs(turn(Math.atan2(this.look.x - r.a.base.x, this.look.z - r.a.base.z) - this.yaw)) : 9;
    if (b) r.front(0.75, 2.2, r.eye); else if (g && !this.see) r.eye.copy(r.rig.anchor.fistL).lerp(r.rig.anchor.fistR, 0.5); else if ((this.see || near) && this.look && away < 1.5) r.eye.copy(this.look); else r.front(1.6, 5, r.eye); T.L += ((g ? 0.6 : this.what === 'ink' ? 0.7 : 0.3) - T.L) * 0.05; T.R = T.L; r.mood.effort = 0.30 + 0.10 * drift(t * 0.4, 7);
    { const s = bite ? 0.5 + 0.5 * Math.min(1, Math.max(-1, Math.sin(t * 0.9 + 0.6) * 2.2)) : 0; r.mood.open = 0.62 * s; r.mood.effort += 0.55 * s; } // he shows his teeth, and what is on them
    r.step(dt);
  }
}

/** A finishing move thrown at nobody and slowly, for whoever wants to see it before having it (the online shop). done: it is over. move: its beats (specials.js). */
export class Finale extends Act {
  begin() { const r = this.r, { x, z, yaw } = this.spot, F = this.opt.move; r.held = false; r.take(x, z, yaw); r.a.style = { ...r.a.style, bounce: 0.4, sway: 0.7 }; this.next = 0; this.done = false; r.b.act = { k: 'special', move: this.opt.id, beats: F.beats, next: 0, sure: true, t: 0, hit: F.beats.at(-1).t, end: F.end, done: false, dmg: 0, opt: {}, dx: 0, dz: 0 }; }
  play(dt) {
    const r = this.r, a = r.b.act; let f = r.foe; r.front(1.6, 4, r.eye);
    if (a) {
      a.t += dt * 0.7; while (this.next < a.beats.length && a.t >= a.beats[this.next].t) this.say('beat', ++this.next);
      const q = a.beats[Math.min(this.next, a.beats.length - 1)]; a.type = q.type; a.rear = q.hand !== 'lead'; a.side = a.rear ? (r.b.lead === 'L' ? 'R' : 'L') : r.b.lead; f = r.thinAir(a.type); r.mood.effort = 0.8;
      if (a.t >= a.end) { r.b.act = null; this.done = true; f.spot = null; }
    } else f.spot = null;
    r.step(dt, f);
  }
}

// ------------------------------------------------------------------------------------------------ the gong, and the winner
/** In front of the gong, gloves up, waiting. hit(point): his straight right goes there; `on('gong')` when it lands. */
export class Strike extends Act {
  begin() { const r = this.r, { x, z, yaw } = this.spot; r.held = false; r.take(x, z, yaw); r.a.style = { ...r.a.style, bounce: 0.35, sway: 0.7, rate: 1.1 }; this.at = V(); this.go = 0; Object.assign(r.air, { rate: 1.8, deep: 0.45 }); Object.assign(r.mood, { effort: 0.4, open: 0, lid: 0.08, pain: 0 }); r.tense.L = r.tense.R = 0.35; }
  get busy() { return this.go > 0; }
  hit(p) { if (this.go) return; this.go = 1; this.at.copy(p); this.r.punch('straight', 'R', 1.5); this.hear('whoosh', 0.5, 0.9, this.r.rig.anchor.head); }
  play(dt) {
    const r = this.r, f = r.foe, b = r.b; if (b.act) b.act.t -= dt * 0.12; const now = r.goes(dt); f.spot = b.act ? this.at : null; r.eye.copy(this.at).setY(1.5); if (!this.go) r.front(1.5, 2, r.eye); r.mood.effort = b.act ? 0.95 : 0.42 + 0.1 * drift(this.t, 1); r.mood.open = b.act ? 0.25 : 0;
    if (now) { r.a.squash[b.act.side] = 0.3; r.a.recoil({ side: b.act.side, type: 'straight', power: 0.7 }); this.say('gong', this.at); } f.rig.anchor.head.copy(r.eye); f.rig.anchor.body.copy(r.eye).setY(1.2); r.step(dt, f);
  }
}
/** Whoever has won everything: both arms to the lamps, then one, then his gloves on his chest, a breath, and again. */
export class Glory extends Act {
  begin() { const r = this.r, { x, z, yaw } = this.spot; r.held = true; this.feet ||= new Feet(r); this.arms ||= new Arms(); r.take(x, z, yaw, UP); this.feet.put(LOOSE); this.i = 0; this.n = 3.2; this.k = 1; this.P0 = newPose(); this.P0.set(HOLD.roar); this.P1 = HOLD.roar; Object.assign(r.air, { rate: 2.4, deep: 0.7 }); Object.assign(r.mood, { effort: 0.7, open: 0.8, lid: 0.1, pain: 0 }); r.tense.L = r.tense.R = 0.85; this.w = 0.2; }
  play(dt) {
    const { r, t } = this, L = [HOLD.roar, HOLD.win, WAIT.chest, HOLD.win, WAIT.half], P = r.P; if ((this.n -= dt) < 0) { this.P0.set(this.now || HOLD.roar); this.i = (this.i + 1) % L.length; this.P1 = L[this.i]; this.k = 0; this.n = 2.6 + this.rnd() * 1.6; r.blink(); } this.k = Math.min(1, this.k + dt / 0.85);
    const now = (this.now ||= newPose()), k = ss(this.k); for (let i = 0; i < now.length; i++) now[i] = lerp(this.P0[i], this.P1[i], k); put(P, UP); mix(P, now, 1, NOFEET); this.w = 0.45 * drift(t * 0.5, 2); lean(P, this.w, this.feet.L, this.feet.R); const y = Math.sin(t * 2.0); for (const c of 'LR') P[CH['han' + c] + 1] += 0.012 * (c === 'L' ? y : Math.sin(t * 2 + 0.8)); P[CH.spn + 1] += 0.06 * drift(t * 0.6, 3);
    const cry = this.i === 0; r.mood.open += ((cry && this.n > 1 ? 0.8 : 0.10) - r.mood.open) * 0.08; r.mood.effort = cry ? 0.75 : 0.35; r.tense.L = r.tense.R = this.P1 === WAIT.chest || this.P1 === WAIT.half ? 0.4 : 0.85; if (this.look && !cry) r.eye.copy(this.look); else { r.front(2.6, 4, r.eye); } r.step(dt);
  }
}
/** On the walkway, his back to whoever is looking: he waits as Idle does, but his eyes are on the ring. */
export class Road extends Idle { step(dt) { super.step(dt, {}); } }
