// An exercise played again from its tape, without anybody playing: the same rules, seed and boxer give the same result. The server does this with
// every session, because it does not believe what a phone says; the tests do it to be sure that it can.
import { CLOCK, exercise, FLOOR } from './exercise.js';
import { READY } from './beat.js';
import { DT } from './sim.js';
import { GOALS } from './games.js';
import { give, order } from './net.js';

/** Raised when the rules or the numbers of an exercise change: a phone with an old page and the server would not count the same points. */
export const RULES = 1;
/** Whether there are rules to play it with. */
export const can = (kind) => Object.hasOwn(CLOCK, kind) || Object.hasOwn(FLOOR, kind);
/** It is played on the rules of the ring: its tape is made of orders. */
export const ring = (kind) => Object.hasOwn(FLOOR, kind);
const SPARE = 20; // seconds: the last blow may be on its way at the bell, and a rope that has been tripped over takes its time
/** How long it can last from the moment it is on the screen, in seconds. */
export const lasts = (D) => READY + (D.len || D.L.len);

/**
 * o: { level, seed, south } and, for the ring, { player, size } and for sparring { lv }: the ones it was played with. tape: as beat.js, tape.js and sparring.js write it;
 * what is not an order is left out. Returns { D: the exercise as it was at its end, n: ticks, left: rows that came after the end, end: its last word }.
 */
export function again(kind, o, tape) {
  const D = exercise(kind, o), m = D.m, most = Math.ceil((lasts(D) + SPARE) / DT); let i = 0, n = 0, end = null;
  const hear = (list) => { for (const e of list) if (e.ev === 'end') end = e; };
  for (; !D.over && n < most; n++) {
    for (; i < tape.length && tape[i][0] <= n; i++) { const w = tape[i]; if (m) { const c = order(w[1]); if (c) give(m, m.p, c); } else D.tell(w[1] === 'p' ? { k: 'punch', type: w[2], side: w[3], ago: w[4] } : { k: 'dodge', dir: w[2] }); }
    if (m) hear(D.step(DT)); else { D.ticks++; D.step(DT); hear(D.drain()); }
  }
  return { D, n, left: tape.length - i, end };
}
/** The result of it, { kind, level, points, score, stars, why, ticks, values: of the three goals, left }, or null if it never ended. */
export function replay(kind, o, tape) {
  const { D, n, left, end } = again(kind, o, tape); if (!D.over) return null; const { y } = D;
  return { kind, level: y.level, points: y.points, score: y.score, stars: y.stars, why: end?.why || '', ticks: n, left, values: Object.fromEntries(GOALS[kind][y.level].map(([w]) => [w, y.value(w)])) };
}
