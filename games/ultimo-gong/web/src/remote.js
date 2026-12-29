// What the server says to the game when it is opened: how often advertisements may come, what is switched off for a while, which version is the oldest still good, and the news. It can only take away: rarer advertisements,
// no real money for a while, never more than the game would do by itself. Nobody waits for it: the last good answer is kept on this device, and without any the game does as it is written in its files. What money buys is not here: those prices the
// server says one by one, when they are asked for. The numbers of the career are (career), and economy.js says how far from its own they may go.
import { serverUrl } from './netcfg.js';

const KEPT = 'oath-config', PATIENCE = 10000, MOST = 40000, AGAIN = 1800000, RETRY = 60000; // ms for an answer, that nobody is waiting for; letters it may have; ms before asking again, and after a time when there was none
const device = () => { try { return globalThis.localStorage; } catch { return null; } };
const is = (o) => !!o && typeof o === 'object' && !Array.isArray(o), text = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : ''), num = (v, a, b, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or);
/** A moment: in ms, or written as a date. NaN: nothing that can be read. */
const when = (v) => (v === undefined || v === null || v === '' ? null : typeof v === 'number' ? v : typeof v === 'string' && v.length < 40 ? Date.parse(v) : NaN);
const version = (v) => (typeof v === 'string' && /^\d{1,5}(\.\d{1,5}){0,3}$/.test(v) ? v : '');
/** Whether version a comes before b. */
export const before = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 4; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0; } return false; };
const list = (l, most) => (Array.isArray(l) ? l : []).slice(0, 20).map((x) => { if (!is(x)) return null; const id = text(x.id, 40), title = text(x.title, 60), say = text(x.text || x.words, 160), from = when(x.from), to = when(x.to), url = text(x.url, 300); const off = Math.round(num(x.off, 0, 80, 0)); return /^[\w.-]+$/.test(id) && (title || say || off) && !Number.isNaN(from) && !Number.isNaN(to) ? { id, title, text: say, from, to, url: /^https:\/\/[^\s"'<>]+$/.test(url) ? url : '', ...(off && { off }) } : null; }).filter(Boolean).slice(0, most);

/** Only what has the form it should have; everything else is as if it had not been said. null: this is not an answer at all. */
export function sane(o) {
  if (!is(o) || !Number.isInteger(o.v)) return null; const A = is(o.ads) ? o.ads : {}, M = is(o.min) ? o.min : {}, S = is(o.stop) ? o.stop : {}, every = num(A.every, 0, 864e5, 0);
  return {
    v: o.v, skew: num(o.now, 1e12, 1e13, 0), ads: { on: A.on !== false, first: Math.round(num(A.first, 0, 1000, 0)), every: every < 10000 ? every * 1000 : every, day: Math.round(num(A.day, 0, 1000, 1000)), banner: A.banner !== false, reward: A.reward !== false }, // every: in seconds, or in ms if it is a large number
    min: { ios: version(M.ios), android: version(M.android) }, stop: { shop: S.shop === true, ads: S.ads === true, online: S.online === true }, events: list(o.events, 3), offers: list(o.offers, 3), news: list(o.news, 3), career: is(o.career) ? o.career : null,
    gem: is(o.gem) && /^[\w.]{1,40}$/.test(o.gem.id) && num(o.gem.gems, 1, 1e6, 0) === o.gem.gems ? { id: o.gem.id, gems: o.gem.gems } : null, // the smallest pack of gems, without its price: that one only the shop of the phone knows
  };
}
const NONE = sane({ v: 0 });

export class Remote {
  constructor({ url = serverUrl(), store = device(), now = Date.now, load = (...a) => globalThis.fetch(...a), told = () => {} } = {}) {
    Object.assign(this, { url: url ? `${url.replace(/^ws/, 'http').replace(/\/+$/, '')}/config` : '', store, now, load, told, at: -1e15, tried: -1e15, asking: null }); let old = null; if (this.url) try { old = sane(JSON.parse(store.getItem(KEPT))); } catch { /* the first time, or nothing is kept here */ } this.c = old || NONE;
  }
  /** Asks, if it has not just done so. It never fails, and nobody has to wait for it. True: something is different. */
  ask() {
    if (!this.url) return Promise.resolve(false); if (this.asking) return this.asking; const t = this.now(); if (Math.abs(t - this.at) < AGAIN || Math.abs(t - this.tried) < RETRY) return Promise.resolve(false); this.tried = t; return (this.asking ||= this.fetch().finally(() => { this.asking = null; }));
  }
  async fetch() {
    try {
      const sent = this.now();
      const r = await this.load(this.url, { signal: AbortSignal.timeout(PATIENCE), cache: 'no-store', credentials: 'omit' }); if (!r.ok) return false; const t = await r.text(), c = t.length > MOST ? null : sane(JSON.parse(t)); if (!c) return false; c.skew = c.skew && Math.round((c.skew - (sent + this.now()) / 2) / 60000) * 60000; // how wrong the clock of this phone is, in whole minutes
      this.at = this.now(); if (JSON.stringify(c) === JSON.stringify(this.c)) return false; this.c = c; try { this.store.setItem(KEPT, JSON.stringify(c)); } catch { /* private mode: asked again the next time */ } this.told(c); return true;
    } catch { return false; }
  }
  get stop() { return this.c.stop; }
  /** What the advertisements may do, for ads.js. */
  get ads() { const A = this.c.ads; return { ...A, on: A.on && !this.c.stop.ads }; }
  /** Those of today. k: 'events', 'offers' or 'news'. */
  live(k) { const t = this.now() + (this.c.skew || 0); return this.c[k].filter((x) => (x.from === null || x.from <= t) && (x.to === null || t < x.to)); }
  /** This version of the app is older than the oldest one that is still good. host: what the app says of itself. */
  old(host) { const min = this.c.min[host?.platform], v = version(host?.app?.version); return !!min && !!v && before(v, min); }
}
