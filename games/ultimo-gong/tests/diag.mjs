// What decides a fight? node tests/diag.mjs <foe> <skill> [hp] [power] [N]
import { foe, FOES } from '../web/src/roster.js';
import { playMatch } from './bots.mjs';
import { Match } from '../web/src/sim.js';
const [, , id, skill = 'average', hp, pw, N = 40] = process.argv;
const f = structuredClone(foe(id)), i = FOES.findIndex((x) => x.id === id);
if (hp) f.hp = +hp; if (pw) f.power = +pw;
const pts = i * 2.3, stats = { power: pts * 0.28, speed: pts * 0.24, wind: pts * 0.24, chin: pts * 0.24 };
const T = {}, how = {}; let fights = 0;
const emit = Match.prototype.emit;
Match.prototype.emit = function (type, d) {
  const k = type === 'hit' ? `${d.who}<-hit ${d.type}${d.special ? ' SPECIAL' : ''}${this.ai.sig && d.who === 'p' ? ' [firma]' : ''}` : type === 'over' || type === 'count' ? null : `${type} ${d.who || ''}${d.perfect ? ' perfect' : ''}`;
  if (k) { T[k] = T[k] || [0, 0]; T[k][0]++; T[k][1] += d.dmg || 0; }
  return emit.call(this, type, d);
};
for (let k = 0; k < +N; k++) { const r = playMatch({ stats, foe: f, seed: k + 1, skill }); how[`${r.winner} ${r.how} r${r.round}`] = (how[`${r.winner} ${r.how} r${r.round}`] || 0) + 1; fights++; }
console.log(how);
for (const k of Object.keys(T).sort()) console.log(k.padEnd(34), (T[k][0] / fights).toFixed(1).padStart(6), 'per fight', T[k][1] ? `avg ${(T[k][1] / T[k][0]).toFixed(1)}  tot ${(T[k][1] / fights).toFixed(0)}` : '');
