// Legs: where the two boxers stand, how they walk, turn, get pushed, meet the ropes and each other.
// Plain numbers, 120 times a second, no graphics. Positions in metres of the ring, x and z; yaw: facing (sin, cos).
import { clamp, DODGE, ground, turnOf } from './moves.js';

export const ROPES = 2.70;                       // as far from the middle as the feet can go: the back is on the ropes
export const CLOSE = 1.0;                        // chest to chest
export const WALK = { fwd: 1.28, back: 1.10, side: 0.98 }; // metres a second
const PUSH = 6.5;                                // how quickly a shove dies out, per second
export const BURST = { t: 0.17, k: 1.75, rest: 0.42, cost: 2.2 }; // the first push of a step

export const facing = (b) => ({ x: Math.sin(b.yaw), z: Math.cos(b.yaw) });
/** From a to b: distance and bearing. */
const len2 = (x, z) => Math.sqrt(x * x + z * z); // Math.hypot is many times slower, and this runs all the time
export const span = (a, b) => { const x = b.x - a.x, z = b.z - a.z, d = len2(x, z) || 1e-6; return { d, x: x / d, z: z / d, yaw: Math.atan2(x, z) }; };
/** How far b stands from the line on which a faces: 0 = right in front, in radians. */
export const angleTo = (a, b) => Math.abs(turnOf(span(a, b).yaw - a.yaw));

/** Where the feet of b will be in dt seconds if he goes on like this. */
export function ahead(b, dt) {
  const k = (1 - Math.exp(-PUSH * dt)) / PUSH, q = { x: b.x + b.vx * dt + b.px * k, z: b.z + b.vz * dt + b.pz * k, yaw: turnOf(b.yaw + b.spin * Math.min(dt, 0.02)) }, a = b.act, g = a && DODGE[a.k]?.go;
  if (g) go(q, b.foe, a, ground(a.k, a.t + dt) - ground(a.k, a.t), b.size);
  q.x = clamp(q.x, -ROPES, ROPES); q.z = clamp(q.z, -ROPES, ROPES); return q;
}
/** Ground covered by a dodge that moves the feet: a step to the side, a turn around the other one, a step back. */
function go(q, foe, a, k, size) {
  const g = DODGE[a.k].go, s = span(q, foe);
  if (g.lat) { q.x -= s.z * a.dir * g.lat * k * size; q.z += s.x * a.dir * g.lat * k * size; }
  if (g.fwd) { q.x += s.x * g.fwd * k * size; q.z += s.z * g.fwd * k * size; }
  if (g.turn) { const w = -a.dir * g.turn * k, c = Math.cos(w), n = Math.sin(w), x = q.x - foe.x, z = q.z - foe.z; q.x = foe.x + x * c - z * n; q.z = foe.z + x * n + z * c; q.yaw = turnOf(q.yaw - w); }
}

/**
 * One step of the legs. b.go { r, f }: where he wants to go, right and forwards, length up to 1. b.lunge: speed towards the
 * other one asked by a punch (metres a second, or null). hold: 0 = feet nailed, 1 = free. turn: 0 = does not turn.
 */
export function walk(b, dt, { hold = 1, turn = 1 } = {}) {
  const s = span(b, b.foe), w = b.go, len = len2(w.r, w.f), k = len > 1 ? 1 / len : 1, tired = 1 - 0.32 * b.tired, was = b.stride;
  b.stride = len > 0.12 && hold > 0.3;
  // The first step of a move, or a change of direction, is a push: quicker, and it costs a little. Without air it is a short one.
  if (b.pushT > 0) b.pushT -= dt; b.pushRest = Math.max(0, b.pushRest - dt);
  if (b.stride) {
    const cos = was ? (w.r * b.way.r + w.f * b.way.f) / (len * (len2(b.way.r, b.way.f) || 1)) : -1;
    if (cos < 0.2 && b.pushRest <= 0 && len > 0.5) { b.pushT = BURST.t; b.pushRest = BURST.rest; b.pushed = { r: w.r / len, f: w.f / len, at: 0 }; b.st = Math.max(0, b.st - BURST.cost); b.stepped = true; }
    b.way.r = w.r; b.way.f = w.f;
  }
  if (b.pushed) b.pushed.at += dt;
  const fast = b.legs * tired * hold * (b.pushT > 0 ? 1 + (BURST.k - 1) * (0.4 + 0.6 * clamp(b.st / 10)) : 1) * (b.guardOn ? (b.guardLow ? 0.55 : 0.9) : 1), f = w.f * k * (w.f > 0 ? WALK.fwd : WALK.back) * fast, r = w.r * k * WALK.side * fast;
  let vx = s.x * f - s.z * r, vz = s.z * f + s.x * r, a = b.pushT > 0 ? 17 : 9;
  if (b.lunge !== null) { vx = s.x * b.lunge + (-s.z * r) * 0.5; vz = s.z * b.lunge + s.x * r * 0.5; a = 26; }
  const e = 1 - Math.exp(-a * dt); b.vx += (vx - b.vx) * e; b.vz += (vz - b.vz) * e;
  const d = Math.exp(-PUSH * dt); b.px *= d; b.pz *= d;
  b.x += (b.vx + b.px) * dt; b.z += (b.vz + b.pz) * dt;
  const act = b.act; if (act && DODGE[act.k]?.go) go(b, b.foe, act, ground(act.k, act.t) - ground(act.k, act.t - dt), b.size);
  // He turns towards the other one: what he sees comes a moment late, and he turns only so fast.
  const now = span(b, b.foe).yaw; b.see += turnOf(now - b.see) * (1 - Math.exp(-dt / b.lag));
  b.spin = clamp(turnOf(b.see - b.yaw) * 13, -b.turn, b.turn) * turn; b.yaw = turnOf(b.yaw + b.spin * dt);
}
/** Ropes and bodies: nobody leaves the ring, nobody walks through the other. Returns who met the ropes, and how hard. */
export function collide(p, f, dt) {
  const s = span(p, f), min = CLOSE * (p.size + f.size) / 2; let hit = null;
  if (s.d < min) { // the heavier one gives less ground
    const q = min - s.d, a = f.mass / (p.mass + f.mass), c = (p.vx - f.vx) * s.x + (p.vz - f.vz) * s.z;
    p.x -= s.x * q * a; p.z -= s.z * q * a; f.x += s.x * q * (1 - a); f.z += s.z * q * (1 - a);
    if (c > 0) { p.vx -= s.x * c * a; p.vz -= s.z * c * a; f.vx += s.x * c * (1 - a); f.vz += s.z * c * (1 - a); }
  }
  for (const b of [p, f]) {
    b.rope = Math.max(0, b.rope - dt);
    for (const [k, v, q] of [['x', 'vx', 'px'], ['z', 'vz', 'pz']]) if (Math.abs(b[k]) > ROPES) {
      const way = Math.sign(b[k]), speed = (b[v] + b[q]) * way; b[k] = way * ROPES;
      if (speed > 0) { if (speed > 0.45 && b.rope <= 0) hit = { who: b.who, axis: k, way, speed, x: b.x, z: b.z }; b[v] = 0; b[q] = -way * speed * 0.35; b.rope = 0.5; } // they give, and send him back
    }
  }
  return hit;
}
/** A dodge gives way to something else before its end: the ground still to cover becomes speed, so nobody stops in mid-step. */
export function glide(b) {
  const a = b.act, g = a && DODGE[a.k]?.go; if (!g) return; const left = 1 - ground(a.k, a.t), s = span(b, b.foe), k = (g.lat ? g.lat * b.size : (g.turn || 0) * s.d) * left * PUSH * 0.85 * a.dir;
  if (left <= 0) return; b.px -= s.z * k; b.pz += s.x * k;
  if (g.fwd) { const f = g.fwd * b.size * left * PUSH * 0.85; b.px += s.x * f; b.pz += s.z * f; }
}
/** A push in the direction (x, z), metres a second. */
export function shove(b, x, z) { b.px += x / b.mass; b.pz += z / b.mass; const v = len2(b.px, b.pz); if (v > 3) { b.px *= 3 / v; b.pz *= 3 / v; } }
/** Fields of a boxer that belong to the legs. */
export const legs = (o = {}) => ({ x: 0, z: 0, yaw: 0, vx: 0, vz: 0, px: 0, pz: 0, see: 0, go: { r: 0, f: 0 }, way: { r: 0, f: 0 }, lunge: null, stride: false, stepped: false, pushT: 0, pushRest: 0, pushed: null, rope: 0, tired: 0, size: 1, mass: 1, legs: 1, turn: 5.2, lag: 0.05, spin: 0, ...o });
