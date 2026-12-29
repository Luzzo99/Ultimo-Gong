// The wires between the entrance, the bout and the hall: each of these has been seen to fail on a copy broken on purpose. The real bout in a hall made of nothing, as in entrance.test.mjs.
import './three.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
import { body } from './shadow.mjs';
const THREE = await import('three'), src = (f) => import('../web/src/' + f), { Animator } = await src('anim.js'), { Bout, Eye } = await src('bout.js'), { foe } = await src('roster.js');
const LOOK = { gloves: { main: '#cc2211' } }, nothing = new Proxy({}, { get: () => () => {} });
const man = (id) => Object.assign(body(id), { group: new THREE.Group(), look: LOOK, skinMat: { userData: { dmgPx: new Uint8Array(4), u: { uDmg: { value: {} }, uSweat: { value: 0.7 }, uFlush: { value: 0.2 } } } }, dispose() {} });
/** log: what the bout says to the lamps and to the game. */
function bout(p, f) {
  const A = man(p), log = [], arena = { A: { sat: 1, ring: { words: ['A', 'B'] } }, crowd: { cheer() {} }, boards: null, dim: 1, lights: (...a) => log.push(['lights', a[0]]), lone: (...a) => log.push(['lone', a[0]]), frenzy() {}, clear() {}, enter() {}, update() {} };
  const b = new Bout({ host: { scene: new THREE.Scene(), A, a: new Animator(A, { style: p, seed: 1 }), fx: nothing, eye: new Eye(390 / 844) }, body: man(f), second: man('ada'), stage: { aspect: 390 / 844, tier: 1, fx: { soft: 0 } }, arena,
    foe: { ...foe(f), look: LOOK }, player: { id: p, look: LOOK, name: 'Nino Ferraro', stats: { power: 3, speed: 3, wind: 3, chin: 3 }, perks: [] }, set: {}, seed: 3, on: (e) => log.push([e.ev, e.who]) });
  return Object.assign(b, { bodyFx() {}, glow() {}, wound() {}, log });
}
const { Arena } = await src('arena.js'), { Beams } = await src('venue.js'), DT = 1 / 60;

test('the way is really walked once under the poster', () => { const b = bout('p_nino', 'notaio'); b.warm()(); for (const w of 'pf') assert.ok(b.show[w].W && b.show[w].S.S.length > 2, `${w} has a line and his steps before the poster goes`); });
test('no lone lamp on an ordinary night, one on a great one, and it is asked for when the first of them comes in', () => {
  for (const big of [false, true]) { const b = bout('p_nino', 'notaio'); b.warm()(); b.log.length = 0; b.intro(() => {}, big); assert.equal(!!b.show.lamp, big); for (let i = 0; i < 6; i++) b.update(DT); assert.deepEqual(b.log.filter(([e]) => e === 'lone'), big ? [['lone', 1]] : []); }
});
test('the two of them never do the same with their arms', () => { for (let i = 0; i < 12; i++) for (const big of [false, true]) { const b = bout('p_nino', 'notaio'); b.intro(() => {}, big); assert.notEqual(b.show.p.opt.how, b.show.f.opt.how); } });
test('the signs live by the clock, whatever the slow motion does', () => {
  const b = bout('p_nino', 'notaio'), calls = []; b.intro(() => {}); b.arrive(); b.fight(); b.match.ai.wait = 99; b.fx = new Proxy({}, { get: (t, k) => (k === 'step' ? (...a) => calls.push(a) : nothing[k]) }); b.slow(0.38, 0.32); for (let i = 0; i < 12; i++) b.update(DT);
  assert.ok(calls.at(-1)[0] < DT * 0.8, 'the fight is slow'); for (const a of calls) assert.equal(a[3], DT);
});
test('the hall: with the lone lamp the main one closes on him and burns as in a fight, of all the beams only his is seen; afterwards all is as before', () => {
  const beam = (x) => ({ at: [x, 6, 1], to: [x, 0, 0], r: 0.8, color: '#ffeecc', k: 0.2 }), u = (...k) => ({ material: { uniforms: Object.fromEntries(k.map((x) => [x, { value: 0 }])) } }), A = Object.assign(Object.create(Arena.prototype), { t: 0, dim: 1, dimTo: 1, one: 0, oneTo: 0, side: 1, set: u('uDim', 'uGlow'), air: u('uT', 'uDim', 'uPx'), key: {}, rimA: {}, rimB: {}, hemi: {}, base: { key: 100, a: 1, b: 1, h: 1 }, glows: [], stage: { sh: 1 }, rig: new THREE.Group(), A: {}, beam: new Beams([beam(-1), beam(0), beam(1)]) });
  const run = (s) => { for (let i = 0; i < s * 60; i++) A.update(DT, 0.4, { x: 1, z: 1 }, 1); }, see = () => [A.key.angle, A.key.intensity, A.beam.g.instanceCount]; run(1); const was = see(); A.lights(0.12, 3); A.lone(1, 5, 0.05); run(3);
  assert.ok(A.key.angle < 0.6 * was[0], `the cone closes: ${A.key.angle}`); assert.ok(A.key.intensity > 0.97 * was[1], 'and does not go dark with the hall'); assert.equal(A.beam.g.instanceCount, 1); A.lights(1, 4); A.lone(0, 4); run(4); const now = see(); was.forEach((x, i) => assert.ok(Math.abs(now[i] - x) < 1e-3 * Math.max(1, x), `${now} after, ${was} before`));
});
test('a fight that begins in a hall left with one lamp in the dark finds it lit', async () => {
  const { LOOKS } = await src('looks.js'), said = [];
  const ctx = (c) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? c : k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => { const W = h === undefined ? x : w, H = h === undefined ? y : h; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; } : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, style: {} }; c.getContext = () => (c.ctx ??= ctx(c)); return c; }, createElementNS: () => ({ style: {} }) }; globalThis.Image ??= class { naturalWidth = 8; naturalHeight = 8; async decode() {} }; await (await src('skin.js')).loadMasks(undefined, true);
  const arena = { A: { sat: 1, ring: { words: ['A', 'B'] } }, crowd: null, boards: null, dim: 1, one: 1, oneTo: 1, enter() {}, lights() {}, lone(...a) { said.push(a); } }, ada = Object.assign(body('ada'), { group: new THREE.Group() });
  new Bout({ stage: { aspect: 0.46, tier: 1, fx: { soft: 0 } }, arena, second: ada, player: { id: 'p_nino', look: LOOKS.notaio, name: 'Nino Ferraro', stats: { power: 3, speed: 3, wind: 3, chin: 3 }, perks: [] }, foe: foe('notaio'), set: {}, seed: 1 });
  assert.deepEqual(said, [[0, 4, 0]]);
});
