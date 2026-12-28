import './three.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
/** The memory of a browser. full: there is no room left. */
const mem = new Map(); let full = false; globalThis.window ||= globalThis;
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem(k, v) { if (full) throw new Error('QuotaExceededError'); mem.set(k, String(v)); }, removeItem: (k) => mem.delete(k) };
const { Career, repair, VERSION } = await import('../web/src/career.js'), { T } = await import('../web/src/text.js'), KEY = 'ultimo-gong';
const start = () => { mem.clear(); full = false; const c = new Career(); c.begin({ id: 'p_nino', name: 'Nino', south: false }); c.gain({ coins: 700, gems: 9 }, 'gym'); c.save(); return c; };
test('the main save is cut, empty, missing, a number or an object that is no career: the copy is read', () => {
  for (const bad of [(t) => t.slice(0, 700), () => '', null, () => '42', () => '{}', () => 'null', () => '[]']) { start(); if (bad) mem.set(KEY, bad(mem.get(KEY))); else mem.delete(KEY); const c = new Career(); assert.equal(c.started, true, String(bad)); assert.equal(c.s.purse, 700); assert.equal(c.s.gems, 9); }
});
test('of the copies that can be read the one that goes farther is read, whichever of them is damaged', () => {
  const put = (k, s) => mem.set(k, JSON.stringify(s)), cut = (k) => mem.set(k, (mem.get(k) || '{}').slice(0, 40)), MORE = `${KEY}-3`, OLD = `${KEY}-more`, got = () => { const { s } = new Career(); return [s.fights, s.gems, s.purse]; }, old = (s, more) => { const o = { ...s, v: 2, ...more }; for (const k of ['gems', 'eco', 'paid', 'fight', 'halves']) delete o[k]; return o; };
  let s = start().s; put(KEY, old(s, { n: s.n + 8, fights: 14, purse: 2900 })); put(OLD, JSON.parse(mem.get(KEY))); cut(KEY); assert.deepEqual(got(), [14, 9, 2900], 'the game of before had played last: its copy, and what it does not know from the other');
  cut(MORE); assert.deepEqual(got(), [14, 0, 2900], 'only that one can be read'); cut(OLD); assert.deepEqual(got(), [0, 0, 0], 'none');
  s = start().s; put(MORE, { ...s, n: 40, fights: 24, purse: 5000 }); put(KEY, { v: 2, id: '', born: 0, fights: 1, purse: 350, n: 1 }); assert.deepEqual(got(), [24, 9, 5000], 'a save that begins from nothing does not cover a career'); put(KEY, { v: 3 }); assert.deepEqual(got(), [24, 9, 5000]);
  put(KEY, { ...s, n: 41, fights: 25 }); assert.deepEqual(got(), [25, 9, 700], 'the main one, when it goes farther');
});
test('a career that was replaced does not come back, however many times he begins again and whoever keeps the old one', () => {
  const c = start(); for (let i = 0; i < 9; i++) c.s.fights++; c.gain({ coins: 5 }, 'gym'); c.save(); const was = mem.get(KEY); mem.set(`${KEY}-more`, was); globalThis.__oathHost = { save: was };
  try { let at = Date.now(); const now = Date.now; for (let i = 0; i < 3; i++) { Date.now = () => (at += 1000); try { const d = new Career(); assert.equal(d.s.fights, 0 + (i ? 0 : 9), String(i)); d.reset(); } finally { Date.now = now; } assert.equal(new Career().started, false, `begun again ${i + 1} times`); } } finally { delete globalThis.__oathHost; }
});
test('a career started again does not come back from the copy', () => { const c = start(); c.reset(); assert.equal(new Career().started, false); mem.delete(KEY); assert.equal(new Career().started, false); });
test('a save of a later version is set aside, whole, before this one writes over it', () => { start(); const s = { ...JSON.parse(mem.get(KEY)), v: VERSION + 1, stars9: 3 }; mem.set(KEY, JSON.stringify(s)); const c = new Career(); c.gain({ coins: 10 }, 'gym'); c.save(); assert.equal(JSON.parse(mem.get(`${KEY}-v${VERSION + 1}`)).stars9, 3); assert.equal(new Career().s.purse, 710); });
test('no room: it is said, and the next time it is tried again', () => { const c = start(); let said = 0; c.full = () => said++; full = true; c.gain({ coins: 1 }, 'gym'); c.save(); assert.equal(said, 1); full = false; c.save(); assert.equal(new Career().s.purse, 701); assert.equal(said, 1); assert.ok(T.money.full.length > 20); });
test('the volume of the crowd begins where that of the effects was, and is his from then on', () => {
  const of = (set) => repair({ v: 2, id: 'p_nino', set }).set; assert.deepEqual([of({ sfx: 0.3 }).amb, of({ sfx: 0 }).amb, of({}).amb, of({ sfx: 'x' }).amb], [0.3, 0, 0.9, 0.9]); assert.deepEqual([of({ sfx: 0.3, amb: 0.8 }).amb, of({ sfx: 0.3, amb: 0 }).amb, of({ sfx: 0.3, amb: NaN }).amb], [0.8, 0, 0.9]);
});
test('a career of version 1 and one of version 2 open with the same Monete, clothes and record, and are set aside once, as they were', () => {
  const v1 = { v: 1, name: 'Nino', id: 'p_nino', stats: { power: 3, speed: 2, wind: 2, chin: 1 }, purse: 2310, own: ['g_base', 't_base', 'b_base', 'g_molo'], gear: { gloves: 'g_molo', shorts: 't_base', boots: 'b_base' }, beaten: ['bullone', 'metronomo', 'gru'], rec: { w: 9, l: 2, d: 1, ko: 5 }, fights: 12, lesson: true, born: 1700000000000, n: 41 }, v2 = { ...v1, v: 2, won: ['it-roma'], boxers: { me: { xp: 1180, lv: 4, pts: {}, use: {} } }, set: { sfx: 0.4, music: 0.2 }, deck: {} };
  for (const old of [v1, v2]) {
    mem.clear(); full = false; mem.set(KEY, JSON.stringify(old)); const c = new Career(); assert.deepEqual([c.s.v, c.s.purse, c.s.gems, c.s.gear.gloves, c.s.rec, c.s.beaten, c.s.fights], [3, 2310, 0, 'g_molo', old.rec, old.beaten, 12]); for (const id of old.own) assert.ok(c.s.own.includes(id)); assert.equal(mem.get(`${KEY}-v${old.v}`), JSON.stringify(old));
    c.gain({ coins: 10 }, 'gym'); c.save(); const d = new Career(); assert.deepEqual([d.s.purse, d.s.gear.gloves, d.s.rec], [2320, 'g_molo', old.rec]); assert.equal(mem.get(`${KEY}-v${old.v}`), JSON.stringify(old), 'the first copy is the one that stays'); assert.deepEqual([...mem.keys()].filter((k) => /-v\d/.test(k)), [`${KEY}-v${old.v}`]);
  }
});
