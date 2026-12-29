// Where a fight is seen from. Plain numbers, no three.js: the tests run this file as it is.
//
// Everything is measured in the frame of the pair: the boxers stand on the z axis, the player at
// +gap/2 and the opponent at -gap/2; x points to the player's right. The camera travels on an arc
// around the middle:
//   az   degrees away from "straight behind the player"; negative = over the left shoulder
//   r    distance from the middle        up   height above the canvas
// The aim is worked out from there: the opponent's head stays at the same place on the screen
// whatever the shape of the screen and whatever the player has done to the camera.
const RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// Pairs of values: tall phone, wide screen. az for a right-handed boxer; the other shoulder is the mirror image.
// head: how high the opponent's eyes are on the screen (0 middle, 1 top edge); keep: how much of the player's shoulders has to fit.
export const VIEWS = [
  { id: 'back', az: [-24, -30], r: [2.88, 2.68], up: [2.10, 1.90], fov: [46, 36], head: [0.44, 0.42], keep: 0.80 },
  { id: 'shoulder', az: [-25, -27], r: [1.98, 1.92], up: [1.84, 1.74], fov: [55, 43], head: [0.38, 0.36] },
  { id: 'high', az: [25, 39], r: [2.43, 2.30], up: [2.42, 2.22], fov: [51, 34], head: [0.31, 0.38] },
  { id: 'side', az: [-64, -74], r: [3.00, 2.75], up: [1.92, 1.58], fov: [58, 42], head: [0.38, 0.42] },
];
/** What the player may change, and how far. turn in degrees; zoom and rise from -1 to 1. */
export const RANGE = { cam: [0, VIEWS.length - 1], camTurn: [-60, 60], camZoom: [-1, 1], camRise: [-1, 1], camSide: [0, 2] };
export const FREE = { cam: 0, camTurn: 0, camZoom: 0, camRise: 0, camSide: 0, camLive: true };
const ROUND = 12; // degrees the camera may walk round the player's gloves and head
const OUT = 0.45, HOME = 0.2; // how quickly it goes round and comes back: a slow drift that lasts as long as the exchange, never an answer to one punch // his own head: metres it is to stay aside of the line of sight, how far under it stops mattering (from, to), how quickly the camera answers
const LIMIT = 80; // never past the player's side: from the front the commands would be back to front

/** Shape of the screen: 0 = tall phone, 1 = wide. */
export const wide = (aspect) => clamp((aspect - 0.55) / 1.1);
/** Which shoulder: 1 = left, -1 = right. side: 0 = the one of the leading hand, 1 = left, 2 = right. */
export const hand = (side, south) => (side === 1 ? 1 : side === 2 ? -1 : south ? -1 : 1);
/** The scene of the signature punch is over a moment after the blow (or when the action is gone), never before `min` seconds: the fight
 *  goes on while the arm comes back, and from behind the opponent the player would not see it. `C` is the scene, `act` the punch or null. */
export function sceneOver(C, act, real, { min = 1.2, after = 0.35 } = {}) { if (act && act.done) C.after = (C.after || 0) + real; return (!act || C.after > after) && C.t > min; }
/** A scene begins with a cut and ends with one: a camera that flies home crosses the ring, and the boxers. */
export const cutBack = (was, scene) => !!was && !scene;

/** Lowest camera height from which the opponent's face and throat are not hidden by the player. */
export function clearance(x, z, h, S = 1) {
  // Seen from above: where the line camera-opponent passes the player, and how far from the middle of the back.
  const dx = -x, dz = -h - z, L = dx * dx + dz * dz, t = clamp((-x * dx + (h - z) * dz) / L, 0, 0.94), m = Math.hypot(x + dx * t, z + dz * t - h);
  // What stands there: the head in the middle, then a shoulder, then nothing.
  const top = lerp(lerp(1.87, 1.52, smooth(m, 0.03, 0.27)), 0.6, smooth(m, 0.28, 0.50)) * S;
  return (top - 1.47 * S * t) / (1 - t);
}

/**
 * o: aspect, view, turn, zoom, rise (what the player chose), hand, gap (distance between the boxers), scale (of their
 * bodies), near (moving in or out for the drama, 1 = still), out(x, z): distance of a spot from the middle of the ring.
 * Returns place and aim in the frame of the pair, and the vertical field of view in degrees.
 */
export function frame(o) {
  const w = wide(o.aspect), v = VIEWS[o.view] || VIEWS[0], m = (k) => lerp(v[k][0], v[k][1], w);
  const S = o.scale ?? 1, h = (o.gap ?? 1.28) / 2, eyes = 1.60 * S, az = clamp(m('az') + (o.turn || 0), -LIMIT, LIMIT) * (o.hand ?? 1), a = az * RAD;
  const zoom = 2 ** (-0.42 * (o.zoom || 0)), rise = o.rise || 0, base = m('r'), keep = v.keep ?? 0.62;
  // Two boxers side by side need more room than one behind the other.
  let fov = m('fov') * RAD; { const g = look(Math.sin(a) * base, Math.cos(a) * base, h, keep); fov = Math.min(70 * RAD, Math.max(fov, 2 * Math.atan(Math.tan(g.half + 0.02) / o.aspect))); }
  // Farther apart than the length of an arm: the camera stays behind the player's back, not over his head.
  const r = base * zoom * (o.near ?? 1) + Math.max(0, h - 0.70 * S) * 0.9, x = Math.sin(a) * r, z = Math.cos(a) * r;
  let y = eyes + (m('up') - 1.60) * S * zoom + rise * (rise > 0 ? 0.95 : 0.50);
  y = Math.max(y, clearance(x, z, h, S), 0.95);
  // Beyond the ropes the camera stays above them.
  if (o.out) y = Math.max(y, lerp(0, 1.80, smooth(o.out(x, z), 2.55, 2.95)));
  const T = Math.tan(fov / 2), g = look(x, z, h, keep), H = Math.atan(T * o.aspect);
  // When not everything fits, the opponent comes first.
  const yaw = clamp(g.yaw, g.foe - H * 0.62, g.foe + H * 0.62);
  const foe = Math.atan2(eyes - y, g.far), pitch = Math.max(foe - Math.atan(m('head') * T), Math.min(foe - Math.atan(0.08 * T), Math.atan2(1.82 * S - y, g.close) - Math.atan(0.88 * T)));
  const c = Math.cos(pitch) * 2.5;
  return { x, y, z, lx: x + Math.sin(yaw) * c, ly: y + Math.sin(pitch) * 2.5, lz: z - Math.cos(yaw) * c, fov: fov / RAD, az };
}
/** Bearings of the two bodies from (x, z), 0 = straight ahead: the aim between them, a little nearer to the opponent, and half the angle they fill. keep: how much of the player's shoulders. */
function look(x, z, h, keep) {
  const far = Math.hypot(x, z + h), close = Math.hypot(x, z - h), foe = Math.atan2(-x, z + h), me = Math.atan2(-x, z - h);
  const sf = Math.atan(0.30 / far), sm = Math.atan(0.30 / close) * keep, lo = Math.min(foe - sf, me - sm), hi = Math.max(foe + sf, me + sm);
  return { far, close, foe, me, yaw: (lo + hi) / 2 + (foe - (lo + hi) / 2) * 0.14, half: (hi - lo) / 2 };
}

/**
 * The living camera of one fight: it keeps the framing above, breathes with the action, and walks a little round
 * the player's gloves when they would hide the opponent's face. Same plain numbers, in metres of the ring.
 */
export class Follow {
  constructor() { this.back = this.v = this.x = this.y = this.round = this.near = this.az = 0; this.p = { x: 0, y: 0, z: 0 }; this.l = { x: 0, y: 0, z: 0 }; this.fov = 45; this.roll = 0; }
  /**
   * dt = 0 puts everything at rest (previews, cuts). o: what frame() wants, without near and out, and
   *   c {x, z, yaw} the pair      foe {x, y, z} the opponent's head, or null while he is down
   *   gloves [{x, y, z}] the player's gloves while they are in guard      head {x, y, z} the player's own head, or null
   *   time  seconds, for the breathing
   *   near  metres closer for the drama      slip  -1..1 the player leans to a side     live  0 still, 1 alive
   */
  step(dt, o) {
    const { c } = o, s = Math.sin(c.yaw), k = Math.cos(c.yaw), live = dt ? o.live ?? 1 : 0, hs = o.hand ?? 1, out = (x, z) => Math.max(Math.abs(c.x + s * z + k * x), Math.abs(c.z + k * z - s * x)), F = { ...o, out };
    // Pushed back by a punch taken, pulled in by one landed: a spring that forgets quickly.
    if (dt) { this.v += (-this.back * 90 - this.v * 17) * dt; this.back = clamp(this.back + this.v * dt, -0.10, 0.12); } else this.back = this.v = 0;
    // The gloves and the head of the player in front of the face of the other: how far round has the camera to go? Worked out from
    // the framing at rest (at its own distance: `near` here is metres of drama, not the factor frame() takes), so that the answer
    // does not depend on where the camera already is.
    let want = 0;
    if (o.foe && ((o.gloves && o.gloves.length) || o.head)) {
      const f = frame({ ...F, near: 1 }), to = (p) => ({ x: (p.x - c.x) * k - (p.z - c.z) * s, y: p.y, z: (p.x - c.x) * s + (p.z - c.z) * k }), h = to(o.foe), dx = h.x - f.x, dz = h.z - f.z, L = Math.hypot(dx, dz);
      const round = (q, clear, past, lo, hi) => {
        const g = to(q), t = clamp(((g.x - f.x) * dx + (g.z - f.z) * dz) / (L * L), 0, 0.92), side = (((g.x - f.x) * dz - (g.z - f.z) * dx) / L) * -hs, high = f.y + (h.y - f.y) * t - g.y;
        return t > 0.3 && side > past ? ((clear - side) / (1 - t) / L) * (1 - smooth(high, lo, hi)) / RAD : 0;
      };
      for (const q of o.gloves || []) want = Math.max(want, round(q, 0.20, -0.12, 0.13, 0.21));
      // His own head, too: a rear hook carries it across, right where the other's face is. It is wider than a glove.
      if (o.head) want = Math.max(want, round(o.head, 0.40, -0.22, 0.16, 0.28));
    }
    want = clamp(want, 0, ROUND); this.round += dt ? (want - this.round) * (1 - Math.exp(-dt * (want > this.round ? OUT : HOME))) : want - this.round;
    this.near += dt ? ((o.near || 0) - this.near) * (1 - Math.exp(-dt * 3)) : (o.near || 0) - this.near;
    const f = frame({ ...F, turn: (o.turn || 0) - this.round, near: 1 - this.near * live + this.back });
    // The opponent's head leans, is thrown aside: the eye follows a little, late.
    const q = 1 - Math.exp(-dt * 3.2), hx = o.foe ? o.foe.x - (c.x - s * o.gap * 0.5) : 0, hz = o.foe ? o.foe.z - (c.z - k * o.gap * 0.5) : 0;
    this.x += ((o.foe ? clamp(hx * k - hz * s, -0.4, 0.4) : 0) - this.x) * q; this.y += ((o.foe ? clamp(o.foe.y - 1.60 * (o.scale ?? 1), -0.35, 0.15) : 0) - this.y) * q;
    const T = o.time || 0, x = f.x + (o.slip || 0) * 0.22 * live + Math.sin(T * 0.61) * 0.012 * live, lx = f.lx + (this.x * 0.30 + (o.slip || 0) * 0.20) * live, z = f.z;
    this.p.x = c.x + s * z + k * x; this.p.y = f.y + Math.sin(T * 0.83 + 1) * 0.009 * live; this.p.z = c.z + k * z - s * x;
    this.l.x = c.x + s * f.lz + k * lx; this.l.y = f.ly + this.y * 0.28 * live; this.l.z = c.z + k * f.lz - s * lx;
    this.az = f.az; this.fov = f.fov; this.roll = -(o.slip || 0) * 0.045 * live;
    return this;
  }
}

/**
 * Quick feet can leave a camera behind: the aim l of a camera in p turns a little more, until both boxers are in the picture
 * again, the opponent's face first. foe, me: { x, z }; fov: vertical, degrees. Changes l; returns how many degrees wider the
 * lens has to be to hold the two of them.
 */
export function within(p, l, fov, aspect, foe, me, dt) {
  const lx = l.x - p.x, lz = l.z - p.z, a = Math.atan2(lx, lz), H = Math.atan(Math.tan(fov * RAD / 2) * aspect), off = (q) => { const d = Math.atan2(q.x - p.x, q.z - p.z) - a; return Math.atan2(Math.sin(d), Math.cos(d)); };
  const m = me ? off(me) : 0, f = foe ? off(foe) : 0; let s = 0; if (me) s = clamp(s, m - H * 0.74, m + H * 0.74); if (foe) s = clamp(s, f - H * 0.70, f + H * 0.70);
  if (Math.abs(s) > 1e-5) { s *= 1 - Math.exp(-dt * 14); const c = Math.cos(s), n = Math.sin(s); l.x = p.x + lx * c + lz * n; l.z = p.z + lz * c - lx * n; }
  return me && foe ? clamp(2 * Math.atan(Math.tan(Math.min(1.2, Math.abs(m - f) / 1.44)) / aspect) / RAD - fov, 0, 14) : 0;
}

/**
 * A standing boxer keeps his head: tilts the aim l of a camera in p and opens its lens until these heads ({ x, y, z }) are
 * under the bars at the top of the screen (on one that lies down the bars are a larger part of it). Changes l.y; returns how many degrees wider the lens has to be.
 */
export function upright(p, l, fov, heads, top = 0.74) {
  const dx = l.x - p.x, dz = l.z - p.z, D = Math.hypot(dx, dz) || 1, tilt = Math.atan2(l.y - p.y, D), edge = Math.atan(Math.tan((fov * RAD) / 2) * top); let lack = 0;
  for (const h of heads) { const d = ((h.x - p.x) * dx + (h.z - p.z) * dz) / D; if (d > 0.4) lack = Math.max(lack, Math.atan2(h.y + 0.15 - p.y, d) - tilt - edge); }
  if (lack <= 0) return 0;
  l.y = p.y + Math.tan(tilt + lack * 0.55) * D;
  return Math.min(24, (2 * Math.atan(Math.tan(edge + lack * 0.45) / top)) / RAD - fov);
}
/**
 * A face between two heights of the picture, shares of it from the top: the edge or the notch above, the page of a result below. Turns the aim l of a camera in p up or down, and
 * opens its lens only when the face is larger than the room there is, up to 82 degrees: then the chin comes first. head: { x, y, z }, its middle, or a list of them: then the highest hair and the lowest chin. Changes l.y; returns how many degrees wider the lens has to be.
 */
export function between(p, l, fov, head, from, to) {
  const dx = l.x - p.x, dz = l.z - p.z, D = Math.hypot(dx, dz) || 1, L = [head].flat().map((h) => [h.y - p.y, Math.max(0.4, ((h.x - p.x) * dx + (h.z - p.z) * dz) / D)]), hair = Math.max(...L.map(([y, d]) => Math.atan2(y + 0.16, d))), chin = Math.min(...L.map(([y, d]) => Math.atan2(y - 0.17, d))), a = 1 - 2 * from, b = 1 - 2 * to, tilt = Math.atan2(l.y - p.y, D);
  let t = Math.tan((fov * RAD) / 2); const most = Math.tan(41 * RAD); while (t < most && Math.atan(a * t) - Math.atan(b * t) < hair - chin) t = Math.min(most, t * 1.02);
  const at = Math.min(Math.max(tilt, hair - Math.atan(a * t)), chin - Math.atan(b * t)); if (at !== tilt) l.y = p.y + Math.tan(at) * D; return (2 * Math.atan(t)) / RAD - fov;
}
/** Turns the aim l of a camera in p as much as it takes for a head to be whole on the left of a page. edge: where the page begins, a share of the width of the picture. */
export function beside(p, l, fov, aspect, head, edge) {
  const lx = l.x - p.x, lz = l.z - p.z, x = head.x - p.x, z = head.z - p.z, right = Math.atan2(z * lx - x * lz, x * lx + z * lz) + 0.16 / Math.max(0.4, Math.hypot(x, z)), s = right - Math.atan((2 * edge - 1) * Math.tan((fov * RAD) / 2) * aspect); if (s <= 0) return;
  const c = Math.cos(s), n = Math.sin(s); l.x = p.x + lx * c - lz * n; l.z = p.z + lz * c + lx * n;
}
/** How far round a camera in p has to go for the one who is up (u) to leave the one on the canvas (b) in sight. Radians, signed like a bearing. */
export function aside(p, u, b) {
  const ux = u.x - p.x, uz = u.z - p.z, bx = b.x - p.x, bz = b.z - p.z, U = Math.hypot(ux, uz) || 1, B = Math.hypot(bx, bz) || 1, d = Math.atan2(bx * uz - bz * ux, bx * ux + bz * uz);
  const lack = U < B ? 0.34 / U + 0.38 / B - Math.abs(d) : 0; return lack > 0 ? (d > 0 ? -lack : lack) : 0;
}

/** How much a boxer who stands in u is in the way of a camera in p that looks at b: he hides him, or he is too near. 0: not at all. half: half the width of the picture in
 *  radians; with it, he is not to be cut by its edge either, with an arm that hangs into it. */
export function veil(p, u, b, half = 0) {
  const x = u.x - p.x, z = u.z - p.z, X = b.x - p.x, Z = b.z - p.z, U = Math.hypot(x, z) || 0.01, B = Math.hypot(X, Z) || 0.01; const d = Math.abs(Math.atan2(X * z - Z * x, X * x + Z * z)); return Math.max(0, U < B ? 0.42 / U + 0.2 / B - d : 0, (1.1 - U) * 1.2) + (half && U < B && d < half + 0.4 / U ? 0.2 : 0);
}

/** Whether a flight of the camera would lose the one who gets up (b): on the way the other one (u) sweeps over the picture, or b leaves it. p, l: the eye and what it looks at; q, m: where they go; half: half the width of the picture in radians. */
export function lost(p, l, q, m, u, b, half) {
  return [0, 0.25, 0.5, 0.75].some((k) => { const x = lerp(p.x, q.x, k), z = lerp(p.z, q.z, k), a = Math.atan2(b.x - x, b.z - z) - Math.atan2(lerp(l.x, m.x, k) - x, lerp(l.z, m.z, k) - z); return veil({ x, z }, u, b) > 0 || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > half; });
}
export const IN = 2.74, inside = (v) => clamp(v, -IN, IN); // cameras stay inside the ropes, or one of them fills the screen
/** How far one can go from (x, z) along a bearing before the ropes, r at the most. */
export const room = (x, z, a, r) => { const s = Math.sin(a), c = Math.cos(a); return Math.max(0.3, Math.min(r, s ? (Math.sign(s) * IN - x) / s : r, c ? (Math.sign(c) * IN - z) / c : r)); };
/** The count, seen from beside the face of the one on the canvas or from above, not from behind his skull, with the one who waits always in the picture. h: his head; face, crown: where it looks, where its top points
 *  (unit); u: the head of the other one; w: how wide the screen is; side: +-1, the side it would rather be on; low: he has to lie above the thumb pads, and on a wide screen beside the words in the middle. Over the head of the other one there is room for the bars and for the count. at: the place chosen when the count began; without it, it is chosen now; from: where the other one stands when it is chosen, on his way to u; then: where his head will be when he has come to: the eye goes there with it, and he is not to be hidden there either; past the shoulder of the one who waits, on a tall screen, it stays where it is and only turns.
 *  Returns the place, the eye, the target and the field: { at: { a, d, y }, p, l, fov }. */
export function bedside(h, face, crown, u, w, side, aspect, low = false, at = null, from = u, then = h) {
  const base = lerp(60, 46, w), most = lerp(14, 20, w), top = lerp(0.76, 0.58, w), way = Math.atan2(h.x - u.x, h.z - u.z), gap = Math.hypot(h.x - u.x, h.z - u.z);
  const see = (s) => {
    const g = { x: inside(h.x + Math.sin(s.a) * s.d), y: h.y + s.y, z: inside(h.z + Math.cos(s.a) * s.d) }, p = s.o ? { x: lerp(s.o.x, g.x, w), y: lerp(s.o.y, g.y, w), z: lerp(s.o.z, g.z, w) } : g, A = Math.atan2(h.x - p.x, h.z - p.z), B = Math.atan2(u.x - p.x, u.z - p.z) - A, by = at ? (1 - w) * clamp(Math.hypot(h.x - p.x, h.z - p.z) - Math.hypot(u.x - p.x, u.z - p.z)) : 0, rim = at ? Math.atan(Math.tan((base + most) * RAD / 2) * aspect) * 0.85 : 9, m = A + clamp(Math.atan2(Math.sin(B), Math.cos(B)) / 2 * lerp(1, 0.7, by), -rim, rim), sn = Math.sin(m), cs = Math.cos(m); let t = -0.3, need = 0, dip = 0; // rim: while the other one is still too far away for the two of them, the one on the canvas is seen; dip: and where he lies under the middle of the picture
    for (let i = 0; i < 3; i++) { // the two of them, and some air round them, fill the picture
      const S = Math.sin(t), C = Math.cos(t), eye = (q, y, air) => { const x = q.x - p.x, z = q.z - p.z, f = x * sn + z * cs, e = q.y + y - p.y, Z = Math.max(0.05, f * C + e * S); return [(e * C - f * S) / Z, (Math.abs(x * cs - z * sn) + air) / Z]; };
      const [y1, x1] = eye(h, low ? -lerp(0.54, 0.32, w) : -0.16, 0.18), [y3, x2] = eye(u, lerp(0.2, 0.1, w), lerp(0.26, 0.05, by)), y2 = y3 > 0 ? y3 / top : y3; need = Math.atan(Math.max(Math.abs(y1), Math.abs(y2), Math.max(x1, x2) / aspect)) * 2 / RAD; dip = Math.atan(y1); if (i < 2) t += (dip + Math.atan(y2)) / 2;
    }
    const fov = clamp(need, base, base + most); t += Math.min(0, dip + fov * RAD * lerp(0.5, low ? 0.42 : 0.45, w)); // when the two do not fit, it is not he who is left out
    return { at: s, p, l: { x: p.x + sn * 2, y: p.y + Math.tan(t) * 2, z: p.z + cs * 2 }, fov, over: need - base, off: Math.tan(Math.min(1.4, Math.abs(A - m))) / Math.tan(fov * RAD / 2) / aspect };
  };
  if (at) return see(at);
  const walk = [0, 0.35, 0.7, 1].map((k) => ({ x: lerp(from.x, u.x, k), z: lerp(from.z, u.z, k) })); // on his way to where he waits he is not to hide the one on the canvas, nor to pass through the camera
  let best = null, least = 1e9; const r = lerp(1.55, 1.6, w);
  for (const g of [side, -side]) for (const [v, y, R, far] of [0.3, 0.6, 0.9, 1.2, 1.5, 1.9, 2.3].flatMap((v) => [0.32, 0.6, 0.9, 1.15].map((y) => [v, y, r, 0])).concat([[2.9, 1.5, 2.2], [2.7, 1.2, 2.2], [2.5, 1, 2], [2.2, 0.6, 1.5]].flatMap(([v, n, f]) => [[v, 1.35, gap + n, 0.6], [v, 1.35, gap + f, 5.6]]))) { // the last ones: past the shoulder of the one who waits, when there are ropes behind the head; from farther away only when nothing else will do
    const a = way + g * v, want = Math.sqrt(R * R - y * y), d = room(h.x, h.z, a, want), s = see({ a, d, y }), go = far ? w : 1, x = s.p.x - h.x, z = s.p.z - h.z, L = Math.hypot(x, y, z), f = (x * face.x + y * face.y + z * face.z) / L, c = (x * crown.x + y * crown.y + z * crown.z) / L;
    const cost = Math.max(0, 0.42 - f) * 3 + Math.max(0, c - 0.5) * 3 + Math.max(0, c - 0.65) * 6 + Math.max(0, -0.35 - c) * 2 + Math.max(0, s.over) * 0.03 + (s.over > most ? 3 + (s.over - most) * 0.5 : 0) + (want - d) * 0.9 + v * 0.08 + y * 0.12 + (low ? w * Math.max(0, 0.4 - s.off) * 8 : 0) + far + (g === side ? 0 : 0.06) + Math.max(...walk.map((q) => Math.max(veil(s.p, q, h), veil({ x: inside(s.p.x + (then.x - h.x) * go), z: inside(s.p.z + (then.z - h.z) * go) }, q, then)))) * 20;
    if (cost < least) { least = cost; best = s; if (far) s.at.o = s.p; }
  }
  return best;
}
/** The five places that a finishing move is seen from (SHOTS, specials.js), [tall, wide]. r: how far from the middle of the two; a: how far round from the back of the one who hits;
 *  go: how much farther round it goes while it lasts; k: how much nearer it comes; t: how long that takes. */
const SEATS = [
  { r: [2.45, 2.05], a: [0.62, 1.05], go: [0.14, 0.14], k: 0.95, t: 1.1 }, { r: [2.35, 1.95], a: [2.62, 2.40], go: [-0.12, -0.12], k: 0.90, t: 1.1 }, { r: [2.75, 2.35], a: [2.22, 1.95], go: [0.26, -0.42], k: 0.80, t: 2.2 },
  { r: [2.75, 2.35], a: [2.62, 2.40], go: [-0.62, -1.05], k: 0.86, t: 2.4 }, { r: [2.55, 2.20], a: [1.30, 1.45], go: [-0.22, -0.25], k: 0.90, t: 2.2 },
];
const CLEAR = 1.15, WAYS = [0, 0.2, -0.2, 0.4, -0.4, 0.65, -0.65, 0.95, -0.95, 1.3, -1.3, -1.6, -1.9]; // metres from the middle of a boxer: his arms are in between
/** Where that camera is t seconds after the cut: { x, z, d, u }. at: the place that seat() has chosen; c: the middle of the two; w: 0 tall screen, 1 wide. */
export function ride(shot, at, c, w, t) {
  const S = SEATS[shot], u = clamp(t / S.t), a = at.a + at.sd * u * lerp(...S.go, w), d = Math.min(room(c.x, c.z, a, at.d), at.d * lerp(1, S.k, u)); return { x: inside(c.x + Math.sin(a) * d), z: inside(c.z + Math.cos(a) * d), d, u };
}
/** Chooses that place, once, at the cut: { a, d, sd, off }, off when it is not the one asked for. The one that is asked for where there is room; near the ropes more to the side, or from the other one, or from behind the one who hits: never
 *  through somebody's arm on the way, nor so near that the two of them do not fit, nor with one behind the other. way: the bearing of the back of the one who hits; sd: the side of the hand that ends it; both: where the two are. */
export function seat(shot, c, way, sd, w, both) {
  const S = SEATS[shot], r = lerp(...S.r, w); let best = null;
  for (const side of [sd, -sd]) for (const v of WAYS) {
    const at = { a: way + side * (lerp(...S.a, w) + v), sd: side, off: v !== 0 || side !== sd }; at.d = room(c.x, c.z, at.a, r); let near = 9, bad = 0;
    for (let i = 0; i < 7; i++) {
      const q = ride(shot, at, c, w, (S.t * i) / 6), [m, n] = both.map((b) => Math.hypot(b.x - q.x, b.z - q.z)), t = Math.atan2(both[0].x - q.x, both[0].z - q.z) - Math.atan2(both[1].x - q.x, both[1].z - q.z), gap = Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
      near = Math.min(near, m, n); bad += Math.max(0, gap / 2 + 0.25 / Math.min(m, n) - lerp(0.38, 0.85, w)) + Math.max(0, 0.38 / Math.min(m, n) + 0.32 / Math.max(m, n) - gap - 0.08);
    }
    at.cost = Math.abs(v) * 0.45 + (r - at.d) + (side === sd ? 0 : 0.35) + bad * 0.8 + Math.max(0, CLEAR - near) * 12; if (!best || at.cost < best.cost) best = at;
  }
  return best;
}

/**
 * What right and up on the screen are for the feet: { r, f }, to his right and towards the opponent. From behind the player,
 * up is forwards; the more the camera goes to one side, the more the feet follow the picture. az: degrees, see frame().
 */
export function steer(x, y, az = 0) { const a = Math.sign(az) * Math.min(Math.abs(az), Math.max(0, Math.abs(az) - 34) * 1.85) * RAD, c = Math.cos(a), s = Math.sin(a); return { r: x * c - y * s, f: y * c + x * s }; }

/** Applies a command to the settings (cam, camTurn…): { next, reset, turn, zoom, rise } and returns them. */
export function adjust(set, c) {
  const put = (k, x) => { set[k] = clamp(x, ...RANGE[k]); };
  if (c.reset) Object.assign(set, FREE);
  if (c.next) { set.cam = (Math.round(set.cam) + 1) % VIEWS.length; set.camTurn = set.camZoom = set.camRise = 0; }
  if (c.view !== undefined) { put('cam', Math.round(c.view)); set.camTurn = set.camZoom = set.camRise = 0; }
  if (c.turn) put('camTurn', set.camTurn + c.turn);
  if (c.zoom) put('camZoom', set.camZoom + c.zoom);
  if (c.rise) put('camRise', set.camRise + c.rise);
  return set;
}
