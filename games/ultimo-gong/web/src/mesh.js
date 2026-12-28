// Decodes the generated boxers and refines them with one Catmull-Clark step.
// All boxers share one topology, so everything except positions is built once.
import * as THREE from 'three';
import { SHARED, PEOPLE } from '../assets/boxers.js';
import { heightAt } from './relief.js';

export function bytes(b64) {
  const s = atob(b64), n = s.length, a = new Uint8Array(n);
  for (let i = 0; i < n; i++) a[i] = s.charCodeAt(i);
  return a;
}
export const u16 = (b) => new Uint16Array(bytes(b).buffer);
export const i16 = (b) => new Int16Array(bytes(b).buffer);

// ---- topology ----------------------------------------------------------------
export function edgesOf(quads, n) {
  const map = new Map(), nq = quads.length / 4;
  const qe = new Uint32Array(quads.length), ends = [], faces = [];
  for (let q = 0; q < nq; q++) {
    for (let c = 0; c < 4; c++) {
      const a = quads[q * 4 + c], b = quads[q * 4 + ((c + 1) & 3)];
      const key = a < b ? a * n + b : b * n + a;
      let e = map.get(key);
      if (e === undefined) {
        e = ends.length / 2;
        map.set(key, e);
        ends.push(a, b);
        faces.push(-1, -1);
      }
      faces[e * 2 + (faces[e * 2] < 0 ? 0 : 1)] = q;
      qe[q * 4 + c] = e;
    }
  }
  return { qe, ends: Uint32Array.from(ends), faces: Int32Array.from(faces), ne: ends.length / 2 };
}

// New corner list after one split. Order of new points: old vertices, edges, faces.
export function splitQuads(quads, n, E) {
  const nq = quads.length / 4, out = new Uint32Array(quads.length * 4);
  let o = 0;
  for (let q = 0; q < nq; q++) {
    const f = n + E.ne + q;
    for (let c = 0; c < 4; c++) {
      const prev = E.qe[q * 4 + ((c + 3) & 3)], next = E.qe[q * 4 + c];
      out[o++] = quads[q * 4 + c];
      out[o++] = n + next;
      out[o++] = f;
      out[o++] = n + prev;
    }
  }
  return out;
}

function linear(src, dim, n, quads, E) {
  const nq = quads.length / 4, out = new Float32Array((n + E.ne + nq) * dim);
  out.set(src.subarray(0, n * dim));
  for (let e = 0; e < E.ne; e++) {
    const a = E.ends[e * 2] * dim, b = E.ends[e * 2 + 1] * dim, o = (n + e) * dim;
    for (let k = 0; k < dim; k++) out[o + k] = (src[a + k] + src[b + k]) * 0.5;
  }
  for (let q = 0; q < nq; q++) {
    const o = (n + E.ne + q) * dim;
    for (let k = 0; k < dim; k++) {
      let s = 0;
      for (let c = 0; c < 4; c++) s += src[quads[q * 4 + c] * dim + k];
      out[o + k] = s * 0.25;
    }
  }
  return out;
}

export function catmull(src, n, quads, E) {
  const nq = quads.length / 4, out = new Float32Array((n + E.ne + nq) * 3);
  const F = (n + E.ne) * 3, Eo = n * 3;
  for (let q = 0; q < nq; q++)
    for (let k = 0; k < 3; k++) {
      let s = 0;
      for (let c = 0; c < 4; c++) s += src[quads[q * 4 + c] * 3 + k];
      out[F + q * 3 + k] = s * 0.25;
    }
  const val = new Uint16Array(n), fsum = new Float32Array(n * 3), rsum = new Float32Array(n * 3);
  const bcount = new Uint8Array(n), bsum = new Float32Array(n * 3), fval = new Uint16Array(n);
  for (let q = 0; q < nq; q++)
    for (let c = 0; c < 4; c++) {
      const v = quads[q * 4 + c];
      fval[v]++;
      for (let k = 0; k < 3; k++) fsum[v * 3 + k] += out[F + q * 3 + k];
    }
  for (let e = 0; e < E.ne; e++) {
    const a = E.ends[e * 2], b = E.ends[e * 2 + 1], f0 = E.faces[e * 2], f1 = E.faces[e * 2 + 1];
    val[a]++;
    val[b]++;
    if (f1 < 0) { bcount[a]++; bcount[b]++; }
    for (let k = 0; k < 3; k++) {
      const m = (src[a * 3 + k] + src[b * 3 + k]) * 0.5;
      out[Eo + e * 3 + k] = f1 < 0 ? m : (m + (out[F + f0 * 3 + k] + out[F + f1 * 3 + k]) * 0.5) * 0.5;
      rsum[a * 3 + k] += m;
      rsum[b * 3 + k] += m;
      if (f1 < 0) { bsum[a * 3 + k] += m; bsum[b * 3 + k] += m; }
    }
  }
  for (let v = 0; v < n; v++)
    for (let k = 0; k < 3; k++) {
      const i = v * 3 + k, nn = val[v];
      if (bcount[v] >= 2) out[i] = src[i] * 0.5 + (bsum[i] / bcount[v]) * 0.5;
      else if (nn < 3 || !fval[v]) out[i] = src[i];
      else out[i] = (fsum[i] / fval[v] + (2 * rsum[i]) / nn + (nn - 3) * src[i]) / nn;
    }
  return out;
}

export function quadNormals(p, quads) {
  const n = new Float32Array(p.length);
  for (let q = 0; q < quads.length; q += 4) {
    const a = quads[q] * 3, b = quads[q + 1] * 3, c = quads[q + 2] * 3, d = quads[q + 3] * 3;
    const ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2];
    const vx = p[d] - p[b], vy = p[d + 1] - p[b + 1], vz = p[d + 2] - p[b + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c, d]) { n[i] += x; n[i + 1] += y; n[i + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
  }
  return n;
}

// ---- shared data, built once per detail level ------------------------------------
const cache = {};
function shared(level) {
  if (cache[level]) return cache[level];
  const np = SHARED.np, nt = SHARED.nt, nb = SHARED.bones.length;
  let quads = Uint32Array.from(u16(SHARED.quads)), uvq = Uint32Array.from(u16(SHARED.uvq));
  const uvRaw = u16(SHARED.uv);
  let uv = new Float32Array(uvRaw.length);
  for (let i = 0; i < uv.length; i++) uv[i] = uvRaw[i] / 65535;
  const si = bytes(SHARED.si), sw = bytes(SHARED.sw), aoRaw = bytes(SHARED.ao);
  let ao = Float32Array.from(aoRaw, (x) => x / 255);
  let W = new Float32Array(np * nb);
  for (let v = 0; v < np; v++) for (let k = 0; k < 4; k++) W[v * nb + si[v * 4 + k]] += sw[v * 4 + k] / 255;
  // The head has a texture of its own; its coordinates come first in the list.
  let part = Float32Array.from({ length: nt }, (_, i) => (i < SHARED.nh ? 1 : 0));
  const S = { level, np, quads0: quads };
  let count = np;
  if (level > 0) {
    const E = edgesOf(quads, np), Et = edgesOf(uvq, nt);
    S.E = E;
    uv = linear(uv, 2, nt, uvq, Et);
    part = linear(part, 1, nt, uvq, Et);
    ao = linear(ao, 1, np, quads, E);
    W = linear(W, nb, np, quads, E);
    count = np + E.ne + quads.length / 4;
    quads = splitQuads(quads, np, E);
    uvq = splitQuads(uvq, nt, Et);
  }
  // Weld (position, uv) pairs into render vertices.
  const pair = new Map(), rp = [], rt = [], idx = new Uint32Array((quads.length / 4) * 6);
  const corner = (c) => {
    const key = quads[c] * 65536 * 2 + uvq[c];
    let r = pair.get(key);
    if (r === undefined) { r = rp.length; pair.set(key, r); rp.push(quads[c]); rt.push(uvq[c]); }
    return r;
  };
  for (let q = 0, o = 0; q < quads.length; q += 4) {
    const a = corner(q), b = corner(q + 1), c = corner(q + 2), d = corner(q + 3);
    idx[o++] = a; idx[o++] = b; idx[o++] = c; idx[o++] = a; idx[o++] = c; idx[o++] = d;
  }
  const n = rp.length, uvA = new Float32Array(n * 2), aoA = new Float32Array(n), paA = new Float32Array(n);
  const siA = new Uint8Array(n * 4), swA = new Float32Array(n * 4);
  for (let r = 0; r < n; r++) {
    const p = rp[r], t = rt[r];
    uvA[r * 2] = uv[t * 2]; uvA[r * 2 + 1] = uv[t * 2 + 1];
    aoA[r] = ao[p];
    paA[r] = part[t];
    const top = [];
    for (let b = 0; b < nb; b++) if (W[p * nb + b] > 0.001) top.push([W[p * nb + b], b]);
    top.sort((x, y) => y[0] - x[0]);
    // Subtract the fifth weight before cutting to four, so neighbours never jump.
    if (top.length > 4) { const cut = top[4][0]; for (const t of top) t[0] = Math.max(0, t[0] - cut); }
    let s = 0;
    for (let k = 0; k < 4 && k < top.length; k++) s += top[k][0];
    for (let k = 0; k < 4 && k < top.length; k++) { siA[r * 4 + k] = top[k][1]; swA[r * 4 + k] = top[k][0] / s; }
  }
  Object.assign(S, { quads, count, rp: Uint32Array.from(rp), n, index: new THREE.BufferAttribute(idx, 1),
    uv: new THREE.BufferAttribute(uvA, 2), ao: new THREE.BufferAttribute(aoA, 1), part: new THREE.BufferAttribute(paA, 1),
    skinIndex: new THREE.BufferAttribute(siA, 4), skinWeight: new THREE.BufferAttribute(swA, 4) });
  S.morphs = Object.keys(SHARED.morphs).map((name) => {
    const m = SHARED.morphs[name], at = u16(m.i), d = i16(m.d), base = new Float32Array(np * 3);
    for (let i = 0; i < at.length; i++) for (let k = 0; k < 3; k++) base[at[i] * 3 + k] = d[i * 3 + k] / 200000;
    const full = level > 0 ? catmull(base, np, S.quads0, S.E) : base;
    const out = new Float32Array(n * 3);
    for (let r = 0; r < n; r++) for (let k = 0; k < 3; k++) out[r * 3 + k] = full[S.rp[r] * 3 + k];
    const at3 = new THREE.BufferAttribute(out, 3);
    at3.name = name;
    return at3;
  });
  return (cache[level] = S);
}

export const MORPHS = Object.keys(SHARED.morphs);
export const BONES = SHARED.bones;

const ramp = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** One round of averaging with the neighbours along the edges of the mesh. */
function spread(v, Q) {
  const o = Float32Array.from(v), k0 = new Float32Array(v.length / 3).fill(1);
  for (let q = 0; q < Q.length; q += 4) for (let c = 0; c < 4; c++) { const a = Q[q + c], b = Q[q + ((c + 1) & 3)]; k0[a] += 0.5; k0[b] += 0.5; for (let k = 0; k < 3; k++) { o[a * 3 + k] += v[b * 3 + k] * 0.5; o[b * 3 + k] += v[a * 3 + k] * 0.5; } }
  for (let i = 0; i < o.length; i++) o[i] /= k0[(i / 3) | 0];
  return o;
}
/** The shading of the back comes from a body smoothed over a few centimetres; the relief map draws the rest. */
function softBack(nor, pos, S, base, J) {
  const np = S.np, Q = S.quads0; let n = quadNormals(base, Q);
  for (let it = 0; it < 6; it++) n = spread(n, Q);
  if (S.level > 0) n = catmull(n, np, Q, S.E);
  const lo = J.pelvis[1], hi = J.neck[1];
  for (let i = 0; i < nor.length; i += 3) {
    const x = Math.abs(pos[i]), y = pos[i + 1]; if (nor[i + 2] > 0.1 || x > 0.15 || y < lo - 0.05 || y > hi + 0.05) continue;
    const w = 0.85 * ramp(-n[i + 2], 0.1, 0.5) * (1 - ramp(x, 0.07, 0.15)) * ramp(y, lo - 0.05, lo + 0.03) * (1 - ramp(y, hi - 0.05, hi + 0.05)); if (w < 0.01) continue;
    let a = nor[i] + (n[i] - nor[i]) * w, b = nor[i + 1] + (n[i + 1] - nor[i + 1]) * w, c = nor[i + 2] + (n[i + 2] - nor[i + 2]) * w; const l = Math.hypot(a, b, c) || 1;
    nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l;
  }
}

/** Skin geometry plus joints for one boxer. level 0 = light, 1 = refined. cut = how far the muscles stand out. */
export function boxerGeometry(id, level = 1, cut = 0) {
  const P = PEOPLE[id];
  if (!P) throw new Error('unknown boxer ' + id);
  const S = shared(level), q = typeof P.v === 'string' ? i16(P.v) : P.v, base = new Float32Array(S.np * 3);
  for (let i = 0; i < base.length; i += 3) {
    base[i] = q[i] / 24000; base[i + 1] = q[i + 1] / 24000 + 1; base[i + 2] = q[i + 2] / 24000;
  }
  const pos = level > 0 ? catmull(base, S.np, S.quads0, S.E) : base;
  const nor = quadNormals(pos, S.quads);
  softBack(nor, pos, S, base, P.j);
  const pA = new Float32Array(S.n * 3), nA = new Float32Array(S.n * 3);
  for (let r = 0; r < S.n; r++) {
    const p = S.rp[r] * 3;
    for (let k = 0; k < 3; k++) { pA[r * 3 + k] = pos[p + k]; nA[r * 3 + k] = nor[p + k]; }
  }
  // Muscles move the surface; the normals stay those of the smooth body, because the
  // relief map in the shader adds the slopes (skin.js).
  if (cut) {
    const move = new Float32Array(S.count), seen = new Uint8Array(S.count), uv = S.uv.array, part = S.part.array;
    for (let r = 0; r < S.n; r++) if (part[r] < 0.5) { const p = S.rp[r]; move[p] += heightAt(uv[r * 2], uv[r * 2 + 1]); seen[p]++; }
    for (let r = 0; r < S.n; r++) { const p = S.rp[r]; if (seen[p]) for (let k = 0; k < 3; k++) pA[r * 3 + k] += nA[r * 3 + k] * (move[p] / seen[p]) * cut; }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(S.index);
  g.setAttribute('position', new THREE.BufferAttribute(pA, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nA, 3));
  g.setAttribute('uv', S.uv);
  g.setAttribute('part', S.part);
  g.setAttribute('ao', S.ao);
  g.setAttribute('skinIndex', S.skinIndex);
  g.setAttribute('skinWeight', S.skinWeight);
  g.morphAttributes.position = S.morphs;
  g.morphTargetsRelative = true;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3);
  const J = {};
  for (const k in P.j) {
    J[k] = new THREE.Vector3(...P.j[k]);
    if (k.endsWith('L')) J[k.slice(0, -1) + 'R'] = new THREE.Vector3(-P.j[k][0], P.j[k][1], P.j[k][2]);
  }
  return { geometry: g, J, eye: P.eye, height: P.h };
}

// ---- a face of one's own ----------------------------------------------------------
// Where a face is pushed, how wide, and which way at +1: [u, distance from the middle of the face (0: one place only), radius in metres, x, y, z]. The middle of the face is at v = 0.4833.
const PUSH = [
  [0.814, 0.038, 0.0155, 0, -0.25, 1], //  brow: heavy, or flat
  [0.852, 0, 0.0160, 0, 0, 1], //           bridge of the nose: high, or sunk
  [0.884, 0.0217, 0.0125, 1, 0, 0.1], //    wings of the nose
  [0.862, 0.0817, 0.0240, 0.85, 0.1, 0.5], // cheekbones
  [0.912, 0.0850, 0.0290, 1, -0.1, 0.1], // corner of the jaw
  [0.940, 0, 0.0230, 0, -0.35, 0.95], //    chin
  [0.850, 0.1458, 0.0230, 1, 0, -0.35], //  ears: they stand out, or lie flat
  [0.872, 0, 0.0170, 1, 0, 0], //           a nose that was broken
];
/** The places of PUSH on this very head. */
export function pushes(g) {
  const uv = g.attributes.uv, p = g.attributes.position, part = g.attributes.part, out = [];
  for (const [u, d, w, x, y, z] of PUSH) for (const s of d ? [1, -1] : [1]) {
    let best = 9, at = 0; for (let i = 0; i < uv.count; i++) { if (part.getX(i) < 0.5) continue; const e = (uv.getX(i) - u) ** 2 + (uv.getY(i) - 0.4833 - d * s) ** 2; if (e < best) { best = e; at = i; } }
    out.push({ at: [p.getX(at), p.getY(at), p.getZ(at)], w, to: [x * s, y, z] });
  }
  return out;
}
/** Pushes the head of `g` by `face`, millimetres in the order of PUSH, four at the most: never so far that he becomes somebody else's body. Points move, normals turn with them. */
export function carve(g, face, at = pushes(g)) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, k = []; let j = 0; for (let i = 0; i < PUSH.length; i++) for (let s = PUSH[i][1] ? 2 : 1; s > 0; s--) k[j++] = Math.min(4, Math.max(-4, face[i] || 0)) / 1000;
  const low = Math.min(...at.map((o) => o.at[1])) - 0.08; g.attributes.normal.needsUpdate = g.attributes.position.needsUpdate = true;
  for (let i = 0; i < p.length; i += 3) {
    if (p[i + 1] < low) continue; let x = 0, y = 0, z = 0, a = n[i], b = n[i + 1], c = n[i + 2], hit = false;
    for (let q = 0; q < at.length; q++) {
      const o = at[q]; if (!k[q]) continue; const dx = p[i] - o.at[0], dy = p[i + 1] - o.at[1], dz = p[i + 2] - o.at[2], e = (dx * dx + dy * dy + dz * dz) / (o.w * o.w); if (e > 6) continue;
      const v = Math.exp(-e) * k[q], t = (2 * v / (o.w * o.w)) * (n[i] * o.to[0] + n[i + 1] * o.to[1] + n[i + 2] * o.to[2]); x += o.to[0] * v; y += o.to[1] * v; z += o.to[2] * v; a += dx * t; b += dy * t; c += dz * t; hit = true;
    }
    if (hit) { const l = Math.hypot(a, b, c) || 1; p[i] += x; p[i + 1] += y; p[i + 2] += z; n[i] = a / l; n[i + 1] = b / l; n[i + 2] = c / l; }
  }
}
