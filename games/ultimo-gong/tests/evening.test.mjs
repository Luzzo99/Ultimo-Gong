// What two people who have looked at it from near have seen, and must not be seen again: hips that hop, an eye that flies through the winner, a picture between two cuts, two faces that look the same way, black skins
// under one lamp, pads in the corner. The real bout in a hall made of nothing, as in entrance.test.mjs.
import './three.mjs';
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { body } from './shadow.mjs';
const THREE = await import('three'), src = (f) => import('../web/src/' + f), { Animator } = await src('anim.js'), { Bout, Eye } = await src('bout.js'), { foe } = await src('roster.js'), { Steps } = await src('acts.js'), { Arena, ARENAS } = await src('arena.js'), { Crowd } = await src('crowd.js'), { Kit } = await src('kit.js'), { Beams, Boards } = await src('venue.js'), { upright } = await src('camera.js'), { LOOKS } = await src('looks.js'); await (await src('more.js')).bring();
const SOUTH = new Set(['specchio', 'nodo']), LOOK = { gloves: { main: '#cc2211' } }, DT = 1 / 60, V = THREE.Vector3, v = new V(), quiet = () => {}, trail = () => ({ h: [], u: { uC: { value: new THREE.Color() } } });
const fx = new Proxy({ trails: Object.fromEntries(['pL', 'pR', 'fL', 'fR'].map((k) => [k, trail()])) }, { get: (o, k) => (k in o ? o[k] : k === 'cards' || k === 'drops' ? { put() {}, burst() {}, sign() {} } : quiet) });
const rgb = (id) => { const s = (LOOKS[id] || LOOKS.p_nino).skin; return new V(...[1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255)); }, back = (s) => 0.2126 * s.x ** 2.2 + 0.7152 * s.y ** 2.2 + 0.0722 * s.z ** 2.2; // how much light a skin gives back
const man = (id) => Object.assign(body(id), { group: new THREE.Group(), look: LOOK, skinMat: { userData: { dmgPx: new Uint8Array(4), u: { uDmg: { value: {} }, uSweat: { value: 0.7 }, uFlush: { value: 0.2 }, uSkin: { value: rgb(id) }, uLit: { value: 0 } } } }, dispose() {} });
/** boards: what the big screens have been told. */
function bout(p, f, { w = 390, h = 844, seed = 3, boards = null, C = man('ada') } = {}) {
  const A = man(p), arena = { A: { sat: 1, ring: { words: ['A', 'B'] } }, crowd: { cheer() {} }, boards, dim: 1, lights() {}, lone() {}, frenzy() {}, clear() {}, enter() {}, leave() {}, ropes() {}, update(dt, yaw, focus) { this.focus = focus; } };
  const b = new Bout({ host: { scene: new THREE.Scene(), A, a: new Animator(A, { south: SOUTH.has(p), style: p, seed: 1 }), fx, eye: new Eye(w / h) }, body: man(f), second: C, stage: { aspect: w / h, tier: 1, fx: { soft: 0, center: { set() {} } } }, arena,
    foe: { ...foe(f), south: SOUTH.has(f), look: LOOK }, player: { id: p, look: LOOK, name: 'Nino Ferraro', south: SOUTH.has(p), stats: { power: 3, speed: 3, wind: 3, chin: 3 }, perks: [] }, set: {}, seed, on() {} });
  return Object.assign(b, { bodyFx() {}, glow() {}, wound() {} });
}
const run = (b, sec, each = quiet) => { for (let i = 0; i < Math.round(sec / DT); i++) { b.update(DT); if (each(b, i) === false) return; } };
/** Past the entrance, both still, at these places. */
function fight(p, f, o = {}) { const b = bout(p, f, o), m = b.match; b.warm()(); b.intro(quiet); b.arrive(); b.fight(); b.host = null; b.page = [0.05, 0.42]; m.ai.wait = 99; Object.assign(m.ai, { legs() {}, reacts() {}, covers: () => false }); m.stand(o.gap || 1.15, o.x || 0, o.z || 0, o.yaw || 0); run(b, 0.5); return b; }

test('he walks with his hips level, the smallest too: they neither spring up nor drop from one step to the next', () => {
  for (const [p, f] of [['talpa', 'notaio'], ['p_nino', 'talpa'], ['gru', 'nodo']]) for (const big of [false, true]) {
    const b = bout(p, f), y = { p: [], f: [] }; b.warm()(); b.intro(quiet, big);
    run(b, b.show.ready, () => { for (const [w, F] of [['p', b.A], ['f', b.B]]) if (b.show[w].live) { const L = y[w], n = L.push(F.rig.p.pelvis.y * 100), d = n > 3 ? L[n - 1] - L[n - 4] : 0; assert.ok(d < 2 && d > -2.5, `${p} against ${f}, ${big ? 'a great evening' : 'an evening'}: the hips of ${w} go ${d.toFixed(1)} cm in 0.05 s at ${b.t.toFixed(2)}`); } });
    assert.ok(y.p.length > 120 && y.f.length > 120);
  }
});

test('the picture in which the poster goes has nothing to look for: the rehearsal has found the pace of both evenings', () => {
  const plan = Steps.prototype.plan; let n = 0; Steps.prototype.plan = function (...a) { n++; return plan.apply(this, a); };
  try { for (const big of [false, true]) { const b = bout('p_nino', 'notaio'); b.warm()(); assert.ok(n > 40, 'he looks for it under the poster'); n = 0; b.intro(quiet, big); assert.equal(n, 2, 'one plan each'); n = 0; } } finally { Steps.prototype.plan = plan; }
});

test('he is seen from near when the walk gives him back: his eyes, his lids and his mouth go on from where they were', () => {
  for (const [p, f] of [['p_nino', 'notaio'], ['gru', 'talpa'], ['nodo', 'specchio']]) for (const big of [false, true]) {
    const b = bout(p, f), of = { p: b.A, f: b.B }, now = { p: {}, f: {} }, was = {}; let given = 0; b.warm()(); for (const w of 'pf') of[w].set = (k, x) => { now[w][k] = x; }; b.intro(quiet, big);
    run(b, b.show.ready, () => { for (const w of 'pf') { if (b.show[w].live) Object.assign(b.show[w].r, { lid: big ? 0.08 : 9, wink: 5 }); const F = of[w], see = { x: F.gaze.x, y: F.gaze.y, effort: now[w].effort || 0, blink: now[w].blink || 0, live: b.show[w].live }, q = was[w]; if (q?.live && !see.live) { given++; if (big) assert.ok(q.blink > 0.9, 'he was closing his eyes'); for (const k of ['x', 'y', 'effort', 'blink']) assert.ok(Math.abs(see[k] - q[k]) < (k === 'blink' ? 0.16 : 0.06), `${p} against ${f}, ${w}: ${k} from ${q[k].toFixed(2)} to ${see[k].toFixed(2)} in one picture`); } was[w] = see; } }); assert.equal(given, 2);
  }
});

test('the two faces look at each other, whatever their stances; on a wide screen each has his own half, and his front glove is not under the name of the other', () => {
  const f = new V(), r = new V();
  for (const [p, o] of [['p_nino', 'notaio'], ['p_nino', 'nodo'], ['specchio', 'notaio'], ['nodo', 'specchio']]) for (const [w, h] of [[390, 844], [844, 390]]) {
    const b = bout(p, o, { w, h }), look = {}, x = {}; b.warm()(); b.intro(quiet, true); run(b, b.show.ready, () => { const s = b.shot; if (!s?.startsWith('face')) return; const c = b.eye.cam, F = s.at(-1) === 'p' ? b.A : b.B; f.set(0, 0, 1).applyQuaternion(F.rig.q.head); r.set(1, 0, 0).applyQuaternion(c.quaternion); (look[s] ||= []).push(f.dot(r)); (x[s] ||= []).push((1 + v.copy(F.rig.anchor.head).project(c).x) / 2); });
    const mid = (L) => L[L.length >> 1], why = `${p} against ${o}, ${w}x${h}`, [a, c] = [mid(look['face f']), mid(look['face p'])]; assert.ok(a * c < 0 && Math.min(Math.abs(a), Math.abs(c)) > 0.12, `${why}: ${a.toFixed(2)} and ${c.toFixed(2)}`); if (w > h) assert.ok(mid(x['face f']) < 0.46 && mid(x['face p']) > 0.54, `${why}: ${mid(x['face f']).toFixed(2)} and ${mid(x['face p']).toFixed(2)}`);
  }
});

test('the wall behind a face has the name of that face', () => {
  globalThis.Image ??= class { set src(_) {} }; const said = [], boards = { pair(p, f) { this.p = p; this.f = f; }, say: (...a) => said.push(a) };
  const b = bout('p_nino', 'notaio', { boards }); b.warm()(); b.marquee(); assert.ok(boards.f, 'they know the pair of tonight'); b.intro(quiet, true); let n = 0, shot = ''; run(b, b.show.ready, () => { if (b.shot === shot) return; shot = b.shot; if (shot.startsWith('face')) { n++; const s = said.at(-1), who = shot.at(-1); assert.equal(s[0], who === 'p' ? 'FERRARO' : (foe('notaio').last || foe('notaio').nick).toUpperCase()); assert.equal(s[4], true, 'at once, with the cut'); if (who === 'f') assert.equal(s[1], foe('notaio').record); } }); assert.equal(n, 2);
});

test('a hall that has just seen a fight shows the pair of tonight, not the round of before', () => {
  globalThis.Image ??= class { set src(_) {} }; const W = Object.assign(Object.create(Boards.prototype), { draw() {}, look: {}, page: 3, hold: 5, u: { uPage: { value: 2.4 }, uT: { value: 0 }, uDim: { value: 1 } } }), b = bout('p_nino', 'notaio', { boards: W });
  b.marquee(); assert.deepEqual([W.page, W.u.uPage.value], [0, 0]); for (let i = 0; i < 180; i++) W.update(DT, 1); assert.equal(W.u.uPage.value, 0, 'and it stays while they walk'); W.say('ROUND 1', 'A', '', '', true); W.pair(W.p, W.f); assert.equal(W.page, 1, 'a picture that comes late does not turn the page');
});

test('one lamp in the dark: whoever is near is lit from all around as well; the less his skin gives back the more a small light on his skin alone makes up for it, and the lamp is never stronger than in a fight, or white trunks burn; the hall keeps its dark, and afterwards all is as before', async () => {
  for (const id of ['baobab', 'eclissi', 'altopiano', 'cemento']) { const b = bout('p_nino', id), top = { fill: 0, tone: 0 }, of = back(rgb(id)); b.warm()(); b.intro(quiet, true); run(b, b.show.ready, () => { const F = b.arena.focus; if (b.shot === 'face f') { for (const k in top) top[k] = Math.max(top[k], F[k]); assert.equal(F.skin, b.B.skinMat.userData.u.uLit, 'the skin that gets it is that of whoever is in the picture'); } });
    const got = of * (1 + top.tone); assert.ok(top.fill > 0.4 && top.fill < 0.6, `${id}: ${top.fill}`); assert.ok(got > 0.1199, `${id} gives back ${got.toFixed(3)}: his face is a black shape`); assert.ok(id === 'cemento' ? top.tone === 0 : top.tone > 1, `${id}: ${top.tone}`);
    run(b, 1); assert.equal(b.arena.focus.fill, undefined, 'a fight has the lamps of a fight'); }
  const u = (...k) => ({ material: { uniforms: Object.fromEntries(k.map((x) => [x, { value: 0 }])) } }), A = Object.assign(Object.create(Arena.prototype), { t: 0, dim: 1, dimTo: 1, one: 0, oneTo: 0, side: 1, set: u('uDim', 'uGlow'), air: u('uT', 'uDim', 'uPx'), key: {}, rimA: {}, rimB: {}, hemi: {}, base: { key: 100, a: 1, b: 1, h: 1 }, glows: [], stage: { sh: 1 }, rig: new THREE.Group(), group: new THREE.Group(), A: {}, beam: new Beams([{ at: [0, 6, 1], to: [0, 0, 0], r: 0.8, color: '#ffeecc', k: 0.2 }]) });
  const at = (sec, focus) => { for (let i = 0; i < sec * 60; i++) A.update(DT, 0.4, focus, 1); return [A.key.intensity, A.hemi.intensity, A.set.material.uniforms.uDim.value]; }, was = at(1, { x: 0, z: 0 }), one = { value: 0 }, two = { value: 0 }, near = (skin) => ({ x: 0, z: 0, side: 1, fill: 0.45, tone: 1.4, skin }); A.lights(0.12, 3); A.lone(1, 5, 0.05);
  const bare = at(3, { x: 0, z: 0, side: 1, fill: 0, tone: 0, skin: null }), full = at(1, near(one)); assert.ok(Math.abs(full[0] - bare[0]) < 1e-3 * bare[0] && full[1] > bare[1] * 2.5 && Math.abs(full[2] - bare[2]) < 1e-3, `${bare} and then ${full}`); assert.ok(Math.abs(one.value - 1.4) < 1e-3, `his skin: ${one.value}`);
  at(DT, near(two)); assert.ok(one.value === 0 && two.value > 1.3, 'one skin at a time'); A.leave(); assert.equal(two.value, 0, 'left in the middle of the show'); at(DT, near(two)); assert.ok(two.value > 1.3);
  A.lights(1, 4); A.lone(0, 4); at(DT, near(two)); assert.equal(two.value, 0, 'with the lamps of a fight his skin is his own'); at(4, { x: 0, z: 0 }).forEach((x, i) => assert.ok(Math.abs(x - was[i]) < 1e-3 * Math.max(1, was[i])));
});

/** The eye from the nearest part of somebody, in metres from his skin. */
const seg = (e, a, b) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, e.clone().sub(a).dot(d) / Math.max(1e-6, d.lengthSq()))); return a.clone().addScaledVector(d, t).distanceTo(e); };
const skin = (e, F) => { const P = F.rig.p; return Math.min(seg(e, P.pelvis, P.neck || P.chest) - 0.16, e.distanceTo(F.rig.anchor.head) - 0.12, ...['L', 'R'].flatMap((s) => [seg(e, P['arm' + s], P['fore' + s]) - 0.06, seg(e, P['fore' + s], P['hand' + s]) - 0.05, e.distanceTo(P['hand' + s]) - 0.10])); };
/** What changes from one picture to the next: the eye, and the two of them. */
const jumps = (b, sec, each = quiet) => { const L = []; let cam = null, was = null; run(b, sec, (_, i) => { const e = b.eye.cam.position, now = [b.A, b.B].map((F) => F.rig.p.pelvis.clone()), J = []; if (cam && cam.distanceTo(e) > 0.35) J.push('eye'); if (was) now.forEach((q, k) => { if (Math.hypot(q.x - was[k].x, q.z - was[k].z) > 0.12) J.push('pf'[k]); }); if (J.length) L.push([i, J.join(' ')]); cam = e.clone(); was = now; each(i, J); }); return L; };

test('a decision on points: the cut and the places of the two of them change in one picture; the one who has won has his arms up already, his face free and both feet still', () => {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    for (const [p, f] of [['p_nino', 'notaio'], ['gru', 'talpa']]) {
      const b = fight(p, f, { w, h }), why = `${p}, ${w}x${h}`; b.match.finish('p', 'PUNTI'); let cut = -1, shoe = null; const r = b.A.rig, L = jumps(b, 4, (i, J) => { if (J.includes('eye') && cut < 0) { cut = i; shoe = ['L', 'R'].map((s) => ({ ...r.plant[s] })); for (const s of 'LR') assert.ok(r.p['hand' + s].y > r.anchor.head.y, `${why}: his arms are up in the first picture`); } if (cut < 0) return; for (const s of 'LR') assert.ok(r.anchor['fist' + s].distanceTo(r.anchor.head) > 0.14 * r.scale, `${why}: a glove over his face ${((i - cut) / 60).toFixed(2)} s after the cut`); if (i < cut + 90) ['L', 'R'].forEach((s, k) => assert.ok(Math.hypot(r.plant[s].x - shoe[k].x, r.plant[s].z - shoe[k].z) < 0.004, `${why}: a shoe slides`)); });
      assert.equal(L.length, 1, `${why}: ${JSON.stringify(L)}`); assert.match(L[0][1], /eye/);
    }
    const b = fight('p_nino', 'notaio', { w, h }); b.match.finish('f', 'PUNTI'); const L = jumps(b, 5).filter(([, j]) => j !== 'eye'); for (const [i, j] of L) assert.match(j, /eye/, `lost, ${w}x${h}: in picture ${i} somebody jumps and the picture stays: ${j}`);
  }
});

test('after a knockout won the eye goes to the winner with a cut: at no time does it fly through him', () => {
  let n = 0; for (const [f, type, side, x, z, yaw] of [['metronomo', 'hook', 'L', 0.9, -0.8, 1.1], ['talpa', 'straight', 'R', -1.2, 0.6, 2.7], ['baobab', 'upper', 'R', 0.2, 1.3, -1.5], ['gru', 'body', 'L', -0.4, -1.1, 0.2]]) {
    const b = fight('p_nino', f, { x, z, yaw, gap: 1.05 }), m = b.match; m.rescue = false; m.f.hp = m.f.cap = 1; m.punch(type, side); let over = 0; run(b, 24, () => { const C = m.count; if (C && !C.up && C.who === 'f') C.at = 99; if (b.mode !== 'over') return; if (++over > 60) return false; const d = skin(b.eye.cam.position, b.A); assert.ok(d > 0.5, `${f}, ${type} ${side}: ${d.toFixed(2)} m from the winner, ${(over / 60).toFixed(2)} s after the end`); }); if (over > 50) n++;
  } assert.ok(n >= 3, `${n} knockouts seen to the end`);
});

test('a finishing move on a wide screen: neither head goes under the two life bars', async () => {
  const { FINISHERS } = await src('specials.js');
  for (const id in FINISHERS) for (const [f, x, z, yaw] of [['metronomo', 0, 0, 0], ['gru', -1.5, 0.9, 3]]) {
    const b = fight('p_nino', f, { w: 844, h: 390, x, z, yaw }), m = b.match, under = { p: 0, f: 0 }; let n = 0; m.p.finish = id; m.p.grit = 100; m.f.hp = m.f.max * 0.2; m.f.stun = 1.5; m.special();
    run(b, 5, () => { const C = b.cine; if (C?.k !== 'finish') return n > 5 ? false : undefined; n++; const c = b.eye.cam; c.updateMatrixWorld(); for (const [w, F] of [['p', b.A], ['f', b.B]]) { v.copy(F.rig.anchor.head); v.y += 0.13; v.project(c); if (v.z < 1 && C.shot !== 1 && (1 - v.y) / 2 * 390 < 50) under[w]++; } });
    if (n) for (const w of 'pf') assert.ok(under[w] < 0.12 * n, `${id} on ${f}: the head of ${w} is under them in ${under[w]} pictures of ${n}`);
  }
});

/** The camera of the scene of the signature punch, u from 0 to 1 in its first 1.1 s: low, past the flank of the other one, then round him and nearer, up at whoever throws it; turned until the two heads, shoulders and all, are the same way from the middle, and as wide as they need. from: the way of the two of them when it has begun. Where it is, where it looks, its lens. */
function low(b, from, u) {
  const mix = (a, z, k) => a + (z - a) * k, c = b.c, wide = b.stage.aspect, sd = b.match.p.south ? -1 : 1, B = b.A.rig.anchor.body, [r, r1, side, turn, q, lens] = wide > 1.6 ? [2.25, 1.95, 0.42, 0.16, 0.30, 46] : [2.90, 2.35, 0.40, 0.22, 0.42, 60], a = from + sd * (Math.PI / 2 + side - turn * u), d = mix(r, r1, u), at = new V(c.x + Math.sin(a) * d, mix(0.66, 1.06, u), c.z + Math.cos(a) * d);
  const to = new V(mix(c.x + Math.sin(c.yaw) * 0.10, B.x, q), mix(1.06, 1.38, u), mix(c.z + Math.cos(c.yaw) * 0.10, B.z, q)), far = Math.hypot(to.x - at.x, to.z - at.z), heads = [b.A, b.B].map((F) => F.rig.anchor.head), [m, h] = heads.map((g) => ({ a: Math.atan2(g.x - at.x, g.z - at.z), w: Math.asin(0.25 / Math.hypot(g.x - at.x, g.z - at.z)) }));
  const t = Math.atan2(Math.sin(h.a - m.a), Math.cos(h.a - m.a)), mid = m.a + (t + Math.sign(t) * (h.w - m.w)) / 2, f = Math.min(lens + 16, Math.max(lens, (Math.atan(Math.tan((Math.abs(t) + m.w + h.w) / 2) / wide) * 360) / Math.PI)); to.x = at.x + Math.sin(mid) * far; to.z = at.z + Math.cos(mid) * far; return [at, to, f + upright(at, to, f, heads)]; // a head that breathes over the bars tilts it a little
}
test('the scene of the signature punch in the career, picture by picture: where the camera is, where it looks and how wide, when it begins and when it ends; the hall steps back for a second and a half', () => {
  const same = (p, q, why) => assert.ok(p.distanceTo(q) < 1e-9, `${why}: ${p.toArray()} and not ${q.toArray()}`);
  for (const [p, f, w, h, x = 0] of [['p_nino', 'notaio', 390, 844], ['p_nino', 'notaio', 844, 390], ['specchio', 'gru', 390, 844, 0.5], ['nodo', 'talpa', 844, 390]]) {
    const b = fight(p, f, { w, h, x, yaw: 0.4 }), m = b.match, hall = [], { aim, cut } = b.eye; let from = null, cuts = 0, n = 0, seen = 0;
    b.arena.lights = (k) => hall.push([n, k]); b.eye.cut = function () { cuts++; return cut.call(this); }; b.eye.aim = function (at, to, fov, roll) { if (b.cine?.k === 'special') { const why = `${p} against ${f}, ${w}x${h}, picture ${n}`, [i, l, z] = low(b, (from ??= b.c.yaw), Math.min(1, b.cine.t / 1.1)); same(at, i, `${why}, where it is`); same(to, l, `${why}, where it looks`); assert.ok(Math.abs(fov - z) < 1e-9, `${why}, its lens: ${fov} and not ${z}`); assert.equal(roll, m.p.south ? 0.05 : -0.05, why); } return aim.call(this, at, to, fov, roll); };
    m.p.grit = 100; m.special(); run(b, 3.4, (_, i) => { n = i + 1; if (b.cine?.k === 'special') seen++; }); assert.equal(seen, 110, `${p}, ${w}x${h}: the pictures that it lasts`); assert.equal(cuts, 2, 'in and home'); assert.deepEqual(hall.map(([, k]) => k), [0.74, 1]); assert.ok(hall[0][0] === 0 && Math.abs(hall[1][0] - 90) <= 1, `the hall: ${hall}`);
  }
});

test('in the corner she has her hands in bandages; the gym has its trainer back with the pads on', async () => {
  const asked = [], C = Object.assign(man('ada'), { hands(k) { asked.push(k); return this; } }), b = bout('p_nino', 'notaio', { C }); b.warm()(); assert.equal(asked.at(-1), 'wraps', 'before the bell'); b.host = null; b.fx = Object.assign(Object.create(fx), { dispose() {} }); b.lent = true; b.dispose(); assert.equal(asked.at(-1), 'gloves');
});

test('on the way down whoever covers a piece of the ring is a dark shape, because he has his back to us; whoever is on the other side has his face, and from inside the ring everybody has', () => {
  const rule = readFileSync(new URL('../web/src/crowd.js', import.meta.url), 'utf8').match(/vOn = clamp\(uOn \+ iPos\.z, 0\.0, 1\.0\) \* ([^;]+);/)[1].replace(/\b(to|iPos)\.xz/g, '$1');
  const lit = new Function('to, iPos', `const dot = (a, b) => a[0] * b[0] + a[1] * b[1], length = (a) => Math.hypot(...a), smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; return ${rule};`);
  const H = ARENAS.mercato, C = new Crowd(null, { ...H.crowd, wash: H.wash }); H.fill(C);
  for (const [w, h] of [[390, 844], [320, 568], [844, 390], [820, 1180]]) for (const big of [false, true]) {
    const b = bout('p_nino', 'volpe', { w, h }), dark = new Set(); b.warm()(); b.intro(quiet, big); run(b, b.show.ready, () => {
      const E = b.eye.cam.position, inside = Math.max(Math.abs(E.x), Math.abs(E.z)) < 3; for (const q of C.at) {
        const [x, , z] = q, X = x - E.x, Z = z - E.z, D = Math.hypot(X, Z), v = lit([-X / D, -Z / D], [x, z]), before = -(x * X + z * Z) / D, aside = Math.abs(x * Z - z * X) / D, at = `${w}x${h}, ${big ? 'a great evening' : 'an evening'}, ${b.t.toFixed(2)} s, at ${x.toFixed(1)}, ${z.toFixed(1)}`;
        if (before > 0 && aside < 2.5) { dark.add(q); assert.ok(v < 0.101, `his face is seen, ${at}: ${v}`); } else if (inside || x * E.x + z * E.z < 0) assert.equal(v, 1, `he has no face, ${at}`); } });
    assert.ok(big ? !dark.size : dark.size > 3, `${w}x${h}: ${dark.size} people`);
  }
});

test('in no hall does anything stand before the lens on its way down: no column between it and the ring, and a lamp nearer than two metres or a flag nearer than three only touches an edge of the picture', () => {
  const none = new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : none), set: () => true, apply: () => none, construct: () => none }), eyes = [], page = globalThis.document, q = new THREE.Vector4(), ray = new THREE.Ray(), hit = new V(); let halls = 0, cloth = 0;
  for (const [w, h] of [[390, 844], [320, 568], [820, 1180], [768, 1024], [673, 841], [1000, 1000], [1000, 820], [1024, 768], [1180, 820], [844, 390], [932, 430]]) {
    const b = bout('p_nino', 'volpe', { w, h }); b.warm()(); b.intro(quiet); run(b, 3, (o, i) => {
      if (i % 5) return; const c = b.eye.cam, see = []; c.updateMatrixWorld(); const p = c.position.clone(), m = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (!(i % 10)) for (const u of [...[-3, 0, 3].flatMap((x) => [-3, 0, 3].map((z) => new V(x, 0.02, z))), ...[b.A, b.B].map((f) => f.rig.anchor.head.clone())]) { q.set(u.x, u.y, u.z, 1).applyMatrix4(m); if (q.w > 0 && Math.abs(q.x) < q.w && Math.abs(q.y) < q.w) see.push([u, new THREE.Box3().setFromPoints([p, u])]); }
      eyes.push({ at: `${w}x${h}, ${b.t.toFixed(2)} s`, p, m, see }); });
  }
  for (const [id, A] of Object.entries(ARENAS)) {
    if (!A.side) continue; const kit = new Kit(), L = [], walls = [], hung = (m) => { const a = m.geometry?.attributes, p = a?.sway && a.position; if (p) for (let i = 0; i < p.count; i++) L.push([p.getX(i), p.getY(i), p.getZ(i), 3, 'flag']); return m; }; globalThis.document = { createElement: () => ({ getContext: () => none }) }; try { A.build(kit, hung, A.paint); } finally { globalThis.document = page; }
    const { P, G, I } = kit; cloth += L.length; for (let i = 0; i < G.length; i++) if (G[i]) L.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], 2, 'lamp']); halls++;
    for (let i = 0; i < I.length; i += 3) { const T = [0, 1, 2].map((j) => new V().fromArray(P, I[i + j] * 3)), out = T.map((t) => Math.max(Math.abs(t.x), Math.abs(t.z))), top = Math.max(...T.map((t) => t.y)); if (top > 0.3 && Math.min(...out) < 10 && (top > 2 || Math.max(...out) > 3.7)) walls.push([T, new THREE.Box3().setFromPoints(T)]); } // all that is not the ring, nor so far that it can only be behind
    for (const { at, p, m, see } of eyes) {
      for (const [x, y, z, near, what] of L) { if (Math.hypot(x - p.x, y - p.y, z - p.z) > near) continue; q.set(x, y, z, 1).applyMatrix4(m); assert.ok(q.w < 0 || Math.abs(q.x) > q.w || Math.abs(q.y) > q.w || Math.max(Math.abs(q.x), Math.abs(q.y)) > 0.66 * q.w, `${id}, ${at}: a ${what} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)} hides the ring`); }
      const hid = see.filter(([u, box]) => { ray.set(p, v.subVectors(u, p).normalize()); const far = p.distanceTo(u) - 0.2; return walls.some(([T, B]) => box.intersectsBox(B) && ray.intersectTriangle(...T, false, hit) && hit.distanceTo(p) < far); }); assert.ok(!hid.length, `${id}, ${at}: something hides ${hid.length} of ${see.length} points of the ring`);
    }
  }
  assert.ok(halls > 14, `${halls} halls`); assert.ok(cloth > 1000, `${cloth} corners of flags`);
});
