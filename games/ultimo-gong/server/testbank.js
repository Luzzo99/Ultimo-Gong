// A provider that only pretends: no money, no shop, nobody outside this computer. Only node.mjs loads it, and only when it is started with PAY=prova; the server on Cloudflare does not even have it among its files.
// It does what the real ones do: receipts that only it can sign, the same number for a payment and for its refund, a payment that takes its time, a refund that nobody on the phone has asked for.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** wait: ms before a slow payment is told; tell(text): how it speaks to the server by itself. Its secret is new every time it starts: the receipts of the time before are worth nothing. */
export function testbank({ id = 'prova', wait = 15000, tell = null } = {}) {
  const secret = randomBytes(32), paid = new Map(), sign = (s) => createHmac('sha256', secret).update(s).digest('hex'); let serial = 0; // paid: tx → what it knows of it
  const write = (p) => { const s = Buffer.from(JSON.stringify(p)).toString('base64url'); return `${s}.${sign(s)}`; };
  const read = (text) => { const [s, h = ''] = text.split('.'), good = Buffer.from(sign(s)), his = Buffer.from(h); return good.length === his.length && timingSafeEqual(good, his) ? JSON.parse(Buffer.from(s, 'base64url').toString('utf8')) : null; };
  const last = (order) => [...paid.values()].reverse().find((p) => p.order === order);
  return {
    id, live: false, priced: true, delivered: [], paid, write,
    open: (o) => ({ kind: id, order: o.id, eur: o.cents }),
    verify(text) { const p = read(text); return p ? [{ ...p, live: false }] : []; },
    list: (ref) => [...paid.values()].filter((p) => p.ref === ref).map(write),
    done(p) { this.delivered.push(p.tx); },
    /** Somebody at its counter. how: 'pay'; 'refuse', the card is not good; 'late', paid, but nobody hears of it for a while; 'refund', 'unrefund': of the last payment of this order. Returns { receipt: or null when there is none to show, notice: the
     *  server is to hear of it at once }, or null if it makes no sense. */
    play(how, order) {
      if (how === 'refuse') return { receipt: null };
      if (how === 'pay' || how === 'late') { const p = { tx: `T${Date.now().toString(36)}-${++serial}`, kind: 'paid', sku: order.what, order: order.id, ref: order.ref, cents: order.cents, currency: order.currency, seq: serial }; paid.set(p.tx, p); if (how === 'pay') return { receipt: write(p) }; if (tell && wait >= 0) setTimeout(() => tell(write(paid.get(p.tx))), wait).unref(); return { receipt: null }; }
      const p = (how === 'refund' || how === 'unrefund') && last(order.id); if (!p || (how === 'refund') === (p.kind === 'refund')) return null; Object.assign(p, { kind: how, seq: ++serial }); return { receipt: write(p), notice: true };
    },
  };
}
