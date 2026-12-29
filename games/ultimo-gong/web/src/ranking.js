// The ranking of the game's own world: the sixty-two boxers there are to meet, and whoever holds the phone. Nothing of it is saved:
// it is worked out from the career every time (who has been beaten, which stops have been won, the record), so an old save has a ranking
// as good as a new one. It is not a ranking of people: that one needs a server.
//
// How the points are made.
// - A boxer of the roster is worth the place where the career meets him (world.js, own), plus a little for his record and for his belts.
// - The player is worth his best wins: the strongest boxer he has beaten counts most, the next ones less and less. Belts, tournaments,
//   knock-outs and a clean record bring him closer to the strongest of them, never past him. So he is never in front of somebody stronger
//   than anyone he has beaten, and every win moves something.
// - Whoever has lost to the player stands behind him, and climbs back only as far as the player's back.
// - The belt of the world is worth more than everything else together: who has it is number one, and there is no other way to be.
import { ALL } from './roster.js';
import { BODIES } from './bodies.js';
import { classOf, CLASSES } from './profile.js';
import { count, KINDS, LEVELS } from './games.js';
import { beat, doneOf, own, seen, stopOpen, STOPS, stopWon, TOUR, zone } from './world.js';

const BASE = 300, STEP = 240; // points of the first boxer of the harbour, and of each level more
const NOBODY = -BASE / STEP; // what a win that is not there yet counts as: no points at all
const KEEP = 0.8; // each win counts this much of the one before it, from the strongest down
const LOSS = 30; // what a boxer of the roster loses with the fight
const WORTH = { zone: 60, weight: 80, world: 900 }; // what a belt is worth to a boxer of the roster
const at = (lv) => BASE + STEP * lv;

// ---- the belts -------------------------------------------------------------------------------
/** Every belt there is, in the order in which they are won. id: the stop where it is fought for. kind: zone, world or weight. */
export const BELTS = [
  ...TOUR.map((z) => { const p = z.stops.find((x) => x.kind === 'title'); return { id: p.id, kind: 'zone', zone: z.id, weight: '', name: p.name, champ: z.champ, foe: p.foe }; }),
  ...STOPS.filter((p) => p.zone === 'mondo' && p.kind !== 'cup' && !p.act).map((p) => { const w = ALL.find((f) => f.id === p.foe).champ, world = p.id === 'mo-title'; return { id: p.id, kind: world ? 'world' : 'weight', zone: 'mondo', weight: world ? '' : w, name: p.name, champ: world ? zone('mondo').champ : p.belt || '', foe: p.foe }; }),
];
/** The last belt there is, at the end of the act of the legend. It is seen once the career has come that far, and it is worth no points: it moves nobody in the ranking. */
const LAST = STOPS.filter((p) => p.act && p.belt).map((p) => ({ id: p.id, kind: 'legend', zone: p.zone, weight: '', name: p.name, champ: p.belt, foe: p.foe || p.field[0][0] }));
/** Who holds each of them now: the player, or the boxer who waits with it. seen: whether that boxer has a name yet. open: it can be fought for now. */
export const belts = (s) => [...BELTS, ...(has(s, 'mo-massimi') ? LAST : [])].map((b) => { const p = STOPS.find((x) => x.id === b.id), me = stopWon(s, p); return { ...b, me, holder: me ? 'me' : b.foe, seen: me || seen(s, b.foe), open: !me && stopOpen(s, p) }; });

// ---- the points ------------------------------------------------------------------------------
/** Everybody as he is before the player has touched anything. The record weighs little: it tells apart two who are met at the same point of the road. */
const WORLD = ALL.map((f) => { const [w, l, d = 0] = f.record.split('-').map(Number), lv = own(f); return { f, lv, w, l, d, weight: classOf(BODIES[f.id][1]), points: Math.round(at(lv) + Math.max(0, Math.min(40, w - 3 * l))) }; });
const LV = new Map(WORLD.map((x) => [x.f.id, x.lv]));
const has = (s, id) => s.won.includes(id), CUPS = STOPS.filter((p) => p.kind === 'cup');

/** What the player has done, as the ranking looks at it: the levels of whom he has beaten, the strongest first, and what he has won. */
function deeds(s) {
  const lv = ALL.filter((f) => beat(s, f.id)).map((f) => LV.get(f.id)).sort((a, b) => b - a), B = belts(s).filter((b) => b.me);
  return { lv, belts: B, world: has(s, 'mo-title'), cups: CUPS.filter((p) => has(s, p.id)).length };
}
/** The points of the player. Losing takes something away, winning always adds something. */
function mine(s, D = deeds(s)) {
  const { w, l, ko } = s.rec, best = D.lv[0]; if (best === undefined) return 0; // he is in the list from the first day, with nothing against his name
  let mean = NOBODY, k = 1 - KEEP; for (const v of D.lv) { mean += (v - NOBODY) * k; k *= KEEP; }
  const n = D.belts.filter((b) => b.kind === 'zone' || b.kind === 'weight').length, near = 1 - 0.95 ** n * 0.98 ** D.cups * (1 - (0.2 * ko) / (ko + 12)) * (1 - (0.25 * w) / (w + 2 * l + 4)); // how much of the way from his usual win to his best one
  const p = Math.min(at(best) - 1, at(mean + (best - mean) * near) + w - l); return Math.max(1, Math.round(p + (D.world ? WORTH.world : 0)));
}

// ---- the list --------------------------------------------------------------------------------
/** The whole ranking, first to last. Each row: { id, me, pos, points, seen } and, for whoever has been seen, his name, where he is from, his record,
 *  his weight, how he boxes and the belts he holds (ids of BELTS). Somebody not seen yet is a shadow: a place and points, and an id that is good
 *  only for his outline. then: the ranking before the last fight; with it each row says how many places it has gained (up). */
export function table(s, then = null) {
  const D = deeds(s), my = mine(s, D), held = new Map(); for (const b of BELTS) if (!D.belts.some((x) => x.id === b.id)) held.set(b.foe, [...(held.get(b.foe) || []), b]);
  const all = WORLD.map((x) => { const lost = beat(s, x.f.id), h = held.get(x.f.id) || []; return { x, lost, h, points: x.points + h.reduce((a, b) => a + WORTH[b.kind], 0) - (lost ? LOSS : 0) }; });
  const free = all.filter((r) => !r.lost).sort((a, b) => b.points - a.points || b.x.lv - a.x.lv), top = free.length ? free[0].points : 0;
  const me = D.world ? Math.max(my, top + 25) : my; // number one, whatever the others have
  // Those he has beaten: where they belong, but never in front of him. The strongest of them are right behind him, one after the other.
  let last = me; const under = all.filter((r) => r.lost).sort((a, b) => b.points - a.points || b.x.lv - a.x.lv); for (const r of under) { r.points = Math.max(0, Math.min(r.points, last - 4)); last = r.points; }
  const rows = [...free, { me: true, points: me }, ...under].map((r, i) => ({ r, i })).sort((a, b) => b.r.points - a.r.points || a.i - b.i).map(({ r }) => r);
  const was = then && new Map(then.map((r) => [r.me ? 'me' : r.id, r.pos]));
  return rows.map((r, i) => {
    const pos = i + 1, up = was ? (was.get(r.me ? 'me' : r.x.f.id) ?? pos) - pos : 0;
    if (r.me) return { id: s.id || 'p_nino', me: true, pos, points: r.points, seen: true, beaten: false, up, name: s.name, nick: '', cc: 'IT', nation: 'Italia', rec: [s.rec.w, s.rec.l, s.rec.d], ko: s.rec.ko, weight: weightOf(s), style: '', south: s.south, belts: D.belts.map((b) => b.id) };
    const { f, w, l, d, weight } = r.x, row = { id: f.id, me: false, pos, points: r.points, seen: r.lost || seen(s, f.id), beaten: r.lost, up };
    return { ...row, name: `${f.first} ${f.last}`, nick: f.nick, cc: f.cc, nation: f.nation, rec: [w, l + (r.lost ? 1 : 0), d], weight, style: f.style, south: !!f.south, belts: r.h.map((b) => b.id) };
  });
}
/** The weight of the player's own boxer: the one of the body he has chosen. */
export const weightOf = (s) => classOf((s.made?.m || BODIES[s.id] || BODIES.p_nino)[1]); // m: the body he has shaped

/** The rows around the player: n above and n below, or as many more on one side as are missing on the other. */
export function around(rows, n = 2) { const i = Math.max(0, rows.findIndex((r) => r.me)), size = Math.min(rows.length, 2 * n + 1), a = Math.max(0, Math.min(rows.length - size, i - n)); return rows.slice(a, a + size); }

/** One weight only, counted again from one. The player is in his own. Every row of a weight is somebody of that weight, shadows too. */
export function byWeight(rows, weight) { return rows.filter((r) => (r.me ? r.weight : CLASS.get(r.id)) === weight).map((r, i) => ({ ...r, all: r.pos, pos: i + 1 })); }
const CLASS = new Map(WORLD.map((x) => [x.f.id, x.weight]));
/** The weights, light to heavy, with how many are in each. */
export const weights = (rows) => CLASSES.map(([id]) => ({ id, n: byWeight(rows, id).length, mine: rows.some((r) => r.me && r.weight === id) }));

/** Where the player is, in two words: his place, out of how many, his points, and who is right in front of him with how many points more. */
export function place(s, rows = table(s)) { const i = rows.findIndex((r) => r.me), me = rows[i], a = rows[i - 1]; return { pos: me.pos, of: rows.length, points: me.points, next: a ? { id: a.id, seen: a.seen, nick: a.nick || '', gap: a.points - me.points } : null }; }
/** What a fight has changed for him: two rankings, before and after it. */
export function climb(was, now) { const a = was.find((r) => r.me), b = now.find((r) => r.me); return { from: a.pos, to: b.pos, up: a.pos - b.pos, points: b.points - a.points }; }

// ---- what he has done -----------------------------------------------------------------------------
/** The personal records: the ring, the world, the gym, the combinations. Only counted things: where there is nothing yet, there is a zero. */
export function records(s) {
  const { w, l, d, ko } = s.rec, fights = w + l + d, B = belts(s), won = ALL.filter((f) => beat(s, f.id)), top = won.sort((a, b) => LV.get(b.id) - LV.get(a.id))[0], C = Object.entries(s.combos).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const gym = KINDS.map((k) => { const g = s.gym[k] || []; let level = -1; g.forEach((x, i) => { if (x[0] > 0) level = i; }); return { kind: k, stars: g.reduce((n, x) => n + count(x[1]), 0), level, points: level < 0 ? 0 : g[level][0], best: s.best[k] || 0 }; }); // the record of the hardest level he has tried; best: his finest work, out of a hundred
  return {
    fights, w, l, d, ko, koShare: w ? ko / w : 0, winShare: fights ? w / fights : 0,
    beaten: won.length, seen: ALL.filter((f) => seen(s, f.id)).length, of: ALL.length, best: top ? top.id : '',
    belts: B.filter((b) => b.me).length, beltsOf: B.length, cups: CUPS.filter((p) => has(s, p.id)).length, cupsOf: CUPS.length, dares: STOPS.filter((p) => p.kind === 'dare' && has(s, p.id)).length,
    tour: TOUR.reduce((n, z) => n + doneOf(s, z), 0), tourOf: TOUR.length * 4,
    gym, stars: gym.reduce((n, g) => n + g.stars, 0), starsOf: KINDS.length * LEVELS * 3,
    combos: C.length, combosDone: C.reduce((n, [, x]) => n + x, 0), combo: C.length ? C[0][0] : '',
  };
}
