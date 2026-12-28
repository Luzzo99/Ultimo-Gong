// What the boosts and standing up again are worth: how many fights the players of bots.mjs win with them, on the same fights.
//   node tests/worth.mjs [fights each] [home | titles | stop ids] [skills] [worn]      worn: any perks, as JSON
import { body } from './ladder.mjs';
import { expected } from './balance.mjs';
import { playMatch } from './bots.mjs';
import { ECO } from '../web/src/economy.js';
import { FOES } from '../web/src/roster.js';
import { playerSpec } from '../web/src/sim.js';
import { card, stop } from '../web/src/world.js';

const N = +(process.argv[2] || 80), where = process.argv[3] || 'home', skills = (process.argv[4] || 'masher,novice,average').split(','), W = process.argv[5] ? JSON.parse(process.argv[5]) : null, TITLES = 'eu-title,us-title,as-title,mo-title,mo-medi,le-ultimo';
/** How somebody with good sense uses them. */
const hand = (set, rise) => (m) => {
  if (m.phase === 'lost') return void (rise ? m.standUp() : m.giveUp()); if (m.phase !== 'fight') return; const p = m.p, r = p.hp / p.max, want = { vita: r < 0.35, fiato: p.st < p.stMax * 0.25, grinta: p.grit >= 35 && p.grit <= 50, adrenalina: m.f.hp < m.f.max * 0.55 && r > 0.2 };
  for (const id of set) if (want[id]) m.boost(id);
};
const SETS = [[], ['vita', 'adrenalina'], ['vita', 'fiato'], ['vita', 'grinta']].map((x) => [x, false]).concat([[[], true], [['vita', 'fiato'], true]]);
const list = where === 'home' ? FOES.map((foe, i) => ({ foe, stats: expected(i) })) : (where === 'titles' ? TITLES : where).split(',').map((id) => {
  const p = stop(id), c = card(p, 0, p.lv), b = body(p.lv), more = { foe: c.foe, stats: b.stats, rule: c.rule, rounds: c.rounds, roundTime: c.time }; if (!W) return { ...more, perks: b.perks };
  const S = playerSpec(b.stats, W), d = W.dodge || 0; return { ...more, perks: W, tech: { moves: [], finish: '', aim: W.precision || 0, regen: S.regen * (1 + (W.recovery || 0)), window: 1 + d, slip: 1 + 0.67 * d, dodge: 1 - 0.67 * d, steady: 1 - (W.balance || 0) } }; // as engine() in stats.js
});
console.log(' '.repeat(24), skills.map((s) => s.padStart(8)).join(''));
for (const [set, rise] of SETS) console.log(((rise ? 'stands up ' : '') + set.join('+') || 'nothing').padEnd(24), skills.map((skill) => { let w = 0; for (const c of list) for (let i = 0; i < N; i++) w += playMatch({ ...c, seed: 9001 + i * 101, skill, boosts: set.length ? ECO.boosts.most : 0, rescue: rise, each: hand(set, rise) }).winner === 'p'; return ((100 * w) / (N * list.length)).toFixed(1).padStart(8); }).join(''));
