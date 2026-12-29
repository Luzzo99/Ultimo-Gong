// The online shop, as the server keeps it: what a thing costs this account now, what happens when it is bought or put on, and what an order in real money gives and takes back. Pure, like
// training.js. What the things are is in web/src/wares.js, what they cost in config.js. Whether money has really arrived is never decided here: settle() is given a proof, that pay.js has had from
// whoever takes the money, and reads nothing but the order as it was written on the day it was made: what is on sale today has nothing to do with it.
import { STATS, overall } from '../web/src/stats.js';
import { T } from '../web/src/text.js';
import { kitted, leaves, WARES, ware, WORN } from '../web/src/wares.js';
import { bought, CUR, DAY, entry, fighters, goals, has, held, keyed, lately, no, pace, pupilOf, unit, units, usable, used } from './ledger.js';
import { career, tick } from './training.js';

const ORDERS = 10, MOVES = 12; // orders and movements that the page shows

// ---- prices ---------------------------------------------------------------------------------------
/** The line of the price list that is good for a ware, or null when it is not sold by itself. What the career teaches for nothing is never sold for gems or money. P: another list than today's. */
function line(w, C, P = C.market.prices) { const p = w && !w.part && (P[w.id] || P[w.tier] || P[w.kind]); return !p ? null : w.school ? (p.coins ? { coins: p.coins } : null) : p; }
/** What can be had for money. Of the shops of the apps every single thing has to be written in their consoles too: only what is in C.market.till. The provider that pretends sells everything, unless it is asked to do as they do (C.strict). */
const tilled = (id, C) => (C.trial && !C.strict) || C.market.till.includes(id);
/** The smallest pack of gems that is on sale, or nothing: at its price is said what gems are worth. */
export const smallest = (C) => C.market.gems.filter((p) => !C.market.off.includes(p.id) && tilled(p.id, C)).sort((x, y) => x.gems - y.gems)[0];
/** What is for ever once it has been paid, and what there is in it. Coins and gems are used up. */
export const lasting = (id, C) => id === C.market.noads.id || !!ware(id), pieces = (id) => leaves(id);
/** The best of the offers that are good for it now, never two together. */
const offer = (w, C, now) => C.market.offers.filter((o) => [w.id, w.tier, w.kind].includes(o.what) && o.off >= 5 && o.off <= 80 && now >= o.from && now < o.to).sort((a, b) => b.off - a.off || b.to - a.to)[0] || null;
const cut = (n, o) => (o ? Math.max(1, Math.ceil((n * (100 - o.off)) / 100)) : n), sum = (l, f) => l.reduce((n, x) => n + f(x), 0);
/** How much a piece weighs in what holds it: its own price; the pieces of an outfit, that are not sold one by one, all the same. */
const weight = (id, cur, C) => line(ware(id), C)?.[cur] || 1;
/** n shared among these pieces by their weight, in whole numbers that add up to it. */
function share(n, ids, cur, C) { const all = sum(ids, (id) => weight(id, cur, C)), out = {}; let left = n, w = all; for (const id of ids) { const k = weight(id, cur, C); out[id] = Math.round((left * k) / w); left -= out[id]; w -= k; } return out; }
/**
 * What it costs this account now, or null if it is not a thing that is sold. { coins, gems, eur: only the ways that exist; was, until, offer: the full price, the end of an offer and its title if it has one; lack: the pieces he has not got; of: how many it has; off:
 * not sold any more }. A pack of which he has something costs, in Coins and gems, the share of what is missing, by value, and never more than those pieces one by one; for money it is not sold at all.
 */
export function price(a, id, C, now) {
  const w = ware(id), P = line(w, C); if (!P) return null; const all = leaves(id), lack = all.filter((x) => !has(a, x)), some = lack.length && lack.length < all.length, o = offer(w, C, now), out = { lack, of: all.length, off: C.market.off.includes(id) }, was = {};
  for (const cur of CUR) if (P[cur]) {
    const full = some ? Math.max(1, Math.ceil((P[cur] * sum(lack, (x) => weight(x, cur, C))) / sum(all, (x) => weight(x, cur, C)))) : P[cur]; let n = cut(full, o);
    if (w.gives && lack.length) { const one = lack.map((x) => { const l = line(ware(x), C); return l?.[cur] && !C.market.off.includes(x) ? cut(l[cur], offer(ware(x), C, now)) : Infinity; }); n = Math.min(n, sum(one, (x) => x)); } out[cur] = n; if (o && n < full) was[cur] = full;
  }
  if (P.eur) { if (!some) out.eur = P.eur; out.cents = some ? Math.ceil((P.eur * sum(lack, (x) => weight(x, 'gems', C))) / sum(all, (x) => weight(x, 'gems', C))) : P.eur; } else { const [m] = C.market.gems; out.cents = m && P.gems ? Math.ceil((P.gems * m.eur) / m.gems) : 0; } // cents: what it is worth in money, for what is not sold for money; nothing for what only Coins buy: those are earned, and have no price
  if (Object.keys(was).length) Object.assign(out, { was, until: o.to - now, ...(o.title && { offer: o.title }) }); return out;
}
/** The whole shop. pay: who takes the money for this page, or null: then nobody speaks of euros, and what only money buys is not there. */
export function shelf(a, now, C, pay) {
  tick(a, now, C); const wares = {}, packs = (cur) => (pay ? C.market[cur].filter((p) => !C.market.off.includes(p.id) && tilled(p.id, C)).map((p) => ({ ...p })) : []);
  for (const { id } of WARES) { const p = price(a, id, C, a.clock); if (!p || (p.off && p.lack.length)) continue; const { coins, gems, was, until, offer: title, lack, of, cents } = p, eur = pay && tilled(id, C) && p.eur; wares[id] = { ...(coins && { coins }), ...(gems && { gems }), ...(eur && { eur }), ...(was && { was, until, ...(title && { offer: title }) }), ...(lack.length < of && { left: lack }), ...(pay && !eur && cents && { worth: cents }) }; }
  const ads = C.market.noads, noads = pay && !has(a, ads.id) && !C.market.off.includes(ads.id) && tilled(ads.id, C) ? { eur: ads.eur } : null;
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
/** Asked before the video starts. id: from the server's own chance; place: one of PLACES. data: what goes with the video to whoever shows it, and comes back signed by them (ssv.js): which account and which video, nothing that opens anything. More of them can be waiting. */
export function video(a, now, id, C, place = 'goals') { tick(a, now, C); const V = videos(a, C); if (!PLACES.includes(place)) return no('what'); if (!V.left) return no('limit'); if (!V.places.includes(place)) return no('full'); a.clips = [...a.clips, { id, at: a.clock, for: place }].slice(-C.ads.reward.open); return { video: { id, data: `${a.id}.${id}` } }; }
/** A video is paid, once, and never more than so many a day. A session, if they have all come back in the meantime, is worth the Coins. */
function pays(a, v, C) {
  if (v.paid) return true; if (!videos(a, C).left) return false; const { coins } = C.ads.reward; a.day.n.video = (a.day.n.video || 0) + 1; if (v.for === 'session' && a.left < C.sessions.size) { a.left++; v.paid = { session: 1 }; return true; } entry(a, 'video', 'coins', coins, `video-${v.id}`); v.paid = { coins }; return true;
}
/** Google has said, with its signature, that a video has been watched to the end. tx: of that time. It may come before the phone says anything, after, or twice. */
export function clip(a, now, { id, tx }, C) { tick(a, now, C); const v = a.clips.find((x) => x.id === id), R = C.ads.reward; if (!v || v.tx || a.clock - v.at > R.late * 60000) return {}; v.tx = tx; if (!pays(a, v, C)) v.full = true; return {}; }
/**
 * The phone says that it has been watched. The same one said twice is paid once, and told once as something new. app: the video was shown by one of the apps, where Google itself has to say so: until then the answer is 'wait'. If it says nothing
 * for a while the word of the phone is good all the same, but only so many times a day (trust), and it is noted.
 */
export function watched(a, now, body, C, app = false) {
  tick(a, now, C); const R = C.ads.reward, id = body.video ?? body.id, v = a.clips.find((x) => x.id === id); if (!v) return no('video'); if (v.paid) { const again = !!v.told; v.told = true; return { ...v.paid, ...(again && { again }) }; } if (v.full) return no('limit'); const age = a.clock - v.at;
  if (!app && age < R.seconds * 1000) return no('early'); if (age > (app ? R.late : R.minutes) * 60000) return no('video'); if (!videos(a, C).left) return no('limit'); let note = null;
  if (app) { if (age < R.trust.seconds * 1000 || (a.day.n.trust || 0) >= R.trust.day) return no('wait'); a.day.n.trust = (a.day.n.trust || 0) + 1; note = 'trust'; } pays(a, v, C); v.told = true; return { ...v.paid, ...(note && { note }) };
}

// ---- orders in real money ----------------------------------------------------------------------------------
const waiting = (x) => x.state === 'open' || x.state === 'old', fine = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
/** What an order would give today, or null: { name, cents, gives, worth: the gems that stand for each thing, should it be his already when the money arrives }. paid: the money has come already, and then nothing that there is in the game is refused: what is not on sale any more, or not
 *  for money, costs what it did before anybody put other numbers over config.js (M.first, live.js), or what it is worth in gems, or the least that a shop takes. */
function goods(a, what, C, now, paid = false) {
  const M = C.market, shut = !paid && (M.off.includes(what) || !tilled(what, C)); if (what === M.noads.id) return shut ? null : { name: T.ads.name, cents: M.noads.eur, gives: { ids: [what] }, worth: { [what]: Math.ceil((M.noads.eur * 100) / 99) }, lack: has(a, what) ? 0 : 1 };
  const g = M.gems.find((p) => p.id === what), c = M.coins.find((p) => p.id === what); if (g || c) return shut ? null : { name: g ? `${g.name}, ${fine(g.gems)} gemme` : `${fine(c.coins)} Monete per la carriera`, cents: (g || c).eur, gives: g ? { gems: g.gems } : { monete: c.coins } }; // the packs of 'coins' are Monete for the career: never Coins of this account
  const w = ware(what); if (!w || shut) return null; const l = line(w, C), old = paid && !l?.eur ? line(w, C, M.first || M.prices) : null, eur = l?.eur || (paid && (old?.eur || price(a, what, C, now)?.cents || 99)); if (!eur) return null; const ids = leaves(what), worth = share(l?.gems || old?.gems || Math.ceil((eur * 100) / 99), ids, 'gems', C); for (const id of ids) worth[id] ||= 1;
  return { name: w.name || T.finishers[w.ref]?.name || what, cents: eur, gives: { ids }, worth, lack: ids.filter((id) => !has(a, id)).length };
}
const same = (x, o) => x.what === o.what && x.cents === o.cents && x.provider === o.provider && x.terms === o.terms && JSON.stringify([x.gives, x.worth]) === JSON.stringify([o.gives, o.worth]);
/** An order as its owner sees it. eur: cents. left: how much of what it gave is not spent yet, or with career not carried yet. wait: whoever sells has said that somebody else has still to pay it. */
export const seen = (a, x) => ({ id: x.id, what: x.what, name: x.name, eur: x.cents, state: x.state, ago: a.clock - x.at, ...(x.wait && x.state === 'open' && { wait: true }), ...(x.state === 'paid' && unit(x) && { left: x.left }), ...(x.gives.monete && { career: true }), ...(x.test && { test: true }) });
/** Cents spent this month (UTC): of what is still paid, and not for a trial. */
export const spent = (a) => { const m = (t) => new Date(t).toISOString().slice(0, 7), now = m(a.clock); return a.orders.reduce((n, x) => n + (x.state === 'paid' && !x.moved && !x.test && m(x.paid) === now ? x.cents : 0), 0); };
/**
 * An order, before anybody pays: everything that it promises is written in it, and after this nothing that changes in the shop can change it. ok: he has said yes to the conditions. The same thing asked again is the same order; when there are too
 * many waiting the oldest is put aside, but if its money comes it is honoured all the same. fresh: { id, ref } from the server's own chance; ref: what this account is called where the money is taken, that says nothing about it.
 */
export function order(a, now, { what, key, price: shown, ok }, pay, fresh, C) {
  tick(a, now, C); if (!keyed(key)) return no('key'); if (!pay) return no('pay'); const M = C.market.orders, was = used(a, key); if (was) return was.order && was.what === what ? { order: was.order, again: true } : no('key');
  const g = goods(a, what, C, a.clock); if (!g) return no('what'); const { lack, ...what_ } = g; if (g.gives.ids && !lack) return no('owned'); if (g.gives.ids && lack < g.gives.ids.length) return no('part'); if (shown !== g.cents) return no('price', { eur: g.cents }); if (ok !== true) return no('consent'); if (g.gives.monete && a.coins < 0) return no('debt'); if (M.cap && !C.trial && spent(a) + g.cents > M.cap) return no('cap', { cap: M.cap, spent: spent(a) }); // only what is asked for here: money that has come is always honoured
  a.orders = a.orders.filter((x) => !waiting(x) || a.clock - x.at < M.keep * DAY); a.ref ||= fresh.ref; const o = { id: fresh.id, key, what, ...what_, currency: 'EUR', provider: pay.kind, ref: a.ref, terms: M.terms, ok: a.clock, at: a.clock, state: 'open' };
  let x = a.orders.find((y) => waiting(y) && same(y, o)); if (x) { a.orders.splice(a.orders.indexOf(x), 1); Object.assign(x, { key, ok: a.clock, at: a.clock, state: 'open' }); } else x = o; a.orders.push(x); const open = a.orders.filter((y) => y.state === 'open'); for (const y of open.slice(0, Math.max(0, open.length - M.open))) y.state = 'old'; return { order: x };
}

/** What an order has given and still gives: { gems, coins, ids }, only what there is of it. gems too for a thing that was his already. */
const given = (x) => { if (x.state !== 'paid') return {}; const n = units(x), ids = (x.gives.ids || []).filter((id) => !x.swap?.[id]); return { ...(n && { [unit(x)]: n }), ...(ids.length && { ids }) }; };
/** The money of an order has come, or has come back again: what it promised is given. What is his already becomes the gems that it is worth, but not when it comes from another account: that has been paid once. */
function give(a, x, back) {
  const cur = unit(x), n = x.gives.ids ? 0 : units(x), key = `${x.id}-${(x.turns = (x.turns || 0) + 1)}`, more = { item: x.what, order: x.id }; x.state = 'paid'; x.paid ??= a.clock; if (!x.moved) entry(a, back ? 'unrefund' : 'paid', 'eur', -x.cents, key, more); if (n) { x.left = back ? x.back ?? n : n; if (cur !== 'monete') { entry(a, 'pack', cur, n, key, more); return; } if (x.left) entry(a, 'pack', cur, x.left, key, more); if (n > x.left) entry(a, 'unrefund', 'coins', n - x.left, key, more); return; } // what was in the career already is there still: here only the debt goes
  const swap = {}; for (const id of x.gives.ids) if (has(a, id)) { if (!x.moved) swap[id] = x.worth[id]; } else a.own[id] = { at: a.clock, by: x.id }; delete x.swap; delete x.left; if (Object.keys(swap).length) { x.swap = swap; x.left = units(x); entry(a, 'swap', 'gems', x.left, key, more); }
}
/** What came with an order is his no more. A thing that another paid order had promised too stays, for that one, and the gems it had given instead go back: short, how many of them were spent already (held() in ledger.js). debt(order, currency, how many). */
function leave(a, x, debt) { for (const id of x.gives.ids || []) { if (!has(a, id) || a.own[id].by !== x.id) continue; const y = a.orders.find((o) => o.state === 'paid' && o.swap?.[id]); if (!y) { strip(a, id); continue; } a.own[id].by = y.id; const m = y.swap[id]; delete y.swap[id]; if (!Object.keys(y.swap).length) delete y.swap; if (m > y.left) y.short = (y.short || 0) + m - y.left; y.left = Math.max(0, y.left - m); debt(y, 'gems', m); } }
/** The money of an order has gone back: so does what it gave, and if it is spent the balance goes below zero. Of Monete, those that are still here go; those that are in the career nobody can take from there, and as many Coins are owed instead: they are earned back by training. */
function take(a, x) {
  const cur = unit(x), n = units(x), key = `${x.id}-${(x.turns = (x.turns || 0) + 1)}`, debt = (y, k, m) => entry(a, 'refund', k, -m, key, { item: y.what, order: y.id }); x.state = 'refunded'; entry(a, 'refund', 'eur', x.cents, key, { item: x.what, order: x.id }); if (cur) { x.back = x.left; x.left = 0; if (cur !== 'monete') debt(x, cur, n); else { if (x.back) debt(x, cur, x.back); if (n > x.back) debt(x, 'coins', n - x.back); } } leave(a, x, debt);
}
/** A payment of a shop of apps goes to another account of the same customer, with what it gave: here nothing of it is left. Only things that are for ever: where it has become gems it stays. look: only whether it could. What stays is that it has gone, and at which turn (links.js):
 *  whoever was bringing it here in the meantime comes too late. */
export function release(a, now, k, look, C, turn = 0) {
  tick(a, now, C); const t = Object.hasOwn(a.txs, k) ? a.txs[k] : null, x = t?.order && a.orders.find((y) => y.id === t.order), gone = () => { a.txs[k] = { order: null, state: 'moved', turn }; return {}; }; if (t && !['paid', 'moved'].includes(t.state)) return no('receipt'); if (x && unit(x)) return no('other'); if (look) return {}; if (!x) return gone();
  const key = `${x.id}-${(x.turns = (x.turns || 0) + 1)}`; leave(a, x, (y, cur, n) => entry(a, 'refund', cur, -n, key, { item: y.what, order: y.id })); x.state = 'moved'; return gone();
}
/**
 * What whoever takes the money says about a payment: the only way in for things paid with it. p: { provider, live, tx, kind: 'paid', 'refund' or 'unrefund', sku, order, ref, cents, currency, seq; k: the digest of provider and tx }, already verified in pay.js and never
 * taken from the body of a request. Every payment has a state of its own, nothing, paid or refunded, and every notice moves it at most once, however many times and in whatever order they come: a refund that comes before
 * its payment is the last word, until it is undone. One payment, one order: a second one for the same order has an order of its own. What a shop of apps has sold with no order waiting (cents null: it does not know our orders) is genuine
 * all the same, and gets one of its own, with what the thing gives today. p.mine: the index has said that it is of this account (pay.js), under whatever name it was paid; p.turn: how many times it had changed hands when it said so; p.void: that its money has gone back.
 */
export function settle(a, now, p, C) {
  tick(a, now, C); if (!p.mine && (!a.ref || p.ref !== a.ref)) return no('other'); if (p.live !== true && !C.trial && !C.sandbox && p.kind !== 'refund') return no('receipt'); let t = Object.hasOwn(a.txs, p.k) ? a.txs[p.k] : null; if (t?.state === 'moved') { if (!((p.turn || 0) >= t.turn)) return no('other', { late: true }); t = null; } const mine = (x) => x.provider === p.provider && x.what === p.sku, apps = p.cents === null;
  const id = t?.order || p.order, last = () => [...a.orders].reverse().find((y) => waiting(y) && mine(y)); let x = id ? a.orders.find((y) => y.id === id) : p.kind === 'refund' ? null : last(); // a payment that does not know its order is of the last one that waits for it
  if (p.kind === 'pending') { const o = last() || null; if (o) o.wait = true; return { order: o && seen(a, o), got: {}, pending: true }; }
  if (p.kind === 'refund' && !t?.order && (apps || !id)) { if (!t) a.txs[p.k] = { order: null, state: 'refunded', ...(p.seq !== null && { seq: p.seq }) }; return { order: null, got: {}, again: true }; } // of a payment never heard of: it is only remembered, and no order that waits has anything to do with it
  if (apps && !t?.order && (!x || !mine(x))) x = last(); if (apps && (t ? !t.order : p.void) && p.kind === 'paid') return no('receipt'); // its money has gone back already
  if (apps && !x) { const g = goods(a, p.sku, C, a.clock, true), new_ = p.k.slice(0, 24); if (!g) return no('what'); const { lack, ...what_ } = g; a.orders = a.orders.filter((y) => y.id !== new_); x = { id: new_, key: '', what: p.sku, ...what_, currency: 'EUR', provider: p.provider, ref: a.ref, terms: C.market.orders.terms, ok: 0, at: a.clock, state: 'open' }; a.orders.push(x); }
  if (!x || !mine(x) || (p.cents !== null && (p.cents !== x.cents || p.currency !== x.currency))) return no('receipt');
  const was = t?.state || '', to = p.kind === 'refund' ? 'refunded' : 'paid'; if (was === to || (was === 'refunded' && p.kind !== 'unrefund') || (t && p.seq !== null && p.seq <= t.seq)) { if (t && p.seq > t.seq) t.seq = p.seq; return { order: seen(a, x), got: given(x), again: true }; }
  if (!t && !waiting(x)) { let i = 2; while (a.orders.some((y) => y.id === `${x.id}-${i}`)) i++; const { swap, left, back, paid, tx, turns, test, moved, short, ...o } = x; x = { ...o, id: `${x.id}-${i}`, key: '', at: a.clock, state: 'open' }; a.orders.push(x); }
  a.txs[p.k] = { order: x.id, state: to, ...(p.seq !== null && { seq: p.seq }) }; x.tx = p.k; if (p.live !== true && !C.trial) x.test = true; if (p.moved) x.moved = true; if (to === 'paid') give(a, x, was === 'refunded'); else if (was) take(a, x); else x.state = 'refunded'; return { order: seen(a, x), got: given(x) };
}

// ---- what a phone may see of it --------------------------------------------------------------------------------
/** What look() of training.js does not say: Coins, what can be carried to the career (bought) and what has been (carried), things, who wears what, goals, orders. What is held is seen among the things, and is neither worn nor used: it comes back by itself. Ids that the list of wares does not know are left out. */
export function shopLook(a, C, pay) {
  const c = career(a), on = (id) => ware(id) && usable(a, id), team = ['me', ...fighters(a)], kits = Object.fromEntries(Object.entries(a.kit).filter(([x, id]) => on(id) && (x === 'me' || on(x)))), { left, rate } = pace(a, C), small = smallest(C);
  const boxers = Object.fromEntries(team.map((id) => { const b = c.boxer(id); return [id, { overall: b.overall, level: b.level, max: b.max, ...(kits[id] && { kit: overall(kitted(b.stats, kits[id])) }) }]; }));
  return {
    coins: a.coins, bought: { coins: bought(a, 'coins'), gems: bought(a, 'gems') }, carried: lately(a), noads: usable(a, C.market.noads.id), videos: videos(a, C), own: Object.fromEntries(Object.keys(a.own).filter(ware).map((id) => [id, { by: a.own[id].by, ...(held(a, id) && { held: true }) }])), wear: Object.fromEntries(Object.entries(a.wear).filter(([, id]) => on(id))), kit: kits, pupil: pupilOf(a), boxers, goals: goals(a, C), earn: { left, rate }, pay, ref: a.ref, ...(pay && small && { gem: { id: small.id, gems: small.gems, eur: small.eur } }), // gem: the smallest pack, by which the pages say what a price in gems is worth in money
    ...(pay && !C.trial && C.market.orders.cap && { month: { spent: spent(a), cap: C.market.orders.cap } }),
    orders: a.orders.filter((x) => x.state !== 'old' && x.state !== 'moved').slice(-ORDERS).map((x) => seen(a, x)), moves: a.ledger.slice(-MOVES).map((e) => ({ ago: a.clock - e.at, what: e.what, ...(e.item && { item: e.item }), ...Object.fromEntries([...CUR, 'monete', 'eur'].filter((k) => k in e).map((k) => [k, e[k]])), ...('left' in e && { left: e.left }) })),
  };
}
