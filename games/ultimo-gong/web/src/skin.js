// Skin, hair and eyes. Textures are composed at load time from shared UV masks,
// so every boxer (and every haircut) costs only a few numbers.
import * as THREE from 'three';
import { CUT, grain, mulberry } from './gear.js';
import { INK_GLSL } from './ink.js';
import { BOUNCE, EXTRA, LEAST } from './quality.js';
import { image, loadHeight, pixels } from './relief.js';

const N = 1024;
// The head's UV island is symmetric: u starts at HEAD[0], HEAD[1] is the middle of the face,
// each half is HEAD[2] wide. Masks hold one half, the composed texture holds both.
const HEAD = [0.636, 0.4833, 0.36];
const FACE = [0.62, 0.30, 0.36]; // square around the face used by the damage map
let masks = null;

/** Loads what all boxers share. half = smaller body maps for the light setting. */
export async function loadMasks(base = new URL('../assets/', import.meta.url).href, half = false) {
  if (!masks) {
    const [a, b, hc, body, sl, sd, fl, fd, rel] = await Promise.all(['head_a.png', 'head_b.png', 'head_c.png', 'body.png', 'skin_l.webp', 'skin_d.webp', 'face_l.webp', 'face_d.webp', 'relief.webp'].map((f) => image(base + f)).concat(loadHeight(base)));
    const w = half ? 512 : 1024, h = w * 2, soft = pixels(body, w, h), tile = [0, 1, 2].map((i) => pixels(rel, w, h, i, 3));
    // Rows are turned over: images start at the top, textures at the bottom.
    const pack = (f) => { const o = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f(o, (y * w + x) * 4, ((h - 1 - y) * w + x) * 4); return toTex(o, w, false); };
    const tint = (im) => { const p = pixels(im, w, h); return pack((o, i, m) => { o[i] = p[m]; o[i + 1] = p[m + 1]; o[i + 2] = p[m + 2]; o[i + 3] = soft[m + 2]; }); };
    masks = {
      a: pixels(a, N, N), b: pixels(b, N, N), c: pixels(hc, N, N), noise: noises(), fl: pixels(fl, N, N * 2), fd: pixels(fd, N, N * 2),
      light: tint(sl), dark: tint(sd), relief: pack((o, i, m) => { o[i] = tile[0][m]; o[i + 1] = tile[1][m]; o[i + 2] = tile[2][m]; o[i + 3] = soft[m]; }),
    };
  }
  return masks;
}

function noises() {
  const S = 256, r = mulberry(5), white = new Float32Array(S * S).map(() => r());
  const blur = (src, k) => { // cheap tileable box blurs
    let s = src;
    for (let pass = 0; pass < 2; pass++)
      for (const dir of [1, S]) {
        const o = new Float32Array(S * S);
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          let v = 0;
          for (let i = -k; i <= k; i++) v += dir === 1 ? s[y * S + ((x + i + S) % S)] : s[((y + i + S) % S) * S + x];
          o[y * S + x] = v / (2 * k + 1);
        }
        s = o;
      }
    let lo = 1e9, hi = -1e9;
    for (const v of s) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return s.map((v) => (v - lo) / (hi - lo));
  };
  return { S, white, mid: blur(white, 2), big: blur(white, 11) };
}

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const toTex = (px, n, srgb = true) => {
  const t = new THREE.DataTexture(px, n, px.length / 4 / n);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

// Coverage by single hairs: sparse dots at the edge, almost solid in the middle.
const fol = (d, w) => { const t = Math.min(1, Math.max(0, (d * 1.35 - w) / 0.4 + 0.3)); return Math.min(1, d * 1.2) * (0.38 + 0.62 * t); };

const bell = (x, w) => Math.exp(-(x * x) / (w * w)), step3 = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Where the hair begins: how far its edge moves down the forehead (+) or back over the skull (-), by the way round the head (0 the middle of the forehead, 1 the nape). 0.01 is 4 mm. */
const LINES = {
  peak: (t) => 0.013 * bell(t, 0.055) - 0.007 * bell(t - 0.115, 0.05), deep: (t) => -0.016 * (1 - step3(t, 0.14, 0.30)) - 0.007 * bell(t - 0.115, 0.07),
  high: (t) => -0.038 * (1 - step3(t, 0.17, 0.33)), round: (t) => 0.050 * bell(t - 0.150, 0.055) + 0.012 * bell(t, 0.09), low: (t) => 0.030 * (1 - step3(t, 0.15, 0.32)),
};
export const HAIRLINES = Object.keys(LINES);

const EAR = [0.595, 0.405, 0.050, 0.045], NAPE = [610, 410]; // NAPE: from which column and row on the nape can be: elsewhere its picture is not even looked at
/** The hair as if its edge were `away` texels further on; past the top of the head it stays what it is there. */
const hairAt = (a, m, x, away) => { const X = Math.min(N - 1.001, Math.max(0, x - away)), i = Math.floor(X), f = X - i, o = m - x * 4; return a[o + i * 4] * (1 - f) + a[o + i * 4 + 4] * f; };

/** rgb = albedo, a = roughness. q = 2: one pixel in four, for who is never seen from near. into: the pictures of the same head with another haircut: only the texels where something
 *  can grow are painted again (hair, eyebrows, beard: under half of them). */
function composeHead(L, q = 1, into = null) {
  const { a, b, c, noise } = masks, { S, white, mid, big } = noise, tint = L.night ? masks.fd : masks.fl, soft = L.night ? 0.8 : 1;
  const M = N * 2, H = N / q, out = into ? into.px : new Uint8Array(H * H * 8), hairMap = into ? into.hairMap : new Uint8Array(H * H * 2);
  const sk = hex(L.skin), hc = hex(L.hair.col), bc = hex(L.browCol || L.hair.col), dk = L.dark;
  const lip = [sk[0] * 0.80, sk[1] * (0.64 + dk * 0.10), sk[2] * (0.68 + dk * 0.08)];
  // Warm zones of a real face: nose, cheeks, brow bone, chin. In texture space.
  const warm = [['nose', 0.020, 0.9], ['cheekL', 0.030, 0.75], ['cheekR', 0.030, 0.75], ['mouth', 0.036, 0.35], ['eyeL', 0.022, 0.30], ['eyeR', 0.022, 0.30]]
    .map(([k, rad, w]) => [((FACE_UV[k][0] - HEAD[0]) / HEAD[2]) * N, ((FACE_UV[k][1] - HEAD[1]) / HEAD[2] + 1) * N, (rad / HEAD[2]) * N, w * 0.6 * (1 - dk * 0.55)]);
  const be = L.beard, root = L.hair.root ?? 0.72, shade = (STYLES[L.hair.style] || STYLES.buzz).root;
  const line = LINES[L.hair.line], shaved = L.hair.style === 'bald' ? 1 : 0, fold = shaved ? 0.5 : 0.22, ear0 = (EAR[0] - 1.9 * EAR[2]) * N, ear1 = (EAR[0] + 1.9 * EAR[2]) * N, stub = shaved * (0.36 - 0.10 * dk) * (1 - 0.18 * Math.min(1, (hc[0] + hc[1] + hc[2]) / 420));
  for (let y = 0; y < M; y += q) {
    const half = y < N ? N - 1 - y : y - N, away = line ? line(half / N) * N : 0, zones = warm.filter((z) => Math.abs(y - z[1]) < z[2] * 2), ear = bell(half / N - EAR[1], EAR[3]); // half: rows away from the middle of the face
    for (let x = 0; x < N; x += q) {
      const m = ((N - 1 - half) * N + x) * 4, o = ((y / q) * H + x / q) * 4, i1 = (y % S) * S + (x % S); if (into && !(a[m] | a[m + 1] | b[m] | b[m + 1] | b[m + 2]) && !(half < N * 0.36 && x < N * 0.46)) continue;
      const ha = away ? hairAt(a, m, x, away) : a[m];
      const w = white[i1], w2 = white[((y * 3) % S) * S + ((x * 3 + 77) % S)], md = mid[((y >> 1) % S) * S + ((x >> 1) % S)], bg = big[((y >> 2) % S) * S + ((x >> 2) % S)];
      const mott = 1 + (md - 0.5) * 0.04 + (bg - 0.5) * 0.04 + (w - 0.5) * 0.03, tm = ((M - 1 - y) * N + x) * 4;
      let r = sk[0] * mott * (1 + (tint[tm] / 178.5 - 1) * soft), g = sk[1] * mott * (1 + (tint[tm + 1] / 178.5 - 1) * soft), bl = sk[2] * mott * (1 + (tint[tm + 2] / 178.5 - 1) * soft), ro = 0.50 + (md - 0.5) * 0.12;
      if (L.freckle && md > 0.72 && w > 0.25) { const f = L.freckle * (md - 0.72) * 2.4; r *= 1 - f * 0.35; g *= 1 - f * 0.55; bl *= 1 - f * 0.65; }
      let wm = 0;
      for (let i = 0; i < zones.length; i++) { const q = zones[i], dx = x - q[0], dy = y - q[1], d = (dx * dx + dy * dy) / (q[2] * q[2]); if (d < 4) wm += q[3] * Math.exp(-d); }
      if (wm > 0.01) { wm *= 0.75 + 0.5 * md; r *= 1 + wm * 0.02; g *= 1 - wm * 0.13; bl *= 1 - wm * 0.12; ro -= wm * 0.05; }
      const li = a[m + 2] / 255 * (0.85 + 0.3 * (md - 0.5));
      if (li > 0) { r += (lip[0] - r) * li * 0.40; g += (lip[1] - g) * li * 0.40; bl += (lip[2] - bl) * li * 0.40; ro += (0.40 - ro) * li; }
      // Beard: shadow first, single hairs on top.
      const lobe = ear > 0.03 && x > ear0 && x < ear1 ? 1 - step3(ear * bell(x / N - EAR[0] - 0.04, 0.055), 0.16, 0.42) : 1, bd = Math.max(b[m] * be.must, b[m + 1] * be.chin, b[m + 2] * be.jaw) / 255 * lobe; // no beard on an ear
      if (bd > 0.01) {
        const k = fol(bd, w) * (0.5 + 0.5 * be.dens);
        const q = 0.45 + 0.7 * md; r += (bc[0] * q - r) * k; g += (bc[1] * q - g) * k; bl += (bc[2] * (q + 0.03) - bl) * k; ro += (0.68 - ro) * k;
      }
      const br = a[m + 1] / 255 * (L.brow ?? 1);
      if (br > 0.02) { const k = fol(br * 1.05, w2) * 0.88; r += (bc[0] - r) * k; g += (bc[1] - g) * k; bl += (bc[2] - bl) * k; ro += (0.7 - ro) * k; }
      if (x > NAPE[0] && half > NAPE[1] && c[m] < 76 && c[m + 1] > 153) { const up = c[m] / 127.5 - 1, back = c[m + 1] / 255, k = fold * step3(back, 0.64, 0.78) * Math.max(bell(up + 0.68 + (bg - 0.5) * 0.06, 0.036), 0.7 * bell(up + 0.50 + (bg - 0.5) * 0.06, 0.034)), li2 = fold * step3(back, 0.64, 0.78) * bell(up + 0.59, 0.045) * 0.08; r *= 1 - 0.38 * k + li2; g *= 1 - 0.52 * k + li2; bl *= 1 - 0.56 * k + li2; ro += 0.12 * k; } // the nape folds twice
      if (ear > 0.03 && x > ear0 && x < ear1) { const er = ear * bell(x / N - EAR[0], EAR[2]); r *= 1 - 0.10 * er; g *= 1 - 0.24 * er; bl *= 1 - 0.27 * er; } // ears: more blood under thinner skin
      const h = ha / 255;
      if (stub > 0 && h > 0.01) { const k = h * stub * (1 - 0.62 * step3(c[m] / 127.5 - 1, 0.30, 0.85)) * (0.86 + 0.28 * w); r += (hc[0] * 0.48 + sk[0] * 0.30 - r) * k; g += (hc[1] * 0.50 + sk[1] * 0.28 - g) * k; bl += (hc[2] * 0.54 + sk[2] * 0.28 - bl) * k; ro += (0.66 - ro) * h * 0.75; } // a shaved head: the shadow of what would grow, denser where it still does
      if (h > 0.01 && root > 0) { const k = fol(h, w) * root * (shade ? shade(c[m] / 127.5 - 1) * (0.75 + 0.5 * w2) : 1); r += (hc[0] - r) * k; g += (hc[1] - g) * k; bl += (hc[2] - bl) * k; ro += (0.66 - ro) * k; }
      out[o] = r; out[o + 1] = g; out[o + 2] = bl; out[o + 3] = ro * 255;
      if (y < N) continue;
      const i = (((half / q) | 0) * H + x / q) * 2;
      hairMap[i] = ha * (L.hair.len > 0 ? 1 : 0);
      hairMap[i + 1] = be.len > 0 ? Math.min(255, bd * 255) : 0;
    }
  }
  return { px: out, hairMap, H };
}

// headUv: x 0..1, y -1..1 around the middle of the face.
const HEAD_GLSL = `vec2 headUv(vec2 u){ return (u - vec2(${HEAD[0].toFixed(4)}, ${HEAD[1].toFixed(4)})) / ${HEAD[2].toFixed(3)}; }
      vec2 faceUv(vec2 u){ return (u - vec2(${FACE[0].toFixed(3)}, ${FACE[1].toFixed(3)})) / ${FACE[2].toFixed(3)}; }`;

/** All textures and uniforms of one boxer. far: he stays at the bottom of the hall, or the picture is so small that nobody could tell. */
export function makeSkin(look, far = false) {
  far ||= LEAST.on;
  const L = { dark: 0, body: 0.2, ...look };
  const lum = hex(L.skin).reduce((a, b) => a + b) / 765;
  L.dark = Math.min(1, Math.max(0, (0.62 - lum) / 0.35));
  L.night = L.dark > 0.55; // which of the two photographed skins it borrows
  const sk = hex(L.skin), hc = hex(L.browCol || L.hair.col), v3 = (c, k = [1, 1, 1]) => new THREE.Vector3(c[0] / 255 * k[0], c[1] / 255 * k[1], c[2] / 255 * k[2]);
  const h = composeHead(L, far ? 2 : 1);
  // Damage map over the head: r = bruise, g = blood, b = swelling redness.
  const D = 128, dmgPx = new Uint8Array(D * D * 4);
  const dmg = new THREE.DataTexture(dmgPx, D, D);
  dmg.magFilter = dmg.minFilter = THREE.LinearFilter;
  dmg.needsUpdate = true;
  const u = {
    uHead: { value: toTex(h.px, h.H) }, uTint: { value: L.night ? masks.dark : masks.light }, uRelief: { value: masks.relief }, uSkin: { value: v3(sk) }, uAreola: { value: v3(sk, [0.74, 0.58, 0.58]) }, uFuzz: { value: new THREE.Vector4(...v3(hc).toArray(), L.body) },
    uCut: { value: L.clothes ? 0 : L.cut ?? 1 }, uFlex: { value: new THREE.Vector2(0, 0) }, uDmg: { value: dmg }, uGrain: { value: grain() },
    uSweat: { value: 0.35 }, uSss: { value: new THREE.Vector3(0.15, 0.075, 0.05).multiplyScalar(1 - L.dark * 0.45) },
    uDeep: { value: step3(L.dark, 0.55, 1) }, uLit: { value: 0 }, uNeck: { value: 0 }, uFlush: { value: 0 }, uHit: { value: new THREE.Vector4(0, 0, 0, 0) }, uHitP: { value: 0 }, uRim: { value: new THREE.Color(0, 0, 0) },
    uGhost: { value: 0 }, uBounce: BOUNCE, uExtra: EXTRA, uNear: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4()) }, uTrunks: { value: new THREE.Vector2(9, 9) },
    // socks and armband (wearKit): nothing on until they are said
    uSock: { value: new THREE.Vector4() }, uLeg: { value: new THREE.Vector4() }, uBand: { value: new THREE.Vector2() }, uArm0: { value: new THREE.Vector3() }, uArm1: { value: new THREE.Vector3(1, 0, 0) },
    uKit: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()] },
  };
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, specularIntensity: 0.9 });
  if (L.clothes) { // tracksuit instead of bare skin below the neck
    m.defines = { ...m.defines, CLOTHED: 1 };
    const c = L.clothes;
    u.uCloth4 = { value: [c.top, c.bottom, c.stripe, c.collar || c.stripe].map((h) => new THREE.Color(h)) };
    u.uWaist = { value: new THREE.Vector4(c.waist || 1, c.shoulder || 0.17, c.puff ?? 0.012, c.neck || 1.45) };
  }
  m.userData = { u, dmgPx, D, L, hairMap: h.hairMap, H: h.H, far };
  m.onBeforeCompile = (s) => { patchSkin(s, u); if (m.defines?.INK) s.fragmentShader = s.fragmentShader.replace(HEAD_GLSL, HEAD_GLSL + INK_GLSL.head).replace('diffuseColor.rgb = alb;', INK_GLSL.color + '\n      diffuseColor.rgb = alb;'); };
  return m;
}

/**
 * Socks and armband: they are cloth that follows the skin exactly, so they are painted on it (and stand out from it by two or three millimetres) instead of being more
 * meshes to move and draw. look.socks { main, stripe }, look.band { main, knot }; either may be missing. J: the joints of this body, as it stands at rest.
 */
export function wearKit(m, look, J) {
  const u = m.userData.u, s = look.clothes ? null : look.socks, b = look.clothes ? null : look.band, [s1, s2, b1, b2] = u.uKit.value;
  const ankle = J.footL, knee = J.shinL; // x: how high the sock goes (0: none); y, z: ankle and knee; w: where the boot ends, under which nothing stands out
  u.uNeck.value = J.neck.y; u.uSock.value.set(s ? ankle.y + (knee.y - ankle.y) * 0.58 : 0, ankle.y, knee.y, ankle.y + 0.145);
  u.uLeg.value.set(ankle.x, ankle.z, knee.x, knee.z);
  u.uBand.value.set(b ? 0.55 : 0, b ? 0.67 : 0); u.uArm0.value.copy(J.armL); u.uArm1.value.copy(J.foreL); // along the upper arm, from the shoulder to the elbow
  if (s) { s1.set(s.main); s2.set(s.stripe); } if (b) { b1.set(b.main); b2.set(b.knot); }
}

/** Another haircut, another beard on the same head: painted into the pictures he already has. The caller changes the hair that stands on it: see trim(). */
export function groomSkin(m, look) {
  const D = m.userData, L = D.L; Object.assign(L, { hair: look.hair, beard: look.beard, browCol: look.browCol });
  composeHead(L, D.far ? 2 : 1, { px: D.u.uHead.value.image.data, hairMap: D.hairMap }); D.u.uHead.value.needsUpdate = true;
}

function patchSkin(s, u) {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      attribute float ao, part; varying float vAo, vPart; varying vec2 vUv2; varying vec3 vObj; varying vec3 vObjN;
      uniform vec4 uHit; uniform float uHitP; uniform vec2 uTrunks; uniform vec4 uNear[6]; varying vec3 vLit;
      uniform vec4 uSock; uniform vec2 uBand; uniform vec3 uArm0, uArm1;
      #ifdef CLOTHED
        uniform vec4 uWaist;
      #endif`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vAo = ao; vPart = part; vUv2 = uv; vObj = position; vObjN = normal; float crest = 0.0;
      // The blow (bout.js: where, how hard, how long ago): the glove sinks in for a twentieth of a second, then one wave runs out through the flesh and dies. Bone gives less than a belly.
      if (uHit.w > 0.0) {
        float hs = uHitP / 4.5, hf = clamp(uHit.w * exp(7.0 * hs) / 0.0095, 0.0, 1.0), hd = distance(position, uHit.xyz), skull = uHit.y - uTrunks.y > 0.40 ? 1.0 : 0.0;
        float sink = smoothstep(0.0, 0.012, hs) * (1.0 - smoothstep(0.045, 0.085, hs)) * exp(-hd * hd / mix(0.0056, 0.0034, skull));
        float out1 = (hd - 0.035 - max(hs - 0.045, 0.0) * 1.15) / 0.021; crest = exp(-out1 * out1) * smoothstep(0.045, 0.065, hs) * (1.0 - smoothstep(0.06, 0.20, hs));
        crest *= hf * (1.0 - skull); transformed += normal * (0.005 * crest - hf * mix(0.014, 0.008, skull) * sink); // nothing comes out of a head: it would come out through his hair
      }
      transformed -= normal * 0.020 * smoothstep(uTrunks.x + 0.015, uTrunks.x + 0.075, position.y) * smoothstep(uTrunks.y, uTrunks.y - 0.03, position.y) * step(abs(position.x), 0.30);
      if (position.y < uSock.x && abs(position.x) < 0.45) transformed += normal * 0.0028 * smoothstep(uSock.w - 0.012, uSock.w + 0.006, position.y);
      if (uBand.y > 0.0) { vec3 bp = vec3(abs(position.x), position.yz), ba = uArm1 - uArm0; float bt = dot(bp - uArm0, ba) / dot(ba, ba); if (bt > uBand.x && bt < uBand.y && length(bp - uArm0 - bt * ba) < 0.095) transformed += normal * 0.0035; }
      #ifdef CLOTHED
        if (part < 0.5) transformed += normal * uWaist.z * (1.0 - smoothstep(uWaist.w - 0.012, uWaist.w, position.y)) * (1.0 - smoothstep(uTrunks.x + 0.015, uTrunks.x + 0.075, position.y) * smoothstep(uTrunks.y + 0.075, uTrunks.y + 0.04, position.y) * step(abs(position.x), 0.30)) * (1.0 + 0.55 * sin(position.y * 71.0 + position.x * 23.0) * sin(position.x * 47.0 - position.y * 19.0 + position.z * 31.0));
      #endif`)
    .replace('#include <skinning_vertex>', `#include <skinning_vertex>
      { // what comes near him (fists, forearms, head: balls in the world) takes the light of the hall away from the skin that looks at it; the floor gives some back to what looks down
        vec3 wn = normalize(objectNormal); float free = 1.0;
        for (int i = 0; i < 6; i++) { vec3 nd = uNear[i].xyz - transformed; float nl = length(nd) + 1e-4; free *= 1.0 - 0.8 * clamp(dot(wn, nd) / nl * 1.25 + 0.05, 0.0, 1.0) * (1.0 - smoothstep(uNear[i].w * 1.05, uNear[i].w * 2.6 + 1e-3, nl)); }
        // Where he sweats first: forehead and temples, the top of the shoulders, down the middle of the chest, the small of the back; last the arms and the legs.
        float wy = position.y - uTrunks.y, mid = exp(-position.x * position.x * 190.0), wet = mix(0.28 + smoothstep(0.02, 0.12, wy) * (0.16 + 0.34 * mid * smoothstep(0.1, 0.6, abs(normal.z)) + 0.26 * smoothstep(0.15, 0.75, normal.y) * smoothstep(0.24, 0.34, wy)), 0.66, part);
        vLit = vec3(free, (0.5 - 0.5 * wn.y) * exp(-1.6 * max(transformed.y, 0.0)), wet + crest * 0.35); }`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform sampler2D uHead, uTint, uRelief, uDmg, uGrain; uniform float uSweat, uFlush, uGhost, uCut; uniform vec2 uFlex; uniform vec3 uSss, uRim, uSkin, uAreola; uniform vec4 uFuzz; vec4 gRel; float gCave;
      uniform vec4 uSock, uLeg; uniform vec2 uBand; uniform vec3 uArm0, uArm1, uKit[4]; float gKit; ${CUT}
      varying float vAo, vPart; varying vec2 vUv2; varying vec3 vObj; varying vec3 vObjN; varying vec3 vLit; uniform vec3 uBounce; uniform float uExtra, uDeep, uLit, uNeck; float gWet; float gBlood; float gLit;
      ${HEAD_GLSL}
      #ifdef CLOTHED
        uniform vec3 uCloth4[4]; uniform vec4 uWaist; float gCloth;
      #endif`)
    .replace('#include <map_fragment>', `
      vec2 hv = headUv(vUv2), fv = faceUv(vUv2);
      float isHead = step(0.5, vPart);
      vec2 bv = vec2(abs(vUv2.x - 0.5) * 2.0, vUv2.y);
      vec3 bw = abs(vObjN); vec2 guv = isHead > 0.5 ? hv * 21.0 : (bw.x > bw.z ? vObj.zy : vObj.xy) * 26.0;
      vec4 gr = texture2D(uGrain, guv);
      vec4 tx = texture2D(uHead, vec2(hv.x, hv.y * 0.5 + 0.5)), ti = texture2D(uTint, bv);
      float fuzz = smoothstep(0.50, 0.62, texture2D(uGrain, vec2(guv.x * 1.9, guv.y * 0.55)).a);
      gRel = texture2D(uRelief, bv); gCave = 0.0;
      if (isHead < 0.5) {
        gCave = (gRel.b - 0.5) * 1.3 * min(uCut, 1.2);
        float low = max(gCave, 0.0);
        vec3 c = mix(uSkin, uAreola, gRel.a * 0.7) * ti.rgb * 1.4286;
        c = mix(c, uFuzz.rgb, ti.a * uFuzz.a * fuzz * 0.62);
        c *= vec3(1.0 - 0.10 * low, 1.0 - 0.18 * low, 1.0 - 0.20 * low);
        tx = vec4(pow(max(c, 0.0), vec3(2.2)), 0.50);
      }
      vec4 dm = texture2D(uDmg, fv) * isHead * step(0.0, fv.x) * step(0.0, fv.y) * step(fv.x, 1.0) * step(fv.y, 1.0);
      vec3 alb = tx.rgb;
      float rag = texture2D(uGrain, hv * 9.0).a - 0.5; // no edge of a mark is a line
      alb = mix(alb, alb * vec3(1.02, 0.66, 0.62), clamp(dm.b * (0.75 + 0.45 * rag) + uFlush * 0.35, 0.0, 0.85));
      alb = mix(alb, alb * vec3(0.52, 0.30, 0.42), dm.r * (0.72 + 0.5 * rag));
      gBlood = smoothstep(0.30, 0.62, dm.g + rag * 0.34);
      alb = mix(alb, vec3(0.17, 0.006, 0.008), gBlood * 0.88);
      #ifdef CLOTHED
        gCloth = (1.0 - isHead) * step(vObj.y, uWaist.w - 0.003);
        { vec3 c = vObj.y < uWaist.x ? uCloth4[1] : uCloth4[0]; float ax = abs(vObj.x), side = vObj.y < uWaist.x ? abs(vObjN.x) : (ax > uWaist.y ? abs(vObjN.x) * 0.66 + vObjN.y * 0.75 : 0.0);
          if (vObj.y > uWaist.w - 0.022) c = uCloth4[3];
          float st = smoothstep(0.86, 0.89, side) - smoothstep(0.955, 0.975, side);
          c = mix(c, uCloth4[2], st);
          if (vObj.y > uWaist.x && vObj.z > 0.0 && ax < 0.0045) c = uCloth4[2] * 0.6;
          alb = mix(alb, c * (0.86 + 0.28 * texture2D(uGrain, vObj.xy * 30.0).a), gCloth); }
      #endif
      diffuseColor.rgb = alb;
      gKit = 0.0;
      if (isHead < 0.5) {
        float ax = abs(vObj.x), weave = 0.88 + 0.24 * texture2D(uGrain, vObj.xy * 37.0).a;
        float d = uSock.x - vObj.y, dw = max(fwidth(vObj.y), 1e-6);
        if (d > -dw && ax < 0.45) { // a sock: ribbed cloth, two stripes under its hem, every border as wide as a point of the picture
          float h = clamp((vObj.y - uSock.y) / (uSock.z - uSock.y), 0.0, 1.0);
          float a = atan(vObj.z - mix(uLeg.y, uLeg.w, h), ax - mix(uLeg.x, uLeg.z, h)), rib = sin(a * 40.0) * clamp(1.0 - fwidth(a) * 16.0, 0.0, 1.0); // the ribs fade out when they would be finer than the picture
          float stripe = clamp((0.0055 - min(abs(d - 0.0225), abs(d - 0.0415))) / dw + 0.5, 0.0, 1.0);
          gKit = clamp(d / dw + 0.5, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uKit[0], uKit[1], stripe) * weave * (1.0 + 0.14 * rib * (d < 0.012 ? 2.0 : 1.0)) * (1.0 - 0.4 * clamp((0.003 - d) / dw + 0.5, 0.0, 1.0)), gKit);
        }
        if (uBand.y > 0.0) { // an armband: a cord braided round the arm, with the knot in the middle of its width
          vec3 p = vec3(ax, vObj.yz), e = uArm1 - uArm0; float t = dot(p - uArm0, e) / dot(e, e), tw = max(fwidth(t), 1e-6); vec3 r = p - uArm0 - t * e;
          if (t > uBand.x - tw && t < uBand.y + tw && length(r) < 0.095) {
            float a = atan(r.z, dot(r, normalize(vec3(e.y, -e.x, 0.0)))), w = (t - uBand.x) / (uBand.y - uBand.x);
            float ply = sin(a * 44.0 + (abs(fract(w * 3.0) - 0.5) - 0.25) * 14.0) * clamp(1.0 - fwidth(a) * 18.0, 0.0, 1.0), seam = smoothstep(0.0, 0.07, abs(fract(w * 3.0 + 0.5) - 0.5));
            gKit = clamp(min(t - uBand.x, uBand.y - t) / tw + 0.5, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uKit[2], uKit[3], cut(-abs(w - 0.5), -0.13)) * weave * (0.9 + 0.3 * ply) * (0.55 + 0.45 * seam), gKit);
          }
        }
      }`)
    .replace('#include <roughnessmap_fragment>', `
      vec4 gd = texture2D(uGrain, guv * 0.55 + 0.37); float drops = smoothstep(0.62, 0.92, gd.a) * smoothstep(0.35, 0.9, uSweat);
      // Sweat comes in islands that grow and meet, not as a varnish that gets brighter all over.
      float isle = 0.5 + 0.25 * (sin(vObj.x * 41.0 + vObj.y * 67.0 + 1.3 * sin(vObj.y * 29.0 + vObj.z * 47.0)) + sin(vObj.y * 53.0 - vObj.x * 73.0 + vObj.z * 37.0));
      gWet = smoothstep(-0.12, 0.26, vLit.z + isle * 0.55 + gd.a * 0.16 - 1.25 + uSweat * 1.17); drops *= gWet;
      float roughnessFactor = mix(tx.a, 0.29, gWet * (0.30 + 0.46 * uSweat)) - drops * 0.10;
      roughnessFactor = mix(roughnessFactor, 0.18, gBlood) + (1.0 - vAo) * 0.18 + max(gCave, 0.0) * 0.10;
      #ifdef CLOTHED
        roughnessFactor = mix(roughnessFactor, 0.82, gCloth);
      #endif
      roughnessFactor = mix(roughnessFactor, 0.86, gKit);
      gLit = uLit * mix(0.2, 1.0, smoothstep(uNeck - 0.16, uNeck, vObj.y)) * (1.0 - gKit); // the small light on a very dark face under a single lamp (see light() in entrance.js): it fades out under his neck, and nothing that he wears gets it`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (isHead < 0.5 && uCut > 0.0) { // muscles: tilt the smooth normal by the slope of the relief
        vec2 w = vec2(bv.x, bv.y * 2.0), w0 = dFdx(w), w1 = dFdy(w); vec3 p0 = dFdx(-vViewPosition), p1 = dFdy(-vViewPosition);
        vec2 s = (gRel.xy * 2.0 - 1.0) * 0.40 * uCut * (1.0 + (vUv2.x > 0.5 ? uFlex.x : uFlex.y)) * smoothstep(0.0, 0.014, bv.x);
        vec3 r0 = cross(p1, normal), r1 = cross(normal, p0); float det = dot(p0, r0);
        normal = normalize(abs(det) * normal - sign(det) * (dot(s, w0) * r0 + dot(s, w1) * r1) + 1e-12); }
      { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 st0 = dFdx(guv), st1 = dFdy(guv);
        vec3 T = normalize(q0 * st1.t - q1 * st0.t + 1e-9), B = normalize(-q0 * st1.s + q1 * st0.s + 1e-9);
        vec2 gn = (gr.xy * 2.0 - 1.0) * 0.10 + (gd.xy * 2.0 - 1.0) * drops * 0.35 * (1.0 - gKit);
        float fade = clamp(1.6 - length(fwidth(guv)) * 3.0, 0.0, 1.0);
        normal = normalize(normal + (T * gn.x + B * gn.y) * fade); }`)
    // Light bleeds past the terminator, red first.
    .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
      `float rawNL = dot( geometryNormal, directLight.direction );
       vec3 deep = uSss * ( vAo * vAo ), soft = clamp( ( vec3( rawNL ) + deep ) / ( ( 1.0 + deep ) * ( 1.0 + deep ) ), 0.0, 1.0 ); // not in the hollows: they would glow like wounds
       if ( uExtra > 0.0 ) reflectedLight.directSpecular += irradiance * ( uExtra * gWet * 0.17 * smoothstep( 0.3, 0.9, uSweat ) * pow( saturate( dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ) ), 260.0 ) ); // the film of water over the skin of who has fought for a while: a second, narrow light
       reflectedLight.directDiffuse += soft * directLight.color * diffuseBRDF * ( 1.0 - F ) * mix( 0.55, 1.0, vAo );`))
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularColorBlended *= 1.0 + gLit * 0.3; // such a skin shows its shape by its shine`)
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      float ao2 = vAo * (1.0 - 0.45 * clamp(gCave, 0.0, 1.0));
      vec3 aoTint = mix(vec3(ao2), vec3(1.0), vec3(0.12, 0.05, 0.03)); float free = mix(0.45, 1.0, vLit.x);
      reflectedLight.indirectDiffuse *= aoTint * free; reflectedLight.indirectSpecular *= ao2 * ao2 * vLit.x; reflectedLight.directDiffuse *= mix(0.8, 1.0, vLit.x);
      reflectedLight.indirectDiffuse += diffuseColor.rgb * uBounce * (vLit.y * ao2);
      if (uDeep > 0.0) { // the darkest skins give back so little of a hall that they were holes in it: what light there is all around finds them from where we look, and slides along them
        vec3 all = ( irradiance + iblIrradiance ) * RECIPROCAL_PI; float to = saturate(dot(normalize(vViewPosition), normal));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * all * (uDeep * (0.6 + 1.6 * to) * ao2 * free); reflectedLight.indirectSpecular += all * (uDeep * (0.012 + 0.09 * pow(1.0 - to, 2.5)) * ao2 * vLit.x); }
      if (gLit > 0.0) reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.28, 0.26, 0.23) * (gLit * (0.35 + saturate(dot(normalize(vViewPosition), normal))) * ao2 * free); // from where we look: the lamp is above him, and leaves his face in the dark. With twice as much, here and in the shine, he was another man, of a lighter skin than on the poster
      reflectedLight.directSpecular *= mix(0.25, 1.0, ao2);
      totalEmissiveRadiance += uRim * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0) * vAo;`)
    .replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, vec3(0.0), uGhost);
      #include <opaque_fragment>`);
}

/** Bruise, blood or redness on the face. kind: 0 bruise, 1 blood, 2 redness; to: how far it is drawn out, in the same space; cap: as strong as it ever gets there, however many times. */
export function damageAt(mat, u, v, radius, amount, kind, { to = [0, 0], cap = 1 } = {}) {
  const { dmgPx, D } = mat.userData, k = D / FACE[2], x0 = (u - FACE[0]) * k, y0 = (v - FACE[1]) * k, r = radius * k, dx = to[0] * k, dy = to[1] * k, L = dx * dx + dy * dy || 1;
  for (let y = Math.max(0, Math.floor(y0 - r + Math.min(0, dy))); y <= Math.min(D - 1, y0 + r + Math.max(0, dy)); y++)
    for (let x = Math.max(0, Math.floor(x0 - r + Math.min(0, dx))); x <= Math.min(D - 1, x0 + r + Math.max(0, dx)); x++) {
      const t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / L)), d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t) / r, i = (y * D + x) * 4 + kind;
      if (d < 1 && dmgPx[i] < cap * 255) dmgPx[i] = Math.min(cap * 255, dmgPx[i] + amount * 255 * (1 - d * d) ** 2);
    }
  mat.userData.u.uDmg.value.needsUpdate = true;
}
/** A cut, where skin does split: on a brow, under the nose, at a corner of the mouth. Thin, across the face, with a drop that has run down from it; the next blow there opens the same one again. */
const CUTS = { browL: [0.826, 0.522, 0.0045, 0.013], browR: [0.826, 0.445, 0.0045, -0.013], nose: [0.8915, 0.489, 0.0015, 0.002], mouth: [0.9075, 0.498, 0.002, 0.005] };
export function cutAt(mat, spot, p) {
  const c = CUTS[spot], at = (mat.userData.cuts ||= {}), n = (at[spot] = (at[spot] || 0) + 1); if (!c || n > 3) return;
  damageAt(mat, c[0], c[1], 0.0052, 0.42 + p * 0.3, 1, { to: [c[2], c[3]], cap: 0.85 }); damageAt(mat, c[0] + c[2] * 0.6, c[1] + c[3] * 0.6, 0.0040, 0.36 + p * 0.22, 1, { to: [0.006 + n * 0.005 * p, c[3] * 0.12], cap: 0.75 });
}
export function healFace(mat, keep = 0) {
  const p = mat.userData.dmgPx;
  for (let i = 0; i < p.length; i++) p[i] *= keep;
  if (keep < 0.5) mat.userData.cuts = null;
  mat.userData.u.uDmg.value.needsUpdate = true;
}
// Landmarks in UV space. The face lies on its side: low u = forehead. L is the boxer's left.
export const FACE_UV = { eyeL: [0.842, 0.518], eyeR: [0.842, 0.449], nose: [0.879, 0.484], mouth: [0.909, 0.484], cheekL: [0.874, 0.545], cheekR: [0.874, 0.422], browL: [0.822, 0.525], browR: [0.822, 0.442], jawL: [0.915, 0.55], jawR: [0.915, 0.418] };

// ---- hair ------------------------------------------------------------------------
const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Length factor by style; h = 0 at the eyes, 1 at the crown; ax = |x|/half width; z = front(+)/back(-).
const STYLES = {
  buzz: { f: () => 1, comb: [0, 0, 0], curl: 0, lock: [120, 120, 0.15] },
  crop: { f: (h) => 0.45 + 0.55 * smooth(h, 0.3, 0.7), comb: [0, 0.1, 0.55], curl: 0.1, lock: [34, 120, 0.75] },
  fade: { f: (h) => 0.10 + 0.22 * smooth(h, -0.15, 0.35) + 0.68 * smooth(h, 0.30, 0.72), root: (h) => 0.10 + 0.95 * smooth(h, -0.62, 0.42), comb: [0, 0.2, 0.35], curl: 0.15, lock: [44, 105, 0.85] },
  slick: { f: (h) => 0.30 + 0.70 * smooth(h, 0.35, 0.75), comb: [0, -0.35, -1.6], curl: 0, streak: 1, lock: [16, 120, 0.5] },
  curly: { f: (h) => 0.5 + 0.5 * smooth(h, 0.2, 0.7), comb: [0, 0, 0], curl: 1, lock: [84, 84, 1] },
  mohawk: { root: (h) => 0.3 + 0.7 * smooth(h, -0.5, 0.4), f: (h, ax) => 0.05 + 0.95 * (1 - smooth(ax, 0.2, 0.34)) * smooth(h, 0.0, 0.3), comb: [0, 0.4, -0.35], curl: 0.05, lock: [40, 110, 0.7] },
  monk: { f: (h) => 1 - smooth(h, 0.42, 0.56), root: (h) => 1 - smooth(h, 0.42, 0.56), comb: [0, -0.4, -0.2], curl: 0.2, lock: [60, 90, 0.7] },
};

/** How long the longest of his hair and beard is: the shells go up to there. */
const longest = (L) => Math.max(L.hair.len || 0, L.beard.len || 0);
/** Stacked shells over the scalp and beard. Null for shaved heads. */
function shells(geo, mat, J, layers) {
  const { L, hairMap, H: N } = mat.userData, st = STYLES[L.hair.style] || STYLES.buzz, len = longest(L); if (len <= 0) return null;
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, part = geo.attributes.part, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, idx = geo.index.array;
  const at = (i, k) => { const x = Math.floor(((uv.getX(i) - HEAD[0]) / HEAD[2]) * N), y = Math.floor((Math.abs(uv.getY(i) - HEAD[1]) / HEAD[2]) * N); return part.getX(i) < 0.5 || x < 0 || x >= N || y >= N ? 0 : hairMap[(y * N + x) * 2 + k]; };
  const use = new Map(), tri = [];
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]];
    if (v.some((i) => at(i, 0) > 8 || at(i, 1) > 8)) for (const i of v) { if (!use.has(i)) use.set(i, use.size); tri.push(use.get(i)); }
  }
  const nv = use.size, eyeY = J.head.y + 0.04, top = J.headTop.y, half = (top - J.head.y) * 0.5; if (!nv) return null;
  const P = new Float32Array(nv * layers * 3), NN = new Float32Array(nv * layers * 3), U = new Float32Array(nv * layers * 2), H = new Float32Array(nv * layers * 2);
  const SI = new Uint8Array(nv * layers * 4), SW = new Float32Array(nv * layers * 4), I = new Uint32Array(tri.length * layers);
  const src = [...use.keys()];
  const morph = geo.morphAttributes.position.map(() => new Float32Array(nv * layers * 3));
  for (let l = 0; l < layers; l++) {
    const sh = (l + 0.6) / layers;
    for (let q = 0; q < nv; q++) {
      const i = src[q], o = l * nv + q;
      for (let k = 0; k < 3; k++) { P[o * 3 + k] = pos.array[i * 3 + k]; NN[o * 3 + k] = nor.array[i * 3 + k]; morph.forEach((m, n) => { m[o * 3 + k] = geo.morphAttributes.position[n].array[i * 3 + k]; }); }
      U[o * 2] = uv.array[i * 2]; U[o * 2 + 1] = uv.array[i * 2 + 1];
      const x = pos.array[i * 3], y = pos.array[i * 3 + 1], z = pos.array[i * 3 + 2];
      H[o * 2] = sh;
      H[o * 2 + 1] = Math.max(0, st.f((y - eyeY) / (top - eyeY), Math.abs(x) / half, z)) * (L.hair.len || 0) / len;
      for (let k = 0; k < 4; k++) { SI[o * 4 + k] = si.array[i * 4 + k]; SW[o * 4 + k] = sw.array[i * 4 + k]; }
    }
    for (let t = 0; t < tri.length; t++) I[l * tri.length + t] = tri[t] + l * nv;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(NN, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('shell', new THREE.BufferAttribute(H, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  g.morphAttributes.position = morph.map((m) => new THREE.BufferAttribute(m, 3));
  g.morphTargetsRelative = true;
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}
/** What the shader of the hair has to know of a cut and of its colours. */
function cutOf(L, J) {
  const st = STYLES[L.hair.style] || STYLES.buzz, len = longest(L);
  return { uLen: len, uBeard: (L.beard.len || 0) / len, uComb: new THREE.Vector3(...st.comb), uCurl: st.curl, uCells: st.streak ? new THREE.Vector2(70, 400) : new THREE.Vector2(400, 400), uHairCol: new THREE.Color(L.hair.col), uGrey: new THREE.Color(L.hair.grey || L.hair.col),
    uBeardCol: new THREE.Color(L.beard.col || L.browCol || L.hair.col), uTop: new THREE.Vector2(J.head.y + 0.04, J.headTop.y), uDense: L.hair.dense ?? 1, uLock: new THREE.Vector3(...st.lock) };
}
/** The same hair, cut and coloured again after groomSkin(): the material stays, with its shader; the shells are made again only if their shape has changed (`cut`). Returns
 *  the new shells, or null where nothing stands out any more. */
export function trim(hair, geo, mat, J, layers, cut = true) {
  const L = mat.userData.L, u = hair.material.userData.u; u.uHair.value.needsUpdate = true; if (longest(L) > 0) for (const [k, v] of Object.entries(cutOf(L, J))) u[k].value = v;
  return cut ? shells(geo, mat, J, layers) : hair.geometry;
}
/** How hair is laid on the picture. The points that a strand covers in part count twice, once for how many of their samples it takes and once here (hence the root in the shader); and what it
 *  covers at all counts as near: the alpha of the picture says what is out of focus (see FAR in stage.js), and a strand that covered a half would dissolve into the blur behind the head. */
const LAID = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
export function makeHair(geo, mat, J, layers = 9) {
  const g = shells(geo, mat, J, layers); if (!g) return null;
  const { L, hairMap, H: N } = mat.userData, tex = new THREE.DataTexture(hairMap, N, N, THREE.RGFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  const u = { uHair: { value: tex }, uGhost: mat.userData.u.uGhost, ...Object.fromEntries(Object.entries(cutOf(L, J)).map(([k, v]) => [k, { value: v }])) };
  const hm = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide, alphaToCoverage: true, envMapIntensity: 0.5, ...LAID });
  hm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 shell; varying vec2 vShell; varying vec2 vUv2; varying float vH; uniform float uLen, uCurl, uBeard; uniform vec3 uComb; uniform vec2 uTop;`)
      .replace('#include <skinning_vertex>', `
        vShell = shell; vUv2 = uv; vH = (position.y - uTop.x) / (uTop.y - uTop.x);
        { float ln = uLen * max(shell.y, vH < 0.0 ? uBeard : 0.0), a = shell.x;
          vec3 cb = uComb * step(0.0, vH + 0.25); cb -= normal * dot(cb, normal);
          vec3 curl = vec3(sin(uv.x * 700.0 + a * 6.0), sin(uv.y * 640.0 + a * 5.0), sin((uv.x + uv.y) * 590.0 - a * 6.0)) * uCurl * 0.35;
          transformed += (normal * a + (cb + curl) * a * a) * ln + normal * 0.0006; }
        #include <skinning_vertex>`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uHair; uniform vec2 uCells; uniform float uBeard, uGhost, uDense; uniform vec3 uHairCol, uGrey, uBeardCol, uLock; vec3 gLock; varying vec2 vShell; varying vec2 vUv2; varying float vH;
        ${HEAD_GLSL}
        float hsh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float vns(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + 1.0), f.x), f.y); }`)
      .replace('#include <map_fragment>', `
        vec2 hv = headUv(vUv2); vec2 hm = texture2D(uHair, vec2(hv.x, abs(hv.y))).rg;
        float bdOnly = step(vShell.y * hm.r, uBeard * hm.g);
        // Locks: uneven length and shade, or short hair reads as a rubber cap. Those of a beard run down the face, and are not told where it is only a few days old: there they would be spots.
        vec2 lk = hv * mix(uLock.xy, vec2(62.0, 150.0), bdOnly); float c1 = vns(lk), c2 = vns(lk * 2.3 + 17.0); gLock = vec3(c1 - 0.5, c2 - 0.5, mix(uLock.z, 0.10 + 0.40 * smoothstep(0.55, 0.95, hm.g), bdOnly));
        float ln = max(vShell.y * smoothstep(0.30, 1.0, hm.r), uBeard * smoothstep(0.30, 1.0, hm.g + (c1 - 0.5) * 0.06));
        ln *= mix(1.0, 0.58 + 0.42 * c1 + 0.30 * c2, gLock.z);
        vec2 cell = hv * mix(uCells, vec2(250.0, 430.0), bdOnly); vec2 id = floor(cell); float rn = hsh(id), r2 = hsh(id + 71.0);
        float fine = smoothstep(0.30, 0.85, length(fwidth(cell)) * 0.7071); r2 = mix(r2, 0.5, fine); // hair finer than a point of the picture is its own mean
        vec2 f = fract(cell) - 0.5 + (vec2(rn, r2) - 0.5) * 0.45;
        float tip = ln * (0.55 + 0.45 * rn);
        float rel = vShell.x / max(tip, 1e-3);
        float cover = (1.0 - rel) * 0.85 * uDense + 0.12;
        float edge = cover - length(f);
        vec3 hcol = mix(uHairCol, uGrey, (1.0 - smoothstep(0.25, 0.6, vH)) * 0.8 * smoothstep(0.12, 0.88, c2 * 0.65 + r2 * 0.35)); // grey by strands
        hcol = mix(hcol, uBeardCol, bdOnly);
        diffuseColor.rgb = hcol * (0.30 + 0.95 * vShell.x / max(ln, 0.05)) * (0.75 + 0.5 * r2) * mix(1.0, 0.40 + 0.7 * c1 + 0.5 * c2, gLock.z * 0.8);
        diffuseColor.a = mix(rel > 1.0 ? 0.0 : smoothstep(-0.12, 0.10, edge), sqrt(1.0 - smoothstep(0.1, 0.9, vShell.x / max(ln, 1e-3) + (1.0 - uDense) * 0.3)), fine); if (diffuseColor.a < 0.02) discard;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(1.0, 0.66, vShell.x);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4(gLock.x * 1.7, gLock.y * 0.3, gLock.y * 0.6, 0.0)).xyz * (0.35 + 0.8 * gLock.z)); // what is as wide as a lock catches the light, what is as thin as a hair would only crawl`)
      .replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, vec3(0.0), uGhost);
        #include <opaque_fragment>`);
  };
  hm.userData = { u };
  return { geometry: g, material: hm };
}

/** A picture on a clear ground (a card, the portrait): what a strand covers only in part must not become a window. Drawn last, the hair keeps what is solid under it. */
export function onClear(hair) {
  if (!hair) return; const m = hair.material; hair.renderOrder = hair.userData.layer = 1000;
  m.blending = THREE.CustomBlending; m.blendSrc = m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; m.blendEquation = THREE.AddEquation; m.blendEquationAlpha = THREE.MaxEquation;
}

// ---- eyes ------------------------------------------------------------------------
const eyeCache = {};
export function eyeMaterial(col = '#4a2f1b') {
  if (eyeCache[col]) return eyeCache[col];
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d'), r = mulberry(9);
  g.fillStyle = '#cfc4b8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 46; i++) { // fine veins towards the corners
    const a = r() * 6.28, x = 128 + Math.cos(a) * 126, y = 128 + Math.sin(a) * 126;
    g.strokeStyle = `rgba(170,60,50,${0.10 + r() * 0.14})`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(128 + Math.cos(a + 0.2) * 100, 128 + Math.sin(a + 0.2) * 100, 128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78); g.stroke();
  }
  const R = 52, base = new THREE.Color(col), dark = '#' + base.clone().multiplyScalar(0.3).getHexString(), lite = '#' + base.clone().lerp(new THREE.Color('#ffe2b0'), 0.35).getHexString();
  const gr = g.createRadialGradient(128, 128, 14, 128, 128, R);
  gr.addColorStop(0, lite); gr.addColorStop(0.55, col); gr.addColorStop(0.9, dark); gr.addColorStop(1, 'rgba(20,14,12,0.0)');
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, R, 0, 7); g.fill();
  for (let i = 0; i < 90; i++) { const a = r() * 6.28; g.strokeStyle = r() > 0.5 ? 'rgba(255,230,190,.16)' : 'rgba(0,0,0,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(128 + Math.cos(a) * 20, 128 + Math.sin(a) * 20); g.lineTo(128 + Math.cos(a) * (R - 5), 128 + Math.sin(a) * (R - 5)); g.stroke(); }
  g.fillStyle = '#050404'; g.beginPath(); g.arc(128, 128, 20, 0, 7); g.fill();
  // The upper lid throws its shadow on the ball, the corners lie in the dark of the socket, and along the lower lid stands a line of water.
  const lid = g.createLinearGradient(0, 40, 0, 190); lid.addColorStop(0, 'rgba(30,14,10,.92)'); lid.addColorStop(0.30, 'rgba(34,16,12,.72)'); lid.addColorStop(0.56, 'rgba(40,20,14,.16)'); lid.addColorStop(1, 'rgba(60,28,20,.10)'); g.fillStyle = lid; g.fillRect(0, 0, 256, 256);
  const side = g.createRadialGradient(128, 138, 62, 128, 138, 126); side.addColorStop(0, 'rgba(70,26,18,0)'); side.addColorStop(1, 'rgba(60,20,14,.60)'); g.fillStyle = side; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, clearcoat: 0.85, clearcoatRoughness: 0.03, envMapIntensity: 0.55 });
  return (eyeCache[col] = m);
}

let eyeGeo;
export function eyeGeometry() { // planar front projection of the iris
  if (eyeGeo) return eyeGeo;
  eyeGeo = new THREE.SphereGeometry(1, 24, 18);
  const p = eyeGeo.attributes.position, uv = eyeGeo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) * 0.47, 0.5 + p.getY(i) * 0.47);
  return eyeGeo;
}
