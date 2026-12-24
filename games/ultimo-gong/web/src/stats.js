// The ten stats of a boxer in the player's hands, from 0 to 100: where they start, how far they can go, how they grow, and what
// each one does in the ring. The opponents keep their own numbers (roster.js): all this is for whoever plays a boxer.
import { bars, BARS, worth } from './profile.js';
import { clamp } from './moves.js';
import { COMBOS, playerSpec } from './sim.js';

export const STATS = BARS;
/** Where the player's own boxer starts, in everything. At this value the stats that the four old qualities do not cover change nothing. */
export const START = 40;
/** What fights teach your own boxer: the craft. The body (power, speed, stamina, recovery, chin) is built in the gym as it always was. */
export const CRAFT = ['accuracy', 'technique', 'defense', 'evasion', 'balance'];
/** The six ranks. A boxer of the roster has the rank of his worth in the career: the overall he starts with in your corner, and
 *  how far he can get. The strongest starts with three quarters of what he can become. */
export const TIERS = [
  { id: 'rookie', worth: 60, start: 45, max: 80 }, { id: 'amateur', worth: 69, start: 52, max: 84 }, { id: 'pro', worth: 76, start: 60, max: 88 },
  { id: 'elite', worth: 83, start: 66, max: 92 }, { id: 'legend', worth: 91, start: 71, max: 96 }, { id: 'mythic', worth: 100, start: 75, max: 100 },
];
export const tierOf = (f) => TIERS.find((t) => worth(f) <= t.worth);
/** The rank that an overall has reached: for the player's own boxer, who has no worth of his own. */
export const rankOf = (o) => TIERS.reduce((best, t) => (o >= t.start ? t : best), TIERS[0]);
export const overall = (st) => Math.round(STATS.reduce((a, k) => a + st[k], 0) / STATS.length);

/** What each style gives and takes in your corner: as much as it gives. */
export const STYLE_PERKS = {
  picchiatore: { power: 10, speed: -6, evasion: -4 }, velocista: { speed: 10, power: -6, chin: -4 }, stilista: { accuracy: 8, evasion: 4, power: -6, chin: -6 },
  incontrista: { technique: 8, defense: 4, stamina: -6, speed: -6 }, incalzatore: { stamina: 8, recovery: 6, defense: -8, accuracy: -6 },
  demolitore: { power: 6, stamina: 6, speed: -6, evasion: -6 }, illusionista: { evasion: 10, technique: 4, balance: -6, chin: -8 },
  incassatore: { chin: 12, balance: 6, speed: -10, evasion: -8 }, completo: {},
};

/** A boxer of the roster in your corner: what he starts with and the most each stat can get to. His shape is the one the fight
 *  shows (better and worse than those around him, a half more marked) with what his style gives and takes. */
export function corner(f) {
  const t = tierOf(f), b = bars(f), w = worth(f), perk = STYLE_PERKS[f.style] || {};
  let v = STATS.map((k) => t.start + 1.5 * (b[k] - w) + (perk[k] || 0));
  for (let i = 0; i < 6; i++) { v = v.map((x) => clamp(x, 25, 95)); const d = t.start - v.reduce((a, x) => a + x, 0) / v.length; v = v.map((x) => x + d); }
  const base = {}, cap = {}; STATS.forEach((k, i) => { base[k] = Math.round(clamp(v[i], 25, 95)); cap[k] = Math.min(100, base[k] + t.max - t.start); });
  return { base, cap };
}
/** The player's own boxer: what the gym has made of the four qualities it has always trained, and the others from the first day. */
export function mine(q) {
  const base = Object.fromEntries(STATS.map((k) => [k, START]));
  base.power += 5 * q.power; base.speed += 5 * q.speed; base.stamina += 5 * q.wind; base.recovery += 5 * q.wind; base.chin += 5 * q.chin;
  return { base, cap: Object.fromEntries(STATS.map((k) => [k, 100])) };
}
/** Start and growth together, none beyond its cap. */
export const current = (base, cap, pts = {}) => Object.fromEntries(STATS.map((k) => [k, Math.min(cap[k], base[k] + (pts[k] || 0))]));

// ---- in the ring --------------------------------------------------------------------
/** What the ten stats are for the rules of the fight. Everything at 40 is the boxer of the first day. */
export function engine(st, perks = {}, recipes = []) {
  const up = (k) => st[k] - START, lv = (k) => up(k) / 5;
  const S = playerSpec({ power: lv('power'), speed: lv('speed'), wind: lv('stamina'), chin: lv('chin') }, perks);
  S.regen = 1 + lv('recovery') * 0.05;
  S.guardMax += lv('defense') * 1.25;
  return Object.assign(S, {
    aim: up('accuracy') * 0.003, // share that is recovered of a glancing blow, or of one from the wrong distance
    cost: 1 - up('technique') * 0.002, // breath a punch takes
    combo: 1 + up('technique') * 0.004, // what a combination adds
    leak: 1 - up('defense') * 0.003, // damage that goes through the gloves
    slip: 1 + up('evasion') * 0.002, // how far the head goes in a dodge
    window: 1 + up('evasion') * 0.003, // how long a perfect dodge and a parry forgive
    dodge: 1 - up('evasion') * 0.002, // breath a dodge takes
    steady: 1 - up('balance') * 0.003, // balance lost when hit, or when missing
    recipes,
  });
}

// ---- his own combination --------------------------------------------------------------
const mirror = (s) => (s === 'L' ? 'R' : 'L'), TYPE = { '': 'straight', H: 'hook', U: 'upper', B: 'body' };
/** The punches meant of a script, as the combinations of the player are written: the orthodox way round. */
const written = (f, script) => script.split(' ').filter((t) => /^[HUB]?[LR]\*?$/.test(t)).map((t) => { const x = t.replace('*', ''), side = x.at(-1); return `${TYPE[x.slice(0, -1)]} ${f.south ? mirror(side) : side}`; });
/** Every boxer of the roster has one combination of his own when you play him: his signature, or the series he likes best,
 *  as long as it is not one of those that everybody has. */
export function recipe(f) {
  const known = new Set(COMBOS.map((c) => c.seq.join())), own = [f.sig.script, ...[...f.seqs].sort((a, b) => b[0] - a[0]).map((q) => q[1])].map((s) => written(f, s).slice(0, 4));
  let seq = own.find((q) => q.length > 2 && !known.has(q.join())) || own.find((q) => q.length > 1 && !known.has(q.join())) || ['straight L', ...own.find((q) => q.length)];
  if (known.has(seq.join())) seq = ['straight L', ...seq].slice(0, 4);
  return { id: `firma-${f.id}`, name: f.sig.name, seq, bonus: Math.round((1 + 0.15 * seq.length) * 100) / 100 };
}

// ---- growth ---------------------------------------------------------------------------
export const POINTS = 3; // stat points that a level brings
/** The experience it takes to reach level n: each level asks a little more than the one before. */
export const xpFor = (n) => 200 * n + 30 * n * (n - 1);
export function levelOfXp(xp) { let n = 0; while (xpFor(n + 1) <= xp) n++; return n; }
/** What a fight is worth. winner and how: as the match tells them; opp and me: the overall of the two; free: outside the career. */
export function fightXp({ winner, how, opp, me, free = false }) {
  const base = winner === 'p' ? (how === 'PUNTI' ? 100 : 125) : winner === 'f' ? 50 : 70;
  return Math.round(base * clamp((opp / me) ** 2, 0.4, 2) * (free ? 0.5 : 1));
}
/** What happened in a fight that the experience cares about, from the match. */
export function tallyOf(m) {
  const p = m.p.stat;
  return { thrown: p.thrown, landed: p.landed, power: p.power, dodged: p.dodged, parried: p.parried, blocked: p.blocked, countered: p.countered, combos: p.combos, loaded: p.loaded || 0, downsGiven: m.f.downs, downsTaken: m.p.downs, taken: m.f.stat.dmg, rounds: m.round };
}
/** What a fight has exercised, stat by stat: the points of a level go where the work was. */
export function work(t) {
  return {
    power: t.power + 4 * t.downsGiven, speed: t.landed * 0.5, accuracy: t.thrown ? (t.landed * t.landed) / t.thrown : 0,
    technique: 3 * t.combos + 2 * t.countered, defense: 2 * t.parried + t.blocked, evasion: 2 * t.dodged,
    stamina: 4 * t.rounds, recovery: 3 * t.rounds, balance: 2 * t.loaded + t.countered + t.rounds, chin: t.taken / 12 + 6 * t.downsTaken,
  };
}
/** `points` whole points, shared in proportion to the work, never past the room that each stat has left. */
export function spread(points, weights, room) {
  const got = {};
  for (let i = 0; i < points; i++) {
    let best = null, top = -1;
    for (const k of STATS) { const n = got[k] || 0; if (n >= room[k]) continue; const v = ((weights[k] || 0) + 0.01) / (n + 1); if (v > top) { top = v; best = k; } }
    if (!best) break;
    got[best] = (got[best] || 0) + 1;
  }
  return got;
}
export const BLANK = Object.freeze({ xp: 0, lv: 0, pts: Object.freeze({}), use: Object.freeze({}) });
/** Adds a fight to the record of a boxer and says what changed. rec: { xp, lv (levels already paid), pts, use }. open: the only
 *  stats that levels can raise, if not all. */
export function grow(rec, xp, used, base, cap, open = STATS) {
  for (const k of STATS) if (used[k]) rec.use[k] = Math.round(((rec.use[k] || 0) + used[k]) * 10) / 10;
  rec.xp += xp;
  const level = levelOfXp(rec.xp), out = { xp, level, up: level - rec.lv, gains: {} };
  if (out.up > 0) {
    const now = current(base, cap, rec.pts), room = Object.fromEntries(STATS.map((k) => [k, open.includes(k) ? Math.floor(cap[k] - now[k]) : 0]));
    out.gains = spread(out.up * POINTS, rec.use, room);
    for (const k in out.gains) rec.pts[k] = (rec.pts[k] || 0) + out.gains[k];
    rec.lv = level; rec.use = {};
  }
  return out;
}

// ---- the gym ------------------------------------------------------------------------------
/** What each exercise teaches of the stats that the four old qualities do not cover. */
export const DRILL_SKILLS = {
  bag: { technique: 0.5 }, fast: { accuracy: 0.25 }, ball: { accuracy: 1, evasion: 0.5 }, spar: { technique: 0.75, defense: 0.75 }, run: { balance: 0.5 }, dodge: { evasion: 1, balance: 0.25 },
  circuit: { accuracy: 0.25, technique: 0.25, defense: 0.25, evasion: 0.25, balance: 0.25 }, rope: { balance: 0.5 }, mitts: { technique: 0.5, accuracy: 0.5 }, feet: { balance: 1, evasion: 0.25 }, block: { defense: 1 },
};
/** The gym alone does not make a champion: past this only fights take those stats further. */
export const GYM_CAP = 65;
