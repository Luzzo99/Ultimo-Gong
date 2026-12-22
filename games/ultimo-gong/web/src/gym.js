// The gym between fights: title scene, menus with the boxer in view, the four exercises and Ada's two lessons.
// Exercises take their timing from drills.js; the second lesson is a real fight led by a script, spar.js.
import * as THREE from 'three';
import { Arena } from './arena.js';
import { Fighter } from './fighter.js';
import { Animator } from './anim.js';
import { Eye } from './bout.js';
import { Fx, shine, signal } from './fx.js';
import { ADA } from './looks.js';
import { grain } from './gear.js';
import { make, POSE } from './poses.js';
import { CH } from './rig.js';
import { Drill, LAND } from './drills.js';
import { PUNCH } from './sim.js';
import { Follow, frame, hand } from './camera.js';
import { ahead } from './feet.js';
import { isDodge, turnOf } from './moves.js';
import { newPair, watch } from './pair.js';
import { obey, Spar } from './spar.js';

const fine = (k) => { const t = grain().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(k, k); t.needsUpdate = true; return t; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const t1 = V(), t2 = V(), t3 = V();
/** Just enough of a boxer for the animator. */
const doll = (who, south) => ({ who, act: null, guardOn: false, guardLow: false, stun: 0, open: 0, counter: 0, st: 100, stMax: 100, lead: south ? 'R' : 'L', south: !!south });

// Ada's mitts, one pose per punch and side. s = +1: her left mitt (channel L).
const UP = { pel: [0, -0.05, 0], pelR: [0.02, -0.18, 0], spn: [0.10, 0.02, 0], hed: [0.06, 0, 0], heeR: [0.1, 0] };
const PAD = {
  rest: (s) => ({ han: [0.23 * s, 0.06, 0.36], dir: [-0.10 * s, 1, 0.05], dor: [0.15 * s, -0.1, -1], pol: [0.6 * s, -1, 0] }),
  straight: (s) => ({ han: [0.21 * s, 0.16, 0.42], dir: [-0.05 * s, 1, -0.10], dor: [0.05 * s, -0.1, -1], pol: [0.6 * s, -1, 0] }),
  hook: (s) => ({ han: [0.16 * s, 0.14, 0.42], dir: [-0.05 * s, 1, 0.12], dor: [-1 * s, 0, -0.30], pol: [0.7 * s, -1, 0] }),
  upper: (s) => ({ han: [0.18 * s, 0.05, 0.42], dir: [-0.35 * s, 0.05, 1], dor: [0, 1, -0.15], pol: [0.9 * s, -0.5, 0] }),
  body: (s) => ({ han: [0.17 * s, -0.24, 0.36], dir: [-0.55 * s, 0.75, 0.10], dor: [0, 0, -1], pol: [1 * s, -0.5, -0.2] }),
};
const pads = (l, r) => { const a = PAD[l](1), b = PAD[r](-1); return make(POSE.ready, { ...UP, hanL: a.han, dirL: a.dir, dorL: a.dor, polL: a.pol, hanR: b.han, dirR: b.dir, dorR: b.dor, polR: b.pol, claL: [0.04, 0.2], claR: [0.04, 0.2] }); };
const POSES = {}; for (const a in PAD) for (const b in PAD) POSES[a + b] = pads(a, b);
const IDLE = make(POSE.ready, { ...UP, pel: [0, -0.015, 0], spn: [0.04, 0.02, 0], claL: [-0.08, 0], claR: [-0.08, 0], hanL: [0.24, -0.42, 0.10], dirL: [0.05, -1, 0.25], dorL: [1, 0, 0.1], polL: [0.6, 0, -1], hanR: [-0.24, -0.42, 0.10], dirR: [-0.05, -1, 0.25], dorR: [-1, 0, 0.1], polR: [-0.6, 0, -1] });
const HANDS = make(POSE.ready, { pel: [0, -0.03, 0], pelR: [0, 0, 0], spn: [0.05, 0, 0], hed: [0.05, 0, 0], claL: [-0.12, -0.04], claR: [-0.12, -0.04], hanL: [0.35, -0.40, 0.22], dirL: [0.75, -0.05, 0.66], dorL: [0.2, 0.9, 0], polL: [-0.05, -0.8, -1], hanR: [-0.35, -0.40, 0.22], dirR: [-0.75, -0.05, 0.66], dorR: [-0.2, 0.9, 0], polR: [0.05, -0.8, -1], heeL: [0.25, 0], heeR: [0.25, 0], fooL: [-0.05, -0.16, 0.25], fooR: [0.05, 0.14, 0.85] });

/** The gong of the title: real metal, free to swing. */
function gongMesh() {
  const P = [[0.001, 0.075], [0.10, 0.072], [0.17, 0.058], [0.21, 0.026], [0.25, 0.018], [0.41, 0.022], [0.425, 0.034], [0.44, 0.022], [0.60, 0.016], [0.615, 0.026], [0.63, 0.014], [0.80, 0.0], [0.845, -0.012], [0.865, -0.04], [0.865, -0.13], [0.84, -0.13]].map(([x, y]) => new THREE.Vector2(x, y));
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#d99a36'; g.fillRect(0, 0, 1024, 256);
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 256; const h = bc.getContext('2d'); h.fillStyle = '#888'; h.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 1500; i++) { // hammer marks: rounder towards the rim, where the texture is stretched less
    const x = Math.random() * 1024, y = 20 + Math.random() * 190, r = 7 + Math.random() * 8, k = 0.35 + 0.65 * (1 - y / 256);
    for (const [q, a, c2] of [[h, 0.20, Math.random() < 0.5 ? '#000' : '#fff'], [g, 0.07, Math.random() < 0.5 ? '#ffe2a0' : '#5a2c06']]) { const gr = q.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c2); gr.addColorStop(1, 'transparent'); q.globalAlpha = a; q.fillStyle = gr; q.beginPath(); q.ellipse(x, y, r, r * k, 0, 0, 7); q.fill(); q.globalAlpha = 1; }
  }
  g.fillStyle = 'rgba(70,28,4,.45)'; for (const [y, w] of [[0, 20], [92, 5], [140, 5], [206, 60]]) g.fillRect(0, y, 1024, w);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping;
  const bump = new THREE.CanvasTexture(bc); bump.wrapS = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map, metalness: 0.55, roughness: 0.36, side: THREE.DoubleSide, bumpMap: bump, bumpScale: 2.2, emissive: '#7a3f0c', emissiveIntensity: 0.35, emissiveMap: map });
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(P, 72), m); mesh.rotation.x = PI / 2; mesh.position.y = -1.08; mesh.castShadow = mesh.receiveShadow = true;
  const pivot = new THREE.Group(); pivot.position.set(0, 2.53, -9.3); pivot.add(mesh);
  const rope = new THREE.MeshStandardMaterial({ color: '#7a1a1a', roughness: 0.9 });
  for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 6), rope); r.position.set(s * 0.52, -0.22, -0.06); r.rotation.z = s * 0.35; pivot.add(r); }
  return pivot;
}
function bagMesh() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#7d1a1c'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,190,150,.030)' : 'rgba(20,0,0,.07)'; g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 512, 8 + Math.random() * 40, 5 + Math.random() * 16, 0, 0, 7); g.fill(); }
  g.fillStyle = '#17120f'; g.fillRect(0, 0, 1024, 44); g.fillRect(0, 470, 1024, 42);
  g.fillStyle = '#e9dfc8'; g.font = '104px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [256, 768]) { g.fillText('ULTIMO', x, 180); g.fillText('GONG', x, 290); }
  g.fillStyle = 'rgba(185,160,120,.8)'; for (const x of [0, 512]) for (const y of [350, 398]) g.fillRect(x + 210, y, 92, 30); // tape
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const P = [[0.001, -0.66], [0.13, -0.66], [0.178, -0.63], [0.19, -0.58], [0.194, 0], [0.19, 0.58], [0.178, 0.63], [0.13, 0.66], [0.001, 0.66]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(P, 40), uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, clamp((pos.getY(i) + 0.62) / 1.24, 0.01, 0.99));
  const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.42, normalMap: fine(5), normalScale: new THREE.Vector2(0.28, 0.28) })); b.rotation.y = PI / 2; b.castShadow = b.receiveShadow = true;
  const pivot = new THREE.Group(); pivot.position.y = 3.4; const body = new THREE.Group(); body.position.y = -2.12; body.add(b); pivot.add(body);
  const steel = new THREE.MeshStandardMaterial({ color: '#8b867c', metalness: 0.9, roughness: 0.35 });
  const link = new THREE.TorusGeometry(0.030, 0.008, 5, 10); const chain = new THREE.InstancedMesh(link, steel, 40), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1.35, 1);
  for (let i = 0; i < 40; i++) chain.setMatrixAt(i, m.compose(t1.set(0, -1.30 + i * 0.062, 0), q.setFromEuler(e.set(0, i % 2 ? PI / 2 : 0, 0)), one));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4, s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.25, 5), steel); s.position.set(Math.cos(a) * 0.07, -1.37, Math.sin(a) * 0.07); s.rotation.set(Math.sin(a) * -0.6, 0, Math.cos(a) * 0.6); pivot.add(s); }
  pivot.add(chain); pivot.userData = { body, skin: b };
  return pivot;
}
/** Jump rope: a tube whose points are recomputed every frame. */
class Rope {
  constructor() {
    this.n = 40; this.m = 6; const g = (this.g = new THREE.BufferGeometry()), I = [];
    this.P = new Float32Array((this.n + 1) * this.m * 3); this.N = new Float32Array(this.P.length);
    for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m; j++) { const a = i * this.m + j, b = i * this.m + ((j + 1) % this.m); I.push(a, b, a + this.m, b, b + this.m, a + this.m); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e9dfc8', roughness: 0.6, emissive: '#5a4a30', emissiveIntensity: 0.5, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.c = [...Array(this.n + 1)].map(() => V());
  }
  /** a, b: hands. turn 0..1, 0 = under the feet, moving backwards under and forwards over the head. */
  set(a, b, turn, yaw) {
    const th = turn * PI * 2, sy = -Math.cos(th), sz = -Math.sin(th), low = Math.min(a.y, b.y) - 0.012, R = sy < 0 ? low : lerp(low, 1.04, sy), fz = Math.cos(yaw), fx = Math.sin(yaw);
    for (let i = 0; i <= this.n; i++) { const u = i / this.n, k = Math.sin(PI * u) ** 0.62; this.c[i].lerpVectors(a, b, u); this.c[i].y += sy * R * k; this.c[i].x += fx * sz * 0.92 * k; this.c[i].z += fz * sz * 0.92 * k; }
    for (let i = 0; i <= this.n; i++) {
      t1.subVectors(this.c[Math.min(this.n, i + 1)], this.c[Math.max(0, i - 1)]).normalize(); t2.set(fx, 0.01, fz).cross(t1).normalize(); t3.crossVectors(t1, t2);
      for (let j = 0; j < this.m; j++) { const w = (j / this.m) * PI * 2, x = Math.cos(w), y = Math.sin(w), o = (i * this.m + j) * 3; for (let q = 0; q < 3; q++) { const nn = t2.getComponent(q) * x + t3.getComponent(q) * y; this.N[o + q] = nn; this.P[o + q] = this.c[i].getComponent(q) + nn * 0.0065; } }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

/** Where the feet have to go: a ring of light on the floor with a glow rising from it. */
function markMesh() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#000'); q.addColorStop(0.6, '#3a2408'); q.addColorStop(1, '#c98a2a'); g.fillStyle = q; g.fillRect(0, 0, 4, 64);
  const lit = (o) => new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o }), m = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.235, 0.29, 44), lit({ opacity: 0.95 })), disc = new THREE.Mesh(new THREE.CircleGeometry(0.235, 44), lit({ opacity: 0.22 })), glow = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.85, 40, 1, true), lit({ map: new THREE.CanvasTexture(c), opacity: 0.75 }));
  ring.rotation.x = disc.rotation.x = -PI / 2; ring.position.y = 0.014; disc.position.y = 0.012; glow.position.y = 0.43; m.add(ring, disc, glow); m.userData = { ring, glow }; m.visible = false; return m;
}
/** The size of the ring, taped on the floor of the gym. */
function tapeMesh() {
  const m = new THREE.Group(), k = 2.98, mat = new THREE.MeshStandardMaterial({ color: '#d9cdb2', roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [x, z, w, d] of [[0, k, 2 * k + 0.06, 0.06], [0, -k, 2 * k + 0.06, 0.06], [k, 0, 0.06, 2 * k - 0.06], [-k, 0, 0.06, 2 * k - 0.06]]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); t.rotation.x = -PI / 2; t.position.set(x, 0.004, z); t.receiveShadow = true; m.add(t); }
  return m;
}

export class Gym {
  constructor(stage, { sound, set, on }) {
    Object.assign(this, { stage, sound, set, on: on || (() => {}) });
    this.scene = new THREE.Scene();
    this.arena = new Arena('palestra', stage);
    this.eye = new Eye(stage.aspect);
    this.fx = new Fx(this.scene, { blood: false, tier: stage.tier });
    this.gong = gongMesh(); this.bag = bagMesh(); this.rope = new Rope();
    this.arena.group.add(this.gong);
    this.swing = 0; this.swingV = 0; this.hum = 0;
    this.C = new Fighter('ada', ADA, { level: 1, hairLayers: stage.tier ? 8 : 6 });
    this.b = new Animator(this.C, { seed: 3 }); this.b.style = { ...this.b.style, bounce: 0.25, sway: 0.7, rate: 1.1 };
    this.fb = doll('f');
    this.name = ''; this.t = 0; this.stopT = 0; this.timers = []; this.spot = { rig: { anchor: { head: V(), body: V() }, scale: 1 }, guardK: 0, lowK: 0, spot: V() };
    this.bagX = 0; this.bagV = 0; this.drill = null; this.lesson = null; this.spar = null; this.turnY = 0;
    this.pair = newPair(); this.dyn = new Follow(); this.lamp = 0; this.mark = markMesh(); this.tape = tapeMesh();
  }
  later(t, f) { this.timers.push({ t, f }); }

  /** Shows this boxer. Only gear changes keep the same body. */
  player(p) {
    const key = p.id + (p.south ? 'S' : '');
    if (this.key === key) { this.A.dress(p.look); this.fx.setColors(p.look.gloves.main, ADA.gloves.palm); return; }
    if (this.A) this.A.dispose();
    this.key = key; this.A = new Fighter(p.id, p.look, { level: 1, hairLayers: this.stage.tier ? 9 : 6 }); this.a = new Animator(this.A, { south: p.south, seed: 1 }); this.fa = doll('p', p.south);
    this.scene.add(this.A.group); this.fx.setColors(p.look.gloves.main, ADA.gloves.palm);
    this.pose();
  }
  enter() { this.arena.enter(this.scene); this.arena.lights(1); this.arena.dim = 1; Object.assign(this.stage.fx, { vignette: 0.72, zoom: 0, shift: 0, flash: 0, fade: 1 }); }
  leave() { this.arena.leave(); this.drill = this.lesson = this.spar = null; }

  /** name: title, hub, create, locker, or an exercise. cut = jump instead of gliding. */
  view(name, { cut = false, slot = '' } = {}) {
    const was = this.name; this.name = name; this.slot = slot; this.vt = 0; this.cutNext = cut || !was || (was === 'title') !== (name === 'title');
    if (was !== name) this.pose();
  }
  /** Puts everybody where the current view wants them. */
  pose() {
    if (!this.A) return;
    const n = this.name, a = this.a, b = this.b, facing = n === 'mitts' || n === 'dodge' || n === 'lesson' || n === 'bag' || n === 'camera';
    if (n === 'legs' && this.spar) return this.poseLegs();
    this.timers.length = 0; this.fa.act = this.fb.act = null; this.fa.guardOn = false; a.hold = null; a.hop = 0; b.hold = IDLE; b.holdD = 0.3; this.nextMove = 1.5;
    this.scene.remove(this.C.group, this.bag, this.rope.mesh, this.mark, this.tape); b.spot = null;
    if (n === 'title') a.place(-0.46, -8.50, PI - 0.30);
    else if (facing) a.place(0, n === 'bag' ? 0.28 : 0.60, PI);
    else a.place(0, 0, n === 'rope' ? 0 : -0.12);
    if (n === 'mitts' || n === 'dodge' || n === 'lesson') { b.place(0.11 * (this.fa.south ? -1 : 1), -0.60, 0); b.hold = POSES.restrest; this.scene.add(this.C.group); }
    if (n === 'camera') { a.place(0, 0.64, PI); b.place(0, -0.64, 0); b.hold = null; this.scene.add(this.C.group); }
    if (n === 'hub') { b.place(this.wide > 0.6 ? 0.95 : 0.62, -1.35, -0.32); this.scene.add(this.C.group); }
    if (n === 'bag') { this.bag.position.set(0, 3.4, -0.62); this.scene.add(this.bag); this.bagX = this.bagV = 0; }
    if (n === 'rope') { a.hold = HANDS; a.holdD = 0.2; this.scene.add(this.rope.mesh); }
    if (n === 'create' || n === 'locker') a.hold = n === 'create' ? 'pose' : null;
    a.update(1 / 60, this.fa, null); b.update(1 / 60, this.fb, null);
  }
  get wide() { return clamp((this.stage.aspect - 0.55) / 1.1); }

  // ---- things that happen ---------------------------------------------------------------
  throwAt(f, type, side, spot, hit = LAND, opt = {}) {
    f.act = { k: 'punch', type, side, rear: side !== f.lead, t: 0, hit, end: hit + PUNCH[type].lead.rec * (opt.rec || 0.9), done: false, opt, feint: false };
    if (spot) this.spot.spot.copy(spot);
    return f.act;
  }
  strikeGong(k = 1) { this.swingV -= 2.6 * k; this.hum = 1; this.eye.shake(0.55 * k); this.fx.impact(t1.set(-0.18, 1.46, -9.10), t2.set(0, 0.2, 1), 0.9, { special: true }); this.stage.fx.flash = 0; }
  /** Title: the boxer hits the gong, then `done`. */
  ring(done) {
    if (this.name !== 'title' || this.ringing) return;
    this.ringing = true;
    const south = this.fa.south;
    this.throwAt(this.fa, 'straight', south ? 'L' : 'R', t1.set(-0.20, 1.45, -9.11), 0.26, { rec: 1.6 });
    this.later(0.255, () => { this.strikeGong(); this.stopT = 0.09; this.on({ ev: 'gong' }); });
    this.later(1.55, () => { this.ringing = false; if (done) done(); });
  }
  start(kind, seed) { this.view(kind, { cut: true }); this.drill = new Drill(kind, { seed, south: this.fa.south }); this.pending = null; }
  stop() { this.drill = this.lesson = this.spar = null; this.b.spot = null; for (let i = 0; i < 4; i++) this.fx.cue(i, t1, 0, 'n', 0); for (const s of 'LR') this.C.gloveMat[s].userData.u.uGlow.value = 0; }

  /** Where the glove has to land on Ada's mitt for this punch. */
  mittSpot(type, side, out) {
    const p = this.C.rig.anchor['fist' + (side === 'L' ? 'R' : 'L')], s = side === 'L' ? -1 : 1, y = this.a.base.yaw, c = Math.cos(y), n = Math.sin(y); // s: his left or right
    out.copy(p);
    if (type === 'hook') { out.x -= c * s * 0.095; out.z += n * s * 0.095; } else if (type === 'upper') out.y -= 0.095; else { out.x -= n * 0.090; out.z -= c * 0.090; }
    if (type !== 'upper') out.y -= 0.035;
    return out;
  }
  /** Player commands, already filtered by main. */
  command(c) {
    if (!this.A) return;
    if (this.spar) { if (this.spar.s && this.spar.s.tap && c.k === 'punch') this.spar.tap(); else obey(this.spar.m, c, this.dyn.az); return; }
    if (c.long || c.k === 'move') return; // here the feet stay where they are, and the longer slip is still the same one
    const f = this.fa, n = this.name;
    if (c.k === 'guard') f.guardOn = c.on && n !== 'rope' && n !== 'bag';
    if (c.k === 'slip' && (n === 'dodge' || n === 'lesson')) { if (!f.act || f.act.t > 0.2) f.act = { k: 'slip', dir: c.dir, t: 0, end: 0.46 }; if (this.sound) this.sound.play('swish', { v: 0.35 }); }
    if (this.lesson) return this.lessonCommand(c);
    const D = this.drill; if (!D) return;
    const note = D.next, used = D.command(c);
    if (c.k !== 'punch' || n === 'rope') return;
    // The punch is always thrown; it lands on the target when it answers a note.
    const spot = n === 'bag' ? t1.set(c.side === 'L' ? -0.05 : 0.05, c.type === 'body' ? 1.10 : 1.38, -0.62 + 0.29) : n === 'mitts' ? this.mittSpot(note && used ? note.type : c.type, c.side, t1) : null;
    if (n !== 'dodge') { const a = this.throwAt(f, c.type, c.side, spot, c.type === 'straight' ? LAND : LAND + 0.05); if (this.sound) this.sound.play('whoosh', { v: 0.22, at: 0.05 }); if (used && note.q > 0) this.later(a.hit, () => this.contact(note, c)); }
  }
  contact(note, c) {
    const p = this.a.rig.anchor['fist' + c.side], strong = note.q >= 1, s = c.side === 'L' ? 1 : -1;
    this.a.squash[c.side] = 0.25; this.eye.shake(strong ? 0.30 : 0.16); this.stopT = strong ? 0.045 : 0.02;
    if (this.name === 'bag') { this.bagV += strong ? 1.6 : 1.0; this.bag.userData.twist = (this.bag.userData.twist || 0) + s * 0.10; this.fx.impact(p, t2.set(0, 0.3, -1), strong ? 0.75 : 0.4, { wet: 0.8 }); if (this.sound) this.sound.play(strong ? 'heavy' : 'body', { v: strong ? 0.75 : 0.5, room: 0.25 }); } else {
      this.fx.block(p, strong ? 12 : 5); if (strong) this.fx.cards.put(1, p, 0.09, [1.5, 1.0, 0.4], 0.22, { grow: 2 });
      this.b.sp.spn.kick(-1.2, (c.side === 'L' ? -1 : 1) * 1.6, 0); if (this.sound) this.sound.play('block', { v: strong ? 0.9 : 0.55, r: strong ? 1.25 : 1.05, room: 0.25 });
    }
    this.on({ ev: 'contact', strong });
  }

  // ---- Ada's first lesson --------------------------------------------------------------------
  startLesson() { this.view('lesson', { cut: true }); this.lesson = { i: -1, wait: 0 }; this.lessonNext(); }
  static STEPS = [
    { id: 'hello', tap: true }, { id: 'jab', want: ['straight', 'L'] }, { id: 'cross', want: ['straight', 'R'] }, { id: 'upper', want: ['upper', 'R'] }, { id: 'hook', want: ['hook', 'L'] }, { id: 'body', want: ['body', 'R'] },
    { id: 'guard', foe: ['straight', 'L'], guard: true }, { id: 'slip', foe: ['straight', 'R'], dir: 1 }, { id: 'slipB', foe: ['straight', 'L'], dir: -1 }, { id: 'bye', tap: true },
  ];
  lessonNext() {
    const L = this.lesson; if (!L) return;
    L.i++; const s = Gym.STEPS[L.i];
    if (!s) { this.lesson = null; this.on({ ev: 'lessonEnd' }); return; }
    L.s = s; L.ok = false; L.t = 0; L.throwAt = 1.5; L.slip = null;
    if (s.want) this.b.hold = POSES[s.want[1] === 'R' ? s.want[0] + 'rest' : 'rest' + s.want[0]]; else this.b.hold = s.foe ? POSES.restrest : s.tap ? IDLE : POSES.restrest;
    this.on({ ev: 'lesson', id: s.id, step: s, i: L.i, n: Gym.STEPS.length });
  }
  lessonTap() { const L = this.lesson; if (this.spar) return this.spar.tap(); if (L && L.s.tap && L.t > 0.35) this.lessonNext(); }
  lessonCommand(c) {
    const L = this.lesson, s = L.s, f = this.fa;
    if (s.tap) { if (c.k === 'punch' || c.k === 'special') this.lessonTap(); return; }
    if (c.k === 'punch') {
      const right = s.want && s.want[0] === c.type && s.want[1] === c.side;
      const a = this.throwAt(f, c.type, c.side, this.mittSpot(c.type, c.side, t1), c.type === 'straight' ? LAND : LAND + 0.06);
      if (this.sound) this.sound.play('whoosh', { v: 0.22, at: 0.05 });
      if (s.want && !L.ok) { if (right) { L.ok = true; this.later(a.hit, () => { this.contact({ q: 1 }, c); this.on({ ev: 'lessonOk' }); }); this.later(1.0, () => this.lessonNext()); } else this.on({ ev: 'lessonWrong' }); }
    }
    if (c.k === 'slip') L.slip = { t: this.t, dir: c.dir };
  }
  lessonStep(dt) {
    const L = this.lesson, s = L.s, b = this.fb; L.t += dt;
    if (!s.foe || L.ok) return;
    if (!b.act && L.t > L.throwAt) { this.b.hold = null; this.throwAt(b, s.foe[0], s.foe[1], null, 1.25, { tell: 1.25 }); L.hitAt = this.t + 1.25; L.throwAt = 1e9; }
    if (L.hitAt && this.t >= L.hitAt) {
      const sl = L.slip, d = sl ? L.hitAt - sl.t : 9; L.hitAt = 0;
      const ok = s.guard ? this.fa.guardOn : d >= 0.04 && d <= 0.36 && sl.dir === s.dir;
      if (ok) { L.ok = true; if (s.guard) { this.fx.block(this.C.rig.anchor['fist' + s.foe[1]], 8); this.a.react({ ev: 'block', power: 0.4, side: s.foe[1] }); if (this.sound) this.sound.play('block', { v: 0.8 }); } else { this.fx.perfect(this.A.rig.anchor.head); if (this.sound) this.sound.play('perfect', { v: 0.6 }); } this.on({ ev: 'lessonOk' }); this.later(1.1, () => this.lessonNext()); } else { this.a.react({ ev: 'hit', type: 'straight', side: s.foe[1], power: 0.15 }); if (this.sound) this.sound.play('block', { v: 0.7, r: 0.9 }); this.eye.shake(0.2); this.on({ ev: 'lessonAgain', early: !!sl && d > 0.36 }); L.t = 0; L.throwAt = 1.4; }
      L.slip = null;
    }
  }

  // ---- the second lesson: legs ----------------------------------------------------------------------
  startLegs(player) {
    this.spar = new Spar({ player, south: this.fa.south, size: { p: this.A.rig.scale, f: this.C.rig.scale } }); this.lesson = this.spar; this.name = '';
    this.view('legs', { cut: true }); this.spar.next();
  }
  poseLegs() {
    const { m } = this.spar; this.timers.length = 0; this.a.hold = null; this.a.hop = 0; this.b.hold = IDLE; this.b.holdD = 0.3; this.b.spot = null; this.scene.remove(this.bag, this.rope.mesh); this.scene.add(this.C.group, this.mark, this.tape);
    for (const [an, q] of [[this.a, m.p], [this.b, m.f]]) an.place(q.x, q.z, q.yaw);
    watch(this.pair, m.p, m.f); this.lamp = this.pair.yaw; this.dyn = new Follow(); this.a.update(1 / 60, m.p, this.b); this.b.update(1 / 60, m.f, this.a);
  }
  /** Bodies, mitts, lights and floor follow the rules. */
  sparStep(dt) {
    const S = this.spar; for (const e of S.step(dt)) this.sparEvent(e); if (!this.spar) return;
    const { m, rem, s } = S, w = this.b, hit = m.p.act && m.p.act.k === 'punch' ? m.p.act : null, busy = m.f.act && m.f.act.k === 'punch';
    for (const [an, q] of [[this.a, m.p], [w, m.f]]) { const o = ahead(q, rem); an.base.x = o.x; an.base.z = o.z; an.base.yaw = o.yaw; }
    watch(this.pair, this.a.base, w.base, dt);
    // The mitt goes where the punch arrives; otherwise both are up, or she throws one herself.
    const open = busy ? null : hit ? POSES[hit.side === 'R' ? hit.type + 'rest' : 'rest' + hit.type] : s && s.tap ? IDLE : POSES.restrest; if (w.hold !== open) { w.holdD = hit ? 0.10 : 0.28; w.hold = open; }
    w.spot = hit ? this.mittSpot(hit.type, hit.side, this.mitt || (this.mitt = V())) : null;
    const q = signal(m.f, rem); for (const k of 'LR') shine(this.C.gloveMat[k], q && q.side === k ? q : null, 1, dt);
    this.fx.cue(0, q ? this.C.rig.anchor['fist' + q.side] : t1, q ? q.k : 0, q ? q.kind : '', q ? (q.sent ? 1.4 : 1) : 0);
    for (const k of 'LR') { const g = this.A.gloveMat[k].userData.u; g.uGlowCol.value.set('#ffb52e'); g.uGlow.value += ((m.p.counter > 0 ? (m.p.loaded.includes(k) ? 0.55 : 0.12) : 0) - g.uGlow.value) * (1 - Math.exp(-dt * 14)); }
    const M = this.mark, u = M.userData; M.visible = !!S.mark; if (S.mark) { M.position.set(S.mark.x, 0, S.mark.z); const k = 0.5 + 0.5 * Math.sin(this.t * 5); u.ring.scale.setScalar(1 + 0.10 * k); u.glow.scale.y = 0.8 + 0.35 * k; }
  }
  sparEvent(e) {
    const A = this.a, B = this.b, S = this.sound, me = e.who === 'p', play = (n, o) => { if (S) S.play(n, o); };
    if (e.ev === 'punch') play('whoosh', { v: me ? 0.22 : 0.28, at: Math.max(0, e.hit - 0.13) });
    if (e.ev === 'dodge') { play('swish', { v: me ? 0.30 : 0.18 }); if (e.move === 'pivot' || e.move === 'side') play('squeak', { v: 0.10, at: 0.05 }); }
    if (e.ev === 'slip' && me) { this.fx.perfect(this.A.rig.anchor.head); play('perfect', { v: e.perfect ? 0.6 : 0.35 }); }
    if ((e.ev === 'hit' || e.ev === 'block') && !me) { A.recoil({ ...e, power: 0.5 }); this.contact({ q: 1 }, { side: e.side }); }
    if (e.ev === 'block' && me) { A.react({ ...e, power: 0.4 }); B.recoil({ ...e, power: 0.5 }); this.fx.block(t1.copy(this.C.rig.anchor['fist' + e.side]), 8); play('block', { v: 0.7 }); }
    if (e.ev === 'parry') { B.react(e); this.fx.parry(t1.copy(this.C.rig.anchor['fist' + e.side])); play('parry', { v: 0.5 }); play('block', { v: 0.6 }); }
    if (e.ev === 'hit' && me) { A.react({ ...e, power: 0.2 }); B.recoil({ ...e, power: 0.3 }); this.eye.shake(0.3); this.fx.impact(t1.copy(this.C.rig.anchor['fist' + e.side]), t2.set(Math.sin(B.base.yaw), 0, Math.cos(B.base.yaw)), 0.25, { body: e.body, wet: 0.5 }); play('body', { v: 0.45 }); }
    if (e.ev === 'lessonMark') play('tick', { v: 0.5 });
    this.on(e);
  }

  // ---- every frame ------------------------------------------------------------------------------
  update(real) {
    if (!this.A) return;
    let dt = Math.min(real, 0.05); if (this.stopT > 0) { this.stopT -= dt; dt *= 0.08; }
    this.t += dt; this.vt += real;
    for (const x of this.timers) x.t -= dt;
    for (const x of this.timers.filter((q) => q.t <= 0)) { const i = this.timers.indexOf(x); if (i >= 0) { this.timers.splice(i, 1); x.f(); } }
    for (const f of [this.fa, this.fb]) { const a = f.act; if (a) { a.t += dt; if (a.t >= a.hit) a.done = true; if (a.t >= a.end) f.act = null; } }
    const n = this.name, D = this.drill;
    if (this.spar) this.sparStep(dt); else if (this.lesson) this.lessonStep(dt);
    const M = this.spar && this.spar.m, fa = M ? M.p : this.fa, fb = M ? M.f : this.fb;
    if (D) { D.step(dt); for (const e of D.drain()) this.drillEvent(e, D); if (this.drill) this.drillStep(D, dt); }
    if ((n === 'hub' || n === 'locker') && !this.fa.act) { this.nextMove -= dt; if (this.nextMove < 0) this.shadowBox(); }

    // Metal and leather keep moving.
    this.swingV += (-this.swing * 16 - this.swingV * 0.55) * dt; this.swing += this.swingV * dt; this.hum *= Math.exp(-dt * 1.6);
    this.gong.rotation.x = -this.swing * 0.09 + Math.sin(this.t * 71) * 0.006 * this.hum; this.gong.rotation.y = Math.sin(this.t * 2.1) * 0.03 * this.hum;
    const partner = n === 'mitts' || n === 'lesson' || n === 'dodge' || n === 'camera';
    const look = partner ? this.C.rig.anchor.head : n === 'title' ? t3.set(0, 1.5, -9.3) : n === 'bag' ? t3.set(0, 1.45, -0.62) : t3.copy(this.eye.cam.position).setY(this.A.rig.anchor.head.y - 0.02);
    if (M) { const o = { rem: this.spar.rem }; this.a.update(dt, fa, this.b, o); this.b.update(dt, fb, this.a, o); for (const an of [this.a, this.b]) if (an.stepped) { an.stepped = null; const v = Math.hypot(an.vel.x, an.vel.z); if (v > 0.22 && this.sound) this.sound.play('step', { v: Math.min(0.13, 0.05 + v * 0.05) }); } } else this.a.update(dt, this.fa, n === 'dodge' && !this.fa.act ? this.b : this.spot, { look: look.clone() });
    if (!M && this.C.group.parent) this.b.update(dt, this.fb, partner ? this.a : this.spot, { look: partner ? this.A.rig.anchor.head : this.A.rig.anchor.head });
    if (n === 'rope') this.rope.set(this.A.rig.anchor.fistL, this.A.rig.anchor.fistR, D ? D.turn() : 0.5, this.a.base.yaw);
    for (const s of 'LR') { const on = (f, S) => f.act && f.act.k === 'punch' && f.act.side === S && f.act.t > f.act.hit - 0.14 && f.act.t < f.act.hit + 0.08; this.fx.trails['p' + s].step(dt, this.A.rig.anchor['fist' + s], this.eye.cam.position, on(fa, s), 0.6); this.fx.trails['f' + s].step(dt, this.C.rig.anchor['fist' + s], this.eye.cam.position, (partner || M) && on(fb, s), 0.6); }
    this.A.skinMat.userData.u.uSweat.value = lerp(0.18, 0.75, D ? D.p : 0);
    this.camera(real);
    this.fx.step(dt, this.eye.cam, real);
    if (M) this.lamp = turnOf(this.lamp + turnOf(this.pair.yaw - this.lamp) * (1 - Math.exp(-dt * 1.8)));
    this.arena.update(dt, M ? this.lamp : 0, M ? this.pair : n === 'title' ? { x: 0, z: -7.4 } : { x: 0, z: 0 });
  }

  /** Loose shadow boxing while menus are open. */
  shadowBox() {
    const L = [['straight', 'L'], ['straight', 'R'], ['hook', 'L'], ['upper', 'R'], ['body', 'L']], k = 1 + Math.floor(Math.random() * 3), h = this.A.rig.anchor.head, y = this.a.base.yaw;
    let t = 0; for (let i = 0; i < k; i++) { const [type, side] = L[(i + (Math.random() < 0.3 ? 2 : 0)) % 5]; this.later(t, () => this.throwAt(this.fa, type, side, t1.set(h.x + Math.sin(y) * 0.62, 1.50 + (type === 'body' ? -0.4 : 0), h.z + Math.cos(y) * 0.62), 0.24)); t += 0.36; }
    this.nextMove = t + 1.6 + Math.random() * 3;
  }

  drillEvent(e, D) {
    if (e.ev === 'note' && D.kind === 'dodge') { const n = e.note; this.later(Math.max(0, n.at - n.tell - D.t), () => { this.b.hold = null; this.throwAt(this.fb, n.type, n.side, null, n.tell, { tell: n.tell }); }); }
    if (e.ev === 'judge') {
      const n = e.note;
      if (D.kind === 'bag' && !e.q) { this.later(0.1, () => { this.a.shove(0.9); this.a.sp.spn.kick(-1.5, 0, 0); this.eye.shake(0.25); if (this.sound) this.sound.play('body', { v: 0.35 }); }); }
      if (D.kind === 'rope') { if (e.q) { this.jumpT = 0; this.foot = n.side; if (this.sound) this.sound.play(e.q >= 1 ? 'step' : 'step', { v: e.q >= 1 ? 0.7 : 0.4, room: 0.2 }); } else { this.eye.shake(0.18); this.a.sp.spn.kick(2.2, 0, 0); if (this.sound) this.sound.play('squeak', { v: 0.4 }); } }
      if (D.kind === 'dodge') {
        const body = n.type === 'body';
        if (e.q && this.slipping(D, n)) { if (e.q >= 1) { this.fx.perfect(this.A.rig.anchor.head); if (this.sound) this.sound.play('perfect', { v: 0.5 }); } } else if (e.q) { this.fx.block(this.C.rig.anchor['fist' + n.side], 8); this.a.react({ ev: 'block', power: 0.4, side: n.side }); if (this.sound) this.sound.play('block', { v: 0.7 }); } else { this.a.react({ ev: 'hit', type: n.type, side: n.side, power: 0.25 }); this.eye.shake(0.4); this.fx.impact(t1.copy(this.C.rig.anchor['fist' + n.side]), t2.set(0, 0, 1), 0.3, { body, wet: 0.6 }); if (this.sound) this.sound.play('body', { v: 0.6 }); }
      }
    }
    this.on(e);
  }
  slipping(D, n) { return D.slip && n.at - D.slip.t >= 0.05 && n.at - D.slip.t <= 0.34 && n.type !== 'body'; }

  /** Cues, rings, mitts and swinging things for the exercise in progress. */
  drillStep(D, dt) {
    const n = D.next, K = D.kind, cue = { show: false };
    if (K === 'bag') {
      const x = D.bag(); this.bagX += (x - this.bagX) * (1 - Math.exp(-dt * 26)); this.bagV *= Math.exp(-dt * 6);
      this.bag.rotation.x = this.bagX / 2.12; const tw = this.bag.userData; tw.twist = (tw.twist || 0) * Math.exp(-dt * 2.2); tw.body.rotation.y = tw.twist * Math.sin(this.t * 5) * 2; tw.body.scale.set(1 + this.bagV * 0.02, 1, 1 - this.bagV * 0.03);
      if (n) { const lead = 0.8; Object.assign(cue, { show: D.t > n.at - lead, k: clamp(1 - (n.at - D.t) / lead), side: n.side, type: 'straight', pos: t1.set(n.side === 'L' ? -0.12 : 0.12, 1.38, -0.62 - this.bagX + 0.20) }); }
    }
    if (K === 'mitts' && n) {
      const lead = 0.62, sd = n.side === 'L' ? 'R' : 'L', near = n.at - D.t;
      if (this.padNote !== n) { this.padNote = n; this.b.holdD = 0.16; this.b.hold = POSES[sd === 'L' ? n.type + 'rest' : 'rest' + n.type]; }
      Object.assign(cue, { show: near < lead + 0.25, k: clamp(1 - near / lead), side: n.side, type: n.type, pos: this.mittSpot(n.type, n.side, t1) });
    }
    if (K === 'rope') {
      this.jumpT = (this.jumpT ?? 9) + dt; const tu = D.turn(), u = clamp(1 - Math.abs(((tu + 0.5) % 1) - 0.5) / 0.30); // in the air while the rope passes below
      this.a.hop = n ? 0.075 * ss(u) : 0; this.a.hopL = this.foot === 'L' ? 1.9 : 0.9; this.a.hopR = this.foot === 'L' ? 0.9 : 1.9;
      if (tu < (this.lastTurn ?? 0) && this.sound) this.sound.play('tick', { v: 0.28 }); this.lastTurn = tu;
      if (n) { const per = 0.62 - 0.25 * D.p; Object.assign(cue, { show: true, k: clamp(1 - (n.at - D.t) / per), side: n.side, type: 'straight', pos: t1.copy(this.A.rig.p[n.side === 'L' ? 'footR' : 'footL']).setY(0.05).add(t2.set(n.side === 'L' ? -0.18 : 0.18, 0, 0.1)) }); }
    }
    if (K === 'dodge') {
      const a = this.fb.act, on = a && !a.done; if (!a && this.b.hold !== POSES.restrest) this.b.hold = POSES.restrest;
      const kind = on ? (a.type === 'body' ? 'body' : 'n') : '';
      for (const s of 'LR') { const g = this.C.gloveMat[s].userData.u, to = on && a.side === s ? 0.5 + 0.9 * (a.t / a.hit) : 0; g.uGlow.value += (to - g.uGlow.value) * (1 - Math.exp(-dt * (to ? 24 : 12))); if (to) g.uGlowCol.value.set(kind === 'body' ? '#3d8bff' : '#ffa63d'); }
      if (on) Object.assign(cue, { show: true, k: a.t / a.hit, side: '', type: '', kind, pos: t1.copy(this.C.rig.anchor['fist' + a.side]) });
    }
    this.fx.cue(0, cue.show ? cue.pos : t1.set(0, 0, 0), cue.k || 0, cue.kind || 'n', cue.show ? 1 : 0);
    if (cue.show) { t2.copy(cue.pos).project(this.eye.cam); cue.x = (t2.x * 0.5 + 0.5) * this.stage.w; cue.y = (-t2.y * 0.5 + 0.5) * this.stage.h; }
    this.cue = cue;
  }

  camera(real) {
    const e = this.eye, w = this.wide, n = this.name, q = this.vt; let sp = 4;
    if (this.spar) return this.legsCamera(real);
    const P = (x, y, z, a, b, c, f) => e.aim(t1.set(x, y, z), t2.set(a, b, c), f);
    if (n === 'title') { const s = Math.sin(this.t * 0.22) * 0.12; P(lerp(1.35, 1.75, w) + s, lerp(1.50, 1.40, w), lerp(-5.15, -5.7, w), lerp(-0.08, -0.05, w), lerp(1.22, 1.30, w), -9.3, lerp(50, 38, w)); if (this.ringing) sp = 7; } else if (n === 'hub') P(Math.sin(this.t * 0.16) * 0.18 - 0.1, 1.42, lerp(3.15, 3.0, w), lerp(0.10, 0.80, w), lerp(0.72, 1.08, w), 0, lerp(50, 40, w));
    else if (n === 'create') { const a = Math.sin(this.t * 0.25) * 0.22; P(Math.sin(a) * 2.2, 1.52, Math.cos(a) * lerp(2.25, 2.3, w), lerp(0, 0.62, w), lerp(1.16, 1.38, w), 0, lerp(40, 34, w)); } else if (n === 'locker') {
      const S = { gloves: [1.36, 1.9, 1.02, 1.34], shorts: [0.98, 2.1, 0.55, 0.92], boots: [0.55, 2.0, -0.10, 0.28] }[this.slot] || [1.3, 2.6, 0.8, 1.1], a = Math.sin(this.t * 0.3) * 0.5; P(Math.sin(a) * S[1], S[0], Math.cos(a) * S[1], lerp(0, 0.55, w) * Math.cos(a), lerp(S[2], S[3], w), 0, lerp(46, 40, w)); sp = 5;
    } else if (n === 'bag') P(lerp(-1.25, -1.65, w), lerp(1.80, 1.62, w), lerp(2.35, 1.75, w), 0, lerp(1.12, 1.22, w), -0.30, lerp(50, 42, w));
    else if (n === 'camera') { const S = this.set, f = frame({ aspect: this.stage.aspect, view: S.cam, turn: S.camTurn, zoom: S.camZoom, rise: S.camRise, hand: hand(S.camSide, this.fa.south) }); P(f.x, f.y, f.z, f.lx, f.ly, f.lz, f.fov); sp = 16; } else if (n === 'rope') P(lerp(0.15, -0.52, w), 1.25, lerp(3.55, 3.4, w), lerp(0, -0.66, w), lerp(0.86, 0.94, w), 0, lerp(50, 38, w)); // lying down: beside the score, not under it
    else { const south = this.fa.south ? -1 : 1; P(lerp(1.36, 1.34, w) * south, lerp(2.10, 2.02, w), lerp(1.66, 2.00, w), lerp(-0.12, 0.04, w) * south, lerp(0.97, 1.24, w), lerp(-0.42, -0.48, w), lerp(50, 35, w)); }
    if (this.cutNext) { e.cut(); this.cutNext = false; }
    e.update(real, sp, this.set ? this.set.shake : 1);
  }
  /** The camera of the fights, as the player has set it; it steps back while there are places to reach. */
  legsCamera(real) {
    const e = this.eye, S = this.set, { m, rem, s } = this.spar, far = !!(s && s.marks), A = this.A.rig, o = m.lean(m.p, rem), act = m.p.act;
    this.dyn.step(this.cutNext ? 0 : real, {
      aspect: this.stage.aspect, view: S.cam, turn: S.camTurn, zoom: far ? Math.min(S.camZoom, -0.9) : S.camZoom, rise: far ? Math.max(S.camRise, 0.75) : S.camRise, hand: hand(S.camSide, m.p.south), gap: this.pair.gap, scale: (A.scale + this.C.rig.scale) / 2, c: this.pair,
      foe: this.C.rig.anchor.head, gloves: ['L', 'R'].filter((k) => !(act && !isDodge(act) && act.side === k)).map((k) => A.anchor['fist' + k]), near: far ? -0.16 - 0.12 * this.wide : 0, slip: clamp(o[0] / 0.26, -1, 1), dip: clamp(-o[1] / 0.38), live: S.camLive === false ? 0 : S.calm ? 0.3 : 1, time: this.t,
    });
    e.aim(t1.copy(this.dyn.p), t2.copy(this.dyn.l), this.dyn.fov, this.dyn.roll); if (this.cutNext) { e.cut(); this.cutNext = false; }
    e.update(real, far || this.wasFar > 0 ? 3 : 6.5, S.shake, { foe: this.C.rig.anchor.head, me: A.p.chest }); this.wasFar = far ? 1.2 : Math.max(0, (this.wasFar || 0) - real);
  }
  render() { this.eye.cam.aspect = this.stage.aspect; this.stage.render(this.scene, this.eye.cam, this.t); }
}
