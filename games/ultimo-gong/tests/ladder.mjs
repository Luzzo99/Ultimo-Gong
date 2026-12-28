// How hard the stops of the world tour are for players of different skill, with the training a career has when it gets there.
//   node tests/ladder.mjs [matches] [stop ids | bout | cup | title | dare]      AT=7: for a career that is already at level 7
// TECH=first|career|bought: with the special moves and the finishing move that it has by then, see tech(); nothing: with none. USE=1: used every time that they are possible, not as often as each player would.
import { fileURLToPath } from 'node:url';
import { FOES } from '../web/src/roster.js';
import { DUEL, FINISHERS, MOVES, movesOf, slotOf, SLOTS, techniques } from '../web/src/specials.js';
import { card, stop, STOPS, trained, ZONES } from '../web/src/world.js';
import { playMatch } from './bots.mjs';

export const REQUIRED = STOPS.filter((p) => p.lv !== undefined && ['bout', 'cup', 'title'].includes(p.kind) && !['italia', 'mondo'].includes(p.zone) || p.id === 'mo-title'), MASTERS = [...Object.keys(MOVES), ...Object.keys(FINISHERS)].filter((k) => (MOVES[k] || FINISHERS[k]).maestro);
/** The stops that have to be won to stand here, and this one: what the page of the world asks for, zone by zone. */
export const chain = (id) => { const p = stop(id); return p ? [...new Set([...ZONES.find((z) => z.id === p.zone).need, ...(p.need || [])].filter(stop).flatMap(chain).concat(id))] : []; };
/** All the stops that the career asks for, up to the last bell; before them, the nine at home (FOES). */
export const ROAD = chain('le-ultimo').map(stop);
/** What a career that has won only what it has to brings into this stop. how: 'first', the moves that there were at the beginning (DUEL) and no others; 'career', all those it has been taught, the newest chosen for each way in;
 *  'bought', the masters' too, all of them bought on the first day and all chosen: the most that money can do. */
export function tech(p, how, use) {
  if (!how) return null; const s = { beaten: FOES.map((f) => f.id), won: REQUIRED.filter((q) => q.lv < p.lv && q.id !== p.id).map((q) => q.id) }; return arm(s, how, use);
}
export function arm(s, how, use) {
  const set = how === 'bought' ? new Set(MASTERS) : null, M = movesOf(s, set), deck = Object.fromEntries(SLOTS.map((k) => [k, M.filter((id) => slotOf(id) === k).at(-1)])), { moves, finish } = techniques({ ...s, deck }, set);
  return { moves: how === 'first' ? DUEL.filter((id) => M.includes(id)) : moves, finish, ...(use ? { use } : {}) };
}

/** Training and gear of a career at this level. */
export function body(lv) { const p = trained(lv) / 4, g = 0.012 * lv; return { stats: { power: p * 1.12, speed: p * 0.96, wind: p * 0.96, chin: p * 0.96 }, perks: { power: g, hp: 1.6 * lv, guard: lv, speed: 0.004 * lv, stamina: lv } }; }
/** A whole stop: one fight, or all those of a tournament with the health that is left. perks: what is worn, as much as body() says; {}: nothing. Returns { won, step, secs, how }. */
export function play(p, skill, seed, lv = p.lv, tech = null, perks = body(lv).perks) {
  let carry = 1, secs = 0, step = 0;
  for (; ; step++) {
    const c = card(p, step, lv), r = playMatch({ stats: body(lv).stats, perks, foe: c.foe, seed: seed + step * 17, skill, rule: c.rule, rounds: c.rounds, roundTime: c.time, carry, tech }); secs += r.secs;
    if (r.winner !== 'p') return { won: false, step, secs, how: r.how, m: r.m }; if (step >= c.of - 1) return { won: true, step, secs, how: r.how, m: r.m };
    const left = r.p.hp / r.p.max; carry = left + (1 - left) * c.heal;
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const N = +(process.argv[2] || 60), at = +(process.env.AT || 0), how = process.env.TECH || '', use = +process.env.USE || 0, want = process.argv.slice(3), list = STOPS.filter((p) => p.lv !== undefined && (!want.length || want.includes(p.id) || want.includes(p.kind)));
  for (const p of list) {
    const row = ['masher', 'novice', 'average', 'expert'].map((k) => { let w = 0, s = 0; for (let i = 0; i < N; i++) { const r = play(p, k, 9001 + i * 101, Math.max(at, p.lv), tech(p, how, use)); w += r.won; s += r.secs; } return `${Math.round((w / N) * 100)}% ${Math.round(s / N)}s`.padEnd(11); });
    console.log(p.id.padEnd(9), String(Math.max(at, p.lv)).padEnd(5), row.join(' '));
  }
}
export { FOES };
