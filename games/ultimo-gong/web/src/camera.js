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
// head: how high the opponent's eyes are on the screen (0 middle, 1 top edge).
export const VIEWS = [
  { id: 'back', az: [-16, -21], r: [2.50, 2.42], up: [2.02, 1.86], fov: [48, 37], head: [0.44, 0.40] },
  { id: 'shoulder', az: [-21, -25], r: [1.98, 1.92], up: [1.84, 1.74], fov: [55, 43], head: [0.38, 0.36] },
  { id: 'high', az: [25, 39], r: [2.43, 2.30], up: [2.42, 2.22], fov: [51, 34], head: [0.31, 0.38] },
  { id: 'side', az: [-64, -74], r: [3.00, 2.75], up: [1.92, 1.58], fov: [58, 42], head: [0.38, 0.42] },
];
/** What the player may change, and how far. turn in degrees; zoom and rise from -1 to 1. */
export const RANGE = { cam: [0, VIEWS.length - 1], camTurn: [-60, 60], camZoom: [-1, 1], camRise: [-1, 1], camSide: [0, 2] };
export const FREE = { cam: 0, camTurn: 0, camZoom: 0, camRise: 0, camSide: 0, camLive: true };
const LIMIT = 80; // never past the player's side: from the front the commands would be back to front

/** Shape of the screen: 0 = tall phone, 1 = wide. */
export const wide = (aspect) => clamp((aspect - 0.55) / 1.1);
/** Which shoulder: 1 = left, -1 = right. side: 0 = the one of the leading hand, 1 = left, 2 = right. */
export const hand = (side, south) => (side === 1 ? 1 : side === 2 ? -1 : south ? -1 : 1);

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
  const zoom = 2 ** (-0.42 * (o.zoom || 0)), rise = o.rise || 0, base = m('r');
  // Two boxers side by side need more room than one behind the other.
  let fov = m('fov') * RAD; { const g = look(Math.sin(a) * base, Math.cos(a) * base, h, 0.62); fov = Math.min(70 * RAD, Math.max(fov, 2 * Math.atan(Math.tan(g.half + 0.02) / o.aspect))); }
  const r = base * zoom * (o.near ?? 1), x = Math.sin(a) * r, z = Math.cos(a) * r;
  let y = eyes + (m('up') - 1.60) * S * zoom + rise * (rise > 0 ? 0.95 : 0.50);
  y = Math.max(y, clearance(x, z, h, S), 0.95);
  // Beyond the ropes the camera stays above them.
  if (o.out) y = Math.max(y, lerp(0, 1.80, smooth(o.out(x, z), 2.55, 2.95)));
  const T = Math.tan(fov / 2), g = look(x, z, h, 0.62), H = Math.atan(T * o.aspect);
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
  return { far, close, foe, me, yaw: (lo + hi) / 2 + (foe - (lo + hi) / 2) * 0.22, half: (hi - lo) / 2 };
}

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
