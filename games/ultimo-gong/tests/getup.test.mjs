// Getting up from the canvas: whoever lies there is carried by something at every moment, moves as fast as a man and no faster, comes to with the bar of the player, and gives away nothing of the
// other one. Many falls, no two alike, drawn at 60 and at 20 pictures a second. Run: node --test tests/getup.test.mjs
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { body } from './shadow.mjs';
const THREE = await import('three'), { Animator } = await import('../web/src/anim.js'), { gloveGeometry } = await import('../web/src/gear.js'); await (await import('../web/src/more.js')).bring();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), q1 = new THREE.Quaternion(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---- a body measured: balls for what lies on the canvas, the real glove for the gloves
const BALLS = [['sole', 'footL', -0.035, -0.015, 0.050], ['sole', 'footL', -0.045, 0.115, 0.048], ['sole', 'footR', -0.035, -0.015, 0.050], ['sole', 'footR', -0.045, 0.115, 0.048], ['knee', 'shinL', 0, 0, 0.060], ['knee', 'shinR', 0, 0, 0.060],
  ['elbow', 'foreL', 0, 0, 0.045], ['elbow', 'foreR', 0, 0, 0.045], ['seat', 'pelvis', 0, 0, 0.115], ['seat', 'thighL', 0, 0, 0.10], ['seat', 'thighR', 0, 0, 0.10], ['back', 'chest', 0, 0, 0.12], ['back', 'armL', 0, 0, 0.075], ['back', 'armR', 0, 0, 0.075], ['head', 'head', 0.055, 0.03, 0.095]];
/** The outermost points of a glove, seen from every side: the lowest of them is the lowest of the glove. */
const RIM = Object.fromEntries([['L', 1], ['R', -1]].map(([s, g]) => {
  const p = gloveGeometry(g).attributes.position.array, set = new Set(); for (let i = 0; i < 160; i++) { const y = 1 - (2 * i + 1) / 160, r = Math.sqrt(1 - y * y), a = i * 2.399963, d = [Math.cos(a) * r, y, Math.sin(a) * r]; let b = -9, at = 0; for (let j = 0; j < p.length; j += 3) { const h = p[j] * d[0] + p[j + 1] * d[1] + p[j + 2] * d[2]; if (h > b) { b = h; at = j; } } set.add(at); }
  return [s, [...set].map((j) => V(p[j], p[j + 1], p[j + 2]))];
}));
/** Everything that could lie on the canvas: what it is, where, and how high its lowest point is. */
function parts(r) {
  const k = r.scale, out = BALLS.map(([what, n, y, z, w]) => { t1.set(0, y * k, z * k).applyQuaternion(r.q[n]).add(r.p[n]); return { what, n, x: t1.x, z: t1.z, gap: t1.y - w * k }; });
  for (const s of 'LR') { const gs = 0.5 + 0.5 * (r.len['hand' + s] / 0.1158); let low = null; q1.copy(r.q['hand' + s]).multiply(r['glove' + s]); for (const p of RIM[s]) { t1.copy(p).multiplyScalar(gs).applyQuaternion(q1).add(r.p['hand' + s]); if (!low || t1.y < low.gap) low = { what: 'glove', n: 'hand' + s, x: t1.x, z: t1.z, gap: t1.y }; } out.push(low); }
  return out;
}
/** The middle of the weight of a body, from what its parts weigh (a glove is ten ounces). */
const MASS = [['anchor', 'head', 0, 0, 0.081], ['chest', 'chest', 0, 0, 0.216], ['spineB', 'spineB', 0, 0, 0.139], ['pelvis', 'pelvis', 0, 0, 0.142], ...['L', 'R'].flatMap((s) => [['arm' + s, 'fore' + s, 0.44, 0, 0.028], ['fore' + s, 'hand' + s, 0.43, 0, 0.016], ['hand' + s, 'hand' + s, 0, 0, 0.010], ['thigh' + s, 'shin' + s, 0.43, 0, 0.100], ['shin' + s, 'foot' + s, 0.43, 0, 0.047], ['foot' + s, 'toe' + s, 0.4, 0, 0.015]])];
function weight(r, out = V()) { let m = 0; out.set(0, 0, 0); for (const [a, b, u, , w] of MASS) { t1.copy(a === 'anchor' ? r.anchor.head : r.p[a]).lerp(a === 'anchor' ? r.anchor.head : r.p[b], u); out.addScaledVector(t1, w); m += w; } return out.multiplyScalar(1 / m); }
/** How far a spot of the canvas is outside of the figure that these points make, metres. */
function outside(x, z, pts) {
  if (!pts.length) return 9; const P = [...pts].sort((a, b) => a.x - b.x || a.z - b.z), turn = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x), half = (L) => { const h = []; for (const p of L) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const H = P.length < 3 ? P : [...half(P), ...half([...P].reverse())]; let d = 9, inn = H.length > 2; for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], ex = b.x - a.x, ez = b.z - a.z, u = clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez || 1)); d = Math.min(d, Math.hypot(x - a.x - ex * u, z - a.z - ez * u)); if (turn(a, b, { x, z }) < 0) inn = false; } return inn ? 0 : d;
}
/** How far a knee is behind its hip, as he would say himself, in lengths of the thigh. */
const behind = (r, s) => -t1.subVectors(r.p['shin' + s], r.p['thigh' + s]).normalize().applyQuaternion(q1.copy(r.q.pelvis).invert()).z;
/** The same of an elbow and his back, in lengths of the upper arm; and how much an elbow and a wrist are bent, degrees. */
const wing = (r, s) => -t1.subVectors(r.p['fore' + s], r.p['arm' + s]).normalize().applyQuaternion(q1.copy(r.q.chest).invert()).z, fore = (r, s) => t2.subVectors(r.p['hand' + s], r.p['fore' + s]), fold = (r, s) => t1.subVectors(r.p['fore' + s], r.p['arm' + s]).angleTo(fore(r, s)) * 57.3, wrist = (r, s) => t1.copy(r['kn' + s]).applyQuaternion(r.q['hand' + s]).angleTo(fore(r, s)) * 57.3;
/** How far an elbow that is off the canvas is past its shoulder and its glove towards his head, metres on 1.80 m: there the arm looks like a stump. How far a glove is turned round its forearm, degrees: half a turn, and the skin of the forearm is wrung to a needle. */
const stump = (r, s) => { const [e, a, h] = ['fore', 'arm', 'hand'].map((n) => r.p[n + s].dot(t1.set(0, 1, 0).applyQuaternion(r.q.chest))); return r.p['fore' + s].y < 0.12 * r.scale ? 0 : (e - Math.max(a, h)) / r.scale; };
const wrung = (r, s) => { const d = q1.copy(r.q['fore' + s]).invert().multiply(r.q['hand' + s]), a = Math.abs(2 * Math.atan2(t1.subVectors(r.J['hand' + s], r.J['fore' + s]).normalize().dot(d), d.w)); return Math.min(a, 2 * Math.PI - a) * 57.3; };
/** How deep a ball of this size (w) is in his head, the trunk, the thighs or the shins, metres: each of them a tube, and the one of the trunk goes through its middle: the bones of the back lie behind that. The ball is a glove; or an elbow, and the middle of a forearm. */
const MIDDLE = { head: [0.055, 0.03], chest: [0, 0.075], pelvis: [0, 0.015] }, core = (r, n, o) => (MIDDLE[n] ? o.set(0, ...MIDDLE[n]).multiplyScalar(r.scale).applyQuaternion(r.q[n]) : o.set(0, 0, 0)).add(r.p[n]), t3 = V(), t4 = V();
const TUBES = [['head', 'head', 0.085, 0.085], ['pelvis', 'chest', 0.11, 0.12], ['chest', 'neck', 0.125, 0.07], ['thighL', 'shinL', 0.085, 0.055], ['thighR', 'shinR', 0.085, 0.055], ['shinL', 'footL', 0.055, 0.045], ['shinR', 'footR', 0.055, 0.045]];
function sunk(r, c, w) { let most = -9; for (const [a, b, ra, rb] of TUBES) { const A = core(r, a, t3), B = core(r, b, t4), d = t1.subVectors(B, A), u = clamp(((c.x - A.x) * d.x + (c.y - A.y) * d.y + (c.z - A.z) * d.z) / (d.lengthSq() || 1)); most = Math.max(most, (ra + (rb - ra) * u + w) * r.scale - Math.hypot(c.x - A.x - d.x * u, c.y - A.y - d.y * u, c.z - A.z - d.z * u)); } return most; }
const through = (r, s) => sunk(r, t2.copy(r.p['hand' + s]).lerp(r.anchor['fist' + s], 0.62), 0.065), bone = (r, s) => Math.max(...[0, 0.5].map((u) => sunk(r, t2.copy(r.p['fore' + s]).lerp(r.p['hand' + s], u), 0.035)));

// ---- the falls
const BODIES = ['p_nino', 'cemento', 'colibri', 'grattacielo'], PLACES = [[0, 0, 0.4], [2.1, 0.5, 1.4], [-2.0, -2.0, -2.2]], JOINTS = ['pelvis', 'chest', 'neck', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'];
const BONES = ['pelvis', 'chest', 'head', ...['arm', 'fore', 'hand', 'thigh', 'shin', 'foot'].flatMap((n) => [n + 'L', n + 'R'])];
const FALLS = []; { let i = 0; for (const type of ['straight', 'hook', 'upper', 'body']) for (const side of 'LR') for (const power of [0.7, 1, 1.35]) for (const id of BODIES) { i++; FALLS.push({ id, type, side, power, south: (i + (i >> 2)) % 2 === 0, at: PLACES[(i + (i >> 2) + (i >> 3)) % 3] }); } } // 96
const name = (f) => `${f.id}${f.south ? ' (southpaw)' : ''}, ${f.type} ${f.side} at ${f.power}, from ${f.at.slice(0, 2)}`;
/** One fall. count(t): what the rules say t seconds after the blow, or null; up: when he gets up (a time, or a question about t and the count); each(t, animator, 'fall' | 'rise' | 'up'): every picture.
 *  again: nobody has seen him fall: the fight is taken up again so many seconds after the blow (Bout.again). */
function fall(f, fps, { count = () => null, up = 3, tail = 0.3, who = 'p', each = () => {}, end = 14, again = 0 } = {}) {
  const T = new Animator(body(f.id), { seed: 1, south: f.south }), me = { who, st: 9, stMax: 9, lead: f.south ? 'R' : 'L', act: null }, other = new Animator(body('gru'), { seed: 2 }), [x, z, yaw] = f.at, dt = 1 / fps; T.place(x, z, yaw); other.place(x + Math.sin(yaw) * 1.16, z + Math.cos(yaw) * 1.16, yaw + Math.PI); other.update(1 / 60, { ...me, who: 'f' }, T);
  for (let i = 0; i < 40; i++) T.update(1 / 60, me, other); T.drop({ type: f.type, side: f.side }, f.power); let t = again, over = 0, rose = false; if (again) { for (let i = 0; i < 260; i++) T.fall.rag.tick(1 / 120); for (let i = 0; i < 40; i++) T.update(1 / 60, me, other, { count: count(t) }); }
  while (t < end && over < tail) { t += dt; const c = count(t); if (!rose && (typeof up === 'function' ? up(t, c) : t >= up)) { rose = true; T.rise(1.5); } T.update(dt, me, other, { count: rose ? null : c }); each(t, T, !rose ? 'fall' : T.fall ? 'rise' : 'up'); if (rose && !T.fall) over += dt; }
  return T;
}
/** The way he lies: which way his chest looks. */
const lies = (r) => { const y = t1.set(0, 0, 1).applyQuaternion(r.q.chest).y; return y > 0.5 ? 'back' : y < -0.5 ? 'face' : 'side'; };

// ---- what is proved
// The ceilings, for a body of 1.80 m. LEAN: how far from what carries him the weight may be while the seat is off the canvas: what it was from the knee to the stance, which was good. HEAD: a man lifts his head at one to two metres a second (from the knee to the
// stance it was 1.92); the rules give him a second and a half for everything, and whoever has his feet the other way has the farthest to go. LIMBS: a foot goes at four in a common step and at more than five and a half when its owner jogs at ten kilometres an
// hour; whoever is short of time hurries with hands and feet, not with the head. INTO: a glove is padding, it gives three centimetres; more, up to PRESS, only for the quarter of a second in which it comes out from under him. JUMP: how much a speed may change from
// one picture to the next when the count takes him (what still falls goes on for a moment), when it ends, and when he is up. HIP: how far a knee may be behind its hip, in lengths of the thigh: a hip and the small of the back give some thirty-five degrees; whoever draws a leg up draws it up in front of him. TURN: how far a bone may turn from one picture to the next, degrees, as in touches.test.mjs.
// BONE: how deep an elbow or a forearm may be in his head, his trunk or a leg for a quarter of a second: the skin of both gives way, and an arm that he fell on comes out from under him. WING: how far behind his back the elbow of the arm that does not carry him may be as long, in lengths of the upper arm: a shoulder gives some sixty degrees. FOLD, WRIST: how much an elbow, and a wrist that is taped, can be bent. FRO: how far a glove
// or an elbow may go one way and come back at once, 0.15 seconds and 0.15 seconds, metres: more is flapping. STUMP: how long an elbow may be up past shoulder and glove towards his head, seconds in a row. WRUNG: how far a glove may be turned round its forearm, degrees: a hand gives some eighty each way. FLIP: how far the bone that carries the skin of a shoulder may turn from one picture to the next, degrees: it stands half way between collar bone and arm, and near half a turn it once went over to the other side in one picture. RESTS: how far the glove that carries him may be over the canvas or in it, on average, on the smallest body and on the biggest. BRIDGE: how high his chest may stay over hips and neck both while he lies there bent backward: flat on his back it is at nothing.
const LEAN = 0.15, TOUCH = 0.02, DEEP = 0.02, INTO = 0.03, PRESS = 0.1, HIP = 0.6, HEAD = 2.4, HURRY = 'from where he lies', LIMBS = 5.6, BONE = 0.08, WING = 0.88, FOLD = 158, WRIST = 42, FRO = 0.32, STUMP = 1.4, WRUNG = 80, FLIP = { 60: 60, 20: 120 }, RESTS = 0.007, BRIDGE = 0.05, JUMP = { 60: 1.5, 20: 2.6 }, TURN = { 60: 24.5, 20: 72 };
/** The player fills the bar in two and a half seconds, tap after tap, and gets up when it is full. */
const taps = (from = 2, gain = 0.075, every = 0.16) => { const at = {}; return (t) => { const n = Math.floor((t - from) / every) + 1; let f = 0; if (t >= from) f = Math.min(1, n * gain - (t - from) * 0.08); return Object.assign(at, { who: 'p', t, fill: f, delay: 1.7, at: 99, tko: false, up: false }); }; };
const ROADS = { [HURRY]: () => ({ up: 3 }), 'after the bar': () => ({ count: taps(), up: (t, c) => c.fill >= 1 }),
  'as soon as the rules let him': (i) => i % 4 === 1 && { count: taps(0.1, 0.1, 0.1), up: (t, c) => t > 1.7 && c.fill >= 1 }, 'taken up again': (i) => i % 4 === 3 && { again: 4, count: taps(1.6), up: (t, c) => t > 5 && c.fill >= 1 } };
/** Every other body of the game, and the extremes of those that a player can make: one fall each. */
const EVERY = []; { const { PEOPLE } = await import('../web/assets/boxers.js'), { bring, bodyId } = await import('../web/src/maker.js'), all = Object.keys(PEOPLE); await bring(); for (const base of ['p_nino', 'p_malik']) for (const h of [165, 195]) for (const v of [-10, 10]) all.push(bodyId(base, { h, s: { weight: v, muscle: v, arms: v, legs: v } }));
  all.filter((id) => !BODIES.includes(id)).forEach((id, i) => { const w = FALLS[(i * 5) % FALLS.length]; EVERY.push({ ...w, id, south: i % 2 === 0, at: PLACES[i % 3] }); });
  // Eight falls that chance found: the glove that has to carry him lies on the wrong side of him, and has to get round him on the canvas; he lies there with his hips in the air, and both legs would go up as he turns over; his arm lies nearly straight, or he gets up between two steps of his way, and a glove would turn half round its forearm; the knee that he gets up from would go round his leg through the air; a glove lies flat close to its shoulder, and the wrist would be bent double.
  EVERY.push({ id: 'vulcano', type: 'hook', side: 'R', power: 1.47, south: false, at: [2.12, 2, -3.05] }, { id: 'nessuno', type: 'straight', side: 'L', power: 0.83, south: true, at: [-1.15, 2.02, -0.02] }, { id: 'ritratto', type: 'straight', side: 'R', power: 0.8, south: false, at: [-0.92, -0.01, 0.91] }, { id: 'miraggio', type: 'body', side: 'L', power: 0.7, south: false, at: [-1.73, -2.22, 1.26] }, { id: 'eclissi', type: 'hook', side: 'R', power: 0.99, south: false, at: [-1.75, 1.98, 1.55] }, { id: 'replay', type: 'body', side: 'L', power: 1.05, south: false, at: [-0.21, 0.41, 2.25] }, { id: 'boreale', type: 'hook', side: 'L', power: 1.6, south: true, at: [2.23, 0.37, -0.82] }, { id: 'mistral', type: 'straight', side: 'L', power: 0.8, south: true, at: [-2.05, 1.37, 2.05] }); }
/** All the falls down their roads, looked at once: what went wrong, fall by fall. */
const seen = {}; function look(fps, list = FALLS) {
  const key = fps + (list === FALLS ? '' : ' every'); if (seen[key]) return seen[key]; const out = (seen[key] = []), w = V();
  for (const [i, f] of list.entries()) for (const road in ROADS) {
    const R = ROADS[road](i); if (!R) continue;
    const m = { f, road, how: '', float: 0, lean: 0, deep: 0, into: 0, press: 0, hip: 0, head: 0, hand: 0, any: 0, jump: 0, turn: 0, bone: 0, wing: 0, fold: 0, wrist: 0, fro: 0, stump: 0, wrung: 0, flip: 0, rests: 0, n: 0 }, was = {}, own = {}, lay = {}, last = {}, trail = {}, gaps = [], held = () => Array(Math.round(fps / 4) + 1).fill(0), inside = held(), wings = { L: held(), R: held() }, bones = { L: held(), R: held() }, long = { L: 0, R: 0 }, half = Math.round(fps * 0.15); let phase = 'fall', laid = 0, since = 0; out.push(m);
    fall(f, fps, { ...R, each: (t, T, ph) => {
      const r = T.rig, k = r.scale, P = parts(r), now = ph + !!T.fall?.way, turn = now !== phase; phase = now;
      /** Every joint: how fast it goes. */
      const speeds = (f = () => {}) => { for (const j of [...JOINTS, 'top', 'fistL', 'fistR']) { const p = j === 'top' ? r.anchor.head : j.startsWith('fist') ? r.anchor[j] : r.p[j], v = was[j] ? (p.distanceTo(was[j]) * fps) / k : 0; f(j, v); last[j] = v; (was[j] ||= V()).copy(p); } };
      if (T.fall) for (const [j, q] of Object.entries(T.fall.rag.pt)) { const v = own[j] ? (q.x.distanceTo(own[j]) * fps) / k : 0; if (turn && ph === 'fall') last[j] = last[j.replace('fist', 'hand').replace('tip', 'toe').replace('top', 'head')] = v; (own[j] ||= V()).copy(q.x); } // where the count takes him the fall itself says how fast he goes: a glove may just have hit the canvas
      if (!was.top || (ph === 'fall' && (road === HURRY || !T.fall.way))) { m.how = lies(r); laid = Math.max(through(r, 'L'), through(r, 'R')); for (const s of 'LR') { lay['hip' + s] = Math.max(0, behind(r, s)); lay['bone' + s] = Math.max(0, bone(r, s)); lay['wing' + s] = Math.max(0, wing(r, s) - 0.7); lay['fold' + s] = Math.max(0, fold(r, s) - 150); lay['wrist' + s] = Math.max(0, wrist(r, s) - 30); } for (const p of P) lay[p.n + p.what] = Math.min(0, p.gap); return speeds(); } // he falls, or lies there and nothing happens
      m.n++; since += ph === 'rise' ? 1 / fps : 0; const fade = ph === 'up' ? 0 : 1 - clamp(since / 0.4), low = Math.min(...P.map((p) => p.gap)); m.float = Math.max(m.float, low / k);
      if (r.p.pelvis.y > 0.25 * k) { weight(r, w); m.lean = Math.max(m.lean, outside(w.x, w.z, P.filter((p) => p.gap < 0.03 * k)) / k); }
      for (const p of P) if (p.what !== 'back' && p.what !== 'head') m.deep = Math.max(m.deep, (lay[p.n + p.what] * fade - p.gap) / k);
      inside[m.n % inside.length] = (Math.max(through(r, 'L'), through(r, 'R')) - Math.max(0, laid * fade)) / k; m.press = Math.max(m.press, inside[m.n % inside.length]); m.into = Math.max(m.into, Math.min(...inside));
      for (const s of 'LR') m.hip = Math.max(m.hip, behind(r, s) - lay['hip' + s] * fade);
      const U = T.fall?.way; if (U) for (const s of 'LR') { // his arms
        wings[s][m.n % inside.length] = s === U.arm ? 0 : wing(r, s) - lay['wing' + s] * fade; m.wing = Math.max(m.wing, Math.min(...wings[s])); bones[s][m.n % inside.length] = (bone(r, s) - lay['bone' + s] * fade) / k; m.bone = Math.max(m.bone, Math.min(...bones[s])); m.fold = Math.max(m.fold, fold(r, s) - lay['fold' + s] * fade); m.wrist = Math.max(m.wrist, wrist(r, s) - lay['wrist' + s] * fade); m.wrung = Math.max(m.wrung, wrung(r, s)); long[s] = U.p > 0.3 && stump(r, s) > 0.1 ? long[s] + 1 / fps : 0; m.stump = Math.max(m.stump, long[s]); 
        for (const j of ['hand' + s, 'fore' + s]) { const L = (trail[j] ||= []); L.push(r.p[j].clone()); if (L.length > 2 * half + 1) L.shift(); if (L.length > 2 * half) { t1.subVectors(L[half], L[0]); t2.subVectors(L[2 * half], L[half]); m.fro = Math.max(m.fro, -t1.dot(t2) / Math.max(1e-9, t1.length(), t2.length()) / k); } }
      }
      if (U?.p > 2.2 && U.p < 3.8) { gaps.push(P.find((p) => p.n === 'hand' + U.arm).gap); m.rests = Math.abs(gaps.reduce((a, b) => a + b)) / gaps.length; }
      speeds((j, v) => { if (j === 'top') m.head = Math.max(m.head, v); else if (j.startsWith('fist')) m.hand = Math.max(m.hand, v); else m.any = Math.max(m.any, v); if (turn) m.jump = Math.max(m.jump, Math.abs(v - (last[j] || 0))); });
      for (const j of [...BONES, 'shoL', 'shoR']) { const what = j.startsWith('sho') ? 'flip' : 'turn'; if (last['q' + j]) m[what] = Math.max(m[what], last['q' + j].angleTo(r.q[j]) * 57.3); last['q' + j] = r.q[j].clone(); }
    } });
  } return out;
}
/** Nobody is over the limit: who is, and by how much, is said by name. */
function within(what, limit, fps, unit = 'm', list = FALLS) { assert.equal(typeof limit, 'number', what); const all = look(fps, list), bad = all.filter((m) => m[what] > limit).sort((a, b) => b[what] - a[what]), of = (h) => `${bad.filter((m) => m.how === h).length} on the ${h}`; assert.equal(bad.length, 0, `${bad.length} of ${all.length} (${of('back')}, ${of('side')}, ${of('face')}) at ${fps} pictures a second, ${bad.slice(0, 4).map((m) => `${name(m.f)}, on the ${m.how}, ${m.road}: ${m[what].toFixed(2)} ${unit}`).join('; ')}`); }

for (const fps of [60, 20]) {
  test(`at ${fps} pictures a second he is carried by something at every moment: some part of him is on the canvas, and with the seat off it the weight is over what carries him, the glove under it on the canvas`, () => { assert.ok(look(fps).length >= 120 && new Set(look(fps).map((m) => m.how)).size > 1); within('float', TOUCH, fps); within('lean', LEAN, fps); within('rests', RESTS, fps); });
  test(`at ${fps} pictures a second nothing goes through: no knee, foot, elbow or glove under the canvas, no glove and no forearm in his head, his trunk or a leg`, () => { within('deep', DEEP, fps); within('into', INTO, fps); within('press', PRESS, fps); within('bone', BONE, fps); });
  test(`at ${fps} pictures a second he draws his legs up in front of him: no knee goes farther behind the hips than a hip lets it`, () => within('hip', HIP, fps, 'of a thigh'));
  test(`at ${fps} pictures a second his arms are those of a man: no elbow behind his back and none that sticks up past his head, none folded shut, no wrist that breaks, no forearm wrung, no shoulder that flips, no glove and no elbow that flaps`, () => {
    within('wing', WING, fps, 'of an arm'); within('stump', STUMP, fps, 's'); within('fold', FOLD, fps, 'degrees'); within('wrist', WRIST, fps, 'degrees'); within('wrung', WRUNG, fps, 'degrees'); within('flip', FLIP[fps], fps, 'degrees'); within('fro', FRO, fps);
  });
  test(`at ${fps} pictures a second he moves as fast as a man: head, gloves, everything, no bone flicks round, and nothing jumps or stops dead when the count takes him, when it ends or when he is up`, () => { within('head', HEAD, fps, 'm/s'); within('hand', LIMBS, fps, 'm/s'); within('any', LIMBS, fps, 'm/s'); within('jump', JUMP[fps], fps, 'm/s'); within('turn', TURN[fps], fps, 'degrees'); });
}
test('every body of the game gets up like that, and the lightest and the heaviest, the shortest and the tallest that a player can make', () => {
  assert.ok(EVERY.length > 60, `${EVERY.length}`); for (const [what, limit, unit] of [['float', TOUCH], ['lean', LEAN], ['deep', DEEP], ['into', INTO], ['press', PRESS], ['bone', BONE], ['hip', HIP, 'of a thigh'], ['wing', WING, 'of an arm'], ['fold', FOLD, 'degrees'], ['wrist', WRIST, 'degrees'], ['stump', STUMP, 's'], ['wrung', WRUNG, 'degrees'], ['flip', FLIP[20], 'degrees'], ['rests', RESTS], ['head', HEAD, 'm/s'], ['any', LIMBS, 'm/s'], ['turn', TURN[20], 'degrees']]) within(what, limit, 20, unit, EVERY);
});
/** How high his chest is over his hips and his neck both, metres on 1.80 m, when his back is bent backward: that much of him rests on nothing. Whoever is bent forward lies over his own arms and knees, and they carry him. */
const bridge = (r) => (t1.subVectors(r.p.chest, r.p.neck).dot(t2.set(0, 0, 1).applyQuaternion(r.q.pelvis)) > 0 ? (r.p.chest.y - Math.max(r.p.pelvis.y, r.p.neck.y)) / r.scale : 0);
/** The twelve worst of a thousand falls drawn by chance: they lay on neck and hips with the chest seven or eight centimetres over both, and up to nineteen over the hips, until they stirred. */
const ARCHED = [{ id: 'eclissi', type: 'upper', side: 'L', power: 0.92, south: false, at: [-0.68, -2.03, -1.76] }, { id: 'spazzaneve', type: 'straight', side: 'L', power: 0.88, south: true, at: [0.1, 0.98, -2.97] }, { id: 'catena', type: 'upper', side: 'L', power: 0.79, south: false, at: [-0.45, -0.02, -1.24] }, { id: 'fulmine', type: 'body', side: 'R', power: 1.52, south: false, at: [1.6, 2.16, 0.63] }, { id: 'jackpot', type: 'upper', side: 'L', power: 1.13, south: true, at: [-0.36, 1.53, 0.41] }, { id: 'colibri', type: 'straight', side: 'L', power: 1.07, south: false, at: [-0.59, -1.12, 0.6] }, { id: 'colibri', type: 'straight', side: 'L', power: 1, south: false, at: [-0.97, 1.61, 1.84] }, { id: 'domino', type: 'upper', side: 'R', power: 1.31, south: false, at: [-0.86, -1.72, -2.37] }, { id: 'gru', type: 'straight', side: 'L', power: 0.99, south: true, at: [-1.12, -2.16, 1.73] }, { id: 'nessuno', type: 'straight', side: 'L', power: 0.72, south: true, at: [1.45, -1.4, -2.62] }, { id: 'eclissi', type: 'body', side: 'L', power: 0.73, south: false, at: [-1.87, 0.75, -0.38] }, { id: 'gondola', type: 'straight', side: 'R', power: 1.04, south: false, at: [-0.6, 1.1, -3.08] }];
test('nobody lies like a bridge: at the third second of the count, on his back or on his side, his chest has come down between hips and neck', () => {
  const C = { who: 'p', t: 0, fill: 0, delay: 1.7, at: 99, tko: false, up: false }, bad = [], ways = new Set(); let most = 0;
  for (const f of [...FALLS, ...ARCHED]) { const r = fall(f, 20, { up: 99, end: 3, count: (t) => Object.assign(C, { t }) }).rig, b = bridge(r); ways.add(lies(r)); most = Math.max(most, b); if (b > BRIDGE) bad.push(`${name(f)}: ${(b * 100).toFixed(1)} cm`); }
  assert.ok(ways.size > 1 && most > 0, 'the falls are looked at'); assert.equal(bad.length, 0, `${bad.length} of ${FALLS.length + ARCHED.length}: ${bad.join('; ')}`);
});

// ---- while the count goes on
/** Where every joint is, twenty times a second, whatever the pictures a second. */
const film = (f, fps, o) => { const out = []; fall(f, fps, { up: 99, end: 10, ...o, each: (t, T, ph) => { const n = Math.round(t * 20); if (Math.abs(n / 20 - t) < 1e-6) out[n] = { t, k: T.rig.scale, way: T.fall?.way, awake: T.fall?.way?.awake, p: T.fall?.way?.p, head: T.rig.q.head.clone(), at: Object.fromEntries(JOINTS.map((j) => [j, T.rig.p[j].clone()])) }; o.each?.(t, T, ph); } }); return Array.from(out); };
const apart = (a, b, only = JOINTS) => Math.max(...only.map((j) => a.at[j].distanceTo(b.at[j]))) / a.k, off = (a, b) => JOINTS.reduce((s, j) => s + a.at[j].distanceTo(b.at[j]), 0) / a.k / JOINTS.length, SOME = FALLS.filter((f, i) => f.power >= 1 && i % 7 === 3);
/** A bar that fills to nine tenths, falls back to nothing faster than the rules ever let it, and comes up again. */
const swing = (t) => (t < 2.5 ? 0 : t < 5 ? (t - 2.5) * 0.36 : t < 7.5 ? 0.9 - (t - 5) * 0.36 : Math.max(0, t - 8.5) * 0.36);
const player = (fill, more = {}) => (t) => ({ who: 'p', t, fill: fill(t), delay: 1.7, at: 99, tko: false, up: false, ...more }), foe = (more) => (t) => ({ who: 'f', t, fill: 0, delay: 1.7, tko: false, up: false, ...more });
test('the count of the player: he comes to with his bar and sinks back with it, his trunk over his arm at the most; twenty pictures a second show the same as sixty', () => {
  for (const f of SOME) {
    const a = film(f, 60, { count: player(swing) }), b = film(f, 20, { count: player(swing) }), low = film(f, 60, { count: player(() => 0) }), up = (i) => off(a[i], low[i]), far = Math.max(...a.map((x, i) => (x && b[i] ? apart(x, b[i]) : 0)));
    assert.ok(far < 0.01, `${name(f)}: ${(far * 100).toFixed(1)} cm between twenty and sixty pictures a second`);
    assert.ok(up(70) > 0.01 && up(80) > up(70) && up(100) > up(80) && up(100) > 0.2, `${name(f)}: with the bar at 0.36, 0.54 and 0.9 he has moved ${[70, 80, 100].map((i) => up(i).toFixed(2))} m`); assert.ok(a[100].at.head.y > low[100].at.head.y + 0.12 * a[100].k, `${name(f)}: his head comes up`);
    assert.ok([105, 110, 115, 120, 125, 130, 140, 168].every((i, n, L) => !n || a[i].p < a[L[n - 1]].p), `${name(f)}: with every bit that the bar goes down he sinks back`); assert.ok(up(130) < up(105) && up(168) < 0.03, `${name(f)}: with the bar down again he is ${up(130).toFixed(2)} and then ${up(168).toFixed(2)} m from where he lay`); assert.ok(up(199) > 0.1, `${name(f)}: and he tries again`);
    assert.ok(Math.max(...a.map((x) => x?.p || 0)) <= 3, `${name(f)}: he does not get up before his time`); assert.ok(low[100].awake === 0 && a[100].awake > 0.9, `${name(f)}: his eyes`);
  }
  // Two that have not done falling: one still hangs on the ropes when the count begins; of the other one an ankle still turns when he gets up, and his foot does not whirl round with it.
  let hips = 9; fall({ id: 'scogliera', type: 'body', side: 'L', power: 1.17, south: false, at: [1.43, -2.3, -3.02] }, 20, { up: 99, end: 5, count: player(() => 0), each: (t, T) => { if (T.fall.way && hips === 9) hips = T.rig.p.pelvis.y / T.rig.scale; } }); assert.ok(hips < 0.5, `he slides down first: his hips are at ${hips.toFixed(2)} m when it takes him`);
  let foot = null, most = 0; fall({ id: 'nebbia', type: 'straight', side: 'L', power: 1.49, south: true, at: [-1.72, 1.47, 3.26] }, 20, { up: 3, end: 5, each: (t, T) => { const q = T.rig.q.footL.clone(); if (t > 3) most = Math.max(most, q.angleTo(foot) * 57.3); foot = q; } }); assert.ok(most < TURN[20], `a foot turns ${most.toFixed(0)} degrees from one picture to the next`);
});
test('the count of the other one: he stirs in the same way whether he will make it or not; only in the last second before he gets up it shows', () => {
  for (const f of SOME) for (const at of [4, 8]) {
    const gone = film(f, 60, { who: 'f', count: foe({ at: 99 }) }), will = film(f, 60, { who: 'f', count: foe({ at }) }), last = Math.floor((1.7 + at * 0.95 - 1) * 20), still = gone[46], n = Math.min(last, 190);
    for (let i = 0; i <= n; i++) if (gone[i]) assert.equal(apart(gone[i], will[i]), 0, `${name(f)}, up at ${at}: at ${(i / 20).toFixed(2)} s he gives himself away`);
    const end = will[last + 19]; assert.ok(apart(end, gone[last + 19]) > 0.1, `${name(f)}: in the last second he comes up on his arm`); assert.ok(end.p <= 3, 'and no farther'); if (at === 8) { const most = (g) => Math.max(...gone.slice(50, last).map(g)); assert.ok(most((x) => apart(x, still, ['handL', 'handR'])) > 0.03, `${name(f)}: a hand stirs`); assert.ok(most((x) => x.head.angleTo(still.head)) > 0.1, `${name(f)}: the head turns`); }
  }
});
test('a fight between two phones: of the other one nobody knows when he will be up, and he stirs like anybody else, also when the news of the count comes late', async () => {
  const { view } = await import('../web/src/net.js'), f = SOME[1], from = foe({ at: 5, n: 3 }), line = (t) => { const c = from(t); return Object.fromEntries(Object.entries(c).filter(([k]) => ['who', 't', 'n', 'up', 'back', 'tko', 'spot', 'fill'].includes(k))); };
  assert.match(view.toString(), /'who', 't', 'n', 'up', 'back', 'tko', 'spot'\]\), fill: 0/, 'what the line carries of him'); const a = film(f, 60, { who: 'f', count: line }), b = film(f, 60, { who: 'f', count: foe({ at: 99 }) }); for (let i = 0; i < a.length; i++) if (a[i]) assert.equal(apart(a[i], b[i]), 0, `${i / 20} s`);
  for (const f of SOME) { const c = film(f, 60, { who: 'f', count: (t) => line(t > 5 && t < 6 ? 5 : t) }), most = Math.max(...c.map((x, i) => (i > 50 && c[i - 1] ? apart(x, c[i - 1]) * 20 : 0))); assert.ok(most < LIMBS, `${name(f)}: a second that comes all at once over the line takes him along at ${most.toFixed(1)} m/s`); }
});
test('whoever is not let go on does not move; when the count is lost he sinks back and lies as he fell; and from there he can still get up', () => {
  for (const f of SOME) {
    const tko = film(f, 60, { end: 6, count: player(swing, { tko: true }) }), alone = film(f, 60, { end: 6 }); assert.ok(tko.every((x, i) => !x || (!x.way && apart(x, alone[i]) === 0)), `${name(f)}: a TKO`);
    const lost = film(f, 60, { end: 9, count: (t) => (t < 5 ? player(swing)(t) : null) }), low = film(f, 60, { end: 9, count: player(() => 0) }); assert.ok(apart(lost[99], low[99]) > 0.25 && apart(lost[179], low[179]) < 0.01, `${name(f)}: he lies ${apart(lost[179], low[179]).toFixed(2)} m from where he fell`);
    let up = 0, most = 0, was = null; fall(f, 60, { count: (t) => (t < 5 ? player(swing)(t) : null), up: 9, each: (t, T, ph) => { if (ph === 'rise') up++; if (was && t > 9) most = Math.max(most, (was.distanceTo(T.rig.anchor.head) * 60) / T.rig.scale); was = T.rig.anchor.head.clone(); } }); assert.ok(up > 85 && up < 95 && most < HEAD, `${name(f)}: up in ${up} pictures, his head at ${most.toFixed(2)} m/s`);
  }
});

// ---- the real fight, without pictures: the rules, the bodies and the eye of the game
const { Bout, Eye } = await import('../web/src/bout.js'), { foe: rival } = await import('../web/src/roster.js'), LOOK = { gloves: { main: '#cc2211' } }, nothing = new Proxy({}, { get: () => () => {} }), SIZES = [[390, 844], [844, 390]], BLOWS = [['straight', 'R'], ['hook', 'L'], ['hook', 'R'], ['upper', 'L'], ['body', 'L'], ['body', 'R']];
const man = (id) => Object.assign(body(id), { group: new THREE.Group(), look: LOOK, skinMat: { map: { image: [3, 1, 4] }, userData: { u: { uSweat: { value: 0.7 }, uFlush: { value: 0.2 } } } } });
const ROPES = [[2.15, -0.4, 1, -0.2], [2, 2, 1.15, 1.2], [-0.6, -2.15, 0.4, -1.6], [-2, -2, -2.1, -0.8], [-2.1, 0.4, -1, 0.3], [1.4, 2.15, 0.3, 2], [2.1, 1.1, 1.3, 0.3]]; // near the ropes, or in a corner: where he is, and where the other one is
/** Who: 'p' or 'f' goes down from this blow, in a fight that has just begun. at: when the other one will be up. spot: one of those, or in the middle of the ring. */
function floor(who, id, [type, side], { size: [w, h] = SIZES[0], at = 5, seed = 1, rescue = false, spot = null, poster = null } = {}) {
  let r = seed; const chance = Math.random; Math.random = () => (r = (r * 48271) % 2147483647) / 2147483647; const A = man('p_nino'), arena = { A: { sat: 1, ring: { words: ['A', 'B'] } }, crowd: { cheer() {} }, boards: null, dim: 1, lights() {}, lone() {}, frenzy() {}, clear() {}, enter() {}, update() {} };
  const b = new Bout({ host: { scene: new THREE.Scene(), A, a: new Animator(A, { style: 'p_nino', seed: 1 }), fx: nothing, eye: new Eye(w / h) }, body: man(id), second: man('ada'), stage: { aspect: w / h, tier: 1, fx: { soft: 0 } }, arena, foe: { ...rival(id), look: LOOK }, player: { id: 'p_nino', look: LOOK, name: 'Nino Ferraro', stats: { power: 3, speed: 3, wind: 3, chin: 3 }, perks: [] }, set: {}, seed, on: () => {} });
  Object.assign(b, { bodyFx() {}, glow() {} }); if (poster) { poster(b); b.warm()(); } b.fight(); const m = b.match; m.rescue = rescue; m.ai.wait = 99; if (spot) { const [x, z, X, Z] = spot, y = Math.atan2(X - x, Z - z); m.set(who, x, z, y); m.set(who === 'p' ? 'f' : 'p', X, Z, y + Math.PI); } for (let i = 0; i < 60; i++) b.update(1 / 60); m.knockdown(m[who], { type, side }); m.count.at = who === 'f' ? at : 99; Math.random = chance; return Object.assign(b, { T: who === 'p' ? b.a : b.b, me: m[who] });
}
/** On with it, sixty pictures a second, until each(b, i) says false. taps: his thumbs, one after the other, from this moment of the count on. */
function on(b, sec, each = () => {}, taps = 99) { const m = b.match; for (let i = 0; i < sec * 60; i++) { if (i % 9 === 0 && m.count?.t > taps) m.tap(i % 2 ? 'L' : 'R'); b.update(1 / 60); if (each(b, i) === false) return; } }
/** How far his head is from the middle of the picture: 1 is the rim. */
const rim = (b) => { const c = b.eye.cam; c.updateMatrixWorld(); t1.copy(b.T.rig.anchor.head).project(c); return Math.max(Math.abs(t1.x), Math.abs(t1.y)); };
/** The one who waits stands between the eye and his head. */
const masked = (b) => { const h = b.T.rig.anchor.head, o = (b.T === b.a ? b.b : b.a).rig.anchor.head, e = b.eye.cam.position, x = h.x - e.x, z = h.z - e.z, u = clamp(((o.x - e.x) * x + (o.z - e.z) * z) / (x * x + z * z)); return u > 0 && u < 1 && Math.hypot(e.x + x * u - o.x, e.z + z * u - o.z) < 0.2; };
const LOST = { p: [['metronomo', ['hook', 'R'], 1, 2], ['metronomo', ['body', 'R'], 1, 4], ['cemento', ['straight', 'R'], 13, 0], ['colibri', ['hook', 'R'], 13, 4]], f: [['metronomo', ['hook', 'L'], 5, 0], ['cemento', ['hook', 'L'], 1, 4], ['grattacielo', ['hook', 'R'], 5, 2], ['colibri', ['straight', 'R'], 9, 0], ['cemento', ['hook', 'L'], 13, 4]] }; // near the ropes, blow, seed and place: a camera that flew to him, or came after him too late, lost his head there
test('the real fight: the bar of the player and the last second of the other one are seen on the body, the picture keeps his head, upright and on its side, and at the end he stands where the rules want him', () => {
  for (const who of ['p', 'f']) for (const size of SIZES) for (const [id, blow, seed, place] of BLOWS.map((blow, i) => [['metronomo', 'cemento', 'colibri', 'grattacielo'][i % 4], blow, 1 + (i % 3) * 4]).concat(LOST[who])) {
    const b = floor(who, id, blow, { size, seed, spot: ROPES[place] }), m = b.match, T = b.T, yaw = T.base.yaw, why = `${who === 'p' ? 'the player against ' : ''}${id}, ${blow.join(' ')}, ${place >= 0 ? 'near the ropes, ' : ''}${size.join(' by ')}`; let far = 0, came = 0, up = 0, hid = 0, over = false, spot = null;
    on(b, 14, () => {
      const C = m.count; if (!C) { over = true; return false; } if (C.up) { up++; if (masked(b)) hid++; spot = { x: T.base.x, z: T.base.z }; } else came = Math.max(came, T.fall.way?.p || 0);
      if (C.up || (T.fall.way?.p > 0.05 && b.cine.cut2 && b.cine.t - b.cine.cut2 > 1)) far = Math.max(far, rim(b)); assert.ok(C.up || C.t < 2.6 || T.fall.way, `${why}: ${C.t.toFixed(1)} s after the blow he has not come to`);
    }, 2.6);
    assert.ok(came > 1 && came <= 3, `${why}: the count is seen on him (${came.toFixed(2)})`); assert.ok(far < 0.97, `${why}: his head is ${far.toFixed(2)} from the middle of the picture`); assert.ok(hid < 3, `${why}: the one who waits is in front of him in ${hid} pictures while he gets up`); assert.ok(over && !T.fall && Math.abs(up / 60 - 1.7) < 0.1, `${why}: up after ${(up / 60).toFixed(2)} s`);
    assert.ok(Math.hypot(b.me.x - spot.x, b.me.z - spot.z) < 0.02 && Math.abs(Math.atan2(Math.sin(T.base.yaw - yaw), Math.cos(T.base.yaw - yaw))) < 0.1, `${why}: he stands where he lay, and looks where he looked`);
  }
});
test('the count keeps him in sight, in the middle of the ring and near the ropes: his head stays in the picture from the cut on, and while he comes to neither the one who waits nor the words on a wide screen are in front of it', () => {
  const WORDS = [[0.26, -0.70, -0.42], [0.86, -0.86, -0.73]]; // «get up» and the bar on 844 by 390, measured in the browser: half as wide as this, from here to there
  for (const who of ['p', 'f']) for (const size of SIZES) for (const near of [false, true]) {
    const hid = [], out = []; let n = 0;
    for (const id of near ? ['metronomo', 'cemento', 'colibri', 'grattacielo'] : ['metronomo', 'grattacielo']) for (const [i, blow] of BLOWS.entries()) {
      const b = floor(who, id, blow, { size, at: 7, seed: 3 + i * 4, spot: near ? ROPES[n % ROPES.length] : null }), m = b.match, wide = size[0] > size[1], why = `${id} ${blow.join(' ')}`; let away = 0, all = 0, bad = 0; n++;
      on(b, 7, () => {
        const C = m.count; if (!C || C.up) return false; if (who === 'p') C.fill = C.t > 3.5 ? 0.9 : C.t > 2.2 ? 0.6 : 0; if (!b.cine.cut2) return; if (rim(b) > 0.97) away++; if (who === 'p' ? C.t < 3 : C.t < 6.2) return; // the other one: his last second
        const q = t1.copy(b.T.rig.anchor.head).project(b.eye.cam);
        all++; if (masked(b) || (who === 'p' && wide && WORDS.some(([w, a, c]) => Math.abs(q.x) < w && q.y > a && q.y < c))) bad++;
      });
      if (away > 15) out.push(`${why} (${away} pictures)`); if (bad > all / 2) hid.push(why);
    }
    const why = `${who === 'p' ? 'the player' : 'the other one'}, ${size.join(' by ')}, ${n} falls${near ? ' near the ropes' : ''}`; assert.ok(!out.length, `${why}: his head is out of the picture: ${out.join(', ')}`); assert.ok(hid.length <= 1, `${why}: his head is not seen: ${hid.join(', ')}`);
  }
});
test('a page loaded again in the middle of a count, and a second chance after a count that was lost: he lies there, tries, and gets up in the same way', () => {
  for (const [i, blow] of BLOWS.entries()) {
    const why = blow.join(' '), b = floor('p', 'metronomo', blow, { seed: 1 + i, rescue: true }), m = b.match, C = m.count, T = b.T; let was = null, top = 0; const pace = () => { const p = T.rig.anchor.head; if (was) top = Math.max(top, was.distanceTo(p) * 60 / T.rig.scale); was = p.clone(); };
    on(b, 4, () => { C.fill = 0.5; return C.t < 4; }); const half = T.fall.way.p; b.again(); assert.ok(T.fall && !T.fall.up && b.cine.k === 'down', `${why}: he is on the canvas`); on(b, 1, () => { C.fill = 0.5; pace(); }); assert.ok(half > 0.5 && T.fall.way.p > 0.5 && top < HEAD, `${why}: taken up again he is as far as his bar says (${half.toFixed(2)} before, ${T.fall.way.p.toFixed(2)} now, his head at ${top.toFixed(2)} m/s)`);
    on(b, 14, () => m.phase === 'count'); assert.equal(m.phase, 'lost', why); on(b, 4); assert.ok(!T.fall.up && T.fall.way.p < 0.01, `${why}: nobody counts any more, and he lies still (${T.fall.way.p.toFixed(2)})`);
    b.again(); assert.equal(b.cine.k, 'lost', why); on(b, 0.5); assert.ok(m.standUp(), why); was = null; top = 0; let up = 0, far = 0; on(b, 3, () => { if (m.phase !== 'count') return false; if (T.fall) up++; pace(); far = Math.max(far, rim(b)); }); assert.ok(Math.abs(up / 60 - 1.5) < 0.05 && !T.fall && m.phase === 'fight' && top < HEAD, `${why}: a second chance: up in ${(up / 60).toFixed(2)} s, his head at ${top.toFixed(2)} m/s`); assert.ok(far < 1, `${why}: ${far.toFixed(2)}`);
  }
});
test('under the poster one of them falls and gets up for nobody to see, so that the first count of a visit does not wait for code that has never run; nothing of it stays', async () => {
  const { Getup } = await import('../web/src/getup.js'), { road } = Getup.prototype, pics = []; let ways = 0; Getup.prototype.road = function (...a) { ways++; return road.apply(this, a); };
  try {
    for (const quiet of [true, true, false]) { // the first time some things are made that are made only once, and they take their share of chance
      ways = 0; let before = 0; const pic = [], b = floor('f', 'cemento', BLOWS[1], { poster: (b) => { const { rehearse } = b.a; b.a.rehearse = () => { if (!quiet) rehearse.call(b.a); before = ways; }; } }); assert.equal(before > 0, !quiet); assert.equal(ways, before, 'and nobody gets up in the fight yet');
      on(b, 6, () => { for (const an of [b.a, b.b]) for (const j of JOINTS) pic.push(...an.rig.p[j].toArray()); }); pics.push(pic);
    }
  } finally { Getup.prototype.road = road; }
  assert.ok(pics[1].length > 30000); assert.deepEqual(pics[1], pics[2]);
});
