// The numbers that can change without publishing anything: a text of JSON in Cloudflare KV, at the key 'live', that is put over config.js. Only what is written here can be changed, and only within these limits: one value that is wrong,
// or one word that is not known, and the whole text is as if it were not there, and the log says why. Only the switches of `stop` are heard all the same: a slip anywhere else, or a text that cannot be read, does not turn back on what has been turned off for a bad day.
// How they are is written in KV too, at the key 'live-stop', by the server itself: Cloudflare starts new copies of it all the time, and one that finds a text with a slip in it has to know what was off before.
// What a phone may see of it is at /config.
//
// { prices: { ware, rank or kind: { coins?, gems?, eur? } }, off: [ids], till: [ids], offers: [{ id, what, off, from, to, title? }], goals: [those of the day and of the week, in the place of the ones there were], events: [{ id, title, words?,
//   count, n, coins?, gems?, from, to }], reward: { coins?, day? }, ads: { on?, first?, every?, day?, banner? }, stop: { shop?, ads?, online? }, min: { ios?, android? }, news: [{ id, title, text, url?: https, from?, to? }], cap: cents a month,
//   career: the numbers of the career, of those in web/src/economy.js only the ones that change, with the same names, and off: [what it does not offer for now]; from a quarter to four times what is written there }
// from and to can be a date too, '2027-03-01T18:00:00Z'. What is not there stays as it is in config.js. The prices of config.js are kept beside the new ones (market.first): what was paid for at those is given also when it has no price in money any more (goods(), in shop.js).
import { blend as career } from '../web/src/economy.js';
import { WARES, ware } from '../web/src/wares.js';

const KEY = 'live', KEPT = 'live-stop', HOW = { type: 'text', cacheTtl: 60 }, FRESH = 30000, MOST = 100000, ID = /^[a-z0-9][a-z0-9_-]{1,39}$/, KIND = new Set(WARES.flatMap((w) => [w.kind, w.tier]).filter(Boolean)), COUNT = ['train', 'stars', 'kinds'];
const fail = (why) => { throw new Error(why); }, whole = (n, from, to) => Number.isSafeInteger(n) && n >= from && n <= to, plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
/** Every key has to be one of these, and what it holds has to be good: rules: { key: (value) → whether it is }. */
const only = (x, rules, where) => { if (!plain(x)) fail(where); for (const k of Object.keys(x)) if (!Object.hasOwn(rules, k)) fail(`${where}.${k}: not known`); else if (!rules[k](x[k])) fail(`${where}.${k}: ${JSON.stringify(x[k])?.slice(0, 80)}`); return x; };
const needs = (x, keys, where) => { for (const k of keys) if (!Object.hasOwn(x, k)) fail(`${where}: no ${k}`); return x; };
const list = (l, where, f, most = 50) => { if (!Array.isArray(l) || l.length > most) fail(where); const out = l.map((x, i) => f(x, `${where}[${i}]`)); if (new Set(out.map((x) => x.id ?? x)).size !== out.length) fail(`${where}: twice the same`); return out; };
const words = (most) => (s) => typeof s === 'string' && s.trim().length > 0 && s.length <= most && !/[<>\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/.test(s); // letters only: nothing that a page could take for something else
const bool = (x) => typeof x === 'boolean', time = (x) => (typeof x === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z$/.test(x) ? Date.parse(x) : x), moment = (x) => whole(time(x), 1.6e12, 4.2e12), version = (x) => typeof x === 'string' && /^\d{1,4}(\.\d{1,4}){0,2}$/.test(x), id = (x) => typeof x === 'string' && ID.test(x);
const span = (x, where) => { const out = { ...x, ...('from' in x && { from: time(x.from) }), ...('to' in x && { to: time(x.to) }) }; if ('from' in out && 'to' in out && !(out.from < out.to)) fail(`${where}: over before it starts`); return out; };

/** The configuration with what this text says put over it. It throws, and says why, if anything in it is not good. */
export function blend(C, text) {
  if (typeof text !== 'string' || text.length > MOST) fail('too long'); let x; try { x = JSON.parse(text); } catch { fail('not JSON'); } const any = () => true, M = C.market, sold = (k) => KIND.has(k) || (!!ware(k) && !ware(k).part);
  only(x, { prices: plain, off: any, till: any, offers: any, goals: any, events: any, reward: plain, ads: plain, stop: plain, min: plain, news: any, cap: (n) => whole(n, 0, 1000000), career: plain }, 'live'); const m = { ...M }, out = { ...C, market: m };
  if (x.prices) { m.first = M.first || M.prices; m.prices = { ...M.prices }; for (const [k, p] of Object.entries(x.prices)) { if (!sold(k)) fail(`prices.${k}: not known`); only(p, { coins: (n) => whole(n, 1, 1e7), gems: (n) => whole(n, 1, 1e6), eur: (n) => whole(n, 49, 99999) }, `prices.${k}`); if (!Object.keys(p).length) fail(`prices.${k}: empty`); m.prices[k] = p; } }
  const packs = [...M.gems, ...M.coins].map((p) => p.id), priced = (k) => { const w = ware(k), p = w && !w.part && (m.prices[k] || m.prices[w.tier] || m.prices[w.kind]); return !!p?.eur && !w.school; };
  if (x.off) m.off = list(x.off, 'off', (k, at) => (packs.includes(k) || k === M.noads.id || ware(k) ? k : fail(`${at}: ${k}`)), 500); if (x.till) m.till = list(x.till, 'till', (k, at) => (packs.includes(k) || k === M.noads.id || priced(k) ? k : fail(`${at}: ${k}`)), 200); else for (const k of M.till) if (!packs.includes(k) && k !== M.noads.id && !priced(k)) fail(`prices: ${k} is in the till and has no eur`);
  if (x.offers) m.offers = list(x.offers, 'offers', (o, at) => span(needs(only(o, { id, what: sold, off: (n) => whole(n, 5, 80), from: moment, to: moment, title: words(40) }, at), ['id', 'what', 'off', 'from', 'to'], at), at));
  const prize = { id, count: (k) => COUNT.includes(k), n: (n) => whole(n, 1, 500), coins: (n) => whole(n, 0, 50000), gems: (n) => whole(n, 0, 500), title: words(40), words: words(160) }, goal = (more, need) => (g, at) => { span(needs(only(g, { ...prize, ...more }, at), need, at), at); if (!g.coins && !g.gems) fail(`${at}: gives nothing`); if (g.count === 'kinds' && g.n > 12) fail(`${at}.n`); return span(g, at); };
  if (x.goals) m.goals = [...list(x.goals, 'goals', goal({ every: (k) => k === 'day' || k === 'week' }, ['id', 'every', 'count', 'n']), 12), ...M.goals.filter((g) => g.every === 'event')]; if (x.events) m.goals = [...m.goals, ...list(x.events, 'events', goal({ from: moment, to: moment }, ['id', 'title', 'count', 'n', 'from', 'to']), 20).map((g) => ({ ...g, every: 'event' }))]; if (new Set(m.goals.map((g) => g.id)).size !== m.goals.length) fail('goals: twice the same');
  if (x.reward) out.ads = { ...C.ads, reward: { ...C.ads.reward, ...only(x.reward, { coins: (n) => whole(n, 1, 10000), day: (n) => whole(n, 0, 50) }, 'reward') } }; if (x.ads) out.ads = { ...out.ads, ...only(x.ads, { on: bool, first: (n) => whole(n, 0, 100), every: (n) => whole(n, 60000, 86400000), day: (n) => whole(n, 0, 100), banner: bool }, 'ads') };
  if (x.stop) out.stop = { ...C.stop, ...only(x.stop, { shop: bool, ads: bool, online: bool }, 'stop') }; if (x.min) out.min = { ...C.min, ...only(x.min, { ios: version, android: version }, 'min') }; if ('cap' in x) m.orders = { ...M.orders, cap: x.cap };
  if (x.career) { career(x.career, true); out.career = x.career; }
  if (x.news) out.news = list(x.news, 'news', (n, at) => span(needs(only(n, { id, title: words(60), text: words(160), url: (u) => words(300)(u) && /^https:\/\/[^\s"'\\]+$/.test(u), from: moment, to: moment }, at), ['id', 'title', 'text'], at), at), 10); return out;
}

/** The switches of a text that is not good: those that it says clearly, and all the others as they were. What is off for a bad day comes back on only when somebody says so. */
export function switches(text, was) { let x; try { x = JSON.parse(text)?.stop; } catch { try { x = JSON.parse(/"stop"\s*:\s*(\{[^{}]*\})/.exec(text)[1]); } catch { /* it has said nothing */ } } return Object.fromEntries(Object.keys(was).map((k) => [k, bool(x?.[k]) ? x[k] : was[k]])); }

/** What a phone may see of it: no price in money and no secret, only what it cannot ask an account for, and what is different in the numbers of the career, that has no account to ask. Times are in ms of UTC, now is the clock of the server. gem: the smallest pack of gems, where somebody sells them: which one it is and how many there are in it; what it costs only the shop of the phone says. */
export function shown(C, now, gem = null) {
  const { on, first, every, day, banner, reward } = C.ads, ahead = (x) => (x.to ?? Infinity) > now, pick = (x, keys) => Object.fromEntries(keys.filter((k) => k in x).map((k) => [k, x[k]]));
  return { v: 1, now, ads: { on: on && !C.stop.ads, first, every, day, banner, reward: { coins: reward.coins, day: reward.day } }, min: C.min, stop: C.stop, events: C.market.goals.filter((g) => g.every === 'event' && ahead(g)).map((g) => ({ ...pick(g, ['id', 'title', 'count', 'n', 'coins', 'gems', 'from', 'to']), ...(g.words && { text: g.words }) })),
    offers: C.market.offers.filter(ahead).map((o) => pick(o, ['id', 'title', 'what', 'off', 'from', 'to'])), news: C.news.filter((n) => ahead(n) && (n.from ?? 0) <= now), ...(gem && { gem: { id: gem.id, gems: gem.gems } }), ...(C.career && { career: C.career }) };
}

/** The configuration as it is now, asked for again after half a minute, once for everybody who is waiting. kv: { get(key, how), put(key, text) }, or nothing. If it cannot be read what there was before stays, and if there was nothing it is tried again at once by the next one. Returns { C, text: '' if nothing is put over it }. */
export class Live {
  constructor(C, kv, { now = Date.now, log = () => {} } = {}) { Object.assign(this, { base: C, kv, now, log, C, text: '', bad: '', kept: null, at: -Infinity, reading: null }); } // kept: the switches as KV has them, null until they have been read
  async get() { if (this.kv && this.now() - this.at >= FRESH) await (this.reading ||= this.read().finally(() => { this.reading = null; })); return this; }
  async read() {
    const was = this.at, first = this.kept === null; let text = '', kept = ''; try { [text, kept] = (await Promise.all([this.kv.get(KEY, HOW), first ? this.kv.get(KEPT, HOW) : ''])).map((x) => x || ''); } catch (e) { this.log('live', String(e)); if (was > -Infinity) this.at = this.now(); return; } this.at = this.now();
    if (first) { this.kept = kept; if (kept) this.C = { ...this.base, stop: switches(kept, this.base.stop) }; } if (first || (text !== this.text && text !== this.bad)) this.put(text);
    const { stop } = this.C, now = Object.values(stop).some(Boolean) ? JSON.stringify({ stop }) : ''; if (now !== this.kept && this.kv.put) try { await this.kv.put(KEPT, now); this.kept = now; } catch (e) { this.log('live', String(e)); } // it will try again
  }
  /** Puts a text over the configuration, or nothing of it. */
  put(text) {
    try { this.C = text ? blend(this.base, text) : this.base; this.text = text; this.bad = ''; } catch (e) {
      const was = this.C.stop, stop = switches(text, was); this.log('live: all of it is ignored', e.message, 'but the switches:', JSON.stringify(stop)); this.bad = text; this.C = Object.values(stop).some(Boolean) ? { ...this.base, stop } : this.base; this.text = this.C === this.base ? '' : JSON.stringify({ stop });
    } return this;
  }
}
