// What the card of a boxer says: where he is from, how he is built, how he boxes and how he thinks. Nothing here is written by
// hand: the body is the one that was measured (bodies.js), the ten stats come from the numbers the fight itself uses, and the lines
// about his head from the mind that brain.js obeys. If a boxer is changed, his card changes with him. (What the stats are for
// whoever plays him is in stats.js.)
import { ALL } from './roster.js';
import { BODIES } from './bodies.js';
import { own } from './world.js';
import { PUNCH } from './moves.js';

/** The divisions, by the most a boxer may weigh, in kilos. */
export const CLASSES = [['piuma', 57.2], ['leggeri', 61.2], ['welter', 66.7], ['medi', 72.6], ['supermedi', 76.2], ['mediomassimi', 79.4], ['cruiser', 90.7], ['massimi', Infinity]];
export const classOf = (kg) => CLASSES.find(([, most]) => kg <= most)[0];
/** The flag of a country from its two letters: the two signs that every phone draws as a flag. */
export const flag = (cc) => String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));

/** The ten stats of a boxer, each from 1 to 100. */
export const BARS = ['power', 'speed', 'accuracy', 'technique', 'defense', 'evasion', 'stamina', 'recovery', 'balance', 'chin'];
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
const moves = (f) => Object.values(f.feet.moves).reduce((a, b) => a + b, 0), reads = (f) => (f.mind?.reads || []).length;
/** What each stat is made of: a number that the fight really uses, and how much it counts. Logarithms where the fight multiplies. */
const PARTS = {
  power: [[(f) => Math.log(hurt(f)), 0.6], [(f) => Math.log(bomb(f)), 0.4]],
  speed: [[(f) => -Math.log(arrive(f)), 0.45], [(f) => -Math.log(mean(f.gap)), 0.2], [(f) => Math.log(f.feet.pace), 0.2], [(f) => Math.log(f.speed), 0.15]],
  accuracy: [[(f) => -f.feet.commit, 0.45], [(f) => f.guard.counter, 0.25], [reads, 0.2], [(f) => f.guard.adapt, 0.1]],
  technique: [[feints, 0.2], [(f) => f.guard.adapt, 0.2], [reads, 0.2], [(f) => f.guard.counter, 0.2], [(f) => f.seqs.length, 0.2]],
  defense: [[(f) => f.guard.hi + f.guard.lo, 0.45], [(f) => f.guard.react, 0.35], [(f) => -(f.nerve || 5), 0.2]],
  evasion: [[(f) => f.guard.slip, 0.5], [moves, 0.25], [(f) => f.feet.circ + f.feet.out, 0.25]],
  stamina: [[(f) => Math.log(f.stamina), 0.55], [(f) => -Math.log(mean(f.gap)), 0.25], [(f) => Math.log(f.hp), 0.2]],
  recovery: [[(f) => f.heart, 0.5], [(f) => -Math.log(mean(f.gap)), 0.25], [(f) => Math.log(f.stamina), 0.25]],
  balance: [[(f) => Math.log(f.feet.mass ?? 1), 0.45], [(f) => f.poise || 10, 0.35], [(f) => Math.log(f.feet.turn || 200), 0.2]],
  chin: [[(f) => Math.log(f.chin), 0.45], [(f) => Math.log(f.hp), 0.35], [(f) => f.heart, 0.2]],
};
/** Everybody gets better as the road goes on. What tells one boxer from another is how far he is from what is normal where he is
 *  met: the distance from a straight line through all of them, in units of how much they differ from each other. The line is drawn
 *  through the forty-eight who were there when the cards were first given out, so that nobody's card moves when somebody else arrives;
 *  what comes back measures anybody with it, whoever came later, a mate of the gym or a friend's boxer too. */
const LINE = ALL.slice(0, 48);
function apart(get) {
  const x = LINE.map(own), y = LINE.map(get), mx = mean(x), my = mean(y), b = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / x.reduce((a, v) => a + (v - mx) ** 2, 0);
  const r = y.map((v, i) => v - my - b * (x[i] - mx)), sd = Math.sqrt(mean(r.map((v) => v * v))) || 1;
  return (f) => Math.max(-2.2, Math.min(2.2, (get(f) - my - b * (own(f) - mx)) / sd));
}
const GAUGE = {};
for (const k of BARS) { const parts = PARTS[k].map(([get, w]) => [apart(get), w]), raw = (f) => parts.reduce((a, [z, w]) => a + z(f) * w, 0), sd = Math.sqrt(mean(LINE.map((f) => raw(f) ** 2))); GAUGE[k] = (f) => raw(f) / sd; }
const score = (f) => BARS.map((k) => GAUGE[k](f)), SCORE = new Map(ALL.map((f) => [f.id, score(f)]));
/** How much a boxer is worth, 50 to 95: the place where he is met along the road. */
export const worth = (f) => Math.round(50 + (45 * own(f)) / 11.5);
/** His ten stats: what he does better or worse than those around him, around his worth, which is their average. */
export function bars(f) {
  const z = SCORE.get(f.id) || score(f), o = worth(f), mid = mean(z);
  return Object.fromEntries(BARS.map((k, i) => [k, Math.round(Math.max(1, Math.min(100, o + 7.5 * (z[i] - mid))))]));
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
