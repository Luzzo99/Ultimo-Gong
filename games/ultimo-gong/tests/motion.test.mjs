// How the boxers move, measured on the real animator without graphics: joints that never jump, feet that stay
// where they are put, hips over the feet, fists that arrive where the blow lands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { body, shadow } from './shadow.mjs';
import { hands } from './bots.mjs';
const { Animator } = await import('../web/src/anim.js');
const { newPair, watch } = await import('../web/src/pair.js');
const { DODGE, headPath } = await import('../web/src/moves.js');
const { FINISHERS, MOVES } = await import('../web/src/specials.js');
const { CHALLENGERS, FOES, RIVALS } = await import('../web/src/roster.js');
await (await import('../web/src/more.js')).bring(); // the bodies of the second wave, as the game fetches them

const KINDS = ['straight', 'straight', 'hook', 'upper', 'body', 'hook', 'body'];
const busy = (every = 34) => (m, t, i) => { if (i % every === 0) m.punch(KINDS[(i / every) % KINDS.length], (i / every) % 2 ? 'R' : 'L'); if (i % 97 === 0) m.evade(i % 2 ? 1 : -1); if (i % 150 === 60) m.guard(true); if (i % 150 === 100) m.guard(false); if (i % 400 === 210) { m.p.grit = 100; m.special(); } };
const turn = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 57.3;

for (const [foe, south] of [['bullone', false], ['fulmine', true], ['cemento', false], ['volpe', false], ['santoro', true], ['colibri', false], ['baobab', true]]) test(`no joint jumps, no foot slides or crosses: ${foe}${south ? ', southpaw' : ''}`, () => {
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

test('a blow that has landed is drawn on him, wherever he has gone in the meantime, and a hook that has missed him is not: an average player against the nine of the home division', () => {
  const hit = [], air = [], his = (e) => (e.ev === 'hit' ? e.by === 'f' : e.type === 'hook' && (e.ev === 'slip' ? e.who === 'p' : e.ev === 'whiff' && e.who === 'f'));
  for (const { id: foe } of FOES) for (const seed of [15, 16]) { let H = null, open = [];
    shadow({ foe, seed, south: seed === 16, seconds: 36, play: (m) => { if (!H) { H = hands(m, { skill: 'average', seed }); const all = m.drain.bind(m); m.drain = () => { const E = all(); H.hear(E); for (const e of E) if (his(e)) open.push({ e, n: 0, d: 9 }); return E; }; } H.act(); },
      each: (i, a, b) => { for (const o of open) { o.d = Math.min(o.d, b.rig.anchor['fist' + o.e.side].distanceTo(o.e.body ? a.rig.anchor.body : a.rig.anchor.head)); if (++o.n === 3) (o.e.ev === 'hit' ? hit : air).push(o.d); } open = open.filter((o) => o.n < 3); } }); }
  const far = hit.filter((d) => d > 0.40), on = air.filter((d) => d < 0.145); assert.ok(hit.length > 90 && air.length > 20, `${hit.length} blows, ${air.length} hooks that miss`);
  assert.ok(far.length < hit.length * 0.04, `${far.length} blows of ${hit.length} are drawn more than 40 cm away from him, the worst ${(Math.max(...hit) * 100).toFixed(0)} cm`); assert.ok(on.length < air.length * 0.2, `${on.length} of the ${air.length} hooks that miss are drawn on his face`);
});

/** One hook at a boxer who stands there with his hands low: what is seen from the wind-up to the end, in the frame of the one who punches (across, up). */
const hook = (foe, side, south, each) => shadow({ foe, south, fps: 120, start: 1.26, seconds: 1.2, quiet: true, play: (m, t, i) => { m.ai.legs = () => {}; m.ai.covers = () => false; m.f.guardOn = false; if (i === 60) m.punch('hook', side); }, each: (i, a, b, m) => { const p = m.p.act; if (p && p.type === 'hook') each((p.t - p.hit) * 1000, a, b); } });
const yaw = (q) => Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)) * 57.3, wrap = (d) => ((d + 540) % 360) - 180;

test('a hook goes round level: glove and elbow at the height of the shoulder, across the head, with the whole trunk', () => {
  for (const foe of ['colibri', 'bullone', 'gru']) for (const south of [false, true]) for (const side of 'LR') {
    let lo = 9, hi = 0, from = 9, to = -9, near = 99, low = 0, high = 0, rate = 0, all = [999, -999], was = null, n = 0; const who = `${foe} ${side}${south ? ' southpaw' : ''}`;
    hook(foe, side, south, (ms, a) => {
      const r = a.rig, g = r.anchor['fist' + side], e = r.p['fore' + side], y = a.base.yaw, x = (g.x - a.base.x) * Math.cos(y) - (g.z - a.base.z) * Math.sin(y), c = wrap(yaw(r.q.chest) - y * 57.3); all = [Math.min(all[0], c), Math.max(all[1], c)];
      if (ms > -134 && ms < 84) { n++; lo = Math.min(lo, g.y); hi = Math.max(hi, g.y); from = Math.min(from, x); to = Math.max(to, x); }
      if (Math.abs(ms) < near) { near = Math.abs(ms); low = Math.abs(e.y - g.y); high = Math.abs(e.y - r.p['arm' + side].y); rate = was === null ? 0 : Math.abs(c - was) * 120; } was = c;
    });
    assert.ok(n > 20, `${who}: ${n} pictures`); assert.ok(hi - lo < 0.05, `${who}: the glove goes up and down ${((hi - lo) * 100).toFixed(1)} cm`); assert.ok(to - from > 0.45, `${who}: across ${((to - from) * 100).toFixed(0)} cm`);
    assert.ok(low < 0.06 && high < 0.08, `${who}: elbow ${(low * 100).toFixed(1)} cm from the height of the glove, ${(high * 100).toFixed(1)} from the shoulder`); assert.ok(rate > 150 && all[1] - all[0] > 80, `${who}: the chest turns at ${rate.toFixed(0)} degrees a second, ${(all[1] - all[0]).toFixed(0)} in all`);
  }
});

test('a head and a glove are solid: a hook lands on the skin with a bent arm, and stops on the guard', () => {
  for (const foe of ['colibri', 'bullone', 'gru']) for (const south of [false, true]) for (const side of 'LR') for (const start of [1.06, 1.26]) for (const guard of [false, true]) {
    let near = 9, elbow = 0, at = 9, out = ''; const who = `${foe} ${side}${south ? ' southpaw' : ''} from ${start} m${guard ? ', on the guard' : ''}`;
    shadow({ foe, south, fps: 120, start, seconds: 1.2, quiet: true, play: (m, t, i) => { m.ai.legs = () => {}; m.ai.covers = () => guard; m.f.guardOn = guard; if (i === 60) m.punch('hook', side); }, each: (i, a, b, m) => { const p = m.p.act, r = a.rig; if (!p || p.type !== 'hook') return; out = p.missed ? 'missed' : 'landed';
      near = Math.min(near, r.anchor['fist' + side].distanceTo(b.rig.anchor.head)); if (Math.abs(p.t - p.hit) < at) { at = Math.abs(p.t - p.hit); const e = r.p['fore' + side], u = r.p['arm' + side].clone().sub(e), f = r.p['hand' + side].clone().sub(e); elbow = u.angleTo(f) * 57.3; } } });
    assert.equal(out, 'landed', who); assert.ok(near > (guard ? 0.12 : 0.105), `${who}: the glove is ${(near * 100).toFixed(1)} cm from the middle of the head`); assert.ok(near < 0.27, `${who}: it stops ${(near * 100).toFixed(1)} cm away`); assert.ok(elbow > 50 && elbow < 150, `${who}: elbow at ${elbow.toFixed(0)} degrees`);
  }
});

test('every hook of the special moves goes round level too, but for the last one of the Saracinesca, which comes down on purpose; and where it takes an arm more than half a turn round, the shoulder goes with it and does not flip', () => {
  const L = []; for (const id in MOVES) { const M = MOVES[id]; if (M.blows) M.blows.forEach((b, i) => { if (b.type === 'hook') L.push({ id, i, side: b.hand === 'lead' ? 'L' : 'R' }); }); else if (M.type === 'hook') for (const side of M.hand === 'loaded' ? 'LR' : 'L') L.push({ id, side }); }
  for (const id in FINISHERS) FINISHERS[id].beats.forEach((b, i) => { if (b.type === 'hook' && b.pose !== 'sara3R') L.push({ id, i, fin: b, side: b.hand === 'lead' ? 'L' : 'R' }); });
  assert.ok(L.length > 8);
  for (const foe of ['bullone', 'gru']) for (const { id, i, fin, side } of L) { const R = [], sho = {}; let flip = 0;
    let act = null; shadow({ foe, fps: 120, start: 1.26, seconds: fin ? 3.6 : 1.5, quiet: true, play: (m, t, k) => { m.ai.legs = () => {}; m.ai.covers = () => false; m.f.guardOn = false; if (k !== 60) return;
      if (fin) { const B = FINISHERS[id].beats; m.f.stun = 9; m.f.hp = m.f.max = 9999; m.p.act = { k: 'special', move: id, beats: B, next: 0, sure: false, type: B[0].type, side: B[0].hand === 'lead' ? 'L' : 'R', rear: B[0].hand !== 'lead', t: 0, hit: B.at(-1).t, from: 0, sweet: B.at(-1).t - 0.25, end: FINISHERS[id].end, done: false, dmg: 0, opt: {}, dx: 0, dz: 0, id: m.ticks }; } else { m.p.act = null; m.p.loaded = side; m.throwPunch(m.p, 'hook', side, { move: id, i: i || 0 }); } act = m.p.act; },
    each: (k, a, b, m) => { const p = m.p.act, g = a.rig.anchor['fist' + side], y = a.base.yaw; for (const c of 'LR') { const q = a.rig.q['sho' + c]; if (sho[c]) flip = Math.max(flip, turn(sho[c], q)); sho[c] = q.clone(); } if (act && p === act) R.push([(p.t - (fin ? fin.t : p.hit)) * 1000, g.y, ((g.x - a.base.x) * Math.cos(y) - (g.z - a.base.z) * Math.sin(y)) * (side === 'L' ? 1 : -1)]); } });
    const wide = R.filter((r) => r[0] > -150 && r[0] < 0).reduce((p, r) => (r[2] > p[2] ? r : p)), S = R.filter((r) => r[0] >= wide[0] && r[0] < 84), ys = S.map((r) => r[1]), up = Math.max(...ys) - Math.min(...ys); // from where the arm is widest, over the target, to the other side
    assert.ok(S.length > 12 && wide[2] - S.at(-1)[2] > 0.28 && up < 0.05, `${id} ${i ?? ''} ${side} at ${foe}: up and down ${(up * 100).toFixed(1)} cm, across ${((wide[2] - S.at(-1)[2]) * 100).toFixed(0)} cm`); assert.ok(flip < 40, `${id} ${i ?? ''} ${side} at ${foe}: a shoulder turns ${flip.toFixed(0)} degrees in one picture`); }
});

test('every straight and every blow to the body, plain or special, stops on the skin: from close by he steps in less, and the glove never comes out behind the head', () => {
  const L = [['straight', 'L'], ['straight', 'R'], ['body', 'L'], ['body', 'R']].map(([type, side]) => ({ id: 'plain', type, side })), flat = (b) => b.type === 'straight' || b.type === 'body', hand = (b) => (b.hand === 'lead' ? 'L' : 'R');
  for (const id in MOVES) { const M = MOVES[id]; if (M.blows) M.blows.forEach((b, i) => flat(b) && L.push({ id, i, type: b.type, side: hand(b) })); else if (flat(M)) for (const side of M.hand === 'loaded' ? 'LR' : hand(M)) L.push({ id, type: M.type, side }); }
  for (const id in FINISHERS) FINISHERS[id].beats.forEach((b, i) => flat(b) && L.push({ id, i, fin: b, type: b.type, side: hand(b) })); assert.ok(L.length > 20, `${L.length} blows`);
  for (const foe of ['talpa', 'metronomo', 'gru']) for (const start of [0.85, 1.1, 1.3, 1.5]) for (const { id, i, fin, type, side } of L) { let act = null, deep = 9, short = null, sink = 0, y0 = 0; const who = `${id} ${i ?? ''} ${type} ${side} at ${foe} from ${start} m`;
    shadow({ foe, start, seconds: fin ? 3.2 : 1.2, quiet: true, play: (m, t, k) => { m.ai.legs = () => {}; m.ai.covers = () => false; m.f.guardOn = false; if (k !== 30) return;
      if (fin) { const B = FINISHERS[id].beats; m.f.stun = 9; m.f.hp = m.f.max = 9999; m.p.act = { k: 'special', move: id, beats: B, next: 0, sure: false, type: B[0].type, side: hand(B[0]), rear: B[0].hand !== 'lead', t: 0, hit: B.at(-1).t, from: 0, sweet: B.at(-1).t - 0.25, end: FINISHERS[id].end, done: false, dmg: 0, opt: {}, dx: 0, dz: 0, id: m.ticks }; } else if (id === 'plain') m.punch(type, side); else { m.p.loaded = side; m.throwPunch(m.p, type, side, { move: id, i: i || 0 }); } act = m.p.act; },
    each: (k, a, b, m) => { const p = m.p.act; if (k === 29) y0 = a.rig.p.pelvis.y; if (!act && p) act = p; if (!p || p !== act) return; const late = p.t - (fin ? fin.t : p.hit), c = b.rig.anchor[type === 'body' ? 'body' : 'head'], g = a.rig.anchor['fist' + side], y = a.base.yaw, front = ((c.x - g.x) * Math.sin(y) + (c.z - g.z) * Math.cos(y)) / b.rig.scale; if (!fin) sink = Math.max(sink, y0 - a.rig.p.pelvis.y);
      if (late > -0.02 && late < 0.08) { deep = Math.min(deep, front); if (late >= 0) short ??= front; } } });
    assert.ok(deep > (start < 1 ? 0 : 0.08) && deep < 9, `${who}: the glove is ${(deep * 100).toFixed(0)} cm before the middle of him`); assert.ok(short < 0.32, `${who}: it stops ${(short * 100).toFixed(0)} cm before him`); assert.ok(sink < 0.26, `${who}: his hips sink ${(sink * 100).toFixed(0)} cm`); }
});

test('a hook that finds nobody goes on round, and no joint snaps', () => {
  for (const side of 'LR') for (const at of [68, 76]) { let last = null, worst = 0, where = '', out = '';
    shadow({ foe: 'metronomo', fps: 120, start: 1.26, seconds: 1.4, quiet: true, play: (m, t, i) => { m.ai.legs = () => {}; m.ai.covers = () => false; m.f.guardOn = false; if (i === 60) m.punch('hook', side); if (i === at) m.dodge(m.f, 'back', 0); }, each: (i, a, b, m) => { const p = m.p.act; if (p && p.type === 'hook' && p.missed) out = 'missed'; const now = Object.fromEntries(Object.entries(a.rig.q).map(([k, q]) => [k, q.clone()])); if (last && i > 62) for (const k in now) { const d = turn(last[k], now[k]); if (d > worst) { worst = d; where = `${k} at ${p ? ((p.t - p.hit) * 1000).toFixed(0) : '?'} ms`; } } last = now; } });
    assert.equal(out, 'missed', `${side} ${at}`); assert.ok(worst < 32, `${side}, he goes back at ${at}: ${worst.toFixed(0)} degrees in one picture, ${where}`); }
});

test('the punch that knocks him down goes all the way round, though the rules have already stopped it', () => {
  const A = body('p_nino'), B = body('bullone'), a = new Animator(A, { seed: 1 }), b = new Animator(B, { seed: 2 }); a.place(0, 0, 0); b.place(0, 1.24, Math.PI);
  const p = { who: 'p', st: 9, stMax: 9, lead: 'L', act: null }, f = { who: 'f', st: 9, stMax: 9, lead: 'L', act: null }, c = [], step = () => { a.update(1 / 120, p, b); b.update(1 / 120, f, a); c.push(a.rig.anchor.fistL.x * 100); };
  for (let i = 0; i < 60; i++) step(); p.act = { k: 'punch', type: 'hook', side: 'L', t: 0, hit: 0.24, end: 0.52, opt: {}, id: 1 }; while (p.act.t < 0.24) { step(); p.act.t += 1 / 120; }
  p.act = null; b.drop({ type: 'hook', side: 'L' }); const n = c.length; for (let i = 0; i < 90; i++) step();
  const past = -Math.min(...c.slice(n)); assert.ok(past > 10, `the glove goes ${past.toFixed(0)} cm past the middle`); assert.ok(Math.abs(c.at(-1) - c[58]) < 8, 'and he is back on guard');
});

test('a hook turns the head first, the shoulders after it, to the side the glove goes to', () => {
  for (const side of 'LR') { let head = [0, 0], chest = [0, 0], zero = null; const s = side === 'L' ? 1 : -1;
    hook('bullone', side, false, (ms, a, b) => { const y = b.base.yaw * 57.3, h = wrap(yaw(b.rig.q.head) - y), c = wrap(yaw(b.rig.q.chest) - y); if (ms < 0) zero = [h, c]; else { if ((h - zero[0]) * s > head[0]) head = [(h - zero[0]) * s, ms]; if ((c - zero[1]) * s > chest[0]) chest = [(c - zero[1]) * s, ms]; } });
    assert.ok(head[0] > 25 && head[0] < 75 && chest[0] > 8, `${side}: head ${head[0].toFixed(0)}, chest ${chest[0].toFixed(0)} degrees`); assert.ok(head[1] < 110 && chest[1] > head[1] + 15, `${side}: head at ${head[1].toFixed(0)} ms, chest at ${chest[1].toFixed(0)}`);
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
  for (const f of [...FOES, ...RIVALS, ...CHALLENGERS]) { const k = new Animator(body(f.id), { seed: 1 }).rig.scale; assert.ok(Math.abs(k - f.size) < 0.004, `${f.id}: ${k.toFixed(3)} tall, fights as ${f.size}`); }
  for (const id of ['p_nino', 'gru', 'fulmine']) for (const k of Object.keys(DODGE)) for (const dir of [-1, 1]) {
    const an = new Animator(body(id), { style: id, seed: 1 }), b = { lead: 'L', st: 100, stMax: 100, who: 'p', head: [0, 0, 0] }; an.place(0, 0, 0); for (let i = 0; i < 120; i++) an.update(1 / 120, b, null);
    const h0 = an.rig.anchor.head.clone(), act = { k, dir, t: 0, end: 0.56, quick: 1, from: [0, 0, 0] }; b.act = act; let worst = 0;
    for (let i = 0; i < 60; i++) { act.t = i / 120; an.update(1 / 120, b, null); const h = an.rig.anchor.head, o = headPath(k, dir, act.t), s = an.rig.scale; worst = Math.max(worst, Math.hypot(h.x - h0.x + o[0] * s, h.y - h0.y - o[1] * s, h.z - h0.z - o[2] * s)); }
    assert.ok(worst < 0.06, `${id} ${k} ${dir}: the head is ${(worst * 100).toFixed(1)} cm away from where the rules put it`);
  }
});

test('late in a long fight a tired boxer does not shake: his rhythm slows down, it does not jump', () => {
  // The legs' rhythm and the breath follow fatigue. With "time x rate" a jab's worth of stamina threw the body 3 cm up or down at every picture
  // once the fight was a few minutes old (seen on a phone in round two); the phase is added up picture by picture instead.
  for (const [id, fps, before] of [['p_nino', 40, 180], ['p_nino', 30, 600], ['p_nino', 60, 180], ['gru', 40, 180]]) {
    const an = new Animator(body(id), { style: id, seed: 1 }), b = { lead: 'L', st: 100, stMax: 100, who: 'p', head: [0, 0, 0] }, dt = 1 / fps; an.place(0, 0, 0);
    for (let i = 0; i < before * fps; i++) an.update(dt, b, null);
    const seen = { hips: [], chest: [], glove: [] }; let t = 0;
    for (let i = 0; i < 6 * fps; i++) { // six seconds of jabs: each one costs stamina, which comes back in between
      t += dt; if (Math.floor(t / 0.25) !== Math.floor((t - dt) / 0.25)) b.st = Math.max(20, b.st - 6); b.st = Math.min(100, b.st + 9 * dt);
      an.update(dt, b, null); seen.hips.push(an.rig.p.pelvis.y); seen.chest.push(an.rig.p.chest.y); seen.glove.push(an.rig.p.handL.y);
    }
    assert.ok(an.tired > 0.5, `${id}: the test wants a tired boxer`);
    for (const [k, a] of Object.entries(seen)) {
      let back = 0, fastest = 0;
      for (let j = 2; j < a.length; j++) { const d = a[j] - a[j - 1], e = a[j - 1] - a[j - 2]; fastest = Math.max(fastest, Math.abs(d) * fps); if (d * e < 0 && Math.abs(d) > 0.003 && Math.abs(e) > 0.003) back++; }
      assert.equal(back, 0, `${id} at ${fps}/s after ${before} s: the ${k} went up and down ${back} times from one picture to the next`);
      assert.ok(fastest < 0.45, `${id} at ${fps}/s after ${before} s: the ${k} moved at ${fastest.toFixed(2)} m/s between two pictures`);
    }
  }
});

test('what is added on top of the pose never comes or goes in one picture: staggering, the sway, the bounce', () => {
  // A boxer who starts or stops staggering used to drop and to come up 3 to 6 cm in a single picture, and the sway of the trunk was cut dead by any action.
  for (const fps of [30, 60, 120]) {
    const an = new Animator(body('p_nino'), { seed: 1 }), b = { lead: 'L', st: 100, stMax: 100, who: 'p', head: [0, 0, 0], stun: 0 }, dt = 1 / fps; an.place(0, 0, 0);
    let fastest = 0, was = null, turn = 0, wasTurn = null;
    const see = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(i); an.update(dt, b, null); const y = an.rig.p.pelvis.y, r = an.P ? an.rig.p.chest.x - an.rig.p.pelvis.x : 0; if (was !== null) { fastest = Math.max(fastest, Math.abs(y - was) * fps); turn = Math.max(turn, Math.abs(r - wasTurn) * fps); } was = y; wasTurn = r; } };
    see(fps * 3);
    for (let n = 0; n < 6; n++) { b.stun = 0.9; see(Math.round(fps * 0.9), () => { b.stun = Math.max(0.01, b.stun - dt); }); b.stun = 0; see(Math.round(fps * (0.7 + n * 0.23))); } // he staggers and recovers, six times, at different moments of his rhythm
    assert.ok(fastest < 1.3, `at ${fps}/s the hips moved at ${fastest.toFixed(2)} m/s between two pictures when the staggering began or ended`); // he does sink at about 1 m/s: a speed, the same at any pace, where it was a step of 6 cm
    assert.ok(turn < 1.2, `at ${fps}/s the chest swung at ${turn.toFixed(2)} m/s over the hips between two pictures`);
    // any action in the middle of a sway: here a guard that is hit ("hit" is an action for the body, the blend of the pose is the animator's own)
    fastest = 0; was = null; an.bob.wait = 0; see(Math.round(fps * 0.25)); assert.ok(an.bob.t < an.bob.d, 'the test wants a sway going on');
    b.act = { k: 'dash', t: 0 }; see(Math.round(fps * 0.5), () => { b.act.t += dt; }); b.act = null; see(fps);
    assert.ok(fastest < 0.9, `at ${fps}/s the hips moved at ${fastest.toFixed(2)} m/s between two pictures when an action cut the sway`);
    // Out of breath his gloves and his trunk drop for a moment, and come up again: slowly, whatever the pace of the pictures, and never twice in a row like a cough.
    b.st = 0; see(fps * 2); const up = an.rig.p.handL.y, ys = []; b.spent = 8; fastest = 0; was = null; turn = 0; see(fps * 3, () => { b.spent = Math.max(0, b.spent - dt); ys.push(an.rig.p.handL.y); });
    let quick = 0, low = Math.min(...ys); for (let i = 2; i < ys.length; i++) quick = Math.max(quick, Math.abs(ys[i] - ys[i - 1]) * fps);
    assert.ok(up - low > 0.08 && ys.at(-1) - low > 0.08, `at ${fps}/s the gloves drop by ${((up - low) * 100).toFixed(1)} cm and come back`); assert.ok(quick < 0.9 && fastest < 0.6 && turn < 0.6, `at ${fps}/s, out of breath, the glove moved at ${quick.toFixed(2)} m/s, the hips at ${fastest.toFixed(2)} and the chest at ${turn.toFixed(2)}`);
  }
});

test('a glove is worn, not held: the wrist never bends more than a wrist can, whatever the punch', () => {
  const bend = (an, s) => { const r = an.rig, f = r.p['hand' + s].clone().sub(r.p['fore' + s]).normalize(); return Math.acos(Math.min(1, f.clone().set(0, 0, 1).applyQuaternion(r.q['hand' + s].clone().multiply(r['glove' + s])).dot(f))) * 57.3; };
  for (const [foe, south] of [['gru', false], ['fulmine', true], ['cemento', false]]) {
    let worst = 0, where = '', free = 0, n = 0, far = 0;
    shadow({ foe, south, seconds: 16, play: busy(26), each: (i, a, b, m) => { for (const [who, an] of [['player', a], [foe, b]]) for (const s of 'LR') { n++; const d = bend(an, s); if (d > worst) { worst = d; where = `${who} ${s} ${(m[an === a ? 'p' : 'f'].act || { k: 'ready' }).k}`; }
      const r = an.rig; far = Math.max(far, r.p['hand' + s].distanceTo(r.p['fore' + s]) - r.len['fore' + s]); } } });
    assert.ok(n > 3000, 'the round goes on');
    assert.ok(worst < 36, `${foe}: a wrist bent ${worst.toFixed(0)} degrees (${where})`);
    assert.ok(far < 0.004, `${foe}: the hand stays on its forearm: ${(far * 1000).toFixed(1)} mm away`);
    // the poses do ask for more: with the limit off the same round bends the wrists like no wrist bends
    shadow({ foe, south, seconds: 16, play: busy(26), each: (i, a, b) => { a.rig.wrist = b.rig.wrist = null; if (i) for (const an of [a, b]) for (const s of 'LR') free = Math.max(free, bend(an, s)); } });
    assert.ok(free > 70, `${foe}: this round is a trial for the wrists: ${free.toFixed(0)} degrees without the limit`);
  }
  // a wrist that is turned back does it little by little: the same pose a hair apart never gives two different hands
  for (const type of ['hook', 'straight', 'body']) { let was = null, jump = 0; shadow({ foe: 'bullone', seconds: 1.6, fps: 120, quiet: true, play: (m, t, i) => { if (i === 30) m.punch(type, 'L'); }, each: (i, a) => { const q = a.rig.q.handL.clone(); if (was) jump = Math.max(jump, turn(was, q)); was = q; } }); assert.ok(jump < 30, `${type}: the hand turned ${jump.toFixed(0)} degrees in one picture at 120 a second`); }
});

test('the cuff of a glove follows the forearm and closes on it, on every body', async () => {
  const THREE = await import('three'), { cuffBend, forearm } = await import('../web/src/fighter.js'), { gloveGeometry } = await import('../web/src/gear.js'), { boxerGeometry } = await import('../web/src/mesh.js');
  const out = new THREE.Vector4(), to = new THREE.Vector3(), z = new THREE.Vector3();
  for (const deg of [0.5, 5, 20, 34, 39]) for (const round of [0, 1.3, 2.9, 4.4]) {
    to.set(Math.sin(deg / 57.3) * Math.cos(round), Math.sin(deg / 57.3) * Math.sin(round), Math.cos(deg / 57.3)); cuffBend(to, out);
    const off = z.set(0, 0, 1).applyAxisAngle(new THREE.Vector3(out.x, out.y, out.z), out.w).angleTo(to) * 57.3;
    assert.ok(off < 0.01, `a wrist bent ${deg} degrees: the cuff is ${off.toFixed(2)} degrees off the forearm`);
  }
  let last = 0; for (let deg = 0; deg <= 180; deg += 2) { to.set(Math.sin(deg / 57.3), 0, Math.cos(deg / 57.3)); cuffBend(to, out); assert.ok(out.w >= last - 1e-9 && out.w <= 1.2501 && out.w - last < 0.05, `the cuff turns little by little, and only so far: ${deg} degrees`); last = out.w; }
  cuffBend(to.set(0, 0, 1), out); assert.equal(out.w, 0);
  const ids = ['p_nino', ...FOES.map((f) => f.id), ...RIVALS.map((f) => f.id), ...CHALLENGERS.map((f) => f.id)]; assert.ok(ids.length > 45);
  for (const id of ids) { const G = boxerGeometry(id, 0, 0), c = forearm(G.geometry, G.J, 1);
    assert.ok(c.wrist >= 0.019 && c.wrist <= 0.032 && c.mouth >= 0.022 && c.mouth <= 0.04 && c.mouth > c.wrist - 0.002, `${id}: the padding closes at ${(c.wrist * 1000).toFixed(0)} and ${(c.mouth * 1000).toFixed(0)} mm`); }
  // the padding is the inside of the cuff, and nothing of the fist
  for (const side of [1, -1]) { const g = gloveGeometry(side), L = g.attributes.lining.array, p = g.attributes.position.array; let n = 0;
    for (let i = 0; i < L.length; i++) if (L[i]) { n++; assert.ok(p[i * 3 + 2] < 0.012 && Math.hypot(p[i * 3], p[i * 3 + 1]) < 0.047, 'inside the cuff'); }
    assert.ok(n > 300 && n < L.length / 4, `${n} points of padding`); }
});
test('the picture of the skin is in a few large pieces: a crumb of three squares under the jaw was drawn from the piece of what is hidden', async () => {
  const { boxerGeometry } = await import('../web/src/mesh.js'), g = boxerGeometry('p_nino', 0).geometry, I = g.index.array, up = Array.from({ length: g.attributes.uv.count }, (_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, size = {}, seen = new Map();
  for (let i = 0; i < up.length; i++) { const k = [...'XYZ'].map((c) => g.attributes.position[`get${c}`](i)).concat(g.attributes.uv.getX(i), g.attributes.uv.getY(i)).map((v) => v.toFixed(4)).join(); if (seen.has(k)) up[top(i)] = top(seen.get(k)); else seen.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { up[top(I[i + 1])] = top(I[i]); up[top(I[i + 2])] = top(I[i]); }
  for (let i = 0; i < I.length; i += 6) { const k = top(I[i]); size[k] = (size[k] || 0) + 1; }
  assert.ok(Math.min(...Object.values(size)) > 100, Object.values(size).join(' '));
});
