// The index of what no single account can say: which account a customer's name (ref) belongs to, which account a payment has gone to. Whoever writes first wins, and a payment has one owner at a time.
// The rules are here, the same everywhere; what is kept is kept by somebody else: a small Durable Object for each name on Cloudflare (LinkObject in worker.js), memory or a folder on a computer (store.js).
//
// A record: { id: the account, '' when it is not there any more; sku; from: the account that it is being taken from, until that one has let go; moves: when it has changed hands, in the last
// year; turn: how many times it has, ever; void: the money has gone back; gone: the account was erased }. A record that is gone stays: it says nothing about anybody, and without it the same payment could be claimed again. The names 'todo:<provider>' are lists instead: { list: { payment: { text, at } },
// at: the last sweep; rest: what that one had no time for, and begun: when it began }.
const YEAR = 365 * 86400000, OLD = 35 * 86400000; // in which a thing may change hands only so many times; after which nobody waits any more

/** One name, v: what is kept of it, and one message. Returns { out: the answer, v: what is kept from now on, only if it changes }. */
export function turn(v, m, now) {
  const keep = (x) => ({ out: x, v: x }); v ||= null;
  if (m.do === 'claim') return v ? { out: v } : keep(m.v);
  if (m.do === 'void') return keep({ id: '', ...(m.sku && { sku: m.sku }), ...v, void: true });
  if (m.do === 'back') { const { void: _, ...x } = v || { id: '' }; return keep(x); }
  if (m.do === 'gone') return v && v.id !== m.id ? { out: v } : keep({ id: '', ...((m.sku || v?.sku) && { sku: m.sku || v.sku }), ...(v?.moves && { moves: v.moves, turn: v.turn }), ...((m.void || v?.void) && { void: true }), gone: true });
  if (m.do === 'move') { const late = (v?.moves || []).filter((t) => t > now - YEAR); if ((v?.id || '') !== m.from) return { out: v }; if (late.length >= m.most) return { out: { ...v, error: 'moves' } }; const { gone: _, ...x } = v || { sku: m.sku }; return keep({ ...x, id: m.to, ...(m.from && { from: m.from }), moves: [...late, now], turn: (v?.turn || 0) + 1 }); }
  if (m.do === 'left') { if (!v?.from) return { out: v }; const { from, ...x } = v; return keep(x); }
  if (m.do === 'add') return keep({ at: 0, ...v, list: { ...v?.list, [m.k]: v?.list?.[m.k] || { text: m.text, at: now } } });
  if (m.do === 'del') { if (!v?.list?.[m.k]) return { out: v }; const { [m.k]: _, ...list } = v.list; return keep({ ...v, list }); }
  if (m.do === 'more') { const { rest: _, begun: __, ...x } = { list: {}, at: 0, ...v }; return keep({ ...x, ...(Object.keys(m.rest).length && { rest: m.rest, begun: m.begun }) }); }
  if (m.do === 'swept') return keep({ list: Object.fromEntries(Object.entries(v?.list || {}).filter(([, x]) => x.at > now - OLD)), at: m.at });
  return { out: v };
}
/** The index as pay.js wants it. send(name, message) → the answer. */
export const linked = (send) => ({
  who: async (ref) => (await send(`ref:${ref}`, { do: 'get' }))?.id || null, name: (ref, id) => send(`ref:${ref}`, { do: 'claim', v: { id } }), forget: (ref, id) => send(`ref:${ref}`, { do: 'gone', id }),
  of: (k, m = { do: 'get' }) => send(`tx:${k}`, m), todo: (bank, m = { do: 'get' }) => send(`todo:${bank}`, m),
});
/** Where there is no index: it knows nobody and remembers nothing. Good only where no shop of apps sells. */
export const NONE = linked(async (_, m) => turn(null, m, 0).out);
