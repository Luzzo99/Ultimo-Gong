// What the online shop has on its shelves: what each thing is, how it looks and what it does. Data and small sums only, nothing of three.js: the server reads
// it too. NOT here: what things cost, what is on offer, what comes in a pack of gems. That is the server's business (server/config.js), and the game shows what it says.
//
// kind: fighter (a boxer of the roster, his id is the ware's); pack, outfit (gives: the wares inside); gloves, shorts, boots, wraps, guard, hair, beard, ink, style: only for the eye;
// arena; recipes (combinations that pay more); move, finisher (techniques: ref is their id in specials.js); kit (+20% for a boxer, see kitted).
// school: a technique that the career teaches for nothing; here it is learned with Coins, for the online boxer alone, and never sold for gems or money. maestro: a stronger one, that the career
// teaches too, for one precise stop; whoever buys it has it at once, in the career as well. part: it comes only inside another one.
// Nothing is ever taken out of this list, not even when it is not sold any more: somebody may own it. What the list does not know is to be passed over.
import { worth } from './combos.js';
import { ALL } from './roster.js';
import { STATS, tierOf } from './stats.js';

/** The parts of the shop, in the order in which they are shown, and the kinds that each one holds. */
export const SHELVES = [
  { id: 'fighters', kinds: ['fighter', 'pack'] }, { id: 'upgrades', kinds: ['kit'] }, { id: 'gear', kinds: ['outfit', 'gloves', 'shorts', 'boots', 'socks', 'wraps', 'guard', 'band'] },
  { id: 'custom', kinds: ['hair', 'beard', 'ink', 'style'] }, { id: 'moves', kinds: ['finisher', 'move', 'recipes'] }, { id: 'arenas', kinds: ['arena'] },
];
/** Where a thing is worn, one for each place: these kinds, by their own name. */
export const WORN = ['gloves', 'shorts', 'boots', 'socks', 'wraps', 'guard', 'band', 'hair', 'beard', 'ink', 'style', 'arena', 'finisher'];
/** Where a kind is good for something, and where it is not: written on its card before the price. ring: the quick fight with the online boxer; gym: the training sessions online. */
export const WHERE = Object.fromEntries([...['gloves', 'shorts', 'boots', 'socks', 'wraps', 'guard', 'band', 'hair', 'beard', 'ink', 'style', 'outfit', 'fighter', 'pack'].map((k) => [k, ['ring', 'gym']]), ...['kit', 'move', 'finisher', 'recipes', 'arena'].map((k) => [k, ['ring']])]);
/** The same for one thing: a technique that is bought, and not learned with Coins as at school, is good in the career too, never against other people. */
const apart = (w) => (w.kind === 'move' || w.kind === 'finisher') && !w.school;
export const where = (w) => [...(WHERE[w.kind] || []), ...(apart(w) ? ['career'] : [])];
/** Of what somebody owns, by its ids, the techniques that he has in the career too: their ids in specials.js. */
export const giftsOf = (own) => own.map(ware).filter((w) => w && apart(w)).map((w) => w.ref);
/** Kinds that dress the player's own boxer and nobody else: the face and the colours of a boxer of the roster are his. */
export const MINE = ['outfit', 'gloves', 'shorts', 'boots', 'socks', 'wraps', 'guard', 'band', 'hair', 'beard', 'ink', 'style'];

const GEAR = [
  { id: 'wg_brina', kind: 'gloves', name: 'Brina', say: 'Bianco ghiaccio, cuciture d’acciaio', look: { main: '#e4edf1', palm: '#8fa6b4', thumb: '#cddbe3', strap: '#2b3a46', trim: '#9fc6da', stitch: '#5f7f92', rough: 0.22, coat: 0.8, deco: 'frost', foil: '#3b7fa6', foilMetal: 0.35 } },
  { id: 'wg_brace', kind: 'gloves', name: 'Brace', say: 'Nero di carbone, il fuoco nelle pieghe', look: { main: '#1a1311', palm: '#8a2a0c', thumb: '#241815', strap: '#2a1a16', trim: '#ff6a22', stitch: '#ff8a3a', rough: 0.52, deco: 'ember', foil: '#ff5a14', foilMetal: 0, foilRough: 0.6, foilGlow: 0.85 } },
  { id: 'wg_smeraldo', kind: 'gloves', name: 'Smeraldo', say: 'Verde profondo, bordo d’oro', look: { main: '#0b4a36', palm: '#07281e', strap: '#d9a441', trim: '#d9a441', stitch: '#d9a441', rough: 0.26, coat: 0.6, deco: 'scroll', foil: '#f0bb52', foilMetal: 0.45 } },
  { id: 'wg_ametista', kind: 'gloves', name: 'Ametista', say: 'Viola lucido, come una vetrina di notte', look: { main: '#4a1f78', palm: '#2a1048', thumb: '#5b2a8f', strap: '#e6d7f2', trim: '#e6d7f2', stitch: '#c9a8ea', rough: 0.18, coat: 1, deco: 'facet', foil: '#d9b0ff', foil2: '#7fe0ff', foilMetal: 0.35 } },
  // the pieces of the outfits: they are not sold one by one
  { id: 'wo_tempesta_g', kind: 'gloves', name: 'Guantoni Tempesta', part: 'wo_tempesta', look: { main: '#1c2c40', palm: '#101a27', thumb: '#24384f', strap: '#8fd0ff', trim: '#f1f6fb', stitch: '#8fd0ff', rough: 0.28, coat: 0.5, deco: 'storm', foil: '#bfe6ff', foilMetal: 0.2, foilGlow: 0.22 } },
  { id: 'wo_tempesta_t', kind: 'shorts', name: 'Calzoncini Tempesta', part: 'wo_tempesta', look: { art: 'bolt', main: '#1a283a', side: '#8fd0ff', trim: '#f1f6fb', band: '#8fd0ff', text: '#1a283a', name: 'OATH', rough: 0.42 } },
  { id: 'wo_tempesta_b', kind: 'boots', name: 'Stivaletti Tempesta', part: 'wo_tempesta', look: { main: '#1a283a', trim: '#8fd0ff', accent: '#8fd0ff', lace: '#f1f6fb', sole: '#f1f6fb' } },
  { id: 'wo_corallo_g', kind: 'gloves', name: 'Guantoni Corallo nero', part: 'wo_corallo', look: { main: '#17131a', palm: '#0f0c11', thumb: '#e4523f', strap: '#e4523f', trim: '#17131a', stitch: '#e4523f', rough: 0.30, coat: 0.5, deco: 'reef', foil: '#ff6248', foilMetal: 0, foilRough: 0.35 } },
  { id: 'wo_corallo_t', kind: 'shorts', name: 'Calzoncini Corallo nero', part: 'wo_corallo', look: { art: 'waves', main: '#17131a', side: '#e4523f', trim: '#ffb49c', band: '#e4523f', text: '#17131a', name: 'OATH', rough: 0.4 } },
  { id: 'wo_corallo_b', kind: 'boots', name: 'Stivaletti Corallo nero', part: 'wo_corallo', look: { main: '#17131a', trim: '#e4523f', accent: '#e4523f', lace: '#ffb49c', sole: '#e4523f' } },
  { id: 'wo_meridiana_g', kind: 'gloves', name: 'Guantoni Meridiana', part: 'wo_meridiana', look: { main: '#f0e6cf', palm: '#b88a34', thumb: '#e6d8b8', strap: '#b88a34', trim: '#7a5a1e', stitch: '#b88a34', rough: 0.26, coat: 0.6, deco: 'hours', foil: '#a06a14', foilMetal: 0.35 } },
  { id: 'wo_meridiana_t', kind: 'shorts', name: 'Calzoncini Meridiana', part: 'wo_meridiana', look: { art: 'eclipse', main: '#f4ecd8', side: '#d9a441', trim: '#7a5a1e', band: '#d9a441', text: '#3b2a10', name: 'OATH', rough: 0.36 } },
  { id: 'wo_meridiana_b', kind: 'boots', name: 'Stivaletti Meridiana', part: 'wo_meridiana', look: { main: '#f4ecd8', trim: '#d9a441', accent: '#d9a441', lace: '#d9a441', sole: '#b88a34' } },
  { id: 'ww_sabbia', kind: 'wraps', name: 'Fasce Sabbia', say: 'Cotone greggio, linguetta color mattone', look: { cloth: '#c2a26c', tab: '#7c2f1f', mark: '#f0dcb4' } },
  { id: 'ww_notte', kind: 'wraps', name: 'Fasce Notte', say: 'Blu quasi nero, linguetta d’argento', look: { cloth: '#1c2238', tab: '#aeb7c6', mark: '#141a2c' } },
  { id: 'wk_aurora', kind: 'socks', name: 'Calzettoni Aurora', say: 'Rosa dell’alba, due righe d’oro', look: { main: '#b8466a', stripe: '#f0c66a' } },
  { id: 'wk_ossidiana', kind: 'socks', name: 'Calzettoni Ossidiana', say: 'Neri, con due righe verde menta', look: { main: '#111016', stripe: '#68d8b0' } },
  { id: 'wl_aurora', kind: 'band', name: 'Laccio Aurora', say: 'Intrecciato rosa e oro, sopra il gomito', look: { main: '#b8466a', knot: '#f0c66a' } },
  { id: 'wl_ossidiana', kind: 'band', name: 'Laccio Ossidiana', say: 'Nero con il nodo verde menta', look: { main: '#111016', knot: '#68d8b0' } },
  { id: 'wp_oro', kind: 'guard', name: 'Paradenti d’oro', say: 'Si vede quando ringhi', look: '#d9a441' },
  { id: 'wp_nero', kind: 'guard', name: 'Paradenti nero', say: 'Un sorriso che non promette niente', look: '#17161b' },
  { id: 'wo_tempesta', kind: 'outfit', name: 'Tempesta', say: 'Blu di mare grosso e un lampo sul fianco', gives: ['wo_tempesta_g', 'wo_tempesta_t', 'wo_tempesta_b'] },
  { id: 'wo_corallo', kind: 'outfit', name: 'Corallo nero', say: 'Il nero del fondale, il rosso che ci cresce', gives: ['wo_corallo_g', 'wo_corallo_t', 'wo_corallo_b'] },
  { id: 'wo_meridiana', kind: 'outfit', name: 'Meridiana', say: 'Avorio e oro: il completo di mezzogiorno', gives: ['wo_meridiana_g', 'wo_meridiana_t', 'wo_meridiana_b'] },
];
const CUSTOM = [
  { id: 'wh_onda', kind: 'hair', name: 'Onda', say: 'Capelli lunghi tirati indietro', look: { style: 'slick', len: 0.020 } },
  { id: 'wh_cresta', kind: 'hair', name: 'Cresta', say: 'Rasato ai lati, alto al centro', look: { style: 'mohawk', len: 0.026 } },
  { id: 'wh_platino', kind: 'hair', name: 'Platino', say: 'Il tuo taglio, biondo ghiaccio', look: { col: '#d9d2bd', root: 0.4 } },
  { id: 'wh_rame', kind: 'hair', name: 'Rame', say: 'Il tuo taglio, rosso rame', look: { col: '#9a4318', root: 0.4 } },
  { id: 'wb_pieno', kind: 'beard', name: 'Barba piena', say: 'Folta e corta, da orecchio a orecchio', look: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.008 } },
  { id: 'wb_pizzo', kind: 'beard', name: 'Pizzo', say: 'Baffi e mento, guance pulite', look: { must: 0.9, chin: 1, jaw: 0, dens: 1, len: 0.006 } },
  { id: 'wb_rasato', kind: 'beard', name: 'Rasato', say: 'Nemmeno un’ombra', look: { must: 0, chin: 0, jaw: 0, dens: 0, len: 0 } },
  { id: 'wi_onde', kind: 'ink', name: 'Onde', say: 'Tatuaggio originale, spalla e braccio', look: 'waves' },
  { id: 'wi_bussola', kind: 'ink', name: 'Bussola', say: 'Tatuaggio originale sul petto', look: 'compass' },
  { id: 'ws_nome', kind: 'style', name: 'Il tuo nome', say: 'Ricamato in vita, sui calzoncini', look: 'name' },
];
const taught = (id, name, seq) => ({ id, name, seq, bonus: worth(seq) }); // as the rules of the fight want them: see combos.js
const MOVES = [
  ...['stoccata', 'mannaia', 'cardine', 'grandine', 'argano', 'forbice', 'rimbalzo', 'chiavistello', 'banderuola', 'chiodi', 'zavorra'].map((ref) => ({ id: `wm_${ref}`, kind: 'move', ref, school: true })),
  ...['maroso', 'baionetta', 'maglio', 'portone', 'girandola'].map((ref) => ({ id: `wm_${ref}`, kind: 'move', ref, maestro: true })),
  ...['mareggiata', 'sipario', 'altalena', 'ancora'].map((ref) => ({ id: `wf_${ref}`, kind: 'finisher', ref, school: true })),
  { id: 'wf_carillon', kind: 'finisher', ref: 'carillon' }, { id: 'wf_saracinesca', kind: 'finisher', ref: 'saracinesca' },
  ...['faro', 'uragano'].map((ref) => ({ id: `wf_${ref}`, kind: 'finisher', ref, maestro: true })),
  { id: 'wr_porto', kind: 'recipes', name: 'Scuola del Porto', say: 'Tre combinazioni che partono dal corpo', recipes: [taught('porto1', 'Bitta', ['body L', 'body R', 'hook L']), taught('porto2', 'Cima doppia', ['body R', 'upper L', 'straight R']), taught('porto3', 'Mare in faccia', ['straight L', 'body L', 'upper L', 'hook R'])] },
  { id: 'wr_teatro', kind: 'recipes', name: 'Scuola del Teatro', say: 'Tre combinazioni di mano lunga', recipes: [taught('teatro1', 'Quinta', ['straight L', 'straight L', 'upper R']), taught('teatro2', 'Applauso', ['straight R', 'hook L', 'hook R']), taught('teatro3', 'Bis', ['straight L', 'straight R', 'straight L', 'hook R'])] },
];
const ARENAS = [
  { id: 'wa_notte', kind: 'arena', name: 'Notte d’oro', say: 'Il teatro vestito a festa, ring nero e oro', ref: 'nottedoro', song: 'teatro' },
  { id: 'wa_alba', kind: 'arena', name: 'Alba sul molo', say: 'Il porto quando il sole passa tra i container', ref: 'alba', song: 'porto' },
];
/** What a kit raises. all: every one of the ten. */
const KITS = [
  { id: 'k_power', kind: 'kit', name: 'Kit Potenza', stats: ['power', 'accuracy'] }, { id: 'k_speed', kind: 'kit', name: 'Kit Velocità', stats: ['speed', 'evasion'] },
  { id: 'k_endurance', kind: 'kit', name: 'Kit Resistenza', stats: ['stamina', 'recovery'] }, { id: 'k_defense', kind: 'kit', name: 'Kit Difesa', stats: ['defense', 'balance', 'chin'] },
  { id: 'k_complete', kind: 'kit', name: 'Kit Completo', stats: [...STATS] },
];
const PACKS = [
  { id: 'pk_casa', kind: 'pack', name: 'Gente di casa', say: 'Uno svelto, uno duro, uno che non molla', gives: ['volpe', 'tamburo', 'scirocco'] },
  { id: 'pk_pro', kind: 'pack', name: 'Tre modi di vincere', say: 'Un muro, un’ombra e un treno', gives: ['cemento', 'nebbia', 'catena'] },
  { id: 'pk_elite', kind: 'pack', name: 'Prima serata', say: 'Tre Elite da titolo', gives: ['fulmine', 'vespa', 'origami'] },
];
const FIGHTERS = ALL.map((f) => ({ id: f.id, kind: 'fighter', name: f.nick, tier: tierOf(f).id }));

export const WARES = [...FIGHTERS, ...PACKS, ...KITS, ...GEAR, ...CUSTOM, ...MOVES, ...ARENAS];
const byId = new Map(WARES.map((w) => [w.id, w]));
export const ware = (id) => (typeof id === 'string' ? byId.get(id) : undefined);
/** The things that are really owned when this one is: those inside a pack, or the thing itself. */
export const leaves = (id) => ware(id)?.gives || [id];
/** Nobody buys these: every account has them from the first day. */
export const FREE = FIGHTERS.filter((w) => w.tier === 'rookie').map((w) => w.id);

/** The ten stats with a kit on: a fifth more, never above 100. */
export const RAISE = 0.2;
export function kitted(stats, kit) { const k = ware(kit); return k?.kind !== 'kit' ? { ...stats } : Object.fromEntries(STATS.map((s) => [s, k.stats.includes(s) ? Math.max(stats[s], Math.min(100, Math.round(stats[s] * (1 + RAISE)))) : stats[s]])); }

/** The combinations of somebody who owns these, for the rules of the fight. */
export const recipesOf = (own) => own.flatMap((id) => ware(id)?.recipes || []);

/**
 * How the player's own boxer looks with what he has put on, over what he wore before. name: the one to be embroidered. The answer has a mark, that says in one word what is worn: the same mark
 * over the same look gives the same objects back, so that nobody is dressed again for nothing. Dyed hair leaves eyebrows and beard as they were.
 */
let last = null;
export function dressed(look, wear = {}, name = '') {
  const w = (k) => { const x = ware(wear[k]); return x?.kind === k ? x.look : undefined; }, tag = w('style') === 'name' ? name.toUpperCase().slice(0, 12) : '', mark = [...WORN.filter((k) => MINE.includes(k)).map((k) => (w(k) === undefined ? '' : wear[k])), tag].join('|');
  if (!mark.replaceAll('|', '')) return look; if (last && last.look === look && last.out.mark === mark) return last.out; const out = { ...look, mark };
  for (const k of ['gloves', 'shorts', 'boots', 'socks', 'wraps', 'guard', 'band', 'ink']) if (w(k) !== undefined) out[k] = w(k); if (tag) out.shorts = { ...out.shorts, name: tag };
  if (w('hair')) { out.browCol = look.browCol || look.hair.col; out.hair = { ...look.hair, ...w('hair') }; out.beard = { col: look.hair.col, ...look.beard }; } if (w('beard')) out.beard = { col: look.beard.col || look.hair.col, ...w('beard') };
  last = { look, out }; return out;
}
