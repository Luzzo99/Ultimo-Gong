// How the boxers move, measured on the real animator without graphics: joints that never jump, feet that stay
// where they are put, hips over the feet, fists that arrive where the blow lands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { body, shadow } from './shadow.mjs';
const { Animator } = await import('../web/src/anim.js');
const { newPair, watch } = await import('../web/src/pair.js');
const { DODGE, headPath } = await import('../web/src/moves.js');
const { FOES, RIVALS } = await import('../web/src/roster.js');

const KINDS = ['straight', 'straight', 'hook', 'upper', 'body', 'hook', 'body'];
const busy = (every = 34) => (m, t, i) => { if (i % every === 0) m.punch(KINDS[(i / every) % KINDS.length], (i / every) % 2 ? 'R' : 'L'); if (i % 97 === 0) m.evade(i % 2 ? 1 : -1); if (i % 150 === 60) m.guard(true); if (i % 150 === 100) m.guard(false); if (i % 400 === 210) { m.p.grit = 100; m.special(); } };
const turn = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 57.3;

for (const [foe, south] of [['bullone', false], ['fulmine', true], ['cemento', false], ['volpe', false], ['santoro', true]]) test(`no joint jumps, no foot slides or crosses: ${foe}${south ? ', southpaw' : ''}`, () => {
  const last = new Map(); let worst = 0, where = '', slide = 0, cross = 9, over = 0, n = 0;
  shadow({ foe, south, seconds: 14, play: busy(), each: (i, a, b) => { n++; for (const an of [a, b]) {
    const was = last.get(an), r = an.rig, now = { q: {}, f: {} };
    for (const k in r.q) { assert.ok(Number.isFinite(r.q[k].w + r.p[k].x + r.p[k].y + r.p[k].z), `${k} is a number`); now.q[k] = r.q[k].clone(); if (was) { const d = turn(was.q[k], now.q[k]); if (d > worst) { worst = d; where = `${an === a ? 'player' : foe} ${k} ${an.key} frame ${i}`; } } }
    for (const s of 'LR') { const f = an.feet[s]; now.f[s] = [f.x, f.z, f.t]; if (was && f.t >= 1 && was.f[s][2] >= 1) slide = Math.max(slide, Math.hypot(f.x - was.f[s][0], f.z - was.f[s][1])); }
    const L = an.feet[an.g > 0 ? 'L' : 'R'], R = an.feet[an.g > 0 ? 'R' : 'L'], y = an.base.yaw; cross = Math.min(cross, (L.x - R.x) * Math.sin(y) + (L.z - R.z) * Math.cos(y));
    if (!an.pain) over = Math.max(over, Math.hypot(r.p.pelvis.x - (L.x + R.x) / 2, r.p.pelvis.z - (L.z + R.z) / 2));
    last.set(an, now);
  } } });
  assert.ok(n > 300, 'the round goes on');
  assert.ok(worst < 78, `a joint turned ${worst.toFixed(0)} degrees in one frame: ${where}`);
  assert.equal(slide, 0); assert.ok(cross > -0.05, `the front foot stays in front: ${cross.toFixed(2)}`); assert.ok(over < 0.36, `the hips stay over the feet: ${over.toFixed(2)}`);
});

test('the foot on the side of the movement goes first, the other follows', () => {
  for (const south of [false, true]) for (const [vx, vz, first] of [[0.35, 0, 'L'], [-0.35, 0, 'R'], [0, 0.4, south ? 'R' : 'L'], [0, -0.4, south ? 'L' : 'R']]) { // facing +z: his left is +x
    const an = new Animator(body('p_nino'), { south, seed: 1 }), order = []; an.place(0, 0, 0);
    for (let i = 0; i < 90; i++) { an.base.x += vx / 60; an.base.z += vz / 60; an.stepped = null; an.update(1 / 60, null, null); if (an.stepped) order.push(an.stepped); }
    assert.equal(order[0], first, `${south ? 'southpaw' : 'orthodox'} moving ${vx},${vz}: ${order.join('')}`);
    assert.ok(order.length >= 3 && order.slice(1).every((s, i) => s !== order[i]), `the feet take turns: ${order.join('')}`);
  }
});

test('the fist is on the target when the blow lands', () => {
  for (const type of ['straight', 'hook', 'upper', 'body']) for (const side of 'LR') {
    let far = 9; const R = shadow({ foe: 'bullone', seconds: 1.4, quiet: true, play: (m, t, i) => { m.f.guardOn = false; if (i === 30) m.punch(type, side); }, each: (i, a, b) => { const an = a.wasAct; if (an && an.k === 'punch' && Math.abs(an.t - an.hit) < 0.03) far = Math.min(far, a.rig.anchor['fist' + side].distanceTo(type === 'body' ? b.rig.anchor.body : b.rig.anchor.head)); } });
    assert.ok(R && far < 0.24, `${type} ${side}: ${(far * 100).toFixed(0)} cm from the target`);
  }
});

test('muscles harden on the arm that punches', () => {
  let l = 0, r = 0; shadow({ foe: 'bullone', seconds: 1.2, quiet: true, play: (m, t, i) => { if (i === 30) m.punch('hook', 'L'); }, each: (i, a) => { l = Math.max(l, a.f.tension[0]); r = Math.max(r, a.f.tension[1]); } });
  assert.ok(l > 0.5 && l > r * 1.6, `left ${l.toFixed(2)}, right ${r.toFixed(2)}`);
});

test('the same movement at 30 and at 120 frames a second', () => {
  const run = (fps) => { let lo = 9, hi = 0, steps = 0, was = 1; shadow({ foe: 'metronomo', seconds: 8, fps, quiet: true, each: (i, a) => { const y = a.rig.p.pelvis.y; lo = Math.min(lo, y); hi = Math.max(hi, y); if (a.feet.L.t < was) steps++; was = a.feet.L.t; } }); return { lo, hi, steps }; };
  const A = run(30), B = run(120); assert.ok(Math.abs(A.lo - B.lo) < 0.02 && Math.abs(A.hi - B.hi) < 0.02, JSON.stringify([A, B])); assert.ok(Math.abs(A.steps - B.steps) <= 5, JSON.stringify([A, B]));
});

test('the eye follows the pair without a jerk, whatever the feet do', () => {
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, p = { x: 0, z: 0.64 }, f = { x: 0, z: -0.64 }, c = watch(newPair(), p, f);
  assert.ok(Math.abs(c.gap - 1.28) < 1e-9 && Math.abs(c.yaw) < 1e-9 && Math.abs(c.x) + Math.abs(c.z) < 1e-9, 'at once when asked');
  let far = 0, top = 0, quick = 0, vp = [0, 0], vf = [0, 0];
  for (let i = 0; i < 60 * 120; i++) {
    if (i % 14 === 0) { const a = rnd() * 6.28, b = rnd() * 6.28; vp = [Math.cos(a) * 1.9 * rnd(), Math.sin(a) * 1.9 * rnd()]; vf = [Math.cos(b) * 1.5 * rnd(), Math.sin(b) * 1.5 * rnd()]; }
    for (const [o, v] of [[p, vp], [f, vf]]) { o.x = Math.max(-2.7, Math.min(2.7, o.x + v[0] / 60)); o.z = Math.max(-2.7, Math.min(2.7, o.z + v[1] / 60)); }
    const d = Math.hypot(p.x - f.x, p.z - f.z), y = c.yaw, g = c.gap; if (d < 0.9) { const k = (0.9 - d) / 2 / d, x = (p.x - f.x) * k, z = (p.z - f.z) * k; p.x += x; p.z += z; f.x -= x; f.z -= z; }
    watch(c, p, f, 1 / 60); far = Math.max(far, Math.hypot(c.x - (p.x + f.x) / 2, c.z - (p.z + f.z) / 2)); quick = Math.max(quick, Math.abs(Math.atan2(Math.sin(c.yaw - y), Math.cos(c.yaw - y))) * 60); top = Math.max(top, Math.abs(c.gap - g) * 60); assert.ok(Math.abs(c.yaw) <= Math.PI + 1e-9);
  }
  assert.ok(far < 0.3, `the middle is never far: ${far.toFixed(2)}`); assert.ok(quick < 4, `turns at ${quick.toFixed(1)} rad/s`); assert.ok(top < 2.5, `${top.toFixed(2)} m/s`);
});

test('what you see is what the rules see: bodies as tall as they fight, heads where the punches look for them', () => {
  for (const f of [...FOES, ...RIVALS]) { const k = new Animator(body(f.id), { seed: 1 }).rig.scale; assert.ok(Math.abs(k - f.size) < 0.004, `${f.id}: ${k.toFixed(3)} tall, fights as ${f.size}`); }
  for (const id of ['p_nino', 'gru', 'fulmine']) for (const k of Object.keys(DODGE)) for (const dir of [-1, 1]) {
    const an = new Animator(body(id), { style: id, seed: 1 }), b = { lead: 'L', st: 100, stMax: 100, who: 'p', head: [0, 0, 0] }; an.place(0, 0, 0); for (let i = 0; i < 120; i++) an.update(1 / 120, b, null);
    const h0 = an.rig.anchor.head.clone(), act = { k, dir, t: 0, end: 0.56, quick: 1, from: [0, 0, 0] }; b.act = act; let worst = 0;
    for (let i = 0; i < 60; i++) { act.t = i / 120; an.update(1 / 120, b, null); const h = an.rig.anchor.head, o = headPath(k, dir, act.t), s = an.rig.scale; worst = Math.max(worst, Math.hypot(h.x - h0.x + o[0] * s, h.y - h0.y - o[1] * s, h.z - h0.z - o[2] * s)); }
    assert.ok(worst < 0.06, `${id} ${k} ${dir}: the head is ${(worst * 100).toFixed(1)} cm away from where the rules put it`);
  }
});
