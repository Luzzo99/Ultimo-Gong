// The career: what is saved, what a win brings, what training and gear change, and how the boxers you play grow.
import { ALL, FOES, CIRCUITS, foe } from './roster.js';
import { LOOKS, PLAYER_GEAR } from './looks.js';
import { appearance, clean } from './maker-rules.js';
import { shell } from './bridge.js';
import { T } from './text.js';
import { FREE, RANGE } from './camera.js';
import { count, KINDS, LEVELS, PAY, STEP, TRAINS } from './games.js';
import { worth } from './profile.js';
import { climb, place, table } from './ranking.js';
import { blank, chapter, CHAPTERS, HOME, mend as mendBook, placed, SEASON, write } from './life.js';
import { ALL_OF, BADGES, cast, draw, mend as mendSeason, none, open as seasons, PURSE } from './season.js';
import { BLANK, corner, CRAFT, current, DRILL_SKILLS, engine, fightXp, grow as addGrowth, GYM_CAP, gymXp, lesson, levelOfXp, mine, overall, rankOf, recipe, roofOf, shares, START, STATS, tierOf, work, xpFor, worked } from './stats.js';
import { division, DIVISIONS, due, isPrize, ONCE } from './divisions.js';
import { ECO } from './economy.js';
import { mendKept } from './kept.js';
import { arrive, blank as noPurse, claim, claims, inherit, mend as mendPurse, pay, put, roll, tally } from './wallet.js';
import { fault, own, places, sane as series } from './combos.js';
import { DUEL, FINISHERS, finishersOf, MOVES, movesOf, slotOf, SLOTS as WAYS, techniques } from './specials.js';
import { ahead, beat, BOOST, own as order, purseOf, sane, shareOf, stop, stopOpen, STOPS, suits, zone, zoneOpen, ZONES } from './world.js';

const KEY = 'ultimo-gong', OLD = `${KEY}-more`, MORE = `${KEY}-3`, LAST = `${KEY}-last`, BROKEN = `${KEY}-broken`; // the save; the copy of the game of before; that of this one; one more, which no page left open with an older game writes over; and what could not be read
export const VERSION = 3; // 2: the record of growth of each boxer. An older save is kept aside, as it was, the first time it is read.

export const GEAR = [
  { id: 'g_base', slot: 'gloves', name: 'Rossi di palestra', price: 0, perks: {}, look: PLAYER_GEAR.gloves },
  { id: 'g_molo', slot: 'gloves', name: 'Banchina', price: 350, perks: { guard: 8, precision: 0.01 }, look: { main: '#1d3f66', palm: '#142c48', strap: '#e8a04a', trim: '#e8a04a', stitch: '#e8a04a' } },
  { id: 'g_banco', slot: 'gloves', name: 'Banco del pesce', price: 850, perks: { speed: 0.02 }, look: { main: '#1f8a7a', palm: '#12564c', thumb: '#f2efe6', strap: '#f2efe6', trim: '#e4602b' } },
  { id: 'g_notte', slot: 'gloves', name: 'Notte fonda', price: 1600, perks: { power: 0.05 }, look: { main: '#141418', palm: '#2a2a31', strap: '#c2243a', trim: '#c2243a', stitch: '#c2243a', rough: 0.3 } },
  { id: 'g_oro', slot: 'gloves', name: 'Dodici rintocchi', price: 3400, perks: { power: 0.04, grit: 0.15 }, look: { main: '#c9922b', palm: '#7a1522', strap: '#141418', trim: '#141418', metal: 0.4, rough: 0.32 } },
  { id: 'g_gesso', slot: 'gloves', name: 'Bianchi di palestra', price: 0, perks: {}, look: { main: '#ece7da', palm: '#cfc8b8', strap: '#17141a', trim: '#17141a', stitch: '#17141a' } },

  { id: 't_base', slot: 'shorts', name: 'Oath of the Ring', price: 0, perks: {}, look: PLAYER_GEAR.shorts },
  { id: 't_mare', slot: 'shorts', name: 'Mare lungo', price: 300, perks: { stamina: 6 }, look: { art: 'zigzag', main: '#16405c', side: '#58b6b0', trim: '#f2efe6', band: '#0f2c40', text: '#58b6b0', name: 'OATH' } },
  { id: 't_fuoco', slot: 'shorts', name: 'Fuochista', price: 750, perks: { grit: 0.1, recovery: 0.02 }, look: { art: 'bolt', main: '#1a1614', side: '#e4602b', trim: '#f0b43c', band: '#e4602b', text: '#1a1614', name: 'OATH' } },
  { id: 't_scacco', slot: 'shorts', name: 'Arlecchino', price: 1400, perks: { hp: 8 }, look: { art: 'harlequin', main: '#f1eee4', side: '#c2243a', trim: '#1f6b5e', band: '#1f6b5e', text: '#f1eee4', name: 'OATH' } },
  { id: 't_velluto', slot: 'shorts', name: 'Velluto rosso', price: 3000, perks: { hp: 14 }, look: { art: 'royal', main: '#7a1022', side: '#d9a441', trim: '#d9a441', band: '#141418', text: '#d9a441', name: 'OATH', rough: 0.4 } },

  { id: 't_carbone', slot: 'shorts', name: 'Carbone', price: 0, perks: {}, look: { art: 'stripe', main: '#1a1719', side: '#57515c', trim: '#efe9db', band: '#efe9db', text: '#1a1719', name: 'OATH' } },

  { id: 'b_base', slot: 'boots', name: 'Da lavoro', price: 0, perks: {}, look: PLAYER_GEAR.boots },
  { id: 'b_bianchi', slot: 'boots', name: 'Passo leggero', price: 300, perks: { speed: 0.015 }, look: { main: '#f1eee4', trim: '#1d3f66', accent: '#e4602b', sole: '#d8c7a4' } },
  { id: 'b_radici', slot: 'boots', name: 'Radici', price: 950, perks: { chin: 0.05, balance: 0.04 }, look: { main: '#5a3220', trim: '#d8a24a', accent: '#d8a24a', sole: '#c9a36a' } },
  { id: 'b_scena', slot: 'boots', name: 'Proscenio', price: 2500, perks: { speed: 0.02, stamina: 10 }, look: { main: '#141418', trim: '#d9a441', accent: '#d9a441', lace: '#d9a441', sole: '#7a1022' } },
  { id: 'b_gesso', slot: 'boots', name: 'Gesso', price: 0, perks: {}, look: { main: '#ece7da', trim: '#17141a', accent: '#b5141f', sole: '#d8c7a4' } },

  // The smaller things: for the eye only, no one of them changes a fight. look: { none: true } is nothing worn (or what the boxer has of his own); sw: the colours that are seen then, if any.
  { id: 'k_none', slot: 'socks', name: 'Senza calzettoni', price: 0, perks: {}, look: { none: true } },
  { id: 'k_gesso', slot: 'socks', name: 'Riga rossa', price: 0, perks: {}, look: { main: '#e9e4d6', stripe: '#b5141f' } },
  { id: 'k_carbone', slot: 'socks', name: 'Carbone', price: 0, perks: {}, look: { main: '#1a181c', stripe: '#e9e4d6' } },
  { id: 'k_molo', slot: 'socks', name: 'Banchina', price: 200, perks: {}, look: { main: '#1d3f66', stripe: '#e8a04a' } },
  { id: 'k_faro', slot: 'socks', name: 'Faro', price: 500, perks: {}, look: { main: '#d9521f', stripe: '#f2efe6' } },
  { id: 'k_tre', slot: 'socks', name: 'Tre gradini', price: 0, wins: 3, perks: {}, look: { main: '#1f6b5e', stripe: '#d9a441' } },
  { id: 'k_dodici', slot: 'socks', name: 'Dodicesimo piano', price: 0, wins: 12, perks: {}, look: { main: '#6e0f20', stripe: '#d9a441' } },

  { id: 'w_base', slot: 'wraps', name: 'Cotone di palestra', price: 0, perks: {}, look: { none: true, sw: ['#cdc3ae', '#16141a'] } },
  { id: 'w_nere', slot: 'wraps', name: 'Nere', price: 0, perks: {}, look: { cloth: '#1d1b20', tab: '#c9973a', mark: '#17151a' } },
  { id: 'w_rosse', slot: 'wraps', name: 'Rosso mattone', price: 150, perks: {}, look: { cloth: '#7a101c', tab: '#16141a', mark: '#c9973a' } },
  { id: 'w_mare', slot: 'wraps', name: 'Mare lungo', price: 400, perks: {}, look: { cloth: '#1b4d6b', tab: '#f2efe6', mark: '#58b6b0' } },
  { id: 'w_oro', slot: 'wraps', name: 'Filo d’oro', price: 0, wins: 8, perks: {}, look: { cloth: '#b48432', tab: '#16141a', mark: '#e9d6a6' } },

  { id: 'm_base', slot: 'guard', name: 'Bianco', price: 0, perks: {}, look: { none: true, sw: ['#e9e6e0'] } },
  { id: 'm_rosso', slot: 'guard', name: 'Rosso', price: 0, perks: {}, look: '#b5141f' },
  { id: 'm_blu', slot: 'guard', name: 'Blu notte', price: 100, perks: {}, look: '#24508a' },
  { id: 'm_verde', slot: 'guard', name: 'Verde bottiglia', price: 150, perks: {}, look: '#1f8a5a' },
  { id: 'm_cinque', slot: 'guard', name: 'Arancio', price: 0, wins: 5, perks: {}, look: '#e4702b' },

  { id: 'a_none', slot: 'band', name: 'Senza bracciale', price: 0, perks: {}, look: { none: true } },
  { id: 'a_corda', slot: 'band', name: 'Corda rossa', price: 0, perks: {}, look: { main: '#9a1b22', knot: '#efe3c6' } },
  { id: 'a_canapa', slot: 'band', name: 'Canapa', price: 250, perks: {}, look: { main: '#b0915c', knot: '#3b2415' } },
  { id: 'a_notte', slot: 'band', name: 'Tre giri', price: 600, perks: {}, look: { main: '#1d3f66', knot: '#e8a04a' } },
  { id: 'a_campana', slot: 'band', name: 'Campana d’oro', price: 0, wins: 10, perks: {}, look: { main: '#c9973a', knot: '#17141a' } },
];
// Not for sale: they are earned with the stars of the gym.
export const PRIZES = [
  { id: 'g_ada', slot: 'gloves', name: 'Cuoio di Ada', price: 0, stars: 12, perks: { guard: 6, chin: 0.02, precision: 0.02 }, look: { main: '#8a5a32', palm: '#5c3a20', strap: '#efe3c6', trim: '#3b2415', stitch: '#efe3c6' } },
  { id: 't_gesso', slot: 'shorts', name: 'Gesso e sudore', price: 0, stars: 30, perks: { stamina: 8, hp: 4 }, look: { art: 'zigzag', main: '#efe8d6', side: '#3b7d72', trim: '#c2243a', band: '#3b7d72', text: '#efe8d6', name: 'OATH' } },
  { id: 'b_corda', slot: 'boots', name: 'Mille salti', price: 0, stars: 55, perks: { speed: 0.02, stamina: 6 }, look: { main: '#3b7d72', trim: '#efe8d6', accent: '#e8a04a', lace: '#efe8d6', sole: '#c9a36a' } },
  { id: 'g_maestro', slot: 'gloves', name: 'Maestro', price: 0, stars: 85, perks: { power: 0.05, speed: 0.02 }, look: { main: '#f1eee4', palm: '#b5141f', strap: '#b5141f', trim: '#d9a441', stitch: '#d9a441', rough: 0.3 } },
  { id: 't_catena', slot: 'shorts', name: 'Catena del sacco', price: 0, stars: 110, perks: { hp: 10, stamina: 7 }, look: { art: 'chain', main: '#1b1a1f', side: '#b5141f', trim: '#d9a441', band: '#d9a441', text: '#1b1a1f', name: 'OATH', rough: 0.4 } },
  { id: 'b_luci', slot: 'boots', name: 'Luci spente', price: 0, stars: 145, perks: { speed: 0.025, stamina: 8 }, look: { main: '#1b1a1f', trim: '#b5141f', accent: '#d9a441', lace: '#d9a441', sole: '#d9a441' } },
];
// Not for sale either: each one is won with a dare of the world tour, or with one of the titles that come after it.
export const TROPHIES = [
  { id: 'b_novanta', slot: 'boots', name: 'Novanta secondi', price: 0, stop: 'it-dare', perks: { speed: 0.015, stamina: 4 }, look: { main: '#e8a04a', trim: '#1a1614', accent: '#1a1614', lace: '#1a1614', sole: '#f1eee4' } },
  { id: 't_costole', slot: 'shorts', name: 'Costole', price: 0, stop: 'eu-dare', perks: { stamina: 8, hp: 3 }, look: { art: 'pinstripe', main: '#22303f', side: '#c98a4b', trim: '#f1eee4', band: '#c98a4b', text: '#22303f', name: 'OATH' } },
  { id: 'g_petto', slot: 'gloves', name: 'Petto in fuori', price: 0, stop: 'me-dare', perks: { power: 0.04, chin: 0.03 }, look: { main: '#c2185b', palm: '#6d0f35', strap: '#f6c445', trim: '#1fa39a', stitch: '#f6c445' } },
  { id: 't_intatto', slot: 'shorts', name: 'Intoccabile', price: 0, stop: 'us-dare', perks: { hp: 10, stamina: 6 }, look: { art: 'towers', main: '#f3f0e8', side: '#1f3f8f', trim: '#c9302c', band: '#1f3f8f', text: '#f3f0e8', name: 'OATH' } },
  { id: 'g_stelle', slot: 'gloves', name: 'Notte nel deserto', price: 0, stop: 'md-dare', perks: { grit: 0.15, power: 0.03 }, look: { main: '#17264a', palm: '#0d1730', strap: '#e2b869', trim: '#e2b869', stitch: '#f6e7c4', rough: 0.32 } },
  { id: 'b_lanterne', slot: 'boots', name: 'Mille lanterne', price: 0, stop: 'as-dare', perks: { speed: 0.025, chin: 0.03 }, look: { main: '#b3202a', trim: '#f0b43c', accent: '#f0b43c', lace: '#f7efe0', sole: '#1a1416' } },
  { id: 't_marea', slot: 'shorts', name: 'Marea', price: 0, stop: 're-dare', perks: { hp: 14, stamina: 6 }, look: { art: 'waves', main: '#0f6f78', side: '#f2c14e', trim: '#f7efe0', band: '#0b4a52', text: '#f2c14e', name: 'OATH' } },
  { id: 'g_mondo', slot: 'gloves', name: 'Campione del mondo', price: 0, stop: 'mo-title', perks: { power: 0.06, speed: 0.02, grit: 0.10 }, look: { main: '#e7c56a', palm: '#1c1a17', strap: '#1c1a17', trim: '#f7efe0', stitch: '#1c1a17', metal: 0.55, rough: 0.26 } },
  { id: 't_cinque', slot: 'shorts', name: 'Cinque cinture', price: 0, stop: 'mo-massimi', perks: { hp: 16, stamina: 8 }, look: { art: 'royal', main: '#15131a', side: '#e7c56a', trim: '#e7c56a', band: '#e7c56a', text: '#15131a', name: 'OATH', rough: 0.4 } },
  { id: 't_leggenda', slot: 'shorts', name: 'Vecchia foto', price: 0, stop: 'le-ultimo', perks: { hp: 16, stamina: 8 }, look: { art: 'film', main: '#2b2019', side: '#e9dcc0', trim: '#c99a4a', band: '#c99a4a', text: '#2b2019', name: 'OATH' } },
];
/** The five sets of the shop. */
export const SETS = { ottone: ['g_ottone', 't_ottone', 'b_ottone'], maestrale: ['g_maestrale', 't_maestrale', 'b_maestrale'], incudine: ['g_incudine', 't_incudine', 'b_incudine'], bora: ['g_bora', 't_bora', 'b_bora'], rintocco: ['g_rintocco', 't_rintocco', 'b_rintocco'] };
/** The pieces of the five sets, and the little things that are paid with gems. */
export const NEW = [
  { id: 'g_ottone', slot: 'gloves', name: 'Ottone', perks: { precision: 0.02 }, look: { main: '#3e5a4a', palm: '#22332a', strap: '#b08d45', trim: '#b08d45', stitch: '#e6d29a', rough: 0.45 } },
  { id: 't_ottone', slot: 'shorts', name: 'Banda d’ottone', perks: { hp: 4, recovery: 0.02 }, look: { art: 'bells', main: '#3e5a4a', side: '#b08d45', trim: '#e6d29a', band: '#22332a', text: '#e6d29a', name: 'OATH' } },
  { id: 'b_ottone', slot: 'boots', name: 'Passo d’ottone', perks: { speed: 0.01, dodge: 0.03 }, look: { main: '#3e5a4a', trim: '#b08d45', accent: '#e6d29a', lace: '#e6d29a', sole: '#c9a36a' } },
  { id: 'g_maestrale', slot: 'gloves', name: 'Maestrale', perks: { power: 0.03, precision: 0.02 }, look: { main: '#dfe9ec', palm: '#2a6f8f', strap: '#2a6f8f', trim: '#f07a3c', stitch: '#2a6f8f', rough: 0.36 } },
  { id: 't_maestrale', slot: 'shorts', name: 'Raffica', perks: { hp: 8, recovery: 0.03 }, look: { art: 'gusts', main: '#e6eef0', side: '#2a6f8f', trim: '#f07a3c', band: '#2a6f8f', text: '#e6eef0', name: 'OATH' } },
  { id: 'b_maestrale', slot: 'boots', name: 'Sottovento', perks: { speed: 0.02, dodge: 0.04 }, look: { main: '#e6eef0', trim: '#2a6f8f', accent: '#f07a3c', lace: '#2a6f8f', sole: '#2a6f8f' } },
  { id: 'g_incudine', slot: 'gloves', name: 'Incudine', perks: { power: 0.06, precision: 0.02, grit: 0.05 }, look: { main: '#3b3d42', palm: '#1c1d20', thumb: '#5a5d64', strap: '#e0562b', trim: '#e0562b', stitch: '#ffb066', rough: 0.28, metal: 0.6 } },
  { id: 't_incudine', slot: 'shorts', name: 'Grembiule di cuoio', perks: { hp: 16, recovery: 0.05 }, look: { art: 'cobbles', main: '#2a2b2f', side: '#e0562b', trim: '#ffb066', band: '#1c1d20', text: '#ffb066', name: 'OATH', rough: 0.45 } },
  { id: 'b_incudine', slot: 'boots', name: 'Ferro di cavallo', perks: { speed: 0.02, balance: 0.06, stamina: 6 }, look: { main: '#2a2b2f', trim: '#e0562b', accent: '#ffb066', lace: '#ffb066', sole: '#5a5d64' } },
  { id: 'g_bora', slot: 'gloves', name: 'Bora', perks: { power: 0.03, precision: 0.045, speed: 0.025 }, look: { main: '#5b3fa0', palm: '#2c1d57', strap: '#c9f0ea', trim: '#c9f0ea', stitch: '#c9f0ea', rough: 0.3 } },
  { id: 't_bora', slot: 'shorts', name: 'Notte di bora', perks: { hp: 13, stamina: 12, recovery: 0.05 }, look: { art: 'meander', main: '#5b3fa0', side: '#c9f0ea', trim: '#ff9ab8', band: '#2c1d57', text: '#c9f0ea', name: 'OATH' } },
  { id: 'b_bora', slot: 'boots', name: 'Contropasso', perks: { speed: 0.03, dodge: 0.06, balance: 0.03 }, look: { main: '#5b3fa0', trim: '#c9f0ea', accent: '#ff9ab8', lace: '#c9f0ea', sole: '#2c1d57' } },
  { id: 'g_rintocco', slot: 'gloves', name: 'Ultimo rintocco', perks: { power: 0.065, precision: 0.04, speed: 0.02 }, look: { main: '#f4efe4', palm: '#b8892f', strap: '#b8892f', trim: '#b8892f', stitch: '#8a1f2b', rough: 0.22, metal: 0.35 } },
  { id: 't_rintocco', slot: 'shorts', name: 'Manto di sale', perks: { hp: 18, stamina: 8, recovery: 0.05 }, look: { art: 'eclipse', main: '#f4efe4', side: '#b8892f', trim: '#8a1f2b', band: '#b8892f', text: '#f4efe4', name: 'OATH', rough: 0.34 } },
  { id: 'b_rintocco', slot: 'boots', name: 'Passo eterno', perks: { speed: 0.03, dodge: 0.05, balance: 0.07 }, look: { main: '#f4efe4', trim: '#b8892f', accent: '#8a1f2b', lace: '#b8892f', sole: '#b8892f' } },
  { id: 'k_sale', slot: 'socks', name: 'Sale e vento', perks: {}, look: { main: '#f4efe4', stripe: '#2a6f8f' } }, { id: 'k_brace', slot: 'socks', name: 'Brace', perks: {}, look: { main: '#2a2b2f', stripe: '#e0562b' } },
  { id: 'w_lino', slot: 'wraps', name: 'Lino', perks: {}, look: { cloth: '#d9cfb8', tab: '#8a1f2b', mark: '#8a1f2b' } }, { id: 'w_brace', slot: 'wraps', name: 'Brace', perks: {}, look: { cloth: '#2a2b2f', tab: '#e0562b', mark: '#ffb066' } },
  { id: 'm_viola', slot: 'guard', name: 'Viola', perks: {}, look: '#5b3fa0' }, { id: 'm_fumo', slot: 'guard', name: 'Fumo', perks: {}, look: '#3b3d42' },
  { id: 'a_sale', slot: 'band', name: 'Corda bianca', perks: {}, look: { main: '#f4efe4', knot: '#b8892f' } }, { id: 'a_brace', slot: 'band', name: 'Cuoio e rame', perks: {}, look: { main: '#5a3220', knot: '#e0562b' } },
];
export const RARITIES = ['comune', 'raro', 'epico', 'leggendario'];
const RARITY = { ...Object.fromEntries(['g_notte', 'g_oro', 'g_ada', 'g_petto', 't_scacco', 't_velluto', 't_gesso', 't_costole', 't_intatto', 'b_radici', 'b_scena', 'b_corda', 'g_maestrale', 't_maestrale', 'b_maestrale', 'k_dodici', 'w_oro', 'a_campana'].map((k) => [k, 'raro'])),
  ...Object.fromEntries(['g_maestro', 'g_stelle', 't_catena', 't_marea', 'b_luci', 'b_lanterne', 'g_incudine', 't_incudine', 'b_incudine', 'g_bora', 't_bora', 'b_bora'].map((k) => [k, 'epico'])), ...Object.fromEntries(['g_mondo', 't_cinque', 't_leggenda', 'g_rintocco', 't_rintocco', 'b_rintocco'].map((k) => [k, 'leggendario'])) };
GEAR.push(...PRIZES, ...TROPHIES, ...NEW);
// Price, gems and division of each piece are read from economy.js every time: here there is only what it is.
for (const g of GEAR) { delete g.price; Object.defineProperties(g, { price: { enumerable: true, get: () => ECO.gear[g.id]?.[0] || 0 }, gems: { enumerable: true, get: () => ECO.gear[g.id]?.[1] || 0 }, div: { enumerable: true, get: () => ECO.gear[g.id]?.[2] || 0 } }); g.rarity = RARITY[g.id] || 'comune'; }
export const item = (id) => GEAR.find((g) => g.id === id);
/** Something is worn in each of these places; the plain thing of each. The locker room has a tab for each, and one for the two little things together. */
export const BASE = { gloves: 'g_base', shorts: 't_base', boots: 'b_base', socks: 'k_none', wraps: 'w_base', guard: 'm_base', band: 'a_none' };
export const SLOTS = Object.keys(BASE);
export const TABS = { gloves: ['gloves'], shorts: ['shorts'], boots: ['boots'], socks: ['socks'], wraps: ['wraps'], acc: ['guard', 'band'] };
export const tabOf = (slot) => Object.keys(TABS).find((t) => TABS[t].includes(slot)) || slot;
/** Nobody pays for these and nothing has to be done for them: every career has them. */
export const isFree = (g) => !g.price && !g.gems && !g.stars && !g.stop && !g.wins;
export const DRILLS = KINDS;

const num = (x, d, lo = 0, hi = 1e9) => (typeof x === 'number' && isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d);
/** What nobody has chosen yet. An app may want some of it otherwise (docs/PONTE.md, defaults: there the blood is off until somebody turns it on, for the age that the shops write on them): only what is here already, in the same form. */
const defaults = () => {
  const D = { music: 0.7, sfx: 0.9, amb: 0.9, level: 1, aid: 2, shake: 2, flash: false, calm: false, blood: true, haptics: true, quality: 0, rate: 0, sweep: 1, fps: false, ...FREE, ...CONTROLS }, W = globalThis.__oathHost?.defaults; // sweep: how long the thumb had to go for an uppercut, when an uppercut was the long swipe: nobody reads it now, and a game of before that opens this career finds it
  if (W && typeof W === 'object') for (const k in D) if (typeof W[k] === typeof D[k]) D[k] = typeof D[k] === 'number' ? num(W[k], D[k], ...(SPAN[k] || [0, 2])) : W[k]; return D;
};
/** The picture he has chosen: 0 left to the game, 1 Leggera, 2 Alta, 3 Minima, the least one there is (falls.js, plan). The last is written as «Leggera, and less»: a game of before that opens this career keeps the two it knows inside 0…2, and would take a 3 for Alta. Nobody else finds anything new in his save. */
export const pictureOf = (set) => { const q = Math.round(set.quality || 0); return q === 1 && set.least === true ? 3 : q; };
export function choosePicture(set, q) { set.quality = q === 3 ? 1 : q; if (q === 3) set.least = true; else delete set.least; }
/** How he plays. ctrl: 0 gestures as they come, 1 gestures as he has set them, 2 the controller alone, 3 both at once. t…: the glass (how far the thumb that walks goes for
 *  full speed and how short a swipe may be, 1 = as made; ms of a still thumb before it walks; share of the width for the left hand; share of the height for the camera;
 *  the two buttons change places, and one walks with the right thumb; how large the two buttons are and how much they can be seen, 1 = as made; whether the special moves have a button when they are possible, or only the gesture; tAuto: whether the legs look after themselves while no finger walks, see steps.js; what the signs do, where it is not the usual). p…: the controller (stick, dead zone, triggers, camera, right stick up and down: 0 closer, 1 higher;
 *  what the buttons do, where it is not the usual). */
export const CONTROLS = { ctrl: 0, tMove: 1, tFlick: 1, tHold: 130, tSplit: 0.5, tStrip: 0.25, tSwap: false, tKnob: 1, tShade: 0.8, tDeed: true, tAuto: true, tMap: '', pSens: 1, pDead: 0.22, pTrig: 0.35, pCam: 1, pCamY: 0, pMap: '' };
export const LIMITS = { ctrl: [0, 3], tMove: [0.6, 1.6], tFlick: [0.7, 1.4], tHold: [90, 260], tSplit: [0.35, 0.65], tStrip: [0.12, 0.38], tKnob: [0.8, 1.35], tShade: [0.3, 1], pSens: [0.6, 1.6], pDead: [0.08, 0.4], pTrig: [0.1, 0.9], pCam: [0.4, 2], pCamY: [0, 1] };
const SPAN = { ...RANGE, ...LIMITS }, ADVICE = 3; // fights with somebody at the corner who reminds you of what the thumbs can do
const fresh = () => ({
  v: VERSION, name: '', id: '', south: false, stats: { power: 0, speed: 0, wind: 0, chin: 0 }, purse: 0, gems: 0, eco: noPurse(), paid: [], fight: null, own: GEAR.filter(isFree).map((g) => g.id), gear: { ...BASE },
  beaten: [], rec: { w: 0, l: 0, d: 0, ko: 0 }, sessions: 0, combos: {}, best: {}, gym: {}, lesson: false, swipe: false, flow: false, dual: false, told: true, halves: false, advice: ADVICE, crowned: false, fights: 0, set: defaults(),
  // best: the finest work on each exercise, 0-100, since the first careers; gym: for each exercise, one [points, goals] for each level tried
  // swipe: he knows the gestures, flow: and the two buttons with the special moves, dual: and the third one that comes and goes, halves: and that each half of the glass is a hand; a career from before them is told about it
  // told: he has heard of the techniques of the second lesson; a career that had already won them before they existed is told, once
  // won: stops of the world tour already won; cup: a tournament half way, { id, step, hp: share of health left }; at: the zone where he is
  mine: [null, null, null], // the combinations he has written, see combos.js
  finish: '', // the finishing move he has chosen among those he knows; '' the first one. What he knows comes from what he has won: see specials.js
  deck: {}, // the special move that he wants for each way in, among those he knows: { side: 'forbice' }; nothing written: the older one, see arrange()
  won: [], cup: null, at: 'italia',
  book: blank(), // what cannot be worked out afterwards about the fights he has had: see life.js
  season: none(), // the seasons after the world title: see season.js
  act: false, // he has been told that the career goes on after the champion of champions; one that had finished before then is told once
  boxers: {}, // the growth of whoever has been played: 'me' for the player's own, else the id in the roster; see stats.js
  pupil: 'me', // who goes to the gym: 'me', or the id of a boxer he can use
  log: [], // the notebook: the last trainings, the latest at the end; see note()
  born: 0, n: 0, after: 0, // when this career began, how many times it was saved, and which career it replaced
});

/** One line of the notebook, a short list to keep the save small: [day (20261224, 0 if unknown), who, exercise, level, work 0-100, stars, experience, { stat: points }]. null: it cannot be read. */
export const PAGES = 30;
function page(x) {
  if (!Array.isArray(x)) return null; const [day, who, kind, level, score, stars, xp, up] = x, n = (v, hi) => (typeof v === 'number' && v > 0 ? Math.min(hi, Math.round(v)) : 0); if (!DRILLS.includes(kind) || !(who === 'me' || ALL.some((f) => f.id === who))) return null;
  const got = {}; for (const k of STATS) { const v = Math.round((+up?.[k] || 0) * 10) / 10; if (v > 0 && v <= 100) got[k] = v; } const d = n(day, 1e8), m = Math.floor(d / 100) % 100; return [d > 20000000 && d < 21000000 && m > 0 && m < 13 && d % 100 > 0 && d % 100 < 32 ? d : 0, who, kind, n(level, LEVELS - 1), n(score, 100), n(stars, 3), n(xp, 999), got];
}

const NOBODY = new Set(), move = (id) => Object.hasOwn(ECO.moves, id);
/** Whether he can be used: beaten in this career, or hired. hired: a Set of ids that somebody else answers for (the account online: what it owns is on the server); they are never written in the save. */
export const usableBy = (s, id, hired = NOBODY) => beat(s, id) || hired.has(id);
/** Accepts anything found in storage and returns a complete, sane save. taught: the techniques that he has bought, for whom hired is the boxers: they are never written in the save either, only the choice of using one. */
export function repair(raw, hired = NOBODY, taught = NOBODY) {
  const s = fresh();
  if (!raw || typeof raw !== 'object') return s;
  s.name = typeof raw.name === 'string' ? raw.name.slice(0, 18) : '';
  s.id = typeof raw.id === 'string' && LOOKS[raw.id] && raw.id.startsWith('p_') ? raw.id : '';
  s.born = num(raw.born, 0, 0, 1e15); s.n = Math.round(num(raw.n, 0)); s.after = num(raw.after, 0, 0, 1e15);
  { const made = s.id && clean(raw.made); if (made) s.made = made; }
  s.south = !!raw.south; s.lesson = !!raw.lesson; s.swipe = !!raw.swipe; s.flow = !!raw.flow; s.dual = !!raw.dual; s.halves = !!raw.halves; s.crowned = !!raw.crowned; s.act = !!raw.act;
  for (const k in s.stats) s.stats[k] = num(raw.stats?.[k], 0, 0, 10);
  s.purse = Math.round(num(raw.purse, 0)); s.sessions = Math.round(num(raw.sessions, 0, 0, 99)); s.fights = Math.round(num(raw.fights, 0)); s.advice = 'swipe' in raw ? Math.round(num(raw.advice, s.fights + ADVICE)) : s.fights + ADVICE;
  s.gems = Math.round(num(raw.gems, 0, 0, 1e6)); s.eco = mendPurse(raw.eco, { known: (id) => !!item(id), move, stop: (id) => !!stop(id) || FOES.some((f) => f.id === id) }); s.paid = [...new Set((Array.isArray(raw.paid) ? raw.paid : []).filter(isPrize))]; s.fight = mendKept(raw.fight); if (s.eco.learnt.length) taught = new Set([...taught, ...s.eco.learnt]);
  for (const k in s.rec) s.rec[k] = Math.round(num(raw.rec?.[k], 0));
  if (Array.isArray(raw.own)) s.own = [...new Set([...s.own, ...raw.own.filter((id) => item(id))])];
  for (const g of GEAR) if (g.wins && s.rec.w >= g.wins && !s.own.includes(g.id)) s.own.push(g.id); // won fights are won, also before these existed
  if (raw.gym && typeof raw.gym === 'object') for (const d of DRILLS) if (Array.isArray(raw.gym[d])) { const l = raw.gym[d].slice(0, LEVELS).map((x) => (Array.isArray(x) ? [Math.round(num(x[0], 0, 0, 1e6)), Math.round(num(x[1], 0, 0, 7))] : [0, 0])); if (l.length) s.gym[d] = l; }
  const stars = Object.values(s.gym).flat().reduce((n, x) => n + count(x[1]), 0); for (const p of PRIZES) if (stars >= p.stars && !s.own.includes(p.id)) s.own.push(p.id); // earned is earned
  // Opponents must have been beaten in order, and the stops of the world opened by something.
  if (Array.isArray(raw.beaten)) for (const f of FOES) { if (raw.beaten.includes(f.id)) s.beaten.push(f.id); else break; }
  if (Array.isArray(raw.won)) s.won = sane(raw.won, s.beaten);
  for (const p of TROPHIES) if (s.won.includes(p.stop) && !s.own.includes(p.id)) s.own.push(p.id); else if (!s.won.includes(p.stop) && s.own.includes(p.id)) s.own.splice(s.own.indexOf(p.id), 1);
  { const c = raw.cup, p = c && stop(c.id); if (p && p.field?.length > 1 && stopOpen(s, p)) { const step = Math.round(num(c.step, 0, 0, p.field.length - 1)); if (step > 0) s.cup = { id: p.id, step, hp: num(c.hp, 1, 0.05, 1) }; } }
  { const z = zone(raw.at); if (z && z.id !== 'mondo' && zoneOpen(s, z)) s.at = z.id; }
  s.book = mendBook(raw.book, s.rec); s.season = mendSeason(raw.season, s);
  s.mine = series(raw.mine, s);
  if (typeof raw.finish === 'string' && finishersOf(s, taught).includes(raw.finish)) s.finish = raw.finish;
  { const M = movesOf(s, taught); for (const k of WAYS) { const id = raw.deck?.[k]; if (typeof id === 'string' && M.includes(id) && slotOf(id) === k) s.deck[k] = id; } }
  s.told = 'told' in raw ? !!raw.told : !fresher(s).length;
  for (const k in s.gear) if (item(raw.gear?.[k])?.slot === k && s.own.includes(raw.gear[k])) s.gear[k] = raw.gear[k];
  if (raw.combos && typeof raw.combos === 'object') for (const k of Object.keys(raw.combos).slice(0, 80)) s.combos[k] = num(raw.combos[k], 0);
  if (raw.boxers && typeof raw.boxers === 'object') for (const id of ['me', ...ALL.map((f) => f.id)]) { const r = raw.boxers[id]; if (!r || typeof r !== 'object') continue; const xp = Math.round(num(r.xp, 0, 0, 1e7)), rec = { xp, lv: Math.min(levelOfXp(xp), Math.round(num(r.lv, 0))), pts: {}, use: {} }; for (const k of STATS) { const p = Math.round(num(r.pts?.[k], 0, 0, 100) * 100) / 100, u = num(r.use?.[k], 0); if (p) rec.pts[k] = p; if (u) rec.use[k] = u; } const g = Math.min(xp, Math.round(num(r.gym, 0))); if (g) rec.gym = g; s.boxers[id] = rec; }
  if (typeof raw.pupil === 'string' && ALL.some((f) => f.id === raw.pupil) && usableBy(s, raw.pupil, hired)) s.pupil = raw.pupil;
  if (Array.isArray(raw.log)) s.log = raw.log.map(page).filter(Boolean).slice(-PAGES);
  if (raw.best && typeof raw.best === 'object') for (const d of DRILLS) if (raw.best[d]) s.best[d] = Math.round(num(raw.best[d], 0, 0, 100));
  const D = defaults(); if (typeof raw.set?.amb !== 'number' && typeof raw.set?.sfx === 'number') D.amb = num(raw.set.sfx, D.amb, 0, 1); for (const k in D) s.set[k] = typeof raw.set?.[k] === typeof D[k] ? (typeof D[k] === 'number' ? num(raw.set[k], D[k], ...(SPAN[k] || [0, 2])) : typeof D[k] === 'string' ? raw.set[k].slice(0, 400) : raw.set[k]) : D[k];
  if (raw.set?.least === true && s.set.quality === 1) s.set.least = true;
  if (!('halves' in raw) && s.set.tSwap) s.set.tSplit = num(1 - s.set.tSplit, 0.5, ...LIMITS.tSplit); // it used to be the share of the legs, whichever side they were on: the line on the glass stays where he had put it
  return s;
}

const FIRST = [...DUEL, 'gong', 'mareggiata', 'sipario']; // the techniques there were before told
/** Those of the second lesson that these wins have taught: moves first, then finishing moves. */
export const fresher = (s) => [...movesOf(s), ...finishersOf(s)].filter((id) => !FIRST.includes(id));

/** Eight letters from the moment a career was begun. */
const named = (born) => { let h = 0x811c9dc5; for (const c of String(born)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); };

/** What has been learned by the boxers of a save; of those that the other one (o) knows, if it is of another version: a game of before forgets the others. */
const lore = (s, o) => Object.entries(s.boxers || {}).reduce((n, [id, r]) => n + (s.v === o.v || o.boxers?.[id] ? r?.xp || 0 : 0), 0);
/** Which of two saves goes farther. The same career: the one with more fights, then the one that has learned more, then the one saved more often: a page left behind may have been saved more times than the one that went on. Two careers: the one that replaced the other, or the one with more behind it. */
export function farther(a, b) {
  if (a.born === b.born && a.born) return ((b.fights || 0) - (a.fights || 0) || lore(b, a) - lore(a, b) || b.n - a.n) > 0 ? b : a;
  if (a.after && a.after === b.born) return a;
  if (b.after && b.after === a.born) return b;
  const way = (s) => (s.id ? 1 : 0) + (s.fights || 0) + ((s.beaten?.length || 0) + (s.won?.length || 0)) * 100;
  return way(b) > way(a) ? b : a;
}

/** A game from before the book opens this save too (a page left open, a phone that has not updated), throws away what it does not know and, saved more often, wins everywhere.
 *  spare: the same career as this game wrote it last, kept beside the other. What has gone comes back from there; what the old game has added stays. */
export function whole(raw, spare) { const s = older(raw, spare); return s; }
/** The same career. One from before the careers had a date of birth is known by its face, or because it has all that the copy has: over there the face can be changed. */
const same = (raw, spare) => (raw.born ? raw.born === spare.born : !!raw.id && ((!spare.born && raw.id === spare.id) || ['n', 'fights', 'rec.w', 'beaten.length'].every((k) => { const at = (s) => k.split('.').reduce((o, x) => o?.[x], s) || 0; return at(raw) >= at(spare); })));
/** a took the place of b, or of one that had taken it: he has begun again on this phone, once or more. */
const instead = (a, b) => a.born !== b.born && !!a.after && a.after >= (b.born || 0);
/** What stays when he starts again: the gems, what was bought with them, the coins that came from the account as far as there are any left, what makes sure that nothing is paid twice, and the day and the week as they are, with all that was done and taken in them. s: a sane save. */
function rest({ eco: e, purse, gems, own }) {
  const bank = Math.min(e.bank, purse), of = (id) => e.gem.includes(id), eco = { ...noPurse(), day: e.day, week: e.week, did: e.did, d: e.d, w: e.w, in: e.in, last: e.last, clips: e.clips, sold: e.sold, feats: e.feats, gem: e.gem, learnt: e.learnt.filter(of), tag: e.tag, keys: e.keys, bank };
  return { purse: bank, gems, eco, own: [...new Set([...fresh().own, ...own.filter(of)])] };
}
/** The settings that a game of before does not know, as he had put them. With the sides exchanged the line of the glass was the share of the legs over there: only one that was moved there has to be turned round, see repair(). */
const settings = (raw, spare) => { const was = spare.set || {}, set = { ...was, ...raw.set }; if (set.tSwap && typeof set.tSplit === 'number' && (set.tSplit !== was.tSplit || !was.tSwap)) set.tSplit = 1 - set.tSplit; return { set, halves: !!spare.halves }; };
/** A game from before the wallet (v < 3) has saved it last: what that one does not know comes back from the copy; and if he has begun again over there, what would have stayed here. */
function older(raw, spare) {
  if (raw && spare && (raw.v || 1) < 3 && spare.v >= 3 && !same(raw, spare) && spare.born && instead(raw, spare)) { const R = rest(repair(spare)); return { ...raw, ...settings(raw, spare), ...R, purse: num(raw.purse, 0) + R.purse, own: [...R.own, ...(Array.isArray(raw.own) ? raw.own : [])] }; }
  if (raw && spare && (raw.v || 1) < 3 && spare.v >= 3 && same(raw, spare)) {
    const list = (x) => (Array.isArray(x) ? x : []), both = (k) => [...new Set([...list(raw[k]), ...list(spare[k])])]; raw = { ...raw, ...settings(raw, spare), gems: spare.gems, eco: spare.eco, paid: both('paid'), own: both('own'), gear: { ...raw.gear } }; if (spare.fight) raw.fight = null;
    for (const k in BASE) if (raw.gear[k] === BASE[k] && spare.gear?.[k]) raw.gear[k] = spare.gear[k]; for (const k of ['finish', 'deck']) if (spare.eco?.learnt?.length && !raw[k]?.length && !Object.keys(raw[k] || {}).length) raw[k] = spare[k];
  }
  if (!raw || !spare?.book || raw.book || !same(raw, spare)) return raw;
  const list = (x) => (Array.isArray(x) ? x : []), both = (k) => [...new Set([...list(raw[k]), ...list(spare[k])])], s = { ...raw, won: both('won'), own: both('own'), boxers: { ...spare.boxers, ...raw.boxers }, finish: raw.finish || spare.finish, cup: raw.cup || (spare.cup?.id === 'mo-cup' ? spare.cup : null) }; // (the last cup is not there for the old game: left half way, it is forgotten over there)
  for (const k of ['book', 'season', 'act', 'told', 'deck']) s[k] = spare[k]; if (raw.rec?.l > spare.rec?.l) s.book = { ...s.book, run: 0 };
  s.gear = { ...raw.gear }; for (const k in BASE) if (s.gear[k] === BASE[k] && stop(item(spare.gear?.[k])?.stop)?.act) s.gear[k] = spare.gear[k]; return s; // (the trophy of the last gong: for the old game it is nothing, and he is back in the plain ones)
}

export class Career {
  /** hired: ids of the boxers he can use besides the ones he has beaten; taught: of the techniques he can use besides the ones he has won. */
  constructor(store, { hired = [], taught = [] } = {}) { this.store = store || browserStore(); this.store.wrote = (ok) => this.wrote(ok); this.hired = new Set(hired); this.taught = new Set(taught); const raw = whole(this.store.read(), this.store.spare?.()); this.broken = !raw && !!this.store.aside?.(); this.keep(raw); this.s = repair(raw, this.hired, this.taught); this.last = this.text(); const late = this.dated(); this.before = null; this.at = division(this.s); this.lately = raw && typeof raw === 'object' && !('paid' in raw) ? Object.keys(MOVES).filter((id) => { const m = MOVES[id], has = (x) => this.s.won.includes(x) || this.s.beaten.includes(x); return m.also && has(m.also) && !has(m.from); }) : []; this.today = () => 0; this.sure = 0; if (late) this.save(); } // before: the ranking as it was before the last fight, while the game is open: it is not saved
  /** The name under which the game has the body of his own boxer: the face's own, until somebody who can make bodies says otherwise (maker.js). */
  mesh(face) { return face; }
  /** A save from before this version is set aside untouched, once, before anything is written over it. */
  keep(raw) { if (raw && typeof raw === 'object' && (raw.v || 1) !== VERSION) this.store.backup?.(raw); }
  /** A career begun before the careers had a date of birth gets one, and it is written at once: from then on nobody can take it for another, see same(), and another page that opens it finds that date and not one of its own. */
  dated() { const { s } = this; if (!s.id || s.born) return false; s.born = Date.now(); return true; }
  text() { return JSON.stringify({ ...this.s, n: 0 }); }
  /** Writes only when something has changed; and never over what another page has added to the same career. */
  save() { const t = this.text(); if (t === this.last || this.follow()) return; this.last = t; this.s.n++; this.put(); }
  /** there: from another page of this same browser. An app is asked, and what it answers comes later: wrote() hears it then. */
  put(there = false) { const ok = this.store.write(this.s, there); if (ok !== undefined) this.wrote(ok); }
  /** What has become of a save. False: it is nowhere but in the memory of the page, so the next time it is written again even if nothing has changed; full() tells him, see main.js. */
  wrote(ok) { if (!ok) this.last = ''; this.full?.(!ok); }
  /**
   * Two pages of the same browser have one career. Whatever another one has put in the place of what this one wrote last is looked at: when it goes farther, or when he has begun again over there, this page goes on from that one, and what it had is not written any more;
   * when it is behind (a page left open with a game of before does not look at anything) this one goes back in its place. True: it was taken, and moved() has been told, with the career as this page had left it. Whatever gives or takes begins from here, so that it counts on the career of now.
   */
  follow() {
    const { s } = this, there = this.store.other?.(); if (!there) return false; const raw = whole(there, this.store.spare?.()), kin = same(raw, s); if (kin) raw.born ||= s.born;
    if (kin ? farther(s, raw) === raw : instead(raw, s) || (!s.id && !!raw.id && !instead(s, raw))) { this.adopt(raw, true); this.moved?.(s); return true; }
    if (kin ? farther(raw, s) === s : instead(s, raw)) this.put(); return false; // (another career, begun on purpose or brought in from somewhere else: whoever writes last, as ever)
  }
  begin(d) { if (this.follow()) return; Object.assign(this.s, { id: d.id, name: d.name, south: d.south, born: this.s.born || Date.now() }); this.save(); }
  reset() { const { set, born } = this.s; this.s = { ...fresh(), ...rest(this.s), set, born: Date.now(), after: born }; this.at = 0; this.before = null; this.save(); }
  /** Takes the place of the present career with one kept elsewhere. there: in this same browser, where another page has written it. */
  adopt(raw, there = false) { const was = this.s; this.broken = false; this.keep(raw); this.s = counted(repair(raw, this.hired, this.taught), was); this.dated(); const more = inherit(this.s, was); if (more) this.s.n++; this.before = null; this.last = this.text(); this.at = division(this.s); if (more || !there) this.put(!more); } // what it did not have there goes back there too
  get started() { return !!this.s.id; }

  /** Index of the next career opponent; FOES.length once everybody is beaten. */
  get index() { return this.s.beaten.length; }
  get next() { return FOES[this.index] || null; }
  get champion() { return this.index >= FOES.length; }
  open(i) { return i <= this.index; }
  circuitOf(f) { return CIRCUITS[f.circuit]; }
  /** What to do next, at home or around the world: see world.js. null when everything is won. */
  get goal() { return ahead(this.s); }
  /** The act of the legend is open and he has not been told: see main.js, hub(). */
  get unsaid() { const s = this.s; return !s.act && s.won.includes('mo-massimi') && !s.won.includes('le-ultimo'); }
  /** Writes a combination of his own in place i, or empties it (seq null). Returns why not, '' when it is done: see fault() in combos.js. */
  compose(i, seq, n = 0) { const s = this.s; if (!(i >= 0 && i < places(s))) return 'locked'; if (seq) { const why = fault(seq, s.mine.filter((_, j) => j !== i)); if (why) return why; } const was = s.mine.slice(); was[i] = seq ? { n, seq: [...seq] } : null; s.mine = series(was, s); this.save(); return ''; }
  /** The techniques he has besides the ones he has won: those of the account and those of the shop of the career. */
  get knows() { const l = this.s.eco.learnt; return l.length ? new Set([...this.taught, ...l]) : this.taught; }
  /** What he can do besides punches: { moves, finishers, finish }. */
  get techniques() { const { s } = this, taught = this.knows; return { ...techniques(s, taught), finishers: finishersOf(s, taught) }; }
  /** The finishing move he wants to use. */
  finisher(id) { if (!finishersOf(this.s, this.knows).includes(id)) return false; this.s.finish = id; this.save(); return true; }
  /** The move that answers to this way in (a key of SLOTS in specials.js); '' the older one again. False: he does not know it, or it answers to another. */
  equip(way, id) { const { deck } = this.s; if (!WAYS.includes(way) || (id && !(movesOf(this.s, this.knows).includes(id) && slotOf(id) === way))) return false; if (id) deck[way] = id; else delete deck[way]; this.save(); return true; }
  /** The one that answers to it now, '' while he knows none. */
  answers(way) { return this.techniques.moves.find((id) => slotOf(id) === way) || ''; }
  /** What he has bought, from whoever knows: the account online. A choice of something that is his no more stays without effect. */
  teach(list) { this.taught = new Set(list); }
  /** What to tell once to whoever had already won it: see told. */
  get news() { return this.s.told ? [] : fresher(this.s); }
  /** He has never fought and has never been told how: the controls are not new for him, they are the controls. */
  get newcomer() { const s = this.s; return !s.fights && !s.swipe && !s.flow && !s.dual; }
  /** What has been learned with a win: { moves, finishers }, from what he knew before. */
  learned(was) { const now = this.techniques; return { moves: now.moves.filter((x) => !was.moves.includes(x)), finishers: now.finishers.filter((x) => !was.finishers.includes(x)) }; }
  /** Goes to train in another zone. The world title is fought at home. */
  travel(id) { const z = zone(id === 'mondo' ? 'italia' : id); if (!z || !zoneOpen(this.s, z) || this.s.at === z.id) return false; this.s.at = z.id; this.save(); return true; }

  /** What is worn gives all this together, never more than ECO.caps. bought: false, without what can be paid for. */
  perks(gear = this.s.gear, { bought = true } = {}) { const p = {}; for (const k in gear) { const g = item(gear[k]); if (bought || !(g.price || g.gems)) for (const [n, v] of Object.entries(g.perks)) p[n] = Math.min(ECO.caps[n] ?? Infinity, Math.round(((p[n] || 0) + v) * 1000) / 1000); } return p; }
  look(gear = this.s.gear) {
    const face = LOOKS[this.s.id || 'p_nino'], out = { ...face, ...appearance(this.s.made, face), gloves: item(gear.gloves).look, shorts: { ...item(gear.shorts).look }, boots: item(gear.boots).look };
    for (const k of ['socks', 'wraps', 'guard', 'band']) { const l = item(gear[k] || BASE[k]).look; if (!l.none) out[k] = l; } // nothing worn: what the boxer has of his own
    return out;
  }
  /** bought: false, with nothing but what he has won, for a fight that counts for somebody else too. */
  player({ bought = true } = {}) { const perks = this.perks(this.s.gear, { bought }); return { id: this.mesh(this.s.id || 'p_nino', this.s.made), key: 'me', name: this.s.name || T.names[this.s.id || 'p_nino'], look: this.look(), stats: { ...this.s.stats }, perks, spec: { ...engine(this.boxer().stats, perks, own(this.s)), ...techniques(this.s, bought ? this.knows : null) }, south: this.s.south }; }
  /** A boxer of the roster in the player's corner, as he has grown: his own stats and his own combination, none of the gear. */
  playAs(id) { const f = foe(id); return { id: f.id, key: f.id, name: `${f.nick.replace(/ /g, '\u00a0')} ${f.first} ${f.last}`, look: LOOKS[f.id], stats: { ...this.s.stats }, perks: {}, spec: { ...engine(this.boxer(id).stats, {}, [recipe(f), ...own(this.s)]), ...techniques(this.s, this.knows) }, south: !!f.south, style: f.id }; }

  // ---- growth ----------------------------------------------------------------------
  /** Everything about a boxer that can be played: 'me' for the player's own, else a boxer of the roster. */
  boxer(id = 'me') {
    const f = id === 'me' ? null : foe(id), { base, cap } = f ? corner(f) : mine(this.s.stats), rec = this.s.boxers[id] || BLANK, stats = current(base, cap, rec.pts), o = overall(stats), level = levelOfXp(rec.xp);
    return { id, base, cap, roof: roofOf(base, cap, !f), stats, overall: o, max: overall(cap), rank: f ? tierOf(f) : rankOf(o), level, into: rec.xp - xpFor(level), need: xpFor(level + 1) - xpFor(level) };
  }
  record(id) { return (this.s.boxers[id] ||= { xp: 0, lv: 0, pts: {}, use: {} }); }
  /** The experience of a fight for whoever was played. r: how it ended; t: what happened in it (tallyOf); f: who was in the other corner. */
  earn(id, r, t, f, free = false) {
    const was = this.boxer(id), out = addGrowth(this.record(id), fightXp({ winner: r.winner, how: r.how, opp: worth(f), me: was.overall, free }), t ? work(t) : {}, was.base, was.cap, id === 'me' ? CRAFT : STATS);
    const now = this.boxer(id); return { ...out, id, before: was.overall, after: now.overall, rank: now.rank, into: now.into, need: now.need };
  }
  /** The boxers of the roster that he can use, the first he has beaten first. */
  get usable() { return ALL.filter((f) => usableBy(this.s, f.id, this.hired)).sort((a, b) => order(a) - order(b)); }
  /** Who goes to the gym now: 'me', or a boxer he can use. Stars, records, prizes and money are the player's, whoever trains. */
  get pupil() { const id = this.s.pupil; return id !== 'me' && usableBy(this.s, id, this.hired) ? id : 'me'; }
  coach(id) { if (id !== 'me' && !this.usable.some((f) => f.id === id)) return false; this.s.pupil = id; this.save(); return true; }
  nameOf(id) { return id === 'me' ? this.s.name || T.names[this.s.id || 'p_nino'] : foe(id).nick; }
  /** That boxer as the gym wants him, with his numbers and his stance. */
  get trainee() { const id = this.pupil; return id === 'me' ? this.player() : this.playAs(id); }
  /** Difficulty as the simulation wants it. */
  get ease() { return [-0.8, 0, 1][this.s.set.level] ?? 0; }

  /** Applies a finished fight and says what changed. Throwing in the towel (r.forfeit) pays nothing. */
  settle(foe, r) {
    this.follow(); const s = this.s, first = !s.beaten.includes(foe.id), win = r.winner === 'p', shut = this.shut(), knew = this.techniques, out = { win, first, purse: 0, sessions: 0, circuit: false, crown: false, zones: [] };
    this.count(r, foe.id); out.unlocked = this.unlock();
    if (r.forfeit) { this.save(); return out; }
    if (win && first && r.how !== 'PUNTI') out.bonus = Math.round((foe.purse * 0.15) / 10) * 10;
    out.purse = Math.round((win ? foe.purse * (first ? 1 : 0.25) : foe.purse * (first ? 0.2 : 0.05)) / 10) * 10 + (out.bonus || 0);
    this.won(out, foe.id, first, foe.id === 'santoro' ? 'title' : ''); this.seen(r, 'fight');
    if (first) out.sessions = this.rested(2);
    out.growth = this.earn('me', r, r.tally, foe);
    if (win && first && FOES[this.index] === foe) {
      s.beaten.push(foe.id);
      if (foe.boss && !foe.final) out.circuit = true;
      if (foe.final) { out.crown = true; s.crowned = true; }
      out.zones = shut.filter((z) => zoneOpen(s, z));
    }
    out.learned = this.learned(knew); return this.seal(out);
  }
  // ---- the wallet ------------------------------------------------------------------------------------------------
  /** Coins and gems that come in, and that go out: nothing else touches s.purse and s.gems. They do not save. */
  gain(o, why) { return put(this.s, o, why); }
  spend(o, why) { return pay(this.s, o, why); }
  /** The purse of a fight and the gems of a stop won for the first time. A stop lost again and again before it is won pays less and less. id: '' where nobody waits to be beaten; kind: of the stop, when it is over. */
  won(out, id, first, kind) {
    const e = this.s.eco; if (id && first && !out.win) { const n = (e.sore[id] || 0) + 1; e.sore[id] = Math.min(99, n); if (n > ECO.sore.full) out.purse = Math.round((out.purse * ECO.sore.then) / 10) * 10; } if (id && out.win && first && !out.more) delete e.sore[id];
    out.gems = out.win && first && ECO.win[kind] || 0; this.gain({ coins: out.purse }, 'fight'); if (out.gems) this.gain({ gems: out.gems }, 'title'); e.owed = out.win && out.purse ? { n: Math.min(out.purse, ECO.double.most) } : null; if (e.owed) out.double = { coins: e.owed.n };
  }
  /** Sessions of the gym that a fight brings, as long as there is room for them. Whoever has more than that already loses none. */
  rested(n) { const s = this.s; s.sessions = Math.max(s.sessions, Math.min(ECO.session.most, s.sessions + n)); return n; }
  /** What a fight against the computer counts for in the missions. r: with r.tally. */
  seen(r) { const t = r.tally || {}, w = r.winner === 'p'; this.tick({ doing: true }); tally(this.s, { fights: 1, wins: w ? 1 : 0, ko: w && r.how !== 'PUNTI' ? 1 : 0, dodged: t.dodged, parried: t.parried, combos: t.combos, landed: t.landed }); }
  /** A new day, if it is one. Returns what was still to be taken of the days before, now paid, or null. today: main.js says how to know it. */
  tick(how) { return roll(this.s, this.today(), ECO.scale[division(this.s)], (id) => this.lacks(id) && this.price(id).div <= division(this.s), { ...how, sure: this.sure === this.today() }); }
  /** The date of this phone is far from the last one, and he has said that it is right: see shut() in wallet.js. It holds until the game is closed. */
  trust() { this.follow(); this.sure = this.today(); const got = this.tick(); this.save(); return got; }
  /** How many of what the goals count (ECO.feats). */
  have(what) {
    const s = this.s, of = (...k) => s.won.filter((id) => k.includes(stop(id).kind)).length; switch (what) { case 'wins': return s.rec.w; case 'kos': return s.rec.ko; case 'run': return s.book.best; case 'cups': return of('cup'); case 'belts': return of('title') + (s.beaten.includes('santoro') ? 1 : 0); case 'dares': return of('dare');
      case 'gym': return this.allStars; case 'worth': return this.boxer().overall; case 'moves': return movesOf(s).length; case 'sets': return Object.values(SETS).filter((l) => l.every((id) => s.own.includes(id))).length; case 'seasons': return s.season.won; case 'last': return s.won.includes('le-ultimo') ? 1 : 0; default: return 0; }
  }
  about(video) { return { have: (k) => this.have(k), div: division(this.s), video, sure: this.sure === this.today() }; }
  /** The rewards as they stand; video: the network has one. Pure. */
  claims({ video = false } = {}) { const { tasks, feats } = T.money; return claims(this.s, this.today(), this.about(video)).map((x) => { const f = x.kind === 'feat' && feats[x.id.slice(5)]; return { ...x, name: f ? f[0] : tasks[x.what](x.of), say: f ? f[1] : x.kind === 'in' ? (x.shut ? tasks.shut[x.shut] : tasks.step(x.step)) : '' }; }); }
  claim(id) { this.follow(); const got = claim(this.s, this.today(), id, this.about(id === 'double' || id === 'video')); if (got) this.save(); return got; }
  /** The prize of the last fight once more: only when a video has been watched to the end. */
  double(out) { if (out) delete out.double; return this.claim('double'); }
  // ---- during a fight ----------------------------------------------------------------------------------------------
  /** What a win would pay now, as settle() and settleStop() work it out: 0 for a fight that pays nothing (free, a guest, a friend). c: the card, or null at home; f: who is in the other corner. */
  stake(c, f) { if (c?.free || c?.net || c?.guest) return 0; if (c?.season) return c.last ? PURSE.final : PURSE.fight; const p = c?.stop, first = p ? !this.s.won.includes(p.id) : !this.s.beaten.includes(f.id), all = (p ? purseOf(p) : f.purse) * (first ? 1 : 0.25); return Math.round((all * (p ? shareOf(c) : 1)) / 10) * 10; }
  /** The boosts and what each costs in this fight; none where there is nothing to win. */
  boosts(stake) { return stake > 0 && !ECO.off.includes('boosts') ? Object.entries(ECO.boosts.of).filter(([id]) => !ECO.off.includes(id)).map(([id, [share, from, to]]) => { const coins = Math.round(Math.min(to, Math.max(from, stake * share)) / 10) * 10; return { id, coins, can: this.s.purse >= coins }; }) : []; }
  /** Pays for one, after the ring has taken it. It does not save: whoever keeps the fight writes both together. */
  payBoost(id, stake) { const b = this.boosts(stake).find((x) => x.id === id); return !!b && this.spend({ coins: b.coins }, 'boost'); }
  /** The gems to stand up again; 0: not to be had. */
  get rescue() { return ECO.off.includes('rescue') ? 0 : ECO.rescue.gems; }
  payRescue() { const gems = this.rescue; return gems > 0 && this.spend({ gems }, 'rescue'); }
  /** The goals of the divisions that are done and not paid yet. */
  collect() { const s = this.s, k = due(s); if (!k.length) return null; const list = k.map((x) => { const [d, goal] = x.split(':'), [coins = 0, gems = 0] = ECO.divisions[d]?.[goal] || []; return { division: d, goal: x === ONCE && s.season.owed ? 'season' : goal, coins, gems }; }), sum = this.gain({ coins: list.reduce((n, x) => n + x.coins, 0), gems: list.reduce((n, x) => n + x.gems, 0) }, 'division'); s.paid.push(...k); s.season.owed = false; return { list, ...sum }; }
  /** What a career had already earned when the divisions came, or in a game of before: paid once, and saved. moves: those that a cup won before now teaches too. Null: nothing. The home page says it. */
  arrears() { this.follow(); const got = this.collect(), moves = this.lately; this.lately = []; if (!got) return null; this.save(); return { ...got, moves }; }
  /** The name of this career for the account, made the first time that something is to come from there, and kept, also when he starts again. It comes from the moment it was begun: a copy on another phone finds the same one by itself. One that has not begun yet gets one by chance. */
  get tag() { const e = this.s.eco; if (!e.tag) { e.tag = this.s.born ? named(this.s.born) : [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join(''); this.save(); } return e.tag; }
  arrive(list) { this.follow(); const got = arrive(this.s, list); if (got.coins || got.gems) this.save(); return got; }
  /** What is written here is found again: that name can be read back from where the career is kept. In a private page it cannot, and nothing that was paid for may come. */
  get safe() { const { tag } = this; try { return this.store.spare?.()?.eco?.tag === tag; } catch { return false; } }

  // ---- buying ----------------------------------------------------------------------------------------------------------
  /** He could use it and has not got it. id: a piece or a technique. */
  lacks(id) { return MOVES[id] || FINISHERS[id] ? ![...movesOf(this.s, this.knows), ...finishersOf(this.s, this.knows)].includes(id) : !!item(id) && !this.s.own.includes(id); }
  /** What a thing, a technique, a pack or a session costs him now: { ids: what he would get, coins, gems: 0 is not sold in that way, div: from which division, full: { coins, gems } before what is taken off, cut, off: not to be had for now }. Null: it is not for sale, or he has all of it. */
  price(id) {
    const P = Object.hasOwn(ECO.packs, id) && ECO.packs[id], row = (x) => ECO.gear[x] || ECO.moves[x], off = ECO.off.includes(id); if (id === 'session') return { ids: [id], coins: ECO.session.coins, gems: 0, div: 0, full: null, cut: 0, off };
    const ids = (P ? P.of : row(id) ? [id] : []).filter((x) => this.lacks(x)); if (!ids.length) return null; const cut = P ? (ids.length > 1 ? P.cut : 0) : this.s.eco.offer === id && !ECO.off.includes('offer') ? ECO.offer.cut : 0, sum = (i) => (ids.every((x) => row(x)[i]) ? ids.reduce((n, x) => n + row(x)[i], 0) : 0);
    const full = { coins: sum(0), gems: sum(1) }, less = (n, by) => (n ? Math.max(by, Math.round((n * (1 - cut / 100)) / by) * by) : 0); return { ids, coins: less(full.coins, 10), gems: less(full.gems, 1), div: Math.max(...(P ? P.of : ids).map((x) => row(x)[2])), full: cut ? full : null, cut, off };
  }
  /** Why not: '' yes, 'have', 'off', 'div', 'full' (sessions), 'coins', 'gems' (not enough), 'way' (not sold for that). */
  hinder(id, by = 'coins') { const s = this.s, p = this.price(id); if (!p) return 'have'; if (p.off) return 'off'; if (p.div > division(s)) return 'div'; if (id === 'session' && (s.sessions >= ECO.session.most || s.eco.sold >= ECO.session.day || !s.eco.day || this.today() < s.eco.day)) return 'full'; if (!p[by]) return 'way'; return (by === 'gems' ? s.gems : s.purse) < p[by] ? by : ''; }
  /** Buys it and puts it on, or into use. True: done, and saved. */
  buy(id, by = 'coins') {
    this.follow(); if (this.hinder(id, by)) return false; const s = this.s, e = s.eco, p = this.price(id); if (!this.spend({ [by]: p[by] }, id === 'session' ? 'session' : 'shop')) return false; if (e.offer === id) e.offer = '';
    if (id === 'session') { s.sessions++; e.sold++; this.save(); return true; }
    for (const x of p.ids) { if (item(x)) { s.own.push(x); s.gear[item(x).slot] = x; } else { e.learnt.push(x); if (MOVES[x]) s.deck[slotOf(x)] = x; else s.finish = x; } if (by === 'gems') e.gem.push(x); } this.save(); return true;
  }
  /** Back to the plain thing of that place. */
  bare(slot) { return !!BASE[slot] && this.wear(BASE[slot]); }

  /** Counts a fight and writes it in the book. The one that had been put aside is over, and a prize that could still be doubled was of the fight before: both go. foe: an id; at: where it was, len: seconds of a round, see write() in life.js. */
  count(r, foe, at = HOME, len = 60) { const s = this.s; s.fight = s.eco.owed = null; this.before = table(s); this.was = chapter(s); s.book.place = placed(s.book, place(s, this.before).pos); write(s.book, r, foe, at, len); s.fights++; if (r.winner === 'p') { s.rec.w++; if (r.how !== 'PUNTI') s.rec.ko++; } else if (r.winner === 'f') s.rec.l++; else s.rec.d++; }
  /** The end of a fight that has been fought: whether a new chapter of the career begins with it, and the best place he has had. */
  seal(out) { const s = this.s, now = chapter(s); if (now > this.was) out.chapter = CHAPTERS[now].id; s.book.place = placed(s.book, place(s).pos); out.goals = this.collect(); const d = division(s); if (d > this.at) out.division = DIVISIONS[d].id; this.at = d; this.save(); return out; }
  /** The pieces that the number of fights won has just made his. */
  unlock() { const s = this.s, now = GEAR.filter((g) => g.wins && s.rec.w >= g.wins && !s.own.includes(g.id)); for (const g of now) s.own.push(g.id); return now; }
  /** The ranking of his world (ranking.js); after a fight each row says how many places it has gained with it. */
  get ranking() { return table(this.s, this.before); }
  /** What the last fight has changed for him in it: { from, to, up, points }, or null if there has been none since the game was opened. */
  get climb() { return this.before && climb(this.before, table(this.s)); }
  /** Zones that are still closed. */
  shut() { return ZONES.filter((z) => !zoneOpen(this.s, z)); }
  /**
   * The same for a stop of the world tour. c: the fight as world.js dealt it, { stop, step, of, heal }; r.left: share of health he has left.
   * A tournament goes on until its last fight: what is won on the way is a part of its purse, and the rest comes at the end.
   */
  settleStop(c, r) {
    this.follow(); const s = this.s, p = c.stop, first = !s.won.includes(p.id), win = r.winner === 'p', last = c.step >= c.of - 1, shut = this.shut(), knew = this.techniques, out = { win, first, purse: 0, sessions: 0, stop: p, step: c.step, of: c.of, more: win && !last, zones: [], prize: null, title: '', world: false, legend: false };
    this.count(r, p.field ? p.field[c.step][0] : p.foe, p.id, c.time); out.unlocked = this.unlock(); s.cup = null; if (r.forfeit) { this.save(); return out; }
    out.growth = this.earn('me', r, r.tally, foe(p.field ? p.field[c.step][0] : p.foe));
    const all = purseOf(p) * (first ? 1 : 0.25), part = win ? shareOf(c) : 0.15 / c.of; if (win && first && r.how !== 'PUNTI' && !p.rule) out.bonus = Math.round((all * part * 0.15) / 10) * 10;
    out.purse = Math.round((all * part) / 10) * 10 + (out.bonus || 0);
    this.won(out, p.id, first, out.more ? '' : p.kind); this.seen(r, 'fight');
    if (out.more) { const left = Math.min(1, Math.max(0.05, r.left ?? 1)); s.cup = { id: p.id, step: c.step + 1, hp: Math.round((left + (1 - left) * c.heal) * 1000) / 1000 }; return this.seal(out); }
    if (first && p.kind !== 'dare') out.sessions = this.rested(1);
    if (win && first) {
      s.won.push(p.id); if (p.prize && !s.own.includes(p.prize)) { s.own.push(p.prize); out.prize = item(p.prize); }
      if (p.kind === 'title') { out.title = p.belt || zone(p.zone).champ; out.world = p.id === 'mo-title'; out.legend = p.id === 'le-ultimo'; } out.zones = shut.filter((z) => zoneOpen(s, z));
    }
    out.learned = this.learned(knew); return this.seal(out);
  }
  /** Begins a season: seven names out of a hat. seed: the hat. Nothing if one is going on, or if he is not champion of the world yet. */
  newSeason(seed) { this.follow(); const s = this.s; if (s.season.now || !seasons(s)) return false; s.season.now = draw(s, seed); this.save(); return true; }
  /** The same for a fight of a season. c: the card that season.js dealt. A fight that is lost is fought again; three in a row begin again from the first. */
  settleSeason(c, r) {
    this.follow(); const s = this.s, S = s.season, N = S.now, win = r.winner === 'p', more = win && c.step < c.of - 1, out = { win, first: win, purse: 0, sessions: 0, zones: [], season: c.season, i: c.i, step: c.step, of: c.of, more, badge: null };
    this.count(r, c.foe.id, SEASON, c.time); out.unlocked = this.unlock(); if (!win) { if (r.winner === 'f') N.lost++; N.leg = 0; N.hp = 1; } if (r.forfeit) { this.save(); return out; }
    out.growth = this.earn('me', r, r.tally, foe(c.foe.id)); out.purse = more ? 0 : !win ? PURSE.lost : c.last ? PURSE.final : PURSE.fight; this.won(out, '', true, ''); this.seen(r, 'fight');
    if (more) { const left = Math.min(1, Math.max(0.05, r.left ?? 1)); N.leg++; N.hp = Math.round((left + (1 - left) * c.heal) * 1000) / 1000; return this.seal(out); }
    out.sessions = this.rested(1);
    if (win) { N.leg = 0; N.hp = 1; if (++N.i >= ALL_OF) { S.won++; out.badge = [S.won, N.foes.at(-1), N.lost]; S.badges = [...S.badges, out.badge].slice(-BADGES); S.last = cast(N); S.now = null; } }
    return this.seal(out);
  }
  /** Whether the career still waits for this fight. A cup and a season go on a step at a time, and another page may have gone on with them meanwhile. c: its card, or null at home. */
  stands(c) { const { cup, season: S } = this.s, N = S.now; if (c?.season) return !!N && S.won + 1 === c.season && N.i === c.i && N.leg === c.step; return !(c?.of > 1) || (cup?.id === c.stop.id ? cup.step : 0) === c.step; }
  combo(name) { this.s.combos[name] = (this.s.combos[name] || 0) + 1; }

  /** Record and goals of an exercise at a level: [points, bits]. */
  mark(kind, level) { return (this.s.gym[kind] || [])[level] || [0, 0]; }
  /** The highest level that is open. The first goal opens the next one, and very fine work opens two at once: so does an old record. */
  top(kind) { const g = this.s.gym[kind] || [], b = this.s.best[kind] || 0; let l = b >= 90 ? 2 : b >= 65 ? 1 : 0; g.forEach((x, i) => { if (x[1] & 1) l = Math.max(l, i + 1); }); return Math.min(LEVELS - 1, l); }
  stars(kind) { return (this.s.gym[kind] || []).reduce((n, x) => n + count(x[1]), 0); }
  get allStars() { return DRILLS.reduce((n, k) => n + this.stars(k), 0); }
  /** The prize to work for now, or null. */
  get prize() { return PRIZES.find((g) => !this.s.own.includes(g.id)) || null; }

  /**
   * The end of an exercise. r: { kind, level, points, score 0..100, stars: bits }. A session makes the body stronger, the more the better
   * the work and the higher the level; without sessions it is practice, but goals reached for the first time always pay.
   * It is worth something to whoever trains (pupil): out.was and out.now are that boxer before and after, out.growth the experience, null in a free practice. day: for the notebook only.
   */
  train({ kind, level = 0, points = 0, score = 0, stars = 0, day = 0 }) {
    this.follow(); const s = this.s, was = this.mark(kind, level), top = this.top(kind), fresh = stars & ~was[1], out = { gains: {}, record: points > was[0], before: was[0], fresh, purse: count(fresh) * PAY[level], opened: 0, prizes: [], session: s.sessions > 0, local: false }, k = suits(s, kind) ? BOOST : 1, who = this.pupil, me = who === 'me', work = worked(score) * (0.45 + (score / 100) * 1.1); out.who = who; out.was = this.boxer(who); out.growth = null;
    const grow = (stat, x) => { const v = s.stats[stat], g = Math.max(0, Math.min(10 - v, x)); if (!g) return; s.stats[stat] = Math.round((v + g) * 100) / 100; out.gains[stat] = (out.gains[stat] || 0) + g; };
    if (out.session) { s.sessions--; out.local = k > 1; if (me) for (const [stat, share] of Object.entries(TRAINS[kind])) grow(stat, k * share * work * (1 + 0.05 * level) * (1 - s.stats[stat] * 0.045)); }
    if (fresh & 1 && me) for (const [stat, share] of Object.entries(TRAINS[kind])) grow(stat, share * STEP);
    out.skills = {}; // the stats that the four old qualities do not cover, on the scale of 100
    if (out.session && me) for (const [stat, share] of Object.entries(DRILL_SKILLS[kind])) { const me = this.record('me'), had = me.pts[stat] || 0, g = Math.round(Math.max(0, Math.min(GYM_CAP - START - had, k * share * work * (1 + 0.05 * level) * Math.max(0.1, 1 - had * 0.009) * 0.8)) * 100) / 100; if (g) { me.pts[stat] = Math.round((had + g) * 100) / 100; out.skills[stat] = g; } }
    if (!me && (out.session || fresh & 1)) { // a boxer of the roster has the ten stats and nothing else: they all grow, up to what the gym can give
      const { base, roof } = out.was, rec = this.record(who), q = (out.session ? k * work * (1 + 0.05 * level) : 0) + (fresh & 1 ? STEP : 0);
      for (const [stat, share] of Object.entries(shares(kind))) { const had = rec.pts[stat] || 0, g = Math.round(lesson(share, q, base[stat], base[stat] + had, roof[stat]) * 100) / 100; if (g) { rec.pts[stat] = Math.round((had + g) * 100) / 100; out.skills[stat] = g; } }
    }
    if (out.session) {
      const b = this.boxer(who), rec = this.record(who), had = rec.gym || 0, w = shares(kind), x = gymXp({ score, level, lv: b.level, gym: had, ring: rec.xp - had }); for (const stat in w) w[stat] *= 10 * (0.45 + score / 100);
      out.growth = { ...addGrowth(rec, x.xp, w, b.base, b.cap, me ? CRAFT : STATS, b.roof), thin: x.thin }; rec.gym = had + x.xp;
    }
    const g = (s.gym[kind] = s.gym[kind] || []); while (g.length <= level) g.push([0, 0]); g[level] = [Math.max(was[0], Math.round(points)), was[1] | stars];
    s.best[kind] = Math.max(s.best[kind] || 0, Math.round(score)); if (!s.best[kind]) delete s.best[kind]; this.gain({ coins: out.purse }, 'gym'); this.tick({ doing: score >= 20 }); if (score >= 20) tally(s, { train: 1, stars: count(stars) });
    if (this.top(kind) > top) out.opened = this.top(kind); for (const p of PRIZES) if (this.allStars >= p.stars && !s.own.includes(p.id)) { s.own.push(p.id); out.prizes.push(p); }
    out.now = this.boxer(who); if (out.session || fresh) this.note(day, out, { kind, level, score, stars }); this.save(); return out;
  }
  /** Writes a training in the notebook. A free practice that has left nothing is not worth a line. */
  note(day, r, { kind, level, score, stars }) {
    const up = {}; for (const k of STATS) { const v = Math.round((r.now.stats[k] - r.was.stats[k]) * 10) / 10; if (v > 0) up[k] = v; } const x = page([day, r.who, kind, level, score, count(stars), r.growth?.xp || 0, up]); if (x) this.s.log = [...this.s.log, x].slice(-PAGES);
  }
  /** The notebook as it is read: the latest first, and what they have left together to one boxer (who). */
  notebook(who = this.pupil) {
    const rows = this.s.log.map(([day, id, kind, level, score, stars, xp, up]) => ({ day, who: id, kind, level, score, stars, xp, up })).reverse(), his = rows.filter((x) => x.who === who), sum = Object.fromEntries(STATS.map((k) => [k, Math.round(his.reduce((a, x) => a + (x.up[k] || 0), 0) * 10) / 10]));
    return { rows, n: his.length, sum, xp: his.reduce((a, x) => a + x.xp, 0), score: his.length ? Math.round(his.reduce((a, x) => a + x.score, 0) / his.length) : 0 };
  }
  // ---- who he is, and what he has ----------------------------------------------------------
  /** His own boxer as he would be with these choices: what studio.js shows while he is shaped. */
  tryOn(made) { const kept = this.s.made; if (made) this.s.made = made; else delete this.s.made; try { return this.player(); } finally { if (kept) this.s.made = kept; else delete this.s.made; } }
  /** His own boxer as he has shaped him (maker-rules.js), written down. Nothing chosen: he is the face he started from. */
  make(raw) { if (!this.started) return false; const made = clean(raw); if (made) this.s.made = made; else delete this.s.made; this.save(); return true; }
  /**
   * Name, face and guard, changed after the start. What he has trained, won and bought belongs to the career, not to the face: none of it moves. What does change with a face is the
   * body (height, reach and weight: bodies.js), and with it his class in the ranking and which mates he finds in the gym. An empty name, or the usual one of the old face, becomes the
   * usual one of the new. Says which of the three have changed, or null if it cannot be done.
   */
  identity({ name = this.s.name, id = this.s.id, south = this.s.south } = {}) {
    const s = this.s; if (!this.started || typeof id !== 'string' || !id.startsWith('p_') || !LOOKS[id]) return null;
    let typed = ''; for (const c of String(name).replace(/\s+/g, ' ').trim()) { if ((typed + c).length > 18) break; typed += c; } typed = typed.trim(); // never half a sign
    const next = { name: !typed || (id !== s.id && typed === T.names[s.id]) ? T.names[id] : typed, id, south: !!south }, out = { name: next.name !== s.name, id: id !== s.id, south: next.south !== s.south };
    Object.assign(s, next); this.save(); return out;
  }
  /** The pieces of a slot (or all of them) and how each one stands: 'worn'; 'owned'; 'sale', with can (the purse is enough) or short (how much is missing); 'stars', a prize of the gym, with left (stars still to
   *  take); 'stop', a prize of the map, with at (the stop where it is won) and open (it can be fought now); 'wins', for fights won, with left. won: he has it, and it was not bought. */
  shelf(slot = '') {
    const s = this.s, stars = this.allStars;
    return GEAR.filter((g) => !slot || g.slot === slot).map((g) => {
      if (s.own.includes(g.id)) return { ...g, how: s.gear[g.slot] === g.id ? 'worn' : 'owned', won: !!(g.stars || g.stop || g.wins) };
      if (g.wins) return { ...g, how: 'wins', left: g.wins - s.rec.w };
      if (g.stars) return { ...g, how: 'stars', left: g.stars - stars }; if (g.stop) { const p = stop(g.stop); return { ...g, how: 'stop', at: p, open: stopOpen(s, p) }; }
      const p = this.price(g.id); return { ...g, how: 'sale', now: p, can: !this.hinder(g.id) || !this.hinder(g.id, 'gems'), short: Math.max(0, p.coins - s.purse) };
    });
  }
  /** The same in numbers: pieces he has, out of all; on sale, how many he could buy now (one at a time) and the cheapest that he cannot; still to win in the gym and on the map. */
  get wardrobe() {
    const l = this.shelf(), is = (h) => l.filter((g) => g.how === h), sale = is('sale').sort((a, b) => a.price - b.price);
    return { own: is('worn').length + is('owned').length, of: l.length, sale: sale.length, can: sale.filter((g) => g.can).length, next: sale.find((g) => !g.can) || null, stars: is('stars').length, stops: is('stop').length, wins: is('wins').length };
  }
  wear(id) { const g = item(id); if (!g || !this.s.own.includes(id)) return false; this.s.gear[g.slot] = id; this.save(); return true; }
}

/** What is kept under one name, or null: a copy that is damaged does not hide the others. */
const opened = (x) => { try { const s = typeof x === 'string' ? JSON.parse(x) : x; return s && typeof s === 'object' ? s : null; } catch { return null; } }, at = (k) => { try { return opened(localStorage.getItem(k)); } catch { return null; } }; // private mode
/** Of two copies of one career the one that goes farther may have been written fewer times. The apps look at that count and do not take a save that is older (docs/PONTE.md): so it never goes back, whichever copy is taken. */
const counted = (s, ...all) => { for (const o of all) if (o && s.born && o.born === s.born && o.n > (s.n || 0)) s.n = o.n; return s; };
/** The copy that only this game writes, see whole(), or the other one of the same; where there is none, that of a game of before. */
export const spare = () => at(MORE) || at(LAST) || at(OLD);
/** Whether what another page has written (the key of a `storage` event, null for everything) is the save: every other key changes without the career having changed. */
export const isSave = (k) => k === null || k === KEY;
/** localStorage, or the native app when the page runs inside it. */
export function browserStore() {
  let mem = null, seen = null; // seen: the text of the save as this page has read it, or written it, last
  return {
    spare,
    cloud: null, // set by main.js where the page has a place of its own to keep the career
    /** Sets a copy of an older save aside, once: it is never read back by the game, and never overwritten. */
    backup(raw) { try { if (!localStorage.getItem(`${KEY}-v${raw.v || 1}`)) localStorage.setItem(`${KEY}-v${raw.v || 1}`, JSON.stringify(raw)); } catch { /* no room, or private mode */ } },
    /** There is a save and no copy of it can be read: before the new game writes over it, the longest is set aside in the same way. True: it has been done now, and he is told at the title. */
    aside() { try { const t = [KEY, MORE, LAST, OLD].map((k) => localStorage.getItem(k) || '').reduce((a, b) => (b.length > a.length ? b : a)); if (!t || localStorage.getItem(BROKEN)) return false; localStorage.setItem(BROKEN, t); return true; } catch { return false; } },
    /** The app puts its copy in the page once, when it opens it: after a reload that one is old, and the one of the page is not. The other way round where the system has emptied the page's memory. And one of those of the page may be damaged, or behind the others: a game of before
     *  writes only some of them, and begins from nothing when its own cannot be read. So all are looked at, and the farther one wins; but never one that he has replaced by beginning again. */
    read() {
      try { seen = localStorage.getItem(KEY); } catch { /* private mode */ } const W = globalThis.window, all = [opened(seen), mem, at(MORE), at(LAST), at(OLD), opened(W?.__oathHost?.save), opened(W?.__gongSave)].filter((s) => s && (s.v || s.stats || s.own)); return all.length ? counted(all.reduce((a, b) => (instead(a, b) ? a : instead(b, a) ? b : farther(a, b))), ...all) : null;
    },
    /** What another page of this browser has put in the place of that text since then, once; null: nothing. */
    other() { let t = null; try { t = localStorage.getItem(KEY); } catch { /* private mode */ } if (t === null || t === seen) return null; seen = t; return opened(t); },
    write(s, there = false) {
      mem = s; const t = JSON.stringify(s), app = shell.has('save'); let ok = !!globalThis.window?.webkit?.messageHandlers?.gong;
      for (const k of [KEY, MORE, LAST]) try { localStorage.setItem(k, t); ok = true; if (k === KEY) seen = t; } catch { /* no room, or private mode: keep it in memory */ }
      // «internal» is the only answer that says that the phone has not written it. «bad»: the app has a newer one, or this is no career; «timeout»: nobody knows
      if (app) shell.ask('app.save', { data: t }).then(() => this.wrote?.(true), (e) => { if (e.code === 'internal') this.wrote?.(false); }); else try { window.webkit?.messageHandlers?.gong?.postMessage({ k: 'save', data: t }); } catch { /* not in the app */ }
      if (this.cloud && !there) { this.cloud.write(t); ok = true; } return app ? undefined : ok; // false: it is only in the memory of the page; undefined: the app will say
    },
  };
}
