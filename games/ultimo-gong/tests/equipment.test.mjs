// The equipment of the boxer (2.0, phase 7): the catalogue, what is free, what the career gives, what is paid for, and that no piece of the new ones changes a fight.
import './three.mjs';
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { BASE, Career, GEAR, isFree, item, repair, SLOTS, TABS } = await import('../web/src/career.js');
const { LOOKS } = await import('../web/src/looks.js'), { FOES } = await import('../web/src/roster.js'), { ECO } = await import('../web/src/economy.js'), { FINISHERS, MOVES } = await import('../web/src/specials.js'), { T } = await import('../web/src/text.js');
const { dressed, kitted, ware, WARES, WORN } = await import('../web/src/wares.js'), C = await import('../web/src/challenge.js'), { lookOf } = await import('../web/src/friend.js');
const SMALL = ['socks', 'wraps', 'guard', 'band'], KO = { winner: 'p', how: 'KO', round: 1, time: 20 };
const memory = (v) => { const m = { v, n: 0, kept: [], read: () => m.v, write(x) { m.v = JSON.parse(JSON.stringify(x)); m.n++; }, keep(x) { m.kept.push(x); } }; return m; };
const born = (extra = {}) => new Career(memory({ v: 2, id: 'p_nino', name: 'Nino Ferraro', lesson: true, born: 77, ...extra }));

test('the six kinds of the document are all in the locker room, each with free pieces and pieces to earn', () => {
  assert.deepEqual(Object.keys(TABS), ['gloves', 'shorts', 'boots', 'socks', 'wraps', 'acc']); assert.deepEqual(Object.values(TABS).flat(), SLOTS);
  for (const k of SLOTS) {
    const l = GEAR.filter((g) => g.slot === k); assert.equal(l[0].id, BASE[k], `${k}: the plain one comes first`);
    assert.ok(l.filter(isFree).length >= 2, `${k}: free`); assert.ok(l.filter((g) => !isFree(g)).length >= 2, `${k}: to earn`);
  }
  assert.equal(new Set(GEAR.map((g) => g.id)).size, GEAR.length); assert.equal(new Set(GEAR.map((g) => `${g.slot} ${g.name}`)).size, GEAR.length, 'no two with one name in one place');
});

test('no name in the catalogue or in the shop is that of a maker of real gear', () => {
  const real = /leone|1947|yokkao|venum|everlast|adidas|nike|cleto|reyes|twins|fairtex|rival|title|hayabusa|under armour/i;
  for (const x of [...GEAR, ...WARES]) assert.doesNotMatch(`${x.name} ${x.say || ''} ${JSON.stringify(x.look || '')}`, real, x.id);
});

test('the small things are for the eye only: the same numbers with them as without', () => {
  for (const g of GEAR) if (SMALL.includes(g.slot)) assert.deepEqual(g.perks, {}, g.id);
  const c = born({ rec: { w: 20, l: 0, d: 0, ko: 0 }, purse: 99999, gems: 200 }), was = JSON.stringify([c.perks(), c.player().stats, c.player().spec]);
  for (const g of GEAR) if (SMALL.includes(g.slot)) { if (g.price || g.gems) assert.ok(c.buy(g.id, g.price ? 'coins' : 'gems'), g.id); else assert.ok(c.wear(g.id), g.id); assert.equal(JSON.stringify([c.perks(), c.player().stats, c.player().spec]), was, g.id); }
});

test('gloves, shorts and boots help in the fight, each with what the document asks of them', () => {
  for (const [k, l] of [['gloves', ['power', 'precision', 'speed']], ['shorts', ['hp', 'stamina', 'recovery']], ['boots', ['speed', 'dodge', 'balance']]]) for (const perk of l) assert.ok(GEAR.some((g) => g.slot === k && g.perks[perk] > 0), `${k}: ${perk}`);
});

test('the pages that tell of it have the numbers of today: how many pieces in each place, how many help, how one comes by them, what a move costs', () => {
  const doc = (f) => fs.readFileSync(new URL(`../docs/${f}`, import.meta.url), 'utf8'), page = doc('EQUIPAGGIAMENTO.md'), flow = doc('FIGHTFLOW.md'), help = (g) => Object.keys(g.perks).length > 0, only = (f) => GEAR.filter(f), told = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  for (const [name, places] of [['Guantoni', ['gloves']], ['Calzoncini', ['shorts']], ['Stivaletti', ['boots']], ['Calzettoni', ['socks']], ['Fasce', ['wraps']], ['Accessori: paradenti e bracciale', ['guard', 'band']]]) { const has = places.map((k) => only((g) => g.slot === k)); assert.ok(page.includes(`\n| ${name} | ${has.map((l) => l.length).join(' + ')} | ${has.flat().filter(help).length} |`), name); }
  const won = only((g) => !isFree(g) && !g.price && !g.gems), both = only((g) => g.price && g.gems), gems = only((g) => !g.price && g.gems), span = (l, k) => [Math.min(...l.map((g) => g[k])), Math.max(...l.map((g) => g[k]))].map(told).join(' a ');
  for (const words of [`In tutto ${GEAR.length},`, `**Gratis**: ${only(isFree).length} pezzi`, `${only((g) => g.price).length} pezzi, da ${span(only((g) => g.price), 'price')}`, `da ${span(both, 'gems')}, invece`, `da ${span(gems, 'gems')}, che si prendono solo così`, `in nessun altro modo: ${won.length} pezzi`]) assert.ok(page.includes(words), words);
  const cost = [...flow.matchAll(/^\| ([^|]+?)(?: \(da maestro\))? \|.*\| ([\d.]+) Monete o (\d+) gemme \|$/gm)].map((m) => [m[1], +m[2].replace('.', ''), +m[3]]), named = Object.entries(ECO.moves).filter(([id]) => FINISHERS[id] || MOVES[id].maestro).map(([id, [coins, g]]) => [(T.moves[id] || T.finishers[id]).name, coins, g]);
  const sort = (l) => l.map((x) => x.join(' ')).sort(); assert.deepEqual(sort(cost), sort(named)); assert.ok(flow.includes(`${Object.keys(ECO.moves).length} mosse in tutto`)); assert.doesNotMatch(flow, /le compra online/);
});

test('what can be paid for in the shop and worn has nothing but its look', () => {
  const eye = ['gloves', 'shorts', 'boots', 'socks', 'wraps', 'guard', 'band', 'hair', 'beard', 'ink', 'style'], stats = { power: 40, speed: 40, chin: 40 };
  const sold = WARES.filter((w) => eye.includes(w.kind)); for (const k of ['socks', 'band', 'wraps', 'guard']) assert.ok(sold.some((w) => w.kind === k), k);
  for (const w of sold) { assert.ok(WORN.includes(w.kind)); assert.ok(!('perks' in w) && !('stats' in w) && !('recipes' in w), w.id); assert.deepEqual(kitted(stats, w.id), stats, w.id); }
});

test('a career that has put nothing new on looks exactly as it did', () => {
  const c = born(), l = c.look(); for (const k of SMALL) assert.ok(!(k in l), k); assert.ok(!('socks' in LOOKS.p_nino) && !('band' in LOOKS.p_nino));
  assert.deepEqual(c.s.gear, BASE); assert.deepEqual(c.perks(), {});
});

test('what is put on is seen on him, and taken off again', () => {
  const c = born(); assert.ok(c.wear('k_gesso') && c.wear('w_nere') && c.wear('m_rosso') && c.wear('a_corda'));
  const l = c.look(); assert.deepEqual([l.socks, l.wraps, l.guard, l.band], ['k_gesso', 'w_nere', 'm_rosso', 'a_corda'].map((id) => item(id).look));
  assert.deepEqual(c.player().look.socks, l.socks, 'in the ring too');
  for (const k of SMALL) c.wear(BASE[k]); for (const k of SMALL) assert.ok(!(k in c.look()), k);
});

test('pieces of the career: bought with the purse, or won with fights, and kept', () => {
  const c = born({ purse: 199 }); assert.equal(c.buy('k_molo'), false); c.s.purse = 200; assert.ok(c.buy('k_molo')); assert.equal(c.s.purse, 0); assert.equal(c.s.gear.socks, 'k_molo');
  c.s.purse = 99999; assert.equal(c.buy('k_tre'), false, 'money does not buy what is won'); assert.equal(c.wear('k_tre'), false);
  assert.equal(c.shelf('socks').find((g) => g.id === 'k_tre').how, 'wins'); assert.equal(c.shelf('socks').find((g) => g.id === 'k_tre').left, 3);
  const got = []; for (const f of FOES.slice(0, 5)) got.push(...c.settle(f, KO).unlocked.map((g) => g.id)); assert.deepEqual(got, ['k_tre', 'm_cinque']);
  assert.ok(c.wear('k_tre')); assert.equal(c.s.gear.socks, 'k_tre'); assert.deepEqual(c.settle(FOES[5], { winner: 'f', how: 'KO', round: 1 }).unlocked, []);
});

test('fights won before these pieces existed count, and a save opened twice is the same save', () => {
  const s = repair({ v: 2, id: 'p_nino', rec: { w: 12, l: 1, d: 0, ko: 4 } }); for (const g of GEAR) if (g.wins) assert.equal(s.own.includes(g.id), g.wins <= 12, g.id);
  assert.deepEqual(repair(s), s); const worn = repair({ ...s, gear: { socks: 'k_dodici', band: 'a_campana', wraps: 'nope', guard: 'k_tre' } }); assert.deepEqual([worn.gear.socks, worn.gear.band, worn.gear.wraps, worn.gear.guard], ['k_dodici', 'a_campana', 'w_base', 'm_base']);
  assert.equal(repair({ v: 2, id: 'p_nino', gear: { socks: 'k_dodici' } }).gear.socks, 'k_none', 'not earned, not worn');
});

test('the text for a friend: the old form while nothing new is worn, the new one when it is, and both are read', () => {
  const plain = born(), old = C.pack(plain); assert.match(old, /^S1-/); assert.deepEqual(C.unpack(old).gear, BASE);
  const c = born(); c.wear('k_carbone'); c.wear('a_corda'); c.wear('g_gesso'); const t = C.pack(c); assert.match(t, /^S2-/);
  const b = C.unpack(t); assert.deepEqual(b.gear, c.s.gear); const l = C.looks(b); assert.deepEqual([l.socks, l.band, l.gloves], [item('k_carbone').look, item('a_corda').look, item('g_gesso').look]);
  assert.ok(!('wraps' in l) && !('guard' in l)); assert.equal(C.find(`Ciao! ${t}`).k, 'boxer'); assert.equal(C.judge(born({ born: 9, name: 'Altro' }), t).k, 'ready');
  assert.equal(C.unpack(t.replace('S2-', 'S1-')), null, 'each form has its own check'); assert.equal(C.judge(born(), t.replace('S2-', 'S3-')).k, 'newer');
});

test('two phones: what each one wears goes by name', () => {
  const l = lookOf('p_malik', ['k_gesso', 'w_nere', 'g_molo', 'a_none', 'nope']); assert.deepEqual([l.socks, l.wraps, l.gloves], [item('k_gesso').look, item('w_nere').look, item('g_molo').look]);
  assert.ok(!('band' in l)); assert.equal(l.boots, item('b_base').look);
});

test('a piece of the shop goes over the one of the career', () => {
  const c = born(); c.wear('k_gesso'); const l = dressed(c.look(), { socks: 'wk_aurora', band: 'wl_ossidiana' }, 'Nino');
  assert.equal(l.socks, ware('wk_aurora').look); assert.equal(l.band, ware('wl_ossidiana').look); assert.equal(dressed(c.look(), {}, 'Nino').socks, item('k_gesso').look);
  assert.equal(dressed(c.look(), { socks: 'wl_aurora' }, 'Nino').socks, item('k_gesso').look, 'a thing only goes where it belongs');
});
