// What the shop of the career asks, what is given beside the fights (missions, goals, divisions, videos) and the limits of both, in one place, and nothing else: no words, no rules. Coins (Monete) and gems (Gemme) here are those of the career, that stay on this phone; what the server sells for money is in server/config.js.
// What a fight pays is not here: the purse stands beside whoever is fought (roster.js, rivals.js, challengers.js) or beside the stop (world.js), its shares for a knockout, a rematch and a defeat in career.js (settle, settleStop), a season in season.js (PURSE), the stars of the gym in games.js (PAY).
// A thing has [coins, gems, division from which it can be bought: 0 to 4]. 0 coins or 0 gems: not sold in that way. Gems cost what the same coins would (a gem is worth 50): no way is a trap.
const DATA = {
  gear: {
    // since the first careers: these prices never go up
    g_molo: [350, 0, 0], g_banco: [850, 0, 0], g_notte: [1600, 0, 0], g_oro: [3400, 0, 0], t_mare: [300, 0, 0], t_fuoco: [750, 0, 0], t_scacco: [1400, 0, 0], t_velluto: [3000, 0, 0], b_bianchi: [300, 0, 0], b_radici: [950, 0, 0], b_scena: [2500, 0, 0],
    k_molo: [200, 0, 0], k_faro: [500, 0, 0], w_rosse: [150, 0, 0], w_mare: [400, 0, 0], m_blu: [100, 0, 0], m_verde: [150, 0, 0], a_canapa: [250, 0, 0], a_notte: [600, 0, 0],
    // the five sets
    g_ottone: [500, 0, 0], t_ottone: [450, 0, 0], b_ottone: [450, 0, 0],
    g_maestrale: [1900, 0, 1], t_maestrale: [1800, 0, 1], b_maestrale: [1700, 0, 1],
    g_incudine: [9500, 190, 2], t_incudine: [9000, 180, 2], b_incudine: [8500, 170, 2],
    g_bora: [18000, 360, 3], t_bora: [17000, 340, 3], b_bora: [16000, 320, 3],
    g_rintocco: [64000, 1280, 4], t_rintocco: [60000, 1200, 4], b_rintocco: [56000, 1120, 4],
    // to look at only
    k_sale: [0, 20, 0], k_brace: [0, 25, 0], w_lino: [0, 20, 0], w_brace: [0, 25, 0], m_viola: [0, 15, 0], m_fumo: [0, 15, 0], a_sale: [0, 20, 0], a_brace: [0, 25, 0],
  },
  moves: {
    stoccata: [600, 12, 0], grandine: [900, 18, 0], mannaia: [1200, 24, 0], forbice: [1500, 30, 0], argano: [1500, 30, 0], cardine: [2000, 40, 0], rimbalzo: [5000, 100, 1], chiavistello: [6000, 120, 1], banderuola: [6000, 120, 1], chiodi: [7000, 140, 2], zavorra: [7000, 140, 2],
    maroso: [15000, 300, 2], baionetta: [15000, 300, 3], maglio: [15000, 300, 3], portone: [15000, 300, 3], girandola: [18000, 360, 3],
    sipario: [6000, 120, 1], mareggiata: [8000, 160, 1], carillon: [12000, 240, 2], saracinesca: [15000, 300, 2], altalena: [10000, 200, 3], ancora: [10000, 200, 3], faro: [18000, 360, 3], uragano: [18000, 360, 3],
  },
  /** cut: per cent taken off the sum of what he has not got yet. Of a pack nothing is ever paid twice. */
  packs: {
    p_ottone: { of: ['g_ottone', 't_ottone', 'b_ottone'], cut: 15 }, p_maestrale: { of: ['g_maestrale', 't_maestrale', 'b_maestrale'], cut: 15 }, p_incudine: { of: ['g_incudine', 't_incudine', 'b_incudine'], cut: 15 },
    p_bora: { of: ['g_bora', 't_bora', 'b_bora'], cut: 15 }, p_rintocco: { of: ['g_rintocco', 't_rintocco', 'b_rintocco'], cut: 15 },
    p_scuola: { of: ['rimbalzo', 'chiavistello', 'banderuola'], cut: 20 }, p_maestri: { of: ['maroso', 'baionetta', 'maglio', 'portone', 'girandola'], cut: 20 },
  },
  /** One thing a week costs less: the first of the list, from a place that changes every week, that he can buy and has not got. */
  offer: { cut: 20, of: ['g_notte', 't_scacco', 'cardine', 'b_scena', 'g_maestrale', 'chiavistello', 't_velluto', 'b_maestrale', 'rimbalzo', 'g_oro', 't_maestrale', 'sipario', 'g_incudine', 'chiodi', 't_incudine', 'carillon', 'b_incudine', 'zavorra', 'g_bora', 'saracinesca', 't_bora', 'b_bora'] },
  /** Never higher than this, all that is worn together. */
  caps: { power: 0.07, precision: 0.05, speed: 0.06, hp: 20, stamina: 20, recovery: 0.06, dodge: 0.06, balance: 0.07, grit: 0.25, chin: 0.08, guard: 8 },
  /** How much the coins of missions and accesses are worth in each division. */
  scale: [1, 2, 3, 5, 8],
  /** The seven accesses of a round, one a day, whenever they come: [coins, gems]. */
  access: [[100, 0], [150, 0], [0, 2], [200, 0], [250, 0], [0, 3], [500, 5]],
  /** Three a day and three a week, one of each group. count: what is counted; n: how many. */
  day: { gems: 1, groups: [[['fights', 2, 80], ['wins', 1, 80], ['ko', 1, 100]], [['dodged', 10, 80], ['parried', 5, 100], ['combos', 5, 80], ['landed', 60, 80]], [['train', 2, 80], ['stars', 2, 100]]] },
  week: { gems: 5, groups: [[['fights', 10, 300], ['wins', 6, 300], ['ko', 4, 350]], [['dodged', 60, 300], ['combos', 30, 300]], [['train', 10, 300], ['days', 4, 250]]] },
  /** Once in a career: [what is counted, how many, coins, gems]. */
  feats: {
    primo: ['wins', 1, 100, 5], dieci: ['wins', 10, 500, 5], venticinque: ['wins', 25, 1000, 10], cinquanta: ['wins', 50, 2500, 10], cento: ['wins', 100, 5000, 15], ko5: ['kos', 5, 300, 5], ko25: ['kos', 25, 1500, 10], ko50: ['kos', 50, 3000, 10],
    fila5: ['run', 5, 500, 5], fila10: ['run', 10, 1500, 10], coppa: ['cups', 1, 500, 5], coppe: ['cups', 8, 4000, 20], cintura: ['belts', 1, 500, 5], cinture: ['belts', 5, 3000, 15], sfida: ['dares', 1, 500, 5], sfide: ['dares', 7, 4000, 20],
    stelle20: ['gym', 20, 300, 5], stelle80: ['gym', 80, 1000, 10], stelle150: ['gym', 150, 3000, 15], valore: ['worth', 70, 1000, 10], mosse8: ['moves', 8, 1000, 5], mosse17: ['moves', 17, 3000, 10], completo: ['sets', 1, 500, 5], stagione: ['seasons', 1, 2000, 10], ultimo: ['last', 1, 10000, 25],
  },
  /** Gems of a stop won for the first time, by its kind. santoro, at home, is a title. */
  win: { cup: 5, title: 10, dare: 5, defence: 5, legend: 5 },
  /** The goals of a division (divisions.js): [coins, gems], once. */
  divisions: {
    dilettanti: { half: [150, 0], dare: [150, 0], cup: [250, 2], boss: [400, 5], all: [250, 3] }, locale: { half: [300, 0], dare: [300, 0], cup: [500, 3], boss: [1000, 8], all: [600, 4] }, professionisti: { half: [500, 0], dare: [500, 0], cup: [800, 4], boss: [1500, 10], all: [1000, 6] },
    contendenti: { half: [800, 0], dare: [800, 0], cup: [1500, 6], boss: [3000, 14], all: [2000, 10] }, campioni: { half: [1200, 0], dare: [1200, 0], cup: [2000, 10], boss: [5000, 20], all: [3000, 20] },
  },
  /** A fight lost against somebody he has never beaten: paid whole so many times, then this share of it. */
  sore: { full: 2, then: 0.25 },
  /** In the fight, for coins: so many at most, each once. Each costs a share of what the fight pays when it is won, never less and never more than this: [share, from, to]. */
  boosts: { most: 2, of: { vita: [0.08, 40, 2400], fiato: [0.04, 20, 1200], grinta: [0.05, 30, 1500], adrenalina: [0.06, 30, 1800] } },
  rescue: { gems: 10 },
  /** The prize of a fight once more, for a video: never more than this. */
  double: { most: 2500 },
  /** The sessions of the gym: what one more costs, how many a day can be bought, and how many can be kept, wherever they come from. */
  session: { coins: 500, day: 2, most: 12 },
  /** Videos for nothing but the prize: so many a day, so many gems each. */
  video: { day: 3, gems: 2 },
};
export const RATE = 50; // coins that a gem is worth, wherever both are asked for
export const CUR = ['coins', 'gems'];

const is = (x) => !!x && typeof x === 'object';
/** A copy of base with the numbers of x in their place. Only numbers that are here already, each between a quarter and four times what it was (0 stays 0), whole where it was whole; words and lengths cannot change, and caps cannot be touched: they are rules of the ring.
 *  Three things have another limit too: a division is one that there is, 0 to 4; how many of what a goal of the career counts is written in the words of its name, and stays; and a week has seven days.
 *  strict: throws at the first thing that is not good (the server, before anybody sees it); otherwise what is not good is as if it had not been said (the phone). off: ids that are not to be had for now: things, moves, packs, and the names in SWITCH. */
export const SWITCH = ['session', 'video', 'double', 'offer', 'boosts', 'rescue'];
const FIXED = /^\.feats\.\w+\.1$/, DIV = /^\.(gear|moves)\.\w+\.2$/, WEEK = 7;
export function blend(x, strict = false, base = DATA) {
  const no = (at) => { if (strict) throw new Error(`career${at}`); };
  const walk = (b, v, at) => {
    if (typeof b === 'number') { const ok = typeof v === 'number' && Number.isFinite(v) && v >= b / 4 && v <= b * 4 && (!Number.isInteger(b) || Number.isInteger(v)) && !(FIXED.test(at) && v !== b) && !(DIV.test(at) && v > 4); if (!ok) no(at); return ok ? v : b; }
    if (!is(b)) { if (b !== v) no(at); return b; } if (!is(v) || Array.isArray(b) !== Array.isArray(v) || (Array.isArray(b) && b.length !== v.length)) { no(at); return b; }
    const out = Array.isArray(b) ? [...b] : { ...b }; for (const k of Object.keys(v)) if (!Object.hasOwn(b, k) || k === 'caps') no(`${at}.${k}`); else out[k] = walk(b[k], v[k], `${at}.${k}`); if (out[0] === 'days' && out[1] > WEEK) { no(`${at}.1`); out[1] = b[1]; } return out;
  };
  if (x === undefined || x === null) return { ...base, off: [] }; if (!is(x) || Array.isArray(x)) { no(''); return { ...base, off: [] }; }
  const { off = [], ...rest } = x, list = Array.isArray(off) ? off : [], known = (id) => typeof id === 'string' && (SWITCH.includes(id) || ['gear', 'moves', 'packs'].some((k) => Object.hasOwn(base[k], id))); if (list !== off || list.length > 200 || !list.every(known)) no('.off');
  const out = walk(base, rest, ''), most = base.boosts.most; if (out.boosts.most > most) { no('.boosts.most'); out.boosts = { ...out.boosts, most }; } // fewer from outside, never more: the balance of the ring was measured with these
  return { ...out, off: list.filter(known).slice(0, 200) };
}
/** As it is now. Everybody reads it when it is needed and nobody keeps a piece of it. */
export let ECO = blend();
export const tune = (x) => { ECO = blend(x); return ECO; };
