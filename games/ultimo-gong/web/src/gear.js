// Gloves, boots and shorts: decoding, colours and materials.
import * as THREE from 'three';
import { bytes, i16, u16, quadNormals } from './mesh.js';
import { GLOVE } from '../assets/gloves.js';
import { BOOT } from '../assets/boots.js';
import { SHORTS } from '../assets/shorts.js';
import { BOUNCE, LEAST } from './quality.js';

export const SOLE = BOOT.sole;

/** Rigid mesh in hand space. side = 1 for the left hand, -1 for the right one. */
const gloveCache = {};
export function gloveGeometry(side = 1) {
  if (gloveCache[side]) return gloveCache[side];
  const p = i16(GLOVE.p), n = new Int8Array(bytes(GLOVE.nrm).buffer), c = bytes(GLOVE.c), idx = u16(GLOVE.i);
  const pos = new Float32Array(p.length), nor = new Float32Array(p.length), ao = new Float32Array(GLOVE.n), data = new Float32Array(GLOVE.n * 2);
  for (let i = 0; i < p.length; i += 3) {
    pos[i] = (p[i] / 150000) * side; pos[i + 1] = p[i + 1] / 150000; pos[i + 2] = p[i + 2] / 150000;
    nor[i] = (n[i] / 127) * side; nor[i + 1] = n[i + 1] / 127; nor[i + 2] = n[i + 2] / 127;
  }
  for (let i = 0; i < GLOVE.n; i++) { ao[i] = c[i * 3] / 255; data[i * 2] = c[i * 3 + 1] / 255; data[i * 2 + 1] = c[i * 3 + 2] / 255; }
  // The inside of the cuff (its wall and its bottom): the material draws it in onto the forearm of whoever wears the glove.
  const lining = new Float32Array(GLOVE.n);
  for (let i = 0; i < GLOVE.n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], r = Math.hypot(x, y), inward = r > 1e-4 ? (x * nor[i * 3] + y * nor[i * 3 + 1]) / r : 0;
    if (z < 0.012 && r < 0.047 && (inward < -0.3 || (nor[i * 3 + 2] < -0.5 && r < 0.036 && z > -0.005))) lining[i] = 1;
  }
  const run = alongSeams(pos, idx, data); smoothNormals(pos, nor, idx);
  const index = Uint16Array.from(idx);
  if (side < 0) for (let i = 0; i < index.length; i += 3) { const t = index[i]; index[i] = index[i + 1]; index[i + 1] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
  g.setAttribute('panel', new THREE.BufferAttribute(data, 2));
  g.setAttribute('lining', new THREE.BufferAttribute(lining, 1));
  g.setAttribute('run', new THREE.BufferAttribute(run, 1));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return (gloveCache[side] = g);
}

/** The normals of the leather come in 127 steps, which a glossy coat shows as facets: each takes half of what those around it say. Points that share their place count as one. */
function smoothNormals(pos, nor, idx) {
  const n = pos.length / 3, twin = new Int32Array(n), at = new Map(), sum = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = ((Math.round(pos[i * 3] * 1e5) + 65536) * 131072 + Math.round(pos[i * 3 + 1] * 1e5) + 65536) * 131072 + Math.round(pos[i * 3 + 2] * 1e5) + 65536, o = at.get(k); if (o === undefined) at.set(k, twin[i] = i); else twin[i] = o; }
  for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + ((e + 1) % 3)]; for (const [p, q] of [[a, b], [b, a]]) { const d = nor[p * 3] * nor[q * 3] + nor[p * 3 + 1] * nor[q * 3 + 1] + nor[p * 3 + 2] * nor[q * 3 + 2]; if (d > 0.8) for (let k = 0; k < 3; k++) sum[twin[p] * 3 + k] += nor[q * 3 + k]; } } // a real edge stays an edge
  for (let i = 0; i < n; i++) { const o = twin[i] * 3, l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]); if (l < 1e-6) continue; const x = nor[i * 3] + sum[o] / l, y = nor[i * 3 + 1] + sum[o + 1] / l, z = nor[i * 3 + 2] + sum[o + 2] / l, m = Math.hypot(x, y, z) || 1; if (x * nor[i * 3] + y * nor[i * 3 + 1] + z * nor[i * 3 + 2] < 1.5) continue; nor[i * 3] = x / m; nor[i * 3 + 1] = y / m; nor[i * 3 + 2] = z / m; }
}
/** How far along its seam each point lies, in metres: the thread is cut into stitches by this, so that they are all as long and lie across nothing. data: panel, how close to a seam. */
function alongSeams(pos, idx, data) {
  const n = data.length / 2, m = idx.length, out = new Float32Array(n).fill(-1), d3 = (a, b) => { const x = pos[a * 3] - pos[b * 3], y = pos[a * 3 + 1] - pos[b * 3 + 1], z = pos[a * 3 + 2] - pos[b * 3 + 2]; return Math.sqrt(x * x + y * y + z * z); };
  const from = new Int32Array(n + 1), near = new Int32Array(m * 2), put = new Int32Array(n), edges = (f) => { for (let t = 0; t < m; t += 3) for (let e = 0; e < 3; e++) f(idx[t + e], idx[t + ((e + 1) % 3)]); }; // the neighbours of point i: near[from[i]] up to near[from[i + 1]]
  edges((a, b) => { from[a + 1]++; from[b + 1]++; }); for (let i = 0; i < n; i++) from[i + 1] += from[i]; put.set(from.subarray(0, n)); edges((a, b) => { near[put[a]++] = b; near[put[b]++] = a; });
  const on = (i) => data[i * 2 + 1] > 0.45, D = new Float64Array(n), walk = (a) => { // the shortest way from there to every point of the same seam
    const seen = [a]; let round = seen, end = a; D.fill(Infinity); D[a] = 0;
    while (round.length) { const next = []; for (const p of round) for (let k = from[p]; k < from[p + 1]; k++) { const q = near[k]; if (!on(q)) continue; const v = D[p] + d3(p, q); if (v < D[q]) { if (D[q] === Infinity) seen.push(q); D[q] = v; next.push(q); } } round = next; }
    for (const p of seen) if (D[p] > D[end]) end = p; return [end, seen]; };
  for (let i = 0; i < n; i++) if (on(i) && out[i] < 0) { const [end] = walk(i), [, all] = walk(end); for (const p of all) out[p] = D[p]; } // from one end of it
  for (let r = 0; r < 4; r++) { const was = out.slice(); for (let i = 0; i < n; i++) if (was[i] < 0) { let s = 0, c = 0; for (let k = from[i]; k < from[i + 1]; k++) if (was[near[k]] >= 0) { s += was[near[k]]; c++; } if (c) out[i] = s / c; } } // and a little to both sides
  return out;
}

/** Tileable leather/skin grain as a normal map, drawn once. */
let grainTex;
export function grain() {
  if (grainTex) return grainTex;
  const N = 256, h = new Float32Array(N * N), rnd = mulberry(11);
  // Worley cells give the pebbled look; wrap-around keeps it tileable.
  const cells = 26, pts = [];
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) pts.push([(x + rnd()) / cells * N, (y + rnd()) / cells * N]);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const cx = Math.floor(x / N * cells), cy = Math.floor(y / N * cells);
      let a = 1e9, b = 1e9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const gx = cx + i, gy = cy + j, p = pts[((gy + cells) % cells) * cells + (gx + cells) % cells];
        const dx = p[0] + (gx < 0 ? -N : gx >= cells ? N : 0) - x, dy = p[1] + (gy < 0 ? -N : gy >= cells ? N : 0) - y, d = dx * dx + dy * dy;
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      h[y * N + x] = Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) / 4);
    }
  const px = new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * 0.9, dy = (at(x, y - 1) - at(x, y + 1)) * 0.9, l = Math.hypot(dx, dy, 1), o = (y * N + x) * 4;
      px[o] = (dx / l * 0.5 + 0.5) * 255; px[o + 1] = (dy / l * 0.5 + 0.5) * 255; px[o + 2] = (1 / l * 0.5 + 0.5) * 255; px[o + 3] = at(x, y) * 255;
    }
  grainTex = new THREE.DataTexture(px, N, N);
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
  grainTex.magFilter = THREE.LinearFilter;
  grainTex.minFilter = THREE.LinearMipmapLinearFilter;
  grainTex.generateMipmaps = true;
  grainTex.anisotropy = 4;
  grainTex.needsUpdate = true;
  return grainTex;
}

export function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** The floor throws its light back up: on what looks down, near the ground (see BOUNCE in quality.js). For every material of a boxer; only skin does it by itself, together with what touches it. */
export function bounced(s, ao) {
  s.uniforms.uBounce = BOUNCE;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <project_vertex>', '#include <project_vertex>\nvUp = (0.5 - 0.5 * normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz).y) * exp(-1.6 * max((modelMatrix * vec4(transformed, 1.0)).y, 0.0));');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBounce; varying float vUp;').replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * uBounce * (vUp * ${ao});\n#include <opaque_fragment>`);
}
/** Borders painted by the shader: as wide as one point of the picture, wherever it is seen from. A hard "if" there is what makes a still picture tremble. */
export const CUT = 'float cut(float v, float e) { return clamp((v - e) / max(fwidth(v), 1e-6) + 0.5, 0.0, 1.0); }';
/** The grain of leather in the surface's own directions (uv: where in the grain, how: how deep), gone where it would be finer than the picture. */
const GRAIN = (uv, how) => `{ vec2 guv = ${uv}; vec3 gn = texture2D(uGrain, guv).xyz * 2.0 - 1.0, q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(guv), s1 = dFdy(guv);
        vec3 gT = normalize(q0 * s1.t - q1 * s0.t + 1e-9), gB = normalize(-q0 * s1.s + q1 * s0.s + 1e-9); normal = normalize(normal + (gT * gn.x + gB * gn.y) * ${how} * clamp(1.6 - length(vec4(s0, s1)) * 4.0, 0.0, 1.0)); }`;
/** Leather with five coloured panels, grain from two projections and baked occlusion. */
/** A glove is worn, not held: the fist follows the hand and the cuff follows the forearm, so the glove bends at the wrist (uBend: the axis and
 *  the angle, in the glove's own space), and the padding inside the cuff closes on the arm (uFit: its radius at the wrist and at the opening).
 *  The panels are still cut from the position the glove was modelled in. */
const WEAR = {
  head: 'uniform vec4 uBend; uniform vec2 uFit; attribute float lining;\nvec3 gTurn(vec3 v, float a) { vec3 k = uBend.xyz; float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }\nfloat gBend() { return smoothstep(0.014, -0.032, position.z) * uBend.w; }',
  normal: 'if (lining > 0.5) objectNormal = normalize(mix(objectNormal, vec3(0.0, 0.0, -1.0), 0.6));\nobjectNormal = gTurn(objectNormal, gBend());',
  place: 'if (lining > 0.5) { float gr = length(transformed.xy), gf = mix(uFit.x, uFit.y, clamp(-transformed.z / 0.105, 0.0, 1.0)); transformed.xy *= min(1.0, gf / max(gr, 1e-4)); }\ntransformed = gTurn(transformed, gBend());',
};
/**
 * What is stamped on the back of the gloves of the shop, in foil: one channel, drawn by code the first time that somebody puts them on, and kept for whoever wears them after.
 * The sheet is laid on the middle of the back and smoothed down all round (see FOIL), so that nothing is stretched over the knuckles; a design is drawn with the strap at 0 and the
 * knuckles at 512, its middle at 512. Plain gloves know nothing of it: their shader stays the one they have.
 */
const DW = 1024, DH = 512, foils = {};
const DECO = {
  frost(g, r) { // ferns of ice that climb from the strap, and the powder between them
    const fern = (x, y, a, l, w, n) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (n) for (let i = 1; i <= 5; i++) { const t = i / 5.5, q = l * 0.52 * (1.15 - t); for (const s of [-1, 1]) fern(x + (x2 - x) * t, y + (y2 - y) * t, a + s * 1.02, q, w * 0.55, n - 1); } };
    for (const [x, a, l] of [[512, 1.57, 400], [372, 1.30, 300], [652, 1.84, 300], [262, 1.42, 200], [762, 1.72, 200]]) fern(x, 0, a, l, 7, 2);
    for (let i = 0; i < 900; i++) { const y = r() ** 1.7 * DH; g.globalAlpha = 0.25 + r() * 0.6; g.fillRect(180 + r() * 664, y, 2 + r() * 2, 2 + r() * 2); }
  },
  ember(g, r) { // a crust that has cracked: wide over the knuckles, thin towards the strap
    const P = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) P.push([(i - 0.2 + r() * 1.4) * 114, (j - 0.2 + r() * 1.4) * 114]);
    const px = g.getImageData(0, 0, DW, DW); for (let y = 0; y < DW; y++) for (let x = 0; x < DW; x++) { let a = 1e9, b = 1e9; for (const p of P) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < a) { b = a; a = d; } else if (d < b) b = d; } const w = 3 + 9 * Math.max(0, (y - 230) / 700) ** 1.5, e = (Math.sqrt(b) - Math.sqrt(a)) / w; px.data[(y * DW + x) * 4] = 255 * Math.max(0, 1 - e * e * 0.5); }
    g.putImageData(px, 0, 0);
  },
  scroll(g) { // gold leaf: a rose of leaves on the back, two branches that open towards the thumb and the little finger
    const leaf = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.restore(); };
    for (const s of [-1, 1]) { g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, x = 512 + s * (70 + t * 240), y = 246 + Math.sin(t * 5.2) * 74 + t * 40; g.lineTo(x, y); if (i % 4 === 2) for (const q of [-1, 1]) leaf(x, y, (s > 0 ? 0 : Math.PI) + q * s * 0.95 + Math.cos(t * 5.2) * 0.8 * s, 46 * (1.1 - t * 0.5), 11); } g.stroke(); }
    for (let i = 0; i < 8; i++) leaf(512, 246, (i * Math.PI) / 4 + 0.39, 78, 20); for (let i = 0; i < 8; i++) leaf(512, 246, (i * Math.PI) / 4, 50, 11); g.lineWidth = 5; for (const R of [90, 101]) { g.beginPath(); g.arc(512, 246, R, 0, 7); g.stroke(); }
    g.lineWidth = 4; for (const y of [18, 28]) { g.beginPath(); g.moveTo(150, y); g.lineTo(874, y); g.stroke(); }
  },
  facet(g) { // a cut stone seen from above: the table, and the edges that leave it
    const K = 8, at = (R, i, o = 0) => { const a = ((i + o) / K) * Math.PI * 2 + 0.39; return [512 + Math.cos(a) * R, 250 + Math.sin(a) * R * 0.93]; }, line = (a, b) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    for (let i = 0; i < K; i++) { g.globalAlpha = i % 2 ? 0.16 : 0.05; g.beginPath(); g.moveTo(...at(92, i)); g.lineTo(...at(92, i + 1)); g.lineTo(...at(180, i, 0.5)); g.fill(); g.globalAlpha = i % 2 ? 0.06 : 0.20; g.beginPath(); g.moveTo(...at(180, i, 0.5)); g.lineTo(...at(340, i + 1)); g.lineTo(...at(340, i)); g.fill(); g.globalAlpha = 1; }
    g.lineWidth = 4.5; for (let i = 0; i < K; i++) { line(at(92, i), at(92, i + 1)); line(at(92, i), at(180, i, 0.5)); line(at(92, i + 1), at(180, i, 0.5)); line(at(180, i, 0.5), at(340, i)); line(at(180, i, 0.5), at(340, i + 1)); line(at(92, i), at(340, i)); }
  },
  storm(g, r) { // one stroke of lightning across the back, its branches, and rain
    const bolt = (x, y, x2, y2, w, n) => { const P = [[x, y]]; for (let i = 1; i < 9; i++) { const t = i / 9, k = (i % 2 ? 1 : -1) * (14 + r() * 26) * Math.min(1, n + 0.35); P.push([x + (x2 - x) * t + k, y + (y2 - y) * t + k * 0.35]); } P.push([x2, y2]); for (let i = 0; i < P.length - 1; i++) { g.lineWidth = Math.max(1.6, w * (1 - i / 11)); g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[i + 1]); g.stroke(); } if (n) for (const i of [2, 4, 6]) bolt(...P[i], P[i][0] + (i % 4 ? 130 : -150) - r() * 40, P[i][1] + 120 + r() * 60, w * 0.5, n - 1); };
    g.lineCap = 'round'; bolt(620, 0, 440, 512, 15, 1); bolt(330, 0, 280, 300, 6, 0); bolt(780, 0, 742, 330, 6, 0); g.lineWidth = 2; for (let i = 0; i < 130; i++) { const x = 170 + r() * 690, y = r() * DH; g.globalAlpha = 0.2 + r() * 0.35; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 9, y + 26); g.stroke(); }
  },
  reef(g, r) { // coral: it grows from the strap, always in two, round at the tips
    g.lineCap = 'round'; const twig = (x, y, a, l, w, n) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.3) * l * 0.5, y + Math.sin(a + 0.3) * l * 0.5, x2, y2); g.stroke(); if (n) { twig(x2, y2, a - 0.30 - r() * 0.30, l * 0.84, w * 0.74, n - 1); twig(x2, y2, a + 0.30 + r() * 0.30, l * 0.84, w * 0.74, n - 1); } else { g.beginPath(); g.arc(x2, y2, w * 0.95, 0, 7); g.fill(); } };
    twig(512, -10, 1.57, 104, 25, 5); twig(330, -10, 1.40, 72, 17, 4); twig(694, -10, 1.74, 72, 17, 4); twig(212, -10, 1.50, 48, 11, 3); twig(812, -10, 1.64, 48, 11, 3);
  },
  hours(g) { // a sundial: the sun low on the strap, the hours round it
    const cx = 512, cy = 40; g.beginPath(); g.arc(cx, cy, 74, 0, 7); g.fill(); g.lineWidth = 5; for (const R of [92, 330, 344]) { g.beginPath(); g.arc(cx, cy, R, 0, Math.PI); g.stroke(); }
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI, c = Math.cos(a), s = Math.sin(a), big = i % 4 === 0, w = big ? 0.045 : 0.016, R0 = big ? 112 : 170, R1 = big ? 314 : 268; g.beginPath(); g.moveTo(cx + Math.cos(a - w) * R0, cy + Math.sin(a - w) * R0); g.lineTo(cx + c * R1, cy + s * R1); g.lineTo(cx + Math.cos(a + w) * R0, cy + Math.sin(a + w) * R0); g.fill(); g.beginPath(); g.arc(cx + c * 372, cy + s * 372, big ? 9 : 4, 0, 7); g.fill(); }
  },
};
function foil(name) {
  if (foils[name]) return foils[name]; const c = document.createElement('canvas'); c.width = c.height = DW; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, DW, DW); g.setTransform(1.3, 0, 0, 1.3, -153.6, 230); g.fillStyle = g.strokeStyle = '#fff'; DECO[name](g, mulberry(31));
  const p = g.getImageData(0, 0, DW, DW).data, o = new Uint8Array(DW * DW); for (let i = 0; i < o.length; i++) o[i] = p[i * 4];
  const t = new THREE.DataTexture(o, DW, DW, THREE.RedFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (foils[name] = t);
}
/** The foil in the shader of a glove: where it lies, its colour, and how it takes the light (uFoilK: roughness, metal, light of its own, how much its hue turns with the angle). */
const FOIL = {
  head: 'uniform sampler2D uDeco; uniform vec3 uFoil, uFoil2; uniform vec4 uFoilK; float gFoil;',
  color: `{ float back = smoothstep(-0.030, -0.006, vObj.y) * step(vPanel.x, 0.5) * step(-0.0295, vObj.z);
        vec3 fd = normalize(vec3(vObj.x, vObj.y, (vObj.z - 0.068) * 0.75)); float fr = acos(clamp(fd.y, -1.0, 1.0));
        gFoil = texture2D(uDeco, 0.5 + fd.xz / max(length(fd.xz), 1e-4) * fr * 0.263).r * back * mix(0.35, 1.0, vAo);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uFoil, uFoil2, uFoilK.w * pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 1.5)), gFoil); }`,
};
export const worn = () => ({ uBend: { value: new THREE.Vector4(1, 0, 0, 0) }, uFit: { value: new THREE.Vector2(0.033, 0.0435) } });
/** The shadow of a glove bends with it. u: the uniforms of its material. */
export function gloveShadow(u) {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = (s) => { s.uniforms.uBend = u.uBend; s.uniforms.uFit = u.uFit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + WEAR.head).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WEAR.place); };
  return m;
}
export function gloveMaterial(look, wear = worn()) {
  const c = (h) => new THREE.Color(h);
  const u = {
    ...wear,
    uCol: { value: [c(look.main), c(look.palm || look.main), c(look.thumb || look.main), c(look.strap || '#e9e4da'), c(look.trim || look.strap || '#e9e4da')] },
    uStitch: { value: c(look.stitch || '#efe6d2') }, uGrain: { value: grain() }, uGlow: { value: 0 }, uGlowCol: { value: c('#ffb347') },
  };
  const d = look.deco; if (d) Object.assign(u, { uDeco: { value: foil(d) }, uFoil: { value: c(look.foil || look.trim) }, uFoil2: { value: c(look.foil2 || look.foil || look.trim) }, uFoilK: { value: new THREE.Vector4(look.foilRough ?? 0.24, look.foilMetal ?? 0.85, look.foilGlow ?? 0, look.foil2 ? 1 : 0) } });
  const m = new THREE.MeshPhysicalMaterial({ roughness: look.rough ?? 0.36, metalness: look.metal ?? 0, clearcoat: look.coat ?? 0.35, clearcoatRoughness: look.coat ? 0.12 : 0.3 });
  m.userData.u = u; if (d) m.defines = { ...m.defines, FOIL: 1 }; // another shader, only for these
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float ao, run; attribute vec2 panel; varying float vAo, vRun; varying vec2 vPanel; varying vec3 vObj; varying vec3 vObjN;\n' + WEAR.head)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + WEAR.normal)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao; vRun=run; vPanel=panel; vObj=position; vObjN=normal;\n' + WEAR.place);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uCol[5]; uniform vec3 uStitch; uniform sampler2D uGrain; uniform float uGlow; uniform vec3 uGlowCol;
        varying float vAo; varying vec2 vPanel; varying vec3 vObj; varying vec3 vObjN; varying float vRun; float gStrap; ${CUT}`)
      .replace('#include <color_fragment>', `
        vec3 gp = vObj * 100.0; float zy = fwidth(gp.z);
        vec3 pc = mix(uCol[0], uCol[1], cut(gp.z, 1.2) * cut(-gp.z, -11.6) * cut(-gp.y, 1.7)); pc = mix(pc, uCol[2], cut(vPanel.x, 0.5));
        gStrap = cut(-abs(gp.z + 5.6), -2.62); pc = mix(mix(pc, uCol[3], gStrap), uCol[4], cut(-gp.z, 10.42));
        // The thread: a stitch every 5 mm, 1.6 mm of nothing between them. Where a stitch is finer than the picture only its mean is left.
        float tu = vRun * 200.0, tw = fwidth(tu), dash = mix(clamp((0.34 - abs(fract(tu) - 0.5)) / max(tw, 1e-5) + 0.5, 0.0, 1.0), 0.68, smoothstep(0.30, 0.75, tw)), sw = fwidth(vPanel.y);
        dash *= smoothstep(0.75 - sw * 0.5, 0.90 + sw * 0.5, vPanel.y) * clamp(0.22 / max(sw, 1e-5), 0.0, 1.0);
        pc = mix(pc, uStitch, dash * 0.75);
        diffuseColor.rgb = pc * mix(0.25, 1.0, vAo);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (1.0 - vAo) * 0.4 + gStrap * 0.18, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${GRAIN('(abs(vObjN.y) > abs(vObjN.x) ? vObj.xz : vObj.yz) * 15.0', '0.16')}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowCol * min(uGlow, 1.5) * (0.04 + 0.12 * pc + 0.85 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.4));')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo * vAo; reflectedLight.directSpecular *= mix(0.3, 1.0, vAo);');
    if (d) s.fragmentShader = s.fragmentShader.replace('varying float vAo; varying vec2 vPanel;', FOIL.head + '\n        varying float vAo; varying vec2 vPanel;').replace('diffuseColor.rgb = pc * mix(0.25, 1.0, vAo);', 'diffuseColor.rgb = pc * mix(0.25, 1.0, vAo);\n        ' + FOIL.color)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, uFoilK.x, gFoil); metalnessFactor = mix(metalnessFactor, uFoilK.y, gFoil);')
      .replace('totalEmissiveRadiance += uGlowCol', 'totalEmissiveRadiance += uFoil * uFoilK.z * gFoil;\ntotalEmissiveRadiance += uGlowCol');
    bounced(s, 'vAo');
  };
  return m;
}

// ---- focus mitts: a thick round pad on the palm side of the hand ---------------------
let mittGeo = null;
export function mittGeometry() {
  if (mittGeo) return mittGeo;
  const prof = [[0, -0.034], [0.03, -0.0345], [0.034, -0.034], [0.062, -0.032], [0.066, -0.0315], [0.098, -0.026], [0.114, -0.010], [0.117, 0.004], [0.108, 0.020], [0.085, 0.028], [0, 0.031]].map((a) => new THREE.Vector2(a[0], a[1]));
  mittGeo = new THREE.LatheGeometry(prof, 36).scale(0.92, 1, 1.12).translate(0, -0.022, 0.05);
  const P = mittGeo.attributes.position, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i) / 0.92, (P.getZ(i) - 0.05) / 1.12), front = P.getY(i) < -0.04; C.set(!front ? [0, 0, 0] : r < 0.032 ? [0, 0, 1] : r < 0.064 ? [0, 1, 0] : [0, 0, 0], i * 3); }
  mittGeo.setAttribute('zone', new THREE.BufferAttribute(C, 3));
  return mittGeo;
}
export function mittMaterial(look) {
  const u = { uGlow: { value: 0 }, uGlowCol: { value: new THREE.Color('#ffb347') }, uA: { value: new THREE.Color(look.main) }, uB: { value: new THREE.Color(look.palm) }, uC: { value: new THREE.Color(look.strap) } };
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 zone; varying vec3 vZone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone = zone;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uA, uB, uC, uGlowCol; uniform float uGlow; varying vec3 vZone;\n' + CUT)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(mix(uA, uB, cut(vZone.y, 0.5)), uC, cut(vZone.z, 0.5));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowCol * min(uGlow, 1.1) * (0.06 + 0.42 * (vZone.y + vZone.z) + 0.8 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0));');
  };
  return m;
}

// ---- boots -----------------------------------------------------------------------
/** Skinned boot, fitted to the boxer's own leg. */
export function bootGeometry(id, side = 1) {
  const p = i16(BOOT.p), nq = new Int8Array(bytes(BOOT.nrm).buffer), ao = bytes(BOOT.ao), la = i16(BOOT.lace), idx = Uint16Array.from(u16(BOOT.i));
  const si = Uint8Array.from(bytes(BOOT.si)), sw = bytes(BOOT.sw), F = BOOT.fit[id], n = BOOT.n;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), bt = new Float32Array(n * 4), aoF = new Float32Array(n), swF = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = p[i * 3] / 60000, y = p[i * 3 + 1] / 60000, z = p[i * 3 + 2] / 60000, a = nq[i * 3] / 127, b = nq[i * 3 + 1] / 127, c = nq[i * 3 + 2] / 127;
    // Below the ankle the sole must stay flat, so the fit fades out towards the floor.
    const X = F[0] * x + F[1] * y + F[2] * z + F[3], Y = F[4] * x + F[5] * y + F[6] * z + F[7], Z = F[8] * x + F[9] * y + F[10] * z + F[11];
    const k = Math.min(1, Math.max(0, (y - 0.012) / 0.05));
    const wide = F[12] ? F[12] * Math.min(1, Math.max(0, (y - 0.05) / 0.05)) : 0; // the shaft let out for a heavy shin (maker.js)
    pos[i * 3] = (X + a * wide) * side; pos[i * 3 + 1] = y + (Y - y) * k; pos[i * 3 + 2] = Z + c * wide;
    nor[i * 3] = a * side; nor[i * 3 + 1] = b; nor[i * 3 + 2] = c;
    bt[i * 4] = la[i * 2] / 60000; bt[i * 4 + 1] = la[i * 2 + 1] / 60000; bt[i * 4 + 2] = y; bt[i * 4 + 3] = z;
    aoF[i] = ao[i] / 255;
    for (let q = 0; q < 4; q++) { swF[i * 4 + q] = sw[i * 4 + q] / 255; if (side < 0 && si[i * 4 + q] >= 6) si[i * 4 + q]++; }
  }
  if (side < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('bt', new THREE.BufferAttribute(bt, 4));
  g.setAttribute('ao', new THREE.BufferAttribute(aoF, 1));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(swF, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/** Both boots of a boxer in one geometry: they already share his bones and one material, so they are one draw. */
export function bootsGeometry(id) {
  const two = [1, -1].map((s) => bootGeometry(id, s)), [a, b] = two, n = a.attributes.position.count, g = new THREE.BufferGeometry();
  for (const k in a.attributes) { const x = a.attributes[k].array, y = b.attributes[k].array, o = new x.constructor(x.length * 2); o.set(x); o.set(y, x.length); g.setAttribute(k, new THREE.BufferAttribute(o, a.attributes[k].itemSize)); }
  const i = a.index.array, o = new Uint16Array(i.length * 2); o.set(i); o.set(b.index.array.map((v) => v + n), i.length); g.setIndex(new THREE.BufferAttribute(o, 1));
  return g;
}

export function bootMaterial(look) {
  const c = (h) => new THREE.Color(h);
  const u = { uB: { value: [c(look.main), c(look.sole || '#e8e2d4'), c(look.lace || '#f4f1ea'), c(look.trim || look.main), c(look.accent || look.trim || look.main)] }, uGrain: { value: grain() } };
  const m = new THREE.MeshStandardMaterial({ roughness: look.rough ?? 0.42 });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float ao; attribute vec4 bt; varying float vAo; varying vec4 vBt; varying vec3 vObj; varying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao; vBt=bt; vObj=position; vObjN=normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uB[5]; uniform sampler2D uGrain; varying float vAo; varying vec4 vBt; varying vec3 vObj; varying vec3 vObjN; float gSole;\n' + CUT)
      .replace('#include <color_fragment>', `
        float lat = abs(vBt.y), ru = (vBt.x + lat * lat * 14.0) / ${BOOT.pitch.toFixed(4)}, rw = fwidth(ru), row = abs(fract(ru) - 0.5);
        vec3 bc = mix(uB[0], uB[4], cut(-abs(vBt.w + 0.012 + (vBt.z - 0.10) * 0.8), -0.0105) * cut(lat, 0.024) * cut(vBt.z, 0.03));
        float lace = mix(clamp((0.25 - row) / max(rw, 1e-5) + 0.5, 0.0, 1.0), 0.5, smoothstep(0.30, 0.75, rw)); // laces finer than the picture are the mean of lace and tongue
        bc = mix(bc, mix(uB[0] * 0.45, uB[2], lace), cut(-lat, -${(BOOT.half + 0.002).toFixed(4)}));
        bc = mix(bc, uB[3], cut(vBt.z, ${(BOOT.top - 0.017).toFixed(4)}));
        gSole = cut(-vBt.z, -0.0145); float gw = fwidth(vBt.z); bc = mix(bc, uB[1] * (1.0 - 0.45 * clamp((0.0010 - abs(vBt.z - 0.0085)) / max(gw, 1e-6) + 0.5, 0.0, 1.0) * clamp(0.0020 / max(gw, 1e-6), 0.0, 1.0)), gSole);
        if (!gl_FrontFacing) bc *= 0.2;
        diffuseColor.rgb = bc * mix(0.3, 1.0, vAo);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${GRAIN('(abs(vObjN.x) > 0.6 ? vObj.zy : vObj.xy) * 14.0', '0.10 * (1.0 - gSole)')}`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo * vAo;');
    bounced(s, 'vAo');
  };
  return m;
}

// ---- trunks -----------------------------------------------------------------------
let trunksShared;
/** How the points of the cloth are laid: eleven rows round the hips, fifteen points under him from the back to the front, then the rows of each leg down to the hem, the left leg first; of the 68 points of such a row the last 15 are on the inside. */
const ROW = 104, SEAM = 11 * ROW, FIRST = SEAM + 15, M = 68, ROWS = 21, THIGH = 14, HIP = 28; // and the bones that hold it there: the left one, the right one after it
export function shortsGeometry(id) { return cloth(id); }

/**
 * Long trousers, for whoever is dressed (look.clothes): the hips of the trunks, and their two legs drawn down to the boot around the legs of this very body, straight, with a cuff.
 * The same rows of points as the trunks, so it is as light as they are. body: his light mesh.
 */
export function trousersGeometry(id, body) {
  const g = cloth(id, (P, S, W) => {
    const HEM_Y = 0.150, B = body.attributes, N = B.position.count, bones = 64;
    let top = 0; for (let i = 0; i < ROW; i++) top += P[(10 * ROW + i) * 3 + 1] / ROW; const down = (top - HEM_Y) / ROWS, had = (top - P[(FIRST + (ROWS - 1) * M) * 3 + 1]) / ROWS;
    for (let i = 0; i < 15; i++) { const t = (i + 1) / 16, b = (10 * ROW + 52) * 3, f = 10 * ROW * 3, o = (SEAM + i) * 3; P[o] = 0; P[o + 1] = P[b + 1] + (P[f + 1] - P[b + 1]) * t - 0.006 * Math.sin(Math.PI * t); P[o + 2] = P[b + 2] + (P[f + 2] - P[b + 2]) * t; } // a plain seam from the back to the front
    const was = P.slice();
    for (let leg = 0; leg < 2; leg++) { const sg = leg ? -1 : 1; for (let r = 1; r <= ROWS; r++) {
      const y = top - down * r, o = [9, -9, 9, -9], w = new Float32Array(bones); let all = 0; // where the leg of the body is at this height, how thick, and which bones move it
      for (let i = 0; i < N; i++) { const x = B.position.getX(i) * sg; if (x < 0.005 || x > 0.3 || Math.abs(B.position.getY(i) - y) > 0.022) continue; const z = B.position.getZ(i); o[0] = Math.min(o[0], x); o[1] = Math.max(o[1], x); o[2] = Math.min(o[2], z); o[3] = Math.max(o[3], z); for (let k = 0; k < 4; k++) { const q = B.skinWeight.getComponent(i, k); w[B.skinIndex.getComponent(i, k)] += q; all += q; } }
      const cx = (o[0] + o[1]) / 2 + 0.004, cz = (o[2] + o[3]) / 2, cuff = Math.min(1, Math.max(0, (r - 17) / 4)), R = Math.max((o[1] - o[0]) / 2, (o[3] - o[2]) / 2, 0.052) + 0.020 - cuff * 0.010, k = Math.min(1, r / 5), mix = k * k * (3 - 2 * k), list = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), sum = list.reduce((a, b) => a + w[b], 0) || 1;
      for (let i = 0; i < M; i++) {
        const v = FIRST + (leg * ROWS + r - 1) * M + i, a = sg * (-0.733 + (Math.PI * 2 * i) / M), at = Math.min(ROWS, (r * down) / had), r0 = Math.floor(at), f = at - r0; // the draped cloth at this height, and the round leg that it becomes
        const old = (q) => (q > 0 ? FIRST + (leg * ROWS + q - 1) * M + i : i <= 52 ? 10 * ROW + (sg > 0 ? i : (ROW - i) % ROW) : SEAM + i - 53) * 3, A = old(r0), C = old(Math.min(ROWS, r0 + 1)), fold = (0.0035 * Math.sin(y * 74 + a * 2 + leg * 2) + 0.0025 * Math.sin(y * 131 - a * 3)) * mix * (1 - cuff);
        const X = was[A] + (was[C] - was[A]) * f, Z = was[A + 2] + (was[C + 2] - was[A + 2]) * f, tx = sg * cx + (R + fold) * Math.sin(a), tz = cz + (R + fold) * Math.cos(a);
        P[v * 3] = sg * Math.max(0.005, sg * (X + (tx - X) * mix)); P[v * 3 + 1] = y; P[v * 3 + 2] = Z + (tz - Z) * mix;
        if (all) list.forEach((b, n) => { W.si[v * 4 + n] = b; W.sw[v * 4 + n] = w[b] / sum; });
      }
    } }
  });
  const uv = (g.attributes.uv = g.attributes.uv.clone()), inner = (g.attributes.inner = g.attributes.inner.clone()); for (let i = 0; i < uv.count; i++) { if (uv.getY(i) > 0.33) uv.setY(i, 0.33 + (uv.getY(i) - 0.33) * 0.15); inner.setX(i, 0); if (uv.getY(i) > 0.33) inner.setY(i, 0.55 + 0.45 * inner.getY(i)); } // no hem, no lining, and at the ankle they do not swing
  return g;
}

/** The cloth from the hips down on this body. shape(P, S, W): what else is done to its points (P) and to the bones that hold them (W). */
function cloth(id, shape = null) {
  const S = trunksShared || (trunksShared = (() => {
    const quads = Uint32Array.from(u16(SHORTS.f)), uv = i16(SHORTS.uv), inner = bytes(SHORTS.inner), ao = bytes(SHORTS.ao), si = bytes(SHORTS.si).slice(), sw = Float32Array.from(bytes(SHORTS.sw), (v) => v / 255);
    // Split the back seam: quads that span it use u + 1.
    const map = new Map(), rp = [], ru = [], idx = [];
    const corner = (v, wrap) => { const key = v * 2 + (wrap ? 1 : 0); let r = map.get(key); if (r === undefined) { r = rp.length; map.set(key, r); rp.push(v); ru.push(uv[v * 2] / 30000 + (wrap ? 1 : 0), uv[v * 2 + 1] / 30000); } return r; };
    for (let q = 0; q < quads.length; q += 4) {
      const v = [quads[q], quads[q + 1], quads[q + 2], quads[q + 3]], us = v.map((i) => uv[i * 2] / 30000), wrap = Math.max(...us) - Math.min(...us) > 0.6;
      const [a, b, c, d] = v.map((i, k) => corner(i, wrap && us[k] < 0));
      idx.push(a, b, c, a, c, d);
    }
    const n = rp.length, A = { n, rp, quads, idx: new THREE.BufferAttribute(Uint16Array.from(idx), 1), uv: new THREE.BufferAttribute(Float32Array.from(ru), 2) };
    const inA = new Float32Array(n * 2), siA = new Uint8Array(n * 4), swA = new Float32Array(n * 4);
    // How deep between the legs: 0 on what is seen, 0.3 where the inside begins, 1 from five rows of points inwards. The shade grows with it, so that no line is drawn where the two meet.
    const deep = new Float32Array(SHORTS.n).fill(-1), beside = Array.from({ length: SHORTS.n }, () => []); for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = quads[q + k], b = quads[q + ((k + 1) % 4)]; beside[a].push(b); beside[b].push(a); }
    // Who holds the cloth between the legs. Every point there had been given to the nearest skin, of this thigh or of the other: a third to the other one here, nothing to it beside, and when the legs fell apart the strip was torn into teeth.
    // Now the seam under him belongs to both alike, the other leg lets go of what hangs from it within five rows, and from one point to the next nothing jumps.
    const held = new Map(), hold = (v) => { let w = held.get(v); if (!w) { w = new Float32Array(32); for (let k = 0; k < 4; k++) w[si[v * 4 + k]] += sw[v * 4 + k]; } return w; }, strip = [];
    for (let i = 0; i < 15; i++) { const w = hold(SEAM + i); for (const b of [THIGH, HIP]) w[b] = w[b + 1] = (w[b] + w[b + 1]) / 2; held.set(SEAM + i, w); strip.push(SEAM + i); }
    for (let leg = 0; leg < 2; leg++) for (let r = 0; r < ROWS; r++) for (let i = 0; i < M; i++) { const v = FIRST + (leg * ROWS + r) * M + i, w = hold(v), go = 1 - Math.max(0, 1 - (r + 1) / 5) ** 2; for (const b of [THIGH, HIP]) { const t = w[b + 1 - leg] * go; w[b + 1 - leg] -= t; w[b + leg] += t; } held.set(v, w); if (i < 3 || i > 49) strip.push(v); }
    for (let pass = 0; pass < 12; pass++) { const next = strip.map((v) => { const w = hold(v).map((x) => x * 0.4), l = beside[v]; for (const o of l) { const q = hold(o); for (let b = 0; b < 32; b++) w[b] += (q[b] * 0.6) / l.length; } return w; }); strip.forEach((v, n) => held.set(v, next[n])); }
    for (const [v, w] of held) { const four = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), all = four.reduce((a, b) => a + w[b], 0); four.forEach((b, k) => { si[v * 4 + k] = b; sw[v * 4 + k] = w[b] / all; }); }
    let row = []; for (let v = 0; v < SHORTS.n; v++) if (inner[v] <= 127) { deep[v] = 0; row.push(v); }
    for (let d = 1; row.length; d++) { const t = Math.min(1, (d - 1) / 5), next = []; for (const v of row) for (const o of beside[v]) if (deep[o] < 0) { deep[o] = 0.3 + 0.7 * t * t * (3 - 2 * t); next.push(o); } row = next; }
    for (let r = 0; r < n; r++) { const v = rp[r]; inA[r * 2] = Math.max(0, deep[v]); inA[r * 2 + 1] = ao[v] / 255; for (let k = 0; k < 4; k++) { siA[r * 4 + k] = si[v * 4 + k]; swA[r * 4 + k] = sw[v * 4 + k]; } }
    A.inner = new THREE.BufferAttribute(inA, 2); A.si = new THREE.BufferAttribute(siA, 4); A.sw = new THREE.BufferAttribute(swA, 4);
    // What lies between the legs, without its hem: the points that are smoothed on every body (see below), each with those around it.
    const uvY = (v) => uv[v * 2 + 1] / 30000, near = new Map(); for (let v = 0; v < SHORTS.n; v++) if (inner[v] > 127 && uvY(v) < 0.99) near.set(v, new Set());
    for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = quads[q + k], b = quads[q + ((k + 1) % 4)]; near.get(a)?.add(b); near.get(b)?.add(a); }
    A.seam = [...near].map(([v, l]) => [v, ...l]);
    A.hi = si; A.hw = sw; A.base = i16(SHORTS.p); A.ci = bytes(SHORTS.ci); A.cw = bytes(SHORTS.cw);
    return A;
  })());
  const N = SHORTS.n, was = SHORTS.fit[id], fit = typeof was === 'string' ? i16(was) : was, P = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 3; k++) P[i * 3 + k] = S.base[i * 3 + k] / 60000 + (k === 1 ? 0.8 : 0);
    let t = 0;
    for (let c = 0; c < 6; c++) t += S.cw[i * 6 + c];
    for (let c = 0; c < 6; c++) { const w = S.cw[i * 6 + c] / t, j = S.ci[i * 6 + c] * 3; for (let k = 0; k < 3; k++) P[i * 3 + k] += (w * fit[j + k]) / 100000; }
  }
  const W = shape && { si: S.hi.slice(), sw: S.hw.slice() }; if (shape) shape(P, S, W);
  // The cloth solver crumples the strip between the legs, where no light ever explains the creases: it is pulled smooth.
  const Q = new Float32Array(S.seam.length * 3); for (let pass = 0; pass < (shape ? 0 : 10); pass++) {
    S.seam.forEach(([v, ...l], n) => { for (let k = 0; k < 3; k++) { let m = 0; for (const o of l) m += P[o * 3 + k]; Q[n * 3 + k] = P[v * 3 + k] * 0.4 + (m / l.length) * 0.6; } });
    S.seam.forEach(([v], n) => { for (let k = 0; k < 3; k++) P[v * 3 + k] = Q[n * 3 + k]; });
  }
  const nn = quadNormals(P, S.quads), pos = new Float32Array(S.n * 3), nor = new Float32Array(S.n * 3);
  for (let r = 0; r < S.n; r++) for (let k = 0; k < 3; k++) { pos[r * 3 + k] = P[S.rp[r] * 3 + k]; nor[r * 3 + k] = nn[S.rp[r] * 3 + k]; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', S.uv);
  g.setAttribute('inner', S.inner);
  if (W) { const si = new Uint8Array(S.n * 4), sw = new Float32Array(S.n * 4); for (let r = 0; r < S.n; r++) for (let k = 0; k < 4; k++) { si[r * 4 + k] = W.si[S.rp[r] * 4 + k]; sw[r * 4 + k] = W.sw[S.rp[r] * 4 + k]; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
  else { g.setAttribute('skinIndex', S.si); g.setAttribute('skinWeight', S.sw); }
  g.setIndex(S.idx);
  return g;
}

const BAND = 0.17, HEM = 1 - 17 / 512; // where the waistband ends and where the hem begins, in the picture of the cloth
/** Paints the trunks: waistband with name, side panels and a motif. */
export function trunksCanvas(L) {
  const W = 1024, H = 512, c = document.createElement('canvas'), r = mulberry(21);
  c.width = W * LEAST.half; c.height = H * LEAST.half;
  const g = c.getContext('2d'), top = H * BAND, X = (u) => (u + 0.5) * W, Y = (v) => top + v * (H - top);
  g.scale(LEAST.half, LEAST.half); g.fillStyle = L.main; g.fillRect(0, 0, W, H);
  const sides = (w, col) => { g.fillStyle = col; for (const s of [-0.25, 0.25]) g.fillRect(X(s) - w * W / 2, top, w * W, H - top); };
  const art = {
    plain() {},
    stripe() { sides(0.095, L.trim); sides(0.066, L.side); },
    hazard() { // crane stripes
      for (const s of [-0.25, 0.25]) { g.save(); g.beginPath(); g.rect(X(s) - 62, top, 124, H - top); g.clip(); g.fillStyle = L.side; g.fillRect(X(s) - 62, top, 124, H); g.fillStyle = L.trim; for (let i = -2; i < 9; i++) { g.beginPath(); g.moveTo(X(s) - 62, top + i * 72); g.lineTo(X(s) + 62, top + i * 72 - 90); g.lineTo(X(s) + 62, top + i * 72 - 54); g.lineTo(X(s) - 62, top + i * 72 + 36); g.fill(); } g.restore(); }
    },
    pendulum() { sides(0.10, L.side); g.strokeStyle = L.trim; g.lineWidth = 6; for (const s of [-0.25, 0.25]) for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(X(s), H - 24); g.lineTo(X(s) + i * 15, top + 60 + Math.abs(i) * 9); g.stroke(); } },
    harlequin() { g.fillStyle = L.side; for (let y = 0; y < 7; y++) for (let x = 0; x < 16; x++) if ((x + y) % 2) { const cx = (x + 0.5) * 64, cy = top + (y + 0.5) * 62; g.beginPath(); g.moveTo(cx, cy - 62); g.lineTo(cx + 64, cy); g.lineTo(cx, cy + 62); g.lineTo(cx - 64, cy); g.fill(); } },
    bolt() { for (const s of [-0.25, 0.25]) { g.save(); g.translate(X(s), 0); g.fillStyle = L.side; g.strokeStyle = L.trim; g.lineWidth = 7; g.beginPath(); [[14, 96], [-46, 292], [0, 276], [-30, 480], [56, 236], [10, 252], [58, 96]].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); g.stroke(); g.restore(); } },
    zigzag() { for (let k = 0; k < 3; k++) { g.strokeStyle = [L.side, L.trim, L.side][k]; g.lineWidth = 15; g.beginPath(); for (let x = 0; x <= 32; x++) g.lineTo(x * 32, H - 40 - k * 27 - (x % 2) * 27); g.stroke(); } sides(0.028, L.side); },
    tail() { for (const s of [-0.25, 0.25]) { g.save(); g.translate(X(s), 0); g.fillStyle = L.side; g.beginPath(); g.moveTo(-12, top); g.bezierCurveTo(-105, 210, 120, 270, 8, H); g.bezierCurveTo(-140, 380, -14, 250, -60, top); g.fill(); g.fillStyle = L.trim; g.beginPath(); g.moveTo(8, H); g.bezierCurveTo(60, 440, 40, 390, 22, 372); g.bezierCurveTo(-4, 420, -44, 430, -52, 420); g.bezierCurveTo(-40, 470, -14, 490, 8, H); g.fill(); g.restore(); } },
    blocks() { for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.07})`; g.beginPath(); g.arc(r() * W, top + r() * H, 2 + r() * 26, 0, 7); g.fill(); } sides(0.075, L.side); g.strokeStyle = L.trim; g.lineWidth = 5; for (const s of [-0.25, 0.25]) for (let y = top + 40; y < H; y += 48) { g.beginPath(); g.moveTo(X(s) - 38, y); g.lineTo(X(s) + 38, y); g.stroke(); } },
    royal() { sides(0.13, L.trim); sides(0.108, L.side); for (const s of [-0.25, 0.25]) for (let y = top + 44; y < H - 30; y += 76) { g.save(); g.translate(X(s), y); g.fillStyle = L.trim; g.beginPath(); [[-28, 20], [-34, -14], [-15, 2], [0, -22], [15, 2], [34, -14], [28, 20]].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.fill(); g.restore(); } },
    // the boxers of the world
    waves() { for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? L.trim : L.side; g.globalAlpha = 1; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H - 128 + k * 34 - Math.sin((x / W) * Math.PI * 16 + k * 1.3) * 15); g.lineTo(W, H); g.fill(); } sides(0.030, L.side); },
    pinstripe() { g.strokeStyle = L.trim; g.globalAlpha = 0.5; g.lineWidth = 2; for (let x = 12; x < W; x += 24) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, H); g.stroke(); } g.globalAlpha = 1; sides(0.085, L.trim); sides(0.066, L.side); for (const s of [-0.25, 0.25]) { g.fillStyle = L.trim; g.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, R = i % 2 ? 26 : 31; g.lineTo(X(s) + Math.cos(a) * R, H - 96 + Math.sin(a) * R); } g.fill(); g.strokeStyle = L.side; g.lineWidth = 4; g.beginPath(); g.arc(X(s), H - 96, 18, 0, 7); g.stroke(); } },
    papel() { // cut paper: flags with holes, one row over the other
      const C = [L.side, L.trim, '#f0e6d0']; for (let q = 0; q < 2; q++) for (let i = 0; i < 16; i++) { const x = i * 64 + (q ? 32 : 0), y = H - 170 + q * 78; g.fillStyle = C[(i + q) % 3]; g.beginPath(); g.moveTo(x + 3, y); g.lineTo(x + 61, y); g.lineTo(x + 61, y + 58); for (let k = 0; k < 4; k++) { g.lineTo(x + 54 - k * 14.5, y + 72); g.lineTo(x + 46.5 - k * 14.5, y + 58); } g.lineTo(x + 3, y + 58); g.fill(); g.fillStyle = L.main; g.beginPath(); g.arc(x + 32, y + 28, 10, 0, 7); g.fill(); for (const [a, b] of [[14, 14], [50, 14], [14, 44], [50, 44]]) { g.beginPath(); g.arc(x + a, y + b, 5, 0, 7); g.fill(); } } sides(0.024, L.trim); },
    lava() { for (const [w, c] of [[30, L.side], [15, L.trim], [5, '#fff0c0']]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; for (const s of [-0.25, 0.25]) for (const f of [-1, 1]) { g.beginPath(); [[0, H], [f * 26, H - 84], [f * 8, H - 150], [f * 70, H - 215], [f * 52, H - 280], [f * 112, H - 330]].forEach((p, i) => (i ? g.lineTo(X(s) + p[0], p[1]) : g.moveTo(X(s) + p[0], p[1]))); g.stroke(); } } },
    chain() { sides(0.105, L.side); g.lineWidth = 11; for (const s of [-0.25, 0.25]) for (let i = 0; i < 7; i++) { const y = top + 34 + i * 62; g.strokeStyle = i % 2 ? L.trim : '#cfd4da'; g.beginPath(); if (i % 2) { g.moveTo(X(s), y - 27); g.lineTo(X(s), y + 27); } else g.ellipse(X(s), y, 21, 37, 0, 0, 7); g.stroke(); } },
    towers() { for (let i = 0; i < 34; i++) { const x = (i / 34) * W, w = W / 34, h = 60 + r() * 190; g.fillStyle = i % 3 ? '#20252f' : '#2b313d'; g.fillRect(x, H - h, w - 2, h); g.fillStyle = L.side; for (let y = H - h + 9; y < H - 24; y += 13) for (let q = 5; q < w - 8; q += 9) if (r() > 0.45) g.fillRect(x + q, y, 5, 7); } sides(0.022, L.side); },
    dunes() { for (let k = 0; k < 5; k++) { g.fillStyle = [L.side, L.trim, L.side, '#fff1d6', L.side][k]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) { const a = (x / W) * Math.PI * (k % 2 ? 6 : 8) + k * 1.7; g.lineTo(x, H - 150 + k * 32 - Math.abs(Math.sin(a)) ** 1.6 * 34); } g.lineTo(W, H); g.fill(); } },
    wings() { for (const s of [-0.25, 0.25]) for (const f of [-1, 1]) for (let i = 0; i < 7; i++) { g.save(); g.translate(X(s) + f * 6, H - 60 - i * 42); g.rotate(f * (0.95 - i * 0.05)); g.fillStyle = i % 2 ? L.trim : L.side; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-22, -70 - i * 9, 0, -118 - i * 10); g.quadraticCurveTo(24, -70 - i * 9, 0, 0); g.fill(); g.restore(); } },
    hoops() { g.fillStyle = L.side; for (let y = top + 44; y < H; y += 92) g.fillRect(0, y, W, 44); sides(0.026, L.trim); },
    folds() { const C = [L.side, '#dcd7cc', '#e9e5db', L.trim]; for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { const x = i * 64, y = H - 20 - j * 64, k = (i * 7 + j * 5) % 9; if (j > 1 && k < 4) continue; g.fillStyle = C[k % 7 === 0 ? 0 : k % 5 === 1 ? 3 : 1 + (k % 2)]; g.beginPath(); if ((i + j) % 2) { g.moveTo(x, y); g.lineTo(x + 64, y); g.lineTo(x, y - 64); } else { g.moveTo(x, y - 64); g.lineTo(x + 64, y - 64); g.lineTo(x + 64, y); } g.fill(); } },
    stave() { g.lineWidth = 4; for (const s of [-0.25, 0.25]) { for (let k = -2; k <= 2; k++) { g.strokeStyle = L.trim; g.beginPath(); for (let y = top; y <= H; y += 8) g.lineTo(X(s) + k * 15 + Math.sin((y / H) * Math.PI * 2.2) * 44, y); g.stroke(); } g.fillStyle = L.side; for (let i = 0; i < 6; i++) { const y = top + 44 + i * 64, x = X(s) + ((i * 2) % 5 - 2) * 15 + Math.sin((y / H) * Math.PI * 2.2) * 44; g.beginPath(); g.ellipse(x, y, 14, 10, -0.5, 0, 7); g.fill(); g.fillRect(x + 9, y - 46, 5, 46); } } },
    eclipse() { for (const s of [-0.25, 0.25]) { const y = top + 210; for (const [R, a] of [[104, 0.14], [92, 0.24], [80, 0.55], [70, 1]]) { g.globalAlpha = a; g.fillStyle = L.side; g.beginPath(); g.arc(X(s), y, R, 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = L.trim; g.beginPath(); g.arc(X(s) + 4, y - 4, 66, 0, 7); g.fill(); g.fillStyle = L.main; g.beginPath(); g.arc(X(s) - 2, y + 2, 63, 0, 7); g.fill(); } },
    meander() { sides(0.13, L.side); g.strokeStyle = L.trim; g.lineWidth = 7; const key = (x, y, k) => { g.beginPath(); [[-1, 1], [-1, -1], [1, -1], [1, 0.6], [-0.4, 0.6], [-0.4, -0.35], [0.4, -0.35], [0.4, 0.1]].forEach((p, i) => (i ? g.lineTo(x + p[0] * k, y + p[1] * k) : g.moveTo(x + p[0] * k, y + p[1] * k))); g.stroke(); }; for (const s of [-0.25, 0.25]) for (let y = top + 48; y < H - 30; y += 74) key(X(s), y, 28); g.strokeStyle = L.side; g.lineWidth = 5; for (let x = 24; x < W; x += 44) key(x, H - 42, 15); },
    denim() { for (let y = top; y < H; y += 2) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.05})`; g.fillRect(0, y, W, 1); } sides(0.05, L.side); g.setLineDash([9, 6]); g.strokeStyle = L.trim; g.lineWidth = 3; for (const s of [-0.25, 0.25]) for (const o of [-32, 32]) { g.beginPath(); g.moveTo(X(s) + o, top); g.lineTo(X(s) + o, H); g.stroke(); } g.setLineDash([]); },
    // the second wave: challengers.js
    cobbles() { // small stones laid in waves, thinner towards the belt
      g.fillStyle = L.side; for (let row = 0; row < 12; row++) for (let i = 0; i < 44; i++) { const x = i * 24 + (row % 2) * 12, y = H - 16 - row * 22 - Math.sin((x / 128) * Math.PI) * 7; if (row > 5 && r() < (row - 5) * 0.17) continue; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(x + 2, y - 18, 20, 18); } g.globalAlpha = 1; sides(0.02, L.trim);
    },
    gusts() { // a hot wind: long streaks that curl where they end
      g.lineCap = 'round'; for (let i = 0; i < 24; i++) { const y = top + 30 + i * 16.5 + r() * 8, x0 = r() * W, len = 150 + r() * 240, w = 3 + r() * 6; g.strokeStyle = i % 3 ? L.side : L.trim; g.lineWidth = w; g.globalAlpha = 0.55 + r() * 0.45; for (const x of [x0, x0 - W]) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.5, y - 10, x + len * 0.85, y + 12, x + len, y - 4); g.arc(x + len - 1, y - 15, 11, Math.PI / 2, -Math.PI * 0.85, true); g.stroke(); } } g.globalAlpha = 1; g.lineCap = 'butt';
    },
    mist() { // fog in layers, and the spires that come out of it
      g.fillStyle = L.side; for (let i = 0; i < 12; i++) { const x = 40 + i * 86 + r() * 26, h = 130 + r() * 170; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(x - 17, H); g.lineTo(x - 6, H - h * 0.72); g.lineTo(x, H - h); g.lineTo(x + 6, H - h * 0.72); g.lineTo(x + 17, H); g.fill(); }
      g.globalAlpha = 1; for (let k = 0; k < 5; k++) { const y = H - 34 - k * 52, f = g.createLinearGradient(0, y - 34, 0, y + 34); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.5, `rgba(255,255,255,${0.75 - k * 0.1})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, y - 34, W, 68); } sides(0.016, L.trim);
    },
    clover() { // three leaves and a stem: large down the sides, small all around
      const leaf = (x, y, k, col) => { g.fillStyle = col; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 2.1; g.beginPath(); g.arc(x + Math.cos(a) * k * 0.6, y + Math.sin(a) * k * 0.6, k * 0.56, 0, 7); g.fill(); } g.beginPath(); g.moveTo(x - k * 0.1, y); g.quadraticCurveTo(x + k * 0.1, y + k * 0.7, x + k * 0.5, y + k * 1.3); g.lineTo(x + k * 0.26, y + k * 1.36); g.quadraticCurveTo(x - k * 0.05, y + k * 0.7, x - k * 0.1, y); g.fill(); };
      for (const s of [-0.25, 0.25]) for (let i = 0; i < 4; i++) leaf(X(s), top + 60 + i * 98, 31, i % 2 ? L.trim : L.side); for (let x = 32; x < W; x += 64) if (Math.abs(((x / W + 0.5) % 0.5) - 0.25) > 0.06) leaf(x, H - 52, 11, L.side);
    },
    dots() { // lunares
      g.fillStyle = L.trim; for (let y = 0; y < 8; y++) for (let x = 0; x <= 16; x++) { g.beginPath(); g.arc(x * 64 + (y % 2 ? 32 : 0), top + 34 + y * 52, 13, 0, 7); g.fill(); } sides(0.085, L.side); for (const s of [-0.25, 0.25]) { g.fillStyle = L.trim; for (let y = top + 34; y < H - 20; y += 52) { g.beginPath(); g.arc(X(s), y, 8, 0, 7); g.fill(); } }
    },
    coal() { // black on black: faces of the rock that catch the light, and the lamp that makes it
      for (let i = 0; i < 110; i++) { const x = r() * W, y = top + r() * (H - top), k = 14 + r() * 36, a = r() * 7; g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.08})`; g.beginPath(); for (let q = 0; q < 3; q++) g.lineTo(x + Math.cos(a + q * 2.2) * k, y + Math.sin(a + q * 2.2) * k * 0.8); g.fill(); }
      for (const s of [-0.25, 0.25]) { const f = g.createLinearGradient(0, top, 0, H - 40); f.addColorStop(0, L.trim); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(X(s) - 9, top + 16); g.lineTo(X(s) + 9, top + 16); g.lineTo(X(s) + 78, H); g.lineTo(X(s) - 78, H); g.fill(); g.globalAlpha = 1; g.fillStyle = L.side; g.beginPath(); g.arc(X(s), top + 20, 21, 0, 7); g.fill(); g.fillStyle = L.trim; g.beginPath(); g.arc(X(s), top + 20, 14, 0, 7); g.fill(); }
    },
    aurora() { // curtains of light over a night with stars
      g.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.fillRect(r() * W, top + r() * (H - top - 30), 2, 2); }
      for (let k = 0; k < 3; k++) for (let x = 0; x < W; x += 4) { const u = (x / W) * Math.PI * 2, y = top + 36 + k * 78 + Math.sin(u * (2 + k) + k * 2) * 30, h = 120 + Math.sin(u * 7 + k) * 44, f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, k === 1 ? L.trim : L.side); f.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.34 + 0.2 * Math.sin(u * 13 + k * 3); g.fillStyle = f; g.fillRect(x, y, 4, h); } g.globalAlpha = 1;
    },
    feathers() { // the throat of a hummingbird: scales of three colours, row after row
      const C = [L.side, L.trim, L.alt || L.side]; for (let row = 8; row >= 0; row--) for (let i = -1; i < 23; i++) { const x = i * 48 + (row % 2) * 24, y = H - 22 - row * 34; if (row > 4 && (i * 7 + row * 3) % 6 < row - 4) continue; g.fillStyle = C[(row + (i % 3 === 0 ? 1 : 0)) % 3]; g.beginPath(); g.moveTo(x - 24, y - 26); g.lineTo(x + 24, y - 26); g.quadraticCurveTo(x + 26, y + 8, x, y + 24); g.quadraticCurveTo(x - 26, y + 8, x - 24, y - 26); g.fill(); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x, y + 14); g.stroke(); }
    },
    serape() { // a striped blanket: bands of every width, and the fringe
      const C = [L.side, L.trim, L.alt || '#f2c23a', '#2b2622', L.side, L.main, L.trim], Hs = [30, 9, 16, 6, 22, 10, 9]; let y = H - 30; for (let i = 0; y > top + 170; i++) { g.fillStyle = C[i % 7]; g.fillRect(0, y - Hs[i % 7], W, Hs[i % 7]); y -= Hs[i % 7]; }
      g.strokeStyle = L.side; g.lineWidth = 3; for (let x = 4; x < W; x += 9) { g.beginPath(); g.moveTo(x, H - 30); g.lineTo(x, H - 14); g.stroke(); } sides(0.022, L.side);
    },
    film() { // a strip of film down each side, and the stripes of a clapperboard around the hem
      for (const s of [-0.25, 0.25]) { g.fillStyle = '#0b0b0d'; g.fillRect(X(s) - 58, top, 116, H - top); g.fillStyle = L.side; for (let y = top + 10; y < H; y += 26) { g.fillRect(X(s) - 52, y, 12, 15); g.fillRect(X(s) + 40, y, 12, 15); } for (let y = top + 10, i = 0; y < H - 60; y += 78, i++) { g.fillStyle = i % 2 ? L.trim : L.side; g.fillRect(X(s) - 34, y, 68, 66); if (!(i % 2)) { g.fillStyle = '#0b0b0d'; g.beginPath(); g.moveTo(X(s) - 12, y + 16); g.lineTo(X(s) + 18, y + 33); g.lineTo(X(s) - 12, y + 50); g.fill(); } } }
      g.save(); g.beginPath(); g.rect(0, H - 60, W, 43); g.clip(); g.fillStyle = L.side; for (let x = -64; x < W + 64; x += 64) { g.beginPath(); g.moveTo(x, H - 17); g.lineTo(x + 32, H - 17); g.lineTo(x + 62, H - 60); g.lineTo(x + 30, H - 60); g.fill(); } g.restore();
    },
    fringe() { // chaps: a band of leather stitched down the side, its fringe, and a star
      for (const s of [-0.25, 0.25]) { g.strokeStyle = L.side; g.lineWidth = 5; g.lineCap = 'round'; for (let y = top + 8, i = 0; y < H - 24; y += 11, i++) for (const f of [-1, 1]) { g.beginPath(); g.moveTo(X(s) + f * 44, y); g.lineTo(X(s) + f * (82 + (i % 2) * 9), y + 13); g.stroke(); } g.lineCap = 'butt'; g.fillStyle = L.side; g.fillRect(X(s) - 46, top, 92, H - top);
        g.fillStyle = L.trim; for (let i = 0; i < 3; i++) { const y = top + 84 + i * 122; g.beginPath(); for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + (q * Math.PI) / 5, R = q % 2 ? 13 : 32; g.lineTo(X(s) + Math.cos(a) * R, y + Math.sin(a) * R); } g.fill(); } g.strokeStyle = L.trim; g.setLineDash([7, 6]); g.lineWidth = 3; for (const o of [-38, 38]) { g.beginPath(); g.moveTo(X(s) + o, top); g.lineTo(X(s) + o, H); g.stroke(); } g.setLineDash([]); }
    },
    suits() { // spades, hearts, clubs and diamonds down the sides; dice around the hem
      const suit = (x, y, k, n) => { g.save(); g.translate(x, y); g.fillStyle = n % 2 ? L.alt || '#c8283a' : L.trim; g.beginPath(); if (n === 1) { g.moveTo(0, k); g.bezierCurveTo(-k * 1.7, -k * 0.2, -k * 0.6, -k * 1.4, 0, -k * 0.45); g.bezierCurveTo(k * 0.6, -k * 1.4, k * 1.7, -k * 0.2, 0, k); } else if (n === 3) { g.moveTo(0, -k * 1.1); g.lineTo(k * 0.8, 0); g.lineTo(0, k * 1.1); g.lineTo(-k * 0.8, 0); } else if (n === 0) { g.moveTo(0, -k); g.bezierCurveTo(k * 1.7, k * 0.2, k * 0.6, k * 1.3, 0, k * 0.4); g.bezierCurveTo(-k * 0.6, k * 1.3, -k * 1.7, k * 0.2, 0, -k); g.fill(); g.beginPath(); g.moveTo(0, k * 0.2); g.lineTo(k * 0.3, k * 1.05); g.lineTo(-k * 0.3, k * 1.05); } else { for (const [a, b] of [[0, -0.5], [-0.52, 0.22], [0.52, 0.22]]) { g.moveTo(a * k + k * 0.5, b * k); g.arc(a * k, b * k, k * 0.5, 0, 7); } g.moveTo(0, k * 0.1); g.lineTo(k * 0.3, k * 1.05); g.lineTo(-k * 0.3, k * 1.05); } g.fill(); g.restore(); };
      sides(0.105, L.side); for (const s of [-0.25, 0.25]) for (let i = 0; i < 4; i++) suit(X(s), top + 62 + i * 96, 28, i);
      const PIPS = [[[22, 22]], [[11, 11], [33, 33]], [[11, 11], [22, 22], [33, 33]], [[11, 11], [33, 11], [11, 33], [33, 33]], [[11, 11], [33, 11], [22, 22], [11, 33], [33, 33]], [[11, 11], [33, 11], [11, 22], [33, 22], [11, 33], [33, 33]]];
      for (let x = 24, i = 0; x < W - 40; x += 82, i++) { if (Math.abs(((x + 22) / W) % 0.5 - 0.25) < 0.07) continue; g.fillStyle = L.trim; g.fillRect(x, H - 72, 44, 44); g.fillStyle = L.main; for (const [a, b] of PIPS[(i * 5) % 6]) { g.beginPath(); g.arc(x + a, H - 72 + b, 4.5, 0, 7); g.fill(); } }
    },
    bridge() { // a tower on each side, the cables between them, and the water below
      g.fillStyle = L.side; for (let k = 0; k < 3; k++) { g.globalAlpha = 0.4 + k * 0.3; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H - 84 + k * 24 - Math.sin((x / W) * Math.PI * 20 + k * 2) * 7); g.lineTo(W, H); g.fill(); } g.globalAlpha = 1;
      g.strokeStyle = L.trim; g.fillStyle = L.trim; const sag = (t) => top + 44 + Math.sin(t * Math.PI) * 196;
      for (const o of [0, W / 2, -W / 2]) { g.lineWidth = 7; g.beginPath(); for (let t = 0; t <= 1.001; t += 0.02) g.lineTo(X(-0.25) + o + t * (W / 2), sag(t)); g.stroke(); g.lineWidth = 2; for (let t = 0.05; t < 0.96; t += 0.05) { g.beginPath(); g.moveTo(X(-0.25) + o + t * (W / 2), sag(t)); g.lineTo(X(-0.25) + o + t * (W / 2), H - 156); g.stroke(); } }
      g.fillRect(0, H - 160, W, 9); for (const s of [-0.25, 0.25]) { g.fillRect(X(s) - 10, top + 30, 20, H - top - 30); g.fillRect(X(s) - 24, top + 30, 48, 13); g.fillRect(X(s) - 19, top + 136, 38, 9); }
    },
    smoke() { // threads of incense that rise from the burner and open
      g.lineCap = 'round'; for (const s of [-0.25, 0.25]) { for (let k = 0; k < 3; k++) { g.strokeStyle = k === 1 ? L.trim : L.side; g.lineWidth = 8 - k * 2; g.globalAlpha = 0.95 - k * 0.15; g.beginPath(); for (let y = H - 46; y >= top + 12; y -= 6) { const t = (H - 46 - y) / (H - top); g.lineTo(X(s) + Math.sin(t * Math.PI * (2.3 + k * 0.8) + k * 2.1) * (6 + t * 62), y); } g.stroke(); } g.globalAlpha = 1; g.fillStyle = L.trim; g.beginPath(); g.moveTo(X(s) - 30, H - 50); g.quadraticCurveTo(X(s), H - 16, X(s) + 30, H - 50); g.fill(); g.fillRect(X(s) - 16, H - 34, 32, 9); } g.lineCap = 'butt';
    },
    signs() { // tubes of light, each with its halo
      const C = [L.side, L.trim, L.alt || '#f7ff3c']; g.lineCap = 'round'; g.lineJoin = 'round';
      const tube = (col, draw) => { for (const [w, a, c] of [[20, 0.16, col], [11, 0.42, col], [4, 1, '#ffffff']]) { g.strokeStyle = c; g.globalAlpha = a; g.lineWidth = w; g.beginPath(); draw(); g.stroke(); } g.globalAlpha = 1; };
      for (let i = 0; i < 8; i++) { const x = 64 + i * 128, y = top + 84 + (i % 2) * 158; if (Math.abs((x / W) % 0.5 - 0.25) < 0.05) continue; tube(C[i % 3], () => { if (i % 4 === 0) g.rect(x - 40, y - 26, 80, 52); else if (i % 4 === 1) { g.moveTo(x - 40, y); g.lineTo(x + 30, y); g.moveTo(x + 10, y - 20); g.lineTo(x + 34, y); g.lineTo(x + 10, y + 20); } else if (i % 4 === 2) g.arc(x, y, 30, 0, 7); else { g.moveTo(x - 36, y + 22); g.lineTo(x - 12, y - 22); g.lineTo(x + 12, y + 22); g.lineTo(x + 36, y - 22); } }); }
      for (const s of [-0.25, 0.25]) for (const o of [-9, 9]) tube(o < 0 ? L.side : L.trim, () => { g.moveTo(X(s) + o, top + 12); g.lineTo(X(s) + o, H - 30); }); g.lineCap = 'butt'; g.lineJoin = 'miter';
    },
    rain() { // a cloud under the belt, the rain that comes down slanted, a garland around the hem
      g.strokeStyle = L.side; g.lineCap = 'round'; for (let i = 0; i < 170; i++) { const x = r() * (W + 60), y = top + 46 + r() * (H - top - 110), l = 18 + r() * 30; g.globalAlpha = 0.35 + r() * 0.6; g.lineWidth = 2 + r() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.35, y + l); g.stroke(); } g.globalAlpha = 1; g.lineCap = 'butt';
      g.fillStyle = L.side; for (let x = 0, i = 0; x <= W; x += 46.55, i++) { g.beginPath(); g.arc(x, top + 4 + (i % 2) * 7, 34, 0, 7); g.fill(); }
      for (let x = 13, i = 0; x < W; x += 26, i++) { g.fillStyle = i % 2 ? L.trim : L.alt || L.trim; g.beginPath(); g.arc(x, H - 36 + Math.sin((x / W) * Math.PI * 16) * 7, 10, 0, 7); g.fill(); }
    },
    horns() { // the ram's horns of felt carpets: two scrolls back to back, one over the other
      const scroll = (x, y, k, f) => { g.beginPath(); for (let a = 0; a <= Math.PI * 2.7; a += 0.14) { const R = k * (1 - a / (Math.PI * 3.5)); g.lineTo(x + f * (k - Math.cos(a) * R), y - Math.sin(a) * R); } g.stroke(); };
      sides(0.125, L.side); g.strokeStyle = L.trim; g.lineWidth = 8; g.lineCap = 'round'; for (const s of [-0.25, 0.25]) for (let y = top + 58; y < H - 40; y += 94) { scroll(X(s), y, 25, 1); scroll(X(s), y, 25, -1); g.beginPath(); g.moveTo(X(s), y); g.lineTo(X(s), y + 44); g.stroke(); }
      g.strokeStyle = L.side; g.lineWidth = 5; for (let x = 40; x < W; x += 80) if (Math.abs((x / W) % 0.5 - 0.25) > 0.09) { scroll(x, H - 42, 13, 1); scroll(x, H - 42, 13, -1); } g.lineCap = 'butt';
    },
    carving() { // discs of jade, a hole in the middle, and the clouds that are cut around them
      for (const s of [-0.25, 0.25]) for (let i = 0; i < 3; i++) { const y = top + 80 + i * 126; g.fillStyle = L.side; g.beginPath(); g.arc(X(s), y, 52, 0, 7); g.fill(); g.fillStyle = L.main; g.beginPath(); g.arc(X(s), y, 18, 0, 7); g.fill(); g.strokeStyle = L.trim; g.lineWidth = 3; for (const R of [26, 44]) { g.beginPath(); g.arc(X(s), y, R, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(X(s), y, 36, Math.PI * 1.1, Math.PI * 1.45); g.stroke(); g.lineCap = 'butt'; }
      g.strokeStyle = L.side; g.lineWidth = 5; g.lineCap = 'round'; for (let x = 30; x < W; x += 76) if (Math.abs((x / W) % 0.5 - 0.25) > 0.085) { g.beginPath(); g.arc(x, H - 46, 13, Math.PI, Math.PI * 2.5); g.stroke(); g.beginPath(); g.arc(x + 22, H - 46, 9, Math.PI * 1.5, Math.PI * 0.2, true); g.stroke(); } g.lineCap = 'butt';
    },
    contour() { // the lines of a map of mountains: the steeper, the closer; a peak on each side
      g.strokeStyle = L.side; g.lineWidth = 3; g.save(); g.beginPath(); g.rect(0, top, W, H - top); g.clip();
      for (const [cx, cy, n] of [[256, 290, 8], [768, 250, 9], [512, 500, 6], [0, 470, 6], [1024, 470, 6]]) for (let k = 1; k <= n; k++) { g.globalAlpha = 0.4 + 0.6 * (1 - k / n); g.beginPath(); for (let a = 0; a <= 6.32; a += 0.1) { const R = k * 21 * (1 + 0.2 * Math.sin(a * 3 + cx) + 0.1 * Math.sin(a * 5 + k)); g.lineTo(cx + Math.cos(a) * R * 1.3, cy + Math.sin(a) * R); } g.closePath(); g.stroke(); }
      g.restore(); g.globalAlpha = 1; g.fillStyle = L.trim; for (const [cx, cy] of [[256, 290], [768, 250]]) { g.beginPath(); g.moveTo(cx, cy - 13); g.lineTo(cx + 11, cy + 8); g.lineTo(cx - 11, cy + 8); g.fill(); }
    },
    surf() { // the cliff, the sea that breaks on it, and the spray
      g.fillStyle = L.side; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, H - 118 - Math.abs(Math.sin((x / W) * Math.PI * 6)) * 80 - ((x * 13) % 37)); g.lineTo(W, H); g.fill();
      g.fillStyle = L.trim; for (let i = 0; i < 620; i++) { const x = r() * W, t = r() ** 2, y = H - 30 - t * 170; g.globalAlpha = 0.25 + (1 - t) * 0.7; g.beginPath(); g.arc(x, y, 1.5 + (1 - t) * 5 * r(), 0, 7); g.fill(); } g.globalAlpha = 1; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H - 40 - Math.abs(Math.sin((x / W) * Math.PI * 12)) * 18); g.lineTo(W, H); g.fill();
    },
    bubbles() { // the air that goes up: small at the hem, large under the belt; and a pearl on each side
      for (let i = 0; i < 80; i++) { const t = r(), x = (i * 137.5 + 40) % W, y = H - 28 - t * (H - top - 60), R = 4 + t * 19; g.fillStyle = L.side; g.globalAlpha = 0.4; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = L.trim; g.lineWidth = 1.5 + t * 2; g.globalAlpha = 0.5 + 0.5 * t; g.stroke(); g.fillStyle = L.trim; g.globalAlpha = 0.9; g.beginPath(); g.arc(x - R * 0.36, y - R * 0.36, R * 0.2, 0, 7); g.fill(); } g.globalAlpha = 1;
      for (const s of [-0.25, 0.25]) { const f = g.createRadialGradient(X(s) - 10, top + 76, 3, X(s), top + 86, 32); f.addColorStop(0, '#ffffff'); f.addColorStop(0.6, L.trim); f.addColorStop(1, L.alt || L.trim); g.fillStyle = f; g.beginPath(); g.arc(X(s), top + 86, 29, 0, 7); g.fill(); }
    },
    gears() { // wheels that mesh down the sides, and the minutes of a dial around the hem
      const gear = (x, y, R, n, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = ((i - 0.5) / (n * 4)) * Math.PI * 2, k = i % 4 < 2 ? R : R * 0.8; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); g.fillStyle = L.main; g.beginPath(); g.arc(x, y, R * 0.36, 0, 7); g.fill(); for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(x + Math.cos(q * 1.257) * R * 0.58, y + Math.sin(q * 1.257) * R * 0.58, R * 0.09, 0, 7); g.fill(); } };
      for (const s of [-0.25, 0.25]) { gear(X(s) - 16, top + 70, 46, 12, L.side); gear(X(s) + 36, top + 144, 30, 8, L.trim); gear(X(s) - 12, top + 226, 42, 11, L.side); gear(X(s) + 34, top + 302, 28, 8, L.trim); gear(X(s) - 12, top + 372, 36, 10, L.side); }
      g.strokeStyle = L.trim; g.lineWidth = 3; for (let x = 16, i = 0; x < W; x += 32, i++) { g.beginPath(); g.moveTo(x, H - 17); g.lineTo(x, H - (i % 5 ? 30 : 46)); g.stroke(); }
    },
    facets() { // a cut stone seen from above, many times
      const C = [L.side, L.trim, L.side, 'rgba(255,255,255,.5)']; for (let j = 0; j < 5; j++) for (let i = 0; i <= 16; i++) { const x = i * 64 + (j % 2) * 32, y = H - 34 - j * 58; if (j > 1 && (i * 5 + j * 3) % 7 < j * 2 - 3) continue; for (let q = 0; q < 6; q++) { const a = (q * Math.PI) / 3, b = ((q + 1) * Math.PI) / 3; g.fillStyle = C[(q + i) % 4]; g.globalAlpha = 0.25 + ((q * 3 + i + j) % 4) * 0.25; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 31); g.lineTo(x + Math.cos(b) * 34, y + Math.sin(b) * 31); g.fill(); } } g.globalAlpha = 1;
    },
    roots() { // a trunk wider than a man: roots below, branches above, a few leaves
      const twig = (x, y, a, l, w, n) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (n > 0) { twig(x2, y2, a - 0.42 - r() * 0.2, l * 0.74, w * 0.66, n - 1); twig(x2, y2, a + 0.42 + r() * 0.2, l * 0.74, w * 0.66, n - 1); } };
      g.strokeStyle = L.side; g.lineCap = 'round'; for (const s of [-0.25, 0.25]) { g.fillStyle = L.side; g.beginPath(); g.moveTo(X(s) - 36, top + 170); g.quadraticCurveTo(X(s) - 22, top + 250, X(s) - 48, H - 96); g.lineTo(X(s) + 48, H - 96); g.quadraticCurveTo(X(s) + 22, top + 250, X(s) + 36, top + 170); g.fill(); for (const a of [-2.25, -1.57, -0.9]) twig(X(s) + (a + 1.57) * 26, top + 176, a, 50, 13, 3); for (const a of [2.55, 1.57, 0.6]) twig(X(s) + (1.57 - a) * 30, H - 100, a, 28, 10, 2); g.fillStyle = L.trim; for (let i = 0; i < 30; i++) { const a = r() * 7; g.beginPath(); g.ellipse(X(s) + (r() - 0.5) * 250, top + 40 + r() * 110, 9, 5, a, 0, 7); g.fill(); } } g.lineCap = 'butt';
    },
    strings() { // a curtain in folds; on each side a wooden doll that hangs from its cross
      for (let x = 0; x < W; x += 32) { const f = g.createLinearGradient(x, 0, x + 32, 0); f.addColorStop(0, 'rgba(0,0,0,.42)'); f.addColorStop(0.5, 'rgba(255,255,255,.10)'); f.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = f; g.fillRect(x, top, 32, H - top); }
      g.strokeStyle = L.trim; g.lineWidth = 3; for (let x = 4; x < W; x += 8) { g.beginPath(); g.moveTo(x, H - 17); g.lineTo(x, H - 44); g.stroke(); } g.lineCap = 'round';
      for (const s of [-0.25, 0.25]) { const x = X(s), y = top + 44, J = { h: [0, 118], b: [0, 206], l: [-62, 152], r: [58, 186], p: [-40, 300], q: [44, 286] }; g.strokeStyle = L.trim; g.lineWidth = 2.5; for (const [k, o] of [['l', -56], ['h', 0], ['r', 56], ['p', -30], ['q', 34]]) { g.beginPath(); g.moveTo(x + o, y); g.lineTo(x + J[k][0], y + J[k][1] - 20); g.stroke(); } g.lineWidth = 11; g.beginPath(); g.moveTo(x - 66, y); g.lineTo(x + 66, y); g.moveTo(x, y - 24); g.lineTo(x, y + 16); g.stroke();
        g.strokeStyle = g.fillStyle = L.side; g.lineWidth = 13; for (const [a, b] of [['l', [-22, 168]], ['r', [22, 168]], ['p', [-12, 216]], ['q', [12, 216]]]) { g.beginPath(); g.moveTo(x + b[0], y + b[1] - 20); g.lineTo(x + J[a][0], y + J[a][1] - 20); g.stroke(); } g.beginPath(); g.ellipse(x, y + 96, 19, 24, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 27, y + 134); g.lineTo(x + 27, y + 134); g.lineTo(x + 16, y + 206); g.lineTo(x - 16, y + 206); g.fill(); for (const k of 'lrpq') { g.beginPath(); g.arc(x + J[k][0], y + J[k][1] - 20, 11, 0, 7); g.fill(); } } g.lineCap = 'butt';
    },
    tunnel() { // layers of earth, a gallery dug through them with a lamp at the end, and a band that shines in the dark
      for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? L.alt : 'rgba(0,0,0,.28)'; g.globalAlpha = k % 2 ? 0.55 : 1; g.beginPath(); const y0 = top + 30 + k * 54; for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 + Math.sin((x / W) * Math.PI * (4 + (k % 3) * 2) + k * 1.7) * 13); for (let x = W; x >= 0; x -= 16) g.lineTo(x, y0 + 22 + Math.sin((x / W) * Math.PI * (4 + (k % 2) * 4) + k) * 10); g.fill(); } g.globalAlpha = 1;
      for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? 'rgba(0,0,0,.35)' : L.alt; g.beginPath(); g.ellipse(r() * W, top + r() * (H - top), 4 + r() * 9, 3 + r() * 6, r() * 3, 0, 7); g.fill(); }
      g.lineJoin = g.lineCap = 'round'; for (const s of [-0.25, 0.25]) { const P = [[0, top - 20], [0, top + 70], [-52, top + 130], [40, top + 214], [-6, top + 292]]; for (const [w, c] of [[74, L.side], [60, '#0d0a08']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [a, b] of P) g.lineTo(X(s) + a, b); g.stroke(); } const f = g.createRadialGradient(X(s) - 6, top + 292, 3, X(s) - 6, top + 292, 30); f.addColorStop(0, '#ffffff'); f.addColorStop(0.35, L.side); f.addColorStop(1, 'rgba(13,10,8,0)'); g.fillStyle = f; g.beginPath(); g.arc(X(s) - 6, top + 292, 30, 0, 7); g.fill(); } g.lineJoin = 'miter'; g.lineCap = 'butt';
      g.fillStyle = L.side; g.fillRect(0, H - 66, W, 40); g.fillStyle = L.trim; g.fillRect(0, H - 57, W, 22);
    },
    anchors() { // an anchor on each side, at the end of its chain, and a rope around the hem
      g.lineCap = 'round'; for (const s of [-0.25, 0.25]) { const x = X(s), y = top + 176; g.strokeStyle = L.trim; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); if (i % 2) { g.moveTo(x, top + 16 + i * 27 - 12); g.lineTo(x, top + 16 + i * 27 + 12); } else g.ellipse(x, top + 16 + i * 27, 9, 16, 0, 0, 7); g.stroke(); }
        g.strokeStyle = g.fillStyle = L.side; g.lineWidth = 9; g.beginPath(); g.arc(x, y - 6, 15, 0, 7); g.stroke(); g.lineWidth = 16; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x, y + 150); g.moveTo(x - 42, y + 36); g.lineTo(x + 42, y + 36); g.stroke(); g.lineWidth = 17; g.beginPath(); g.arc(x, y + 76, 76, 0.28, Math.PI - 0.28); g.stroke(); for (const f of [-1, 1]) { g.beginPath(); g.moveTo(x + f * 88, y + 62); g.lineTo(x + f * 48, y + 96); g.lineTo(x + f * 86, y + 118); g.fill(); } }
      g.fillStyle = L.trim; g.fillRect(0, H - 60, W, 30); g.strokeStyle = 'rgba(0,0,0,.38)'; g.lineWidth = 4; for (let x = -20; x < W + 20; x += 20) { g.beginPath(); g.moveTo(x, H - 31); g.quadraticCurveTo(x + 16, H - 40, x + 18, H - 60); g.stroke(); } g.lineCap = 'butt';
    },
    spray() { // a wall of bricks, and the colours that will cover it: clouds, drips, a line that never stops
      g.strokeStyle = 'rgba(36,37,44,.16)'; g.lineWidth = 2; for (let y = top + 14, j = 0; y < H; y += 26, j++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); for (let x = (j % 2) * 32; x < W; x += 64) { g.moveTo(x, y); g.lineTo(x, y + 26); } g.stroke(); }
      const C = [L.side, L.trim, L.alt || L.trim]; for (let i = 0; i < 15; i++) { const x = (i * 193 + 90) % W, y = top + 90 + ((i * 127) % 250), R = 34 + (i * 29) % 40; g.fillStyle = C[i % 3]; for (let k = 0; k < 90; k++) { const a = r() * 7, q = R * (0.6 + r() ** 2 * 1.3); g.globalAlpha = 0.75; g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, 1 + r() * 3.4, 0, 7); g.fill(); } g.globalAlpha = 0.95; g.beginPath(); g.arc(x, y, R * 0.8, 0, 7); g.fill(); for (let k = -1; k < 2; k++) { const l = 26 + r() * 74; g.fillRect(x + k * R * 0.42 - 3, y, 6, R * 0.5 + l); g.beginPath(); g.arc(x + k * R * 0.42, y + R * 0.5 + l, 5, 0, 7); g.fill(); } } g.globalAlpha = 1;
      g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, c] of [[24, '#24252c'], [13, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = -20; x <= W + 20; x += 6) g.lineTo(x + Math.sin((x / W) * Math.PI * 16) * 34, H - 108 - Math.sin((x / W) * Math.PI * 12) * 44); g.stroke(); } g.lineCap = 'butt'; g.lineJoin = 'miter';
    },
    plough() { // the blade that comes forward down each side, the snow it throws up, the road it leaves behind
      g.fillStyle = L.trim; g.fillRect(0, H - 92, W, 92); g.fillStyle = L.side; for (let x = 20; x < W; x += 82) g.fillRect(x, H - 50, 46, 8); g.fillStyle = L.main; g.beginPath(); g.moveTo(0, H - 130); for (let x = 0; x <= W; x += 8) g.lineTo(x, H - 82 - Math.abs(Math.sin((x / W) * Math.PI * 14)) * 17 - ((x * 7) % 5)); g.lineTo(W, H - 130); g.fill();
      for (const s of [-0.25, 0.25]) { g.save(); g.beginPath(); g.rect(X(s) - 60, top, 120, H - top - 92); g.clip(); g.fillStyle = L.side; g.fillRect(X(s) - 60, top, 120, H); g.fillStyle = L.trim; for (let y = top - 20; y < H; y += 76) { g.beginPath(); g.moveTo(X(s) - 60, y); g.lineTo(X(s), y + 46); g.lineTo(X(s) + 60, y); g.lineTo(X(s) + 60, y + 36); g.lineTo(X(s), y + 82); g.lineTo(X(s) - 60, y + 36); g.fill(); } g.restore(); }
      g.fillStyle = '#9fb6c6'; for (let i = 0; i < 150; i++) { const x = r() * W; if (Math.abs((x / W) % 0.5 - 0.25) < 0.07) continue; g.globalAlpha = 0.4 + r() * 0.5; g.beginPath(); g.arc(x, top + 10 + r() * (H - top - 130), 2 + r() * 5, 0, 7); g.fill(); } g.globalAlpha = 1;
    },
    chess() { // the board around the hem; a knight on one side and on the other, as when a game begins
      for (let y = 0; y < 3; y++) for (let x = 0; x < 24; x++) { g.fillStyle = (x + y) % 2 ? L.side : L.trim; g.fillRect((x * W) / 24, H - 17 - (y + 1) * 38, W / 24 + 1, 38); } g.fillStyle = '#c39a55'; g.fillRect(0, H - 139, W, 7);
      const K = [[-44, 226], [-44, 206], [-32, 196], [-26, 150], [-6, 118], [-34, 122], [-48, 134], [-62, 124], [-58, 104], [-30, 66], [-26, 40], [-8, 54], [22, 58], [44, 92], [50, 138], [40, 196], [50, 206], [50, 226]];
      for (const s of [-0.25, 0.25]) { g.fillStyle = L.side; g.strokeStyle = L.trim; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); for (const [a, b] of K) g.lineTo(X(s) + a, top + b); g.closePath(); g.stroke(); g.fill(); g.fillStyle = L.trim; g.beginPath(); g.arc(X(s) - 24, top + 84, 6, 0, 7); g.fill(); g.lineWidth = 5; g.beginPath(); g.moveTo(X(s) + 24, top + 70); g.quadraticCurveTo(X(s) + 34, top + 120, X(s) + 20, top + 176); g.moveTo(X(s) - 32, top + 196); g.lineTo(X(s) + 40, top + 196); g.stroke(); g.lineJoin = 'miter'; }
    },
    carpet() { // a medallion of steps inside steps on each side, and the borders with their small flowers
      const step = (x, y, w, h, n, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; g.fillRect(x - w * t, y - h * (1 - i / n), w * 2 * t, h * 2 * (1 - i / n)); } };
      for (const s of [-0.25, 0.25]) { const y = top + 148; step(X(s), y, 118, 146, 10, L.side); step(X(s), y, 92, 116, 9, L.trim); step(X(s), y, 80, 102, 9, L.main); step(X(s), y, 56, 74, 7, L.alt || L.side); step(X(s), y, 34, 48, 5, L.trim); step(X(s), y, 20, 30, 4, L.side); }
      for (const u of [-0.10, 0.10, -0.40, 0.40]) { step(X(u), top + 236, 26, 36, 5, L.side); step(X(u), top + 236, 15, 21, 4, L.trim); }
      g.fillStyle = L.side; g.fillRect(0, H - 116, W, 99); g.fillStyle = L.trim; for (const y of [H - 116, H - 92, H - 34]) g.fillRect(0, y, W, 6); for (let x = 16; x < W; x += 32) { step(x, H - 60, 14, 18, 4, (x / 32) % 2 > 1 ? L.main : L.alt || L.main); g.fillStyle = L.trim; g.fillRect(x - 3, H - 63, 6, 6); g.fillRect(x + 13, H - 104, 6, 6); }
      g.strokeStyle = L.trim; g.lineWidth = 2; for (let x = 3; x < W; x += 6) { g.beginPath(); g.moveTo(x, H - 28); g.lineTo(x, H - 17); g.stroke(); }
    },
    arrows() { // a target on each side, three arrows in it, and a row of fletchings around the hem
      for (const s of [-0.25, 0.25]) { const x = X(s), y = top + 208; for (const [R, c] of [[92, L.side], [72, L.main], [52, L.side], [32, L.alt || L.trim], [13, L.trim]]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
        for (const [a, b, d] of [[-7, -5, -0.20], [8, 3, 0.05], [0, 14, 0.26]]) { g.save(); g.translate(x + a, y + b); g.rotate(d); g.fillStyle = '#4a321c'; g.fillRect(-3, -200, 6, 200); g.fillStyle = L.trim; for (const f of [-1, 1]) { g.beginPath(); g.moveTo(0, -140); g.lineTo(f * 17, -156); g.lineTo(f * 17, -198); g.lineTo(0, -184); g.fill(); } g.restore(); } }
      for (let x = 16, i = 0; x < W; x += 32, i++) { g.fillStyle = [L.side, L.trim, L.alt || L.side][i % 3]; for (const f of [-1, 1]) { g.beginPath(); g.moveTo(x, H - 26); g.lineTo(x + f * 13, H - 40); g.lineTo(x + f * 13, H - 74); g.lineTo(x, H - 60); g.fill(); } } g.fillStyle = L.side; g.fillRect(0, H - 86, W, 5);
    },
    tape() { // chalk stripes, a tape measure down each side, and the basting that is still to be taken out
      g.fillStyle = 'rgba(246,242,232,.30)'; for (let x = 10; x < W; x += 24) g.fillRect(x, top, 2, H - top);
      g.font = "26px 'Anton', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const s of [-0.25, 0.25]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X(s) - 34, top, 76, H - top); g.fillStyle = L.side; g.fillRect(X(s) - 38, top, 76, H - top); g.fillStyle = '#17181c'; for (let i = 0, y = top + 8; y < H - 18; i++, y += 10.5) { const l = i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11; g.fillRect(X(s) - 38, y, l, 2.5); g.fillRect(X(s) + 38 - l, y, l, 2.5); if (i % 5 === 0 && i) g.fillText(String(i / 5 + 40), X(s), y + 1); } }
      g.strokeStyle = L.trim; g.lineWidth = 5; g.setLineDash([20, 13]); for (const y of [H - 40, top + 30]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.setLineDash([]); g.strokeStyle = L.trim; g.lineWidth = 4; for (const x of [X(-0.12), X(0.12), X(-0.4), X(0.4)]) { g.beginPath(); g.moveTo(x - 17, top + 196); g.lineTo(x + 17, top + 230); g.moveTo(x + 17, top + 196); g.lineTo(x - 17, top + 230); g.stroke(); }
    },
    tiles() { // a row of tiles that falls around the hem, one against the other; the double six on each side
      const P = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
      const tile = (x, y, a, w, p, q) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = L.side; g.beginPath(); g.roundRect(-w / 2, -w, w, w * 2, w * 0.14); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; g.stroke(); g.fillStyle = L.trim; g.fillRect(-w * 0.36, -2, w * 0.72, 4); g.fillStyle = L.main; for (const [n, o] of [[p, -w / 2], [q, w / 2]]) for (const [i, j] of P[n]) { g.beginPath(); g.arc(i * w * 0.27, o + j * w * 0.27, w * 0.085, 0, 7); g.fill(); } g.restore(); };
      for (let i = 0; i < 28; i++) { const x = (i + 0.5) * (W / 28), k = (i % 14) / 13; if (Math.abs((x / W) % 0.5 - 0.25) < 0.075) continue; tile(x, H - 70 + k * 12, k * 1.05, 35, (i * 5) % 7, (i * 3 + 2) % 7); }
      for (const s of [-0.25, 0.25]) tile(X(s), top + 176, 0, 128, 6, 6);
    },
    bells() { // a great bell on each side, the sound that goes out of it, and a peal of small ones around the hem
      const bell = (x, y, k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - 15 * k, y - 60 * k); g.quadraticCurveTo(x, y - 76 * k, x + 15 * k, y - 60 * k); g.bezierCurveTo(x + 38 * k, y - 44 * k, x + 32 * k, y + 14 * k, x + 58 * k, y + 44 * k); g.lineTo(x - 58 * k, y + 44 * k); g.bezierCurveTo(x - 32 * k, y + 14 * k, x - 38 * k, y - 44 * k, x - 15 * k, y - 60 * k); g.fill(); g.beginPath(); g.arc(x, y + 50 * k, 12 * k, 0, 7); g.fill(); };
      for (const s of [-0.25, 0.25]) { const x = X(s), y = top + 176; g.strokeStyle = L.trim; g.lineCap = 'round'; for (let k = 0; k < 3; k++) for (const f of [0, Math.PI]) { g.lineWidth = 7 - k * 1.6; g.globalAlpha = 0.85 - k * 0.22; g.beginPath(); g.arc(x, y + 30, 104 + k * 24, f - 0.5, f + 0.38); g.stroke(); } g.globalAlpha = 1; g.lineCap = 'butt'; g.fillStyle = L.trim; g.fillRect(x - 5, top, 10, 78); g.fillRect(x - 40, top + 62, 80, 13); bell(x, y + 6, 1.38, L.trim); bell(x, y + 4, 1.26, L.side); g.fillStyle = L.trim; g.fillRect(x - 45, y - 12, 90, 5); g.fillRect(x - 58, y + 38, 116, 6); g.fillStyle = 'rgba(255,240,205,.42)'; g.beginPath(); g.ellipse(x - 19, y - 24, 7, 38, 0.14, 0, 7); g.fill(); }
      g.fillStyle = L.trim; g.fillRect(0, H - 98, W, 5); for (let x = 32, i = 0; x < W; x += 64, i++) bell(x, H - 54, 0.44, i % 2 ? L.trim : L.side);
    },
    whale() { // a tail that goes down, the sea closing over it, ice above, and the line of the harpoon
      for (let i = 0; i < 40; i++) { const x = r() * W, y = top + 12 + r() * 120, k = 5 + r() * 15; if (Math.abs((x / W) % 0.5 - 0.25) < 0.11) continue; g.fillStyle = L.trim; g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); g.moveTo(x - k, y); g.lineTo(x - k * 0.3, y - k * 0.7); g.lineTo(x + k * 0.8, y - k * 0.4); g.lineTo(x + k, y + k * 0.4); g.lineTo(x - k * 0.2, y + k * 0.6); g.fill(); } g.globalAlpha = 1;
      for (const s of [-0.25, 0.25]) { const x = X(s), y = top + 96; g.fillStyle = L.trim; g.beginPath(); g.moveTo(x, y + 34); for (const f of [-1, 1]) { g.moveTo(x, y + 32); g.bezierCurveTo(x + f * 28, y - 8, x + f * 78, y - 34, x + f * 122, y - 24); g.bezierCurveTo(x + f * 108, y + 30, x + f * 58, y + 66, x + f * 17, y + 72); g.bezierCurveTo(x + f * 20, y + 130, x + f * 32, y + 170, x + f * 46, y + 214); g.lineTo(x, y + 214); } g.fill(); }
      g.strokeStyle = L.alt || L.side; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= W; x += 6) g.lineTo(x, top + 228 - Math.abs(Math.sin((x / W) * Math.PI * 2 + Math.PI / 2)) * 60 + Math.sin((x / W) * Math.PI * 24) * 5); g.stroke();
      for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? L.trim : L.side; g.globalAlpha = k % 2 ? 0.85 : 1; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H - 126 + k * 27 - Math.sin((x / W) * Math.PI * (10 + k * 4) + k * 2) * 12); g.lineTo(W, H); g.fill(); } g.globalAlpha = 1;
    },
    kites() { // kites of every size in the wind, each with its tail; two of them have just been cut
      const C = [[L.side, L.trim], [L.alt || L.side, L.side], [L.trim, L.alt || L.side]], kite = (x, y, k, a, n) => { const [c, d] = C[n % 3]; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, k); for (let t = 0; t < 1; t += 0.05) g.lineTo(Math.sin(t * 9) * k * 0.28 * (0.3 + t), k + t * k * 2.1); g.stroke(); g.fillStyle = d; for (let i = 1; i < 4; i++) { const t = i / 3.4, u = Math.sin(t * 9) * k * 0.28 * (0.3 + t), v = k + t * k * 2.1; g.beginPath(); g.moveTo(u, v); g.lineTo(u - k * 0.17, v - k * 0.1); g.lineTo(u - k * 0.17, v + k * 0.1); g.moveTo(u, v); g.lineTo(u + k * 0.17, v - k * 0.1); g.lineTo(u + k * 0.17, v + k * 0.1); g.fill(); }
        for (const [f, q, col] of [[-1, -1, c], [1, -1, d], [1, 1, c], [-1, 1, d]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(f * k * 0.8, 0); g.lineTo(0, q * k); g.fill(); } g.restore(); };
      for (const [u, v, k, a, n] of [[-0.25, 0.30, 84, 0.18, 0], [0.25, 0.27, 84, -0.2, 1], [-0.10, 0.52, 34, -0.5, 2], [0.09, 0.40, 40, 0.5, 0], [0.40, 0.58, 38, 0.35, 2], [-0.40, 0.42, 42, -0.35, 1], [0, 0.72, 26, 0.2, 1], [0.485, 0.34, 30, -0.3, 0], [-0.16, 0.8, 22, 0.6, 1], [0.35, 0.2, 24, 0.7, 0], [-0.485, 0.75, 26, 0.4, 2]]) kite(X(u), Y(v), k, a, n);
      for (let x = 0, i = 0; x < W; x += 32, i++) { g.fillStyle = C[i % 3][0]; g.beginPath(); g.moveTo(x, H - 17); g.lineTo(x + 16, H - 46); g.lineTo(x + 32, H - 17); g.fill(); }
    },
    frames() { // an old photograph on each side, in its frame: a man and his shoulders; the grain, and the corners that hold it to the page
      for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? 'rgba(60,54,47,.10)' : 'rgba(255,255,255,.16)'; g.fillRect(r() * W, top + r() * (H - top), 1 + r() * 2.5, 1 + r() * 2.5); }
      for (const s of [-0.25, 0.25]) { const x = X(s), y = top + 182, w = 92, h = 134; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - w + 7, y - h + 8, w * 2, h * 2); for (const [d, c] of [[0, L.side], [9, L.trim], [15, L.side], [22, L.main]]) { g.fillStyle = c; g.fillRect(x - w + d, y - h + d, (w - d) * 2, (h - d) * 2); }
        const f = g.createRadialGradient(x, y - 20, 12, x, y, 124); f.addColorStop(0, L.main); f.addColorStop(0.6, L.alt || L.trim); f.addColorStop(1, L.trim); g.fillStyle = f; g.fillRect(x - w + 30, y - h + 30, (w - 30) * 2, (h - 30) * 2); g.save(); g.beginPath(); g.rect(x - w + 30, y - h + 30, (w - 30) * 2, (h - 30) * 2); g.clip(); g.fillStyle = L.side; g.beginPath(); g.ellipse(x, y - 40, 25, 33, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 13, y - 26); g.lineTo(x - 14, y + 6); g.bezierCurveTo(x - 34, y + 22, x - 62, y + 20, x - 70, y + 110); g.lineTo(x + 70, y + 110); g.bezierCurveTo(x + 62, y + 20, x + 34, y + 22, x + 14, y + 6); g.lineTo(x + 13, y - 26); g.fill(); g.restore(); }
      g.fillStyle = L.side; g.fillRect(0, H - 52, W, 4); g.fillRect(0, H - 42, W, 11); for (const u of [-0.06, 0.06, -0.44, 0.44]) { const x = X(u), f = u === -0.06 || u === 0.44 ? 1 : -1; g.beginPath(); g.moveTo(x, H - 66); g.lineTo(x, H - 122); g.lineTo(x + f * 56, H - 66); g.fill(); }
    },
  };
  (art[L.art] || art.stripe)();
  g.fillStyle = L.hem || L.trim; g.fillRect(0, H - 17, W, 17);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, H - 19, W, 2);
  // Elastic waistband: ribs, edge lines, name at the front and at the back.
  g.fillStyle = L.band; g.fillRect(0, 0, W, top);
  g.fillStyle = 'rgba(0,0,0,.10)'; for (let y = 3; y < top; y += 5) g.fillRect(0, y, W, 2);
  g.fillStyle = L.bandLine || L.trim; g.fillRect(0, 5, W, 5); g.fillRect(0, top - 11, W, 5);
  g.fillStyle = L.text || L.trim; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `64px ${L.font || "'Anton', 'Arial Narrow', sans-serif"}`;
  const put = (t, x) => { const w = g.measureText(t).width, k = Math.min(1, 250 / w); g.save(); g.translate(x, top * 0.5 + 2); g.scale(k, Math.min(1, k * 1.25)); g.fillText(t, 0, 0); g.restore(); };
  put(L.name, X(0)); put(L.back || L.name, 0); put(L.back || L.name, W);
  return c;
}

/** The trunks of whoever is dressed are the trousers of the tracksuit: one dull colour, a plain belt. */
export const trousers = (clothes) => ({ art: 'plain', main: clothes.bottom, side: clothes.bottom, trim: clothes.bottom, band: clothes.bottom, bandLine: clothes.bottom, text: clothes.bottom, name: '', rough: 0.88, matt: true });
/** White cloth would lose its folds in the light, so no dye is lighter than 0.8. It is done to the colours and not to the finished cloth, or a light waistband and its ribs, a tenth darker, would end up the same. */
export const dyed = (look) => Object.fromEntries(Object.entries(look).map(([k, v]) => { if (typeof v !== 'string' || !/^#([0-9a-f]{3}){1,2}$/i.test(v)) return [k, v]; const c = new THREE.Color(v), m = Math.max(c.r, c.g, c.b); return [k, m > 0.8 ? '#' + c.multiplyScalar(0.8 / m).getHexString() : v]; }));
export function shortsMaterial(kit) {
  const look = dyed(kit), t = new THREE.CanvasTexture(trunksCanvas(look));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.flipY = false;
  const u = { uCloth: { value: t }, uInner: { value: new THREE.Color(look.main) }, uGrain: { value: grain() }, uSway: { value: new THREE.Vector4() }, uSatin: { value: look.matt ? 0.15 : 1.4 } };
  const m = new THREE.MeshStandardMaterial({ roughness: look.rough ?? 0.40, side: THREE.DoubleSide });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 inner; varying vec2 vIn; varying vec2 vPat; uniform vec4 uSway;')
      // Satin is light: below the waist it swings after the hips (xyz, metres in the world) and ripples while it does (w).
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        { float hem = clamp(uv.y, 0.0, 1.0); hem *= hem * (1.6 - 0.6 * hem); transformed += uSway.xyz * hem + normalize(vec3(skinMatrix * vec4(normal, 0.0))) * uSway.w * hem * sin(uv.x * 44.0 + uv.y * 5.0 + dot(uSway.xyz, vec3(60.0))); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvIn = inner; vPat = vec2(uv.x + 0.5, uv.y < 0.0 ? (1.0 + uv.y) * ${BAND} : ${BAND} + uv.y * ${(1 - BAND).toFixed(2)});`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uCloth; uniform vec3 uInner; uniform float uSatin; varying vec2 vIn; varying vec2 vPat;')
      .replace('#include <map_fragment>', `
        float seam = smoothstep(0.0, 0.25, vIn.x), isBand = clamp((${BAND} - vPat.y) / max(fwidth(vPat.y), 1e-6) + 0.5, 0.0, 1.0), ins = gl_FrontFacing ? clamp(vIn.x / 0.7 - 0.43, 0.0, 1.0) * 0.8 : 1.0; // ins: the side of the cloth that nobody irons
        vec3 cl = mix(texture2D(uCloth, vPat).rgb, uInner, seam * (1.0 - smoothstep(${HEM - 0.004}, ${HEM + 0.004}, vPat.y))); // the hem goes all the way round the leg
        cl *= 0.80 / max(0.80, max(cl.r, max(cl.g, cl.b))); // what is painted white whatever the kit
        if (!gl_FrontFacing) cl *= 0.42;
        diffuseColor.rgb = cl * mix(0.32, 1.0, vIn.y);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.78, isBand) + (1.0 - vIn.y) * 0.25;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        float air = vIn.y * (1.0 - 0.65 * ins); reflectedLight.directDiffuse *= 1.0 - 0.75 * ins; reflectedLight.directSpecular *= 1.0 - ins; // what is inside gets little light and no gloss
        reflectedLight.indirectDiffuse *= air; reflectedLight.indirectSpecular *= vIn.y * air * (1.0 - ins);
        // Satin: a soft edge glow in the colour of the cloth.
        totalEmissiveRadiance += cl * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.5) * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * uSatin * (1.0 - isBand) * (1.0 - ins);`);
    bounced(s, 'vIn.y * (1.0 - 0.8 * ins)');
  };
  return m;
}
