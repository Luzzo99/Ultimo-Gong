// Which special move answers: the choice for each way in, what it costs, what was bought and how far it goes, and that nobody needs it to finish the career.
import './three.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { DT, Match, playerSpec } from '../web/src/sim.js';
import { ALL, foe, FOES } from '../web/src/roster.js';
import { arrange, COST, costOf, DUEL, FINISH, FINISHERS, LEARNED, MOVES, movesOf, slotOf, SLOTS, techniques } from '../web/src/specials.js';
import { stop, STOPS, ZONES } from '../web/src/world.js';
import { giftsOf, WARES, ware, where } from '../web/src/wares.js';
import { CONFIG } from '../server/config.js';
import { career as served, open } from '../server/training.js';
import { expected } from './balance.mjs';
import { playMatch } from './bots.mjs';
import { chain, MASTERS, play, REQUIRED, ROAD } from './ladder.mjs';
const { Career, farther, fresher, repair } = await import('../web/src/career.js'), { Account } = await import('../web/src/account.js'), C = await import('../web/src/challenge.js'), O = await import('../web/src/owned.js'), { fighter } = await import('../web/src/net.js'), { T } = await import('../web/src/text.js'), { deedSign } = await import('../web/src/icons.js');

/** A career that has beaten everybody at home and won these stops, with all those that have to be won to get there. */
const KNOWN = Object.keys(MOVES), won = (...ids) => ({ v: 2, id: 'p_nino', name: 'Nino', lesson: true, beaten: FOES.map((f) => f.id), won: [...new Set(ids.flatMap(chain))] });
const kept = (raw) => { const b = { v: raw, read: () => b.v, write: (s) => { b.v = structuredClone(s); } }; return b; }, born = (raw, o) => new Career(kept(raw), o);
const quiet = () => ({ ...structuredClone(foe('bullone')), gap: [1e6, 1e6], guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } });
/** A ring with a man who waits; the opening that this defence leaves, or the combination just landed. */
function open_(way, moves, { grit = 60, rule } = {}) {
  const m = new Match({ player: { ...playerSpec({ power: 3, speed: 3, wind: 3, chin: 3 }), moves, finish: 'gong' }, foe: quiet(), seed: 4, size: { p: 1, f: 1 }, assist: false, ...(rule ? { rule: { k: rule } } : {}) }); m.start(); m.stand(1.3); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.p.grit = grit; m.drain();
  if (way === 'high' || way === 'low') { m.p.run = 1; m.p.runEnd = way === 'high' ? 'hook' : 'upper'; } else { m.p.counter = 1; m.p.after = way; m.p.loaded = 'R'; } return m;
}
const thrown = (m, s = 1.6) => { m.special(); const out = []; for (let i = 0; i < s / DT; i++) { m.step(); out.push(...m.drain()); } return out.filter((e) => e.who === 'f' ? e.ev === 'hit' : e.ev === 'punch' && e.who === 'p'); };

test('six ways in, every move answers to one of them, and none of the first six has changed', () => {
  assert.deepEqual(SLOTS, ['side', 'back', 'parry', 'pivot', 'high', 'low']); for (const id of KNOWN) assert.ok(SLOTS.includes(slotOf(id)), id); assert.deepEqual(KNOWN.slice(0, 6), DUEL); assert.deepEqual(DUEL.map(slotOf), SLOTS, 'one each');
  for (const k of SLOTS) assert.ok(KNOWN.filter((id) => slotOf(id) === k).length >= 2, `${k}: something to choose`); assert.deepEqual(arrange(KNOWN), KNOWN); assert.deepEqual(arrange(KNOWN, {}), KNOWN, 'nothing chosen: as it was before there was a choice');
  for (const w of SLOTS) assert.equal(open_(w, KNOWN).what().id, DUEL[SLOTS.indexOf(w)], `${w}: the older one`);
});
test('the move that has been chosen is the one that answers, whole, and it is paid for', () => {
  for (const id of KNOWN) {
    const m = open_(slotOf(id), arrange(KNOWN, { [slotOf(id)]: id })); assert.deepEqual(m.what(), { k: 'move', id }); const ev = thrown(m), n = MOVES[id].blows?.length || 1, hits = ev.filter((e) => e.ev === 'hit'); assert.equal(ev.filter((e) => e.ev === 'punch').length, n, id); assert.equal(hits.length, n, `${id}: all of it lands on a man who stands there`); assert.equal(hits.at(-1).move, id);
    const one = open_(slotOf(id), arrange(KNOWN, { [slotOf(id)]: id })); one.special(); one.step(); assert.ok(Math.abs(one.p.grit - (60 - costOf(id))) < 0.5, `${id}: ${one.p.grit}`);
  }
});
test('a chosen one that cannot be paid, or that tonight does not count, leaves the word to the next', () => {
  for (const id of KNOWN.filter((x) => costOf(x) > COST)) { const m = open_(slotOf(id), arrange(KNOWN, { [slotOf(id)]: id }), { grit: costOf(id) - 1 }), w = m.what(); assert.equal(w?.k, 'move', id); assert.equal(costOf(w.id), COST); assert.equal(slotOf(w.id), slotOf(id)); m.p.grit = COST - 1; assert.equal(m.what(), null); }
  const m = open_('pivot', arrange(KNOWN, { pivot: 'banderuola' }), { rule: 'body' }); assert.equal(m.what()?.id, 'cardine', 'only the body counts'); const n = open_('high', arrange(KNOWN, { high: 'chiodi', low: 'zavorra' })); assert.equal(n.what().id, 'chiodi'); n.p.runEnd = 'body'; assert.equal(n.what().id, 'zavorra');
});
test('the masters’: harder, dearer, slower to come back, and the only ones who say so are true', () => {
  const sum = (id) => (MOVES[id].blows || [MOVES[id]]).reduce((a, q) => a + q.dmg, 0), rec = (id) => (MOVES[id].blows ? MOVES[id].blows.at(-1).rec : MOVES[id].rec);
  for (const id of KNOWN.filter((x) => MOVES[x].maestro)) for (const x of KNOWN.filter((q) => !MOVES[q].maestro && slotOf(q) === slotOf(id))) { assert.ok(sum(id) > sum(x), `${id} ${x}`); assert.ok(rec(id) > rec(x) || (MOVES[id].blows && rec(id) >= rec(x)), `${id} leaves him open for longer than ${x}`); assert.ok(costOf(id) > costOf(x)); assert.ok(sum(id) / costOf(id) < 1.2 * Math.max(...KNOWN.filter((q) => !MOVES[q].maestro && slotOf(q) === slotOf(id)).map((q) => sum(q) / costOf(q))), `${id}: for each point of grit`); }
  for (const F of Object.values(FINISHERS)) assert.deepEqual(Object.keys(F).filter((k) => !['beats', 'end', 'from', 'maestro'].includes(k)), [], 'no finishing move has a number of its own: they are all worth the same'); assert.ok(FINISH.cost === 50);
  const words = JSON.stringify([T.moves, T.finishers]); assert.ok(!/vinc|imbattibil|invincibil|più forte di tutt/i.test(words), 'nobody is promised a win');
});
test('each of the masters’ is taught by one stop that nobody has to win, and five of them by a cup too', () => {
  const needed = new Set([...ZONES.flatMap((z) => z.need), ...STOPS.flatMap((p) => p.need || [])]), from = MASTERS.map((id) => (MOVES[id] || FINISHERS[id]).from); assert.equal(new Set(from).size, from.length); assert.equal(MASTERS.length, 7);
  for (const f of from) { const p = stop(f); assert.ok(p, f); assert.ok(['rival', 'dare'].includes(p.kind), f); assert.ok(!needed.has(f), `${f} opens something else: it is not to be won for the career`); } const all = [...KNOWN, ...LEARNED].map((id) => (MOVES[id] || FINISHERS[id]).from).filter(Boolean); assert.equal(new Set(all).size, all.length, 'no win teaches two things'); assert.deepEqual(MASTERS.filter((id) => MOVES[id]?.also).sort(), ['baionetta', 'girandola', 'maglio', 'maroso', 'portone']); assert.ok(movesOf(won('us-title')).includes('maroso'), 'the cup is on the road to the title');
});

test('the choice is saved, an odd one is put right, and an old save has none', () => {
  const box = kept(won('me-title')), c = new Career(box); assert.deepEqual(c.s.deck, {}); assert.equal(c.answers('side'), 'risacca'); assert.equal(c.equip('side', 'forbice'), true); assert.equal(c.answers('side'), 'forbice'); assert.equal(c.player().spec.moves[0], 'forbice'); assert.equal(c.playAs(FOES[0].id).spec.moves[0], 'forbice'); assert.deepEqual(new Career(box).s.deck, { side: 'forbice' });
  for (const [k, id] of [['side', 'stoccata'], ['side', 'maroso'], ['nowhere', 'forbice'], ['side', 'x'], ['constructor', 'forbice']]) assert.equal(c.equip(k, id), false, `${k} ${id}`); assert.deepEqual(c.s.deck, { side: 'forbice' }); assert.equal(c.equip('side', ''), true); assert.deepEqual(box.v.deck, {});
  const bad = { side: 'mannaia', back: 'maroso', parry: 7, pivot: null, high: 'chiodi', low: 'zavorra', more: 'forbice' }; assert.deepEqual(repair({ ...won('me-title'), deck: bad }).deck, { high: 'chiodi' }, 'not won yet, or of another way in: gone'); for (const d of [null, 3, 'x', [], undefined]) assert.deepEqual(repair({ ...won(), deck: d }).deck, {});
  assert.deepEqual(techniques(won()).moves.slice(0, 6), DUEL); assert.deepEqual(born(undefined).player().spec.moves, ['risacca']); assert.deepEqual(farther(repair(won()), repair(won())).deck, {});
});
test('what has been bought is good in the career, and is never written in it', () => {
  const box = kept(won()), c = new Career(box, { taught: ['maroso', 'girandola', 'faro', 'carillon'] }); assert.deepEqual(movesOf(c.s), [...DUEL, 'forbice', 'chiavistello', 'banderuola']); assert.ok(c.techniques.moves.includes('maroso') && c.techniques.finishers.includes('carillon')); assert.equal(c.answers('side'), 'risacca', 'bought is not chosen'); assert.ok(c.equip('side', 'maroso') && c.finisher('faro')); assert.equal(c.player().spec.moves[0], 'maroso'); assert.equal(c.player().spec.finish, 'faro');
  assert.deepEqual(Object.keys(box.v).filter((k) => /taught|bought/.test(k)), []); assert.ok(!JSON.stringify({ ...box.v, deck: 0, finish: 0 }).match(/maroso|girandola|faro|carillon/)); assert.deepEqual(box.v.deck, { side: 'maroso' });
  c.teach([]); assert.equal(c.answers('side'), 'risacca', 'paid back: the older one again, by itself'); assert.equal(c.player().spec.finish, 'gong'); const d = new Career(box); assert.deepEqual([d.s.deck, d.s.finish], [{}, '']);
  const e = born(won('us-lasvegas')); assert.ok(e.equip('side', 'maroso'), 'and whoever has won it needs no shop');
});
test('never against other people: the challenge of a friend, the two phones, the exercises of the server', () => {
  const taught = [...MASTERS, 'carillon'], c = born({ ...won(), born: 77, deck: { side: 'maroso', parry: 'chiavistello' }, finish: 'faro' }, { taught }), his = C.unpack(C.pack(born({ ...won(), born: 9, name: 'Luca', id: 'p_malik' }))), me = C.duel(c, his).me.spec; for (const id of me.moves) assert.ok(!MOVES[id].maestro, id); assert.equal(me.finish, 'gong'); assert.equal(me.moves[0], 'chiavistello', 'what he has won stays chosen'); assert.equal(c.player().spec.moves[0], 'maroso');
  const w = born({ ...won('us-lasvegas'), born: 77, deck: { side: 'maroso' } }); assert.equal(C.duel(w, his).me.spec.moves[0], 'maroso', 'won is won'); assert.ok(!/maroso|faro/.test(C.pack(c)));
  for (const id of ['me', ...ALL.map((f) => f.id)]) { const s = fighter(id).spec; assert.deepEqual(s.moves, DUEL); assert.equal(s.finish, 'gong'); }
  const a = open('a'.repeat(24), 'h', 0, CONFIG); for (const id of MASTERS) a.own[WARES.find((x) => x.ref === id).id] = { by: 'coins' }; assert.deepEqual(served(a).player().spec.moves, ['risacca'], 'an exercise is the same for everybody');
});

test('the shop: what is taught at school stays for the online boxer, the masters’ go where the card says', () => {
  for (const w of WARES.filter((x) => x.kind === 'move' || x.kind === 'finisher')) { const from = (MOVES[w.ref] || FINISHERS[w.ref]).from; assert.equal(!!w.maestro, !!(MOVES[w.ref] || FINISHERS[w.ref]).maestro, w.id); assert.equal(where(w).includes('career'), !w.school, w.id); assert.deepEqual(giftsOf([w.id]), w.school ? [] : [w.ref]); assert.ok(from, `${w.id}: known from the start`); }
  assert.deepEqual([...KNOWN.filter((id) => MOVES[id].from), ...Object.keys(FINISHERS).filter((id) => FINISHERS[id].from)].sort(), WARES.filter((w) => w.kind === 'move' || w.kind === 'finisher').map((w) => w.ref).sort(), 'all of them are on the shelves'); assert.deepEqual(giftsOf(['nothing', 'wo_corallo', 'wm_maroso']), ['maroso']);
  const P = CONFIG.market.prices; for (const id of MASTERS) { const w = WARES.find((x) => x.ref === id), big = !!w.id.match(/girandola|wf_/); assert.deepEqual(P[w.id], big ? { coins: 40000, gems: 800 } : { coins: 30000, gems: 650 }); } for (const id of ['wf_altalena', 'wf_ancora']) assert.deepEqual(P[id], { coins: 20000 }); assert.deepEqual(P.move, { coins: 10000 }); assert.ok(ware('wm_forbice').school);
});
test('what the device remembers: only what exists, once, and nothing breaks where nothing can be kept', () => {
  const b = {}, store = { getItem: (k) => b[k] ?? null, setItem: (k, v) => { b[k] = String(v); }, removeItem: (k) => { delete b[k]; } }; O.keepOwned(['maroso', 'faro'], store); assert.deepEqual(O.owned(store), ['maroso', 'faro']); O.keepOwned([], store); assert.deepEqual(b, {}); for (const x of ['', '{', '3', 'null', '{"a":1}', '[1,null,"x","constructor","maroso","maroso"]']) { b['oath-own'] = x; assert.deepEqual(O.owned(store), x.includes('maroso') ? ['maroso'] : [], x); }
  O.keepDeck({ side: 'maroso' }, store); assert.deepEqual(O.deckOf(store), { side: 'maroso' }); for (const x of ['7', '[]', '{"side":"stoccata","up":"maroso","high":3}']) { b['oath-deck'] = x; assert.deepEqual(O.deckOf(store), {}); } const no = { getItem() { throw new Error('private'); }, setItem() { throw new Error('private'); }, removeItem() { throw new Error('private'); } }; assert.deepEqual([O.owned(no), O.deckOf(no), O.owned(null)], [[], {}, []]); O.keepOwned(['faro'], no); O.keepDeck({}, null);
});
test('the account hands the career what is bought and takes it back, and «Usa questa» is one choice for both', () => {
  const was = globalThis.localStorage, b = {}; globalThis.localStorage = { getItem: (k) => b[k] ?? null, setItem: (k, v) => { b[k] = String(v); }, removeItem: (k) => { delete b[k]; } };
  try {
    const career = born(won()), state = { own: { wm_maroso: { by: 'coins' }, wm_forbice: { by: 'coins' }, wf_faro: { by: 'gems' }, wm_maglio: { by: 'gems', held: true } } }, acc = Object.assign(Object.create(Account.prototype), { app: { career }, state, career: born(won()) }), online = (way) => acc.fighter('me').spec.moves.find((id) => slotOf(id) === way); acc.gifts();
    assert.deepEqual(O.owned(), ['maroso', 'faro'], 'not the one of the school, not the one that waits'); assert.ok(career.techniques.moves.includes('maroso') && !career.techniques.moves.includes('maglio')); assert.equal(online('side'), 'risacca'); acc.use(ware('wm_maroso')); assert.equal(online('side'), 'maroso'); assert.equal(career.answers('side'), 'maroso'); acc.use(ware('wf_faro')); assert.equal(career.player().spec.finish, 'faro');
    acc.use(ware('wm_forbice')); assert.equal(online('side'), 'forbice'); assert.equal(career.answers('side'), 'maroso', 'learned with Coins at school it is good for the online boxer alone'); acc.use(ware('wm_maroso'), true); assert.equal(career.answers('side'), 'risacca'); assert.equal(online('side'), 'forbice'); acc.use(ware('wf_faro'), true); assert.equal(career.player().spec.finish, 'gong');
    
    // The only answer that the online boxer has to that combination, but not the only one of the career: it is not in use until both use it.
    const G = ware('wm_girandola'); state.own.wm_girandola = { by: 'coins' }; acc.gifts(); assert.equal(online('high'), 'girandola'); assert.equal(career.answers('high'), 'grandine'); assert.equal(acc.uses(G), false); acc.use(G); assert.equal(acc.uses(G), true); assert.equal(career.answers('high'), 'girandola'); acc.use(G, true); assert.equal(career.answers('high'), 'grandine'); assert.equal(acc.uses(G), false); delete state.own.wm_girandola;
    acc.use(ware('wm_maroso')); assert.equal(acc.uses(ware('wm_maroso')), true); state.own.wm_maroso.held = true; acc.gifts(); assert.deepEqual(O.owned(), ['faro']); assert.equal(career.answers('side'), 'risacca'); assert.equal(online('side'), 'risacca'); acc.state = null; acc.gifts(); assert.deepEqual(O.owned(), []);
  } finally { if (was === undefined) delete globalThis.localStorage; else globalThis.localStorage = was; }
});

test('who had already won them is told once, who begins now is told as he wins', () => {
  assert.deepEqual(born(undefined).news, []); assert.deepEqual(born(won()).news, ['forbice', 'chiavistello', 'banderuola']); assert.deepEqual(fresher({ beaten: [], won: ['eu-bout', 'md-title'] }), ['rimbalzo', 'altalena']); assert.deepEqual(born({ ...won(), beaten: ['bullone'] }).news, [], 'nothing new: nothing to say'); const box = kept(won()), c = new Career(box); c.s.told = true; c.save(); assert.deepEqual(new Career(box).news, []);
  const d = born({ ...won(), beaten: ['bullone', 'metronomo', 'gru'], told: true }), out = d.settle(foe('volpe'), { winner: 'p', how: 'KO', tally: null, round: 1, time: 20 }); assert.deepEqual(out.learned.moves, ['forbice']); assert.deepEqual(d.news, []); assert.ok(T.result.choose);
});
test('every move has a sign of its own', () => assert.equal(new Set([...KNOWN.map((id) => deedSign({ k: 'move', id })), deedSign({ k: 'sign' }), deedSign({ k: 'finish' })]).size, KNOWN.length + 2));

test('with nothing bought and nothing on, each fight that the career asks for, up to the last bell, is won by an ordinary player within a few tries', () => {
  // Not even what is won or given is worn ({}: see play()), and nothing is chosen: whoever never opens the page of the gear nor that of the techniques. The boxers of the first page first, then every stop on the road to the last one, with what had to be won to stand there and nothing else.
  assert.equal(ROAD.at(-1).id, 'le-ultimo'); for (const p of REQUIRED) assert.ok(ROAD.includes(p), p.id); assert.ok(ROAD.length > REQUIRED.length + 12, 'and those after the world title');
  const bare = (s) => { const { moves, finish } = techniques(s); return { moves, finish }; }, tries = (id, go) => { for (let n = 0; n < 6; n++) if (go(501 + 37 * n)) return; assert.fail(`${id}: not even once in six`); };
  FOES.forEach((f, i) => tries(f.id, (seed) => playMatch({ stats: expected(i), foe: f, seed, skill: 'average', tech: bare({ beaten: FOES.slice(0, i).map((x) => x.id), won: [] }) }).winner === 'p'));
  for (const p of ROAD) tries(p.id, (seed) => play(p, 'average', seed, p.lv, bare({ beaten: FOES.map((f) => f.id), won: chain(p.id).filter((id) => id !== p.id) }), {}).won);
});
