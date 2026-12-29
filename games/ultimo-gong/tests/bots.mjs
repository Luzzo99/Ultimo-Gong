// Simulated players of different skill, used by the balance report and the tests.
import { Match, playerSpec, rng } from '../web/src/sim.js';

// see = chance to read an attack, lag = reaction time (s), tap = seconds between punches, burst/pause = how people really
// play: a few punches, then watch. smart = picks the right punch. know = has learnt the low guard, the pivot and the counter;
// legs = how much the stick is used; eyes = he sees when he is too far to land, even if somebody else moves his feet (whoever has legs sees it anyway).
// Habits, for whoever studies what an opponent learns of them: side (+1 or -1: every dodge goes that way; with dodger: and he dodges everything), turtle (the gloves stay up
// between one series and the next; 'hi': and never go down for a punch to the body), series (always that many punches), walk (true: he
// walks straight in before every series).
export const SKILL = {
  masher: { see: 0.04, lag: 0.34, vary: 1, tap: 0.24, burst: 99, pause: 0.1, smart: 0, brave: 1, know: 0, legs: 0 },
  novice: { see: 0.48, lag: 0.36, vary: 0.45, tap: 0.38, burst: 2.4, pause: 1.0, smart: 0.25, brave: 0.35, know: 0.2, legs: 0 },
  average: { see: 0.74, lag: 0.30, vary: 0.7, tap: 0.32, burst: 2.8, pause: 0.8, smart: 0.6, brave: 0.15, know: 0.55, legs: 0.35 },
  expert: { see: 0.93, lag: 0.24, vary: 1, tap: 0.27, burst: 3.4, pause: 0.6, smart: 0.95, brave: 0.05, know: 0.92, legs: 0.8 },
};

const EARLY = { back: 0.32 }; // a step takes longer than a dodge
/** What a player does about an announced punch: [move, direction]. time: how long before contact he gets to do it; the feet need more of it. */
function answer(e, S, r, alone, gap, time) {
  const off = e.side === 'L' ? -1 : 1, any = r() < 0.5 ? 1 : -1, knows = r() < S.know; // off: away from the glove that comes
  if (S.turtle) return ['guard']; // gloves up, whatever comes
  if (S.side && S.dodger) return ['side', S.side]; // out of the way, and always by the same door
  if (knows && gap > 1.3 && time > 0.26 && r() < S.legs * (e.type === 'straight' ? 0.15 : 0.4)) return ['back']; // short blows die in front of a step back
  if (e.type === 'body') return !knows && r() < 0.85 ? ['guard'] : e.pierce || (r() < 0.45 && time > 0.16) ? ['side', off] : ['low'];
  if (!e.pierce && !(alone ? r() < 0.45 + S.smart * 0.4 : r() < 0.35 - S.smart * 0.25)) return ['guard'];
  if (knows && time > 0.2 && r() < S.legs * 0.25) return ['pivot', off];
  return ['side', S.side || (!knows || e.type === 'hook' ? off : any)];
}

/** Somebody of this skill in a match that goes on by itself: hear(events) is what has just happened, act() is what he does about it, once a step. note, tech and chain as in playMatch.
 *  via: where his punches and the rest go, if it is not straight to the match: the game itself, when it is being played in a browser (whole.mjs). */
export function hands(m, { skill, seed = 1, note = null, tech = null, chain = null, via = m }) {
  const S = typeof skill === 'string' ? SKILL[skill] : skill, r = rng(seed * 7919 + 13), p = m.p;
  let next = 0.6, left = 2, todo = [], guardUntil = 0, wantTap = 0, down = 0, walkT = 0, lookT = 0, came = false, row = [];
  const kinds = ['straight', 'hook', 'upper', 'body'], walk = (x, y, t) => { via.move(x, y); walkT = m.clock + t; }, edge = () => Math.max(Math.abs(p.x), Math.abs(p.z));
  const hear = (list) => {
    for (const e of list) {
      if (e.ev === 'punch' && e.who === 'f' && !e.feint && r() < S.see) {
        const act = m.clock + S.lag * (0.85 + r() * 0.3), at = m.clock + e.hit, [k, dir] = answer(e, S, r, !m.ai.plan.length, m.gap, at - act); if (note) note(k, m.f.act, m);
        // Dodges come late enough for the counter if skilled, the gloves as soon as the eyes have understood.
        if (k === 'guard' || k === 'low') todo.push({ t: act, k: 'guard', low: k === 'low', until: at + 0.12 });
        else todo.push({ t: Math.max(act, at - (EARLY[k] || 0.14) - (1 - S.smart) * r() * 0.16), k, dir, until: at });
      }
      if (e.ev === 'punch' && e.who === 'f' && e.feint && r() < S.see * 0.35) todo.push({ t: m.clock + S.lag, k: 'side', dir: 1 });
      if (e.ev === 'knockdown' && e.who === 'p') { wantTap = m.clock + 1.7; down = 0; }
    }
  };
  const act = () => {
    if (m.phase === 'count' && m.count.who === 'p' && m.clock > wantTap) { via.tap(down++ % 2 ? 'L' : 'R'); wantTap = m.clock + 0.15 + r() * 0.06; }
    if (m.phase === 'break') { via.corner(p.hp < p.max * 0.5 ? 'ice' : 'grit'); todo = []; guardUntil = walkT = 0; via.guard(false); next = m.clock + 0.6; return; }
    if (m.phase !== 'fight') { via.guard(false); if (walkT) { walkT = 0; via.move(0, 0); } return; }
    for (const a of todo) if (!a.done && m.clock >= a.t) {
      a.done = true;
      if (a.k === 'guard') { via.guard(true, a.low && S.turtle !== 'hi'); guardUntil = a.until; continue; }
      via.guard(false); next = Math.max(next, m.clock + 0.16);
      if (a.k === 'back') walk(0, -1, a.until - m.clock); else if (a.k === 'pivot') via.pivot(a.dir); else via.evade(a.dir);
    }
    todo = todo.filter((a) => !a.done);
    if (p.guardOn && m.clock > guardUntil) via.guard(false);
    if (S.turtle && !p.guardOn && !p.act && m.clock < next - 0.1) { via.guard(true, false); guardUntil = next - 0.05; }
    if (walkT && m.clock > walkT) { walkT = 0; via.move(0, 0); }
    const now = m.f.act, danger = now && now.k === 'punch' && !now.done && !now.feint, wall = m.ai.wall > 0 && S.smart > 0.5;
    if (S.legs && !walkT && !p.act && !danger && m.clock > lookT) { // the feet: breath from afar, back in when it is time, away from the ropes
      lookT = m.clock + 0.25;
      if (edge() > 2.1 && r() < S.legs * 0.5) { const s = { x: m.f.x - p.x, z: m.f.z - p.z }; via.pivot(p.x * -s.z + p.z * s.x > 0 ? -1 : 1); } else if (p.st < p.stMax * 0.35 && m.gap < 1.9 && edge() < 1.8 && r() < S.legs) walk(0, -1, 0.5);
    }
    if (p.act && p.act.k === 'special' && !p.act.tapped && p.act.t > p.act.sweet + (r() - 0.5) * 0.3 * (1.2 - S.smart)) via.tap('R');
    const hot = p.counter > 0 || m.f.open > 0 || m.f.stun > 0, sees = S.legs || S.eyes, far = sees && m.gap > 1.58 && !p.act;
    if (S.walk && !came && m.clock > next - 0.3 && !p.act && !danger) { came = true; via.guard(false); walk(0, 1, 0.5); } // straight in, every time
    if (far && m.clock > next && !p.guardOn && !danger && !wall && p.st > p.stMax * 0.35) { if (!walkT && S.legs) walk(0, 1, 0.12); } // whoever uses the feet measures the distance first
    else if (m.clock > next && !p.guardOn && !wall && (!danger || r() < S.brave * 0.03 || hot) && (p.st > p.stMax * 0.3 * S.smart || hot) && !todo.length) {
      const way = tech && m.what();
      if (way && way.k !== 'sign' && r() < (tech.use ?? (way.k === 'finish' ? 0.2 + S.know * 0.8 : S.know * 0.7))) via.special();
      else if (p.grit >= 100 && r() < 0.5) via.special();
      else {
        const f = m.f, last = p.act ? p.act.side : r() < 0.5 ? 'L' : 'R'; let side = last === 'L' ? 'R' : 'L', k = hot && r() < S.smart ? (r() < 0.5 ? 'hook' : 'upper') : r() < S.vary ? kinds[Math.floor(r() * 4)] : 'straight';
        if (p.counter > 0 && r() < S.smart * Math.max(0.4, S.know)) { k = p.suits[Math.floor(r() * p.suits.length)]; if (!p.loaded.includes(side)) side = p.loaded[0]; } // the lit glove
        else if (!hot && r() < S.smart * 0.6 && f.guardOn) k = f.guardLow ? 'hook' : r() < 0.5 ? 'body' : 'upper';
        if (sees && m.gap > 1.45 && k !== 'body') k = 'straight';
        if (m.rule === 'body' && r() < 0.35 + S.smart * 0.6) k = 'body'; // tonight nothing else counts
        if (chain && !(p.counter > 0)) { if (!row.length) row = [...chain[Math.floor(r() * chain.length)]]; [k, side] = row.shift().split(' '); } // he has learned his combinations and throws nothing else
        if (walkT && p.go.f < 0) { walkT = 0; via.move(0, 0); } // on the way back a punch has no step in it
        via.punch(k, side);
      }
      left--;
      next = m.clock + S.tap * (0.8 + r() * 0.5);
      if (left <= 0 && !hot) { left = S.series || Math.max(1, Math.round(S.burst * (0.6 + r() * 0.8))); const rest = S.pause * (0.6 + r() * 0.8); next = m.clock + S.tap + rest; if (r() < S.legs * 0.5) walk(r() < 0.5 ? 1 : -1, edge() < 1.7 ? -0.5 : 0.3, Math.min(0.5, rest * 0.7)); came = false; }
    }
  };
  return { hear, act };
}

/** note(answer, punch): told about every decision, for whoever studies them. tech: { moves, finish }, the techniques he has learned (none if it is
 *  left out); he uses them as often as he knows how to use the rest, or as often as tech.use says (1: every time that they are possible).
 *  chain: combinations, lists of punches; with them he throws nothing else when he is not answering.
 *  each(m): called at every step, for whoever walks in his place (steps.js) or measures him. */
export function playMatch({ stats, foe, seed, skill, ease = 0, perks, note = null, tech = null, chain = null, each = null, ...more }) {
  const m = new Match({ player: { ...playerSpec(stats, perks), ...tech }, foe, seed, ease, ...more }), H = hands(m, { skill, seed, note, tech, chain });
  m.start();
  for (let steps = 0; m.phase !== 'over' && steps < 120 * 60 * 14; steps++) { m.step(); if (each) each(m); H.hear(m.drain()); H.act(); }
  return { ...m.result, secs: m.clock, p: m.p, f: m.f, m };
}
