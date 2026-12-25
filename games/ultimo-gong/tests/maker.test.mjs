// «Crea il tuo pugile»: what is chosen, how it is kept, and the body that comes out. Run: node --test tests/maker.test.mjs
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODY, HEADS, HAIRS, HAIR_COLOURS, HEIGHT, PICKS, SHAPE, SKINS, STEPS, appearance, clean, faceOf, shaped } from '../web/src/maker-rules.js';

const { bodyId, bring, compose, measure, ready } = await import('../web/src/maker.js');
const { PEOPLE } = await import('../web/assets/boxers.js');
const { SHORTS } = await import('../web/assets/shorts.js');
const { BOOT } = await import('../web/assets/boots.js');
const { MAKER } = await import('../web/assets/maker.js');
const { BODIES } = await import('../web/src/bodies.js');
const { SCALE } = await import('../web/src/scales.js');
const { LOOKS } = await import('../web/src/looks.js');
const { Career } = await import('../web/src/career.js');
const { weightOf } = await import('../web/src/ranking.js');
const { partner } = await import('../web/src/sparring.js');
const { MATES } = await import('../web/src/mates.js');

const FACES = ['p_nino', 'p_malik', 'p_kenji', 'p_rocco'];
const i16 = (b) => new Int16Array(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer);
const mesh = (id) => (typeof PEOPLE[id].v === 'string' ? i16(PEOPLE[id].v) : PEOPLE[id].v);
const memory = (first = null) => { const m = { v: first, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); } }; return m; };
const born = (extra = {}) => new Career(memory({ v: 2, id: 'p_nino', name: 'Nino', ...extra }));

test('before the shapes arrive, a shaped boxer is shown as his face', () => {
  assert.equal(ready(), false);
  assert.equal(bodyId('p_nino', { h: 190 }), 'p_nino');
  assert.deepEqual(measure('p_nino', { h: 190 }), BODIES.p_nino);
});

test('what is written down is made safe', () => {
  for (const bad of [null, undefined, 1, 'x', [], {}, { h: 'tall', skin: -1, hair: 99, beard: 1.5, s: { nose: 0, nobody: 5 } }, { m: [180, 70, 190] }]) assert.equal(clean(bad), null, JSON.stringify(bad));
  assert.deepEqual(clean({ h: 999, s: { weight: 99, nose: -99, jaw: 2.4, ears: NaN, __proto__x: 3 }, skin: 3, extra: 1 }), { h: HEIGHT[1], s: { weight: STEPS, jaw: 2, nose: -STEPS }, skin: 3 });
  assert.deepEqual(clean({ h: 190, m: [500, 1, 9999] }), { h: 190, m: [HEIGHT[1], 40, 240] });
  assert.deepEqual(clean({ h: 190, m: [190, 'x', 200] }), { h: 190 });
  assert.deepEqual(clean({ skin: 2, m: [190, 90, 200] }), { skin: 2 }, 'measures without a shape say nothing');
  for (const k in PICKS) assert.deepEqual(clean({ [k]: PICKS[k].length - 1 }), { [k]: PICKS[k].length - 1 });
  assert.equal(new Set(SHAPE).size, BODY.length + HEADS.length);
});

test('paint: skin, eyes, hair, beard and how far the muscles stand out', () => {
  const base = LOOKS.p_nino;
  assert.deepEqual(appearance(null, base), {});
  assert.equal(appearance({ skin: 7 }, base).skin, SKINS[7]);
  const dyed = appearance({ tint: 6 }, base);
  assert.equal(dyed.hair.col, HAIR_COLOURS[6]); assert.equal(dyed.hair.style, base.hair.style); assert.equal(dyed.browCol, HAIR_COLOURS[6]); assert.equal(dyed.beard.col, undefined);
  const bald = appearance({ hair: HAIRS.findIndex(([s]) => s === 'bald') }, base);
  assert.equal(bald.hair.style, 'bald'); assert.equal(bald.hair.col, base.hair.col);
  assert.equal(appearance({ beard: 0 }, base).beard.dens, 0);
  assert.ok(appearance({ s: { muscle: STEPS } }, base).cut > base.cut);
  assert.ok(appearance({ s: { weight: STEPS, muscle: -STEPS } }, base).cut < 0.3 * base.cut, 'a heavy, soft boxer has no drawn abdominals');
  assert.equal(appearance({ s: { nose: 4 } }, base).cut, undefined);
});

test('the name of a shaped body says whose face it is', () => {
  assert.equal(faceOf('my_nino_1a2b'), 'p_nino'); assert.equal(faceOf('p_rocco'), 'p_rocco'); assert.equal(faceOf(undefined), undefined);
  assert.equal(shaped(null), false); assert.equal(shaped({ skin: 1 }), false); assert.equal(shaped({ h: 170 }), true); assert.equal(shaped({ s: { nose: 1 } }), true);
});

test('with nothing chosen, the body is the face it started from', async () => {
  await bring(); assert.equal(ready(), true);
  for (const id of FACES) {
    const c = compose(id, {}), was = mesh(id);
    assert.equal(c.m[0], Math.round(PEOPLE[id].h * 100), id); assert.equal(c.m[2], BODIES[id][2], id);
    assert.ok(Math.abs(c.m[1] - BODIES[id][1]) <= 0.5, `${id}: ${c.m[1]} kg`); // the table keeps one decimal, a shaped body whole kilos
    assert.equal(c.v.length, was.length);
    let off = 0; for (let i = 0; i < was.length; i++) off = Math.max(off, Math.abs(c.v[i] - was[i]));
    assert.ok(off / 24000 < 0.004, `${id}: ${(off / 24).toFixed(1)} mm`);
    assert.equal(bodyId(id, {}), id); assert.equal(bodyId(id, { skin: 3 }), id, 'paint does not make a new body');
  }
});

test('the sliders do what their names say, on every face', () => {
  for (const id of FACES) {
    const of = (m) => compose(id, m).m, [cm, kg, reach] = of({});
    assert.equal(of({ h: 195 })[0], 195, id); assert.equal(of({ h: 165 })[0], 165, id);
    assert.ok(of({ h: 195 })[1] > kg && of({ h: 165 })[1] < kg, `${id}: weight follows height`);
    assert.ok(of({ s: { weight: STEPS } })[1] > kg + 8 && of({ s: { weight: -STEPS } })[1] <= kg - 4, `${id}: weight`); // lean already: there is much more room upwards
    assert.ok(of({ s: { muscle: STEPS } })[1] > kg, `${id}: muscle`);
    assert.ok(of({ s: { arms: STEPS } })[2] > reach + 3 && of({ s: { arms: -STEPS } })[2] < reach - 3, `${id}: arms`);
    assert.equal(of({ s: { legs: STEPS } })[0], cm, `${id}: longer legs, same height`);
  }
});

test('every slider end changes the mesh, at both ends of its run', () => {
  const was = compose('p_nino', {}).v;
  for (const k of SHAPE) for (const v of [-STEPS, STEPS]) {
    const now = compose('p_nino', { s: { [k]: v } }).v;
    let moved = 0; for (let i = 0; i < was.length; i++) if (Math.abs(now[i] - was[i]) > 24) moved++; // more than a millimetre
    assert.ok(moved > 10, `${k} ${v}: ${moved}`);
    assert.ok(MAKER.ends[k + (v > 0 ? '+' : '-')], `${k} ${v}`);
  }
});

test('a shaped body enters the tables of the game, and old ones leave them', () => {
  const m = { h: 188, s: { weight: 4, arms: 3 } }, id = bodyId('p_nino', m);
  assert.match(id, /^my_nino_[0-9a-z]+$/); assert.equal(bodyId('p_nino', m), id);
  assert.notEqual(bodyId('p_malik', m), id); assert.notEqual(bodyId('p_nino', { h: 189, s: m.s }), id);
  assert.ok(PEOPLE[id] && SHORTS.fit[id] && BOOT.fit[id] && BODIES[id] && SCALE[id]);
  assert.equal(BOOT.fit[id].length, 13); assert.ok(BOOT.fit[id][12] >= 0 && BOOT.fit[id][12] < 0.03);
  assert.deepEqual(measure('p_nino', m), BODIES[id]);
  for (let h = HEIGHT[0]; h <= HEIGHT[1]; h++) bodyId('p_kenji', { h });
  assert.equal(PEOPLE[id], undefined, 'not all of them are kept');
  assert.ok(Object.keys(PEOPLE).filter((x) => x.startsWith('my_')).length <= 24);
  assert.equal(bodyId('p_nino', m), id); assert.ok(PEOPLE[id], 'and it is made again when asked for');
});

test('the career keeps what was chosen and nothing else', () => {
  const c = born(); c.mesh = bodyId;
  assert.equal(c.player().id, 'p_nino');
  const before = JSON.stringify(c.s);
  const tried = c.tryOn({ h: 190, skin: 6 });
  assert.match(tried.id, /^my_nino_/); assert.equal(tried.look.skin, SKINS[6]); assert.equal(JSON.stringify(c.s), before, 'trying on writes nothing');
  assert.equal(c.make({ h: 190, s: { weight: 6 }, skin: 6, m: measure('p_nino', { h: 190, s: { weight: 6 } }), junk: 1 }), true);
  assert.deepEqual(Object.keys(c.s.made).sort(), ['h', 'm', 's', 'skin']);
  assert.equal(c.player().look.skin, SKINS[6]); assert.match(c.player().id, /^my_nino_/);
  assert.equal(c.player().name, 'Nino'); assert.deepEqual(c.player().stats, c.s.stats);
  const again = new Career(memory(JSON.parse(JSON.stringify(c.s))));
  assert.deepEqual(again.s.made, c.s.made);
  assert.equal(c.make(null), true); assert.equal(c.s.made, undefined); assert.equal(c.player().id, 'p_nino');
});

test('a save from before, or one that has been tampered with, stays usable', () => {
  assert.equal(born().s.made, undefined);
  assert.equal('made' in born().s, false);
  for (const bad of [7, 'x', [], { h: 'x' }, { s: 'nose' }]) assert.equal(born({ made: bad }).s.made, undefined, JSON.stringify(bad));
  assert.equal(new Career(memory({ made: { h: 190 } })).s.made, undefined, 'nobody to shape before the start');
  assert.equal(new Career(memory(null)).make({ h: 190 }), false);
});

test('shaping the body changes the weight class, not the numbers of the fight', () => {
  const c = born(), was = c.player(), cls = weightOf(c.s);
  c.make({ h: 195, s: { weight: STEPS }, m: measure('p_nino', { h: 195, s: { weight: STEPS } }) });
  assert.ok(weightOf(c.s) !== cls);
  assert.deepEqual(c.player().spec, was.spec);
});

test('the sparring mate is never one’s own face, however shaped', () => {
  const own = Object.keys(MATES)[0];
  for (let seed = 1; seed <= 300; seed++) assert.notEqual(partner('my_' + own.slice(2) + '_abc', seed), own);
});
