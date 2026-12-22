// Fists and heads in space: how far a punch goes, what it meets, where the head is during a dodge.
// Metres on a body of 1.80 m, seconds, radians. No graphics, no state: the rules ask, the tests check.
// In the frame of a boxer: lat = to his right, up, fwd = the way he faces.
export const DT = 1 / 120;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const turnOf = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// hit = seconds from the start of the punch to contact, rec = recovery after it.
export const PUNCH = {
  straight: { lead: { hit: 0.17, rec: 0.20, dmg: 3.1, st: 5 }, rear: { hit: 0.22, rec: 0.27, dmg: 4.8, st: 7.5 }, tell: 0.92 },
  hook: { lead: { hit: 0.26, rec: 0.29, dmg: 5.6, st: 9.5 }, rear: { hit: 0.30, rec: 0.33, dmg: 6.6, st: 11 }, tell: 1.08 },
  upper: { lead: { hit: 0.27, rec: 0.33, dmg: 6.2, st: 11 }, rear: { hit: 0.31, rec: 0.37, dmg: 7.4, st: 12.5 }, tell: 1.12 },
  body: { lead: { hit: 0.21, rec: 0.25, dmg: 3.4, st: 7.5 }, rear: { hit: 0.25, rec: 0.29, dmg: 4.3, st: 8.5 }, tell: 1.0 },
};
/** Global balance knobs, set by the numbers in tests/balance.mjs. */
export const TUNE = { hp: 1, power: 1, guard: 0, react: 0, gap: 1, tiredDmg: 0.45, tiredSlow: 1.4 };

/** Distance between the feet of the two boxers, [lead hand, rear hand]: where a punch lands best and the farthest it
 *  can land with the arm stretched. step: how much ground the puncher may cover to get there. */
export const REACH = {
  straight: { best: [1.32, 1.38], far: [1.41, 1.50], step: 0.34 },
  hook: { best: [1.14, 1.22], far: [1.26, 1.36], step: 0.34 },
  upper: { best: [1.12, 1.18], far: [1.27, 1.33], step: 0.34 },
  body: { best: [1.27, 1.33], far: [1.40, 1.48], step: 0.36 },
};
/** What a punch aims at: height and distance ahead of the feet, at rest. */
export const TARGET = { head: { up: 1.62, fwd: 0.15 }, body: { up: 1.14, fwd: 0.06 } };
const TOUCH = 0.165; // glove and head: beyond this distance between their centres there is only air

/** The dodges. path: where the head goes, [seconds, lat, up, fwd], lat towards the side of the dodge; it starts wherever
 *  the head is and ends at rest. perfect: begun this short a time before the blow, or less. free: from when another
 *  action may follow. cost: energy. go: the feet move too. */
export const DODGE = {
  slip: { path: [[0.13, 0.26, -0.12, 0.03], [0.26, 0.26, -0.12, 0.03], [0.46, 0, 0, 0]], perfect: 0.21, free: 0.24, cost: 5 },
  duck: { path: [[0.14, 0, -0.38, 0.06], [0.30, 0, -0.38, 0.06], [0.50, 0, 0, 0]], perfect: 0.21, free: 0.24, cost: 5 },
  weave: { path: [[0.16, 0.03, -0.37, 0.06], [0.33, 0.27, -0.17, 0.03], [0.56, 0, 0, 0]], perfect: 0.26, free: 0.30, cost: 6 },
  side: { path: [[0.15, 0.13, -0.08, 0], [0.30, 0.13, -0.08, 0], [0.48, 0, 0, 0]], perfect: 0.26, free: 0.32, cost: 8, go: { t: 0.34, lat: 0.36 } },
  sway: { path: [[0.14, 0, -0.05, -0.28], [0.26, 0, -0.05, -0.28], [0.46, 0, 0, 0]], perfect: 0.21, free: 0.26, cost: 4 },
  pivot: { path: [[0.16, 0.10, -0.12, 0.03], [0.34, 0.06, -0.10, 0.03], [0.52, 0, 0, 0]], perfect: 0.28, free: 0.34, cost: 8, go: { t: 0.42, turn: 0.64 } },
};
/** What a dodge prepares. hand: the one with the weight behind it (1 = on the side of the dodge, 0 = both); punch: the ones that come
 *  by themselves from there; pay: what the answer is worth, more after a move that takes more doing (the pivot also finds the open side). */
export const LOADS = {
  slip: { hand: 1, punch: ['straight', 'hook'], pay: 1 }, side: { hand: 1, punch: ['straight', 'hook'], pay: 1.12 }, weave: { hand: 1, punch: ['hook', 'body'], pay: 1.25 }, duck: { hand: 0, punch: ['upper', 'body'], pay: 1.1 },
  pivot: { hand: 0, punch: ['straight', 'hook'], pay: 1.12 }, sway: { hand: 0, punch: ['straight'], pay: 1 }, step: { hand: 0, punch: ['straight', 'body'], pay: 1.08 }, parry: { hand: 1, punch: ['straight', 'hook', 'upper', 'body'], pay: 1 },
};
/** Crouched behind the low guard. */
export const LOW = { lat: 0, up: -0.24, fwd: 0.05 };
export const isDodge = (a) => !!a && DODGE[a.k] !== undefined;

/** Position of the head t seconds into dodge k, from the offset `from`, ending at `rest`: a smooth line through the stations. */
export function headPath(k, dir, t, from = [0, 0, 0], rest = [0, 0, 0]) {
  const P = DODGE[k].path, n = P.length, at = (i) => (i < 0 ? from : i === n - 1 ? rest : [P[i][1] * dir, P[i][2], P[i][3]]), when = (i) => (i < 0 ? 0 : P[i][0]);
  if (t <= 0) return from.slice(); if (t >= P[n - 1][0]) return rest.slice();
  let i = 0; while (t > P[i][0]) i++;
  const a = at(i - 1), b = at(i), t0 = when(i - 1), t1 = when(i), h = t1 - t0, u = (t - t0) / h, out = [];
  // It never stops on the way through a bend, and rests where two stations are the same.
  const slope = (j, c) => { if (j < 0 || j >= n - 1) return 0; const p = at(j - 1)[c], q = at(j)[c], r = at(j + 1)[c]; return (q - p) * (r - q) <= 0 ? 0 : (r - p) / (when(j + 1) - when(j - 1)); };
  for (let c = 0; c < 3; c++) { const m0 = slope(i - 1, c) * h, m1 = slope(i, c) * h, u2 = u * u, u3 = u2 * u; out.push((2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * m1); }
  return out;
}
/** Share of the ground covered t seconds into a dodge that moves the feet. */
export const ground = (k, t) => (DODGE[k].go ? smooth(t / DODGE[k].go.t) : 0);

/** The body follows the head only in part. */
export const bodyOf = (o) => [o[0] * 0.38, o[1] * 0.45, o[2] * 0.3];

/**
 * What a punch meets. a: { type, side: the glove, dx, dz: its direction, aim: { x, y, z } where it was sent }, p: the target now,
 * room: how much farther the arm can still go, size: of the target.
 * Returns { hit, clean (0 grazes, 1 full), into (the target moved towards the glove), why: 'side' | 'over' | 'short' when it misses }.
 */
export function meet(a, p, room, size = 1) {
  const x = p.x - a.aim.x, z = p.z - a.aim.z, up = (p.y - a.aim.y) / size, fwd = (x * a.dx + z * a.dz) / size, right = (-x * a.dz + z * a.dx) / size; // the puncher's right
  const out = (why) => ({ hit: false, clean: 0, into: 0, why }), full = (d, r, into = 0) => ({ hit: true, clean: 1 - smooth((d - r * 0.45) / (r * 0.55)), into, why: '' });
  if (room < -0.03) return out('short');
  if (a.type === 'body') { const d = Math.hypot(right, up * 0.5); return Math.abs(right) > 0.25 ? out('side') : full(d, 0.26, up < -0.10 ? 1 : 0); }
  if (a.type === 'straight') { const d = Math.hypot(right, up); return d > TOUCH ? out(Math.abs(up) > Math.abs(right) ? 'over' : 'side') : full(d, TOUCH); }
  if (a.type === 'hook') { // it crosses the line of the target from the side of its glove and goes on for a hand's breadth
    const along = a.side === 'L' ? right : -right; if (Math.abs(up) > TOUCH) return out('over'); if (along > TOUCH || fwd > 0.16) return out(along > TOUCH ? 'side' : 'short');
    return full(Math.max(Math.abs(up), along, fwd), TOUCH, along < -0.10 ? 1 : 0);
  }
  if (Math.abs(right) > 0.15 || fwd > 0.17 || fwd < -0.30) return out(Math.abs(right) > 0.15 ? 'side' : 'short'); // an uppercut climbs: whoever is lower meets it sooner
  return full(Math.max(Math.abs(right), fwd), 0.15, up < -0.12 ? 1 : 0);
}
/** How well a distance suits a punch: too close smothers it, the end of the arm takes its weight away. */
export function fit(type, rear, d) {
  const R = REACH[type], b = R.best[rear ? 1 : 0], f = R.far[rear ? 1 : 0];
  if (d > b + 0.02) return 1 - 0.22 * smooth((d - b - 0.02) / (f - b));
  const near = type === 'straight' ? 0.24 : type === 'body' ? 0.30 : 0.42; return 1 - 0.28 * smooth((b - near - d) / 0.22);
}
