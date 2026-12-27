// What the automatic steps (steps.js) do to a fight: the same players with their own legs, with those steps instead, and with none.
//   node tests/legs.mjs [fights for each opponent] [who,who…] [own,auto,none] [home | world | id,id…]      EACH=1: every opponent too. P=3: processes. HZ=60: pictures a second
// One line each: fights won; share of the time with the hook and the straight within reach, too far for either, on the ropes; punches that fall short; blows of
// the opponent that miss somebody who has done nothing; changes of direction in a minute; share of the time on the move; breath; blows given and taken in a minute.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ALL, FOES } from '../web/src/roster.js';
import { REACH } from '../web/src/moves.js';
import { ROPES } from '../web/src/feet.js';
import { rng } from '../web/src/sim.js';
import { Steps } from '../web/src/steps.js';
import { card, STOPS } from '../web/src/world.js';
import { playMatch, SKILL } from './bots.mjs';
import { body } from './ladder.mjs';
import { expected } from './balance.mjs';

const EVERY = Math.round(120 / (+process.env.HZ || 60));
/** Players of these tests. walker: a novice who uses the stick as much as the average one does. */
export const WHO = { novice: SKILL.novice, walker: { ...SKILL.novice, legs: SKILL.average.legs }, average: SKILL.average, expert: SKILL.expert };
/** The same player when his legs are not his own business: he still sees how far the other one is, if he did before. */
export const seated = (S, eyes = S.legs) => ({ ...S, legs: 0, eyes });
/** The opponent as the career has him, and the body one has by then. */
export function night(f) { const i = FOES.indexOf(f); if (i >= 0) return { stats: expected(i), foe: f }; const p = STOPS.find((x) => x.foe === f.id && ['bout', 'title', 'rival'].includes(x.kind)); if (!p) return null; const c = card(p, 0, p.lv); return { ...body(p.lv), foe: c.foe, rule: c.rule, rounds: c.rounds, roundTime: c.time }; }

/** Looks at a fight from outside, a step at a time. */
export function meter() {
  const q = { n: 0, near: 0, far: 0, ropes: 0, turns: 0, moves: 0, air: 0, thrown: 0, short: 0, came: 0, spared: 0, given: 0, taken: 0, starts: 0, pain: 0 }; let way = null, was = false;
  return Object.assign((m) => {
    if (m.phase !== 'fight') return; const { p, f } = m, k = p.size, d = m.gap, g = p.go, l = Math.hypot(g.r, g.f); q.n++; q.near += d <= (REACH.hook.best[0] + REACH.hook.step) * k; q.far += d > (REACH.straight.best[1] + REACH.straight.step) * k; q.ropes += Math.max(Math.abs(p.x), Math.abs(p.z)) > ROPES - 0.4; q.air += p.st / p.stMax; q.moves += l > 0.12;
    if (l > 0.12) { if (!was) q.starts++; const back = way && way[0] * g.r + way[1] * g.f < -0.02; q.turns += !!back; if (!way || back || l > 0.2) way = [g.r, g.f]; } was = l > 0.12;
    for (const e of m.events) {
      if (e.ev === 'punch' && !e.feint) { if (e.who === 'p') q.thrown++; else q.came++; } if (e.ev === 'whiff' && e.who === 'p' && e.why === 'short') q.short++;
      if (e.ev === 'whiff' && e.who === 'f' && !(p.last && m.clock - p.last.at < 0.8)) q.spared++; if (e.ev === 'hit') { if (e.who === 'f') q.given++; else { q.taken++; q.pain += e.dmg / p.max; } }
    }
  }, { q });
}
/** One fight. legs: own, auto or none. */
export function fight(f, who, legs, seed, Kind = Steps) {
  const eye = meter(), S = WHO[who], st = legs === 'auto' ? new Kind({ rnd: rng(seed * 31 + 5) }) : null;
  const r = playMatch({ ...night(f), seed, skill: legs === 'own' ? S : legs === 'auto' ? seated(S) : seated(S, 0), each: (m) => { if (st && m.ticks % EVERY === 0) { const g = st.step(EVERY / 120, m); if (g) m.move(g.r, g.f); } eye(m); } });
  return { won: r.winner === 'p', secs: r.secs, stop: r.m.ai.told.stop || 0, ...eye.q };
}
const list = (what) => ALL.filter((f) => night(f) && (!what || (what === 'home' ? FOES.includes(f) : what === 'world' ? !FOES.includes(f) : what.split(',').includes(f.id))));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [N, who, legs, what] = [+(process.argv[2] || 20), (process.argv[3] || 'novice,average').split(','), (process.argv[4] || 'own,auto,none').split(','), process.argv[5] || ''], P = +(process.env.P || 3), foes = list(what);
  if (process.send) { process.on('message', ({ w, l, i }) => { const T = {}, by = {}; for (const f of foes) for (let k = i; k < N; k += P) { const r = fight(f, w, l, 77 + k * 101); for (const x in r) T[x] = (T[x] || 0) + +r[x]; by[f.id] = (by[f.id] || 0) + r.won; } process.send({ T, by }); }); } else {
    const kids = Array.from({ length: P }, () => fork(fileURLToPath(import.meta.url), process.argv.slice(2))), ask = (kid, q) => new Promise((ok) => { kid.once('message', ok); kid.send(q); }), rows = [];
    console.log(`${foes.length} opponents, ${foes.length * N} fights a line`); console.log('who      legs   won    near   far  ropes  short  spared  turns/min starts/min moving breath  given taken /min  pain  secs stops');
    for (const w of who) for (const l of legs) {
      const out = await Promise.all(kids.map((kid, i) => ask(kid, { w, l, i }))), T = {}, by = {}; for (const o of out) { for (const x in o.T) T[x] = (T[x] || 0) + o.T[x]; for (const x in o.by) by[x] = (by[x] || 0) + o.by[x]; }
      const n = foes.length * N, pc = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`.padStart(6), min = T.n / 7200, per = (a) => (a / min).toFixed(1).padStart(6); rows.push(by);
      console.log(w.padEnd(8), l.padEnd(5), pc(T.won, n), pc(T.near, T.n), pc(T.far, T.n), pc(T.ropes, T.n), pc(T.short, T.thrown), pc(T.spared, T.came), per(T.turns), per(T.starts), '  ', pc(T.moves, T.n), pc(T.air, T.n), per(T.given), per(T.taken), '    ', pc(T.pain, T.came), (T.secs / n).toFixed(0).padStart(4), (T.stop / n).toFixed(2));
    }
    if (process.env.EACH) for (const f of foes) console.log(f.id.padEnd(12), rows.map((r) => `${Math.round((100 * r[f.id]) / N)}`.padStart(4)).join(' ')); for (const k of kids) k.disconnect();
  }
}
