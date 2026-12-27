// What this device remembers of the online account when nobody is asking the server: the techniques bought there that are good in the career too, and which of its moves the online boxer uses.
// It is not in the save of the career, that travels: what is owned is the account's, and the next answer of the server writes it again (account.js). A list changed by hand changes only the
// career of whoever changes it: nothing from here ever goes against another person (net.js, challenge.js).
import { FINISHERS, MOVES, SLOTS, slotOf } from './specials.js';

const OWN = 'oath-own', DECK = 'oath-deck';
/** Where the device remembers, or nowhere: where a site may keep nothing, even asking for it throws. */
const device = () => { try { return globalThis.localStorage; } catch { return null; } };
const read = (k, store) => { try { return JSON.parse(store.getItem(k)); } catch { return null; } };
const write = (k, v, store) => { try { if (v) store.setItem(k, JSON.stringify(v)); else store.removeItem(k); } catch { /* private mode: until the game is closed */ } };

/** The techniques, by their id in specials.js. */
export const owned = (store = device()) => { const l = read(OWN, store); return Array.isArray(l) ? [...new Set(l.filter((id) => typeof id === 'string' && (Object.hasOwn(MOVES, id) || Object.hasOwn(FINISHERS, id))))] : []; };
export const keepOwned = (list, store = device()) => write(OWN, list.length ? list : null, store);
/** { way in: id }, the move that the online boxer uses for each, as deck in the save of the career. */
export const deckOf = (store = device()) => { const d = read(DECK, store), out = {}; for (const k of SLOTS) if (typeof d?.[k] === 'string' && Object.hasOwn(MOVES, d[k]) && slotOf(d[k]) === k) out[k] = d[k]; return out; };
export const keepDeck = (deck, store = device()) => write(DECK, Object.keys(deck).length ? deck : null, store);
