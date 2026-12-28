// The porter of one address on the network: how many rooms it has open, how many it has made in the last minute, and for how long today they have kept the server awake. A room is somebody's memory, awake and paid for: one computer must not be able
// to use up the day of everybody. He knows no name and no boxer, only codes and numbers, and forgets them the day after. Pure: on Cloudflare an object keeps v (worker.js), on a computer a Map does (node.mjs).
const DAY = 86400000, MINUTE = 60000; export const STALE = 2400000; // ms: a room that has said nothing for forty minutes is no longer there, whatever became of it: nobody waits a quarter of an hour, and no fight lasts twenty minutes
export const TAIL = 10; // seconds that an object may stay awake after the last thing it has done: every waking is counted as if it did
export const EVERY = 120; // seconds awake after which a room tells him, without waiting for the end: a day that is over must be known while it can still be stopped

/** v: what he remembers, or nothing; m: { op: 'open', code } somebody wants to make this room (code: a name that is good for this one time, or whoever knocks twice at the same door would have him forget the room that is open); { op: 'used', code, s } it has kept the server awake for s seconds more; { op: 'close', code, s } and is no longer there; { op: 'look' } nothing, it is only the time to forget. L: rate.rooms of config.js.
 *  Returns { v: null when there is nothing to remember, out: { ok } or { why: 'busy' (too many in this minute) | 'many' (too many open) | 'spent' }, and left: the seconds that are left today }. */
export function porter(v, m, now, L) {
  const day = Math.floor(now / DAY), was = v || { open: {}, made: [], day, used: 0, at: 0 }, open = Object.fromEntries(Object.entries(was.open).filter(([, t]) => now - t < STALE)), w = { open, made: was.made.filter((t) => now - t < MINUTE), day, used: was.day === day ? was.used : 0, at: was.at }; let out = { ok: true };
  if (m.op !== 'look') { w.used += Math.min(TAIL, Math.max(0, now - w.at) / 1000); w.at = now; } // he has been woken too
  if (m.op === 'used' || m.op === 'close') { w.used += Math.max(0, +m.s || 0); if (m.op === 'close') delete open[m.code]; else if (open[m.code]) open[m.code] = now; } // the last word of a room may arrive after it has been closed
  if (m.op === 'open') { if (w.used >= L.day) out = { why: 'spent' }; else if (Object.keys(open).length >= L.once) out = { why: 'many' }; else if (w.made.length >= L.minute) out = { why: 'busy' }; else { open[m.code] = now; w.made.push(now); } }
  return { v: w.used || Object.keys(open).length ? w : null, out: { ...out, left: Math.max(0, L.day - w.used) } };
}
/** When what he remembers is good for nothing any more. */
export const forgets = (v) => Math.max((v.day + 1) * DAY, ...Object.values(v.open).map((t) => t + STALE)) + 1;
