// How hard the stops of the world tour are for players of different skill, with the training a career has when it gets there.
//   node tests/ladder.mjs [matches] [stop ids | bout | cup | title | dare]      AT=7: for a career that is already at level 7
import { fileURLToPath } from 'node:url';
import { FOES } from '../web/src/roster.js';
import { card, STOPS, trained } from '../web/src/world.js';
import { playMatch } from './bots.mjs';

/** Training and gear of a career at this level. */
export function body(lv) { const p = trained(lv) / 4, g = 0.012 * lv; return { stats: { power: p * 1.12, speed: p * 0.96, wind: p * 0.96, chin: p * 0.96 }, perks: { power: g, hp: 1.6 * lv, guard: lv, speed: 0.004 * lv, stamina: lv } }; }
/** A whole stop: one fight, or all those of a tournament with the health that is left. Returns { won, step, secs, how }. */
export function play(p, skill, seed, lv = p.lv) {
  let carry = 1, secs = 0, step = 0;
  for (; ; step++) {
    const c = card(p, step, lv), r = playMatch({ ...body(lv), foe: c.foe, seed: seed + step * 17, skill, rule: c.rule, rounds: c.rounds, roundTime: c.time, carry }); secs += r.secs;
    if (r.winner !== 'p') return { won: false, step, secs, how: r.how, m: r.m }; if (step >= c.of - 1) return { won: true, step, secs, how: r.how, m: r.m };
    const left = r.p.hp / r.p.max; carry = left + (1 - left) * c.heal;
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const N = +(process.argv[2] || 60), at = +(process.env.AT || 0), want = process.argv.slice(3), list = STOPS.filter((p) => p.lv !== undefined && (!want.length || want.includes(p.id) || want.includes(p.kind)));
  for (const p of list) {
    const row = ['masher', 'novice', 'average', 'expert'].map((k) => { let w = 0, s = 0; for (let i = 0; i < N; i++) { const r = play(p, k, 9001 + i * 101, Math.max(at, p.lv)); w += r.won; s += r.secs; } return `${Math.round((w / N) * 100)}% ${Math.round(s / N)}s`.padEnd(11); });
    console.log(p.id.padEnd(9), String(Math.max(at, p.lv)).padEnd(5), row.join(' '));
  }
}
export { FOES };
