// Things in the gym, made in code: the gong, the heavy bag, the speed bag, the rope, the lights on the floor.
import * as THREE from 'three';
import { grain } from './gear.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, t1 = V(), t2 = V(), t3 = V();
const fine = (k) => { const t = grain().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(k, k); t.needsUpdate = true; return t; };

/** The gong of the title: real metal, free to swing. */
export function gongMesh() {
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
export function bagMesh() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#7d1a1c'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,190,150,.030)' : 'rgba(20,0,0,.07)'; g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 512, 8 + Math.random() * 40, 5 + Math.random() * 16, 0, 0, 7); g.fill(); }
  g.fillStyle = '#17120f'; g.fillRect(0, 0, 1024, 44); g.fillRect(0, 470, 1024, 42);
  g.fillStyle = '#e9dfc8'; g.font = '104px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [256, 768]) { g.font = '104px Anton, Impact, sans-serif'; g.fillText('OATH', x, 140); g.fillText('RING', x, 298); g.font = '62px Anton, Impact, sans-serif'; g.fillText('OF THE', x, 219); }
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
  pivot.add(chain); pivot.userData = { body, skin: b, hangs: { y: -2.52, r: 0.24 } }; // hangs: how far under the hook its end is, and how wide: see Shade in ground.js
  return pivot;
}
/** Jump rope: a tube whose points are recomputed every frame. */
export class Rope {
  constructor() {
    this.n = 40; this.m = 6; const g = (this.g = new THREE.BufferGeometry()), I = [];
    this.P = new Float32Array((this.n + 1) * this.m * 3); this.N = new Float32Array(this.P.length);
    for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m; j++) { const a = i * this.m + j, b = i * this.m + ((j + 1) % this.m); I.push(a, b, a + this.m, b, b + this.m, a + this.m); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e9dfc8', roughness: 0.6, emissive: '#5a4a30', emissiveIntensity: 0.5, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.c = [...Array(this.n + 1)].map(() => V());
  }
  /** a, b: hands. turn 0..1, 0 = under the feet, moving backwards under and forwards over the head. more: metres of rope beyond those that reach
   *  the floor: it brushes it for a while, in the shape of a U, and its middle comes a little after the hands. */
  set(a, b, turn, yaw, more = 0) {
    const low = Math.min(a.y, b.y) - 0.012 + more, fz = Math.cos(yaw), fx = Math.sin(yaw);
    for (let i = 0; i <= this.n; i++) { const u = i / this.n, s = Math.sin(PI * u), k = more ? Math.tanh(3.2 - 3.2 * Math.abs(2 * u - 1)) : s ** 0.62, th = turn * PI * 2 - (more ? 0.22 * s : 0), sy = -Math.cos(th), sz = -Math.sin(th), R = sy < 0 ? low : lerp(low, 1.04, sy); this.c[i].lerpVectors(a, b, u); this.c[i].y = Math.max(0.0065, this.c[i].y + sy * R * k); this.c[i].x += fx * sz * 0.92 * k; this.c[i].z += fz * sz * 0.92 * k; }
    for (let i = 0; i <= this.n; i++) {
      t1.subVectors(this.c[Math.min(this.n, i + 1)], this.c[Math.max(0, i - 1)]).normalize(); t2.set(fx, 0.01, fz).cross(t1).normalize(); t3.crossVectors(t1, t2);
      for (let j = 0; j < this.m; j++) { const w = (j / this.m) * PI * 2, x = Math.cos(w), y = Math.sin(w), o = (i * this.m + j) * 3; for (let q = 0; q < 3; q++) { const nn = t2.getComponent(q) * x + t3.getComponent(q) * y; this.N[o + q] = nn; this.P[o + q] = this.c[i].getComponent(q) + nn * 0.0065; } }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

/** Where the feet have to go: a ring of light on the floor with a glow rising from it. */
export function markMesh() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#000'); q.addColorStop(0.6, '#3a2408'); q.addColorStop(1, '#c98a2a'); g.fillStyle = q; g.fillRect(0, 0, 4, 64);
  const lit = (o) => new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, ...o }), m = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.235, 0.29, 44), lit({ opacity: 0.95 })), disc = new THREE.Mesh(new THREE.CircleGeometry(0.235, 44), lit({ opacity: 0.22 })), glow = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.85, 40, 1, true), lit({ map: new THREE.CanvasTexture(c), opacity: 0.75 })), time = new THREE.Mesh(new THREE.RingGeometry(0.285, 0.315, 52), lit({ opacity: 0.8 }));
  glow.material.onBeforeCompile = (s) => { // light in the air has no edge: it thins out where one looks along it
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vE;').replace('#include <project_vertex>', '#include <project_vertex>\nvE = abs(dot(normalize(normalMatrix * normal).xz, normalize(mvPosition.xz)));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vE;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vE * vE;\n#include <opaque_fragment>');
  }; glow.material.customProgramCacheKey = () => 'mark';
  ring.rotation.x = disc.rotation.x = time.rotation.x = -PI / 2; ring.position.y = time.position.y = 0.014; disc.position.y = 0.012; glow.position.y = 0.43; time.visible = false; m.add(ring, disc, glow, time); m.userData = { ring, glow, time, tint: (col) => { for (const x of [ring, disc, glow, time]) x.material.color.set(col); } }; m.visible = false; return m;
}
/** At the feet: which way the next mark is, for when it is out of sight. */
export function arrowMesh() {
  const s = new THREE.Shape(); s.moveTo(0, 0.17); s.lineTo(0.13, 0); s.lineTo(0.05, 0.03); s.lineTo(0, 0.075); s.lineTo(-0.05, 0.03); s.lineTo(-0.13, 0); s.closePath();
  const a = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })), m = new THREE.Group(); a.rotation.x = PI / 2; a.position.set(0, 0.016, 0.42); m.add(a); m.visible = false; m.userData = { a }; return m;
}
/** The speed bag: a pear of leather under a round board, on an arm that comes down from the beams. */
export function ballMesh() {
  const wood = new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 0.62, normalMap: fine(3), normalScale: new THREE.Vector2(0.25, 0.25) }), steel = new THREE.MeshStandardMaterial({ color: '#6d6a64', metalness: 0.8, roughness: 0.42 }), m = new THREE.Group();
  const board = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.045, 48), wood), rim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.017, 8, 56), new THREE.MeshStandardMaterial({ color: '#7d1a1c', roughness: 0.5 })); rim.rotation.x = PI / 2; board.castShadow = rim.castShadow = true; board.receiveShadow = true;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 4, 12), steel); post.position.set(0, 2.02, -0.16); m.add(board, rim, post); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.62), steel); b.position.set(s * 0.17, 0.05, 0); m.add(b); } const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.05), steel); bar.position.set(0, 0.10, -0.16); m.add(bar);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#8c2320'; g.fillRect(0, 0, 512, 128); for (let i = 0; i < 260; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,190,150,.05)' : 'rgba(20,0,0,.09)'; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 128, 4 + Math.random() * 18, 3 + Math.random() * 8, 0, 0, 7); g.fill(); } g.fillStyle = '#f0dcb0'; for (let i = 0; i < 6; i++) g.fillRect((i * 512) / 6, 0, 5, 128); // the seams, where the pear shows that it swings
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const P = [[0.012, 0], [0.022, -0.03], [0.038, -0.07], [0.066, -0.12], [0.088, -0.17], [0.094, -0.205], [0.086, -0.245], [0.060, -0.275], [0.028, -0.288], [0.001, -0.290]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
  const pear = new THREE.Mesh(new THREE.LatheGeometry(P, 30), new THREE.MeshStandardMaterial({ map, roughness: 0.36, normalMap: fine(4), normalScale: new THREE.Vector2(0.25, 0.25) })); pear.castShadow = true; const swing = new THREE.Group(); swing.position.y = -0.035; swing.add(pear); m.add(swing); m.userData = { swing, pear, board }; return m;
}
/** The size of the ring, taped on the floor of the gym. */
export function tapeMesh() {
  const m = new THREE.Group(), k = 2.98, mat = new THREE.MeshStandardMaterial({ color: '#d9cdb2', roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [x, z, w, d] of [[0, k, 2 * k + 0.06, 0.06], [0, -k, 2 * k + 0.06, 0.06], [k, 0, 0.06, 2 * k - 0.06], [-k, 0, 0.06, 2 * k - 0.06]]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); t.rotation.x = -PI / 2; t.position.set(x, 0.004, z); t.receiveShadow = true; m.add(t); }
  return m;
}
