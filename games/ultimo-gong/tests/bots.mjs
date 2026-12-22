// Simulated players of different skill, used by the balance report and the tests.
import { Match, DT, playerSpec, rng } from '../web/src/sim.js';

// see = chance to read an attack, lag = reaction time (s), tap = seconds between punches,
// burst/pause = how people really play: a few punches, then watch. smart = picks the right punch.
export const SKILL = {
  masher: { see: 0.04, lag: 0.34, vary: 1, tap: 0.24, burst: 99, pause: 0.1, smart: 0, brave: 1 },
  novice: { see: 0.48, lag: 0.36, vary: 0.45, tap: 0.38, burst: 2.4, pause: 1.0, smart: 0.25, brave: 0.35 },
  average: { see: 0.74, lag: 0.30, vary: 0.7, tap: 0.32, burst: 2.8, pause: 0.8, smart: 0.6, brave: 0.15 },
  expert: { see: 0.93, lag: 0.24, vary: 1, tap: 0.27, burst: 3.4, pause: 0.6, smart: 0.95, brave: 0.05 },
};

export function playMatch({ stats, foe, seed, skill, ease = 0, perks }) {
  const S = SKILL[skill], r = rng(seed * 7919 + 13), m = new Match({ player: playerSpec(stats, perks), foe, seed, ease });
  let next = 0.6, left = 2, todo = [], guardUntil = 0, wantTap = 0, down = 0, steps = 0;
  const kinds = ['straight', 'hook', 'upper', 'body'];
  m.start();
  while (m.phase !== 'over' && steps++ < 120 * 60 * 14) {
    m.step();
    for (const e of m.drain()) {
      if (e.ev === 'punch' && e.who === 'f' && !e.feint && r() < S.see) {
        const act = m.clock + S.lag * (0.85 + r() * 0.3), at = m.clock + e.hit, from = e.side === 'L' ? 1 : -1;
        // Slip late enough for the counter if skilled, guard otherwise.
        if (e.type === 'body') todo.push({ t: act, k: 'guard', until: at + 0.12 });
        else if (e.pierce || (m.ai.plan.length ? r() < 0.35 - S.smart * 0.25 : r() < 0.45 + S.smart * 0.4)) todo.push({ t: Math.max(act, at - 0.14 - (1 - S.smart) * r() * 0.16), k: 'slip', dir: -from });
        else todo.push({ t: act, k: 'guard', until: at + 0.12 });
      }
      if (e.ev === 'punch' && e.who === 'f' && e.feint && r() < S.see * 0.35) todo.push({ t: m.clock + S.lag, k: 'slip', dir: 1 });
      if (e.ev === 'knockdown' && e.who === 'p') { wantTap = m.clock + 1.7; down = 0; }
    }
    if (m.phase === 'count' && m.count.who === 'p' && m.clock > wantTap) { m.tap(down++ % 2 ? 'L' : 'R'); wantTap = m.clock + 0.15 + r() * 0.06; }
    if (m.phase === 'break') { m.corner(m.p.hp < m.p.max * 0.5 ? 'ice' : 'grit'); todo = []; guardUntil = 0; m.guard(false); next = m.clock + 0.6; continue; }
    if (m.phase !== 'fight') { m.guard(false); continue; }
    for (const a of todo) if (!a.done && m.clock >= a.t) { a.done = true; if (a.k === 'slip') { m.guard(false); m.slip(a.dir); next = Math.max(next, m.clock + 0.16); } else { m.guard(true); guardUntil = a.until; } }
    todo = todo.filter((a) => !a.done);
    if (m.p.guardOn && m.clock > guardUntil) m.guard(false);
    const act = m.f.act, danger = act && act.k === 'punch' && !act.done && !act.feint, wall = m.ai.wall > 0 && S.smart > 0.5;
    if (m.p.act && m.p.act.k === 'special' && !m.p.act.tapped && m.p.act.t > m.p.act.sweet + (r() - 0.5) * 0.3 * (1.2 - S.smart)) m.tap('R');
    const hot = m.p.counter > 0 || m.f.open > 0 || m.f.stun > 0;
    if (m.clock > next && !m.p.guardOn && !wall && (!danger || r() < S.brave * 0.03 || hot) && (m.p.st > m.p.stMax * 0.3 * S.smart || hot) && !todo.length) {
      if (m.p.grit >= 100 && r() < 0.5) m.special();
      else {
        const f = m.f;
        let k = hot && r() < S.smart ? (r() < 0.5 ? 'hook' : 'upper') : r() < S.vary ? kinds[Math.floor(r() * 4)] : 'straight';
        if (!hot && r() < S.smart * 0.6 && f.guardOn) k = f.guardLow ? 'hook' : r() < 0.5 ? 'body' : 'upper';
        const last = m.p.act ? m.p.act.side : r() < 0.5 ? 'L' : 'R';
        m.punch(k, last === 'L' ? 'R' : 'L');
      }
      left--;
      next = m.clock + S.tap * (0.8 + r() * 0.5);
      if (left <= 0 && !hot) { left = Math.max(1, Math.round(S.burst * (0.6 + r() * 0.8))); next = m.clock + S.tap + S.pause * (0.6 + r() * 0.8); }
    }
  }
  return { ...m.result, secs: m.clock, p: m.p, f: m.f, m };
}
