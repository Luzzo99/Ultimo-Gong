// The places: ring, three arenas and the gym. Scenery is built from simple shapes with baked
// light (see kit.js); only the ring and the boxers are lit in real time.
import * as THREE from 'three';
import { Kit, TEX, detailLayers } from './kit.js';
import { Crowd } from './crowd.js';
import { mulberry } from './gear.js';
import { FAR } from './stage.js';
import { groundMaterial, groundTrack } from './ground.js';
import { Beams, Boards, CLOTHS, prints, ringside, sheet, SPONSORS, tower, truss, TRUSS } from './venue.js';

const F = -1.05, PI = Math.PI; // floor level under the ring platform
export const HALF = 3.05;      // ropes

const canvasTex = (w, h, draw, srgb = true) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const blot = (g, x, y, r, rgb, a) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(${rgb},${a})`); k.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); };
const arcText = (g, txt, cx, cy, r, mid, step, inside) => { const n = txt.length; g.textAlign = 'center'; g.textBaseline = 'middle'; [...txt].forEach((ch, i) => { const a = mid + (i - (n - 1) / 2) * step * (inside ? -1 : 1); g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + (inside ? -PI / 2 : PI / 2)); g.fillText(ch, 0, 0); g.restore(); }); };

// ---- the ring --------------------------------------------------------------------------
function ring(A, px) {
  const R = A.ring, group = new THREE.Group(), owned = [], rnd = mulberry(77), k0 = px / 1024;
  const map = canvasTex(px, px, (g) => {
    const w = 1024, font = 'Anton, Impact, sans-serif'; g.scale(k0, k0);
    g.fillStyle = R.mat; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 90; i++) blot(g, rnd() * w, rnd() * w, 40 + rnd() * 160, rnd() > 0.5 ? '255,255,255' : '40,30,20', 0.035);
    // Three strips of cloth sewn together, and the laces of the edge.
    g.fillStyle = 'rgba(30,24,20,.20)'; for (const x of [w * 0.335, w * 0.665]) g.fillRect(x, 0, 1.5, w);
    g.fillStyle = R.skirt; g.fillRect(0, 0, w, 60); g.fillRect(0, w - 60, w, 60); g.fillRect(0, 0, 60, w); g.fillRect(w - 60, 0, 60, w);
    g.strokeStyle = R.line; g.lineWidth = 7; g.strokeRect(82, 82, w - 164, w - 164); g.lineWidth = 2; g.strokeRect(95, 95, w - 190, w - 190);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // The corners in the colours of the two boxers, the sponsors along the sides.
    for (const [x, y, c] of [[w, w, R.pads[0]], [0, 0, R.pads[1]]]) { g.save(); g.translate(x, y); g.rotate(x ? 0 : PI); g.globalAlpha = 0.85; g.fillStyle = c; g.beginPath(); g.moveTo(-98, -98); g.lineTo(-250, -98); g.lineTo(-98, -250); g.fill(); g.restore(); }
    for (let i = 0; i < 4; i++) { g.save(); g.translate(w / 2, w / 2); g.rotate((i * PI) / 2); g.globalAlpha = 0.80; g.fillStyle = R.line; g.font = `42px ${font}`; g.fillText(SPONSORS[(i * 2 + (i > 2 ? 1 : 0)) % 6], i % 2 ? 60 : -60, 366, 330); g.restore(); }
    g.save(); g.translate(w / 2, w / 2); g.rotate(-PI / 4);
    g.globalAlpha = 0.9; g.fillStyle = R.line; g.beginPath(); g.arc(0, 0, 214, 0, 7); g.fill();
    g.fillStyle = R.mat; g.beginPath(); g.arc(0, 0, 204, 0, 7); g.fill();
    g.fillStyle = R.line; g.beginPath(); g.arc(0, 0, 146, 0, 7); g.fill();
    g.font = `46px ${font}`; arcText(g, R.words[0], 0, 0, 175, -PI / 2, 0.165); arcText(g, R.words[1], 0, 0, 175, PI / 2, 0.165, true);
    g.fillStyle = R.mat; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `150px ${font}`; g.fillText('UG', 0, 8);
    g.globalAlpha = 1; g.restore();
    // Scuffs, sweat and old stories.
    for (let i = 0; i < 520; i++) { const x = w * (0.16 + rnd() * 0.68), y = w * (0.16 + rnd() * 0.68), a = rnd() * PI, L = 6 + rnd() * 32; g.strokeStyle = `rgba(30,24,20,${0.04 + rnd() * 0.09})`; g.lineWidth = 0.6 + rnd() * 2.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + rnd() * 6 - 3, y + Math.sin(a) * L * 0.5 + rnd() * 6 - 3, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    for (let i = 0; i < 60; i++) blot(g, w * (0.2 + rnd() * 0.6), w * (0.2 + rnd() * 0.6), 8 + rnd() * 26, '46,36,30', 0.10);
    for (let i = 0; i < 26; i++) { const x = w * (0.15 + rnd() * 0.7), y = w * (0.15 + rnd() * 0.7), r = 1.5 + rnd() * 5; blot(g, x, y, r * 2, '96,30,22', 0.34); for (let j = 0; j < 4; j++) blot(g, x + (rnd() - 0.5) * r * 7, y + (rnd() - 0.5) * r * 7, r * (0.3 + rnd() * 0.5), '96,30,22', 0.34); }
  });
  map.anisotropy = 8;
  const floorMat = groundMaterial(map), top = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 7.1), floorMat);
  top.rotation.x = -PI / 2; top.receiveShadow = true;
  const sh = prints(R, R.side), P0 = HALF + 0.17, pad = (i, x, z) => ['pad' + i, 0.27, 1.22, x * (P0 - 0.0525), 0.88, z * (P0 - 0.0525), Math.atan2(-x, -z)];
  const sheetGeo = sheet([['skirt0', 7.1, 1.05, 0, F / 2, 3.55, 0], ['skirt1', 7.1, 1.05, 3.55, F / 2, 0, PI / 2], ['skirt0', 7.1, 1.05, 0, F / 2, -3.55, PI], ['skirt1', 7.1, 1.05, -3.55, F / 2, 0, -PI / 2], pad(0, 1, 1), pad(1, -1, -1), pad(2, 1, -1), pad(3, -1, 1), ...(A.side ? CLOTHS : [])], sh.at);
  const sheetMat = new THREE.MeshStandardMaterial({ map: sh.t, roughness: 0.72 }), printed = new THREE.Mesh(sheetGeo, sheetMat); printed.receiveShadow = true;
  group.add(top, printed);
  owned.push(map, floorMat, top.geometry, sh.t, sheetMat, sheetGeo);

  // Posts, pads and ropes share one mesh with vertex colours.
  const k = new Kit(), P = HALF + 0.17;
  for (const [x, z, c] of [[1, 1, R.pads[0]], [-1, -1, R.pads[1]], [1, -1, R.pads[2]], [-1, 1, R.pads[2]]]) {
    k.cyl(0.05, 0.05, 1.62, R.post, { x: x * (P + 0.10), y: 0.76, z: z * (P + 0.10), n: 14 });
    k.ball(0.065, R.post, { x: x * (P + 0.10), y: 1.58, z: z * (P + 0.10) });
    k.box(0.27, 1.22, 0.09, c, { x: x * (P - 0.02), y: 0.88, z: z * (P - 0.02), ry: PI / 4 * (x * z > 0 ? 1 : -1), seg: 0.3 });
    // Turnbuckles: rope, screw, post.
    for (let i = 0; i < 4; i++) { const y = 0.42 + i * 0.32; k.cyl(0.028, 0.028, 0.16, '#b9bdc2', { x: x * (P + 0.045), y, z: z * (P + 0.045), rx: PI / 2, ry: PI / 4 * (x * z > 0 ? 1 : -1), n: 8 }); }
  }
  R.ropes.forEach((c, i) => {
    const y = 0.42 + i * 0.32;
    for (let s = 0; s < 4; s++) {
      const a = (s * PI) / 2, pts = [];
      for (let t = -4; t <= 4; t++) { const u = (t / 4) * P, d = HALF + 0.02 + (Math.abs(t) === 4 ? 0.13 : 0), yy = y - 0.02 * (1 - (t / 4) ** 2); pts.push([Math.cos(a) * u + Math.sin(a) * d, yy, -Math.sin(a) * u + Math.cos(a) * d]); }
      k.tube(pts, 0.021, c, { seg: 20, n: 7 });
      if (!i) for (const u of [-1.05, 1.05]) k.box(0.05, 0.98, 0.012, R.strap || '#f0e8d6', { x: Math.cos(a) * u + Math.sin(a) * (HALF + 0.02), y: 0.90, z: -Math.sin(a) * u + Math.cos(a) * (HALF + 0.02), ry: a });
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(k.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k.C, 3)); g.setIndex(k.I);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), frame = new THREE.Mesh(g, m), ropes = elastic(m), near = veil(group, [[frame, elastic], [printed]]);
  frame.receiveShadow = true;
  group.add(frame);
  owned.push(g, m, ...near.owned);
  return { group, owned, floor: floorMat, ropes: ropes.sides, near };
}

/** Adds a step to what happens to a material before it is compiled. */
const also = (m, key, f) => { const was = m.onBeforeCompile, k = (m.userData.keys ||= []); k.push(key); m.onBeforeCompile = (s, r) => { if (k.length > 1) was(s, r); f(s); }; m.customProgramCacheKey = () => k.join('|'); };
/** What stands between a camera outside the ring and the boxers (ropes, posts, pads) turns to a shadow of itself: solid
 *  beyond uNear.y metres from the camera, a sixth of it nearer than uNear.x. */
function veil(group, list) {
  const uNear = { value: new THREE.Vector2(-2, -1) }, ghosts = [], owned = [];
  const fade = (m, ghost) => also(m, ghost ? 'ghost' : 'solid', (s) => {
    s.uniforms.uNear = uNear; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uNear;')
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat solid = smoothstep(uNear.x, uNear.y, vViewPosition.z); ${ghost ? 'if (solid > 0.999) discard; diffuseColor.a = mix(0.13, 1.0, solid * solid);' : 'if (solid < 0.999) discard;'}`);
  });
  for (const [mesh, more] of list) {
    const m = mesh.material.clone(), g = new THREE.Mesh(mesh.geometry, m); m.transparent = true; m.depthWrite = false; if (more) more(m, mesh.material.userData.u); fade(mesh.material, false); fade(m, true);
    g.visible = false; g.renderOrder = 4; g.receiveShadow = true; group.add(g); ghosts.push(g); owned.push(m);
  }
  return { owned, set(a, b) { uNear.value.set(a, b); for (const g of ghosts) g.visible = b > 0; } };
}
/** The four sides of the ring give under a weight: x is how far, `at` is where along the rope. Sides: +x, -x, +z, -z. */
function elastic(m, shared) {
  const u = shared || [0, 1, 2, 3].map(() => new THREE.Vector2()); m.userData = { u };
  also(m, 'elastic', (s) => {
    s.uniforms.uRope = { value: u };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform vec2 uRope[4];
      float pluck(float t, vec2 r, float y) { float k = min((t + 3.22) / (r.x + 3.22), (3.22 - t) / (3.22 - r.x)); k = clamp(k, 0.0, 1.0); return r.y * k * k * (3.0 - 2.0 * k) * smoothstep(0.20, 1.05, y); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      if (abs(position.x) > 3.0 && abs(position.z) < 3.0) transformed.x += position.x > 0.0 ? pluck(position.z, uRope[0], position.y) : -pluck(position.z, uRope[1], position.y);
      if (abs(position.z) > 3.0 && abs(position.x) < 3.0) transformed.z += position.z > 0.0 ? pluck(position.x, uRope[2], position.y) : -pluck(position.x, uRope[3], position.y);`);
  });
  return { sides: u.map((v) => ({ v, x: 0, s: 0, at: 0 })) };
}

// ---- small helpers shared by the scenes ----------------------------------------------------
/** Glowing lettering: tubes of light on a transparent card. */
function neon(txt, color, h, { font = 'Bowlby One', frame = false, power = 2.6 } = {}) {
  const probe = document.createElement('canvas').getContext('2d'); probe.font = `100px "${font}", Impact, sans-serif`;
  const w = probe.measureText(txt).width + 90, W = Math.min(1024, Math.ceil(w)), H = 190;
  const t = canvasTex(W, H, (g) => {
    g.font = `100px "${font}", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const [lw, a, c] of [[34, 0.10, color], [20, 0.18, color], [9, 0.9, color], [3, 1, '#ffffff']]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = lw; g.strokeText(txt, W / 2, H / 2 + 6, W - 70); if (frame) g.strokeRect(24, 24, W - 48, H - 48); }
  });
  const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false, ...FAR.light });
  m.color.setScalar(power);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((h * W) / H, h), m);
  mesh.userData.power = power;
  return mesh;
}
/** Painted card (posters, banners, backdrops). */
function card(w, h, px, draw, { dim = 0.5, double = true } = {}) {
  const t = canvasTex(px, Math.round((px * h) / w), draw), m = new THREE.MeshBasicMaterial({ map: t, side: double ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false, alphaTest: 0.4, ...FAR.card });
  m.color.setScalar(dim);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.userData.power = dim;
  return mesh;
}
export function poster(g, w, h, a, b, big, small, rnd = Math.random) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#171310'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${w * 0.10}px "Barlow Condensed", sans-serif`; g.fillText(small[0], w / 2, h * 0.075, w * 0.88);
  g.font = `${w * 0.34}px Anton, Impact, sans-serif`; big.forEach((t, i) => g.fillText(t, w / 2, h * (0.25 + i * 0.22), w * 0.9));
  g.font = `${w * 0.13}px Ultra, serif`; g.fillText(small[1], w / 2, h * 0.86, w * 0.88);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,250,235,${rnd() * 0.10})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 3); }
}
/** Dust in the light and soft layers of haze. */
function air(color, k, n = 140) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), S = new Float32Array(n), r = mulberry(31);
  for (let i = 0; i < n; i++) { P.set([(r() - 0.5) * 7, r() * 4.2, (r() - 0.5) * 7], i * 3); S[i] = r(); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color).multiplyScalar(k) }, uPx: { value: 900 }, uDim: { value: 1 } }, toneMapped: false, ...FAR.light,
    vertexShader: 'attribute float seed; uniform float uT, uPx; varying float vA; void main(){ vec3 p = position; float t = uT * (0.05 + seed * 0.08); p.x += sin(t * 3.0 + seed * 40.0) * 0.5; p.y = mod(p.y + t * 0.6, 4.2); p.z += cos(t * 2.3 + seed * 70.0) * 0.5; vec4 v = modelViewMatrix * vec4(p, 1.0); vA = (0.3 + 0.7 * seed) * smoothstep(0.4, 1.4, -v.z) * (0.6 + 0.4 * sin(uT * 2.0 + seed * 90.0)); gl_PointSize = (0.006 + 0.010 * seed) * uPx / -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform vec3 uC; uniform float uDim; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.25, 0.0, dot(d, d)); gl_FragColor = vec4(uC * a * vA * uDim, 1.0); }' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6;
  return p;
}
function fire(x, y, z, s = 1) {
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uDim: { value: 1 } }, toneMapped: false, ...FAR.light,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 vUv; uniform float uT, uDim; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vUv; float w = n(vec2(p.x * 3.0, p.y * 3.0 - uT * 2.2)) - 0.5; p.x += w * 0.35 * p.y; float d = abs(p.x - 0.5) * 2.0; float f = smoothstep(0.75 * (1.0 - p.y), 0.0, d) * smoothstep(0.0, 0.08, p.y) * (1.0 - p.y); f *= 0.6 + 0.8 * n(vec2(p.x * 6.0, p.y * 5.0 - uT * 3.6)); gl_FragColor = vec4(mix(vec3(2.6, 0.5, 0.05), vec3(6.0, 3.4, 0.9), f) * f * uDim, 1.0); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m);
  q.position.set(x, y, z); q.scale.set(0.8 * s, 1.3 * s, 1); q.renderOrder = 4;
  return q;
}

// ---- Porto Vecchio: a dock hangar at night --------------------------------------------------
function porto(k, add) {
  const r = mulberry(5), so = '#ff9540', teal = '#3fd6cf';
  k.plane(46, 46, '#5d6466', { rx: -PI / 2, y: F, tex: TEX.concrete, tile: [14, 14], seg: 1.2 });
  // Shell: corrugated walls, open gate towards the harbour (-z).
  for (const s of [1, -1]) k.plane(34, 10, '#55686b', { x: 14 * s, y: F + 5, ry: -s * PI / 2, tex: TEX.metal, tile: [17, 3], seg: 1.5 });
  k.plane(28, 10, '#55686b', { z: 16, y: F + 5, ry: PI, tex: TEX.metal, tile: [14, 3], seg: 1.5 });
  for (const s of [1, -1]) k.plane(6, 10, '#55686b', { x: s * 11, z: -15, y: F + 5, tex: TEX.metal, tile: [3, 3] });
  k.plane(16, 2.6, '#4b5c5f', { z: -15, y: F + 8.7, tex: TEX.metal, tile: [8, 1] });
  k.box(17, 0.4, 0.4, '#c9952b', { z: -14.9, y: F + 7.4, tex: TEX.plain, seg: 1 });
  k.plane(30, 34, '#20292c', { rx: PI / 2, y: F + 10, tex: TEX.metal, tile: [15, 6], seg: 2 });
  // Roof trusses and high-bay lamps.
  for (let z = -13; z <= 14; z += 4.5) {
    k.box(28, 0.2, 0.2, '#39474a', { y: F + 8.0, z, seg: 1.5 }); k.box(28, 0.2, 0.2, '#39474a', { y: F + 9.3, z, seg: 1.5 });
    for (let x = -13; x < 13; x += 2) { k.bar([x, F + 8, z], [x + 1, F + 9.3, z], 0.10, '#39474a'); k.bar([x + 1, F + 9.3, z], [x + 2, F + 8, z], 0.10, '#39474a'); }
  }
  for (const x of [-9, -3.4, 3.4, 9]) for (const z of [-9.5, -3.2, 3.2, 9.5]) {
    k.cyl(0.02, 0.02, 1.4, '#22282a', { x, y: F + 7.4, z, n: 5 }); k.cyl(0.10, 0.42, 0.40, '#2c3436', { x, y: F + 6.6, z, open: true, n: 16 });
    k.ball(0.17, so, { x, y: F + 6.45, z, glow: 9 });
    k.lamp(x, F + 6.2, z, so, Math.abs(x) + Math.abs(z) < 8 ? 7 : 13, { dir: [0, -1, 0], cone: 0.05, wrap: 0.35 });
  }
  k.lamp(0, F + 5, -17, teal, 34, { wrap: 0.5 }); k.lamp(-10, F + 2.5, -13, teal, 9); k.lamp(10, F + 2.5, -13, teal, 9);
  // Containers.
  const cols = ['#a33d2a', '#1f727b', '#c7922c', '#46565e', '#7d3441', '#2f6b50', '#b5652a', '#29506e'], names = ['LEVANTE', 'ADRIA', 'CENERE', 'BORA', 'MAREA', 'SUD'];
  const cont = (x, y, z, ry) => {
    const c = cols[Math.floor(r() * cols.length)]; k.base.makeRotationY(ry).setPosition(x, y, z);
    k.box(2.44, 2.59, 6.06, c, { y: 1.3, tex: TEX.metal, tile: [3, 1], seg: 0.9 });
    for (const [a, b] of [[1.2, 0.05], [-1.2, 0.05]]) { k.box(0.10, 2.6, 0.10, c, { x: a, y: 1.3, z: 3.03 }); k.box(0.10, 2.6, 0.10, c, { x: a, y: 1.3, z: -3.03 }); }
    for (const a of [-0.7, -0.35, 0.35, 0.7]) k.cyl(0.03, 0.03, 2.4, '#b9b3a4', { x: a, y: 1.3, z: 3.07, n: 6 });
    k.base.identity();
    return names[Math.floor(r() * names.length)];
  };
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
    const z = -9.6 + i * 6.35, x = s * 11.2; cont(x, F, z, 0);
    if (i !== 1 && i !== 2) { cont(x + s * 0.4, F + 2.6, z + (r() - 0.5), 0); }
  }
  for (let i = 0; i < 3; i++) { cont(-6.4 + i * 6.4, F, 13.6, PI / 2); if (i !== 1) cont(-6.4 + i * 6.4, F + 2.6, 13.9, PI / 2); }
  // Pallets, drums, bollards, chains and a hook.
  for (const [x, z] of [[-7.6, -11.5], [7.8, -11.2], [8.2, 10.8]]) for (let i = 0; i < 5; i++) k.box(1.2, 0.13, 1.0, '#8a6a42', { x: x + (r() - 0.5) * 0.1, y: F + 0.08 + i * 0.16, z, tex: TEX.wood });
  for (const [x, z] of [[-6.6, -9.8], [6.7, -9.6]]) { k.cyl(0.30, 0.30, 0.9, '#5b2a1c', { x, y: F + 0.45, z, n: 16, tex: TEX.plain }); k.lamp(x, F + 1.5, z, '#ff7a22', 5); add(fire(x, F + 0.85, z)); }
  for (const [x, z, h] of [[-5.6, -5.8, 3.2], [6.2, 5.2, 2.4]]) { for (let i = 0; i < 22; i++) k.add(new THREE.TorusGeometry(0.075, 0.018, 5, 8), '#6d6a62', { x, y: F + 9 - i * 0.13 - (h - 3), z, ry: i % 2 ? PI / 2 : 0, sy: 1.25 }); k.tube([[x, F + 6.0 - h + 3, z], [x + 0.02, F + 5.8 - h + 3, z], [x + 0.2, F + 5.5 - h + 3, z], [x, F + 5.25 - h + 3, z], [x - 0.17, F + 5.45 - h + 3, z]], 0.045, '#c9952b', { n: 7 }); }
  // Harbour behind the gate.
  const sea = card(74, 30, 1536, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h * 0.66); s.addColorStop(0, '#04141c'); s.addColorStop(0.55, '#0c3b45'); s.addColorStop(0.86, '#3f6d66'); s.addColorStop(1, '#d98a45'); g.fillStyle = s; g.fillRect(0, 0, w, h * 0.66);
    blot(g, w * 0.60, h * 0.23, 150, '190,230,220', 0.55); g.fillStyle = '#e6efe0'; g.beginPath(); g.arc(w * 0.60, h * 0.23, 21, 0, 7); g.fill();
    for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(210,240,235,${r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.38, 1.6, 1.6); }
    g.fillStyle = '#06161b'; for (let x = 0; x < w; x += 18 + r() * 40) { const H = 12 + r() * 46; g.fillRect(x, h * 0.66 - H, 14 + r() * 50, H); }
    for (let i = 0; i < 240; i++) { g.fillStyle = r() > 0.35 ? 'rgba(255,176,84,.9)' : 'rgba(150,235,225,.8)'; g.fillRect(r() * w, h * (0.60 + r() * 0.055), 2, 2); }
    const crane = (x, y, S, f) => { g.save(); g.translate(x, y); g.scale(f * S, S); g.strokeStyle = '#041014'; g.lineWidth = 9; g.beginPath(); for (const [a, b, c, d] of [[-34, 0, -26, -210], [34, 0, 26, -210], [-32, -90, 32, -90], [-26, -210, 26, -210], [-90, -214, 250, -214], [0, -214, 0, -300], [0, -300, 246, -216], [0, -300, -88, -216], [-30, -90, 30, 0], [30, -90, -30, 0]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); g.fillStyle = '#041014'; g.fillRect(-90, -236, 56, 30); g.lineWidth = 2; g.beginPath(); g.moveTo(170, -214); g.lineTo(170, -110); g.stroke(); g.fillRect(142, -112, 56, 24); g.fillStyle = '#ff3b28'; for (const [a, b] of [[0, -304], [248, -220]]) { g.beginPath(); g.arc(a, b, 5, 0, 7); g.fill(); } g.restore(); };
    crane(w * 0.40, h * 0.665, 1.02, 1); crane(w * 0.70, h * 0.665, 0.86, -1); crane(w * 0.18, h * 0.665, 0.62, 1); crane(w * 0.90, h * 0.665, 0.7, -1);
    const q = g.createLinearGradient(0, h * 0.66, 0, h); q.addColorStop(0, '#3a4c46'); q.addColorStop(0.25, '#0d2f35'); q.addColorStop(1, '#03090c'); g.fillStyle = q; g.fillRect(0, h * 0.66, w, h * 0.34);
    for (let i = 0; i < 420; i++) { const y = h * (0.665 + r() ** 1.6 * 0.3), W = 8 + (y - h * 0.66) * 0.5; g.fillStyle = r() > 0.4 ? `rgba(255,160,80,${0.08 + r() * 0.28})` : `rgba(140,230,220,${0.06 + r() * 0.2})`; g.fillRect(r() * w, y, W * (0.4 + r()), 1.6); }
  }, { dim: 0.55 });
  sea.position.set(0, F + 7, -34); add(sea);
  const n1 = neon('PORTO VECCHIO', '#ff7a2c', 1.7, { font: 'Bowlby One' }); n1.position.set(0, F + 7.4, 15.8); n1.rotation.y = PI; add(n1); k.lamp(0, F + 6.6, 14.5, '#ff7a2c', 9);
  for (const s of [1, -1]) { const b = card(1.7, 3.6, 384, (g, w, h) => poster(g, w, h, s > 0 ? '#e0762f' : '#2ba7a0', '#e8c77a', ['NOTTE', 'DI BOXE'], ['ULTIMO GONG PRESENTA', 'MOLO DI LEVANTE'], r), { dim: 0.35 }); b.position.set(s * 8.4, F + 5.6, -13.8); b.rotation.y = -s * 0.5; add(b); }
}

// ---- Mercato Coperto: iron, glass and a thousand bulbs -----------------------------------------
function mercato(k, add) {
  const r = mulberry(8), green = '#2b6a55', warm = '#ffc873';
  k.plane(46, 46, '#8a7a66', { rx: -PI / 2, y: F, tex: TEX.tiles, tile: [20, 20], seg: 1.2 });
  const xs = [-13, -7.2, 7.2, 13], zs = [-13, -7.8, -2.6, 2.6, 7.8, 13];
  // Cast-iron columns, arches and lattice.
  for (const x of xs) for (const z of zs) {
    k.cyl(0.16, 0.22, 0.5, green, { x, y: F + 0.25, z, n: 10 }); k.cyl(0.095, 0.12, 4.6, green, { x, y: F + 2.6, z, n: 10, hs: 5 }); k.cyl(0.24, 0.12, 0.35, '#c9a24a', { x, y: F + 5.0, z, n: 10 });
    k.cyl(0.10, 0.10, 2.4, green, { x, y: F + 6.3, z, n: 8, hs: 2 });
  }
  const arch = (ax, az, bx, bz, y, h) => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([ax + (bx - ax) * t, y + Math.sin(t * PI) * h, az + (bz - az) * t]); } k.tube(pts, 0.07, green, { seg: 20, n: 5 }); k.bar([ax, y + h + 0.12, az], [bx, y + h + 0.12, bz], 0.12, green); for (let i = 1; i < 10; i++) { const p = pts[i]; if (y + h + 0.1 - p[1] > 0.12) k.bar(p, [p[0], y + h + 0.1, p[2]], 0.035, green); } };
  for (const x of xs) for (let i = 0; i < zs.length - 1; i++) arch(x, zs[i], x, zs[i + 1], F + 5.1, 1.5);
  for (const z of zs) { arch(-7.2, z, 7.2, z, F + 6.4, 2.7); arch(-13, z, -7.2, z, F + 5.1, 1.5); arch(7.2, z, 13, z, F + 5.1, 1.5); }
  // Glass roof at night.
  for (const s of [1, -1]) { k.plane(8.2, 30, '#17323c', { x: s * 3.8, y: F + 9.9, rx: PI / 2, ry: s * 0.32, seg: 1.4 }); k.plane(7, 30, '#142a33', { x: s * 10.4, y: F + 7.6, rx: PI / 2, ry: s * 0.22, seg: 1.4 }); for (let z = -14; z <= 14; z += 1.6) k.bar([0, F + 11.1, z], [s * 7.6, F + 8.7, z], 0.05, green); }
  // Strings of bulbs.
  const string = (a, b, sag, n) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } k.tube(pts, 0.012, '#1a1512', { seg: n, n: 3 }); pts.forEach((p, i) => { if (i % 1 === 0) k.ball(0.052, warm, { x: p[0], y: p[1] - 0.07, z: p[2], n: 6, m: 5, glow: 7 }); if (i % 6 === 3) k.lamp(p[0], p[1] - 0.2, p[2], '#ffb45e', 2.4, { wrap: 0.5 }); }); };
  for (const z of zs) { string([-7.2, F + 6.3, z], [7.2, F + 6.3, z + 1.2], 0.9, 26); }
  for (const s of [1, -1]) { string([s * 7.2, F + 6.2, -13], [s * 7.2, F + 6.2, 13], 0.5, 40); string([s * 7.2, F + 6.3, -8], [s * 0.6, F + 7.0, 8], 1.1, 26); }
  // Stalls with striped awnings.
  const fruit = ['#d8432b', '#e8a52a', '#7da63a', '#f0d24a', '#8a2f4a', '#e4742c'], aw = ['#c63a2c', '#2f8a6a', '#d99a2b', '#3b6f9c'];
  const stall = (x, z, ry, i) => {
    k.base.makeRotationY(ry).setPosition(x, F, z);
    k.box(3.0, 0.9, 1.1, '#6b4a2e', { y: 0.45, tex: TEX.wood, tile: [2, 1], seg: 0.8 });
    for (let c = 0; c < 4; c++) { k.box(0.68, 0.24, 0.9, '#a57a45', { x: -1.1 + c * 0.73, y: 1.02, z: 0.08, rx: 0.25, tex: TEX.wood }); const f = fruit[Math.floor(r() * fruit.length)]; for (let q = 0; q < 12; q++) k.ball(0.085, f, { x: -1.32 + c * 0.73 + (q % 4) * 0.15, y: 1.17 + (q % 3) * 0.03, z: 0.34 - Math.floor(q / 4) * 0.24, n: 6, m: 5 }); }
    for (const s of [1, -1]) k.cyl(0.035, 0.035, 2.7, '#3a2a1c', { x: s * 1.55, y: 1.35, z: 0.6, n: 6 });
    k.plane(3.5, 1.9, aw[i % 4], { y: 2.62, z: 0.35, rx: -PI / 2 + 0.38, tex: TEX.awning, tile: [1.5, 1], seg: 0.6 }); k.plane(3.5, 0.32, aw[i % 4], { y: 2.12, z: 1.24, tex: TEX.awning, tile: [1.5, 1] });
    k.ball(0.09, warm, { y: 2.1, z: 0.4, n: 8, glow: 10 }); k.base.identity(); const dx = Math.sin(ry), dz = Math.cos(ry); k.lamp(x + dx * 0.5, F + 2.0, z + dz * 0.5, '#ffbe6a', 2.4, { wrap: 0.4 });
  };
  let i = 0; for (const s of [1, -1]) for (const z of [-10.4, -5.2, 0, 5.2, 10.4]) stall(s * 10.6, z, -s * PI / 2, i++);
  for (const x of [-4.6, 0, 4.6]) { stall(x, -12.6, 0, i++); stall(x, 12.6, PI, i++); }
  // End walls: great arched windows.
  for (const s of [1, -1]) {
    const w = card(30, 12, 1024, (g, W, H) => { g.fillStyle = '#20302c'; g.fillRect(0, 0, W, H); for (const [cx, hw, top] of [[W / 2, 150, 40], [W * 0.2, 105, 130], [W * 0.8, 105, 130]]) { const gr = g.createLinearGradient(0, top, 0, H); gr.addColorStop(0, '#2f6f8f'); gr.addColorStop(1, '#0d2733'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - hw, H); g.lineTo(cx - hw, top + hw); g.arc(cx, top + hw, hw, PI, 0); g.lineTo(cx + hw, H); g.fill(); g.strokeStyle = '#122a24'; g.lineWidth = 7; g.stroke(); g.lineWidth = 4; g.beginPath(); for (let a = -3; a <= 3; a++) { g.moveTo(cx + (a * hw) / 3.5, H); g.lineTo(cx + (a * hw) / 3.5, top + hw - Math.sqrt(Math.max(0, hw * hw - ((a * hw) / 3.5) ** 2))); } for (let y = top + hw; y < H; y += 46) { g.moveTo(cx - hw, y); g.lineTo(cx + hw, y); } g.stroke(); } }, { dim: 0.42 });
    w.position.set(0, F + 5.6, s * 15.4); w.rotation.y = s > 0 ? PI : 0; add(w); k.lamp(0, F + 6, s * 14, '#5fb6d8', 10, { wrap: 0.5 });
  }
  for (const s of [1, -1]) k.plane(32, 9, '#5a4a3a', { x: s * 14.6, y: F + 4.2, ry: -s * PI / 2, tex: TEX.brick, tile: [12, 4], seg: 1.5 });
  for (const [t, c, x, y, z, ry, h] of [['PESCE FRESCO', '#36e0ff', 13.9, 4.6, -4, -PI / 2, 1.1], ['SALUMI', '#ff4d6d', -13.9, 4.5, 3.4, PI / 2, 1.1], ['CAFFÈ', '#ffd23a', 13.9, 4.5, 6.4, -PI / 2, 1.0], ['FRUTTA', '#6dff8a', -13.9, 4.7, -6.2, PI / 2, 1.0], ['MERCATO COPERTO', '#ff5a8a', 0, 6.4, -14.6, 0, 1.4], ['MERCATO COPERTO', '#ff5a8a', 0, 6.4, 14.6, PI, 1.4]]) { const n = neon(t, c, h); n.position.set(x, F + y, z); n.rotation.y = ry; add(n); k.lamp(x * 0.93, F + y - 0.3, z * 0.93, c, 5, { wrap: 0.5 }); }
}

// ---- Teatro Imperiale: velvet, gold and four tiers of boxes ------------------------------------------
function teatro(k, add) {
  const gold = '#d9a441', red = '#7d1222', cream = '#d8c39a', warm = '#ffd9a0';
  k.plane(46, 46, '#6a1420', { rx: -PI / 2, y: F, tex: TEX.plain, tile: [8, 8], seg: 1.2 });
  const A0 = -PI * 0.5 + 0.62, A1 = PI * 1.5 - 0.62, n = 60; // open towards -z: the stage
  const ringWall = (r0, r1, y0, y1, color, o = {}) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, true, PI / 2 - A1, A1 - A0); const N = g.attributes.normal; if (!o.out) for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); return k.add(g, color, { y: (y0 + y1) / 2, tile: [o.t || 40, o.v || 1], ...o }); };
  const slab = (r0, r1, y, color, down) => { const g = new THREE.RingGeometry(r0, r1, n, 1, A0, A1 - A0); k.add(g, color, { y, rx: down ? PI / 2 : -PI / 2, tex: TEX.plain, sy: down ? 1 : -1 }); };
  for (let t = 0; t < 4; t++) {
    const y = F + 2.5 + t * 2.75, R = 10.6 + t * 0.28;
    ringWall(R, R, y - 0.05, y + 0.98, gold, { tex: TEX.gold, t: 30 }); ringWall(R - 0.06, R - 0.06, y + 0.96, y + 1.06, '#8e1a2a', {}); ringWall(R - 0.04, R - 0.04, y - 0.16, y - 0.02, cream, {});
    slab(R, 13.6, y, '#4c0e18'); slab(R, 13.6, y - 0.14, '#7a5a36', true);
    ringWall(13.6, 13.6, y, y + 2.62, red, { tex: TEX.cloth, t: 26 });
    for (let i = 0; i <= 26; i++) {
      const a = A0 + ((A1 - A0) * i) / 26, c = Math.cos(a), s = Math.sin(a);
      k.cyl(0.055, 0.07, 1.66, gold, { x: c * (R + 0.12), y: y + 1.85, z: s * (R + 0.12), n: 7 }); k.box(0.10, 2.6, 2.7, '#5a0f1c', { x: c * (R + 1.7), y: y + 1.3, z: s * (R + 1.7), ry: PI / 2 - a, tex: TEX.plain });
      for (const d of [-0.05, 0.05]) k.ball(0.055, warm, { x: Math.cos(a + d * 0.5) * (R - 0.16), y: y + 1.20, z: Math.sin(a + d * 0.5) * (R - 0.16), n: 6, m: 5, glow: 5 });
      if (i % 2 === 0) { k.lamp(c * (R - 0.7), y + 1.35, s * (R - 0.7), '#ffbf73', 1.15, { wrap: 0.4 }); k.lamp(c * (R + 1.3), y + 2.3, s * (R + 1.3), '#ff9c5a', 0.9, { wrap: 0.6 }); }
      // Swag of velvet over each box.
      if (i < 26) { const m = a + (A1 - A0) / 52, w = (R + 0.1) * (A1 - A0) / 26, pts = []; for (let q = 0; q <= 6; q++) { const u = q / 6 - 0.5; pts.push([Math.cos(m) * (R + 0.1) - Math.sin(m) * u * w, y + 2.60 - (0.25 - u * u) * 1.5, Math.sin(m) * (R + 0.1) + Math.cos(m) * u * w]); } k.tube(pts, 0.10, '#8e1628', { n: 5, seg: 10, sy: 1 }); }
    }
  }
  // Dome with a painted sky and the great chandelier.
  const top = F + 13.6;
  ringWall(11.6, 11.6, top - 0.2, top + 0.7, gold, { tex: TEX.gold, t: 24 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(13.5, 40, 12, 0, PI * 2, 0, PI * 0.33), new THREE.MeshBasicMaterial({ ...FAR.solid, side: THREE.BackSide, toneMapped: false, map: canvasTex(1024, 512, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#e9c98a'); s.addColorStop(0.35, '#8fa6a8'); s.addColorStop(0.8, '#4c6a80'); s.addColorStop(1, '#a9762f'); g.fillStyle = s; g.fillRect(0, 0, w, h); const q = mulberry(4);
    for (let i = 0; i < 130; i++) blot(g, q() * w, h * (0.25 + q() * 0.6), 20 + q() * 60, q() > 0.4 ? '255,236,206' : '196,132,104', 0.20);
    g.strokeStyle = '#8b6426'; g.lineWidth = 9; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo((i * w) / 12, 0); g.lineTo((i * w) / 12, h); g.stroke(); } g.fillStyle = '#c99a3c'; g.fillRect(0, h - 34, w, 34); }) }));
  dome.material.color.setScalar(0.34); dome.userData.power = 0.34; dome.position.y = top - 8.6; add(dome);
  for (const [R, y, m] of [[2.4, 0, 30], [1.7, 0.7, 22], [0.95, 1.35, 14]]) { k.add(new THREE.TorusGeometry(R, 0.05, 6, 40), gold, { y: F + 9.6 + y, rx: PI / 2 }); for (let i = 0; i < m; i++) { const a = (i / m) * PI * 2; k.ball(0.07, warm, { x: Math.cos(a) * R, y: F + 9.78 + y, z: Math.sin(a) * R, n: 6, m: 5, glow: 6 }); k.add(new THREE.OctahedronGeometry(0.06), '#ffe9c4', { x: Math.cos(a) * R, y: F + 9.42 + y, z: Math.sin(a) * R, sy: 2.2, glow: 1.6 }); k.bar([Math.cos(a) * R, F + 9.6 + y, Math.sin(a) * R], [Math.cos(a) * R * 0.45, F + 10.7 + y * 0.8, Math.sin(a) * R * 0.45], 0.018, '#f3d9a0', { glow: 0.7 }); } }
  k.cyl(0.05, 0.05, 3, gold, { y: F + 12.4 }); k.lamp(0, F + 9.2, 0, '#ffd08a', 13, { wrap: 0.4 });
  // The stage: arch and curtain.
  const curtain = new THREE.PlaneGeometry(13, 9.4, 130, 6), cp = curtain.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i) / 9.4 + 0.5; cp.setZ(i, Math.sin(x * 5.2) * 0.16 * (0.5 + 0.5 * (1 - y)) + Math.sin(x * 11.7 + 2) * 0.05); }
  curtain.computeVertexNormals(); k.add(curtain, '#9c1a2c', { z: -11.2, y: F + 5.1, tex: TEX.plain, tile: [1, 1] });
  k.box(13, 0.32, 0.12, gold, { z: -10.95, y: F + 0.75, tex: TEX.gold, tile: [10, 1], seg: 1 });
  for (const s of [1, -1]) { k.box(1.5, 11.4, 0.9, cream, { x: s * 7.3, y: F + 5.7, z: -10.9, tex: TEX.gold, tile: [1, 5], seg: 1 }); k.cyl(0.32, 0.36, 9.6, gold, { x: s * 6.35, y: F + 5.1, z: -10.3, n: 14, hs: 8 }); k.cyl(0.55, 0.34, 0.7, gold, { x: s * 6.35, y: F + 10.1, z: -10.3, n: 14 }); k.lamp(s * 4.9, F + 1.6, -8.6, '#ffb35c', 5); k.lamp(s * 4.2, F + 7.5, -8.4, '#ffc98a', 5); }
  k.box(16, 1.7, 0.9, gold, { y: F + 11.1, z: -10.9, tex: TEX.gold, tile: [10, 1], seg: 1 }); k.lamp(0, F + 9.4, -8.4, '#ffcf90', 5);
  k.box(16, 0.95, 2.4, '#4a2a16', { y: F + 0.48, z: -11.6, tex: TEX.wood, seg: 1 }); for (let x = -5.5; x <= 5.6; x += 1.1) { k.ball(0.09, warm, { x, y: F + 1.0, z: -10.35, n: 8, glow: 9 }); k.lamp(x, F + 1.1, -10.0, '#ffb765', 0.9); }
  const crest = neon('TEATRO IMPERIALE', '#ffb84a', 1.15, { font: 'Ultra', power: 1.8 }); crest.position.set(0, F + 11.1, -10.35); add(crest);
}

// ---- The gym -------------------------------------------------------------------------------------------
function palestra(k, add) {
  const r = mulberry(12);
  k.plane(16, 20, '#a57c50', { rx: -PI / 2, y: 0, tex: TEX.wood, tile: [15, 11], seg: 0.8 });
  k.plane(20, 6, '#98604a', { x: -8, y: 3, ry: PI / 2, tex: TEX.brick, tile: [8, 3], seg: 0.8 }); k.plane(20, 6, '#98604a', { x: 8, y: 3, ry: -PI / 2, tex: TEX.brick, tile: [8, 3], seg: 0.8 });
  k.plane(16, 6, '#98604a', { z: -10, y: 3, tex: TEX.brick, tile: [6.5, 3], seg: 0.8 }); k.plane(16, 6, '#98604a', { z: 10, y: 3, ry: PI, tex: TEX.brick, tile: [6.5, 3], seg: 0.8 });
  k.plane(20, 1.2, '#3b7d72', { x: -7.98, y: 0.6, ry: PI / 2, seg: 0.8 }); k.plane(16, 1.2, '#3b7d72', { z: -9.98, y: 0.6, seg: 0.8 }); k.plane(20, 1.2, '#3b7d72', { x: 7.98, y: 0.6, ry: -PI / 2, seg: 0.8 }); k.plane(16, 1.2, '#3b7d72', { z: 9.98, y: 0.6, ry: PI, seg: 0.8 });
  k.plane(16, 20, '#4a4038', { rx: PI / 2, y: 6, tex: TEX.wood, tile: [6, 6], seg: 1 });
  for (let z = -8; z <= 8; z += 3.2) k.box(16, 0.34, 0.2, '#2d2a28', { y: 5.7, z, seg: 1 });
  // Tall windows with the evening sun.
  for (const z of [-6.4, -2.2, 2.2, 6.4]) { k.plane(2.7, 3.1, '#ffb15e', { x: -7.95, y: 3.6, z, ry: PI / 2, glow: 2.3 }); for (let i = -1; i <= 1; i++) k.box(0.08, 3.1, 0.06, '#1c1a18', { x: -7.9, y: 3.6, z: z + i * 0.68 }); for (let i = 0; i <= 4; i++) k.box(0.08, 0.06, 2.75, '#1c1a18', { x: -7.9, y: 2.06 + i * 0.77, z }); k.lamp(-6.6, 3.6, z, '#ffbe85', 9, { wrap: 0.35 }); }
  for (const [x, z] of [[3.2, -5], [3.2, 0.4], [3.2, 6]]) { k.cyl(0.012, 0.012, 1.4, '#111', { x, y: 5.2, z, n: 4 }); k.cyl(0.07, 0.36, 0.26, '#1f5a4c', { x, y: 4.45, z, open: true, n: 16 }); k.ball(0.10, '#ffe2ae', { x, y: 4.38, z, glow: 8 }); k.lamp(x, 4.2, z, '#ffd59a', 6.5, { dir: [0, -1, 0], cone: 0.0, wrap: 0.4 }); }
  // The gong that gives the place its name.
  k.box(0.14, 2.6, 0.14, '#5a2c1a', { x: -1.25, y: 1.3, z: -9.3 }); k.box(0.14, 2.6, 0.14, '#5a2c1a', { x: 1.25, y: 1.3, z: -9.3 }); k.box(3.0, 0.18, 0.18, '#5a2c1a', { y: 2.62, z: -9.3 });
  k.lamp(1.6, 2.9, -7.7, '#ffd9a0', 2.6); k.lamp(-1.6, 1.8, -8.0, '#8fc7c0', 1.6);
  // Bags along the wall, lockers, bench, tyres, weights.
  for (const z of [-7.4, 7.2]) { k.cyl(0.18, 0.18, 1.25, '#7a1a1a', { x: 5.4, y: 1.55, z, n: 18, hs: 4, tex: TEX.plain }); k.cyl(0.19, 0.19, 0.08, '#1a1a1a', { x: 5.4, y: 2.14, z, n: 18 }); for (let i = 0; i < 20; i++) k.add(new THREE.TorusGeometry(0.035, 0.009, 4, 6), '#8f8a80', { x: 5.4, y: 2.3 + i * 0.09, z, ry: i % 2 ? PI / 2 : 0 }); }
  for (let i = 0; i < 6; i++) { k.box(0.5, 1.95, 0.55, i % 3 === 1 ? '#8f3a2b' : '#2f6b63', { x: 7.6, y: 0.98, z: -5.4 + i * 0.6, ry: 0, tex: TEX.plain }); k.box(0.02, 1.8, 0.5, i % 3 === 1 ? '#a14837' : '#3a7c73', { x: 7.32, y: 0.98, z: -5.4 + i * 0.6 }); }
  k.box(0.45, 0.08, 2.4, '#8a6236', { x: 6.9, y: 0.46, z: -0.6, tex: TEX.wood }); for (const z of [-1.6, 0.4]) k.box(0.4, 0.44, 0.08, '#1c1a18', { x: 6.9, y: 0.22, z });
  for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.42, 0.16, 8, 20), '#1b1b1c', { x: -6.6, y: 0.18 + i * 0.3, z: 8.2, rx: PI / 2 });
  for (let i = 0; i < 5; i++) { k.cyl(0.02, 0.02, 0.42, '#9a968c', { x: 6.9, y: 0.12, z: 2.4 + i * 0.4, rx: PI / 2, ry: PI / 2, n: 6 }); for (const s of [1, -1]) k.cyl(0.09, 0.09, 0.09, '#23211f', { x: 6.9 + s * 0.17, y: 0.12, z: 2.4 + i * 0.4, rz: PI / 2, n: 10 }); }
  // A practice ring glimpsed at the back.
  k.box(5.4, 0.42, 4.6, '#3b7d72', { x: 0, y: 0.21, z: 7.6, tex: TEX.plain, seg: 1 }); k.plane(5.4, 4.6, '#c8b894', { rx: -PI / 2, y: 0.425, z: 7.6, seg: 0.8 });
  for (const [x, z] of [[-2.6, 5.4], [2.6, 5.4], [-2.6, 9.7], [2.6, 9.7]]) k.cyl(0.05, 0.05, 1.5, '#b5141f', { x, y: 1.17, z, n: 8 });
  for (const y of [0.85, 1.2, 1.55, 1.85]) { k.bar([-2.6, y, 5.4], [2.6, y, 5.4], 0.03, y > 1.8 ? '#e9dfc8' : '#b5141f'); for (const x of [-2.6, 2.6]) k.bar([x, y, 5.4], [x, y, 9.7], 0.03, '#b5141f'); }
  const ps = [['#e35b2c', '#f0c14b', ['BELLANDI', 'MORETTI'], ['1981 · FINALE NAZIONALE', 'PALAZZO DELLO SPORT']], ['#2a9d8f', '#e9c46a', ['CENERE', 'CONTRO', 'LEVANTE'], ['TORNEO DEL PORTO', 'INGRESSO LIBERO']], ['#c2243a', '#e8b04a', ['ULTIMO', 'GONG'], ['PALESTRA POPOLARE', 'DAL 1974']], ['#d99a2b', '#c2482b', ['ADA', 'BELLANDI'], ['LA REGINA DEL MOLO', '38 VITTORIE']]];
  ps.forEach((p, i) => { const c = card(1.05, 1.55, 320, (g, w, h) => poster(g, w, h, p[0], p[1], p[2], p[3], r), { dim: 0.50 }); if (i < 2) { c.position.set(-3.1 - i * 1.4, 2.5, -9.93); } else { c.position.set(3.1 + (i - 2) * 1.4, 2.5, -9.93); } add(c); });
  const sign = card(5.2, 0.95, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = `${h * 0.86}px Anton, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#efe3c6'; g.fillText('ULTIMO GONG', w / 2, h * 0.54, w * 0.96); }, { dim: 0.62 }); sign.position.set(0, 4.15, -9.92); add(sign);
}

// ---- looks of each place -------------------------------------------------------------------------------
export const ARENAS = {
  porto: {
    build: porto, amb: ['#16282d', '#0c1012'], fog: '#0b2226', exposure: 1.05, lift: '#040e0e', gain: [1.01, 1.0, 0.99], sat: 0.97,
    key: ['#ffe8cf', 118], rims: [['#ff8a35', 3.1], ['#38cfd0', 2.6]], hemi: ['#5d7f86', '#6a5540', 0.55], env: ['#ffb066', '#2fb7b8', '#4a3a2c'],
    ring: { mat: '#a9b3ad', line: '#17444a', skirt: '#17444a', ink: '#e8a04a', side: 'PORTO VECCHIO', words: ['PORTO VECCHIO', 'MOLO DI LEVANTE'], pads: ['#c4551f', '#1b6f75', '#dcd2ba'], ropes: ['#1b6f75', '#dcd2ba', '#c4551f', '#dcd2ba'], post: '#2a3436' },
    crowd: { seed: 3, key: '#ffc48c', keyK: 1.5, amb: '#1b3d46', rim: '#ff9440', rimK: 0.9, fog: '#08191c', fade: [7, 19], round: 1.14 },
    side: true, led: [[-8.2, 1.5, -9.4], [8.2, 1.5, -9.4], [-8.2, 1.5, 9.4], [8.2, 1.5, 9.4]], ledW: 4.6, wash: ['#ff8a35', '#38cfd0'],
    fill(c) { c.ringside(); c.arc(5.95, 9.0, 0.62, F, 0.08, 0, Math.PI * 2, 0.50); c.row(-10.1, -4.6, -10.1, 9.4, F + 2.6, 0.75); c.row(10.1, -4.6, 10.1, 9.4, F + 2.6, 0.75); c.row(-10.9, -3, -10.9, 3.5, F + 2.6, 0.9); c.row(10.9, -3, 10.9, 3.5, F + 2.6, 0.9); c.row(-2.8, 12.7, 2.8, 12.7, F + 2.6, 0.65); },
    beams: [[-3.4, 5.4, -3.2, -0.8, 0, -0.6, 2.2], [3.4, 5.4, 3.2, 0.8, 0, 0.6, 2.2], [3.4, 5.4, -3.2, 0.8, 0, -0.6, 2.0], [-3.4, 5.4, 3.2, -0.8, 0, 0.6, 2.0], [0, 6, -16, 0, 0, -4, 5]], beam: ['#ffa24d', 0.42], dust: ['#ffb978', 0.9],
  },
  mercato: {
    build: mercato, amb: ['#141d24', '#120d0a'], fog: '#1a1412', exposure: 1.03, lift: '#0a0410', gain: [1.01, 1.0, 0.99], sat: 1.0,
    key: ['#ffebd2', 116], rims: [['#ff4f86', 2.3], ['#4fd0ff', 2.5]], hemi: ['#7a6a72', '#6e5740', 0.6], env: ['#ffc97a', '#ff5a8a', '#3a4a52'],
    ring: { mat: '#b5a37f', line: '#1d4c3d', skirt: '#1d4c3d', ink: '#f0c65a', side: 'MERCATO COPERTO', words: ['MERCATO COPERTO', 'DOPO LA CHIUSURA'], pads: ['#c22f3f', '#1d6b56', '#f0e2c0'], ropes: ['#f0e2c0', '#c22f3f', '#f0e2c0', '#1d6b56'], post: '#1d4c3d' },
    crowd: { seed: 5, key: '#ffd29c', keyK: 1.3, amb: '#33283a', rim: '#ffb060', rimK: 0.85, fog: '#1a1210', fade: [8, 20], round: 1.12 },
    side: true, led: [[-4.9, 1.9, -12.0], [4.9, 1.9, -12.0], [-4.9, 1.9, 12.0], [4.9, 1.9, 12.0]], ledW: 4.0, wash: ['#ff4f86', '#4fd0ff'],
    fill(c) { c.ringside(); c.arc(5.95, 8.9, 0.62, F, 0.07, 0, Math.PI * 2, 0.50); for (const s of [1, -1]) for (const z of [-7.8, -2.6, 2.6, 7.8]) c.row(s * 9.2, z - 1, s * 9.2, z + 1, F + 0.45, 0.7); },
    beams: [[-3.4, 5.6, -2.4, -0.8, 0, -0.4, 2.0], [3.4, 5.6, 2.4, 0.8, 0, 0.4, 2.0], [3.4, 5.6, -2.4, 0.6, 0, -0.4, 1.9], [-3.4, 5.6, 2.4, -0.6, 0, 0.4, 1.9]], beam: ['#ffd08a', 0.34], dust: ['#ffdca0', 0.8],
  },
  teatro: {
    build: teatro, amb: ['#20100e', '#160706'], fog: '#1c0808', exposure: 0.92, lift: '#0b0305', gain: [1.01, 0.995, 0.98], sat: 0.98,
    key: ['#fff2de', 122], rims: [['#ffbe5a', 3.2], ['#ff4a4a', 1.9]], hemi: ['#8a6a5a', '#6e4434', 0.6], env: ['#ffe0a6', '#ff7a5a', '#5a1a20'],
    ring: { mat: '#b7a98f', line: '#6d0f1e', skirt: '#6d0f1e', ink: '#e5bd57', side: 'TEATRO IMPERIALE', words: ['TEATRO IMPERIALE', 'NOTTE DEL TITOLO'], pads: ['#8e1628', '#d9a441', '#f0e6d2'], ropes: ['#8e1628', '#f0e6d2', '#d9a441', '#f0e6d2'], post: '#c79a3a' },
    crowd: { seed: 7, key: '#ffdcae', keyK: 1.25, amb: '#3c1e1a', rim: '#ffc070', rimK: 0.9, fog: '#1a0707', fade: [9, 24], round: 1.10, shirts: ['#17171b', '#efe8da', '#5a0f1c', '#1b2440', '#17171b', '#3a2a4a', '#b8924a', '#17171b', '#7a1a2a', '#dcd2c0'] },
    side: true, led: [[0, 0.95, -10.35]], ledW: 7.0, wash: ['#ffb84a', '#ff3b3b'],
    fill(c) { c.ringside(); c.arc(5.95, 8.9, 0.66, F - 0.05, 0.07, 0, Math.PI * 2, 0.52); for (let t = 0; t < 4; t++) { const y = F + 2.5 + t * 2.75; c.look.round = 1; c.look.empty = 0.22; c.arc(11.5 + t * 0.28, 11.5 + t * 0.28, 1, y - 0.42, 0, -PI * 0.5 + 0.66, PI * 1.5 - 0.66, 0.66); } },
    beams: [[-4.2, 7.4, -2.6, -0.8, 0, -0.4, 2.1], [4.2, 7.4, 2.6, 0.8, 0, 0.4, 2.1], [4.2, 7.4, -2.6, 0.6, 0, -0.4, 2.0], [-4.2, 7.4, 2.6, -0.6, 0, 0.4, 2.0]], beam: ['#ffe3b0', 0.26], dust: ['#ffe6b8', 0.8],
  },
  palestra: {
    build: palestra, gym: true, amb: ['#2b2a2c', '#241a14'], fog: '#2a1c14', exposure: 1.05, lift: '#040608', gain: [1.0, 1.0, 0.99], sat: 0.98,
    key: ['#ffeed6', 96], rims: [['#ffa860', 3.0], ['#7fc4d8', 2.0]], hemi: ['#8a8078', '#5a3c26', 0.85], env: ['#ffb768', '#8fb4d8', '#6a4a34'],
    beams: [[-7.8, 4.4, -2.2, 1.5, 0, 0.6, 2.4], [-7.8, 4.4, 2.2, 1.5, 0, 4.4, 2.4], [-7.8, 4.4, -6.4, 1.5, 0, -3.6, 2.4]], beam: ['#ffae5e', 0.50], dust: ['#ffcf94', 1.0],
  },
};

export class Arena {
  constructor(id, stage) {
    const A = (this.A = ARENAS[id]);
    this.id = id; this.stage = stage; this.group = new THREE.Group(); this.owned = []; this.glows = []; this.t = 0; this.dim = 1; this.dimTo = 1;
    const add = (m) => { this.group.add(m); this.owned.push(m.geometry, m.material); if (m.material.map) this.owned.push(m.material.map); this.glows.push(m); return m; };
    const kit = new Kit(), low = stage.tier === 0;
    A.build(kit, add);
    const shine = A.beams.map((b) => ({ at: b.slice(0, 3), to: b.slice(3, 6), r: b[6], color: A.beam[0], k: A.beam[1], sway: 0, speed: 0 }));
    if (A.side) {
      truss(kit, { lamp: A.key[0], lamp2: A.wash[1] }); ringside(kit, { kit: A.ring.pads[0] });
      const led = A.led.map(([x, y, z]) => [x, y, z, x ? Math.atan2(-x, -z) : z < 0 ? 0 : PI, A.ledW]);
      if (id !== 'teatro') for (const [x, y, z, ry, w] of led) tower(kit, x, z, ry, w, y, w / 2);
      for (const [x, y, z] of led) kit.lamp(x * 0.9, y + A.ledW * 0.25, z * 0.9, A.wash[x > 0 ? 1 : 0], 5, { wrap: 0.6 });
      this.boards = new Boards(led, { a: A.ring.pads[0], b: A.ring.pads[1], ink: A.ring.ink, title: A.ring.words[0], power: 0.62 });
      this.group.add(this.boards.mesh);
      // Beams that sweep the hall: from the corners of the truss to the crowd, and from the far ends up into the haze.
      const T = 3.7;
      for (let i = 0; i < (low ? 4 : 8); i++) { const a = (i / (low ? 4 : 8)) * PI * 2 + 0.39, x = Math.sin(a), z = Math.cos(a), m = T / Math.max(Math.abs(x), Math.abs(z)); shine.push({ at: [x * m, TRUSS - 0.3, z * m], to: [x * 9.4, F, z * 9.4], r: 0.62, color: A.wash[i % 2], k: 0.55, sway: 2.2, speed: 0.45 + (i % 3) * 0.13 }); }
      for (const z of [-1, 1]) for (const x of low ? [-1, 1] : [-1, -0.45, 0.45, 1]) shine.push({ at: [x * 8.4, 4.6, z * 11.5], to: [x * 2.6, 9.5, z * 1.5], r: 1.0, color: A.wash[x * z > 0 ? 1 : 0], k: 0.50, sway: 3.2, speed: 0.36 + Math.abs(x) * 0.12 });
    }
    this.set = kit.build(A.amb, detailLayers(), { fog: A.fog, near: A.gym ? 9 : 9, far: A.gym ? 30 : 34, fogMax: A.gym ? 0.35 : 0.72 });
    this.group.add(this.set); this.owned.push(this.set.geometry, this.set.material);
    if (A.ring) { const r = ring(A, low ? 1024 : 2048); this.group.add(r.group); this.owned.push(...r.owned); this.floor = r.floor; this.strings = r.ropes; this.near = r.near; }
    if (A.crowd) { this.crowd = new Crowd(stage.r, { ...A.crowd, wash: A.wash }); A.fill(this.crowd); this.group.add(this.crowd.build()); }
    this.beam = new Beams(shine); this.air = air(A.dust[0], A.dust[1]);
    this.group.add(this.beam.mesh, this.air); this.owned.push(this.beam.g, this.beam.m, this.air.geometry, this.air.material);

    // Real lights for the ring. They follow the camera, so the picture is lit well from every side: the main lamp
    // hangs across the shoulder the camera looks over, rakes the player's back and opens the opponent's face.
    this.rig = new THREE.Group(); this.side = 1; this.yaw = 0;
    const key = (this.key = new THREE.SpotLight(A.key[0], A.key[1], 0, 0.62, 0.6, 2));
    key.castShadow = true; key.shadow.camera.near = 2; key.shadow.camera.far = 9.5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.028; // the furrow of the back is not deep enough to shade itself
    this.rimA = new THREE.DirectionalLight(A.rims[0][0], A.rims[0][1]); this.rimB = new THREE.DirectionalLight(A.rims[1][0], A.rims[1][1]);
    this.hemi = new THREE.HemisphereLight(A.hemi[0], A.hemi[1], A.hemi[2]);
    this.rig.add(key, key.target, this.rimA, this.rimA.target, this.rimB, this.rimB.target, this.hemi);
    key.target.position.set(0, 0.9, -0.1);
    this.group.add(this.rig); this.place();
    this.base = { key: A.key[1], a: A.rims[0][1], b: A.rims[1][1], h: A.hemi[2] };
    this.shadowSize();

    // Reflections: a few glowing panels in the colours of the place.
    const env = new THREE.Scene(), pan = (x, y, z, w, h, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    env.background = new THREE.Color(A.env[2]).multiplyScalar(0.10);
    pan(0, -5, 0, 20, 20, A.env[2], 0.5);
    if (A.side) { // the four sides of the truss, and the coloured walls of the hall
      for (const [x, z, w, h] of [[0, -4, 7, 1.0], [0, 4, 7, 1.0], [-4, 0, 1.0, 7], [4, 0, 1.0, 7]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(A.key[0]).multiplyScalar(8), side: THREE.DoubleSide })); m.position.set(x, 5.4, z); m.rotation.x = PI / 2; env.add(m); }
      pan(6, 2.2, -3.4, 2.0, 4, A.env[0], 5); pan(-6, 2.2, -3.4, 2.0, 4, A.env[1], 5); pan(6.4, 2.6, 3.6, 1.6, 3.4, A.env[1], 3.2); pan(-6.4, 2.6, 3.6, 1.6, 3.4, A.env[0], 3.2);
    } else { pan(0, 6, 1.5, 5, 3.4, A.key[0], 9); pan(6, 2.4, -2.6, 1.6, 4, A.env[0], 5); pan(-6, 2.4, -2.6, 1.6, 4, A.env[1], 4); pan(5, 4, 5, 1.4, 1.4, A.env[0], 3); pan(-5, 4, 4, 1.4, 1.4, A.env[0], 2); }
    const pm = new THREE.PMREMGenerator(stage.r);
    this.envRT = pm.fromScene(env, 0.03);
    pm.dispose();
    env.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }

  shadowSize() { const s = [1024, 1536, 2048, 2048][this.stage.tier]; if (this.key.shadow.mapSize.x !== s) { this.key.shadow.mapSize.set(s, s); if (this.key.shadow.map) { this.key.shadow.map.dispose(); this.key.shadow.map = null; } } }

  enter(scene) {
    const A = this.A, fx = this.stage.fx;
    scene.add(this.group);
    scene.background = null; // black, and far
    scene.environment = this.envRT.texture; scene.environmentIntensity = 0.5; scene.environmentRotation.set(0, 0, 0);
    this.scene = scene;
    fx.exposure = A.exposure; fx.sat = A.sat; fx.lift.set(A.lift); fx.gain.setRGB(...A.gain);
    this.key.shadow.needsUpdate = true;
  }
  leave() { this.group.removeFromParent(); }

  /** Hangs the lamps for a camera on the player's left (side 1) or right (-1) shoulder. */
  place() {
    const s = this.A.gym ? -1 : this.side, g = this.A.gym;
    this.key.position.set(g ? -1.5 : 2.5 * s, g ? 5.6 : 5.3, g ? 2.7 : 2.4);
    this.rimA.position.set(g ? 3.2 : 2.9 * s, 2.9, g ? -3.6 : -4.4); this.rimB.position.set(g ? -3.6 : -2.8 * s, 2.5, g ? -3.0 : -4.6); // behind the opponent: edges of light, nothing on the player's back
  }

  /** 1 = normal light, 0 = blackout. */
  lights(k, fast = 4) { this.dimTo = k; this.dimSpeed = fast; }

  /** side: the shoulder of the camera. rigs: who stands on the canvas. */
  update(dt, yaw = 0, focus, side = 1, rigs = null) {
    this.t += dt;
    this.dim += (this.dimTo - this.dim) * (1 - Math.exp(-dt * (this.dimSpeed || 4)));
    const d = this.dim, u = this.set.material.uniforms;
    u.uDim.value = d; u.uGlow.value = 0.06 + 0.94 * d;
    this.key.intensity = this.base.key * d; this.rimA.intensity = this.base.a * (0.10 + 0.9 * d); this.rimB.intensity = this.base.b * (0.22 + 0.78 * d); this.hemi.intensity = this.base.h * (0.04 + 0.96 * d);
    if (this.scene) this.scene.environmentIntensity = 0.5 * (0.05 + 0.95 * d);
    for (const g of this.glows) { const m = g.material; if (m.uniforms) { if (m.uniforms.uT) m.uniforms.uT.value = this.t; if (m.uniforms.uDim) m.uniforms.uDim.value = d; } else if (m.color && g.userData.power) m.color.setScalar(g.userData.power * (0.08 + 0.92 * d)); }
    this.wild = Math.max(0, (this.wild || 0) - dt * 0.35);
    this.beam.u.uT.value += dt * (1 + this.wild * 1.2); this.beam.u.uWild.value = this.wild; this.air.material.uniforms.uT.value = this.t;
    this.beam.u.uDim.value = this.air.material.uniforms.uDim.value = d;
    if (this.boards) this.boards.update(dt, d);
    this.air.material.uniforms.uPx.value = this.stage.H;
    if (this.crowd) { this.crowd.u.uDim.value = 0.06 + 0.94 * d; this.crowd.update(dt); }
    if (Math.abs(side - this.side) > 1e-3) { this.side += Math.max(-dt * 2.4, Math.min(dt * 2.4, side - this.side)); this.place(); }
    this.rig.rotation.y = yaw; if (this.scene && !this.A.gym) this.scene.environmentRotation.y = yaw;
    if (focus) this.rig.position.set(focus.x, 0, focus.z);
    if (this.strings) this.swing(dt, rigs);
    if (this.floor) {
      const u2 = this.floor.userData.u, c = Math.cos(yaw), q = Math.sin(yaw), to = (v, x, y, z) => v.set(x * c + z * q, y, z * c - x * q).normalize();
      to(u2.uLampA.value, -2.6 * this.side, 5.4, -1.2); to(u2.uLampB.value, 1.4 * this.side, 5.4, -3.0);
      if (rigs) groundTrack(this.floor, rigs);
    }
  }
  /** The camera is outside the ropes: what is nearer to it than the boxer in front, `d` metres away, must not cover the fight. */
  clear(d) { if (this.near) this.near.set(d > 0 ? Math.max(0.05, d - 0.95) : -2, d > 0 ? Math.max(0.1, d - 0.22) : -1); }
  /** Somebody is thrown against the ropes: axis and side, where along them, how fast (metres a second). */
  ropes(axis, way, at, speed) { if (!this.strings) return; const r = this.strings[(axis === 'x' ? 0 : 2) + (way > 0 ? 0 : 1)]; r.at = at; r.s += speed * 2.4; }
  /** The ropes hold a back, give way under it and throw it back. */
  swing(dt, rigs) {
    this.strings.forEach((r, i) => {
      let push = 0; const g = i % 2 ? -1 : 1;
      if (rigs) for (const q of rigs) for (const n of ['chest', 'spineB', 'pelvis']) { const p = q.p[n], d = (i < 2 ? p.x : p.z) * g + 0.15 * q.scale - HALF; if (d > push && p.y > 0.4) { push = d; r.at = i < 2 ? p.z : p.x; } }
      for (let n = Math.ceil(dt * 120), h = dt / n; n > 0; n--) { r.s += (-r.x * 430 - r.s * 7) * h; r.x += r.s * h; }
      if (r.x < push) { r.x = push; r.s = Math.max(0, r.s); } r.v.set(Math.min(2.6, Math.max(-2.6, r.at)), Math.min(0.42, Math.max(-0.2, r.x)));
    });
  }
  /** The beams run and the crowd rises: knockdowns, the bell, the winner. */
  frenzy(k = 1) { this.wild = Math.max(this.wild || 0, k); }
  dispose() { this.leave(); for (const o of this.owned) o.dispose(); if (this.crowd) this.crowd.dispose(); if (this.boards) this.boards.dispose(); this.envRT.dispose(); if (this.key.shadow.map) this.key.shadow.map.dispose(); }
}
