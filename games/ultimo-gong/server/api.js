// The account online over HTTP, training sessions and shop: which requests are listened to, whose they are, and what is answered. The rules are in training.js and shop.js; where the accounts
// are kept is somebody else's business (node.mjs on a computer, worker.js on Cloudflare). Every request is a POST of JSON to /t/something, with
// `Authorization: Bearer id.secret` for all of them but hello; every answer is JSON, { error: 'code' } when it is a no.
//
// What is asked → what is answered, besides `state`, that comes with nearly all of them (look() in training.js and shopLook() in shop.js). Money is in cents, time in milliseconds from the answer.
//   hello, state {boxer, south} → {} · start {kind, level, rules} → { ticket, again? } · finish {ticket, tape, seen} → { result: { …, coins, goals: [{ id, coins, gems }] }, again? } · drop {ticket} → { kept }
//   shop → { wares: { id: { coins?, gems?, eur?, was?: { coins, gems }, until?, left?: [pieces he has not got, [] when it is all his], worth?: cents, of what is not sold for money } }, gems: [packs], coins: [packs], pay: null or { kind } }
//   quote {what, with, who?: for a kit} → { quote: { what, with, price, was?, until?, have, after, why, left?, who?, before?, now? } }, or for 'session' and 'fast' the one of training.js · buy {what, with, key, price} → { bought: { what, with, coins or gems, got: [ids] }, again? }
//   video {for?: 'goals', 'train' or 'session'} → { video: { id, data: what goes with it to who shows it } }, before one is watched · watched {id} → { coins, or session: 1; again? }; in the apps it is 'wait' until Google has said that it was seen
//   export → { data: { made, account, ledger } } · erase {sure: true} → { erased: true }, and nothing is left
//   carry {key, cur: 'coins' or 'gems', n} → { carried: { cur, n }, again? }: what was bought and not used goes to the career on the phone, once for each key: its Monete ('coins') or gems. state.bought says how many can, state.carried which have gone: [[key, cur, n]]
//   wear {slot, id} · {slot: 'kit', who, id} · {slot: 'pupil', id} → {}
//   order {what, key, price, ok: true} → { order, go: what the phone has to do to pay, again? } · receipt {receipt} → { order, got: { ids?, gems?, monete? }, again? }, or 202 with { pending: true, order } when it is still to be paid · restore {receipts?} → { got: [orders], known, down?: shops that did not answer, rest?: receipts not looked at yet } · testpay {order, how} → { receipt: or null }, only where PAY=prova
// In an app `go` is { store: 'apple' or 'google', product, account }. The addresses that are not of an account, /config, /n/… and /ads/ssv, are in doors.js.
// `what` of a movement (state.moves): welcome, grant, train, goal, video, session, fast, buy, paid, pack, swap (gems instead of something he had already), carry, refund, unrefund.
import { open } from './doors.js';
import { linked } from './links.js';
import { digest, notice, sweep, way } from './pay.js';
import { act } from './turns.js';

export { digest };
export const OPS = ['hello', 'state', 'start', 'finish', 'drop', 'quote', 'buy', 'shop', 'wear', 'carry', 'order', 'receipt', 'restore', 'video', 'watched', 'export', 'erase'];
/** Those that bring receipts: they have a limit of their own, because to read some of them a shop has to be asked, and a shop answers only so many times a minute, to everybody. */
export const PAPERS = ['receipt', 'restore'];
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|gong\.localhost)(:\d+)?$/, TOKEN = /^Bearer ([a-f0-9]{24})\.([a-f0-9]{48})$/;

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Where chance comes from: never from the phone. */
export const CHANCE = { id: () => hex(12), secret: () => hex(24), seed: () => crypto.getRandomValues(new Uint32Array(1))[0], ref: () => crypto.randomUUID() };

/** How many times in a while: kept in memory, a window at a time. */
export class Rates {
  constructor() { this.m = new Map(); }
  /** One more from this key. false: too many. most: undefined, there is no limit. */
  ok(key, most = Infinity, now, ms = 60000) {
    if (this.m.size > 5000) for (const [k, w] of this.m) if (now >= w.to) this.m.delete(k);
    let w = this.m.get(key); if (!w || now >= w.to || now < w.to - ms) this.m.set(key, (w = { n: 0, to: now + ms })); return ++w.n <= most;
  }
}

/** Whose an address is. A line at home has as many as it wants with IPv6, 2^64: what they have in common is the first half, and it is that one that is counted. */
export function house(ip) {
  if (!ip?.includes(':')) return ip || ''; const old = /^::ffff:([\d.]+)$/i.exec(ip); if (old) return old[1]; const [a, b] = ip.toLowerCase().split('::').map((x) => x.split(':').filter(Boolean));
  return [...a, ...(b ? Array(Math.max(0, 8 - a.length - b.length)).fill('0') : []), ...(b || [])].slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':');
}

/** An answer, ready for whoever has to send it. */
export const reply = (status, body, headers = {}) => ({ status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }, text: body === null ? '' : JSON.stringify(body) });
/**
 * The first look at a request, before its body is read: { answer } if there is nothing more to do, or { op, id, secret, cors }. local: pages on this same computer may call too.
 * A request without an origin does not come from a page: it is up to its token. extra: operations that only this server has.
 */
export function gate({ method, path, origin, auth }, C, local = false, extra = []) {
  const known = origin && (C.origins.includes(origin) || (local && LOCAL.test(origin))), cors = known ? { 'access-control-allow-origin': origin, vary: 'Origin' } : { vary: 'Origin' }, op = path.slice(3);
  if (!path.startsWith('/t/') || !(OPS.includes(op) || extra.includes(op))) return { answer: reply(404, { error: 'path' }, cors) }; if (origin && !known) return { answer: reply(403, { error: 'origin' }, cors) };
  if (method === 'OPTIONS') return { answer: reply(204, null, { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' }) };
  if (method !== 'POST') return { answer: reply(405, { error: 'method' }, cors) }; const w = TOKEN.exec(auth || '');
  if (op !== 'hello' && !w) return { answer: reply(401, { error: 'auth' }, cors) }; return { op, id: w?.[1], secret: w?.[2], cors };
}
/** The text of a request of the web, or null if it has more than `most` bytes: what comes after is not even waited for, whatever its Content-Length says. */
export async function take(request, most) {
  if (+request.headers.get('Content-Length') > most) return null; const r = request.body?.getReader(), all = []; if (!r) return ''; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > most) { r.cancel().catch(() => {}); return null; } all.push(value); }
  const out = new Uint8Array(n); let i = 0; for (const b of all) { out.set(b, i); i += b.length; } return new TextDecoder().decode(out);
}
/** The body of a request, or null if it is not an object. */
export function parse(text) { if (!text) return {}; let b; try { b = JSON.parse(text); } catch { return null; } return b && typeof b === 'object' && !Array.isArray(b) ? b : null; }

/** The whole way of a request where the accounts are at hand: on a computer, and in the tests. store: { get(id), put(account, lines), ledger(id), drop(id), who(ref), link(name, message, now) }; banks: who takes money, by id (pay.js); ssv: who reads the videos that Google has signed, or null; live: numbers put over the configuration, or null; boss: the key of the owner (doors.js); extra: operations of this server only. */
export class Api {
  constructor({ store, config, now = Date.now, chance = CHANCE, local = true, log = () => {}, banks = {}, ssv = null, live = null, boss = '', extra = [] }) { Object.assign(this, { store, C: config, now, chance, local, log, banks, ssv, live, boss, extra, rates: new Rates(), links: linked(async (name, m) => store.link(name, m, this.now())) }); }
  /** One message to one account. From get() to put() nothing waits: two requests for the same account cannot get in each other's way. */
  tell(m) {
    const out = act(m.op === 'hello' ? null : this.store.get(m.id), m, this.now(), this.C, this.rates, this.chance); if (out.note) this.log(out.note, m.id); if (out.erase) this.store.drop(m.id);
    if (out.account) this.store.put(out.account, out.lines); if (out.body.data) out.body.data.ledger = this.store.ledger(m.id); return out;
  }
  get way() { return { C: this.C, banks: this.banks, links: this.links, log: this.log, now: this.now, tell: (m) => this.tell(m) }; }
  /** What a provider says by itself, of a payment or of a refund. */
  async notice(bank, text, headers = {}) { return Object.hasOwn(this.banks, bank) ? notice(this.banks[bank], text, headers, this.way) : []; }
  sweep() { return sweep(this.way); }
  /** The addresses that are not of an account (doors.js), or null if it is none of them. */
  async other(r, read) { if (this.live) this.C = (await this.live.get()).C; return open(r, read, { ...this.way, ssv: this.ssv, boss: this.boss }); }
  /** r: { method, path, origin, auth, ip }, read: gives the body as text, or null if it is too long. */
  async answer(r, read) {
    const g = gate(r, this.C, this.local, this.extra); if (g.answer) return g.answer; if (this.live) this.C = (await this.live.get()).C; const { op, cors } = g, R = this.C.rate, now = this.now(), ip = house(r.ip), no = (status, error) => reply(status, { error }, cors);
    try {
      if (!this.rates.ok(`a ${ip}`, R.address, now) || (op === 'hello' && !this.rates.ok(`h ${ip}`, R.hello, now, 3600000)) || (PAPERS.includes(op) && !this.rates.ok(`p ${ip}`, R.papers, now))) return no(429, 'busy');
      const text = await read(); if (text === null) return no(413, 'size'); const body = parse(text); if (!body) return no(400, 'json');
      const id = op === 'hello' ? this.chance.id() : g.id, secret = op === 'hello' ? this.chance.secret() : g.secret, hash = await digest(secret);
      const out = await way({ op, id, hash, body }, r.origin, this.way); if (op === 'hello' && out.status === 200) out.body.token = `${id}.${secret}`; return reply(out.status, out.body, cors);
    } catch (e) { this.log('error', op, e); return no(500, 'server'); }
  }
}
