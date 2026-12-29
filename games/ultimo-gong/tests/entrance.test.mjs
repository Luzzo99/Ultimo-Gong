// The way to the ring, and the life of whoever stands still, without pictures: the real bout in a hall made of nothing. They come in and stop exactly where the rules want them, one touch leaves it all,
// the great evenings are the ones of the list, the eye never goes through anybody; and on the stool, after the last bell, nobody is a statue and nobody has a tic.
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { body } from './shadow.mjs';
const THREE = await import('three'), { Animator } = await import('../web/src/anim.js'), { Bout, Eye } = await import('../web/src/bout.js'), { Still } = await import('../web/src/still.js'), { Arena, HALF } = await import('../web/src/arena.js'), { Beams } = await import('../web/src/venue.js');
const { bigFight, metBefore, RingApp } = await import('../web/src/app-ring.js'), { foe, FOES } = await import('../web/src/roster.js'), { card, STOPS } = await import('../web/src/world.js'), { DIVISIONS } = await import('../web/src/divisions.js'), { CH } = await import('../web/src/rig.js'), { POSE } = await import('../web/src/poses.js');
await (await import('../web/src/more.js')).bring(); // the smallest and the biggest are in the second half of the list

const SOUTH = new Set(['specchio', 'nodo']), LOOK = { gloves: { main: '#cc2211' } }, nothing = new Proxy({}, { get: () => () => {} }), wrap = (a) => (Math.atan2(Math.sin(a), Math.cos(a)) * 180) / Math.PI, turned = (a, b) => (2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180) / Math.PI, turnedBy = (a, b) => (2 * Math.asin(Math.min(1, a.distanceTo(b) / 2)) * 180) / Math.PI;
const frozen = (o) => { for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') frozen(o[k]); return Object.freeze(o); };
/** The skin is made of ice: whoever wrote on it would be heard. */
const man = (id) => Object.assign(body(id), { group: new THREE.Group(), look: LOOK, skinMat: frozen({ map: { image: [3, 1, 4] }, userData: { u: { uSweat: { value: 0.7 }, uFlush: { value: 0.2 } } } }) });
/** The bout of the game between two of the roster. log: what it has said to the game and to the lamps. */
function bout(p, f, { w = 390, h = 844, seed = 3 } = {}) {
  const A = man(p), log = [], arena = { A: { sat: 1, ring: { words: ['A', 'B'] } }, crowd: { cheer() {} }, boards: null, dim: 1, lights: (...a) => log.push(['lights', a[0]]), lone: (...a) => log.push(['lone', a[0]]), frenzy() {}, clear() {}, enter() {}, update(dt, yaw, focus) { this.focus = { x: focus.x, z: focus.z }; } };
  const b = new Bout({ host: { scene: new THREE.Scene(), A, a: new Animator(A, { south: SOUTH.has(p), style: p, seed: 1 }), fx: nothing, eye: new Eye(w / h) }, body: man(f), second: man('ada'), stage: { aspect: w / h, tier: 1, fx: { soft: 0 } }, arena,
    foe: { ...foe(f), south: SOUTH.has(f), look: LOOK }, player: { id: p, look: LOOK, name: 'Nino Ferraro', south: SOUTH.has(p), stats: { power: 3, speed: 3, wind: 3, chin: 3 }, perks: [] }, set: {}, seed, on: (e) => log.push([e.ev, e.who]) });
  return Object.assign(b, { bodyFx() {}, glow() {}, log });
}
const DT = 1 / 60, run = (b, sec, each) => { for (let i = 0; i < Math.round(sec / DT); i++) { b.update(DT); if (each && each(b) === false) return; } };
/** The way to the ring from the first picture to the bell and a second after it. */
function evening(p, f, big, each, o) { const b = bout(p, f, o); b.warm()(); b.log.length = 0; b.intro(() => { b.rung = b.t; b.fight(); b.match.ai.wait = 99; }, big); run(b, b.show.ready + 2.5, each); return b; }
const PAIRS = [['talpa', 'gru'], ['gru', 'colibri'], ['nodo', 'specchio'], ['p_nino', 'notaio']], NIGHTS = PAIRS.flatMap(([p, f]) => [[p, f, false], [p, f, true]]), tag = (p, f, big) => `${p} against ${f}, ${big ? 'a great evening' : 'an evening like any other'}`;
/** Both at the places of the rules, in guard, and nothing of the walk left on them. */
const free = (b, why) => { for (const [an, m] of [[b.a, b.match.p], [b.b, b.match.f]]) { assert.ok(Math.hypot(an.base.x - m.x, an.base.z - m.z) < 0.01 && Math.abs(wrap(an.base.yaw - m.yaw)) < 1, `${why}: at his place`); assert.equal(an.hold, null, `${why}: no pose is held`); for (const [o, k] of [[an, 'walk'], [an.rig, 'solve']]) assert.ok(!Object.hasOwn(o, k), `${why}: ${k} is his own again`); } assert.ok(!b.show.p.live && !b.show.f.live, why); };
/** How he stands now, against how he stands in his guard when nothing has happened to him for a second: the farther of head, gloves and hips, in metres. */
const guard = (b) => { const see = () => [b.a, b.b].map((an) => ['head', 'handL', 'handR', 'pelvis'].map((n) => an.rig.p[n].clone())), now = see(); return () => { const then = see(); return Math.max(...now.flatMap((L, i) => L.map((v, j) => v.distanceTo(then[i][j])))); }; };

test('they come out of their corners and stop where the rules have put them, to the hair, before the camera comes to them', () => {
  for (const [p, f, big] of NIGHTS) {
    const b = bout(p, f), at = {}; b.intro(() => {}, big); const why = tag(p, f, big), S = b.show;
    for (const [an, i] of [[b.a, 1], [b.b, -1]]) { assert.ok(Math.hypot(an.base.x - 2.42 * i, an.base.z - 2.42 * i) < 0.25, `${why}: he begins in his corner`); }
    for (const w of 'pf') { const act = S[w], end = act.end; act.end = function (cut) { if (this.live) { const a = this.r.a, m = b.match[w]; at[w] = { t: b.t, cut: !!cut, off: Math.hypot(a.base.x - m.x, a.base.z - m.z), yaw: Math.abs(wrap(a.base.yaw - m.yaw)), feet: ['L', 'R'].map((s) => { const q = a.ideal(s, m.x, m.z, m.yaw), P = a.rig.plant[s]; return [Math.hypot(P.x - q.x, P.z - q.z), Math.abs(wrap(P.yaw - q.yaw))]; }) }; } end.call(this, cut); }; }
    run(b, S.ready); for (const w of 'pf') { const q = at[w]; assert.ok(q && !q.cut, `${why}: ${w} arrives on his own legs`); assert.ok(q.off < 0.01, `${why}: ${(q.off * 100).toFixed(2)} cm from his place`); assert.ok(q.yaw < 1, `${why}: turned by ${q.yaw.toFixed(2)}°`); for (const [d, y] of q.feet) assert.ok(d < 0.01 && y < 1, `${why}: a foot ${(d * 100).toFixed(1)} cm and ${y.toFixed(1)}° from its place`); }
    assert.ok(big ? at.f.t < 3.9 && at.p.t < 9.7 : at.f.t < 3.1 && at.p.t < 3.15, `${why}: in guard at ${at.f.t.toFixed(2)} and ${at.p.t.toFixed(2)}`); free(b, why);
  }
});

test('they walk: no shoe slides, none goes through the canvas, no joint jumps, not even when the fight takes them over; and they keep clear of the ropes and of each other', () => {
  for (const [p, f, big] of NIGHTS) {
    const why = tag(p, f, big), last = new Map(), shoe = {}; let steps = 0;
    const b = evening(p, f, big, (b) => {
      assert.ok(Math.hypot(b.A.rig.p.pelvis.x - b.B.rig.p.pelvis.x, b.A.rig.p.pelvis.z - b.B.rig.p.pelvis.z) > 1.2, `${why}: one inside the other`); if (b.mode !== 'intro') return false;
      for (const [w, an] of [['p', b.a], ['f', b.b]]) {
        const r = an.rig, act = b.show[w], was = last.get(an), now = {}, at = `${why}: ${w} at ${b.t.toFixed(2)}`;
        for (const k in r.q) { const q = r.q[k], P = r.p[k]; assert.ok(Number.isFinite(q.w + P.x + P.y + P.z), `${at}, ${k}`); assert.ok(Math.max(Math.abs(P.x), Math.abs(P.z)) < HALF - 0.1, `${at}: ${k} in the ropes`); now[k] = [q.clone(), P.clone()]; if (!was) continue;
          const d = turned(was[k][0], q); assert.ok(d < (act.live ? 26 : 5.5), `${at}: ${k} turns ${d.toFixed(1)}° in one picture`); if (!act.live) assert.ok(was[k][1].distanceTo(P) < 0.025, `${at}: ${k} moves ${(was[k][1].distanceTo(P) * 100).toFixed(1)} cm in one picture`); }
        last.set(an, now); for (const s of 'LR') assert.ok(r.sole(s) > -0.008, `${at}: a sole ${(r.sole(s) * -1000).toFixed(0)} mm under the canvas`);
        if (act.live) for (const c of 'LR') { const o = act.S.foot[c], s = an.g > 0 ? c : c === 'L' ? 'R' : 'L', q = r.plant[s], z = shoe[w + c], flat = !o.air && Math.abs(o.pitch) < 1e-6; if (flat && z?.flat) assert.ok(Math.hypot(q.x - z.x, q.z - z.z) < 0.0005, `${at}: a shoe slides`); if (z && !z.flat && flat) steps++; shoe[w + c] = { x: q.x, z: q.z, flat }; }
      }
    });
    assert.ok(steps >= 8, `${why}: ${steps} steps between the two of them`); assert.ok(b.log.filter((x) => x[0] === 'foot').length >= 8, 'and they are heard');
  }
});

test('an evening like any other lasts as long as it did, a great one six seconds more at most, and everybody is called in his turn', () => {
  const heard = (b) => b.log.filter(([e]) => ['enter', 'faceoff', 'ready?', 'roar'].includes(e)).map(([e, w]) => (e === 'roar' || e === 'ready?' ? e : `${e} ${w}`)), a = evening('p_nino', 'notaio', false), b = evening('p_nino', 'notaio', true);
  assert.ok(Math.abs(a.rung - 6.9) < 0.03, `the bell at ${a.rung.toFixed(2)}`); assert.ok(b.rung - 6.9 < 6 && b.rung > 10, `on a great evening at ${b.rung.toFixed(2)}`);
  assert.deepEqual(heard(a), ['faceoff f', 'ready?']); assert.deepEqual(heard(b), ['enter f', 'enter p', 'roar', 'faceoff f', 'faceoff p', 'ready?']);
  assert.deepEqual(a.log.filter(([e]) => e === 'lone'), [], 'the lone lamp is for the great ones'); const L = b.log.filter(([e]) => e === 'lone' || e === 'lights').map((x) => x.join(' ')); assert.equal(L[0], 'lights 0.12'); assert.deepEqual(L.slice(-2), ['lights 1', 'lone 0'], 'and before the bell the hall is lit again'); assert.ok(b.match.phase === 'fight' && b.mode === 'fight');
});

test('one touch leaves it all, at any moment: both at their places, the lamps of a fight, nothing left on them, and then the bell as ever', () => {
  for (const [p, f] of [['p_nino', 'notaio'], ['talpa', 'gru'], ['nodo', 'specchio']]) for (const [big, when] of [[true, [0.5, 2, 4, 7]], [false, [0.5, 2, 4]]]) for (const at of when) {
    const b = bout(p, f), why = `${tag(p, f, big)}, a touch at ${at}`, style = [b.a.style, b.b.style]; let rung = 0; b.warm()(); b.log.length = 0; b.intro(() => { rung = b.t; b.fight(); b.match.ai.wait = 99; }, big);
    run(b, 0.3); assert.equal(b.skip(), false, 'not in the first moments: it may be the touch that has begun the fight'); assert.ok(b.show.p.live); run(b, at - 0.3); assert.equal(b.skip(), true, why); free(b, why); assert.equal(b.t, b.show.ready, why); assert.deepEqual([b.a.style, b.b.style].map((s, i) => s === style[i]), [true, true], `${why}: his own way of standing`);
    b.update(DT); free(b, why); assert.equal(b.log.filter(([e]) => e === 'ready?').length, 1, why); const off = guard(b);
    if (big) assert.deepEqual(b.log.filter(([e]) => e === 'lone' || e === 'lights').slice(-2), [['lights', 1], ['lone', 0]], why); run(b, 1); const d = off(); assert.ok(d < 0.10, `${why}: in guard at once, ${(d * 100).toFixed(0)} cm from it`); run(b, 0.6); assert.ok(Math.abs(rung - b.show.ready - 1.5) < 0.05, `${why}: the bell`); assert.equal(b.mode, 'fight');
  }
});

test('whoever comes back late to a fight with a friend finds it as it is: no show, both at their places', () => {
  const b = bout('p_nino', 'metronomo'); let rung = false; b.warm()(); b.intro(() => { rung = true; }); b.t = 7; b.update(DT); assert.ok(rung); free(b, 'late');
});

test('the rehearsal under the poster leaves no trace, and a round that nobody walks into (the gym) goes on without a show', () => {
  const b = bout('p_nino', 'gru'), n = b.scene.children.length, pose = b.a.P.slice(); b.warm()(); free(b, 'after the rehearsal'); assert.equal(b.scene.children.length, n); assert.ok(b.a.P.every(Number.isFinite) && pose.length === b.a.P.length); for (const an of [b.a, b.b]) assert.ok(!an.fall && !an.hold && an.offT >= 0);
  const g = bout('p_nino', 'metronomo'); g.match.stand(1.7); g.settle(); g.fight(); g.match.ai.wait = 99; run(g, 1); assert.equal(g.show, undefined); assert.equal(g.mode, 'fight');
});

test('what he brings from the fight before is still on him: the walk does not touch his skin, his sweat or his strength', () => {
  const b = bout('p_nino', 'notaio'); b.sweat = { p: 0.81, f: 0.43 }; b.match.p.hp = 37; const skin = JSON.stringify(b.A.skinMat); b.warm()(); b.intro(() => { b.fight(); b.match.ai.wait = 99; }, true); run(b, 5); b.skip(); run(b, 1.6);
  assert.equal(JSON.stringify(b.A.skinMat), skin); assert.deepEqual(b.sweat, { p: 0.81, f: 0.43 }); assert.equal(b.match.p.hp, 37);
});

/** How far the eye is from the nearest rope and from the nearest post. */
const strings = (e) => { let rope = 9, post = 9; for (const y of [0.42, 0.74, 1.06, 1.38]) for (const [u, v] of [[e.x, e.z], [e.z, e.x]]) for (const s of [HALF + 0.02, -HALF - 0.02]) rope = Math.min(rope, Math.hypot(v - s, e.y - y, Math.max(0, Math.abs(u) - HALF))); for (const x of [3.32, -3.32]) for (const z of [3.32, -3.32]) post = Math.min(post, Math.hypot(e.x - x, e.z - z, Math.max(0, e.y - 1.65))); return [rope, post]; };
test('the eye goes through nobody, no rope and no post, and whoever is shown is in the picture, on a tall screen and on a wide one', () => {
  const v = new THREE.Vector3(), seen = (cam, P) => { v.copy(P).project(cam); return v.z < 1 ? [v.x, v.y] : [9, 9]; };
  for (const [p, f, big] of NIGHTS) for (const [w, h] of [[390, 844], [844, 390]]) evening(p, f, big, (b) => {
    if (b.mode !== 'intro' || b.t >= b.show.ready) return false; const cam = b.eye.cam, e = cam.position, why = `${tag(p, f, big)}, ${w}x${h}, ${b.shot} at ${b.t.toFixed(2)}`, [rope, post] = strings(e);
    for (const X of [b.A, b.B]) for (const k in X.rig.p) assert.ok(e.distanceTo(X.rig.p[k]) > 0.55, `${why}: ${e.distanceTo(X.rig.p[k]).toFixed(2)} m from ${k}`);
    assert.ok(rope > 0.35 && post > 0.35, `${why}: ${rope.toFixed(2)} m from a rope, ${post.toFixed(2)} from a post`); if (big) assert.ok(Math.max(Math.abs(e.x), Math.abs(e.z)) < HALF - 0.3, `${why}: outside the ring`);
    const who = b.shot === 'flight' ? 'pf' : b.shot.at(-1); for (const x of who) { const r = b.who(x).F.rig, a = seen(cam, r.p.head), c = seen(cam, r.p.pelvis); assert.ok(Math.abs(a[0]) < 0.92 && Math.abs(a[1]) < 0.92, `${why}: the head of ${x} at ${a.map((n) => n.toFixed(2))}`); if (!b.shot.startsWith('face')) assert.ok(Math.abs(c[0]) < 0.98, `${why}: the body of ${x} at ${c[0].toFixed(2)}`); }
    if (big) { const q = b.who(b.shot.at(-1)).an.base; assert.ok(Math.hypot(b.arena.focus.x - q.x, b.arena.focus.z - q.z) < 0.02, `${why}: the lamp is on him`); }
  }, { w, h });
});

test('the great evenings: belts, defences, legends, the last of a cup and of a season, the champions of the divisions; and only the first time', () => {
  const of = (p) => ({ stop: p, step: 0, of: p.kind === 'cup' ? 3 : 1 }), bosses = new Set(DIVISIONS.map((d) => d.boss)), great = (p) => ['title', 'defence', 'legend'].includes(p.kind) || bosses.has(p.id), F = FOES[0]; let n = 0;
  for (const p of STOPS) { const c = of(p); assert.equal(bigFight(c, F), great(p), `${p.id}, a ${p.kind}`); if (p.kind === 'cup') { assert.equal(bigFight({ ...c, step: 2 }, F), true, `${p.id}: the final`); assert.equal(bigFight({ ...c, step: 1 }, F), great(p), `${p.id}: not the one before`); } if (great(p)) n++; for (const no of [{ net: {} }, { free: true }]) assert.equal(bigFight({ ...c, step: 2, ...no }, F), false, `${p.id}: never against a friend, never in a free fight`); }
  assert.ok(n >= 6 && n < STOPS.length / 2, `${n} of ${STOPS.length}`); assert.equal(bigFight({ season: 2, last: true }, F), true); assert.equal(bigFight({ season: 2, last: false }, F), false); for (const x of FOES) assert.equal(bigFight(null, x), bosses.has(x.id), `at home, ${x.id}`);
  // The hall goes dark only for the first of them: opening() in app-ring.js.
  const p = STOPS.find((x) => x.kind === 'title'), c = of(p), s = (o = {}) => ({ won: [], beaten: [], book: { ten: [] }, eco: { sore: {} }, ...o }), app = (st, card, who, back) => { const A = { ...RingApp, career: { s: st }, sound: { music() {} } }; A.opening(card, who, back); return [A.big, A.grand]; };
  assert.deepEqual(app(s(), c, F), [true, true]); assert.deepEqual(app(s(), c, F, { stake: 1 }), [false, false], 'a fight that is taken up again'); assert.deepEqual(app(s({ won: [p.id] }), c, F), [true, false], 'he has won it already'); assert.deepEqual(app(s({ book: { ten: [[F.id, 0, 0, 0, 0, p.id]] } }), c, F), [true, false], 'the second attempt'); assert.deepEqual(app(s({ eco: { sore: { [p.id]: 1 } } }), c, F), [true, false], 'an attempt older than his last ten fights');
  assert.deepEqual(app(s({ book: { ten: [[F.id, 0, 0, 0, 0, 'elsewhere']] } }), c, F), [true, true], 'the same man, but not for this'); assert.deepEqual(app(s(), { ...c, free: true }, F), [false, false]); assert.deepEqual(app(s(), { ...c, net: {} }, F), [false, false]); assert.equal(metBefore(s(), c, F), false);
});

test('the lone lamp is one of those that are there: it moves, and then every beam is as it was', () => {
  const beam = (x) => ({ at: [x, 6, 1], to: [x, 0, 0], r: 0.8, color: '#ffeecc', k: 0.2 }), B = new Beams([beam(-1), beam(0), beam(1)]), arrays = () => ['iA', 'iB', 'iC'].map((k) => [...B.g.attributes[k].array]), was = arrays(), kept = ['iA', 'iB', 'iC'].map((k) => B.g.attributes[k]), A = Object.assign(Object.create(Arena.prototype), { beam: B, one: 0, oneTo: 0 });
  A.spot(0, 0.3, { x: 0, z: 0 }, 1); assert.deepEqual(arrays(), was); assert.equal(B.g.instanceCount, 3); A.lone(1, 5, 0.05); assert.equal(A.one, 0.05); A.spot(1, 0.3, { x: 1, z: -1 }, 1); assert.equal(B.g.instanceCount, 1, 'only his is seen'); const one = arrays(); assert.notDeepEqual(one, was); A.spot(1, 0.3, { x: 0.5, z: -0.5 }, 1); assert.notDeepEqual(arrays(), one, 'it goes with him');
  A.lone(0, 4); A.spot(0.5, 0.3, { x: 0, z: 0 }, 1); assert.deepEqual(arrays(), was); assert.equal(B.g.instanceCount, 3); assert.deepEqual(['iA', 'iB', 'iC'].map((k) => B.g.attributes[k]), kept, 'nothing is made: the same buffers');
});

// ------------------------------------------------------------------------------------------------ whoever waits
/** Somebody in a pose that is held, for so many seconds; Ada beside him when he sits. */
function waits(id, pose, sec, { worn = 0.6, seed = 3, each = () => {} } = {}) {
  const A = body(id), C = body('ada'), a = new Animator(A, { seed: 1, style: id, south: SOUTH.has(id) }), f = new Animator(body('notaio'), { seed: 2 }), c = new Animator(C, { seed: 3 }), S = (a.still = new Still(a, { seed })), sits = pose === 'sit'; c.still = new Still(c, { seed: seed + 1, talks: true }); c.still.heed = A.rig.anchor.head; c.hold = 'pose';
  a.place(2.42, 2.42, Math.PI * 1.25); f.place(-2.42, -2.42, Math.PI * 0.25); c.place(1.80, 2.72, Math.PI * 0.62); f.update(DT, null, a, {}); if (sits) { S.heed = C.rig.anchor.head; S.mate = c.still; } a.hold = pose; a.cut(); S.tire(worn);
  for (let i = 0; i < sec * 60; i++) { a.update(DT, null, f, { look: new THREE.Vector3(1, 1.6, 0.4) }); if (sits) c.update(DT, null, a, {}); each(i / 60, a, S, c); } return { a, S, c };
}
const headYaw = (r) => { const q = r.q.head; return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.x ** 2 + q.y ** 2)); };

test('minute after minute in each of the still poses: he lives, his feet stay where they are, and there is no tic', () => {
  for (const pose of ['sit', 'rest', 'win', 'pose']) for (const id of ['p_nino', 'talpa', 'gru', 'specchio']) {
    const long = id === 'p_nino' ? 300 : 80, deeds = [], toes = {}, sway = [9, -9], turns = [9, -9]; let last = null, was = null, y0 = null, k = 1;
    waits(id, pose, long, { each: (t, a, S) => {
      const r = a.rig, p = r.p, why = `${id}, ${pose} at ${t.toFixed(2)}`; k = r.scale; for (const n in p) assert.ok(Number.isFinite(p[n].x + p[n].y + p[n].z), `${why}: ${n}`); if (t < 1) return;
      for (const n of ['toeL', 'toeR']) { toes[n] ||= p[n].clone(); assert.ok(p[n].distanceTo(toes[n]) < 0.001, `${why}: ${n} leaves its place`); }
      if (S.deed && S.deed !== last) deeds.push([t, S.deed.name, S.deed.d]); last = S.deed;
      const y = headYaw(r), chest = a.base.yaw + (a.P[CH.pelR + 1] + a.P[CH.spn + 1]) * a.g; if (y0 !== null) assert.ok(Math.abs(wrap(y - y0)) < 2.6 * DT * 57.3, `${why}: the head turns at ${(Math.abs(wrap(y - y0)) / DT).toFixed(0)}° a second`); y0 = y; assert.ok(Math.abs(wrap(y - chest)) < 62, `${why}: the head ${wrap(y - chest).toFixed(0)}° from the chest`);
      const now = Object.fromEntries(['handL', 'handR', 'foreL', 'foreR', 'pelvis', 'head'].map((n) => [n, p[n].clone()])); if (was) for (const n in now) { const m = now[n].distanceTo(was[n]) / DT; assert.ok(m < { pelvis: 0.45, head: 0.6 }[n] || (/^(hand|fore)/.test(n) && m < 2.2), `${why}: ${n} at ${m.toFixed(2)} m/s`); } was = now;
      for (const n of ['fistL', 'fistR']) assert.ok(r.anchor[n].distanceTo(r.anchor.head) > 0.14 * k, `${why}: a glove in his face`); sway[0] = Math.min(sway[0], p.armL.y); sway[1] = Math.max(sway[1], p.armL.y); turns[0] = Math.min(turns[0], wrap(y - a.base.yaw)); turns[1] = Math.max(turns[1], wrap(y - a.base.yaw));
    } });
    const gaps = deeds.slice(1).map((d, i) => d[0] - deeds[i][0]), mean = gaps.reduce((n, x) => n + x, 0) / gaps.length, dev = Math.sqrt(gaps.reduce((n, x) => n + (x - mean) ** 2, 0) / gaps.length), why = `${id}, ${pose}`;
    assert.ok(deeds.length > long / 12 && deeds.length < long / 3.75, `${why}: ${deeds.length} things in ${long} seconds`); assert.ok(dev > mean * 0.25, `${why}: every ${mean.toFixed(1)} seconds, give or take ${dev.toFixed(1)}`); for (const [t, n, d] of deeds) assert.ok(d >= 0.9, `${why}: ${n} at ${t.toFixed(1)} takes ${d.toFixed(2)} s`);
    assert.ok(new Set(deeds.map((d) => d[1])).size >= 3, `${why}: only ${[...new Set(deeds.map((d) => d[1]))]}`); deeds.slice(1).forEach((d, i) => { if (d[1] !== 'nod') assert.notEqual(d[1], deeds[i][1], `${why}: twice the same thing`); }); assert.ok(sway[1] - sway[0] > 0.04 * k && turns[1] - turns[0] > 35, `${why}: a statue: ${((sway[1] - sway[0]) * 100).toFixed(1)} cm, ${(turns[1] - turns[0]).toFixed(0)}°`);
  }
});

test('on his feet he moves his weight from one leg to the other, and his hips go with it', () => {
  for (const pose of ['rest', 'win', 'pose']) for (const id of ['p_nino', 'talpa', 'specchio']) { const X = []; waits(id, pose, 40, { each: (t, a) => { if (t < 1) return; const y = a.base.yaw, P = a.rig.p.pelvis; X.push((P.x - a.base.x) * Math.cos(y) - (P.z - a.base.z) * Math.sin(y)); } }); const d = (Math.max(...X) - Math.min(...X)) * 100; assert.ok(d > 5 && d < 22, `${id}, ${pose}: ${d.toFixed(1)} cm from side to side`); }
});

test('on the stool he turns to whoever speaks to him, and the more tired he is the deeper he breathes', () => {
  let said = 0, turns = 0, wait = null; const at = (a, c) => { const H = a.rig.anchor.head, h = c.rig.anchor.head; return Math.abs(wrap(headYaw(a.rig) - Math.atan2(h.x - H.x, h.z - H.z))); };
  for (const seed of [3, 8]) { let n = 0; waits('p_nino', 'sit', 180, { seed, each: (t, a, S, c) => { if (c.still.said !== n) { n = c.still.said; said++; wait = t + 1.6; } if (wait !== null && t > wait) { wait = null; if (S.see === 'heed' && at(a, c) < 40) turns++; } } }); }
  assert.ok(said > 25, `${said} sentences`); assert.ok(turns / said > 0.6 && turns < said, `he turns ${turns} times out of ${said}: often, but he is not a puppet`);
  const breath = (worn) => { const L = []; let tired = 0; waits('p_nino', 'rest', 40, { worn, each: (t, a, S) => { if (t < 3 || S.deed) return; L.push([a.P[CH.claL] + a.P[CH.claR], Math.sin(a.breath)]); tired ||= a.tired; } }); const m = L.reduce((n, x) => n + x[0], 0) / L.length; return [(2 * L.reduce((n, x) => n + (x[0] - m) * x[1], 0)) / L.length, tired]; }, [calm, t0] = breath(0), [deep, t1] = breath(1); // how much the shoulders go with the lungs
  assert.ok(t1 > t0 + 0.4); assert.ok(calm > 0.015 && deep > calm * 2, `${calm.toFixed(3)} against ${deep.toFixed(3)}`);
});

test('a tired man wipes his forehead, one who is fresh does not; with somebody beside him he uses the other arm', () => {
  const wipes = (worn, pose) => { let n = 0, last = null, bad = 0; for (const seed of [1, 2, 3, 4]) waits('p_nino', pose, 25, { worn, seed, each: (t, a, S, c) => { if (S.deed !== last && S.deed?.name === 'wipe') { n++; const h = c.rig.anchor.head, H = a.rig.anchor.head, left = wrap(Math.atan2(h.x - H.x, h.z - H.z) - a.base.yaw) > 0; if (pose === 'sit' && left === (S.deed.left === a.g > 0)) bad++; } last = S.deed; } }); return [n, bad]; };
  assert.deepEqual(wipes(0.1, 'sit')[0], 0); for (const pose of ['sit', 'rest']) { const [n, bad] = wipes(0.9, pose); assert.ok(n >= 3, `${pose}: ${n}`); assert.equal(bad, 0); }
});

test('into the corner and out of it the picture changes: on the stool at once, on his feet at once, and nothing of the corner is left', () => {
  for (const [p, f] of [['p_nino', 'metronomo'], ['talpa', 'gru'], ['nodo', 'specchio']]) {
    const b = bout(p, f), why = `${p} against ${f}`; for (const X of [b.A, b.B]) X.skinMat = { userData: { dmgPx: new Uint8Array(4), u: { uDmg: { value: {} } } } }; b.intro(() => {}); b.arrive(); b.fight(); b.match.ai.wait = 99; run(b, 0.5); const up = [b.a, b.b].map((an) => an.rig.p.pelvis.y); b.match.phase = 'break'; b.match.p.st = b.match.p.stMax * 0.3; b.match.p.hp *= 0.5; b.corner(); b.update(DT);
    const r = b.a.rig, sat = r.p.pelvis.y; for (const an of [b.a, b.b]) { assert.ok(an.rig.p.pelvis.y < 0.66 * an.rig.scale, `${why}: sitting in the first picture`); for (const s of ['L', 'R']) assert.ok(an.rig.sole(s) > -0.01 && an.rig.sole(s) < 0.02, `${why}: his feet on the canvas`); } assert.ok(Math.abs(b.stool.scale.x - r.scale) < 1e-9, 'the stool is his size'); assert.ok(b.a.still.worn > b.b.still.worn && b.a.still.worn > 0.5, `${why}: he looks as tired as he is`);
    run(b, 6); assert.ok(Math.abs(r.p.pelvis.y - sat) < 0.03, `${why}: he stays on it`); assert.equal(b.a.still.heed, b.C.rig.anchor.head); assert.ok(b.a.tired > 0.3, `${why}: and he breathes like it`);
    b.leaveCorner('water'); b.match.move(0, 0); b.update(DT); [b.a, b.b].forEach((an, i) => { assert.equal(an.hold, null); assert.equal(an.still.kind, ''); assert.ok(Math.abs(an.rig.p.pelvis.y - up[i]) < 0.12, `${why}: on his feet in the first picture: ${an.rig.p.pelvis.y.toFixed(2)}, and before ${up[i].toFixed(2)}`); }); assert.equal(b.a.still.heed, null); assert.equal(b.a.still.mate, null);
  }
});

test('the picture of the corner is made once: it does not open and close with his back nor turn with her words, and both faces stay in the room that the page leaves them', () => {
  for (const [w, h, page, edge] of [[390, 844, [0.06, 0.58], 1], [320, 568, [0.09, 0.29], 1], [844, 390, [0.13, 1], 0.44]]) for (const p of ['p_nino', 'gru']) { // what room7() in ui.js measures on these screens
    const b = bout(p, 'notaio', { w, h }), why = `${p}, ${w}x${h}`, q = new THREE.Vector3(), d = new THREE.Vector3(), cam = b.eye.cam, lens = [180, 0]; for (const X of [b.A, b.B]) X.skinMat = { userData: { dmgPx: new Uint8Array(4), u: { uDmg: { value: {} } } } }; b.intro(() => {}); b.arrive(); b.fight(); b.match.ai.wait = 99; run(b, 0.5); b.match.phase = 'break'; b.match.p.st = b.match.p.stMax * 0.3; b.corner(); b.page = page; b.edge = edge; run(b, 1);
    let was = null, fast = 0, low = 0, high = 0, right = 0; run(b, 40, () => {
      lens[0] = Math.min(lens[0], cam.fov); lens[1] = Math.max(lens[1], cam.fov); cam.getWorldDirection(d); if (was) fast = Math.max(fast, turnedBy(d, was) / DT); was = d.clone();
      for (const F of [b.A, b.C]) { const H = F.rig.anchor.head; high = Math.max(high, page[0] - (1 - q.set(H.x, H.y + 0.13, H.z).project(cam).y) / 2); low = Math.max(low, (1 - q.set(H.x, H.y - 0.13, H.z).project(cam).y) / 2 - page[1]); if (F === b.C) right = Math.max(right, (1 + q.set(0.1, 0, 0).applyQuaternion(cam.quaternion).add(H).project(cam).x) / 2 - edge); }
    });
    assert.ok(lens[1] - lens[0] < 0.05, `${why}: the lens goes from ${lens[0].toFixed(1)}° to ${lens[1].toFixed(1)}°`); assert.ok(fast < 1.4, `${why}: the eye turns at ${fast.toFixed(1)}° a second`); assert.ok(high < 0.025 && low < 0.025 && right < 0.03, `${why}: a face goes ${[high, low, right].map((x) => (x * 100).toFixed(1)).join(', ')} hundredths over: above, below, beside`);
  }
});

test('he gives way when something else is asked of him, and a pose that somebody else holds is left alone', () => {
  const { a, S } = waits('p_nino', 'rest', 20), f = new Animator(body('notaio'), { seed: 2 }), D = S.D.slice(); assert.ok(D.some((x) => Math.abs(x) > 1e-3)); a.hold = null; a.update(DT, null, f, {}); assert.ok(S.k > 0 && S.k < 1, 'he melts away, he does not jump'); for (let i = 0; i < 30; i++) a.update(DT, null, f, {}); assert.equal(S.kind, ''); assert.equal(S.eye, null);
  const own = POSE.pose.slice(), plain = new Animator(body('p_nino'), { seed: 1 }), other = new Animator(body('p_nino'), { seed: 1 }); other.still = new Still(other, { seed: 9 }); for (const x of [plain, other]) { x.hold = own; for (let i = 0; i < 90; i++) x.update(DT, null, f, {}); } assert.deepEqual([...other.P], [...plain.P], 'the menus and the gym hold their own poses: nothing changes for them');
});
