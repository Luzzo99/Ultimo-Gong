// Key poses. Everything is written for an orthodox boxer: L = lead (left) side, R = rear.
// x: + is the lead side, y: up, z: towards the opponent. Angles in radians.
//   pel offset, pelR pitch/yaw/roll, spn pitch/yaw/roll, hed pitch/yaw/roll,
//   cla shoulder up/forward, han knuckles, dir knuckle direction, dor back of the hand,
//   pol elbow direction, foo foot x/z/yaw, hee heel raise/lift
import * as THREE from 'three';
import { bend, CH, newPose } from './rig.js';

const raw = (base, changes) => {
  const P = base ? base.slice() : newPose();
  for (const k in changes) for (let i = 0; i < changes[k].length; i++) if (changes[k][i] !== null) P[CH[k] + i] = changes[k][i];
  return P;
};
/** A finished pose with some changes; elbows that are given are measured on the new pose. */
export const make = (base, changes) => bend(raw(base, changes), 'LR'.replace(changes.polL ? '' : 'L', '').replace(changes.polR ? '' : 'R', ''));

const READY = raw(null, {
  pel: [0, -0.075, 0], pelR: [0.06, -0.62, 0], spn: [0.20, 0.06, 0], hed: [0.13, 0, 0],
  claL: [-0.02, 0.20], hanL: [0.115, 0.115, 0.40], dirL: [-0.18, 0.80, 0.60], dorL: [0.80, -0.05, 0.50], polL: [0.40, -1, 0.05],
  claR: [0.06, 0.08], hanR: [-0.105, 0.125, 0.25], dirR: [0.16, 0.93, 0.34], dorR: [-1, 0.05, 0.25], polR: [-0.35, -1, -0.05],
  heeR: [0.42, 0], heeL: [0.05, 0],
});

export const POSE = {
  ready: READY,
  // Gloves glued to the forehead, elbows on the ribs.
  high: raw(READY, { pel: [0, -0.10, -0.03], pelR: [0.06, -0.44, 0], spn: [0.34, 0.14, 0], hed: [0.30, 0, 0], claL: [0.14, 0.34], claR: [0.14, 0.30],
    hanL: [0.062, 0.175, 0.262], dirL: [-0.10, 0.98, 0.12], dorL: [0.55, -0.05, 0.85], polL: [0.15, -1, 0.25],
    hanR: [-0.066, 0.170, 0.248], dirR: [0.10, 0.98, 0.12], dorR: [-0.55, -0.05, 0.85], polR: [-0.15, -1, 0.25] }),
  // Gloves of a man in the middle of a dodge: by the cheeks, whatever the body does.
  cover: raw(READY, { claL: [0.12, 0.26], claR: [0.12, 0.24],
    hanL: [0.085, 0.150, 0.285], dirL: [-0.12, 0.96, 0.24], dorL: [0.62, -0.05, 0.78], polL: [0.18, -1, 0.20],
    hanR: [-0.088, 0.150, 0.258], dirR: [0.12, 0.97, 0.18], dorR: [-0.68, -0.05, 0.72], polR: [-0.18, -1, 0.18] }),
  low: raw(READY, { pel: [0, -0.13, -0.05], pelR: [0.06, -0.46, 0], spn: [0.40, 0.12, 0], hed: [0.02, 0, 0], claL: [0.04, 0.35], claR: [0.04, 0.30],
    hanL: [0.085, -0.030, 0.300], dirL: [-0.30, 0.88, 0.35], dorL: [0.60, 0, 0.80], polL: [0.20, -1, 0.20],
    hanR: [-0.095, -0.020, 0.270], dirR: [0.30, 0.88, 0.35], dorR: [-0.60, 0, 0.80], polR: [-0.20, -1, 0.20] }),
  // Both gloves on the other one's chest: get off me.
  push: raw(READY, { pel: [0, -0.10, 0.09], pelR: [0.12, -0.40, 0], spn: [0.30, 0.10, 0], hed: [0.16, 0, 0], claL: [0.16, 0.50], claR: [0.16, 0.50],
    hanL: [0.13, 0.00, 0.66], dirL: [-0.10, 0.55, 0.83], dorL: [0.35, 0.75, -0.45], polL: [0.6, -1, 0], hanR: [-0.13, 0.00, 0.62], dirR: [0.10, 0.55, 0.83], dorR: [-0.35, 0.75, -0.45], polR: [-0.6, -1, 0] }),
  // Hands down, chest open: the invitation to hit.
  open: raw(READY, { spn: [0.14, 0.08, 0], hed: [0.08, 0, 0], hanL: [0.17, -0.045, 0.38], dirL: [-0.25, 0.55, 0.80], hanR: [-0.15, 0.055, 0.28], dirR: [0.20, 0.80, 0.55], pel: [0, -0.06, 0.01] }),
  stun: raw(READY, { pel: [0, -0.13, -0.04], pelR: [0.0, -0.45, 0], spn: [0.10, 0.10, 0.06], hed: [-0.10, 0.10, 0.18], claL: [-0.05, 0], claR: [-0.05, 0],
    hanL: [0.21, -0.20, 0.27], dirL: [0, 0.05, 1], dorL: [0.7, 0.6, 0], polL: [0.5, -1, -0.3], hanR: [-0.20, -0.20, 0.25], dirR: [0, 0.05, 1], dorR: [-0.7, 0.6, 0], polR: [-0.5, -1, -0.3] }),
  gasp: raw(READY, { pel: [0, -0.10, -0.05], spn: [0.52, 0.05, 0], hed: [0.12, 0, 0.05], claL: [0.06, 0.2], claR: [0.06, 0.2],
    hanL: [0.15, -0.30, 0.26], dirL: [-0.1, -0.35, 0.9], dorL: [0.6, 0.8, 0.2], polL: [0.7, -0.8, -0.4], hanR: [-0.15, -0.30, 0.25], dirR: [0.1, -0.35, 0.9], dorR: [-0.6, 0.8, 0.2], polR: [-0.7, -0.8, -0.4] }),
  // One knee down, gloves on the canvas.
  kneel: raw(READY, { pel: [0, -0.50, 0.02], pelR: [0.55, -0.35, 0], spn: [0.65, 0.05, 0], hed: [0.35, 0, 0], claL: [0, 0.3], claR: [0, 0.3],
    hanL: [0.20, -0.46, 0.30], dirL: [0, -0.7, 0.7], dorL: [0, 0.7, 0.7], polL: [0.6, 0.2, -0.6], hanR: [-0.20, -0.46, 0.28], dirR: [0, -0.7, 0.7], dorR: [0, 0.7, 0.7], polR: [-0.6, 0.2, -0.6], heeR: [1.1, 0] }),
  // The winner: first both arms up to the crowd, then one glove to the lamps. The weight on one leg, the shoulders turned and never level.
  roar: raw(READY, { pel: [-0.02, -0.02, 0], pelR: [-0.02, -0.34, 0.05], spn: [-0.08, -0.04, -0.10], hed: [-0.16, 0.14, 0.05], claL: [0.26, 0.04], claR: [0.18, 0],
    hanL: [0.45, 0.50, 0.15], dirL: [-0.10, 1, 0.10], dorL: [1, 0, -0.6], polL: [1, -0.5, 0], hanR: [-0.47, 0.43, -0.02], dirR: [0.10, 1, 0.02], dorR: [-1, 0, -0.6], polR: [-1, -0.7, 0.1], heeR: [0.25, 0], fooL: [0.02, -0.12, 0.3], fooR: [-0.02, 0.12, 0.55] }),
  win: raw(READY, { pel: [-0.03, -0.02, 0], pelR: [-0.02, -0.40, 0.06], spn: [-0.07, -0.06, -0.16], hed: [-0.12, 0.20, 0.04], claL: [-0.10, 0.04], claR: [0.34, 0.02],
    hanL: [0.35, -0.22, 0.26], dirL: [-0.15, 0.40, 0.90], dorL: [1, 0, 0.3], polL: [1, -0.8, -0.3], hanR: [-0.30, 0.60, 0.06], dirR: [-0.06, 1, 0.05], dorR: [-1, 0, -0.6], polR: [-1, -0.3, 0.1], heeR: [0.30, 0], fooL: [0.02, -0.12, 0.3], fooR: [-0.02, 0.12, 0.55] }),
  sit: raw(READY, { pel: [0, -0.42, 0], pelR: [-0.08, 0, 0], spn: [0.18, 0, 0], hed: [0.0, 0, 0], claL: [0, 0.1], claR: [0, 0.1],
    hanL: [0.30, -0.30, 0.34], dirL: [0.1, -0.1, 1], dorL: [0.4, 0.9, 0], polL: [0.8, -0.6, -0.3], hanR: [-0.30, -0.30, 0.34], dirR: [-0.1, -0.1, 1], dorR: [-0.4, 0.9, 0], polR: [-0.8, -0.6, -0.3], heeR: [0, 0] }),
  // Beaten on points: arms down, head low.
  rest: raw(READY, { pel: [0, -0.02, 0], pelR: [0, -0.12, 0], spn: [0.12, 0.02, 0], hed: [0.32, 0, 0], claL: [-0.12, 0.05], claR: [-0.12, 0.05], hanL: [0.24, -0.42, 0.08], dirL: [0.05, -1, 0.2], dorL: [1, 0, 0.1], polL: [0.6, 0, -1], hanR: [-0.24, -0.42, 0.08], dirR: [-0.05, -1, 0.2], dorR: [-1, 0, 0.1], polR: [-0.6, 0, -1] }),
  // Weigh-in and versus screen: arms crossed in front, chest up.
  pose: raw(READY, { pel: [0, -0.02, 0], pelR: [0, -0.22, 0], spn: [0.0, 0.04, 0], hed: [0.05, 0, 0], claL: [-0.13, 0.14], claR: [-0.13, 0.14],
    hanL: [0.17, 0.02, 0.31], dirL: [-0.45, 0.75, 0.40], dorL: [0.75, 0, 0.6], polL: [0.7, -0.9, 0], hanR: [-0.17, 0.02, 0.31], dirR: [0.45, 0.75, 0.40], dorR: [-0.75, 0, 0.6], polR: [-0.7, -0.9, 0], heeR: [0, 0], fooR: [0, 0.08, 0.35] }),
};

/** load = wind-up, hit = contact, thru = follow-through; arc bends the path of the fist; step = lunge (m). */
export const STRIKE = {
  straightL: { step: 0.13, arc: [0.02, 0, 0],
    load: { pel: [0, -0.08, -0.03], spn: [0.18, 0.18, 0], hanL: [0.15, 0.10, 0.31], polL: [0.5, -1, -0.1] },
    hit: { pel: [0.01, -0.085, 0.07], pelR: [0.10, -0.80, 0], spn: [0.24, -0.30, 0], hed: [0.17, 0, 0.05], claL: [0.24, 0.50], hanL: [0.02, 0.12, 0.80], dirL: [0, 0.03, 1], dorL: [0.12, 1, 0], polL: [0.55, -1, 0], hanR: [-0.075, 0.150, 0.225] } },
  straightR: { step: 0.15, arc: [-0.02, 0, 0],
    load: { pel: [0, -0.10, -0.07], pelR: [0.05, -0.80, 0], spn: [0.18, -0.16, 0.04], hanR: [-0.15, 0.10, 0.17], polR: [-0.5, -1, -0.3], hanL: [0.10, 0.13, 0.42] },
    hit: { pel: [0.02, -0.105, 0.10], pelR: [0.14, 0.12, 0], spn: [0.26, 0.48, 0], hed: [0.18, 0, -0.06], claR: [0.24, 0.52], hanR: [0.0, 0.12, 0.82], dirR: [0, 0.02, 1], dorR: [-0.12, 1, 0], polR: [-0.6, -1, 0], hanL: [0.10, 0.155, 0.23], dirL: [-0.12, 0.95, 0.2], heeR: [0.95, 0], fooR: [0.02, 0.05, 0.62] },
    thru: { pelR: [0.16, 0.22, 0], spn: [0.32, 0.55, 0] } },
  hookL: { step: 0.32, turn: [0.56, 50, 14, -32],
    load: { pel: [0.05, -0.12, -0.01], pelR: [0.06, -0.36, 0], spn: [0.18, 0.40, -0.04], claL: [0.34, 0.02], hanL: [0.30, 0.10, 0.28], dirL: [-0.64, 0, 0.77], dorL: [0.45, 0.90, 0.30], polL: [1, 0.05, -0.35], hanR: [-0.085, 0.145, 0.235] },
    hit: { pel: [-0.02, -0.095, 0.06], pelR: [0.03, -0.80, 0.02], spn: [0.10, 0.00, 0.04], hed: [0.14, 0, 0.05], claL: [0.44, 0.30], hanL: [0.12, 0.10, 0.50], dirL: [-0.61, 0, 0.79], dorL: [0.10, 0.95, 0.10], polL: [1, 0, -0.35], hanR: [-0.080, 0.150, 0.225], heeL: [0.70, 0], fooL: [0, 0, -0.70] },
    thru: { pel: [-0.03, -0.095, 0.06], pelR: [0.03, -1.14, 0.02], spn: [0.10, -0.52, 0.06], fooL: [0, 0, -0.95] } },
  hookR: { step: 0.28, turn: [0.58, 50, 14, -32],
    load: { pel: [-0.03, -0.12, -0.05], pelR: [0.05, -0.88, 0], spn: [0.18, -0.34, 0.06], claR: [0.34, 0.00], hanR: [-0.36, 0.10, 0.22], dirR: [0.64, 0, 0.77], dorR: [-0.45, 0.90, 0.30], polR: [-1, 0.05, -0.35], hanL: [0.092, 0.152, 0.26], dirL: [-0.12, 0.95, 0.25] },
    hit: { pel: [-0.08, -0.10, 0.09], pelR: [0.04, 0.12, -0.02], spn: [0.12, 0.28, -0.04], hed: [0.15, 0, -0.05], claR: [0.44, 0.34], hanR: [-0.10, 0.10, 0.52], dirR: [0.61, 0, 0.79], dorR: [-0.10, 0.95, 0.10], polR: [-1, 0, -0.35], hanL: [0.09, 0.155, 0.23], dirL: [-0.12, 0.95, 0.2], heeR: [0.95, 0], fooR: [0.03, 0.05, 0.80] },
    thru: { pel: [-0.05, -0.10, 0.09], pelR: [0.04, 0.44, -0.03], spn: [0.12, 0.68, -0.06], fooR: [0.03, 0.05, 1.00] } },
  upperL: { step: 0.24, arc: [0.03, -0.10, 0.06],
    load: { pel: [0.05, -0.20, 0], pelR: [0.10, -0.35, -0.06], spn: [0.34, 0.34, -0.22], hed: [0.10, 0, -0.08], claL: [-0.05, 0.05], hanL: [0.20, -0.22, 0.26], dirL: [0, 0.10, 1], dorL: [0.45, -0.80, 0.2], polL: [0.5, -0.7, -0.6] },
    hit: { pel: [0, -0.045, 0.07], pelR: [0, -0.90, 0.02], spn: [0.04, -0.36, 0.06], hed: [0.06, 0, 0.05], claL: [0.36, 0.42], hanL: [0.0, 0.16, 0.50], dirL: [0, 0.97, 0.26], dorL: [0.05, -0.26, 1], polL: [0.35, -1, 0], hanR: [-0.080, 0.150, 0.225], heeL: [0.45, 0] },
    thru: { hanL: [-0.04, 0.42, 0.40], spn: [-0.04, -0.46, 0.08], claL: [0.6, 0.4] } },
  upperR: { step: 0.26, arc: [-0.03, -0.12, 0.06],
    load: { pel: [-0.04, -0.21, -0.04], pelR: [0.10, -0.85, 0.06], spn: [0.34, -0.26, 0.24], hed: [0.10, 0, 0.08], claR: [-0.05, 0.05], hanR: [-0.21, -0.24, 0.20], dirR: [0, 0.10, 1], dorR: [-0.45, -0.80, 0.2], polR: [-0.5, -0.7, -0.6], hanL: [0.10, 0.13, 0.34] },
    hit: { pel: [0.03, -0.040, 0.10], pelR: [0.02, 0.18, -0.02], spn: [0.04, 0.44, -0.06], hed: [0.06, 0, -0.05], claR: [0.36, 0.44], hanR: [0.02, 0.16, 0.52], dirR: [0, 0.97, 0.26], dorR: [-0.05, -0.26, 1], polR: [-0.35, -1, 0], hanL: [0.09, 0.150, 0.235], dirL: [-0.12, 0.95, 0.2], heeR: [0.95, 0], fooR: [0.02, 0.05, 0.62] },
    thru: { hanR: [0.05, 0.44, 0.42], spn: [-0.06, 0.55, -0.08], claR: [0.6, 0.4] } },
  bodyL: { step: 0.17, arc: [0.06, -0.02, 0],
    load: { pel: [0.03, -0.20, -0.02], pelR: [0.16, -0.45, 0], spn: [0.40, 0.25, -0.16], hed: [-0.06, 0, -0.06], hanL: [0.19, -0.04, 0.26], dirL: [0, 0.30, 0.95], dorL: [0.9, 0.3, 0] },
    hit: { pel: [0.01, -0.235, 0.09], pelR: [0.20, -0.85, 0], spn: [0.52, -0.28, -0.05], hed: [-0.18, 0, 0], claL: [0.12, 0.52], hanL: [0.03, -0.12, 0.74], dirL: [-0.05, -0.02, 1], dorL: [0.75, 0.65, 0], polL: [0.6, -1, 0], hanR: [-0.075, 0.150, 0.225] } },
  bodyR: { step: 0.18, arc: [-0.06, -0.02, 0],
    load: { pel: [-0.02, -0.20, -0.05], pelR: [0.15, -0.85, 0], spn: [0.38, -0.22, 0.16], hed: [-0.06, 0, 0.06], hanR: [-0.19, -0.04, 0.18], dirR: [0, 0.30, 0.95], dorR: [-0.9, 0.3, 0], hanL: [0.10, 0.13, 0.36] },
    hit: { pel: [0.02, -0.235, 0.11], pelR: [0.20, 0.10, 0], spn: [0.52, 0.42, 0.05], hed: [-0.18, 0, 0], claR: [0.12, 0.54], hanR: [0.0, -0.12, 0.76], dirR: [0.05, -0.02, 1], dorR: [-0.75, 0.65, 0], polR: [-0.6, -1, 0], hanL: [0.09, 0.155, 0.23], dirL: [-0.12, 0.95, 0.2], heeR: [0.95, 0], fooR: [0.02, 0.04, 0.60] } },
  // The player's signature: coils down, rises through the target.
  special: { step: 0.34, arc: [-0.05, -0.16, 0.05],
    load: { pel: [-0.07, -0.30, -0.10], pelR: [0.16, -1.05, 0.08], spn: [0.48, -0.42, 0.32], hed: [0.02, 0.05, 0.10], claR: [-0.1, -0.1], hanR: [-0.34, -0.30, 0.02], dirR: [-0.1, -0.10, 1], dorR: [-0.6, -0.7, 0.2], polR: [-0.6, -0.4, -0.9], hanL: [0.10, 0.12, 0.38], heeR: [0.7, 0] },
    hit: { pel: [0.05, 0.0, 0.16], pelR: [-0.02, 0.45, -0.04], spn: [-0.04, 0.60, -0.10], hed: [0.02, 0, -0.05], claR: [0.55, 0.5], hanR: [0.02, 0.18, 0.54], dirR: [0, 0.97, 0.26], dorR: [-0.05, -0.26, 1], polR: [-0.35, -1, 0], hanL: [0.12, 0.10, 0.20], heeR: [1.1, 0], heeL: [0.5, 0], fooR: [0.05, 0.12, 0.80] },
    thru: { pel: [0.05, 0.03, 0.18], hanR: [0.08, 0.60, 0.40], spn: [-0.16, 0.75, -0.12], claR: [0.9, 0.4] } },

  // ---- special counters (specials.js). Each one starts from the place where its dodge has left the body.
  // Risacca: he goes out with the wave and comes back with it, the whole trunk behind a wide hook that passes over the shoulder.
  risaccaL: { step: 0.34, turn: [0.62, 58, 14, -44], thruK: true,
    load: { pel: [0.10, -0.19, -0.02], pelR: [0.12, -0.10, -0.10], spn: [0.34, 0.52, -0.22], hed: [0.06, -0.10, -0.12], claL: [0.30, -0.12], hanL: [0.40, 0.08, 0.16], dirL: [-0.50, 0, 0.87], dorL: [0.50, 0.85, 0], polL: [1, 0.05, -0.50], hanR: [-0.085, 0.150, 0.250], heeL: [0.10, 0], heeR: [0.65, 0] },
    hit: { pel: [-0.03, -0.085, 0.10], pelR: [0.04, -0.94, 0.03], spn: [0.12, -0.10, 0.08], hed: [0.14, 0, 0.08], claL: [0.50, 0.32], hanL: [0.12, 0.11, 0.52], dirL: [-0.61, 0, 0.79], dorL: [0.05, 0.95, 0.10], polL: [1, 0, -0.40], hanR: [-0.080, 0.150, 0.225], heeL: [0.95, 0], fooL: [0, 0.02, -0.80] },
    thru: { pel: [-0.05, -0.10, 0.12], pelR: [0.06, -1.38, 0.05], spn: [0.18, -0.80, 0.14], claL: [0.42, 0.45], fooL: [0, 0.02, -1.10] } },
  risaccaR: { step: 0.34, turn: [0.66, 58, 14, -44], thruK: true,
    load: { pel: [-0.10, -0.19, -0.06], pelR: [0.10, -1.15, 0.10], spn: [0.34, -0.50, 0.22], hed: [0.06, 0.10, 0.12], claR: [0.30, -0.14], hanR: [-0.44, 0.08, 0.12], dirR: [0.50, 0, 0.87], dorR: [-0.50, 0.85, 0], polR: [-1, 0.05, -0.50], hanL: [0.092, 0.150, 0.260], heeR: [0.20, 0] },
    hit: { pel: [-0.03, -0.095, 0.13], pelR: [0.08, 0.22, -0.03], spn: [0.16, 0.30, -0.08], hed: [0.15, 0, -0.08], claR: [0.50, 0.36], hanR: [-0.10, 0.11, 0.54], dirR: [0.61, 0, 0.79], dorR: [-0.05, 0.95, 0.10], polR: [-1, 0, -0.40], hanL: [0.09, 0.155, 0.23], dirL: [-0.12, 0.95, 0.2], heeR: [1.05, 0], fooR: [0.05, 0.08, 0.95] },
    thru: { pel: [0.05, -0.11, 0.15], pelR: [0.10, 0.70, -0.06], spn: [0.22, 0.90, -0.14], claR: [0.42, 0.46], fooR: [0.05, 0.08, 1.20] } },
  // Stoccata: from out of reach, off the back foot, the body in one line from the heel to the knuckles.
  stoccataR: { step: 0.44, arc: [-0.01, 0.01, 0], thruK: true,
    load: { pel: [0, -0.15, -0.17], pelR: [-0.04, -0.92, 0], spn: [0.10, -0.24, 0.05], hed: [0.10, 0, 0], hanR: [-0.16, 0.06, 0.12], dirR: [0.05, 0.35, 0.93], polR: [-0.5, -1, -0.4], hanL: [0.12, 0.12, 0.44], heeR: [0.10, 0], heeL: [0.35, 0] },
    hit: { pel: [0.03, -0.150, 0.24], pelR: [0.26, 0.28, 0], spn: [0.32, 0.58, -0.03], hed: [0.10, 0, -0.08], claR: [0.30, 0.66], hanR: [0.0, 0.11, 0.88], dirR: [0, 0.0, 1], dorR: [-0.05, 1, 0], polR: [-0.65, -0.9, 0], hanL: [0.17, 0.02, 0.10], dirL: [-0.1, 0.75, 0.5], polL: [0.6, -0.9, -0.5], heeR: [1.20, 0], fooR: [0.02, -0.14, 0.60], fooL: [0, 0.08, 0] },
    thru: { pelR: [0.30, 0.38, 0], spn: [0.38, 0.68, -0.03] } },
  // Mannaia: the arm goes up behind the ear and comes down over the gloves like something falling.
  mannaiaR: { step: 0.28, arc: [-0.12, 0.30, 0.02], thruK: true,
    load: { pel: [-0.05, -0.07, -0.08], pelR: [0.02, -1.00, 0.06], spn: [0.02, -0.40, 0.22], hed: [0.12, 0.05, 0.08], claR: [0.55, -0.20], hanR: [-0.30, 0.34, 0.02], dirR: [0.05, 0.85, 0.50], dorR: [-0.7, 0.2, -0.6], polR: [-0.9, 0.25, -0.5], hanL: [0.11, 0.09, 0.40], heeR: [0.30, 0] },
    hit: { pel: [0.06, -0.15, 0.13], pelR: [0.24, 0.38, -0.06], spn: [0.46, 0.60, -0.20], hed: [0.10, 0, -0.16], claR: [0.66, 0.46], hanR: [0.03, 0.17, 0.66], dirR: [0.22, -0.52, 0.83], dorR: [-0.05, 0.85, 0.52], polR: [-0.75, 0.70, -0.20], hanL: [0.10, 0.12, 0.22], dirL: [-0.12, 0.95, 0.2], heeR: [1.05, 0], fooR: [0.04, 0.08, 0.80] },
    thru: { pel: [0.08, -0.20, 0.15], spn: [0.62, 0.74, -0.24], hanR: [0.20, -0.12, 0.52], claR: [0.36, 0.55] } },
  // Cardine: turned round him like a door, the front hand goes in under the elbow.
  cardineL: { step: 0.26, arc: [0.16, -0.06, 0.03], thruK: true,
    load: { pel: [0.07, -0.26, -0.03], pelR: [0.18, -0.12, -0.08], spn: [0.42, 0.44, -0.30], hed: [-0.04, -0.06, -0.10], claL: [-0.05, -0.05], hanL: [0.34, -0.20, 0.14], dirL: [0.10, 0.05, 1], dorL: [0.85, 0.35, 0], polL: [0.9, -0.55, -0.6], hanR: [-0.080, 0.150, 0.240] },
    hit: { pel: [-0.03, -0.225, 0.12], pelR: [0.18, -1.05, 0.03], spn: [0.46, -0.44, 0.04], hed: [-0.14, 0, 0.04], claL: [0.10, 0.50], hanL: [0.0, -0.15, 0.58], dirL: [-0.62, 0.22, 0.76], dorL: [0.55, 0.75, 0.25], polL: [0.95, -0.35, -0.35], hanR: [-0.075, 0.150, 0.225], heeL: [0.85, 0], fooL: [0, 0, -0.70] },
    thru: { pelR: [0.18, -1.22, 0.05], spn: [0.44, -0.62, 0.08], hanL: [-0.20, -0.05, 0.50] } },

  // ---- the series. Grandine: from above, elbows high, chin behind the shoulders, each blow leaving while the one before comes home.
  gran1L: { step: 0.16, arc: [0.03, 0.08, 0],
    load: { pel: [0.02, -0.07, -0.02], pelR: [0.04, -0.62, 0], spn: [0.18, 0.14, -0.08], hed: [0.12, 0, 0], claL: [0.24, 0.02], hanL: [0.17, 0.21, 0.24], dirL: [0, 0.45, 0.89], dorL: [0.45, 0.80, 0.1], polL: [0.9, -0.35, -0.2], hanR: [-0.09, 0.165, 0.250] },
    hit: { pel: [0.0, -0.10, 0.10], pelR: [0.14, -1.00, 0], spn: [0.32, -0.34, 0.02], hed: [0.12, 0, 0.05], claL: [0.46, 0.56], hanL: [0.02, 0.155, 0.76], dirL: [0.04, -0.24, 0.97], dorL: [0.10, 0.96, 0.24], polL: [0.80, 0.05, -0.1], hanR: [-0.12, 0.19, 0.20], heeL: [0.35, 0] } },
  gran2R: { step: 0.16, arc: [-0.03, 0.08, 0],
    load: { pel: [-0.01, -0.09, 0.02], pelR: [0.08, -0.80, 0], spn: [0.28, -0.20, 0.08], hed: [0.12, 0, 0], claR: [0.26, 0.0], hanR: [-0.18, 0.22, 0.20], dirR: [0, 0.45, 0.89], dorR: [-0.45, 0.80, 0.1], polR: [-0.9, -0.35, -0.2], hanL: [0.12, 0.17, 0.42] },
    hit: { pel: [0.03, -0.12, 0.14], pelR: [0.16, 0.10, 0], spn: [0.36, 0.46, -0.04], hed: [0.12, 0, -0.05], claR: [0.48, 0.58], hanR: [-0.01, 0.155, 0.78], dirR: [-0.03, -0.26, 0.97], dorR: [-0.10, 0.96, 0.24], polR: [-0.80, 0.05, -0.1], hanL: [0.11, 0.19, 0.22], heeR: [0.90, 0], fooR: [0.02, 0.02, 0.45] } },
  gran3L: { step: 0.24, turn: [0.50, 48, 14, -26],
    load: { pel: [0.05, -0.12, 0.05], pelR: [0.10, -0.25, -0.05], spn: [0.32, 0.38, -0.12], hed: [0.10, 0, -0.06], claL: [0.36, -0.06], hanL: [0.32, 0.13, 0.24], dirL: [-0.67, 0, 0.74], dorL: [0.35, 0.90, 0], polL: [1, 0.05, -0.4], hanR: [-0.09, 0.165, 0.235] },
    hit: { pel: [-0.02, -0.10, 0.12], pelR: [0.05, -0.86, 0.03], spn: [0.14, 0.00, 0.06], hed: [0.12, 0, 0.06], claL: [0.52, 0.34], hanL: [0.11, 0.13, 0.50], dirL: [-0.61, 0, 0.79], dorL: [0.05, 0.95, 0.10], polL: [1, 0, -0.35], hanR: [-0.10, 0.17, 0.21], heeL: [0.85, 0], fooL: [0, 0.02, -0.55] },
    thru: { pel: [-0.03, -0.10, 0.13], pelR: [0.06, -1.12, 0.04], spn: [0.14, -0.46, 0.08], fooL: [0, 0.02, -0.80] } },
  gran4R: { step: 0.34, turn: [0.68, 60, 14, -44], thruK: true,
    load: { pel: [-0.07, -0.10, -0.06], pelR: [0.04, -1.25, 0.08], spn: [0.14, -0.55, 0.20], hed: [0.12, 0.25, 0.08], claR: [0.55, -0.24], hanR: [-0.44, 0.24, 0.08], dirR: [0.50, 0, 0.87], dorR: [-0.4, 0.9, 0], polR: [-1, 0.10, -0.6], hanL: [0.10, 0.155, 0.28], heeR: [0.15, 0], heeL: [0.35, 0] },
    hit: { pel: [-0.05, -0.10, 0.15], pelR: [0.08, 0.26, -0.04], spn: [0.16, 0.32, -0.07], hed: [0.14, 0, -0.12], claR: [0.56, 0.38], hanR: [-0.10, 0.13, 0.54], dirR: [0.61, 0, 0.79], dorR: [-0.05, 0.95, 0.10], polR: [-1, 0, -0.35], hanL: [0.11, 0.14, 0.21], dirL: [-0.1, 0.9, 0.3], heeR: [1.12, 0], fooR: [0.05, 0.12, 0.92] },
    thru: { pel: [0.06, -0.18, 0.20], pelR: [0.18, 0.76, -0.07], spn: [0.40, 0.92, -0.18], claR: [0.40, 0.52], fooR: [0.05, 0.12, 1.20] } },
  // Argano: down under his elbow with the whole weight, and up again with the other hand like a rope that is wound in.
  arga1R: { step: 0.24, arc: [-0.14, -0.08, 0.02],
    load: { pel: [-0.05, -0.29, -0.04], pelR: [0.20, -1.10, 0.05], spn: [0.52, -0.42, 0.28], hed: [-0.10, 0, 0.08], hanR: [-0.32, -0.24, 0.10], dirR: [-0.05, 0.0, 1], dorR: [-0.80, 0.30, 0], polR: [-0.9, -0.6, -0.5], hanL: [0.09, 0.15, 0.32] },
    hit: { pel: [0.05, -0.30, 0.17], pelR: [0.26, 0.34, -0.03], spn: [0.62, 0.56, 0.00], hed: [-0.24, 0, 0], claR: [0.08, 0.56], hanR: [0.02, -0.17, 0.64], dirR: [0.55, 0.30, 0.78], dorR: [-0.55, 0.78, 0.1], polR: [-0.95, -0.45, -0.3], hanL: [0.10, 0.165, 0.22], dirL: [-0.12, 0.95, 0.2], heeR: [1.0, 0], fooR: [0.02, 0.05, 0.80] } },
  arga2L: { step: 0.26, arc: [0.06, -0.20, 0.05], thruK: true,
    load: { pel: [0.09, -0.33, 0.06], pelR: [0.20, 0.10, -0.08], spn: [0.54, 0.54, -0.28], hed: [-0.06, 0, -0.10], claL: [-0.10, 0], hanL: [0.31, -0.36, 0.12], dirL: [0, -0.10, 1], dorL: [0.50, -0.80, 0.2], polL: [0.7, -0.4, -0.8], hanR: [-0.085, 0.155, 0.225], heeR: [0.6, 0] },
    hit: { pel: [-0.02, 0.025, 0.14], pelR: [-0.06, -1.02, 0.04], spn: [-0.10, -0.50, 0.10], hed: [-0.02, 0, 0.05], claL: [0.62, 0.46], hanL: [0.0, 0.19, 0.50], dirL: [0, 0.98, 0.22], dorL: [0.05, -0.22, 1], polL: [0.30, -1, 0], hanR: [-0.13, 0.06, 0.16], dirR: [0.1, 0.8, 0.5], heeL: [1.05, 0], heeR: [0.95, 0], fooL: [0, 0.03, -0.45] },
    thru: { pel: [-0.03, 0.05, 0.16], hanL: [-0.08, 0.60, 0.36], spn: [-0.20, -0.66, 0.12], claL: [0.92, 0.36] } },

  // ---- finishing moves. L'ultimo gong: the belly, the chin that comes up, and the blow of the mallet, from as far back as an arm goes.
  gong1R: { step: 0.30, arc: [-0.18, -0.08, 0.02],
    load: { pel: [-0.05, -0.27, -0.05], pelR: [0.16, -1.05, 0.06], spn: [0.44, -0.40, 0.26], hed: [-0.04, 0, 0.08], hanR: [-0.36, -0.20, 0.10], dirR: [-0.1, 0.05, 1], dorR: [-0.85, 0.35, 0], polR: [-0.9, -0.55, -0.6], hanL: [0.10, 0.13, 0.34] },
    hit: { pel: [0.03, -0.25, 0.14], pelR: [0.20, 0.30, 0], spn: [0.50, 0.50, 0.02], hed: [-0.16, 0, 0], claR: [0.12, 0.54], hanR: [0.0, -0.15, 0.64], dirR: [0.45, 0.20, 0.86], dorR: [-0.6, 0.75, 0.1], polR: [-0.95, -0.35, -0.3], hanL: [0.09, 0.155, 0.23], heeR: [0.95, 0], fooR: [0.02, 0.05, 0.75] } },
  gong2L: { step: 0.30, arc: [0.05, -0.16, 0.05],
    load: { pel: [0.07, -0.27, 0.05], pelR: [0.12, -0.05, -0.08], spn: [0.40, 0.46, -0.26], hed: [0.02, 0, -0.08], claL: [-0.08, 0], hanL: [0.27, -0.28, 0.16], dirL: [0, 0.05, 1], dorL: [0.45, -0.80, 0.2], polL: [0.6, -0.5, -0.8], hanR: [-0.085, 0.150, 0.230] },
    hit: { pel: [0, 0.005, 0.12], pelR: [-0.04, -0.95, 0.03], spn: [-0.04, -0.44, 0.08], hed: [0.02, 0, 0.05], claL: [0.50, 0.44], hanL: [0.0, 0.18, 0.50], dirL: [0, 0.97, 0.26], dorL: [0.05, -0.26, 1], polL: [0.35, -1, 0], hanR: [-0.080, 0.150, 0.225], heeL: [0.90, 0], heeR: [0.80, 0] },
    thru: { hanL: [-0.05, 0.50, 0.40], spn: [-0.12, -0.55, 0.10], claL: [0.75, 0.4] } },
  gong3R: { step: 0.40, turn: [0.74, 70, 14, -48], thruK: true,
    load: { pel: [-0.10, -0.13, -0.20], pelR: [0.00, -1.45, 0.10], spn: [0.02, -0.70, 0.24], hed: [0.10, 0.60, 0.06], claR: [0.40, -0.40], hanR: [-0.56, 0.10, -0.16], dirR: [0.34, 0, 0.94], dorR: [-0.2, 0.95, 0.1], polR: [-1, 0.1, -0.8], hanL: [0.14, 0.14, 0.34], dirL: [-0.05, 0.85, 0.50], heeR: [0.05, 0], heeL: [0.55, 0], fooR: [-0.04, -0.12, 0.35] },
    hit: { pel: [0.00, -0.09, 0.22], pelR: [0.08, 0.36, -0.05], spn: [0.16, 0.40, -0.10], hed: [0.14, -0.10, -0.08], claR: [0.54, 0.40], hanR: [-0.10, 0.12, 0.56], dirR: [0.61, 0, 0.79], dorR: [-0.05, 0.95, 0.10], polR: [-1, 0, -0.35], hanL: [0.13, 0.10, 0.18], dirL: [-0.1, 0.85, 0.4], heeR: [1.20, 0], fooR: [0.08, 0.16, 1.05] },
    thru: { pel: [0.10, -0.13, 0.24], pelR: [0.14, 1.05, -0.08], spn: [0.26, 1.05, -0.18], claR: [0.40, 0.50], fooR: [0.08, 0.16, 1.35] } },
  // Mareggiata: four waves, and the one that lifts him.
  mare5L: { step: 0.40, arc: [0.08, -0.22, 0.05], thruK: true,
    load: { pel: [0.10, -0.36, -0.04], pelR: [0.22, 0.05, -0.10], spn: [0.55, 0.62, -0.34], hed: [-0.08, -0.10, -0.12], claL: [-0.12, -0.05], hanL: [0.36, -0.40, 0.02], dirL: [0.1, -0.30, 0.95], dorL: [0.55, -0.75, 0.2], polL: [0.7, -0.3, -0.9], hanR: [-0.085, 0.150, 0.230], heeR: [0.75, 0], heeL: [0.15, 0] },
    hit: { pel: [-0.02, 0.045, 0.18], pelR: [-0.08, -1.10, 0.05], spn: [-0.12, -0.58, 0.12], hed: [-0.04, 0, 0.06], claL: [0.70, 0.46], hanL: [0.0, 0.20, 0.50], dirL: [0, 0.98, 0.20], dorL: [0.05, -0.20, 1], polL: [0.30, -1, 0], hanR: [-0.15, 0.02, 0.14], dirR: [0.1, 0.7, 0.6], heeL: [1.15, 0.02], heeR: [1.10, 0], fooL: [0, 0.05, -0.55] },
    thru: { pel: [-0.03, 0.075, 0.20], hanL: [-0.06, 0.70, 0.34], spn: [-0.24, -0.74, 0.14], claL: [1.0, 0.35] } },
  // Sipario: a long hand that holds him where he is, and the straight that closes the show.
  sip1L: { step: 0.26, arc: [0.02, 0, 0],
    load: { pel: [0, -0.09, -0.05], spn: [0.10, 0.20, 0], hanL: [0.16, 0.09, 0.28], polL: [0.5, -1, -0.1], hanR: [-0.12, 0.11, 0.20] },
    hit: { pel: [0.01, -0.08, 0.10], pelR: [0.06, -1.00, 0], spn: [0.12, -0.38, 0], hed: [0.08, 0, 0.04], claL: [0.26, 0.60], hanL: [0.02, 0.13, 0.84], dirL: [0, 0.10, 1], dorL: [0.12, 1, 0], polL: [0.55, -1, 0], hanR: [-0.20, 0.10, 0.10], dirR: [0.1, 0.85, 0.5], polR: [-0.7, -0.8, -0.5] } },
  sip2R: { step: 0.46, arc: [-0.02, 0.03, 0], thruK: true,
    load: { pel: [-0.05, -0.17, -0.20], pelR: [-0.02, -1.30, 0.04], spn: [0.04, -0.55, 0.12], hed: [0.08, 0.40, 0.04], claR: [0.10, -0.30], hanR: [-0.28, 0.08, -0.06], dirR: [0, 0.25, 0.97], dorR: [-0.8, 0.5, 0], polR: [-0.6, -0.4, -1], hanL: [0.06, 0.13, 0.72], dirL: [-0.05, 0.55, 0.83], heeL: [0.30, 0], heeR: [0.05, 0] },
    hit: { pel: [0.05, -0.13, 0.28], pelR: [0.24, 0.52, 0], spn: [0.30, 0.72, -0.05], hed: [0.10, -0.06, -0.10], claR: [0.34, 0.68], hanR: [0.0, 0.12, 0.90], dirR: [0, -0.02, 1], dorR: [-0.05, 1, 0], polR: [-0.65, -0.85, 0], hanL: [0.30, -0.10, 0.02], dirL: [0.2, 0.2, 0.9], polL: [0.8, -0.6, -0.6], heeR: [1.20, 0], fooR: [0.03, 0.04, 0.85] },
    thru: { pelR: [0.28, 0.70, 0], spn: [0.36, 0.90, -0.06], hanR: [0.06, 0.10, 0.94] } },
  // Carillon: after three light notes he winds himself up like the spring of a music box, down and all the way round, and lets it go.
  cari4R: { step: 0.40, arc: [-0.08, -0.24, 0.05], thruK: true,
    load: { pel: [-0.10, -0.37, -0.10], pelR: [0.20, -1.50, 0.10], spn: [0.50, -0.66, 0.34], hed: [-0.04, 0.55, 0.10], claR: [-0.12, -0.20], hanR: [-0.42, -0.42, -0.06], dirR: [-0.15, -0.35, 0.92], dorR: [-0.60, -0.70, 0.1], polR: [-0.7, -0.3, -1], hanL: [0.14, 0.12, 0.40], heeL: [0.45, 0], heeR: [0.20, 0], fooR: [-0.03, -0.06, 0.30] },
    hit: { pel: [0.05, 0.035, 0.20], pelR: [-0.06, 0.58, -0.05], spn: [-0.10, 0.70, -0.12], hed: [-0.02, 0, -0.06], claR: [0.68, 0.48], hanR: [0.02, 0.19, 0.52], dirR: [0, 0.98, 0.20], dorR: [-0.05, -0.22, 1], polR: [-0.32, -1, 0], hanL: [0.24, 0.02, 0.10], dirL: [-0.1, 0.75, 0.5], polL: [0.7, -0.7, -0.5], heeR: [1.20, 0], heeL: [0.80, 0], fooR: [0.06, 0.12, 0.95] },
    thru: { pel: [0.06, 0.07, 0.22], pelR: [-0.12, 0.92, -0.06], hanR: [0.08, 0.68, 0.34], spn: [-0.24, 0.92, -0.14], claR: [1.0, 0.35] } },
  // Saracinesca: the arm goes up as far as it reaches, he stands on his toes, and everything comes down at once.
  sara3R: { step: 0.40, arc: [-0.04, 0.34, 0.10], thruK: true,
    load: { pel: [-0.07, 0.00, -0.16], pelR: [-0.08, -1.25, 0.10], spn: [-0.14, -0.46, 0.24], hed: [0.24, 0.40, 0.06], claR: [0.85, -0.15], hanR: [-0.24, 0.56, 0.02], dirR: [0.10, 0.97, -0.20], dorR: [-0.65, -0.1, -0.75], polR: [-1, 0.25, -0.35], hanL: [0.13, 0.10, 0.46], dirL: [-0.05, 0.60, 0.80], heeR: [0.75, 0], heeL: [0.70, 0], fooR: [-0.03, -0.10, 0.35] },
    hit: { pel: [0.07, -0.19, 0.22], pelR: [0.28, 0.52, -0.06], spn: [0.56, 0.66, -0.24], hed: [0.06, 0, -0.16], claR: [0.72, 0.50], hanR: [0.03, 0.17, 0.62], dirR: [0.24, -0.66, 0.71], dorR: [-0.05, 0.74, 0.67], polR: [-0.80, 0.66, -0.20], hanL: [0.20, 0.00, 0.10], dirL: [-0.1, 0.75, 0.5], heeR: [1.15, 0], fooR: [0.05, 0.10, 0.92] },
    thru: { pel: [0.10, -0.36, 0.24], pelR: [0.36, 0.78, -0.08], spn: [0.86, 0.84, -0.26], hanR: [0.22, -0.34, 0.42], claR: [0.30, 0.55] } },
};
for (const k in STRIKE) {
  const s = STRIKE[k];
  s.loadP = raw(READY, s.load);
  s.hitP = raw(READY, s.hit);
  s.thruP = raw(s.hitP, s.thru || {});
}

// Personal stances. Changes are applied on top of `ready` when nothing else is going on.
export const STYLE = {
  default: {},
  bullone: { bounce: 0.5, rate: 1.3, P: { hanL: [0.17, 0.05, 0.42], hanR: [-0.16, 0.03, 0.30], spn: [0.26, 0.06, 0], pel: [0, -0.06, 0] } },
  metronomo: { bounce: 1.1, rate: 1.333, P: { hanL: [0.12, 0.09, 0.48], pel: [0, -0.05, -0.02], spn: [0.12, 0.02, 0] } },
  gru: { bounce: 0.35, rate: 1.0, P: { hanL: [0.16, 0.10, 0.44], hanR: [-0.15, 0.10, 0.30], spn: [0.24, 0.06, 0], pel: [0, -0.09, 0] } },
  volpe: { bounce: 1.3, rate: 2.0, sway: 1.8, P: { hanL: [0.20, -0.02, 0.40], hanR: [-0.10, 0.10, 0.26], spn: [0.22, 0.10, 0.05] } },
  tamburo: { bounce: 0.9, rate: 1.8, sway: 1.5, P: { pel: [0, -0.15, 0.02], spn: [0.40, 0.04, 0], hanL: [0.09, 0.12, 0.31], hanR: [-0.09, 0.12, 0.25] } },
  cemento: { bounce: 0.25, rate: 0.9, P: { pel: [0, -0.11, 0], spn: [0.36, 0.0, 0], hanL: [0.08, 0.155, 0.29], hanR: [-0.08, 0.15, 0.27], hed: [0.28, 0, 0] } },
  specchio: { bounce: 1.0, rate: 1.7, P: {} },
  fulmine: { bounce: 1.7, rate: 2.4, sway: 1.4, P: { hanL: [0.20, -0.16, 0.34], dirL: [-0.1, 0.25, 0.95], hanR: [-0.12, 0.07, 0.25], pel: [0, -0.05, 0], spn: [0.12, 0.06, 0] } },
  // Philly shell: lead arm across the waist, rear glove by the cheek.
  santoro: { bounce: 0.7, rate: 1.4, sway: 1.2, P: { pelR: [0.03, -0.85, 0], spn: [0.06, -0.12, 0.10], hanL: [-0.02, -0.17, 0.28], dirL: [-0.85, 0.15, 0.35], dorL: [0.3, 0.2, 0.95], polL: [0.7, -1, 0], claL: [0.32, 0.2], hanR: [-0.085, 0.135, 0.245], hed: [0.16, 0, 0.06] } },
  // The boxers of the world.
  mistral: { bounce: 1.5, rate: 2.1, sway: 1.6, P: { hanL: [0.18, -0.06, 0.40], hanR: [-0.11, 0.08, 0.26], pel: [0, -0.04, 0], spn: [0.14, 0.05, 0.03] } },
  notaio: { bounce: 0.6, rate: 1.3, P: { hanL: [0.10, 0.10, 0.46], hanR: [-0.09, 0.13, 0.25], spn: [0.08, 0.04, 0], hed: [0.10, 0, 0] } },
  fegato: { bounce: 0.7, rate: 1.7, sway: 1.6, P: { pel: [0, -0.17, 0.02], spn: [0.44, 0.06, 0], hanL: [0.10, 0.08, 0.30], hanR: [-0.10, 0.13, 0.25] } },
  vulcano: { bounce: 0.35, rate: 1.1, sway: 1.1, P: { pel: [0, -0.11, 0], spn: [0.32, 0.03, 0], hanL: [0.13, 0.09, 0.34], hanR: [-0.13, 0.10, 0.26], hed: [0.22, 0, 0] } },
  catena: { bounce: 0.8, rate: 1.9, sway: 1.2, P: { pel: [0, -0.12, 0.02], spn: [0.34, 0.02, 0], hanL: [0.09, 0.13, 0.33], hanR: [-0.09, 0.13, 0.28] } },
  grattacielo: { bounce: 1.0, rate: 1.5, sway: 1.1, P: { hanL: [0.15, -0.10, 0.48], dirL: [-0.1, 0.3, 0.95], hanR: [-0.09, 0.09, 0.25], spn: [0.06, 0.08, -0.02], pel: [0, -0.02, -0.03] } },
  miraggio: { bounce: 1.4, rate: 2.0, sway: 2.0, P: { hanL: [0.20, -0.20, 0.34], hanR: [-0.18, -0.14, 0.28], spn: [0.10, 0.04, -0.03], pel: [0, -0.05, -0.03] } },
  falco: { bounce: 0.8, rate: 1.4, sway: 1.3, P: { hanL: [0.13, 0.03, 0.46], hanR: [-0.17, 0.10, 0.22], spn: [0.10, 0.16, 0], hed: [0.12, 0, 0] } },
  vespa: { bounce: 1.7, rate: 2.5, sway: 1.5, P: { pel: [0, -0.09, 0.01], spn: [0.24, 0.03, 0], hanL: [0.12, 0.07, 0.36], hanR: [-0.11, 0.08, 0.28] } },
  origami: { bounce: 0.9, rate: 1.6, sway: 0.8, P: { hanL: [0.08, 0.11, 0.36], hanR: [-0.07, 0.12, 0.27], spn: [0.18, 0.02, 0], hed: [0.14, 0, 0] } },
  bolero: { bounce: 1.3, rate: 1.8, sway: 2.0, P: { hanL: [0.18, -0.12, 0.40], hanR: [-0.12, 0.05, 0.27], spn: [0.08, 0.08, 0.06], pel: [0.01, -0.05, -0.02] } },
  eclissi: { bounce: 0.4, rate: 1.1, P: { pel: [0, -0.09, 0], spn: [0.26, 0.02, 0], hanL: [0.13, 0.13, 0.36], hanR: [-0.13, 0.13, 0.29], hed: [0.24, 0, 0] } },
  nessuno: { bounce: 0.9, rate: 1.5, sway: 1.3, P: { hanL: [0.12, 0.00, 0.42], hanR: [-0.09, 0.11, 0.25], spn: [0.16, 0.06, 0.02], pel: [0, -0.06, 0] } },  // The second wave. Low and planted, the demolisher and those who take a punch; forward and busy, those who press; tall with the
  // lead hand out, the stylists; loose and low-handed, the tricksters; on their toes, the quick ones; waiting, the counter-punchers.
  sampietrino: { bounce: 0.4, rate: 1.0, P: { pel: [0, -0.13, 0], spn: [0.34, 0.05, 0], hanL: [0.13, 0.08, 0.32], hanR: [-0.14, 0.07, 0.27], hed: [0.22, 0, 0] } },
  scirocco: { bounce: 1.0, rate: 2.0, sway: 1.4, P: { pel: [0, -0.11, 0.02], spn: [0.32, 0.04, 0], hanL: [0.10, 0.11, 0.34], hanR: [-0.10, 0.12, 0.27] } },
  gondola: { bounce: 0.8, rate: 1.3, sway: 1.1, P: { hanL: [0.14, -0.04, 0.50], dirL: [-0.1, 0.25, 0.95], hanR: [-0.09, 0.12, 0.24], spn: [0.05, 0.10, 0], pel: [0, -0.02, -0.03] } },
  nebbia: { bounce: 1.1, rate: 1.4, sway: 2.2, P: { hanL: [0.22, -0.22, 0.32], hanR: [-0.16, -0.10, 0.27], spn: [0.08, 0.02, -0.05], pel: [0, -0.04, -0.03], hed: [0.06, 0, 0.05] } },
  trifoglio: { bounce: 0.9, rate: 1.9, sway: 1.5, P: { pel: [0, -0.13, 0.02], spn: [0.36, 0.05, 0], hanL: [0.12, 0.09, 0.33], hanR: [-0.12, 0.11, 0.26], hed: [0.18, 0, 0] } },
  duende: { bounce: 1.2, rate: 1.92, sway: 1.9, P: { hanL: [0.19, -0.08, 0.42], hanR: [-0.11, 0.09, 0.25], spn: [0.06, 0.09, 0.06], pel: [0.01, -0.04, -0.02], hed: [0.04, 0, 0.05] } },
  carbone: { bounce: 0.25, rate: 0.9, P: { pel: [0, -0.10, 0], spn: [0.30, 0.0, 0], hanL: [0.09, 0.15, 0.30], hanR: [-0.09, 0.15, 0.27], hed: [0.30, 0, 0] } },
  boreale: { bounce: 0.7, rate: 1.2, sway: 1.0, P: { hanL: [0.16, -0.12, 0.50], dirL: [-0.1, 0.3, 0.95], hanR: [-0.08, 0.10, 0.24], spn: [0.04, 0.10, -0.02], pel: [0, -0.01, -0.04] } },
  colibri: { bounce: 1.8, rate: 2.7, sway: 1.6, P: { pel: [0, -0.07, 0.01], spn: [0.20, 0.04, 0], hanL: [0.13, 0.05, 0.36], hanR: [-0.11, 0.08, 0.27] } },
  abuelo: { bounce: 0.3, rate: 0.9, sway: 1.0, P: { pelR: [0.02, -0.6, 0], spn: [0.14, -0.08, 0.06], hanL: [0.02, -0.12, 0.30], dirL: [-0.7, 0.2, 0.5], hanR: [-0.09, 0.14, 0.24], hed: [0.18, 0, 0.04] } },
  replay: { bounce: 1.6, rate: 2.2, sway: 1.7, P: { hanL: [0.21, -0.14, 0.36], dirL: [-0.1, 0.25, 0.95], hanR: [-0.12, 0.06, 0.26], pel: [0, -0.05, 0], spn: [0.10, 0.07, 0.03] } },
  rodeo: { bounce: 0.5, rate: 1.1, sway: 1.2, P: { pel: [0, -0.09, 0], spn: [0.28, 0.05, 0], hanL: [0.15, 0.06, 0.36], hanR: [-0.15, 0.08, 0.25], hed: [0.20, 0, 0] } },
  jackpot: { bounce: 0.6, rate: 1.2, sway: 1.1, P: { hanL: [0.11, 0.02, 0.44], hanR: [-0.15, 0.11, 0.22], spn: [0.10, 0.14, 0], hed: [0.12, 0, 0.03] } },
  bosforo: { bounce: 0.9, rate: 1.6, sway: 1.2, P: { hanL: [0.12, 0.04, 0.42], hanR: [-0.10, 0.11, 0.26], spn: [0.18, 0.05, 0.01], pel: [0, -0.07, 0] } },
  incenso: { bounce: 0.5, rate: 1.0, sway: 0.9, P: { hanL: [0.10, 0.06, 0.45], hanR: [-0.13, 0.12, 0.22], spn: [0.08, 0.12, 0], hed: [0.10, 0, 0] } },
  neon: { bounce: 1.7, rate: 2.6, sway: 1.3, P: { pel: [0, -0.08, 0.01], spn: [0.22, 0.02, 0], hanL: [0.11, 0.08, 0.37], hanR: [-0.10, 0.09, 0.28] } },
  monsone: { bounce: 0.9, rate: 1.7, sway: 1.3, P: { pel: [0, -0.12, 0.02], spn: [0.36, 0.03, 0], hanL: [0.09, 0.12, 0.34], hanR: [-0.09, 0.13, 0.27] } },
  steppa: { bounce: 0.8, rate: 1.8, sway: 1.1, P: { pel: [0, -0.14, 0.02], spn: [0.38, 0.02, 0], hanL: [0.10, 0.12, 0.32], hanR: [-0.10, 0.13, 0.27], hed: [0.16, 0, 0] } },
  giada: { bounce: 0.8, rate: 1.5, sway: 0.8, P: { hanL: [0.09, 0.09, 0.40], hanR: [-0.08, 0.12, 0.26], spn: [0.14, 0.04, 0], hed: [0.12, 0, 0] } },
  altopiano: { bounce: 1.5, rate: 2.3, sway: 1.4, P: { hanL: [0.17, -0.04, 0.42], hanR: [-0.11, 0.08, 0.26], pel: [0, -0.04, 0], spn: [0.12, 0.05, 0.02] } },
  scogliera: { bounce: 0.3, rate: 0.95, P: { pel: [0, -0.08, 0], spn: [0.24, 0.02, 0], hanL: [0.14, 0.13, 0.35], hanR: [-0.14, 0.13, 0.29], hed: [0.24, 0, 0] } },
  respiro: { bounce: 0.6, rate: 0.8, sway: 0.9, P: { hanL: [0.10, 0.07, 0.42], hanR: [-0.10, 0.12, 0.24], spn: [0.12, 0.08, 0], pel: [0, -0.05, 0], hed: [0.10, 0, 0] } },
  orologiaio: { bounce: 0.9, rate: 1.667, sway: 0.7, P: { hanL: [0.12, 0.08, 0.48], hanR: [-0.09, 0.13, 0.25], spn: [0.10, 0.03, 0], pel: [0, -0.04, -0.02] } },
  diamante: { bounce: 0.8, rate: 1.5, sway: 1.2, P: { hanL: [0.11, 0.07, 0.40], hanR: [-0.10, 0.12, 0.26], spn: [0.20, 0.04, 0.01], pel: [0, -0.08, 0], hed: [0.12, 0, 0] } },
  silenzio: { bounce: 0.5, rate: 1.0, sway: 1.8, P: { hanL: [0.18, -0.26, 0.30], hanR: [-0.17, -0.20, 0.27], spn: [0.06, 0.0, -0.04], pel: [0, -0.03, -0.03] } },
  baobab: { bounce: 0.3, rate: 0.85, sway: 1.0, P: { pel: [0, -0.07, 0], spn: [0.22, 0.04, 0], hanL: [0.16, 0.04, 0.40], hanR: [-0.14, 0.10, 0.26], hed: [0.20, 0, 0] } },
};
for (const k in STYLE) STYLE[k].pose = raw(READY, STYLE[k].P || {});

// ---- the hand that stays at home: glove by the cheek, elbow down along the ribs, whatever the trunk does. Seen from behind, an upper arm that points
// forwards is a stump: it hides its own forearm. So it hangs, and leans forwards no more than HANG; the glove gives way, a few centimetres, not the elbow.
const HANG = 0.42, ARM = [0.266, 0.270, 0.116], FOLD = 0.238; // radians; m: upper arm, forearm, wrist to knuckles; how near to its shoulder a wrist goes (rig.js)
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), chest = new THREE.Quaternion(), neck = new THREE.Quaternion(), part = new THREE.Quaternion(), look = new THREE.Quaternion(), eu = new THREE.Euler(), ang = (P, i, k, q) => q.setFromEuler(eu.set(P[i] * k, P[i + 1] * k, P[i + 2] * k, 'YXZ'));
/** Changes the arm c of a pose. near: the glove belongs by the cheek, this far to the side of the middle of the head (m); without it it stays as close as it can to where the pose has it. */
export function home(P, c, near = 0) {
  const g = c === 'L' ? 1 : -1, H = CH['han' + c], D = CH['dir' + c], O = CH['pol' + c], C = CH['cla' + c];
  ang(P, CH.pelR, 1, chest); ang(P, CH.spn, 1 / 3, part); for (let i = 0; i < 3; i++) chest.multiply(part); ang(P, CH.hed, 1, look); neck.copy(chest).slerp(look, 0.45);
  const S = V(g * 0.193, -0.029, -0.006).applyQuaternion(part.setFromEuler(eu.set(0, -g * P[C + 1], g * P[C], 'YXZ'))).add(V(g * 0.024, 0.029, 0.006)).applyQuaternion(chest); // from the middle of the shoulders, like the hands
  const nape = V(0, 0.106, -0.007).applyQuaternion(chest), head = V(0, 0.099, 0.032).applyQuaternion(neck).add(nape).add(V(0, 0.055, 0.03).applyQuaternion(look));
  const dir = near ? V(-g * 0.10, 0.97, 0.18).normalize() : V(P[D], P[D + 1], P[D + 2]).normalize(), fist = near ? V(head.x + g * near, head.y - 0.10, head.z + 0.035) : V(P[H], P[H + 1], P[H + 2]);
  const wrist = fist.clone().addScaledVector(dir, -ARM[2]), to = wrist.clone().sub(S); { const f = FOLD * FOLD - to.x * to.x - to.y * to.y; if (f > 0 && to.z < Math.sqrt(f)) to.z = Math.sqrt(f); } // too near its shoulder it goes forwards, as in the solver
  const flat = Math.hypot(to.x, to.z) || 1e-4, out = V(g, 0, 0).applyQuaternion(chest).setY(0).normalize(); let best = 9, reach = 0, high = 0;
  // Of all the places that let the arm hang, the one nearest to where the wrist should be.
  for (let n = 0, D = to.length(); n < 16; n++) { const d = n ? FOLD + n * 0.012 : D; const e = Math.min(Math.atan2(to.y, flat), HANG - Math.PI / 2 + Math.acos((ARM[0] ** 2 + d * d - ARM[1] ** 2) / (2 * ARM[0] * d))), far = Math.hypot(d * Math.cos(e) - flat, d * Math.sin(e) - to.y); if (far < best) { best = far; reach = d; high = e; } }
  if (!near && best < 1e-3) return P; // it hangs already
  wrist.set(to.x / flat * Math.cos(high), Math.sin(high), to.z / flat * Math.cos(high)).multiplyScalar(reach).add(S);
  { const y = wrist.y + ARM[2] * 0.9, k = Math.min(1, Math.max(0, y / head.y)), x = head.x * k, z = head.z * k + 0.02, free = near || 0.135; const w = (wrist.x - x) * g, lack = Math.sqrt(Math.max(0, free * free - (wrist.z - z) ** 2)) - w; if (lack > 0) wrist.x += g * lack; } // beside the neck and the jaw, not in them
  const pole = V(0, -1, 0).addScaledVector(out, 0.24), sw = wrist.clone().sub(S), d = sw.length(); sw.divideScalar(d); const b = Math.acos(Math.min(1, (ARM[0] ** 2 + d * d - ARM[1] ** 2) / (2 * ARM[0] * d)));
  const elbow = S.clone().addScaledVector(sw, ARM[0] * Math.cos(b)).addScaledVector(pole.clone().addScaledVector(sw, -pole.dot(sw)).normalize(), ARM[0] * Math.sin(b)), fore = wrist.clone().sub(elbow).normalize(), off = fore.angleTo(dir);
  if (off > 0.28) dir.lerpVectors(fore, dir, 0.28 / off).normalize();
  fist.copy(wrist).addScaledVector(dir, ARM[2]); P[H] = fist.x; P[H + 1] = fist.y; P[H + 2] = fist.z; P[D] = dir.x; P[D + 1] = dir.y; P[D + 2] = dir.z; P[O] = pole.x; P[O + 1] = pole.y; P[O + 2] = pole.z;
  return P;
}
for (const k of ['ready']) home(POSE[k], 'R', 0.135);
for (const k of ['high', 'cover']) for (const c of 'LR') home(POSE[k], c, 0.135);
for (const k in STYLE) home(STYLE[k].pose, 'R', STYLE[k].P?.hanR ? 0 : 0.135);
for (const k in STRIKE) { const S = STRIKE[k], c = k.at(-1) === 'L' ? 'R' : 'L'; for (const P of [S.loadP, S.hitP, S.thruP]) { const H = CH['han' + c]; if (P[H + 1] > 0.05 && P[H + 2] < 0.30) { P[CH['cla' + c]] = Math.max(P[CH['cla' + c]], 0.12); home(P, c, k === 'bodyR' ? 0.09 : 0.135); } } } // the shoulder comes up to the chin

// Everything above is written with elbows as they look in each pose: turn them into what the solver wants.
for (const P of new Set([...Object.values(POSE), ...Object.values(STRIKE).flatMap((k) => [k.loadP, k.hitP, k.thruP]), ...Object.values(STYLE).map((k) => k.pose)])) bend(P);
