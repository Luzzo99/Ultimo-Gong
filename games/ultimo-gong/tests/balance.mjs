// Balance report: node tests/balance.mjs [matches per cell]
import { FOES } from '../web/src/roster.js';
import { playMatch } from './bots.mjs';

const N = +(process.argv[2] || 60);
// Training levels a player normally has on arrival (two sessions after every fight).
export const expected = (i) => { const pts = i * 2.3; return { power: pts * 0.28, speed: pts * 0.24, wind: pts * 0.24, chin: pts * 0.24 }; };
console.log('foe         ' + ['masher', 'novice', 'average', 'expert'].map((s) => s.padEnd(30)).join(''));
FOES.forEach((f, i) => {
  let row = f.id.padEnd(12);
  for (const skill of ['masher', 'novice', 'average', 'expert']) {
    let w = 0, ko = 0, secs = 0, rd = 0, pd = 0, fd = 0, land = 0;
    for (let k = 0; k < N; k++) {
      const r = playMatch({ stats: expected(i), foe: f, seed: k + 1, skill });
      if (r.winner === 'p') w++;
      if (r.how !== 'PUNTI') ko++;
      secs += r.secs; rd += r.round; pd += r.p.downs; fd += r.f.downs; land += r.p.stat.landed;
    }
    row += `win ${String(Math.round((w / N) * 100)).padStart(3)}% r${(rd / N).toFixed(1)} kd${(pd / N).toFixed(1)}/${(fd / N).toFixed(1)} h${Math.round(land / N)}`.padEnd(30);
  }
  console.log(row);
});
