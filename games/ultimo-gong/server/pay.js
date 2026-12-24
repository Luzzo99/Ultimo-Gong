// Real money, seen from the server: whoever takes it is a provider, and this is all that the game asks of one. There is none yet: PROVIDERS is empty, CONFIG.sells too, and then nobody anywhere speaks of euros.
//
// A provider: { id, live: false for one that only pretends, priced: its proofs say how much was paid (a shop of apps sells at its own prices, in its own currencies, and only the thing counts),
//   open(order) → what the phone needs to pay it, verify(text, headers) → [proofs], none if it is not something of his, list(ref) → [texts of the payments of that customer], done(proof): it has been delivered }.
// A proof: { provider, live, tx, kind: 'paid', 'refund' or 'unrefund', sku: what was sold, order: or null if it does not know, ref: the customer, cents, currency: or null,
//   seq: a number, or null, that grows with every change of the same payment (the time of the notice, for the real ones): an old notice shown again, of a refund that was then undone or the other way round, changes nothing }.
// One that cannot be reached throws; one that says no answers with nothing.
//
// The way of a payment: the account says who is asking; the provider is heard OUTSIDE the account, that in the meantime goes on living; what it has said goes in on the account as it is by then, next to the body of the
// request and never in it; it is written; and only after that the provider is told that it is delivered. Every step can be done twice.
import { no } from './ledger.js';

export const digest = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const PROVIDERS = {};
/** Who takes the money for the pages of this origin, or null. Where the game is published today selling is not allowed, whatever the configuration says. C.trial: the provider that pretends, on a computer of one's own. */
export function sells(C, banks, origin) { const o = origin || '', id = Object.hasOwn(C.sells, o) ? C.sells[o] : C.trial || ''; return id && !/(^|[./])github\.io(:\d+)?$/i.test(o) && Object.hasOwn(banks, id) ? banks[id] : null; }

const LONG = 20000, MANY = 20; // letters of a receipt, receipts in one request
/** What a provider says of a text, with the digest that each payment is known by. What does not hold together is as if it had not been said. */
async function hear(bank, text, headers = {}) {
  if (typeof text !== 'string' || !text || text.length > LONG) return []; const l = []; for (const p of (await bank.verify(text, headers)) || []) {
    const { tx, kind, sku, ref, order = null, cents = null, currency = null, seq = null } = p; if (![tx, sku, ref].every((x) => typeof x === 'string' && x) || !['paid', 'refund', 'unrefund'].includes(kind) || (bank.priced && (!Number.isInteger(cents) || !currency))) continue;
    l.push({ provider: bank.id, live: bank.live === true && p.live === true, tx, kind, sku, ref, order, cents: bank.priced ? cents : null, currency: bank.priced ? currency : null, seq: Number.isFinite(seq) ? seq : null, k: await digest(`${bank.id}:${tx}`) });
  } return l;
}
/** What has been said goes into the account, a few at a time, and is written; then the provider is told that it is delivered, and if it does not hear it will be told again the next time. Returns { out: the last answer of the account, results: one for each proof }. */
async function enter(id, bank, proofs, tell) {
  const results = []; let out = null; for (let i = 0; i < proofs.length; i += MANY) {
    const part = proofs.slice(i, i + MANY); out = await tell({ op: 'settle', id, body: {}, pay: null, proofs: part }); const l = out.body.results || part.map(() => no(out.body.error)); results.push(...l);
    for (const [j, r] of l.entries()) if (!r.error) try { await bank.done?.(part[j]); } catch { /* next time */ }
  } return { out, results };
}
const refuse = (out, error, status = 409) => ({ status, body: { error, state: out.body.state } });
/** The answer to who is asking, with the account as it is after what has gone in. */
const after = (who, out) => ({ ...(out || who).body.state, pay: who.body.state.pay });

const WAYS = {
  async order(m, bank, banks, tell) {
    const out = await tell(m), { inner } = out.body; if (out.body.error || !inner) return out; let go = null; if (inner.order.state === 'open') try { const { id, what, name, cents, currency, ref } = inner.order; go = await bank.open({ id, what, name, cents, currency, ref }); } catch { return refuse(out, 'unreachable', 503); } // the order is there, and asked again it is the same
    out.body = { order: out.body.order, ...(out.body.again && { again: true }), go: go ?? null, state: out.body.state }; return out;
  },
  async receipt(m, bank, banks, tell) {
    const who = await tell({ ...m, op: 'auth' }); if (who.body.error) return who; if (!bank) return refuse(who, 'pay'); let l; try { l = await hear(bank, m.body.receipt); } catch { return refuse(who, 'unreachable', 503); } if (!l.length) return refuse(who, 'receipt');
    const { out, results } = await enter(m.id, bank, l, tell), r = results.find((x) => !x.error); return { status: r ? 200 : 409, body: { ...(r ? { order: r.order, got: r.got, ...(r.again && { again: true }) } : { error: results[0].error }), state: after(who, out) } };
  },
  /** Everything that this customer has paid, wherever he did, and the receipts that he brings: only what is missing is given. */
  async restore(m, bank, banks, tell) {
    const who = await tell({ ...m, op: 'auth' }); if (who.body.error) return who; const all = Object.values(banks), { ref } = who.body.inner, own = Array.isArray(m.body.receipts) ? m.body.receipts.slice(0, MANY) : []; if (!all.length) return refuse(who, 'pay'); const results = []; let last = null;
    for (const b of all) { const l = []; try { for (const text of [...(ref ? await b.list(ref) : []), ...own]) l.push(...(await hear(b, text))); } catch { return refuse(who, 'unreachable', 503); } const { out, results: r } = await enter(m.id, b, l, tell); if (out) last = out; results.push(...r); }
    const good = results.filter((r) => !r.error), state = after(who, last); if (own.length && !good.length) return { status: 409, body: { error: results[0]?.error || 'receipt', state } }; return { status: 200, body: { got: good.filter((r) => !r.again && r.order.state === 'paid').map((r) => r.order), known: good.filter((r) => r.again).length, state } };
  },
  /** Only where there is a provider that pretends: what somebody would do on its page. A refund goes the way that a real one goes, from the provider to the server, without waiting for the phone. */
  async testpay(m, bank, banks, tell) {
    const who = await tell({ ...m, op: 'auth' }); if (who.body.error) return who; if (!bank?.play) return refuse(who, 'pay'); const x = who.body.inner.orders.find((o) => o.id === m.body.order), r = x && bank.play(m.body.how, x); if (!r) return refuse(who, 'what');
    const { out } = r.notice ? await enter(m.id, bank, await hear(bank, r.receipt), tell) : {}; return { status: 200, body: { receipt: r.receipt, state: after(who, out) } };
  },
};
/**
 * A request, from the gate to its answer, wherever the accounts are. m: { op, id, hash, body }; tell: one message to the account of m.id, one at a time and with nothing in between: { status, body }. In body.inner there is what
 * is good for here only, and it never leaves.
 */
export async function way(m, origin, banks, C, tell) {
  const bank = sells(C, banks, origin), msg = { ...m, pay: bank ? { kind: bank.id } : null }, out = await (Object.hasOwn(WAYS, m.op) ? WAYS[m.op](msg, bank, banks, tell) : tell(msg)); const { inner, ...body } = out.body; return { ...out, body };
}
/** What a provider says by itself, without a phone in between: a refund, a payment that has taken days. find: the account of a customer. There is no address for it yet: the ones for the real shops are phase 8. */
export async function notice(bank, text, headers, find, tell) {
  const l = await hear(bank, text, headers), out = []; for (const p of l) { const id = await find(p.ref); if (!id) { out.push(no('other')); continue; } out.push(...(await enter(id, bank, [p], tell)).results); } return out;
}
