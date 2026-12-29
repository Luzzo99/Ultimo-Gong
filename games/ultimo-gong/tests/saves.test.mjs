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
  const put = (k, s) => mem.set(k, JSON.stringify(s)), cut = (k) => mem.set(k, (mem.get(k) || '{}').slice(0, 40)), MORE = `${KEY}-3`, LAST = `${KEY}-last`, OLD = `${KEY}-more`, got = () => { const { s } = new Career(); return [s.fights, s.gems, s.purse]; }, old = (s, more) => { const o = { ...s, v: 2, ...more }; for (const k of ['gems', 'eco', 'paid', 'fight', 'halves']) delete o[k]; return o; };
  let s = start().s; put(KEY, old(s, { n: s.n + 8, fights: 14, purse: 2900 })); put(OLD, JSON.parse(mem.get(KEY))); cut(KEY); assert.deepEqual(got(), [14, 9, 2900], 'the game of before had played last: its copy, and what it does not know from the other');
  cut(MORE); assert.deepEqual(got(), [14, 9, 2900], 'the other copy of this game knows it too'); cut(LAST); assert.deepEqual(got(), [14, 0, 2900], 'only that one can be read'); cut(OLD); assert.deepEqual(got(), [0, 0, 0], 'none');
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
/** Two pages of the same browser, opened on the same career: the second has been left behind. ahead: what is done in the first one meanwhile. */
const two = (ahead) => { const s = start(); s.gain({ coins: 300 }, 'gym'); s.save(); const [front, behind] = [new Career(), new Career()], told = []; behind.moved = (was) => told.push([was.fights, behind.s.fights]); ahead(front); return { front, behind, told }; };
const KO = { winner: 'p', how: 'KO', round: 1, time: 20 }, { FOES } = await import('../web/src/roster.js'), kept = () => JSON.parse(mem.get(KEY)), days = (c, n) => { c.today = () => n; c.trust(); }, climbs = (c, n) => { for (let i = 0; i < n; i++) c.settle(FOES[i], KO); c.gain({ gems: 30 }, 'title'); c.save(); c.buy('g_molo'); };
test('a page left behind never writes over the career that another page has taken farther: not with a volume, not when it has been saved more times, not the day after', () => {
  const own = ['g_molo'], check = (c, s) => { assert.deepEqual([c.s.fights, c.s.beaten.length, c.s.gear.gloves], [s.fights, s.beaten.length, 'g_molo']); assert.ok(c.s.gems >= s.gems, 'a new day may bring one more'); assert.ok(own.every((x) => c.s.own.includes(x))); };
  for (const [name, touch] of [['a volume', (c) => { c.s.set.sfx = 0.31; c.save(); }], ['the sleeves', (c) => { c.wear('g_gesso'); }], ['a new day', (c) => { c.today = () => 20001; c.trust(); }], ['another name', (c) => { c.identity({ name: 'Rino' }); }]]) {
    const { front, behind, told } = two((c) => { days(c, 20000); climbs(c, 6); }), s = structuredClone(front.s); assert.equal(s.fights, 6); touch(behind); check({ s: kept() }, s); check(behind, s); check(new Career(), s); assert.deepEqual(told, [[0, 6]], `${name}: told once`); touch(behind); assert.equal(told.length, 1); const k = kept(); assert.deepEqual([k.fights, k.beaten.length, k.own.includes('g_molo'), k.gems >= s.gems], [s.fights, s.beaten.length, true, true], `${name}: from now on it is his career`);
  }
  const { front, behind } = two(() => {}); for (let i = 0; i < 40; i++) { behind.s.set.sfx = 0.2 + i / 100; behind.save(); front.follow(); } const late = new Career(); front.settle(FOES[0], KO); late.s.n = 90; late.s.set.sfx = 0.9; late.save(); assert.equal(kept().fights, 1, 'more saves are not more career'); assert.equal(late.s.fights, 1);
});
test('what is finished in the page left behind counts on the career of now: a fight, a training, a purchase', () => {
  { const { front, behind, told } = two((c) => climbs(c, 6)), was = structuredClone(front.s), out = behind.settle(FOES[6], KO); assert.equal(out.first, true, 'the seventh was open over there'); assert.deepEqual([kept().fights, kept().beaten.length, kept().gems, kept().purse], [7, 7, was.gems + (out.gems || 0), was.purse + out.purse]); assert.equal(told.length, 1); front.follow(); assert.equal(front.s.fights, 7); }
  { const { front, behind } = two((c) => climbs(c, 3)), n = front.s.sessions; behind.train({ kind: 'bag', level: 0, points: 900, score: 80, stars: 1 }); assert.deepEqual([kept().fights, kept().sessions], [3, n - 1]); assert.ok(kept().gym.bag); assert.equal(kept().own.includes('g_molo'), true); }
  { const { front, behind } = two((c) => { climbs(c, 6); c.spend({ coins: c.s.purse }, 'shop'); c.save(); }); assert.equal(front.s.purse, 0); assert.equal(behind.buy('t_mare'), false, 'that money was spent over there'); assert.equal(kept().fights, 6); }
});
test('the page left behind looks also when nothing is written; after that nothing goes back and forth', () => {
  const { front, behind, told } = two((c) => climbs(c, 4)), set = localStorage.setItem; let n = 0; localStorage.setItem = (...a) => { n++; set(...a); }; try { assert.equal(behind.follow(), true); assert.equal(behind.s.fights, 4); assert.equal(behind.follow(), false); behind.save(); front.follow(); front.save(); assert.equal(n, 0); assert.equal(told.length, 1); } finally { localStorage.setItem = set; }
});
test('a career begun again on purpose wins in every page, and one begun in another page is not covered', () => {
  { const { front, behind } = two((c) => climbs(c, 5)); behind.follow(); front.reset(); assert.equal(kept().fights, 0); behind.s.set.sfx = 0.3; behind.save(); assert.equal(behind.started, false); assert.equal(new Career().started, false); front.begin({ id: 'p_kenji', name: 'Kenji', south: false }); behind.save(); assert.equal(behind.follow(), true); assert.equal(behind.s.id, 'p_kenji'); assert.equal(new Career().s.id, 'p_kenji'); }
  mem.clear(); const [a, b] = [new Career(), new Career()]; a.begin({ id: 'p_nino', name: 'Nino', south: false }); a.settle(FOES[0], KO); b.begin({ id: 'p_malik', name: 'Malik', south: true }); assert.deepEqual([b.s.id, b.s.fights, kept().id, kept().fights], ['p_nino', 1, 'p_nino', 1], 'a page that was at the first one, with nobody yet');
  { const { front, behind } = two(() => {}); front.adopt({ ...structuredClone(front.s), born: 77, after: 0, fights: 2, name: 'Altro' }); assert.equal(kept().born, 77); assert.equal(behind.follow(), false, 'another career, brought in on purpose, is not this one gone farther'); assert.equal(kept().born, 77); }
});
test('a page left open with the game of before writes over what it knows: this one puts itself back, and if it is closed the third copy brings it back', () => {
  const { front, behind } = two((c) => climbs(c, 6)), blind = (s) => { for (const k of [KEY, `${KEY}-3`]) mem.set(k, JSON.stringify(s)); }, s = { ...structuredClone(behind.s), n: 70 };
  blind(s); assert.equal(new Career().s.fights, 6, 'opened again'); assert.equal(front.follow(), false); assert.deepEqual([kept().fights, kept().gear.gloves], [6, 'g_molo'], 'still open: back in its place at once'); blind({ ...s, fights: 9, rec: { w: 9, l: 0, d: 0, ko: 9 } }); assert.equal(front.follow(), true); assert.equal(front.s.fights, 9, 'but whoever has really gone farther is followed');
  mem.clear(); const old = { v: 2, id: 'p_nino', name: 'Nino', fights: 3, n: 8, born: 0, beaten: ['bullone'], rec: { w: 3, l: 0, d: 0, ko: 0 } }; mem.set(KEY, JSON.stringify(old)); const c = new Career(), d = new Career(); assert.ok(c.s.born > 0); assert.equal(d.s.born, c.s.born, 'one from before the dates of birth gets one, and only one'); c.settle(FOES[1], KO); d.s.set.sfx = 0.2; d.save(); assert.equal(kept().fights, 4);
});
test('a cup and a season wait for the fight where they are, and for no other', () => {
  const c = start(), k = { stop: { id: 'x' }, of: 3, step: 1 }; assert.equal(c.stands(null), true); assert.equal(c.stands({ ...k, of: 1, step: 0 }), true); assert.equal(c.stands(k), false); assert.equal(c.stands({ ...k, step: 0 }), true); c.s.cup = { id: 'x', step: 1, hp: 1 }; assert.equal(c.stands(k), true); assert.equal(c.stands({ ...k, step: 0 }), false); assert.equal(c.stands({ season: 1, i: 0, step: 0 }), false); c.s.season.now = { i: 2, leg: 1 }; assert.equal(c.stands({ season: 1, i: 2, step: 1 }), true); assert.equal(c.stands({ season: 1, i: 1, step: 0 }), false);
});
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
