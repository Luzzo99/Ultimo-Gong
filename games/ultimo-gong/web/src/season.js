// Seasons without end, for whoever is champion of the world: six fights and a final, drawn by lot among the boxers he has already beaten, who come
// back as strong as he is now. The final is against one who has held a belt or is a Legend, and one of the six is fought with one of the seven special rules. No calendar and nothing to
// pay: a season waits for as long as he likes, and a fight that is lost can be fought again. Pure rules: career.js settles the fights (settleSeason).
import { ONCE } from './divisions.js';
import { clamp } from './moves.js';
import { ALL, foe } from './roster.js';
import { BELTS } from './ranking.js';
import { rng } from './sim.js';
import { ACT, beat, homeOf, leveled, own, stage, STOPS, TOP } from './world.js';

export const SIX = 6, ALL_OF = SIX + 1, BADGES = 40; // the fights before the final, all of them, and how many badges are kept
export const PURSE = { fight: 500, final: 2000, lost: 100 }; // small: a champion does not do it for the money
/** The seven rules, as the dares of the world tour use them: rounds, seconds, and what is left between one opponent and the next. */
const DARES = STOPS.filter((p) => p.kind === 'dare'), dare = (k) => DARES.find((p) => p.rule.k === k);
export const RULES = DARES.map((p) => p.rule.k);
const RAMP = 0.8; // how many levels under his own the first fight is

/** won: how many he has won; badges: one for each, the latest at the end, [number, who was in the final, how many fights he lost on the way]; last: everybody he met in the last one; now: the one going on;
 *  owed: one was won when that was the goal of the last division, and its prize is still to be taken (ONCE in divisions.js). A save that does not say it is of that time. */
export const none = () => ({ won: 0, badges: [], last: [], now: null, owed: false });
export const open = (s) => s.won.includes('mo-title');
/** Whoever has held a belt and has lost it to him, and the Legends that he has beaten: too much for a fight like the others, just right for a final. */
export const champions = (s) => [...new Set([...BELTS, ...ACT].map((b) => b.foe))].filter((id) => id && beat(s, id));
const others = (s, C = champions(s)) => ALL.map((f) => f.id).filter((id) => beat(s, id) && !C.includes(id));

/** A new season. The same seed draws the same one, for the same career. Nobody comes twice, and nobody comes back from the season before as long as there are enough others.
 *  { foes: the six, the easiest of them first, and the one of the final; rule, at: which rule and in which of the six; more: the two who come with him when the rule is three in a row;
 *  i: the fight to be fought; leg, hp: how far, and with how much health, among the three; lost: how many fights were lost } */
export function draw(s, seed) {
  const r = rng(seed), last = s.season.last, mix = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return [...a.filter((id) => !last.includes(id)), ...a.filter((id) => last.includes(id))]; };
  const end = mix(champions(s))[0], pool = mix(others(s)), six = pool.slice(0, SIX).sort((a, b) => own(foe(a)) - own(foe(b))), free = pool.filter((id) => !last.includes(id)).length;
  const rules = RULES.filter((k) => k !== 'chain' || free >= SIX + 2), rule = rules[Math.floor(r() * rules.length)], at = 1 + Math.floor(r() * (SIX - 1)); // not the first one: it says what a season is
  return { foes: [...six, end], rule, at, more: rule === 'chain' ? pool.slice(SIX, SIX + 2) : [], i: 0, leg: 0, hp: 1, lost: 0 };
}
/** Everybody in it. */
export const cast = (N) => [...N.foes, ...N.more];
/** Accepts anything, and keeps only a season that this career can really be fighting. */
export function mend(raw, s) {
  const S = none(); if (!raw || typeof raw !== 'object' || !open(s)) return S; const n = (v, hi) => (typeof v === 'number' && v > 0 ? Math.min(hi, Math.round(v)) : 0), known = (id) => beat(s, id), C = champions(s);
  S.won = n(raw.won, 1e6); S.owed = S.won > 0 && raw.owed !== false && !s.paid.includes(ONCE); if (Array.isArray(raw.badges)) S.badges = raw.badges.filter((b) => Array.isArray(b) && n(b[0], S.won) && C.includes(b[1])).map((b) => [n(b[0], S.won), b[1], n(b[2], 999)]).slice(-BADGES); if (Array.isArray(raw.last)) S.last = [...new Set(raw.last.filter(known))].slice(0, ALL_OF + 2);
  const N = raw.now; if (!N || typeof N !== 'object' || !Array.isArray(N.foes) || N.foes.length !== ALL_OF || !RULES.includes(N.rule)) return S; const more = N.rule === 'chain' && Array.isArray(N.more) ? N.more : [], all = [...N.foes, ...more];
  if (!all.every(known) || new Set(all).size !== all.length || !C.includes(N.foes[SIX]) || more.length !== (N.rule === 'chain' ? 2 : 0) || !(n(N.at, SIX - 1) > 0)) return S;
  const now = { foes: [...N.foes], rule: N.rule, at: n(N.at, SIX - 1), more: [...more], i: n(N.i, SIX), leg: 0, hp: 1, lost: n(N.lost, 999) }; if (now.rule === 'chain' && now.i === now.at) { now.leg = n(N.leg, 2); if (now.leg && typeof N.hp === 'number') now.hp = clamp(N.hp, 0.05, 1); } S.now = now; return S;
}
/** How strong they are in the fight number i: a little less than he is at the beginning, as much as he is in the final, and never less than they are of their own. */
export const levelAt = (s, i) => clamp(stage(s) - RAMP * (1 - i / SIX), 0, TOP);
/** The next fight, as main.js wants it, less `me`. null: no season is going on. */
export function deal(s) {
  const N = s.season.now; if (!N) return null; const p = N.i === N.at ? dare(N.rule) : null, chain = !!p && N.rule === 'chain', f = foe(chain ? [N.foes[N.i], ...N.more][N.leg] : N.foes[N.i]), home = homeOf(f), last = N.i === SIX;
  return { season: s.season.won + 1, i: N.i, last, foe: leveled(f, Math.max(own(f), levelAt(s, N.i))), stop: null, step: chain ? N.leg : 0, of: chain ? 3 : 1, carry: chain && N.leg ? N.hp : 1, rule: p ? p.rule : null, rounds: p ? p.rounds : last ? 5 : 3, time: (p && p.time) || 60, arena: home.arena, song: home.song, heal: p?.heal ?? 0.5 };
}
