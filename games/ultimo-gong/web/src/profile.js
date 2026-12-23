// What the card of a boxer says: where he is from, how he is built, how he boxes and how he thinks. Nothing here is written by
// hand: the body is the one that was measured (bodies.js), the four bars come from the numbers the fight itself uses, and the lines
// about his head from the mind that brain.js obeys. If a boxer is changed, his card changes with him.
import { ALL } from './roster.js';
import { BODIES } from './bodies.js';
import { own } from './world.js';
import { PUNCH } from './moves.js';
import { LOOKS } from './looks.js';

/** The divisions, by the most a boxer may weigh, in kilos. */
export const CLASSES = [['piuma', 57.2], ['leggeri', 61.2], ['welter', 66.7], ['medi', 72.6], ['supermedi', 76.2], ['mediomassimi', 79.4], ['cruiser', 90.7], ['massimi', Infinity]];
export const classOf = (kg) => CLASSES.find(([, most]) => kg <= most)[0];
/** The flag of a country from its two letters: the two signs that every phone draws as a flag. */
export const flag = (cc) => String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));

export const BARS = ['power', 'speed', 'stamina', 'skill'];
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
const CODE = { L: 'straight', R: 'straight', H: 'hook', U: 'upper', B: 'body' };
/** The punches of a script, as the fight will throw them: [what, with the rear hand, feint, heavy]. */
const blows = (f, script) => script.split(' ').filter((t) => /^~?[HUB]?[LR]\*?$/.test(t)).map((t) => { const x = t.replace(/[~*]/g, ''), side = x.at(-1); return { type: CODE[x[0]], rear: side !== (f.south ? 'R' : 'L'), feint: t[0] === '~', heavy: t.endsWith('*') }; });
/** Everything he throws in his ordinary attacks, each punch as often as its attack is chosen. */
const habit = (f) => f.seqs.flatMap(([w, s]) => blows(f, s).map((b) => ({ ...b, w })));
/** What a punch takes away. One to the body takes less health and a lot of breath: here it is worth a third more than its damage. */
const dmg = (b) => PUNCH[b.type][b.rear ? 'rear' : 'lead'].dmg * (b.type === 'body' ? 1.3 : 1);
/** What one of his ordinary punches takes away, on average; and the worst thing in his signature. */
export const hurt = (f) => { const l = habit(f).filter((b) => !b.feint); return (f.power * sum(l, (b) => b.w * dmg(b))) / sum(l, (b) => b.w); };
export const bomb = (f) => { const l = blows(f, f.sig.script), k = f.sig.dmg || 1; return l.length ? Math.max(...l.map((b) => f.power * dmg(b) * (b.heavy ? k : 0.5 + k * 0.5))) : hurt(f) * k; }; // who gives you back your own punches has no script
/** How long one of his punches takes to arrive from the moment it starts, in seconds. */
export const arrive = (f) => { const l = habit(f); return ((f.tell / 1000) * sum(l, (b) => b.w * PUNCH[b.type].tell * (b.rear ? 1.05 : 0.92))) / sum(l, (b) => b.w); };
export const feints = (f) => { const l = habit(f); return sum(l, (b) => (b.feint ? b.w : 0)) / sum(l, (b) => b.w); };
/** What each bar is made of: a number that the fight really uses, and how much it counts. Logarithms where the fight multiplies. */
const PARTS = {
  power: [[(f) => Math.log(hurt(f)), 0.6], [(f) => Math.log(bomb(f)), 0.4]],
  speed: [[(f) => -Math.log(arrive(f)), 0.45], [(f) => -Math.log(mean(f.gap)), 0.2], [(f) => Math.log(f.feet.pace), 0.2], [(f) => Math.log(f.speed), 0.15]],
  stamina: [[(f) => Math.log(f.hp), 0.45], [(f) => Math.log(f.chin), 0.2], [(f) => f.poise || 10, 0.1], [(f) => Math.log(f.stamina), 0.1], [(f) => f.heart, 0.15]],
  skill: [
    [(f) => f.guard.react, 0.25], [(f) => f.guard.hi + f.guard.lo, 0.1], [(f) => f.guard.slip, 0.15], [(f) => f.guard.counter, 0.15], [(f) => f.guard.adapt, 0.1],
    [(f) => (f.mind?.reads || []).length, 0.1], [feints, 0.05], [(f) => f.feet.circ + f.feet.out, 0.1],
  ],
};
/** Everybody gets better as the road goes on. What tells one boxer from another is how far he is from what is normal where he is
 *  met: the distance from a straight line through all of them, in units of how much they differ from each other. */
function apart(get) {
  const x = ALL.map(own), y = ALL.map(get), mx = mean(x), my = mean(y), b = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / x.reduce((a, v) => a + (v - mx) ** 2, 0);
  const r = y.map((v, i) => v - my - b * (x[i] - mx)), sd = Math.sqrt(mean(r.map((v) => v * v))) || 1;
  return r.map((v) => Math.max(-2.2, Math.min(2.2, v / sd)));
}
const SCORE = {};
for (const k of BARS) { const parts = PARTS[k].map(([get, w]) => [apart(get), w]), raw = ALL.map((_, i) => parts.reduce((a, [z, w]) => a + z[i] * w, 0)), sd = Math.sqrt(mean(raw.map((v) => v * v))); SCORE[k] = raw.map((v) => v / sd); }
/** How much a boxer is worth, 50 to 95: the place where he is met along the road. */
export const worth = (f) => Math.round(50 + (45 * own(f)) / 11.5);
/** The four bars, 30 to 99: his worth, more or less what he does better or worse than those around him. */
export function bars(f) {
  const i = ALL.findIndex((x) => x.id === f.id), o = worth(f);
  return Object.fromEntries(BARS.map((k) => [k, Math.round(Math.max(30, Math.min(99, o + 8 * SCORE[k][i])))]));
}

/** The lines about his head, as keys of T.profile.mind: [group, value]. */
export function thinks(f) {
  const M = f.mind || {}, out = [['start', M.start || 'none'], ['hurt', M.hurt || 'none']];
  if (M.lead) out.push(['lead', M.lead]); if (M.trail) out.push(['trail', M.trail]);
  for (const r of M.reads || []) out.push(['reads', r]);
  if (M.ropes) out.push(['ropes', 'yes']); if (M.kill) out.push(['kill', 'yes']);
  return out;
}

/** Everything the card shows. */
export function profile(f) {
  const [cm, kg, reach] = BODIES[f.id];
  return { id: f.id, cc: f.cc, nation: f.nation, flag: flag(f.cc), cm, kg, reach, weight: classOf(kg), south: !!f.south, style: f.style, worth: worth(f), bars: bars(f), mind: thinks(f) };
}

/** A boxer of the roster in the player's hands: his body, his clothes, his stance, and training worth his bars. What he knows
 *  becomes a guard that holds longer; the rest of his technique is in the hands of whoever plays him. */
export function asPlayer(f) {
  const b = bars(f), lv = (v) => Math.round(Math.max(0, Math.min(10, (v - 35) / 6.2)) * 10) / 10;
  return { id: f.id, name: `${f.nick.replace(/ /g, '\u00a0')} ${f.first} ${f.last}`, look: LOOKS[f.id], stats: { power: lv(b.power), speed: lv(b.speed), wind: lv(b.stamina), chin: lv(b.stamina) }, perks: { guard: Math.round(Math.max(0, (b.skill - 55) / 4)) }, south: !!f.south, style: f.id };
}
