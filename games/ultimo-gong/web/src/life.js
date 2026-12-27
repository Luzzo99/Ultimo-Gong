// The story of a career. Its chapters are never saved: they are read from what has been won, so an old save has them as well as a new one. His book is
// saved, because the few things written in it cannot be worked out afterwards: how fast, how many in a row, against whom. Pure rules, no words and
// no graphics: the words are in text.js (T.life), the page in pages.js.
import { ALL, FOES } from './roster.js';
import { belts, place, records } from './ranking.js';
import { actOf, stop, titles } from './world.js';

// ---- the chapters ------------------------------------------------------------------------------
const first = FOES.find((f) => f.boss).id; // the champion of the first circuit
/** From nobody to a legend. Each of these stays true once it is true, and he is in the last one that is. */
export const CHAPTERS = [
  ['ignoto', () => true], ['esordiente', (s) => s.rec.w > 0 || s.beaten.length > 0], ['promessa', (s) => s.beaten.includes(first)], ['campione', (s) => titles(s).length > 0], ['pluri', (s) => titles(s).length >= 4],
  ['pretendente', (s) => titles(s).length >= 7], ['mondo', (s) => s.won.includes('mo-title')], ['campioni', (s) => s.won.includes('mo-massimi')], ['leggenda', (s) => s.won.includes('le-ultimo')],
].map(([id, ok]) => ({ id, ok }));
/** The chapter where he is: its place in the list. */
export const chapter = (s) => CHAPTERS.reduce((at, c, i) => (c.ok(s) ? i : at), 0);

// ---- his book ------------------------------------------------------------------------------------
export const TEN = 10, HOME = 'casa', SEASON = 'stagione'; // where a fight was, when it was not at a stop of the map
const HOW = ['KO', 'TKO', 'PUNTI', 'TEMPO', 'COLPI', 'ABBANDONO'], out = (how) => how === 'KO' || how === 'TKO';
/** An empty book. from: how many fights he had behind him when it was opened, 0 for whoever has had it since the first day. koed: how many times he was counted out or stopped; run, best: wins in a row, now and ever;
 *  fast: his quickest knock-out, [seconds, against whom]; rounds: how many he has fought; place: the best he has ever had in the ranking, 0 not known; ten: the last fights, the latest at the end: [who, 1 won 0 drawn -1 lost, how, round, seconds into it, where]. */
export const blank = (from = 0) => ({ from, koed: 0, run: 0, best: 0, fast: null, rounds: 0, place: 0, ten: [] });
/** Opens the book of a career that had none. Whoever has never lost nor drawn has won them all in a row; nothing else is known, and nothing is made up. */
export function opened({ w, l, d }) { const b = blank(w + l + d); if (!l && !d) b.run = b.best = w; return b; }
/** Accepts anything. rec: the record, already cleaned, which the book cannot contradict. */
export function mend(raw, rec) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return opened(rec); const n = (v, hi) => (typeof v === 'number' && v > 0 ? Math.min(hi, Math.round(v)) : 0), all = rec.w + rec.l + rec.d, known = (id) => ALL.some((f) => f.id === id);
  const line = (x) => (Array.isArray(x) && known(x[0]) && [1, 0, -1].includes(x[1]) && HOW.includes(x[2]) ? [x[0], x[1], x[2], Math.max(1, n(x[3], 12)), n(x[4], 600), x[5] === SEASON || stop(x[5]) ? x[5] : HOME] : null), best = n(raw.best, rec.w), f = raw.fast;
  return { from: n(raw.from, all), koed: n(raw.koed, rec.l), run: Math.min(best, n(raw.run, rec.w)), best, fast: Array.isArray(f) && known(f[1]) && n(f[0], 7200) ? [n(f[0], 7200), f[1]] : null, rounds: n(raw.rounds, 1e6), place: n(raw.place, ALL.length + 1), ten: Array.isArray(raw.ten) ? raw.ten.map(line).filter(Boolean).slice(-TEN) : [] };
}
/** Writes a fight down. r: how it ended, as sim.js says it (forfeit: he left it half way); foe: an id; at: a stop, HOME or SEASON; len: seconds of a round. */
export function write(b, r, foe, at = HOME, len = 60) {
  const won = r.winner === 'p', lost = r.winner === 'f', how = r.forfeit ? 'ABBANDONO' : r.how, round = r.round || 1, secs = Math.round(r.time || 0), all = Math.max(1, (round - 1) * len + secs);
  b.rounds += round; b.run = won ? b.run + 1 : 0; b.best = Math.max(b.best, b.run); if (lost && out(how)) b.koed++; if (won && out(how) && (!b.fast || all < b.fast[0])) b.fast = [all, foe];
  b.ten = [...b.ten, [foe, won ? 1 : lost ? -1 : 0, how, round, secs, at]].slice(-TEN);
}
/** The best place he has had. now: where he is. */
export const placed = (b, now) => (b.place ? Math.min(b.place, now) : now);

/** Everything there is to read in it. What was not being counted yet is null, and never a zero: the record of an old career says how many fights he lost, not how. */
export function read(s) {
  const b = s.book, R = records(s), P = place(s), late = b.from > 0, clean = !s.rec.l && !s.rec.d, some = (v, sure = false) => (v || !late || sure ? v : null);
  return {
    ...R, koed: some(b.koed, !s.rec.l), run: some(b.run, clean || b.ten.length > 0), streak: some(b.best, clean), fast: b.fast, rounds: some(b.rounds), late, from: b.from + 1, place: P.pos, placeOf: P.of, placeBest: placed(b, P.pos), ten: [...b.ten].reverse(),
    defences: actOf(s, 'defence')[0], titles: belts(s).filter((x) => x.me).map((x) => x.id), seasons: s.season.won, badges: s.season.badges, chapter: chapter(s),
  };
}
