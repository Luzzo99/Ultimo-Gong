// The audience: eight people in eight poses, rendered once from the game's own models into
// an atlas, then drawn as one batch of cards that clap, jump and take pictures.
import * as THREE from 'three';
import { boxerGeometry, bytes } from './mesh.js';
import { Rig, newPose } from './rig.js';
import { make, POSE } from './poses.js';
import { mulberry, shortsGeometry } from './gear.js';
import { LEAST } from './quality.js';
import { FAR } from './stage.js';

const COLS = 8, ROWS = 8, CW = 128, CH_ = 256, W = 1.35, H = 2.7, SOLE = 0.10; // metres covered by a cell; the figures on the sheet wear no shoes and end a hand above the ground: let down by so much, they stand on it
const PEOPLE = ['p_nino', 'tifosa', 'bullone', 'p_malik', 'ada', 'metronomo', 'tifosa', 'p_kenji'];
const HAIR = [0, 2, 1, 0, 1, 3, 4, 0]; // 0 short, 1 none/very short, 2 long, 3 cap, 4 bun

const base = make(null, {
  pel: [0, -0.01, 0], pelR: [0, 0, 0], spn: [0.04, 0, 0], hed: [0.02, 0, 0],
  claL: [0, 0], claR: [0, 0], hanL: [0.30, -0.62, 0.10], dirL: [0, -1, 0.15], dorL: [1, 0, 0], polL: [0.5, 0, -1],
  hanR: [-0.30, -0.62, 0.10], dirR: [0, -1, 0.15], dorR: [-1, 0, 0], polR: [-0.5, 0, -1],
});
const up = { dirL: [-0.15, 1, 0.3], dirR: [0.15, 1, 0.3], polL: [0.35, -1, -0.15], polR: [-0.35, -1, -0.15] };
const high = { polL: [1, 0.1, 0.1], polR: [-1, 0.1, 0.1], dirL: [0, 1, 0.1], dirR: [0, 1, 0.1] };
const POSES = [
  base,
  make(base, { ...up, hanL: [0.03, -0.06, 0.36], hanR: [-0.03, -0.06, 0.36] }),
  make(base, { ...up, hanL: [0.17, -0.03, 0.33], hanR: [-0.17, -0.03, 0.33] }),
  make(base, { ...up, ...high, claL: [0.8, 0], claR: [0.8, 0], hanL: [0.24, 0.66, 0.06], hanR: [-0.24, 0.66, 0.06], spn: [-0.08, 0, 0], hed: [-0.12, 0, 0] }),
  make(base, { ...up, claR: [0.8, 0], hanR: [-0.12, 0.70, 0.10], dirR: [0, 1, 0.1], polR: [-1, 0.2, 0.2], hanL: [0.16, -0.10, 0.26], spn: [0, 0.1, 0.08] }),
  make(base, { ...up, claR: [0.4, 0], hanR: [-0.22, 0.34, 0.22], polR: [-1, -0.4, 0], hanL: [0.16, -0.12, 0.26], spn: [0.05, -0.05, -0.04] }),
  make(base, { ...up, hanL: [0.08, 0.17, 0.22], hanR: [-0.08, 0.17, 0.22], polL: [0.7, -1, 0], polR: [-0.7, -1, 0], spn: [0.12, 0, 0] }),
  make(base, { ...up, hanL: [0.06, 0.20, 0.36], hanR: [-0.06, 0.20, 0.36], polL: [0.35, -1, 0], polR: [-0.35, -1, 0] }),
];

/** One of the people of the sheet, before anybody draws him: body, clothes, and the balls that make hands, hair and phone. stand(r) puts him in the pose of row r. */
export function someone(c) {
  const id = PEOPLE[c], { geometry, J } = boxerGeometry(id, 0), rig = new Rig(J), k = rig.scale, hy = J.headTop.y - J.head.y, H = HAIR[c], ball = (of, on = true) => ({ of, on, m: new THREE.Matrix4() });
  const L = ball('skin'), R = ball('skin'), hair = ball(H === 3 ? 'cloth' : 'dark', H !== 1), tail = ball(H === 3 ? 'cloth' : 'dark', H > 1), phone = ball('dark');
  const place = (o, bone, x, y, z, a, b, d) => o.m.compose(new THREE.Vector3(x, y, z).applyQuaternion(rig.q[bone]).add(rig.p[bone]), rig.q[bone], new THREE.Vector3(a, b, d));
  const stand = (r) => {
    for (const s of 'LR') { rig.plant[s].x = s === 'L' ? 0.12 : -0.12; rig.plant[s].z = 0; rig.plant[s].yaw = s === 'L' ? 0.25 : -0.25; }
    rig.solve(POSES[r].slice()).commit();
    for (const [o, s] of [[L, 'L'], [R, 'R']]) place(o, 'hand' + s, rig['kn' + s].x * 0.6, rig['kn' + s].y * 0.6, rig['kn' + s].z * 0.6, 0.045 * k, 0.05 * k, 0.045 * k);
    if (hair.on) place(hair, 'head', 0, hy * 0.62, H === 3 ? 0.012 : -0.012, 0.086 * k, hy * 0.46, 0.108 * k);
    if (H === 2) place(tail, 'head', 0, 0.0, -0.05, 0.098 * k, 0.17 * k, 0.06 * k);
    if (H === 4) place(tail, 'head', 0, hy * 1.08, -0.05, 0.045, 0.045, 0.045);
    if (H === 3) place(tail, 'head', 0, hy * 0.55, 0.12, 0.07, 0.008, 0.075);
    if ((phone.on = r === 7)) phone.m.compose(rig.anchor.fistL.clone().add(rig.anchor.fistR).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.02, 0.05)), new THREE.Quaternion(), new THREE.Vector3(0.075, 0.042, 0.01));
  };
  return { J, rig, geometry, trunks: shortsGeometry(id), balls: [L, R, hair, tail, phone], stand };
}

const LOOSE = 0.022, SLIM = 0.86, FOOT = 0.12; // how loose a shirt is; civilians are slimmer than boxers; metres of floor under the feet, in a cell
/** Where each figure stands in its cell, in 255ths: x0, y0, x1, y1 from the lowest corner. Most of a cell is empty, and an empty part of a card costs as much as a full one. They are worked out from the
 *  bodies by tools/crowd_boxes.mjs, for asking the graphics chip while the game starts would stop everything until it has drawn them; picture.test.mjs says when they have to be made again. */
const BOXES = 'OhHFvUESvrI9EcK2OBLHv0ISva44EsfIQRK+tjoQxbk/EcC9ThKxskIRvbY/EsC/ThKyrj8SwMhOErG2PxDAuTwRw71GErmyPxHAtjsSxL9GErmuOhLFyEYSubY8EMO5LBHT2T4SwcsyEc3TKhLV3D0SwsgpEtbmPhLByysQ1NE4EcPcTBK4zz4RwNY1EsTgTBK5yzcSxelMErjPNxDD1SIRyL0uEr2yJhHFtiESyb8vEr2uHhLKxy4SvbYjEMi5PxHAvEoStbFBEb61PxLAvkkStq4/EsDHShK1tj4Qwbg/EcC9ThKxskIRvbY/EsC/ThKyrj8SwMhOErG2PxDAuQ==';
/** Those numbers from the bodies themselves, `pad` points of the sheet wider than they need. */
export function reach(pad = 4) {
  const out = new Float32Array(COLS * ROWS * 4), v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let c = 0; c < COLS; c++) {
    const P = someone(c); for (let r = 0; r < ROWS; r++) {
      P.stand(r); P.rig.skeleton.update(); const B = P.rig.skeleton.boneMatrices, b = [1e9, 1e9, -1e9, -1e9], at = (x, y) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); };
      for (const g of [P.geometry, P.trunks]) { const p = g.attributes.position, n = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, part = g.attributes.part;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (!part || part.getX(i) < 0.5) v.addScaledVector(q.fromBufferAttribute(n, i), LOOSE * 1.5); let x = 0, y = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k), o = si.getComponent(i, k) * 16; if (w) { x += w * (B[o] * v.x + B[o + 4] * v.y + B[o + 8] * v.z + B[o + 12]); y += w * (B[o + 1] * v.x + B[o + 5] * v.y + B[o + 9] * v.z + B[o + 13]); } } at(x, y); } }
      for (const o of P.balls) if (o.on) { const e = o.m.elements, dx = Math.hypot(e[0], e[4], e[8]), dy = Math.hypot(e[1], e[5], e[9]); at(e[12] - dx, e[13] - dy); at(e[12] + dx, e[13] + dy); }
      const f = (u, n) => Math.min(1, Math.max(0, (u + n - 0.01) / 0.98)); // the card shows the inner 98% of its cell
      out.set([f((b[0] * SLIM) / W + 0.5, -pad / CW), f((b[1] + FOOT) / H, -pad / CH_), f((b[2] * SLIM) / W + 0.5, pad / CW), f((b[3] + FOOT) / H, pad / CH_)], (r * COLS + c) * 4);
    }
    P.geometry.dispose(); P.trunks.dispose(); P.rig.skeleton.dispose();
  }
  return out;
}
/** The same, as they are written above. */
export const boxes = () => Float32Array.from(bytes(BOXES), (v) => v / 255);

let atlas = null;
/** The sheet with everybody on it; its `boxes`: where each figure stands in its cell. */
export function crowdAtlas(renderer) {
  if (atlas) return atlas; const w = CW * LEAST.half, h = CH_ * LEAST.half;
  const rt = new THREE.WebGLRenderTarget(COLS * w, ROWS * h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); // only while they are drawn: it has a depth, as heavy as the sheet itself, that nobody needs afterwards
  const mat = (zone, fixed) => new THREE.ShaderMaterial({
    uniforms: { uZone: { value: zone }, uFix: { value: fixed ? 1 : 0 }, uWrist: { value: 0 }, uTop: { value: 0 } }, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      ${fixed ? '' : 'attribute float part;'} varying vec3 vN; varying float vP; uniform float uWrist, uTop;
      void main(){
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <beginnormal_vertex>
        ${fixed ? 'vP = position.y > uWrist ? 0.5 : 0.0;' : `vP = part > 0.5 || position.y > uTop ? 1.0 : position.y < uWrist ? 0.0 : 0.5; if (vP < 0.6) transformed += normal * ${LOOSE} * (1.0 + 0.5 * sin(position.y * 60.0 + position.x * 31.0));`}
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0); }`,
    fragmentShader: `varying vec3 vN; varying float vP; uniform float uZone, uFix;
      void main(){ vec3 n = normalize(gl_FrontFacing ? vN : -vN);
        float k = 0.18 + 0.62 * max(0.0, dot(n, normalize(vec3(0.35, 0.75, 0.6)))) + 0.2 * max(0.0, n.z);
        float rim = pow(1.0 - max(0.0, n.z), 2.2) * (0.35 + 0.65 * max(0.0, n.y * 0.7 + 0.3));
        gl_FragColor = vec4(k, rim, uFix > 0.5 ? uZone : vP, 1.0); }`,
  });
  const cam = new THREE.OrthographicCamera(-W / 2 / SLIM, W / 2 / SLIM, H - FOOT, -FOOT, 0.1, 20);
  cam.position.set(0, 0, 8);
  const old = { t: renderer.getRenderTarget(), c: renderer.getClearColor(new THREE.Color()), a: renderer.getClearAlpha(), s: renderer.autoClear };
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.autoClear = false;
  const junk = [], ball = new THREE.SphereGeometry(1, 12, 10);
  PEOPLE.forEach((id, c) => {
    const { J, rig, geometry, trunks, balls, stand } = someone(c), scene = new THREE.Scene(), body = mat(0), slacks = mat(0, true), M = { cloth: mat(0, true), dark: mat(0.02, true), skin: mat(1, true) };
    body.uniforms.uTop.value = J.neck.y + 0.015; body.uniforms.uWrist.value = J.pelvis.y + 0.02;
    slacks.uniforms.uFix.value = 0; slacks.uniforms.uWrist.value = J.pelvis.y + 0.02; // the waistband belongs to the shirt: one straight hem
    const add = (g, m) => { const s = new THREE.SkinnedMesh(g, m); s.bindMode = THREE.DetachedBindMode; s.bind(rig.skeleton, new THREE.Matrix4()); s.frustumCulled = false; scene.add(s); return s; };
    add(geometry, body); add(trunks, slacks);
    const props = balls.map((b) => { const o = new THREE.Mesh(ball, M[b.of]); o.matrixAutoUpdate = false; scene.add(o); return o; });
    POSES.forEach((P, r) => {
      stand(r); props.forEach((o, i) => { o.visible = balls[i].on; o.matrix.copy(balls[i].m); o.matrixWorld.copy(o.matrix); });
      rt.viewport.set(c * w, r * h, w, h);
      rt.scissor.set(c * w, r * h, w, h);
      rt.scissorTest = true;
      renderer.setRenderTarget(rt);
      renderer.clearDepth();
      renderer.render(scene, cam);
    });
    junk.push(geometry, trunks, body, slacks, ...Object.values(M));
    rig.skeleton.dispose();
  });
  atlas = new THREE.WebGLRenderTarget(COLS * w, ROWS * h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 2, depthBuffer: false }); atlas.boxes = boxes();
  { // the finished sheet
    const flat = new THREE.Scene(), all = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: rt.texture } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D tSrc; void main(){ gl_FragColor = texelFetch(tSrc, ivec2(gl_FragCoord.xy), 0); }' });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), all); quad.frustumCulled = false; flat.add(quad); renderer.setRenderTarget(atlas); renderer.render(flat, new THREE.Camera()); junk.push(rt, all, quad.geometry);
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(old.c, old.a);
  renderer.autoClear = old.s;
  renderer.setRenderTarget(old.t);
  junk.forEach((o) => o.dispose());
  ball.dispose();
  return atlas;
}

const SHIRTS = ['#7a2f2a', '#2f4f6b', '#2b2e36', '#38523c', '#6c7480', '#4b3a63', '#8f4a20', '#1c1e24', '#9aa3ad', '#6d1f33', '#1f5a5c', '#33415c', '#2a2320', '#7d6a22'];
const SKINS = ['#d2a184', '#8a5a40', '#c48d6b', '#5e3d2b', '#e0b498', '#a87150'];

const hsl = {};
/** One shirt among those of a hall: washed more or less, a little darker or lighter, and never of the colour of skin, for nobody comes bare-chested. */
export function cloth(c, r) {
  c.getHSL(hsl, THREE.SRGBColorSpace); let h = hsl.h + (r() - 0.5) * 0.05, s = hsl.s * (0.55 + r() * 0.55); const l = Math.min(0.92, hsl.l * (0.72 + r() * 0.46)); h -= Math.floor(h);
  if (h > 0.01 && h < 0.13 && l > 0.14) s = s > 0.5 ? Math.max(0.86, s) : s * 0.22; return c.setHSL(h, s, l, THREE.SRGBColorSpace);
}

/** look: colours and seed (see arena.js); heads: [colour, share of the people] a lamp on the forehead; old: the colour of the hair of those who have it no longer dark; most: how far they let themselves go, 1 = all on their feet. */
export class Crowd {
  constructor(renderer, look = {}) {
    this.at = []; this.seats = []; this.sit = 0; // seats: x, y, z and width of each
    this.r = mulberry(look.seed || 9);
    this.look = look;
    this.renderer = renderer;
    this.hype = 0.12; this.level = 0.12; this.t = 0; this.lens = []; this.wait = 1; this.luck = mulberry((look.seed || 9) + 70); // the flashes: see flash()
  }
  /** role: 1 = photographer, 2 = sits at a table, 3 = sits in the hall; they never jump. */
  person(x, y, z, k = 1, role = 0) { if ((!role || role === 3) && this.away(x, z)) return; this.at.push([x, y, z, k * (0.92 + this.r() * 0.15), role]); }
  /** Places taken by the television platforms and the steps of the two corners. */
  away(x, z) { const R = Math.hypot(x, z), a = Math.atan2(x, z), near = (b, w) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * R < w; return !!this.look.wash && ((R < 9.2 && R > 6.2 && (near(Math.PI * 0.62, 1.15) || near(-Math.PI * 0.42, 1.15))) || (R < 6.9 && (near(Math.PI / 4, 0.9) || near(-Math.PI * 0.75, 0.9)))); }
  /** Judges and press at the tables, photographers with their elbows on the apron. */
  ringside() {
    const F = -1.05, turn = (ry, x, z, y, role) => { const c = Math.cos(ry), s = Math.sin(ry); this.person(x * c + z * s, y, z * c - x * s, 1, role); };
    for (const [ry, x, w] of [[0, -1.3, 3.0], [Math.PI, 0.6, 3.4], [Math.PI / 2, 0.9, 2.6], [-Math.PI / 2, -0.7, 2.6]]) for (let i = 0, n = Math.round(w / 0.85); i < n; i++) turn(ry, x + ((i + 0.5) / n - 0.5) * w, -5.08, F - 0.42, 2);
    for (let q = 0; q < 4; q++) for (const x of [-2.6, 1.9, 2.55, q % 2 ? -1.9 : 0.9]) turn((q * Math.PI) / 2, x + (this.r() - 0.5) * 0.2, -3.92 - this.r() * 0.1, F - 0.10 * this.r(), 1);
    this.sit = 1;
  }
  /** Rows of people on an arc around the ring. After ringside(), or where `sit` is set (2: there is a row in front of the first one too), there are chairs behind them, each row a part of a chair farther on than the one before; some of those who have a row in front stay in theirs. */
  arc(r0, r1, step, y, rise, from = 0, to = Math.PI * 2, gap = 0.62) {
    let row = 0; const sit = this.sit; this.sit = 0;
    for (let r = r0; r <= r1 + 1e-6; r += step, row++) for (let a = from + this.r() * 0.05 + (((row * 0.27) % 1) * gap) / r; a < to; a += gap / r) {
      if (sit) { const sq = this.look.round ?? 1.10, m = (r + step * 0.52) * (1 + (sq - 1) * Math.abs(Math.sin(2 * a))), x = Math.cos(a) * m, z = Math.sin(a) * m; if (!this.away(x, z)) this.seats.push([x, y + row * rise, z, gap]); }
      if (this.r() < (this.look.empty ?? 0.06)) continue;
      const q = r + (this.r() - 0.5) * step * 0.5, b = a + (this.r() - 0.5) * 0.12 / r;
      // Rounded square, so nobody stands on the apron.
      const c = Math.cos(b), s = Math.sin(b), sq = this.look.round ?? 1.10, m = 1 + (sq - 1) * Math.abs(Math.sin(2 * b));
      const down = sit && (row > 0 || sit > 1) && this.r() < 0.38; this.person(c * q * m, y + row * rise - (down ? 0.42 : 0), s * q * m, 1, down ? 3 : 0);
    }
  }
  /** A straight line of people. */
  row(x0, z0, x1, z1, y, gap = 0.6) { const L = Math.hypot(x1 - x0, z1 - z0); for (let d = this.r() * gap; d < L; d += gap * (0.85 + this.r() * 0.4)) { if (this.r() < 0.08) continue; const k = d / L; this.person(x0 + (x1 - x0) * k + (this.r() - 0.5) * 0.1, y, z0 + (z1 - z0) * k + (this.r() - 0.5) * 0.1); } }

  /** Place, seed and colours of everybody, from the nearest to the ring to the farthest: whoever stands in front is drawn first, and what he covers is not drawn at all.
   *  Who is who is decided from the farthest on, as it always was: they are the same people in the same places. */
  people() {
    const n = this.at.length, r = this.r, shirts = this.look.shirts || SHIRTS, P = new Float32Array(n * 4), S = new Float32Array(n * 4), A = new Float32Array(n * 3), B = new Float32Array(n * 3), c = new THREE.Color();
    this.at.sort((a, b) => Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2]));
    this.at.forEach((a, k) => { const i = n - 1 - k;
      P.set(a.slice(0, 4), i * 4); S.set(a[4] === 3 ? [Math.floor(r() * COLS), 1, r(), r() * 0.61] : a[4] ? [Math.floor(r() * COLS), 2, r(), a[4] === 1 ? 0.7 : r() * 0.45] : [Math.floor(r() * COLS), r(), r(), r()], i * 4);
      c.set(a[4] === 1 ? '#1b1c20' : a[4] === 2 ? (k % 2 ? '#20242e' : '#e4ded0') : shirts[Math.floor(r() * shirts.length)]); if (a[4] !== 1 && a[4] !== 2) cloth(c, r); // no two shirts are from the same shop
       A.set([c.r, c.g, c.b], i * 3);
      c.set(SKINS[Math.floor(r() * SKINS.length)]); B.set([c.r, c.g, c.b], i * 3);
    });
    this.lens = []; for (let i = 0; i < n; i++) if (S[i * 4 + 3] >= 0.62 && S[i * 4 + 3] < 0.84) this.lens.push(i); // those who hold a camera before their eyes
    return { n, P, S, A, B };
  }

  build() {
    const g = new THREE.InstancedBufferGeometry(), L = this.look, { n, P, S, A, B } = this.people();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(S, 4));
    g.setAttribute('iShirt', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('iSkin', new THREE.InstancedBufferAttribute(B, 3));
    g.instanceCount = n;
    const sheet = crowdAtlas(this.renderer);
    this.u = {
      tMap: { value: sheet.texture }, uBox: { value: sheet.boxes }, uT: { value: 0 }, uHype: { value: 0 }, uPop: { value: new THREE.Vector2(-1, 0) }, uHeads: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uDim: { value: 1 }, uOn: { value: 1e3 }, uNear: { value: 0 }, // uOn: those who sit beyond z = -uOn are still in the dark; uNear: metres from the lens within which they are only black shapes
      uKey: { value: new THREE.Color(L.key || '#ffb469').multiplyScalar(L.keyK ?? 0.55) }, uAmb: { value: new THREE.Color(L.amb || '#1b2a3a') }, uRim: { value: new THREE.Color(L.rim || '#ff9a4a').multiplyScalar(L.rimK ?? 0.9) },
      uFog: { value: new THREE.Color(L.fog || '#000') }, uWashA: { value: new THREE.Color(L.wash ? L.wash[0] : '#000') }, uWashB: { value: new THREE.Color(L.wash ? L.wash[1] : '#000') }, uFade: { value: new THREE.Vector2(...(L.fade || [6, 18])) },
      ...(L.heads ? { uHead: { value: new THREE.Color(L.heads[0]).multiplyScalar(9) }, uShare: { value: L.heads[1] } } : {}), ...(L.old ? { uOld: { value: new THREE.Color(L.old) } } : {}),
    };
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, defines: { ...(L.heads ? { HEADS: 1 } : {}), ...(L.old ? { OLD: 1 } : {}) }, alphaToCoverage: true, toneMapped: false, ...FAR.solid,
      vertexShader: `attribute vec4 iPos, iSeed; attribute vec3 iShirt, iSkin; uniform vec4 uBox[${COLS * ROWS}]; uniform float uT, uHype, uOn; uniform vec2 uPop; uniform vec4 uHeads[2]; varying vec2 vUv, vLoc; varying vec3 vShirt, vSkin, vW; varying float vD, vF, vK, vOn; uniform vec3 uWashA, uWashB;
        #ifdef HEADS
        uniform float uShare; varying float vH;
        #endif
        #ifdef OLD
        varying float vO;
        #endif
        float h1(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
        void main(){
          float e = step(iSeed.y, uHype), t = uT + iSeed.z * 20.0, rate = 3.2 + iSeed.w * 1.6;
          float calm = iSeed.w < 0.30 ? (fract(iSeed.w * 61.0) < 0.22 ? 5.0 : 0.0) : iSeed.w < 0.62 ? (fract(iSeed.w * 43.0) < 0.35 ? 0.0 : 1.0 + step(0.5, fract(t * rate * 0.5))) : iSeed.w < 0.84 ? 7.0 : 6.0;
          float wild = iSeed.z < 0.36 ? 3.0 : iSeed.z < 0.72 ? 4.0 + step(0.5, fract(t * rate * 0.55)) : 1.0 + step(0.5, fract(t * rate));
          float row = mix(calm, wild, e);
          float jump = abs(sin(t * rate * 1.55)) * 0.16 * e * smoothstep(0.35, 0.95, uHype) + sin(t * 1.7) * 0.012;
          vec4 bx = uBox[int(row + 0.5) * ${COLS} + int(iSeed.x + 0.5)]; float turn = iSeed.z > 0.5 ? 1.0 : -1.0; vec2 at = mix(bx.xy, bx.zw, vec2(0.5 + (uv.x - 0.5) * turn, uv.y)), q = vec2((at.x - 0.5) * turn, at.y); // the card is as large as the figure on it; half of them are seen in a mirror, and still face us
          vec3 to = cameraPosition - iPos.xyz; to.y = 0.0; to = normalize(to); vec3 rt = vec3(to.z, 0.0, -to.x);
          float own = fract(iSeed.z * 37.0 + iSeed.w * 11.0), lean = sin(t * 0.8) * 0.05 * (0.4 + e) + (own - 0.5) * 0.11;
          vec3 p = iPos.xyz + rt * (q.x * ${W.toFixed(2)} + lean * q.y) * iPos.w + vec3(0.0, (q.y * ${H.toFixed(2)} - 0.12 - ${SOLE.toFixed(2)}) * iPos.w + jump, 0.0);
          vLoc = at; vUv = (vec2(iSeed.x, row) + vec2(0.01) + at * 0.98) / vec2(${COLS}.0, ${ROWS}.0);
          vShirt = iShirt; vSkin = iSkin; vK = 0.75 + 0.5 * iSeed.w;
          vOn = clamp(uOn + iPos.z, 0.0, 1.0) * (1.0 - 0.9 * smoothstep(0.0, 0.35, dot(to.xz, iPos.xz) / length(iPos.xz))); // whoever stands between the lens and the ring looks at the ring: we see a dark shape from behind, and not his face
          #ifdef HEADS
          vH = step(iSeed.y, 1.0) * step(fract(iSeed.y * 7.3 + iSeed.z), uShare) * (0.5 + 0.5 * iSeed.w);
          #endif
          #ifdef OLD
          vO = step(iSeed.y, 1.0) * step(row, 6.5); // not those who hold a camera before their eyes
          #endif
          // Pools of coloured light that wander over the people, like the beams above them.
          float pa = sin(iPos.x * 0.55 + uT * 0.62) * sin(iPos.z * 0.50 - uT * 0.47), pb = sin(iPos.x * 0.43 - uT * 0.53 + 2.0) * sin(iPos.z * 0.61 + uT * 0.41); vW = (uWashA * smoothstep(0.25, 0.9, pa) + uWashB * smoothstep(0.25, 0.9, pb)) * (0.8 + uHype);
          vec4 mv = viewMatrix * vec4(p, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv;
          // One photographer at a time, see update(); and never behind the faces of the two in the ring (written out, and not in a loop: ground.js says why).
          vF = abs(float(gl_InstanceID) - uPop.x) < 0.5 ? uPop.y * step(6.5, row) : 0.0;
          if (vF > 0.0) { ${[0, 1].map((i) => `if (uHeads[${i}].w > 0.0) { vec4 h = projectionMatrix * viewMatrix * vec4(uHeads[${i}].xyz, 1.0); vec2 d = (h.xy / h.w - gl_Position.xy / gl_Position.w) * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0); if (h.w > 0.0 && dot(d, d) < 0.12) vF = 0.0; }`).join(' ')} } }`,
      fragmentShader: `uniform sampler2D tMap; uniform vec3 uKey, uAmb, uRim, uFog; uniform vec2 uFade; uniform float uDim, uNear; varying vec2 vUv, vLoc; varying vec3 vShirt, vSkin, vW; varying float vD, vF, vK, vOn;
        #ifdef HEADS
        uniform vec3 uHead; varying float vH;
        #endif
        #ifdef OLD
        uniform vec3 uOld; varying float vO;
        #endif
        void main(){ vec4 t = texture2D(tMap, vUv, 0.4); float a = smoothstep(0.35, 0.65, t.a); if (a < 0.02) discard; t.rgb /= max(t.a, 0.35);
          float skin = smoothstep(0.62, 0.92, t.b);
          vec3 c = mix(mix(vec3(0.020, 0.019, 0.024), vShirt * 0.60, smoothstep(0.10, 0.40, t.b)), vSkin * 0.62, skin);
          #ifdef OLD
          c = mix(c, uOld * smoothstep(0.74, 1.16, vK), vO * (1.0 - smoothstep(0.05, 0.12, t.b)) * smoothstep(0.58, 0.61, vLoc.y)); // what is dark above the shoulders is hair
          #endif
          float low = smoothstep(0.10, 0.62, vLoc.y);
          vec3 l = c * (uAmb + (uKey + vW) * t.r * t.r * 1.5 * low) * vK + (uRim + vW * 0.8) * t.g * (0.35 + c) * low;
          l = mix(l, uFog, smoothstep(uFade.x, uFade.y, vD)) * uDim * vOn * smoothstep(uNear * 0.4 - 0.001, uNear, vD);
          vec2 f = (vLoc - vec2(0.5, 0.665)) * vec2(1.0, 2.0); l += vec3(1.0, 0.97, 0.9) * vF * 9.0 * exp(-dot(f, f) * 700.0);
          #ifdef HEADS
          vec2 q = (vLoc - vec2(0.5, 0.738)) * vec2(1.0, 2.0); l += uHead * vH * uDim * exp(-dot(q, q) * 2600.0);
          #endif
          gl_FragColor = vec4(l, a); }`,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    return this.mesh;
  }
  cheer(k) { this.hype = Math.min(this.look.most ?? 1, Math.max(this.hype, k)); }
  update(dt, calm = 0.14) {
    this.t += dt;
    this.hype += (calm - this.hype) * (1 - Math.exp(-dt * 0.45));
    this.level += (this.hype - this.level) * (1 - Math.exp(-dt * (this.hype > this.level ? 9 : 2.5)));
    this.u.uT.value = this.t; this.u.uHype.value = this.level; this.flash(dt);
  }
  /** The photographers: one flash after the other, more of them when something happens, never more than two a second in the whole hall. */
  flash(dt) {
    const p = this.u.uPop.value; p.y = p.y > 0.05 ? p.y * Math.exp(-dt * 26) : 0; if ((this.wait -= dt) > 0 || !this.lens.length) return;
    const r = this.luck; p.set(this.lens[Math.floor(r() * this.lens.length)], 1); this.wait = 0.5 + (r() * (2.6 - 2.1 * Math.min(1, this.level))) / (this.look.flash ?? 1);
  }
  /** Who stands in the ring: his head hides no flash, and no flash shines behind it. */
  faces(rigs) { this.u.uHeads.value.forEach((h, i) => { const q = rigs && rigs[i]; if (q) h.set(q.p.head.x, q.p.head.y + 0.08, q.p.head.z, 1); else h.w = 0; }); }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
