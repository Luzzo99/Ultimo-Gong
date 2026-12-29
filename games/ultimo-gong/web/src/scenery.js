// Parts for the places: glowing signs, painted cards, skies, flags, palms, fire, dust. Used by arena.js and halls.js.
import * as THREE from 'three';
import { mulberry } from './gear.js';
import { LEAST } from './quality.js';
import { FAR } from './stage.js';

export const F = -1.05; // floor level under the ring platform
const PI = Math.PI;

/** Something painted. The large ones are half as wide and half as tall in the least picture, which has a quarter of the points, unless one asks to be left whole. */
export const canvasTex = (w, h, draw, srgb = true, whole = false) => {
  const c = document.createElement('canvas'), k = !whole && w * h > 5e5 ? LEAST.half : 1, g = c.getContext('2d');
  c.width = Math.round(w * k); c.height = Math.round(h * k); if (k < 1) g.scale(k, k);
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
export const blot = (g, x, y, r, rgb, a) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(${rgb},${a})`); k.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); };

/** Glowing lettering: tubes of light on a transparent card. */
export function neon(txt, color, h, { font = 'Oath Block', frame = false, power = 2.6 } = {}) {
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
export function card(w, h, px, draw, { dim = 0.5, double = true } = {}) {
  const t = canvasTex(px, Math.round((px * h) / w), draw), m = new THREE.MeshBasicMaterial({ map: t, side: double ? THREE.DoubleSide : THREE.FrontSide, forceSinglePass: true, toneMapped: false, alphaTest: 0.4, ...FAR.card }); // a flat card never covers itself: one pass is enough
  m.color.setScalar(dim);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.userData.power = dim;
  return mesh;
}
/** Many flat pictures cut from one painted sheet: one texture and one order to draw for all of them. at: the middle of each; from: [x, y, w, h] on the sheet, in its own points; k: how bright. */
export function cuts(W, H, draw, list) {
  const t = canvasTex(W, H, draw), P = [], U = [], C = [], I = [];
  for (const { at: [x, y, z], w, h, ry = 0, from: [a, b, c, d], k = 0.5 } of list) { const o = P.length / 3, X = Math.cos(ry) * w, Z = -Math.sin(ry) * w; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x + X * (u - 0.5), y + (v - 0.5) * h, z + Z * (u - 0.5)); U.push((a + u * c) / W, 1 - (b + (1 - v) * d) / H); C.push(k, k, k); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, toneMapped: false, alphaTest: 0.4, ...FAR.solid })); m.userData.power = 1; return m;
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
export function air(color, k, n = 140) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), S = new Float32Array(n), r = mulberry(31);
  for (let i = 0; i < n; i++) { P.set([(r() - 0.5) * 7, r() * 4.2, (r() - 0.5) * 7], i * 3); S[i] = r(); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color).multiplyScalar(k) }, uPx: { value: 900 }, uDim: { value: 1 } }, toneMapped: false, ...FAR.light,
    vertexShader: 'attribute float seed; uniform float uT, uPx; varying float vA; void main(){ vec3 p = position; float t = uT * (0.05 + seed * 0.08); p.x += sin(t * 3.0 + seed * 40.0) * 0.5; p.y = mod(p.y + t * 0.6, 4.2); p.z += cos(t * 2.3 + seed * 70.0) * 0.5; vec4 v = modelViewMatrix * vec4(p, 1.0); vA = (0.3 + 0.7 * seed) * smoothstep(0.4, 1.4, -v.z) * (0.6 + 0.4 * sin(uT * 2.0 + seed * 90.0)); gl_PointSize = (0.006 + 0.010 * seed) * uPx / -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform vec3 uC; uniform float uDim; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.25, 0.0, dot(d, d)); gl_FragColor = vec4(uC * a * vA * uDim, 1.0); }' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6;
  return p;
}
export function fire(x, y, z, s = 1) {
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uDim: { value: 1 } }, toneMapped: false, ...FAR.light,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 vUv; uniform float uT, uDim; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vUv; float w = n(vec2(p.x * 3.0, p.y * 3.0 - uT * 2.2)) - 0.5; p.x += w * 0.35 * p.y; float d = abs(p.x - 0.5) * 2.0; float f = smoothstep(0.75 * (1.0 - p.y), 0.0, d) * smoothstep(0.0, 0.08, p.y) * (1.0 - p.y); f *= 0.6 + 0.8 * n(vec2(p.x * 6.0, p.y * 5.0 - uT * 3.6)); gl_FragColor = vec4(mix(vec3(2.6, 0.5, 0.05), vec3(6.0, 3.4, 0.9), f) * f * uDim, 1.0); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m);
  q.position.set(x, y, z); q.scale.set(0.8 * s, 1.3 * s, 1); q.renderOrder = 4;
  return q;
}

// ---- the open air ----------------------------------------------------------------------------------
const HZ = 0.5 / 0.54; // where the horizon is on a sky picture, from the top (0) to the bottom (1)
export { HZ };
/** The sky all round. The picture covers the whole turn: its middle is towards +x, three quarters of it towards -z, the far side of the ring. */
export function sky(draw, { power = 0.6, w = 2048, h = 640, r = 54 } = {}) {
  const ov = 160, t = canvasTex(w, h, (g) => { // painted a little too long, so that the end can fade into the beginning
    const c = document.createElement('canvas'); c.width = w + ov; c.height = h; draw(c.getContext('2d'), w + ov, h); g.drawImage(c, 0, 0);
    const e = document.createElement('canvas'); e.width = ov; e.height = h; const q = e.getContext('2d'); q.drawImage(c, -w, 0); const k = q.createLinearGradient(0, 0, ov, 0); k.addColorStop(0, '#000'); k.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = k; q.fillRect(0, 0, ov, h); g.drawImage(e, 0, 0);
  }); t.wrapS = THREE.RepeatWrapping; t.offset.x = 0.75 * ov / w;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 20, 0, PI * 2, 0, PI * 0.54), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, toneMapped: false, fog: false, ...FAR.solid }));
  m.material.color.setScalar(power); m.userData.power = power; m.position.y = F; m.renderOrder = -5; m.matrixAutoUpdate = false; m.updateMatrix();
  return m;
}
/** Paints a sky from bands of colour: [height from the top 0..1 of the part above the horizon, colour]. */
export function bands(g, w, h, list) { const s = g.createLinearGradient(0, 0, 0, h * HZ); for (const [k, c] of list) s.addColorStop(k, c); g.fillStyle = s; g.fillRect(0, 0, w, h); }
export function starry(g, w, h, r, n, low = 0.8) { for (let i = 0; i < n; i++) { const y = r() * h * HZ * low, a = (0.25 + r() * 0.75) * (1 - (y / (h * HZ * low)) ** 3); g.fillStyle = `rgba(${r() > 0.7 ? '255,226,190' : '220,232,255'},${a})`; const q = r() > 0.93 ? 2.6 : 1.5; g.fillRect(r() * w, y, q, q); } }
/** A row of buildings on the horizon with some windows lit. list of tops: [x, width, height, shape]. */
export function skyline(g, w, h, r, { color = '#0a0d14', from = 0, to = 1, min = 10, max = 60, step = 26, lit = ['255,196,110', '170,214,255'], k = 0.35 } = {}) {
  const y = h * HZ + 3; for (let x = from * w; x < to * w; x += step * (0.4 + r() * 0.8)) {
    const W = step * (0.6 + r()), H = min + (max - min) * r() ** 2.2; g.fillStyle = color; g.fillRect(x, y - H, W, H + h); if (r() > 0.75) g.fillRect(x + W / 2 - 1, y - H - 10 - r() * 14, 2, 24);
    for (let a = x + 3; a < x + W - 3; a += 4.5) for (let b = y - H + 4; b < y - 2; b += 5.5) if (r() < k) { g.fillStyle = `rgba(${lit[r() > 0.65 ? 1 : 0]},${0.35 + r() * 0.65})`; g.fillRect(a, b, 2, 2.4); }
  }
}

/** Strings of little flags or cut paper that move in the wind. lines: [[x, y, z], [x, y, z], sag]; colors; kind: 'paper' or 'flag'. */
export function flags(lines, colors, { kind = 'flag', size = 0.55, gap = 0.72, power = 0.75 } = {}) {
  const tex = canvasTex(512, 128, (g) => {
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(i * 128, 0); g.fillStyle = '#fff';
      if (kind === 'flag') { g.beginPath(); g.moveTo(8, 4); g.lineTo(120, 4); g.lineTo(64, 122); g.fill(); g.restore(); continue; }
      // Cut paper: fringe below, a flower, a sun, a bird and a star cut out of it.
      g.beginPath(); g.moveTo(4, 4); g.lineTo(124, 4); g.lineTo(124, 104); for (let q = 0; q < 8; q++) { g.lineTo(124 - q * 15 - 7.5, 122); g.lineTo(124 - q * 15 - 15, 104); } g.fill(); g.globalCompositeOperation = 'destination-out';
      for (let q = 0; q < 9; q++) { g.beginPath(); g.arc(12 + q * 13, 14, 3.2, 0, 7); g.arc(12 + q * 13, 94, 3.2, 0, 7); g.fill(); }
      g.translate(64, 54); if (i === 0) for (let q = 0; q < 8; q++) { g.rotate(PI / 4); g.beginPath(); g.ellipse(0, -18, 6, 12, 0, 0, 7); g.fill(); } if (i === 1) { g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); for (let q = 0; q < 12; q++) { g.rotate(PI / 6); g.fillRect(-2, -31, 4, 14); } }
      if (i === 2) { g.beginPath(); g.moveTo(-32, -8); g.quadraticCurveTo(-8, -26, 0, -2); g.quadraticCurveTo(10, -26, 32, -12); g.quadraticCurveTo(16, 4, 4, 12); g.lineTo(-2, 28); g.lineTo(-10, 12); g.quadraticCurveTo(-20, 4, -32, -8); g.fill(); } if (i === 3) { g.beginPath(); for (let q = 0; q < 10; q++) { const a = (q / 10) * PI * 2, R = q % 2 ? 12 : 30; g.lineTo(Math.sin(a) * R, -Math.cos(a) * R); } g.fill(); }
      g.restore();
    }
  });
  const P = [], U = [], C = [], W = [], I = [], r = mulberry(14), c = new THREE.Color();
  for (const [a, b, sag] of lines) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.floor(L / gap)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      const p = at((i + 0.5 - (size / gap) / 2) / n), q = at((i + 0.5 + (size / gap) / 2) / n), o = P.length / 3, d = Math.floor(r() * 4) / 4, s = r() * 9; c.set(colors[i % colors.length]);
      P.push(...p, ...q, q[0], q[1] - size, q[2], p[0], p[1] - size, p[2]); U.push(d, 1, d + 0.25, 1, d + 0.25, 0, d, 0); W.push(0, s, 0, s, 1, s, 1, s); for (let j = 0; j < 4; j++) C.push(c.r, c.g, c.b); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(W, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ uniforms: { tMap: { value: tex }, uT: { value: 0 }, uDim: { value: 1 }, uK: { value: power } }, side: THREE.DoubleSide, toneMapped: false, alphaToCoverage: true, ...FAR.solid,
    vertexShader: 'attribute vec3 color; attribute vec2 sway; uniform float uT; varying vec2 vQ; varying vec3 vC; void main(){ vQ = uv; vec3 p = position; float w = sin(uT * 1.7 + sway.y + p.x * 0.5) * 0.5 + sin(uT * 2.9 + sway.y * 3.0) * 0.25; p.z += w * 0.22 * sway.x; p.x += w * 0.07 * sway.x; vC = color * (1.0 - 0.25 * sway.x + 0.12 * w); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform sampler2D tMap; uniform float uDim, uK; varying vec2 vQ; varying vec3 vC; void main(){ float a = texture2D(tMap, vQ).a; if (a < 0.4) discard; gl_FragColor = vec4(vC * uK * (0.1 + 0.9 * uDim), a); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.tex = tex; return mesh;
}

/** Thousands of small lights that twinkle: people far away with their telephones up. list: [x, y, z]. */
export function sparks(list, colors, { size = 0.10, power = 2.2 } = {}) {
  const P = new Float32Array(list.length * 3), S = new Float32Array(list.length), C = new Float32Array(list.length * 3), r = mulberry(6), c = new THREE.Color();
  list.forEach((p, i) => { P.set(p, i * 3); S[i] = r(); c.set(colors[Math.floor(r() * colors.length)]); C.set([c.r, c.g, c.b], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 1)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uDim: { value: 1 }, uPx: { value: 900 }, uK: { value: power }, uS: { value: size } }, toneMapped: false, ...FAR.light,
    vertexShader: 'attribute float seed; attribute vec3 color; uniform float uT, uPx, uK, uS; varying vec3 vC; void main(){ vec3 p = position; p.x += sin(uT * (0.6 + seed) + seed * 50.0) * 0.10; vec4 v = modelViewMatrix * vec4(p, 1.0); float t = sin(uT * (0.5 + seed * 1.8) + seed * 80.0); vC = color * uK * (0.35 + 0.65 * smoothstep(-0.7, 0.6, t)); gl_PointSize = max(1.5, uS * uPx / -v.z); gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform float uDim; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.25, 0.02, dot(d, d)); gl_FragColor = vec4(vC * a * (0.25 + 0.75 * uDim), 1.0); }' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 3; return p;
}

/** A palm: a bent trunk and a crown of long leaves. */
export function palm(k, x, z, h, r, { y = F, leaf = '#3f6b2c', trunk = '#7a5a3c', lean = 0.5 } = {}) {
  const a = r() * 6.28, l = lean * (0.6 + r() * 0.8), pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([x + Math.cos(a) * l * t * t * h * 0.25, y + h * t, z + Math.sin(a) * l * t * t * h * 0.25]); }
  k.tube(pts, 0.13, trunk, { n: 7, seg: 14, tex: 3, tile: [1, 10] }); const [X, Y, Z] = pts[6]; k.ball(0.22, trunk, { x: X, y: Y - 0.05, z: Z, n: 7, m: 5 });
  for (let i = 0; i < 11; i++) {
    const b = (i / 11) * 6.283 + r() * 0.4, L = h * 0.42 * (0.85 + r() * 0.35), up = 0.15 + r() * 0.65, g = new THREE.PlaneGeometry(0.62, L, 2, 7), p = g.attributes.position;
    for (let q = 0; q < p.count; q++) { const t = p.getY(q) / L + 0.5, w = p.getX(q) * Math.sin(Math.min(1, t * 1.15 + 0.12) * PI) * 1.5; p.setXYZ(q, w, up * L * t * 0.9 - L * t * t * 0.95 - Math.abs(w) * 0.5, L * t * (1 - 0.18 * t)); }
    g.computeVertexNormals(); k.add(g, leaf, { x: X, y: Y, z: Z, ry: b, tex: 4, tile: [1, 1] });
  }
}
/** Lamps on a wire. */
export function bulbs(k, a, b, sag, n, color, { size = 0.052, glow = 7, every = 6, power = 2.2 } = {}) {
  const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
  k.tube(pts, 0.012, '#1a1512', { seg: n, n: 3 }); pts.forEach((p, i) => { k.ball(size, color, { x: p[0], y: p[1] - size - 0.02, z: p[2], n: 6, m: 5, glow }); if (i % every === (every >> 1)) k.lamp(p[0], p[1] - 0.2, p[2], color, power, { wrap: 0.5 }); });
}
