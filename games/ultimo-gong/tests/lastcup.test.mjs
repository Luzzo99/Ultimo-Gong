// The tournament of the last division: what it is, that nothing waits for it, how its evening goes, what it pays, and what is found by a career that was finished before there was one. Run: node --test tests/lastcup.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
import { Career, repair, whole } from '../web/src/career.js';
import { CIRCUITS, FOES, foe } from '../web/src/roster.js';
import { ACT, actOf, ahead, baseOf, card, levelOf, missing, own, purseOf, stop, stopOpen, STOPS, TOP, titles, ZONES } from '../web/src/world.js';
import { division, DIVISIONS, due, goals, ONCE } from '../web/src/divisions.js';
import { BELTS, belts, place, records, table } from '../web/src/ranking.js';
import { deal, mend, none } from '../web/src/season.js';
import { CHAPTERS, chapter } from '../web/src/life.js';
import { ECO } from '../web/src/economy.js';
import { MOVES, movesOf } from '../web/src/specials.js';
import { T } from '../web/src/text.js';
import { ROAD } from './ladder.mjs';

const { Atlas } = await import('../web/src/atlas.js'), { Ui } = await import('../web/src/ui.js'), { goalName } = await import('../web/src/pages-career.js'), { lines } = await import('../web/src/pages.js');
const memory = (first = null) => { const m = { v: first, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); } }; return m; }, copy = (x) => JSON.parse(JSON.stringify(x));
const CUP = stop('mo-cup'), CUPS = STOPS.filter((p) => p.kind === 'cup'), LAST = DIVISIONS.at(-1), home = FOES.map((f) => f.id), rest = STOPS.filter((p) => p.lv !== undefined && !['it-bout', 'it-title', 'mo-cup'].includes(p.id)).map((p) => p.id), PRIZE = ECO.divisions.campioni.cup;
const ones = (got) => (got?.list || []).filter((g) => g.division === 'campioni' && ['cup', 'season'].includes(g.goal)).map((g) => [g.goal, g.coins, g.gems]); // of all that has just been paid, what was paid for this goal
const POINTS = { winner: 'p', how: 'PUNTI', round: 3, time: 60, left: 0.5 }, KO = { ...POINTS, how: 'KO' }, LOST = { ...POINTS, winner: 'f', left: 0 };
/** A career on the first day of the world champion, and one that had finished everything there was before this tournament, prizes and all. */
const begun = (x = {}) => new Career(memory({ v: 3, id: 'p_nino', name: 'Nino', born: 77, beaten: home, won: rest.filter((id) => !id.startsWith('mo-') && !id.startsWith('le-') || id === 'mo-title'), rec: { w: 60, l: 4, d: 0, ko: 30 }, paid: [], ...x }));
const done = (x = {}) => begun({ won: rest, act: true, crowned: true, rec: { w: 90, l: 4, d: 0, ko: 50 }, paid: DIVISIONS.flatMap((d) => goals({ beaten: home, won: [], season: none(), paid: [] }, d).map((g) => `${d.id}:${g.id}`)), season: { won: 1, badges: [[1, 'nessuno', 0]], last: [], now: null }, ...x });
const night = (c, p = CUP, r = POINTS) => [0, 1].map((step) => c.settleStop(card(p, step, levelOf(c.s, p)), r)), won = (c) => c.s.won.includes('mo-cup'), last = (s, id) => goals(s, LAST).find((g) => g.id === id);
const feat = (c, id) => { const x = c.claims().find((f) => f.id === `feat:${id}`); return [x.n, x.of]; };
const app = (c) => { const a = { career: c, opt: {}, busy: () => false, home: {}, host: { strip: () => '' } }; a.atlas = new Atlas(a); return a; };
const draw = (name, c, ...args) => { let html = ''; const o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: () => null, querySelectorAll: () => [] }, app: { ...app(c), listAt: 0 }, set: (h) => { html = h; } }); Object.defineProperty(o, 'c', { value: c }); o[name](...args); return html; }, plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// ---- what it is ----------------------------------------------------------------------------------------------------------
test('one cup more, with the rules of the other seven: a city of its own, a hall that is there, three men that he has beaten by then', () => {
  assert.equal(CUPS.length, 8); assert.deepEqual(CUPS.map((p) => p.zone), ZONES.map((z) => z.id), 'one for each zone, and the last one'); assert.equal(STOPS.filter((p) => p.city === CUP.city).length, 1); assert.equal(STOPS.filter((p) => p.name === CUP.name).length, 1); assert.deepEqual(CUP.at, [48.21, 16.37]);
  const keys = (p) => Object.keys(p).filter((k) => !['arena', 'song', 'semi'].includes(k)).sort(); for (const p of CUPS) { assert.deepEqual(keys(p), keys(CUP), p.id); assert.equal(p.field.length, 2); assert.equal(p.rounds, 3); assert.equal(new Set([...p.field.map((x) => x[0]), p.side]).size, 3, `${p.id}: each one once`); assert.ok(p.field[0][1] < p.lv && p.lv < p.field[1][1], `${p.id}: the final is the harder one`); assert.equal(baseOf(p), p === CUP ? 'italia' : p.zone); }
  for (const step of [0, 1]) { const k = card(CUP, step); assert.deepEqual([k.of, k.rounds, k.arena, k.song, k.heal], [2, 3, 'teatro', 'teatro', card(stop('re-cup'), step).heal]); } assert.ok(CIRCUITS.some((x) => x.arena === 'teatro'), 'the hall where he won his first title');
  assert.ok(CUP.lv > stop('mo-title').lv && CUP.field[0][1] > stop('mo-title').lv && CUP.field[1][1] < stop('mo-massimi').lv && stop('mo-massimi').lv === TOP); for (const [id, lv] of CUP.field) assert.ok(own(foe(id)) < lv, `${id} comes back stronger than he was`);
  // Whoever can enter has beaten all three: the closure of what it asks for.
  const need = (l, seen = new Set()) => { for (const id of l) if (!seen.has(id)) { seen.add(id); const p = stop(id); if (p) need([...(p.need || []), ...ZONES.find((z) => z.id === p.zone).need], seen); } return seen; }, met = [...need(CUP.need)].flatMap((id) => { const p = stop(id); return p ? [p.foe, ...(p.field || []).map((x) => x[0])] : [id]; });
  for (const id of [...CUP.field.map((x) => x[0]), CUP.side]) assert.ok(met.includes(id), `${id} has lost to him already`); assert.ok(!ACT.some((p) => p.field?.some((x) => [...CUP.field.map((y) => y[0]), CUP.side].includes(x[0]))), 'and none of them is waiting for him again in the act of the legend');
});
test('nothing waits for it: the road to the last gong is as long as it was, and the ways aside are still ways aside', () => {
  for (const id of ['mo-cup', 'us-lasvegas', 'as-almaty', 'md-mascate', 'as-shanghai', 're-auckland', 're-nairobi', 're-dare']) { assert.ok(stop(id), id); for (const x of [...STOPS, ...ZONES]) assert.ok(!(x.need || []).includes(id), `${x.id} waits for ${id}`); }
  assert.equal(FOES.length + ROAD.length, 42); assert.ok(!ROAD.includes(CUP)); assert.ok(ACT.every((p, i) => p.act && p !== CUP && p.need[0] === (i ? ACT[i - 1].id : 'mo-massimi'))); assert.deepEqual(CUP.need, ['mo-title']);
  const c = begun(); assert.ok(stopOpen(c.s, CUP)); assert.equal(missing(begun({ won: [] }).s, CUP) !== '', true); assert.equal(missing({ ...c.s, won: c.s.won.filter((id) => id !== 'mo-title') }, CUP), 'mo-title');
  for (const p of [...STOPS.filter((x) => x.zone === 'mondo' && !x.act && x.kind !== 'cup' && x.id !== 'mo-title'), ...ACT]) { assert.ok(stopOpen(c.s, p), `${p.id} opens without it`); c.settleStop(card(p), POINTS); } assert.ok(!won(c)); assert.deepEqual(actOf(c.s), [9, 9]); assert.equal(CHAPTERS[chapter(c.s)].id, 'leggenda'); assert.equal(c.goal.stop, CUP, 'and it is still there at the end');
});

// ---- the evening ---------------------------------------------------------------------------------------------------------
test('two fights in one evening, with the health that is left, and what each one pays: like every other cup', () => {
  for (const p of CUPS) {
    const c = begun({ won: rest.filter((id) => id !== p.id && !id.startsWith('le-')) }), [a, b] = night(c, p, KO), all = purseOf(p), semi = p.semi ?? 0.4, ten = (x) => Math.round(x / 10) * 10; assert.deepEqual([a.more, a.gems || 0, a.sessions, b.more, b.gems, b.sessions, b.first], [true, 0, 0, false, ECO.win.cup, 1, true], p.id);
    assert.equal(a.purse, ten(all * semi) + ten(all * semi * 0.15)); assert.equal(b.purse, ten(all * (1 - semi)) + ten(all * (1 - semi) * 0.15)); assert.ok(movesOf(c.s).some((id) => MOVES[id].also === p.id), `${p.id} teaches`);
    const [x, y] = night(c, p); assert.deepEqual([x.first, y.first, y.gems || 0, y.sessions], [false, false, 0, 0], 'again: a quarter, and nothing else'); assert.equal(x.purse + y.purse, ten(all * 0.25 * semi) + ten(all * 0.25 * (1 - semi)));
  }
  assert.deepEqual(CUPS.filter((p) => p.semi !== undefined), [CUP], 'the other seven share it out as they always did');
  const c = begun(); assert.ok(!movesOf(c.s).includes('portone') || c.s.won.includes('as-shanghai')); const d = begun({ won: begun().s.won.filter((id) => id !== 'as-shanghai') }); assert.ok(!movesOf(d.s).includes('portone')); const line = (h) => plain(h.match(/<button class="rw on.*?<\/button>/s)[0]).trim(); assert.equal(line(draw('cups', d)), 'Torneo del Secondo Giro Vienna. Insegna: Portone', 'the page opens on it, down in the list, and says what it is worth'); assert.equal(line(draw('cups', d, 'it-cup')), 'Coppa dei Moli Napoli', 'up there the line above says it'); const [, b] = night(d); assert.deepEqual(b.learned, { moves: ['portone'], finishers: [] }, 'and whoever has not been to Shanghai learns the move here'); assert.equal(line(draw('cups', d, 'mo-cup')), 'Torneo del Secondo Giro Vienna. Ti ha insegnato: Portone');
});
test('losing on purpose pays less than fighting: the first fight of a cup that nobody has to win, evening after evening, with the towel in the final', () => {
  // That fight lasts a little more than half of the world title (83 s and 155 s: the average player of tests/bots.mjs, at the top), and the title fought once more is won three times out of four.
  const aside = CUPS.filter((p) => ![...STOPS, ...ZONES].some((x) => (x.need || []).includes(p.id))), most = purseOf(stop('mo-title')) * 0.25 * 0.75 * 0.5; assert.deepEqual(aside.map((p) => p.id), ['it-cup', 'mo-cup']);
  for (const p of aside) { const c = begun({ won: rest.filter((id) => id !== p.id) }); for (let i = 0; i < 3; i++) { const pays = [[0, KO], [1, { ...LOST, how: 'TKO', forfeit: true }]].reduce((n, [step, r]) => n + (c.settleStop(card(p, step, levelOf(c.s, p)), r).purse || 0), 0); assert.ok(pays > 0 && pays < most, `${p.id}: ${pays}, and the title ${most}`); assert.ok(!c.s.won.includes(p.id)); } }
});
test('left half way it goes on, also after the game has been closed; lost or left, it begins again from the first one', () => {
  const m = memory(copy(begun().s)), c = new Career(m); c.settleStop(card(CUP, 0), { ...POINTS, left: 0.3 }); assert.deepEqual(c.s.cup, { id: 'mo-cup', step: 1, hp: 0.65 }); const d = new Career(m); assert.deepEqual(d.s.cup, c.s.cup, 'closed and opened'); assert.match(app(d).atlas.actions(CUP), /Riprendi: finale/); assert.match(plain(draw('cups', d)), /Sali sul ring con il 65% di vita/); assert.match(plain(draw('career', d)), /Tornei A metà/);
  const w = d.settleStop(card(CUP, 1), POINTS); assert.ok(!w.more && w.gems && won(d)); assert.equal(d.s.cup, null); assert.ok(won(new Career(m)));
  for (const r of [LOST, { ...LOST, forfeit: true }]) { const x = begun(); x.settleStop(card(CUP, 0), POINTS); const gems = x.s.gems, o = x.settleStop(card(CUP, 1), r); assert.deepEqual([o.win, x.s.cup, won(x), o.gems || 0, x.s.gems - gems], [false, null, false, 0, 0]); assert.deepEqual([o.purse, o.sessions], r.forfeit ? [0, 0] : [830, 1], 'a defeat pays as much as in the other cups, the towel nothing'); assert.doesNotMatch(app(x).atlas.actions(CUP), /Riprendi/); }
});
test('left half way it is the next thing to do, wherever he is and whatever else is open: who fights at another stop has given it up', () => {
  for (const p of CUPS) for (const act of [false, true]) {
    const c = begun({ won: rest.filter((id) => ![p.id, 'it-roma', 'eu-dublino', 'as-almaty', act ? '' : 'mo-leggeri'].includes(id) && !stop(id).act), act: true }), was = c.goal.stop; assert.ok(was && was !== p); c.settleStop(card(p, 0), POINTS);
    for (const at of ['asia', 'europa', 'italia']) { c.travel(at); assert.equal(c.goal.stop, p, `${p.id} from ${at}`); assert.equal(c.goal.foe.id, p.field[1][0]); assert.deepEqual(lines(c).career, [p.name, T.menu.say.half(T.map.round(1, 2))]); assert.match(plain(draw('career', c)), /Riprendi: finale|Parti per/); assert.equal(ahead(c.s, p.zone).stop, p, 'and on the map of its own zone'); const far = p.zone === 'europa' ? 'asia' : 'europa'; assert.notEqual(ahead(c.s, far).stop, p, 'but not on the one of another'); }
    const row = p === CUP && app(c).atlas.world().match(/<button class="spot[^"]*" data-a="stop" data-v="mo-cup".*?<\/button>/s)[0]; if (row) { assert.match(row, / now /); assert.ok(row.includes(T.map.half)); } c.settleStop(card(p, 1), LOST); assert.equal(c.goal.stop, was, 'once it is lost, what was next before is next again');
  }
  for (const p of CUPS) for (const all of [false, true]) { // won before, and played again: the same evening, for a quarter of the purse
    const c = done({ won: all ? [...rest, 'mo-cup'] : [...rest.filter((id) => id !== 'as-almaty'), 'mo-cup'] }), was = c.goal?.stop || null, z = p.zone, less = plain(T.pt(Math.round(purseOf(p) / 40) * 10)), page = () => plain(draw('career', c)); assert.equal(was?.id, all ? undefined : 'as-almaty'); assert.equal(c.settleStop(card(p, 0), POINTS).first, false);
    for (const at of ['asia', baseOf(p)]) { c.travel(at); assert.equal(c.goal.stop, p, `${p.id} again, from ${at}`); assert.deepEqual(lines(c).career, [p.name, T.menu.say.half(T.map.round(1, 2))]); assert.match(page(), at === baseOf(p) ? /Riprendi: finale/ : /Parti per/); assert.ok(page().includes(` ${less} `), `${p.id} pays ${less}`); }
    const row = (z === 'mondo' ? app(c).atlas.world() : app(c).atlas.list(ZONES.find((x) => x.id === z))).match(new RegExp(`<button class="spot[^"]*" data-a="stop" data-v="${p.id}".*?</button>`, 's'))[0]; assert.match(row, / now /); assert.ok(row.includes(T.map.half)); c.settleStop(card(p, 1), LOST); assert.equal(c.goal?.stop || null, was); assert.doesNotMatch(page(), /Riprendi/);
  }
  const c = begun({ won: rest }), dare = stop('as-dare'), was = c.goal.stop; assert.ok(was && was !== dare, 'a dare is nobody\'s duty'); c.settleStop(card(dare, 0), POINTS); assert.equal(c.s.cup.id, dare.id); assert.match(plain(draw('career', c)), /Tornei Vinti: 7 su 8/, 'it is not a tournament that is left half way');
  for (const at of ['europa', 'asia']) { c.travel(at); assert.equal(c.goal.stop, dare, 'but three fights in a row are one evening too: once begun, the red button goes on with it, and does not throw it away'); assert.equal(c.goal.foe.id, dare.field[1][0]); assert.equal(lines(c).career[1], T.menu.say.half(T.map.round(1, 3))); assert.match(plain(draw('career', c)), at === 'asia' ? /Riprendi: avversario 2 di 3/ : /Parti per/); }
  c.settleStop(card(dare, 1), LOST); assert.equal(c.goal.stop, was, 'lost, nobody asks for it again');
  for (const [n, how] of [[5, 'il 5%'], [8, 'l’8%'], [11, 'l’11%'], [18, 'il 18%'], [79, 'il 79%'], [80, 'l’80%'], [89, 'l’89%'], [90, 'il 90%'], [100, 'il 100%']]) assert.equal(T.map.left(n), `Sali sul ring con ${how} di vita.`);
});

// ---- the goal of the division, and the season that it was before ------------------------------------------------------------
test('the goal of the last division is its tournament, like in the others; a season is not', () => {
  const c = begun(); assert.deepEqual(last(c.s, 'cup'), { id: 'cup', n: 0, of: 1, ok: false }); assert.equal(goalName(c.s, 'campioni', 'cup'), 'Vinci il torneo'); assert.equal(goalName(c.s, 'locale', 'cup'), goalName(c.s, 'campioni', 'cup'), 'the same words');
  c.collect(); c.newSeason(4); let o = null; while (c.s.season.now) o = c.settleSeason(deal(c.s), POINTS); assert.deepEqual([c.s.season.won, c.s.season.owed], [1, false]); assert.ok(o.badge); assert.deepEqual(ones(o.goals), []); assert.ok(!last(c.s, 'cup').ok && !c.s.paid.includes(ONCE), 'a season won from now on pays its own prizes, and leaves this one where it is');
  assert.deepEqual(feat(c, 'stagione'), [1, 1], 'the achievement of the seasons is still theirs'); const [, b] = night(c); assert.deepEqual(ones(b.goals), [['cup', ...PRIZE]]); assert.ok(last(c.s, 'cup').ok && c.s.paid.includes(ONCE)); assert.ok(!due(c.s).length);
});
test('whoever had won a season when that was the goal, and had not taken the prize, gets it once; whoever had taken it does not get it twice', () => {
  const was = (x) => { const s = copy(begun({ paid: begun().s.paid, ...x }).s); delete s.season.owed; return s; }, S = { won: 2, badges: [], last: [], now: null }; // as the version of before wrote it: nothing says that anything is owed
  let m = memory(was({ season: S })), c = new Career(m); assert.ok(c.s.season.owed); assert.ok(due(c.s).includes(ONCE)); const purse = c.s.purse, gems = c.s.gems, got = c.arrears(); assert.deepEqual(ones(got), [['season', ...PRIZE]]); assert.equal(goalName(c.s, 'campioni', 'season'), 'Vinci una stagione', 'and it is called by its name');
  assert.deepEqual([c.s.purse - purse, c.s.gems - gems], [got.coins, got.gems]); assert.equal(c.arrears(), null, 'once'); c = new Career(m); assert.deepEqual([c.arrears(), c.s.season.owed, c.s.season.won], [null, false, 2]); assert.ok(!last(c.s, 'cup').ok, 'and the tournament is still to be won'); assert.match(draw('division', c, 4), new RegExp(`Vinci il torneo.*?${T.division.had}`));
  const [, b] = night(c); assert.deepEqual(ones(b.goals), [], 'it is one prize'); assert.ok(b.gems >= ECO.win.cup && last(c.s, 'cup').ok);
  c = new Career(memory(was({ season: S, paid: [ONCE] }))); assert.equal(c.s.season.owed, false); assert.deepEqual(ones(c.arrears()), []); c = new Career(memory(was({ season: { ...S, won: 0 } }))); assert.equal(c.s.season.owed, false, 'none won: nothing is owed'); assert.ok(!due(c.s).includes(ONCE));
  // It is written in the save, it is read back as it was, it goes with the career, and it cannot be made up.
  for (const [raw, owed] of [[{ won: 3 }, true], [{ won: 3, owed: true }, true], [{ won: 3, owed: false }, false], [{ won: 0, owed: true }, false], [{ owed: true }, false], [null, false], [7, false]]) { const s = { ...begun().s, paid: [] }; assert.equal(mend(raw, s).owed, owed, JSON.stringify(raw)); assert.equal(mend(mend(raw, s), s).owed, owed); assert.equal(mend(raw, { ...s, paid: [ONCE] }).owed, false); } assert.equal(mend({ won: 3 }, { ...begun().s, won: [] }).owed, false, 'nor by who is not champion of the world');
  c = new Career(memory(was({ season: S }))); assert.deepEqual(repair(c.s), c.s); c.reset(); assert.equal(c.s.season.owed, false); assert.ok(!due(c.s).length);
});

// ---- a career of before -----------------------------------------------------------------------------------------------------
test('a career that had finished everything finds one tournament more, open, and has lost nothing', () => {
  const c = done(), s = c.s, was = copy(s); assert.deepEqual(new Set(s.won), new Set(rest)); assert.equal(c.arrears(), null, 'nothing is owed, nothing is taken'); assert.deepEqual([s.purse, s.gems, s.paid], [was.purse, was.gems, was.paid]);
  assert.equal(place(s).pos, 1); assert.equal(division(s), 4); assert.equal(titles(s).length, 7); assert.equal(CHAPTERS[chapter(s)].id, 'leggenda'); assert.ok(belts(s).every((b) => b.me)); assert.equal(belts(s).length, BELTS.length + 1); assert.ok(!BELTS.some((b) => b.id === 'mo-cup')); assert.deepEqual([records(s).cups, records(s).cupsOf], [7, 8]); assert.equal(c.goal.stop, CUP); assert.ok(stopOpen(s, CUP));
  assert.deepEqual(goals(s, LAST).map((g) => [g.id, g.n, g.of, g.ok]), [['half', 8, 8, true], ['dare', 3, 3, true], ['cup', 0, 1, false], ['boss', 1, 1, true], ['all', 15, 16, false]]); const h = draw('division', c, 4), li = (w) => h.split('<li').find((x) => x.includes(`<b>${w}</b>`)); for (const w of [T.division.goal.cup(1), T.division.goal.all]) assert.ok(li(w).includes(T.division.had) && !li(w).includes(T.division.taken), w); assert.ok(h.includes('<small>15/16</small>') && !h.includes('16/16') && plain(h).includes('15 incontri vinti su 16'));
  const A = app(c).atlas, w = A.world(); assert.ok(w.includes(T.map.wonAct('Vienna')) && !w.includes(T.map.wonAll)); assert.match(plain(w), /Torneo del Secondo Giro Torneo, Vienna\. Bolero/); assert.match(plain(draw('career', c)), /Vinti: 7 su 8/);
  const before = table(s).find((r) => r.me).points, [, b] = night(c); assert.ok(!b.goals, 'what was paid is paid'); assert.equal(c.goal, null); assert.ok(goals(s, LAST).every((g) => g.ok)); assert.ok(table(s).find((r) => r.me).points >= before && place(s).pos === 1); assert.ok(app(c).atlas.world().includes(T.map.wonAll)); assert.match(plain(draw('career', c)), /Vinti: 8 su 8/); assert.deepEqual({ ...repair(s), won: 0 }, { ...s, won: 0 }); assert.deepEqual(new Set(repair(s).won), new Set(s.won));
});
test('the achievement of the cups is for all of them, and whoever had it keeps it', () => {
  assert.deepEqual(feat(done(), 'coppe'), [7, CUPS.length]); assert.ok(T.prizes && JSON.stringify(T).includes(`Vinci tutti e ${CUPS.length} i tornei`)); const c = done(); assert.ok(!c.claims().some((x) => x.id === 'feat:coppe' && x.ok)); night(c); assert.ok(c.claims().find((x) => x.id === 'feat:coppe').ok); assert.ok(c.claim('feat:coppe')); assert.equal(c.claim('feat:coppe'), null);
  const had = done(); had.s.eco.feats.push('coppe'); const n = [had.s.purse, had.s.gems]; assert.ok(repair(had.s).eco.feats.includes('coppe')); assert.equal(had.claim('feat:coppe'), null); assert.ok(!had.claims().some((x) => x.id === 'feat:coppe' && x.ok)); assert.deepEqual([had.s.purse, had.s.gems], n); night(had); assert.equal(had.claim('feat:coppe'), null, 'not twice');
});
test('the map says it from the day of the world title on, apart from the five of the weights', () => {
  const at = (c) => app(c).atlas.world(), row = (h) => h.match(/<button class="spot[^>]*data-v="mo-cup".*?<\/button>/s)?.[0]; assert.equal(row(at(begun({ won: begun().s.won.filter((id) => id !== 'mo-title') }))), undefined); const c = begun(), h = at(c); assert.ok(row(h)); assert.ok(h.indexOf('data-v="mo-title"') < h.indexOf('data-v="mo-cup"') && h.indexOf('data-v="mo-cup"') < h.indexOf('data-v="mo-leggeri"')); assert.ok(plain(h).includes(T.map.done(0, 5)), 'they are still five');
  night(c); assert.notEqual(row(at(c)), row(h)); assert.ok(plain(at(c)).includes(T.map.done(0, 5))); c.settleStop(card(stop('mo-leggeri')), POINTS); assert.ok(plain(at(c)).includes(T.map.done(1, 5)));
  assert.match(app(begun()).atlas.actions(CUP), /data-a="go" data-v="mo-cup"/); assert.match(draw('cups', begun(), 'mo-cup'), /data-a="fight" data-v="mo-cup"/, 'at home he is in the right place'); assert.match(draw('cups', begun({ at: 'asia' }), 'mo-cup'), /data-a="mapAt" data-v="mo-cup"/, 'and from anywhere else he has to leave');
});

// ---- the game of before ---------------------------------------------------------------------------------------------------------
test('the game of before does not know it: it forgets the tournament, won or half way, and here it is again', () => {
  const old = (s, more = {}) => { const o = { ...copy(s), v: 2, n: s.n + 4, won: s.won.filter((id) => id !== 'mo-cup' && !id.startsWith('le-')), cup: s.cup?.id === 'mo-cup' ? null : s.cup, ...more }; for (const k of ['book', 'season', 'act', 'gems', 'eco', 'paid', 'fight', 'halves', 'deck', 'told']) delete o[k]; return o; };
  const c = begun(); night(c); let s = repair(whole(old(c.s), copy(c.s))); assert.ok(won({ s })); assert.deepEqual([s.gems, s.paid, s.season], [c.s.gems, c.s.paid, c.s.season]);
  const d = begun({ season: { won: 1 } }); d.settleStop(card(CUP, 0), POINTS); assert.ok(d.s.cup.step === 1); s = repair(whole(old(d.s), copy(d.s))); assert.deepEqual(s.cup, d.s.cup, 'half way'); const eu = { id: 'eu-cup', step: 1, hp: 0.9 }; assert.deepEqual(repair(whole(old(d.s, { cup: eu }), copy(d.s))).cup, eu, 'but for another one begun over there'); assert.equal(repair(whole(old(d.s, { born: 78 }), copy(d.s))).cup, null, 'and nothing for another career');
  const e = begun({ season: { won: 1 } }); assert.ok(e.s.season.owed); assert.ok(repair(whole(old(e.s), copy(e.s))).season.owed, 'nor is what was owed lost on the way');
});
