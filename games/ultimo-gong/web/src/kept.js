// A fight set aside: the match as plain data, exact to the last figure, and back again. No page and no storage in here.
export const KEPT = 1; // of the form of the picture: one more when a picture of before must not be taken up again
const LINKS = { boxer: ['foe'], mind: ['m', 'F', 'M'], match: ['p', 'f', 'ai', 'spec', 'rnd', 'events'] }, PHASES = ['fight', 'count', 'lost', 'break'];
const bare = (o, no) => { const out = {}; for (const k of Object.keys(o)) if (!no.includes(k) && typeof o[k] !== 'function' && o[k] !== undefined) out[k] = o[k]; return out; };
const boxer = (b) => { const o = bare(b, LINKS.boxer); o.io = { ...b.io, flow: { s: [...b.io.flow], t: b.io.flow.t || 0, g: b.io.flow.g || 0 } }; return o; };
export function freeze(m) {
  const mind = bare(m.ai, LINKS.mind), r = m.ai.reply; if (r) mind.reply = { ...r, a: r.a === m.p.act ? 1 : 0 };
  return JSON.parse(JSON.stringify({ m: bare(m, LINKS.match), p: boxer(m.p), f: boxer(m.f), ai: mind }));
}
const is = (x) => !!x && typeof x === 'object';
/** Whatever a new match has is there, of the same kind: every number a number, every list a list, and so on inside. */
const like = (a, b) => is(b) && Object.keys(a).every((k) => { const x = a[k], y = b[k]; return typeof x === 'number' ? Number.isFinite(y) : Array.isArray(x) ? Array.isArray(y) : is(x) ? like(x, y) : typeof x === 'boolean' || typeof x === 'string' ? typeof y === typeof x : true; });
/** m: a new match, made with the same boxers. o: what was kept, from anywhere: it may be broken. */
export function fits(m, o) {
  const n = is(o) && freeze(m); if (!n || !is(o.m) || !PHASES.includes(o.m.phase) || !['m', 'p', 'f', 'ai'].every((k) => like(n[k], o[k]))) return false;
  return !['count', 'lost'].includes(o.m.phase) || (is(o.m.count) && ['p', 'f'].includes(o.m.count.who));
}
/** Puts the picture into m. False: it cannot be read, and m is as it was. */
export function thaw(m, o) {
  if (!fits(m, o)) return false; o = JSON.parse(JSON.stringify(o));
  for (const w of ['p', 'f']) { const { flow, ...io } = o[w].io; Object.assign(m[w], o[w]); m[w].io = { ...io, flow: Object.assign(flow.s, { t: flow.t, g: flow.g }) }; }
  Object.assign(m.ai, o.ai); if (m.ai.reply) m.ai.reply.a = m.ai.reply.a ? m.p.act : { done: true };
  Object.assign(m, o.m); m.deal(o.m.dice); return true;
}
/** What the save says of a fight set aside, cleaned, or null. The picture is only weighed here: whether it can be taken up is seen when he asks for it, because then he is told, and what he had spent comes back. */
export function mendKept(f) {
  if (!is(f) || !['home', 'stop', 'season'].includes(f.kind) || typeof f.id !== 'string' || !f.id || f.id.length > 40) return null;
  const n = (x, most) => (Number.isInteger(x) && x >= 0 ? Math.min(x, most) : 0), p = is(f.spent) ? f.spent : {};
  return { v: KEPT, kind: f.kind, id: f.id, step: n(f.step, 9), lv: Number.isFinite(f.lv) ? f.lv : null, stake: n(f.stake, 1e6), spent: { coins: n(p.coins, 1e5), gems: n(p.gems, 1e3) }, pic: f.v === KEPT && is(f.pic) && JSON.stringify(f.pic).length < 20000 ? f.pic : null };
}
