// The world tour: what opens what, tournaments, titles, dares, rewards, saves. Run: node --test tests/world.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BASE, Career, DRILLS, GEAR, TROPHIES, VERSION, farther, isFree, item, repair } from '../web/src/career.js';
import { Match, playerSpec } from '../web/src/sim.js';
import { LOOKS } from '../web/src/looks.js';
import { BODIES } from '../web/src/bodies.js';
import './three.mjs';
import { T } from '../web/src/text.js';
import { ROAD } from './ladder.mjs';
import { CHALLENGERS, FOES, RIVALS, foe } from '../web/src/roster.js';
import { ACT, actOf, ahead, BOOST, card, doneOf, extras, KIND, leveled, levelOf, met, missing, own, purseOf, sane, stage, stop, stopOpen, STOPS, stopWon, titles, TOP, TOUR, trained, zone, zoneOpen, ZONES } from '../web/src/world.js';
const { STYLE } = await import('../web/src/poses.js'); // it needs three.js, which Node finds only after the hint above

const memory = (first = null) => { const m = { v: first, n: 0, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); m.n++; } }; return m; };
const born = (extra = {}) => new Career(memory({ v: 1, id: 'p_nino', name: 'Nino', ...extra }));
const KO = { winner: 'p', how: 'KO', round: 1, time: 20, left: 0.6 }, POINTS = { ...KO, how: 'PUNTI' }, LOST = { winner: 'f', how: 'KO', round: 2, time: 20, left: 0 };
const upTo = (id) => FOES.slice(0, FOES.findIndex((f) => f.id === id) + 1).map((f) => f.id), ALL = FOES.map((f) => f.id);
/** Wins the next thing that the career proposes. */
const go = (c, r = POINTS) => { const g = c.goal; if (!g) return null; if (!g.stop) { c.settle(g.foe, r); return g; } const k = card(g.stop, c.s.cup?.id === g.stop.id ? c.s.cup.step : 0); g.out = c.settleStop(k, r); return g; };

test('seven zones and the world title; every zone has a gym, an opponent, a tournament, a title and a dare', () => {
  assert.deepEqual(TOUR.map((z) => z.id), ['italia', 'europa', 'messico', 'usa', 'medio', 'asia', 'resto']); assert.equal(ZONES.length, 8);
  assert.equal(new Set(STOPS.map((p) => p.id)).size, STOPS.length);
  assert.deepEqual(KIND, ['gym', 'bout', 'cup', 'title', 'dare', 'rival', 'defence', 'legend']); assert.equal(STOPS.filter((p) => !p.act).length, 73); assert.ok(STOPS.every((p) => (p.kind === 'defence' || p.kind === 'legend' ? p.act : true)), 'the two new kinds are of the act of the legend, and of nothing else');
  for (const z of TOUR) { assert.deepEqual(z.stops.filter((p) => p.kind !== 'rival').map((p) => p.kind).sort(), ['bout', 'cup', 'dare', 'gym', 'title'], z.id); assert.ok(z.stops.filter((p) => p.kind === 'rival').length >= 2, `${z.id} has its challengers`); }
  for (const p of STOPS) {
    assert.ok(p.city && p.name && p.text && p.text.length < 150, p.id); assert.ok(Math.abs(p.at[0]) <= 65 && Math.abs(p.at[1]) <= 180, p.id);
    for (const n of p.need || []) assert.ok(stop(n) || FOES.some((f) => f.id === n), `${p.id} needs ${n}`); if (p.prize) assert.equal(item(p.prize).stop, p.id);
    if (p.kind === 'cup') { assert.equal(p.field.length, 2); assert.ok(foe(p.side)); assert.ok(p.purse > 0); } if (p.kind === 'dare') assert.ok(p.rule.k && p.prize && p.ada, p.id); if (p.kind === 'gym') for (const b of p.boost) assert.ok(DRILLS.includes(b));
  }
  assert.deepEqual([...new Set(TOUR.flatMap((z) => z.stops.find((p) => p.kind === 'gym').boost))].sort(), [...DRILLS].sort(), 'every exercise has a gym that is good at it');
  assert.equal(new Set(STOPS.filter((p) => p.kind === 'dare').map((p) => p.rule.k)).size, 7, 'seven dares, seven rules'); assert.equal(TROPHIES.length, 10); assert.equal(TROPHIES.filter((x) => !stop(x.stop).act).length, 9);
});
test('the rivals abroad are complete: body, face, card, words, and an attack script that makes sense', () => {
  const box = fs.readFileSync(new URL('../web/assets/boxers.js', import.meta.url), 'utf8'), TOK = /^(~?(H|U|B)?[LR]\*?|w\d+|W\d+)$/;
  assert.equal(RIVALS.length, 13); assert.equal(new Set([...FOES, ...RIVALS].map((f) => f.id)).size, 22);
  for (const f of RIVALS) {
    assert.ok(box.includes(`"${f.id}"`) || box.includes(`${f.id}:`), `${f.id} has a body`); assert.ok(LOOKS[f.id], `${f.id} has a look`); for (const x of ['', '_f']) assert.ok(fs.existsSync(new URL(`../web/assets/cards/${f.id}${x}.webp`, import.meta.url)), `${f.id}${x}`);
    for (const q of [...f.seqs.map((x) => x[1]), f.sig.script]) for (const t of q.split(' ')) assert.match(t, TOK, `${f.id}: ${q}`);
    assert.ok(f.lines.pre && f.lines.win && f.lines.lose && f.ada && f.bio && f.from && f.sig.tip, f.id); assert.ok(zone(f.zone), f.id); assert.ok(STOPS.some((p) => p.foe === f.id), `${f.id} fights somewhere`);
  }
});
test('the challengers and the champions of the weights: one boxer, one town, and nothing that depends on them', () => {
  const rivals = STOPS.filter((p) => p.kind === 'rival'), crown = stop('mo-massimi'), legends = ACT.filter((p) => p.foe), TOK = /^(~?(H|U|B)?[LR]\*?|w\d+|W\d+)$/, read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), box = read('../web/assets/boxers.js'), more = read('../web/assets/boxers2.js'), gear = read('../web/src/gear.js');
  assert.equal(CHALLENGERS.length, 40); assert.equal(rivals.length, 35); assert.deepEqual(legends.map((p) => [p.id, p.foe]), [['le-campana', 'campana'], ['le-baleniere', 'baleniere'], ['le-monsone', 'aquilone'], ['le-ultimo', 'ritratto']]); assert.equal(new Set([...FOES, ...RIVALS, ...CHALLENGERS].map((f) => f.id)).size, 62);
  assert.deepEqual([...rivals, crown, ...legends].map((p) => p.foe).sort(), CHALLENGERS.map((f) => f.id).sort(), 'each of them waits at a stop of his own');
  for (const p of [...rivals, crown, ...legends]) {
    const f = foe(p.foe); assert.equal(f.zone, p.zone, p.id); assert.equal(f.lv, p.lv, p.id); assert.equal(own(f), p.lv); assert.ok(p.id === 'le-ultimo' ? f.from === 'Montevideo, Uruguay' : f.from.startsWith(p.city + ','), `${p.id}: ${f.from}`); // the last one comes back to where he once boxed assert.ok(p.need.length, p.id);
    assert.equal(card(p).foe, f, 'at his own level he is himself'); assert.equal(card(p).of, 1); assert.ok(purseOf(p) > 0);
    for (const q of [...f.seqs.map((x) => x[1]), f.sig.script]) for (const t of q.split(' ')) assert.match(t, TOK, `${f.id}: ${q}`);
    assert.ok(f.lines.pre && f.lines.win && f.lines.lose && f.ada && f.bio && f.sig.tip && f.sig.name, f.id); assert.ok(f.bio.length < 260 && f.ada.length < 170, f.id);
    // and everything that is seen of him: a body (fetched with the second wave), a look, trunks of his own, a stance, a poster and a face
    assert.ok(more.includes(`\n  ${f.id}: {`), `${f.id} has a body`); assert.ok(!box.includes(`\n  ${f.id}: {`), `${f.id} does not weigh on the first load`);
    const L = LOOKS[f.id]; assert.ok(L && L.skin && L.hair && L.beard && L.gloves && L.boots && L.shorts, `${f.id} has a look`); assert.ok(STYLE[f.id] && STYLE[f.id].pose, `${f.id} has a stance`); assert.ok(BODIES[f.id], `${f.id} has been measured`);
    assert.ok(gear.includes(`    ${L.shorts.art}() {`), `${f.id}: the motif ${L.shorts.art} is drawn`); for (const x of ['', '_f']) assert.ok(fs.existsSync(new URL(`../web/assets/cards/${f.id}${x}.webp`, import.meta.url)), `${f.id}${x}`);
  }
  // Nobody dresses like somebody else: a motif for each, but for the one who wears nothing at all on purpose.
  const arts = CHALLENGERS.map((f) => LOOKS[f.id].shorts.art); assert.equal(new Set(arts).size, 40); assert.equal(LOOKS.silenzio.shorts.art, 'plain'); assert.equal(new Set(CHALLENGERS.map((f) => JSON.stringify(STYLE[f.id].P))).size, 40, 'and nobody stands like somebody else');
  assert.equal(new Set([...FOES, ...RIVALS, ...CHALLENGERS].map((f) => LOOKS[f.id].gloves.main + LOOKS[f.id].shorts.main)).size, 62);
  for (const p of STOPS) for (const n of p.need || []) assert.notEqual(stop(n)?.kind === 'rival' && p.zone !== 'mondo', true, `${p.id} must not wait for a challenger`);
  for (const z of ZONES) for (const n of z.need) assert.ok(!stop(n) || stop(n).kind !== 'rival', z.id);
  // In every zone they come after something has been won there, and none is easier than the first fight of the zone.
  for (const z of TOUR.slice(1)) for (const p of z.stops.filter((x) => x.kind === 'rival')) { assert.ok(p.need.every((n) => stop(n).zone === z.id), p.id); assert.ok(p.lv > z.stops.find((x) => x.kind === 'bout').lv, p.id); }
  // The champions: four of them after the world title, the fifth after the four; only he is a title, and it is not the world's.
  const champs = STOPS.filter((p) => p.zone === 'mondo' && p.id !== 'mo-title' && p.kind !== 'cup' && !p.act); assert.equal(champs.length, 5); assert.deepEqual(champs.map((p) => foe(p.foe).champ), ['leggeri', 'welter', 'medi', 'mediomassimi', 'massimi']);
  for (const p of champs) { assert.ok(p.lv > stop('mo-title').lv && p.lv <= TOP); assert.ok(foe(p.foe).boss); } assert.equal(crown.lv, TOP); assert.equal(crown.kind, 'title'); assert.deepEqual(crown.need, champs.slice(0, 4).map((p) => p.id));
  assert.deepEqual(titles({ beaten: FOES.map((f) => f.id), won: STOPS.map((p) => p.id) }).length, 7, 'the titles of the zones are still seven');
});
test('at the beginning only home is open, and the world opens one zone after the other', () => {
  const c = born(), seen = []; assert.deepEqual(ZONES.filter((z) => zoneOpen(c.s, z)).map((z) => z.id), ['italia']); assert.ok(stopOpen(c.s, stop('it-gym')) && stopOpen(c.s, stop('it-bout')) && !stopOpen(c.s, stop('it-title')) && !stopOpen(c.s, stop('it-cup')));
  let steps = 0; const levels = [];
  while (steps++ < 120) { const was = c.shut().map((z) => z.id), g = go(c); if (!g) break; levels.push(g.lv); const now = c.shut().map((z) => z.id); for (const z of was) if (!now.includes(z)) { seen.push(z); assert.ok(g.stop ? g.out.zones.some((x) => x.id === z) : true); } if (c.s.at !== g.zone) c.travel(g.zone); }
  assert.deepEqual(seen, ['europa', 'messico', 'usa', 'medio', 'asia', 'resto', 'mondo']); assert.equal(c.goal, null); assert.equal(titles(c.s).length, 7); assert.ok(c.s.won.includes('mo-title')); assert.equal(c.s.beaten.length, 9);
  assert.equal(c.s.won.filter((id) => !stop(id).act).length, 2 + 6 * 3 + 31 + 5 + 1, 'everything but the dares'); assert.equal(c.s.won.length, 2 + 6 * 3 + 31 + 5 + 1 + ACT.length); assert.deepEqual(actOf(c.s), [ACT.length, ACT.length]); assert.deepEqual(c.s.won.slice(-ACT.length), ACT.map((p) => p.id), 'and the act of the legend comes last, in its order'); assert.equal(levels[levels.length - 1], TOP); assert.equal(stage(c.s), TOP, 'nobody prepares for more than the hardest fight there is');
  for (const z of TOUR) { const [n, of] = extras(c.s, z); assert.ok(n === of && of >= 2, z.id); assert.equal(doneOf(c.s, z), 3, 'the challengers do not count among the four things of a zone'); } assert.deepEqual(extras(c.s, zone('mondo')), [5, 5]);
});
test('whatever is closed says what opens it, and that can really be won', () => {
  for (const beaten of [[], upTo('gru'), upTo('cemento'), ALL]) { const s = { beaten, won: [] }; for (const x of [...ZONES, ...STOPS]) { const open = x.stops ? zoneOpen(s, x) : stopOpen(s, x), m = missing(s, x); assert.equal(!m, open, x.id); if (m) assert.ok(!met(s, m) && (stop(m) || foe(m)), x.id); } }
});
test('the next thing to do is in the zone where he is, otherwise the easiest that is open; a dare is never proposed', () => {
  const s = repair({ beaten: upTo('gru') }), t = repair({ beaten: ALL }), home = ['it-roma', 'it-palermo', 'it-venezia', 'it-milano'], eu = ['eu-praga', 'eu-dublino', 'eu-siviglia', 'eu-katowice', 'eu-stoccolma'];
  assert.equal(ahead(s).stop.id, 'it-roma', 'the challenger of Rome is the easiest thing left at home'); s.won = ['it-roma']; assert.equal(ahead(s).foe.id, 'volpe'); s.at = 'europa'; assert.equal(ahead(s).stop.id, 'eu-bout');
  s.won = ['it-roma', 'eu-bout']; assert.equal(ahead(s).stop.id, 'eu-dublino'); s.won.push('eu-dublino'); assert.equal(ahead(s).stop.id, 'eu-cup'); s.cup = { id: 'eu-cup', step: 1, hp: 1 }; assert.equal(ahead(s).foe.id, 'mistral');
  s.cup = null; s.won = ['it-roma', 'eu-bout', 'eu-cup', 'eu-title']; assert.equal(ahead(s).stop.id, 'eu-dublino', 'a challenger is proposed like any other fight'); s.won.push(...eu); assert.equal(ahead(s).foe.id, 'volpe', 'back home');
  assert.equal(ahead(t).stop.id, 'it-roma'); t.won = [...home]; assert.equal(ahead(t).stop.id, 'it-cup'); t.won.push('it-cup'); assert.equal(ahead(t).stop.id, 'eu-bout'); assert.equal(doneOf(t, zone('italia')), 3); assert.ok(stopWon(t, stop('it-title')));
});
test('a tournament goes on with the health that is left, and can be taken up again later', () => {
  const m = memory({ v: 1, id: 'p_nino', beaten: upTo('gru'), won: ['eu-bout'] }), c = new Career(m), p = stop('eu-cup'), a = c.settleStop(card(p, 0), POINTS);
  assert.ok(a.more && a.first && a.purse > 0 && !a.sessions && !c.s.won.includes('eu-cup')); assert.deepEqual(c.s.cup, { id: 'eu-cup', step: 1, hp: 0.8 }); assert.deepEqual(new Career(m).s.cup, c.s.cup, 'the app may be closed in between');
  const b = c.settleStop(card(p, 1), POINTS); assert.ok(!b.more && b.win && b.sessions === 1); assert.equal(c.s.cup, null); assert.ok(c.s.won.includes('eu-cup')); assert.ok(Math.abs(a.purse + b.purse - purseOf(p)) <= 20); assert.ok(stopOpen(c.s, stop('eu-title')));
  const again = c.settleStop(card(p, 0), KO); assert.ok(again.purse < a.purse * 0.3 && !again.first); assert.equal(c.s.cup.step, 1); const lost = c.settleStop(card(p, 1), LOST); assert.equal(c.s.cup, null); assert.ok(!lost.win && lost.purse > 0 && c.s.won.includes('eu-cup'), 'the cup stays on the shelf');
  const d = born({ beaten: upTo('gru'), won: ['eu-bout'] }); d.settleStop(card(p, 0), POINTS); d.settleStop(card(p, 1), { ...LOST, forfeit: true }); assert.equal(d.s.cup, null); assert.equal(d.s.sessions, 0);
});
test('titles, dares and the world title bring what they promise, once', () => {
  const c = born({ beaten: upTo('gru'), won: ['eu-bout', 'eu-cup'] }), t = c.settleStop(card(stop('eu-title')), KO); assert.equal(t.title, 'Campione d’Europa'); assert.deepEqual(t.zones.map((z) => z.id), ['messico', 'usa']); assert.ok(t.bonus > 0);
  assert.equal(c.buy('t_costole'), false, 'a trophy has no price'); assert.equal(c.wear('t_costole'), false); const d = c.settleStop(card(stop('eu-dare')), KO); assert.equal(d.prize, item('t_costole')); assert.equal(d.sessions, 0); assert.ok(c.wear('t_costole')); assert.equal(c.settleStop(card(stop('eu-dare')), KO).prize, null);
  const all = STOPS.filter((p) => p.lv !== undefined && p.zone !== 'mondo').map((p) => p.id), w = born({ beaten: ALL, won: all }); assert.equal(w.goal.stop.id, 'mo-title'); const o = w.settleStop(card(stop('mo-title')), KO); assert.ok(o.world); assert.equal(o.title, 'Campione del mondo'); assert.equal(o.purse, 25000 + o.bonus); assert.ok(w.s.own.includes('g_mondo'));
  // After the world there are the champions of the weights: four fights like the others, and then the last title there is. The last tournament is proposed among them, where its level is.
  assert.ok(!stopOpen(w.s, stop('mo-massimi'))); assert.equal(missing(w.s, stop('mo-massimi')), 'mo-leggeri');
  for (const id of ['mo-leggeri', 'mo-welter', 'mo-medi', 'mo-mediomassimi']) { if (id === 'mo-welter') for (const step of [0, 1]) { assert.equal(w.goal.stop.id, 'mo-cup'); const r = w.settleStop(card(stop('mo-cup'), step), KO); assert.deepEqual([!!r.more, r.gems > 0, !!r.title], [!step, !!step, false]); } assert.equal(w.goal.stop.id, id); const r = w.settleStop(card(stop(id)), KO); assert.ok(r.win && r.first && r.sessions === 1 && r.purse > 0); assert.ok(!r.title && !r.world && !r.prize, id); }
  assert.equal(w.goal.stop.id, 'mo-massimi'); const last = w.settleStop(card(stop('mo-massimi')), POINTS); assert.equal(last.title, 'Campione dei campioni'); assert.ok(!last.world); assert.equal(last.prize, item('t_cinque')); assert.ok(w.s.own.includes('t_cinque')); assert.equal(w.goal.stop.id, 'le-difesa1', 'and then they come to him');
  assert.equal(w.settleStop(card(stop('mo-massimi')), KO).prize, null, 'once');
});
test('losing abroad still teaches something, a dare does not', () => {
  const c = born({ beaten: upTo('gru') }), o = c.settleStop(card(stop('eu-bout')), LOST); assert.equal(o.sessions, 1); assert.ok(o.purse > 0 && !o.win); assert.equal(c.s.rec.l, 1); assert.deepEqual(c.s.won, []);
  const d = born({ beaten: upTo('gru') }).settleStop(card(stop('it-dare')), LOST); assert.equal(d.sessions, 0);
});
test('a gym is better at what it is known for', () => {
  const one = (at, kind) => { const c = born({ sessions: 1, beaten: upTo('gru'), at }); return [c.train({ kind, score: 60 }), c]; }, sum = (r) => Object.values(r.gains).reduce((a, b) => a + b, 0), [h] = one('italia', 'mitts'), [e, c] = one('europa', 'mitts'), [x] = one('europa', 'bag');
  assert.equal(c.s.at, 'europa'); assert.ok(e.local && !h.local && !x.local); assert.ok(Math.abs(sum(e) / sum(h) - BOOST) < 0.02); assert.ok(Math.abs(sum(x) - sum(h)) < 0.02);
  const f = born({ sessions: 0, beaten: upTo('gru'), at: 'europa' }).train({ kind: 'mitts', score: 60 }); assert.ok(!f.local && !Object.keys(f.gains).length);
});
test('saves: older ones are as before, impossible ones are cleaned, trophies follow the stops', () => {
  const old = { v: 1, id: 'p_kenji', name: 'Kenji', south: true, stats: { power: 3, speed: 2, wind: 1, chin: 4 }, purse: 1234, own: ['g_base', 't_base', 'b_base', 'g_molo'], gear: { gloves: 'g_molo', shorts: 't_base', boots: 'b_base' }, beaten: upTo('cemento'), rec: { w: 7, l: 2, d: 0, ko: 5 }, sessions: 3, combos: { 'Uno-Due': 4 }, best: { bag: 70 }, gym: { bag: [[100, 7]] }, lesson: true, swipe: true, advice: 0, crowned: false, fights: 9, born: 5, n: 12, after: 0 }, s = repair(old);
  for (const k in old) if (k !== 'v' && k !== 'own' && k !== 'gear') assert.deepEqual(s[k], old[k], k); assert.equal(s.v, VERSION);
  for (const id of old.own) assert.ok(s.own.includes(id), id); for (const id of s.own) assert.ok(old.own.includes(id) || isFree(item(id)) || item(id).wins <= old.rec.w, `${id} was given away`); for (const k in s.gear) assert.equal(s.gear[k], old.gear[k] || BASE[k], k); // only free things and those earned by the fights won have come since, and nothing worn has moved assert.deepEqual(s.boxers, {}); assert.deepEqual([s.won, s.cup, s.at], [[], null, 'italia']);
  assert.deepEqual(sane(['eu-title', 'mo-title', 'me-bout'], ALL), [], 'nothing can be skipped'); assert.deepEqual(sane(['eu-title', 'eu-cup', 'eu-bout', 'nope', 'eu-gym'], ALL).sort(), ['eu-bout', 'eu-cup', 'eu-title']); assert.deepEqual(sane(['eu-bout'], []), []);
  const bad = repair({ v: 1, id: 'p_nino', at: 'asia', cup: { id: 'eu-cup', step: 1, hp: 1 }, won: 'all', own: ['g_mondo'], gear: { gloves: 'g_mondo' } }); assert.deepEqual([bad.at, bad.cup, bad.won], ['italia', null, []]); assert.ok(!bad.own.includes('g_mondo')); assert.equal(bad.gear.gloves, 'g_base');
  const ok = repair({ v: 1, id: 'p_nino', beaten: upTo('gru'), won: ['it-dare'], gear: { boots: 'b_novanta' }, at: 'europa', cup: { id: 'it-dare', step: 1 } }); assert.ok(ok.own.includes('b_novanta')); assert.equal(ok.gear.boots, 'b_novanta'); assert.equal(ok.at, 'europa'); assert.equal(ok.cup, null); assert.deepEqual(repair(ok), ok);
  for (const cup of [7, {}, { id: 'eu-cup', step: 9, hp: -3 }, { id: 'eu-cup', step: NaN }]) { const r = repair({ v: 1, id: 'p_nino', beaten: upTo('gru'), won: ['eu-bout'], cup }).cup; assert.ok(r === null || (r.step === 1 && r.hp >= 0.05 && r.hp <= 1)); }
  const far = { id: 'p', fights: 9, beaten: upTo('gru'), won: ['eu-bout'], born: 1 }, near = { id: 'p', fights: 50, beaten: upTo('gru'), won: [], born: 2 }; assert.equal(farther(near, far), far);
});
test('the training that the difficulty expects is the training a career gets', () => {
  const c = born(); let worst = 0, i = 0; const rows = [];
  for (let k = 0; k < 120; k++) {
    const g = c.goal; if (!g) break; const have = Object.values(c.s.stats).reduce((a, b) => a + b, 0), want = trained(g.stop ? levelOf(c.s, g.stop) : g.lv); rows.push(`${g.stop?.id || g.foe.id} ${have.toFixed(1)}/${want.toFixed(1)}`); if (g.stop) worst = Math.max(worst, Math.abs(have - want));
    if (c.s.at !== g.zone) c.travel(g.zone); go(c); while (c.s.sessions) c.train({ kind: DRILLS[i++ % 7], score: 62, level: Math.min(4, Math.floor(i / 9)), stars: i % 3 ? 1 : 0 });
  }
  assert.ok(worst < 5, rows.join(', '));
});
test('a boxer who comes back later is stronger, and one at his own level is himself', () => {
  assert.equal(leveled(foe('gru'), 2), foe('gru')); const a = leveled(foe('gru'), 6); assert.ok(a.hp > foe('gru').hp && a.power > foe('gru').power && a.tell < foe('gru').tell); assert.equal(a.id, 'gru'); assert.equal(foe('gru').hp, 310, 'the original is untouched');
  for (const p of STOPS) if (p.lv !== undefined) for (let i = 0; i < (p.field?.length || 1); i++) { const k = card(p, i); assert.ok(k.foe.hp > 0 && k.rounds > 0 && k.time >= 60 && k.arena && k.song, p.id); }
});

test('the pages that tell of the tour count as the game does: the challenges that nobody has to win, and what each gym is known for', () => {
  const doc = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), rivals = STOPS.filter((p) => p.kind === 'rival'), needed = rivals.filter((p) => ROAD.includes(p)); assert.equal(needed.length, 4); assert.ok(needed.every((p) => stop('mo-massimi').need.includes(p.id)));
  assert.ok(doc('README.md').includes(`in giro ci sono anche ${rivals.length - needed.length} sfide facoltative, e quattro campioni di categoria che servono per arrivare al campione dei campioni`)); assert.doesNotMatch(doc('docs/FASE-5.md'), /4 campioni di categoria nella zona del mondo\. Non\s+servono/);
  const row = (city) => doc('docs/FASE-4.md').split('\n').find((l) => l.startsWith('| **') && l.includes(city)), short = (k) => T.drills[k].name.toLowerCase().replace(' pesante', '').replace(' completo', ''); for (const g of STOPS.filter((p) => p.kind === 'gym' && p.boost.length)) assert.deepEqual(/\(([^)]+)\)/.exec(row(`, ${g.city.replace('’', "'")} (`))[1].split(', ').sort(), g.boost.map(short).sort(), g.city);
  const [first, more] = doc('README.md').split('I sette principali: ')[1].split('.')[0].split('; in più '); assert.deepEqual([...first.split(', '), ...more.split(', ')].sort(), DRILLS.map((k) => T.drills[k].name.toLowerCase()).sort());
});

// ---- the seven rules ------------------------------------------------------------------------------
const fight = (rule, o = {}) => { const m = new Match({ player: playerSpec({ power: 5, speed: 5, wind: 5, chin: 5 }), seed: 4, rule, ...o, foe: { ...foe('bullone'), hp: 5000, ...o.foe } }); m.start(); m.f.go.f = 0; return m; };
const run = (m, s, f) => { const out = []; for (let i = 0; i < s * 120 && m.phase !== 'over'; i++) { if (f) f(i); m.step(); out.push(...m.drain()); } return out; };
const near = (m) => { m.stand(1.25); m.ai.wait = 9; m.f.guardOn = false; m.f.act = null; m.p.st = m.p.stMax; };

test('blitz: only a knock-out before the bell wins', () => {
  const m = fight({ k: 'blitz' }, { rounds: 1, roundTime: 5 }); run(m, 8, () => near(m)); assert.equal(m.phase, 'over'); assert.equal(m.result.winner, 'f'); assert.equal(m.result.how, 'TEMPO');
});
test('body: blows to the head do nothing, blows to the body count', () => {
  const m = fight({ k: 'body' }), hits = []; let ev = run(m, 4, (i) => { near(m); if (i % 80 === 0) m.punch('hook', 'L'); }); assert.ok(ev.some((e) => e.ev === 'void')); assert.ok(!ev.some((e) => e.ev === 'hit' && e.who === 'f')); assert.equal(m.f.hp, m.f.max);
  ev = run(m, 4, (i) => { near(m); if (i % 80 === 0) m.punch('body', 'R'); }); assert.ok(ev.some((e) => e.ev === 'hit' && e.who === 'f' && e.type === 'body')); assert.ok(m.f.hp < m.f.max); assert.ok(hits.length === 0);
});
test('bare: neither of them can raise a guard', () => {
  const m = fight({ k: 'bare' }); m.guard(true); assert.ok(!m.p.guardOn); let up = 0; const ev = run(m, 25, () => { m.guard(true); up += m.f.guardOn; }); assert.equal(up, 0); assert.ok(!ev.some((e) => e.ev === 'block' || e.ev === 'parry')); assert.ok(ev.some((e) => e.ev === 'hit' && e.who === 'p'));
});
test('clean: one blow too many and it is over', () => {
  const m = fight({ k: 'clean', max: 3 }, { rounds: 5, foe: { power: 0.1 } }); const ev = run(m, 200, () => { if (m.phase === 'break') m.corner('ice'); }); assert.equal(m.result?.how, 'COLPI'); assert.equal(m.result.winner, 'f'); assert.equal(ev.filter((e) => e.ev === 'hit' && e.who === 'p').length, 4, 'the fourth ends the fight'); assert.equal(m.taken, 4);
});
test('sudden: the first knockdown decides', () => {
  const m = fight({ k: 'sudden' }, { foe: { hp: 1 } }); run(m, 12, (i) => { if (m.phase === 'fight') near(m); if (i % 60 === 0) m.punch('straight', 'L'); }); assert.equal(m.phase, 'over'); assert.equal(m.result.winner, 'p'); assert.equal(m.f.downs, 1);
});
test('the health left from the fight before is where the next one starts', () => {
  const a = fight(null, { carry: 0.5 }), b = fight(null); assert.ok(Math.abs(a.p.hp - a.p.max * 0.5) < 1e-9); assert.ok(a.p.cap < a.p.max && a.p.cap >= a.p.hp); assert.equal(b.p.hp, b.p.max); assert.equal(a.f.hp, a.f.max);
});
test('nobody has the name of a boxer who was there for real, and no two are the same on a poster', () => {
  const all = [...FOES, ...RIVALS, ...CHALLENGERS], seen = new Map(); assert.equal(all.length, 62);
  for (const f of all) { const k = `${f.first[0]}. ${f.last}`; assert.ok(!['Amadeo Sosa', 'Emre Karaca'].includes(`${f.first} ${f.last}`), f.id); assert.ok(!seen.has(k), `${k}: ${f.id} and ${seen.get(k)}`); seen.set(k, f.id); }
});

test('nobody is told to go under a punch: no command does it, one steps aside, back or round', async () => {
  const { T } = await import('../web/src/text.js'), { FOES: home } = await import('../web/src/roster.js'), all = [], walk = (o, at) => { if (typeof o === 'string') all.push([at, o]); else if (o && typeof o === 'object') for (const k in o) walk(o[k], `${at}.${k}`); };
  for (const f of [...home, ...RIVALS, ...CHALLENGERS]) walk({ ada: f.ada, tip: f.sig.tip }, f.id); for (const p of STOPS) walk({ ada: p.ada, text: p.text }, p.id); walk({ tips: T.tips, mind: T.mind, lesson: T.lesson, how: T.how, camp: T.camp }, 'T'); assert.ok(all.length > 300, `${all.length}`);
  for (const [at, s] of all) assert.doesNotMatch(s, /\b(passa(gli)?|vai|entra|scendi|infilati|scivola|tuffati) sotto|\b(abbassati|piegati|chinati)\b/i, `${at}: ${s}`);
});
