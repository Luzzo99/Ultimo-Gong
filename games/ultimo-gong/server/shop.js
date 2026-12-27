// The online shop, as the server keeps it: what a thing costs this account now, what happens when it is bought or put on, and what an order in real money gives and takes back. Pure, like
// training.js. What the things are is in web/src/wares.js, what they cost in config.js. Whether money has really arrived is never decided here: settle() is given a proof, that pay.js has had from
// whoever takes the money, and reads nothing but the order as it was written on the day it was made: what is on sale today has nothing to do with it.
import { STATS, overall } from '../web/src/stats.js';
import { T } from '../web/src/text.js';
import { kitted, leaves, WARES, ware, WORN } from '../web/src/wares.js';
import { CUR, DAY, entry, fighters, goals, has, held, keyed, no, pace, pupilOf, unit, units, usable, used } from './ledger.js';
import { career, tick } from './training.js';

const ORDERS = 10, MOVES = 12; // orders and movements that the page shows

// ---- prices ---------------------------------------------------------------------------------------
/** The line of the price list that is good for a ware, or null when it is not sold by itself. What the career teaches for nothing is never sold for gems or money. */
function line(w, C) { const P = C.market.prices, p = w && !w.part && (P[w.id] || P[w.tier] || P[w.kind]); return !p ? null : w.school ? (p.coins ? { coins: p.coins } : null) : p; }
/** The best of the offers that are good for it now, never two together. */
const offer = (w, C, now) => C.market.offers.filter((o) => [w.id, w.tier, w.kind].includes(o.what) && o.off >= 5 && o.off <= 80 && now >= o.from && now < o.to).sort((a, b) => b.off - a.off || b.to - a.to)[0] || null;
const cut = (n, o) => (o ? Math.max(1, Math.ceil((n * (100 - o.off)) / 100)) : n), sum = (l, f) => l.reduce((n, x) => n + f(x), 0);
/** How much a piece weighs in what holds it: its own price; the pieces of an outfit, that are not sold one by one, all the same. */
const weight = (id, cur, C) => line(ware(id), C)?.[cur] || 1;
/** n shared among these pieces by their weight, in whole numbers that add up to it. */
function share(n, ids, cur, C) { const all = sum(ids, (id) => weight(id, cur, C)), out = {}; let left = n, w = all; for (const id of ids) { const k = weight(id, cur, C); out[id] = Math.round((left * k) / w); left -= out[id]; w -= k; } return out; }
/**
 * What it costs this account now, or null if it is not a thing that is sold. { coins, gems, eur: only the ways that exist; was, until: the full price and the end of an offer; lack: the pieces he has not got; of: how many it has; off:
 * not sold any more }. A pack of which he has something costs, in Coins and gems, the share of what is missing, by value, and never more than those pieces one by one; for money it is not sold at all.
 */
export function price(a, id, C, now) {
  const w = ware(id), P = line(w, C); if (!P) return null; const all = leaves(id), lack = all.filter((x) => !has(a, x)), some = lack.length && lack.length < all.length, o = offer(w, C, now), out = { lack, of: all.length, off: C.market.off.includes(id) }, was = {};
  for (const cur of CUR) if (P[cur]) {
    const full = some ? Math.max(1, Math.ceil((P[cur] * sum(lack, (x) => weight(x, cur, C))) / sum(all, (x) => weight(x, cur, C)))) : P[cur]; let n = cut(full, o);
    if (w.gives && lack.length) { const one = lack.map((x) => { const l = line(ware(x), C); return l?.[cur] && !C.market.off.includes(x) ? cut(l[cur], offer(ware(x), C, now)) : Infinity; }); n = Math.min(n, sum(one, (x) => x)); } out[cur] = n; if (o && n < full) was[cur] = full;
  }
  if (P.eur) { if (!some) out.eur = P.eur; out.cents = some ? Math.ceil((P.eur * sum(lack, (x) => weight(x, 'gems', C))) / sum(all, (x) => weight(x, 'gems', C))) : P.eur; } else { const [m] = C.market.coins; out.cents = m ? Math.ceil((P.coins * m.eur) / m.coins) : 0; } // cents: what it is worth in money, for what is not sold for money
  if (Object.keys(was).length) Object.assign(out, { was, until: o.to - now }); return out;
}
/** The whole shop. pay: who takes the money for this page, or null: then nobody speaks of euros, and what only money buys is not there. */
export function shelf(a, now, C, pay) {
  tick(a, now, C); const wares = {}, packs = (cur) => (pay ? C.market[cur].filter((p) => !C.market.off.includes(p.id)).map((p) => ({ ...p })) : []);
  for (const { id } of WARES) { const p = price(a, id, C, a.clock); if (!p || (p.off && p.lack.length)) continue; const { coins, gems, eur, was, until, lack, of, cents } = p; wares[id] = { ...(coins && { coins }), ...(gems && { gems }), ...(pay && eur && { eur }), ...(was && { was, until }), ...(lack.length < of && { left: lack }), ...(pay && !eur && cents && { worth: cents }) }; }
  const ads = C.market.noads, noads = pay && !has(a, ads.id) && !C.market.off.includes(ads.id) ? { eur: ads.eur } : null;
  return { wares, gems: packs('gems'), coins: packs('coins'), ...(noads && { noads }), pay };
}

// ---- buying with Coins and gems ----------------------------------------------------------------------
const ten = (a, who, kit = '') => { const s = career(a, who).boxer(who).stats; return kit ? kitted(s, kit) : { ...s }; };
/** What it would cost and what would be left: shown before anybody says yes. For a kit also the ten stats of who, before and after. why: the reason, when it cannot be had. */
export function quoteWare(a, now, { what, with: by, who }, C) {
  tick(a, now, C); const p = price(a, what, C, a.clock); if (!p) return no('what'); if (!CUR.includes(by) || !p[by]) return no('with'); const q = { what, with: by, price: p[by], have: a[by], after: a[by] - p[by], why: '' };
  if (p.was?.[by]) Object.assign(q, { was: p.was[by], until: p.until }); if (p.lack.length && p.lack.length < p.of) q.left = p.lack; if (ware(what).kind === 'kit') { const x = who === 'me' || (usable(a, who) && ware(who)?.kind === 'fighter') ? who : pupilOf(a); Object.assign(q, { who: x, before: ten(a, x), now: ten(a, x, what) }); }
  q.why = !p.lack.length ? 'owned' : p.off ? 'off' : q.after < 0 ? by : ''; return q;
}
/** key: made by the phone for this purchase, looked up before the thing itself: the same one sent twice is paid once, and answered the same way even if in the meantime it is not sold any more. price: what was on the screen. */
export function buyWare(a, now, { what, with: by, key, price: seen }, C) {
  if (!keyed(key)) return no('key'); const was = used(a, key); if (was) return was.bought && was.what === what && was.with === by ? { bought: was.bought, again: true } : no('key');
  const q = quoteWare(a, now, { what, with: by }, C); if (q.error) return q; if (q.why) return no(q.why === 'off' ? 'what' : q.why, { quote: q }); if (seen !== q.price) return no('price', { quote: q });
  const got = leaves(what).filter((id) => !has(a, id)), cost = share(q.price, got, by, C); entry(a, 'buy', by, -q.price, key, { item: what }); for (const id of got) a.own[id] = { at: a.clock, by, cost: cost[id], key, ...(id !== what && { of: what }) };
  return { bought: used(a, key).bought };
}

// ---- putting on ------------------------------------------------------------------------------------------
/** What is worn, which kit is on whom, who goes to the gym. id '' takes it off. Everything is his already, and nothing of this costs anything. */
export function wear(a, now, { slot, who = 'me', id }, C) {
  tick(a, now, C); const mine = (x) => (!has(a, x) ? 'own' : held(a, x) ? 'held' : ''), boxer = (x) => (x === 'me' ? '' : ware(x)?.kind !== 'fighter' ? 'own' : mine(x)); let why = '';
  if (slot === 'pupil') { why = boxer(id); if (!why) a.pupil = id; return why ? no(why) : {}; }
  if (slot === 'kit') { why = boxer(who) || (id === '' ? '' : ware(id)?.kind !== 'kit' ? 'own' : mine(id)); if (why) return no(why); if (id !== '') for (const x in a.kit) if (a.kit[x] === id) delete a.kit[x]; if (id === '') delete a.kit[who]; else a.kit[who] = id; return {}; } // one kit, one boxer: it leaves whoever had it
  if (!WORN.includes(slot)) return no('slot'); if (id === '') { delete a.wear[slot]; return {}; } if (ware(id)?.kind !== slot) return no('own'); why = mine(id); if (why) return no(why); a.wear[slot] = id; return {};
}
/** Something is not his any more: nobody wears it, nobody uses it, and an exercise that he was doing is over. */
function strip(a, id) {
  delete a.own[id]; for (const k in a.wear) if (a.wear[k] === id) delete a.wear[k]; for (const k in a.kit) if (a.kit[k] === id || k === id) delete a.kit[k]; if (a.pupil === id) a.pupil = 'me'; if (a.ticket?.who === id) a.ticket = null;
}

// ---- videos that whoever wants can watch ------------------------------------------------------------------------
/** Where one can be asked for: with the goals and after an online exercise it brings Coins; when the sessions are all finished it brings one back. They all count together, towards the same number a day. */
const PLACES = ['goals', 'train', 'session'];
/** What a video is worth, how many are left today, and where. The day is the one of the sessions (UTC). */
export const videos = (a, C) => { const R = C.ads.reward; return { coins: R.coins, left: Math.max(0, R.day - (a.day.n.video || 0)), day: R.day, places: PLACES.filter((p) => p !== 'session' || !a.left) }; };
/** Asked before the video starts. id: from the server's own chance; place: one of PLACES. One at a time: a new one takes the place of the one before. */
export function video(a, now, id, C, place = 'goals') { tick(a, now, C); const V = videos(a, C); if (!PLACES.includes(place)) return no('what'); if (!V.left) return no('limit'); if (!V.places.includes(place)) return no('full'); a.video = { id, at: a.clock, for: place }; return { video: { id } }; }
/** The phone says that it has been watched. The same one said twice is paid once. */
export function watched(a, now, { video: old, id = old }, C) {
  tick(a, now, C); const R = C.ads.reward, v = a.video; if (!v || v.id !== id) return no('video'); if (v.paid) return { ...v.paid, again: true };
  if (a.clock - v.at < R.seconds * 1000) return no('early'); if (a.clock - v.at > R.minutes * 60000) return no('video'); if (!videos(a, C).left) return no('limit');
  a.day.n.video = (a.day.n.video || 0) + 1; if (v.for === 'session') { a.left = Math.min(C.sessions.size, a.left + 1); v.paid = { session: 1 }; } else { entry(a, 'video', 'coins', R.coins, `video-${id}`); v.paid = { coins: R.coins }; } return { ...v.paid };
}

// ---- orders in real money ----------------------------------------------------------------------------------
const waiting = (x) => x.state === 'open' || x.state === 'old', fine = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
/** What an order would give today, or null: { name, cents, gives, worth: the gems that stand for each thing, should it be his already when the money arrives }. */
function goods(a, what, C, now) {
  const M = C.market; if (what === M.noads.id) return M.off.includes(what) ? null : { name: T.ads.name, cents: M.noads.eur, gives: { ids: [what] }, worth: { [what]: Math.ceil((M.noads.eur * 100) / 99) }, lack: has(a, what) ? 0 : 1 };
  const g = M.gems.find((p) => p.id === what), c = M.coins.find((p) => p.id === what); if (g || c) return M.off.includes(what) ? null : { name: g ? `${g.name}, ${fine(g.gems)} gemme` : `${fine(c.coins)} Coins`, cents: (g || c).eur, gives: g ? { gems: g.gems } : { coins: c.coins } };
  const w = ware(what), p = price(a, what, C, now), eur = line(w, C)?.eur; if (!p || p.off || !eur) return null; const ids = leaves(what), worth = share(line(w, C).gems || Math.ceil((eur * 100) / 99), ids, 'gems', C); for (const id of ids) worth[id] ||= 1;
  return { name: w.name || T.finishers[w.ref]?.name || what, cents: eur, gives: { ids }, worth, lack: p.lack.length };
}
const same = (x, o) => x.what === o.what && x.cents === o.cents && x.provider === o.provider && x.terms === o.terms && JSON.stringify([x.gives, x.worth]) === JSON.stringify([o.gives, o.worth]);
/** An order as its owner sees it. eur: cents. left: how much of what it gave is not spent yet. */
export const seen = (a, x) => ({ id: x.id, what: x.what, name: x.name, eur: x.cents, state: x.state, ago: a.clock - x.at, ...(x.state === 'paid' && unit(x) && { left: x.left }) });
/**
 * An order, before anybody pays: everything that it promises is written in it, and after this nothing that changes in the shop can change it. ok: he has said yes to the conditions. The same thing asked again is the same order; when there are too
 * many waiting the oldest is put aside, but if its money comes it is honoured all the same. fresh: { id, ref } from the server's own chance; ref: what this account is called where the money is taken, that says nothing about it.
 */
export function order(a, now, { what, key, price: shown, ok }, pay, fresh, C) {
  tick(a, now, C); if (!keyed(key)) return no('key'); if (!pay) return no('pay'); const M = C.market.orders, was = used(a, key); if (was) return was.order && was.what === what ? { order: was.order, again: true } : no('key');
  const g = goods(a, what, C, a.clock); if (!g) return no('what'); const { lack, ...what_ } = g; if (g.gives.ids && !lack) return no('owned'); if (g.gives.ids && lack < g.gives.ids.length) return no('part'); if (shown !== g.cents) return no('price', { eur: g.cents }); if (ok !== true) return no('consent');
  a.orders = a.orders.filter((x) => !waiting(x) || a.clock - x.at < M.keep * DAY); a.ref ||= fresh.ref; const o = { id: fresh.id, key, what, ...what_, currency: 'EUR', provider: pay.kind, ref: a.ref, terms: M.terms, ok: a.clock, at: a.clock, state: 'open' };
  let x = a.orders.find((y) => waiting(y) && same(y, o)); if (x) { a.orders.splice(a.orders.indexOf(x), 1); Object.assign(x, { key, ok: a.clock, at: a.clock, state: 'open' }); } else x = o; a.orders.push(x); const open = a.orders.filter((y) => y.state === 'open'); for (const y of open.slice(0, Math.max(0, open.length - M.open))) y.state = 'old'; return { order: x };
}

/** What an order has given and still gives: { gems, coins, ids }, only what there is of it. gems too for a thing that was his already. */
const given = (x) => { if (x.state !== 'paid') return {}; const n = units(x), ids = (x.gives.ids || []).filter((id) => !x.swap?.[id]); return { ...(n && { [unit(x)]: n }), ...(ids.length && { ids }) }; };
/** The money of an order has come, or has come back again: what it promised is given. What is his already becomes the gems that it is worth. */
function give(a, x, back) {
  const n = x.gives.gems || x.gives.coins, key = `${x.id}-${(x.turns = (x.turns || 0) + 1)}`, more = { item: x.what, order: x.id }; x.state = 'paid'; x.paid ??= a.clock; entry(a, back ? 'unrefund' : 'paid', 'eur', -x.cents, key, more); if (n) { x.left = back ? x.back ?? n : n; entry(a, 'pack', unit(x), n, key, more); return; }
  const swap = {}; for (const id of x.gives.ids) if (has(a, id)) swap[id] = x.worth[id]; else a.own[id] = { at: a.clock, by: x.id }; delete x.swap; delete x.left; if (Object.keys(swap).length) { x.swap = swap; x.left = units(x); entry(a, 'swap', 'gems', x.left, key, more); }
}
/** The money of an order has gone back: so does what it gave, and if it is spent the balance goes below zero. A thing that another paid order had promised too stays, for that one, and the gems it had given instead go back. */
function take(a, x) {
  const cur = unit(x), n = units(x), key = `${x.id}-${(x.turns = (x.turns || 0) + 1)}`, debt = (y, k, m) => entry(a, 'refund', k, -m, key, { item: y.what, order: y.id }); x.state = 'refunded'; entry(a, 'refund', 'eur', x.cents, key, { item: x.what, order: x.id }); if (cur) { x.back = x.left; x.left = 0; debt(x, cur, n); }
  for (const id of x.gives.ids || []) { if (!has(a, id) || a.own[id].by !== x.id) continue; const y = a.orders.find((o) => o.state === 'paid' && o.swap?.[id]); if (!y) { strip(a, id); continue; } a.own[id].by = y.id; const m = y.swap[id]; delete y.swap[id]; if (!Object.keys(y.swap).length) delete y.swap; y.left = Math.max(0, y.left - m); debt(y, 'gems', m); }
}
/**
 * What whoever takes the money says about a payment: the only way in for things paid with it. p: { provider, live, tx, kind: 'paid', 'refund' or 'unrefund', sku, order, ref, cents, currency, seq; k: the digest of provider and tx }, already verified in pay.js and never
 * taken from the body of a request. Every payment has a state of its own, nothing, paid or refunded, and every notice moves it at most once, however many times and in whatever order they come: a refund that comes before
 * its payment is the last word, until it is undone. One payment, one order: a second one for the same order has an order of its own.
 */
export function settle(a, now, p, C) {
  tick(a, now, C); if (!a.ref || p.ref !== a.ref) return no('other'); if (p.live !== true && !C.trial) return no('receipt'); const t = Object.hasOwn(a.txs, p.k) ? a.txs[p.k] : null, mine = (x) => x.provider === p.provider && x.what === p.sku;
  const id = t?.order || p.order; let x = id ? a.orders.find((y) => y.id === id) : p.kind === 'refund' ? null : [...a.orders].reverse().find((y) => waiting(y) && mine(y)); // a payment that does not know its order is of the last one that waits for it
  if (!id && p.kind === 'refund') { a.txs[p.k] ??= { order: null, state: 'refunded', ...(p.seq !== null && { seq: p.seq }) }; return { order: null, got: {}, again: true }; } // of a payment never heard of: it is only remembered, and no order that waits has anything to do with it
  if (!x || !mine(x) || (p.cents !== null && (p.cents !== x.cents || p.currency !== x.currency))) return no('receipt');
  const was = t?.state || '', to = p.kind === 'refund' ? 'refunded' : 'paid'; if (was === to || (was === 'refunded' && p.kind !== 'unrefund') || (t && p.seq !== null && p.seq <= t.seq)) { if (t && p.seq > t.seq) t.seq = p.seq; return { order: seen(a, x), got: given(x), again: true }; }
  if (!t && !waiting(x)) { let i = 2; while (a.orders.some((y) => y.id === `${x.id}-${i}`)) i++; const { swap, left, back, paid, tx, turns, ...o } = x; x = { ...o, id: `${x.id}-${i}`, key: '', at: a.clock, state: 'open' }; a.orders.push(x); }
  a.txs[p.k] = { order: x.id, state: to, ...(p.seq !== null && { seq: p.seq }) }; x.tx = p.k; if (to === 'paid') give(a, x, was === 'refunded'); else if (was) take(a, x); else x.state = 'refunded'; return { order: seen(a, x), got: given(x) };
}

// ---- what a phone may see of it --------------------------------------------------------------------------------
/** What look() of training.js does not say: Coins, things, who wears what, goals, orders. What is held is seen among the things, and is neither worn nor used: it comes back by itself. Ids that the list of wares does not know are left out. */
export function shopLook(a, C, pay) {
  const c = career(a), on = (id) => ware(id) && usable(a, id), team = ['me', ...fighters(a)], kits = Object.fromEntries(Object.entries(a.kit).filter(([x, id]) => on(id) && (x === 'me' || on(x)))), { left, rate } = pace(a, C), small = C.market.gems.filter((p) => !C.market.off.includes(p.id)).sort((x, y) => x.gems - y.gems)[0];
  const boxers = Object.fromEntries(team.map((id) => { const b = c.boxer(id); return [id, { overall: b.overall, level: b.level, max: b.max, ...(kits[id] && { kit: overall(kitted(b.stats, kits[id])) }) }]; }));
  return {
    coins: a.coins, noads: usable(a, C.market.noads.id), videos: videos(a, C), own: Object.fromEntries(Object.keys(a.own).filter(ware).map((id) => [id, { by: a.own[id].by, ...(held(a, id) && { held: true }) }])), wear: Object.fromEntries(Object.entries(a.wear).filter(([, id]) => on(id))), kit: kits, pupil: pupilOf(a), boxers, goals: goals(a, C), earn: { left, rate }, pay, ...(pay && small && { gem: { id: small.id, gems: small.gems, eur: small.eur } }), // gem: the smallest pack, by which the pages say what a price in gems is worth in money
    orders: a.orders.filter((x) => x.state !== 'old').slice(-ORDERS).map((x) => seen(a, x)), moves: a.ledger.slice(-MOVES).map((e) => ({ ago: a.clock - e.at, what: e.what, ...(e.item && { item: e.item }), ...Object.fromEntries([...CUR, 'eur'].filter((k) => k in e).map((k) => [k, e[k]])), ...('left' in e && { left: e.left }) })),
  };
}
