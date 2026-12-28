// The techniques that are learned: special counters, thrown from a dodge or a parry that has worked, series, that come after a combination, and
// finishing moves, that need a beaten man in front. Numbers and conditions only: the rules are in sim.js, the poses in poses.js, the words in text.js.
// All of them answer to one order. Nothing here happens by itself, and everything can go wrong: a counter can miss, a finish can be
// refused, or lost if the other one wakes up.

/** Grit for a special counter or a series, the least that one can cost (see costOf). The other half of the price is breath: st, in each of them. */
export const COST = 35;
/** Seconds in which a series can follow the last blow of a combination, and how many punches that has to have. */
export const RUN = { t: 1.2, long: 3 };
/** Seconds between a blow of a series and the start of the next. */
export const NEXT = 0.03;
/**
 * after: the moves it comes from (see LOADS in moves.js). hand: the one that the dodge has loaded, the front one (lead), the other (rear).
 * hit, rec, dmg, st: as in PUNCH; step, far: how much more ground and reach it has than that punch. fx: what it does besides the damage: daze
 * (how much more it goes to the head), stun (seconds more of it, if he is dazed), shove (how far it sends him), guard (what it takes from his gloves), open (seconds in which he
 * cannot cover up), breath (how much more it takes away). from: who has to be beaten, or which stop won, to learn it; nothing: known from the start. also: a second way to the same one, a cup.
 * blows: a series, several punches from one order, each with its own numbers; one that finds only air ends it, and so does a blow taken, a dodge or a parry.
 * ends: which last punch of the combination it goes best with.
 * cost: its own price in grit, where it is not COST. maestro: it hits harder than the others that answer to the same defence, costs more and leaves him open for longer; one precise
 * stop that nobody has to win teaches it, and whoever does not want to wait buys it (wares.js). over: it comes down from above, see anim.js.
 * The first six stay first and in this order: with nothing chosen, whoever knows two moves with the same way in uses the older one, see arrange().
 */
export const MOVES = {
  risacca: { after: ['side', 'slip'], type: 'hook', hand: 'loaded', hit: 0.27, rec: 0.36, dmg: 8.2, st: 10, step: 0.16, far: 0.05, fx: { daze: 1.8, stun: 0.55 }, from: '' },
  stoccata: { after: ['back', 'step'], type: 'straight', hand: 'rear', hit: 0.28, rec: 0.38, dmg: 7.4, st: 11, step: 0.42, far: 0.12, fx: { shove: 2.4 }, from: 'bullone' },
  mannaia: { after: ['parry'], type: 'straight', hand: 'rear', hit: 0.30, rec: 0.40, dmg: 6.8, st: 11, step: 0.16, far: 0.02, over: true, fx: { guard: 45, open: 1.1 }, from: 'gru' },
  cardine: { after: ['pivot'], type: 'body', hand: 'lead', hit: 0.25, rec: 0.34, dmg: 6.6, st: 10, step: 0.14, far: 0.04, fx: { breath: 2.2 }, from: 'cemento', also: 'it-cup' },
  // Grandine: one on top of the other, too close to be told apart, and the wide one that closes.
  grandine: { after: ['combo'], ends: ['straight', 'hook'], step: 0.20, far: 0.06, from: 'metronomo', blows: [
    { type: 'straight', hand: 'lead', pose: 'gran1L', hit: 0.17, rec: 0.22, dmg: 1.8, st: 2.5, fx: {} }, { type: 'straight', hand: 'rear', pose: 'gran2R', hit: 0.17, rec: 0.24, dmg: 2.1, st: 2.5, fx: {} },
    { type: 'hook', hand: 'lead', pose: 'gran3L', hit: 0.18, rec: 0.26, dmg: 2.3, st: 3, fx: {} }, { type: 'hook', hand: 'rear', pose: 'gran4R', hit: 0.24, rec: 0.38, dmg: 4.2, st: 4, fx: { daze: 1.6, shove: 1.3 } }] },
  // Argano: the liver folds him, the other hand hauls him up.
  argano: { after: ['combo'], ends: ['upper', 'body'], step: 0.20, far: 0.06, from: 'tamburo', blows: [
    { type: 'body', hand: 'rear', pose: 'arga1R', hit: 0.22, rec: 0.28, dmg: 3.4, st: 5, fx: { breath: 1.8 } }, { type: 'upper', hand: 'lead', pose: 'arga2L', hit: 0.27, rec: 0.40, dmg: 5.6, st: 6, fx: { daze: 1.5, open: 0.7 } }] },
  // The second lesson: another answer to each defence, neither better nor worse than the first one.
  forbice: { after: ['side', 'slip'], type: 'straight', hand: 'loaded', hit: 0.21, rec: 0.32, dmg: 7.8, st: 9, step: 0.20, far: 0.08, fx: { open: 0.8, daze: 2.4, stun: 0.4 }, from: 'volpe' },
  rimbalzo: { after: ['back', 'step'], type: 'hook', hand: 'lead', hit: 0.30, rec: 0.40, dmg: 7.6, st: 11, step: 0.46, far: 0.06, fx: { daze: 1.5 }, from: 'eu-bout' },
  chiavistello: { after: ['parry'], type: 'upper', hand: 'rear', hit: 0.28, rec: 0.40, dmg: 7.2, st: 11, step: 0.16, far: 0.02, fx: { daze: 1.5, stun: 0.4 }, from: 'specchio', also: 'eu-cup' },
  banderuola: { after: ['pivot'], type: 'hook', hand: 'lead', hit: 0.26, rec: 0.36, dmg: 7.2, st: 10, step: 0.14, far: 0.04, fx: { daze: 1.4, shove: 1.8 }, from: 'fulmine', also: 'me-cup' },
  // Chiodi: three straights, each one driven in deeper than the one before.
  chiodi: { after: ['combo'], ends: ['straight', 'hook'], step: 0.24, far: 0.08, from: 'me-title', blows: [
    { type: 'straight', hand: 'rear', pose: 'chio1R', hit: 0.20, rec: 0.24, dmg: 2.7, st: 3, fx: { guard: 14 } }, { type: 'straight', hand: 'lead', pose: 'chio2L', hit: 0.17, rec: 0.22, dmg: 2.2, st: 3, fx: { guard: 14 } },
    { type: 'straight', hand: 'rear', pose: 'chio3R', hit: 0.24, rec: 0.38, dmg: 4.4, st: 5, fx: { open: 0.8, shove: 1.6 } }] },
  // Zavorra: two weights hung on his ribs, and when the elbows come down the hook goes over them.
  zavorra: { after: ['combo'], ends: ['upper', 'body'], step: 0.20, far: 0.06, from: 'us-title', blows: [
    { type: 'body', hand: 'lead', pose: 'bodyL', hit: 0.20, rec: 0.24, dmg: 2.6, st: 3.5, fx: { breath: 1.8 } }, { type: 'body', hand: 'rear', pose: 'bodyR', hit: 0.21, rec: 0.26, dmg: 2.9, st: 3.5, fx: { breath: 1.8 } },
    { type: 'hook', hand: 'lead', pose: 'zavo3L', hit: 0.24, rec: 0.38, dmg: 3.6, st: 4, fx: { daze: 1.3 } }] },
  // The masters'.
  maroso: { after: ['side', 'slip'], type: 'hook', hand: 'loaded', cost: 40, maestro: true, hit: 0.28, rec: 0.40, dmg: 10.5, st: 12, step: 0.18, far: 0.06, fx: { daze: 2.0, stun: 0.65 }, from: 'us-lasvegas', also: 'us-cup' },
  baionetta: { after: ['back', 'step'], type: 'straight', hand: 'rear', cost: 40, maestro: true, hit: 0.29, rec: 0.42, dmg: 9.6, st: 13, step: 0.48, far: 0.14, fx: { shove: 2.6, open: 0.7 }, from: 'as-almaty', also: 'as-cup' },
  maglio: { after: ['parry'], type: 'straight', hand: 'rear', cost: 40, maestro: true, hit: 0.31, rec: 0.44, dmg: 9.0, st: 13, step: 0.18, far: 0.04, over: true, fx: { guard: 60, open: 1.3 }, from: 'md-mascate', also: 'md-cup' },
  portone: { after: ['pivot'], type: 'body', hand: 'lead', cost: 40, maestro: true, hit: 0.26, rec: 0.38, dmg: 8.7, st: 12, step: 0.16, far: 0.06, fx: { breath: 2.6 }, from: 'as-shanghai', also: 'mo-cup' },
  // Girandola: two turns to each side, and the last one with everything that the others have wound up.
  girandola: { after: ['combo'], ends: ['straight', 'hook'], cost: 40, maestro: true, step: 0.22, far: 0.06, from: 're-auckland', also: 're-cup', blows: [
    { type: 'hook', hand: 'lead', pose: 'hookL', hit: 0.19, rec: 0.24, dmg: 2.3, st: 3, fx: {} }, { type: 'hook', hand: 'rear', pose: 'hookR', hit: 0.20, rec: 0.26, dmg: 2.6, st: 3, fx: {} },
    { type: 'upper', hand: 'lead', pose: 'arga2L', hit: 0.20, rec: 0.26, dmg: 2.6, st: 3, fx: {} }, { type: 'hook', hand: 'rear', pose: 'gira4R', hit: 0.25, rec: 0.42, dmg: 4.7, st: 5, fx: { daze: 1.7, shove: 1.4 } }] },
};
/** The ways in: one for each defence, and two for the combinations, by the punch that ends them (high: a straight or a hook; low: an uppercut or one to the body). Of the moves that share one, the player chooses which answers. */
export const SLOTS = ['side', 'back', 'parry', 'pivot', 'high', 'low'];
export const slotOf = (id) => { const M = MOVES[id]; return M.blows ? (M.ends.includes('hook') ? 'high' : 'low') : SLOTS.find((k) => M.after.includes(k)); };
/** The moves in the order in which they are asked: the ones chosen first, the others behind them, for when the first does not fit the moment or costs too much. deck: { way in: id }. Nothing chosen: as they were. */
export const arrange = (moves, deck = {}) => { const first = SLOTS.map((k) => deck[k]).filter((id) => moves.includes(id)); return [...first, ...moves.filter((id) => !first.includes(id))]; };
/** What a move costs in grit. */
export const costOf = (id) => MOVES[id].cost || COST;
/** The techniques of whoever fights against another person, the same for both and never more than these: nothing that has been bought is in here. */
export const DUEL = ['risacca', 'stoccata', 'mannaia', 'cardine', 'grandine', 'argano'];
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
  altalena: { beats: [{ t: 0.74, type: 'hook', hand: 'lead', pose: 'hookL' }, { t: 1.00, type: 'hook', hand: 'rear', pose: 'hookR' }, { t: 1.90, type: 'upper', hand: 'lead', pose: 'alta3L' }], end: 2.70, from: 'md-title' },
  ancora: { beats: [{ t: 0.74, type: 'body', hand: 'lead', pose: 'bodyL' }, { t: 0.98, type: 'body', hand: 'rear', pose: 'bodyR' }, { t: 1.24, type: 'upper', hand: 'lead', pose: 'gong2L' }, { t: 2.04, type: 'hook', hand: 'rear', pose: 'anco4R' }], end: 2.80, from: 're-title' },
  // The masters' endings: worth what the others are worth. One optional stop teaches each of them, or the shop.
  faro: { maestro: true, beats: [{ t: 0.70, type: 'straight', hand: 'lead', pose: 'straightL' }, { t: 0.90, type: 'straight', hand: 'lead', pose: 'straightL' }, { t: 1.12, type: 'straight', hand: 'rear', pose: 'straightR' }, { t: 1.36, type: 'hook', hand: 'lead', pose: 'hookL' }, { t: 2.06, type: 'straight', hand: 'rear', pose: 'faro5R' }], end: 2.80, from: 're-nairobi' },
  uragano: { maestro: true, beats: [{ t: 0.72, type: 'hook', hand: 'lead', pose: 'hookL' }, { t: 0.96, type: 'hook', hand: 'rear', pose: 'hookR' }, { t: 1.22, type: 'upper', hand: 'lead', pose: 'arga2L' }, { t: 2.04, type: 'upper', hand: 'rear', pose: 'urag4R' }], end: 2.85, from: 're-dare' },
};
/** Where each blow of them is seen from. 0: low, behind the shoulder of the one who hits; 1: past the other one, on the face of the one who
 *  hits; 2: from the side, low, going round them while the last blow is drawn back; 3: the same from higher, a long way round, like somebody who
 *  walks round a music box; 4: from above, and down together with the fist. */
export const SHOTS = { gong: [0, 1, 2], mareggiata: [0, 0, 1, 1, 2], sipario: [0, 2], carillon: [0, 0, 0, 3], saracinesca: [0, 0, 4], altalena: [0, 1, 2], ancora: [0, 0, 1, 4], faro: [0, 0, 0, 1, 2], uragano: [0, 0, 1, 3] };
export const SWEET = 0.25; // how long before the last blow the ring closes
/** The finishing moves that a career can teach: all but those that only the shop has. */
export const LEARNED = Object.keys(FINISHERS).filter((k) => FINISHERS[k].from !== 'shop');
/** The ways to a technique in the career: one is enough. None: known from the start. */
export const waysTo = (x) => [x.from, x.also].filter(Boolean);
/** Whoever has it may use it: what has been won says it, nothing else is written in the save. s: { beaten, won, finish, deck }. taught: a Set of ids that somebody else answers for, bought on the online account; never written in the save. */
const has = (s, x) => !x.from || waysTo(x).some((id) => s.beaten.includes(id) || s.won.includes(id));
export const movesOf = (s, taught = null) => Object.keys(MOVES).filter((k) => has(s, MOVES[k]) || !!taught?.has(k));
export const finishersOf = (s, taught = null) => Object.keys(FINISHERS).filter((k) => has(s, FINISHERS[k]) || !!taught?.has(k));
/** What a boxer of this career brings into the ring. */
export const techniques = (s, taught = null) => { const F = finishersOf(s, taught); return { moves: arrange(movesOf(s, taught), s.deck), finish: F.includes(s.finish) ? s.finish : F[0] }; };
