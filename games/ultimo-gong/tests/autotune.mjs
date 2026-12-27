// Finds health and power of an opponent so that a player of a given skill, trained as a career is when it gets there, wins as often and
// fights as long as wanted. Prints the numbers; tools/retune.py copies them into the data.
//   node tests/autotune.mjs <id …| new | champions | legends | all> [matches]  GOAL='novice 0.5 95' for a goal of one's own (who, wins, seconds or 0)
import { ALL, CHALLENGERS, FOES, foe } from '../web/src/roster.js';
import { STOPS, TOP } from '../web/src/world.js';
import { playMatch } from './bots.mjs';
import { body, play } from './ladder.mjs';
import { expected } from './balance.mjs';

// Who measures whom: [player, share of fights won, seconds a fight lasts (0: leave his health alone)].
// At home and for the thirteen of the zones these are the numbers the game had when it was last balanced by hand: they are here to be
// found again whenever something changes the way everybody fights.
export const GOALS = {
  gru: ['novice', 0.80, 0], tamburo: ['novice', 0.52, 0], cemento: ['novice', 0.45, 0], specchio: ['novice', 0.50, 0], fulmine: ['novice', 0.57, 0], santoro: ['average', 0.66, 0],
  mistral: ['novice', 0.87, 0], fegato: ['novice', 0.38, 0], catena: ['novice', 0.62, 0], miraggio: ['novice', 0.82, 0], vespa: ['novice', 0.60, 0], bolero: ['novice', 0.62, 0],
  notaio: ['average', 0.90, 0], vulcano: ['average', 0.90, 0], grattacielo: ['average', 0.90, 0], falco: ['average', 0.88, 0], origami: ['average', 0.90, 0], eclissi: ['average', 0.93, 0], nessuno: ['average', 0.72, 0],
  // The challengers: the ones at home among the nine of the circuits, the ones abroad a little harder than the first opponent of their
  // zone, harder still those who wait behind a title.
  sampietrino: ['novice', 0.92, 72], scirocco: ['novice', 0.75, 88], gondola: ['novice', 0.60, 100], nebbia: ['novice', 0.50, 98],
  trifoglio: ['novice', 0.62, 90], duende: ['novice', 0.58, 95], carbone: ['novice', 0.52, 105], boreale: ['novice', 0.45, 100],
  colibri: ['novice', 0.58, 92], abuelo: ['novice', 0.48, 104], replay: ['novice', 0.58, 94], rodeo: ['novice', 0.52, 96], jackpot: ['novice', 0.45, 104],
  bosforo: ['novice', 0.55, 100], incenso: ['novice', 0.48, 106], neon: ['novice', 0.56, 96], monsone: ['novice', 0.52, 100], steppa: ['novice', 0.48, 102], giada: ['novice', 0.44, 108],
  altopiano: ['novice', 0.50, 106], scogliera: ['novice', 0.42, 128], // the one who takes them all: his fights are the long ones
  // The champions of the weights come after the champion of the world, and are measured on somebody who can box.
  respiro: ['average', 0.62, 150], orologiaio: ['average', 0.60, 152], diamante: ['average', 0.57, 155], silenzio: ['average', 0.55, 158], baobab: ['average', 0.45, 170],
  // Ten more rivals, between the neighbours each has in his zone.
  marionetta: ['novice', 0.50, 96], talpa: ['novice', 0.52, 104], ancora: ['novice', 0.46, 112], murale: ['novice', 0.54, 97], spazzaneve: ['novice', 0.50, 100],
  gambetto: ['novice', 0.50, 102], nodo: ['novice', 0.45, 106], arciere: ['novice', 0.47, 104], sarto: ['novice', 0.48, 110], domino: ['novice', 0.42, 114],
  // The legends come last of all: their player has nothing left to train. The man of the photograph wins every other time.
  campana: ['average', 0.68, 150], baleniere: ['average', 0.64, 175], aquilone: ['average', 0.60, 160], ritratto: ['average', 0.50, 175],
};
/** The four legends: of the world, and of no weight. */
export const legend = (f) => f.zone === 'mondo' && !!f.boss && !f.champ && !!f.lv;
const FULL = { stats: { power: 10, speed: 10, wind: 10, chin: 10 }, perks: body(TOP).perks };
const ONE = ['bout', 'title', 'rival'];
/** One fight against him as the career has it: at home with the training of whoever has got that far, abroad at his stop, with all there is against a legend. Returns [won, seconds]. */
export function meet(f, skill, seed) {
  const i = FOES.indexOf(f); if (i >= 0) { const r = playMatch({ stats: expected(i), foe: f, seed, skill }); return [r.winner === 'p', r.secs]; }
  if (legend(f)) { const r = playMatch({ ...FULL, foe: f, seed, skill }); return [r.winner === 'p', r.secs]; }
  const p = STOPS.find((x) => x.foe === f.id && ONE.includes(x.kind)), r = play(p, skill, seed); return [r.won, r.secs];
}
export function rate(f, skill, n, seed0) { let w = 0, s = 0; for (let k = 0; k < n; k++) { const [won, secs] = meet(f, skill, seed0 + k * 101); w += won; s += secs; } return [w / n, s / n]; }
/** Moves his health and his power until the goal is met; changes f, which is the boxer of the roster itself. */
export function tune(f, [who, win, secs], n = 60, turns = 8, gain = 0.55) {
  for (let it = 0; it < turns; it++) {
    const [w, s] = rate(f, who, n, 1000 * it + 1), g = gain * 0.86 ** it;
    if (secs) f.hp *= Math.exp(Math.max(-0.35, Math.min(0.35, Math.log(secs / s) * g * 1.3))); // longer fights hurt the player too: both a little at a time
    f.power *= Math.exp(Math.max(-0.25, Math.min(0.25, (w - win) * g)));
  }
  f.hp = Math.round(f.hp); f.power = +f.power.toFixed(3); return f;
}
if (process.argv[1] && process.argv[1].endsWith('autotune.mjs')) {
  const args = process.argv.slice(2), n = +(args.find((x) => /^\d+$/.test(x)) || 60), own = process.env.GOAL && process.env.GOAL.split(' ').map((x, i) => (i ? +x || 0 : x));
  const ids = args.filter((x) => !/^\d+$/.test(x)).flatMap((x) => (x === 'new' ? CHALLENGERS.filter((f) => f.zone !== 'mondo').map((f) => f.id) : x === 'champions' ? CHALLENGERS.filter((f) => f.champ).map((f) => f.id) : x === 'legends' ? CHALLENGERS.filter(legend).map((f) => f.id) : x === 'all' ? ALL.map((f) => f.id) : [x]));
  for (const id of ids) {
    const f = foe(id), goal = own || GOALS[id]; if (!f || !goal) { console.log(id, 'no goal'); continue; }
    const was = [f.hp, f.power]; tune(f, goal, n, +(process.env.TURNS || 8), +(process.env.GAIN || 0.55)); // a second, finer pass: TURNS=6 GAIN=0.3
    const out = ['novice', 'average', 'expert'].map((sk) => { const [w, s] = rate(f, sk, n, 50001); return `${sk} ${Math.round(w * 100)}% ${Math.round(s)}s`; }).join('  ');
    console.log(`TUNED ${id} ${f.hp} ${f.power}   was ${was[0]} ${was[1]}   goal ${goal.join(' ')}   ${out}`);
  }
}
