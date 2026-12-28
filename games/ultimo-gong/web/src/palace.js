// The palace: the place where the whole menu lives. A boxing gym that tonight is also the arena of a professional event. The ring is in the middle; to
// the north (-z) a walkway leads to the portal, a great ring of light; to the east and in front of the ring, on a platform as high as the canvas, the
// gym; people all round in the dark. Black, gold, dark red, white. The hall is baked like every other place (kit.js); the tools of the gym are real
// materials that shine under the lamps of the boxers; what glows, moves or smokes is a handful of meshes, one draw call each.
import * as THREE from 'three';
import { Arena } from './arena.js';
import { Kit, TEX } from './kit.js';
import { grain, mulberry } from './gear.js';
import { blot, canvasTex, F } from './scenery.js';
import { FAR, NEAR } from './stage.js';
import { ORDER } from './quality.js';
import { groundMaterial, groundTrack } from './ground.js';

const PI = Math.PI, FONT = 'Anton, Impact, sans-serif', clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const GOLD = '#c9973a', LAMP = '#ffd9a0', AMBER = '#ffb347', RED = '#7d0f1c', EMBER = '#ff3a2a', WHITE = '#f1ece2', BLACK = '#141216';
const GATE = { z: -15.7, y: 2.2, r: 3.05 }; // the portal: a ring of light standing on the end of the walkway
// The floors at the height of the canvas: x0, z0, x1, z1, and where each is drawn on their sheet (metres from its top left).
const FLOORS = [[4.5, -4.6, 12.4, 8.4, 0, 0], [0.4, 4.5, 4.5, 8.4, 8, 0], [-1.3, -15.6, 1.3, -3.56, 8, 4], [3.5, 3.5, 4.5, 4.5, 10.8, 4]], SHEET = [12.2, 16.2];

// ---- where everybody stands ------------------------------------------------------------------------
/** Metres; yaw 0 looks towards +z. */
export const SPOTS = {
  hero: { x: 1.35, z: 5.72, yaw: -0.15 }, // the protagonist: behind him the ring, and behind the two who spar there the ring of light of the portal
  spar: { x: 0.34, z: 0.55, yaw: 0, a: { x: -0.24, z: 0.65, yaw: PI / 2 + 0.10 }, b: { x: 0.92, z: 0.45, yaw: -PI / 2 + 0.10 } },
  face: { x: 0, z: -0.90, yaw: 0, a: { x: -0.35, z: -0.90, yaw: PI / 2 }, b: { x: 0.35, z: -0.90, yaw: -PI / 2 } }, // eye to eye
  duel: { x: 0, z: 0, yaw: 0, a: { x: -1.35, z: 0.1, yaw: PI / 2 }, b: { x: 1.35, z: 0.1, yaw: -PI / 2 } }, // each on his side of the ring
  bag: { x: 9.7, z: 0.7, yaw: 0, pivot: { x: 9.7, y: 3.4, z: 0.7 }, stand: { x: 9.7, z: -0.20, yaw: 0 } }, // pivot: where bagMesh() hangs
  rope: { x: 7.1, z: -2.4, yaw: 0.40 },
  shadow: { x: 6.6, z: 3.4, yaw: 0.55 },
  corner: { x: 2.42, z: -2.42, yaw: -PI / 4, stool: { x: 2.42, z: -2.42, yaw: -PI / 4 }, coach: { x: 1.50, z: -2.12, yaw: 1.88 } }, // the seat of the stool is at 0.46
  walk: { x: 0, z: -10, yaw: 0, from: { x: 0, z: -14.6, yaw: 0 }, to: { x: 0, z: -4.1, yaw: 0 } }, // the entrance: from the portal to the ropes
  road: { x: -0.30, z: -10.6, yaw: 0 }, // on the walkway, looking at the ring
  turn: { x: 8.6, z: 5.9, yaw: -PI / 2 }, // the turntable where he is dressed
  belt: { x: 3.3, y: 1.12, z: 5.6, yaw: 0.15 }, // y: the middle of the belt, which is already there
  gong: { x: 5.9, y: 2.53, z: 4.9, yaw: 0.10 }, // y: the pivot of gongMesh()
};

// ---- the hall ------------------------------------------------------------------------------------
// The stands: x and z of the middle of the first step, its length, the way it looks, height of the first step above the floor, rise, depth, steps.
const STANDS = [[-7.3, -0.5, 27, PI / 2, 0.55, 0.42, 0.92, 9], [-1.4, 10.3, 26, PI, 0.55, 0.42, 0.88, 8], [-2.1, -9.9, 8.6, PI / 2, 0.15, 0.32, 0.80, 6], [2.1, -9.9, 8.6, -PI / 2, 0.15, 0.32, 0.80, 11], [13.5, 1.9, 13, -PI / 2, 5.3, 0.42, 0.85, 3]];

/** A light girder: four tubes and their zigzag. */
function girder(k, a, b, s = 0.3, color = '#6a6f77', step = 0.8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), d = B.clone().sub(A).normalize(), n = Math.max(2, Math.round(L / step)), up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), u = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(s / 2), v = new THREE.Vector3().crossVectors(u, d).normalize().multiplyScalar(s / 2);
  const at = (t, i, j) => A.clone().addScaledVector(d, t * L).addScaledVector(u, i).addScaledVector(v, j).toArray();
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.bar(at(0, i, j), at(1, i, j), 0.045, color);
  for (let q = 0; q < n; q++) { const f = q % 2 ? 1 : -1; k.bar(at(q / n, 1, f), at((q + 1) / n, 1, -f), 0.022, color); k.bar(at(q / n, f, 1), at((q + 1) / n, -f, 1), 0.022, color); }
}
/** A television camera: body, lens, viewfinder and the red light that says it is on the air. Looks towards its own -z. */
function telly(k, x, y, z, ry, tall) {
  k.base.makeRotationY(ry).setPosition(x, y, z);
  k.box(0.24, 0.30, 0.56, '#2a2b30', {}); k.cyl(0.11, 0.13, 0.30, '#101114', { z: -0.42, rx: PI / 2, n: 14 }); k.cyl(0.095, 0.095, 0.01, '#3a2f22', { z: -0.572, rx: PI / 2, n: 14 }); k.box(0.17, 0.13, 0.12, '#101114', { x: -0.19, y: 0.13, z: 0.16 }); k.box(0.10, 0.10, 0.18, '#17181b', { y: 0.21, z: 0.05 });
  k.ball(0.026, '#ff2418', { y: 0.28, z: -0.10, n: 6, m: 5, glow: 11 });
  if (tall) { for (let i = 0; i < 3; i++) { const b = i * 2.1 + 0.4; k.bar([Math.sin(b) * 0.46, -tall, Math.cos(b) * 0.46], [0, -0.14, 0], 0.036, '#2a2c30'); } k.cyl(0.10, 0.12, 0.12, '#1c1d21', { y: -0.21, n: 10 }); k.bar([0.12, -0.05, 0.2], [0.30, -0.22, 0.75], 0.022, '#1c1d21'); }
  k.base.identity();
}
/** The table of the judges and of the press: warm screens, microphones. */
function desk(k, x, z, w, ry) {
  k.base.makeRotationY(ry).setPosition(x, 0, z);
  k.box(w, 0.05, 0.62, '#2a262c', { y: F + 0.76 }); k.box(w, 0.74, 0.03, '#100e12', { y: F + 0.38, z: 0.27 });
  const n = Math.round(w / 0.85); for (let i = 0; i < n; i++) { const X = ((i + 0.5) / n - 0.5) * w; k.box(0.34, 0.22, 0.012, '#15131a', { x: X, y: F + 0.90, z: 0.15, rx: -0.25 }); k.plane(0.31, 0.19, '#ffd9a0', { x: X, y: F + 0.90, z: 0.142, rx: -0.25, ry: PI, glow: 1.1, seg: 1 }); k.bar([X + 0.26, F + 0.78, 0.05], [X + 0.24, F + 1.04, -0.10], 0.012, '#1a1a1a'); }
  k.base.identity();
}
/** What stands on the floor round the ring, in place of the usual tables: east belongs to the gym, north to the walkway, south to the lens. */
function ringside(k) {
  desk(k, -4.75, -0.9, 2.6, PI / 2); desk(k, -4.75, 2.0, 2.6, PI / 2);
  // Steps at the corner of the challenger, and the bridge from the gym to the corner of the house.
  k.base.makeRotationY(-PI * 0.75); for (let i = 0; i < 3; i++) k.box(1.0, 0.30 + i * 0.32, 0.30, '#25232a', { y: F + (0.30 + i * 0.32) / 2, z: 5.86 - i * 0.30 }); for (const s of [1, -1]) k.bar([s * 0.52, F + 0.9, 5.95], [s * 0.52, 0.95, 5.1], 0.035, '#9aa0a6'); k.base.identity();
  // Television: two cameras on their legs, one on a crane whose arm reaches over the ropes.
  telly(k, -4.7, 0.42, 4.7, -PI * 0.25, 1.47); telly(k, -5.0, 0.42, -4.9, PI * 1.25, 1.47); telly(k, 4.0, 0.36, -4.9, PI * 0.78, 1.41);
  const a = [-6.6, 0.9, -6.4], b = [-3.0, 3.35, -2.9], c = [-7.5, 0.28, -7.25]; k.box(0.9, 0.18, 0.9, '#1d1c21', { x: a[0], y: F + 0.09, z: a[2] }); k.cyl(0.09, 0.12, 1.85, '#33353b', { x: a[0], y: F + 1.0, z: a[2], n: 10 }); k.bar(c, b, 0.09, '#3d4047'); k.bar([c[0], c[1] + 0.22, c[2]], [b[0], b[1] + 0.12, b[2]], 0.03, '#3d4047'); k.box(0.42, 0.34, 0.42, '#1b1b20', { x: c[0], y: c[1], z: c[2], ry: 0.8 }); k.bar(b, [b[0], b[1] - 0.42, b[2]], 0.04, '#3d4047'); telly(k, b[0], b[1] - 0.58, b[2], -PI * 0.75, 0);
}

function hall(k, add, stage) {
  const steel = '#6f747b', dark = '#1d1a20', L = (x, y, z, c, p, o) => k.lamp(x, y, z, c, p, { wrap: 0.35, ...o });
  k.plane(34, 35, '#2a262b', { x: -1, rx: -PI / 2, y: F, tex: TEX.concrete, tile: [11, 11], seg: 1.7 });
  // Walls of black cloth: lamps at their foot tint them red and gold, and the heads of the last rows stand out against them.
  for (const [x, z, w, ry] of [[-1, -17.1, 34, 0], [-17.4, 0, 35, PI / 2], [-1, 17.6, 34, PI], [16.4, 0, 35, -PI / 2]]) k.plane(w, 9.6, '#45282c', { x, z, y: F + 4.8, ry, tex: TEX.cloth, tile: [w / 1.7, 1], seg: 2.1 });
  // Of a step only the front and the top can be seen.
  for (const [x, z, len, ry, y0, rise, deep, n] of STANDS) for (let i = 0; i < n; i++) {
    const y = F + y0 + i * rise, d = -i * deep, low = i ? y - rise : y0 > 3 ? y - 0.5 : F, put = (w, h, c, o) => { k.base.makeRotationY(ry).setPosition(x, 0, z); k.plane(w, h, c, { tex: TEX.concrete, seg: 2.2, ...o }); k.base.identity(); };
    put(len, y - low, i ? '#29252b' : '#141116', { y: (y + low) / 2, z: d }); put(len, deep, i % 2 ? '#2d282e' : '#343036', { rx: -PI / 2, y, z: d - deep / 2 });
  }
  // The walkway: a black block; its floor and its lights are made below.
  for (const s of [1, -1]) k.plane(12.1, 1.0, '#0f0d10', { x: s * 1.3, y: -0.52, z: -9.6, ry: s * PI / 2, seg: 1.2 });
  for (const s of [1, -1]) { k.box(0.07, 0.95, 9.0, '#0c0a0c', { x: s * 1.78, y: F + 0.47, z: -9.8, seg: 1.5 }); k.bar([s * 1.78, F + 1.0, -14.3], [s * 1.78, F + 1.0, -5.3], 0.05, '#8d8a84'); }
  // The stage of the portal: its steps, the black ring that holds the light, the panels like wings.
  k.box(10.6, 1.03, 2.6, '#131115', { y: F + 0.515, z: -16.3, seg: 1.3 }); k.box(12.4, 0.5, 3.4, '#17141a', { y: F + 0.25, z: -16.1, seg: 1.5 });
  const arc = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * PI * 2; arc.push([Math.cos(a) * (GATE.r + 0.23), GATE.y + Math.sin(a) * (GATE.r + 0.23), GATE.z - 0.06]); } k.tube(arc, 0.17, '#26222a', { seg: 60, n: 7 });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) k.box(0.62, 4.5 - i * 0.75, 0.16, '#121014', { x: s * (3.92 + i * 0.78), y: (4.5 - i * 0.75) / 2, z: GATE.z + 0.02 + i * 0.13, ry: -s * 0.20 });
  // Girders over the walkway and over the stands in front: the lamps that sweep the hall hang from them (see Arena), with a row of blinders.
  for (const z of [-11.5, 11.5]) { girder(k, [-9.4, 4.95, z], [9.4, 4.95, z], 0.34); for (const x of [-9.2, 9.2]) k.bar([x, 5.1, z], [x, 8.6, z], 0.03, '#3c4046'); for (let i = 0; i < 9; i++) { const x = (i - 4) * 2.1; k.cyl(0.14, 0.17, 0.28, '#17151a', { x, y: 4.62, z, rx: z < 0 ? 0.5 : -0.5, n: 10, open: true }); k.cyl(0.13, 0.13, 0.02, i % 2 ? LAMP : AMBER, { x, y: 4.53, z: z + (z < 0 ? 0.06 : -0.06), rx: z < 0 ? 0.5 : -0.5, n: 10, glow: i % 2 ? 6 : 4 }); } }
  // The platform of the gym: black sides, and the wall at its back.
  for (const [x0, z0, x1, z1] of [[4.5, -4.6, 4.5, 4.5], [4.5, 4.5, 0.4, 4.5], [0.4, 4.5, 0.4, 8.4], [0.4, 8.4, 12.4, 8.4], [12.4, -4.6, 4.5, -4.6]]) { const w = Math.hypot(x1 - x0, z1 - z0); k.plane(w, 1.05, '#0f0d10', { x: (x0 + x1) / 2, y: F / 2, z: (z0 + z1) / 2, ry: Math.atan2(z1 - z0, -(x1 - x0)) + PI, seg: 1.4 }); }
  k.plane(13, 4.3, '#29252a', { x: 12.4, y: 2.15, z: 1.9, ry: -PI / 2, tex: TEX.brick, tile: [7, 4.3], seg: 0.75 }); for (let i = 0; i < 5; i++) k.box(0.22, 4.3, 0.24, '#17141a', { x: 12.34, y: 2.15, z: -4.5 + i * 3.2 }); k.box(0.3, 0.18, 13.1, '#17141a', { x: 12.35, y: 4.36, z: 1.9 });
  k.plane(1.3, 3.4, '#1b181d', { x: 11.8, y: 1.7, z: 8.4, ry: PI, seg: 1 });

  // ---- lamps
  for (const x of [-2.7, 2.7]) for (const z of [-2.7, 2.7]) L(x, 5.2, z, '#ffe9c8', 30, { dir: [x * 0.12, -1, z * 0.12], cone: 0.35 }); // the truss, on the people of the first rows
  for (const z of [-10, -3.4, 3.2, 9.6]) L(-7.6, 4.9, z, z > 0 ? AMBER : EMBER, 15); // west
  for (const x of [-9, -2, 5]) L(x, 4.9, 10.6, x === -2 ? EMBER : AMBER, 14); // south
  for (const s of [1, -1]) for (const z of [-7.4, -12.4]) L(s * 3.6, 3.3, z, z < -10 ? AMBER : LAMP, 10); // along the walkway
  L(0, 2.4, -13.6, AMBER, 30); for (const s of [1, -1]) { L(s * 5.2, 1.6, -14.4, EMBER, 16); L(s * 8.8, 0.6, -15.9, AMBER, 9); L(s * 1.55, 0.35, -6.6, AMBER, 1.6); L(s * 1.55, 0.35, -10.6, AMBER, 1.6); } // the portal and the strips
  for (const z of [-12, -4, 4, 12]) L(-16.4, 3.4, z, z === -4 || z === 12 ? AMBER : EMBER, 9); for (const x of [-12, -4, 4, 12]) L(x, 3.4, 16.6, x === -4 || x === 12 ? EMBER : AMBER, 8); // the foot of the walls, behind the last rows
  for (const z of [-3.4, 0.6, 4.6]) L(11.2, 3.9, z, LAMP, 9, { dir: [0.75, -1, 0], cone: 0.1 }); L(14.4, 7.2, 1.9, EMBER, 9);
}

/** Who has come tonight. */
function people(c) {
  c.away = () => false; const q = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (const [x, z, len, ry, y0, rise, deep, n] of STANDS) for (let i = 0; i < n; i++) { const gap = 0.58; for (let u = -len / 2 + 0.2 + c.r() * gap; u < len / 2 - 0.2; u += gap * (0.86 + c.r() * 0.34)) { if (c.r() < 0.07) continue; q.set(u, 0, -deep * (i + 0.42 + c.r() * 0.18)).applyAxisAngle(up, ry); c.person(x + q.x, F + y0 + i * rise - 0.04, z + q.z); } }
  // On the floor: two rows behind the tables, the photographers with their elbows on the apron, those who sit at the tables.
  c.row(-5.75, -3.4, -5.75, 3.2, F, 0.62); c.row(-6.4, -5.2, -6.4, 4.0, F + 0.04, 0.6); for (const [z, x0] of [[5.9, -4.4], [6.7, -4.2], [7.6, -4.6], [8.6, -5.4]]) c.row(x0, z, -0.9, z, F + 0.03 * (z - 5.9), 0.62); c.row(-4.9, -5.9, -2.3, -5.9, F, 0.6);
  for (let i = 0; i < 3; i++) { c.person(-5.08, F - 0.42, -0.9 + (i - 1) * 0.87, 1, 2); c.person(-5.08, F - 0.42, 2.0 + (i - 1) * 0.87, 1, 2); }
  for (const [x, z] of [[-3.95, -2.4], [-3.98, 3.2], [-3.93, -2.9], [-2.7, 3.96], [-2.5, -3.95], [-1.9, -3.98]]) c.person(x + (c.r() - 0.5) * 0.15, F - 0.10 * c.r(), z, 1, 1);
}

// ---- the printed sheet, and all that glows --------------------------------------------------------------
const SH = 1024, PIECE = { emblem: [0, 0, 512, 512], word: [512, 0, 512, 208], motto: [512, 208, 512, 60], clock: [512, 268, 160, 84], tape: [0, 516, 1024, 60], flagA: [0, 580, 176, 440], flagB: [180, 580, 176, 440], billA: [360, 580, 300, 440], billB: [664, 580, 300, 440], plate: [680, 268, 340, 84], arrow: [512, 356, 510, 156] };
const uv = (n) => { const [x, y, w, h] = PIECE[n]; return [x / SH, 1 - (y + h) / SH, (x + w) / SH, 1 - y / SH]; };
const round = (g, txt, r, mid, step, inside) => [...txt].forEach((ch, i) => { const a = mid + (i - (txt.length - 1) / 2) * step * (inside ? -1 : 1); g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(a + (inside ? -PI / 2 : PI / 2)); g.fillText(ch, 0, 0); g.restore(); });
/** A raised glove: the sign of the house. x y: the middle, s: half its height. */
function glove(g, x, y, s, c, line) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; g.fillStyle = c; g.strokeStyle = line; g.lineWidth = 0.06;
  g.beginPath(); g.moveTo(-0.36, 0.34); g.bezierCurveTo(-0.62, 0.05, -0.62, -0.50, -0.42, -0.76); g.bezierCurveTo(-0.22, -1.02, 0.36, -1.02, 0.56, -0.74); g.bezierCurveTo(0.78, -0.42, 0.70, 0.02, 0.46, 0.34); g.closePath(); g.fill(); // the fist
  g.beginPath(); g.moveTo(-0.22, -0.40); g.quadraticCurveTo(0.20, -0.26, 0.60, -0.42); g.stroke(); // its fold
  g.beginPath(); g.moveTo(-0.44, 0.24); g.bezierCurveTo(-0.90, 0.08, -0.98, -0.30, -0.78, -0.46); g.bezierCurveTo(-0.58, -0.58, -0.32, -0.40, -0.24, -0.08); g.bezierCurveTo(-0.22, 0.06, -0.30, 0.18, -0.44, 0.24); g.fill(); g.stroke(); // the thumb
  g.beginPath(); g.moveTo(-0.40, 0.42); g.lineTo(0.48, 0.42); g.lineTo(0.56, 0.90); g.quadraticCurveTo(0.04, 1.02, -0.48, 0.90); g.closePath(); g.fill(); g.lineWidth = 0.05; for (const v of [0.56, 0.72]) { g.beginPath(); g.moveTo(-0.44, v); g.quadraticCurveTo(0.04, v + 0.06, 0.52, v); g.stroke(); } g.restore(); // the cuff
}
function printed() {
  return canvasTex(SH, SH, (g) => {
    const rnd = mulberry(8), put = (n, f) => { const [x, y, w, h] = PIECE[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.textAlign = 'center'; g.textBaseline = 'middle'; f(w, h); g.restore(); };
    const say = (t, x, y, size, c, w) => { g.font = `${size}px ${FONT}`; g.fillStyle = c; g.fillText(t, x, y, w); };
    put('emblem', (w) => { // gold on nothing: behind it the light of the portal moves
      g.translate(w / 2, w / 2); g.strokeStyle = g.fillStyle = '#ffce7a'; for (const [r, l] of [[250, 7], [168, 5]]) { g.lineWidth = l; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
      g.font = `58px ${FONT}`; round(g, 'OATH OF THE RING', 208, -PI / 2, 0.172); g.font = `46px ${FONT}`; round(g, 'NOTTE DEL TITOLO', 209, PI / 2, 0.138, true); for (const a of [0, PI]) { g.beginPath(); g.arc(Math.cos(a) * 208, Math.sin(a) * 208, 8, 0, 7); g.fill(); }
      say('OATH', 0, 10, 150, '#fff2d8');
    });
    put('word', (w, h) => { say('OATH', w / 2, h / 2 + 10, 208, '#dca94a', w - 30); for (let i = 0; i < 260; i++) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${rnd() * 0.5})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 9, 1 + rnd() * 3); } });
    put('motto', (w, h) => say('OGNI ROUND È UNA PROMESSA', w / 2, h / 2 + 3, 50, '#f1ece2', w - 16));
    put('clock', (w, h) => { g.fillStyle = '#120405'; g.fillRect(0, 0, w, h); say('3:00', w / 2, h / 2 + 4, 74, '#ff4a34', w - 12); });
    put('tape', (w, h) => { g.fillStyle = '#1a0f04'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) { say('OATH OF THE RING', w * (0.135 + i * 0.5), h / 2 + 2, 42, '#ffd27a'); say('NOTTE DEL TITOLO', w * (0.375 + i * 0.5), h / 2 + 2, 42, '#ff5a3c'); for (const x of [0.012, 0.262]) { g.fillStyle = '#fff0d0'; g.fillRect(w * (x + i * 0.5) - 4, h / 2 - 4, 8, 8); } } });
    for (const [n, a, b, ink] of [['flagA', '#7d0f1c', '#4a0710', '#e6b552'], ['flagB', '#1b1920', '#0d0c10', '#e6b552']]) put(n, (w, h) => { // banners of heavy cloth
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18); g.lineWidth = 1.5; g.strokeRect(17, 17, w - 34, h - 34);
      glove(g, w / 2 + 6, 112, 72, ink, b); say('OATH', w / 2, 236, 74, ink, w - 40); say('OF THE RING', w / 2, 292, 30, '#f1ece2', w - 44); g.fillStyle = ink; g.fillRect(34, 322, w - 68, 4); say('GIURA', w / 2, 354, 34, '#f1ece2'); say('E SALI', w / 2, 394, 34, '#f1ece2');
      for (let i = 0; i < 9; i++) { const x = rnd() * w; const k = g.createLinearGradient(x - 14, 0, x + 14, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(0.5, `rgba(0,0,0,${0.10 + rnd() * 0.22})`); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(x - 14, 0, 28, h); }
    });
    for (const [n, a, b, big, small] of [['billA', '#e0b050', '#8a1420', ['NOTTE', 'DEL TITOLO'], 'DODICI ROUND'], ['billB', '#efe6d2', '#c9973a', ['STASERA', 'SI GIURA'], 'INCONTRO PRINCIPALE']]) put(n, (w, h) => { // bills of the evening
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(20,14,12,.92)'; g.fillRect(0, h * 0.86, w, h * 0.14); say('OATH OF THE RING', w / 2, h * 0.935, 34, '#e6b552', w - 30);
      say(small, w / 2, 32, 28, '#1a1214', w - 30); say(big[0], w / 2, 96, 92, '#1a1214', w - 24); say(big[1], w / 2, 170, 66, '#1a1214', w - 24); glove(g, w / 2 + 8, 288, 82, n === 'billA' ? '#1a1214' : '#7d0f1c', n === 'billA' ? '#e0b050' : '#efe6d2');
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,250,235,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 6, 1 + rnd() * 3); }
    });
    put('plate', (w, h) => { g.fillStyle = '#0e0c10'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9973a'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); say('CAMPIONE', w / 2, h / 2 + 4, 56, '#e6b552', w - 40); });
  });
}

/** Flat things in one mesh: what they are (kind, see the shader), their light, and their piece of the sheet. */
class Flat {
  constructor() { this.P = []; this.U = []; this.K = []; this.C = []; this.I = []; this.c = new THREE.Color(); this.e = new THREE.Euler(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); }
  /** w by h metres, the middle at x y z, tipped by rx and turned by ry; k: how bright, or [bottom, top]; t: [u0, v0, u1, v1]. */
  put(kind, color, k, w, h, x, y, z, ry = 0, rx = 0, t = [0, 0, 1, 1], seg = 1) {
    const o = this.P.length / 3, [lo, hi] = Array.isArray(k) ? k : [k, k]; this.c.set(color); this.q.setFromEuler(this.e.set(rx, ry, 0, 'YXZ'));
    for (let j = 0; j <= seg; j++) for (const i of [0, 1]) { const b = j / seg, p = lerp(lo, hi, b); this.v.set((i - 0.5) * w, (b - 0.5) * h, 0).applyQuaternion(this.q); this.P.push(this.v.x + x, this.v.y + y, this.v.z + z); this.U.push(i ? t[2] : t[0], lerp(t[1], t[3], b)); this.K.push(kind); this.C.push(this.c.r * p, this.c.g * p, this.c.b * p); }
    for (let j = 0; j < seg; j++) { const a = o + j * 2; this.I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    return this;
  }
  /** A flat ring that looks towards +z; u runs round it, from the lowest point, v across it. */
  ring(kind, color, k, r0, r1, x, y, z, n = 72) { const o = this.P.length / 3; this.c.set(color).multiplyScalar(k); for (let i = 0; i <= n; i++) { const a = -PI / 2 + (i / n) * PI * 2; for (const [r, v] of [[r0, 0], [r1, 1]]) { this.P.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z); this.U.push(i / n, v); this.K.push(kind); this.C.push(this.c.r, this.c.g, this.c.b); } } for (let i = 0; i < n; i++) { const a = o + i * 2; this.I.push(a, a + 1, a + 3, a, a + 3, a + 2); } return this; }
  /** The same on the floor. */
  hoop(kind, color, k, r0, r1, x, y, z, n = 72) { const o = this.P.length / 3; this.c.set(color).multiplyScalar(k); for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2; for (const r of [r0, r1]) { this.P.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); this.U.push(0, (i / n) * (PI * 2 / 1.1) * 2); this.K.push(kind); this.C.push(this.c.r, this.c.g, this.c.b); } } for (let i = 0; i < n; i++) { const a = o + i * 2; this.I.push(a, a + 1, a + 3, a, a + 3, a + 2); } return this; }
  disc(kind, color, k, r, x, y, z, n = 48) { const o = this.P.length / 3; this.c.set(color).multiplyScalar(k); const at = (u, v) => { this.P.push(x + u * r, y + v * r, z); this.U.push(u, v); this.K.push(kind); this.C.push(this.c.r, this.c.g, this.c.b); }; at(0, 0); for (let i = 0; i <= n; i++) at(Math.cos((i / n) * PI * 2), Math.sin((i / n) * PI * 2)); for (let i = 0; i < n; i++) this.I.push(o, o + 1 + i, o + 2 + i); return this; }
  build() { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.P, 3)); g.setAttribute('uv', f(this.U, 2)); g.setAttribute('kind', f(this.K, 1)); g.setAttribute('tint', f(this.C, 3)); g.setIndex(this.I); return g; }
}
const SIGN = 0, STRIP = 1, RING = 2, DISC = 3, WING = 4, TAPE = 5, LIT = 6;
/** Lights of the walkway, portal, writings: they shine by themselves. uOn: what lies beyond this z is still dark; uGate: the portal, 0..1; uOpen: the emblem gives way to pure light. */
function show(add) {
  const f = new Flat(), strip = (ax, az, bx, bz, y, k = 2.4, w = 0.05) => { const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az); f.put(STRIP, AMBER, k, w, L, (ax + bx) / 2, y, (az + bz) / 2, ry, -PI / 2, [0, 0, 1, L]); };
  // Edges of light: the walkway (its light runs to the ring), the platform, the first step of every stand.
  for (const s of [1, -1]) { strip(s * 1.26, -15.4, s * 1.26, -3.75, 0.012, 3.4, 0.07); f.put(STRIP, AMBER, 1.6, 11.8, 0.05, s * 1.305, -0.10, -9.6, s * PI / 2, 0, [0, 0, 0, 0]); }
  for (const [x0, z0, x1, z1] of [[4.53, 4.4, 4.53, -4.57], [4.53, -4.57, 12.3, -4.57], [0.43, 4.53, 4.4, 4.53], [0.43, 8.37, 0.43, 4.53], [12.3, 8.37, 0.43, 8.37]]) strip(x0, z0, x1, z1, 0.012, 1.7, 0.045);
  f.hoop(STRIP, AMBER, 1.9, 0.97, 1.01, SPOTS.turn.x, 0.012, SPOTS.turn.z); f.hoop(STRIP, AMBER, 1.5, 0.30, 0.32, SPOTS.belt.x, 0.012, SPOTS.belt.z, 40);
  { const b = SPOTS.belt, d = 0.1845; f.put(SIGN, '#ffffff', 1.1, 0.255, 0.063, b.x + Math.sin(b.yaw) * d, 0.78, b.z + Math.cos(b.yaw) * d, b.yaw, 0, uv('plate')); }
  f.put(TAPE, '#ffffff', 1.15, 27, 0.30, -7.28, F + 0.36, -0.5, PI / 2, 0, [0, uv('tape')[1], 27 / 5.2, uv('tape')[3]]); f.put(TAPE, '#ffffff', 1.15, 26, 0.30, -1.4, F + 0.36, 10.28, PI, 0, [0, uv('tape')[1], 26 / 5.2, uv('tape')[3]]);
  // The portal: the wall of light with the emblem, the ring round it, three wings on each side, the name above.
  f.disc(DISC, '#ffffff', 1, GATE.r, 0, GATE.y, GATE.z); f.ring(RING, AMBER, 4.6, GATE.r - 0.02, GATE.r + 0.17, 0, GATE.y, GATE.z + 0.03);
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const h = 4.35 - i * 0.75; f.put(WING, i % 2 ? EMBER : AMBER, 1, 0.5, h, s * (3.92 + i * 0.78) + s * 0.02, h / 2 + 0.07, GATE.z + 0.13 + i * 0.13, -s * 0.20, 0, [-1, 0, 1, h]); }
  // Words and cloth: their light is painted, brighter where a lamp is near.
  const W = -PI / 2; f.put(SIGN, '#ffc98a', [0.16, 0.62], 5.2, 2.1, 12.2, 2.35, 0.9, W, 0, uv('word'), 3); f.put(SIGN, '#ffe9cc', 0.42, 5.2, 0.61, 12.2, 3.72, 0.9, W, 0, uv('motto'));
  f.put(LIT, '#ffffff', 1.5, 0.82, 0.43, 12.18, 3.74, 4.35, W, 0, uv('clock'));
  for (const [n, z, k] of [['flagA', -3.1, 0.62]]) f.put(SIGN, '#ffffff', [k * 0.45, k], 1.05, 2.62, 12.17, 2.72, z, W, 0, uv(n), 2);
  for (const [n, x, s] of [['flagA', -6.6, 1], ['flagB', -10.4, 1], ['flagB', 10.9, 1], ['flagA', -13.4, 1]]) f.put(SIGN, '#ffffff', [0.30, 0.55], 1.7, 4.25, x, 4.6, -16.9, 0, 0, uv(n), 2);
  for (const [n, z] of [['flagA', -8.5], ['flagB', 8.8]]) f.put(SIGN, '#ffffff', [0.24, 0.46], 1.7, 4.25, -17.2, 5.0, z, PI / 2, 0, uv(n), 2);
  const map = printed(), m = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: map }, uT: { value: 0 }, uDim: { value: 1 }, uOn: { value: 1e3 }, uGate: { value: 1 }, uOpen: { value: 0 } }, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, ...FAR.card,
    vertexShader: `attribute float kind; attribute vec3 tint; uniform float uOn; varying vec2 vQ; varying vec3 vT; varying float vK, vOn;
      void main(){ vQ = uv; vT = tint; vK = kind; vOn = clamp(uOn + position.z, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D tMap; uniform float uT, uDim, uGate, uOpen; varying vec2 vQ; varying vec3 vT; varying float vK, vOn;
      vec2 cell(vec4 r, vec2 p){ return mix(r.xy, r.zw, p); }
      void main(){ vec3 c; float a = 1.0, on = vOn * uDim;
        if (vK < 0.5) { vec4 t = texture2D(tMap, vQ); c = t.rgb * vT * on; a = t.a; if (a < 0.02) discard; }
        else if (vK < 1.5) { float run = pow(0.5 + 0.5 * sin(vQ.y * 1.1 + uT * 3.4), 14.0); c = vT * (0.62 + 2.4 * run) * on; }
        else if (vK < 2.5) { // the ring lights up from its foot to its top; two brighter arcs go round it for ever
          float half_ = abs(vQ.x * 2.0 - 1.0), lit = smoothstep(0.0, 0.05, uGate * 1.06 - (1.0 - half_)), arc = pow(max(0.0, cos((vQ.x - uT * 0.055) * 12.5664)), 9.0), tube = 1.0 - pow(abs(vQ.y * 2.0 - 1.0), 3.0);
          c = mix(vT, vec3(max(vT.r, max(vT.g, vT.b))) * vec3(1.0, 0.86, 0.62), 0.45 * arc + 0.4 * uOpen) * (0.75 + 1.5 * arc + 2.0 * uOpen) * (0.35 + 0.65 * tube) * lit * uDim; }
        else if (vK < 3.5) { float r = length(vQ), an = atan(vQ.y, vQ.x), ray = (0.5 + 0.5 * sin(an * 9.0 + uT * 0.21)) * (0.5 + 0.5 * sin(an * 14.0 - uT * 0.16 + 1.3)), w = uT * -0.05 * smoothstep(0.655, 0.66, r), cs = cos(w), sn = sin(w); vec2 q = mat2(cs, -sn, sn, cs) * vQ;
          vec4 t = texture2D(tMap, cell(vec4(${uv('emblem').map((x) => x.toFixed(5)).join(', ')}), q * 0.5 + 0.5));
          vec3 back = mix(vec3(0.030, 0.010, 0.004), vec3(0.42, 0.20, 0.045), ray * (0.25 + 0.75 * r)) + vec3(0.20, 0.075, 0.012) * pow(r, 5.0);
          c = mix(back, t.rgb * vec3(0.95, 0.78, 0.50), t.a * step(r, 0.99)); vec3 door = vec3(5.2, 3.7, 2.0) * (0.55 + 0.75 * ray) * (1.25 - 0.55 * r); c = mix(c, door, uOpen);
          vec2 d = vQ * 70.0, fw = fwidth(d); c *= mix(smoothstep(0.62, 0.25, length(fract(d) - 0.5)) * 1.9, 1.0, smoothstep(0.25, 0.6, max(fw.x, fw.y))); c *= uGate * uDim; }
        else if (vK < 4.5) { float s = fract(vQ.y * 0.95 + abs(vQ.x) * 0.30 - uT * 0.42), e = smoothstep(1.0, 0.86, abs(vQ.x)); c = vT * (0.07 + (1.5 + 1.8 * uOpen) * smoothstep(0.62, 0.80, s) * smoothstep(1.0, 0.92, s)) * e * uGate * uDim; }
        else if (vK < 5.5) { vec4 t = texture2D(tMap, vec2(fract(vQ.x + uT * 0.012), vQ.y)); c = t.rgb * vT * on; }
        else c = texture2D(tMap, vQ).rgb * vT * on;
        gl_FragColor = vec4(c, a); }`,
  });
  const mesh = new THREE.Mesh(f.build(), m); mesh.name = 'show'; mesh.userData.tex = map; mesh.renderOrder = 1; mesh.frustumCulled = false; return add(mesh);
}

// ---- floors at the height of the canvas --------------------------------------------------------------------
function floors(add, low) {
  const px = low ? 66 : 100, W = Math.round(SHEET[0] * px), H = Math.round(SHEET[1] * px), rnd = mulberry(44);
  const map = canvasTex(W, H, (g) => {
    g.scale(px, px); g.fillStyle = '#17151a'; g.fillRect(0, 0, SHEET[0], SHEET[1]);
    const on = (i, f) => { const [x0, z0, x1, z1, u, v] = FLOORS[i]; g.save(); g.beginPath(); g.rect(u, v, x1 - x0, z1 - z0); g.clip(); g.translate(u - x0, v - z0); f(x0, z0, x1, z1); g.restore(); };
    const gold = 'rgba(201,151,58,.92)', ring = (x, z, r, w, c = gold) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, z, r, 0, 7); g.stroke(); }, dark = (x, z, r, a, sx = 1, sz = 1) => { g.save(); g.translate(x, z); g.scale(sx, sz); const k = g.createRadialGradient(0, 0, 0, 0, 0, r); k.addColorStop(0, `rgba(0,0,0,${a})`); k.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
    const rubber = (x0, z0, x1, z1) => { // tiles of black rubber with specks of grey and gold, worn where people work
      for (let x = Math.floor(x0); x < x1; x++) for (let z = Math.floor(z0); z < z1; z++) { const k = rnd(); g.fillStyle = k > 0.5 ? `rgba(255,240,225,${(k - 0.5) * 0.028})` : `rgba(0,0,0,${(0.5 - k) * 0.30})`; g.fillRect(x, z, 1, 1); }
      g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.014; for (let x = Math.ceil(x0); x < x1; x++) { g.beginPath(); g.moveTo(x, z0); g.lineTo(x, z1); g.stroke(); } for (let z = Math.ceil(z0); z < z1; z++) { g.beginPath(); g.moveTo(x0, z); g.lineTo(x1, z); g.stroke(); }
      const n = (x1 - x0) * (z1 - z0) * 70; for (let i = 0; i < n; i++) { const c = rnd(); g.fillStyle = c > 0.88 ? 'rgba(214,166,80,.42)' : `rgba(200,195,190,${0.05 + rnd() * 0.13})`; const s = 0.008 + rnd() * 0.012; g.fillRect(x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), s, s); }
      g.strokeStyle = gold; g.lineWidth = 0.06; g.strokeRect(x0 + 0.22, z0 + 0.22, x1 - x0 - 0.44, z1 - z0 - 0.44); g.lineWidth = 0.016; g.strokeRect(x0 + 0.31, z0 + 0.31, x1 - x0 - 0.62, z1 - z0 - 0.62);
    };
    on(0, (...a) => {
      rubber(...a); const S = SPOTS;
      ring(S.bag.x, S.bag.z, 1.15, 0.05); ring(S.bag.x, S.bag.z, 1.04, 0.014); for (let i = 0; i < 8; i++) { const q = (i / 8) * PI * 2; g.lineWidth = 0.035; g.strokeStyle = gold; g.beginPath(); g.moveTo(S.bag.x + Math.cos(q) * 1.18, S.bag.z + Math.sin(q) * 1.18); g.lineTo(S.bag.x + Math.cos(q) * 1.34, S.bag.z + Math.sin(q) * 1.34); g.stroke(); }
      g.strokeStyle = gold; g.lineWidth = 0.045; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.beginPath(); g.moveTo(S.rope.x + sx * 0.95, S.rope.z + sz * 0.45); g.lineTo(S.rope.x + sx * 0.95, S.rope.z + sz * 0.80); g.lineTo(S.rope.x + sx * 0.55, S.rope.z + sz * 0.80); g.stroke(); } // the place of the rope
      ring(S.shadow.x, S.shadow.z, 1.25, 0.045); g.fillStyle = 'rgba(201,151,58,.80)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `0.92px ${FONT}`; g.fillText('OATH', S.shadow.x, S.shadow.z + 0.06);
      g.fillStyle = 'rgba(6,5,8,.75)'; g.beginPath(); g.arc(S.turn.x, S.turn.z, 1.0, 0, 7); g.fill(); ring(S.turn.x, S.turn.z, 0.86, 0.012); ring(S.turn.x, S.turn.z, 0.50, 0.012); for (let i = 0; i < 48; i++) { const q = (i / 48) * PI * 2, r = i % 4 ? 0.91 : 0.88; g.lineWidth = i % 4 ? 0.008 : 0.016; g.beginPath(); g.moveTo(S.turn.x + Math.cos(q) * r, S.turn.z + Math.sin(q) * r); g.lineTo(S.turn.x + Math.cos(q) * 0.95, S.turn.z + Math.sin(q) * 0.95); g.stroke(); } // the turntable, with its notches
      for (const [x, z, r, q, sx, sz] of [[S.bag.x, S.bag.z, 0.9, 0.5], [9.7, -2.1, 0.7, 0.6], [9.7, -0.75, 0.6, 0.45], [9.7, 2.1, 0.6, 0.45], [9.7, 3.4, 0.7, 0.55], [11.9, 1.9, 1, 0.7, 0.9, 6.5], [S.gong.x, S.gong.z, 1, 0.55, 1.3, 0.4], [7.2, -4.2, 1, 0.75, 1.4, 0.5]]) dark(x, z, r, q, sx, sz);
      for (let i = 0; i < 150; i++) { const x = lerp(a[0], a[2], rnd()), z = lerp(a[1], a[3], rnd()), q = rnd() * PI, l = 0.05 + rnd() * 0.3; g.strokeStyle = `rgba(215,205,195,${0.03 + rnd() * 0.06})`; g.lineWidth = 0.006 + rnd() * 0.02; g.beginPath(); g.moveTo(x, z); g.quadraticCurveTo(x + Math.cos(q) * l * 0.6, z + Math.sin(q) * l * 0.4, x + Math.cos(q) * l, z + Math.sin(q) * l); g.stroke(); }
    });
    on(1, (...a) => { rubber(...a); dark(SPOTS.belt.x, SPOTS.belt.z, 0.62, 0.8); });
    on(2, (x0, z0, x1, z1) => { // the walkway: black gloss, arrows that lead to the ring, the emblem where the boxer stops
      g.fillStyle = '#0c0b0e'; g.fillRect(x0, z0, x1 - x0, z1 - z0); g.strokeStyle = gold; g.lineWidth = 0.022; for (const s of [1, -1]) { g.beginPath(); g.moveTo(s * 1.10, z0); g.lineTo(s * 1.10, z1); g.stroke(); }
      for (let z = z0 + 1.2; z < -6.4; z += 0.95) { g.strokeStyle = 'rgba(201,151,58,.26)'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(-0.62, z); g.lineTo(0, z + 0.36); g.lineTo(0.62, z); g.stroke(); }
      ring(0, -5.05, 0.92, 0.05); ring(0, -5.05, 0.66, 0.02); g.fillStyle = gold; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `0.56px ${FONT}`; g.fillText('OATH', 0, -5.02);
    });
    on(3, (x0, z0, x1, z1) => { g.fillStyle = '#121014'; g.fillRect(x0, z0, x1 - x0, z1 - z0); g.strokeStyle = gold; g.lineWidth = 0.05; g.strokeRect(x0 + 0.1, z0 + 0.1, 0.8, 0.8); });
  });
  map.anisotropy = 8;
  const P = [], N = [], U = [], I = []; for (const [x0, z0, x1, z1, u, v] of FLOORS) { const o = P.length / 3; for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) { P.push(x, 0, z); N.push(0, 1, 0); U.push((u + x - x0) / SHEET[0], 1 - (v + z - z0) / SHEET[1]); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const mesh = new THREE.Mesh(g, groundMaterial(map)); mesh.name = 'floors'; mesh.receiveShadow = true; return add(mesh);
}

// ---- the tools of the gym: real materials ------------------------------------------------------------------
const MATTE = 0, LEATHER = 1, STEEL = 2, BRASS = 3, RUBBER = 4, CLOTH = 5, WOOD = 6, STUFF = [[0.60, 0], [0.33, 0], [0.32, 0.9], [0.26, 1], [0.84, 0], [0.96, 0], [0.48, 0]]; // roughness, metal
/** The lamps of the gym: they are baked on the tools and on the floor under them. */
const gymLamps = (k) => {
  const down = (x, z, p, c = LAMP) => k.lamp(x, 3.7, z, c, p, { dir: [0, -1, 0], cone: 0.42, wrap: 0.30 });
  down(9.7, 0.7, 17, '#fff0d8'); down(7.1, -2.4, 13); down(6.6, 3.4, 13); down(8.6, 5.9, 11); down(9.9, -2.6, 10); down(9.9, 3.4, 9); k.lamp(11.2, 3.3, 0.9, LAMP, 5.5, { dir: [0.55, -1, 0], cone: 0.15 }); k.lamp(11.2, 3.1, -3.0, AMBER, 5, { dir: [0.5, -1, 0], cone: 0.1 }); k.lamp(11.1, 3.2, 6.6, LAMP, 2.6, { dir: [0.6, -1, 0], cone: 0.1 });
  k.lamp(5.2, 2.6, -5.6, AMBER, 5); k.lamp(3.6, 3.4, 2.6, '#ffe6c0', 7); k.lamp(13.4, 2.6, 9.0, EMBER, 6);
};
/** A glove that stands on its cuff. at: (x, y, z, ry, draw, rx, rz, scale), see tools(). */
const gloveOf = (k, at, x, y, z, ry, c, trim, rx = 0, rz = 0, s = 1) => at(x, y, z, ry, () => { k.ball(0.080, c, { y: 0.205, z: 0.008, sx: 1.0, sy: 1.18, sz: 0.94, n: 12, m: 8, tex: LEATHER }); k.ball(0.064, c, { y: 0.262, z: 0.045, sx: 1.15, sy: 0.95, n: 9, m: 6, tex: LEATHER }); k.ball(0.033, c, { x: 0.062, y: 0.20, z: 0.055, sy: 1.9, rz: -0.20, n: 7, m: 6, tex: LEATHER }); k.cyl(0.060, 0.066, 0.13, c, { y: 0.075, n: 12, open: true, tex: LEATHER }); k.cyl(0.0685, 0.0695, 0.06, trim, { y: 0.055, n: 12, open: true, tex: trim === GOLD ? BRASS : LEATHER }); }, rx, rz, s);
/** Draws f in a place of its own. */
const placer = (k) => { const E = new THREE.Euler(); return (x, y, z, ry, f, rx = 0, rz = 0, s = 1) => { k.base.makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z); f(); k.base.identity(); }; };
function tools(add) {
  const k = new Kit(), r = mulberry(63), at = placer(k);
  const iron = '#1b1a1f', post = (x, z, h) => { k.box(0.10, h, 0.10, iron, { x, y: h / 2, z, tex: MATTE }); k.box(0.26, 0.02, 0.26, iron, { x, y: 0.01, z }); k.box(0.106, 0.05, 0.106, GOLD, { x, y: 1.9, z, tex: BRASS }); }, beam = (a, b, t = 0.10) => k.bar(a, b, t, iron, { tex: MATTE });
  // The rig: two long beams on posts, a bar across for every bag. The third bar is left free for the bag that is hit.
  for (const x of [8.95, 10.45]) { for (const z of [-3.1, 4.5]) post(x, z, 3.5); beam([x, 3.46, -3.2], [x, 3.46, 4.6], 0.11); for (const z of [-3.1, 4.5]) k.bar([x, 2.95, z], [x, 3.42, z + (z < 0 ? 0.47 : -0.47)], 0.06, iron); }
  for (const z of [-3.1, -2.1, -0.75, 0.7, 2.15, 3.4, 4.5]) beam([8.95, 3.46, z], [10.45, 3.46, z], 0.09);
  const chain = (z, y1) => { for (let i = 0; i < 9; i++) { const y = lerp(3.40, y1, (i + 0.5) / 9), h = (3.40 - y1) / 9; k.box(i % 2 ? 0.035 : 0.012, h * 1.1, i % 2 ? 0.012 : 0.035, '#77736b', { x: 9.7, y, z, tex: STEEL }); } };
  const bag = (z, y0, prof, c, bands) => { const top = Math.max(...prof.map((q) => q[1])), P = prof.map(([R, y]) => [R, y0 + y]); k.lathe(P, c, { x: 9.7, z, n: 28, tex: LEATHER }); for (const [y, h, R, b] of bands) k.cyl(R, R, h, b, { x: 9.7, y: y0 + y, z, n: 28, open: true, tex: b === GOLD ? BRASS : LEATHER }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; k.bar([9.7 + Math.cos(a) * 0.13, y0 + top, z + Math.sin(a) * 0.13], [9.7, y0 + top + 0.30, z], 0.012, '#77736b', { tex: STEEL }); } chain(z, y0 + top + 0.30); };
  const tube = (R, h) => [[0.001, 0], [R * 0.72, 0], [R * 0.94, 0.03], [R, 0.08], [R, h * 0.5], [R, h - 0.08], [R * 0.94, h - 0.03], [R * 0.72, h], [0.001, h]];
  bag(-2.1, 0.42, tube(0.165, 1.75), '#17151a', [[0.32, 0.05, 0.1675, GOLD], [1.42, 0.05, 0.1675, GOLD], [0.87, 0.34, 0.1668, '#7d0f1c']]);
  bag(-0.75, 0.72, tube(0.19, 1.15), '#560b14', [[0.10, 0.12, 0.1925, '#17151a'], [1.05, 0.12, 0.1925, '#17151a']]);
  bag(2.15, 1.02, [[0.001, 0], [0.12, 0.02], [0.22, 0.12], [0.265, 0.27], [0.245, 0.42], [0.17, 0.62], [0.09, 0.80], [0.055, 0.90], [0.001, 0.91]], '#17151a', [[0.27, 0.07, 0.268, GOLD]]);
  bag(3.4, 0.55, tube(0.21, 1.30), '#201c20', [[0.14, 0.14, 0.2125, '#7d0f1c'], [1.16, 0.14, 0.2125, '#7d0f1c'], [0.65, 0.05, 0.213, GOLD]]);
  // The speed bag: board, bracket, pear.
  at(11.75, 2.02, -3.3, 0, () => { k.cyl(0.36, 0.36, 0.05, '#7a5230', { n: 26, tex: WOOD }); k.cyl(0.372, 0.372, 0.03, iron, { n: 26, open: true }); for (const s of [1, -1]) { k.bar([0.55, 0.42, s * 0.2], [-0.15, 0.03, s * 0.2], 0.04, iron); k.bar([0.55, 0.05, s * 0.2], [-0.2, 0.05, s * 0.2], 0.04, iron); } k.lathe([[0.001, -0.30], [0.05, -0.285], [0.09, -0.23], [0.092, -0.19], [0.06, -0.11], [0.024, -0.04], [0.012, -0.02]], '#7d0f1c', { n: 14, tex: LEATHER }); });
  // Weights on their stand, kettlebells, balls, plates.
  at(11.85, 0, 2.0, -PI / 2, () => { for (const s of [1, -1]) { k.bar([s * 0.92, 0, 0.16], [s * 0.92, 0.92, -0.10], 0.06, iron); k.box(0.08, 0.04, 0.5, iron, { x: s * 0.92, y: 0.02 }); } for (const [y, z] of [[0.42, 0.06], [0.80, -0.06]]) { k.box(1.86, 0.03, 0.26, iron, { y, z, rx: 0.30 }); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.30, R = 0.062 + (y > 0.6 ? 0 : 0.012) + i * 0.003; for (const s of [1, -1]) k.cyl(R, R, 0.085, '#201e23', { x: x, y: y + 0.09, z: z + s * 0.105, rx: PI / 2, n: 6, tex: RUBBER }); k.cyl(0.016, 0.016, 0.14, '#b9b6ae', { x, y: y + 0.09, z, rx: PI / 2, n: 8, open: true, tex: STEEL }); } } });
  [[11.55, 3.35, 0.098, GOLD], [11.70, 3.65, 0.112, '#7d0f1c'], [11.50, 3.95, 0.122, '#1b1a1f'], [11.80, 4.25, 0.132, '#1b1a1f']].forEach(([x, z, R, c], i) => at(x, 0, z, i * 0.8, () => { k.ball(R, '#201e23', { y: R * 0.93, n: 12, m: 9, tex: RUBBER }); k.cyl(R * 1.012, R * 1.012, 0.03, c, { y: R * 0.93, n: 14, open: true, tex: c === GOLD ? BRASS : MATTE }); k.add(new THREE.TorusGeometry(R * 0.62, R * 0.15, 6, 12, PI * 1.16), '#8f8b83', { y: R * 1.92, rz: -0.25, tex: STEEL }); }));
  at(11.85, 0, -1.35, -PI / 2, () => { for (const s of [1, -1]) k.box(0.05, 1.35, 0.05, iron, { x: s * 0.62, y: 0.675 }); for (let j = 0; j < 3; j++) { const y = 0.16 + j * 0.46; for (const s of [1, -1]) k.box(1.24, 0.03, 0.03, iron, { y, z: s * 0.10 + 0.05 }); for (let i = 0; i < 3; i++) { const R = 0.155 - j * 0.014, c = ['#17151a', '#560b14', '#8a6a34'][(i + j) % 3]; k.ball(R, c, { x: (i - 1) * 0.39, y: y + R * 0.92, z: 0.05, n: 14, m: 10, tex: LEATHER, ry: r() * 3, rx: r() * 3 }); } } });
  // A tyre with its hammer, ropes on hooks, a bench, a box to jump on, a bag on the floor, water and towels.
  at(11.62, 0, -4.05, 0.25, () => { k.add(new THREE.TorusGeometry(0.46, 0.165, 9, 24), '#1a191c', { y: 0.60, rx: -0.20, ry: -0.9, tex: RUBBER }); k.bar([-0.75, 0.05, 0.15], [-0.45, 0.98, -0.05], 0.034, '#8a5c34', { tex: WOOD }); k.box(0.24, 0.11, 0.11, '#5f5d5a', { x: -0.76, y: 0.07, z: 0.16, tex: STEEL }); });
  for (const [z, c, n] of [[4.62, '#c9973a', 3], [4.82, '#e6dccb', 3], [5.0, '#7d0f1c', 2]]) { k.box(0.10, 0.04, 0.03, iron, { x: 12.28, y: 1.86, z }); for (let i = 0; i < n; i++) k.tube([[12.24, 1.88, z - 0.03], [12.22, 1.45, z - 0.08 - i * 0.02], [12.2, 1.02 - i * 0.05, z], [12.22, 1.45, z + 0.08 + i * 0.02], [12.24, 1.88, z + 0.03]], 0.009, c, { n: 5, seg: 14, tex: LEATHER }); }
  at(7.2, 0, -4.12, 0, () => { k.box(1.35, 0.09, 0.36, '#560b14', { y: 0.47, tex: LEATHER }); k.box(1.37, 0.02, 0.37, GOLD, { y: 0.42, tex: BRASS }); for (const s of [1, -1]) { k.bar([s * 0.52, 0.42, 0.15], [s * 0.60, 0, 0.19], 0.05, iron); k.bar([s * 0.52, 0.42, -0.15], [s * 0.60, 0, -0.19], 0.05, iron); } k.box(0.42, 0.045, 0.30, '#f1ece2', { x: -0.40, y: 0.537, ry: 0.12, tex: CLOTH }); k.box(0.40, 0.04, 0.28, '#c9973a', { x: -0.41, y: 0.578, ry: 0.05, tex: CLOTH }); for (const x of [0.30, 0.42]) { k.cyl(0.034, 0.036, 0.21, x > 0.35 ? '#2a262c' : '#c9973a', { x, y: 0.62, n: 10, tex: LEATHER }); k.cyl(0.02, 0.024, 0.04, '#141216', { x, y: 0.745, n: 8 }); } });
  at(5.55, 0, -4.05, 0.18, () => { k.box(0.72, 0.52, 0.52, '#7a5230', { y: 0.26, tex: WOOD }); k.box(0.73, 0.05, 0.53, iron, { y: 0.50 }); });
  at(8.45, 0, -4.10, -0.5, () => { k.ball(0.2, '#17151a', { y: 0.17, sx: 1.55, sy: 0.92, sz: 0.85, n: 16, m: 9, tex: LEATHER }); for (const s of [1, -1]) k.cyl(0.175, 0.175, 0.03, GOLD, { x: s * 0.14, y: 0.17, rz: PI / 2, n: 16, open: true, tex: BRASS }); k.add(new THREE.TorusGeometry(0.14, 0.012, 5, 12, PI), GOLD, { y: 0.31, tex: LEATHER }); });
  for (let i = 0; i < 3; i++) k.cyl(0.225, 0.225, 0.05, '#201e23', { x: 10.95 + i * 0.03, y: 0.025 + i * 0.05, z: 4.6, n: 20, tex: RUBBER });
  // The show case: shelves with their lights, gloves, boots, headgear.
  const gloveAt = (...a) => gloveOf(k, at, ...a); const boot = (x, y, z, ry, c, trim) => at(x, y, z, ry, () => { k.ball(0.052, c, { y: 0.045, z: 0.05, sx: 0.88, sy: 0.80, sz: 2.1, n: 10, m: 6, tex: LEATHER }); k.cyl(0.050, 0.047, 0.20, c, { y: 0.155, z: -0.025, n: 12, open: true, tex: LEATHER }); k.box(0.088, 0.022, 0.235, trim, { y: 0.011, z: 0.035 }); k.cyl(0.0515, 0.0515, 0.025, trim, { y: 0.245, z: -0.025, n: 12, open: true, tex: LEATHER }); });
  const W = 3.0, cx = 12.02, cz = 6.75; for (const z of [cz - W / 2, cz + W / 2]) k.box(0.52, 2.46, 0.05, iron, { x: cx, y: 1.23, z }); k.box(0.04, 2.46, W, '#141216', { x: 12.28, y: 1.23, z: cz }); k.box(0.54, 0.05, W + 0.1, iron, { x: cx, y: 2.46, z: cz });
  for (const y of [0.36, 0.86, 1.36, 1.86]) { k.box(0.44, 0.03, W - 0.05, '#2a2329', { x: cx, y, z: cz }); k.box(0.012, 0.034, W - 0.05, GOLD, { x: cx - 0.225, y, z: cz, tex: BRASS }); } for (const y of [0.84, 1.34, 1.84, 2.43]) k.box(0.02, 0.012, W - 0.1, '#ffd79a', { x: cx - 0.17, y: y - 0.006, z: cz, glow: 2.6 });
  const G = [['#17151a', GOLD], ['#7d0f1c', '#f1ece2'], [GOLD, '#17151a'], ['#f1ece2', '#7d0f1c'], ['#17151a', '#7d0f1c']]; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const [c, t] = G[(i + j * 2) % 5], z = cz + (i - 2) * 0.56, y = 0.875 + j * 0.50; gloveAt(cx - 0.02, y, z - 0.10, -PI / 2 + 0.25, c, t); gloveAt(cx - 0.02, y, z + 0.10, -PI / 2 - 0.2, c, t); }
  for (let i = 0; i < 4; i++) { const [c, t] = G[(i + 1) % 5], z = cz + (i - 1.5) * 0.66; boot(cx, 0.375, z - 0.08, -PI / 2 + 0.15, c, t); boot(cx, 0.375, z + 0.08, -PI / 2 - 0.1, c, t); }
  for (let i = 0; i < 3; i++) at(cx, 1.875, cz + (i - 1) * 0.86, -PI / 2, () => { const c = ['#7d0f1c', '#17151a', '#c9973a'][i]; k.ball(0.125, c, { y: 0.15, sx: 0.95, sy: 1.12, sz: 1.05, n: 14, m: 9, tex: LEATHER }); k.ball(0.095, '#0b0a0c', { y: 0.13, z: 0.055, sx: 0.80, sy: 0.98, n: 12, m: 8 }); k.cyl(0.128, 0.130, 0.035, i === 2 ? '#17151a' : GOLD, { y: 0.215, n: 14, open: true, tex: LEATHER }); });
  // The stand of the belt: a drum of dark velvet on a column of black lacquer.
  const b = SPOTS.belt; at(b.x, 0, b.z, b.yaw, () => {
    k.cyl(0.27, 0.285, 0.05, '#121014', { y: 0.025, n: 32, tex: LEATHER }); k.cyl(0.271, 0.273, 0.010, GOLD, { y: 0.044, n: 32, open: true, tex: BRASS }); k.cyl(0.165, 0.185, 0.86, '#141216', { y: 0.48, n: 32, hs: 4, open: true, tex: LEATHER }); k.cyl(0.187, 0.189, 0.03, GOLD, { y: 0.075, n: 32, open: true, tex: BRASS });
    k.cyl(0.225, 0.170, 0.05, '#141216', { y: 0.925, n: 32, open: true, tex: LEATHER }); k.cyl(0.236, 0.236, 0.022, '#141216', { y: 0.961, n: 40, tex: LEATHER }); k.cyl(0.2375, 0.2375, 0.010, GOLD, { y: 0.961, n: 40, open: true, tex: BRASS }); k.lathe([[0.001, 0.262], [0.09, 0.258], [0.165, 0.235], [0.186, 0.20], [0.186, 0.04], [0.17, 0]], '#2a060b', { y: 0.965, sz: 0.675, n: 32, tex: CLOTH }); });
  gymLamps(k);
  return add(solid(k, ['#120d10', '#0a0707']));
}
/** The frame of the gong, which hangs in it by itself: only the title shows it. */
function gongFrame() {
  const k = new Kit(); k.lamp(-1.2, 3.0, 2.2, LAMP, 4); k.lamp(1.8, 2.2, -1.6, EMBER, 2.5);
  for (const s of [1, -1]) { k.box(0.13, 2.62, 0.13, '#17141a', { x: s * 1.17, y: 1.31, tex: MATTE }); k.box(0.16, 0.05, 0.92, '#17141a', { x: s * 1.17, y: 0.05 }); k.bar([s * 1.17, 0.55, 0], [s * 1.17, 0.06, 0.40], 0.05, '#17141a'); k.bar([s * 1.17, 0.55, 0], [s * 1.17, 0.06, -0.40], 0.05, '#17141a'); for (const y of [0.30, 1.35, 2.42]) k.box(0.138, 0.05, 0.138, GOLD, { x: s * 1.17, y, tex: BRASS }); k.ball(0.085, GOLD, { x: s * 1.47, y: 2.66, n: 12, m: 8, tex: BRASS }); } k.box(2.88, 0.15, 0.17, '#17141a', { y: 2.66 }); k.box(2.1, 0.02, 0.174, GOLD, { y: 2.66, tex: BRASS });
  return solid(k, ['#120d10', '#0a0707']);
}
/** A kit whose light is baked like the scenery's, but whose materials also answer to the lamps of the boxers: they shine, and take the edges of gold and red. */
function solid(k, amb) {
  const N = k.N, C = k.C, tool = k.count, mesh = k.build(amb, null), g = mesh.geometry; mesh.material.dispose();
  const stuff = new Float32Array(tool * 2), U = g.attributes.uvl; for (let i = 0; i < tool; i++) stuff.set(STUFF[U.getZ(i)], i * 2);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('baked', g.attributes.color); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('stuff', new THREE.BufferAttribute(stuff, 2)); g.deleteAttribute('uvl'); g.deleteAttribute('glow');
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }), u = (m.userData.u = { uLit: { value: 1 }, uGrain: { value: grain() } });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 baked; attribute vec2 stuff; varying vec3 vBaked, vAt; varying vec2 vStuff;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBaked = baked; vStuff = stuff; vAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBaked, vAt; varying vec2 vStuff; uniform float uLit; uniform sampler2D uGrain;')
      .replace('#include <roughnessmap_fragment>', 'float worn = (texture2D(uGrain, vAt.zy * 4.1 + vAt.x * 2.7).a - 0.5) * (1.0 - vStuff.y); float roughnessFactor = clamp(vStuff.x + worn * 0.16, 0.08, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStuff.y; diffuseColor.rgb *= 1.0 + worn * 0.20;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vBaked * uLit * (1.0 + worn * 0.20) * (1.0 - 0.6 * vStuff.y);');
  };
  m.customProgramCacheKey = () => 'tools';
  const t = new THREE.Mesh(g, m); t.name = 'tools'; t.receiveShadow = true; t.matrixAutoUpdate = false; return t;
}

// ---- the belt of the champion ------------------------------------------------------------------------------
/** Gold plates on a strap of black leather, closed round the drum of its stand. The middle of the main plate is the origin of the front; it looks towards +z. */
export function beltMesh() {
  const A = 0.198, B = 0.137, N = 360, S = [0]; for (let i = 1; i <= N; i++) { const f = (q) => [A * Math.sin((q / N) * PI), B * Math.cos((q / N) * PI)], [x0, z0] = f(i - 1), [x1, z1] = f(i); S.push(S[i - 1] + Math.hypot(x1 - x0, z1 - z0)); }
  // From metres along the strap (0 = the middle of the front) and metres out of it to a point in space.
  const bend = (u, v, out) => { const a = Math.min(S[N], Math.abs(u)); let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= a) lo = m; else hi = m; } const q = ((lo + (a - S[lo]) / (S[hi] - S[lo])) / N) * PI * Math.sign(u || 1), nx = Math.sin(q) / A, nz = Math.cos(q) / B, n = Math.hypot(nx, nz); return [A * Math.sin(q) + (nx / n) * out, v, B * Math.cos(q) + (nz / n) * out]; };
  const P = [], U = [], I = [], edge = (q) => 1 + 0.040 * Math.cos(q * 8) + 0.11 * Math.exp(-(((q - PI / 2) / 0.30) ** 2)) + 0.05 * Math.exp(-(((q - PI * 1.5) / 0.24) ** 2)), side = (q) => 1 + 0.05 * Math.cos(q * 6);
  // A plate: rings from its middle to its raised rim, and round the edge to the leather. at: where along the strap; [cx, cy, k]: its place and scale on the sheet (points for one half width).
  const plate = (at, w, h, form, dome, [cx, cy, k], n = 72) => {
    const o = P.length / 3, T = [[0, dome], [0.3, dome * 0.92], [0.6, dome * 0.66], [0.84, dome * 0.34], [0.88, dome * 0.34 + 0.0035], [0.96, dome * 0.30 + 0.0035], [1, dome * 0.2], [1.005, -0.004]];
    for (const [t, z] of T) for (let i = 0; i <= n; i++) { const q = (i / n) * PI * 2, r = form(q) * t, x = Math.cos(q) * r, y = Math.sin(q) * r; P.push(...bend(at + x * w, y * h, 0.009 + z)); U.push((cx + x * k) / 1024, 1 - (cy - y * k) / 512); }
    for (let j = 0; j + 1 < T.length; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + n + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
  };
  const L = S[N] - 0.004, M = 96, H = 0.054; for (let i = 0; i <= M; i++) { const u = (i / M) * 2 * L - L, h = H * (1 - 0.18 * ss((Math.abs(u) - 0.16) / 0.25)); for (const [v, d] of [[-h, 0.001], [-h * 0.94, 0.005], [h * 0.94, 0.005], [h, 0.001], [h, -0.002]]) { P.push(...bend(u, v, d)); U.push((516 + (Math.abs(u) / S[N]) * 504) / 1024, 1 - (384 - (v / H) * 122) / 512); } }
  for (let i = 0; i < M; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; I.push(a, b, b + 1, a, b + 1, a + 1); }
  plate(0, 0.140, 0.118, edge, 0.012, [256, 262, 205], 96); for (const s of [1, -1]) { plate(s * 0.215, 0.050, 0.047, side, 0.006, [s > 0 ? 640 : 896, 128, 112], 48); plate(s * 0.335, 0.040, 0.040, side, 0.005, [s > 0 ? 896 : 640, 128, 112], 48); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const art = (h) => canvasTex(1024, 512, (g) => { // h: the relief, white is high
    const c = h ? { low: '#1c1c1c', base: '#6e6e6e', up: '#b4b4b4', top: '#ffffff', red: '#4a4a4a', ray: '#5c5c5c', skin: '#808080', dent: '#5a5a5a' } : { low: '#5a360c', base: '#cf9c42', up: '#e6bb64', top: '#f7dc98', red: '#7c0c18', ray: '#97111f', skin: '#15110f', dent: '#0d0b0a' };
    g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c.base; g.fillRect(0, 0, 1024, 512);
    const path = (form, k, sy = 1) => { g.beginPath(); for (let i = 0; i <= 120; i++) { const q = (i / 120) * PI * 2, r = form(q) * k; g.lineTo(Math.cos(q) * r, -Math.sin(q) * r * sy); } g.closePath(); };
    const gem = (x, y, r, col) => { g.fillStyle = c.up; g.beginPath(); g.arc(x, y, r * 1.45, 0, 7); g.fill(); g.strokeStyle = c.low; g.lineWidth = 2; g.stroke(); const q = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); if (h) { q.addColorStop(0, '#fff'); q.addColorStop(1, '#777'); } else { q.addColorStop(0, '#ffffff'); q.addColorStop(0.35, col); q.addColorStop(1, '#1a0206'); } g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const rope = (form, k, n, w) => { for (let i = 0; i < n; i++) { const q = (i / n) * PI * 2, r = form(q) * k; g.save(); g.translate(Math.cos(q) * r, -Math.sin(q) * r); g.rotate(-q + 0.7); g.fillStyle = c.low; g.fillRect(-w, -1.3, w * 2, 2.6); g.restore(); } };
    // The main plate.
    g.save(); g.translate(256, 262); path(edge, 205 * 0.86); g.fillStyle = c.base; g.fill(); g.save(); g.clip(); g.strokeStyle = c.low; g.globalAlpha = 0.6; g.lineWidth = 2; for (let i = 0; i < 90; i++) { const q = (i / 90) * PI * 2; g.beginPath(); g.moveTo(Math.cos(q) * 130, Math.sin(q) * 130); g.lineTo(Math.cos(q) * 260, Math.sin(q) * 260); g.stroke(); } g.restore();
    path(edge, 205 * 0.92); g.strokeStyle = c.up; g.lineWidth = 19; g.stroke(); rope(edge, 205 * 0.92, 110, 8); path(edge, 205 * 0.865); g.strokeStyle = c.low; g.lineWidth = 4; g.stroke();
    for (let i = 0; i < 8; i++) { const q = (i / 8) * PI * 2, r = i === 2 ? 178 : 159; gem(Math.cos(q) * r, -Math.sin(q) * r, i === 2 ? 15 : 10, i % 2 ? '#dfe6f2' : '#c81428'); }
    g.fillStyle = c.low; g.beginPath(); g.arc(0, 0, 141, 0, 7); g.fill(); g.strokeStyle = c.up; g.lineWidth = 5; for (const r of [141, 104]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.fillStyle = c.top; g.font = `31px ${FONT}`; round(g, 'OATH OF THE RING', 122, -PI / 2, 0.162); g.font = `29px ${FONT}`; round(g, 'CAMPIONE', 123, PI / 2, 0.165, true); for (const s of [1, -1]) { g.beginPath(); g.arc(s * 119, 24, 5, 0, 7); g.fill(); }
    g.fillStyle = c.red; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fill(); g.fillStyle = c.ray; for (let i = 0; i < 24; i++) { const q = (i / 24) * PI * 2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 99, q, q + PI / 24); g.fill(); } glove(g, 9, -1, 76, c.top, c.low); g.restore();
    // The plates at its sides: a star on red, a laurel.
    for (const [x, kind] of [[640, 0], [896, 1]]) { g.save(); g.translate(x, 128); path(side, 112 * 0.93); g.strokeStyle = c.up; g.lineWidth = 12; g.stroke(); rope(side, 112 * 0.93, 60, 5); path(side, 112 * 0.85); g.fillStyle = c.low; g.fill(); path(side, 112 * 0.80); g.fillStyle = kind ? c.base : c.red; g.fill();
      if (kind) { g.fillStyle = c.top; g.strokeStyle = c.low; g.lineWidth = 2; for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const q = -0.95 + i * 0.36, r = 56; g.save(); g.translate(s * Math.cos(q) * r, -Math.sin(q) * r); g.rotate(s * (-q - 0.45)); g.beginPath(); g.ellipse(0, 0, 8, 19, 0, 0, 7); g.fill(); g.stroke(); g.restore(); } g.fillStyle = c.top; g.font = `64px ${FONT}`; g.fillText('XII', 0, 5); g.strokeText('XII', 0, 5); }
      else { g.fillStyle = c.top; g.strokeStyle = c.low; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 10; i++) { const q = -PI / 2 + (i / 10) * PI * 2, r = i % 2 ? 26 : 66; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.closePath(); g.fill(); g.stroke(); } g.restore(); }
    // The leather: two lines of thread, a pattern pressed in, studs.
    g.fillStyle = c.skin; g.fillRect(512, 256, 512, 256); g.strokeStyle = c.dent; g.lineWidth = 3; for (let x = 512 - 256; x < 1024 + 256; x += 26) for (const s of [1, -1]) { g.save(); g.beginPath(); g.rect(512, 290, 512, 188); g.clip(); g.beginPath(); g.moveTo(x, 384 - 128 * s); g.lineTo(x + 256, 384 + 128 * s); g.stroke(); g.restore(); }
    g.strokeStyle = h ? '#d0d0d0' : '#b88732'; g.lineWidth = 4; g.setLineDash([13, 6]); for (const y of [277, 491]) { g.beginPath(); g.moveTo(512, y); g.lineTo(1024, y); g.stroke(); } g.setLineDash([]);
  }, !h);
  const map = art(false), bump = art(true); map.anisotropy = bump.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.007, roughness: 1, metalness: 1 }), u = (m.userData.u = { uT: { value: 0 } });
  m.onBeforeCompile = (s) => { // what is gold, enamel or leather is told by the colour; a gleam passes over it now and then
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uT;').replace('#include <roughnessmap_fragment>', 'float gold = smoothstep(0.03, 0.12, diffuseColor.g - diffuseColor.b), glaze = smoothstep(0.04, 0.12, max(diffuseColor.r, diffuseColor.b)); float roughnessFactor = mix(mix(0.62, 0.10, glaze), 0.24, gold);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gold;')
      .replace('#include <emissivemap_fragment>', 'float gleam = fract(uT * 0.16) * 2.4 - 0.7; totalEmissiveRadiance += diffuseColor.rgb * (gold * (0.10 + 1.6 * exp(-pow((vAt.x + vAt.y * 0.5 - gleam * 0.5) * 24.0, 2.0))) + 0.06);'); };
  m.customProgramCacheKey = () => 'belt';
  const q = new THREE.Mesh(g, m); q.name = 'belt'; q.castShadow = true; q.receiveShadow = true; q.userData.tex = [map, bump]; return q;
}

/** The corner between two rounds: stool, bucket, water, towel; and, when nobody is there, a pair of gloves on the stool. Its origin is under the seat; whoever sits looks towards +z. */
function corner() {
  const make = (f) => { const k = new Kit(); k.lamp(-0.6, 3.4, 1.4, '#fff0d8', 5); k.lamp(1.6, 2.2, -1.2, AMBER, 3.5); k.lamp(-1.8, 1.8, -1.2, EMBER, 2.5); f(k, placer(k)); return solid(k, ['#120d10', '#0a0707']); };
  const stool = make((k, at) => {
    k.lathe([[0.001, 0.462], [0.12, 0.462], [0.17, 0.452], [0.185, 0.430], [0.180, 0.405], [0.001, 0.40]], '#6d0f1a', { n: 28, tex: LEATHER }); k.cyl(0.187, 0.187, 0.016, GOLD, { y: 0.412, n: 28, open: true, tex: BRASS });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); k.tube([[c * 0.12, 0.405, s * 0.12], [c * 0.155, 0.2, s * 0.155], [c * 0.19, 0.005, s * 0.19]], 0.012, '#8f8b83', { n: 7, seg: 6, tex: STEEL }); k.cyl(0.017, 0.019, 0.02, '#141216', { x: c * 0.19, y: 0.01, z: s * 0.19, n: 8, tex: RUBBER }); } k.add(new THREE.TorusGeometry(0.160, 0.009, 6, 28), '#8f8b83', { y: 0.17, rx: PI / 2, tex: STEEL });
    at(0.47, 0, 0.02, 0.3, () => { k.lathe([[0.001, 0.004], [0.098, 0.004], [0.128, 0.235], [0.136, 0.240], [0.124, 0.235], [0.112, 0.15], [0.001, 0.15]], '#a09b92', { n: 24, tex: STEEL }); k.cyl(0.120, 0.117, 0.018, GOLD, { y: 0.175, n: 24, open: true, tex: BRASS }); k.add(new THREE.TorusGeometry(0.130, 0.005, 5, 18, PI), '#8f8b83', { y: 0.235, rx: -0.95, tex: STEEL }); k.box(0.11, 0.05, 0.07, '#c9973a', { y: 0.250, z: 0.075, ry: 0.4, rx: 0.12, tex: CLOTH }); });
    for (const [x, z, c, t] of [[0.36, 0.26, '#a8a195', '#7d0f1c'], [0.46, 0.33, '#1b1a1f', GOLD]]) { k.lathe([[0.001, 0], [0.034, 0.002], [0.036, 0.02], [0.036, 0.15], [0.030, 0.175], [0.015, 0.19], [0.015, 0.20]], c, { x, z, n: 14, tex: LEATHER }); k.cyl(0.017, 0.017, 0.028, t, { x, y: 0.208, z, n: 10, tex: LEATHER }); }
    at(-0.42, 0, 0.12, 0.35, () => { for (let i = 0; i < 3; i++) k.box(0.30 - i * 0.015, 0.022, 0.20 - i * 0.012, i === 1 ? '#8a6428' : '#8f887b', { y: 0.012 + i * 0.023, ry: i * 0.05, tex: CLOTH }); });
  });
  const pair = make((k, at) => { gloveOf(k, at, -0.075, 0.535, 0.045, 0.55, '#17151a', GOLD, 1.42, 0.10, 1.12); gloveOf(k, at, 0.085, 0.530, 0.050, -0.42, '#17151a', GOLD, 1.42, -0.08, 1.12); });
  const g = new THREE.Group(); g.add(stool, pair); g.userData.gloves = pair; g.visible = false; return g;
}

// ---- what light does in the air and on the floors -----------------------------------------------------------
const inFloor = (x, z) => FLOORS.findIndex(([x0, z0, x1, z1]) => x >= x0 - 1e-3 && x <= x1 + 1e-3 && z >= z0 - 1e-3 && z <= z1 + 1e-3);
/** Light laid over the floors: the pools of the lamps that hang above (baked), the glow of the strips, and the portal mirrored in the black gloss. */
function gloss(ring, sheet) {
  const k = new Kit(); gymLamps(k); for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]]) k.lamp(x, 5.4, z, '#ffe6bd', 26, { dir: [-x * 0.12, -1, -z * 0.12], cone: 0.45 }); k.lamp(0, 2.3, -14.6, AMBER, 9, { wrap: 0.6 });
  k.plane(7.1, 7.1, '#fff', { rx: -PI / 2, y: 0.005, seg: 0.72, tex: 0 }); FLOORS.forEach(([x0, z0, x1, z1], i) => { if (i < 3) k.plane(x1 - x0, z1 - z0, '#fff', { rx: -PI / 2, x: (x0 + x1) / 2, y: 0.005, z: (z0 + z1) / 2, seg: 0.72, tex: i === 2 ? 2 : 1 }); });
  const mesh = k.build(['#000', '#000'], null, { jitter: 0 }), g = mesh.geometry, P = g.attributes.position, U = g.attributes.uvl; mesh.material.dispose();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), L = U.getZ(i); if (!L) U.setXY(i, (x + 3.55) / 7.1, (3.55 - z) / 7.1); else { const [x0, z0, , , u, v] = FLOORS[L === 2 ? 2 : x < 4.5 - 1e-3 || (Math.abs(x - 4.5) < 1e-3 && i > 0 && P.getX(i - 1) < 4.4) ? 1 : 0]; U.setXY(i, (u + x - x0) / SHEET[0], 1 - (v + z - z0) / SHEET[1]); } }
  g.deleteAttribute('glow');
  const m = new THREE.ShaderMaterial({
    uniforms: { tRing: { value: ring }, tFloor: { value: sheet }, uT: { value: 0 }, uDim: { value: 1 }, uOn: { value: 1e3 }, uGate: { value: 1 }, uOpen: { value: 0 }, uPool: { value: new THREE.Vector2(1, 1) }, uMen: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -90, 1, 0)) } }, toneMapped: false, ...FAR.light,
    vertexShader: 'attribute vec3 color, uvl; uniform float uOn; varying vec3 vC, vU, vP; varying float vOn; void main(){ vC = color; vU = uvl; vP = position; vOn = clamp(uOn + position.z, 0.0, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tRing, tFloor; uniform float uT, uDim, uGate, uOpen; uniform vec2 uPool; uniform vec4 uMen[4]; varying vec3 vC, vU, vP; varying float vOn;
      void main(){ vec3 a = texture2D(tRing, vU.xy).rgb, b = texture2D(tFloor, vU.xy).rgb, V = normalize(vP - cameraPosition), R = vec3(V.x, -V.y, V.z); bool mat = vU.z < 0.5, walk = vU.z > 1.5;
        float fr = pow(clamp(1.0 + V.y, 0.0, 1.0), 4.0), men = 1.0; for (int i = 0; i < 4; i++) { vec2 d = vP.xz - uMen[i].xy; men *= 1.0 - uMen[i].w * exp(-dot(d, d) / uMen[i].z); }
        vec3 c = (mat ? a * uPool.x : b * uPool.y) * vC * men * vOn; c += vC * (mat ? 0.0030 * uPool.x : 0.0015 * uPool.y) * (0.4 + 5.0 * fr) * men * vOn; // cloth and rubber give a little of the lamp back
        if (R.z < -0.02) { // the ring of light in the mirror, longer towards the viewer as on a wet road
          float t = (${GATE.z.toFixed(2)} - vP.z) / R.z; vec2 h = vP.xy + R.xy * t; h.x += (b.r - 0.02) * 1.5; float s = 0.16 + t * (walk ? 0.030 : 0.075), d = length(vec2(h.x, (h.y - ${GATE.y.toFixed(2)}) * 0.82)) - ${GATE.r.toFixed(2)};
          float k = exp(-d * d / (s * s)) * 1.5 + smoothstep(s, -s * 2.0, d) * (0.10 + 2.2 * uOpen); c += vec3(1.0, 0.56, 0.20) * k * fr * exp(-t * 0.16) * (walk ? 1.6 : mat ? 0.5 : 0.8) * uGate * (0.35 + 0.65 * men); }
        if (walk) { float e = 1.26 - abs(vP.x), run = pow(0.5 + 0.5 * sin((-3.75 - vP.z) * 1.1 + uT * 3.4), 14.0); c += (vec3(1.0, 0.50, 0.14) * exp(-e * 7.0) * (0.22 + 0.75 * run) + b * 9.0 * run) * vOn * men; }
        gl_FragColor = vec4(c * uDim, 1.0); }`,
  });
  const q = new THREE.Mesh(g, m); q.name = 'gloss'; q.renderOrder = 2; q.matrixAutoUpdate = false; return q;
}

/** A cloud that repeats itself on every side. */
const cloud = () => { const r = mulberry(5), S = 256, t = canvasTex(S, S, (g) => { g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, S, S); for (let i = 0; i < 150; i++) { const x = r() * S, y = r() * S, R = 12 + r() * 58, c = r() > 0.46 ? '255,255,255' : '0,0,0', a = 0.10 + r() * 0.13; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -R && x + ox < S + R && y + oy > -R && y + oy < S + R) blot(g, x + ox, y + oy, R, c, a); } }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** Smoke: a few large soft cards in one draw. kind 0 stands and turns to the viewer, 1 lies on the floor, 2 is the breath of the portal, 3 the glare of a lamp that looks at the ring. [kind, x, y, z, half width, half height, colour, strength]. */
function haze(low) {
  const list = [
    [2, 0, GATE.y + 0.1, -14.9, 8.6, 4.6, AMBER, 1], [0, -0.6, 1.5, -3.9, 6.0, 2.3, '#ffcf94', 0.085], [1, 0, 0.10, -11.6, 1.9, 4.4, '#ffb866', 0.16], [1, -2.6, -0.62, -0.6, 11.5, 12.5, '#c98a56', 0.055],
    ...(low ? [] : [[0, -6.0, 1.0, -9.0, 5.0, 2.4, '#ff8a4a', 0.055], [0, 6.2, 1.0, -9.6, 5.0, 2.4, '#ff6a44', 0.050], [0, -9.8, 2.2, 1.0, 7.0, 2.8, '#ffb060', 0.045], [0, 9.8, 1.7, -1.4, 4.4, 2.0, '#ffc88a', 0.040], [0, 0.9, 0.5, -13.9, 2.6, 1.1, '#ffd8a0', 0.20]]),
    ...[-1, 1].flatMap((s) => [-2.64, 0, 2.64].flatMap((a) => [[3, a, 5.29, s * 3.61, 0.75, 0.75, '#fff0d8', 0.9], [3, s * 3.61, 5.29, a, 0.75, 0.75, '#fff0d8', 0.9]])), // the lamps of the truss
    ...[-8.4, -4.2, 0, 4.2, 8.4].map((x) => [3, x, 4.5, -11.4, 0.6, 0.6, AMBER, 0.8]),
  ], n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3), c = new THREE.Color(), tex = cloud();
  list.forEach(([kind, x, y, z, w, h, col, k], i) => { A.set([x, y, z, kind], i * 4); B.set([w, h, k, (i * 0.37) % 1], i * 4); c.set(col); C.set([c.r, c.g, c.b], i * 3); });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  for (const [k, a, d] of [['iA', A, 4], ['iB', B, 4], ['iC', C, 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, d));
  const m = new THREE.ShaderMaterial({
    uniforms: { tSmoke: { value: tex }, uT: { value: 0 }, uDim: { value: 1 }, uOn: { value: 1e3 }, uGate: { value: 1 }, uOpen: { value: 0 }, uMore: { value: 1 } }, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, ...FAR.light,
    vertexShader: `attribute vec4 iA, iB; attribute vec3 iC; uniform float uOn, uGate; varying vec2 vQ, vW; varying vec3 vC, vP; varying float vK, vS;
      void main(){ vec3 c = iA.xyz, p; vec2 q = position.xy, s = q * iB.xy; vK = iA.w; vQ = q; vS = iB.w;
        if (vK < 0.5) { vec3 to = cameraPosition - c; to.y = 0.0; to = normalize(to); p = c + vec3(to.z, 0.0, -to.x) * s.x + vec3(0.0, s.y, 0.0); vW = s; }
        else if (vK < 1.5) { p = c + vec3(s.x, 0.0, -s.y); vW = p.xz; } else if (vK < 2.5) { p = c + vec3(s, 0.0); vW = s; } else { p = c + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * s.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * s.y; vW = s; }
        vP = p; float near = length(cameraPosition - c), on = vK > 1.5 && vK < 2.5 ? uGate : clamp(uOn + c.z, 0.0, 1.0); vC = iC * iB.z * on * (vK < 0.5 ? smoothstep(1.5, 5.0, near) : vK > 2.5 ? smoothstep(0.35, 0.95, dot(normalize(cameraPosition - c), normalize(vec3(0.0, 0.6, 0.0) - c))) : 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D tSmoke; uniform float uT, uDim, uOpen, uMore; varying vec2 vQ, vW; varying vec3 vC, vP; varying float vK, vS;
      void main(){ float e = max(0.0, 1.0 - dot(vQ, vQ)), n = texture2D(tSmoke, vW * 0.115 + vec2(uT * 0.011 + vS, uT * -0.006)).r * texture2D(tSmoke, vW * 0.052 + vec2(uT * -0.007, vS * 1.7 + uT * 0.004)).r * 4.6; vec3 c;
        if (vK < 1.5) { e *= e; c = vC * e * n * n * uMore * (vK > 0.5 ? (0.35 + 0.65 * smoothstep(0.0, 0.25, abs(normalize(vP - cameraPosition).y))) * smoothstep(2.5, 6.5, distance(vP, cameraPosition)) : 1.0); }
        else if (vK > 2.5) { float r = length(vQ); c = vC * e * e * (0.55 * exp(-r * 6.0) + 0.9 * exp(-r * 22.0) + 0.30 * exp(-abs(vQ.y) * 46.0 - abs(vQ.x) * 2.2)); }
        else { vec2 q = vP.xy - vec2(0.0, ${GATE.y.toFixed(2)}); float r = length(q), a = atan(q.y, q.x) * 0.15915, d = abs(r - ${GATE.r.toFixed(2)}), ray = texture2D(tSmoke, vec2(a * 3.0, uT * 0.012)).r * texture2D(tSmoke, vec2(a * 2.0 + 0.4, 0.5 - uT * 0.009)).r * 4.0;
          c = vC * e * ((0.40 * exp(-d * 2.6) + 0.075 * exp(-d * 0.75)) * (0.55 + 0.45 * n) + (0.05 + 0.85 * uOpen) * ray * ray * exp(-r * 0.32)); }
        gl_FragColor = vec4(c * uDim, 1.0); }`,
  });
  const q = new THREE.Mesh(g, m); q.name = 'haze'; q.frustumCulled = false; q.renderOrder = 4; q.userData.tex = tex; return q;
}

/** Two fountains of sparks at the feet of the portal and embers in the air. Nothing is counted on the processor: where a spark is follows from its number and the time. */
function embers(n = 420) {
  const S = new Float32Array(n * 4), r = mulberry(12); for (let i = 0; i < n; i++) S.set([r(), r(), r(), i % 5 ? (i % 2 ? 1 : -1) : 0], i * 4);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 4));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 0 }, uPx: { value: 900 }, uDim: { value: 1 } }, toneMapped: false, ...FAR.light,
    vertexShader: `attribute vec4 seed; uniform float uT, uK, uPx; varying vec3 vC;
      void main(){ float life = seed.w == 0.0 ? 4.5 : 0.75 + seed.x * 0.7, t = fract(uT / life + seed.y * 7.0) * life, k = t / life, b = floor(uT / life + seed.y * 7.0), h = fract(sin(b * 12.9898 + seed.x * 78.233) * 43758.5453); vec3 p;
        if (seed.w == 0.0) p = vec3((seed.x - 0.5) * 7.0 + sin(t * 1.3 + seed.z * 40.0) * 0.4, 0.2 + t * (0.5 + seed.z * 0.7), -14.4 + seed.y * 6.5 + cos(t + seed.z * 30.0) * 0.3); // embers that rise
        else p = vec3(seed.w * 1.72, 0.05, -14.7) + vec3((h - 0.5) * 1.5 - seed.w * 0.15, 4.6 + 2.6 * seed.z, (fract(h * 7.0) - 0.5) * 1.3 + 0.35) * t - vec3(0.0, 4.9 * t * t, 0.0);
        vec4 v = modelViewMatrix * vec4(p, 1.0); float a = (seed.w == 0.0 ? smoothstep(0.0, 0.2, k) * 0.6 : 1.0) * (1.0 - k) * step(seed.x * 0.999, uK * 1.2);
        vC = mix(vec3(5.0, 1.3, 0.22), vec3(9.0, 5.6, 2.4), 1.0 - k) * a; gl_PointSize = (seed.w == 0.0 ? 0.030 : 0.034 + 0.022 * seed.z) * uPx / max(0.3, -v.z); gl_Position = a > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'uniform float uDim; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; gl_FragColor = vec4(vC * smoothstep(0.25, 0.0, dot(d, d)) * uDim, 1.0); }' });
  const p = new THREE.Points(g, m); p.name = 'embers'; p.frustumCulled = false; p.renderOrder = 6; p.visible = false; return p;
}

/** Depth of field for everything, boxers too: two invisible curtains hang across the picture. What stands behind one loses part of the alpha that keeps it sharp, and the lens
 *  of the stage blurs it as it does with the scenery (see FAR in stage.js). uAt: metres from the eye to the first. Its colour is never written: it costs next to nothing. */
function curtain() {
  const g = new THREE.BufferGeometry(), P = [], I = []; for (let i = 0; i < 3; i++) { P.push(-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ uniforms: { uAt: { value: 4 } }, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
    vertexShader: 'uniform float uAt; void main(){ float d = uAt * (1.0 + position.z * 0.45); gl_Position = vec4(position.xy * d, projectionMatrix[2][2] * -d + projectionMatrix[3][2], d); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 0.42); }' });
  const q = new THREE.Mesh(g, m); q.name = 'curtain'; q.frustumCulled = false; q.renderOrder = -10; return q;
}

/** The entry for ARENAS (see arena.js, where every field is explained by its use). */
export const PALACE = {
  build: (k, add) => { hall(k, add); show(add); floors(add); tools(add); }, tables: ringside, cloths: [['table2', 2.6, 0.72, -4.45, F + 0.37, -0.9, PI / 2], ['table', 2.6, 0.72, -4.45, F + 0.37, 2.0, PI / 2]],
  amb: ['#171218', '#0d090b'], fog: '#0b0607', exposure: 1.0, lift: '#030102', gain: [1.01, 1.0, 0.98], sat: 0.96,
  key: ['#fff0da', 128], rims: [['#ffc25e', 5.2], ['#ff2e2e', 3.4]], hemi: ['#3a3430', '#120c0a', 0.25], env: ['#ffd9a0', '#c8172c', '#0d0a0a'],
  ring: { open: true, mat: '#131216', line: GOLD, skirt: '#0c0a0b', ink: GOLD, side: 'OATH OF THE RING', words: ['OATH OF THE RING', 'NOTTE DEL TITOLO'], pads: [RED, '#d9a846', BLACK], ropes: [GOLD, WHITE, RED, WHITE], post: BLACK, strap: '#2a262c' },
  crowd: { seed: 19, key: '#d29a58', keyK: 0.50, amb: '#0d0809', rim: '#ffb84a', rimK: 0.85, fog: '#050304', fade: [9, 30], flash: 1.1, shirts: ['#17171b', '#efe8da', '#5a0f1c', '#1b1a20', '#2a2420', '#8a6a34', '#17171b', '#7a1a2a', '#3a3430', '#121114'] },
  side: true, title: 'NOTTE DEL TITOLO', led: [[-7.9, 1.9, -15.6, 0.30], [7.9, 1.9, -15.6, -0.30], [-16.2, 3.6, 0.4, PI / 2, 7], [-1.2, 3.5, 16.6, PI, 7]], ledW: 4.4, wash: ['#ffb84a', '#c8172c'], fill: people,
  beams: [[-3.4, 5.6, -3.2, -1.0, 0, -0.6, 2.0], [3.4, 5.6, 3.2, 0.8, 0, 0.6, 2.0], [3.4, 5.6, -3.2, 0.9, 0, -0.5, 2.0], [-3.4, 5.6, 3.2, -0.8, 0, 0.6, 2.0]], beam: ['#ffdca4', 0.36], dust: ['#ffd9a0', 0.9],
};

// ---- the pictures --------------------------------------------------------------------------------------------
/** How each page is filmed. at, to, tall, wide, most: see shot.js. upright: what changes on a screen taller than wide. light: where the lamps of the boxers go (see Arena.update): x, z, yaw (towards the
 *  camera), side (1: the main lamp on the right of the camera), k (its strength), key (its place, in metres from there), gold, red, fill (the two edges, the light of the room). soft: blur of what is far;
 *  focus: metres from the eye where it begins; clear: metres within which the scenery stays sharp. pool: light on the mat and on the floor of the gym. gate: brightness of the portal.
 *  drift: the slow move of the camera while the shot lasts: turn (radians round the subject), push (metres towards it), rise (metres), time (seconds from one end to the other). */
export const SHOTS = {
  title: { at: [7.55, 1.42, 8.95], to: [5.92, 1.42, 4.95], tall: 2.45, wide: 2.05, light: { x: 5.6, z: 5.7, yaw: 0.38, side: -1 }, soft: 1, focus: 5.2, gong: true, drift: { turn: 0.03, push: 0.15, time: 14 } },
  home: { at: [0.95, 1.30, 8.30], to: [1.28, 1.20, 5.72], tall: 1.42, wide: 1.1, light: { x: 1.35, z: 5.72, yaw: -0.15, side: -1, key: [7.0, 5.6, 4.6], aim: [-0.9, 0.9, -2.2], far: 17, k: 3.0 }, soft: 0.6, focus: 4.6, pool: [0.8, 0.8], smoke: 1.5, drift: { turn: 0.05, push: 0.12, rise: 0.04, time: 16 }, upright: { to: [1.17, 1.20, 5.72], tall: 1.28, wide: 0.95 } },
  crown: { at: [0.95, 1.20, 8.60], to: [1.28, 1.34, 5.72], tall: 1.95, wide: 1.5, light: { x: 1.35, z: 5.72, yaw: -0.15, side: -1, key: [7.0, 5.6, 4.6], aim: [-0.9, 0.9, -2.2], far: 17, k: 3.0 }, soft: 0.6, focus: 4.6, pool: [0.8, 0.8], gate: 0.35, smoke: 0.5, bloom: 0.3, drift: { turn: 0.08, push: 0.2, time: 18 } },
  career: { at: [0.34, 1.34, -13.60], to: [0.02, 1.52, -10.6], tall: 0.62, wide: 1.2, light: { x: -0.30, z: -10.6, yaw: 3.04, side: 1, k: 0.45, gold: 1.7, red: 1.5 }, soft: 0.45, focus: 7.5, smoke: 0.5, pool: [1.6, 1], beams: 1.6, drift: { turn: 0.03, push: 0.25, time: 16 }, upright: { to: [0.02, 1.30, -10.6], tall: 1.50 } },
  quick: { at: [0, 1.46, 2.30], to: [0, 1.38, -0.90], tall: 1.16, wide: 1.36, light: { x: 0, z: -0.90, yaw: 0, side: -1, k: 0.8, gold: 1.3, red: 1.3 }, soft: 0.8, focus: 4.6, pool: [0.4, 0.5], gate: 0.34, smoke: 0.34, beams: 0.5, drift: { turn: 0.06, push: 0.10, time: 14 } },
  multi: { at: [0, 3.60, 8.00], to: [0, 0.80, 0], tall: 3.0, wide: 5.0, most: 80, light: { x: 0, z: 0, yaw: 0, side: 1 }, soft: 0.5, focus: 12, pool: [0.8, 0.8], drift: { turn: 0.07, rise: 0.25, time: 20 }, upright: { at: [0, 2.70, 7.20], to: [0, 0.92, 0], tall: 2.5, wide: 4.1 } },
  train: { at: [6.0, 1.45, 2.1], to: [9.65, 1.22, 0.25], tall: 2.1, wide: 1.7, light: { x: 9.7, z: 0.2, yaw: -1.10, side: 1 }, soft: 0.6, focus: 5.4, drift: { turn: 0.05, push: 0.15, time: 16 } },
  custom: { at: [5.5, 1.20, 7.55], to: [8.6, 0.98, 5.9], tall: 2.12, wide: 1.2, light: { x: 8.6, z: 5.9, yaw: -1.08, side: -1 }, soft: 0.7, focus: 4.6, drift: { turn: 0.02, time: 12 } },
  shop: { at: [6.1, 1.35, 5.55], to: [8.75, 1.14, 6.25], tall: 1.62, wide: 1.5, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.35, focus: 7.0, lit: 1.3, drift: { turn: 0.03, time: 12 } },
  // The shelf of the online shop, by what is being looked at. on: heights from that joint of the boxer (see lobby.view), so that a face is where it has to be on the shortest and on the tallest.
  market: { at: [6.0, 1.32, 5.50], to: [8.70, 0.98, 6.05], tall: 2.06, wide: 1.5, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.35, focus: 7.0, lit: 1.3, drift: { turn: 0.03, time: 12 } },
  mkHands: { at: [6.6, -0.06, 5.62], to: [8.40, -0.30, 6.0], on: 'head', tall: 0.80, wide: 0.86, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.6, focus: 3.6, lit: 1.2, drift: { turn: 0.05, time: 12 } },
  mkWaist: { at: [6.4, 1.05, 5.45], to: [8.55, 0.78, 5.95], tall: 0.92, wide: 0.9, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.6, focus: 3.8, lit: 1.2, drift: { turn: 0.06, time: 12 } },
  mkName: { at: [6.7, 1.12, 5.75], to: [8.5, 0.99, 5.95], tall: 0.50, wide: 0.62, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.7, focus: 3.2, lit: 1.2, drift: { turn: 0.06, time: 12 } },
  mkFeet: { at: [6.65, 0.62, 5.50], to: [8.45, 0.27, 5.98], tall: 0.72, wide: 0.90, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.6, focus: 3.4, lit: 1.2, drift: { turn: 0.06, time: 12 } },
  mkHead: { at: [7.0, 0.16, 5.62], to: [8.55, 0.055, 5.95], on: 'head', tall: 0.42, wide: 0.46, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.8, focus: 2.6, lit: 1.2, drift: { turn: 0.09, time: 11 } },
  mkMouth: { at: [7.1, 0.06, 5.72], to: [8.55, 0.02, 5.95], on: 'head', tall: 0.34, wide: 0.38, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.8, focus: 2.4, lit: 1.2, drift: { turn: 0.09, time: 11 } },
  mkInk: { at: [6.6, 0.00, 5.70], to: [8.55, -0.24, 5.95], on: 'head', tall: 0.80, wide: 0.80, light: { x: 8.6, z: 5.9, yaw: -1.62, side: 1 }, soft: 0.6, focus: 3.4, lit: 1.2, drift: { turn: 0.07, time: 12 } },
  rank: { at: [3.60, 1.30, 7.00], to: [3.3, 1.10, 5.6], tall: 0.50, wide: 0.56, light: { x: 3.3, z: 5.6, yaw: 0.20, side: -1 }, soft: 0.9, focus: 2.6, drift: { turn: 0.12, push: 0.08, time: 16 } },
  options: { at: [2.86, 1.05, 0.10], to: [2.44, 0.50, -2.40], tall: 1.10, wide: 1.15, light: { x: 2.42, z: -2.3, yaw: 0.16, side: -1, k: 0.45, aim: [0, 0.4, -0.4] }, soft: 0.9, focus: 3.6, pool: [0.25, 0.5], gate: 0.8, seat: { ...SPOTS.corner.stool, gloves: true }, drift: { turn: 0.05, time: 18 } },
  bag: { at: [12.35, 1.28, 0.95], to: [9.70, 1.22, 0.18], tall: 1.85, wide: 1.5, light: { x: 9.7, z: 0.1, yaw: 1.15, side: 1 }, soft: 0.8, focus: 4.4, drift: { turn: 0.06, push: 0.15, time: 14 } },
  rope: { at: [8.5, 1.15, 0.95], to: [7.1, 1.06, -2.4], tall: 2.25, wide: 1.6, light: { x: 7.1, z: -2.4, yaw: 0.40, side: -1 }, soft: 0.8, focus: 4.8, drift: { turn: 0.05, push: 0.15, time: 14 } },
  spar: { at: [1.50, 1.16, 2.86], to: [0.36, 1.12, 0.55], tall: 1.62, wide: 1.85, light: { x: 0.32, z: 0.55, yaw: 0.41, side: -1 }, soft: 0.8, focus: 4.6, pool: [0.6, 0.6], drift: { turn: 0.12, push: 0.10, time: 12 } },
  shadow: { at: [8.35, 1.30, 6.20], to: [6.6, 1.10, 3.4], tall: 1.9, wide: 1.4, light: { x: 6.6, z: 3.4, yaw: 0.56, side: 1 }, soft: 0.8, focus: 4.7, drift: { turn: 0.06, push: 0.15, time: 14 } },
  corner: { at: [2.62, 1.30, 0.75], to: [2.10, 0.98, -2.35], tall: 1.50, wide: 1.55, light: { x: 2.1, z: -2.3, yaw: 0.16, side: 1 }, soft: 0.8, focus: 4.6, pool: [0.4, 0.6], seat: SPOTS.corner.stool, drift: { turn: 0.04, push: 0.10, time: 14 } },
  legacy: { at: [2.70, 1.24, 0.85], to: [2.08, 1.02, -2.35], tall: 1.62, wide: 1.6, light: { x: 2.1, z: -2.3, yaw: 0.16, side: 1, k: 1.3 }, soft: 0.7, focus: 4.8, pool: [0.6, 0.7], gate: 0.16, smoke: 0.24, bloom: 0.26, seat: SPOTS.corner.stool, drift: { turn: 0.05, push: 0.16, time: 20 } }, // the corner on the night of the last gong
  entrance: { at: [0.35, 1.05, -5.75], to: [0, 1.02, -10], tall: 2.25, wide: 1.6, light: { x: 0, z: -10, yaw: 0.08, side: 1, k: 1.3 }, soft: 0.6, focus: 6.4, gate: 0.20, smoke: 0.24, bloom: 0.28, drift: { turn: 0.02, time: 10 } },
};
/** The shot for this shape of screen. */
export function shotFor(name, aspect) { const s = SHOTS[name]; return aspect < 1 && s.upright ? { ...s, ...s.upright, light: { ...s.light, ...s.upright.light } } : s; }

const PLACE = { key: [2.5, 5.3, 2.4], gold: [2.9, 2.9, -4.4], red: [-2.8, 2.5, -4.6] };
/** The whole place, with what moves in it. */
export class Palace {
  constructor(stage) {
    this.stage = stage; const A = (this.arena = new Arena('palace', stage)), low = stage.tier === 0, get = (n) => A.group.getObjectByName(n); this.group = A.group; this.t = 0;
    this.show = get('show'); this.floors = get('floors'); this.tools = get('tools'); A.floor.roughness = this.floors.material.roughness = 1; A.floor.userData.u.uShine.value = 0.30; this.floors.material.userData.u.uShine.value = 0.16;
    this.floors.renderOrder = ORDER.floor; this.tools.renderOrder = ORDER.ring;
    this.gloss = gloss(A.floor.map, this.floors.material.map); this.haze = haze(low); this.embers = embers(low ? 160 : 420); this.curtain = curtain(); this.own = [this.gloss, this.haze, this.embers, this.curtain];
    /** The gong of the title goes in here: gongMesh(), which brings its own height. Seen only by shots with `gong`. */
    this.hang = new THREE.Group(); this.hang.name = 'hang'; this.hang.position.set(SPOTS.gong.x, 0, SPOTS.gong.z); this.hang.rotation.y = SPOTS.gong.yaw; this.frame = gongFrame(); this.hang.add(this.frame); this.belt = beltMesh(); this.belt.position.set(SPOTS.belt.x, SPOTS.belt.y, SPOTS.belt.z); this.belt.rotation.y = SPOTS.belt.yaw;
    this.seat = corner(); this.own.push(this.frame, this.belt, ...this.seat.children); this.group.add(...this.own.slice(0, 4), this.hang, this.belt, this.seat);
    this.front = 1e3; this.gate = 1; this.open = 0; this.fire = 0; this.dawn = -1; this.onbank = null; this.rigs = [[], []];
  }
  enter(scene) { this.arena.enter(scene); this.arena.lights(1); this.arena.dim = 1; Object.assign(this.stage.fx, { zoom: 0, shift: 0, flash: 0, fade: 1 }); }
  leave() { this.arena.leave(); }

  /** 0: night, only the lamps of the boxers burn. 1: one bank of lamps after the other comes on, from here to the portal, which lights up last; now: at once. */
  wake(k, now = false) { if (k <= 0) { this.front = -9; this.gate = 0; this.dawn = -1; } else if (now) { this.front = 1e3; this.gate = 1; this.dawn = -1; } else { this.dawn = 0; this.bank = 0; } }
  /** The entrance: beams run, sparks, the portal opens, the crowd stands up. It fades by itself: call it again to keep it going. */
  party(k = 1) { this.fire = Math.max(this.fire, k); this.arena.frenzy(k); if (this.arena.crowd) this.arena.crowd.cheer(0.35 + 0.65 * k); }

  /** rigs: whoever stands on one of the floors (their shadows): the first two of each floor count. */
  update(dt, shot, rigs = null) {
    this.t += dt; const A = this.arena, L = shot.light, [ring, gym] = this.rigs; ring.length = gym.length = 0; if (rigs) for (const r of rigs) (Math.max(Math.abs(r.p.pelvis.x), Math.abs(r.p.pelvis.z)) < 3.5 ? ring : gym).push(r);
    A.update(dt, L.yaw, L, L.side ?? 1, ring);
    if (this.dawn >= 0) { // banks of lamps, 0.36 s apart: z of the front of the light
      this.dawn += dt; const Z = [7.5, 3.2, -3.7, -8.2, -13.0, -40], q = this.dawn / 0.36, i = Math.min(Z.length - 1, Math.floor(q)); if (i >= this.bank && q >= this.bank) { if (this.onbank) this.onbank(this.bank); this.bank++; }
      this.front = -lerp(i ? Z[i - 1] : 9, Z[i], ss((q - i) * 3)); this.gate = ss((this.dawn - 1.75) / 0.9); if (this.dawn > 3) { this.wake(1, true); this.party(0.45); } }
    this.fire = Math.max(0, this.fire - dt * 0.22); this.open += (Math.min(1, this.fire * 1.6) - this.open) * (1 - Math.exp(-dt * 3));
    // The lamps of this shot.
    const s = A.side, b = A.base, d = A.dim, put = (o, q, w) => { const p = q || PLACE[w]; o.position.set(p[0] * s, p[1], p[2]); }; put(A.key, L.key, 'key'); put(A.rimA, L.goldAt, 'gold'); put(A.rimB, L.redAt, 'red'); if (L.aim) A.key.target.position.set(...L.aim); else A.key.target.position.set(0, 0.9, -0.1);
    const eye = A.key.shadow.camera, far = L.far ?? 9.5; if (eye.far !== far) { eye.far = far; eye.updateProjectionMatrix(); }
    A.key.intensity = b.key * d * (L.k ?? 1); A.rimA.intensity *= L.gold ?? 1; A.rimB.intensity *= L.red ?? 1; A.hemi.intensity *= L.fill ?? 1;
    // Everything that shines by itself, and what is still in the dark.
    const on = clamp((this.front + 9) / 14), glow = this.gate * (shot.gate ?? 1), dim = (m) => m.material.uniforms.uDim.value = d; A.set.material.uniforms.uOn.value = A.crowd.u.uOn.value = this.front; A.crowd.u.uNear.value = 5.5; A.set.material.uniforms.uClear.value = shot.clear ?? 0;
    A.beam.u.uDim.value = d * on * (shot.beams ?? 1); A.boards.u.uDim.value *= on * (shot.boards ?? 1); A.air.position.set(L.x, 0, L.z);
    for (const m of [this.show, this.gloss, this.haze]) { const u = m.material.uniforms; u.uT.value = this.t; dim(m); u.uOn.value = this.front; u.uGate.value = glow; u.uOpen.value = this.open; }
    this.haze.material.uniforms.uMore.value = (shot.smoke ?? 1) * (1 + this.open * 1.5); this.gloss.material.uniforms.uPool.value.set(...(shot.pool || [1, 1])); this.tools.material.userData.u.uLit.value = d * clamp(this.front + 3) * (shot.lit ?? 1);
    const e = this.embers; e.visible = this.fire > 0.01; if (e.visible) { const u = e.material.uniforms; u.uT.value = this.t; u.uK.value = this.fire; u.uPx.value = this.stage.sh; dim(e); }
    this.hang.visible = !!shot.gong; this.belt.material.userData.u.uT.value = this.t; const seat = shot.seat; this.seat.visible = !!seat; if (seat) { this.seat.position.set(seat.x, 0, seat.z); this.seat.rotation.y = seat.yaw; this.seat.userData.gloves.visible = !!seat.gloves; }
    this.curtain.visible = this.stage.tier > 0 && (shot.soft ?? 0) > 0; this.curtain.material.uniforms.uAt.value = shot.focus ?? 5;
    // Shadows under those who stand on the floors of the gym and of the walkway, and under the first four in the pools of light.
    const f = this.floors.material, u2 = f.userData.u, u1 = A.floor.userData.u; u2.uLampA.value.copy(u1.uLampA.value); u2.uLampB.value.copy(u1.uLampB.value); if (rigs) groundTrack(f, gym);
    this.gloss.material.uniforms.uMen.value.forEach((v, i) => { const r = rigs && rigs[i]; if (r) v.set(r.p.pelvis.x, r.p.pelvis.z, 0.16, 0.72); else v.w = 0; });
    const fx = this.stage.fx; fx.soft = shot.soft ?? 0; fx.exposure = shot.exposure ?? A.A.exposure; fx.vignette = shot.vignette ?? 0.85; fx.bloom = shot.bloom ?? 0.40; fx.sat = shot.sat ?? A.A.sat;
  }
  dispose() { for (const m of this.own) { m.geometry.dispose(); m.material.dispose(); for (const t of [m.userData.tex || []].flat()) t.dispose(); } this.arena.dispose(); }
}
