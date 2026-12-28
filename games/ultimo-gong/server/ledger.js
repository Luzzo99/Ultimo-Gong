// What an account has, and how it got there. Every movement of Coins, gems and euros leaves a line in the ledger with what was left after it: no line, no movement. The account keeps only the
// last lines, the store all of them, so the ledger is never asked whether something has already been done: for that there are the keys, the things owned, the orders and the payments (txs).
// Here too: what an account of any age looks like, what a training pays, the goals of the day and of the week. Pure, like training.js, and no address of the server reaches grant().
import { count } from '../web/src/games.js';
import { worked } from '../web/src/stats.js';
import { FREE, ware } from '../web/src/wares.js';

export const DAY = 86400000, KEY = /^[A-Za-z0-9_-]{8,40}$/, CUR = ['coins', 'gems'];
const BAG = { coins: 'monete', gems: 'gems' }, CARRY = /^[a-f0-9]{8}-[A-Za-z0-9_-]{8,31}$/, CARRIED = 500; // what the career calls Coins are its Monete, and here they have a balance of their own; the key of a transfer: which career, and which one; how many of them an account may have
const KEPT = 60, SHOWN = 8, KEYS = 60, EVENTS = 20; // lines and keys that stay in the account, gem lines that are shown on the page of the trainings whatever happens, events whose prize is remembered
export const no = (error, more) => ({ error, ...more });
export const keyed = (key) => typeof key === 'string' && KEY.test(key);

// ---- the account -----------------------------------------------------------------------------------
/** The week of a day, both counted from the first of 1970, that was a Thursday: a week starts on Monday. */
export const weekOf = (d) => Math.floor((d + 3) / 7);
const box = () => ({ n: { train: 0, stars: 0, kinds: [] }, done: [] });
/**
 * An account of any age with everything that today's rules want. Only what is missing, always with the same values and without a line: it is done again at every reading until something is saved.
 * monete: those that were bought for the career and are still here: Coins are for the shop online and are only earned, these are for the career and are only bought, and nothing turns the ones into the others. carried: { key: [currency, how many, when] }, every transfer to a career, never shortened: it is what makes «once» true.
 * own: { id: { at, by: 'start', 'coins', 'gems' or an order, cost, key, of: the pack it came in } }, of single things, never of packs. txs: every payment ever heard of, never shortened. keys: the last purchases of what gets used up. clips: the last videos asked for, { id, at, for: where, tx: said by Google, paid: { coins } or { session }, told }.
 */
export function upgrade(a) {
  a.v = 2; a.coins ??= 0; a.monete ??= 0; a.carried ??= {}; a.own ??= {}; for (const id of FREE) a.own[id] ??= { at: a.born, by: 'start' }; a.wear ??= {}; a.kit ??= {}; a.pupil ??= 'me'; a.goals ??= { day: { d: a.day.d, ...box() }, week: { w: weekOf(a.day.d), ...box() }, event: {} };
  a.orders ??= []; a.txs ??= {}; a.ref ??= ''; a.keys ??= a.ledger.filter((e) => e.what === 'session' || e.what === 'fast'); if (!a.clips) { a.clips = a.video ? [{ ...a.video, ...(a.video.paid && { paid: { coins: a.video.paid }, told: true }) }] : []; delete a.video; } if (a.ticket) a.ticket.who ??= 'me'; for (const r of a.done) { r.coins ??= 0; r.goals ??= []; } return a;
}
/** Once the new lines have gone to the store: the account does not grow with every training. */
export function trim(a) { const l = a.ledger, gems = new Set(l.filter((e) => 'gems' in e).slice(-SHOWN)); if (l.length > KEPT) a.ledger = l.filter((e, i) => i >= l.length - KEPT || gems.has(e)); if (a.keys.length > KEYS) a.keys = a.keys.slice(-KEYS); return a; }

// ---- movements ---------------------------------------------------------------------------------------
/** Which currency an order has brought, if it has: its pack, or the gems given in the place of something that was already his. Coins only for an order written before the packs were for the career: it keeps what it promised. */
export const unit = (x) => (x.gives.monete ? 'monete' : x.gives.coins ? 'coins' : x.gives.gems || x.swap ? 'gems' : '');
export const units = (x) => x.gives.monete || x.gives.coins || x.gives.gems || Object.values(x.swap || {}).reduce((n, g) => n + g, 0);
/** What was bought and what was earned are in the same balance. The earned ones go first, then the bought ones from the oldest order: so the bought ones left are never more than the balance. Returns how many have gone. */
function use(a, cur) {
  const l = a.orders.filter((x) => x.left > 0 && unit(x) === cur).sort((x, y) => x.paid - y.paid); let over = l.reduce((n, x) => n + x.left, 0) - Math.max(0, a[cur]), gone = 0;
  for (const x of l) { if (over <= 0) break; const k = Math.min(over, x.left); x.left -= k; over -= k; gone += k; } return gone;
}
/** The only way in and out. cur: 'coins', 'gems', 'monete', or 'eur' in cents, that has no balance. Nobody can spend what he has not got; only a refund takes it below zero, and what is earned always comes in, even then. */
export function entry(a, what, cur, n, key, more = {}) {
  if (!Number.isSafeInteger(n) || !n) throw new Error('ledger'); if (cur === 'eur') { const e = { n: ++a.n, at: a.clock, what, eur: n, key, ...more }; a.ledger.push(e); return e; }
  if (!(CUR.includes(cur) || cur === 'monete') || !Number.isSafeInteger(a[cur] + n) || (n < 0 && a[cur] + n < 0 && what !== 'refund')) throw new Error('ledger'); a[cur] += n;
  const e = { n: ++a.n, at: a.clock, what, [cur]: n, left: a[cur], key, ...more }, paid = use(a, cur); if (paid && what !== 'refund') e.paid = paid; a.ledger.push(e); return e;
}
/** What has been paid for and not used, of what a career calls 'coins', its Monete, or 'gems': this, and only this, can go there. While the Coins are below zero a refund has taken back Monete that were in the career already: as many of those that wait here stay, until they are earned back, and the others are free. For gems it is the same by itself: they have one balance. */
export const bought = (a, cur) => { const k = BAG[cur]; return Math.max(0, (cur === 'coins' ? Math.min(0, a.coins) : 0) + Math.min(a[k], a.orders.reduce((n, x) => n + (x.state === 'paid' && unit(x) === k ? x.left || 0 : 0), 0))); };
/** Monete or gems that leave this account for the career on the phone, one way, and once for each key: asked again it is the same answer, and nothing more goes. The bought ones go, from the oldest order; the gems that were earned here stay. */
export function carry(a, now, { key, cur, n }) {
  upgrade(a).clock = Math.max(a.clock, Math.floor(now)); if (typeof key !== 'string' || !CARRY.test(key) || !CUR.includes(cur)) return no('key'); const was = Object.hasOwn(a.carried, key) && a.carried[key]; if (was) return was[0] === cur ? { carried: { cur, n: was[1] }, again: true } : no('key');
  if (Object.keys(a.carried).length >= CARRIED) return no('many'); if (!Number.isSafeInteger(n) || n < 1 || n > bought(a, cur)) return no('much'); const k = BAG[cur]; let left = n;
  for (const x of a.orders.filter((o) => o.state === 'paid' && o.left > 0 && unit(o) === k).sort((x, y) => x.paid - y.paid)) { const m = Math.min(left, x.left); x.left -= m; left -= m; } a.carried[key] = [cur, n, a.clock]; entry(a, 'carry', k, -n, key); return { carried: { cur, n } };
}
/** The last transfers, for the phones: so many for each career, so that those of one never push out what the phone of another has not heard of yet. */
export const lately = (a, most = 40) => { const n = {}; return Object.entries(a.carried).reverse().filter(([k]) => (n[k.slice(0, 8)] = (n[k.slice(0, 8)] || 0) + 1) <= most).reverse().map(([k, [cur, x]]) => [k, cur, x]); };
/** Coins or gems given by whoever keeps the server: a trial, a gift, an apology. NOT to be put behind an address that a phone can call. key: the same one gives once, for ever. Returns the line of the ledger. */
export function grant(a, now, n, key, what = 'grant', cur = 'gems') {
  upgrade(a).clock = Math.max(a.clock, Math.floor(now)); if (!Number.isInteger(n) || n <= 0 || !keyed(key) || !CUR.includes(cur)) throw new Error('grant');
  const k = `grant:${key}`; if (!Object.hasOwn(a.txs, k)) a.txs[k] = { order: null, state: 'paid', line: entry(a, what, cur, n, key) }; return a.txs[k].line;
}
/** What a key has already paid for, or null: looked up before anything else, so that a purchase whose answer got lost is found even when its thing is not sold any more. */
export function used(a, key) {
  const e = a.keys.find((x) => x.key === key); if (e) return { what: e.what, with: 'gems', bought: e };
  const l = Object.entries(a.own).filter(([, o]) => o.key === key); if (l.length) { const [id, o] = l[0], what = o.of || id; return { what, with: o.by, bought: { at: o.at, what, with: o.by, [o.by]: -l.reduce((n, [, x]) => n + x.cost, 0), got: l.map(([i]) => i), key } }; }
  const x = a.orders.find((y) => y.key === key); return x ? { what: x.what, with: 'eur', order: x } : null;
}

// ---- things ---------------------------------------------------------------------------------------------
export const has = (a, id) => typeof id === 'string' && Object.hasOwn(a.own, id);
/** Bought with a currency that a refund has then taken below zero: it is seen but not used, until there are enough again. Only what came after the order that was refunded, and only if some of that order had been spent; or after one whose gems, given for a thing he had already, have gone back spent (short, leave() in shop.js). */
export function held(a, id) {
  const o = has(a, id) && a.own[id]; if (!o || !CUR.includes(o.by) || a[o.by] >= 0) return false; return a.orders.some((x) => ((x.state === 'refunded' && unit(x) === o.by && x.back < units(x)) || (x.short && o.by === 'gems')) && x.paid <= o.at);
}
export const usable = (a, id) => has(a, id) && !held(a, id);
/** The boxers of the roster that are his. What the list of wares does not know is passed over. */
export const fighters = (a) => Object.keys(a.own).filter((id) => ware(id)?.kind === 'fighter');
/** Who goes to the gym: the player's own, or a boxer that is his and can be used now. */
export const pupilOf = (a) => (a.pupil !== 'me' && usable(a, a.pupil) ? a.pupil : 'me');

// ---- what is earned ----------------------------------------------------------------------------------------
/** How much of it the next training of today pays: whole, a part, nothing. left: how many are still paid whole. */
export function pace(a, C) { const { full, part, stop } = C.market.earn, n = a.day.n.train || 0; return { left: Math.max(0, full - n), rate: n < full ? 1 : n < stop ? part : 0 }; }
/** The days and the weeks go by: what was counted in the old ones is gone, and what it has paid is paid. */
export function turn(a, d) { const G = a.goals; if (d > G.day.d) G.day = { d, ...box() }; if (weekOf(d) > G.week.w) G.week = { w: weekOf(d), ...box() }; }
const liveAt = (g, now) => g.every !== 'event' || (now >= g.from && now < g.to), eventOf = (g) => `${g.id}@${g.from}`;
const boxOf = (a, g) => (g.every === 'event' ? a.goals.event[eventOf(g)] || box() : a.goals[g.every]), reached = (b, g) => (g.count === 'kinds' ? b.n.kinds.length : b.n[g.count]);
/** What a training that the server has counted brings. r: the result; fresh: the goals reached for the first time ever (bits); key: of its ticket. Those are paid whole even late in the day: they come only once. */
export function reward(a, r, fresh, key, C) {
  const M = C.market, E = M.earn, now = a.clock, coins = Math.round(worked(r.score) * pace(a, C).rate * (E.base + E.star * count(r.stars) + E.level * r.level)) + E.fresh * count(fresh), goals = [];
  if (worked(r.score) > 0) a.day.n.train = (a.day.n.train || 0) + 1; if (coins > 0) entry(a, 'train', 'coins', coins, key, { item: r.kind }); if (r.score < M.least) return { coins, goals };
  const live = M.goals.filter((g) => liveAt(g, now)), add = (b) => { b.n.train++; b.n.stars += count(r.stars); if (!b.n.kinds.includes(r.kind)) b.n.kinds.push(r.kind); }; add(a.goals.day); add(a.goals.week); for (const g of live) if (g.every === 'event') add((a.goals.event[eventOf(g)] ??= box()));
  for (const g of live) { const b = boxOf(a, g); if (b.done.includes(g.id) || reached(b, g) < g.n) continue; b.done.push(g.id); goals.push({ id: g.id, coins: g.coins || 0, gems: g.gems || 0 }); for (const cur of CUR) if (g[cur] > 0) entry(a, 'goal', cur, g[cur], `${g.id}-${g.every === 'day' ? b.d : g.every === 'week' ? `w${b.w}` : g.from}`, { item: g.id }); }
  const old = Object.keys(a.goals.event); for (const k of old.slice(0, Math.max(0, old.length - EVENTS))) delete a.goals.event[k]; return { coins, goals };
}
/** The goals as the page shows them. left: ms until they start again, or until the event is over. */
export function goals(a, C) {
  const now = a.clock, { d } = a.goals.day, { w } = a.goals.week, end = { day: (d + 1) * DAY, week: ((w + 1) * 7 - 3) * DAY };
  return C.market.goals.filter((g) => liveAt(g, now)).map((g) => { const b = boxOf(a, g); return { id: g.id, every: g.every, ...(g.title && { title: g.title, ...(g.words && { words: g.words }) }), n: Math.min(g.n, reached(b, g)), of: g.n, done: b.done.includes(g.id), coins: g.coins || 0, gems: g.gems || 0, left: Math.max(0, (end[g.every] || g.to) - now) }; });
}
