// The signature punch and the finishing moves between two phones: who has the scene and who has none, and what is left on the glass when the server says that what had been seen to begin does not begin. App, ring, camera and room are the real ones (hall.mjs); nothing is drawn.
// Run: node --test tests/signature.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { real } from './hall.mjs';
import { FINISH, FINISHERS } from '../web/src/specials.js';

/** The two of them near each other, full of grit. Each glass writes down what is on it, picture by picture: the scene, how high the hall is to be and how high it is, the cuts so far, whether the two buttons are there, whether the camera looks from him to the other one (1) or back at himself (-1); and what it has been told. */
async function near(t, { finish = '' } = {}) {
  const { H, A, B, R } = await real(t), m = R.match; for (const x of [m, A.F.s.match, B.F.s.match]) for (const b of [x.p, x.f]) { b.moves = []; b.finish = finish; }
  for (const P of [A, B]) {
    const b = P.ring, I = P.app.input, cut = b.eye.cut.bind(b.eye), up = b.update.bind(b), on = b.on; let cuts = 0, light = 1, speed = 4; P.seen = []; P.told = [];
    Object.assign(I, { glass: true, thumbs: { shown: {}, offer() {}, go: [0, 0], held: () => false } }); b.arena.dimTo = 1; b.arena.lights = (k, fast = 4) => { b.arena.dimTo = k; speed = fast; }; b.eye.cut = () => { cuts++; cut(); }; b.on = (e) => { if (/special|finisher|unsaid|nospecial/.test(e.ev)) P.told.push({ ...e, at: P.seen.length }); on(e); };
    b.update = (dt) => { up(dt); P.app.knobs(); light += (b.arena.dimTo - light) * (1 - Math.exp(-dt * speed)); /* as in arena.js */ const q = b.eye.cam.quaternion, x = b.b.base.x - b.a.base.x, z = b.b.base.z - b.a.base.z; P.seen.push({ scene: b.cine?.k || '', hall: b.arena.dimTo, light, cuts, buttons: !!I.thumbs.shown.guard && !!I.thumbs.shown.dodge, looks: (-2 * (q.x * q.z + q.w * q.y) * x - (1 - 2 * (q.x * q.x + q.y * q.y)) * z) / Math.hypot(x, z) }); };
  }
  m.p.grit = m.f.grit = 100; m.stand(1.15); H.run(0.4); assert.ok(A.F.s.match.p.grit >= 100 && B.F.s.match.p.grit >= 100); for (const P of [A, B]) P.seen.length = P.told.length = 0; return { H, A, B, R, m, press: (P) => P.F.s.match.special() };
}
/** The pictures of it in a row: [from, to), or null. */
const spell = (P, f) => { const from = P.seen.findIndex(f); if (from < 0) return null; let to = from; while (to < P.seen.length && f(P.seen[to])) to++; assert.ok(!P.seen.slice(to).some(f), 'once'); return [from, to]; }, scene = (P) => spell(P, (s) => s.scene === 'special'), told = (P) => P.told.map((e) => e.ev + (e.anew ? ` after ${e.anew}` : '')), cuts = (P) => P.seen.at(-1).cuts - P.seen[0].cuts;
/** The hall steps back for a second and a half from that picture on. */
const dim = (P, from) => { for (const [i, s] of P.seen.entries()) if (i >= from && Math.abs(i - from - 90.5) > 1) assert.equal(s.hall, i < from + 90 ? 0.74 : 1, `the hall, ${i - from} pictures after it has begun`); };
/** The fight as it always is: no scene, the hall up, the two buttons, the camera behind him. */
const plain = (s, what) => assert.deepEqual([s.scene, s.hall, s.buttons, s.looks > 0.6], ['', 1, true, true], what);

test('whoever throws it has his scene; whoever takes it has none: he goes on seeing the other one in front of him, from the first moment to the last, with his two buttons, in a hall that steps back', async (t) => {
  const { H, A, B, m, press } = await near(t), hp = m.f.hp; press(A); H.run(0.3); B.ring.event({ ev: 'unsaid', who: 'p', n: 0, k: 'punch0/0', move: '' }); /* a move of his own, taken back: the hall is not his */ H.run(2.3); assert.ok(m.f.hp < hp - 5, 'it lands');
  const [from, to] = scene(A); assert.ok(from <= 1 && to > 75 && to < 95, `${from}-${to}`); assert.equal(cuts(A), 1, 'one cut home, and the one with which it began is before the first picture that is counted'); assert.ok(A.seen.slice(from, to).every((s) => !s.buttons)); plain(A.seen.at(-1), 'and then all is as before');
  assert.deepEqual(told(B), ['special', 'unsaid']); assert.equal(B.told[0].who, 'f'); assert.equal(scene(B), null); assert.equal(cuts(B), 0); for (const [i, s] of B.seen.entries()) assert.ok(s.looks > 0.6 && s.buttons, `picture ${i}: ${JSON.stringify(s)}`);
  for (const P of [A, B]) { const [a, b] = spell(P, (s) => s.hall === 0.74); assert.ok(a <= 4 && Math.abs(b - a - 90) <= 2, `the hall: ${a}-${b}`); assert.equal(P.seen.at(-1).hall, 1); }
});

test('mine, refused by the server: with the word that takes it back the scene is over, with one cut home, the hall is up and the buttons are there; and nothing comes later', async (t) => {
  const { H, A, B, m, press } = await near(t); press(A); m.p.stun = 1; H.run(2.4); assert.deepEqual(told(A).slice(0, 2), ['special', 'unsaid']); assert.deepEqual(told(B), []);
  const [on, off] = A.told, [from, to] = scene(A); assert.equal(from, on.at); assert.equal(to, off.at, 'in the very picture in which it is told'); assert.ok(to - from >= 1 && to < 8, `the scene was there for ${to - from} pictures`); assert.equal(A.seen[from].hall, 0.74); assert.equal(cuts(A), 1); for (const s of A.seen.slice(to)) plain(s, 'the fight goes on'); assert.ok(A.seen[to + 6].light > 0.98, `a tenth of a second later the hall is at ${A.seen[to + 6].light}`); for (const s of B.seen) plain(s, 'the other one has seen nothing of it');
});

test('taken back and begun after all, a moment later or, when the line has kept it to itself, more than half a second later: one scene, not a second cut; the hall steps back for as long as the blow that does come', async (t) => {
  for (const still of [0, 0.6]) { const { H, A, m, press } = await near(t), [wire] = A.w.all, hear = wire.onmessage, late = [], hp = m.f.hp; press(A); m.p.stun = 1; assert.ok(H.run(0.3, () => told(A).includes('unsaid'))); H.run(0.1); if (still) wire.onmessage = (x) => late.push(x); m.p.stun = 0; H.run(still); wire.onmessage = hear; for (const x of late) hear(x); H.run(2.6); assert.deepEqual(told(A), ['special', 'unsaid', 'special after special']); assert.ok(m.f.hp < hp - 5, 'it lands');
    const [first, back, again] = A.told; assert.deepEqual(scene(A), [first.at, back.at]); assert.equal(cuts(A), 1); assert.ok(again.at > back.at + (still ? 30 : 3), `${again.at - back.at} pictures later`); for (const [i, s] of A.seen.entries()) { if (i >= back.at) assert.ok(!s.scene && s.looks > 0.6, `picture ${i}`); } dim(A, again.at); plain(A.seen.at(-1), 'and then all is as before'); }
});

test('refused twice in a row: the camera has gone in and come home once, and stays at home; half a second later the next one has its scene again', async (t) => {
  const { H, A, m, press } = await near(t), no = () => { const n = A.told.length; press(A); m.p.stun = 1; assert.ok(H.run(0.3, () => told(A).slice(n).includes('unsaid'))); H.run(0.1); m.p.stun = 0; m.p.io.queue.length = 0; };
  no(); H.run(0.1); no(); assert.deepEqual(told(A), ['special', 'unsaid', 'special', 'unsaid']); const [on, off, , end] = A.told; assert.ok(end.at - off.at < 30); assert.deepEqual(scene(A), [on.at, off.at]); assert.equal(cuts(A), 1); for (const s of A.seen.slice(end.at)) plain(s, 'nothing is left of the second');
  H.run(0.5); A.seen.length = 0; press(A); H.run(2); const [from, to] = scene(A); assert.ok(from <= 1 && to > 75, `${from}-${to}`); assert.equal(cuts(A), 1);
});

test('asked for twice, and it is the first that begins, when the second had been told already: the camera goes in and comes home once all the same, and as long as a signature punch of mine is on, its scene is', async (t) => {
  for (const [wait, whole] of [[0.12, false], [0.16, true]]) { const { H, A, m, press } = await near(t), [wire] = A.w.all, say = wire.send, hp = m.f.hp; press(A); m.p.stun = 0.25; H.run(wait); assert.equal(A.F.s.match.p.act, null, 'put back, not taken back'); wire.send = (s) => setTimeout(() => say.call(wire, s), 200); press(A); H.run(3);
    assert.deepEqual(told(A), ['special', 'unsaid', 'special', 'unsaid', 'special after special']); assert.ok(m.f.hp < hp - 5, 'it lands'); assert.equal(cuts(A), 1, `the second ${wait} s later`); const [from, to] = scene(A); assert.equal(from, 0); if (whole) assert.ok(to > A.told[4].at + 60, `${to}`); else assert.equal(to, A.told[1].at); plain(A.seen.at(-1), 'and then all is as before'); }
});

test('his finishing move has the picture until its end: mine, asked for while the line has not yet said that I am down, takes neither the scene nor the light from it', async (t) => {
  const { H, A, B, m, press } = await near(t, { finish: 'gong' }), [wire] = A.w.all, hear = wire.onmessage, late = [], mine = () => A.F.s.match; m.p.hp = m.p.max * FINISH.hp * 0.8; m.p.stun = 1.8; H.run(0.2); press(B); assert.ok(H.run(1, () => A.ring.cine?.k === 'finish')); assert.ok(H.run(2, () => mine().f.act?.t > 1.9)); const n = cuts(A), at = A.seen.length;
  wire.onmessage = (x) => late.push(x); assert.ok(H.run(1, () => !(mine().p.stun > 0))); press(A); H.run(0.15); assert.deepEqual(told(A).slice(-1), ['special'], 'it has seemed to begin'); wire.onmessage = hear; for (const x of late) hear(x); H.run(0.5); assert.equal(m.phase, 'count'); assert.ok(told(A).includes('unsaid'));
  for (const s of A.seen.slice(at)) assert.equal(s.scene, 'finish'); assert.equal(cuts(A), n, 'no cut'); assert.ok(A.seen.slice(at).every((s) => s.hall === 0.46 || s.hall === 1)); H.run(0.5); assert.equal(A.seen.at(-1).scene, 'down', 'and then he sees himself on the canvas');
});

test('he answers mine with his own, a moment later or at the same time: mine is wiped out, so my scene ends as his blow begins and I have him in front of me for the whole of it; he has his scene, and keeps it', async (t) => {
  for (const wait of [0.4, 0]) { const { H, A, B, press } = await near(t); press(A); H.run(wait); press(B); H.run(2.8); const P = wait || !scene(B) || scene(B)[1] - scene(B)[0] > 70 ? A : B, Q = P === A ? B : A, his = P.told.find((e) => e.who === 'f'), [from, to] = scene(P), why = `after ${wait} s`;
    assert.ok(!told(P).includes('unsaid'), 'the server has let both of them begin'); assert.equal(to, his.at, why); assert.ok(to - from < wait * 60 + 6, why); assert.equal(cuts(P), 1, why); for (const [i, s] of P.seen.entries()) if (i >= his.at) assert.ok(s.looks > 0.6 && s.buttons, `${why}, picture ${i}`); dim(P, his.at);
    const [a, b] = scene(Q); assert.ok(b - a > 75, `${why}: ${b - a}`); plain(P.seen.at(-1), why); plain(Q.seen.at(-1), why); }
});

const low = (m) => { m.f.hp = m.f.max * FINISH.hp * 0.8; m.f.stun = 1.8; };
test('told as the signature punch, and it is a finishing move: the scene leaves the two buttons that it needs; refused, it gives the hall back, also when the line was still and nobody has said it; told the other way round, and too late, it has no scene', async (t) => {
  { const { H, A, m, press } = await near(t, { finish: 'gong' }); press(A); low(m); H.run(0.5); assert.deepEqual(told(A), ['special', 'finisher after special']); const [, e] = A.told, s = A.seen.at(-1); assert.equal(scene(A)[1], e.at); assert.deepEqual([s.scene, s.hall, s.buttons, s.looks > 0.6], ['', 0.6, true, true]); }
  { const { H, A, m, press } = await near(t, { finish: 'gong' }); m.p.grit = FINISH.cost; low(m); H.run(0.2); A.seen.length = 0; press(A); m.f.stun = 0; H.run(1); assert.deepEqual(told(A).slice(0, 2), ['finisher', 'unsaid']); const [on, off] = A.told; assert.equal(A.seen[on.at].hall, 0.6); assert.ok(off.at > on.at); for (const s of A.seen.slice(off.at)) plain(s, 'the fight goes on'); assert.ok(A.seen[off.at].light < 0.95 && A.seen[off.at + 6].light > 0.98, 'the hall is up in a tenth of a second'); assert.equal(cuts(A), 0); }
  { const { H, A, m, press } = await near(t, { finish: 'gong' }), [wire] = A.w.all, hear = wire.onmessage, late = []; m.p.grit = FINISH.cost; low(m); H.run(0.2); A.seen.length = 0; A.told.length = 0; wire.onmessage = (x) => late.push(x); press(A); m.f.stun = 0; H.run(1.6); wire.onmessage = hear; for (const x of late) hear(x); H.run(1.5); assert.ok(!told(A).includes('unsaid'), 'too late to be told'); assert.equal(A.F.s.match.p.act, null); const [a, b] = spell(A, (s) => s.hall === 0.6); assert.ok(a <= 1 && b - a <= FINISHERS.gong.end * 60 + 2, `the hall: ${b - a} pictures`); plain(A.seen.at(-1), 'the fight goes on'); }
  for (const still of [1.4, 2]) { const { H, A, m, press } = await near(t, { finish: 'gong' }), [wire] = A.w.all, hear = wire.onmessage, late = [], hp = m.f.hp; low(m); H.run(0.2); A.seen.length = 0; A.told.length = 0; wire.onmessage = (x) => late.push(x); press(A); Object.assign(m.f, { hp, stun: 0 }); H.run(still); wire.onmessage = hear; for (const x of late) hear(x); H.run(1); assert.deepEqual(told(A).filter((e) => e !== 'nospecial'), ['finisher', 'special after finisher']); assert.ok(m.f.hp < hp - 5, 'it was the signature punch'); assert.equal(scene(A), null, `told after ${still} s, when it has landed already: there is nothing to look at`); assert.equal(cuts(A), 0); assert.ok(A.seen.filter((s) => !s.buttons).length < 15, 'the buttons are away only for what is left of it'); }
});

test('what gives the hall back after a finishing move leaves alone the light of the corner, and that of the next one', async (t) => {
  { const { H, A, B, m, press } = await near(t, { finish: 'gong' }); low(m); H.run(0.2); press(A); H.run(0.2); m.time = 0.1; assert.ok(H.run(3, () => A.ring.mode === 'corner' && B.ring.mode === 'corner')); H.run(1.5); for (const P of [A, B]) assert.deepEqual([told(P)[0], P.ring.mode, P.ring.arena.dimTo], ['finisher', 'corner', 0.75]); }
  { const { H, A, m, press } = await near(t, { finish: 'gong' }), on = () => { m.p.grit = FINISH.cost; low(m); H.run(0.2); press(A); }; on(); m.f.stun = 0; H.run(FINISHERS.gong.end - 0.4); on(); H.run(0.6); assert.deepEqual(told(A).filter((e) => e !== 'nospecial'), ['finisher', 'unsaid', 'finisher']); const [one, , two] = A.told.filter((e) => e.ev !== 'nospecial'); assert.ok(two.at - one.at < FINISHERS.gong.end * 60 - 5); for (const s of A.seen.slice(two.at)) assert.ok(s.hall < 1); }
});
