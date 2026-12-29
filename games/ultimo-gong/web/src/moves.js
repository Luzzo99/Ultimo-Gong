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
export const TUNE = { hp: 1, power: 1, guard: 0, react: 0, gap: 1, tiredDmg: 0.25, tiredSlow: 1.12 };
/** Fatigue. Every order is obeyed, always and at once: a tired boxer hits softer, he does not stop listening.
 *  from: the share of stamina under which his blows begin to lose weight, little by little; with none left they keep TUNE.tiredDmg of it, and
 *  each takes TUNE.tiredSlow times as long. cap: what a blow thrown without air takes from the stamina that will come back. spent: how long he
 *  stands badly, with his gloves lower, when the air has gone; again: before it can happen, and be told, another time. */
export const AIR = { from: 0.30, cap: 0.8, spent: 1.1, again: 8 };
/** How tired his arms are, 0 to 1. */
export const weary = (b) => 1 - smooth(b.st / b.stMax / AIR.from);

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
 *  the head is and ends at rest. perfect: begun this short a time before the blow, or less. free: from when a punch may
 *  follow, again: from when another dodge may. cost: energy. go: the feet move too (lat: to the side, turn: round the other
 *  one, fwd: towards him, so a negative one is the quick step back that leaves a punch short).
 *  Everybody dodges standing: the player with the quick steps and the pivot, the opponents also with the head alone. */
export const DODGE = {
  side: { path: [[0.12, 0.17, -0.045, 0.01], [0.22, 0.15, -0.045, 0.01], [0.40, 0, 0, 0]], perfect: 0.24, free: 0.14, again: 0.24, cost: 6, go: { t: 0.26, lat: 0.42 } },
  pivot: { path: [[0.14, 0.13, -0.05, 0.02], [0.30, 0.08, -0.05, 0.02], [0.46, 0, 0, 0]], perfect: 0.27, free: 0.24, again: 0.36, cost: 8, go: { t: 0.38, turn: 0.64 } },
  back: { path: [[0.11, 0, -0.03, -0.15], [0.21, 0, -0.03, -0.10], [0.38, 0, 0, 0]], perfect: 0.24, free: 0.15, again: 0.26, cost: 5.5, go: { t: 0.25, fwd: -0.52 } },
  slip: { path: [[0.13, 0.26, -0.10, 0.03], [0.26, 0.26, -0.10, 0.03], [0.46, 0, 0, 0]], perfect: 0.21, free: 0.24, again: 0.24, cost: 5 },
  sway: { path: [[0.14, 0, -0.05, -0.28], [0.26, 0, -0.05, -0.28], [0.46, 0, 0, 0]], perfect: 0.21, free: 0.26, again: 0.26, cost: 4 },
};
/** What a dodge prepares. hand: the one with the weight behind it (1 = on the side of the dodge, 0 = both); punch: the ones that come
 *  by themselves from there; pay: what the answer is worth, more after a move that takes more doing (the pivot also finds the open side). */
export const LOADS = {
  side: { hand: 1, punch: ['straight', 'hook'], pay: 1.1 }, slip: { hand: 1, punch: ['straight', 'hook'], pay: 1 },
  pivot: { hand: 0, punch: ['straight', 'hook'], pay: 1.12 }, back: { hand: 0, punch: ['straight'], pay: 1.05 }, sway: { hand: 0, punch: ['straight'], pay: 1 }, step: { hand: 0, punch: ['straight', 'body'], pay: 1.08 }, parry: { hand: 1, punch: ['straight', 'hook', 'upper', 'body'], pay: 1 },
};
/** Behind the low guard the elbows go down, not the boxer: the head stays up, and in the open. */
export const LOW = { lat: 0, up: -0.04, fwd: 0.02 };
export const isDodge = (a) => !!a && DODGE[a.k] !== undefined;

/** Position of the head t seconds into dodge k, from the offset `from`, ending at `rest`: a smooth line through the stations.
 *  reach: how far this boxer takes his head, 1 = as written. */
export function headPath(k, dir, t, from = [0, 0, 0], rest = [0, 0, 0], reach = 1) {
  const P = DODGE[k].path, n = P.length, at = (i) => (i < 0 ? from : i === n - 1 ? rest : [P[i][1] * dir * reach, P[i][2], P[i][3] * reach]), when = (i) => (i < 0 ? 0 : P[i][0]);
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
 * Returns { hit, clean (0 grazes, 1 full), into (the target moved towards the glove), why: 'side' | 'over' | 'short' when it misses,
 * off: how far he is out of its way, 0 when it finds him and when it is only the arm that is too short }.
 */
export function meet(a, p, room, size = 1) {
  const x = p.x - a.aim.x, z = p.z - a.aim.z, up = (p.y - a.aim.y) / size, fwd = (x * a.dx + z * a.dz) / size, right = (-x * a.dz + z * a.dx) / size; // the puncher's right
  const short = room < -0.03, out = (why, off) => ({ hit: false, clean: 0, into: 0, why: short ? 'short' : why, off }), full = (d, r, into = 0) => (short ? out('short', 0) : { hit: true, clean: 1 - smooth((d - r * 0.45) / (r * 0.55)), into, why: '', off: 0 });
  if (a.type === 'body') { const d = Math.hypot(right, up * 0.5); return Math.abs(right) > 0.25 ? out('side', Math.abs(right) - 0.25) : full(d, 0.26, up < -0.10 ? 1 : 0); }
  if (a.type === 'straight') { const d = Math.hypot(right, up); return d > TOUCH ? out(Math.abs(up) > Math.abs(right) ? 'over' : 'side', d - TOUCH) : full(d, TOUCH); }
  if (a.type === 'hook') { // it crosses the line of the target from the side of its glove and goes on for a hand's breadth
    const along = a.side === 'L' ? right : -right; if (Math.abs(up) > TOUCH) return out('over', Math.abs(up) - TOUCH); if (along > TOUCH || fwd > 0.16) return out(along > TOUCH ? 'side' : 'short', Math.max(along - TOUCH, fwd - 0.16));
    return full(Math.max(Math.abs(up), along, fwd), TOUCH, along < -0.10 ? 1 : 0);
  }
  if (Math.abs(right) > 0.15 || fwd > 0.17 || fwd < -0.30) return out(Math.abs(right) > 0.15 ? 'side' : 'short', Math.max(Math.abs(right) - 0.15, fwd - 0.17, -0.30 - fwd)); // an uppercut climbs: whoever is lower meets it sooner
  return full(Math.max(Math.abs(right), fwd), 0.15, up < -0.12 ? 1 : 0);
}
/** What a punch weighs besides the arm that throws it. LOAD: gloves kept up for a while gather the next punch (from `from` seconds,
 *  full after `full`), it is kept for `keep` seconds after they come down, and at its fullest it is worth `pay` more and costs
 *  `cost` more breath. BREATH: [worst, best] share of the power with little and with all the air. FEET: with no balance at all, and
 *  how much of it comes back in a second. TWIST: the hand that the punch before has wound up, and the same hand again. */
export const LOAD = { from: 0.24, full: 0.80, keep: 0.32, pay: 0.30, wear: 0.60, cost: 0.45 };
export const WEIGH = { breath: [0.92, 1.02], feet: 0.74, back: 0.85, twist: 0.08, same: 0.94 };

/** How well a distance suits a punch: too close smothers it, the end of the arm takes its weight away. */
export function fit(type, rear, d) {
  const R = REACH[type], b = R.best[rear ? 1 : 0], f = R.far[rear ? 1 : 0];
  if (d > b + 0.02) return 1 - 0.22 * smooth((d - b - 0.02) / (f - b));
  const near = type === 'straight' ? 0.24 : type === 'body' ? 0.30 : 0.42; return 1 - 0.28 * smooth((b - near - d) / 0.22);
}
