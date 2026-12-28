// The wallet of the career: what comes in, what goes out, the days, what is counted for the missions. Pure: s is a save, day a number of dayOf(), and nothing here looks at a clock, at the page or at the server.
import { ECO } from './economy.js';
import { VERSION } from './version.js';

const FIRST = 20000, LAST = 29000, LOG = 24, FAR = 60; // days between 2024 and 2049: outside them the clock of this phone is simply wrong; lines of the movements; days in one jump that nobody believes without asking
const whole = (x, hi = 1e9) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(0, Math.round(x))) : 0), is = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
/** The day on the calendar of whoever plays, counted from the first of 1970; 0: this clock cannot be believed. skew: how wrong it is, in ms, when the server has said so. */
export const dayOf = (ms, skew = 0) => { const d = new Date(ms + skew), n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); return n >= FIRST && n <= LAST ? n : 0; };
/** The week of a day: from Monday. The same rule as on the server (ledger.js). */
export const weekOf = (d) => Math.floor((d + 3) / 7);
/** The day this version was made. For whoever has no day yet it is the only thing to go by: a first day more than a year later is asked about, like a jump. */
const MADE = (() => { const [d, m, y] = VERSION.split(' ')[0].split('.').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); })(), YEAR = 366;
const box = () => ({ n: {}, done: [] });
/** day, week: the latest ever seen; did: something has been done since that day began; in: accesses taken, for ever; last: the day of the last one; d, w: what has been counted today and this week, and what has been taken of it; feats: goals taken; clips: videos of today; sold: sessions bought today; offer: what costs less this week, '' when it is taken;
 *  learnt: moves bought here; gem: things and moves bought with gems, that are his also if he starts again; owed: a prize that a video can still double; sore: fights lost against somebody never beaten; tag: the name of this career for the account, keys: what has come from there already, all of it for ever: one that is forgotten is one that is paid again; bank: how many coins; log: [day, why, coins, gems]. */
export const blank = () => ({ day: 0, week: 0, did: 0, in: 0, last: 0, d: box(), w: box(), feats: [], clips: 0, sold: 0, offer: '', learnt: [], gem: [], owed: null, sore: {}, tag: '', keys: [], bank: 0, log: [] });
const text = (l, ok, most = 200) => [...new Set((Array.isArray(l) ? l : []).filter((x) => typeof x === 'string' && ok(x)))].slice(-most), counts = (b) => ({ n: Object.fromEntries(Object.entries(is(b?.n) ? b.n : {}).filter(([k]) => /^[a-z]{2,10}$/.test(k)).slice(0, 20).map(([k, v]) => [k, whole(v, 1e6)]).filter(([, v]) => v)), done: text(b?.done, (x) => /^[a-z]{2,10}$/.test(x), 10) });
/** Accepts anything. known(id): it is a thing of the career; move(id): a technique; stop(id): somebody or somewhere to fight. */
export function mend(raw, { known, move, stop }) {
  const e = blank(); if (!is(raw)) return e;
  for (const k of ['day', 'last']) e[k] = whole(raw[k], LAST); e.last = Math.min(e.last, e.day); e.week = e.day ? weekOf(e.day) : 0; e.did = raw.did ? 1 : 0; e.in = whole(raw.in, 1e6); e.d = counts(raw.d); e.w = counts(raw.w); e.feats = text(raw.feats, (x) => Object.hasOwn(ECO.feats, x)); e.clips = whole(raw.clips, 99); e.sold = whole(raw.sold, 99); e.offer = typeof raw.offer === 'string' && (known(raw.offer) || move(raw.offer)) ? raw.offer : '';
  e.learnt = text(raw.learnt, move); e.gem = text(raw.gem, (x) => known(x) || move(x)); if (is(raw.owed) && whole(raw.owed.n)) e.owed = { n: whole(raw.owed.n) }; for (const [k, v] of Object.entries(is(raw.sore) ? raw.sore : {})) if (stop(k) && whole(v)) e.sore[k] = whole(v, 99);
  e.tag = /^[a-f0-9]{8}$/.test(raw.tag) ? raw.tag : ''; e.keys = text(raw.keys, (x) => /^[a-f0-9]{8}-[A-Za-z0-9_-]{8,31}$/.test(x), Infinity); e.bank = whole(raw.bank);
  e.log = (Array.isArray(raw.log) ? raw.log : []).filter((l) => Array.isArray(l) && l.length === 4 && typeof l[1] === 'string' && /^[a-z]{2,10}$/.test(l[1]) && l.every((x, i) => i === 1 || Number.isSafeInteger(x))).slice(-LOG).map((l) => [...l]); return e;
}

// ---- in and out: the only two ways -------------------------------------------------------------------------
const note = (s, why, coins, gems) => { const { log, day } = s.eco, l = log.at(-1); if (l && l[0] === day && l[1] === why) { l[2] += coins; l[3] += gems; } else log.push([day, why, coins, gems]); if (log.length > LOG) log.splice(0, log.length - LOG); };
/** What is not a number, or is less than nothing, is nothing. Returns what has really come in. */
export function put(s, { coins = 0, gems = 0 } = {}, why = 'other') { const c = whole(coins), g = whole(gems), was = [s.purse, s.gems]; s.purse = whole(s.purse + c); s.gems = whole(s.gems + g, 1e6); const out = { coins: s.purse - was[0], gems: s.gems - was[1] }; if (out.coins || out.gems) note(s, why, out.coins, out.gems); return out; }
/** All of it or nothing. True: it has been paid. */
export function pay(s, { coins = 0, gems = 0 } = {}, why = 'other') { const c = Math.ceil(coins), g = Math.ceil(gems); if (!(c >= 0 && g >= 0 && c + g > 0) || s.purse < c || s.gems < g) return false; s.purse -= c; s.gems -= g; s.eco.bank = Math.min(s.eco.bank, s.purse); note(s, why, 0 - c, 0 - g); return true; }

// ---- the days ---------------------------------------------------------------------------------------------------
/** The missions of a day, or of a week: one of each group, the same for everybody. */
export const tasks = (E, n) => E.groups.map((g, i) => g[(i === 2 ? n >> 1 : n) % g.length]);
/** Why this day does not begin. 'old': it is not later than the latest seen. 'date': it is so far from that one, or from the day this version was made if it is the first, that whoever plays is asked first whether it is right (sure: he has said yes); a phone with a wrong date for one evening would burn years. 'play': since the latest day began he has done nothing: a day is opened by
 *  a fight or by a training, of the day before or of now (doing), or somebody who moves the clock by one day at a time would take one present after the other without ever playing. '': it begins. */
export const shut = (e, day, { doing = false, sure = false } = {}) => (!(day > e.day) ? 'old' : !sure && (e.day ? day - e.day > FAR : day - MADE > YEAR) ? 'date' : !e.day ? '' : e.did || doing ? '' : 'play');
/** A new day begins: what was done and not taken yet is paid, and everything is counted again from nothing. scale: what ECO.scale says for his division. free(id): it can cost less this week. how: see shut(). Returns what has been paid, or null: no day has begun. */
export function roll(s, day, scale, free = () => false, how = {}) {
  const e = s.eco; if (shut(e, day, how)) return null; const got = { coins: 0, gems: 0 }, close = (E, b, n) => { for (const t of tasks(E, n)) if ((b.n[t[0]] || 0) >= t[1] && !b.done.includes(t[0])) { got.coins += t[2] * scale; got.gems += E.gems; } };
  if (e.day) close(ECO.day, e.d, e.day); const w = weekOf(day); if (w > e.week) { if (e.week) close(ECO.week, e.w, e.week); e.week = w; e.w = box(); const L = ECO.offer.of, at = (w * 5) % L.length; e.offer = [...L.slice(at), ...L.slice(0, at)].find(free) || ''; }
  e.day = day; e.did = 0; e.d = box(); e.clips = e.sold = 0; e.w.n.days = (e.w.n.days || 0) + 1; put(s, got, 'mission'); return got;
}
/** Something has been done: { fights: 1, dodged: 12 }. Before the first good day nothing is counted. */
export function tally(s, what) { const e = s.eco; if (!e.day) return; e.did = 1; for (const [k, v] of Object.entries(what)) { const n = whole(v, 1e4); if (n) for (const b of [e.d, e.w]) b.n[k] = (b.n[k] || 0) + n; } }

// ---- what can be taken ------------------------------------------------------------------------------------------------
/** Every reward there is, as it stands now. day: today; have(what): how many of what the goals count; div: 0 to 4; video: there is a network with videos; sure: he has said that this date is right. { id, kind: 'in', 'day', 'week', 'feat', 'double', 'video', what, n, of, ok: it can be taken now, done: it has been, coins, gems }. While a new day waits (shut()), the only line of the day is the access, with shut: 'play' or 'date'. */
export function claims(s, day, { have, div = 0, video = false, sure = false }) {
  const e = s.eco, k = ECO.scale[div] || 1, out = [], good = day > 0 && day === e.day, row = (id, kind, what, n, of, done, coins, gems, more) => out.push({ id, kind, what, n: Math.min(n, of), of, ok: !done && n >= of, done, coins, gems, ...more });
  if (good) {
    { const [c, g] = ECO.access[e.in % ECO.access.length], done = e.last === day, was = ECO.access[(e.in + 6) % 7]; row('in', 'in', 'in', 1, 1, done, (done ? was[0] : c) * k, done ? was[1] : g, { step: done ? (e.in + 6) % 7 : e.in % 7 }); }
    for (const [kind, b, n] of [['day', e.d, day], ['week', e.w, e.week]]) for (const [what, of, c] of tasks(ECO[kind], n)) row(`${kind}:${what}`, kind, what, b.n[what] || 0, of, b.done.includes(what), c * k, ECO[kind].gems);
  }
  else { const why = shut(e, day, { sure }); if (day && why && why !== 'old') { const [c, g] = ECO.access[e.in % ECO.access.length]; row('in', 'in', 'in', 0, 1, false, c * k, g, { step: e.in % 7, shut: why }); } }
  if (video && e.owed && !ECO.off.includes('double')) row('double', 'double', 'double', 1, 1, false, e.owed.n, 0); if (video && good && !ECO.off.includes('video')) row('video', 'video', 'video', 1, 1, e.clips >= ECO.video.day, 0, ECO.video.gems, { left: Math.max(0, ECO.video.day - e.clips) });
  for (const [id, [what, of, c, g]] of Object.entries(ECO.feats)) row(`feat:${id}`, 'feat', what, have(what), of, e.feats.includes(id), c, g); return out;
}
/** Takes one of them. A video ('double', 'video') is asked for only when the network has said that it was earned, and one that began before midnight is of the day that is open. Null: it is not there, not finished or taken already. */
export function claim(s, day, id, o) {
  const e = s.eco, x = claims(s, id === 'video' ? e.day : day, o).find((c) => c.id === id); if (!x?.ok) return null; const [kind, what] = id.split(':');
  if (kind === 'in') { e.in++; e.last = day; } else if (kind === 'day') e.d.done.push(what); else if (kind === 'week') e.w.done.push(what); else if (kind === 'feat') e.feats.push(what); else if (kind === 'double') e.owed = null; else e.clips++;
  return put(s, x, { in: 'access', day: 'mission', week: 'mission', feat: 'feat', double: 'double', video: 'video' }[kind]);
}
/** What has come from the account: list: [[key, cur, n]], as the server tells it. Every key once, for ever, and only those of this career. Returns what has come in now. */
export function arrive(s, list) {
  const e = s.eco, sum = { coins: 0, gems: 0 }; for (const [key, cur, n] of Array.isArray(list) ? list : []) { if (!e.tag || typeof key !== 'string' || !key.startsWith(`${e.tag}-`) || e.keys.includes(key) || !(cur in sum) || !(Number.isSafeInteger(n) && n > 0)) continue; const got = put(s, { [cur]: n }, 'account'); sum[cur] += got[cur]; if (cur === 'coins') e.bank += got.coins; e.keys.push(key); }
  return sum;
}
/** Another career, s, takes the place of this one, was. A copy of the same one keeps its name, and the account says again what that copy has not had. One that is really another gets what would stay if he had started again: the gems, and the coins that came from the account and are not spent;
 *  only from a career that has had something from there, and once: the keys go with them. True: something has gone. */
export function inherit(s, was) {
  const e = s.eco, o = was.eco; if (s.born && s.born === was.born) e.tag ||= o.tag; const more = o.keys.length > 0 && e.tag !== o.tag && !o.keys.some((k) => e.keys.includes(k)); if (more) { const got = put(s, { coins: Math.min(o.bank, was.purse), gems: was.gems }, 'account'); e.bank += got.coins; e.keys.push(...o.keys); } e.tag ||= o.tag; return more;
}
