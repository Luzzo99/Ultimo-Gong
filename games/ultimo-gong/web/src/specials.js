// The techniques that are learned: special counters, thrown from a dodge or a parry that has worked, series, that come after a combination, and
// finishing moves, that need a beaten man in front. Numbers and conditions only: the rules are in sim.js, the poses in poses.js, the words in text.js.
// All of them answer to one order. Nothing here happens by itself, and everything can go wrong: a counter can miss, a finish can be
// refused, or lost if the other one wakes up.

/** Grit for a special counter or a series. The other half of the price is breath: st, in each of them. */
export const COST = 35;
/** Seconds in which a series can follow the last blow of a combination, and how many punches that has to have. */
export const RUN = { t: 1.2, long: 3 };
/** Seconds between a blow of a series and the start of the next. */
export const NEXT = 0.03;
/**
 * after: the moves it comes from (see LOADS in moves.js). hand: the one that the dodge has loaded, the front one (lead), the other (rear).
 * hit, rec, dmg, st: as in PUNCH; step, far: how much more ground and reach it has than that punch. fx: what it does besides the damage: daze
 * (how much more it goes to the head), stun (seconds more of it, if he is dazed), shove (how far it sends him), guard (what it takes from his gloves), open (seconds in which he
 * cannot cover up), breath (how much more it takes away). from: who has to be beaten, or which stop won, to learn it; nothing: known from the start.
 * blows: a series, several punches from one order, each with its own numbers; one that finds only air ends it, and so does a blow taken, a dodge or a parry.
 * ends: which last punch of the combination it goes best with.
 */
export const MOVES = {
  risacca: { after: ['side', 'slip'], type: 'hook', hand: 'loaded', hit: 0.27, rec: 0.36, dmg: 8.2, st: 10, step: 0.16, far: 0.05, fx: { daze: 1.8, stun: 0.55 }, from: '' },
  stoccata: { after: ['back', 'step'], type: 'straight', hand: 'rear', hit: 0.28, rec: 0.38, dmg: 7.4, st: 11, step: 0.42, far: 0.12, fx: { shove: 2.4 }, from: 'bullone' },
  mannaia: { after: ['parry'], type: 'straight', hand: 'rear', hit: 0.30, rec: 0.40, dmg: 6.8, st: 11, step: 0.16, far: 0.02, fx: { guard: 45, open: 1.1 }, from: 'gru' },
  cardine: { after: ['pivot'], type: 'body', hand: 'lead', hit: 0.25, rec: 0.34, dmg: 6.6, st: 10, step: 0.14, far: 0.04, fx: { breath: 2.2 }, from: 'cemento' },
  // Grandine: one on top of the other, too close to be told apart, and the wide one that closes.
  grandine: { after: ['combo'], ends: ['straight', 'hook'], step: 0.20, far: 0.06, from: 'metronomo', blows: [
    { type: 'straight', hand: 'lead', pose: 'gran1L', hit: 0.17, rec: 0.22, dmg: 1.8, st: 2.5, fx: {} }, { type: 'straight', hand: 'rear', pose: 'gran2R', hit: 0.17, rec: 0.24, dmg: 2.1, st: 2.5, fx: {} },
    { type: 'hook', hand: 'lead', pose: 'gran3L', hit: 0.18, rec: 0.26, dmg: 2.3, st: 3, fx: {} }, { type: 'hook', hand: 'rear', pose: 'gran4R', hit: 0.24, rec: 0.38, dmg: 4.2, st: 4, fx: { daze: 1.6, shove: 1.3 } }] },
  // Argano: the liver folds him, the other hand hauls him up.
  argano: { after: ['combo'], ends: ['upper', 'body'], step: 0.20, far: 0.06, from: 'tamburo', blows: [
    { type: 'body', hand: 'rear', pose: 'arga1R', hit: 0.22, rec: 0.28, dmg: 3.4, st: 5, fx: { breath: 1.8 } }, { type: 'upper', hand: 'lead', pose: 'arga2L', hit: 0.27, rec: 0.40, dmg: 5.6, st: 6, fx: { daze: 1.5, open: 0.7 } }] },
};
/** The numbers of blow i of a move: most of them are one blow. more: how many come after it. */
export const blow = (id, i = 0) => { const M = MOVES[id]; return M.blows ? { ...M, ...M.blows[i], more: M.blows.length - 1 - i } : M; };
/** When a finishing move can be asked for. hp: share of health he has left, at most; stun: seconds for which he will still be dazed, at least;
 *  gap: metres between the feet, at most; cost: grit. seal: until this moment it can still be refused, or fail; back: the share of the grit
 *  that comes back when he refuses it, and when it fails; stay: how much harder it is to get up after it, and how much more with a perfect touch at the end. */
export const FINISH = { hp: 0.35, stun: 0.35, gap: 2.0, cost: 50, seal: 0.5, back: [0.7, 0.5], stay: [0.25, 0.35] };
/** beats: when each blow lands, which punch it is, with which hand, in which pose. sweet: when to touch for a perfect last one; end: when he is free again. */
export const FINISHERS = {
  gong: { beats: [{ t: 0.78, type: 'body', hand: 'rear', pose: 'gong1R' }, { t: 1.16, type: 'upper', hand: 'lead', pose: 'gong2L' }, { t: 1.95, type: 'hook', hand: 'rear', pose: 'gong3R' }], end: 2.75, from: '' },
  mareggiata: { beats: [{ t: 0.72, type: 'body', hand: 'lead', pose: 'bodyL' }, { t: 0.94, type: 'body', hand: 'rear', pose: 'bodyR' }, { t: 1.18, type: 'hook', hand: 'lead', pose: 'hookL' }, { t: 1.42, type: 'hook', hand: 'rear', pose: 'hookR' }, { t: 2.08, type: 'upper', hand: 'lead', pose: 'mare5L' }], end: 2.85, from: 'eu-title' },
  sipario: { beats: [{ t: 0.80, type: 'straight', hand: 'lead', pose: 'sip1L' }, { t: 1.75, type: 'straight', hand: 'rear', pose: 'sip2R' }], end: 2.60, from: 'santoro' },
  // From the shop of the account: another ending for those who like it, worth the same as the others. The career does not know them (see LEARNED).
  carillon: { beats: [{ t: 0.72, type: 'straight', hand: 'lead', pose: 'straightL' }, { t: 0.95, type: 'straight', hand: 'rear', pose: 'straightR' }, { t: 1.19, type: 'hook', hand: 'lead', pose: 'hookL' }, { t: 2.04, type: 'upper', hand: 'rear', pose: 'cari4R' }], end: 2.80, from: 'shop' },
  saracinesca: { beats: [{ t: 0.76, type: 'hook', hand: 'rear', pose: 'hookR' }, { t: 1.08, type: 'hook', hand: 'lead', pose: 'gran3L' }, { t: 1.92, type: 'hook', hand: 'rear', pose: 'sara3R' }], end: 2.70, from: 'shop' },
};
/** Where each blow of them is seen from. 0: low, behind the shoulder of the one who hits; 1: past the other one, on the face of the one who
 *  hits; 2: from the side, low, going round them while the last blow is drawn back; 3: the same from higher, a long way round, like somebody who
 *  walks round a music box; 4: from above, and down together with the fist. */
export const SHOTS = { gong: [0, 1, 2], mareggiata: [0, 0, 1, 1, 2], sipario: [0, 2], carillon: [0, 0, 0, 3], saracinesca: [0, 0, 4] };
export const SWEET = 0.25; // how long before the last blow the ring closes
/** The finishing moves that a career can teach: all but those of the shop. */
export const LEARNED = Object.keys(FINISHERS).filter((k) => FINISHERS[k].from !== 'shop');
/** Whoever has it may use it: what has been won says it, nothing else is written in the save. s: { beaten, won }. */
const has = (s, id) => !id || s.beaten.includes(id) || s.won.includes(id);
export const movesOf = (s) => Object.keys(MOVES).filter((k) => has(s, MOVES[k].from));
export const finishersOf = (s) => LEARNED.filter((k) => has(s, FINISHERS[k].from));
/** What a boxer of this career brings into the ring. */
export const techniques = (s) => { const F = finishersOf(s); return { moves: movesOf(s), finish: F.includes(s.finish) ? s.finish : F[0] }; };
