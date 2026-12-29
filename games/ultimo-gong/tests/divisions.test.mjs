// The five divisions of the career: which fights are in each, where a career stands, the prizes that are due; and the cups that teach a move too.
import './three.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const { DIVISIONS, GOALS, cupsOf, daresOf, division, divisionOf, due, goals, isPrize } = await import('../web/src/divisions.js');
const { STOPS, stop } = await import('../web/src/world.js'), { FOES } = await import('../web/src/roster.js'), { ECO } = await import('../web/src/economy.js');
const { MOVES, FINISHERS, movesOf, waysTo } = await import('../web/src/specials.js');

const HOME = FOES.map((f) => f.id), zone = (...z) => STOPS.filter((p) => z.includes(p.zone) && p.kind !== 'gym').map((p) => p.id);
const at = (beaten = [], won = [], seasons = 0, paid = []) => ({ beaten, won, season: { won: seasons }, paid }), marks = (s, i) => goals(s, DIVISIONS[i]).map((g) => `${g.n}/${g.of}${g.ok ? '*' : ''}`).join(' ');

test('every fight of the career is in one division and one only, and nothing else is', () => {
  const all = DIVISIONS.flatMap((d) => d.fights); assert.equal(new Set(all).size, all.length, 'twice');
  assert.deepEqual([...all].sort(), [...HOME, ...STOPS.filter((p) => p.kind !== 'gym' && !['it-bout', 'it-title'].includes(p.id)).map((p) => p.id)].sort(), 'the two stops that are fights at home are counted once');
  for (const d of DIVISIONS) { assert.ok(d.fights.includes(d.boss), d.id); assert.ok(daresOf(d).length, `${d.id} has special fights`); assert.equal(divisionOf(d.boss), d); }
  assert.deepEqual(DIVISIONS.map((d) => cupsOf(d).length), [1, 1, 2, 3, 1], 'every division has a tournament of its own'); assert.equal(divisionOf('it-title').id, 'locale'); assert.equal(divisionOf('nobody'), null); assert.equal(divisionOf(''), null);
});
test('where a career stands', () => {
  const none = at(); assert.equal(division(none), 0); assert.equal(marks(none, 0), '0/6 0/1 0/1 0/1 0/11');
  const six = at(HOME.slice(0, 6)); assert.equal(division(six), 1); assert.equal(marks(six, 0), '6/6* 0/1 0/1 1/1* 6/11');
  const eight = at(HOME.slice(0, 8), zone('europa')); assert.equal(division(eight), 1); const west = at(HOME.slice(0, 8), zone('europa', 'messico', 'usa')); assert.equal(division(west), 3, 'though Santoro is still there');
  const all = at(HOME, STOPS.map((p) => p.id), 1); assert.equal(division(all), 4); for (const d of DIVISIONS) for (const g of goals(all, d)) assert.ok(g.ok, `${d.id} ${g.id}`);
});
test('it only goes up, whatever is won and in whatever order', () => {
  let s = at(), x = 7; const left = [...HOME.map((id) => ['beaten', id]), ...STOPS.filter((p) => p.kind !== 'gym').map((p) => ['won', p.id])]; let last = 0;
  while (left.length) { x = (x * 1103515245 + 12345) & 0x7fffffff; const [k, id] = left.splice(x % left.length, 1)[0]; s = { ...s, [k]: [...s[k], id] }; const now = division(s); assert.ok(now >= last, id); last = now; } assert.equal(last, 4);
});
test('a prize is due once, and each has its price', () => {
  const six = at(HOME.slice(0, 6)); assert.deepEqual(due(six), ['dilettanti:half', 'dilettanti:boss']); assert.deepEqual(due({ ...six, paid: ['dilettanti:half'] }), ['dilettanti:boss']); const all = due(at(HOME, STOPS.map((p) => p.id), 1)); assert.equal(all.length, 25);
  for (const k of all) assert.ok(isPrize(k), k); for (const k of ['dilettanti', 'dilettanti:boh', 'boh:cup', '', null, 7, 'dilettanti:cup:x']) assert.equal(isPrize(k), false, String(k));
  assert.deepEqual(Object.keys(ECO.divisions), DIVISIONS.map((d) => d.id)); for (const d of DIVISIONS) assert.deepEqual(Object.keys(ECO.divisions[d.id]), GOALS); const sum = Object.values(ECO.divisions).flatMap((d) => Object.values(d)).reduce((a, [c, g]) => [a[0] + c, a[1] + g], [0, 0]); assert.deepEqual(sum, [28700, 125]);
});
test('a cup teaches a move too: eight cups, eight moves, and the way of before is still there', () => {
  const two = Object.entries(MOVES).filter(([, m]) => m.also); assert.deepEqual(two.map(([id, m]) => `${id} ${m.from} ${m.also}`).sort(), ['baionetta as-almaty as-cup', 'banderuola fulmine me-cup', 'cardine cemento it-cup', 'chiavistello specchio eu-cup', 'girandola re-auckland re-cup', 'maglio md-mascate md-cup', 'maroso us-lasvegas us-cup', 'portone as-shanghai mo-cup']);
  assert.deepEqual(two.map(([, m]) => m.also).sort(), STOPS.filter((p) => p.kind === 'cup').map((p) => p.id).sort()); for (const x of Object.values(FINISHERS)) assert.ok(!x.also);
  for (const [id, m] of two) { assert.ok(!movesOf(at()).includes(id)); assert.ok(movesOf(at([], [m.also])).includes(id), `${id} with the cup`); assert.ok(movesOf(stop(m.from) ? at([], [m.from]) : at([m.from])).includes(id), `${id} as before`); }
  assert.deepEqual(waysTo(MOVES.risacca), []); assert.deepEqual(waysTo(MOVES.cardine), ['cemento', 'it-cup']); assert.ok(movesOf(at()).includes('risacca'), 'known from the start');
});
