// The fight camera: the opponent is never hidden and never off screen. Run: node --test tests/camera.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { adjust, aside, beside, between, cutBack, FREE, frame, hand, IN, RANGE, ride, sceneOver, seat, steer, upright, VIEWS, within } from '../web/src/camera.js';

const SCREENS = { 'iPhone in piedi': 393 / 852, 'iPhone SE in piedi': 375 / 667, 'iPad in piedi': 834 / 1194, 'iPad di lato': 1194 / 834, monitor: 16 / 9, 'iPhone di lato': 852 / 393, ultrawide: 21 / 9 };
/** Where a point falls on the screen: u, v from -1 to 1. */
function see(f, aspect, p) {
  const F = [f.lx - f.x, f.ly - f.y, f.lz - f.z], n = Math.hypot(...F), d = F.map((q) => q / n), R = [-d[2], 0, d[0]], rl = Math.hypot(...R), r = R.map((q) => q / rl);
  const U = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]], q = [p[0] - f.x, p[1] - f.y, p[2] - f.z], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], T = Math.tan((f.fov * Math.PI) / 360), z = dot(q, d);
  return { u: dot(q, r) / z / T / aspect, v: dot(q, U) / z / T, z };
}
/** Shortest distance between the line of sight a-b and a point. */
function miss(a, b, p) { const d = b.map((q, i) => q - a[i]), L = d.reduce((s, q) => s + q * q, 0), t = Math.min(1, Math.max(0, d.reduce((s, q, i) => s + q * (p[i] - a[i]), 0) / L)); return Math.hypot(...p.map((q, i) => a[i] + d[i] * t - q)); }
const all = function* () {
  for (const [name, aspect] of Object.entries(SCREENS)) for (let view = 0; view < VIEWS.length; view++) for (const side of [1, -1]) for (const turn of [-60, -30, -12, 0, 8, 16, 24, 40, 60]) for (const zoom of [-1, 0, 1]) for (const rise of [-1, 0, 1]) for (const scale of [0.94, 1.06]) yield { name, aspect, view, hand: side, turn, zoom, rise, scale, gap: 1.28 * scale };
};

test('the opponent is always on screen, whatever the screen and the settings', () => {
  for (const o of all()) {
    const f = frame(o), q = see(f, o.aspect, [0, 1.60 * o.scale, -o.gap / 2]), why = JSON.stringify(o);
    assert.ok(q.z > 0 && Math.abs(q.u) < 0.72 && q.v < 0.80 && q.v > 0.05, `${why} u ${q.u.toFixed(2)} v ${q.v.toFixed(2)}`);
    const g = see(f, o.aspect, [0, 1.15 * o.scale, -o.gap / 2]); assert.ok(g.v > -0.85, `chest off screen ${why} ${g.v}`);
  }
});
test('the player never stands between the camera and the opponent’s face', () => {
  for (const o of all()) {
    const f = frame(o), S = o.scale, eye = [f.x, f.y, f.z], head = [0, 1.66 * S, o.gap / 2];
    for (const y of [1.60, 1.50]) assert.ok(miss(eye, [0, y * S, -o.gap / 2], head) > 0.145 * S, `hidden at ${y}: ${JSON.stringify(o)} ${miss(eye, [0, y * S, -o.gap / 2], head).toFixed(3)}`);
  }
});
test('the default view shows the player’s back and shoulders, and is a third-person view from behind', () => {
  for (const [name, aspect] of Object.entries(SCREENS)) for (const south of [false, true]) {
    const s = hand(0, south), f = frame({ aspect, view: 0, hand: s }), at = (x, y) => see(f, aspect, [x, y, 0.64]);
    assert.ok(Math.abs(f.az) < 33, name); assert.equal(Math.sign(f.az), south ? 1 : -1);
    const top = at(0, 1.80), neck = at(0, 1.45), near = at(-0.22 * s, 1.40), far = at(0.22 * s, 1.40), waist = at(0, 1.02);
    for (const [k, q] of Object.entries({ top, neck, near })) assert.ok(Math.abs(q.u) < 0.98 && q.v < 0.95 && q.v > -0.95, `${name} ${k} ${q.u.toFixed(2)} ${q.v.toFixed(2)}`);
    assert.ok(Math.abs(far.u) < 1.25, `${name} other shoulder ${far.u.toFixed(2)}`); assert.ok(waist.v > -1, `${name} waist ${waist.v.toFixed(2)}`);
  }
});
test('small gestures move the camera a little: no jumps anywhere on the arc', () => {
  for (const aspect of Object.values(SCREENS)) for (let view = 0; view < VIEWS.length; view++) for (const zoom of [-1, 0, 1]) {
    let was = null;
    for (let turn = -60; turn <= 60; turn += 0.5) { const f = frame({ aspect, view, turn, zoom, rise: 0 }), k = ['x', 'y', 'z', 'lx', 'ly', 'lz']; if (was) assert.ok(Math.hypot(...k.map((q) => f[q] - was[q])) < 0.11, `jump at ${turn} view ${view} zoom ${zoom} aspect ${aspect.toFixed(2)}: ${Math.hypot(...k.map((q) => f[q] - was[q])).toFixed(3)}`); was = f; }
  }
});
test('outside the ropes the camera stays above them; the two shoulders are mirror images', () => {
  const o = { aspect: 0.46, view: 3, zoom: -1, rise: -1 }, f = frame({ ...o, out: (x, z) => Math.hypot(x, z) }); assert.ok(f.y >= 1.79, String(f.y));
  const a = frame({ aspect: 0.46, view: 0, hand: 1 }), b = frame({ aspect: 0.46, view: 0, hand: -1 }); for (const [k, s] of [['x', -1], ['y', 1], ['z', 1], ['lx', -1], ['ly', 1], ['fov', 1]]) assert.ok(Math.abs(a[k] - s * b[k]) < 1e-9, k);
});
test('commands stay inside their limits; another view starts from its own framing', () => {
  const s = { ...FREE }; for (let i = 0; i < 50; i++) adjust(s, { turn: 9, zoom: 0.2, rise: -0.3 });
  assert.deepEqual([s.camTurn, s.camZoom, s.camRise], [RANGE.camTurn[1], 1, -1]);
  adjust(s, { next: true }); assert.deepEqual([s.cam, s.camTurn, s.camZoom, s.camRise], [1, 0, 0, 0]);
  for (let i = 1; i < VIEWS.length; i++) adjust(s, { next: true }); assert.equal(s.cam, 0);
  s.camSide = 2; adjust(s, { reset: true }); assert.deepEqual(s, FREE);
});

const RAD = Math.PI / 180, bearing = (p, q) => Math.atan2(q.x - p.x, q.z - p.z), apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
test('quick feet do not leave the picture: the aim finds both boxers again, the opponent first', () => {
  for (const aspect of [393 / 852, 852 / 393]) for (const [foe, me] of [[{ x: 1.4, z: -1.2 }, { x: 0.9, z: 0.4 }], [{ x: -1.3, z: -1 }, { x: 0.1, z: 0.6 }], [{ x: 0.2, z: -0.6 }, { x: -1.1, z: 0.5 }], [{ x: 1.6, z: -0.5 }, { x: -1.6, z: 0.3 }]]) {
    const p = { x: 0, y: 1.8, z: 3.2 }, l = { x: 0, y: 1.4, z: 0 }; let more = 0; for (let i = 0; i < 45; i++) more = within(p, l, 48, aspect, foe, me, 1 / 60);
    const H = Math.atan(Math.tan((48 * RAD) / 2) * aspect), wide = Math.atan(Math.tan(((48 + more) * RAD) / 2) * aspect), a = bearing(p, l); assert.ok(more >= 0 && more <= 14);
    assert.ok(apart(bearing(p, foe), a) < H * 0.72, `the opponent is in the picture, aspect ${aspect.toFixed(2)}`); if (more < 14) assert.ok(apart(bearing(p, me), a) < wide * 1.02, 'so is the player, with the lens as wide as asked');
  }
  const p = { x: 0, y: 1.8, z: 3.2 }, l = { x: 0, y: 1.4, z: 0 }; assert.equal(within(p, l, 48, 1.2, { x: 0.1, z: -0.6 }, { x: -0.1, z: 0.6 }, 1 / 60), 0); assert.deepEqual(l, { x: 0, y: 1.4, z: 0 }, 'nothing moves when nobody is missing');
});
test('knockdown camera: whoever stands keeps his head, whoever is down is not hidden', () => {
  for (const far of [1.6, 2.4, 3.4]) for (const eye of [0.4, 0.9, 1.5]) {
    const p = { x: 0, y: eye, z: 0 }, l = { x: 0, y: 0.5, z: -3 }, head = { x: 0.3, y: 1.86, z: -far }, more = upright(p, l, 40, [head]), D = Math.abs(head.z), v = Math.tan(Math.atan2(head.y + 0.15 - p.y, D) - Math.atan2(l.y - p.y, 3)) / Math.tan(((40 + more) * RAD) / 2);
    assert.ok(more >= 0 && more <= 24); if (more < 24) assert.ok(v < 0.76, `eye at ${eye}, boxer at ${far}: the head is at ${v.toFixed(2)}`);
  }
  const l = { x: 0, y: 1.2, z: -3 }; assert.equal(upright({ x: 0, y: 1.4, z: 0 }, l, 50, [{ x: 0, y: 1.6, z: -4 }]), 0); assert.equal(l.y, 1.2);
  for (const [u, b] of [[{ x: 0, z: -1.6 }, { x: 0.05, z: -2.8 }], [{ x: 0.2, z: -1.4 }, { x: 0, z: -2.6 }], [{ x: 0, z: -2.8 }, { x: 0, z: -1.6 }], [{ x: 1.4, z: -1.6 }, { x: -0.6, z: -2.4 }]]) {
    // Going round the middle of the two by that angle opens the view.
    const p = { x: 0, z: 0 }, turn = aside(p, u, b), clear = (e) => { const d = Math.hypot(b.x - e.x, b.z - e.z), n = Math.hypot(u.x - e.x, u.z - e.z); return n > d || apart(bearing(e, u), bearing(e, b)) > (0.34 / n) * 0.9; }; assert.ok(Math.abs(turn) < 0.6);
    if (turn === 0) assert.ok(clear(p)); else assert.ok(!clear(p) || Math.abs(turn) < 0.2);
  }
});
test('the stick says where to go on the screen: from behind up is forwards, from the side the feet follow the picture', () => {
  for (const az of [-30, -12, 0, 20, 33]) { const s = steer(0.3, 0.8, az); assert.ok(Math.abs(s.r - 0.3) < 1e-9 && Math.abs(s.f - 0.8) < 1e-9, `${az}`); }
  for (const az of [-80, -50, 45, 90]) { const s = steer(0.3, 0.8, az); assert.ok(Math.abs(Math.hypot(s.r, s.f) - Math.hypot(0.3, 0.8)) < 1e-9, 'never faster'); assert.ok(Math.abs(s.r - 0.3) > 0.1); }
  const side = steer(0, 1, 90), other = steer(0, 1, -90); assert.ok(Math.abs(side.r + other.r) < 1e-9 && Math.abs(side.r) > 0.9, 'the two sides are mirror images');
});

test('the scene of the signature punch ends a moment after the blow, and the camera goes home with a cut', () => {
  // On a phone the camera stayed behind the opponent for a second after the blow, then flew home through him (0.2 m from his spine).
  const play = (hit, end, dt = 1 / 60) => { const C = { t: 0 }, act = { k: 'special', t: 0, done: false }; for (let t = 0; t < 6; t += dt) { act.t += dt * 0.6; act.done = act.t >= hit; C.t += dt; if (sceneOver(C, act.t < end ? act : null, dt)) return { over: C.t, blow: hit / 0.6 }; } return { over: 9, blow: hit / 0.6 }; };
  for (const dt of [1 / 30, 1 / 60, 1 / 120]) { const r = play(1.05, 1.6, dt); assert.ok(r.over - r.blow > 0.3 && r.over - r.blow < 0.45, `at ${Math.round(1 / dt)}/s the scene lasted ${(r.over - r.blow).toFixed(2)} s after the blow`); }
  const cut = play(0.5, 0.6); assert.ok(cut.over >= 1.2 && cut.over < 1.3, `a punch cut short still gets its scene: ${cut.over.toFixed(2)} s`);
  assert.equal(sceneOver({ t: 0.4 }, null, 1 / 60), false); assert.equal(sceneOver({ t: 1.3 }, null, 1 / 60), true);
  assert.equal(cutBack(true, null), true); assert.equal(cutBack(true, { k: 'down' }), false); assert.equal(cutBack(false, null), false); // one scene after another: no cut home in between
});
test('a finishing move is never seen from inside somebody’s arm: anywhere in the ring, from the cut to the end of the shot', () => {
  const far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), PI = Math.PI; let usual = 0, n = 0;
  for (const w of [0, 0.3, 1]) for (let shot = 0; shot < 5; shot++) for (const sd of [1, -1]) for (let x = -2.4; x < 2.5; x += 0.4) for (let z = -2.4; z < 2.5; z += 0.4) for (let k = 0; k < 8; k++) {
    const way = (k * PI) / 4, foe = { x, z }, me = { x: x + Math.sin(way) * 1.15, z: z + Math.cos(way) * 1.15 }; if (Math.max(Math.abs(me.x), Math.abs(me.z)) > 2.45) continue;
    const c = { x: (x + me.x) / 2, z: (z + me.z) / 2 }, at = seat(shot, c, way, sd, w, [me, foe]), why = JSON.stringify({ w, shot, sd, x, z, k }); n++; usual += !at.off;
    for (let t = 0; t < 2.6; t += 0.13) { const q = ride(shot, at, c, w, t), d = Math.min(far(q, me), far(q, foe)); assert.ok(d > 1.05, `${why} ${d.toFixed(2)} m at ${t.toFixed(1)} s`); assert.ok(Math.max(Math.abs(q.x), Math.abs(q.z)) <= IN + 1e-9, why); }
    if (Math.hypot(c.x, c.z) < 0.3) assert.ok(!at.off, `in the middle of the ring it stands where it is asked to: ${why}`);
  }
  assert.ok(usual / n > 0.4, `${usual} of ${n} from the usual place`);
});

test('a page over the ring: the faces stay between two heights of the picture and on the left of what is written, on any screen', () => {
  // VITTORIA stood on the mouth of whoever had won, and in the corner the cards on the boxer: the camera did not know what was written in front of it.
  const up = (p, l, fov, h) => { const dx = l.x - p.x, dz = l.z - p.z, D = Math.hypot(dx, dz), a = Math.atan2(h.y - p.y, ((h.x - p.x) * dx + (h.z - p.z) * dz) / D) - Math.atan2(l.y - p.y, D); return 0.5 - Math.tan(a) / Math.tan((fov * RAD) / 2) / 2; }, face = { x: 0.05, y: 1.82, z: 0 }, low = { x: 0.5, y: 1.35, z: 0.4 }; let whole = 0, n = 0;
  for (const [from, to] of [[0.03, 0.2], [0.09, 0.24], [0.1, 0.5], [0.03, 1]]) for (const far of [1.9, 2.6, 3.4]) for (const eye of [0.6, 1.05, 1.7]) for (const H of [[face], [face, low]]) {
    const p = { x: 0.2, y: eye, z: far }, l = { x: 0, y: 1.3, z: 0 }, more = between(p, l, 40, H.length > 1 ? H : face, from, to), fov = 40 + more, why = `${from}-${to}, ${far} m, eye at ${eye}, ${H.length}`; n++; assert.ok(more >= 0 && fov <= 82.001, why); if (fov < 81.9) whole++;
    for (const h of H) { const hair = up(p, l, fov, { ...h, y: h.y + 0.16 }), chin = up(p, l, fov, { ...h, y: h.y - 0.17 }); assert.ok(chin < to + 0.006, `${why}: the chin at ${chin.toFixed(3)}`); if (fov < 81.9) assert.ok(hair > from - 0.006, `${why}: the hair at ${hair.toFixed(3)}`); }
  }
  assert.ok(whole > n / 2, `${whole} of ${n} with a lens as wide as it takes`); { const l = { x: 0, y: 1.6, z: 0 }; assert.equal(between({ x: 0, y: 1.6, z: 3 }, l, 50, { x: 0, y: 1.6, z: 0 }, 0.03, 1), 0); assert.deepEqual(l, { x: 0, y: 1.6, z: 0 }, 'nothing moves when nothing is in the way'); }
  for (const aspect of [844 / 390, 667 / 375, 740 / 360]) for (const edge of [0.34, 0.46, 0.7]) for (const x of [-0.6, 0.1, 0.9]) {
    const p = { x: 0.4, y: 1.3, z: 2.6 }, l = { x: 0.2, y: 1.1, z: 0 }, h = { x, y: 1.4, z: 0.1 }, was = { ...l }; beside(p, l, 36, aspect, h, edge); const d = [l.x - p.x, l.z - p.z], D = Math.hypot(...d), q = [h.x - p.x, h.z - p.z], z = (q[0] * d[0] + q[1] * d[1]) / D, u = (q[1] * d[0] - q[0] * d[1]) / D, right = 0.5 + ((u + 0.155) / z) / Math.tan((36 * RAD) / 2) / aspect / 2;
    assert.ok(right < edge + 0.012, `${aspect.toFixed(2)}, the page from ${edge}: the head ends at ${right.toFixed(3)}`); assert.ok(Math.abs(D - Math.hypot(was.x - p.x, was.z - p.z)) < 1e-9 && l.y === was.y, 'it turns, and nothing else');
  }
  const l = { x: 0, y: 1, z: 0 }; beside({ x: 0, y: 1, z: 3 }, l, 40, 2, { x: 0, y: 1, z: 0 }, 1); assert.deepEqual(l, { x: 0, y: 1, z: 0 }, 'with the whole width free it stays');
});
