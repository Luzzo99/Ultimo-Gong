// Hands in boxing wraps: a loosely closed fist and the bandage wound round it, as cloth and skin of one mesh and one material for each hand.
// They take the place of the gloves when somebody is seen from close by (fighter.hands('wraps')). Built by tools/build_hands.py.
import * as THREE from 'three';
import { boxerGeometry, bytes, catmull, edgesOf, quadNormals, splitQuads } from './mesh.js';
import { bounced, grain, mulberry } from './gear.js';
import { Rig } from './rig.js';
import { HANDS } from '../assets/hands.js';

/** Where the handle of a skipping rope goes through the closed fist, in the space of the left hand (metres, a hand of HAND length): out by the thumb and by the little finger. */
export const GRIP = { thumb: [-0.0400, -0.0275, 0.1000], little: [0.0560, -0.0205, 0.0885], r: 0.0085 };
/** From the wrist to the middle knuckle of the hand all this is modelled on. */
export const HAND = HANDS.length;

const unpack = ([w, low, b64]) => {
  const a = bytes(b64), out = new Int16Array(Math.floor((a.length * 8) / w)); let acc = 0, have = 0, o = 0;
  for (const x of a) { acc |= x << have; have += 8; while (have >= w) { out[o++] = (acc & ((1 << w) - 1)) + low; acc >>>= w; have -= w; } }
  return out;
};
const norm = (v, i) => { const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1; v[i] /= l; v[i + 1] /= l; v[i + 2] /= l; };

/** The left hand as it was modelled: points, normals, metres along and across the bandage, and what each point is made of. */
let model;
function build() {
  if (model) return model;
  const U = HANDS.unit, edge = unpack(HANDS.e), step = unpack(HANDS.p), deep = unpack(HANDS.d), lit = unpack(HANDS.a), seen = unpack(HANDS.m);
  const P = [], N = [], W = [], M = [], I = []; let e = 0, s = 0, d = 0, l = 0, f = 0;
  for (const [n, m, closed, flip, tab, wide, x0, y0, z0] of HANDS.strips) {
    const X = new Float32Array(n * m * 3), A = new Float32Array(n * m * 3), at = (i, j) => (i * m + j) * 3; X.set([x0, y0, z0]);
    for (let j = 1; j < m; j++) for (let k = 0; k < 3; k++) X[at(0, j) + k] = X[at(0, j - 1) + k] + edge[e++];
    for (let i = 1; i < n; i++) for (let k = 0; k < 3; k++) X[at(i, 0) + k] = X[at(i - 1, 0) + k] + edge[e++];
    for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) for (let k = 0; k < 3; k++) X[at(i, j) + k] = X[at(i - 1, j) + k] + X[at(i, j - 1) + k] - X[at(i - 1, j - 1) + k] + step[s++];
    for (let i = 0; i < X.length; i++) X[i] *= U;
    // Which way each point faces, and at the two edges the way out of the strip: there the cloth has a thickness, down to what it lies on.
    const out = [new Float32Array(n * 3), new Float32Array(n * 3)];
    for (let i = 0; i < n; i++) {
      const a = i ? i - 1 : closed ? n - 2 : 0, b = i < n - 1 ? i + 1 : closed ? 1 : n - 1;
      for (let j = 0; j < m; j++) {
        const o = at(i, j), p = at(a, j), q = at(b, j), r = at(i, Math.max(0, j - 1)), t = at(i, Math.min(m - 1, j + 1)), g = flip ? -1 : 1;
        const ux = X[q] - X[p], uy = X[q + 1] - X[p + 1], uz = X[q + 2] - X[p + 2], vx = X[t] - X[r], vy = X[t + 1] - X[r + 1], vz = X[t + 2] - X[r + 2];
        A[o] = (vy * uz - vz * uy) * g; A[o + 1] = (vz * ux - vx * uz) * g; A[o + 2] = (vx * uy - vy * ux) * g; norm(A, o);
        if (j === 0 || j === m - 1) { const w = out[j ? 1 : 0], h = j ? 1 : -1, c = (vx * ux + vy * uy + vz * uz) / (ux * ux + uy * uy + uz * uz || 1); w[i * 3] = (vx - ux * c) * h; w[i * 3 + 1] = (vy - uy * c) * h; w[i * 3 + 2] = (vz - uz * c) * h; norm(w, i * 3); }
      }
    }
    const K = HANDS.skirt.length, C = m + K * 2, first = P.length / 3, along = new Float32Array(n), mid = m >> 1;
    for (let i = 1; i < n; i++) along[i] = along[i - 1] + Math.hypot(...[0, 1, 2].map((k) => X[at(i, mid) + k] - X[at(i - 1, mid) + k]));
    const tight = Array.from({ length: n }, (_, i) => { let w = 0; for (let j = 1; j < m; j++) w += Math.hypot(...[0, 1, 2].map((k) => X[at(i, j) + k] - X[at(i, j - 1) + k])); return Math.min(1, Math.max(0, 1 - w / (wide * 1e-4)) * 1.6); }); // squeezed cloth folds
    for (let i = 0; i < n; i++) for (let c = 0; c < C; c++) {
      const j = Math.min(m - 1, Math.max(0, c - K)), o = at(i, j), down = c < K ? K - 1 - c : c - K - m, side = c < K ? 0 : 1;
      if (down < 0) P.push(X[o], X[o + 1], X[o + 2]);
      else { const [a, b, w] = HANDS.skirt[down], y = a + b * deep[d + i * 2 + side] * HANDS.drop, v = out[side]; for (let k = 0; k < 3; k++) P.push(X[o + k] - A[o + k] * y + v[i * 3 + k] * w); }
      W.push(along[i], ((j / (m - 1)) * 2 - 1) * wide * 0.5e-4 + (down < 0 ? 0 : (side ? 1 : -1) * 0.0004 * (down + 1)));
      M.push(lit[l++] / 15, tab ? 0.5 : 0, down < 0 ? 0 : 1, tab ? 0 : tight[i]);
    }
    d += n * 2;
    // Normals of the whole strip before the faces nobody sees are left out.
    const q = []; for (let i = 0; i < n - 1; i++) for (let c = 0; c < C - 1; c++) { const a = i * C + c, b = a + C; q.push(...(flip ? [a + C, b + 1, a + 1, a] : [a, a + 1, b + 1, b])); }
    const nor = quadNormals(Float32Array.from(P.slice(first * 3)), q);
    if (closed) for (let c = 0; c < C; c++) { const a = c * 3, b = ((n - 1) * C + c) * 3; for (let k = 0; k < 3; k++) nor[a + k] = nor[b + k] = nor[a + k] + nor[b + k]; norm(nor, a); norm(nor, b); }
    for (let i = 0; i < n; i++) for (let c = 0; c < C; c++) if (c < K || c >= C - K) { const o = (i * C + c) * 3, a = at(i, c < K ? 0 : m - 1); for (let k = 0; k < 3; k++) nor[o + k] = nor[o + k] * 0.5 + A[a + k] * 0.5; norm(nor, o); } // a soft edge, not a wire
    for (const x of nor) N.push(x);
    for (let i = 0; i < q.length; i += 4) if (seen[f++]) I.push(first + q[i], first + q[i + 1], first + q[i + 2], first + q[i], first + q[i + 2], first + q[i + 3]);
  }
  // Fingers, thumb and palm: refined once, like the bodies.
  const S = HANDS.skin, q0 = Uint32Array.from(unpack(S.q).subarray(0, S.nq * 4)), v = unpack(S.v), n0 = S.n, base = new Float32Array(n0 * 3), E = edgesOf(q0, n0);
  for (let i = 0; i < base.length; i++) base[i] = S.lo[i % 3] + v[i] * S.unit;
  const pos = catmull(base, n0, q0, E), quads = splitQuads(q0, n0, E), nor = quadNormals(pos, quads), shown = unpack(S.m), first = P.length / 3, soft = (a, top) => { // as the corners say, even between them
    const o = new Float32Array(pos.length / 3); for (let i = 0; i < n0; i++) o[i] = a[i] / top; for (let i = 0; i < E.ne; i++) o[n0 + i] = (o[E.ends[i * 2]] + o[E.ends[i * 2 + 1]]) / 2;
    for (let i = 0; i < q0.length; i += 4) o[n0 + E.ne + i / 4] = (o[q0[i]] + o[q0[i + 1]] + o[q0[i + 2]] + o[q0[i + 3]]) / 4; return o; };
  const ao = soft(unpack(S.a), 15), nail = soft(unpack(S.nail), 1), warm = soft(unpack(S.warm), 7);
  for (let i = 0; i < pos.length / 3; i++) { P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); N.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); W.push(0, 0); M.push(ao[i], 1, nail[i], warm[i]); }
  for (let i = 0; i < quads.length; i += 4) if (shown[i / 4]) I.push(first + quads[i], first + quads[i + 1], first + quads[i + 2], first + quads[i], first + quads[i + 2], first + quads[i + 3]);
  // Only the points somebody uses.
  const to = new Int32Array(P.length / 3).fill(-1); let n = 0; for (const i of I) if (to[i] < 0) to[i] = n++;
  model = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), weft: new Float32Array(n * 2), mark: new Uint8Array(n * 4), index: Uint16Array.from(I, (i) => to[i]) };
  for (let i = 0; i < to.length; i++) { const o = to[i]; if (o < 0) continue; for (let k = 0; k < 3; k++) { model.pos[o * 3 + k] = P[i * 3 + k]; model.nor[o * 3 + k] = N[i * 3 + k]; } model.weft.set([W[i * 2], W[i * 2 + 1]], o * 2); for (let k = 0; k < 4; k++) model.mark[o * 4 + k] = M[i * 4 + k] * 255; }
  return model;
}

/** The skin round the left wrist of a body, in the space of its hand: what the cloth is moved to. light: its unrefined mesh; turn: rig.gloveL; k: the size of the hand. */
let ring;
export function wristOf(light, J, turn, k) {
  const at = (geo, J, q, k, ids) => { const p = geo.attributes.position, back = q.clone().invert(), v = new THREE.Vector3(), out = [];
    const put = (i) => v.fromBufferAttribute(p, i).sub(J.handL).applyQuaternion(back).divideScalar(k);
    if (ids) { for (const i of ids) { put(i); out.push(v.x, v.y, v.z); } return out; }
    const pick = []; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0.1) { put(i); if (v.z > -0.095 && v.z < 0.03 && Math.hypot(v.x, v.y) < 0.06) { pick.push(i); out.push(v.x, v.y, v.z); } }
    return { ids: pick, p: out }; };
  if (!ring) { const b = boxerGeometry('p_nino', 0, 0); ring = at(b.geometry, b.J, new Rig(b.J).gloveL, 1); }
  return at(light, J, turn, k, ring.ids);
}

/** One hand and its bandage, in the space of the gloves (wrist at the origin, +Z to the knuckles, +Y the back of the hand). side = 1 the left one, -1 the right one.
 *  wrist: from wristOf(), or nothing for the wrist it was modelled on. */
const plain = {}, fitted = new WeakMap();
export function handGeometry(side = 1, wrist = null) {
  if (!wrist && plain[side]) return plain[side];
  const m = build(); let P = m.pos;
  if (wrist) {
    P = fitted.get(wrist);
    if (!P) { // the cloth goes with the skin under it: the shift of the skin nearby, fading out towards the knuckles
      P = Float32Array.from(m.pos); const a = ring.p, n = a.length / 3;
      for (let i = 0; i < P.length; i += 3) {
        const z = P[i + 2], t = Math.min(1, Math.max(0, (0.040 - z) / 0.032)), on = t * t * (3 - 2 * t); if (!on) continue;
        let s = 1e-9, x = 0, y = 0, w = 0;
        for (let j = 0; j < n; j++) { const dx = P[i] - a[j * 3], dy = P[i + 1] - a[j * 3 + 1], dz = z - a[j * 3 + 2], g = Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.00022); s += g; x += g * (wrist[j * 3] - a[j * 3]); y += g * (wrist[j * 3 + 1] - a[j * 3 + 1]); w += g * (wrist[j * 3 + 2] - a[j * 3 + 2]); }
        P[i] += (x / s) * on; P[i + 1] += (y / s) * on; P[i + 2] += (w / s) * on;
        if (m.mark[(i / 3) * 4 + 2] < 128) { const up = 0.0012 * Math.min(1, Math.max(0, (0.012 - z) / 0.03)); for (let k = 0; k < 3; k++) P[i + k] += m.nor[i + k] * up; } // veins and tendons stay under it; its edges stay on the skin
      }
      fitted.set(wrist, P);
    }
  }
  const g = new THREE.BufferGeometry(), pos = Float32Array.from(P), nor = new Int16Array(m.n * 4), index = Uint16Array.from(m.index), weft = Float32Array.from(m.weft);
  for (let i = 0; i < m.n; i++) { pos[i * 3] *= side; nor[i * 4] = m.nor[i * 3] * side * 32767; nor[i * 4 + 1] = m.nor[i * 3 + 1] * 32767; nor[i * 4 + 2] = m.nor[i * 3 + 2] * 32767; weft[i * 2] *= side; }
  if (side < 0) for (let i = 0; i < index.length; i += 3) { const t = index[i]; index[i] = index[i + 1]; index[i + 1] = t; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('weft', new THREE.BufferAttribute(weft, 2)); g.setAttribute('mark', new THREE.BufferAttribute(m.mark, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  return wrist ? g : (plain[side] = g);
}

// ---- cloth and skin --------------------------------------------------------------------------------------------------
/** The bandages on offer: the cotton, the hook-and-loop tab at the wrist, the word woven on it. look.wraps is one of these names, or three colours of its own. */
export const WRAPS = {
  white: { cloth: '#cdc3ae', tab: '#16141a', mark: '#c9973a' },
  black: { cloth: '#1d1b20', tab: '#c9973a', mark: '#17151a' },
  gold: { cloth: '#b48432', tab: '#16141a', mark: '#e9d6a6' },
  red: { cloth: '#7a101c', tab: '#16141a', mark: '#c9973a' },
};

/** A patch of cotton, 8 mm wide: r and g the slope of the threads, b how high they stand, a the slow unevenness of cloth that has been washed and wound many times. */
let cotton;
function weave() {
  if (cotton) return cotton;
  const N = 128, T = 10, h = new Float32Array(N * N), slow = new Float32Array(N * N), rnd = mulberry(5), px = new Uint8Array(N * N * 4), tau = Math.PI * 2, wrap = (i) => (i + N) % N;
  const waves = Array.from({ length: 26 }, () => { const a = 1 + Math.floor(rnd() * 6), b = Math.floor(rnd() * 13) - 6; return [a, b, rnd() * tau, 1 / Math.hypot(a, b) ** 0.6]; }), fat = Array.from({ length: T * 2 }, () => 0.8 + rnd() * 0.4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * T, v = (y / N) * T, over = Math.cos(Math.PI * u) * Math.cos(Math.PI * v), i = Math.floor(u), j = Math.floor(v), a = Math.sin((u - i) * Math.PI) * fat[i], b = Math.sin((v - j) * Math.PI) * fat[T + j];
    h[y * N + x] = Math.max(a * (0.62 - 0.38 * Math.sign(((i + j) & 1) - 0.5)), b * (0.62 + 0.38 * Math.sign(((i + j) & 1) - 0.5))) * (0.8 + 0.2 * Math.abs(over));
    let s = 0; for (const [p, q, f, w] of waves) s += Math.sin(((p * x + q * y) / N) * tau + f) * w; slow[y * N + x] = s;
  }
  const lo = Math.min(...slow), hi = Math.max(...slow);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const at = (a, b) => h[wrap(b) * N + wrap(a)], dx = (at(x - 1, y) - at(x + 1, y)) * 1.6, dy = (at(x, y - 1) - at(x, y + 1)) * 1.6, l = Math.hypot(dx, dy, 1), o = (y * N + x) * 4;
    px[o] = ((dx / l) * 0.5 + 0.5) * 255; px[o + 1] = ((dy / l) * 0.5 + 0.5) * 255; px[o + 2] = Math.min(1, h[y * N + x]) * 255; px[o + 3] = ((slow[y * N + x] - lo) / (hi - lo)) * 255;
  }
  cotton = new THREE.DataTexture(px, N, N); cotton.wrapS = cotton.wrapT = THREE.RepeatWrapping; cotton.magFilter = THREE.LinearFilter; cotton.minFilter = THREE.LinearMipmapLinearFilter; cotton.generateMipmaps = true; cotton.anisotropy = 4; cotton.needsUpdate = true;
  return cotton;
}
/** The word on the tab. */
let word;
function label() {
  if (word) return word;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 128, 64); x.fillStyle = x.strokeStyle = '#fff'; x.font = "italic 900 40px 'Barlow Condensed', 'Arial Narrow', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OATH', 64, 30, 116); x.fillRect(16, 52, 96, 4);
  word = new THREE.CanvasTexture(c); word.generateMipmaps = true; word.minFilter = THREE.LinearMipmapLinearFilter; word.anisotropy = 4;
  return word;
}

/** How a bandage follows the arm: the same share of hand, twisted forearm and forearm as the skin under it. */
const TURN = {
  head: `uniform mat3 uTwi, uFore;
    vec3 hTurn(vec3 v) { float h = smoothstep(-0.043, 0.033, position.z), f = clamp((-position.z / 0.27 - 0.05) * 1.25, 0.0, 1.0); return v * h + (uTwi * v * (1.0 - f) + uFore * v * f) * (1.0 - h); }`,
};
export const wound = () => ({ uTwi: { value: new THREE.Matrix3() }, uFore: { value: new THREE.Matrix3() } });
/** Called by the fighter when his rig has moved. at: q of the hand times rig.glove, as the mesh is placed; turn: rig.glove; twi, fore: q of the two bones of the forearm. */
const back = new THREE.Quaternion(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4();
export function windTo(wear, at, turn, twi, fore) {
  back.copy(at).invert();
  wear.uTwi.value.setFromMatrix4(m4.makeRotationFromQuaternion(q.copy(back).multiply(twi).multiply(turn)));
  wear.uFore.value.setFromMatrix4(m4.makeRotationFromQuaternion(q.copy(back).multiply(fore).multiply(turn)));
}
/** The shadow of the hand bends with it. */
export function wrapShadow(wear) {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, wear); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TURN.head).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = hTurn(transformed);'); };
  return m;
}

/** look: a name of WRAPS or { cloth, tab, mark }. skin: the material of his body (makeSkin): the fingers have its colour, sweat and light. */
export function wrapMaterial(look, skin, wear = wound()) {
  const l = typeof look === 'string' || !look ? WRAPS[look] || WRAPS.white : { ...WRAPS.white, ...look }, k = skin.userData.u, L = skin.userData.L, c = (h) => new THREE.Color(h);
  const u = { ...wear, uCloth: { value: [c(l.cloth), c(l.tab), c(l.mark)] }, uWeave: { value: weave() }, uWord: { value: label() }, uGrain: { value: grain() }, uSkin: k.uSkin, uTint: k.uTint, uSss: k.uSss, uSweat: k.uSweat, uGhost: k.uGhost, uRim: k.uRim, uNight: { value: L.dark || 0 }, uGlow: { value: 0 }, uGlowCol: { value: c('#ffb347') } };
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, specularIntensity: 0.9 });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec2 weft; attribute vec4 mark; varying vec2 vWeft; varying vec4 vMark; varying vec3 vObj, vObjN;\n${TURN.head}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvObjN = objectNormal; objectNormal = normalize(hTurn(objectNormal));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeft = weft; vMark = mark; vObj = position; transformed = hTurn(transformed);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uCloth[3], uSkin, uSss, uRim, uGlowCol; uniform sampler2D uWeave, uWord, uGrain, uTint; uniform float uSweat, uGhost, uNight, uGlow;
        varying vec2 vWeft; varying vec4 vMark; varying vec3 vObj, vObjN; float gSkin, gTab, gLight, gWet; vec4 gCloth; vec2 gGrain;`)
      .replace('#include <map_fragment>', `
        gSkin = step(0.75, vMark.y); gTab = step(0.25, vMark.y) * (1.0 - gSkin); gLight = vMark.x;
        // cotton: threads, the woven border, folds along the pull, the dirt of a few rounds on the bag
        gCloth = texture2D(uWeave, vWeft * 125.0);
        vec2 fuv = vWeft * vec2(5.3, 17.0) + vObj.zx * 2.1; float slow = texture2D(uWeave, fuv).a, blot = texture2D(uWeave, vObj.xz * 11.0 + vObj.y * 7.0).a;
        float hem = abs(abs(vWeft.y) - 0.0196), border = smoothstep(0.0011, 0.0006, hem);
        vec3 cloth = uCloth[0] * (0.90 + 0.13 * gCloth.b) * (0.94 + 0.10 * slow) * (1.0 - 0.10 * border);
        float used = smoothstep(0.42, 0.85, blot) * (0.35 + 0.65 * smoothstep(0.085, 0.120, vObj.z));
        cloth = mix(cloth, cloth * vec3(0.70, 0.62, 0.52), used * 0.42);
        // the tab: a stiff ribbon, two rows of stitches, a word
        float su = (vWeft.x * sign(vWeft.x)) * 1000.0, sv = vWeft.y * 1000.0, sew = smoothstep(0.45, 0.25, abs(abs(sv) - 15.4)) * mix(clamp((0.325 - abs(fract(su * 0.42) - 0.675)) / max(fwidth(su * 0.42), 1e-5) + 0.5, 0.0, 1.0), 0.65, smoothstep(0.3, 0.75, fwidth(su * 0.42)));
        float say = texture2D(uWord, vec2(0.5 - (su - 27.0) / 34.0 * sign(vWeft.x), 0.5 - sv / 17.0)).r * step(abs(su - 27.0), 16.8) * step(abs(sv), 8.4);
        vec3 tab = mix(uCloth[1] * (0.86 + 0.22 * gCloth.b), uCloth[2], clamp(sew * 0.8 + say, 0.0, 1.0));
        // skin: the tone his forearm has where the bandage ends, redder on the joints, pale nails, light palms on dark skin
        vec3 bw = abs(vObjN); vec2 guv = (bw.y > bw.x && bw.y > bw.z ? vObj.xz : bw.x > bw.z ? vObj.zy : vObj.xy) * 41.0; vec4 gr = texture2D(uGrain, guv); gGrain = gr.xy * 2.0 - 1.0;
        float inner = smoothstep(0.1, -0.6, vObjN.y) * smoothstep(0.10, 0.075, vObj.z), nail = smoothstep(0.45, 0.8, vMark.z);
        vec3 sk = uSkin * textureLod(uTint, vec2(mix(0.195, 0.296, smoothstep(-0.5, 0.5, vObjN.y)), 0.861), 4.0).rgb * 1.4286 * mix(vec3(1.0), mix(vec3(1.04, 0.90, 0.86), vec3(0.94, 0.86, 0.84), uNight), vMark.w * 0.85) * (0.98 + 0.04 * gr.a);
        sk = mix(sk, mix(uSkin, vec3(0.86, 0.66, 0.56), 0.45), inner * uNight * 0.6);
        sk = pow(max(sk, 0.0), vec3(2.2)); sk = mix(sk, mix(sk * vec3(1.10, 0.98, 0.95), vec3(0.62, 0.40, 0.33), 0.30) + 0.02, nail);
        diffuseColor.rgb = mix(mix(cloth, tab, gTab), sk, gSkin);`)
      .replace('#include <roughnessmap_fragment>', `
        gWet = clamp(uSweat * (0.55 + 0.6 * texture2D(uGrain, guv * 0.13).a), 0.0, 1.0);
        float roughnessFactor = mix(mix(0.93, 0.62 - 0.2 * say, gTab), mix(mix(0.50, 0.27, gWet * 0.72), 0.26, nail) + (1.0 - gLight) * 0.18, gSkin);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 st = mix(vWeft * 125.0, guv, gSkin); vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(st), s1 = dFdy(st);
          vec3 Tn = normalize(q0 * s1.t - q1 * s0.t + 1e-9), Bn = normalize(-q0 * s1.s + q1 * s0.s + 1e-9);
          float near = clamp(1.5 - length(fwidth(st)) * mix(3.2, 3.0, gSkin), 0.0, 1.0);
          float a1 = texture2D(uWeave, fuv + vec2(0.0, 0.03)).a, b1 = texture2D(uWeave, fuv + vec2(0.03, 0.0)).a, pull = 0.22 + 0.55 * smoothstep(0.45, 0.8, blot) + 1.3 * vMark.w;
          vec2 folds = vec2(slow - b1, slow - a1) * vec2(0.4, 1.0) * pull * (1.0 - gTab) + vec2(0.0, sign(vWeft.y) * border * (abs(vWeft.y) > 0.0196 ? -0.22 : 0.22)) * (1.0 - gTab);
          vec2 gn = mix((gCloth.xy * 2.0 - 1.0) * 0.55 * near + folds, gGrain * 0.075 * near * (1.0 - nail), gSkin);
          normal = normalize(normal + Tn * gn.x + Bn * gn.y); }`)
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
        `float rawNL = dot( geometryNormal, directLight.direction ); vec3 bleed = mix( vec3( 0.10, 0.08, 0.06 ), uSss * ( gLight * gLight ), gSkin );
         vec3 soft = clamp( ( vec3( rawNL ) + bleed ) / ( ( 1.0 + bleed ) * ( 1.0 + bleed ) ), 0.0, 1.0 );
         reflectedLight.directDiffuse += soft * directLight.color * diffuseBRDF * ( 1.0 - F ) * mix( 0.30, 1.0, smoothstep( 0.05, 0.75, gLight ) );`))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= mix(vec3(gLight), vec3(1.0), mix(vec3(0.16, 0.13, 0.10) * uCloth[0], vec3(0.12, 0.05, 0.03), gSkin)); reflectedLight.indirectSpecular *= gLight * gLight * mix(0.35, 1.0, gSkin);
        reflectedLight.directSpecular *= mix(0.25, 1.0, gLight) * mix(0.45, 1.0, gSkin);
        float edge = 1.0 - saturate(dot(normalize(vViewPosition), normal));
        totalEmissiveRadiance += uRim * edge * edge * edge * gLight + uGlowCol * min(uGlow, 1.5) * (0.04 + 0.12 * diffuseColor.rgb + 0.85 * edge * edge);`)
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(0.0), uGhost);\n#include <opaque_fragment>');
    bounced(s, 'gLight');
  };
  return m;
}
