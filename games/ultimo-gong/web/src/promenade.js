// The sea front of Porto Cenere at dawn, where he goes running: the only place in the open air where he trains. He stays where he is and the
// road comes to him: two stretches of 24 metres, built and lit like every other place (kit.js), laid one after the other and picked up again
// behind him. The road is flat when it is built: the climbs and the descents are bent into it while it is drawn (see Hill).
import * as THREE from 'three';
import { Arena, ARENAS } from './arena.js';
import { mulberry } from './gear.js';
import { Kit, TEX, detailLayers } from './kit.js';
import { canvasTex, palm } from './scenery.js';
import { FAR } from './stage.js';

const PI = Math.PI, LONG = 24, SLOTS = 5, KNEES = 5, SHORE = 4.4; // metres of a stretch, stretches laid, changes of slope that can be seen at once, height of the road above the sea
const SUN = new THREE.Vector3(-Math.sin(0.24) * Math.cos(0.062), Math.sin(0.062), -Math.cos(0.24) * Math.cos(0.062)); // low, ahead of him and out to sea
const HAZE = '#8d6f7e', GOLD = '#cf713c';

// ---- the shape of the road -----------------------------------------------------------------------------
const HILL = `uniform vec3 uKnee[${KNEES}]; uniform vec2 uLine;
  float bend(float x, vec3 k){ x -= k.x; return k.y * (x <= -k.z ? 0.0 : x >= k.z ? x : (x + k.z) * (x + k.z) / (4.0 * k.z)); }
  float hill(float d){ return uLine.x * d - uLine.y${[...Array(KNEES)].map((_, i) => ` + bend(d, uKnee[${i}])`).join('')}; }`; // written out, and not in a loop: ground.js says why
/** Height of the road d metres ahead of him, whose feet are always at 0: a slope, and the places where it changes. The same sum is done here for the feet and on the graphics chip for the ground. */
export class Hill {
  constructor() { this.knee = [...Array(KNEES)].map(() => new THREE.Vector3(999, 0, 4)); this.line = new THREE.Vector2(); this.u = { uKnee: { value: this.knee }, uLine: { value: this.line } }; }
  /** The slope before the first change; the changes are written in knee by whoever knows the road: x metres ahead, y by how much, z half of the bend. */
  set(slope) { this.line.set(slope, 0); this.line.y = this.at(0); }
  at(d) { let h = this.line.x * d - this.line.y; for (const k of this.knee) { const x = d - k.x; h += k.y * (x <= -k.z ? 0 : x >= k.z ? x : ((x + k.z) * (x + k.z)) / (4 * k.z)); } return h; }
}

// ---- what stands along it ------------------------------------------------------------------------------
const WALLS = ['#d8a45c', '#c9775a', '#e2c89a', '#c98a86', '#d9b26a', '#b9604c', '#e6d6b8', '#cf9a6a'], SHUT = ['#2f5d50', '#2c4a63', '#5b3a2a', '#3d6b4a'];
/** A fishing boat, cut at the water: two flared sides that meet at bow and stern, and a deck. */
function boat(k, x, z, ry, s, paint, band, lit) {
  k.base.makeRotationY(ry).setPosition(x, 0, z).multiply(new THREE.Matrix4().makeScale(s, s, s)); const N = 10, wide = (t) => 0.82 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.8), top = (t) => 0.62 + 0.42 * t * t;
  for (const sd of [-1, 1]) for (const [a, b, c, o] of [[0, 0.72, paint, 0], [0.72, 1, band, 0.03]]) {
    const g = new THREE.PlaneGeometry(1, 1, N, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) * 2, f = p.getY(i) < 0 ? a : b; p.setXYZ(i, sd * (wide(t) * (0.72 + 0.28 * f) + o * (1 - Math.abs(t))), top(t) * f, t * 2.5); } g.computeVertexNormals(); k.add(g, c, { tex: TEX.wood, tile: [3, 0.4] });
  }
  { const g = new THREE.PlaneGeometry(1, 1, 2, N), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) * 2; p.setXYZ(i, p.getX(i) * 2 * wide(t) * 0.94, top(t) - 0.16, -t * 2.5); } g.computeVertexNormals(); k.add(g, '#a9824f', { tex: TEX.wood, tile: [1, 3] }); }
  k.box(0.9, 0.5, 0.9, '#e8e0cc', { y: 0.82, z: 0.7 }); k.box(1.02, 0.06, 1.04, paint, { y: 1.1, z: 0.7 }); k.cyl(0.035, 0.045, 1.9, '#6b4a30', { y: 1.4, z: -0.5, n: 6 }); if (lit) k.ball(0.09, '#ffd08a', { y: 2.4, z: -0.5, n: 6, m: 5, glow: 7 }); k.base.identity();
}
/** A house of the front: plaster, shutters, a door or the awning of a bar. */
function house(k, x, z, w, h, r, i, { far = false } = {}) {
  const wall = WALLS[(i * 5 + Math.floor(r() * 3)) % WALLS.length], shut = SHUT[(i + 1) % SHUT.length], D = far ? 6 : 7, fx = x - D / 2; k.box(D, h, w, wall, { x, y: h / 2 - 0.4, z, seg: 2.4, tex: TEX.concrete, tile: [w / 3, h / 3] });
  k.box(D + 0.5, 0.16, w + 0.3, '#8f4a34', { x: x - 0.1, y: h - 0.34, z }); const n = Math.max(2, Math.round(w / 2.5)), floors = Math.floor((h - 0.8) / 2.9); if (!far && r() > 0.5) k.box(0.7, 1.0, 0.7, wall, { x: x + 1, y: h + 0.2, z: z + w * 0.2 });
  for (let f = 0; f < floors; f++) for (let c = 0; c < n; c++) {
    const Z = z + ((c + 0.5) / n - 0.5) * w, Y = 1.6 + f * 2.9; if (f === 0 && !far) { if (c === 0) { k.box(0.10, 2.3, 1.1, shut, { x: fx - 0.02, y: 1.15, z: Z }); continue; } }
    const lit = r() < (far ? 0.16 : 0.12), open = r() < 0.55; k.box(0.05, 1.5, 0.95, lit ? '#ffbe6a' : '#2b2f38', { x: fx - 0.01, y: Y, z: Z, glow: lit ? 1.7 : 0 }); if (far) continue;
    if (open) for (const s of [-1, 1]) k.box(0.07, 1.56, 0.46, shut, { x: fx - 0.05, y: Y, z: Z + s * 0.72, tex: TEX.awning, tile: [0.2, 0.9] }); else if (!lit) k.box(0.08, 1.56, 0.98, shut, { x: fx - 0.05, y: Y, z: Z, tex: TEX.awning, tile: [0.2, 0.9] });
    k.box(0.16, 0.07, 1.2, '#d9cdb6', { x: fx - 0.05, y: Y - 0.8, z: Z }); if (f > 0 && c === 1 && i % 2) { k.box(0.8, 0.08, 1.7, '#cfc2aa', { x: fx - 0.4, y: Y - 0.86, z: Z }); for (let q = 0; q < 8; q++) k.box(0.03, 0.8, 0.03, '#23262b', { x: fx - 0.77, y: Y - 0.44, z: Z - 0.8 + q * 0.23 }); k.box(0.04, 0.04, 1.7, '#23262b', { x: fx - 0.77, y: Y - 0.02, z: Z }); }
  }
  if (!far && i % 3 === 0) { const g = new THREE.PlaneGeometry(w * 0.6, 1.5, 6, 1); k.add(g, '#b5303a', { x: fx - 0.62, y: 2.75, z: z + w * 0.12, ry: -PI / 2, rx: 0.95, tex: TEX.awning, tile: [w * 0.12, 1] }); }
}
let stands = null; // of the stretch built last: [first corner, last corner, z of its foot], for what must not lean with the road; z null: what floats
/** 24 metres of sea front, from z = 0 to z = -24; the sea is at -x. v: which of the two. */
function stretch(k, v) {
  const r = mulberry(v ? 77 : 41), from = [], firm = (z, f) => { const a = k.count; f(); from.push([a, k.count, z]); }, mid = -LONG / 2; stands = from;
  // The sun, so far away that its rays are parallel, and the lamps, that nobody has put out yet.
  k.lamp(SUN.x * 400, 74, SUN.z * 400, '#ffa668', 285000, { wrap: 0.35 });
  // The walk: slabs, with a darker band across it every four metres.
  for (let i = 0; i < 6; i++) { const z = -i * 4; k.plane(5.9, 3.62, i % 2 ? '#c4ab8c' : '#bda385', { x: 0.05, z: z - 1.81, rx: -PI / 2, seg: 1.3, tex: TEX.tiles, tile: [3, 1.8] }); k.plane(5.9, 0.38, '#7d6a5c', { x: 0.05, z: z - 3.81, rx: -PI / 2, seg: 1.5, tex: TEX.concrete, tile: [3, 0.2] }); }
  // The wall above the sea: he could sit on it.
  k.box(0.40, 0.60, LONG, '#d9c4a2', { open: true, x: -3.12, y: 0.30, z: mid, seg: 1.5, tex: TEX.concrete, tile: [LONG / 2, 0.4] }); k.box(0.56, 0.09, LONG, '#efe2c8', { open: true, x: -3.12, y: 0.645, z: mid, seg: 1.5, tex: TEX.concrete, tile: [LONG / 2, 0.2] }); k.plane(LONG, 9, '#8d7862', { x: -3.33, y: -4.5, z: mid, ry: -PI / 2, seg: 1.5, tex: TEX.brick, tile: [LONG / 3, 3] });
  // The street, and the pavement of the houses.
  k.box(0.24, 0.16, LONG, '#cdbfa8', { open: true, x: 3.12, y: -0.075, z: mid, seg: 1.5 }); k.plane(6.1, LONG, '#57525a', { x: 6.29, y: -0.14, z: mid, rx: -PI / 2, seg: 1.5, tex: TEX.concrete, tile: [3, LONG / 2] }); for (let i = 0; i < 4; i++) k.plane(0.13, 2.4, '#cfc6b8', { x: 6.3, y: -0.115, z: -1.6 - i * 6, rx: -PI / 2, seg: 1.2 });
  k.box(1.7, 0.16, LONG, '#b7a58d', { open: true, x: 10.1, y: -0.075, z: mid, seg: 1.5, tex: TEX.concrete, tile: [LONG / 2, 1] });
  // Lamps by the wall, palms by the street.
  for (const z of [-3, -15]) firm(z, () => { const x = -2.62; k.cyl(0.10, 0.17, 0.5, '#20352f', { x, y: 0.25, z, n: 10 }); k.cyl(0.045, 0.065, 3.1, '#20352f', { x, y: 1.95, z, n: 8 }); k.cyl(0.13, 0.05, 0.12, '#20352f', { x, y: 3.5, z, n: 10 }); k.ball(0.17, '#ffd49a', { x, y: 3.70, z, n: 10, m: 8, glow: 4.2 }); k.cyl(0.02, 0.15, 0.10, '#20352f', { x, y: 3.90, z, n: 10 }); k.lamp(x + 0.2, 3.4, z, '#ffc67e', 1.6, { wrap: 0.4 }); });
  for (const z of v ? [-9.4, -21] : [-9, -20.4]) firm(z, () => { k.cyl(0.62, 0.62, 0.02, '#4d3b2c', { x: 2.62, y: 0.012, z, n: 14 }); k.lathe([[0.50, 0], [0.62, 0], [0.62, 0.16], [0.50, 0.16]], '#d9c9ac', { x: 2.62, z, n: 14 }); palm(k, 2.62, z, 5.0 + r() * 1.3, r, { y: 0, leaf: '#4a7038', trunk: '#8a6a4a', lean: 0.55 }); });
  for (const z of v ? [-3.4] : [-14.6]) firm(z, () => { for (const s of [-1, 1]) k.box(0.42, 0.42, 0.07, '#20352f', { x: 2.52, y: 0.21, z: z + s * 0.72 }); for (let i = 0; i < 4; i++) k.box(0.09, 0.035, 1.8, '#7a4b2c', { x: 2.35 + i * 0.11, y: 0.44, z, tex: TEX.wood, tile: [0.4, 1.4] }); for (let i = 0; i < 3; i++) k.box(0.035, 0.09, 1.8, '#7a4b2c', { x: 2.75 + i * 0.02, y: 0.58 + i * 0.13, z, tex: TEX.wood, tile: [0.4, 1.4] }); });
  // The houses of the front, and the old town going up the hill behind them.
  let z = 0, i = v * 3; for (const w of v ? [6.6, 8.4, 8.4] : [7.6, 5.8, 9.8]) { const Z = z - w / 2, n = i++, h = 6.6 + Math.floor(r() * 3) * 1.6; firm(Z, () => house(k, 14.4, Z, w - 0.12, h, r, n)); z -= w; }
  for (let q = 0; q < 7; q++) { const Z = -1.6 - q * 3.4, x = 21.5 + (q * 37 % 11) * 1.1, y = 1.5 + (x - 20) * 0.62; firm(Z, () => { k.base.makeTranslation(0, y, 0); house(k, x, Z, 3.8 + r() * 1.2, 6.4 + r() * 3.2, r, q + 4 + v, { far: true }); k.base.identity(); }); }
  if (v) firm(-12, () => { k.box(3.0, 15, 3.0, '#d8b98a', { x: 27, y: 12, z: -12, tex: TEX.concrete, tile: [1.5, 6] }); k.box(3.5, 0.4, 3.5, '#b98d62', { x: 27, y: 19.6, z: -12 }); for (const s of [-0.7, 0.7]) k.box(0.1, 2.0, 0.8, '#3a3038', { x: 25.48, y: 17.6, z: -12 + s }); k.lathe([[0, 3.2], [0.5, 2.7], [1.4, 1.5], [1.7, 0]], '#9c5a40', { x: 27, y: 19.8, z: -12, n: 12 }); });
  { const g = new THREE.PlaneGeometry(52, LONG, 8, 8), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const X = p.getX(q) + 26, Z = p.getY(q); p.setXYZ(q, 17 + X, -0.6 + X * 0.42 + Math.sin(X * 0.4 + 1) * 0.9 + Math.sin((Z / LONG) * 2 * PI) * 0.5, Z + mid); } g.computeVertexNormals(); k.add(g, '#59683f', { tex: TEX.concrete, tile: [10, 5] }); } // its edges meet those of the next stretch
  // Below: rocks against the wall, boats at anchor. They go up and down with the sea, not with the road.
  { const a = k.count; for (let q = 0; q < 20; q++) k.ball(0.45 + r() * 0.55, r() > 0.5 ? '#6d5f58' : '#584d4c', { x: -3.9 - r() * 1.5, y: -0.05 + r() * 0.2, z: -r() * LONG, sy: 0.55 + r() * 0.3, sx: 1.1, ry: r() * 6, n: 6, m: 4, tex: TEX.concrete });
    for (const [x, zz, ry, s, p, b, lit] of v ? [[-13, -5, 0.5, 1.15, '#2d5f86', '#efe4cc', 1], [-24, -17, -0.7, 1.3, '#a83a2e', '#f0e2c0', 0], [-9.4, -18, 1.9, 0.85, '#e8dcc0', '#2f6b63', 0]] : [[-17, -3, 2.3, 1.2, '#e6dac0', '#b5383a', 0], [-10.4, -12, 0.9, 1.0, '#3a7a6c', '#efe0bc', 1], [-34, -20, 0.2, 1.7, '#d8c8a8', '#2d5f86', 1]]) boat(k, x, zz, ry, s, p, b, lit); from.push([a, k.count, null]); }
}
/** Tells every corner where its foot is: posts stay upright and roofs level on a road that climbs. */
function anchor(geo) {
  const p = geo.attributes.position, a = new Float32Array(p.count); for (const [i, j, z] of stands) for (let q = i; q < j; q++) a[q] = z === null ? 9e3 : z - p.getZ(q);
  geo.setAttribute('foot', new THREE.BufferAttribute(a, 1)); geo.computeBoundingSphere(); geo.boundingSphere.radius += 7; return geo;
}
const LUNGOMARE = {
  build: (k) => stretch(k, 0), gym: true, planks: false, amb: ['#8e93b8', '#6f5a5c'], fog: HAZE, exposure: 1.0, lift: '#0a0812', gain: [1.02, 1.0, 0.98], sat: 1.04,
  key: ['#ffb47a', 215], rims: [['#ffd0a8', 1.15], ['#8fb0e8', 1.5]], hemi: ['#a9b4dc', '#8a6a5c', 1.35], env: ['#ffae6e', '#93a8e0', '#5a4a52'], beams: [], beam: ['#ffffff', 0], dust: ['#ffffff', 0],
};
ARENAS.lungomare = LUNGOMARE;

// ---- sky and sea ---------------------------------------------------------------------------------------------
/** The far side of the bay and the clouds: a strip of picture, 160 degrees wide and 26 high, the middle of it straight ahead. Red: light, green: how much of it; blue: coast. */
const strip = () => canvasTex(1024, 192, (g, w, h) => {
  const r = mulberry(5), A = 160, B = 26, X = (a) => (a / A + 0.5) * w, Y = (e) => h - (e / B) * h; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const e = 3 + r() ** 1.6 * 20, a = (r() - 0.5) * A, L = (26 + r() * 90) * (1 + e * 0.05), t = 1.2 + e * 0.22 * (0.4 + r()), q = g.createLinearGradient(X(a) - L, 0, X(a) + L, 0), k = 0.16 + r() * 0.3; q.addColorStop(0, 'rgba(0,200,0,0)'); q.addColorStop(0.5, `rgba(${Math.floor(120 + r() * 120)},255,0,${k})`); q.addColorStop(1, 'rgba(0,200,0,0)'); g.fillStyle = q; for (let j = 0; j < 3; j++) { g.beginPath(); g.ellipse(X(a) + (r() - 0.5) * L * 0.7, Y(e) + (r() - 0.5) * t * 2.4, L * (0.5 + r() * 0.5), t * (0.4 + r() * 0.6), 0, 0, 7); g.fill(); } }
  g.globalCompositeOperation = 'source-over';
  for (const [a0, a1, top, c] of [[-80, -29, 3.6, 130], [-46, -13, 1.9, 70], [6, 80, 6.4, 170]]) { g.fillStyle = `rgb(0,0,${c})`; g.beginPath(); g.moveTo(X(a0), h); for (let i = 0; i <= 40; i++) { const t = i / 40, e = top * Math.sin(PI * Math.min(1, t * (a1 < 0 ? 1 : 0.62) + (a1 < 0 ? 0 : 0.02))) ** 0.8 * (0.82 + 0.18 * Math.sin(t * 17 + a0) * Math.sin(t * 7)); g.lineTo(X(a0 + (a1 - a0) * t), Y(Math.max(0, e))); } g.lineTo(X(a1), h); g.fill(); }
  g.fillStyle = 'rgb(255,0,255)'; for (let i = 0; i < 46; i++) { const a = -76 + r() * 50, e = 0.25 + r() * 1.3; g.fillRect(X(a), Y(e), 1.6, 1.6); } // windows of who wakes up early
}, false);
function dome(hill) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, toneMapped: false, depthWrite: false, depthTest: false, ...FAR.solid, uniforms: { tFar: { value: strip() }, uSun: { value: SUN }, uEye: { value: 6 }, uGone: { value: 0 }, uT: { value: 0 }, uDim: { value: 1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p; }',
    fragmentShader: `varying vec3 vP; uniform sampler2D tFar; uniform vec3 uSun; uniform float uEye, uGone, uT, uDim;
      vec3 air(vec3 d){ float s = dot(normalize(d.xz), normalize(uSun.xz)) * 0.5 + 0.5, s3 = s * s * s, u = max(d.y, 0.0);
        vec3 low = mix(vec3(0.28, 0.23, 0.33), vec3(1.00, 0.43, 0.19), s3 * s), mid = mix(vec3(0.20, 0.24, 0.42), vec3(0.50, 0.31, 0.34), s3), top = mix(vec3(0.07, 0.12, 0.28), vec3(0.12, 0.18, 0.38), s);
        return mix(mix(low, mid, smoothstep(0.0, 0.17, u)), top, smoothstep(0.09, 0.62, u)); }
      float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
      void main(){ vec3 d = normalize(vP), c;
        if (d.y > 0.0) { c = air(d); float g = max(dot(d, uSun), 0.0); float a = atan(d.x, -d.z), b = abs(a); a = b > 1.3963 ? sign(a) * (3.14159 - b) * 0.8 : a; vec4 f = texture2D(tFar, vec2(a / 2.7925 + 0.5, asin(d.y) / 0.45379)); f *= step(d.y, 0.438);
          vec3 warm = mix(vec3(0.62, 0.42, 0.52), vec3(1.5, 0.70, 0.36), pow(g, 4.0)); c = mix(c, warm * (0.55 + 0.75 * f.r), clamp(f.g * 0.85, 0.0, 0.8) * step(f.b, 0.1));
          c += vec3(1.0, 0.46, 0.18) * pow(g, 22.0) * 0.24 + vec3(1.0, 0.62, 0.32) * pow(g, 180.0) * 0.8 + vec3(11.0, 6.4, 3.0) * smoothstep(0.99958, 0.99974, g);
          vec3 land = mix(vec3(0.17, 0.15, 0.24), air(vec3(d.x, 0.02, d.z)), 0.75 - f.b * 0.55) + vec3(1.0, 0.45, 0.2) * pow(g, 18.0) * 0.3; if (f.b > 0.1) c = f.r > 0.4 ? vec3(1.9, 1.15, 0.5) : land; }
        else { float t = uEye / max(-d.y, 0.0016), k = 1.0 / (1.0 + t * 0.022); vec2 p = d.xz * t; p.y -= uGone;
          vec2 q = vec2(p.x + p.y * 0.35, p.y); float a = n1(q * vec2(0.55, 0.9) + vec2(uT * 0.5, uT * 0.32)), b = n1(q * vec2(1.7, 2.6) - vec2(uT * 0.7, -uT * 0.5)), w = (a - 0.5) * 0.7 + (b - 0.5) * 0.45;
          vec3 r = normalize(vec3(d.x + w * 0.10 * k, -d.y + 0.03 + abs(w) * 0.34 * k + 0.05 * k, d.z)); float fr = 0.16 + 0.84 * pow(1.0 - min(1.0, -d.y + 0.02 + w * 0.10), 5.0);
          c = mix(vec3(0.030, 0.085, 0.125) * (1.0 + w * 0.8), air(r), fr);
          float s = dot(normalize(d.xz), normalize(uSun.xz)), lane = pow(max(s, 0.0), mix(260.0, 900.0, k)); float spark = smoothstep(0.62, 0.95, a * 0.55 + b * 0.62) * k + (1.0 - k) * 0.33;
          c += vec3(2.6, 1.25, 0.52) * lane * (0.10 + 1.5 * spark) + vec3(1.0, 0.45, 0.2) * pow(max(s, 0.0), 40.0) * 0.12; }
        gl_FragColor = vec4(c * uDim, 0.0); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), m); o.frustumCulled = false; o.renderOrder = -6; o.matrixAutoUpdate = false; return o;
}
/** Where his shadow falls, and the dark touch under each foot. It has the shape of the road and nothing of its own to show. */
function shade(hill, feet) {
  const m = new THREE.ShadowMaterial({ color: '#1a1020', opacity: 0.62, toneMapped: false, ...FAR.card }); m.depthWrite = false;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, hill.u, { uFeet: { value: feet } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HILL}\nvarying vec2 vW;`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += hill(-position.z); vW = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform vec4 uFeet[2];').replace(/gl_FragColor = vec4\( color, opacity \* \( 1\.0 - getShadowMask\(\) \) \);/, `float dark = opacity * (1.0 - getShadowMask()), edge = smoothstep(1.0, 0.75, length((vW - vec2(1.0, 0.4)) / vec2(3.6, 3.2)));
      for (int i = 0; i < 2; i++) { vec2 o = (vW - uFeet[i].xy) / vec2(0.115, 0.20); dark = 1.0 - (1.0 - dark) * (1.0 - 0.62 * exp(-dot(o, o)) * uFeet[i].z); }
      gl_FragColor = vec4(color, dark * edge);`);
  };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 6.6, 1, 14).rotateX(-PI / 2).translate(1.0, 0.014, 0.4), m); o.receiveShadow = true; o.renderOrder = 1; o.frustumCulled = false; o.matrixAutoUpdate = false; return o;
}

/** An arena like the others for whoever lights it, draws it and puts it away; the road is moved by the scene of the exercise (runview.js). */
export class Promenade extends Arena {
  constructor(stage) {
    super('lungomare', stage); const M = this.set.material, U = M.uniforms, H = (this.hill = new Hill()); this.gone = 0; this.back = 8; this.beam.mesh.visible = this.air.visible = false;
    this.feet = [new THREE.Vector4(), new THREE.Vector4()]; Object.assign(U, H.u, { uSea: { value: -SHORE }, uSun: { value: SUN }, uGold: { value: new THREE.Color(GOLD) } }); U.uRange.value.set(10, 84, 0.93);
    M.vertexShader = `attribute vec3 color, uvl; attribute float glow, foot; uniform float uSea; varying vec3 vC, vU, vE; varying float vG, vD, vOn; ${HILL}
      void main(){ vOn = 1.0; vC = color; vU = uvl; vG = glow; vec4 w = modelMatrix * vec4(position, 1.0); w.y += foot > 5e3 ? uSea : hill(-(w.z + foot)); vE = w.xyz - cameraPosition; vec4 p = viewMatrix * w; vD = -p.z; gl_Position = projectionMatrix * p; }`;
    M.fragmentShader = M.fragmentShader.replace('varying vec3 vC, vU;', 'uniform vec3 uSun, uGold; varying vec3 vC, vU, vE;').replace('uFog * mix(0.15, 1.0, uDim)', 'mix(uFog, uGold, pow(max(dot(normalize(vE), uSun), 0.0), 6.0) * 0.7)'); // towards the sun the haze is gold
    const k = new Kit(), one = anchor(this.set.geometry); stretch(k, 1); const other = k.build(LUNGOMARE.amb, detailLayers()); other.material.dispose(); this.pair = [one, anchor(other.geometry)]; stands = null;
    this.slots = [this.set]; for (let i = 1; i < SLOTS; i++) { const m = new THREE.Mesh(one, M); m.matrixAutoUpdate = false; this.group.add(m); this.slots.push(m); }
    this.dome = dome(); this.shade = shade(H, this.feet); this.group.add(this.dome, this.shade); this.owned.push(this.pair[1], this.dome.geometry, this.dome.material, this.dome.material.uniforms.tFar.value, this.shade.geometry, this.shade.material);
    this.key.shadow.camera.far = 13; this.key.angle = 0.36; this.key.penumbra = 0.4; this.lay();
  }
  /** The sun is lower and more in front than the light on him: from there he would be nothing but a dark shape. */
  place() { this.key.position.set(-5.2, 5.3, -3.6); this.rimA.position.set(-1.2, 2.6, 4.2); this.rimB.position.set(3.6, 2.4, -2.6); }
  /** Lays the stretches for the metres already run. back: how many metres of road there are behind him (more when he is seen from the front). climb: how much higher than the start he is. */
  lay(climb = 0) {
    const n = Math.floor(this.gone / LONG), f = this.gone - n * LONG; for (let i = 0; i < SLOTS; i++) { const m = this.slots[i]; m.geometry = this.pair[(((n + i - Math.round((this.back - 8) / LONG)) % 2) + 2) % 2]; m.matrix.makeTranslation(0, 0, this.back + f - i * LONG); m.matrixWorldNeedsUpdate = true; }
    this.set.material.uniforms.uSea.value = -SHORE - climb;
  }
  /** Before every picture. eye: height of the camera. */
  look(eye, t) { const u = this.dome.material.uniforms; u.uEye.value = Math.max(1.2, eye - this.set.material.uniforms.uSea.value); u.uGone.value = this.gone % 4096; u.uT.value = t; }
}
