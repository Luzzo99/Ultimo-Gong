// The account online over HTTP, training sessions and shop: which requests are listened to, whose they are, and what is answered. The rules are in training.js and shop.js; where the accounts
// are kept is somebody else's business (node.mjs on a computer, worker.js on Cloudflare). Every request is a POST of JSON to /t/something, with
// `Authorization: Bearer id.secret` for all of them but hello; every answer is JSON, { error: 'code' } when it is a no.
//
// What is asked → what is answered, besides `state`, that comes with nearly all of them (look() in training.js and shopLook() in shop.js). Money is in cents, time in milliseconds from the answer.
//   hello, state {boxer, south} → {} · start {kind, level, rules} → { ticket, again? } · finish {ticket, tape, seen} → { result: { …, coins, goals: [{ id, coins, gems }] }, again? } · drop {ticket} → { kept }
//   shop → { wares: { id: { coins?, gems?, eur?, was?: { coins, gems }, until?, left?: [pieces he has not got, [] when it is all his], worth?: cents, of what is not sold for money } }, gems: [packs], coins: [packs], pay: null or { kind } }
//   quote {what, with, who?: for a kit} → { quote: { what, with, price, was?, until?, have, after, why, left?, who?, before?, now? } }, or for 'session' and 'fast' the one of training.js · buy {what, with, key, price} → { bought: { what, with, coins or gems, got: [ids] }, again? }
//   video {for?: 'goals', 'train' or 'session'} → { video: { id } }, before one is watched · watched {id} → { coins, or session: 1; again? }
//   wear {slot, id} · {slot: 'kit', who, id} · {slot: 'pupil', id} → {}
//   order {what, key, price, ok: true} → { order, go: what the phone has to do to pay, again? } · receipt {receipt} → { order, got: { ids?, gems?, coins? }, again? } · restore {receipts?} → { got: [orders], known } · testpay {order, how} → { receipt: or null }, only where PAY=prova
// `what` of a movement (state.moves): welcome, grant, train, goal, video, session, fast, buy, paid, pack, swap (gems instead of something he had already), refund, unrefund.
import { digest, notice, way } from './pay.js';
import { act } from './turns.js';

export { digest };
export const OPS = ['hello', 'state', 'start', 'finish', 'drop', 'quote', 'buy', 'shop', 'wear', 'order', 'receipt', 'restore', 'video', 'watched'];
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|gong\.localhost)(:\d+)?$/, TOKEN = /^Bearer ([a-f0-9]{24})\.([a-f0-9]{48})$/;

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Where chance comes from: never from the phone. */
export const CHANCE = { id: () => hex(12), secret: () => hex(24), seed: () => crypto.getRandomValues(new Uint32Array(1))[0], ref: () => crypto.randomUUID() };

/** How many times in a while: kept in memory, a window at a time. */
export class Rates {
  constructor() { this.m = new Map(); }
  /** One more from this key. false: too many. */
  ok(key, most, now, ms = 60000) {
    if (this.m.size > 5000) for (const [k, w] of this.m) if (now >= w.to) this.m.delete(k);
    let w = this.m.get(key); if (!w || now >= w.to || now < w.to - ms) this.m.set(key, (w = { n: 0, to: now + ms })); return ++w.n <= most;
  }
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
/** The body of a request, or null if it is not an object. */
export function parse(text) { if (!text) return {}; let b; try { b = JSON.parse(text); } catch { return null; } return b && typeof b === 'object' && !Array.isArray(b) ? b : null; }

/** The whole way of a request where the accounts are at hand: on a computer, and in the tests. store: { get(id), put(account, lines), who(ref) }; banks: who takes money, by id (pay.js); extra: operations of this server only. */
export class Api {
  constructor({ store, config, now = Date.now, chance = CHANCE, local = true, log = () => {}, banks = {}, extra = [] }) { Object.assign(this, { store, C: config, now, chance, local, log, banks, extra, rates: new Rates() }); }
  /** One message to one account. From get() to put() nothing waits: two requests for the same account cannot get in each other's way. */
  tell(m) { const out = act(m.op === 'hello' ? null : this.store.get(m.id), m, this.now(), this.C, this.rates, this.chance); if (out.account) this.store.put(out.account, out.lines); return out; }
  /** What a provider says by itself, of a payment or of a refund. A function and not an address: nobody can call it from outside. */
  async notice(bank, text, headers = {}) { return Object.hasOwn(this.banks, bank) ? notice(this.banks[bank], text, headers, (ref) => this.store.who(ref), (m) => this.tell(m)) : []; }
  /** r: { method, path, origin, auth, ip }, read: gives the body as text, or null if it is too long. */
  async answer(r, read) {
    const g = gate(r, this.C, this.local, this.extra); if (g.answer) return g.answer; const { op, cors } = g, R = this.C.rate, now = this.now(), no = (status, error) => reply(status, { error }, cors);
    try {
      if (!this.rates.ok(`a ${r.ip}`, R.address, now) || (op === 'hello' && !this.rates.ok(`h ${r.ip}`, R.hello, now, 3600000))) return no(429, 'busy');
      const text = await read(); if (text === null) return no(413, 'size'); const body = parse(text); if (!body) return no(400, 'json');
      const id = op === 'hello' ? this.chance.id() : g.id, secret = op === 'hello' ? this.chance.secret() : g.secret, hash = await digest(secret);
      const out = await way({ op, id, hash, body }, r.origin, this.banks, this.C, (m) => this.tell(m)); if (op === 'hello' && out.status === 200) out.body.token = `${id}.${secret}`; return reply(out.status, out.body, cors);
    } catch (e) { this.log('error', op, e); return no(500, 'server'); }
  }
}
