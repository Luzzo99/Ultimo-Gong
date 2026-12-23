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
 * under the bars at the top of the screen. Changes l.y; returns how many degrees wider the lens has to be.
 */
export function upright(p, l, fov, heads, top = 0.74) {
  const dx = l.x - p.x, dz = l.z - p.z, D = Math.hypot(dx, dz) || 1, tilt = Math.atan2(l.y - p.y, D), edge = Math.atan(Math.tan((fov * RAD) / 2) * top); let lack = 0;
  for (const h of heads) { const d = ((h.x - p.x) * dx + (h.z - p.z) * dz) / D; if (d > 0.4) lack = Math.max(lack, Math.atan2(h.y + 0.15 - p.y, d) - tilt - edge); }
  if (lack <= 0) return 0;
  l.y = p.y + Math.tan(tilt + lack * 0.55) * D;
  return Math.min(24, (2 * Math.atan(Math.tan(edge + lack * 0.45) / top)) / RAD - fov);
}
/** How far round a camera in p has to go for the one who is up (u) to leave the one on the canvas (b) in sight. Radians, signed like a bearing. */
export function aside(p, u, b) {
  const ux = u.x - p.x, uz = u.z - p.z, bx = b.x - p.x, bz = b.z - p.z, U = Math.hypot(ux, uz) || 1, B = Math.hypot(bx, bz) || 1, d = Math.atan2(bx * uz - bz * ux, bx * ux + bz * uz);
  const lack = U < B ? 0.34 / U + 0.38 / B - Math.abs(d) : 0; return lack > 0 ? (d > 0 ? -lack : lack) : 0;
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
