// The living camera on two boxers who really fight: the opponent's face is never lost behind the player's back,
// gloves and head, and the picture stays steady. Run: node --test tests/view.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { shadow } from './shadow.mjs';
const { isDodge } = await import('../web/src/moves.js');
const { Follow, hand } = await import('../web/src/camera.js');
const { FOES } = await import('../web/src/roster.js');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** The camera as the fight drives it: framing, then the smoothing of the eye. */
class Lens {
  constructor(aspect, view, south) { Object.assign(this, { aspect, view, sd: hand(0, south), D: new Follow(), t: 0, p: null, v: null }); }
  step(dt, a, m, c, b) {
    this.t += dt; const act = m.p.act, sc = (a.rig.scale + b.rig.scale) / 2, A = a.rig.anchor, o = m.lean(m.p), slip = clamp(o[0] / 0.26, -1, 1);
    this.D.step(this.p ? dt : 0, { aspect: this.aspect, view: this.view, hand: this.sd, gap: c.gap, scale: sc, c, foe: b.rig.anchor.head, head: A.head, gloves: ['L', 'R'].filter((k) => !(act && !isDodge(act) && act.side === k)).map((k) => A['fist' + k]), near: m.f.stun > 0 ? 0.11 : clamp((m.p.streak - 1) / 5) * 0.07, slip, live: 1, time: this.t });
    const T = this.D.p; if (!this.p) this.p = { ...T }; const w = 1 - Math.exp(-6.5 * dt); for (const i of 'xyz') this.p[i] += (T[i] - this.p[i]) * w;
    return this.p;
  }
}
/** Does the line of sight o + d t, t < L, pass within r of the bone a-b? */
function hits(o, d, L, a, b, r) {
  const u = [b.x - a.x, b.y - a.y, b.z - a.z], w = [o[0] - a.x, o[1] - a.y, o[2] - a.z], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], B = dot(d, u), C = dot(u, u), D = dot(d, w), E = dot(u, w), n = C - B * B;
  let s = C < 1e-9 ? 0 : clamp(n > 1e-9 ? (E - B * D) / n : 0); const t = clamp(B * s - D, 0, L); if (C > 1e-9) s = clamp((B * t + E) / C);
  return Math.hypot(w[0] + d[0] * t - u[0] * s, w[1] + d[1] * t - u[1] * s, w[2] + d[2] * t - u[2] * s) < r;
}
/** Share of the opponent's face the player leaves in sight: 0 to 1. */
function seen(e, a, b) {
  const h = b.rig.anchor.head, P = a.rig.p, A = a.rig.anchor, S = a.rig.scale, f = [h.x - e.x, h.y - e.y, h.z - e.z], L = Math.hypot(...f), d = f.map((q) => q / L), l = Math.hypot(d[0], d[2]), r = [-d[2] / l, 0, d[0] / l], u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
  const body = [[A.head, A.head, 0.118 * S], [A.fistL, P.handL, 0.088], [A.fistR, P.handR, 0.088], [P.foreL, P.handL, 0.05 * S], [P.foreR, P.handR, 0.05 * S], [P.armL, P.foreL, 0.062 * S], [P.armR, P.foreR, 0.062 * S], [P.neck, P.head, 0.07 * S], [P.chest, P.neck, 0.12 * S], [P.armL, P.armL, 0.085 * S], [P.armR, P.armR, 0.085 * S]];
  let ok = 0, n = 0;
  for (const [rad, k] of [[0, 1], [0.05, 6], [0.095, 8]]) for (let j = 0; j < k; j++) { const x = Math.cos((j / k) * Math.PI * 2) * rad, y = Math.sin((j / k) * Math.PI * 2) * rad * 1.2 - 0.02, q = [0, 1, 2].map((i) => f[i] + r[i] * x + u[i] * y), l2 = Math.hypot(...q), D = q.map((v) => v / l2); n++; if (!body.some(([p1, p2, rr]) => hits([e.x, e.y, e.z], D, l2 - 0.12, p1, p2, rr))) ok++; }
  return ok / n;
}

for (const south of [false, true]) test(`the opponent’s face stays in sight while he fights${south ? ', southpaw player' : ''}`, () => {
  for (const F of FOES) for (const [aspect, view] of [[393 / 852, 0], [393 / 852, 1], [852 / 393, 0]]) {
    const cam = new Lens(aspect, view, south); let n = 0, sum = 0, lost = 0;
    shadow({ foe: F.id, south, seconds: 7, each: (i, a, b, m, c) => { const e = cam.step(1 / 60, a, m, c, b); if (i < 30) return; const s = seen(e, a, b); n++; sum += s; if (s < 0.5) lost++; } });
    assert.ok(n > 60, 'they fight'); assert.ok(sum / n > 0.88, `${F.id} view ${view} aspect ${aspect.toFixed(2)}: only ${(sum / n * 100).toFixed(0)}% of the face`); assert.ok(lost / n < 0.10, `${F.id} view ${view}: lost for ${(lost / n * 100).toFixed(0)}% of the time`);
  }
});

test('the picture is steady: no jumps, no trembling, whatever happens in the ring', () => {
  for (const foe of ['tamburo', 'fulmine', 'gru']) for (const [aspect, view] of [[393 / 852, 0], [852 / 393, 0]]) {
    const cam = new Lens(aspect, view, false); let was = null, v = null, top = 0, turns = 0, n = 0, aim = null, spin = 0, l = null, ref = null;
    shadow({ foe, seconds: 12, play: (m, t, i) => { if (i % 45 === 0) m.punch(['straight', 'hook', 'body'][(i / 45) % 3], i % 2 ? 'L' : 'R'); if (i % 170 === 0) m.evade(i % 340 ? 1 : -1); if (i % 200 === 130) m.pivot(i % 400 === 130 ? 1 : -1); }, each: (i, a, b, m, c) => {
      const e = cam.step(1 / 60, a, m, c, b), s = Math.sin(c.yaw), k = Math.cos(c.yaw), R = [c.x + s * 2.65 - k * 1.05, c.z + k * 2.65 + s * 1.05], w0 = 1 - Math.exp(-6.5 / 60);
      // Against a camera that only goes round with the pair: circling does not count.
      ref = ref ? ref.map((x, j) => x + (R[j] - x) * w0) : R; const X = e.x - ref[0], Z = e.z - ref[1], q = [X * k - Z * s, e.y, X * s + Z * k];
      if (was) { const w = q.map((x, j) => (x - was[j]) * 60); top = Math.max(top, Math.hypot(...w)); if (v && Math.sign(w[0]) !== Math.sign(v[0]) && Math.abs(w[0] - v[0]) > 0.02) turns++; v = w; } was = q; n++;
      // What the eye sees: how fast the whole picture swings round.
      if (!l) l = { ...cam.D.l }; const r = 1 - Math.exp(-6.5 * 1.25 / 60); for (const j of 'xyz') l[j] += (cam.D.l[j] - l[j]) * r;
      const y = Math.atan2(l.x - e.x, l.z - e.z); if (aim !== null) spin = Math.max(spin, Math.abs(Math.atan2(Math.sin(y - aim), Math.cos(y - aim))) * 60 * 57.3); aim = y;
    } });
    process.env.SHOW && console.log(foe, aspect.toFixed(2), 'top speed', top.toFixed(2), 'reversals', turns, 'in', (n / 60).toFixed(0), 's, swings at', spin.toFixed(0), 'degrees a second');
    assert.ok(top < 1.1, `${foe} ${aspect.toFixed(2)}: ${top.toFixed(2)} m/s`); assert.ok(turns < n / 60 * 1.5, `${foe} ${aspect.toFixed(2)}: changes its mind ${turns} times in ${(n / 60).toFixed(0)} s`); assert.ok(spin < 110, `${foe}: swings at ${spin.toFixed(0)} degrees a second`);
  }
});

// Comandi 4: the quick step back, the uppercuts, the punch gathered under the guard and the walk of an analog stick are in the picture too.
test('the new ways of moving keep the picture steady and the opponent in sight: step back, uppercuts, gathered punches, analog walk', () => {
  for (const [aspect, view] of [[393 / 852, 0], [393 / 852, 1], [852 / 393, 0]]) { const free = { n: 0, sum: 0, lost: 0 }; for (const foe of ['tamburo', 'fulmine', 'gru']) {
    const cam = new Lens(aspect, view, false); let was = null, v = null, top = 0, turns = 0, n = 0, aim = null, spin = 0, l = null, ref = null, sum = 0, lost = 0, backs = 0, far = 0;
    shadow({ foe, seconds: 14, play: (m, t, i) => {
      if (i % 50 === 0) m.punch(['upper', 'straight', 'upper', 'hook'][(i / 50) % 4], i % 100 ? 'L' : 'R');
      if (i % 190 === 95) { m.back(); backs++; } if (i % 190 === 125) m.punch('straight', 'R'); // away, and back in with the straight
      if (i % 260 === 150) m.guard(true); if (i % 260 === 205) { m.guard(false); m.punch('hook', 'R'); } // the punch that gathers under the guard
      const a = (i / 60) * 1.7; m.move(Math.sin(a) * 0.6 * (i % 600 < 300 ? 1 : 0.25), Math.cos(a * 0.6) * 0.5); // a thumb that wanders, now far now near the middle
    }, each: (i, a, b, m, c) => {
      const e = cam.step(1 / 60, a, m, c, b), s = Math.sin(c.yaw), k = Math.cos(c.yaw), R = [c.x + s * 2.65 - k * 1.05, c.z + k * 2.65 + s * 1.05], w0 = 1 - Math.exp(-6.5 / 60);
      ref = ref ? ref.map((x, j) => x + (R[j] - x) * w0) : R; const X = e.x - ref[0], Z = e.z - ref[1], q = [X * k - Z * s, e.y, X * s + Z * k];
      if (was) { const w = q.map((x, j) => (x - was[j]) * 60); top = Math.max(top, Math.hypot(...w)); if (v && Math.sign(w[0]) !== Math.sign(v[0]) && Math.abs(w[0] - v[0]) > 0.02) turns++; v = w; } was = q; n++;
      if (!l) l = { ...cam.D.l }; const r = 1 - Math.exp(-6.5 * 1.25 / 60); for (const j of 'xyz') l[j] += (cam.D.l[j] - l[j]) * r;
      const y = Math.atan2(l.x - e.x, l.z - e.z); if (aim !== null) spin = Math.max(spin, Math.abs(Math.atan2(Math.sin(y - aim), Math.cos(y - aim))) * 60 * 57.3); aim = y;
      if (i >= 30) { const f = seen(e, a, b); sum += f; if (f < 0.5) lost++; far = Math.max(far, Math.hypot(m.p.x - m.f.x, m.p.z - m.f.z)); if (!m.p.act) { free.n++; free.sum += f; if (f < 0.5) free.lost++; } }
    } });
    const face = sum / (n - 30), gone = lost / (n - 30);
    process.env.SHOW && console.log(foe, aspect.toFixed(2), 'view', view, 'top speed', top.toFixed(2), 'reversals', turns, 'in', (n / 60).toFixed(0), 's, swings at', spin.toFixed(0), 'deg/s, face seen', (face * 100).toFixed(0) + '%', 'lost', (gone * 100).toFixed(1) + '%', 'free to act:', (free.sum / free.n * 100).toFixed(0) + '%', 'lost', (free.lost / free.n * 100).toFixed(1) + '%', 'steps back', backs, 'widest gap', far.toFixed(2));
    assert.ok(backs >= 4 && far > 1.7, `he really steps back: ${backs} times, ${far.toFixed(2)} m`);
    assert.ok(top < 1.1, `${foe} ${aspect.toFixed(2)}: ${top.toFixed(2)} m/s`); assert.ok(turns < n / 60 * 1.5, `${foe} ${aspect.toFixed(2)}: changes its mind ${turns} times in ${(n / 60).toFixed(0)} s`); assert.ok(spin < 110, `${foe}: swings at ${spin.toFixed(0)} degrees a second`);
    // His own punches cross the picture: a glove on its way to a face covers it. What counts is the whole exchange, and above all the moments in which he is free to answer.
    assert.ok(face > 0.86, `${foe} view ${view} aspect ${aspect.toFixed(2)}: only ${(face * 100).toFixed(0)}% of the face`); assert.ok(gone < 0.12, `${foe} view ${view}: lost for ${(gone * 100).toFixed(1)}% of the time`);
  }
    // Somebody who throws all the time is free for a few pictures at a time: the three opponents are counted together.
    assert.ok(free.n > 200 && free.sum / free.n > 0.93 && free.lost / free.n < 0.08, `view ${view} aspect ${aspect.toFixed(2)}, free to act: ${(free.sum / free.n * 100).toFixed(0)}% of the face, lost ${(free.lost / free.n * 100).toFixed(1)}% of ${free.n}`);
  }
});
