// Sums on a ball: directions, distances, roads between towns, and where the eye must stand. No scene here: testable alone.
import { Vector3 } from 'three';
const RAD = Math.PI / 180;
/** The direction of a place from the middle of the globe. Greenwich looks at +z, east is +x. */
export const dir = (lat, lon) => { const c = Math.cos(lat * RAD); return new Vector3(c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)); };
/** Degrees between two places [lat, lon]. */
export const gap = (a, b) => Math.acos(Math.min(1, Math.max(-1, dir(...a).dot(dir(...b))))) / RAD;
/** The shortest road between two towns: a function of 0..1 that gives { lat, lon }; .len: its length in degrees. */
export function way(a, b) {
  const p = dir(...a), q = dir(...b), w = Math.acos(Math.min(1, Math.max(-1, p.dot(q)))), s = Math.sin(w) || 1;
  const f = (t) => { const v = p.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(q, Math.sin(t * w) / s).normalize(); return { lat: Math.asin(v.y) / RAD, lon: Math.atan2(v.x, v.z) / RAD }; };
  f.len = w / RAD; return f;
}
/** Which way to leave a for b, in degrees from north. */
export const bearing = (a, b) => { const f = way(a, b), p = f(0.01); return Math.atan2((p.lon - a[1]) * Math.cos(a[0] * RAD), p.lat - a[0]) / RAD; };
/** How well a point of the ground is seen from `eye`: 1 in full view, 0 behind the edge. */
export const facing = (p, eye) => { const v = new Vector3().subVectors(eye, p).normalize(); return Math.min(1, Math.max(0, (p.dot(v) - 0.04) / 0.16)); };
/** Where to stand to see `deg` degrees of ground across the free part of the screen (its share of the height): distance from the centre, and tilt. */
export function seat(deg, share, fov) {
  const t = Math.tan((fov / 2) * RAD) * share, near = 1 + (deg * RAD) / (2 * t), all = 1.10 / Math.sin(Math.atan(t)); // all: the whole ball fits
  const far = Math.min(near, all), k = Math.min(1, Math.max(0, (70 - deg) / 45)); return { far, tilt: 34 * k * k * (3 - 2 * k) };
}
