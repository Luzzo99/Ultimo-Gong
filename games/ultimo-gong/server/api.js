// The training sessions over HTTP: which requests are listened to, whose they are, and what is answered. The rules are in training.js; where the accounts
// are kept is somebody else's business (node.mjs on a computer, worker.js on Cloudflare). Every request is a POST of JSON to /t/something, with
// `Authorization: Bearer id.secret` for all of them but hello; every answer is JSON, { error: 'code' } when it is a no.
import { act } from './turns.js';

export const OPS = ['hello', 'state', 'start', 'finish', 'drop', 'quote', 'buy'];
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|gong\.localhost)(:\d+)?$/, TOKEN = /^Bearer ([a-f0-9]{24})\.([a-f0-9]{48})$/;

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Where chance comes from: never from the phone. */
export const CHANCE = { id: () => hex(12), secret: () => hex(24), seed: () => crypto.getRandomValues(new Uint32Array(1))[0] };
export const digest = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');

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
 * A request without an origin does not come from a page: it is up to its token.
 */
export function gate({ method, path, origin, auth }, C, local = false) {
  const known = origin && (C.origins.includes(origin) || (local && LOCAL.test(origin))), cors = known ? { 'access-control-allow-origin': origin, vary: 'Origin' } : { vary: 'Origin' }, op = path.slice(3);
  if (!path.startsWith('/t/') || !OPS.includes(op)) return { answer: reply(404, { error: 'path' }, cors) }; if (origin && !known) return { answer: reply(403, { error: 'origin' }, cors) };
  if (method === 'OPTIONS') return { answer: reply(204, null, { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' }) };
  if (method !== 'POST') return { answer: reply(405, { error: 'method' }, cors) }; const w = TOKEN.exec(auth || '');
  if (op !== 'hello' && !w) return { answer: reply(401, { error: 'auth' }, cors) }; return { op, id: w?.[1], secret: w?.[2], cors };
}
/** The body of a request, or null if it is not an object. */
export function parse(text) { if (!text) return {}; let b; try { b = JSON.parse(text); } catch { return null; } return b && typeof b === 'object' && !Array.isArray(b) ? b : null; }

/** The whole way of a request where the accounts are at hand: on a computer, and in the tests. store: { get(id), put(account, lines) }. */
export class Api {
  constructor({ store, config, now = Date.now, chance = CHANCE, local = true, log = () => {} }) { Object.assign(this, { store, C: config, now, chance, local, log, rates: new Rates() }); }
  /** r: { method, path, origin, auth, ip }, read: gives the body as text, or null if it is too long. */
  async answer(r, read) {
    const g = gate(r, this.C, this.local); if (g.answer) return g.answer; const { op, cors } = g, R = this.C.rate, now = this.now(), no = (status, error) => reply(status, { error }, cors);
    try {
      if (!this.rates.ok(`a ${r.ip}`, R.address, now) || (op === 'hello' && !this.rates.ok(`h ${r.ip}`, R.hello, now, 3600000))) return no(429, 'busy');
      const text = await read(); if (text === null) return no(413, 'size'); const body = parse(text); if (!body) return no(400, 'json');
      const id = op === 'hello' ? this.chance.id() : g.id, secret = op === 'hello' ? this.chance.secret() : g.secret, hash = await digest(secret);
      // From here to put() nothing waits: two requests for the same account cannot get in each other's way.
      const out = act(op === 'hello' ? null : this.store.get(id), { op, id, hash, body }, this.now(), this.C, this.rates, this.chance);
      if (out.account) this.store.put(out.account, out.lines); if (op === 'hello' && out.status === 200) out.body.token = `${id}.${secret}`; return reply(out.status, out.body, cors);
    } catch (e) { this.log('error', op, e); return no(500, 'server'); }
  }
}
