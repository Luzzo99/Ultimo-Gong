// The tape of an exercise on the rules of the ring: every order of whoever plays, with the tick it came in, exactly as the rules have
// played it. And the short form in which a tape of any exercise travels to the server, checked line by line when it arrives.
// Nothing of a browser or of a server in here.
import { give, order } from './net.js';
import { clamp } from './moves.js';

const fine = (v) => Math.round(clamp(v, -1, 1) * 20) / 20 + 0; // a thumb is not finer than this, and the tape stays short (as in netmatch.js). + 0: no minus zero

/**
 * From now on what the near corner of this match is asked goes through the same gate as an order between two phones (net.js), and is written
 * down: [tick, order]. The guard only when it changes, the feet only when they are asked something else. Returns the tape.
 */
export function record(m) {
  const tape = [], p = m.p, { ask, guard, move, tap } = m, note = (c) => tape.push([m.ticks, c]);
  m.ask = (c, b = p) => { const o = b === p ? order(c) : c; if (!o) return; if (b === p) note(o); ask.call(m, o, b); };
  m.guard = (on, low = false, b = p) => { if (b !== p) return guard.call(m, on, low, b); on = !!on; low = on && !!low; if (on === p.guardOn && low === p.guardLow) return; note({ k: 'guard', on, low }); guard.call(m, on, low, p); };
  m.move = (r, f, b = p) => {
    if (b !== p) return move.call(m, r, f, b); r = fine(r || 0); f = fine(f || 0); if (r === p.go.r && f === p.go.f) return;
    const w = tape[tape.length - 1]; if (w && w[0] === m.ticks && w[1].k === 'move' && (r || f || !(w[1].r || w[1].f))) w[1] = { k: 'move', r, f }; else note({ k: 'move', r, f }); move.call(m, r, f, p); // two in the same tick: the last one counts. But a thumb that has walked and lets go stays written as both: having walked is felt in the rules (io.idle)
  };
  m.tap = (side, b = p) => { if (b === p) { if (side !== 'L' && side !== 'R') return; note({ k: 'tap', side }); } tap.call(m, side, b); };
  // What only a fight against the computer has: said between two steps, never sent to anybody (order() in net.js does not know them).
  for (const [k, args] of Object.entries(DEEDS)) { const f = m[k]; m[k] = (...v) => { const at = tape.length, out = f.apply(m, v); if (out !== false) tape.splice(at, 0, [m.ticks, { k, ...Object.fromEntries(args.map((a, i) => [a, v[i]])) }]); return out; }; }
  return tape;
}
export const DEEDS = { corner: ['choice'], boost: ['id'], standUp: [], giveUp: [], set: ['who', 'x', 'z', 'yaw'] };
/** A fight again from its tape. m: a new match, made with the same numbers and seed, or one that has been taken up again; from: the first row that is still to be heard. */
export function rerun(m, tape, from = 0, most = 120 * 60 * 14) {
  let i = from;
  for (let n = 0; n < most && m.phase !== 'over'; n++) {
    for (; i < tape.length && tape[i][0] <= m.ticks; i++) { const c = tape[i][1]; if (c.k in DEEDS) m[c.k](...DEEDS[c.k].map((a) => c[a])); else give(m, m.p, c); }
    if (m.phase !== 'over') m.step(); m.drain(); // the last order may have ended it
  }
  return m;
}

// ---- on its way to the server ----------------------------------------------------------------------
// One short row for each thing: [ticks since the one before, letter, ...]. An exercise by the clock writes [tick, 'p', type, side, ago] and [tick, 'd', dir]
// by itself (beat.js); the ones on the rules of the ring write orders.
const TYPES = ['straight', 'hook', 'upper', 'body'], SIDES = ['', 'L', 'R'];
/** No thumb does more than this, and nothing in the game writes more. ticks: the longest exercise, with its pauses taken out; rows: all the lines;
 *  second: touches in one second, feet apart; feet: how many times in a tick they may be asked something else (a fast screen draws more often than the rules count); ago: how long before a flick is understood the thumb may have come down (thumbs.js, 0.3). */
export const MOST = { ticks: 120 * 200, rows: 9000, second: 40, feet: 8, ago: 0.3 };

const short = { punch: (c) => ['p', TYPES.indexOf(c.type), SIDES.indexOf(c.side), c.swap ? 1 : 0, c.g], side: (c) => ['s', c.dir], pivot: (c) => ['v', c.dir], back: () => ['b'], special: () => ['x'], guard: (c) => ['g', c.on ? (c.low ? 2 : 1) : 0], move: (c) => ['m', Math.round(c.r * 20), Math.round(c.f * 20)], tap: (c) => ['t', SIDES.indexOf(c.side)] };
export function pack(tape) {
  let was = 0; return tape.map((w) => { const t = w[0] - was; was = w[0]; if (typeof w[1] === 'object') return [t, ...short[w[1].k](w[1])]; return w[1] === 'p' ? [t, 'p', TYPES.indexOf(w[2]), SIDES.indexOf(w[3]), w[4]] : [t, 'd', w[2]]; });
}
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, way = (v) => v === 1 || v === -1;
/** One row read again from scratch: what it carries besides is not even looked at. null: nobody has written this playing. */
const long = {
  clock: { p: ([, , a, b, ago]) => (int(a, 0, 3) && int(b, 0, 2) && typeof ago === 'number' && ago >= 0 && ago <= MOST.ago ? ['p', TYPES[a], SIDES[b], ago] : null), d: ([, , d]) => (way(d) ? ['d', d] : null) },
  ring: {
    p: ([, , a, b, s, g]) => (int(a, 0, 3) && int(b, 0, 2) && int(s, 0, 1) && int(g, 0, 1e9) ? [{ k: 'punch', type: TYPES[a], side: SIDES[b], swap: s === 1, g }] : null), s: ([, , d]) => (way(d) ? [{ k: 'side', dir: d }] : null), v: ([, , d]) => (way(d) ? [{ k: 'pivot', dir: d }] : null),
    b: () => [{ k: 'back', dir: 0 }], x: () => [{ k: 'special' }], g: ([, , n]) => (int(n, 0, 2) ? [{ k: 'guard', on: n > 0, low: n === 2 }] : null), m: ([, , r, f]) => (int(r, -20, 20) && int(f, -20, 20) ? [{ k: 'move', r: r / 20, f: f / 20 }] : null), t: ([, , s]) => (int(s, 1, 2) ? [{ k: 'tap', side: SIDES[s] }] : null),
  },
};
/** The tape as the rules want it, or why it cannot be one: { tape } or { why }. ring: it comes from an exercise on the rules of the ring. */
export function unpack(rows, ring) {
  if (!Array.isArray(rows)) return { why: 'shape' }; if (rows.length > MOST.rows) return { why: 'long' };
  const read = long[ring ? 'ring' : 'clock'], tape = [], hands = []; let t = 0, step = -1, feet = 0;
  for (const w of rows) {
    if (!Array.isArray(w) || w.length > 6 || !int(w[0], 0, MOST.ticks) || typeof w[1] !== 'string' || !Object.hasOwn(read, w[1])) return { why: 'shape' };
    t += w[0]; if (t > MOST.ticks) return { why: 'long' }; const q = read[w[1]](w); if (!q) return { why: 'shape' };
    if (w[1] === 'm') { feet = t === step ? feet + 1 : 1; step = t; if (feet > MOST.feet) return { why: 'quick' }; } else { hands.push(t); if (hands.length > MOST.second && t - hands[hands.length - 1 - MOST.second] < 120) return { why: 'quick' }; }
    tape.push([t, ...q]);
  }
  return { tape };
}
