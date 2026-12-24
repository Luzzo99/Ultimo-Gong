// Key poses. Everything is written for an orthodox boxer: L = lead (left) side, R = rear.
// x: + is the lead side, y: up, z: towards the opponent. Angles in radians.
//   pel offset, pelR pitch/yaw/roll, spn pitch/yaw/roll, hed pitch/yaw/roll,
//   cla shoulder up/forward, han knuckles, dir knuckle direction, dor back of the hand,
//   pol elbow direction, foo foot x/z/yaw, hee heel raise/lift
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
  claR: [-0.05, 0.10], hanR: [-0.105, 0.125, 0.25], dirR: [0.16, 0.93, 0.34], dorR: [-1, 0.05, 0.25], polR: [-0.35, -1, -0.05],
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
  // The winner: first both arms open to the crowd, then one glove to the lamps.
  roar: raw(READY, { pel: [0, -0.02, 0], pelR: [-0.02, -0.15, 0], spn: [-0.07, 0.02, 0], hed: [-0.14, 0, 0], claL: [0.30, 0.02], claR: [0.30, 0.02],
    hanL: [0.46, 0.40, 0.12], dirL: [-0.12, 1, 0.05], dorL: [0.3, 0, 1], polL: [1, -0.6, 0.1], hanR: [-0.46, 0.40, 0.12], dirR: [0.12, 1, 0.05], dorR: [-0.3, 0, 1], polR: [-1, -0.6, 0.1], heeR: [0, 0], fooL: [0.02, -0.12, 0.3], fooR: [-0.02, 0.12, 0.55] }),
  win: raw(READY, { pel: [0, -0.02, 0], pelR: [-0.02, -0.15, 0], spn: [-0.06, 0.04, -0.07], hed: [-0.10, 0, 0], claL: [-0.05, 0.05], claR: [0.42, 0.05],
    hanL: [0.30, -0.18, 0.24], dirL: [-0.15, 0.55, 0.80], dorL: [1, 0, 0.3], polL: [1, -0.8, -0.3], hanR: [-0.32, 0.60, 0.10], dirR: [-0.10, 1, 0.05], dorR: [-0.3, 0, 1], polR: [-1, -0.3, 0.1], heeR: [0, 0], fooL: [0.02, -0.12, 0.3], fooR: [-0.02, 0.12, 0.55] }),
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
  hookL: { step: 0.24, arc: [0.20, 0.0, 0.03],
    load: { pel: [0.03, -0.12, -0.01], pelR: [0.06, -0.30, 0], spn: [0.20, 0.36, -0.08], claL: [0.12, -0.10], hanL: [0.34, 0.04, 0.24], dirL: [0.10, 0.25, 0.95], dorL: [0.75, 0.55, 0], polL: [1, -0.45, -0.35] },
    hit: { pel: [-0.02, -0.095, 0.06], pelR: [0.05, -0.98, 0.03], spn: [0.18, -0.42, 0.10], hed: [0.14, 0, 0.05], claL: [0.46, 0.34], hanL: [-0.02, 0.13, 0.50], dirL: [-0.96, 0.02, 0.28], dorL: [0.10, 0.95, 0.30], polL: [0.95, 0.20, -0.45], hanR: [-0.080, 0.150, 0.225], heeL: [0.70, 0], fooL: [0, 0, -0.60] },
    thru: { pelR: [0.05, -1.10, 0.03], spn: [0.18, -0.54, 0.10], hanL: [-0.24, 0.12, 0.40] } },
  hookR: { step: 0.26, arc: [-0.22, 0.0, 0.03],
    load: { pel: [-0.03, -0.12, -0.05], pelR: [0.05, -0.95, 0], spn: [0.20, -0.34, 0.08], claR: [0.12, -0.12], hanR: [-0.37, 0.04, 0.16], dirR: [-0.10, 0.25, 0.95], dorR: [-0.75, 0.55, 0], polR: [-1, -0.45, -0.35], hanL: [0.10, 0.14, 0.36] },
    hit: { pel: [0.03, -0.10, 0.09], pelR: [0.10, 0.30, -0.03], spn: [0.22, 0.52, -0.08], hed: [0.15, 0, -0.05], claR: [0.46, 0.36], hanR: [0.03, 0.13, 0.52], dirR: [0.94, 0.02, 0.32], dorR: [-0.10, 0.95, 0.30], polR: [-0.95, 0.20, -0.45], hanL: [0.09, 0.155, 0.23], dirL: [-0.12, 0.95, 0.2], heeR: [0.95, 0], fooR: [0.03, 0.05, 0.80] },
    thru: { pelR: [0.10, 0.42, -0.03], spn: [0.24, 0.62, -0.08], hanR: [0.25, 0.11, 0.40] } },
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
  risaccaL: { step: 0.30, arc: [0.30, -0.06, 0.05], thruK: true,
    load: { pel: [0.10, -0.19, -0.02], pelR: [0.12, -0.10, -0.10], spn: [0.34, 0.52, -0.26], hed: [0.06, -0.10, -0.12], claL: [0.02, -0.22], hanL: [0.44, -0.08, 0.10], dirL: [0.35, 0.10, 0.93], dorL: [0.70, 0.60, 0], polL: [1, -0.30, -0.60], hanR: [-0.085, 0.150, 0.250], heeL: [0.10, 0], heeR: [0.65, 0] },
    hit: { pel: [-0.05, -0.085, 0.10], pelR: [0.06, -1.12, 0.05], spn: [0.20, -0.52, 0.16], hed: [0.14, 0, 0.08], claL: [0.52, 0.38], hanL: [-0.03, 0.14, 0.52], dirL: [-0.97, -0.05, 0.24], dorL: [0.05, 0.95, 0.30], polL: [0.95, 0.32, -0.40], hanR: [-0.080, 0.150, 0.225], heeL: [0.95, 0], fooL: [0, 0.02, -0.80] },
    thru: { pel: [-0.09, -0.10, 0.12], pelR: [0.08, -1.35, 0.08], spn: [0.26, -0.78, 0.22], hanL: [-0.38, 0.06, 0.30], claL: [0.42, 0.45] } },
  risaccaR: { step: 0.32, arc: [-0.32, -0.06, 0.05], thruK: true,
    load: { pel: [-0.10, -0.19, -0.06], pelR: [0.10, -1.15, 0.10], spn: [0.34, -0.50, 0.26], hed: [0.06, 0.10, 0.12], claR: [0.02, -0.24], hanR: [-0.46, -0.08, 0.04], dirR: [-0.35, 0.10, 0.93], dorR: [-0.70, 0.60, 0], polR: [-1, -0.30, -0.60], hanL: [0.095, 0.145, 0.320], heeR: [0.20, 0] },
    hit: { pel: [0.06, -0.095, 0.13], pelR: [0.12, 0.45, -0.05], spn: [0.24, 0.60, -0.14], hed: [0.15, 0, -0.08], claR: [0.52, 0.40], hanR: [0.03, 0.14, 0.54], dirR: [0.96, -0.05, 0.26], dorR: [-0.05, 0.95, 0.30], polR: [-0.95, 0.32, -0.40], hanL: [0.09, 0.155, 0.23], dirL: [-0.12, 0.95, 0.2], heeR: [1.05, 0], fooR: [0.05, 0.08, 0.95] },
    thru: { pel: [0.10, -0.11, 0.15], pelR: [0.14, 0.68, -0.08], spn: [0.30, 0.86, -0.20], hanR: [0.40, 0.05, 0.32], claR: [0.42, 0.46] } },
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

  // ---- finishing moves. L'ultimo gong: the belly, the chin that comes up, and the blow of the mallet, from as far back as an arm goes.
  gong1R: { step: 0.30, arc: [-0.18, -0.08, 0.02],
    load: { pel: [-0.05, -0.27, -0.05], pelR: [0.16, -1.05, 0.06], spn: [0.44, -0.40, 0.26], hed: [-0.04, 0, 0.08], hanR: [-0.36, -0.20, 0.10], dirR: [-0.1, 0.05, 1], dorR: [-0.85, 0.35, 0], polR: [-0.9, -0.55, -0.6], hanL: [0.10, 0.13, 0.34] },
    hit: { pel: [0.03, -0.25, 0.14], pelR: [0.20, 0.30, 0], spn: [0.50, 0.50, 0.02], hed: [-0.16, 0, 0], claR: [0.12, 0.54], hanR: [0.0, -0.15, 0.64], dirR: [0.45, 0.20, 0.86], dorR: [-0.6, 0.75, 0.1], polR: [-0.95, -0.35, -0.3], hanL: [0.09, 0.155, 0.23], heeR: [0.95, 0], fooR: [0.02, 0.05, 0.75] } },
  gong2L: { step: 0.30, arc: [0.05, -0.16, 0.05],
    load: { pel: [0.07, -0.27, 0.05], pelR: [0.12, -0.05, -0.08], spn: [0.40, 0.46, -0.26], hed: [0.02, 0, -0.08], claL: [-0.08, 0], hanL: [0.27, -0.28, 0.16], dirL: [0, 0.05, 1], dorL: [0.45, -0.80, 0.2], polL: [0.6, -0.5, -0.8], hanR: [-0.085, 0.150, 0.230] },
    hit: { pel: [0, 0.005, 0.12], pelR: [-0.04, -0.95, 0.03], spn: [-0.04, -0.44, 0.08], hed: [0.02, 0, 0.05], claL: [0.50, 0.44], hanL: [0.0, 0.18, 0.50], dirL: [0, 0.97, 0.26], dorL: [0.05, -0.26, 1], polL: [0.35, -1, 0], hanR: [-0.080, 0.150, 0.225], heeL: [0.90, 0], heeR: [0.80, 0] },
    thru: { hanL: [-0.05, 0.50, 0.40], spn: [-0.12, -0.55, 0.10], claL: [0.75, 0.4] } },
  gong3R: { step: 0.40, arc: [-0.40, 0.10, 0.06], thruK: true,
    load: { pel: [-0.10, -0.13, -0.20], pelR: [0.00, -1.45, 0.10], spn: [0.02, -0.70, 0.24], hed: [0.10, 0.60, 0.06], claR: [0.30, -0.45], hanR: [-0.56, 0.10, -0.26], dirR: [-0.75, 0.15, -0.60], dorR: [-0.2, 0.95, 0.1], polR: [-0.6, 0.1, -1], hanL: [0.20, 0.08, 0.46], dirL: [-0.05, 0.55, 0.83], heeR: [0.05, 0], heeL: [0.55, 0], fooR: [-0.04, -0.12, 0.35] },
    hit: { pel: [0.09, -0.09, 0.22], pelR: [0.14, 0.62, -0.08], spn: [0.26, 0.74, -0.18], hed: [0.14, -0.10, -0.08], claR: [0.55, 0.46], hanR: [0.04, 0.14, 0.60], dirR: [0.93, -0.12, 0.34], dorR: [-0.05, 0.95, 0.30], polR: [-0.95, 0.34, -0.30], hanL: [0.19, 0.00, 0.10], dirL: [-0.1, 0.75, 0.5], heeR: [1.20, 0], fooR: [0.08, 0.16, 1.05] },
    thru: { pel: [0.14, -0.13, 0.24], pelR: [0.20, 1.05, -0.10], spn: [0.34, 1.05, -0.24], hanR: [0.52, 0.02, 0.30], claR: [0.40, 0.50] } },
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
// Everything above is written with elbows as they look in each pose: turn them into what the solver wants.
for (const P of new Set([...Object.values(POSE), ...Object.values(STRIKE).flatMap((k) => [k.loadP, k.hitP, k.thruP]), ...Object.values(STYLE).map((k) => k.pose)])) bend(P);
