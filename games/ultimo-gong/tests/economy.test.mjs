// The economy of the career: the wallet, the days, the missions, the goals, the shop, and what a server may change. economy.js has the numbers, wallet.js the rules, career.js puts them together.
import './three.mjs';
import fs from 'node:fs';
import test from 'node:test'; import assert from 'node:assert/strict';
const { BASE, Career, GEAR, isFree, item, RARITIES, repair, SETS, SLOTS, whole } = await import('../web/src/career.js'), { blend, ECO, RATE, tune } = await import('../web/src/economy.js'), W = await import('../web/src/wallet.js');
const { FOES } = await import('../web/src/roster.js'), { card, purseOf, stop, STOPS } = await import('../web/src/world.js'), { FINISHERS, MOVES } = await import('../web/src/specials.js'), { MONEY } = await import('../web/src/text-money.js'), { KIT } = await import('../web/src/challenge.js'), { VERSION } = await import('../web/src/version.js'), { DIVISIONS, goals } = await import('../web/src/divisions.js');

const MONEY_PAGE = fs.readFileSync(new URL('../docs/ECONOMIA.md', import.meta.url), 'utf8');
const D0 = 20700, copy = (x) => JSON.parse(JSON.stringify(x));
const mem = (v) => { const m = { v, n: 0, read: () => m.v, write(x) { m.v = copy(x); m.n++; }, backup(x) { m.b = x; } }; return m; };
/** A career just begun, with x in its save, on this day. */
const born = (x = {}, day = D0) => { const c = new Career(mem({ v: 3, id: 'p_nino', name: 'Nino', lesson: true, born: 77, ...x })); c.today = () => day; return c; };
const KO = { winner: 'p', how: 'KO', round: 1, time: 20, tally: { dodged: 12, parried: 6, combos: 6, landed: 70 } }, LOST = { winner: 'f', how: 'KO', round: 1, time: 9, tally: {} }, POINTS = { winner: 'p', how: 'PUNTI', round: 3, time: 100, left: 0.5 };
const wallet = (c) => [c.s.purse, c.s.gems], real = (p) => p.kind !== 'gym' && !['it-title', 'it-bout'].includes(p.id);

// ---- the save ------------------------------------------------------------------------------------------------------------
test('an old save keeps its purse and gets the rest', () => {
  const s = repair({ v: 2, id: 'p_nino', purse: 1234, own: ['g_molo'], gear: { gloves: 'g_molo' } }); assert.deepEqual([s.purse, s.gems, s.gear.gloves], [1234, 0, 'g_molo']); assert.deepEqual(s.eco, W.blank()); assert.deepEqual(s.paid, []); assert.equal(s.fight, null); assert.deepEqual(repair(s), s);
});
test('rubbish in every field becomes something good, and stays as it is', () => {
  for (const bad of [null, 5, 'x', [], { day: NaN, in: -4, log: [[1, 'x', 1e99, 2], 7], d: { n: { a: 'b', fights: 2.4 } }, keys: ['../'], sore: { bullone: 2, zzz: 1 }, owed: { n: 'x' }, feats: ['toString', 'dieci', 'dieci'], learnt: ['faro', 'nope'], offer: '<b>' }]) {
    const s = repair({ v: 3, id: 'p_nino', gems: bad, eco: bad, paid: bad, fight: bad }); assert.deepEqual(repair(s), s); const { owed, ...e } = s.eco; assert.ok(!/NaN|null/.test(JSON.stringify(e))); assert.ok(owed === null || owed.n > 0); assert.ok(Number.isInteger(s.gems) && s.gems >= 0);
  }
  const s = repair({ v: 3, id: 'p_nino', eco: { learnt: ['faro'], day: D0 }, finish: 'faro' }); assert.equal(s.finish, 'faro', 'a move bought is still the one chosen');
});
test('the game of before saves over it: what it does not know comes back from the copy, what was played there counts', () => {
  const c = born({ purse: 900, gems: 9 }); c.tick(); c.claim('in'); c.buy('g_ottone'); const spare = copy(c.s), old = { ...spare, v: 2, n: spare.n + 5, purse: 777, gear: { ...spare.gear, gloves: 'g_base' }, own: spare.own.filter((x) => x !== 'g_ottone') }; for (const k of ['gems', 'eco', 'paid', 'fight']) delete old[k];
  const s = repair(whole(old, spare)); assert.deepEqual([s.purse, s.gems, s.eco.in], [777, 9, 1]); assert.ok(s.own.includes('g_ottone')); assert.equal(s.gear.gloves, 'g_ottone'); const other = repair(whole({ ...old, born: 78 }, spare)); assert.equal(other.gems, 0, 'another career takes nothing from this one');
});
/** What the game of before writes of this save, opened there and saved again: it throws away what it does not know. begun: another career, begun over there at that hour. */
const before = (s, more = {}, begun = 0) => { const o = copy({ ...(begun ? { ...repair({}), set: s.set, born: begun, after: s.born, id: 'p_malik', name: 'Malik', lesson: true } : s), v: 2, n: begun ? 3 : s.n + 5, ...more }); for (const k of ['gems', 'eco', 'paid', 'fight', 'halves']) delete o[k]; o.set = { ...o.set }; for (const k of ['amb', 'tAuto']) delete o.set[k]; return o; };
test('begun again in the game of before: what stays when one begins again here stays there too, and nothing is given twice', () => {
  const c = born({ gems: 300, purse: 900 }); c.tick(); const t = c.tag; c.arrive([[`${t}-abcdefgh12`, 'coins', 5000]]); c.settle(FOES[0], KO); const got = c.claims().filter((x) => x.ok).map((x) => x.id); for (const id of got) assert.ok(c.claim(id), id); assert.ok(got.includes('in') && got.some((x) => x.startsWith('feat:'))); assert.ok(c.buy('k_sale', 'gems') && c.buy('cardine', 'gems') && c.buy('g_ottone')); const spare = copy(c.s), here = born(copy(c.s)); here.reset(); here.begin({ id: 'p_malik', name: 'Malik', south: false });
  for (const old of [before(spare, { purse: 350 }, 200), before(spare, { purse: 350, after: 150 }, 200)]) { // the second: begun again twice, so the one it replaces is a career that this game has never seen
    const s = repair(whole(old, spare)); assert.deepEqual([s.gems, s.purse, s.eco.bank, s.eco.tag, s.eco.last, s.paid.length], [spare.gems, 5350, 5000, t, D0, 0]); assert.deepEqual(s.eco, { ...here.s.eco, log: [] }); assert.ok(s.own.includes('k_sale') && !s.own.includes('g_ottone')); assert.deepEqual(s.eco.learnt, ['cardine']); assert.equal(s.set.amb, spare.set.amb);
    const d = new Career(mem(s)); d.today = () => D0; assert.deepEqual(d.arrive([[`${t}-abcdefgh12`, 'coins', 5000]]), { coins: 0, gems: 0 }); d.settle(FOES[0], KO); for (const id of got) assert.equal(d.claim(id), null, id);
  }
  assert.equal(repair(whole(before(spare, { after: 0 }, 200), spare)).gems, 0, 'one that did not take its place gets nothing'); assert.equal(repair(whole(before(spare, { after: 60 }, 200), spare)).gems, 0, 'nor one that took the place of an older one');
});
test('a visit of the game of before leaves the settings that it does not know, and the line of the glass, as he had put them', () => {
  const c = born({ halves: true }); Object.assign(c.s.set, { tSwap: true, tSplit: 0.4, amb: 0.2, tAuto: false }); let s = copy(c.s); for (let i = 0; i < 3; i++) { s = copy(repair(whole(before(s), s))); assert.deepEqual([s.set.tSplit, s.set.amb, s.set.tAuto, s.halves], [0.4, 0.2, false, true]); }
  const line = (was, set) => { const x = copy(s); x.set.tSwap = was; const o = before(x); Object.assign(o.set, set); return repair(whole(o, x)).set.tSplit; }; // over there it is the share of the legs, whichever side they are on
  assert.deepEqual([line(true, { tSplit: 0.45 }), line(false, { tSplit: 0.45 }), line(false, { tSwap: true }), line(true, { tSwap: false }), line(true, { music: 0 })].map((x) => Math.round(x * 100)), [55, 45, 60, 40, 40]);
});
test('a career from before the careers had a date of birth: it gets one and keeps it, and another face over there does not make it another career', () => {
  const m = mem({ v: 2, id: 'p_nino', name: 'Nino', fights: 9, rec: { w: 8, l: 1, d: 0, ko: 3 }, beaten: FOES.slice(0, 6).map((f) => f.id), n: 40 }), c = new Career(m); assert.ok(c.s.born > 1e12); const { born: at } = c.s; c.gain({ gems: 60 }, 'other'); c.settle(FOES[0], KO); assert.equal(m.v.born, at); assert.equal(new Career(m).s.born, at); assert.equal(new Career(mem({ v: 3 })).s.born, 0, 'nobody is there yet');
  const spare = copy(c.s), paid = spare.paid.length; assert.ok(paid); const same = (x) => repair(whole(before(spare, { id: 'p_malik', name: 'Malik', ...x }), spare)); assert.deepEqual([same().gems, same().paid.length], [spare.gems, paid]); assert.equal(same({ born: 0 }).gems, spare.gems, 'the page had been left open since before the date'); assert.equal(same({ born: 0, fights: 2, rec: { w: 2, l: 0, d: 0, ko: 0 } }).gems, 0, 'one with less behind it is somebody else');
});

// ---- the days ------------------------------------------------------------------------------------------------------------
test('the first day, the next, a clock put back and one put forward', () => {
  let day = D0; const c = born(); c.today = () => day; assert.deepEqual(c.tick(), { coins: 0, gems: 0 }); assert.ok(c.claims().find((x) => x.id === 'in').ok); assert.deepEqual(c.claim('in'), { coins: 100, gems: 0 }); assert.equal(c.claim('in'), null, 'one a day');
  day--; assert.equal(c.tick(), null); assert.equal(c.claim('in'), null); assert.ok(!c.claims().some((x) => x.kind === 'day')); c.s.eco.did = 1; // he has fought: the next day begins by itself
  day = D0 + 40; c.tick(); assert.deepEqual(c.claim('in'), { coins: 150, gems: 0 }); for (day = D0 + 39; day > D0; day--) { assert.equal(c.tick(), null); assert.equal(c.claim('in'), null); } day = 0; c.tick(); assert.equal(c.claim('in'), null); assert.equal(c.s.purse, 250);
});
test('days of the calendar, the change of the hour too, and clocks that nobody can believe', () => {
  for (const [y, m, d] of [[2027, 2, 28], [2027, 2, 27], [2027, 9, 31]]) { const a = W.dayOf(new Date(y, m, d, 0, 0, 1).getTime()), b = W.dayOf(new Date(y, m, d, 23, 59, 59).getTime()); assert.equal(a, b); assert.equal(W.dayOf(new Date(y, m, d + 1, 0, 30).getTime()), a + 1); }
  assert.equal(W.dayOf(0), 0); assert.equal(W.dayOf(new Date(2300, 1, 1).getTime()), 0); assert.equal(W.dayOf(NaN), 0); assert.equal(W.weekOf(W.dayOf(new Date(2026, 11, 28, 12).getTime())), W.weekOf(W.dayOf(new Date(2026, 11, 27, 12).getTime())) + 1, 'a week begins on Monday');
});
test('the very first day is asked about too, when it is years after this version was made: a wrong date for one evening burns nothing', () => {
  const [d, m, y] = VERSION.split(' ')[0].split('.').map(Number), made = W.dayOf(new Date(y, m - 1, d, 12).getTime()); let day = made + 1600; const c = born(); c.today = () => day; assert.equal(c.tick(), null); c.settle(FOES[0], KO); assert.equal(c.s.eco.day, 0); assert.deepEqual(c.claims().filter((x) => x.kind === 'in').map((x) => [x.ok, x.shut]), [[false, 'date']]); assert.equal(c.claim('in'), null);
  let n = 0; for (day = made; day < made + 100; day++) { c.tick(); if (c.s.eco.day === day) n++; c.settle(FOES[0], KO); } assert.equal(n, 100); const e = born(); e.today = () => made + 1600; assert.ok(e.trust(), 'and whoever says that it is right plays on'); assert.equal(e.s.eco.day, made + 1600); const f = born(); f.today = () => made + 300; assert.ok(f.tick(), 'a game taken from its box months later');
});

// ---- missions, goals, videos ---------------------------------------------------------------------------------------------
test('a mission is counted, taken once, and paid by itself when the day is over', () => {
  let day = D0; const c = born(); c.today = () => day; c.tick(); c.settle(FOES[0], KO); const l = c.claims().filter((x) => x.kind === 'day'); assert.equal(l.length, 3); const ready = l.filter((x) => x.ok); assert.ok(ready.length); const was = wallet(c), got = c.claim(ready[0].id);
  assert.deepEqual(wallet(c), [was[0] + got.coins, was[1] + 1]); assert.equal(c.claim(ready[0].id), null); day++; assert.equal(c.tick().gems, ready.length - 1); assert.equal(c.claims().filter((x) => x.kind === 'day' && x.n).length, 0);
});
test('every mission comes up within 24 days, and within 24 weeks', () => { for (const E of [ECO.day, ECO.week]) { const all = new Set(); for (let d = D0; d < D0 + 24; d++) { const t = W.tasks(E, d); assert.equal(t.length, 3); for (const x of t) all.add(x[0]); } assert.equal(all.size, E.groups.flat().length); } });
test('the prize once more: once, never more than so much, never after a towel', () => {
  const c = born(); c.tick(); const out = c.settle(FOES[0], KO), n = c.s.purse; assert.deepEqual(out.double, { coins: 350 }); assert.equal(c.double(out).coins, 350); assert.equal(c.s.purse, n + 350); assert.equal(c.double(out), null);
  c.settle(FOES[0], KO); assert.ok(c.s.eco.owed); assert.equal(c.settle(FOES[0], { winner: 'f', how: 'TKO', round: 1, time: 0, forfeit: true }).purse, 0); assert.equal(c.s.eco.owed, null);
  const d = born({ beaten: FOES.map((f) => f.id), won: STOPS.filter(real).map((p) => p.id).filter((id) => id !== 'le-ultimo') }), p = stop('le-ultimo'); assert.equal(d.settleStop({ ...card(p, 0, p.lv), stop: p, step: 0 }, KO).double.coins, ECO.double.most);
});
test('a free video three times a day, then it is not offered', () => { const c = born(); c.tick(); for (let i = 0; i < ECO.video.day; i++) assert.deepEqual(c.claim('video'), { coins: 0, gems: ECO.video.gems }); assert.equal(c.claim('video'), null); assert.ok(!c.claims().some((x) => x.kind === 'video')); assert.equal(c.claims({ video: true }).find((x) => x.kind === 'video').left, 0); });
test('losing on purpose against somebody never beaten pays less and less; a win forgets it', () => { const c = born(); assert.deepEqual([1, 2, 3, 4].map(() => c.settle(FOES[0], LOST).purse), [60, 60, 20, 20]); c.settle(FOES[0], KO); assert.deepEqual(c.s.eco.sore, {}); });
test('the gems of a stop come with the first win only', () => {
  const c = born({ beaten: FOES.slice(0, 5).map((f) => f.id), won: ['it-roma', 'it-palermo'] }), p = stop('it-dare'), k = () => ({ ...card(p, 0, p.lv), stop: p, step: 0 }), a = c.settleStop(k(), KO), b = c.settleStop(k(), KO); assert.deepEqual([a.gems, b.gems], [5, 0]); assert.ok(b.double.coins <= ECO.double.most);
});
test('a finished career finds what it has already deserved', () => {
  const c = born({ beaten: FOES.map((f) => f.id), won: STOPS.map((p) => p.id), rec: { w: 90, l: 3, d: 0, ko: 60 }, season: { won: 1 } }), g = c.collect(); assert.deepEqual([g.coins, g.gems, g.list.length], [28700, 125, 25]); assert.equal(c.collect(), null, 'once'); assert.deepEqual(repair(c.s), c.s); const ready = c.claims().filter((x) => x.kind === 'feat' && x.ok); assert.ok(ready.length >= 12); assert.ok(JSON.stringify(c.s).length < 6000);
  const was = c.s.gems; for (const x of ready) assert.ok(c.claim(x.id), x.id); for (const x of ready) assert.equal(c.claim(x.id), null, x.id); assert.equal(c.s.gems, was + ready.reduce((n, x) => n + x.gems, 0));
});
test('a season has a division to finish: the result says the goals it has reached and the division it opens', () => {
  const c = born({ beaten: FOES.slice(0, 5).map((f) => f.id) }), out = c.settle(FOES[5], KO); assert.equal(out.division, 'locale'); assert.ok(out.goals.list.some((x) => x.division === 'dilettanti' && x.goal === 'boss')); assert.ok(out.goals.coins >= 550); assert.equal(c.settle(FOES[5], KO).division, undefined);
});

// ---- the shop ------------------------------------------------------------------------------------------------------------
test('buying: divisions, packs of which something is already his, things for gems only, back to the plain one', () => {
  const c = born({ purse: 2000, gems: 50 }); assert.equal(c.hinder('g_maestrale'), 'div'); assert.equal(c.price('p_ottone').coins, 1190); assert.ok(c.buy('g_ottone')); assert.equal(c.price('p_ottone').coins, Math.round((900 * 0.85) / 10) * 10, 'nothing is paid twice'); assert.ok(c.buy('p_ottone')); assert.equal(c.price('p_ottone'), null); assert.equal(c.buy('p_ottone'), false); assert.equal(c.s.gear.boots, 'b_ottone');
  assert.equal(c.hinder('k_sale'), 'way', 'not for Monete'); assert.ok(c.buy('k_sale', 'gems')); assert.equal(c.buy('k_brace'), false); assert.equal(c.buy('cardine', 'gems'), false, 'not enough gems'); assert.ok(c.bare('gloves')); assert.equal(c.s.gear.gloves, 'g_base'); assert.deepEqual(repair(c.s), c.s);
  assert.deepEqual(['g_mondo', 'risacca', 'nope'].map((id) => c.hinder(id)), ['have', 'have', 'have'], 'not for sale'); assert.equal(c.buy('constructor'), false); assert.equal(born({ purse: 1e6 }).hinder('p_rintocco'), 'div');
});
test('a move that is bought is used, is read back, and stays out of a challenge by message', () => {
  const c = born({ purse: 5000 }); assert.ok(c.buy('cardine')); assert.ok(c.techniques.moves.includes('cardine')); assert.ok(c.player().spec.moves.includes('cardine')); assert.ok(!c.player({ bought: false }).spec.moves.includes('cardine')); assert.deepEqual(repair(c.s), c.s); assert.equal(c.answers('pivot'), 'cardine'); assert.equal(c.have('moves'), born().have('moves'), 'not learned: the goals count only what was won');
  const d = born({ own: ['g_oro', 'g_mondo'], purse: 0 }); d.s.gear.gloves = 'g_oro'; assert.ok(d.player().perks.power); assert.equal(d.player({ bought: false }).perks.power, undefined, 'nor what can be paid for');
});
test('one thing a week costs less, the same until Sunday, and never twice', () => {
  let day = D0; const c = born(); c.today = () => day; c.tick(); const o = c.s.eco.offer, w = c.s.eco.week; assert.ok(o); assert.equal(c.price(o).cut, ECO.offer.cut); assert.ok(c.price(o).coins < c.price(o).full.coins); c.s.eco.did = 1; day++; c.tick(); assert.equal(c.s.eco.offer, o); c.s.purse = 1e6; assert.ok(c.buy(o)); assert.equal(c.s.eco.offer, ''); c.s.eco.did = 1; day += 7; c.tick(); assert.ok(c.s.eco.week > w); assert.ok(c.s.eco.offer && c.s.eco.offer !== o);
});
test('sessions: two a day, never more than twelve', () => { const c = born({ purse: 5000, sessions: 11 }); assert.equal(c.hinder('session'), 'full', 'no day has begun'); c.tick(); assert.ok(c.buy('session')); assert.equal(c.s.sessions, 12); assert.equal(c.buy('session'), false); c.s.sessions = 3; assert.ok(c.buy('session')); assert.equal(c.buy('session'), false); assert.equal(c.s.purse, 4000); });
test('how many sessions can be kept is one number, in economy.js: a fight, a stop, a season and the shop all keep to it, and whoever has more already loses none', async () => {
  const { deal } = await import('../web/src/season.js'), { MoneyPages } = await import('../web/src/pages-money.js'), { T } = await import('../web/src/text.js'), p = STOPS.find((x) => x.kind === 'rival'), all = STOPS.filter(real).map((x) => x.id), full = { beaten: FOES.map((f) => f.id), won: all };
  const by = { fight: (c) => c.settle(FOES[0], KO), stop: (c) => c.settleStop({ ...card(p, 0, p.lv), stop: p, step: 0 }, LOST), season: (c) => { assert.ok(c.newSeason(5)); c.settleSeason(deal(c.s), KO); } }, has = (k, n) => { const c = born({ ...(k === 'season' ? full : k === 'stop' ? { beaten: full.beaten } : {}), sessions: n }); by[k](c); return c.s.sessions; }, shop = (n) => { const c = born({ purse: 5000, sessions: n }); c.tick(); return [c.hinder('session'), MoneyPages.whySession.call({ c })]; };
  assert.equal(ECO.session.most, 12); const same = (most) => { for (const k in by) assert.deepEqual([most - 1, most, most + 3].map((n) => has(k, n)), [most, most, most + 3], `${k}, up to ${most}`); assert.deepEqual([most - 1, most].map(shop), [['', ''], ['full', T.store.sessions]]); };
  same(12); try { tune({ session: { most: 6 } }); same(6); } finally { tune(null); }
});
test('what is worn together stops at the limit, and nobody who had the things of before is lowered', () => {
  const NEW = Object.values(SETS).flat(), by = (k) => GEAR.filter((g) => g.slot === k && !NEW.includes(g.id)); for (const a of by('gloves')) for (const b of by('shorts')) for (const d of by('boots')) { const sum = {}; for (const g of [a, b, d]) for (const [n, v] of Object.entries(g.perks)) sum[n] = (sum[n] || 0) + v; for (const n in sum) assert.ok(sum[n] <= ECO.caps[n] + 1e-9, `${a.id} ${b.id} ${d.id} ${n} ${sum[n]}`); }
  const c = born(); for (const l of Object.values(SETS)) for (const [n, v] of Object.entries(c.perks(Object.fromEntries(l.map((id) => [item(id).slot, id]))))) assert.ok(v <= ECO.caps[n], `${l[0]} ${n} ${v}`);
});
test('the catalogue: every id exists, every piece has a rarity and a name of its own, two free ones in each place, and the letters of before still count from the beginning', () => {
  for (const g of GEAR) assert.ok(RARITIES.includes(g.rarity), g.id); for (const id of Object.keys(ECO.gear)) assert.ok(item(id), id); for (const id of Object.keys(ECO.moves)) assert.ok(MOVES[id] || FINISHERS[id], id); for (const P of Object.values(ECO.packs)) for (const id of P.of) assert.ok(ECO.gear[id] || ECO.moves[id], id); for (const id of ECO.offer.of) assert.ok(ECO.gear[id] || ECO.moves[id], id);
  for (const k of SLOTS) { const l = GEAR.filter((g) => g.slot === k); assert.equal(l[0].id, BASE[k]); assert.ok(l.filter(isFree).length >= 2); } assert.equal(new Set(GEAR.map((g) => `${g.slot} ${g.name}`)).size, GEAR.length); for (const g of GEAR) assert.ok(KIT[g.slot].includes(g.id), g.id);
  for (const g of GEAR) if (g.price && g.gems) assert.equal(g.gems * RATE, g.price, `${g.id}: no way is a trap`); for (const [id, [coins, gems]] of Object.entries(ECO.moves)) assert.equal(gems * RATE, coins, id);
});

// ---- during a fight ------------------------------------------------------------------------------------------------------
test('what a win would pay is what a win on points pays, at every stop and at home, the first time and after', () => {
  for (const p of STOPS.filter(real)) for (const won of [[], [p.id]]) for (let i = 0; i < (p.field?.length || 1); i++) { const c = born(), k = { ...card(p, i, p.lv), stop: p, step: i }; c.s.won = [...won]; assert.equal(c.stake(k, null), c.settleStop(k, POINTS).purse, `${p.id} ${i}`); }
  for (const f of FOES) { const c = born(); assert.equal(c.stake(null, f), c.settle(f, POINTS).purse, f.id); } for (const k of ['free', 'net', 'guest']) assert.equal(born().stake({ [k]: true }, FOES[0]), 0);
});
test('a boost is paid from the purse, a share of what is at stake; standing up from the gems; never without', () => {
  const c = born({ purse: 100, gems: 19 }); assert.deepEqual(c.boosts(0), []); assert.deepEqual(c.boosts(3000).map((b) => [b.id, b.coins]), [['vita', 240], ['fiato', 120], ['grinta', 150], ['adrenalina', 180]]); assert.deepEqual(c.boosts(1e5).map((b) => b.coins), [2400, 1200, 1500, 1800]); assert.ok(c.payBoost('vita', 300)); assert.equal(c.s.purse, 60); assert.equal(c.payBoost('vita', 30000), false); assert.equal(c.payBoost('nope', 300), false);
  assert.ok(c.payRescue()); assert.equal(c.s.gems, 9); assert.equal(c.payRescue(), false); tune({ off: ['boosts', 'rescue'] }); assert.deepEqual(c.boosts(300), []); assert.equal(c.rescue, 0); assert.equal(c.payRescue(), false); tune(null);
});

// ---- what comes from the account -----------------------------------------------------------------------------------------
test('what comes from the account comes once, only to its own career, and is spent last', () => {
  const c = born(), t = c.tag; assert.match(t, /^[a-f0-9]{8}$/); const l = [[`${t}-abcdefgh12`, 'coins', 5000], ['ffffffff-abcdefgh', 'coins', 9]]; assert.deepEqual(c.arrive(l), { coins: 5000, gems: 0 }); assert.deepEqual(c.arrive(l), { coins: 0, gems: 0 }); const d = new Career(c.store); assert.deepEqual(d.arrive(l), { coins: 0, gems: 0 }); d.reset(); assert.equal(d.s.purse, 5000, 'he had paid for them'); assert.deepEqual(d.arrive(l), { coins: 0, gems: 0 });
  const e = born({ purse: 1000 }); e.arrive([[`${e.tag}-aaaaaaaaaaaa`, 'coins', 5000]]); assert.equal(e.s.eco.bank, 5000); e.spend({ coins: 900 }, 'shop'); assert.equal(e.s.eco.bank, 5000); e.spend({ coins: 2100 }, 'shop'); assert.equal(e.s.eco.bank, 3000); e.gain({ coins: 700 }, 'fight'); e.reset(); assert.equal(e.s.purse, 3000);
});
test('starting again gives nothing twice: gems and what they bought stay, the prizes of the day are not taken again', () => {
  const c = born({ gems: 60, purse: 800 }); c.tick(); c.claim('in'); c.buy('k_sale', 'gems'); c.buy('g_ottone'); c.reset(); assert.equal(c.s.gems, 40); assert.equal(c.s.purse, 0); assert.ok(c.s.own.includes('k_sale') && !c.s.own.includes('g_ottone')); assert.equal(c.claim('in'), null); assert.deepEqual(repair(c.s), c.s);
  // The missions of the day and of the week are of the day and of the week, not of the career: what was taken is taken, what was done stays done.
  const win = () => { for (let i = 0; i < 12; i++) d.settle(FOES[0], KO); for (let i = 0; i < 4; i++) d.train({ kind: 'bag', level: 0, points: 60, score: 90, stars: 7 }); }, d = born(); d.tick(); win(); const l = d.claims().filter((x) => x.ok && ['day', 'week'].includes(x.kind)); assert.ok(l.some((x) => x.kind === 'day') && l.some((x) => x.kind === 'week')); const last = l.pop(); for (const x of l) assert.ok(d.claim(x.id), x.id);
  for (let i = 0; i < 3; i++) { d.reset(); win(); for (const x of l) assert.equal(d.claim(x.id), null, x.id); assert.equal(d.claims().find((x) => x.id === last.id).ok, true, 'one that was ready can still be taken'); } assert.ok(d.claim(last.id)); assert.equal(d.claim(last.id), null); assert.deepEqual(repair(d.s), d.s);
  // A feat is of whoever plays, and is paid once; titles and divisions are of the career: a new one wins them again, and that is written where the owner reads (docs/ECONOMIA.md).
  const e = born({ beaten: FOES.slice(0, 8).map((f) => f.id) }), title = () => e.settle(FOES[8], KO), one = title(); assert.ok(one.gems > 0 && one.goals.list.some((x) => x.goal === 'boss')); assert.ok(e.claim('feat:cintura')); const had = e.s.gems; e.reset(); assert.equal(e.s.gems, had); for (const f of FOES.slice(0, 8)) e.settle(f, KO); const again = title(); assert.equal(again.gems, one.gems, 'the title'); assert.ok(again.goals.list.some((x) => x.goal === 'boss'), 'the division'); assert.equal(e.claim('feat:cintura'), null, 'not the feat');
  assert.match(MONEY_PAGE, /Se si ricomincia da capo.*restano.*pagano di nuovo, anche le\s+gemme.*Missioni, accessi e traguardi già presi non pagano una seconda volta/s);
});
test('the page that tells what gems are for counts as the shop does', () => {
  const both = GEAR.filter((g) => g.price && g.gems).length, only = GEAR.filter((g) => !g.price && g.gems).length, moves = Object.values(ECO.moves); assert.ok(moves.every(([coins, gems]) => coins && gems)); assert.deepEqual([both, only, moves.length], [9, 8, 24]); assert.ok(MONEY_PAGE.includes('in carriera tutte le 24 mosse in vendita, i nove pezzi dei tre completi più cari, otto pezzi solo da vedere e la rialzata')); assert.doesNotMatch(MONEY_PAGE, /quasi tutto quello che costa Monete/);
});

// ---- the numbers from outside, the words, the sums ------------------------------------------------------------------------
test('one move, two shops: what the page on the money and the page of the gym say of the career is what it asks and what it gives', async () => {
  const { CONFIG } = await import('../server/config.js'), { WARES } = await import('../web/src/wares.js'), P = CONFIG.market.prices, two = WARES.filter((w) => ['move', 'finisher'].includes(w.kind)).map((w) => [w.ref, (P[w.id] || P[w.tier] || P[w.kind]).gems, ECO.moves[w.ref]?.[1]]).filter(([, a, b]) => a && b);
  assert.equal(two.length, 9); for (const [id, there, here] of two) assert.ok(here * 2 < there, `${id}: ${here} gems in the career, ${there} online`); const maroso = two.find(([id]) => id === 'maroso'); assert.ok(MONEY_PAGE.replace(/\s+/g, ' ').includes(`Nove tra mosse e finali si vendono in gemme sia nella Vetrina sia nel negozio della carriera, e in carriera costano meno della metà: il Maroso ${maroso[2]} gemme invece di ${maroso[1]}.`));
  const c = born({ beaten: [FOES[0].id] }), at = (kind) => ({ stop: STOPS.find((p) => p.kind === kind), step: 0, of: 1, heal: 0.5, time: 60 }), gives = [c.settle(FOES[1], LOST), c.settleStop(at('rival'), LOST), c.settle(FOES[0], KO), c.settleStop(at('dare'), LOST)].map((o) => o.sessions); assert.deepEqual(gives, [2, 1, 0, 0]);
  assert.match(fs.readFileSync(new URL('../docs/OATH-FASE-3.md', import.meta.url), 'utf8').replace(/\s+/g, ' '), /due con un incontro di casa ancora da vincere, una con una tappa all'estero ancora da vincere o con una stagione, nessuna con una rivincita o una sfida speciale\./);
});
test('a server changes a number within its limits, and says no to the rest before anybody sees it', () => {
  tune({ gear: { g_ottone: [400, 0, 0] }, off: ['carillon'] }); const c = born({ purse: 400 }); assert.equal(item('g_ottone').price, 400); assert.equal(c.hinder('carillon'), 'off'); assert.ok(c.buy('g_ottone')); tune(null); assert.equal(item('g_ottone').price, 500); assert.ok(c.s.own.includes('g_ottone'), 'what is his is his');
  for (const [x, at] of [[{ caps: { power: 0.05 } }, /career\.caps/], [{ nope: 1 }, /career\.nope/], [{ gear: { g_molo: [350, 7, 0] } }, /career\.gear\.g_molo/], [{ gear: { g_molo: [87.5, 0, 0] } }, /g_molo/], [{ gear: { g_molo: [350, 0] } }, /g_molo/], [{ off: ['tutto'] }, /career\.off/], [{ boosts: { most: 3 } }, /boosts\.most/], [[], /career/]]) assert.throws(() => blend(x, true), at); assert.equal(blend({ gear: { g_molo: [350, 7, 0] } }).gear.g_molo[1], 0, 'nothing begins to cost gems'); assert.equal(blend({ boosts: { most: 1 } }, true).boosts.most, 1); assert.equal(blend({ boosts: { most: 8 } }).boosts.most, 2, 'boosts can be taken away, never added');
});
test('from outside nothing becomes impossible, and nothing says one number and wants another: divisions, the goals of a career, the days of a week', () => {
  const week = (n) => ({ week: { groups: [ECO.week.groups[0], ECO.week.groups[1], [ECO.week.groups[2][0], ['days', n, 250]]] } }), was = blend();
  for (const [x, at, of] of [[{ gear: { g_rintocco: [64000, 1280, 5] } }, /gear\.g_rintocco\.2/, (E) => E.gear.g_rintocco], [{ gear: { g_maestrale: [1900, 0, 9] } }, /g_maestrale/, (E) => E.gear.g_maestrale], [{ moves: { faro: [18000, 360, 12] } }, /moves\.faro\.2/, (E) => E.moves.faro], [{ feats: { dieci: ['wins', 12, 500, 5] } }, /feats\.dieci\.1/, (E) => E.feats.dieci], [{ feats: { valore: ['worth', 280, 1000, 10] } }, /feats\.valore\.1/, (E) => E.feats.valore], [week(8), /week\.groups\.2\.1\.1/, (E) => E.week.groups[2][1]], [week(16), /week\.groups/, (E) => E.week.groups[2][1]]]) { assert.throws(() => blend(x, true), at); assert.deepEqual(of(blend(x)), of(was), 'and on the phone it is as if it had not been said'); }
  assert.deepEqual([blend({ gear: { g_bora: [9000, 180, 4], g_rintocco: [64000, 1280, 1] } }, true).gear.g_bora, blend({ gear: { g_rintocco: [64000, 1280, 1] } }, true).gear.g_rintocco[2], blend({ feats: { dieci: ['wins', 10, 2000, 20] } }, true).feats.dieci, blend(week(7), true).week.groups[2][1]], [[9000, 180, 4], 1, ['wins', 10, 2000, 20], ['days', 7, 250]], 'the rest can be changed as before');
  const nums = (t) => (t.match(/\d[\d.]*/g) || []).map((n) => +n.replace(/\./g, '')); for (const [id, [, of]] of Object.entries(ECO.feats)) for (const n of nums(MONEY.money.feats[id].join(' '))) assert.equal(n, of, `${id}: the words and the rule say the same number`);
});
test('a word for every mission, goal and pack, none empty, no dash of a printer and no euro', () => {
  const M = MONEY.money; for (const E of [ECO.day, ECO.week]) for (const [k, n] of E.groups.flat()) for (const x of [1, n]) { const t = M.tasks[k](x); assert.ok(t && !/undefined|NaN/.test(t), k); } assert.deepEqual(Object.keys(M.feats), Object.keys(ECO.feats)); for (const [k, v] of Object.entries(M.feats)) assert.ok(v.length === 2 && v.every(Boolean), k); assert.deepEqual(Object.keys(M.packs), Object.keys(ECO.packs)); for (const k of Object.keys(ECO.caps)) assert.ok(MONEY.perks[k] || ['power', 'speed', 'hp', 'stamina', 'grit', 'chin', 'guard'].includes(k), k);
  assert.ok(!/[\u2013\u2014€]/.test(JSON.stringify(M, (k, v) => (typeof v === 'function' ? String(v) : v)))); assert.equal(MONEY.pt(1200), '1.200\u00a0Monete'); assert.equal(MONEY.pt(1), '1\u00a0Moneta'); assert.equal(MONEY.gm(1), '1\u00a0gemma'); const c = born(); c.tick(); for (const x of c.claims({ video: true })) assert.ok(x.name && !/undefined/.test(x.name + x.say), x.id);
});
test('the career pays for everything: the purses of the road, each fight won once, against all that playing does not teach', () => {
  const road = FOES.reduce((n, f) => n + f.purse, 0) + STOPS.filter(real).reduce((n, p) => n + purseOf(p), 0), need = Object.values(ECO.gear).reduce((n, x) => n + x[0], 0) + Object.entries(ECO.moves).filter(([id]) => (MOVES[id] || FINISHERS[id]).from === 'shop').reduce((n, [, x]) => n + x[0], 0); assert.deepEqual([road, need], [435800, 309550]); assert.ok(road >= need);
});
test('and for the whole shop, with the moves that can be won too: purses, goals and prizes of the divisions, each taken once', () => {
  const sum = (l) => l.reduce((n, x) => n + x, 0), road = sum(FOES.map((f) => f.purse)) + sum(STOPS.filter(real).map(purseOf)), won = Object.keys(ECO.moves).filter((id) => (MOVES[id] || FINISHERS[id]).from !== 'shop'), all = sum(Object.values(ECO.gear).map((x) => x[0])) + sum(Object.values(ECO.moves).map((x) => x[0])), prizes = sum(Object.values(ECO.feats).map((x) => x[2])) + sum(DIVISIONS.flatMap((d) => goals(born().s, d).map((g) => ECO.divisions[d.id][g.id][0])));
  assert.deepEqual([won.length, all], [22, 496250]); for (const id of won) { const { from } = MOVES[id] || FINISHERS[id]; assert.ok(FOES.some((f) => f.id === from) || stop(from), `${id}: ${from} is somebody to beat`); } assert.ok(road < all, 'the purses alone would not be enough'); assert.ok(road + prizes >= all);
  const say = fs.readFileSync(new URL('../docs/ECONOMIA.md', import.meta.url), 'utf8').replace(/\s+/g, ' '); assert.ok(say.includes('**309.550**') && say.includes('Le altre 22 mosse in vendita si vincono anche sul ring') && say.includes(`**${all.toLocaleString('it-IT')}**`) && !say.includes('Tutto quello che si vende in Monete ne costa'));
});
test('nobody but wallet.js touches Monete and gems', () => {
  const dir = new URL('../web/src/', import.meta.url); for (const f of fs.readdirSync(dir)) if (f.endsWith('.js') && f !== 'wallet.js') { const t = fs.readFileSync(new URL(f, dir), 'utf8'); for (const bad of [/\bs\.(purse|gems)\s*(\+=|-=|\+\+|--)/, /\bpurse\s*[+-]=/, /career\.s\.(purse|gems)\s*=[^=]/]) assert.ok(!bad.test(t), `${f}: ${bad.exec(t)?.[0]}`); }
});
