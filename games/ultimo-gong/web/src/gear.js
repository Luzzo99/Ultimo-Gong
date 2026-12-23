// Gloves, boots and shorts: decoding, colours and materials.
import * as THREE from 'three';
import { bytes, i16, u16, quadNormals } from './mesh.js';
import { GLOVE } from '../assets/gloves.js';
import { BOOT } from '../assets/boots.js';
import { SHORTS } from '../assets/shorts.js';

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
  const index = Uint16Array.from(idx);
  if (side < 0) for (let i = 0; i < index.length; i += 3) { const t = index[i]; index[i] = index[i + 1]; index[i + 1] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
  g.setAttribute('panel', new THREE.BufferAttribute(data, 2));
  g.setAttribute('lining', new THREE.BufferAttribute(lining, 1));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return (gloveCache[side] = g);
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

/** Leather with five coloured panels, grain from two projections and baked occlusion. */
/** A glove is worn, not held: the fist follows the hand and the cuff follows the forearm, so the glove bends at the wrist (uBend: the axis and
 *  the angle, in the glove's own space), and the padding inside the cuff closes on the arm (uFit: its radius at the wrist and at the opening).
 *  The panels are still cut from the position the glove was modelled in. */
const WEAR = {
  head: 'uniform vec4 uBend; uniform vec2 uFit; attribute float lining;\nvec3 gTurn(vec3 v, float a) { vec3 k = uBend.xyz; float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }\nfloat gBend() { return smoothstep(0.014, -0.032, position.z) * uBend.w; }',
  normal: 'if (lining > 0.5) objectNormal = normalize(mix(objectNormal, vec3(0.0, 0.0, -1.0), 0.6));\nobjectNormal = gTurn(objectNormal, gBend());',
  place: 'if (lining > 0.5) { float gr = length(transformed.xy), gf = mix(uFit.x, uFit.y, clamp(-transformed.z / 0.105, 0.0, 1.0)); transformed.xy *= min(1.0, gf / max(gr, 1e-4)); }\ntransformed = gTurn(transformed, gBend());',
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
  const m = new THREE.MeshPhysicalMaterial({ roughness: look.rough ?? 0.36, metalness: look.metal ?? 0, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float ao; attribute vec2 panel; varying float vAo; varying vec2 vPanel; varying vec3 vObj; varying vec3 vObjN;\n' + WEAR.head)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + WEAR.normal)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao; vPanel=panel; vObj=position; vObjN=normal;\n' + WEAR.place);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uCol[5]; uniform vec3 uStitch; uniform sampler2D uGrain; uniform float uGlow; uniform vec3 uGlowCol;
        varying float vAo; varying vec2 vPanel; varying vec3 vObj; varying vec3 vObjN; float gHeight;`)
      .replace('#include <color_fragment>', `
        vec3 gp = vObj * 100.0; vec3 pc = uCol[0]; float soft = 1.0;
        if (gp.z > 1.2 && gp.z < 11.6 && gp.y < -1.7) pc = uCol[1];
        if (vPanel.x > 0.5) pc = uCol[2];
        if (abs(gp.z + 5.6) < 2.62) { pc = uCol[3]; soft = 0.0; }
        if (gp.z < -10.42) { pc = uCol[4]; soft = 0.0; }
        float dash = smoothstep(0.75, 0.9, vPanel.y) * step(0.35, fract((vObj.z + vObj.y * 0.6) * 190.0));
        pc = mix(pc, uStitch, dash * 0.75);
        diffuseColor.rgb = pc * mix(0.25, 1.0, vAo);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (1.0 - vAo) * 0.4 + step(vObj.z, -0.03) * step(-0.0822, vObj.z) * 0.18, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 bw = abs(vObjN); vec2 guv = (bw.y > bw.x ? vObj.xz : vObj.yz) * 15.0;
        vec3 gn = texture2D(uGrain, guv).xyz * 2.0 - 1.0;
        normal = normalize(normal + (viewMatrix * vec4(gn.x, 0.0, gn.y, 0.0)).xyz * 0.16);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowCol * uGlow * (0.25 + pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0));')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo * vAo; reflectedLight.directSpecular *= mix(0.3, 1.0, vAo);');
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
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uA, uB, uC, uGlowCol; uniform float uGlow; varying vec3 vZone;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(mix(uA, uB, step(0.5, vZone.y)), uC, step(0.5, vZone.z));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowCol * uGlow * (0.35 + 1.1 * (vZone.y + vZone.z));');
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
    pos[i * 3] = X * side; pos[i * 3 + 1] = y + (Y - y) * k; pos[i * 3 + 2] = Z;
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
      .replace('#include <common>', '#include <common>\nuniform vec3 uB[5]; uniform sampler2D uGrain; varying float vAo; varying vec4 vBt; varying vec3 vObj; varying vec3 vObjN;')
      .replace('#include <color_fragment>', `
        vec3 bc = uB[0]; float lat = abs(vBt.y), row = abs(fract((vBt.x + lat * lat * 14.0) / ${BOOT.pitch.toFixed(4)}) - 0.5);
        if (abs(vBt.w + 0.012 + (vBt.z - 0.10) * 0.8) < 0.0105 && lat > 0.024 && vBt.z > 0.03) bc = uB[4];
        if (lat < ${(BOOT.half + 0.002).toFixed(4)}) bc = row < 0.25 ? uB[2] : uB[0] * 0.45;
        if (vBt.z > ${(BOOT.top - 0.017).toFixed(4)}) bc = uB[3];
        if (vBt.z < 0.0145) bc = uB[1];
        if (!gl_FrontFacing) bc *= 0.2;
        diffuseColor.rgb = bc * mix(0.3, 1.0, vAo);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 gn = texture2D(uGrain, (abs(vObjN.x) > 0.6 ? vObj.zy : vObj.xy) * 14.0).xyz * 2.0 - 1.0;
        normal = normalize(normal + vec3(gn.xy, 0.0) * 0.10);`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo * vAo;');
  };
  return m;
}

// ---- trunks -----------------------------------------------------------------------
let trunksShared;
export function shortsGeometry(id) {
  const S = trunksShared || (trunksShared = (() => {
    const quads = Uint32Array.from(u16(SHORTS.f)), uv = i16(SHORTS.uv), inner = bytes(SHORTS.inner), ao = bytes(SHORTS.ao), si = bytes(SHORTS.si), sw = bytes(SHORTS.sw);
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
    for (let r = 0; r < n; r++) { const v = rp[r]; inA[r * 2] = inner[v] / 255; inA[r * 2 + 1] = ao[v] / 255; for (let k = 0; k < 4; k++) { siA[r * 4 + k] = si[v * 4 + k]; swA[r * 4 + k] = sw[v * 4 + k] / 255; } }
    A.inner = new THREE.BufferAttribute(inA, 2); A.si = new THREE.BufferAttribute(siA, 4); A.sw = new THREE.BufferAttribute(swA, 4);
    A.base = i16(SHORTS.p); A.ci = bytes(SHORTS.ci); A.cw = bytes(SHORTS.cw);
    return A;
  })());
  const N = SHORTS.n, fit = i16(SHORTS.fit[id]), P = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 3; k++) P[i * 3 + k] = S.base[i * 3 + k] / 60000 + (k === 1 ? 0.8 : 0);
    let t = 0;
    for (let c = 0; c < 6; c++) t += S.cw[i * 6 + c];
    for (let c = 0; c < 6; c++) { const w = S.cw[i * 6 + c] / t, j = S.ci[i * 6 + c] * 3; for (let k = 0; k < 3; k++) P[i * 3 + k] += (w * fit[j + k]) / 100000; }
  }
  const nn = quadNormals(P, S.quads), pos = new Float32Array(S.n * 3), nor = new Float32Array(S.n * 3);
  for (let r = 0; r < S.n; r++) for (let k = 0; k < 3; k++) { pos[r * 3 + k] = P[S.rp[r] * 3 + k]; nor[r * 3 + k] = nn[S.rp[r] * 3 + k]; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', S.uv);
  g.setAttribute('inner', S.inner);
  g.setAttribute('skinIndex', S.si);
  g.setAttribute('skinWeight', S.sw);
  g.setIndex(S.idx);
  return g;
}

const BAND = 0.17;
/** Paints the trunks: waistband with name, side panels and a motif. */
function trunksCanvas(L) {
  const W = 1024, H = 512, c = document.createElement('canvas'), r = mulberry(21);
  c.width = W; c.height = H;
  const g = c.getContext('2d'), top = H * BAND, X = (u) => (u + 0.5) * W, Y = (v) => top + v * (H - top);
  g.fillStyle = L.main; g.fillRect(0, 0, W, H);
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

export function shortsMaterial(look) {
  const t = new THREE.CanvasTexture(trunksCanvas(look));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.flipY = false;
  const u = { uCloth: { value: t }, uInner: { value: new THREE.Color(look.main) }, uGrain: { value: grain() }, uSway: { value: new THREE.Vector4() } };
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
      .replace('#include <common>', '#include <common>\nuniform sampler2D uCloth; uniform vec3 uInner; varying vec2 vIn; varying vec2 vPat;')
      .replace('#include <map_fragment>', `
        vec3 cl = mix(texture2D(uCloth, vPat).rgb, uInner, smoothstep(0.0, 0.25, vIn.x));
        float isBand = step(vPat.y, ${BAND});
        if (!gl_FrontFacing) cl *= 0.22;
        diffuseColor.rgb = cl * mix(0.32, 1.0, vIn.y);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.78, isBand) + (1.0 - vIn.y) * 0.25;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= vIn.y; reflectedLight.indirectSpecular *= vIn.y * vIn.y;
        // Satin: a soft edge glow in the colour of the cloth.
        totalEmissiveRadiance += cl * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.5) * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 1.4 * (1.0 - isBand);`);
  };
  return m;
}
