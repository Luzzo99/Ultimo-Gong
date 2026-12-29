// People of different skill at the exercises, to see what the levels ask of them.
// Run: node tests/gymbots.mjs [runs] [kinds]   prints how often each goal is reached.
import { Beat } from '../web/src/beat.js';
import { Circuit } from '../web/src/circuit.js';
import { exercise } from '../web/src/exercise.js';
import { Fast } from '../web/src/fast.js';
import { count, GOALS, KINDS, LEVELS, LIVE } from '../web/src/games.js';
import { Run } from '../web/src/run.js';
import { rng } from '../web/src/sim.js';
import { Sparring } from '../web/src/sparring.js';

/** beat: how far from the beat, seconds (sd). slip: wrong hand or nothing at all. rt: seconds to answer a light. aim: spread of a dodge or a guard at the last moment.
 *  bait: how often a feint works. legs: seconds lost at every new mark. fast: blows a second that the thumbs can do. */
export const PEOPLE = {
  nuovo: { beat: 0.105, slip: 0.13, rt: 0.70, aim: 0.095, bait: 0.55, legs: 0.60, fast: 2.6 },
  medio: { beat: 0.070, slip: 0.06, rt: 0.54, aim: 0.065, bait: 0.30, legs: 0.38, fast: 3.6 },
  bravo: { beat: 0.047, slip: 0.025, rt: 0.43, aim: 0.045, bait: 0.12, legs: 0.24, fast: 4.8 },
  campione: { beat: 0.031, slip: 0.010, rt: 0.35, aim: 0.030, bait: 0.05, legs: 0.16, fast: 6.0 },
};
export const BODY = { stats: { power: 0, speed: 0, wind: 0, chin: 0 }, perks: {} }, SIZE = { p: 1, f: 0.915 };
export const make = (kind, o) => exercise(kind, LIVE.includes(kind) ? { player: BODY, size: SIZE, ...o } : o);

/** Somebody who plays: call it once a step. */
export function human(D, q, seed = 1) {
  if (D instanceof Circuit) { let S = null, act = null; return () => { if (D.station !== S) { S = D.station; act = human(Object.create(S, { command: { value: (c) => D.tell(c) } }), q, seed + D.i * 101); } act(); }; } // the same person at the station in progress, who speaks to the circuit
  const r = rng(seed * 7919 + 13), g = (sd) => { const u = Math.max(1e-6, r()), v = r(); return sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); }, seen = new Map(), once = (n, f) => { if (!seen.has(n)) seen.set(n, f()); return seen.get(n); }; let last = -9;
  if (D instanceof Fast) return flurries(D, q, r, g);
  if (D instanceof Run) return runner(D, q, r, g);
  if (D instanceof Beat) return () => {
    const n = D.next; if (!n) return;
    const p = once(n, () => { const j = n.of && n.j > 0 ? 1 : 1.15, crowd = Math.max(0, q.fast * (D.t - last) < 1 ? 0.03 : 0); return { off: g(q.beat * j) + crowd, bad: r() < q.slip * (n.twice ? 2 : 1) * (1 + 0.5 * D.level * (n.type !== 'straight' ? 0.3 : 0.1)), idle: r() < 0.4, done: false }; }); if (p.done) return;
    if (n.act === 'slip') { if (D.t >= n.at - 0.16 + p.off) { p.done = true; if (!p.bad) D.command({ k: 'dodge', dir: n.side === 'L' ? -1 : 1 }); } return; }
    const at = Math.max(n.at + p.off, last + 1 / q.fast); if (D.t < at) return; p.done = true; last = D.t; if (p.bad && p.idle) return;
    const side = n.side === 'B' || n.side === 'A' ? 'L' : n.side, s2 = p.bad ? (side === 'L' ? 'R' : 'L') : side; D.command({ k: 'punch', type: n.type, side: s2 }); if (n.side === 'B' && !p.bad) D.command({ k: 'punch', type: n.type, side: 'R' });
  };
  if (D.kind === 'spar') return boxer(D, q, r, g, once);
  const { m } = D; return () => { const N = D.now, { p, f } = m; if (!N) { if (D.kind === 'feet') m.move(0, 0); return; }
    const P = once(N, () => ({ off: g(q.aim), rt: Math.max(0.2, q.rt + g(q.rt * 0.16)), bad: r() < q.slip, bait: r() < q.bait, done: false })), a = f.act, left = a && a.k === 'punch' && !a.done && !a.feint ? a.hit - a.t : null;
    if (D.kind === 'feet') {
      if (N.k === 'strike') { m.move(0, 0); if (!P.done && N.t > P.rt) { P.done = true; m.punch('straight', P.bad ? (N.side === 'L' ? 'R' : 'L') : N.side); } return; }
      if (left !== null && left < 0.17 + P.off && !P.ev && !P.bad) { P.ev = true; m.evade(r() < 0.5 ? 1 : -1); }
      if (N.t < q.legs || !D.mark) return m.move(0, 0); const x = D.mark.x - p.x, z = D.mark.z - p.z, d = Math.hypot(x, z) || 1, sx = (f.x - p.x) / m.gap, sz = (f.z - p.z) / m.gap, w = g(0.25); let rr = (-x * sz + z * sx) / d, ff = (x * sx + z * sz) / d; const c = Math.cos(w), s = Math.sin(w); return m.move(rr * c - ff * s, rr * s + ff * c);
    }
    if (N.k === 'light' || N.k === 'open') { if (D.kind === 'block') m.guard(false); if (!P.done && N.t > P.rt * (N.k === 'open' ? 0.9 : 1)) { P.done = true; m.punch('straight', P.bad ? (N.side === 'L' ? 'R' : 'L') : N.side); } return; }
    if (N.k === 'feint') { if (P.bait && !P.done && N.t > 0.3) { P.done = true; m.evade(1); } return; }
    if (left === null || P.done) return;
    if (D.kind === 'dodge') { if (left < 0.17 + P.off && N.t > q.rt * 0.6) { P.done = true; m.evade((N.side === 'L') === !P.bad ? -1 : 1); } return; }
    if (!P.up && left < 0.11 + P.off * 1.3 && N.t > q.rt * 0.55) { P.up = true; m.guard(false); m.guard(true, (N.type === 'body') === !P.bad); }
  };
}
/** At the double-end ball: he starts a while after the green (later when he has to see which hand), goes on for a while after the red, and an amber may be enough to set him off. */
function flurries(D, q, r, g) {
  let turn = -1, from = 9e9, to = -9e9, next = 0, hand = 'R', stray = 9e9; const other = (s) => (s === 'L' ? 'R' : 'L'), late = (k) => Math.max(0.15, q.rt * k + g(q.rt * 0.13));
  return () => {
    const t = D.t; if (t < 0) return;
    if (D.turn !== turn) {
      turn = D.turn; stray = 9e9;
      if (D.lamp === 'green') { const s = D.b.side; from = t + late(s === 'A' ? 0.8 : 1); to = 9e9; next = from; if (s !== 'A') hand = r() < q.slip ? s : other(s); }
      if (D.lamp === 'red' && to > 9e8) to = t + late(0.7);
      if (D.lamp === 'red' && r() < q.slip) stray = t + 0.3 + r() * 0.8; if (D.lamp === 'amber' && r() < q.bait * 0.35) stray = t + late(0.8);
    }
    const hit = (s) => D.command({ k: 'punch', type: 'straight', side: s });
    if (t >= stray && t > to) { stray = 9e9; return hit(hand); }
    if (t < from || t >= to || t < next) return;
    if (r() >= q.slip) hand = other(hand); next = t + Math.max(0.05, 1 / q.fast + g(0.12 / q.fast) + Math.abs(g(q.beat * 0.2))); hit(hand);
  };
}
/** The same people in a round with a mate: what he throws is dodged, stopped or not seen at all, a good defence is answered, and in between they box. s: how good he is, 0 to 1. */
function boxer(D, q, r, g, once) {
  const { m } = D, { p, f } = m, s = Math.min(1, Math.max(0, (0.75 - q.rt) / 0.45)), other = (x) => (x === 'L' ? 'R' : 'L'), KINDS = ['straight', 'hook', 'body', 'upper']; let at = 0.8, row = [], up = -1, ans = -1, was = 0;
  return () => {
    if (m.phase !== 'fight') return; const now = m.clock, a = f.act, foe = a && a.k === 'punch' && !a.feint, left = foe && !a.done ? a.hit - a.t : null;
    if (up > 0 && now > up) { up = -1; m.guard(false); }
    if (foe && !a.done) {
      const P = once(a.id, () => ({ off: g(q.aim), see: q.rt * (0.45 + 0.25 * r()), lost: r() < q.slip * 2.2, wrong: r() < q.slip * 1.5, go: r() < 0.25 + 0.6 * s, late: r() < 0.25 + 0.5 * s, done: false }));
      if (!P.lost && !P.done && a.t > P.see) {
        if (P.go) { if (left < 0.17 + P.off) { P.done = true; if (up > 0) { up = -1; m.guard(false); } m.evade((a.side === 'L' ? -1 : 1) * (P.wrong ? -1 : 1)); row = []; } }
        else if (!P.late || left < 0.11 + P.off * 1.3) { P.done = true; m.guard(false); m.guard(true, (a.type === 'body') !== P.wrong); up = now + left + 0.12; row = []; }
      }
      if (!P.lost && (P.see < a.t || left < 0.35)) return;
    }
    if (up > 0) return;
    if (p.counter > 0) { if (was <= 0) ans = now + q.rt * 0.28 * (0.8 + 0.4 * r()); was = p.counter; if (now < ans || p.act && !p.act.dodge) return; ans = 1e9; at = now + 0.5; return m.punch(p.suits[0], r() < q.slip * 1.5 ? other(p.loaded[0]) : p.loaded[0]); }
    was = 0; if (now < at || m.gap > 1.85) return;
    if (!row.length) row = Array(1 + Math.floor(r() * (1.5 + 1.6 * s))).fill(r() < 0.7 ? p.lead : other(p.lead)).map((h, i) => [r() < 0.25 + 0.55 * s ? KINDS[Math.floor(r() * 4)] : 'straight', i % 2 ? other(h) : h]);
    if (f.guardOn && r() < s) row[0][0] = f.guardLow ? 'straight' : 'body'; if (D.thrown.includes(row[0][0] + row[0][1]) && r() < s) row[0][0] = KINDS.find((x) => !D.thrown.includes(x + row[0][1]) && (x !== 'upper' || m.gap < 1.5)) || 'hook'; // where the gloves are not, and not always the same
    const [k, h] = row.shift(); m.punch(m.gap > 1.6 && k !== 'body' ? 'straight' : k, h); at = now + (row.length ? 1.15 / Math.min(q.fast, 5) + 0.06 : (1.5 - 0.7 * s) * (0.7 + 0.6 * r()));
  };
}
/** On the road he has a rhythm of his own: he sees the band and the needle as they were a moment ago (rt, half of it when the change had been announced), sets his pace by them more or less well, and his
 *  thumbs are never quite as regular as he would like (half of `beat`: nobody has to meet a beat that somebody else gives). Sometimes the same thumb twice. */
function runner(D, q, r, g) {
  const seen = [], lag = Math.round(q.rt * 120); let foot = r() < 0.5 ? 'L' : 'R', at = 0.1 + q.rt * 0.6, bias = 0; const other = (s) => (s === 'L' ? 'R' : 'L');
  return () => {
    if (D.t < 0) return; seen.push(D.c); if (D.t < at) return;
    if (!(r() < q.slip * 0.35 && D.strides > 2)) foot = other(foot); D.command({ k: 'punch', type: 'straight', side: foot });
    const c = seen[Math.max(0, seen.length - 1 - (D.t - D.now.from < D.L.turn ? lag >> 1 : lag))]; if (D.strides > 3) bias -= (D.pace / D.c - 1) * 0.3; bias = Math.max(-0.4, Math.min(0.4, bias + g(q.beat * 0.35)));
    at = Math.max(D.t + 1 / q.fast, at + 60 / (c * (1 + bias)) + g(q.beat * 0.5));
  };
}
export function play(kind, level, who, seed, o = {}) {
  const D = make(kind, { level, seed, ...o }), act = human(D, PEOPLE[who] || who, seed); let k = 0, end = null;
  const read = D instanceof Beat ? () => { D.step(1 / 120); return D.drain(); } : () => D.step(1 / 120);
  while (!D.over && k++ < 120 * 100) { for (const e of read()) if (e.ev === 'end') end = e; act(); if (D.kind === 'block' && !D.now) D.m.guard(false); }
  if (!end) for (const e of D instanceof Beat ? D.drain() : D.step(1 / 60)) if (e.ev === 'end') end = e; return { D, y: D.y, t: D.t, end };
}

if (globalThis.process?.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) { // not when a browser reads it (whole.mjs)
  const N = +process.argv[2] || 30, kinds = process.argv[3] ? process.argv[3].split(',') : KINDS;
  for (const k of kinds) for (let l = 0; l < LEVELS; l++) {
    const row = Object.keys(PEOPLE).map((w) => {
      const R = [...Array(N)].map((_, i) => play(k, l, w, i + 1).y), mid = (f) => R.map(f).sort((a, b) => a - b)[N >> 1], G = GOALS[k][l];
      return `${w.padEnd(8)} ${String(mid((y) => y.points)).padStart(6)} ${String(mid((y) => y.score)).padStart(3)}%  ${G.slice(1).map(([x]) => `${x} ${mid((y) => y.value(x))}`).join(' ')}  [${G.map((g, i) => String(Math.round((R.filter((y) => y.stars & (1 << i)).length / N) * 100)).padStart(3)).join('')}]`;
    }); console.log(`${k} ${l + 1}  ${GOALS[k][l].map((g) => g.join(' ')).join(', ')}\n   ${row.join('\n   ')}`);
  }
}
