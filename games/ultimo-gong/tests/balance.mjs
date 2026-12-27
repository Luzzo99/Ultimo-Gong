// Balance report: node tests/balance.mjs [matches per cell] [foe,foe…]     One process for each kind of player.
// TECH=first|career|bought: with the special moves and the finishing move that the career has by then, see tech() in ladder.mjs (1: career). USE=1: used every time.
import { fork } from 'node:child_process';
import { FOES } from '../web/src/roster.js';
import { playMatch, SKILL } from './bots.mjs';
import { arm } from './ladder.mjs';

const N = +(process.argv[2] || 60), only = process.argv[3] ? process.argv[3].split(',') : null, list = FOES.filter((f) => !only || only.includes(f.id)), skills = Object.keys(SKILL);
// Training levels a player normally has on arrival (two sessions after every fight).
export const expected = (i) => { const pts = i * 2.3; return { power: pts * 0.28, speed: pts * 0.24, wind: pts * 0.24, chin: pts * 0.24 }; };
const cell = (f, skill) => {
  const i = FOES.indexOf(f), T = process.env.TECH, tech = T ? arm({ beaten: FOES.slice(0, i).map((x) => x.id), won: [] }, T === '1' ? 'career' : T, +process.env.USE || 0) : null;
  let w = 0, secs = 0, rd = 0, pd = 0, fd = 0, land = 0;
  for (let k = 0; k < N; k++) { const r = playMatch({ stats: expected(i), foe: f, seed: k + 1, skill, tech }); w += r.winner === 'p'; secs += r.secs; rd += r.round; pd += r.p.downs; fd += r.f.downs; land += r.p.stat.landed; }
  return `${String(Math.round((w / N) * 100)).padStart(3)}% ${String(Math.round(secs / N)).padStart(3)}s r${(rd / N).toFixed(1)} kd${(pd / N).toFixed(1)}/${(fd / N).toFixed(1)} h${Math.round(land / N)}`.padEnd(30);
};
if (!process.argv[1] || !process.argv[1].endsWith('balance.mjs')) { /* somebody only wants `expected` */ } else if (process.send) { process.send(list.map((f) => cell(f, process.env.SKILL))); process.disconnect(); } else {
  const cols = await Promise.all(skills.map((skill) => new Promise((ok) => { fork(new URL(import.meta.url), process.argv.slice(2), { env: { ...process.env, SKILL: skill } }).on('message', ok); })));
  console.log('foe         ' + skills.map((s) => s.padEnd(30)).join('')); list.forEach((f, i) => console.log(f.id.padEnd(12) + cols.map((c) => c[i]).join('')));
}
