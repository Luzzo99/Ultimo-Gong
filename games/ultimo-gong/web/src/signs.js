// The signs of the special moves: one drawing for each way of the hand, one colour for what the blow does to the other one. Plain data: the ring (bout.js, fx.js), the sounds (app-ring.js), the pages and the shop
// (icons.js) read it here, so that what is bought is what is seen and heard.
import { blow, FINISHERS, MOVES } from './specials.js';

/** The family of a move: the way of the hand, or a series; of a finishing move, the way of its last blow, the one that counts. */
export const familyOf = (id) => (FINISHERS[id] ? FINISHERS[id].beats.at(-1).type : MOVES[id].blows ? 'blows' : MOVES[id].type);
/** What it does, as a colour: pale ones, none of them near the lights of his gloves (LIGHT in fx.js), told apart also by who does not see red from green. end: a finishing move or the signature punch, the gold of the round button. */
export const TINT = { daze: '#bba2fa', stun: '#bba2fa', shove: '#efe6d2', guard: '#bade94', open: '#ff8cb0', breath: '#74d6d8', end: '#ffbf5a' };
/** How large: a move of one blow, a blow of a series, the last of a series (twice as wide), the end of a finishing move. */
export const WIDE = { one: 1, some: 0.55, last: 1.1, end: 1.5 };

/** The sign of blow i of a move: { way: the drawing, fx: the colour, k: how large }. A blow that only hurts has the colour of what its series is for. */
export function signOf(id, i = 0) {
  if (FINISHERS[id]) return { way: familyOf(id), fx: 'end', k: WIDE.end };
  const n = MOVES[id].blows?.length || 1, does = (j) => Object.keys(blow(id, j).fx)[0];
  return { way: blow(id, i).type, fx: does(i) || does(n - 1), k: n === 1 ? WIDE.one : i < n - 1 ? WIDE.some : WIDE.last };
}
/** The signs of all its blows; of a finishing move only the one of the last. */
export const signsOf = (id) => (MOVES[id]?.blows || [0]).map((_, i) => signOf(id, i));
/** The sign of a blow that has landed, or null for one that is no special. e: the event `hit` of the rules; last: the last `punch` that the same boxer has announced, because of a series only the last blow says its name. Of a finishing move only the last blow has one. */
export function landed(e, last) {
  const id = e.move || (e.more ? last?.move : ''); if (e.special) return { way: e.type, fx: 'end', k: WIDE.end }; if (e.beat || !MOVES[id]) return null;
  const q = signOf(id, e.move ? (MOVES[id].blows?.length || 1) - 1 : last.i || 0); return e.graze || e.guarded ? { ...q, dull: true } : q; // it has only brushed him, or gone through his gloves
}
/** The colour of what a hand is throwing, for its trail: '' for a punch that is no special move, nothing while it throws none. x: what the boxer is doing (act in sim.js). */
export const tone = (x, side) => (!x || x.side !== side || (x.k !== 'punch' && x.k !== 'special') ? undefined : x.k === 'special' ? 'end' : x.move ? signOf(x.move, x.i).fx : '');
