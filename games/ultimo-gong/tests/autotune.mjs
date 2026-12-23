// Finds hp and power of every opponent so that an average player meets the target
// win rate and fight length. Prints the numbers to copy into roster.js.
//   node tests/autotune.mjs <index | id of a rival abroad> [matches]
import { FOES, RIVALS } from '../web/src/roster.js';
import { STOPS } from '../web/src/world.js';
import { playMatch } from './bots.mjs';
import { body } from './ladder.mjs';
const abroad = RIVALS.find((f) => f.id === process.argv[2]), at = abroad && STOPS.find((p) => p.foe === abroad.id && (p.kind === 'bout' || p.kind === 'title')).lv;
const i = +process.argv[2], N = +(process.argv[3] || 60);
const WIN = [0.97, 0.90, 0.72, 0.82, 0.74, 0.55, 0.66, 0.64, 0.42], SECS = [60, 75, 115, 85, 90, 130, 95, 85, 145];
const expected = (k) => { const pts = k * 2.3; return { power: pts * 0.28, speed: pts * 0.24, wind: pts * 0.24, chin: pts * 0.24 }; };
// Abroad the first opponent of a zone is measured on somebody who has just learnt to box, the champions on an average player: like at home.
const goal = !abroad ? [WIN[i], SECS[i]] : abroad.world ? [0.50, 165] : abroad.boss ? [0.74, 112 + 3 * at] : [0.48, 84 + 2 * at], who = abroad && !abroad.boss ? 'novice' : 'average', me = abroad ? body(at) : { stats: expected(i) };
const run = (f, skill, seed0) => { let w = 0, s = 0; for (let k = 0; k < N; k++) { const r = playMatch({ ...me, foe: f, seed: seed0 + k, skill }); w += r.winner === 'p'; s += r.secs; } return [w / N, s / N]; };
let f = structuredClone(abroad || FOES[i]), lo = Math.log(f.power);
for (let it = 0; it < 8; it++) {
  const [w, s] = run(f, who, 1000 * it + 1), g = 0.55 * 0.86 ** it;
  // Longer fights hurt the player too, so move both a little at a time.
  f.hp *= Math.exp(Math.max(-0.35, Math.min(0.35, Math.log(goal[1] / s) * g * 1.3)));
  f.power *= Math.exp(Math.max(-0.25, Math.min(0.25, (w - goal[0]) * g)));
}
const out = {};
for (const sk of ['masher', 'novice', 'average', 'expert']) out[sk] = run(f, sk, 50001).map((x, k) => (k ? Math.round(x) + 's' : Math.round(x * 100) + '%')).join(' ');
console.log(f.id.padEnd(10), 'hp', Math.round(f.hp), 'power', f.power.toFixed(2), JSON.stringify(out));
