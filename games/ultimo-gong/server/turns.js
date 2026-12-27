// One request on one account, from the account as it was to the account as it is: the same on a computer and on Cloudflare.
import { trim, upgrade } from './ledger.js';
import { buyWare, order, quoteWare, seen, settle, shelf, shopLook, video, watched, wear } from './shop.js';
import { buy, dress, drop, finish, look, open, quote, start } from './training.js';

const READS = ['state', 'quote', 'shop', 'auth']; // they change nothing: nothing is written

const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }; // every letter is looked at: how long it takes says nothing
/**
 * a: the account, or null. m: { op, id, hash: of the secret that came with it, body: what the phone says; pay: { kind } of who takes the money for its page, or null; proofs: what a provider has said }, and only the body comes from the phone. Two operations are the
 * server's own and have no address: auth, who is asking, and settle, what has been paid, that is answered for by the proofs and not by a secret. Returns { status, body, account: only if it has to be kept, lines: new ones of the ledger }; body.inner stays in the server (pay.js).
 * It works on a copy: if something goes wrong half way the account is still what it was.
 */
export function act(a, m, now, C, rates, chance) {
  const { op, body, pay = null } = m, no = (status, error) => ({ status, body: { error } }); let r = {};
  if (op === 'hello') { a = open(m.id, m.hash, now, C); dress(a, body); } else { if (!a || (op !== 'settle' && !same(a.hash, m.hash))) return no(401, 'auth'); if (op !== 'settle' && !rates.ok(`c ${m.id}`, C.rate.account, now)) return no(429, 'busy'); a = upgrade(structuredClone(a)); }
  const had = op === 'hello' ? 0 : a.n, own = typeof body.what === 'string' && Object.hasOwn(C.shop, body.what); // a session, or faster ones: the rest is on the shelves
  if (op === 'state') dress(a, body);
  if (op === 'start') { dress(a, body); r = start(a, now, body, { id: chance.id(), seed: chance.seed() }, C); }
  if (op === 'finish') r = finish(a, now, body, C);
  if (op === 'drop') r = drop(a, now, body, C);
  if (op === 'quote') { const q = own ? quote(a, now, body.what, C) : quoteWare(a, now, body, C); r = q.error ? q : { quote: q }; }
  if (op === 'buy') r = (own ? buy : buyWare)(a, now, body, C);
  if (op === 'shop') r = shelf(a, now, C, pay);
  if (op === 'wear') r = wear(a, now, body, C);
  if (op === 'video') r = video(a, now, chance.id(), C, body.for);
  if (op === 'watched') r = watched(a, now, body, C);
  if (op === 'order') { r = order(a, now, body, pay, { id: chance.id(), ref: chance.ref() }, C); if (r.order) r = { ...r, order: seen(a, r.order), inner: { order: r.order } }; }
  if (op === 'auth') r = { inner: { ref: a.ref, orders: a.orders } };
  if (op === 'settle') r = { results: m.proofs.map((p) => settle(a, now, p, C)) };
  const state = { ...look(a, now, C), ...shopLook(a, C, pay) }, lines = a.ledger.filter((e) => e.n > had); return { status: r.error ? 409 : 200, body: { ...r, state }, account: READS.includes(op) ? null : trim(a), lines };
}
