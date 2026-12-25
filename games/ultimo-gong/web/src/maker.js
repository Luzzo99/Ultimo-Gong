// Puts together the body of the player's own boxer: the face he started from, plus what each slider adds
// (assets/maker.js, made by tools/build_maker.py), scaled to the height he wants. The result is entered among the
// bodies of the game under a name of its own, and from there on it is a body like any other: skin, gloves, trunks,
// boots and the fight itself work on it without knowing where it came from.
import { PEOPLE } from '../assets/boxers.js';
import { SHORTS } from '../assets/shorts.js';
import { BOOT } from '../assets/boots.js';
import { BODIES } from './bodies.js';
import { SCALE } from './scales.js';
import { shaped, STEPS } from './maker-rules.js';

const AT = 1.80; // the height at which the shapes were measured
const KEEP = 24; // bodies remembered: a slider dragged to and fro makes many
let data = null, wait = null;
const made = [];

const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const i16 = (b64) => new Int16Array(bytes(b64).buffer);
const u16 = (b64) => new Uint16Array(bytes(b64).buffer);

/** Fetches the shapes, once. */
export const bring = () => (wait ||= import('../assets/maker.js').then(({ MAKER }) => { data = { centres: i16(MAKER.centres), ends: MAKER.ends }; }, (e) => { wait = null; throw e; }));
export const ready = () => !!data;

/** The slider ends that are in use, with how far each is pushed. */
const pushed = (m) => Object.entries(m?.s || {}).map(([k, v]) => [data.ends[k + (v > 0 ? '+' : '-')], Math.abs(v) / STEPS]).filter(([e]) => e);

/** The vertices of the reference shin, where the shaft of a boot goes round it. */
let shinRef = null;
function shin() {
  if (shinRef) return shinRef;
  const P = PEOPLE.p_nino, q = typeof P.v === 'string' ? i16(P.v) : P.v, low = P.j.footL[1] + 0.03, high = P.j.footL[1] + 0.17;
  shinRef = [];
  for (let i = 0; i < q.length; i += 3) { const x = q[i] / 24000, y = q[i + 1] / 24000 + 1; if (x > 0.02 && y > low && y < high) shinRef.push([i, x, y, q[i + 2] / 24000]); }
  return shinRef;
}
/** How far the shin of body `v` goes beyond what the fit `F` does to the reference one, out from its axis: a heavy leg
 *  grows more than one matrix can follow, and the shaft of the boot has to be let out by that much. */
function bulge(v, s, F, j) {
  const a = j.footL, b = j.shinL, out = (x, y, z) => { const t = (y - a[1]) / (b[1] - a[1]); return Math.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[2] - (b[2] - a[2]) * t); };
  let most = 0;
  for (const [i, x, y, z] of shin()) most = Math.max(most, out(v[i] * s, v[i + 1] * s, v[i + 2] * s) - out(F[0] * x + F[1] * y + F[2] * z + F[3], F[4] * x + F[5] * y + F[6] * z + F[7], F[8] * x + F[9] * y + F[10] * z + F[11]));
  return Math.max(0, most - 0.004); // the faces of the game live with a few millimetres
}

/** Everything about the body of face `preset` with the choices `m`: mesh, joints, eyes, fits and measures. */
export function compose(preset, m) {
  const P = PEOPLE[preset], B = BODIES[preset], ends = pushed(m), tall = P.h / AT;
  const q = typeof P.v === 'string' ? i16(P.v) : P.v, v = new Float32Array(q.length);
  for (let i = 0; i < q.length; i += 3) { v[i] = q[i] / 24000; v[i + 1] = q[i + 1] / 24000 + 1; v[i + 2] = q[i + 2] / 24000; }
  for (const [e, w] of ends) {
    const at = u16(e.i), d = i16(e.d), k = (w * tall) / 24000;
    for (let n = 0; n < at.length; n++) { const o = at[n] * 3; v[o] += d[n * 3] * k; v[o + 1] += d[n * 3 + 1] * k; v[o + 2] += d[n * 3 + 2] * k; }
  }
  let top = 0; for (let i = 1; i < v.length; i += 3) if (v[i] > top) top = v[i];
  const s = (m?.h !== undefined ? m.h / 100 : P.h) / top; // the height that is asked for, whatever the legs do
  const j = {};
  for (const name in P.j) { const p = P.j[name].slice(); for (const [e, w] of ends) if (e.j[name]) for (let k = 0; k < 3; k++) p[k] += e.j[name][k] * w * tall; j[name] = p.map((x) => Math.round(x * s * 1e4) / 1e4); }
  const eye = P.eye.slice(); for (const [e, w] of ends) if (e.e) for (let k = 0; k < 4; k++) eye[k] += e.e[k] * w * tall;
  for (let k = 0; k < 4; k++) eye[k] *= s;
  const out = new Int16Array(v.length), clamp = (x) => Math.max(-32767, Math.min(32767, Math.round(x * 24000)));
  for (let i = 0; i < v.length; i += 3) { out[i] = clamp(v[i] * s); out[i + 1] = clamp(v[i + 1] * s - 1); out[i + 2] = clamp(v[i + 2] * s); }
  // The trunks: each point of their cage follows the hips under it.
  const was = i16(SHORTS.fit[preset]), C = data.centres, fit = new Float32Array(was.length);
  for (let i = 0; i < was.length; i++) fit[i] = was[i] / 100000;
  for (const [e, w] of ends) if (e.t) { const d = i16(e.t); for (let i = 0; i < fit.length; i++) fit[i] += (d[i] / 100000) * w * tall; }
  const trunks = new Int16Array(fit.length);
  for (let i = 0; i < fit.length; i++) { const c = C[i] / 60000 + (i % 3 === 1 ? 0.8 : 0); trunks[i] = Math.max(-32767, Math.min(32767, Math.round((s * (c + fit[i]) - c) * 100000))); }
  // The boots: one matrix from the reference leg to this one.
  const boot = BOOT.fit[preset].slice(); for (const [e, w] of ends) if (e.b) for (let i = 0; i < 12; i++) boot[i] += e.b[i] * w * (i % 4 === 3 ? tall : 1);
  for (let i = 0; i < 12; i++) boot[i] *= s;
  boot[12] = bulge(v, s, boot, j);
  // How he measures: height and reach from the body itself, weight from that of the face plus what each shape adds.
  const metres = top * s, shoulders = 2 * Math.abs(j.armL[0]), along = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const hand = (B[2] / 100 - 2 * Math.abs(P.j.armL[0])) / 2 - along(P.j.armL, P.j.foreL) - along(P.j.foreL, P.j.handL);
  const reach = shoulders + 2 * (along(j.armL, j.foreL) + along(j.foreL, j.handL) + hand * s);
  let kg = B[1]; for (const [e, w] of ends) kg += (e.kg || 0) * w * tall ** 3;
  kg *= (metres / P.h) ** 3;
  return { v: out, j, eye, h: Math.round(metres * 1000) / 1000, trunks, boot, m: [Math.round(metres * 100), Math.round(kg), Math.round(reach * 100)], size: j.head[1] / 1.65 };
}

const hash = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36); };

/**
 * The name of the body of face `preset` with the choices `m`, entered in the game's tables. The face's own name when the
 * body is its own: nothing has been asked of it, or the shapes have not arrived yet.
 */
export function bodyId(preset, m) {
  if (!shaped(m) || !data || !PEOPLE[preset]) return preset;
  const id = `my_${preset.slice(2)}_${hash(JSON.stringify([m.h ?? null, m.s || null]))}`, at = made.indexOf(id);
  if (at >= 0) { made.push(...made.splice(at, 1)); return id; }
  const c = compose(preset, m);
  PEOPLE[id] = { v: c.v, j: c.j, eye: c.eye, h: c.h }; SHORTS.fit[id] = c.trunks; BOOT.fit[id] = c.boot; BODIES[id] = c.m; SCALE[id] = c.size;
  made.push(id);
  while (made.length > KEEP) { const old = made.shift(); for (const t of [PEOPLE, SHORTS.fit, BOOT.fit, BODIES, SCALE]) delete t[old]; }
  return id;
}

/** [cm, kg, reach] of that body. */
export const measure = (preset, m) => (shaped(m) && data ? BODIES[bodyId(preset, m)] : BODIES[preset]).slice();
