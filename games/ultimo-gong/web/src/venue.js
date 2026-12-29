// What turns a place into a fight night: the truss with its lamps, moving beams, LED walls with the
// boxers' names, printed apron and pads, tables and people at ringside. Every hall uses the same parts.
import * as THREE from 'three';
import { mulberry } from './gear.js';
import { LEAST } from './quality.js';
import { FAR } from './stage.js';

const PI = Math.PI, F = -1.05; // floor level under the ring platform
export const TRUSS = 5.75;     // height of the lamps above the canvas
const FONT = 'Anton, Impact, sans-serif';

/** Invented sponsors: the jokes of the trade, no real company. */
export const SPONSORS = ['CAFFÈ TRE MINUTI', 'RADIO SECONDI FUORI', 'SPUGNA & SECCHIO', 'TRATTORIA AL CONTE', 'GANCIO TRASLOCHI', 'ACQUA ANGOLO ROSSO'];

// ---- lamps and steel -------------------------------------------------------------------------
/** One box girder between two points, `s` wide, with a diagonal every `step` metres. */
export function girder(k, a, b, s = 0.34, color = '#8d9299', step = 0.62) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), d = B.clone().sub(A).normalize(), n = Math.max(2, Math.round(L / step)), up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), u = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(s / 2), v = new THREE.Vector3().crossVectors(u, d).normalize().multiplyScalar(s / 2);
  const at = (t, i, j) => A.clone().addScaledVector(d, t * L).addScaledVector(u, i).addScaledVector(v, j).toArray();
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.bar(at(0, i, j), at(1, i, j), 0.042, color);
  for (let q = 0; q < n; q++) { const a0 = q / n, a1 = (q + 1) / n, f = q % 2 ? 1 : -1; for (const i of [1, -1]) { k.bar(at(a0, i, f), at(a1, i, -f), 0.02, color); k.bar(at(a0, f, i), at(a1, -f, i), 0.02, color); } }
}
/** The square of steel over the ring: lamps look down at the canvas, others at the crowd. */
export function truss(k, o = {}) {
  const R = o.r || 3.7, y = o.y || TRUSS, warm = o.lamp || '#fff1d8', cool = o.lamp2 || '#9fd0ff', c = [[-R, -R], [R, -R], [R, R], [-R, R]];
  for (let i = 0; i < 4; i++) {
    const [x0, z0] = c[i], [x1, z1] = c[(i + 1) % 4]; girder(k, [x0, y, z0], [x1, y, z1], 0.34, o.steel);
    k.box(0.42, 0.42, 0.42, '#5f646b', { x: x0, y, z: z0 });
    for (let q = 0; q < 3; q++) k.bar([x0, y + 0.2 + q * 1.6, z0], [x0, y + 1.6 + q * 1.6, z0], 0.025, '#3c4046'); // chains to the roof
    for (let j = 0; j < 7; j++) {
      const t = (j + 0.5) / 7, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, a = Math.atan2(-x, -z), wash = j % 3 === 1;
      // Fresnel lamp: a dark can tilted to the ring, its lens lit.
      k.cyl(0.13, 0.155, 0.30, '#17191c', { x, y: y - 0.34, z, ry: a, rx: 0.62, n: 12, open: true });
      k.cyl(0.125, 0.125, 0.02, wash ? cool : warm, { x: x + Math.sin(a) * 0.085, y: y - 0.455, z: z + Math.cos(a) * 0.085, ry: a, rx: 0.62, n: 12, glow: wash ? 3.2 : 9 });
      k.bar([x, y - 0.16, z], [x, y - 0.26, z], 0.05, '#17191c');
    }
  }
}
/** A lamp that stands on the steel over the ring and looks up into the haze: at = where, to = where it points. */
export function riser(k, [x, y, z], to, color) {
  const a = Math.atan2(to[0] - x, to[2] - z), t = Math.atan2(Math.hypot(to[0] - x, to[2] - z), to[1] - y), s = Math.sin(t), o = { ry: a, rx: t, n: 12 }, q = (d) => ({ x: x + Math.sin(a) * s * d, y: y + Math.cos(t) * d, z: z + Math.cos(a) * s * d, ...o });
  k.cyl(0.15, 0.12, 0.34, '#17191c', { ...q(-0.05), open: true }); k.cyl(0.13, 0.13, 0.02, color, { ...q(0.10), glow: 5 }); k.box(0.10, 0.22, 0.10, '#2a2d31', { x, y: y - 0.22, z });
}
/** Steel tower that carries an LED wall. */
export function tower(k, x, z, ry, w, y0, h, steel = '#7c8188') {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, y, d) => [x + c * u + s * d, y, z - s * u + c * d];
  for (const u of [-w / 2 - 0.22, w / 2 + 0.22]) girder(k, at(u, F, -0.25), at(u, y0 + h + 0.35, -0.25), 0.30, steel);
  girder(k, at(-w / 2 - 0.2, y0 + h + 0.25, -0.25), at(w / 2 + 0.2, y0 + h + 0.25, -0.25), 0.30, steel);
  k.box(w + 0.12, h + 0.12, 0.10, '#0b0c0e', { x: x - s * 0.08, y: y0 + h / 2, z: z - c * 0.08, ry });
  for (let i = 0; i < 4; i++) { const p = at((i / 3 - 0.5) * w, y0 + h + 0.52, 0.02); k.ball(0.085, i % 2 ? '#fff1d8' : '#ffd9a0', { x: p[0], y: p[1], z: p[2], n: 8, m: 6, glow: 8 }); }
}

// ---- moving beams ----------------------------------------------------------------------------------
/** list: { at: [x, y, z], to: [x, y, z], r (radius at the far end), color, k (strength), sway (metres), speed }. One card per
 *  beam, always turned to the viewer. */
export class Beams {
  constructor(list) {
    const n = list.length, g = (this.g = new THREE.InstancedBufferGeometry()), A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4), c = new THREE.Color();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    list.forEach((b, i) => { A.set([...b.at, b.r], i * 4); B.set([...b.to, b.sway ?? 0.6], i * 4); c.set(b.color); C.set([c.r * b.k, c.g * b.k, c.b * b.k, (b.speed ?? 0.5) * (i % 2 ? -1 : 1)], i * 4); });
    for (const [k, a] of [['iA', A], ['iB', B], ['iC', C]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    this.u = { uT: { value: 0 }, uDim: { value: 1 }, uWild: { value: 0 } };
    this.m = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, ...FAR.light,
      vertexShader: `attribute vec4 iA, iB, iC; uniform float uT, uWild; varying vec3 vQ, vC, vP;
        void main(){ float s = iC.w, id = float(gl_InstanceID), t = uT * abs(s) + id * 2.1; vec3 b = iB.xyz + vec3(sin(t), 0.0, cos(t * 0.83) * sign(s)) * iB.w * (1.0 + uWild * 1.5), d = b - iA.xyz; float L = length(d); d /= L;
          vec3 p = iA.xyz + d * L * position.y, w = normalize(cross(d, cameraPosition - p)); float r = mix(iA.w < 0.0 ? -iA.w * 0.6 : 0.10, abs(iA.w), position.y); // a negative width: light that comes in through a window, or haze that has no lamp
          vQ = vec3(position.x * r, position.y, r); vP = p * min(1.0, 8.0 / L); float side = abs(dot(d, normalize(cameraPosition - iA.xyz)));
          vC = iC.rgb * (1.0 + uWild) * (1.0 - 0.75 * smoothstep(0.80, 1.0, side)); gl_Position = projectionMatrix * viewMatrix * vec4(p + w * position.x * r, 1.0); }`,
      fragmentShader: `uniform float uT, uDim; varying vec3 vQ, vC, vP;
        void main(){ float x = vQ.x / vQ.z, e = max(0.0, 1.0 - x * x), core = exp(-x * x * 7.0), // divided here, not at the corners: a card that is narrow at one end would be soft on one side and cut on the other
           s = 0.74 + 0.26 * sin(vP.x * 1.9 + vP.y * 1.3 - uT * 0.35) * sin(vP.z * 2.3 + vP.y * 0.7 + uT * 0.22), f = 1.0 - vQ.y;
          gl_FragColor = vec4(vC * (e * e * 0.55 + core * 0.45) * f * (0.35 + 0.65 * f) * smoothstep(0.0, 0.12, vQ.y) * s * uDim, 1.0); }` });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.n = n;
  }
  /** One lamp alone, on somebody who moves: it has the card of the first beam, and the others are not drawn. at, to: [x, y, z]; r: how wide it is where it arrives; color: [r, g, b]. Without them every beam is as it was. */
  solo(at, to, r, color) {
    const g = this.g, Q = [g.attributes.iA, g.attributes.iB, g.attributes.iC]; if (!at && !this.own) return; this.own ||= Q.map((a) => a.array.slice(0, 4)); g.instanceCount = at ? 1 : this.n;
    (at ? [[...at, r], [...to, 0], [...color, 0]] : this.own).forEach((v, i) => { Q[i].array.set(v); Q[i].needsUpdate = true; }); if (!at) this.own = null;
  }
}

// ---- LED walls ------------------------------------------------------------------------------------
const PW = 1024, PH = 512; // one page: 2 : 1
/** Two pages (the pair of tonight, and what happens now) shown by every wall of the hall. */
export class Boards {
  /** places: [x, y0, z, ry, width]. look: { a, b (colours of the hall), title, sub } */
  constructor(places, look) {
    this.look = look; this.c = document.createElement('canvas'); const k = LEAST.half; this.c.width = PW * k; this.c.height = PH * 2 * k; this.g2 = this.c.getContext('2d'); this.g2.scale(k, k);
    const t = (this.t = new THREE.CanvasTexture(this.c)); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
    const P = [], U = [], I = [];
    for (const [x, y0, z, ry, w] of places) { const h = w / 2, c = Math.cos(ry), s = Math.sin(ry), o = P.length / 3; for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { P.push(x + c * u * w, y0 + v * h, z - s * u * w); U.push(u + 0.5, v); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = (this.g = new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    this.u = { tMap: { value: t }, uT: { value: 0 }, uDim: { value: 1 }, uPage: { value: 0 }, uPow: { value: look.power ?? 0.9 } };
    this.m = new THREE.ShaderMaterial({ uniforms: this.u, toneMapped: false, ...FAR.solid,
      vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // The pages change with a wipe of vertical slats; the dots of the wall are seen only from near.
      fragmentShader: `uniform sampler2D tMap; uniform float uT, uDim, uPage, uPow; varying vec2 vQ;
        void main(){ float slat = fract(vQ.x * 8.0), p = floor(uPage), f = clamp((uPage - p) * 2.0 - floor(vQ.x * 8.0) / 8.0, 0.0, 1.0), pick = step(slat, f), page = mod(p + pick, 2.0);
          vec3 c = texture2D(tMap, vec2(vQ.x, (vQ.y + 1.0 - page) * 0.5)).rgb;
          vec2 d = vQ * vec2(256.0, 128.0), w = fwidth(d); float dots = smoothstep(0.62, 0.30, length(fract(d) - 0.5)) * 1.9; c *= mix(dots, 1.0, smoothstep(0.25, 0.6, max(w.x, w.y)));
          c *= 0.94 + 0.06 * sin(vQ.y * 40.0 - uT * 5.0); c += c * smoothstep(0.03, 0.0, abs(fract(vQ.x * 0.5 + vQ.y * 0.2 - uT * 0.09) - 0.5)) * 0.8;
          gl_FragColor = vec4(c * uPow * uDim, 1.0); }` });
    this.mesh = new THREE.Mesh(g, this.m);
    this.page = 0; this.hold = 0; this.draw(0, (q) => this.title(q)); this.draw(1, (q) => this.title(q));
  }
  draw(i, f) { const q = this.g2; q.save(); q.beginPath(); q.rect(0, i * PH, PW, PH); q.clip(); q.translate(0, i * PH); f(q); q.restore(); this.t.needsUpdate = true; }
  back(q, a, b, k = 1) {
    const gr = q.createLinearGradient(0, 0, PW, PH); gr.addColorStop(0, a); gr.addColorStop(0.5, '#08080c'); gr.addColorStop(1, b); q.fillStyle = gr; q.fillRect(0, 0, PW, PH);
    q.save(); q.globalAlpha = 0.16 * k; q.fillStyle = '#ffffff'; for (let i = -4; i < 14; i++) { q.beginPath(); q.moveTo(i * 92, PH); q.lineTo(i * 92 + 34, PH); q.lineTo(i * 92 + 34 + 210, 0); q.lineTo(i * 92 + 210, 0); q.fill(); } q.restore();
  }
  line(q, s, x, y, size, color, w, align = 'center') { q.font = `${size}px ${FONT}`; q.textAlign = align; q.textBaseline = 'middle'; q.fillStyle = color; q.fillText(s, x, y, w); }
  title(q) { const L = this.look; this.back(q, L.a, L.b); this.line(q, 'OATH OF THE RING', PW / 2, PH * 0.44, 150, '#fff6e2', PW * 0.9); q.fillStyle = L.ink || '#ffc85a'; q.fillRect(PW * 0.2, PH * 0.66, PW * 0.6, 6); this.line(q, L.title, PW / 2, PH * 0.80, 74, L.ink || '#ffc85a', PW * 0.86); }
  /** p, f: { name, sub, color, img }. now: on the wall at once. A hall that has seen a fight still shows how that one ended. */
  pair(p, f, now = false) {
    this.draw(0, (q) => {
      this.back(q, p.color, f.color, 0.7);
      for (const [x, d] of [[0, p], [1, f]]) if (d.img) { const w = PW * 0.40, h = Math.min(PH * 1.15, (w * d.img.height) / d.img.width), W = (h * d.img.width) / d.img.height; q.save(); if (x) { q.translate(PW, 0); q.scale(-1, 1); } q.globalAlpha = 0.96; q.drawImage(d.img, 0, 0, d.img.width, d.img.height, -W * 0.04, PH - h * 0.86, W, h); q.restore(); }
      const gr = q.createLinearGradient(0, PH * 0.62, 0, PH); gr.addColorStop(0, 'rgba(4,4,8,0)'); gr.addColorStop(0.55, 'rgba(4,4,8,.86)'); q.fillStyle = gr; q.fillRect(0, PH * 0.6, PW, PH * 0.4);
      this.line(q, 'VS', PW / 2, PH * 0.40, 170, this.look.ink || '#ffc85a', 200);
      this.line(q, p.name, PW * 0.24, PH * 0.85, 92, '#ffffff', PW * 0.44); this.line(q, f.name, PW * 0.76, PH * 0.85, 92, '#ffffff', PW * 0.44);
    });
    this.p = p; this.f = f; if (now) this.page = this.u.uPage.value = this.hold = 0;
  }
  /** Big words on the second page: the round, the count, the winner. */
  say(big, small, a = this.look.a, b = this.look.b, now = false) {
    this.draw(1, (q) => { this.back(q, a, b); this.line(q, big, PW / 2, small ? PH * 0.43 : PH * 0.53, big.length > 9 ? 190 : 260, '#fff6e2', PW * 0.92); if (small) this.line(q, small, PW / 2, PH * 0.82, 88, this.look.ink || '#ffc85a', PW * 0.86); });
    if (now) { this.page = 1; this.u.uPage.value = 1; this.hold = 0; }
  }
  update(dt, dim) {
    const u = this.u; u.uT.value += dt; u.uDim.value = 0.10 + 0.90 * dim; this.hold += dt;
    if (this.hold > 7) { this.hold = 0; this.page = Math.floor(u.uPage.value + 0.01) + 1; }
    if (u.uPage.value < this.page) u.uPage.value = Math.min(this.page, u.uPage.value + dt * 0.9);
  }
  dispose() { this.g.dispose(); this.m.dispose(); this.t.dispose(); }
}

// ---- prints: apron, corner pads, table cloths ---------------------------------------------------------------
/** One sheet for everything printed at ringside. Returns the texture and where each piece is on it. */
export function prints(R, side) {
  const W = 2048, H = 1024, c = document.createElement('canvas'), g = c.getContext('2d'), rnd = mulberry(77), at = {}, k = LEAST.half; c.width = W * k; c.height = H * k; g.scale(k, k);
  const put = (name, x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); at[name] = [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]; };
  const wear = (w, h, k = 1) => { for (let i = 0; i < 40; i++) { const x = rnd() * w; g.fillStyle = `rgba(0,0,0,${rnd() * 0.13 * k})`; g.fillRect(x, 0, 4 + rnd() * 26, h); } };
  const text = (s, x, y, size, color, w) => { g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y, w); };
  // Apron: the name of the house in the middle, a sponsor on each side of it.
  for (let i = 0; i < 2; i++) put('skirt' + i, 0, i * 232, W, 228, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, R.skirt); gr.addColorStop(1, R.skirt2 || '#0c0c0e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = R.ink; g.fillRect(0, 9, w, 6); g.fillRect(0, h - 17, w, 4);
    for (const [k, s] of [[0, SPONSORS[i * 2]], [1, SPONSORS[i * 2 + 1]]]) { const x = k ? w - 400 : 0; g.fillStyle = k ? R.pads[1] : R.pads[0]; g.fillRect(x + (k ? 26 : 0), 22, 374, h - 46); text(s, x + (k ? 213 : 187), h / 2 + 2, 62, '#fff6e2', 330); }
    text(side, w / 2, h / 2 + 3, 128, R.ink, w * 0.54); wear(w, h);
  });
  // Pads: the letters run down the corner.
  R.pads.concat(R.pads[2]).forEach((col, i) => put('pad' + i, i * 200, 470, 192, 544, (w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h); const light = new THREE.Color(col).getHSL({}).l > 0.55, ink = light ? '#1a1714' : '#fff6e2'; g.fillStyle = ink; g.fillRect(14, 16, w - 28, 5); g.fillRect(14, h - 21, w - 28, 5);
    [...'OATH'].forEach((ch, j) => text(ch, w * 0.31, 92 + j * 120, 108, ink)); [...'RING'].forEach((ch, j) => text(ch, w * 0.70, 92 + j * 120, 108, ink)); wear(w, h, 0.6);
  }));
  put('table', 820, 470, 1220, 150, (w, h) => { g.fillStyle = '#0d0e12'; g.fillRect(0, 0, w, h); g.fillStyle = R.ink; g.fillRect(0, 0, w, 6); text(SPONSORS[4] + '   ·   ' + SPONSORS[1], w / 2, h * 0.54, 72, R.ink, w * 0.94); });
  put('table2', 820, 626, 1220, 150, (w, h) => { g.fillStyle = R.pads[0]; g.fillRect(0, 0, w, h); text(SPONSORS[0] + '   ·   ' + SPONSORS[5], w / 2, h * 0.54, 76, '#fff6e2', w * 0.94); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, at };
}
/** Quads cut out of the printed sheet. list: [name, w, h, x, y, z, ry, rx]. */
export function sheet(list, at) {
  const P = [], N = [], U = [], I = [], q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  for (const [name, w, h, x, y, z, ry = 0, rx = 0] of list) {
    const o = P.length / 3, [u0, v0, u1, v1] = at[name], seg = Math.max(1, Math.round(w / 0.9)); q.setFromEuler(e.set(rx, ry, 0, 'YXZ'));
    for (let i = 0; i <= seg; i++) for (const j of [0, 1]) { v.set((i / seg - 0.5) * w, (j - 0.5) * h, 0).applyQuaternion(q); P.push(v.x + x, v.y + y, v.z + z); v.set(0, 0, 1).applyQuaternion(q); N.push(v.x, v.y, v.z); U.push(u0 + ((u1 - u0) * i) / seg, j ? v1 : v0); }
    for (let i = 0; i < seg; i++) { const a = o + i * 2; I.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}

/** Tables, screens, buckets and television around the ring. old: a hall where all this has not arrived: papers and brass lamps on the tables, plate cameras, two old arc lamps. */
/** The chairs of the hall: a back, and the dark under the row. list: see Crowd.seats. */
export function chairs(k, list, color) {
  const c = new THREE.Color(color), r = mulberry(41), one = new THREE.Color(), hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, Math.min(0.5, hsl.s), Math.max(0.11, Math.min(0.22, hsl.l)));
  for (const [x, y, z, w] of list) { const ry = Math.atan2(-x, -z), o = { x, z, ry }; k.add(new THREE.PlaneGeometry(w * 0.86, 0.46), one.copy(c).multiplyScalar(0.8 + r() * 0.45), { ...o, y: y + 0.64, rx: -0.10 }); k.add(new THREE.PlaneGeometry(w * 1.06, 0.42), '#0b0c0f', { ...o, y: y + 0.21 }); }
}

export function ringside(k, o = {}) {
  const wood = '#1a1b1f', put = (ry, f) => { k.base.makeRotationY(ry); f(); k.base.identity(); }, light = (x, y, z, c, p) => k.lamp(x, y, z, c, p, { wrap: 0.6 });
  put(0, () => table(k, -1.3, -4.75, 3.0, o.old)); put(PI, () => table(k, 0.6, -4.75, 3.4, o.old)); put(PI / 2, () => table(k, 0.9, -4.75, 2.6, o.old)); put(-PI / 2, () => table(k, -0.7, -4.75, 2.6, o.old));
  // Steps at the two corners of the boxers.
  for (const a of [PI / 4, -PI * 0.75]) put(a, () => { for (let i = 0; i < 3; i++) k.box(1.0, 0.30 + i * 0.32, 0.30, '#25262b', { y: F + (0.30 + i * 0.32) / 2, z: 5.86 - i * 0.30 }); for (const s of [1, -1]) { k.bar([s * 0.52, F, 5.95], [s * 0.52, 0.2, 5.1], 0.035, '#9aa0a6'); k.bar([s * 0.52, F + 0.9, 5.95], [s * 0.52, 0.95, 5.1], 0.035, '#9aa0a6'); } k.cyl(0.15, 0.12, 0.26, '#c8ccd0', { x: 0.75, y: 0.13 + F, z: 5.2, n: 14, open: true }); k.box(0.42, 0.24, 0.26, o.kit || '#a01d22', { x: -0.85, y: F + 0.12, z: 5.3 }); });
  if (o.old) return oldies(k, put, light);
  // Television: cameras on tripods, and one on a small platform.
  for (const [a, r, h] of [[PI * 0.25 + PI / 2, 5.25, 1.45], [-PI * 0.25, 5.25, 1.45], [PI * 0.62, 7.9, 2.5], [-PI * 0.42, 7.9, 2.5]]) put(a, () => {
    if (h > 2) { k.box(1.7, 1.05, 1.4, wood, { y: F + 0.525, z: r }); k.bar([-0.8, F + 1.75, r - 0.65], [0.8, F + 1.75, r - 0.65], 0.04, '#8b9097'); for (const x of [-0.8, 0.8]) k.bar([x, F + 1.05, r - 0.65], [x, F + 1.77, r - 0.65], 0.04, '#8b9097'); } // the feet of the tripod stand on it, and its rail has posts
    const y = F + h; for (let i = 0; i < 3; i++) { const b = i * 2.1; k.bar([Math.sin(b) * 0.42, y - 1.45, r + Math.cos(b) * 0.42], [0, y - 0.1, r], 0.035, '#2a2c30'); }
    k.box(0.22, 0.30, 0.52, '#24262a', { y: y + 0.12, z: r }); k.cyl(0.10, 0.12, 0.26, '#0e0f11', { y: y + 0.12, z: r - 0.38, rx: PI / 2, n: 14 }); k.box(0.16, 0.12, 0.10, '#101114', { x: -0.17, y: y + 0.24, z: r + 0.12 }); k.ball(0.022, '#ff2418', { y: y + 0.31, z: r - 0.20, n: 6, m: 5, glow: 9 });
  });
  light(0, F + 1.3, -5.3, '#8fb8ff', 0.5); light(0, F + 1.3, 5.3, '#8fb8ff', 0.5);
}
function oldies(k, put, light) {
  const wood = '#6a4426', brass = '#b58a3c', black = '#17150f';
  for (const [a, r] of [[PI * 0.25 + PI / 2, 5.25], [-PI * 0.25, 5.25]]) put(a, () => { // a plate camera: box, bellows, brass lens
    const y = F + 1.5; for (let i = 0; i < 3; i++) { const b = i * 2.1; k.bar([Math.sin(b) * 0.46, F, r + Math.cos(b) * 0.46], [0, y - 0.1, r], 0.045, wood); }
    k.box(0.34, 0.34, 0.12, wood, { y: y + 0.10, z: r + 0.16 }); k.box(0.27, 0.27, 0.12, black, { y: y + 0.10, z: r + 0.04 }); k.box(0.22, 0.22, 0.12, black, { y: y + 0.10, z: r - 0.08 }); k.box(0.26, 0.26, 0.04, wood, { y: y + 0.10, z: r - 0.16 }); k.cyl(0.06, 0.055, 0.14, brass, { y: y + 0.10, z: r - 0.25, rx: PI / 2, n: 12 });
  });
  for (const a of [PI * 0.62, -PI * 0.42]) put(a, () => { // an arc lamp on its stand, turned to the ring
    k.box(1.5, 0.5, 1.2, wood, { y: F + 0.25, z: 7.9, tex: 3 }); k.cyl(0.05, 0.05, 1.7, black, { y: F + 1.3, z: 7.9, n: 8 }); k.cyl(0.25, 0.22, 0.62, '#2f332f', { y: F + 2.3, z: 7.9, rx: PI / 2 + 0.12, n: 14 }); k.cyl(0.20, 0.20, 0.03, '#ffe2b0', { y: F + 2.34, z: 7.57, rx: PI / 2 + 0.12, n: 14, glow: 0.9 }); k.cyl(0.09, 0.09, 0.2, '#2f332f', { y: F + 2.6, z: 7.95, n: 8 });
  });
  light(0, F + 1.3, -5.3, '#ffc98a', 0.8); light(0, F + 1.3, 5.3, '#ffc98a', 0.8);
}
function table(k, x, z, w, old) {
  k.box(w, 0.05, 0.62, old ? '#5a3a22' : '#23242a', { x, y: F + 0.76, z }); k.box(w, 0.74, 0.03, '#0d0e12', { x, y: F + 0.38, z: z + 0.27 });
  if (old) { for (let i = 0, n = Math.round(w / 0.85); i < n; i++) { const X = x + ((i + 0.5) / n - 0.5) * w; k.box(0.21, 0.012, 0.30, '#e9dfc4', { x: X, y: F + 0.79, z, ry: 0.2 - (i % 3) * 0.2 }); if (i % 2) { k.cyl(0.07, 0.09, 0.03, '#b58a3c', { x: X + 0.3, y: F + 0.80, z: z + 0.1, n: 10 }); k.cyl(0.012, 0.012, 0.26, '#b58a3c', { x: X + 0.3, y: F + 0.93, z: z + 0.1, n: 5 }); k.cyl(0.05, 0.13, 0.10, '#2f5a44', { x: X + 0.3, y: F + 1.08, z: z + 0.1, n: 12, open: true }); k.ball(0.035, '#ffdca0', { x: X + 0.3, y: F + 1.05, z: z + 0.1, n: 6, m: 5, glow: 7 }); } } return; }
  const n = Math.round(w / 0.85);
  for (let i = 0; i < n; i++) { const X = x + ((i + 0.5) / n - 0.5) * w; k.box(0.34, 0.012, 0.24, '#8f959c', { x: X, y: F + 0.79, z: z + 0.02 }); k.box(0.34, 0.22, 0.012, '#15171b', { x: X, y: F + 0.90, z: z + 0.15, rx: -0.25 }); k.plane(0.31, 0.19, '#86b6ff', { x: X, y: F + 0.90, z: z + 0.142, rx: -0.25, ry: PI, glow: 1.4, seg: 1 }); if (i % 2) { k.bar([X + 0.26, F + 0.78, z + 0.05], [X + 0.24, F + 1.04, z - 0.10], 0.012, '#1a1a1a'); k.ball(0.028, '#1a1a1a', { x: X + 0.24, y: F + 1.05, z: z - 0.11, n: 6, m: 5 }); } }
}
/** Where the tables' cloths go (see prints). */
export const CLOTHS = [['table', 3.0, 0.72, -1.3, F + 0.37, -4.45], ['table2', 3.4, 0.72, -0.6, F + 0.37, 4.45, PI], ['table', 2.6, 0.72, -4.45, F + 0.37, -0.9, PI / 2], ['table2', 2.6, 0.72, 4.45, F + 0.37, -0.7, -PI / 2]];
