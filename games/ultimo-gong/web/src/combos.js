// The combinations that a player writes for himself, three or four punches each. They are the same thing as the six that everybody has
// (COMBOS in sim.js) and the one of each boxer (recipe in stats.js): this file only says which ones make sense, what they are worth and
// how many he may keep. Written the orthodox way round, like all the others.
import { COMBOS } from './sim.js';

export const PUNCHES = ['straight L', 'straight R', 'hook L', 'hook R', 'upper L', 'upper R', 'body L', 'body R'];
/** Names to choose from: nothing to type, and nothing to read on somebody else's phone that he should not. */
export const NAMES = ['Tramontana', 'Tarantella', 'Saetta', 'Domino', 'Valanga', 'Carosello', 'Tagliola', 'Mezzanotte', 'Scintilla', 'Ventaglio', 'Frustata', 'Bufera'];
export const LEAST = 3, MOST = 4;
/** How many wins at home open each place. */
export const PLACES = [0, 3, 6];
export const places = (s) => PLACES.filter((n) => s.beaten.length >= n).length;
const known = new Set(COMBOS.map((c) => c.seq.join()));

/** Why these punches cannot be a combination: short, same (one punch over and over), known (it exists already), twice (it is another one of his); '' when they can. */
export function fault(seq, others = []) {
  if (seq.length < LEAST) return 'short'; if (new Set(seq).size < 2) return 'same'; const k = seq.join(); return known.has(k) ? 'known' : others.some((q) => q && q.seq.join() === k) ? 'twice' : '';
}
/** What the last punch is worth: more when it is longer and when the punches are of different kinds, never more than the ones that are taught. */
export const worth = (seq) => Math.round((1 + 0.1 * seq.length + 0.05 * (new Set(seq.map((x) => x.split(' ')[0])).size - 1)) * 100) / 100;
/** What was saved, made sane: one entry for each place, { n: which name, seq }, or null. */
export function sane(raw, s) {
  const out = [null, null, null]; if (!Array.isArray(raw)) return out;
  for (let i = 0; i < places(s); i++) {
    const q = raw[i]; if (!q || !Array.isArray(q.seq)) continue; const seq = q.seq.slice(0, MOST).filter((x) => PUNCHES.includes(x)), n = Number.isInteger(q.n) && NAMES[q.n] ? q.n : i;
    if (!fault(seq, out)) out[i] = { n: out.some((o) => o && o.n === n) ? NAMES.findIndex((_, j) => !out.some((o) => o && o.n === j)) : n, seq };
  }
  return out;
}
/** As the rules of the fight want them. */
export const own = (s) => (s.mine || []).flatMap((q, i) => (q ? [{ id: `mia-${i}`, name: NAMES[q.n], seq: q.seq, bonus: worth(q.seq) }] : []));
