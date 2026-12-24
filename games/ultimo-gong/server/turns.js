// One request on one account, from the account as it was to the account as it is: the same on a computer and on Cloudflare.
import { buy, dress, drop, finish, look, open, quote, start } from './training.js';

const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }; // every letter is looked at: how long it takes says nothing
/**
 * a: the account, or null. m: { op, id, hash: of the secret that came with it, body }. Returns { status, body, account: only if it has to be kept, lines: new ones of the ledger }.
 * It works on a copy: if something goes wrong half way the account is still what it was.
 */
export function act(a, m, now, C, rates, chance) {
  const { op, body } = m, no = (status, error) => ({ status, body: { error } }); let r = {};
  if (op === 'hello') { a = open(m.id, m.hash, now, C); dress(a, body); } else { if (!a || !same(a.hash, m.hash)) return no(401, 'auth'); if (!rates.ok(`c ${m.id}`, C.rate.account, now)) return no(429, 'busy'); a = structuredClone(a); }
  const had = op === 'hello' ? 0 : a.n;
  if (op === 'state') dress(a, body);
  if (op === 'start') { dress(a, body); r = start(a, now, body, { id: chance.id(), seed: chance.seed() }, C); }
  if (op === 'finish') r = finish(a, now, body, C);
  if (op === 'drop') r = drop(a, now, body, C);
  if (op === 'quote') { const q = quote(a, now, body.what, C); r = q.error ? q : { quote: q }; }
  if (op === 'buy') r = buy(a, now, body, C);
  return { status: r.error ? 409 : 200, body: { ...r, state: look(a, now, C) }, account: op === 'state' || op === 'quote' ? null : a, lines: a.ledger.filter((e) => e.n > had) };
}
