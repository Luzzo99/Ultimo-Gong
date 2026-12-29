// The places: ring, the three arenas of home and the gym; those of the world tour are in halls.js. Scenery is built from simple shapes with baked
// light (see kit.js); only the ring and the boxers are lit in real time.
import * as THREE from 'three';
import { Kit, TEX, detailLayers } from './kit.js';
import { Crowd } from './crowd.js';
import { mulberry } from './gear.js';
import { air, blot, canvasTex, card, F, fire, neon, poster } from './scenery.js';
import { GYMS, HALLS } from './halls.js';
import { PALACE } from './palace.js';
import { FAR, letGo } from './stage.js';
import { groundMaterial, groundTrack, Shade } from './ground.js';
import { BOUNCE, ORDER, SHADE } from './quality.js';
import { shadowMap } from './shade.js';
import { Beams, Boards, chairs, CLOTHS, prints, ringside, riser, sheet, SPONSORS, tower, truss, TRUSS } from './venue.js';

const PI = Math.PI;
export const HALF = 3.05;      // ropes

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
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowBlur = 1.6 * k0; // paint that has sunk into cloth has no sharp edge
    // The corners in the colours of the two boxers, the sponsors along the sides.
    for (const [x, y, c] of [[w, w, R.pads[0]], [0, 0, R.pads[1]]]) { g.save(); g.translate(x, y); g.rotate(x ? 0 : PI); g.globalAlpha = 0.85; g.fillStyle = g.shadowColor = c; g.beginPath(); g.moveTo(-98, -98); g.lineTo(-250, -98); g.lineTo(-98, -250); g.fill(); g.restore(); }
    for (let i = 0; i < 4; i++) { g.save(); g.translate(w / 2, w / 2); g.rotate((i * PI) / 2); g.globalAlpha = 0.80; g.fillStyle = g.shadowColor = R.line; g.font = `42px ${font}`; g.fillText(SPONSORS[(i * 2 + (i > 2 ? 1 : 0)) % 6], i % 2 ? 60 : -60, 366, 330); g.restore(); }
    g.save(); g.translate(w / 2, w / 2); g.rotate(-PI / 4);
    g.globalAlpha = 0.9; g.fillStyle = g.shadowColor = R.line; g.beginPath(); g.arc(0, 0, 214, 0, 7); g.fill();
    g.fillStyle = g.shadowColor = R.mat; g.beginPath(); g.arc(0, 0, 204, 0, 7); g.fill();
    g.fillStyle = g.shadowColor = R.line; g.beginPath(); g.arc(0, 0, 146, 0, 7); g.fill(); if (R.open) { g.fillStyle = R.mat; g.beginPath(); g.arc(0, 0, 141, 0, 7); g.fill(); g.fillStyle = R.line; } // open: gold letters on the black mat
    g.font = `46px ${font}`; arcText(g, R.words[0], 0, 0, 175, -PI / 2, 0.165); arcText(g, R.words[1], 0, 0, 175, PI / 2, 0.165, true);
    g.fillStyle = g.shadowColor = R.open ? R.line : R.mat; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `118px ${font}`; g.fillText('OATH', 0, 8);
    g.globalAlpha = 1; g.restore();
    g.shadowBlur = 0;
    // Where people step the paint has gone thin; soles that turned have left short arcs of rubber, more of them towards the middle; then sweat and old stories.
    const bare = new THREE.Color(R.mat).getStyle().replace('rgb(', 'rgba(').replace(')', ''), spot = () => { const a = rnd() * PI * 2, d = w * 0.36 * Math.sqrt(rnd()) * (0.55 + 0.45 * rnd()); return [w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d]; };
    const skid = (c, k, n, wide) => { const [x, y] = spot(), r = 9 + rnd() * 24, a = rnd() * 6.28, q = 0.15 + rnd() * 0.45; for (let i = 0; i < n; i++) { const p = r + (i - n / 2) * wide * 1.5 + rnd() * wide, t = a + (rnd() - 0.5) * 0.3, e = q * (0.4 + rnd() * 0.6); g.strokeStyle = `${c},${k * (0.4 + rnd() * 0.6)})`; g.lineWidth = wide * (0.5 + rnd() * 0.7); g.beginPath(); g.arc(x, y, p, t - e, t + e); g.stroke(); } }; // the threads of a sole, side by side
    g.lineCap = 'round'; for (let i = 0; i < 70; i++) blot(g, ...spot(), 10 + rnd() * 34, bare.slice(5), 0.05 + rnd() * 0.06);
    for (let i = 0; i < 130; i++) skid(bare, 0.05 + rnd() * 0.11, 3 + Math.floor(rnd() * 4), 0.7 + rnd() * 0.7);
    for (let i = 0; i < 170; i++) skid('rgba(30,24,20', 0.05 + rnd() * 0.12, 1 + Math.floor(rnd() * 4), 0.7 + rnd() * 0.9);
    g.lineCap = 'butt';
    // The weave itself is told by the shader, and is gone a few steps away. From there on a cloth is told by its thick threads, some paler and some darker than the others, through the paint as well.
    for (let i = 0; i < 9000; i++) { const l = 5 + rnd() * rnd() * 62, t = 0.5 + rnd() * 0.6, x = 60 + rnd() * (w - 120), y = 60 + rnd() * (w - 120), k = 0.016 + rnd() * 0.034; g.fillStyle = rnd() < 0.5 ? `rgba(255,250,240,${k.toFixed(3)})` : `rgba(24,18,14,${(k * 1.5).toFixed(3)})`; if (i % 2) g.fillRect(x, y, Math.min(l, w - 60 - x), t); else g.fillRect(x, y, t, Math.min(l, w - 60 - y)); }
    for (let i = 0; i < 60; i++) blot(g, w * (0.2 + rnd() * 0.6), w * (0.2 + rnd() * 0.6), 8 + rnd() * 26, '46,36,30', 0.10);
    for (let i = 0; i < 26; i++) { const x = w * (0.15 + rnd() * 0.7), y = w * (0.15 + rnd() * 0.7), r = 1.5 + rnd() * 5; blot(g, x, y, r * 2, '66,58,50', 0.17); for (let j = 0; j < 4; j++) blot(g, x + (rnd() - 0.5) * r * 7, y + (rnd() - 0.5) * r * 7, r * (0.3 + rnd() * 0.5), '66,58,50', 0.17); } // water and dust that have dried: grey, or it is blood
  }, true, true); // the canvas is the nearest thing there is, and stays whole
  map.anisotropy = 8;
  const floorMat = groundMaterial(map), top = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 7.1), floorMat);
  top.rotation.x = -PI / 2; top.receiveShadow = true; const wu = floorMat.userData.u; wu.uWeave.value = 1; [[2.15, 2.2, 0.62, 1], [-2.25, -2.05, 0.55, 1], [-0.9, 1.35, 0.42, 0.7]].forEach((q, i) => wu.uDamp.value[i].set(...q)); // water: in the two corners where they sit, and where somebody has been down
  const sh = prints(R, R.side), P0 = HALF + 0.17, pad = (i, x, z) => ['pad' + i, 0.27, 1.22, x * (P0 - 0.0525), 0.88, z * (P0 - 0.0525), Math.atan2(-x, -z)];
  const sheetGeo = sheet([['skirt0', 7.1, 1.05, 0, F / 2, 3.55, 0], ['skirt1', 7.1, 1.05, 3.55, F / 2, 0, PI / 2], ['skirt0', 7.1, 1.05, 0, F / 2, -3.55, PI], ['skirt1', 7.1, 1.05, -3.55, F / 2, 0, -PI / 2], pad(0, 1, 1), pad(1, -1, -1), pad(2, 1, -1), pad(3, -1, 1), ...(A.side ? A.cloths || CLOTHS : [])], sh.at);
  const sheetMat = new THREE.MeshStandardMaterial({ map: sh.t, roughness: 0.72 }), printed = new THREE.Mesh(sheetGeo, sheetMat); printed.receiveShadow = true;
  group.add(top, printed); top.renderOrder = ORDER.floor;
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
  frame.receiveShadow = true; frame.renderOrder = printed.renderOrder = ORDER.ring;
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

// ---- Porto Vecchio: a dock hangar at night --------------------------------------------------
function porto(k, add, P) {
  const { so = '#ff9540', teal = '#3fd6cf', floor = '#5d6466', wall = '#55686b', top = '#4b5c5f', roof = '#20292c', lamps = 1, sky = ['#04141c', '#0c3b45', '#3f6d66', '#d98a45'], water = ['#3a4c46', '#0d2f35', '#03090c'], dawn = false, sign = 'PORTO VECCHIO', glow = '#ff7a2c' } = P || {}, r = mulberry(5);
  k.plane(46, 46, floor, { rx: -PI / 2, y: F, tex: TEX.concrete, tile: [14, 14], seg: 1.2 });
  // Shell: corrugated walls, open gate towards the harbour (-z).
  for (const s of [1, -1]) k.plane(34, 10, wall, { x: 14 * s, y: F + 5, ry: -s * PI / 2, tex: TEX.metal, tile: [17, 3], seg: 1.5 });
  k.plane(28, 10, wall, { z: 16, y: F + 5, ry: PI, tex: TEX.metal, tile: [14, 3], seg: 1.5 });
  for (const s of [1, -1]) k.plane(6, 10, wall, { x: s * 11, z: -15, y: F + 5, tex: TEX.metal, tile: [3, 3] });
  k.plane(16, 2.6, top, { z: -15, y: F + 8.7, tex: TEX.metal, tile: [8, 1] });
  k.box(17, 0.4, 0.4, '#c9952b', { z: -14.9, y: F + 7.4, tex: TEX.plain, seg: 1 });
  k.plane(30, 34, roof, { rx: PI / 2, y: F + 10, tex: TEX.metal, tile: [15, 6], seg: 2 });
  // Roof trusses and high-bay lamps.
  for (let z = -13; z <= 14; z += 4.5) {
    k.box(28, 0.2, 0.2, '#39474a', { y: F + 8.0, z, seg: 1.5 }); k.box(28, 0.2, 0.2, '#39474a', { y: F + 9.3, z, seg: 1.5 });
    for (let x = -13; x < 13; x += 2) { k.bar([x, F + 8, z], [x + 1, F + 9.3, z], 0.10, '#39474a'); k.bar([x + 1, F + 9.3, z], [x + 2, F + 8, z], 0.10, '#39474a'); }
  }
  for (const x of [-9, -3.4, 3.4, 9]) for (const z of [-9.5, -3.2, 3.2, 9.5]) {
    k.cyl(0.02, 0.02, 1.4, '#22282a', { x, y: F + 7.4, z, n: 5 }); k.cyl(0.10, 0.42, 0.40, '#2c3436', { x, y: F + 6.6, z, open: true, n: 16 });
    k.ball(0.17, so, { x, y: F + 6.45, z, glow: 9 });
    k.lamp(x, F + 6.2, z, so, (Math.abs(x) + Math.abs(z) < 8 ? 7 : 13) * lamps, { dir: [0, -1, 0], cone: 0.05, wrap: 0.35 });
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
    const s = g.createLinearGradient(0, 0, 0, h * 0.66); [0, 0.55, 0.86, 1].forEach((at, i) => s.addColorStop(at, sky[i])); g.fillStyle = s; g.fillRect(0, 0, w, h * 0.66);
    if (dawn) { blot(g, w * 0.55, h * 0.60, 430, '255,196,130', 0.85); blot(g, w * 0.55, h * 0.60, 130, '255,236,200', 0.95); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(w * 0.55, h * 0.60, 42, 0, 7); g.fill(); for (let i = 0; i < 9; i++) blot(g, r() * w, h * (0.12 + r() * 0.3), 90 + r() * 120, '255,170,140', 0.16); } else { blot(g, w * 0.60, h * 0.23, 150, '190,230,220', 0.55); g.fillStyle = '#e6efe0'; g.beginPath(); g.arc(w * 0.60, h * 0.23, 21, 0, 7); g.fill(); }
    for (let i = 0; i < (dawn ? 0 : 80); i++) { g.fillStyle = `rgba(210,240,235,${r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.38, 1.6, 1.6); }
    g.fillStyle = '#06161b'; for (let x = 0; x < w; x += 18 + r() * 40) { const H = 12 + r() * 46; g.fillRect(x, h * 0.66 - H, 14 + r() * 50, H); }
    for (let i = 0; i < 240; i++) { g.fillStyle = r() > 0.35 ? 'rgba(255,176,84,.9)' : 'rgba(150,235,225,.8)'; g.fillRect(r() * w, h * (0.60 + r() * 0.055), 2, 2); }
    const crane = (x, y, S, f) => { g.save(); g.translate(x, y); g.scale(f * S, S); g.strokeStyle = '#041014'; g.lineWidth = 9; g.beginPath(); for (const [a, b, c, d] of [[-34, 0, -26, -210], [34, 0, 26, -210], [-32, -90, 32, -90], [-26, -210, 26, -210], [-90, -214, 250, -214], [0, -214, 0, -300], [0, -300, 246, -216], [0, -300, -88, -216], [-30, -90, 30, 0], [30, -90, -30, 0]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); g.fillStyle = '#041014'; g.fillRect(-90, -236, 56, 30); g.lineWidth = 2; g.beginPath(); g.moveTo(170, -214); g.lineTo(170, -110); g.stroke(); g.fillRect(142, -112, 56, 24); g.fillStyle = '#ff3b28'; for (const [a, b] of [[0, -304], [248, -220]]) { g.beginPath(); g.arc(a, b, 5, 0, 7); g.fill(); } g.restore(); };
    crane(w * 0.40, h * 0.665, 1.02, 1); crane(w * 0.70, h * 0.665, 0.86, -1); crane(w * 0.18, h * 0.665, 0.62, 1); crane(w * 0.90, h * 0.665, 0.7, -1);
    const q = g.createLinearGradient(0, h * 0.66, 0, h); q.addColorStop(0, water[0]); q.addColorStop(0.25, water[1]); q.addColorStop(1, water[2]); g.fillStyle = q; g.fillRect(0, h * 0.66, w, h * 0.34);
    for (let i = 0; i < 420; i++) { const y = h * (0.665 + r() ** 1.6 * 0.3), W = 8 + (y - h * 0.66) * 0.5; g.fillStyle = r() > 0.4 ? `rgba(255,160,80,${0.08 + r() * 0.28})` : `rgba(140,230,220,${0.06 + r() * 0.2})`; g.fillRect(r() * w, y, W * (0.4 + r()), 1.6); }
  }, { dim: 0.55 });
  sea.position.set(0, F + 7, -34); add(sea);
  const n1 = neon(sign, glow, 1.7, { font: 'Oath Block' }); n1.position.set(0, F + 7.4, 15.8); n1.rotation.y = PI; add(n1); k.lamp(0, F + 6.6, 14.5, glow, 9);
  for (const s of [1, -1]) { const b = card(1.7, 3.6, 384, (g, w, h) => poster(g, w, h, s > 0 ? '#e0762f' : '#2ba7a0', '#e8c77a', ['NOTTE', 'DI BOXE'], ['OATH OF THE RING PRESENTA', 'MOLO DI LEVANTE'], r), { dim: 0.35 }); b.position.set(s * 8.4, F + 5.6, -13.8); b.rotation.y = -s * 0.5; add(b); }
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
  for (const s of [1, -1]) { string([s * 7.2, F + 7.3, -13], [s * 7.2, F + 7.3, 13], 0.5, 40); string([s * 7.2, F + 7.2, -8], [s * 0.6, F + 7.9, 8], 1.1, 26); } // over the arches: the camera comes down under them, see entrance.js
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
function teatro(k, add, P) {
  const { gold = '#d9a441', red = '#7d1222', cream = '#d8c39a', warm = '#ffd9a0', floor = '#6a1420', box = '#4c0e18', under = '#7a5a36', wing = '#5a0f1c', rail = '#8e1a2a', drape = '#9c1a2c', sign = 'TEATRO IMPERIALE', dome: shade = 0.34 } = P || {};
  k.plane(46, 46, floor, { rx: -PI / 2, y: F, tex: TEX.plain, tile: [8, 8], seg: 1.2 });
  const A0 = -PI * 0.5 + 0.62, A1 = PI * 1.5 - 0.62, n = 60; // open towards -z: the stage
  const ringWall = (r0, r1, y0, y1, color, o = {}) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, true, PI / 2 - A1, A1 - A0); const N = g.attributes.normal; if (!o.out) for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); return k.add(g, color, { y: (y0 + y1) / 2, tile: [o.t || 40, o.v || 1], ...o }); };
  const slab = (r0, r1, y, color, down) => { const g = new THREE.RingGeometry(r0, r1, n, 1, A0, A1 - A0); k.add(g, color, { y, rx: down ? PI / 2 : -PI / 2, tex: TEX.plain, sy: down ? 1 : -1 }); };
  for (let t = 0; t < 4; t++) {
    const y = F + 2.5 + t * 2.75, R = 10.6 + t * 0.28;
    ringWall(R, R, y - 0.05, y + 0.98, gold, { tex: TEX.gold, t: 30 }); ringWall(R - 0.06, R - 0.06, y + 0.96, y + 1.06, rail, {}); ringWall(R - 0.04, R - 0.04, y - 0.16, y - 0.02, cream, {});
    slab(R, 13.6, y, box); slab(R, 13.6, y - 0.14, under, true);
    ringWall(13.6, 13.6, y, y + 2.62, red, { tex: TEX.cloth, t: 26 });
    for (let i = 0; i <= 26; i++) {
      const a = A0 + ((A1 - A0) * i) / 26, c = Math.cos(a), s = Math.sin(a);
      k.cyl(0.055, 0.07, 1.66, gold, { x: c * (R + 0.12), y: y + 1.85, z: s * (R + 0.12), n: 7 }); k.box(0.10, 2.6, 2.7, wing, { x: c * (R + 1.7), y: y + 1.3, z: s * (R + 1.7), ry: PI / 2 - a, tex: TEX.plain });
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
  dome.material.color.setScalar(shade); dome.userData.power = shade; dome.position.y = top - 8.6; add(dome);
  for (const [R, y, m] of [[2.4, 0, 30], [1.7, 0.7, 22], [0.95, 1.35, 14]]) { k.add(new THREE.TorusGeometry(R, 0.05, 6, 40), gold, { y: F + 9.6 + y, rx: PI / 2 }); for (let i = 0; i < m; i++) { const a = (i / m) * PI * 2; k.ball(0.07, warm, { x: Math.cos(a) * R, y: F + 9.78 + y, z: Math.sin(a) * R, n: 6, m: 5, glow: 6 }); k.add(new THREE.OctahedronGeometry(0.06), '#ffe9c4', { x: Math.cos(a) * R, y: F + 9.42 + y, z: Math.sin(a) * R, sy: 2.2, glow: 1.6 }); k.bar([Math.cos(a) * R, F + 9.6 + y, Math.sin(a) * R], [Math.cos(a) * R * 0.45, F + 10.7 + y * 0.8, Math.sin(a) * R * 0.45], 0.018, '#f3d9a0', { glow: 0.7 }); } }
  k.cyl(0.05, 0.05, 3, gold, { y: F + 12.4 }); k.lamp(0, F + 9.2, 0, '#ffd08a', 13, { wrap: 0.4 });
  // The stage: arch and curtain.
  const curtain = new THREE.PlaneGeometry(13, 9.4, 130, 6), cp = curtain.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i) / 9.4 + 0.5; cp.setZ(i, Math.sin(x * 5.2) * 0.16 * (0.5 + 0.5 * (1 - y)) + Math.sin(x * 11.7 + 2) * 0.05); }
  curtain.computeVertexNormals(); k.add(curtain, drape, { z: -11.2, y: F + 5.1, tex: TEX.plain, tile: [1, 1] });
  k.box(13, 0.32, 0.12, gold, { z: -10.95, y: F + 0.75, tex: TEX.gold, tile: [10, 1], seg: 1 });
  for (const s of [1, -1]) { k.box(1.5, 11.4, 0.9, cream, { x: s * 7.3, y: F + 5.7, z: -10.9, tex: TEX.gold, tile: [1, 5], seg: 1 }); k.cyl(0.32, 0.36, 9.6, gold, { x: s * 6.35, y: F + 5.1, z: -10.3, n: 14, hs: 8 }); k.cyl(0.55, 0.34, 0.7, gold, { x: s * 6.35, y: F + 10.1, z: -10.3, n: 14 }); k.lamp(s * 4.9, F + 1.6, -8.6, '#ffb35c', 5); k.lamp(s * 4.2, F + 7.5, -8.4, '#ffc98a', 5); }
  k.box(16, 1.7, 0.9, gold, { y: F + 11.1, z: -10.9, tex: TEX.gold, tile: [10, 1], seg: 1 }); k.lamp(0, F + 9.4, -8.4, '#ffcf90', 5);
  k.box(16, 0.95, 2.4, '#4a2a16', { y: F + 0.48, z: -11.6, tex: TEX.wood, seg: 1 }); for (let x = -5.5; x <= 5.6; x += 1.1) { k.ball(0.09, warm, { x, y: F + 1.0, z: -10.35, n: 8, glow: 9 }); k.lamp(x, F + 1.1, -10.0, '#ffb765', 0.9); }
  const crest = neon(sign, '#ffb84a', 1.15, { font: 'Ultra', power: 1.8 }); crest.position.set(0, F + 11.1, -10.35); add(crest);
}

// ---- The gym -------------------------------------------------------------------------------------------
/** What changes from one gym to another; those of the world tour are GYMS in halls.js. */
const HOME = {
  floor: '#a57c50', wall: '#98604a', tex: TEX.brick, dado: '#3b7d72', glass: '#ffb15e', shine: 2.3, sun: '#ffbe85', shade: '#1f5a4c', lockers: ['#2f6b63', '#3a7c73', '#8f3a2b', '#a14837'], ropes: '#b5141f', sign: 'OATH OF THE RING', ink: '#efe3c6',
  posters: [['#e35b2c', '#f0c14b', ['BELLANDI', 'MORETTI'], ['1981 · FINALE NAZIONALE', 'PALAZZO DELLO SPORT']], ['#2a9d8f', '#e9c46a', ['CENERE', 'CONTRO', 'LEVANTE'], ['TORNEO DEL PORTO', 'INGRESSO LIBERO']], ['#c2243a', '#e8b04a', ['OATH OF', 'THE RING'], ['PALESTRA POPOLARE', 'DAL 1974']], ['#d99a2b', '#c2482b', ['ADA', 'BELLANDI'], ['LA REGINA DEL MOLO', '38 VITTORIE']]],
};
function palestra(k, add, look) {
  const t = { ...HOME, ...look };
  const r = mulberry(12);
  k.plane(16, 20, t.floor, { rx: -PI / 2, y: 0, tex: t.ground ?? TEX.wood, tile: t.ground ? [16, 20] : [15, 11], seg: 0.8 });
  k.plane(20, 6, t.wall, { x: -8, y: 3, ry: PI / 2, tex: t.tex, tile: [8, 3], seg: 0.8 }); k.plane(20, 6, t.wall, { x: 8, y: 3, ry: -PI / 2, tex: t.tex, tile: [8, 3], seg: 0.8 });
  k.plane(16, 6, t.wall, { z: -10, y: 3, tex: t.tex, tile: [6.5, 3], seg: 0.8 }); k.plane(16, 6, t.wall, { z: 10, y: 3, ry: PI, tex: t.tex, tile: [6.5, 3], seg: 0.8 });
  k.plane(20, 1.2, t.dado, { x: -7.98, y: 0.6, ry: PI / 2, seg: 0.8 }); k.plane(16, 1.2, t.dado, { z: -9.98, y: 0.6, seg: 0.8 }); k.plane(20, 1.2, t.dado, { x: 7.98, y: 0.6, ry: -PI / 2, seg: 0.8 }); k.plane(16, 1.2, t.dado, { z: 9.98, y: 0.6, ry: PI, seg: 0.8 });
  if (!t.open) { k.plane(16, 20, '#4a4038', { rx: PI / 2, y: 6, tex: TEX.wood, tile: [6, 6], seg: 1 }); for (let z = -8; z <= 8; z += 3.2) k.box(16, 0.34, 0.2, '#2d2a28', { y: 5.7, z, seg: 1 }); }
  // Tall windows with the evening sun.
  for (const z of [-6.4, -2.2, 2.2, 6.4]) { k.plane(2.7, 3.1, t.glass, { x: -7.95, y: 3.6, z, ry: PI / 2, glow: t.shine }); for (let i = -1; i <= 1; i++) k.box(0.08, 3.1, 0.06, '#1c1a18', { x: -7.9, y: 3.6, z: z + i * 0.68 }); for (let i = 0; i <= 4; i++) k.box(0.08, 0.06, 2.75, '#1c1a18', { x: -7.9, y: 2.06 + i * 0.77, z }); k.lamp(-6.6, 3.6, z, t.sun, 9, { wrap: 0.35 }); }
  for (const [x, z] of [[3.2, -5], [3.2, 0.4], [3.2, 6]]) { k.cyl(0.012, 0.012, 1.4, '#111', { x, y: 5.2, z, n: 4 }); if (t.open) k.bar([-8, 5.9, z], [8, 5.9, z], 0.014, '#111'); k.cyl(0.07, 0.36, 0.26, t.shade, { x, y: 4.45, z, open: true, n: 16 }); k.ball(0.10, '#ffe2ae', { x, y: 4.38, z, glow: 8 }); k.lamp(x, 4.2, z, '#ffd59a', 6.5, { dir: [0, -1, 0], cone: 0.0, wrap: 0.4 }); }
  // The gong that gives the place its name.
  k.box(0.14, 2.6, 0.14, '#5a2c1a', { x: -1.25, y: 1.3, z: -9.3 }); k.box(0.14, 2.6, 0.14, '#5a2c1a', { x: 1.25, y: 1.3, z: -9.3 }); k.box(3.0, 0.18, 0.18, '#5a2c1a', { y: 2.62, z: -9.3 });
  k.lamp(1.6, 2.9, -7.7, '#ffd9a0', 2.6); k.lamp(-1.6, 1.8, -8.0, '#8fc7c0', 1.6);
  // Bags along the wall, lockers, bench, tyres, weights.
  for (const z of [-7.4, 7.2]) { k.cyl(0.18, 0.18, 1.25, '#7a1a1a', { x: 5.4, y: 1.55, z, n: 18, hs: 4, tex: TEX.plain }); k.cyl(0.19, 0.19, 0.08, '#1a1a1a', { x: 5.4, y: 2.14, z, n: 18 }); for (let i = 0; i < 20; i++) k.add(new THREE.TorusGeometry(0.035, 0.009, 4, 6), '#8f8a80', { x: 5.4, y: 2.3 + i * 0.09, z, ry: i % 2 ? PI / 2 : 0 }); }
  for (let i = 0; i < 6; i++) { k.box(0.5, 1.95, 0.55, i % 3 === 1 ? t.lockers[2] : t.lockers[0], { x: 7.6, y: 0.98, z: -5.4 + i * 0.6, ry: 0, tex: TEX.plain }); k.box(0.02, 1.8, 0.5, i % 3 === 1 ? t.lockers[3] : t.lockers[1], { x: 7.32, y: 0.98, z: -5.4 + i * 0.6 }); }
  k.box(0.45, 0.08, 2.4, '#8a6236', { x: 6.9, y: 0.46, z: -0.6, tex: TEX.wood }); for (const z of [-1.6, 0.4]) k.box(0.4, 0.44, 0.08, '#1c1a18', { x: 6.9, y: 0.22, z });
  for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.42, 0.16, 8, 20), '#1b1b1c', { x: -6.6, y: 0.18 + i * 0.3, z: 8.2, rx: PI / 2 });
  for (let i = 0; i < 5; i++) { k.cyl(0.02, 0.02, 0.42, '#9a968c', { x: 6.9, y: 0.12, z: 2.4 + i * 0.4, rx: PI / 2, ry: PI / 2, n: 6 }); for (const s of [1, -1]) k.cyl(0.09, 0.09, 0.09, '#23211f', { x: 6.9 + s * 0.17, y: 0.12, z: 2.4 + i * 0.4, rz: PI / 2, n: 10 }); }
  // A practice ring glimpsed at the back.
  k.box(5.4, 0.42, 4.6, t.dado, { x: 0, y: 0.21, z: 7.6, tex: TEX.plain, seg: 1 }); k.plane(5.4, 4.6, '#c8b894', { rx: -PI / 2, y: 0.425, z: 7.6, seg: 0.8 });
  for (const [x, z] of [[-2.6, 5.4], [2.6, 5.4], [-2.6, 9.7], [2.6, 9.7]]) k.cyl(0.05, 0.05, 1.5, t.ropes, { x, y: 1.17, z, n: 8 });
  for (const y of [0.85, 1.2, 1.55, 1.85]) { k.bar([-2.6, y, 5.4], [2.6, y, 5.4], 0.03, y > 1.8 ? '#e9dfc8' : t.ropes); for (const x of [-2.6, 2.6]) k.bar([x, y, 5.4], [x, y, 9.7], 0.03, t.ropes); }
  t.posters.forEach((p, i) => { const c = card(1.05, 1.55, 320, (g, w, h) => poster(g, w, h, p[0], p[1], p[2], p[3], r), { dim: 0.50 }); if (i < 2) { c.position.set(-3.1 - i * 1.4, 2.5, -9.93); } else { c.position.set(3.1 + (i - 2) * 1.4, 2.5, -9.93); } add(c); });
  const sign = card(5.2, 0.95, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = `${h * 0.86}px Anton, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = t.ink; g.fillText(t.sign, w / 2, h * 0.54, w * 0.96); }, { dim: 0.62 }); sign.position.set(0, 4.15, -9.92); add(sign);
  if (t.more) t.more(k, add, r);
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
    build: teatro, hung: true, amb: ['#20100e', '#160706'], fog: '#1c0808', exposure: 0.92, lift: '#0b0305', gain: [1.01, 0.995, 0.98], sat: 0.98,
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
    beams: [[-7.8, 3.9, -2.2, 1.5, 0, 0.6, -1.7], [-7.8, 3.9, 2.2, 1.5, 0, 4.4, -1.7], [-7.8, 3.9, -6.4, 1.5, 0, -3.6, -1.7]], beam: ['#ffae5e', 0.50], dust: ['#ffcf94', 1.0],
  },
};

// Two halls of the online shop: the theatre and the harbour again, built as they are, in other colours and another light (their paint, their ring, their lamps).
ARENAS.nottedoro = {
  ...ARENAS.teatro, amb: ['#1c1710', '#0c0a07'], fog: '#15100a', exposure: 0.96, lift: '#070502', gain: [1.02, 1.0, 0.95], sat: 0.96,
  key: ['#fff0cc', 122], rims: [['#ffcf5a', 3.6], ['#ffe9b0', 2.0]], hemi: ['#8a7650', '#54432a', 0.6], env: ['#ffd98a', '#fff0c8', '#2a2114'],
  paint: { gold: '#e2b04a', red: '#17141a', cream: '#efe4c4', floor: '#1b1712', box: '#120f12', under: '#8a6a2c', wing: '#100d10', rail: '#c9962f', drape: '#80601c', sign: 'NOTTE D’ORO', dome: 0.20 },
  ring: { mat: '#3a352c', line: '#d9a441', skirt: '#121012', ink: '#f0cc6a', side: 'NOTTE D’ORO', words: ['NOTTE D’ORO', 'TEATRO IMPERIALE'], pads: ['#161316', '#d9a441', '#efe4c4'], ropes: ['#d9a441', '#161316', '#d9a441', '#efe4c4'], post: '#e2b04a' },
  crowd: { ...ARENAS.teatro.crowd, seed: 17, key: '#ffe2a4', amb: '#2c2414', rim: '#ffd060', rimK: 1.1, fog: '#100c07', shirts: ['#121114', '#121114', '#efe8da', '#1b1a20', '#b8924a', '#121114', '#d9c38a', '#1b1a20'] },
  wash: ['#ffcf5a', '#fff0c8'], beam: ['#ffd774', 0.36], dust: ['#ffdc8a', 1.2],
};
ARENAS.alba = {
  ...ARENAS.porto, amb: ['#8ea2b6', '#46382f'], fog: '#5c6778', exposure: 1.0, lift: '#0a0c14', gain: [1.03, 0.99, 0.98], sat: 1.02,
  key: ['#ffe0bc', 112], rims: [['#ff9a62', 3.4], ['#9cc0ff', 2.8]], hemi: ['#b9cbe0', '#8a6c56', 0.95], env: ['#ffc49a', '#a8ccff', '#6a5e52'],
  paint: { so: '#ffdcb0', teal: '#ffb48a', floor: '#8d8a84', wall: '#8fa0a6', top: '#7c8d94', roof: '#44545e', lamps: 0.45, sky: ['#36558a', '#8a86ae', '#f0a080', '#ffd9a0'], water: ['#b98a78', '#4a6276', '#1c2c3a'], dawn: true, sign: 'ALBA SUL MOLO', glow: '#ff8a5c' },
  ring: { mat: '#cbcfc6', line: '#2c566b', skirt: '#2c566b', ink: '#ff9d6a', side: 'ALBA SUL MOLO', words: ['ALBA SUL MOLO', 'PORTO VECCHIO'], pads: ['#dd5e3c', '#2c566b', '#f2e8d4'], ropes: ['#2c566b', '#f2e8d4', '#dd5e3c', '#f2e8d4'], post: '#31444e' },
  crowd: { ...ARENAS.porto.crowd, seed: 13, key: '#ffd2a8', keyK: 1.6, amb: '#4a6270', rim: '#ffa878', fog: '#3c4858', fade: [8, 22] },
  wash: ['#ffa070', '#a8c8ff'], beam: ['#ffd2a8', 0.20], dust: ['#ffe2cc', 0.7],
};

Object.assign(ARENAS, HALLS);
Object.defineProperty(ARENAS, 'palace', { enumerable: true, get: () => PALACE }); // asked for when it is needed: palace.js itself needs this module

/** The light that the floor throws up: its colour times what falls on it, a tenth of the main lamp and all of the light of the room, never so much that it looks like a lamp. */
export function thrown(floor, key, hemi, out = new THREE.Color()) { return out.setRGB(...['r', 'g', 'b'].map((c) => Math.min(0.35, floor[c] * (key[c] * 0.10 + hemi[c])))); }
let here = null; // the place that is on the screen

const LONE = [0.40, 0.37, 0.31], WIDER = 1.25, HAZE = 0.055, light = (c) => { const q = new THREE.Color(c); return 0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b; }; // a beam is wider and as much weaker than its lamp would have it; how bright the haze is over the crowd where there is still some daylight; where it is night, about a half, or the dark of the hall would turn grey
/** What the boxers reflect: this hall as it is seen from the middle of the ring. The lamps of the truss one by one, the screens where they stand with a strip
 *  of coloured light on either side, a dim band of people, and darkness above. It gives on the whole the light that the skin of the boxers was chosen
 *  under (see picture.test.mjs), and costs nothing in a fight: it is photographed once. Rows: place, size, colour times power; flat: it looks down, else at the ring. */
export function mirror(A, led = []) {
  const list = [], [e0, e1, e2] = A.env, put = (p, w, h, c, k, flat = false) => list.push({ p, w, h, flat, c: new THREE.Color(c).multiplyScalar(k) }), back = new THREE.Color(e2).multiplyScalar(A.side || A.gym ? 0.04 : 0.10);
  put([0, -5, 0], 20, 20, e2, 0.5);
  const panes = (x, y, z, w, h, c, k, nx, ny) => { const n = nx * ny, d = Math.hypot(x, z), a = w / nx, b = h / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u = (i + 0.5) * a - w / 2; put([x + (u * z) / d, y + (j + 0.5) * b - h / 2, z - (u * x) / d], a * 0.72, b * 0.8, c, k / 0.576); } }; // a window in its frame, or a row of lamps: as much light as from an open one
  const people = () => { for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; put([Math.cos(a) * 9, 0.6, Math.sin(a) * 9], 3.5, 2.6, e2, 0.40 * (i % 3 ? 1.12 : 0.76)); } };
  if (A.side) {
    for (const [ax, az] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) for (let j = 0; j < 7; j++) { const t = ((j + 0.5) / 7 - 0.5) * 7.4; put([ax * 4 + (ax ? 0 : t), 5.4, az * 4 + (az ? 0 : t)], 0.52, 0.52, A.key[0], (8 * 7) / (7 * 0.52 * 0.52), true); }
    for (const [x, y, z, w, h, c, k] of [[6, 2.2, -3.4, 2.0, 4, e0, 5], [-6, 2.2, -3.4, 2.0, 4, e1, 5], [6.4, 2.6, 3.6, 1.6, 3.4, e1, 3.2], [-6.4, 2.6, 3.6, 1.6, 3.4, e0, 3.2]]) {
      const b = led.find((q) => q[0] * x > 0 && q[2] * z > 0), all = (w * h * k) / (x * x + y * y + z * z);
      if (b) { const Y = b[1] + b[4] / 4, d2 = b[0] * b[0] + Y * Y + b[2] * b[2]; put([b[0], Y, b[2]], b[4], b[4] / 2, c, (0.28 * all * d2) / (b[4] * b[4] / 2)); }
      panes(x, y, z, w, h, c, b ? k * 0.72 : k, 2, 1);
    }
    people();
  } else if (A.gym) {
    for (const x of [-1.7, 0, 1.7]) put([x, 6, 1.5], 1.05, 1.05, A.key[0], (9 * 17) / (3 * 1.05 * 1.05), true);
    panes(6, 2.4, -2.6, 1.6, 4, e0, 5, 2, 3); panes(-6, 2.4, -2.6, 1.6, 4, e1, 4, 2, 3); panes(5, 4, 5, 1.4, 1.4, e0, 3, 2, 2); panes(-5, 4, 4, 1.4, 1.4, e0, 2, 2, 2); people();
  } else { put([0, 6, 1.5], 5, 3.4, A.key[0], 9); put([6, 2.4, -2.6], 1.6, 4, e0, 5); put([-6, 2.4, -2.6], 1.6, 4, e1, 4); put([5, 4, 5], 1.4, 1.4, e0, 3); put([-5, 4, 4], 1.4, 1.4, e0, 2); }
  return { back, list };
}

export class Arena {
  /** gym: which gym of the tour, see GYMS. */
  constructor(id, stage, gym = '') {
    const look = GYMS[gym], A = (this.A = look ? { ...ARENAS[id], ...look.light } : ARENAS[id]);
    this.id = id; this.stage = stage; this.group = new THREE.Group(); this.owned = []; this.glows = []; this.t = 0; this.dim = 1; this.dimTo = 1; this.one = this.oneTo = 0;
    const add = (m) => { this.group.add(m); this.owned.push(m.geometry, m.material); if (m.material.map) this.owned.push(m.material.map); if (m.userData.tex) this.owned.push(m.userData.tex); this.glows.push(m); return m; };
    const kit = new Kit(), low = (stage.own ?? stage.tier) === 0;
    A.build(kit, add, look || A.paint);
    const shine = A.beams.map((b) => ({ at: b.slice(0, 3), to: b.slice(3, 6), r: b[6] * WIDER, color: A.beam[0], k: (b[9] ?? A.beam[1]) / WIDER, sway: b[7] ?? 0, speed: b[8] ?? 0 })); let led = [];
    if (A.side) {
      (A.lamps || truss)(kit, { lamp: A.key[0], lamp2: A.wash[1], steel: A.steel }); (A.tables || ringside)(kit, { kit: A.ring.pads[0], old: A.old });
      led = A.led.map(([x, y, z, ry, w]) => [x, y, z, ry ?? (x ? Math.atan2(-x, -z) : z < 0 ? 0 : PI), w ?? A.ledW]);
      if (!A.hung) led.forEach(([x, y, z, ry, w], i) => { if (A.led[i].length < 4) tower(kit, x, z, ry, w, y, w / 2, A.steel); }); // the others hang from something
      for (const [x, y, z] of led.filter((q, i) => A.led[i].length < 4)) kit.lamp(x * 0.9, y + A.ledW * 0.25, z * 0.9, A.wash[x > 0 ? 1 : 0], 5, { wrap: 0.6 });
      this.boards = new Boards(led, { a: A.ring.pads[0], b: A.ring.pads[1], ink: A.ring.ink, title: A.title || A.ring.words[0], power: A.screen ?? 0.62 });
      this.group.add(this.boards.mesh);
      // Beams that sweep the crowd from the lamps of the truss, and others that go up from the top of it into the haze. Each has its lamp.
      const T = 3.7, S = (T * 2) / 7, down = [[2 * S, -T], [-2 * S, T], [T, 2 * S], [-T, -2 * S], [-2 * S, -T], [2 * S, T]], up = [[-S, -T], [S, T], [T, -2 * S], [-T, 2 * S]];
      if (!A.still) down.slice(0, low ? 4 : 6).forEach(([x, z], i) => { const q = 9.4 / Math.hypot(x, z); shine.push({ at: [x, TRUSS - 0.42, z], to: [x * q, F, z * q], r: 0.62 * WIDER, color: A.wash[i % 2], k: 0.55 / WIDER, sway: 2.2, speed: 0.45 + (i % 3) * 0.13 }); });
      if (!A.still) up.slice(0, low ? 2 : 4).forEach(([x, z], i) => { const at = [x, TRUSS + 0.42, z], to = [x * 1.9, 12.5, z * 1.9]; riser(kit, at, to, A.wash[(i + 1) % 2]); shine.push({ at, to, r: 0.9 * WIDER, color: A.wash[(i + 1) % 2], k: 0.50 / WIDER, sway: 1.8, speed: 0.36 + i * 0.05 }); });
      // Above the people the air is lit from below, and grows dark towards the roof.
      if (!low) for (const [x, z] of [[0, -12.5], [0, 12.5], [-12.5, 0], [12.5, 0]]) shine.push({ at: [x, F + 0.6, z], to: [x, 11.5, z], r: -11, color: A.fog, k: (HAZE * Math.min(1, 0.42 + 10 * light(A.fog))) / Math.max(0.02, light(A.fog)), sway: 0, speed: 0 });
    }
    if (A.crowd) { this.crowd = new Crowd(stage.r, { ...A.crowd, wash: A.wash }); A.fill(this.crowd); chairs(kit, this.crowd.seats, A.ring.skirt); }
    this.set = kit.build(A.amb, detailLayers(), { fog: A.fog, near: A.gym ? 9 : 9, far: A.gym ? 30 : 34, fogMax: A.gym ? 0.35 : 0.72 });
    this.group.add(this.set); this.owned.push(this.set.geometry, this.set.material);
    if (A.ring) { const r = ring(A, low ? 1024 : 2048); this.group.add(r.group); this.owned.push(...r.owned); this.floor = r.floor; this.strings = r.ropes; this.near = r.near; }
    if (A.gym && A.planks !== false) { this.under = new Shade(); this.group.add(this.under.mesh); }
    if (this.crowd) this.group.add(this.crowd.build());
    this.beam = new Beams(shine); this.air = air(A.dust[0], A.dust[1]);
    this.group.add(this.beam.mesh, this.air); this.owned.push(this.beam.g, this.beam.m, this.air.geometry, this.air.material);
    // What is solid is drawn from near to far: ring, canvas, people, walls, screens, and what hangs beyond them. A sky keeps its place: after everything.
    if (A.ring || A.gym) { // not the road by the sea, whose sky is painted first and looks at no depth
      this.set.renderOrder = ORDER.hall; if (this.crowd) this.crowd.mesh.renderOrder = ORDER.crowd; if (this.boards) this.boards.mesh.renderOrder = ORDER.boards;
      for (const g of this.glows) if (!g.renderOrder && !g.material.transparent) g.renderOrder = ORDER.far; }

    // Real lights for the ring. They follow the camera, so the picture is lit well from every side: the main lamp
    // hangs across the shoulder the camera looks over, rakes the player's back and opens the opponent's face.
    this.rig = new THREE.Group(); this.side = 1; this.yaw = 0;
    const key = (this.key = new THREE.SpotLight(A.key[0], A.key[1], 0, 0.62, 0.6, 2));
    key.castShadow = true; key.shadow.camera.near = 2; key.shadow.camera.far = 9.5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.028; // the furrow of the back is not deep enough to shade itself
    key.shadow.camera.layers.enable(SHADE); // it also sees what only casts a shadow
    this.rimA = new THREE.DirectionalLight(A.rims[0][0], A.rims[0][1]); this.rimB = new THREE.DirectionalLight(A.rims[1][0], A.rims[1][1]);
    this.hemi = new THREE.HemisphereLight(A.hemi[0], A.hemi[1], A.hemi[2]);
    this.rig.add(key, key.target, this.rimA, this.rimA.target, this.rimB, this.rimB.target, this.hemi);
    key.target.position.set(0, 0.9, -0.1);
    this.group.add(this.rig); this.place();
    this.base = { key: A.key[1], a: A.rims[0][1], b: A.rims[1][1], h: A.hemi[2] };
    { // the floor seen from below: the canvas with a fifth of what is printed on it, the planks of the gym, or the road
      const p = key.position, far = p.lengthSq(), floor = A.ring ? new THREE.Color(A.ring.mat).lerp(new THREE.Color(A.ring.line), 0.2) : new THREE.Color(A.gym ? (look || HOME).floor : '#8d8a84');
      this.up = thrown(floor, new THREE.Color(A.key[0]).multiplyScalar((A.key[1] * p.y) / (far * Math.sqrt(far))), new THREE.Color(A.hemi[0]).multiplyScalar(A.hemi[2])); }
    this.shadowSize();

    // Reflections: what shiny leather, satin and wet skin show of this place.
    const env = new THREE.Scene(), M = mirror(A, led); env.background = M.back;
    for (const q of M.list) { const m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({ color: q.c, side: THREE.DoubleSide })); m.position.set(...q.p); if (q.flat) m.rotation.x = PI / 2; else m.lookAt(0, 0, 0); env.add(m); }
    const pm = new THREE.PMREMGenerator(stage.r);
    this.envRT = pm.fromScene(env, 0.03);
    pm.dispose();
    env.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }

  /** The map of the shadows has the size that this level asks for. Only the place on the screen has one: see leave(). The least picture has none, and its lamp casts nothing: then no shader looks for one either. */
  shadowSize() {
    this.key.castShadow = !this.stage.least; if (this.stage.least) return this.unmap();
    const s = [1024, 1536, 2048, 2048][this.stage.tier], S = this.key.shadow; S.radius = [1, 1, 2, 2][this.stage.tier]; // the width of the soft edge: see shade.js
    if (S.mapSize.x !== s) { S.mapSize.set(s, s); this.unmap(); }
    if (!S.map && here === this) { S.map = shadowMap(s); S.camera.updateProjectionMatrix(); }
  }
  unmap() { const S = this.key.shadow; if (S.map) { S.map.dispose(); S.map = null; } }

  enter(scene) {
    const A = this.A, fx = this.stage.fx;
    scene.add(this.group);
    for (const o of this.group.children) if (o.material && !o.material.depthTest && !o.material.transparent) o.renderOrder = ORDER.boxer - 1; // a sky that looks at no depth comes before everybody
    scene.background = null; // black, and far
    scene.environment = this.envRT.texture; scene.environmentIntensity = 0.5; scene.environmentRotation.set(0, 0, 0);
    this.scene = scene;
    fx.exposure = A.exposure; fx.sat = A.sat; fx.lift.set(A.lift); fx.gain.setRGB(...A.gain);
    here = this; this.shadowSize(); this.key.shadow.needsUpdate = true; BOUNCE.value.copy(this.up).multiplyScalar(this.dim);
  }
  /** The heaviest thing a place has is the map of its shadows (20 MB): it goes when the place leaves the screen, and is made again when it comes back. */
  leave() { this.group.removeFromParent(); this.lend(null, 0); if (this.stage.lean) letGo(this.group); if (here !== this) return; here = null; this.unmap(); BOUNCE.value.setRGB(0, 0, 0); }

  /** Hangs the lamps for a camera on the player's left (side 1) or right (-1) shoulder. */
  place() {
    const s = this.A.gym ? -1 : this.side, g = this.A.gym;
    this.key.position.set(g ? -1.5 : 2.5 * s, g ? 5.6 : 5.3, g ? 2.7 : 2.4);
    this.rimA.position.set(g ? 3.2 : 2.9 * s, 2.9, g ? -3.6 : -4.4); this.rimB.position.set(g ? -3.6 : -2.8 * s, 2.5, g ? -3.0 : -4.6); // behind the opponent: edges of light, nothing on the player's back
  }

  /** 1 = normal light, 0 = blackout. */
  lights(k, fast = 4) { this.dimTo = k; this.dimSpeed = fast; }

  /** One lamp on one man: the main lamp closes on whoever is in `focus` and burns as in a fight, however dark the hall is kept; of all the beams only his is seen. No light is added. 0: it lights the whole ring again. from: it has just been lit. */
  lone(k, fast = 4, from = this.one) { this.oneTo = k; this.oneSpeed = fast; this.one = from; }
  /** The small light that finds a very dark face as well: one man at a time, and it goes out as soon as the lamp leaves him. */
  lend(skin, k) { const was = this.lent; if (was && was !== skin) was.value = 0; if ((this.lent = skin)) skin.value = k; }
  /** The beam that is seen in the smoke comes from high up, behind him and on the other side of the lens; it goes on under the canvas, so that it is still bright where he is. */
  spot(k, yaw, f, side) {
    const B = this.beam; if (!this.oneTo) return B.solo(); const x = -2.4 * side, z = -3.2, c = Math.cos(yaw), n = Math.sin(yaw), X = x * c + z * n, Z = z * c - x * n; B.u.uDim.value = k; B.solo([f.x + X, 6.4, f.z + Z], [f.x - X * 0.47, -3, f.z - Z * 0.47], 1.7, LONE);
  }

  /** side: the shoulder of the camera. rigs: who stands on the canvas. */
  update(dt, yaw = 0, focus, side = 1, rigs = null) {
    this.t += dt;
    this.dim += (this.dimTo - this.dim) * (1 - Math.exp(-dt * (this.dimSpeed || 4)));
    const d = this.dim, u = this.set.material.uniforms;
    u.uDim.value = d; u.uGlow.value = 0.06 + 0.94 * d;
    const one = (this.one = Math.abs(this.oneTo - this.one) < 1e-3 ? this.oneTo : this.one + (this.oneTo - this.one) * (1 - Math.exp(-dt * (this.oneSpeed || 4)))); this.key.angle = 0.62 - 0.34 * one;
    const own = this.oneTo && focus?.fill ? focus : null, lit = Math.max(d, own ? one * own.fill : 0); // what the ring and whoever is in it get of the light all around: the hall keeps its dark
    this.lend(own?.skin, one * own?.tone);
    this.key.intensity = this.base.key * (d + (1 - d) * one); this.rimA.intensity = this.base.a * (0.10 + 0.9 * lit); this.rimB.intensity = this.base.b * (0.22 + 0.78 * lit); this.hemi.intensity = this.base.h * (0.04 + 0.96 * lit);
    if (this.scene) this.scene.environmentIntensity = 0.5 * (0.05 + 0.95 * lit);
    if (here === this) BOUNCE.value.copy(this.up).multiplyScalar(lit);
    for (const g of this.glows) { const m = g.material; if (m.uniforms) { if (m.uniforms.uT) m.uniforms.uT.value = this.t; if (m.uniforms.uDim) m.uniforms.uDim.value = d; if (m.uniforms.uPx) m.uniforms.uPx.value = this.stage.sh; } else if (m.color && g.userData.power) m.color.setScalar(g.userData.power * (0.08 + 0.92 * d)); }
    this.wild = Math.max(0, (this.wild || 0) - dt * 0.35);
    this.beam.u.uT.value += dt * (1 + this.wild * 1.2); this.beam.u.uWild.value = this.wild; this.air.material.uniforms.uT.value = this.t;
    this.beam.u.uDim.value = this.air.material.uniforms.uDim.value = d; this.spot(one, yaw, focus, side);
    if (this.boards) this.boards.update(dt, d);
    this.air.material.uniforms.uPx.value = this.stage.sh;
    if (this.crowd) { this.crowd.u.uDim.value = 0.06 + 0.94 * Math.max(d, 0.2 * one); this.crowd.faces(rigs); this.crowd.update(dt); }
    if (Math.abs(side - this.side) > 1e-3) { const by = focus?.side ? 2 : dt * 2.4; this.side += Math.max(-by, Math.min(by, side - this.side)); this.place(); } // the lamp of a show goes over with the cut
    this.rig.rotation.y = yaw; if (this.scene && !this.A.gym) this.scene.environmentRotation.y = yaw;
    if (focus) this.rig.position.set(focus.x, 0, focus.z);
    if (this.under && this.scene) this.under.step(this.scene);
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
  dispose() { this.leave(); for (const o of this.owned) o.dispose(); if (this.crowd) this.crowd.dispose(); if (this.boards) this.boards.dispose(); if (this.under) this.under.dispose(); this.envRT.dispose(); this.unmap(); }
}
