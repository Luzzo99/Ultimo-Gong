// The double-end ball in the gym: what is seen and heard of fast.js, and the light on the screen.
import * as THREE from 'three';
import { Plain } from './scene.js';
import { grain } from './gear.js';
import { make, POSE } from './poses.js';
import { CH, NCH } from './rig.js';
import { NEAR } from './stage.js';
import { dots, T } from './text.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, t1 = V(), t2 = V(), t3 = V(), t4 = V();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---- the hands ---------------------------------------------------------------------------------------
export const HIT = 0.055, BACK = 0.20; // from the thumb to the leather, and from there to the guard: at eight blows a second each hand still has the time for all of it
/** In front of the ball: square, both hands at the same distance, elbows in. The other two: one hand on the leather, the hip and the shoulder behind it. */
const WAIT = make(POSE.ready, { pel: [0, -0.06, 0], pelR: [0.04, -0.36, 0], spn: [0.15, 0.06, 0], hed: [0.05, 0, 0], claL: [0.04, 0.16], claR: [0.04, 0.14], hanL: [0.110, 0.105, 0.340], dirL: [-0.16, 0.72, 0.68], dorL: [0.75, 0.10, 0.40], polL: [0.45, -1, 0], hanR: [-0.114, 0.102, 0.302], dirR: [0.15, 0.80, 0.56], dorR: [-0.85, 0.10, 0.30], polR: [-0.42, -1, 0], heeL: [0.08, 0], heeR: [0.30, 0] });
const FAR = 0.60, UP = 0.085; // where the knuckles meet the leather, from the middle of the shoulders
const LEFT = make(WAIT, { pel: [0.010, -0.066, 0.030], pelR: [0.06, -0.48, 0], spn: [0.18, -0.14, 0], claL: [0.18, 0.46], hanL: [0.028, UP, FAR], dirL: [0, 0.05, 1], dorL: [0.22, 1, 0], polL: [0.55, -1, 0], hanR: [-0.110, 0.118, 0.286] });
const RIGHT = make(WAIT, { pel: [0, -0.070, 0.038], pelR: [0.07, -0.12, 0], spn: [0.19, 0.26, 0], claR: [0.18, 0.48], hanR: [-0.028, UP, FAR], dirR: [0, 0.05, 1], dorR: [-0.22, 1, 0], polR: [-0.6, -1, 0], heeR: [0.52, 0], hanL: [0.100, 0.130, 0.300] });
for (const P of [LEFT, RIGHT]) for (let i = 0; i < NCH; i++) P[i] -= WAIT[i]; // from here on: only what changes

/** The two fists, each with its own time: out in a flash, back at leisure, and out again from wherever it is. */
export class Fists {
  constructor() { this.pose = WAIT.slice(); this.t = { L: 9, R: 9 }; this.from = { L: 0, R: 0 }; this.w = { L: 0, R: 0 }; this.beat = 0; }
  rest() { for (const s of 'LR') { this.t[s] = 9; this.from[s] = this.w[s] = 0; } this.pose.set(WAIT); }
  throw(s) { this.from[s] = this.t[s] < HIT ? this.from[s] : this.w[s]; if (this.t[s] >= HIT) this.t[s] = 0; }
  /** an: the animator, held in this.pose. at(side, out): where that glove meets the ball, in the world. live: how much he moves while he waits. */
  step(dt, an, at, live = 1) {
    const P = this.pose, south = an.g < 0; P.set(WAIT); this.beat += dt * 8;
    for (const s of 'LR') {
      const own = south ? (s === 'L' ? 'R' : 'L') : s, H = CH['han' + own], D = own === 'L' ? LEFT : RIGHT, t = (this.t[s] += dt), w = (this.w[s] = t < HIT ? lerp(this.from[s], 1, (t / HIT) ** 1.5) : 1 - ss((t - HIT) / BACK)), ph = this.beat + (own === 'L' ? 0 : PI), quiet = (1 - w) * live;
      const home = t > HIT ? Math.sin(PI * clamp((t - HIT) / BACK)) : 0; // coming back it stays low and wide, and leaves the way to the other one
      for (let i = 0; i < NCH; i++) P[i] += D[i] * w; P[H] += (own === 'L' ? 0.055 : -0.055) * home; P[H + 1] += 0.018 * Math.sin(ph) * quiet - 0.045 * home; P[H + 2] += 0.014 * Math.cos(ph) * quiet;
      const m = an.rig.aim[own]; at(s, m.p); m.w0 = ss(t < HIT ? w : w * 1.6 - 0.6); m.t = -dt; // the glove finds the leather whatever his size: the animator lets go of it by itself when nobody asks any more
    }
  }
}

// ---- the ball ----------------------------------------------------------------------------------------
export const BALL = 0.112, FRONT = BALL + 0.030; // its radius, and how far from its middle the knuckles stop: the padding of the glove and the leather, both pressed
/** The leather between its two cords: a weight on a spring, in metres on a body of 1.80 m. x to his right, z towards him. */
export class Leather {
  constructor() { this.p = V(); this.v = V(); this.lag = V(); this.press = 0; this.turn = 0; this.spin = 0; }
  rest() { this.p.set(0, 0, 0); this.v.set(0, 0, 0); this.lag.set(0, 0, 0); this.press = this.spin = this.turn = 0; }
  /** side: the glove; hard: 0..1. */
  hit(side, hard) { const s = side === 'L' ? 1 : -1; this.v.set(s * (0.35 + 0.25 * hard), 0.12, -(1.9 + 1.1 * hard)); this.press = 1; this.spin += s * (3 + 3 * hard); }
  /** meet: a glove is on its way, and the ball comes back to where they meet. */
  step(dt, meet) {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, { p, v } = this, w = 17, still = Math.exp(-h * (meet ? 34 : 4.4)), near = meet ? Math.exp(-h * 38) : 1;
    for (let i = 0; i < n; i++) { v.addScaledVector(p, -w * w * h).multiplyScalar(still); if (p.z > 0.05) v.z -= (p.z - 0.05) * 900 * h; p.addScaledVector(v, h).multiplyScalar(near); }
    this.lag.lerp(p, 1 - Math.exp(-dt * 16)); this.press *= Math.exp(-dt * 20); this.spin *= Math.exp(-dt * 3.5); this.turn += this.spin * dt;
  }
}

/** Pieces that never move apart, in one mesh. */
function weld(parts) {
  const P = [], N = [], I = []; let n = 0;
  for (const [g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) { g.applyMatrix4(new THREE.Matrix4().compose(t1.set(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), t2.set(1, 1, 1))); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + n); n += g.attributes.position.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const RING = 0.265, TOP = 0.98, FLOOR = 0.045, ARC = 54, BEHIND = -0.10; // the lamp round the ball; the hook above it, from its middle; the ring on the floor; pieces of each half of the lamp
const MINE = new THREE.Color('#28d07c'); // the glove that has to begin
const LIT = { red: [2.7, 0.10, 0.06], amber: [2.5, 1.05, 0.05], green: [0.10, 2.5, 0.80] };

/** The ball, its cords and hooks, and the lamp round it. y: how high its middle is. */
function rigMesh(y) {
  const m = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#35322f', metalness: 0.45, roughness: 0.62 }), cyl = (r, h, n = 10) => new THREE.CylinderGeometry(r, r, h, n), x = RING + 0.030;
  const frame = new THREE.Mesh(weld([[cyl(0.012, 4.4 - y), 0, y + TOP + 0.045 + (4.4 - y) / 2, 0], [new THREE.TorusGeometry(0.024, 0.006, 6, 14), 0, y + TOP + 0.022, 0], [cyl(0.15, 0.018, 28), 0, 0.009, 0], [new THREE.TorusGeometry(0.024, 0.006, 6, 14), 0, FLOOR - 0.004, 0],
    [new THREE.BoxGeometry(2 * x + 0.05, 0.022, 0.05), 0, 0.011, BEHIND], ...[1, -1].flatMap((s) => [[cyl(0.014, y + 0.19), s * x, (y + 0.19) / 2, BEHIND], [new THREE.BoxGeometry(0.05, 0.022, 0.34), s * x, 0.011, BEHIND], [new THREE.TorusGeometry(RING, 0.017, 6, 36, 2.45), 0, y, BEHIND - 0.013, 0, 0, s > 0 ? -1.225 : PI - 1.225]])]), steel); frame.castShadow = true;
  // The ball: eight pieces of leather, light seams that show how it swings, a collar at each end.
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b06a2c'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#8e4f1e'; for (let i = 0; i < 8; i += 2) g.fillRect(i * 64, 0, 64, 256);
  for (let i = 0; i < 420; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,214,160,.055)' : 'rgba(30,8,0,.075)'; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 256, 4 + Math.random() * 20, 3 + Math.random() * 9, 0, 0, 7); g.fill(); }
  g.fillStyle = '#2a1409'; for (let i = 0; i < 8; i++) g.fillRect(i * 64 - 2, 0, 4, 256); g.fillStyle = '#f0dcb0'; for (let i = 0; i < 8; i++) for (let j = 20; j < 236; j += 9) { g.fillRect(i * 64 - 7, j, 3, 5); g.fillRect(i * 64 + 4, j, 3, 5); } g.fillStyle = '#23130b'; g.fillRect(0, 0, 512, 20); g.fillRect(0, 236, 512, 20);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const fine = grain().clone(); fine.wrapS = fine.wrapT = THREE.RepeatWrapping; fine.repeat.set(3, 2); fine.needsUpdate = true;
  const P = [[0.004, -1.17], [0.13, -1.16], [0.15, -1.02]]; for (let i = 0; i <= 18; i++) { const a = -1.40 + (2.80 * i) / 18; P.push([Math.cos(a), Math.sin(a) * 1.03]); } P.push([0.15, 1.02], [0.13, 1.16], [0.004, 1.17]);
  const skin = new THREE.MeshStandardMaterial({ map, roughness: 0.40, normalMap: fine, normalScale: new THREE.Vector2(0.3, 0.3) }), ball = new THREE.Mesh(new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a * BALL, b * BALL)), 32), skin); ball.castShadow = true;
  // Both cords in one tube, bent again at every picture.
  const N = 12, M = 5, q = new THREE.BufferGeometry(), I = []; for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = (k * (N + 1) + i) * M + j, b = (k * (N + 1) + i) * M + ((j + 1) % M); I.push(a, b, a + M, b, b + M, a + M); }
  q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * (N + 1) * M * 3), 3).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(2 * (N + 1) * M * 3), 3).setUsage(THREE.DynamicDrawUsage)); q.setIndex(I);
  const cord = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: '#d8c9a4', roughness: 0.8 })); cord.frustumCulled = false; cord.castShadow = true;
  /** bend(p, lag): the cords follow the ball, and their middle comes after it. */
  const bend = (p, lag) => {
    const A = q.attributes.position.array, B = q.attributes.normal.array; let o = 0;
    for (let k = 0; k < 2; k++) {
      const end = k ? FLOOR - y : TOP, r = k ? -1.17 * BALL : 1.17 * BALL, bx = (lag.x - p.x) * 0.55, bz = (lag.z - p.z) * 0.55;
      for (let i = 0; i <= N; i++) { const u = i / N, s = Math.sin(PI * u) * 1.0, cx = lerp(p.x, 0, u) + bx * s, cz = lerp(p.z, 0, u) + bz * s, cy = y + lerp(p.y + r, end, u), w = 0.0062 * (1 + 0.25 * Math.max(0, 0.12 - u) * 8); for (let j = 0; j < M; j++) { const a = (j / M) * PI * 2 * (k ? -1 : 1), nx = Math.cos(a), nz = Math.sin(a); B[o] = nx; A[o++] = cx + nx * w; A[o] = cy; B[o++] = 0; B[o] = nz; A[o++] = cz + nz * w; } }
    }
    q.attributes.position.needsUpdate = q.attributes.normal.needsUpdate = true;
  };
  // The lamp: two halves, one for each hand, with a gap above and below for the cords. One mesh, where the colour of the points says which piece is lit.
  const L = [], tube = 5; for (const s of [1, -1]) { const k = new THREE.TubeGeometry(new (class extends THREE.Curve { getPoint(u, out = V()) { const a = -1.20 + 2.40 * u; return out.set(s * Math.cos(a) * RING, Math.sin(a) * RING, 0); } })(), ARC, 0.0125, tube, false); L.push([k]); }
  const ring = weld(L), col = new Float32Array(ring.attributes.position.count * 3); ring.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage)); ring.deleteAttribute('normal');
  const glass = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), lamp = new THREE.Mesh(ring, glass); lamp.position.set(0, y, BEHIND);
  /** left, right: how much of each half is lit, 0..1, from its middle outwards. (x > 0 is his right: he looks towards -z.) */
  const paint = (left, right) => { let o = 0; for (const k of [right, left]) for (let i = 0; i <= ARC; i++) { const far = Math.abs(i / ARC - 0.5) * 2, c = k > 0 && far <= k + 1e-3 ? 1 : 0.055; for (let j = 0; j <= tube; j++) { col[o++] = c; col[o++] = c; col[o++] = c; } } ring.attributes.color.needsUpdate = true; };
  // What the lamp throws around itself: a halo behind it and a patch on the floor.
  const h = document.createElement('canvas'); h.width = h.height = 128; const e = h.getContext('2d'), gr = e.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [u, a] of [[0, 0.30], [0.35, 0.42], [0.52, 0.62], [0.68, 0.24], [1, 0]]) gr.addColorStop(u, `rgba(255,255,255,${a})`); e.fillStyle = '#000'; e.fillRect(0, 0, 128, 128); e.fillStyle = gr; e.fillRect(0, 0, 128, 128);
  const air = new THREE.MeshBasicMaterial({ ...NEAR, map: new THREE.CanvasTexture(h), side: THREE.DoubleSide, forceSinglePass: true }), halo = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), air), pool = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), air); halo.position.set(0, y, BEHIND - 0.03); pool.rotation.x = -PI / 2; pool.position.set(0, 0.006, 0.1);
  m.add(frame, ball, cord, lamp, halo, pool); m.userData = { ball, skin, bend, glass, paint, air }; paint(1, 1); bend(V(), V()); return m;
}

export class FastScene extends Plain {
  constructor(G) { super(G); this.fists = new Fists(); this.leather = new Leather(); this.mesh = null; this.size = 1; this.pulse = 0; this.gain = 0; this.hard = { L: 0, R: 0 }; this.before = { L: 9, R: 9 }; 
    const p = this.leather.p, w = this.fists.w; this.place = (s, out) => out.set((p.x + (s === 'L' ? -0.028 - 0.034 * w.R : 0.028 + 0.034 * w.L)) * this.size, this.high + p.y * this.size, this.deep + (p.z + FRONT) * this.size); // where that glove meets the leather, wherever it is; two at once keep to their own side of it
  }
  things() { this.mesh ||= rigMesh(1.5); return [this.mesh]; }
  pose() {
    const { A, a, scene } = this.G, r = A.rig, k = r.scale; this.things(); this.size = k; this.fists.rest(); this.leather.rest(); this.was = null; this.shownAt = -1;
    a.hold = this.fists.pose; a.holdD = 0.2; a.place(0, 0.46, PI);
    for (const s of 'LR') { const f = a.feet[s]; Object.assign(r.plant[s], { x: f.x, z: f.z, yaw: f.yaw }); } Object.assign(r.root, { x: 0, z: 0.46, yaw: PI }); r.solve(WAIT); // where his shoulders are in this stance: the ball hangs at the height of his fists, at the end of his arms
    this.high = r.mid.y + UP * k; this.deep = r.mid.z - (FAR + FRONT) * k; const g = this.mesh; g.scale.setScalar(this.high / 1.5); g.position.set(0, 0, this.deep); scene.add(g); this.lights(null, 0);
  }
  leave() { if (this.mesh) this.mesh.removeFromParent(); for (const s of 'LR') this.G.A.gloveMat[s].userData.u.uGlow.value = 0; }

  command(c) { if (c.k === 'punch') this.fists.throw(c.side); }
  event(e, D) {
    const S = this.G.sound, play = (n, o) => { if (S) S.play(n, o); };
    if (e.ev === 'judge') { this.hard[e.note.side] = e.q; if (e.tag === 'red' || e.tag === 'early') { this.G.eye.shake(0.16); this.pulse = 1; play('board', { v: 0.45, r: 0.6 }); } }
    if (e.ev === 'lamp') { this.pulse = 1; if (e.lamp === 'green') { play('tick', { v: 0.8, r: 1.7 }); play('tock', { v: 0.35, r: 1.4 }); } else if (e.lamp === 'red' && D.done) play('tock', { v: 0.6, r: 0.62 }); else if (e.lamp === 'amber') play('tick', { v: 0.35, r: 0.9 }); }
    if (e.ev === 'stop' && e.clean) play('perfect', { v: 0.34 });
  }
  step(D, dt, cue) {
    const { G, fists: F, leather: B, before: was } = this; was.L = F.t.L; was.R = F.t.R; cue.show = false;
    B.step(dt, F.t.L < HIT || F.t.R < HIT); F.step(dt, G.a, this.place, D.lamp === 'green' ? 1 : 0.55);
    for (const s of 'LR') if (F.t[s] >= HIT && was[s] < HIT) this.contact(s, D); this.draw(D, dt);
  }
  contact(s, D) {
    const { G } = this, q = this.hard[s], b = D.b; this.hard[s] = 0.3; this.leather.hit(s, q); G.a.squash[s] = 0.20; G.a.sp.spn.kick(-0.35, (s === 'L' ? 1 : -1) * 0.25, 0);
    if (G.sound) G.sound.play('jab', { v: q >= 1 ? 0.42 : q > 0.3 ? 0.30 : 0.20, r: q > 0.3 ? 1.22 + 0.30 * clamp(b.fill / b.n) : 0.95 }); if (q >= 1) G.fx.cards.put(0, this.place(s, t1), 0.12, [1.7, 1.2, 0.6], 0.07);
  }
  draw(D, dt) {
    const u = this.mesh.userData, B = this.leather, p = B.p, b = u.ball; b.position.set(p.x, 1.5 + p.y, p.z); b.rotation.set(p.z * 1.15, B.turn, -p.x * 1.15, 'ZXY'); b.scale.set(1 + 0.10 * B.press, 1 + 0.06 * B.press, 1 - 0.24 * B.press); u.bend(p, B.lag); this.lights(D, dt);
  }
  /** The lamp: whole on the green, and it burns down with every blow that lands; whole on the red; it trembles on the amber. With a given hand only its half is lit, and its glove. */
  lights(D, dt) {
    const u = this.mesh.userData, lamp = D ? D.lamp : 'red', c = LIT[lamp], b = D && D.b, go = lamp === 'green', left = go ? 1 - b.fill / b.n : 1, only = go && !b.blows ? b.side : 'A', key = go ? Math.round(left * 40) * 3 + (only === 'L' ? 1 : only === 'R' ? 2 : 0) : -1; // the whole lamp is lit on the red and on the amber: only its colour changes
    if (this.was !== key) { this.was = key; u.paint(only === 'R' ? 0 : left, only === 'L' ? 0 : left); }
    this.pulse *= Math.exp(-dt * 7); const k = lamp === 'amber' ? 0.45 + 0.55 * Math.sin((D.t - D.since) * 26) ** 2 : D && D.t < 0 ? 0.35 : 0.80 + 0.5 * this.pulse, glow = (go ? 0.10 + 0.16 * left : 0.15) * k;
    u.glass.color.setRGB(c[0] * k, c[1] * k, c[2] * k); u.air.color.setRGB(c[0] * glow, c[1] * glow, c[2] * glow); u.skin.emissive.setRGB(c[0] * glow * 0.14, c[1] * glow * 0.14, c[2] * glow * 0.14);
    for (const s of 'LR') { const g = this.G.A.gloveMat[s].userData.u, to = go && only === s ? 1.1 : 0; if (to) g.uGlowCol.value.copy(MINE); g.uGlow.value += (to - g.uGlow.value) * (1 - Math.exp(-dt * 24)); }
  }
  look(out) { return out.set(0, this.high, this.deep); }
  camera(P, w) { P(lerp(-2.16, -1.75, w), lerp(1.70, 1.62, w), lerp(1.30, 1.15, w), lerp(0.05, 0.02, w), lerp(1.13, 1.24, w), lerp(-0.08, -0.20, w), lerp(53.5, 42, w)); }
}

// ---- on the screen -----------------------------------------------------------------------------------
const FIST = '<svg viewBox="0 0 48 48"><path d="M14 33c-4-4-6-9-6-15C8 10 13 6 21 6h3c7 0 11 4 11 11v3"/><path d="M35 20c5-3 9 1 7 6l-6 9H14"/><path d="M14 41h22"/></svg>', HALT = '<svg viewBox="0 0 48 48"><path d="M16 5h16l11 11v16L32 43H16L5 32V16z"/><path d="M18 17v14M30 17v14" stroke-width="6"/></svg>', WATCH = '<svg viewBox="0 0 48 48"><path d="M24 6 45 42H3z"/><path d="M24 18v12M24 36v.1" stroke-width="5"/></svg>';
/** One plate under the points: the word and its sign, the blows of the flurry, and the pot. It can be taken away: a station of a circuit lasts less than the screen. */
export function fastGauge(hud) {
  const el = document.createElement('div'), edge = document.createElement('div'); el.className = 'fastg'; edge.className = 'fastedge'; for (const x of [el, edge]) x.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="fword"><span></span><b></b></div><div class="blows"><i></i></div><div class="pot"><b></b><small></small></div>'; hud.root.prepend(edge); hud.root.append(el);
  const [sign, word] = el.querySelector('.fword').children, blows = el.querySelector('.blows'), fill = blows.firstChild, [pot, pace] = el.querySelector('.pot').children, F = T.fast; let turn = -1, had = 0, n = 0, f = -1, shown = '', beat = -1;
  return {
    frame(S) {
      const D = S.station || S, b = D.b; if (!b) return; const lamp = D.t < 0 ? 'wait' : D.lamp;
      if (turn !== D.turn + (D.t < 0 ? -0.5 : 0)) {
        turn = D.turn + (D.t < 0 ? -0.5 : 0); el.className = `fastg ${lamp}`; edge.className = `fastedge ${lamp}`; sign.innerHTML = lamp === 'green' ? FIST : lamp === 'amber' ? WATCH : HALT; word.textContent = lamp === 'green' ? (b.side === 'A' ? (b.twin ? F.again : F.go) : F.with[b.side]) : lamp === 'amber' ? F.wait : lamp === 'wait' ? F.ready : F.stop;
        if (lamp === 'green' && n !== b.want) { n = b.want; blows.style.setProperty('--n', String(n)); }
      }
      const g = lamp === 'green' ? b : D.done || b, k = Math.round((g.fill / g.want) * 200) / 200; if (f !== k) { f = k; fill.style.transform = `scaleX(${Math.min(1, k)})`; }
      if (had !== D.pot) { // it grows, it is paid, it is lost: the class says which
        const how = D.pot > 0 ? 'in' : D.paid > 0 ? 'paid' : 'lost'; pot.parentNode.className = `pot ${how}`; const w = how === 'in' ? `+${dots(D.pot * D.y.mult)}` : how === 'paid' ? `+${dots(D.paid)}` : F.lost; if (shown !== w) { shown = w; pot.textContent = w; } had = D.pot;
      }
      const v = Math.round(D.pace); if (beat !== v) { beat = v; pace.textContent = v ? F.pace(v) : ''; }
    },
    remove() { el.remove(); edge.remove(); },
  };
}
