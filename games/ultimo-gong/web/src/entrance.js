// The way to the ring: before the bell the two boxers come out of their corners and walk to the places where the rules want them. The walk is the one of
// acts.js: here are the line it follows, the way it ends in the guard of the fight, and, on the big nights, the show around it: the hall in the dark, one lamp,
// first the opponent and then the player, each in a shot of his own. bout.js asks for it before every fight; nothing in here knows the rules.
import { CH } from './rig.js';
import { dice, glide, hump, lerp, mix, NOFEET, part, put, REST, Steps, turn, UP, V, Walk } from './acts.js';
import { clamp, smooth as ss } from './moves.js';
import { make } from './poses.js';

const PI = Math.PI, NEVER = 1e9, CORNER = 2.28; // metres from the middle, on both sides: a foot out of the place of the stool
const BEND = 0.52, TAIL = 0.34; // how much of the last turn is already in the line he walks on (radians); how far from its end that is straight again (metres on a body of 1.80 m)
const FILL = 0.5; // of the light that comes from all around in a fight, how much finds him when the lens is near: without it what his own arms shade is a hole in him
const TONE = 0.12; // how much of its light a lamp must get back from a face for a phone to show it by day: a skin that gives back less has a small light of its own, the stronger the more is missing. A stronger lamp would be on all of him, and white trunks burn
const STRIDE = 0.82; // his longest step, in lengths of his leg: with a longer one the hips sink between the two feet and spring up again when the one behind leaves the floor
const BODY = [...NOFEET, ...part(['pel', 3])], HEELS = part(['heeL', 2], ['heeR', 2]), t1 = V(), t2 = V();
/** Both gloves over his head, for the people: close enough together for a phone held upright; the upper arms not far over the level of the shoulders, which go up with them, or they would seem stuck on beside his neck. */
const GREET = make(UP, { spn: [-0.07, 0, 0], hed: [-0.12, 0.08, 0.03], claL: [0.42, 0.02], hanL: [0.36, 0.47, 0.20], dirL: [-0.08, 1, 0.06], dorL: [0.75, 0, -0.65], polL: [1, -0.35, 0.25], claR: [0.39, 0.02], hanR: [-0.37, 0.44, 0.17], dirR: [0.08, 1, 0.04], dorR: [-0.75, 0, -0.65], polR: [-1, -0.4, 0.25] });

/** A line on the floor from one point to another that bends towards the way he has to face at the end: people do not walk straight to a place and then turn round on it.
 *  s: metres along it; before its beginning and after its end it goes on straight. */
export class Way {
  constructor(from, to, bend, tail) {
    const dx = to.x - from.x, dz = to.z - from.z, D = Math.hypot(dx, dz), chord = Math.atan2(dx, dz), left = turn(to.yaw - chord), b = (this.b = Math.sign(left) * Math.min(bend, Math.abs(left)));
    this.n = 48; this.X = new Float64Array(this.n + 1); this.Z = new Float64Array(this.n + 1); this.a = chord; this.length = D;
    for (let i = 0; i < 40; i++) { this.long = this.length - tail; this.run(); const x = this.X[this.n] + Math.sin(this.a + b) * tail, z = this.Z[this.n] + Math.cos(this.a + b) * tail; this.a += turn(chord - Math.atan2(x, z)); this.length *= D / Math.hypot(x, z); }
    this.long = this.length - tail; this.run(); this.x = to.x - this.X[this.n] - Math.sin(this.end) * tail; this.z = to.z - this.Z[this.n] - Math.cos(this.end) * tail; // it is the end that has to be right
  }
  get end() { return this.a + this.b; }
  /** Which way it goes there. */
  yaw(s) { return this.a + this.b * ss(s / this.long); }
  run() { const { X, Z, n, long } = this, h = long / n; for (let i = 1; i <= n; i++) { const y = this.yaw((i - 0.5) * h); X[i] = X[i - 1] + Math.sin(y) * h; Z[i] = Z[i - 1] + Math.cos(y) * h; } }
  /** The point s metres along it and x metres to its left. */
  at(s, x, out) {
    const { X, Z, n, long } = this, u = clamp(s / long) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, y = this.yaw(s), over = s < 0 ? s : Math.max(0, s - long);
    out.x = this.x + lerp(X[i], X[i + 1], f) + Math.sin(y) * over + Math.cos(y) * x; out.z = this.z + lerp(Z[i], Z[i + 1], f) + Math.cos(y) * over - Math.sin(y) * x; return out;
  }
}

/** The walk of acts.js on such a line, and at its end the stance of the fight, exactly where it is wanted: in the last two steps he squares up, the lead foot goes round to its
 *  place, the other one turns on its ball, the hips go with them and the gloves come up. spot: { from: { x, z }, to: { x, z, yaw } }. wait: seconds that he stands in his corner
 *  first; by: seconds after that until he has arrived. how: what his arms do on the way. up: for how long he holds both gloves up for the people before they become a guard.
 *  eye(act): what he looks at. */
export class Entry extends Walk {
  route() {
    const { r, spot, opt } = this, { a, g, k } = r, W = (this.W = new Way(spot.from, spot.to, BEND, TAIL * k)), d = turn(spot.to.yaw - W.end) * g, c = Math.cos(d), n = Math.sin(d), goal = { hip: 0, last: d < -0.2 ? 'R' : '' }; a.hold = null;
    for (const f of 'LR') { const q = a.ideal(g > 0 ? f : f === 'L' ? 'R' : 'L', 0, 0, 0), x = (q.x * g) / k, z = q.z / k; goal[f] = [x * c + z * n, z * c - x * n, q.yaw * g + d]; } // where the footwork of a fight would put them, seen from the line
    this.rest = turn(spot.to.yaw - W.end); this.yaw = W.a; this.at = [spot.from.x, spot.from.z]; const S = (this.S ||= new Steps(r)), most = STRIDE * (r.rig.len.thighL + r.rig.len.shinL), key = `${W.length.toFixed(3)} ${opt.by}`, known = (this.known ||= new Map()); let pace = known.get(key) || opt.pace || 1; // the search is long: what the rehearsal has found is found
    if (opt.by && !known.has(key)) { let best = 9; for (let p = 0.80; p < 1.75; p += 0.025) { S.plan(W.length, p, REST, goal, true, most); const e = Math.abs(S.settle - this.lead() - opt.by); if (e < best) { best = e; pace = p; } } known.set(key, pace); } S.plan(W.length, pace, REST, goal, false, most);
  }
  /** Seconds of the walk that are over in the first picture: he is about to lift his foot. */
  lead() { return Math.max(0, this.S.S[0].off - 0.14); }
  begin() {
    super.begin(); const { S, opt } = this, L = S.S, N = L.length - 1, T = S.T, at = (x) => lerp(this.t0, S.end, x), p = this.plan; this.t0 = this.lead(); this.left = opt.wait || 0; this.kg = 0; this.gone = '';
    this.turnA = L[N - 2].t + 0.10 * T; this.turnZ = L[N].t + 0.40 * T; this.armA = L[N - 1].t - 0.45 * T; this.armZ = S.settle + 0.05; this.down = opt.up ? this.armZ + opt.up : 0; this.side = this.rnd() < 0.5 ? 1 : -1; this.cried = false;
    for (const n of ['raise', 'knock', 'roll', 'drop', 'glance', 'glance2']) p[n] = NEVER; (HOW[opt.how] || HOW.bare)(p, at); this.beats = [0, 0.30, 0.62].map((x) => p.knock + x);
  }
  /** In the first picture he already is what he has to be: nothing is left of the pose from before. */
  start() { super.start(); this.r.a.offT = 9; this.play(1 / 60); return this; }
  /** Until it is his turn he stands where he is and breathes. */
  step(dt) { if (!this.live) return; dt = Math.min(dt, 0.1); if (this.left > 0) this.left -= dt; else this.t += dt; this.play(dt); }
  finale(t, stop, P) {
    const { S, W, r, opt } = this, { a, g } = r, G = r.style.pose, turned = glide((t - this.turnA) / (this.turnZ - this.turnA)), up = glide((t - this.armA) / (this.armZ - this.armA)), kg = (this.kg = this.down ? glide((t - this.down) / 0.75) : up), x = S.X.at(t), s = S.gone(t);
    if (this.down && up > 0) { // he greets one side of the hall and then the other, and each glove goes up once more
      mix(P, GREET, up, NOFEET); const q = t - this.armZ, w = up * (1 - kg), side = this.side * (hump(q, -0.3, 0.6, 0.5) - 0.8 * hump(q, 0.75, 0.7, 0.9)); P[CH.spn + 1] += 0.16 * side * w; P[CH.hed + 1] += 0.10 * side * w;
      for (const [c, at] of [['L', 0.05], ['R', 0.45]]) { const h = hump(q, at, 0.32, 0.12) * w; P[CH['han' + c] + 1] += 0.055 * h; P[CH['cla' + c]] += 0.10 * h; }
    }
    const high = S.rise(t, x, s, P[CH.pelR + 1] * (1 - kg) + this.rest * g * turned + G[CH.pelR + 1] * kg, P[CH.pelR + 2]); W.at(s, x * g, a.base); a.base.yaw = W.yaw(s) + this.rest * turned;
    mix(P, G, kg, BODY); P[CH.pel] = G[CH.pel] * kg; P[CH.pel + 1] = lerp(high, G[CH.pel + 1], kg); P[CH.pel + 2] = G[CH.pel + 2] * kg;
    r.head.w = 1 - kg; r.air.deep = lerp(0.3, 0.1, kg); const cry = this.down ? up * (1 - kg) : 0; r.tense.L = r.tense.R = lerp(0.32, 0.8, cry) * (1 - kg); Object.assign(r.mood, { effort: lerp(lerp(0.45, 0.7, cry), 0.18, kg), open: 0.7 * cry * (1 - ss((t - this.armZ - 0.5) / 0.6)), lid: 0.10 * (1 - kg) });
    if (cry > 0.5 && !this.cried) { this.cried = true; this.say('roar', null); } this.done = t > (this.down ? this.down + 0.8 : this.armZ);
  }
  eyes(t) {
    const { r } = this, q = t - this.armZ; if (this.down && t > this.armZ - 0.35 && t < this.down) { const B = r.a.base, a = B.yaw + (q < 0.65 ? 0.55 : -0.5) * this.side * r.g; r.eye.set(B.x + Math.sin(a) * 6, 3.4, B.z + Math.cos(a) * 6); } else if (this.opt.eye) r.eye.copy(this.opt.eye(this));
  }
  /** Each foot on its own piece of the line: it stays where it fell while the line goes on bending over it. */
  lay() {
    const { S, kg, r } = this, { rig, g, k } = r, P = r.a.P, G = r.style.pose, B = r.a.base; rig.root.x = B.x; rig.root.z = B.z;
    for (const i of [CH.pel, CH.pel + 1, CH.pel + 2, CH.pelR + 1, CH.pelR + 2]) P[i] = r.P[i];
    for (const c of 'LR') {
      const o = S.foot[c], s = g > 0 ? c : c === 'L' ? 'R' : 'L', q = rig.plant[s], F = CH['foo' + c], H = CH['hee' + c], from = S.S[o.on], to = o.air && o.next > 0 ? S.S[o.next] : null; let y = this.stay(from, o, q);
      if (to) { const x = q.x, z = q.z, u = ss((this.now - from.off) / (to.t - from.off)), y2 = this.stay(to, o, q); q.x = lerp(x, q.x, u); q.z = lerp(z, q.z, u); y += (y2 - y) * u; }
      q.yaw = y + o.yaw * g; P[F] = P[F + 1] = P[F + 2] = 0; P[H] = o.pitch + G[H] * kg; P[H + 1] = (o.y - r.boot.ball - (o.pitch < 0 ? Math.sin(-o.pitch) * 0.12 : 0)) / k; r.toe[s] = o.toe;
    }
    r.a.sup.x = r.a.sup.z = 0;
  }
  /** The foot o as if it belonged to footfall q; returns which way the line goes there. */
  stay(q, o, out) { const { W, r } = this, y = W.yaw(q.s), n = Math.sin(y), c = Math.cos(y), l = (o.x - q.x) * r.g, f = o.s - q.s; W.at(q.s, q.x * r.g, t1); out.x = t1.x + n * f + c * l; out.z = t1.z + c * f - n * l; return y; }
  /** Gives him back at his place. cut: the picture changes too, he is in his guard at once; else the fight goes on from the pose of now, and nobody sees where the walk has ended. */
  end(cut = false) {
    if (!this.live) return; const { a, f, now, lid } = this.r, { x, z, yaw } = this.spot.to, { calm, idle } = a, pre = a.pre.slice(), pv = a.pv.slice(), gx = f.gaze.x, gy = f.gaze.y; for (const i of HEELS) { pre[i] = a.P[i]; pv[i] = 0; } super.end(); a.place(x, z, yaw);
    if (!cut) { a.pre.set(pre); a.pv.set(pv); a.key = ''; a.calm = calm; a.idle = idle; f.gaze.x = gx; f.gaze.y = gy; f.set('effort', now.effort); a.blink = (1 - ss((lid - 0.10) / 0.13)) / 1.3; f.set('blink', Math.max(now.lid, a.blink * 1.3)); } // he is seen from near: the eyes too stay where they were, and lids that were coming up go on doing it
  }
}
/** What he does with his arms on the way. at(x): the moment when he has done that part of it. */
const HOW = {
  bare() {},
  knock(p, at) { p.raise = at(0.02); p.knock = p.raise + 0.75; },
  roll(p, at) { p.roll = at(0.10); },
};

/** The show before the bell. P, F: { fighter, animator } of the player and of the other one. on(e): what the game hears of it: { who, what }. Every evening the two of them come in together
 *  while the camera flies down to them; on a big night the hall is dark, one lamp is on whoever walks, and each has a shot of his own. Seconds from the first picture: */
const NIGHT = { fly: 3.1, ready: 5.4 }, BIG = { p: 3.9, face: 7.9, other: 9.7, ready: 11.3 };
export class Entrance {
  constructor({ P, F, seed = 1, on = () => {} }) { // made under the poster: afterwards it only moves what is there
    this.on = on; this.rnd = dice(seed * 4211 + 9); this.big = false; this.ready = NIGHT.ready; this.lamp = null; this.p = this.man('p', P, seed); this.f = this.man('f', F, seed + 17);
  }
  man(who, A, seed) { const act = new Entry({ A, seed, on: (what) => this.on({ who, what }) }); act.r.marks(); return act; }
  /** Once under the poster, because the first time is the slow one: a great evening, and one like any other. gap: how far apart they are going to stand. */
  rehearse(gap) { for (const big of [true, false]) { this.start({ p: { x: 0, z: gap / 2, yaw: PI }, f: { x: 0, z: -gap / 2, yaw: 0 } }, big); this.end(); } }
  /** at: { p, f }, the places of the rules, { x, z, yaw }. */
  start(at, big = false) {
    const L = big ? ['bare', 'roll'] : ['bare', 'knock', 'roll'], how = () => L.splice(Math.floor(this.rnd() * L.length), 1)[0], way = big ? { f: { wait: 0.35, by: 3.05 }, p: { wait: BIG.p + 0.05, by: 2.75, up: 1.9 } } : { p: { by: NIGHT.fly - 0.05 }, f: { by: NIGHT.fly - 0.15 } };
    this.big = big; this.ready = (big ? BIG : NIGHT).ready; this.lamp = big ? { x: 0, z: 0, yaw: 0, side: 1, fill: 0, tone: 0, skin: null } : null;
    for (const who of 'pf') { const act = this[who], other = this[who === 'p' ? 'f' : 'p'].r.rig, c = who === 'p' ? CORNER : -CORNER; act.spot = { from: { x: c, z: c }, to: at[who] }; act.opt = { how: how(), eye: () => other.anchor.head, ...way[who] }; act.start(); }
  }
  /** The eye, t seconds into the show; w: 0 a tall screen, 1 a wide one. Returns the name of the shot. */
  shoot(t, w, e) {
    if (this.big) return t < BIG.p ? this.walk('f', t / BIG.p, w, e) : t < BIG.face ? this.walk('p', (t - BIG.p) / (BIG.face - BIG.p), w, e) : t < BIG.other ? this.face('f', (t - BIG.face) / (BIG.other - BIG.face), w, e) : this.face('p', (t - BIG.other) / (BIG.ready - BIG.other), w, e);
    if (t > NIGHT.fly) return this.face('f', (t - NIGHT.fly) / (NIGHT.ready - NIGHT.fly), w, e);
    // From above the crowd down behind the player. On a tall screen it starts over his corner: from the side the two of them would be out of the picture. One start or the other, and none between them: from there a
    // column of the market would pass before the lens.
    const u = ss(t / NIGHT.fly), wide = w >= 0.5, a = lerp(wide ? 2.5 : 1.02, lerp(0.21, 0.35, w), u), r = lerp(wide ? 8.2 : 9.8, lerp(3.85, 3.1, w), u); t1.set(Math.sin(a) * r, lerp(lerp(5.2, 5.4, w), lerp(1.85, 1.75, w), u), Math.cos(a) * r);
    t2.set(lerp(lerp(0.5, 0, w), 0, u), lerp(lerp(0, 1.6, w), lerp(1.12, 1.15, w), u), lerp(lerp(0.7, 0, w), lerp(-1.0, -1.1, w), u)); e.aim(t1, t2, lerp(lerp(54, 58, w), lerp(52, 38, w), u)); e.cut(); return 'flight';
  }
  /** From the middle of the ring, low, as on television: he comes towards the lens and it gives way before him, always more than two steps away. It ends in front of his place: for whoever is in guard at the height
   *  of his eyes and on the side of the rear glove, for whoever greets the people low, with both gloves in the picture. On a wide screen he keeps to the side where his name is not. */
  walk(who, q, w, e) {
    const act = this[who], m = who === 'p' ? 1 : -1, { a, k, g } = act.r, B = a.base, { from, to } = act.spot, up = !!act.opt.up, n = Math.sin(to.yaw), c = Math.cos(to.yaw), u = ss((q - 0.04) / 0.80), v = ss((q - 0.34) / 0.50), x = -g * (up ? 0.95 : 0.80), d = up ? 2.5 : 2.15, s = 1 - 2.95 / Math.hypot(from.x, from.z);
    t1.set(lerp(from.x * s, to.x + x * c + d * n, u), lerp(0.62, up ? 0.60 : 1.42 * k, v), lerp(from.z * s, to.z - x * n + d * c, u)); const dx = B.x - t1.x, dz = B.z - t1.z, o = (-m * w * lerp(0.55, up ? 0.45 : 0.36, u) + (up ? 0 : g * 0.10 * v)) / Math.hypot(dx, dz);
    t2.set(B.x - dz * o, lerp(lerp(0.96, 1.06, w), up ? lerp(1.40, 1.50, w) : 1.32, v) * k, B.z + dx * o); e.aim(t1, t2, lerp(lerp(48, 44, w), up ? lerp(50, 42, w) : lerp(42, 33, w), v)); this.light(act.r, v); return 'walk ' + who;
  }
  /** A face from near, over his gloves and from the side of the rear one: from the other the lead glove would be in the way. The second face is seen from the same side of the ring as the first, or two who look at each
   *  other would both look the same way: if that is the side of his lead glove, less from the side and more from above. On a wide screen each keeps to his half, where the name of the other one is not,
   *  and the lens goes straight to him instead of turning to his front: what is behind him, the board of the hall with his name, stays in the picture. */
  face(who, q, w, e) {
    const act = this[who], { r } = act, h = r.rig.anchor.head, y = act.spot.to.yaw, n = Math.sin(y), c = Math.cos(y), s = who === 'p' ? this.f.r.g : -r.g, lead = s === r.g, X = lead ? 0.50 : 0.62, Y = lead ? 0.07 : -0.03, on = Math.min(1, w * 1.5), x = s * lerp(X, lerp(0.30, X * 0.83, on), q), d = lerp(1.75, 1.45, q); t1.set(h.x + x * c + d * n, h.y + lerp(Y, lerp(Y + 0.05, (Y + 0.10) * 0.83 - 0.10, on), q), h.z - x * n + d * c); const dx = h.x - t1.x, dz = h.z - t1.z, o = ((who === 'p' ? -0.16 : 0.16) * on) / Math.hypot(dx, dz); t2.set(h.x - dz * o, h.y - lerp(0.15, 0.10, w), h.z + dx * o); e.aim(t1, t2, lerp(38, 30, w));
    if (this.big) this.light(r, 1, -s); return 'face ' + who;
  }
  /** The lamp is on him, from over the shoulder of the camera. near: how near the lens is, 0 to 1; side: over which shoulder, 1 the right one: where his face looks. A very dark skin gives back a tenth of
   *  what a light one does: near the lens a small light finds his face as well, and nothing that he wears. */
  light(r, near, side = 1) {
    const L = this.lamp, B = r.a.base, u = r.f.skinMat.userData.u, s = u.uSkin?.value;
    L.x = B.x; L.z = B.z; L.yaw = Math.atan2(t1.x - B.x, t1.z - B.z); L.side = side; L.fill = FILL * near; L.skin = u.uLit; L.tone = s ? Math.max(0, TONE / (0.2126 * s.x ** 2.2 + 0.7152 * s.y ** 2.2 + 0.0722 * s.z ** 2.2) - 1) * near : 0;
  }
  /** One picture of whoever is still led by his act. False: he has arrived, and the fight has him. */
  leads(an, dt) { const act = this.p.r.a === an ? this.p : this.f; if (!act.live) return false; act.step(dt); if (act.done) act.end(); return true; }
  led(an) { return this.p.live && this.p.r.a === an ? true : this.f.live && this.f.r.a === an; }
  /** All over: true when somebody was still on his way. */
  end() { const on = this.p.live || this.f.live; this.p.end(true); this.f.end(true); return on; }
}
