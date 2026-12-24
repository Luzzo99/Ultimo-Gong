// Tattoos: original drawings made by code, one channel each, kept for every body that wears them. They lie on the skin by where it is on the body at rest, not by the sheet of the
// skin: nothing is stretched, left and right are told apart, and as the skin moves with the muscles the drawing moves with it. Whoever has none keeps the shader without a word of this.
import * as THREE from 'three';
import { mulberry } from './gear.js';

const N = 1024, TAU = Math.PI * 2, sheets = {};
const path = (g, pts, close) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 6) g.bezierCurveTo(...pts.slice(i, i + 6)); if (close) g.closePath(); };

const DRAW = {
  /** Shoulder and upper arm: across, once round the arm (it closes on itself); down, from the top of the shoulder to the elbow. Rows of breaking waves, the largest on the shoulder. */
  waves(g, r) {
    const crest = (x, y, w, h, deep) => { // one wave that breaks to the right: its body, the hollow under the lip, the water that climbs its back
      const P = (a, b) => [x + a * w, y + b * h], back = [...P(-0.10, 1), ...P(0.16, 0.98), ...P(0.26, 0.10), ...P(0.60, 0.0)], lip = [...P(0.86, -0.06), ...P(1.04, 0.22), ...P(0.93, 0.50)], hollow = [...P(0.97, 0.28), ...P(0.80, 0.12), ...P(0.68, 0.30), ...P(0.56, 0.52), ...P(0.72, 0.86), ...P(1.10, 1.0)];
      g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = 15; path(g, [...back, ...lip, ...hollow]); g.stroke(); g.lineTo(...P(1.10, 1 + deep)); g.lineTo(...P(-0.10, 1 + deep)); g.fill();
      const f = g.createLinearGradient(0, y, 0, y + h * (1 + deep)); f.addColorStop(0, '#fff'); f.addColorStop(0.45, '#fff'); f.addColorStop(1, '#5a5a5a'); g.fillStyle = f; path(g, [...back, ...lip, ...hollow]); g.lineTo(...P(1.10, 1 + deep)); g.lineTo(...P(-0.10, 1 + deep)); g.fill();
      g.strokeStyle = '#000'; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const k = 0.10 + i * 0.095; g.lineWidth = (5.5 - i) * (h / 190); path(g, [...P(0.02 + k, 1.02 + k), ...P(0.24 + k * 0.7, 0.92 + k * 0.3), ...P(0.30 + k * 0.7, 0.14 + k * 0.9), ...P(0.60 + k * 0.32, 0.05 + k * 0.62)]); g.stroke(); }
      g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 6 * (h / 190); path(g, [...P(0.93, 0.50), ...P(0.90, 0.66), ...P(0.76, 0.60), ...P(0.79, 0.46)]); g.stroke(); // the lip rolls in
      for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.36; g.beginPath(); g.arc(x + w * (0.78 + Math.cos(a) * (0.25 + (i % 2) * 0.05)), y + h * (0.22 + Math.sin(a) * (0.36 + (i % 2) * 0.05)), (3 + ((i * 5) % 4) * 1.5) * (h / 190) + 1, 0, TAU); g.fill(); }
    };
    const row = (n, y, h, deep, off, swell) => { const w = N / n; for (let i = -1; i <= n; i++) crest((i + off) * w, y + Math.sin(((i + n) % n) * 2.4) * swell, w, h, deep); };
    row(3, 128, 214, 0.5, 0.18, 9); row(4, 316, 178, 0.5, 0.55, 12); row(5, 482, 138, 0.45, 0.1, 8);
    g.fillStyle = '#000'; for (let x = 0; x < N; x += 2) g.fillRect(x, 676 + Math.sin((x / N) * TAU * 5) * 12, 2, 400);
    g.strokeStyle = '#fff'; for (let k = 0; k < 5; k++) { g.lineWidth = 9 - k * 1.5; g.beginPath(); for (let x = -8; x <= N + 8; x += 8) { const t = (x / N) * TAU; g.lineTo(x, 682 + k * 23 + Math.sin(t * 5 + k * 0.5) * (12 - k * 1.4)); } g.stroke(); }
    g.fillStyle = '#fff'; for (let i = 0; i < 420; i++) { const x = r() * N, k = r() ** 1.6, y = 800 + k * 96; g.globalAlpha = 1 - k * 0.7; g.beginPath(); g.arc(x, y, 3.4 - k * 1.6, 0, TAU); g.fill(); }
    for (let i = 0; i < 70; i++) { const x = r() * N, y = 122 - r() ** 1.5 * 62; g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, 2 + r() * 4, 0, TAU); g.fill(); } g.globalAlpha = 1;
  },
  /** On the chest: a rose of the winds, half of every point full and half open, in a ring of rope and hours. No letters. */
  compass(g) {
    g.translate(N / 2, N / 2); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
    const ring = (R, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); }, at = (a, R) => [Math.sin(a) * R, -Math.cos(a) * R];
    ring(306, 13); ring(258, 7); ring(332, 6);
    for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; g.save(); g.rotate(a); g.lineWidth = i % 4 ? 5 : 10; g.beginPath(); g.moveTo(0, -266); g.lineTo(0, i % 4 ? -280 : -298); g.stroke(); g.restore(); }
    const point = (a, R, w, wide) => { const t = at(a, R), l = at(a - wide, w), q = at(a + wide, w); g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineWidth = 20; g.beginPath(); g.moveTo(...l); g.lineTo(...t); g.lineTo(...q); g.lineTo(0, 0); g.closePath(); g.stroke(); g.fill(); g.fillStyle = g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(...t); g.lineTo(...q); g.closePath(); g.fill(); g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(...l); g.lineTo(...t); g.closePath(); g.stroke();
      g.lineWidth = 4.5; for (let i = 1; i < 6; i++) { const k = i / 6, m = [t[0] * k, t[1] * k], e = [l[0] + (t[0] - l[0]) * k, l[1] + (t[1] - l[1]) * k]; g.beginPath(); g.moveTo(...m); g.lineTo(m[0] + (e[0] - m[0]) * 0.55, m[1] + (e[1] - m[1]) * 0.55); g.stroke(); } };
    for (let i = 0; i < 8; i++) point(((i + 0.5) / 8) * TAU, 206, 74, 0.2); for (let i = 0; i < 4; i++) point(((i + 0.5) / 4) * TAU, 284, 92, 0.36); for (const i of [1, 3, 0, 2]) point((i / 4) * TAU, i ? 402 : 446, 104, 0.6);
    g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.fill(); ring(44, 9); g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill();
    for (const s of [-1, 1]) { g.lineWidth = 8; g.beginPath(); g.moveTo(s * 24, -470); g.bezierCurveTo(s * 74, -486, s * 66, -424, s * 32, -440); g.stroke(); } // the north has two small waves
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const [x, y] = at((i / 4) * TAU + s * (0.17 + k * 0.07), 352 + k * 1); g.beginPath(); g.arc(x, y, 7 - k * 1.7, 0, TAU); g.fill(); }
  },
};
function sheet(name) {
  if (sheets[name]) return sheets[name]; const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); DRAW[name](g, mulberry(8));
  const p = g.getImageData(0, 0, N, N).data, o = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o[y * N + x] = p[(y * N + x) * 4];
  const t = new THREE.DataTexture(o, N, N, THREE.RedFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (sheets[name] = t);
}
export const INKS = Object.keys(DRAW);

/** Puts a drawing on a skin, or takes it off (no name). J: the joints of the body at rest: a drawing goes where his own shoulder or chest is. */
export function wearInk(m, name, J) {
  const u = m.userData.u, has = !!m.defines?.INK; if (!DRAW[name]) { if (has) { delete m.defines.INK; m.needsUpdate = true; } return; }
  u.uInk ||= { value: null }; u.uInkAt ||= { value: new THREE.Vector4() }; u.uInkDown ||= { value: new THREE.Vector3() }; u.uInkOut ||= { value: new THREE.Vector3() }; u.uInk.value = sheet(name);
  if (name === 'waves') { u.uInkAt.value.set(J.armL.x, J.armL.y, J.armL.z, 1); u.uInkDown.value.subVectors(J.foreL, J.armL).normalize(); u.uInkOut.value.set(-u.uInkDown.value.y, u.uInkDown.value.x, 0).normalize(); }
  else { u.uInkAt.value.set(0, J.armL.y - 0.075, 0, 0); u.uInkDown.value.set(0, -1, 0); u.uInkOut.value.set(1, 0, 0); }
  if (!has) { m.defines = { ...m.defines, INK: 1 }; m.needsUpdate = true; }
}
export const INK_GLSL = {
  head: `uniform sampler2D uInk; uniform vec4 uInkAt; uniform vec3 uInkDown, uInkOut;
      /** How much ink there is here: uInkAt.w 1 = rolled round the left arm, 0 = laid on the chest from the front. */
      float inked() {
        vec3 p = vObj - uInkAt.xyz; float t = dot(p, uInkDown), o = dot(p, uInkOut);
        vec2 flat2 = vec2(o, t) / 0.245 + 0.5; float on = step(0.0, vObj.z) * smoothstep(0.15, 0.4, vObjN.z) * step(abs(flat2.x - 0.5), 0.495) * step(abs(flat2.y - 0.5), 0.495);
        float a = atan(p.z, o) / 6.28319, a1 = fract(a), a2 = fract(a + 0.5) - 0.5; a = fwidth(a1) < fwidth(a2) + 1e-3 ? a1 : a2; vec2 roll = vec2(a, (t + 0.09) / 0.36);
        float far = length(p - uInkDown * t), arm = step(0.0, vObj.x) * smoothstep(-0.072, -0.040, p.x) * smoothstep(0.108, 0.094, far) * max(smoothstep(0.036, 0.050, far), step(0.03, t))
          * step(0.004, roll.y) * step(roll.y, 0.99);
        return texture2D(uInk, uInkAt.w > 0.5 ? roll : flat2).r * (uInkAt.w > 0.5 ? arm : on);
      }`,
  /** Under the skin, not on it: the skin still shows through, and the ink goes a little blue. */
  color: `{ float ink = inked() * (1.0 - isHead); alb = mix(alb, alb * vec3(0.045, 0.060, 0.075) + vec3(0.0012, 0.0019, 0.0030), ink * 0.94); }`,
};
