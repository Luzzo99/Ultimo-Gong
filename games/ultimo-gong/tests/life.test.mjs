// The long career: the act of the legend, the chapters, his book, the seasons after the world title, and the points of the purse. Run: node --test tests/life.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
import { browserStore, Career, GEAR, item, repair, VERSION, whole } from '../web/src/career.js';
import { ALL as EVERY, FOES, foe } from '../web/src/roster.js';
import { ACT, actOf, ahead, card, extras, homeOf, missing, own, purseOf, sane, stage, stop, stopOpen, STOPS, titles, TOP, zone } from '../web/src/world.js';
import { belts, BELTS, place, table } from '../web/src/ranking.js';
import { blank, chapter, CHAPTERS, HOME, mend, opened, read, SEASON, TEN, write } from '../web/src/life.js';
import { ALL_OF, BADGES, cast, champions, deal, draw, levelAt, open, PURSE, RULES, SIX } from '../web/src/season.js';
import { Match } from '../web/src/sim.js';
import { KIT, letter, find } from '../web/src/challenge.js';
import { T } from '../web/src/text.js';

const memory = (first = null) => { const m = { v: first, n: 0, kept: [], read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); m.n++; }, backup: (k) => m.kept.push(JSON.parse(JSON.stringify(k))) }; return m; };
const WON = { winner: 'p', how: 'PUNTI', round: 3, time: 60, left: 0.6 }, KO = { ...WON, how: 'KO', round: 1, time: 21 }, LOST = { winner: 'f', how: 'KO', round: 2, time: 20, left: 0 }, DRAW = { winner: null, how: 'PUNTI', round: 3, time: 60, left: 0.4 };
const home = FOES.map((f) => f.id), before = STOPS.filter((p) => p.lv !== undefined && !p.act && p.id !== 'mo-cup').map((p) => p.id), LOOK = { id: 'p_nino', name: 'Nino Ferraro' };
/** A career as the game wrote it before there were an act of the legend and a last tournament: finished, dares and all. */
const OLD = { v: 2, ...LOOK, south: false, stats: { power: 10, speed: 9.5, wind: 10, chin: 9.8 }, purse: 212340, own: ['g_base', 't_base', 'b_base', 'g_mondo', 't_cinque'], gear: { gloves: 'g_mondo', shorts: 't_cinque', boots: 'b_base' }, beaten: home, won: before, rec: { w: 71, l: 7, d: 1, ko: 48 }, sessions: 4, combos: { 'Uno-Due': 44 }, best: { bag: 95 }, gym: { bag: [[14200, 7]] }, lesson: true, swipe: true, flow: true, dual: true, crowned: true, advice: 9, fights: 79, cup: null, at: 'asia', born: 1700000000000, n: 402, after: 0 };
const career = (extra = {}) => new Career(memory({ ...OLD, ...extra })), champion = (extra = {}) => career({ won: before.filter((id) => !id.startsWith('mo-') || id === 'mo-title'), ...extra });
const fight = (c, r = WON) => c.settleSeason(deal(c.s), r);

// ---- the act of the legend ---------------------------------------------------------------------------------------------
test('the act of the legend: five defences and three Legends, one after the other, and the last gong at home with the man of the photograph', () => {
  assert.deepEqual(ACT.map((p) => p.id), ['le-difesa1', 'le-campana', 'le-difesa2', 'le-baleniere', 'le-difesa3', 'le-monsone', 'le-difesa4', 'le-difesa5', 'le-ultimo']); assert.deepEqual(ACT.filter((p) => p.kind === 'legend').map((p) => p.foe), ['campana', 'baleniere', 'aquilone']); const five = ACT.filter((p) => p.kind === 'defence'), last = ACT.at(-1);
  assert.deepEqual(five.map((p) => p.field[0][0]), ['origami', 'falco', 'vulcano', 'notaio', 'eclissi']); assert.equal(new Set(ACT.map((p) => p.city)).size, ACT.length); assert.equal(new Set(five.map((p) => card(p).arena)).size, 5);
  ACT.forEach((p, i) => {
    assert.equal(p.zone, 'mondo'); assert.equal(p.act, 'leggenda'); assert.deepEqual(p.need, [i ? ACT[i - 1].id : 'mo-massimi'], 'one waits for the other'); assert.ok(p.text.length < 150 && p.ada.length > 20 && p.ada.length < 170, p.id); if (i) assert.ok(p.lv >= ACT[i - 1].lv && purseOf(p) > purseOf(ACT[i - 1]), p.id); assert.ok(p.lv <= TOP);
    const k = card(p); assert.equal(k.of, 1); assert.equal(k.foe.id, (p.foe || p.field[0][0])); assert.ok(own(k.foe) <= p.lv + 0.001 || own(foe(k.foe.id)) >= p.lv, p.id);
    assert.ok(T.menu.news.act[p.id], `${p.id} has a headline`); assert.ok(T.map.kind[p.kind] && T.map.icons[p.kind], p.kind);
  });
  assert.equal(last.kind, 'title'); assert.equal(last.belt, 'Leggenda'); assert.equal(last.prize, 't_leggenda'); assert.equal(last.city, 'Porto Cenere'); assert.equal(card(last).rounds, 7); assert.equal(last.foe, 'ritratto'); assert.equal(card(last).arena, 'arsenale'); assert.deepEqual(homeOf(foe('ritratto')), { arena: 'arsenale', song: 'arsenale' }); assert.equal(item('t_leggenda').price, 0); assert.equal(item('t_leggenda').stop, 'le-ultimo');
  for (const k of ['defence', 'legend']) assert.ok(T.map.kind[k] && T.map.icons[k] && T.map.short[k] && T.result[k], `${k} has its words`);
  // One story, a piece at a time: the photograph is named again and again, and the man in it only at the end.
  assert.ok(ACT.slice(0, -1).every((p) => !/Telmo|Irigaray|Ritratto/.test(p.text + p.ada + T.menu.news.act[p.id]))); assert.match(last.ada, /Telmo Irigaray/); assert.ok(ACT.filter((p) => /foto|cornice|sorride/.test(p.text + p.ada)).length >= 5);
});
test('a finished career finds it open, loses nothing, and is told once', () => {
  const m = memory(OLD), c = new Career(m), s = c.s; for (const k in OLD) if (!['v', 'own', 'gear'].includes(k)) assert.deepEqual(s[k], OLD[k], k); for (const id of OLD.own) assert.ok(s.own.includes(id), id); for (const k in OLD.gear) assert.equal(s.gear[k], OLD.gear[k], k); assert.equal(VERSION, 3); assert.deepEqual(m.kept, [OLD], 'and it is set aside, as it was');
  assert.equal(c.goal.stop.id, 'le-difesa1'); assert.deepEqual(extras(s, zone('mondo')), [5, 5], 'the five of the weights are still five'); assert.deepEqual(actOf(s), [0, 9]); assert.deepEqual(actOf(s, 'defence'), [0, 5]); assert.deepEqual(actOf(s, 'legend'), [0, 3]); assert.equal(titles(s).length, 7); assert.equal(place(s).pos, 1);
  assert.ok(c.unsaid); c.s.act = true; c.save(); assert.ok(!new Career(m).unsaid, 'once'); assert.equal(m.kept.length, 1, 'and only the first time'); assert.ok(!champion().unsaid, 'nobody hears of it before the champion of champions'); assert.ok(!career({ won: [...before, ...ACT.map((p) => p.id)] }).unsaid);
  for (const p of ACT) { const g = c.goal; assert.equal(g.stop.id, p.id); assert.equal(g.zone, 'mondo'); if (p !== ACT.at(-1)) assert.equal(missing(c.s, ACT[ACT.indexOf(p) + 1]), p.id); const o = c.settleStop(card(p), p.kind === 'title' ? KO : WON); assert.ok(o.win && o.first && o.sessions === 1 && o.purse >= purseOf(p)); assert.equal(o.legend, p.id === 'le-ultimo'); assert.equal(!!o.title, p.id === 'le-ultimo'); assert.ok(!o.world && !o.zones.length); assert.equal(o.chapter, p.id === 'le-ultimo' ? 'leggenda' : undefined); assert.deepEqual(repair(m.v), c.s, 'and it is read back as it was written'); }
  assert.deepEqual(c.s.rec, { w: 80, l: 7, d: 1, ko: 49 }); assert.equal(c.goal.stop.id, 'mo-cup', 'the tournament that has come since is still there'); for (const step of [0, 1]) c.settleStop(card(stop('mo-cup'), step), WON); assert.equal(c.goal, null); assert.ok(c.s.own.includes('t_leggenda')); assert.ok(c.wear('t_leggenda')); assert.equal(c.settleStop(card(stop('le-ultimo')), WON).chapter, undefined, 'a rematch turns no page'); assert.equal(c.settleStop(card(stop('le-ultimo')), WON).prize, null);
});
test('it cannot be reached by leaving out what comes before, and it does not touch the ranking of who has not been there', () => {
  const none = before.filter((id) => id !== 'mo-massimi'); assert.ok(!sane([...none, ...ACT.map((p) => p.id)], home).some((id) => id.startsWith('le-'))); assert.deepEqual(sane([...before, 'le-difesa1', 'le-difesa3'], home).filter((id) => id.startsWith('le-')), ['le-difesa1']);
  assert.ok(!stopOpen({ beaten: home, won: none }, stop('le-difesa1'))); assert.equal(missing({ beaten: home, won: none }, stop('le-difesa1')), 'mo-massimi'); assert.ok(!repair({ v: 2, ...LOOK, won: ['le-ultimo'], own: ['t_leggenda'] }).own.includes('t_leggenda'));
  // The belt of the legend is on the wall only once it can be won, and it is worth no points: with it or without it he is where he was.
  assert.equal(BELTS.length, 13); assert.equal(belts(champion().s).length, 13); const c = career(), w = career({ won: [...before, ...ACT.map((p) => p.id)] }); assert.equal(belts(c.s).length, 14); assert.deepEqual([belts(c.s).at(-1).me, belts(c.s).at(-1).open], [false, false]); assert.ok(belts(w.s).at(-1).me); assert.equal(table(career({ won: [...before] }).s).length, 63);
});
test('a career finished when the boxers were forty-eight: the act first, then the ten who have come since and the last tournament, and nobody is left out', () => {
  const NEW = ['eu-praga', 'me-puebla', 'me-veracruz', 'us-atlanta', 'us-minneapolis', 'md-erevan', 'md-isfahan', 'as-ulanbator', 're-dakar', 're-sanjuan'], then = before.filter((id) => !NEW.includes(id)); assert.equal(then.length, before.length - 10); assert.ok(then.length === 53);
  const c = career({ won: then }), met = []; assert.deepEqual([...c.s.won].sort(), [...then].sort(), 'nothing is lost'); assert.ok(c.unsaid); assert.equal(place(c.s).pos, 1); assert.equal(CHAPTERS[chapter(c.s)].id, 'campioni'); assert.equal(c.goal.stop.id, 'le-difesa1', 'wherever he is staying: the story comes before a challenger');
  for (let i = 0; i < 40 && c.goal; i++) { const g = c.goal, step = c.s.cup?.step || 0; if (!step) met.push(g.stop.id); assert.ok(c.settleStop(card(g.stop, step), WON).first); if (c.s.at !== g.zone) c.travel(g.zone); }
  assert.deepEqual(met.slice(0, ACT.length), ACT.map((p) => p.id)); assert.deepEqual(met.slice(ACT.length).sort(), [...NEW, 'mo-cup'].sort()); assert.ok(EVERY.every((f) => c.s.beaten.includes(f.id) || STOPS.some((p) => c.s.won.includes(p.id) && (p.foe === f.id || p.field?.some((x) => x[0] === f.id)))), 'all the sixty-two');
});
test('a challenge written by who has everything is still read by the game', () => {
  const c = career({ won: [...before, ...ACT.map((p) => p.id)] }); c.wear('t_leggenda'); assert.equal(KIT.shorts[12], 't_leggenda', 'what has come since is after it: the letters already written count the pieces from the beginning'); const f = find(letter(c).text); assert.equal(f.k, 'boxer'); assert.equal(f.c.belts, 14); assert.equal(f.c.gear.shorts, 't_leggenda');
});

// ---- the chapters -------------------------------------------------------------------------------------------------------
test('nine chapters, from nobody to a legend, each at its own moment and never twice', () => {
  const s = (beaten, won = [], w = beaten.length + won.length) => repair({ v: 2, ...LOOK, beaten, won, rec: { w, l: 0, d: 0, ko: 0 } }), at = (x) => CHAPTERS[chapter(x)].id, no = (...ids) => before.filter((id) => !ids.includes(id));
  assert.equal(at(repair({})), 'ignoto'); assert.equal(at(s(['bullone'])), 'esordiente'); assert.equal(at(s([], [], 1)), 'esordiente', 'a win is a win, wherever it was'); assert.equal(at(s(home.slice(0, 3))), 'promessa'); assert.equal(at(s(home)), 'campione'); assert.equal(at(s(home, no('mo-title', 'as-title').filter((id) => !id.startsWith('mo-') && !id.startsWith('re-')))), 'pluri'); assert.equal(at(s(home, before.filter((id) => !id.startsWith('mo-')))), 'pretendente');
  assert.equal(at(champion().s), 'mondo'); assert.equal(at(career().s), 'campioni'); assert.equal(at(career({ won: [...before, ...ACT.map((p) => p.id)] }).s), 'leggenda');
  for (const { id } of CHAPTERS) { const [name, say, how] = T.life.chapters[id]; assert.ok(name && say && (how || id === 'ignoto'), id); assert.ok(name.length <= 21 && say.length < 80 && how.length < 60, id); } assert.equal(CHAPTERS.length, 9);
  // A whole career, fight after fight: every chapter begins once, in order, and it is said at the end of the fight that has opened it.
  const c = new Career(memory({ v: 1, ...LOOK })), told = []; for (let i = 0; i < 120 && c.goal; i++) { const g = c.goal, o = g.stop ? c.settleStop(card(g.stop, c.s.cup?.id === g.stop.id ? c.s.cup.step : 0), WON) : c.settle(g.foe, WON); if (o.chapter) told.push(o.chapter); if (c.s.at !== g.zone) c.travel(g.zone); }
  assert.deepEqual(told, CHAPTERS.slice(1).map((x) => x.id)); assert.ok(!JSON.stringify(c.s).includes('esordiente'), 'and nothing of it is saved');
});

// ---- the book --------------------------------------------------------------------------------------------------------------
test('the book of a new career knows everything, from the first fight', () => {
  const c = new Career(memory({ v: 1, ...LOOK })); let B = read(c.s); assert.ok(!B.late); assert.deepEqual([B.fights, B.koed, B.run, B.streak, B.fast, B.rounds, B.ten.length, B.seasons, B.defences], [0, 0, 0, 0, null, 0, 0, 0, 0]);
  const first = place(c.s).pos; c.settle(foe('bullone'), KO); c.settle(foe('metronomo'), WON); c.settle(foe('metronomo'), { ...KO, how: 'TKO', round: 2, time: 5 }); c.settle(foe('gru'), LOST); c.settle(foe('gru'), DRAW); c.settle(foe('gru'), WON); B = read(c.s);
  assert.deepEqual([B.fights, B.w, B.l, B.d, B.ko, B.koed, B.run, B.streak, B.rounds], [6, 4, 1, 1, 2, 1, 1, 3, 1 + 3 + 2 + 2 + 3 + 3]); assert.deepEqual(B.fast, [21, 'bullone']); assert.equal(B.ten.length, 6); assert.deepEqual(B.ten[0], ['gru', 1, 'PUNTI', 3, 60, HOME]); assert.deepEqual(B.ten[2].slice(0, 3), ['gru', -1, 'KO']);
  assert.ok(B.placeBest <= B.place && B.placeBest < first); assert.equal(B.best, 'gru'); assert.ok(Math.abs(B.koShare - 0.5) < 1e-9); assert.deepEqual(repair(c.s), c.s);
  // Walking out counts as a defeat, and it is not a knock-out.
  c.settle(foe('volpe'), { ...LOST, forfeit: true }); B = read(c.s); assert.equal(B.koed, 1); assert.equal(B.ten[0][2], 'ABBANDONO'); assert.equal(B.run, 0); assert.equal(B.streak, 3); for (let i = 0; i < 12; i++) c.settle(foe('bullone'), WON); assert.equal(c.s.book.ten.length, TEN); assert.equal(read(c.s).streak, 12);
  assert.ok(JSON.stringify(c.s.book).length < 700, 'it stays small');
});
test('the book of an old career says what it knows, and makes nothing up', () => {
  const c = career(); let B = read(c.s); assert.ok(B.late); assert.equal(B.from, 80); assert.deepEqual([B.fights, B.w, B.l, B.d, B.ko], [79, 71, 7, 1, 48]); assert.deepEqual([B.koed, B.run, B.streak, B.rounds, B.fast], [null, null, null, null, null], 'not a zero: not known'); assert.equal(B.ten.length, 0); assert.equal(B.belts, 13); assert.equal(B.best, 'baobab'); assert.equal(B.placeBest, 1);
  c.settle(foe('bullone'), WON); c.settle(foe('bullone'), LOST); B = read(c.s); assert.deepEqual([B.koed, B.run, B.streak, B.rounds], [1, 0, 1, 5]); assert.equal(B.from, 80, 'and it remembers since when'); assert.deepEqual(new Career(memory(c.s)).s.book, c.s.book);
  const clean = read(career({ rec: { w: 12, l: 0, d: 0, ko: 9 } }).s); assert.deepEqual([clean.koed, clean.run, clean.streak, clean.rounds], [0, 12, 12, null], 'who has never lost has won them all in a row');
});
test('the book: whatever is in the save, what comes out makes sense', () => {
  const rec = { w: 5, l: 2, d: 0, ko: 3 }; for (const bad of [null, 7, 'x', [], undefined]) assert.deepEqual(mend(bad, rec), opened(rec));
  const m = mend({ from: 999, koed: 50, run: 40, best: 30, fast: [12, 'nobody'], rounds: -4, place: 400, ten: [['bullone', 1, 'KO', 2, 9, 'it-roma'], ['nobody', 1, 'KO', 1, 1, HOME], ['gru', 5, 'KO', 1, 1, HOME], ['gru', 0, 'PUNTI', 99, 9999, 'nowhere'], ['volpe', -1, 'TKO', 1, 3, SEASON], 'x'] }, rec);
  assert.deepEqual(m, { from: 7, koed: 2, run: 5, best: 5, fast: null, rounds: 0, place: EVERY.length + 1, ten: [['bullone', 1, 'KO', 2, 9, 'it-roma'], ['gru', 0, 'PUNTI', 12, 600, HOME], ['volpe', -1, 'TKO', 1, 3, SEASON]] }); assert.deepEqual(mend(m, rec), m);
  const b = blank(); write(b, { winner: 'p', how: 'KO', round: 3, time: 10 }, 'gru', HOME, 90); assert.deepEqual(b.fast, [190, 'gru'], 'the time of the whole fight, not of the last round'); write(b, { winner: 'p', how: 'TKO', round: 1, time: 44.4 }, 'volpe'); assert.deepEqual(b.fast, [44, 'volpe']); write(b, { winner: 'p', how: 'PUNTI', round: 1, time: 2 }, 'gru'); assert.equal(b.fast[1], 'volpe', 'only a knock-out'); write(b, { winner: 'p', how: 'KO', round: 1, time: 21.8 }, 'bullone'); assert.deepEqual([b.fast, b.ten.at(-1)[4]], [[21, 'bullone'], 21], 'the seconds of the page of the result, not one more');
});
test('the game of before opens this save too: what it throws away comes back, and what it adds stays', () => {
  const box = new Map(), real = globalThis.localStorage; globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }; const put = (s) => box.set('ultimo-gong', JSON.stringify(s)), at = () => JSON.parse(box.get('ultimo-gong'));
  try {
    put({ ...OLD, won: [...STOPS.filter((p) => p.lv !== undefined && p.id !== 'le-ultimo').map((p) => p.id)], act: true }); let c = new Career(browserStore()); assert.ok(c.s.born && c.settleStop(card(stop('le-ultimo')), KO).ok !== false);
    c.newSeason(3); fight(c); c.equip('side', 'forbice'); c.finisher('altalena'); c.wear('t_leggenda'); c.save(); const was = at(), mine = STOPS.filter((p) => p.act).map((p) => p.id), known = (id) => !mine.includes(id) && !['eu-praga', 'mo-cup'].includes(id);
    // What a page left open from before writes: only what it knows, one more win, and more times.
    const less = (more = {}) => { const s = { ...at(), n: at().n + 3, ...more }; for (const k of ['book', 'season', 'act', 'told', 'deck']) delete s[k]; s.won = s.won.filter(known); s.own = [...s.own.filter((id) => id !== 't_leggenda'), 'k_righe'].filter((id) => item(id)); s.gear = { ...s.gear, shorts: 't_base' }; s.finish = ''; s.purse += 500; s.rec = { ...s.rec, w: s.rec.w + 1 }; return s; };
    put(less()); c = new Career(browserStore()); const s = c.s; assert.deepEqual(new Set(s.won), new Set(was.won)); assert.deepEqual(actOf(s), [9, 9]); for (const k of ['book', 'season', 'act', 'told', 'deck', 'finish', 'gear']) assert.deepEqual(s[k], was[k], k);
    assert.equal(s.purse, was.purse + 500); assert.equal(s.rec.w, was.rec.w + 1); assert.equal(s.n, was.n + 3); for (const id of was.own) assert.ok(s.own.includes(id), id); fight(c); assert.ok(at().book && at().won.includes('le-ultimo') && at().n === was.n + 4);
    // Another career, or one begun again over there, takes nothing from this one; and one that this game has written needs nothing.
    put({ ...less(), born: 77 }); assert.deepEqual(actOf(new Career(browserStore()).s), [9, 9], 'one that goes less far, and that did not take its place, does not hide it: the game of before begins one when it cannot read its save'); put({ ...less(), fights: 5000, born: 77 }); assert.deepEqual(actOf(new Career(browserStore()).s), [0, 9]); assert.equal(whole(was, was), was); assert.equal(whole(null, was), null); assert.equal(whole(OLD, null), OLD); assert.equal(whole({ ...OLD, born: 0, id: 'p_malik' }, { ...was, born: 0 }).book, undefined);
    c.reset(); assert.ok(!/le-ultimo/.test([...box.values()].join('')), 'begun again: nothing is left of the one before');
  } finally { if (real) globalThis.localStorage = real; else delete globalThis.localStorage; }
});

// ---- the seasons -----------------------------------------------------------------------------------------------------------
test('a season: six already beaten and a champion, nobody twice, drawn by a seed, and never the same faces the next time', () => {
  assert.ok(!open(born0())); assert.equal(born0Career().newSeason(1), false); const c = champion(), C = champions(c.s), rules = new Set(); assert.ok(open(c.s)); assert.ok(C.length >= 8);
  assert.deepEqual(draw(c.s, 5), draw(c.s, 5)); assert.notDeepEqual(draw(c.s, 5).foes, draw(c.s, 6).foes);
  for (let seed = 0; seed < 300; seed++) { const N = draw(c.s, seed), all = cast(N); rules.add(N.rule); assert.equal(N.foes.length, ALL_OF); assert.equal(new Set(all).size, all.length, 'nobody twice'); assert.ok(N.foes.slice(0, SIX).every((id) => !C.includes(id))); assert.ok(C.includes(N.foes[SIX])); assert.ok(all.every((id) => c.s.beaten.includes(id) || STOPS.some((p) => c.s.won.includes(p.id) && (p.foe === id || p.field?.some((x) => x[0] === id))))); assert.ok(N.at >= 1 && N.at < SIX); assert.equal(N.more.length, N.rule === 'chain' ? 2 : 0); }
  assert.deepEqual([...rules].sort(), [...RULES].sort()); assert.equal(RULES.length, 7, 'all the seven rules come out');
  // The Legends come back too, but only for a final: among the six they would be a wall.
  const w = career({ won: [...before, ...ACT.map((p) => p.id)] }), ends = new Set(), LEG = ['campana', 'baleniere', 'aquilone', 'ritratto']; assert.ok(LEG.every((id) => champions(w.s).includes(id) && !C.includes(id))); for (let seed = 0; seed < 300; seed++) { const N = draw(w.s, seed); ends.add(N.foes[SIX]); assert.ok(![...N.foes.slice(0, SIX), ...N.more].some((id) => LEG.includes(id))); } assert.ok(LEG.every((id) => ends.has(id)));
  let last = []; for (let k = 0; k < 4; k++) { assert.ok(c.newSeason(40 + k)); assert.equal(c.newSeason(9), false, 'one at a time'); const all = cast(c.s.season.now); for (const id of all) assert.ok(!last.includes(id), `${id} again`); last = all; while (c.s.season.now) fight(c); }
});
test('a season is fought to the end: the purse is small, a defeat is fought again, the badge stays', () => {
  const m = memory(champion().s), c = new Career(m); c.newSeason(3); const L0 = c.s.rec.l; let paid = 0, d = deal(c.s), o = fight(c, LOST); assert.ok(!o.win && !o.badge && o.purse === PURSE.lost); paid += o.purse; assert.equal(deal(c.s).foe.id, d.foe.id, 'the same one again'); assert.equal(c.s.season.now.lost, 1); paid += fight(c, DRAW).purse; assert.equal(c.s.season.now.lost, 1, 'a draw is not a defeat, and it is not a win either'); assert.equal(c.s.season.now.i, 0);
  const seen = []; let wins = 0; while (c.s.season.now) { d = deal(c.s); assert.ok(d.foe && d.rounds > 0 && d.time >= 45 && d.arena && d.song && d.stop === null, d.foe.id); assert.equal(d.season, 1); seen.push(d.foe.id); o = fight(c); paid += o.purse; wins++; assert.deepEqual(repair(m.v), c.s, 'the game may be closed at any moment'); }
  assert.deepEqual(o.badge, [1, seen.at(-1), 1]); assert.equal(c.s.season.won, 1); assert.equal(o.purse, PURSE.final); assert.equal(paid, 2 * PURSE.lost + SIX * PURSE.fight + PURSE.final); assert.equal(c.s.rec.l, L0 + 1); assert.ok(PURSE.final < purseOf(stop('mo-title')) / 5);
  assert.equal(read(c.s).seasons, 1); assert.deepEqual(read(c.s).badges, [[1, seen.at(-1), 1]]); assert.ok(c.s.book.ten.every((x) => x[5] === SEASON)); assert.equal(c.goal.stop.id, 'mo-leggeri', 'the road waits where it was'); assert.ok(wins >= ALL_OF);
});
test('three in a row in a season: with the health that is left, and from the first one again after a defeat', () => {
  const c = champion(); let seed = 0; while (draw(c.s, seed).rule !== 'chain') seed++; c.newSeason(seed); while (c.s.season.now.i !== c.s.season.now.at) fight(c); let d = deal(c.s); assert.deepEqual([d.step, d.of, d.rule.k, d.carry], [0, 3, 'chain', 1]); let o = fight(c); assert.ok(o.more && !o.purse && !o.sessions); assert.ok(Math.abs(c.s.season.now.hp - (0.6 + 0.4 * d.heal)) < 1e-9);
  const two = deal(c.s); assert.equal(two.step, 1); assert.notEqual(two.foe.id, d.foe.id); assert.equal(two.carry, c.s.season.now.hp); assert.deepEqual(repair(c.s), c.s); fight(c, LOST); d = deal(c.s); assert.deepEqual([d.step, d.carry], [0, 1]); fight(c); fight(c); o = fight(c); assert.ok(!o.more && o.purse === PURSE.fight); assert.equal(c.s.season.now.i, c.s.season.now.at + 1);
});
test('they come back as strong as he is, never weaker than they were, and a match with each rule can be fought', () => {
  const c = career(); assert.equal(stage(c.s), TOP); assert.ok(levelAt(c.s, 0) < levelAt(c.s, SIX)); assert.equal(levelAt(c.s, SIX), TOP); const seen = new Set();
  for (let seed = 0; seed < 60; seed++) { c.s.season.now = draw(c.s, seed); for (let i = 0; i < ALL_OF; i++) { c.s.season.now.i = i; const d = deal(c.s), f = foe(d.foe.id); assert.ok(d.foe.hp >= f.hp && d.foe.power >= f.power, f.id); if (d.rule && !seen.has(d.rule.k)) { seen.add(d.rule.k); const m = new Match({ player: c.player().spec, foe: d.foe, rounds: d.rounds, roundTime: d.time, rule: d.rule, seed: 4 }); m.start(); for (let t = 0; t < 600; t++) m.step(); assert.ok(Number.isFinite(m.p.hp) && Number.isFinite(m.f.hp), d.rule.k); assert.ok(T.map.rules[d.rule.k], d.rule.k); } } }
  assert.equal(seen.size, 7);
});
test('a season in the save is believed only if this career can be fighting it', () => {
  const c = champion(); c.newSeason(8); fight(c); const ok = JSON.parse(JSON.stringify(c.s)), N = ok.season.now, again = (season, s = ok) => repair({ ...s, season }).season; assert.deepEqual(repair(ok), c.s);
  for (const bad of [null, 5, 'x', { now: 3 }, { now: {} }, { now: { ...N, foes: N.foes.slice(1) } }, { now: { ...N, foes: [N.foes[1], ...N.foes.slice(1)] } }, { now: { ...N, foes: ['nobody', ...N.foes.slice(1)] } }, { now: { ...N, foes: [...N.foes].reverse() } }, { now: { ...N, rule: 'dance' } }, { now: { ...N, at: 0 } }]) assert.equal(again(bad).now, null, JSON.stringify(bad));
  assert.deepEqual(again(ok.season, { ...ok, won: [] }), { won: 0, badges: [], last: [], now: null, owed: false }, 'nobody has a season who is not champion of the world'); assert.deepEqual(again({ won: 3, badges: [[1, N.foes[SIX], 0], [9, 'nobody', 0], 'x'], last: ['nobody'] }), { won: 3, badges: [[1, N.foes[SIX], 0]], last: [], now: null, owed: true });
  const many = again({ won: 90, badges: Array.from({ length: 90 }, (_, i) => [i + 1, N.foes[SIX], 0]), last: [] }); assert.equal(many.badges.length, BADGES); assert.equal(many.badges.at(-1)[0], 90);
});
function born0() { return repair({ v: 2, ...LOOK }); } function born0Career() { return new Career(memory({ v: 2, ...LOOK })); }

// ---- the purse ---------------------------------------------------------------------------------------------------------------
test('the purse of the career is counted in Monete: the euro is only for what is really paid for', () => {
  assert.equal(T.pt(1200), '1.200\u00a0Monete'); assert.equal(T.euro, undefined); const read1 = (f) => fs.readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8');
  for (const f of ['ui.js', 'pages.js', 'atlas.js', 'main.js', 'career.js', 'world.js', 'season.js', 'life.js', 'economy.js', 'wallet.js', 'divisions.js', 'boosts.js', 'kept.js', 'text-money.js', 'text-career.js', 'pages-career.js', 'pages-money.js', 'app-career.js', 'bits.js', 'faults.js']) assert.ok(!read1(f).includes('€'), `${f} has a euro`); assert.ok(!/purse[^\n]{0,40}€/.test(read1('text.js')));
  const euros = read1('text.js').split('\n').filter((l) => l.includes('€')); assert.ok(euros.length >= 1 && euros.every((l) => l.includes('money')), 'and the shop still says its prices as they are'); assert.match(T.online.money(4.99), /€/); assert.equal(T.money.shop.short(300), 'Ti mancano 300\u00a0Monete'); assert.ok(!/punti borsa|\bpt\b/.test(read1('text.js').replace(/\bpt: /g, '').replace(/\.pt\b/g, '')), 'the points of before are gone'); assert.ok(GEAR.some((g) => g.price > 0));
});
test('the words of the new pages: no dash of a printer, nothing empty', () => {
  const flat = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [] : Object.values(o || {}).flatMap(flat)); for (const t of [...flat(T.life), ...flat(T.season), ...flat(T.legend), ...flat(T.menu.news.act), ...[T.me, T.cups, T.bag, T.division, T.does, T.store, T.prizes, T.ring].flatMap(flat), ...ACT.flatMap((p) => [p.name, p.text, p.ada])]) assert.ok(!t.includes('\u2014') && t === t.trim(), t);
  assert.equal(T.legend.text.length, 3); assert.notDeepEqual(T.legend.text, T.world.text); assert.equal(T.legend.title, 'Leggenda');
});
