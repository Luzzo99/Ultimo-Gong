// Real money, seen from the server: whoever takes it is a provider, and this is all that the game asks of one. PROVIDERS is empty and CONFIG.sells too: the shops of the apps come in only where their keys are (banks.js), and where there is
// none nobody ever speaks of euros.
//
// A provider: { id, live: false for one that only pretends, priced: its proofs say how much was paid (a shop of apps sells at its own prices, in its own currencies, and only the thing counts),
//   open(order) → what the phone needs to pay it, verify(text, headers) → [proofs], [] if there is nothing to do, null if it is not something of his, list(ref) → [texts of the payments of that customer], done(proof): it has been delivered,
//   again(proof) → a text that verify() will read, where done() has to be tried until it is heard; asks(text) → whether to read it he has to be asked, and only so many times a minute; sweep(since, rest): [proofs] at a time, of what it had to
//   say and nobody has heard: what there was no time for he writes in rest, and finds it there the next time }.
// A proof: { provider, live, tx, kind: 'paid', 'refund', 'unrefund' or 'pending', sku: what was sold, order: or null if it does not know, ref: the customer, or null when it was bought outside the game, cents, currency: or null,
//   seq: a number, or null, that grows with every change of the same payment (the time of the notice, for the real ones): an old notice shown again, of a refund that was then undone or the other way round, changes nothing,
//   due: done() is still waited for }.
// One that cannot be reached throws; one that says no answers with nothing.
//
// The way of a payment: the account says who is asking; the provider is heard OUTSIDE the account, that in the meantime goes on living; what it has said goes in on the account as it is by then, next to the body of the
// request and never in it; it is written; and only after that the provider is told that it is delivered. Every step can be done twice.
//
// The shops of the apps sell also when nobody here is waiting, and to whoever then changes phone: for them there is the index (links.js), that says whose a payment is. One of a customer that is known goes to him, whoever brings it; one
// without a name, or in the name of an account that is not there any more, to the first who brings it; and what is for ever, not Coins and not gems, follows whoever asks for his purchases back to a new account, that takes it from the old one, a few times a year.
import { NONE } from './links.js';
import { no } from './ledger.js';
import { lasting, pieces } from './shop.js';

export const digest = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const PROVIDERS = {};
/** What an account is called where the money is taken: always the same, and it says nothing to whoever does not know the account already. */
export const refOf = async (id) => { const h = await digest(`oath-ref:${id}`); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`; };
/** Whether a page is inside one of the apps. An origin proves nothing: it only says which shop is asked. */
export const inApp = (C, origin) => Object.hasOwn(C.apps || {}, origin || '');
/** Who takes the money for the pages of this origin, or null. Where the game is published today selling is not allowed, whatever the configuration says. C.trial: the provider that pretends, on a computer of one's own. */
export function sells(C, banks, origin) { const o = origin || '', app = inApp(C, o) && Object.hasOwn(banks, C.apps[o]) ? C.apps[o] : '', id = Object.hasOwn(C.sells, o) ? C.sells[o] : app || C.trial || ''; return id && !/(^|[./])github\.io(:\d+)?$/i.test(o) && Object.hasOwn(banks, id) ? banks[id] : null; }

const LONG = 20000, MANY = 20, MOST = 60, ATONCE = 5; // letters of a receipt; proofs that go into an account at once; receipts that are looked at in one request; questions to a shop at the same time
/** What a provider says of a text, with the digest that each payment is known by; null if it is not of his. What does not hold together is as if it had not been said. */
async function hear(bank, text, headers = null) { return typeof text !== 'string' || !text || text.length > LONG * (headers ? 4 : 1) ? [] : sift(bank, await bank.verify(text, headers || {})); } // headers: of a notice, that is longer
async function sift(bank, said) {
  if (!said) return null; const l = [], word = (x) => typeof x === 'string' && x.length > 0; for (const p of said) {
    const { tx, kind, sku = null, ref = null, order = null, cents = null, currency = null, seq = null } = p, refund = kind === 'refund'; if (!word(tx) || !['paid', 'refund', 'unrefund', ...(bank.priced ? [] : ['pending'])].includes(kind) || (bank.priced ? !word(sku) || !word(ref) || !Number.isInteger(cents) || !currency : !word(sku) && !refund)) continue;
    l.push({ provider: bank.id, live: bank.live === true && p.live === true, tx, kind, sku, ref, order, cents: bank.priced ? cents : null, currency: bank.priced ? currency : null, seq: Number.isFinite(seq) ? seq : null, k: await digest(`${bank.id}:${tx}`), ...(p.due === true && { due: true }) });
  } return l;
}
/** The same thing for many, a few at a time and in their order. */
async function each(l, n, f) { const out = []; for (let i = 0; i < l.length; i += n) out.push(...(await Promise.all(l.slice(i, i + n).map(f)))); return out; }

/** The account that has had it until now lets go: only then the index forgets that it was there. An account that is not there any more has nothing to let go of. */
async function part(k, L, X) { const r = await X.tell({ op: 'release', id: L.from, body: {}, k, turn: L.turn }), { error } = r.body; if (error && r.status !== 401 && error !== 'receipt') throw new Error(`release ${error}`); if (error === 'receipt') await X.links.of(k, { do: 'void' }); return X.links.of(k, { do: 'left' }); } // receipt: its money has gone back a moment ago
/** What is for ever follows its customer to the account that he has now: only when that one can really have it the other lets go. */
async function move(p, L, me, X) {
  if (!lasting(p.sku, X.C)) return no('other'); if (pieces(p.sku).every((id) => me.own.includes(id))) return { known: true }; // he has it already: it is not turned into gems
  if (L.id) { const r = await X.tell({ op: 'release', id: L.id, body: {}, k: p.k, look: true }); if (r.body.error && r.status !== 401) return no(r.body.error); }
  const t = await X.tell({ op: 'settle', id: me.id, body: {}, look: true, proofs: [{ ...p, mine: true, moved: true, turn: (L.turn || 0) + 1 }] }), why = t.body.error || t.body.results[0].error; if (why) return no(why);
  const N = await X.links.of(p.k, { do: 'move', from: L.id, to: me.id, sku: p.sku, most: X.C.market.orders.moves }); if (N.error || N.id !== me.id) return no(N.error || 'other'); if (N.from) await part(p.k, N, X); X.log('moved', { sku: p.sku, k: p.k }); p.moved = true; p.turn = N.turn; return { id: me.id };
}
/** Whose a payment of a shop of apps is. me: { id, ref, own } of who has brought it, or null if nobody has; take: he is asking for his purchases back. Returns { id: the account that it goes into }, { known: there is nothing left to do } or an error. */
async function place(p, me, X, take) {
  const mine = me && (!p.ref || p.ref === me.ref); if (p.kind === 'pending') return mine ? { id: me.id } : no('other'); let L = await X.links.of(p.k);
  if (!L) {
    const id = mine ? me.id : (p.ref ? await X.links.who(p.ref) : null) || (me && p.kind === 'paid' ? me.id : null); if (id) L = await X.links.of(p.k, { do: 'claim', v: { id, sku: p.sku } }); // the first who writes: somebody else may have been quicker
    else if (p.kind === 'refund') { await X.links.of(p.k, { do: 'void', sku: p.sku }); return { known: true }; } else if (!take || !me) return no('other'); else L = { id: '' };
  }
  p.sku ||= L.sku || null; if (L.from) L = await part(p.k, L, X); if (L.moves?.length) p.moved = true; p.turn = L.turn || 0; if (L.void) p.void = true;
  if (!L.id) { if (p.kind !== 'paid') { await X.links.of(p.k, { do: p.kind === 'refund' ? 'void' : 'back' }); return { known: true }; } if (L.void) return no('receipt'); if (!take || !me) return no('other'); return move(p, L, me, X); }
  return !me || !take || p.kind !== 'paid' || L.id === me.id ? { id: L.id } : L.void ? no('receipt') : move(p, L, me, X);
}
/**
 * What has been said goes into the account, a few at a time, and is written; then the provider is told that it is delivered, and if it does not hear it will be told again. me: { id, ref, own } of who has brought it, or { id } of whom it is of.
 * late: how many times more, when a payment has changed hands just while it was on its way to the account that had it before.
 * Returns { out: the last answer of the account, results: one for each proof }.
 */
async function enter(me, bank, proofs, X, take = false, late = 2) {
  const results = Array(proofs.length), groups = new Map(); let out = null;
  for (const [i, p] of proofs.entries()) {
    let to = bank.priced ? { id: me.id } : null; if (!to) { if (p.kind !== 'refund' && !p.live && !X.C.sandbox && !X.C.trial) { results[i] = no('receipt'); continue; } to = await place(p, me, X, take); p.mine = true; } // mine: the index has answered for it, whatever name it was paid under
    if (to.error) { results[i] = no(to.error); continue; } if (to.known) { results[i] = { order: null, got: {}, again: true }; continue; } if (!groups.has(to.id)) groups.set(to.id, []); groups.get(to.id).push(i);
  }
  for (const [id, l] of groups) for (let i = 0; i < l.length; i += MANY) {
    const part_ = l.slice(i, i + MANY).map((j) => [j, proofs[j]]), own = !me || id === me.id, r = await X.tell({ op: 'settle', id, body: {}, pay: (own && me?.pay) || null, proofs: part_.map(([, p]) => p) }); if (own) out = r;
    for (const [n, [j, p]] of part_.entries()) {
      const x = r.body.results?.[n] || no(r.body.error); if (x.error === 'what') X.log('unknown product', { sku: p.sku, provider: bank.id }); results[j] = own || x.error ? x : no('other'); // it has gone to whom it is of, and who has brought it has nothing to do with it
      if (x.error) continue; if (!bank.priced && ['refund', 'unrefund'].includes(p.kind)) await X.links.of(p.k, { do: x.is === 'refunded' ? 'void' : 'back' }); const tell = bank.again && (p.due || p.kind === 'pending'); if (tell) await X.links.todo(bank.id, { do: 'add', k: p.k, text: bank.again(p) }); if (p.kind === 'pending') continue;
      try { await bank.done?.(p); if (tell) await X.links.todo(bank.id, { do: 'del', k: p.k }); } catch (e) { X.log('not told', { provider: bank.id, sku: p.sku, why: String(e) }); } // next time
    }
  }
  const l = results.flatMap((r, i) => (r.late && late ? [i] : [])); if (l.length) { const r = await enter(me, bank, l.map((i) => proofs[i]), X, take, late - 1); if (r.out) out = r.out; for (const [n, i] of l.entries()) results[i] = r.results[n]; } return { out, results };
}
const refuse = (out, error, status = 409) => ({ status, body: { error, state: out.body.state } });
/** The answer to who is asking, with the account as it is after what has gone in. */
const after = (who, out) => ({ ...(out || who).body.state, pay: who.body.state.pay });
const bearer = (m, who) => ({ id: m.id, ref: who.body.inner.ref, own: who.body.inner.own, pay: who.body.state.pay });

const WAYS = {
  async order(m, bank, X) {
    const out = await X.tell(m), { inner } = out.body; if (out.body.error || !inner) return out; let go = null; if (inner.order.state === 'open') try { const { id, what, name, cents, currency, ref } = inner.order; if (!bank.priced) await X.links.name(ref, m.id); go = await bank.open({ id, what, name, cents, currency, ref }); } catch (e) { X.log('order', String(e)); return refuse(out, 'unreachable', 503); } // the order is there, and asked again it is the same
    out.body = { order: out.body.order, ...(out.body.again && { again: true }), go: go ?? null, state: out.body.state }; return out;
  },
  /** One payment, of now. What is of another account goes to that one, and the answer is 'other': there is nothing left for this phone to do. */
  async receipt(m, bank, X) {
    const who = await X.tell({ ...m, op: 'auth', asks: bank?.asks?.(m.body.receipt) ? 1 : 0 }); if (who.body.error) return who; if (!bank) return refuse(who, 'pay'); if (who.body.inner.asks === 0) return refuse(who, 'busy', 429); let l; try { l = await hear(bank, m.body.receipt); } catch (e) { X.log('receipt', String(e)); return refuse(who, 'unreachable', 503); } if (!l?.length) return refuse(who, 'receipt');
    const { out, results } = await enter(bearer(m, who), bank, l, X), r = results.find((x) => !x.error); if (r?.pending) return { status: 202, body: { pending: true, order: r.order, state: after(who, out) } };
    return { status: r ? 200 : 409, body: { ...(r ? { order: r.order, got: r.got, ...(r.again && { again: true }) } : { error: results[0].error }), state: after(who, out) } };
  },
  /** Everything that this customer has paid, wherever he did, and the receipts that he brings: only what is missing is given. A shop that does not answer (down) does not stop the others; rest: receipts that there was no time to look at, or that there have been too many of. */
  async restore(m, bank, X) {
    const all = Object.values(X.banks), own = Array.isArray(m.body.receipts) ? [...new Set(m.body.receipts)] : [], first = own.slice(0, MOST), dear = first.filter((t) => all.some((b) => b.asks?.(t))), who = await X.tell({ ...m, op: 'auth', asks: dear.length }); if (who.body.error) return who; const { ref, asks = dear.length } = who.body.inner, over = new Set(dear.slice(asks)), now = first.filter((t) => !over.has(t)), rest = own.length - now.length; if (own.length && !now.length) return refuse(who, 'busy', 429); if (!all.length) return refuse(who, 'pay'); const results = [], down = []; let last = null;
    for (const b of all) try { const l = (await each([...(ref ? await b.list(ref) : []), ...now], ATONCE, (text) => hear(b, text))).flatMap((x) => x || []), { out, results: r } = await enter(bearer(m, who), b, l, X, true); if (out) last = out; results.push(...r); } catch (e) { X.log('restore', b.id, String(e)); down.push(b.id); }
    const good = results.filter((r) => !r.error), state = after(who, last), more = { ...(down.length && { down }), ...(rest && { rest }) }; if (down.length && !good.length) return { status: 503, body: { error: 'unreachable', state } }; if (own.length && !good.length) return { status: 409, body: { error: results[0]?.error || 'receipt', state } };
    return { status: 200, body: { got: good.filter((r) => !r.again && r.order?.state === 'paid').map((r) => r.order), known: good.filter((r) => r.again).length, ...more, state } };
  },
  /** Only where there is a provider that pretends: what somebody would do on its page. A refund goes the way that a real one goes, from the provider to the server, without waiting for the phone. */
  async testpay(m, bank, X) {
    const who = await X.tell({ ...m, op: 'auth' }); if (who.body.error) return who; if (!bank?.play) return refuse(who, 'pay'); const x = who.body.inner.orders.find((o) => o.id === m.body.order), r = x && bank.play(m.body.how, x); if (!r) return refuse(who, 'what');
    const { out } = r.notice ? await enter(bearer(m, who), bank, await hear(bank, r.receipt), X) : {}; return { status: 200, body: { receipt: r.receipt, state: after(who, out) } };
  },
  /** The account is erased first, and the index after: if that half fails what is left are names of nobody. Of a payment it keeps that it has been used, without saying by whom. */
  async erase(m, bank, X) {
    const out = await X.tell(m), { inner } = out.body; if (out.body.error || !inner) return out; try { await each(inner.paid, MANY, (p) => X.links.of(p.k, { do: 'gone', id: m.id, sku: p.sku, void: p.void })); if (inner.ref) await X.links.forget(inner.ref, m.id); } catch (e) { X.log('erase', String(e)); } return out;
  },
};
/**
 * A request, from the gate to its answer, wherever the accounts are. m: { op, id, hash, body }; X: { C, banks, tell: one message to the account of m.id, one at a time and with nothing in between, → { status, body }; links: the index; log }. In body.inner
 * there is what is good for here only, and it never leaves.
 */
export async function way(m, origin, { links = NONE, log = () => {}, ...X }) {
  const bank = sells(X.C, X.banks, origin), msg = { ...m, ref: await refOf(m.id), app: inApp(X.C, origin), pay: bank ? { kind: bank.id } : null }, out = await (Object.hasOwn(WAYS, m.op) ? WAYS[m.op](msg, bank, { ...X, links, log }) : X.tell(msg)); const { inner, ...body } = out.body; return { ...out, body };
}
/** What the owner does for a customer who writes to him: a copy of an account, or its end. who: its id, the half of its code that is not secret, or its ref. null: there is no such account. */
export async function office(op, who, { links = NONE, log = () => {}, ...X }) {
  const id = /^[0-9a-f]{24}$/.test(who) ? who : /^[0-9a-f-]{36}$/.test(who) ? await links.who(who) : null; if (!id) return null; const m = { op, id, hash: '', body: { sure: true }, ref: await refOf(id), pay: null, office: true }, out = await (op === 'erase' ? WAYS.erase(m, null, { ...X, links, log }) : X.tell(m)); if (out.status === 401) return null; log('office', op, id); const { inner, state, ...body } = out.body; return body;
}
/** Proofs that no phone has brought: each goes to whom it is of. */
async function deliver(bank, l, X) {
  if (!bank.priced) return (await enter(null, bank, l, X)).results; const out = []; for (const p of l) { const id = await X.links.who(p.ref); if (!id) { out.push(no('other')); continue; } out.push(...(await enter({ id }, bank, [p], X)).results); } return out;
}
/** What a provider says by itself, without a phone in between: a refund, a payment that has taken days. null: it was not him. */
export async function notice(bank, text, headers = {}, { links = NONE, log = () => {}, ...X }) {
  const l = await hear(bank, text, headers); if (!l) return null; const out = await deliver(bank, l, { ...X, links, log }); for (const [i, r] of out.entries()) if (r.error) log('notice', { provider: bank.id, kind: l[i].kind, sku: l[i].sku, error: r.error }); return out;
}
/** From time to time: what has not been told yet is tried again, what was still to be paid is asked about, and what the shops had to say and nobody has heard is heard. One that does not answer does not stop the others. */
export async function sweep({ links = NONE, log = () => {}, now = Date.now, ...X }) {
  const done = {}; for (const bank of Object.values(X.banks)) if (bank.sweep) {
    const n = (done[bank.id] = { again: 0, news: 0, failed: 0 }), start = now(), T = await links.todo(bank.id), go = async (f) => { try { await f(); } catch (e) { n.failed++; log('sweep', bank.id, String(e)); } };
    for (const [k, { text }] of Object.entries(T?.list || {})) await go(async () => { const l = (await hear(bank, text)) || []; await deliver(bank, l, { ...X, links, log }); n.again++; if (!l.some((p) => p.due || p.kind === 'pending')) await links.todo(bank.id, { do: 'del', k }); });
    await go(async () => {
      const OVER = 86400000, rest = { ...T?.rest }, begun = T?.begun || start, more = () => links.todo(bank.id, { do: 'more', rest, begun }); // at: only when everything has been heard
      try { for await (const said of bank.sweep(Math.max(0, (T?.at || 0) - OVER), rest)) { const l = await sift(bank, said); n.news += (await deliver(bank, l, { ...X, links, log })).filter((r) => !r.error && !r.again).length; } } catch (e) { await more(); throw e; }
      if (Object.keys(rest).length) { await more(); log('sweep', bank.id, 'there is more: the next time'); } else await links.todo(bank.id, { do: 'swept', at: begun });
    });
  } return done;
}
