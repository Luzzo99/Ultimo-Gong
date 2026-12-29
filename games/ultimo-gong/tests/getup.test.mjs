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
/** How deep a glove is in the trunk, the thighs and the shins, metres: each of them a tube, the glove a ball. */
const TUBES = [['pelvis', 'chest', 0.125, 0.115], ['chest', 'neck', 0.13, 0.07], ['thighL', 'shinL', 0.085, 0.055], ['thighR', 'shinR', 0.085, 0.055], ['shinL', 'footL', 0.055, 0.045], ['shinR', 'footR', 0.055, 0.045]];
function through(r, s) { const k = r.scale, c = t2.copy(r.p['hand' + s]).lerp(r.anchor['fist' + s], 0.62); let most = -9; for (const [a, b, ra, rb] of TUBES) { const A = r.p[a], B = r.p[b], d = t1.subVectors(B, A), u = clamp(((c.x - A.x) * d.x + (c.y - A.y) * d.y + (c.z - A.z) * d.z) / d.lengthSq()); most = Math.max(most, (ra + (rb - ra) * u + 0.065) * k - Math.hypot(c.x - A.x - d.x * u, c.y - A.y - d.y * u, c.z - A.z - d.z * u)); } return most; }

// ---- the falls
const BODIES = ['p_nino', 'cemento', 'colibri', 'grattacielo'], PLACES = [[0, 0, 0.4], [2.1, 0.5, 1.4], [-2.0, -2.0, -2.2]], JOINTS = ['pelvis', 'chest', 'neck', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'];
const BONES = ['pelvis', 'chest', 'head', ...['arm', 'fore', 'hand', 'thigh', 'shin', 'foot'].flatMap((n) => [n + 'L', n + 'R'])];
const FALLS = []; { let i = 0; for (const type of ['straight', 'hook', 'upper', 'body']) for (const side of 'LR') for (const power of [0.7, 1, 1.35]) for (const id of BODIES) { i++; FALLS.push({ id, type, side, power, south: (i + (i >> 2)) % 2 === 0, at: PLACES[(i + (i >> 2) + (i >> 3)) % 3] }); } } // 96
const name = (f) => `${f.id}${f.south ? ' (southpaw)' : ''}, ${f.type} ${f.side} at ${f.power}, from ${f.at.slice(0, 2)}`;
/** One fall. count(t): what the rules say t seconds after the blow, or null; up: when he gets up (a time, or a question about t and the count); each(t, animator, 'fall' | 'rise' | 'up'): every picture. */
function fall(f, fps, { count = () => null, up = 3, tail = 0.3, who = 'p', each = () => {}, end = 14 } = {}) {
  const T = new Animator(body(f.id), { seed: 1, south: f.south }), me = { who, st: 9, stMax: 9, lead: f.south ? 'R' : 'L', act: null }, other = new Animator(body('gru'), { seed: 2 }), [x, z, yaw] = f.at, dt = 1 / fps; T.place(x, z, yaw); other.place(x + Math.sin(yaw) * 1.16, z + Math.cos(yaw) * 1.16, yaw + Math.PI); other.update(1 / 60, { ...me, who: 'f' }, T);
  for (let i = 0; i < 40; i++) T.update(1 / 60, me, other); T.drop({ type: f.type, side: f.side }, f.power); let t = 0, over = 0, rose = false;
  while (t < end && over < tail) { t += dt; const c = count(t); if (!rose && (typeof up === 'function' ? up(t, c) : t >= up)) { rose = true; T.rise(1.5); } T.update(dt, me, other, { count: rose ? null : c }); each(t, T, !rose ? 'fall' : T.fall ? 'rise' : 'up'); if (rose && !T.fall) over += dt; }
  return T;
}
/** The way he lies: which way his chest looks. */
const lies = (r) => { const y = t1.set(0, 0, 1).applyQuaternion(r.q.chest).y; return y > 0.5 ? 'back' : y < -0.5 ? 'face' : 'side'; };

// ---- what is proved
// The ceilings, for a body of 1.80 m. LEAN: how far from what carries him the weight may be while the seat is off the canvas: what it was from the knee to the stance, which was good. HEAD: a man lifts his head at one to two metres a second (from the knee to the
// stance it was 1.92); the rules give him a second and a half for everything, and whoever has his feet the other way has the farthest to go. LIMBS: a foot goes at four in a common step; whoever has far to go in that second and a half may hurry with hands and
// feet, not with the head, and less after the bar, that has already brought him half the way. INTO: a glove is padding, it gives three centimetres; more, up to PRESS, only for the quarter of a second in which it comes out from under him. JUMP: how much a speed may change from one picture to the next. TURN: how far a bone may turn from one
// picture to the next, degrees, as in touches.test.mjs.
const LEAN = 0.15, TOUCH = 0.02, DEEP = 0.02, INTO = 0.03, PRESS = 0.09, HEAD = 2.4, HURRY = 'from where he lies', LIMBS = { [HURRY]: 5.5, 'after the bar': 5 }, JUMP = { 60: 1.5, 20: 2.6 }, TURN = { 60: 24.5, 20: 72 };
/** The player fills the bar in two and a half seconds, tap after tap, and gets up when it is full. */
const taps = (from = 2, gain = 0.075, every = 0.16) => { const at = {}; return (t) => { const n = Math.floor((t - from) / every) + 1; let f = 0; if (t >= from) f = Math.min(1, n * gain - (t - from) * 0.08); return Object.assign(at, { who: 'p', t, fill: f, delay: 1.7, at: 99, tko: false, up: false }); }; };
const ROADS = { [HURRY]: () => ({ up: 3 }), 'after the bar': () => ({ count: taps(), up: (t, c) => c.fill >= 1 }) };
/** All the falls down both roads, looked at once: what went wrong, fall by fall. */
const seen = {}; function look(fps) {
  if (seen[fps]) return seen[fps]; const out = (seen[fps] = []), w = V();
  for (const f of FALLS) for (const road in ROADS) {
    const m = { f, road, how: '', float: 0, lean: 0, deep: 0, into: 0, press: 0, head: 0, hand: 0, any: 0, jump: 0, turn: 0, n: 0 }, was = {}, lay = {}, last = {}, inside = Array(Math.round(fps / 4) + 1).fill(0); let phase = 'fall', laid = 0, since = 0; out.push(m);
    fall(f, fps, { ...ROADS[road](), each: (t, T, ph) => {
      const r = T.rig, k = r.scale, P = parts(r); if (t < 2 || (ph === 'fall' && (road === HURRY || !T.fall.way))) { m.how = lies(r); laid = Math.max(through(r, 'L'), through(r, 'R')); for (const p of P) lay[p.n + p.what] = Math.min(0, p.gap); for (const j of JOINTS) was[j] = r.p[j].clone(); was.top = r.anchor.head.clone(); was.fistL = r.anchor.fistL.clone(); was.fistR = r.anchor.fistR.clone(); phase = ph; return; }
      m.n++; since += ph === 'rise' ? 1 / fps : 0; const fade = ph === 'up' ? 0 : 1 - clamp(since / 0.4), low = Math.min(...P.map((p) => p.gap)); m.float = Math.max(m.float, low / k);
      if (r.p.pelvis.y > 0.25 * k) { weight(r, w); m.lean = Math.max(m.lean, outside(w.x, w.z, P.filter((p) => p.gap < 0.03 * k)) / k); }
      for (const p of P) if (p.what !== 'back' && p.what !== 'head') m.deep = Math.max(m.deep, (lay[p.n + p.what] * fade - p.gap) / k);
      inside[m.n % inside.length] = (Math.max(through(r, 'L'), through(r, 'R')) - Math.max(0, laid * fade)) / k; m.press = Math.max(m.press, inside[m.n % inside.length]); m.into = Math.max(m.into, Math.min(...inside));
      const turn = ph !== phase; phase = ph; for (const j of [...JOINTS, 'top', 'fistL', 'fistR']) { const p = j === 'top' ? r.anchor.head : j.startsWith('fist') ? r.anchor[j] : r.p[j], v = (p.distanceTo(was[j]) * fps) / k; if (j === 'top') m.head = Math.max(m.head, v); else if (j.startsWith('fist')) m.hand = Math.max(m.hand, v); else m.any = Math.max(m.any, v); if (turn) m.jump = Math.max(m.jump, Math.abs(v - (last[j] || 0))); last[j] = v; was[j].copy(p); }
      for (const j of BONES) { if (last['q' + j]) m.turn = Math.max(m.turn, last['q' + j].angleTo(r.q[j]) * 57.3); last['q' + j] = r.q[j].clone(); }
    } });
  } return out;
}
/** Nobody is over the limit: who is, and by how much, is said by name. */
function within(what, limit, fps, unit = 'm') { const bad = look(fps).filter((m) => m[what] > (limit[m.road] ?? limit)).sort((a, b) => b[what] - a[what]), of = (h) => `${bad.filter((m) => m.how === h).length} on the ${h}`; assert.equal(bad.length, 0, `${bad.length} of ${look(fps).length} (${of('back')}, ${of('side')}, ${of('face')}) at ${fps} pictures a second, ${bad.slice(0, 4).map((m) => `${name(m.f)}, on the ${m.how}, ${m.road}: ${m[what].toFixed(2)} ${unit}`).join('; ')}`); }

for (const fps of [60, 20]) {
  test(`at ${fps} pictures a second he is carried by something at every moment: some part of him is on the canvas, and with the seat off it the weight is over what carries him`, () => { assert.ok(look(fps).length >= 120 && new Set(look(fps).map((m) => m.how)).size > 1); within('float', TOUCH, fps); within('lean', LEAN, fps); });
  test(`at ${fps} pictures a second nothing goes through: no knee, foot, elbow or glove under the canvas, no glove in the trunk or in a leg`, () => { within('deep', DEEP, fps); within('into', INTO, fps); within('press', PRESS, fps); });
  test(`at ${fps} pictures a second he moves as fast as a man: head, gloves, everything, no bone flicks round, and nothing jumps when the count ends or when he is up`, () => { within('head', HEAD, fps, 'm/s'); within('hand', LIMBS, fps, 'm/s'); within('any', LIMBS, fps, 'm/s'); within('jump', JUMP[fps], fps, 'm/s'); within('turn', TURN[fps], fps, 'degrees'); });
}
