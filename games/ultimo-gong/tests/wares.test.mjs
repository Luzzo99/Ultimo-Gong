// What is on the shelves of the online shop is really there: every ware points at something the game has, and the sums on it hold. Prices and buying: shop-server.test.mjs.
import './three.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { dressed, FREE, kitted, leaves, recipesOf, SHELVES, ware, WARES, WHERE, WORN } from '../web/src/wares.js';
import { fault, PUNCHES, worth } from '../web/src/combos.js';
import { FINISHERS, MOVES } from '../web/src/specials.js';
import { ALL } from '../web/src/roster.js';
import { LOOKS } from '../web/src/looks.js';
import { STATS, tierOf } from '../web/src/stats.js';
import { T } from '../web/src/text.js';
const { ARENAS } = await import('../web/src/arena.js'); // it needs three.js: after the hint above

const kinds = SHELVES.flatMap((s) => s.kinds), SHOTS = readFileSync(new URL('../tools/hall_shots.mjs', import.meta.url), 'utf8');

test('every ware once, of a kind that has a shelf, and every shelf has something', () => {
  assert.equal(new Set(WARES.map((w) => w.id)).size, WARES.length);
  for (const w of WARES) { assert.ok(kinds.includes(w.kind), `${w.id}: kind ${w.kind}`); assert.ok(WHERE[w.kind]?.length, `${w.id}: where it is good for is not written`); assert.equal(ware(w.id), w); }
  for (const k of kinds) assert.ok(WARES.some((w) => w.kind === k), `nothing of kind ${k}`);
  assert.equal(ware('nothing'), undefined); assert.equal(ware(7), undefined);
});

test('packs and outfits hold things that exist, and a piece belongs to the outfit that holds it', () => {
  for (const w of WARES.filter((x) => x.gives)) for (const id of w.gives) assert.ok(ware(id) && !ware(id).gives, `${w.id} gives ${id}`);
  for (const w of WARES.filter((x) => x.part)) assert.ok(ware(w.part)?.gives.includes(w.id), `${w.id} is part of ${w.part}`);
  assert.deepEqual(leaves('wo_tempesta'), ['wo_tempesta_g', 'wo_tempesta_t', 'wo_tempesta_b']); assert.deepEqual(leaves('wg_brina'), ['wg_brina']);
});

test('the boxers of the shop are the whole roster, and the rookies are everybody’s from the first day', () => {
  const sold = WARES.filter((w) => w.kind === 'fighter');
  assert.deepEqual(sold.map((w) => w.id).sort(), ALL.map((f) => f.id).sort());
  assert.deepEqual([...FREE].sort(), ALL.filter((f) => tierOf(f).id === 'rookie').map((f) => f.id).sort());
  for (const w of sold) assert.ok(LOOKS[w.id], `${w.id} has no body`);
});

test('moves, finishing moves and arenas are in the game, with a name, and every arena of the shop has its picture', () => {
  for (const w of WARES.filter((x) => x.kind === 'move')) assert.ok(MOVES[w.ref] && T.moves[w.ref]?.name, w.id);
  for (const w of WARES.filter((x) => x.kind === 'finisher')) {
    assert.ok(FINISHERS[w.ref] && T.finishers[w.ref]?.name && T.finishers[w.ref]?.what, w.id);
    assert.equal(FINISHERS[w.ref].from === 'shop', !w.school && !w.maestro, `${w.id}: what the career teaches on its way is not sold for gems, what it does not teach is not learned in it`);
  }
  for (const w of WARES.filter((x) => x.kind === 'arena')) {
    assert.ok(ARENAS[w.ref], `${w.id}: arena ${w.ref}`); assert.ok(ARENAS[w.song], `${w.id}: music of ${w.song}`);
    const b = readFileSync(new URL(`../web/assets/halls/${w.ref}.webp`, import.meta.url)), wide = b.toString('latin1', 12, 16) === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    assert.equal(b.toString('latin1', 8, 12), 'WEBP', w.id); assert.deepEqual(wide, [960, 600], `${w.id}: its photograph is not the one of tools/hall_shots.mjs`); assert.match(SHOTS, new RegExp(`\\b${w.ref}: \\{ at: \\[`), `${w.id}: tools/hall_shots.mjs does not know from where to look at it`);
  }
});

test('the combinations on sale can all be thrown, are worth what their punches are worth, and no two are the same', () => {
  const seen = [];
  for (const w of WARES.filter((x) => x.kind === 'recipes')) for (const c of w.recipes) {
    assert.ok(c.seq.every((p) => PUNCHES.includes(p)), `${c.name}: ${c.seq}`); assert.equal(fault(c.seq, seen), '', c.name); assert.equal(c.bonus, worth(c.seq)); assert.ok(c.bonus > 1 && c.bonus < 2); seen.push(c);
  }
  assert.equal(new Set(seen.map((c) => c.id)).size, seen.length);
  assert.equal(recipesOf(['wr_porto', 'wg_brina', 'nothing']).length, ware('wr_porto').recipes.length);
});

test('a kit raises what it says by a fifth, never above 100, and nothing else', () => {
  const stats = Object.fromEntries(STATS.map((s, i) => [s, 40 + i * 6])), top = Object.fromEntries(STATS.map((s) => [s, 99]));
  for (const k of WARES.filter((w) => w.kind === 'kit')) {
    const out = kitted(stats, k.id);
    for (const s of STATS) { assert.ok(out[s] <= 100 && out[s] >= stats[s], `${k.id} ${s}`); if (!k.stats.includes(s)) assert.equal(out[s], stats[s]); else assert.equal(out[s], Math.min(100, Math.round(stats[s] * 1.2))); }
    for (const s of k.stats) assert.equal(kitted(top, k.id)[s], 100);
  }
  const same = kitted(stats, 'wg_brina'); assert.deepEqual(same, stats); assert.notEqual(same, stats);
});

test('what is worn changes only what it is, the same things give the same look again, and dyed hair leaves the brows', () => {
  const look = LOOKS.volpe; assert.equal(dressed(look), look); assert.equal(dressed(look, { arena: 'wa_alba' }), look, 'an arena dresses nobody');
  const a = dressed(look, { gloves: 'wg_brina' }); assert.notEqual(a, look); assert.equal(a.gloves, ware('wg_brina').look); assert.equal(a.shorts, look.shorts); assert.equal(dressed(look, { gloves: 'wg_brina' }), a);
  assert.notEqual(dressed(look, { gloves: 'wg_brace' }).mark, a.mark);
  assert.equal(dressed(look, { gloves: 'wh_platino' }), look, 'a thing worn in the wrong place is nothing');
  const dyed = dressed(look, { hair: 'wh_platino' }); assert.equal(dyed.hair.col, '#d9d2bd'); assert.equal(dyed.browCol, look.browCol || look.hair.col);
  assert.equal(dressed(look, { style: 'ws_nome' }, 'un nome molto lungo').shorts.name, 'UN NOME MOLT');
  for (const k of WORN) for (const w of WARES.filter((x) => x.kind === k && x.look !== undefined)) assert.ok(dressed(look, { [k]: w.id }).mark, w.id);
});
