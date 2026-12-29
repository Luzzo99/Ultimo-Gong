// The till of the apps: real purchases, through the store of the phone. The store says what a thing costs there and takes the money; the server, shown the receipt, says whether it is good, and gives what was bought; only after its yes the
// store is told that it is done. Until then the receipt stays on this device and in the store, and is shown again every time that the game is opened: a purchase that has been paid is never lost, whatever goes down in between.
// In a browser there is no store: there the prices are those of the server, and only the receipts are kept here.
import { shell } from './bridge.js';
import { metrics } from './metrics.js';
import { T } from './text.js';

const PAPERS = 'oath-receipts', AFLOAT = 'oath-afloat', MOST = 10, TRIES = 5, LOOK = 20, HEAVY = 150000; // receipts kept at most; how many times one that the server refuses is shown again; receipts, and letters, in one request
export const LATER = ['unreachable', 'busy', 'server']; // the noes that a little time puts right
const device = () => { try { return globalThis.localStorage; } catch { return null; } };
const parse = (t) => { try { const l = JSON.parse(t || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
/** The receipts that the server has not had yet: { r: the receipt, tx, id: what the store calls it and what was bought, no: how many times it was refused }. Those of before are only texts. */
export function papers(bridge = shell, store = device()) { let t = ''; try { t = store.getItem(PAPERS) || ''; } catch { /* nothing is kept here */ } return parse(t || bridge.kept('receipts')).map((x) => (typeof x === 'string' ? { r: x } : x)).filter((x) => x && typeof x.r === 'string'); }
/** Something was on its way to the career when the line went down: whether it has left the account only the server knows, and it is asked the next time that it can be. */
export const afloat = (store = device()) => { try { return store.getItem(AFLOAT) === '1'; } catch { return false; } };

export class Till {
  /** slow: the orders that somebody else has still to pay. due: something that has been paid has not reached the server. why: what went wrong with the last «Ripristina». */
  constructor(acc, { bridge = shell, store = device() } = {}) { Object.assign(this, { acc, app: acc.app, bridge, store, goods: new Map(), asked: new Set(), slow: new Set(), buying: false, busy: false, due: false, why: '' }); }
  /** The money goes through the store of the phone. */
  get native() { return this.bridge.has('store'); }

  float(on) { try { if (on) this.store.setItem(AFLOAT, '1'); else this.store.removeItem(AFLOAT); } catch { /* where nothing is kept nothing is carried either */ } }

  // ---- what things cost --------------------------------------------------------------------------------
  /** Asks the store about these things, those that it has not been asked about yet. True: something is different. A thing that it does not know has no button. */
  async load(ids) {
    ids = ids.filter((id) => !this.asked.has(id)); if (!this.native || !ids.length) return false; let r; try { r = await this.bridge.ask('store.products', { ids }); } catch { return false; }
    const here = (Array.isArray(r.items) ? r.items : []).filter((p) => p && ids.includes(p.id) && typeof p.price === 'string' && p.price); if (!here.length) return false; // a store that knows none of them is one that is not ready yet: asked again the next time
    for (const id of ids) this.asked.add(id); for (const p of here) this.goods.set(p.id, { price: p.price.slice(0, 30), micros: +p.micros || 0, currency: /^[A-Z]{3}$/.test(p.currency) ? p.currency : '' }); return true;
  }
  /** How the price of a thing is written: as the store writes it in an app, from the cents of the server elsewhere. '': it cannot be bought with money here. */
  cash(id, cents) { return !cents ? '' : this.native ? this.goods.get(id)?.price || '' : T.online.money(cents); }
  /** What this many gems are worth in money, at the price of the smallest pack, which is the dearest: never less than what they would cost. unit: { id, gems, eur }, that pack; in an app eur is not needed. '' where nobody speaks of money. */
  worth(n, unit) {
    const each = unit?.gems; if (!each || !(this.native || unit.eur) || !(n > 0)) return ''; const p = this.native ? this.goods.get(unit.id) : { micros: unit.eur * 10000, currency: 'EUR' }; if (!p?.micros || !p.currency) return '';
    try { const f = new Intl.NumberFormat('it-IT', { style: 'currency', currency: p.currency }), small = f.resolvedOptions().maximumFractionDigits ? 10 : 1; return T.online.market.bank.about(f.format(Math.ceil((p.micros * n * small) / each / 1e6 - 1e-9) / small)); } catch { return ''; }
  }

  // ---- buying --------------------------------------------------------------------------------------------
  /** An order that the server has written, at the till of the store. D: { id, order, go }. 'paid' and delivered: { got }; or { state: 'pending', 'cancelled', 'kept', 'busy', 'offline', 'failed' }. Of what somebody else has still to pay the server is told, where the store says what it is called: it looks at it again by itself. */
  async buy(D) {
    if (this.buying) return { state: 'busy' }; this.buying = true; const go = D.go && typeof D.go === 'object' ? D.go : {}, end = (state, more = {}) => { const how = { paid: 'paid', kept: 'paid', pending: 'pending', cancelled: 'cancelled' }[state] || 'failed'; metrics.log('checkout_end', { item_id: D.id, state: how }); return { state, ...more }; };
    try {
      const r = await this.bridge.ask('store.buy', { id: go.product || D.id, account: go.account || this.acc.state?.ref || '', order: D.order.id });
      if (r.state === 'pending') { this.slow.add(D.order.id); if (r.receipt) this.acc.ask('receipt', { receipt: String(r.receipt) }); return end('pending'); } if (r.state !== 'paid') return end('cancelled'); this.slow.delete(D.order.id); const p = { r: String(r.receipt || ''), tx: r.tx, id: D.id }; this.keep(p); const got = await this.hand(p); if (got.pending) this.slow.add(D.order.id); return got.pending ? end('pending') : got.error ? end('kept', { why: got.error }) : end('paid', { got });
    } catch (e) { return end({ cancelled: 'cancelled', busy: 'busy', offline: 'offline' }[e.code] || 'failed'); } finally { this.buying = false; }
  }
  file(l) { const t = l.length ? JSON.stringify(l.slice(-MOST).map((p) => (p.tx || p.no ? p : p.r))) : null; try { if (t) this.store.setItem(PAPERS, t); else this.store.removeItem(PAPERS); } catch { /* private mode: the store of the phone has it, and «Ripristina» finds it */ } this.bridge.keep('receipts', t); }
  get papers() { return papers(this.bridge, this.store); }
  keep(p) { if (p.r) this.file([...this.papers.filter((x) => x.r !== p.r), p]); }
  drop(p) { this.file(this.papers.filter((x) => x.r !== p.r)); }
  /** Shows a receipt to the server. A payment that is still to come is not a yes: nothing changes. Its yes, with the order in it, also when it had it already, is what the store waits for: anything else that comes back is not one. One of another profile is left to that profile; one that is refused is shown again a few times, and then only the store has it. */
  async hand(p, el = null) {
    let out = await this.acc.ask('receipt', { receipt: p.r }); if (out?.pending) return out; if (!out?.error && !out?.got) out = { error: 'unreachable' }; if (!out.error) { this.drop(p); if (p.tx && this.native) this.bridge.tell('store.finish', { tx: p.tx }); return out; }
    if (out.error === 'receipt') { const no = (p.no || 0) + 1; if (!this.native || no >= TRIES) this.drop(p); else this.file(this.papers.map((x) => (x.r === p.r ? { ...x, no } : x))); } else if (out.error === 'other') this.drop(p); return out;
  }
  /** Everything that has been paid and not delivered yet: what is kept here, and what the store says, however much that is. told(name, out): one has arrived. It stops where there is no network. */
  async sweep(told = () => {}) {
    if (this.busy || this.buying) return 0; this.busy = true; let n = 0; const l = this.papers; this.due = false; try {
      if (this.native) try { const r = await this.bridge.ask('store.owed'); for (const x of Array.isArray(r.items) ? r.items : []) if (x?.receipt && !l.some((p) => p.r === x.receipt)) { const p = { r: String(x.receipt), tx: x.tx, id: x.id }; l.push(p); if (this.papers.length < MOST) this.keep(p); } } catch { /* the store does not answer: the next time */ }
      for (const p of l) { const out = await this.hand(p); if (LATER.includes(out.error)) this.due = true; if (out.error === 'unreachable' || out.error === 'busy') break; if (out.error || out.again || out.pending) continue; n++; told(out.order?.name || '', out); }
    } finally { this.busy = false; } return n;
  }
  /** «Ripristina»: the store looks for everything that this customer has bought. Null: he has thought better of it, or it did not answer (why). */
  async look() { this.why = ''; if (!this.native) return []; try { const r = await this.bridge.ask('store.restore'); return (Array.isArray(r.receipts) ? r.receipts : []).filter((x) => typeof x === 'string'); } catch (e) { this.why = e.code || 'internal'; return null; } }
  /** Those, and the ones that are kept here, to the server, so many at a time. ask(receipts): one request. n: how many purchases have come back; down: something has not been looked at, because a store or the server did not answer. Or the no of the server; null when nobody was heard. */
  async bring(found, ask) {
    const parts = [[]], out = { n: 0, down: false }; let long = 0, good = false, bad = null; for (const r of new Set([...this.papers.map((p) => p.r), ...found])) { if (parts.at(-1).length >= LOOK || long + r.length > HEAVY) { parts.push([]); long = 0; } parts.at(-1).push(r); long += r.length; }
    for (const p of parts) { const a = await ask(p); if (a && !a.error) { good = true; out.n += a.got?.length || 0; out.down ||= !!(a.down?.length || a.rest); continue; } bad ||= a; if (a?.error !== 'receipt') { out.down = true; break; } } return good ? out : bad;
  }
}
