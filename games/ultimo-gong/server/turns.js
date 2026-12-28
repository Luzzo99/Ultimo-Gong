// One request on one account, from the account as it was to the account as it is: the same on a computer and on Cloudflare.
import { carry, no as no_, trim, upgrade } from './ledger.js';
import { buyWare, clip, order, quoteWare, release, seen, settle, shelf, shopLook, video, watched, wear } from './shop.js';
import { buy, dress, drop, finish, look, open, quote, start } from './training.js';

const READS = ['state', 'quote', 'shop', 'auth', 'export']; // they change nothing: nothing is written
const OURS = ['settle', 'clip', 'release']; // nobody can ask for these from outside: they are answered for by who has signed, not by a secret
const SHUT = { order: 'shop', buy: 'shop', video: 'ads' }; // what a switch of the configuration stops: only what is new, never what somebody has already paid, watched or begun

const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }; // every letter is looked at: how long it takes says nothing
/**
 * a: the account, or null. m: { op, id, hash: of the secret that came with it, body: what the phone says; pay: { kind } of who takes the money for its page, or null; proofs: what a provider has said }, and only the body comes from the phone. Some operations are the
 * server's own and have no address: auth, who is asking, and settle, what has been paid, that is answered for by the proofs and not by a secret; and so clip, a video that Google says has been watched, and release, a payment that goes to another account of its
 * customer. m.ref: what the account is called where money is taken, for the ones that have no such name yet; m.app: the page is inside one of the apps. Returns { status, body, account: only if it has to be kept, lines: new ones of the ledger, erase: it has to go,
 * note: something for the log }; body.inner stays in the server (pay.js).
 * It works on a copy: if something goes wrong half way the account is still what it was.
 */
export function act(a, m, now, C, rates, chance) {
  const { op, body, pay = null } = m, no = (status, error) => ({ status, body: { error } }); let r = {};
  if (op === 'hello') { a = open(m.id, m.hash, now, C); dress(a, body); } else { const ours = OURS.includes(op) || m.office === true; if (!a || (!ours && !same(a.hash, m.hash))) return no(401, 'auth'); if (!ours && !rates.ok(`c ${m.id}`, C.rate.account, now)) return no(429, 'busy'); a = upgrade(structuredClone(a)); }
  a.ref ||= m.ref || '';
  const had = op === 'hello' ? 0 : a.n, own = typeof body.what === 'string' && Object.hasOwn(C.shop, body.what); // a session, or faster ones: the rest is on the shelves
  if (op === 'erase' && body.sure === true) return { status: 200, body: { erased: true, inner: { ref: a.ref, paid: Object.entries(a.txs).filter(([k]) => !k.startsWith('grant:')).map(([k, t]) => ({ k, sku: a.orders.find((x) => x.id === t.order)?.what, void: t.state === 'refunded' })) } }, account: null, lines: [], erase: true };
  const shut = Object.hasOwn(SHUT, op) && C.stop?.[SHUT[op]] === true; if (shut) r = no_('stop'); if (op === 'erase') r = no_('sure');
  if (op === 'export') { const { hash, ...all } = a; r = { data: { made: new Date(a.clock).toISOString(), account: all, ledger: a.ledger } }; } // whoever keeps the accounts puts the whole ledger in the place of the last lines
  if (op === 'state') dress(a, body);
  if (op === 'start') { dress(a, body); r = start(a, now, body, { id: chance.id(), seed: chance.seed() }, C); }
  if (op === 'finish') r = finish(a, now, body, C);
  if (op === 'drop') r = drop(a, now, body, C);
  if (op === 'quote') { const q = own ? quote(a, now, body.what, C) : quoteWare(a, now, body, C); r = q.error ? q : { quote: q }; }
  if (op === 'buy' && !shut) r = (own ? buy : buyWare)(a, now, body, C);
  if (op === 'carry') r = carry(a, now, body);
  if (op === 'shop') r = shelf(a, now, C, pay);
  if (op === 'wear') r = wear(a, now, body, C);
  if (op === 'video' && !shut) r = video(a, now, chance.id(), C, body.for);
  if (op === 'watched') r = watched(a, now, body, C, m.app === true);
  if (op === 'order' && !shut) { r = order(a, now, body, pay, { id: chance.id(), ref: chance.ref() }, C); if (r.order) r = { ...r, order: seen(a, r.order), inner: { order: r.order } }; }
  if (op === 'auth') { let asks = 0; while (asks < (m.asks || 0) && rates.ok(`q ${m.id}`, C.rate.asks, now)) asks++; r = { inner: { ref: a.ref, orders: a.orders, own: Object.keys(a.own), ...(m.asks && { asks }) } }; } // asks: how many questions to the shops he can have now
  if (op === 'clip') r = clip(a, now, m.clip, C);
  if (op === 'release') r = release(a, now, m.k, m.look === true, C, m.turn);
  if (op === 'settle') r = { results: m.proofs.map((p) => { const x = settle(a, now, p, C); return x.error ? x : { ...x, is: a.txs[p.k]?.state }; }) }; // is: how the payment is now
  const { note, ...said } = r, state = { ...look(a, now, C), ...shopLook(a, C, pay) }, lines = a.ledger.filter((e) => e.n > had); return { status: r.error ? 409 : 200, body: { ...said, state }, account: READS.includes(op) || m.look === true ? null : trim(a), lines, ...(note && { note }) };
}
