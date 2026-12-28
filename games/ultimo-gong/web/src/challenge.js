// "Challenge a friend" without a server: a short text that carries the player's boxer. Sent as a link, or as a code to paste (the game on
// the Home Screen cannot be opened by a link), it puts that boxer in the friend's other corner, led by the computer; and the friend can send
// back how it went, with a boxer of his own. The live match between two phones is something else (friend.js, `?sfida=ABCDEF`) and needs the
// server: this one travels in the fragment (`#sfida=S1-…`), which a browser never sends to anybody, so the two can stand on the same page.
//
// What comes from outside is never trusted. unpack() gives back either a complete, clean boxer or null: every number has its range, every id is one of
// ours, the name only letters, digits and a few signs. There is nothing in it that could be worth money or experience: the fight is a free one.
import { item } from './career.js';
import { apart, lookOf } from './friend.js';
import { asFoe, free, levelOfStats, places } from './mates.js';
import { CODE } from './net.js';
import { pageUrl } from './netcfg.js';
import { overall, START } from './stats.js';
import { COMBOS, rng } from './sim.js';
import { BELTS, place, records } from './ranking.js';
import { ALL } from './roster.js';
import { T } from './text.js';

// The number in front of the text. A change in what follows needs a new one, and the old ones must still be read. 2 says also what he wears of the smaller things; 1 is still
// written when he wears none of them, so that a friend whose game has not been updated yet can read it.
export const FORMAT = 2;
/** Ids by number. New things go at the end, always, and nothing ever leaves: the texts already sent count on these places. */
export const FACES = ['p_nino', 'p_malik', 'p_kenji', 'p_rocco'];
export const KIT = {
  gloves: ['g_base', 'g_molo', 'g_banco', 'g_notte', 'g_oro', 'g_ada', 'g_maestro', 'g_petto', 'g_stelle', 'g_mondo', 'g_gesso', 'g_ottone', 'g_maestrale', 'g_incudine', 'g_bora', 'g_rintocco'],
  shorts: ['t_base', 't_mare', 't_fuoco', 't_scacco', 't_velluto', 't_gesso', 't_costole', 't_intatto', 't_marea', 't_cinque', 't_catena', 't_carbone', 't_leggenda', 't_ottone', 't_maestrale', 't_incudine', 't_bora', 't_rintocco'],
  boots: ['b_base', 'b_bianchi', 'b_radici', 'b_scena', 'b_corda', 'b_novanta', 'b_lanterne', 'b_luci', 'b_gesso', 'b_ottone', 'b_maestrale', 'b_incudine', 'b_bora', 'b_rintocco'],
  socks: ['k_none', 'k_gesso', 'k_carbone', 'k_molo', 'k_faro', 'k_tre', 'k_dodici', 'k_sale', 'k_brace'],
  wraps: ['w_base', 'w_nere', 'w_rosse', 'w_mare', 'w_oro', 'w_lino', 'w_brace'],
  guard: ['m_base', 'm_rosso', 'm_blu', 'm_verde', 'm_cinque', 'm_viola', 'm_fumo'],
  band: ['a_none', 'a_corda', 'a_canapa', 'a_notte', 'a_campana', 'a_sale', 'a_brace'],
};
export const TEN = ['power', 'speed', 'accuracy', 'technique', 'defense', 'evasion', 'stamina', 'recovery', 'balance', 'chin']; // the order in the text, whatever stats.js does with its own
export const COMBO = ['', 'unodue', 'unoduegancio', 'bassoalto', 'altobasso', 'montagna', 'campana'];
const SLOTS = ['gloves', 'shorts', 'boots'], MORE = ['socks', 'wraps', 'guard', 'band'], ENDS = ['PUNTI', 'KO', 'TKO']; // the main pieces; the smaller things, only from the second format on
const MOST = 9999, LONG = 18, OFTEN = 5; // fights that a record can show; letters of a name; how many times makes a favourite combination

// ---- small tools -------------------------------------------------------------------------------
// Capitals and digits only, none that looks like another: no program that shows a message takes them for a sign of its own, and a link may end with any of them.
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function write(bytes) { let out = '', acc = 0, n = 0; for (const b of bytes) { acc = (acc << 8) | b; n += 8; while (n >= 5) { n -= 5; out += ABC[(acc >> n) & 31]; } acc &= 255; } return n ? out + ABC[(acc << (5 - n)) & 31] : out; }
function spell(text) { const out = []; let acc = 0, n = 0; for (const c of text) { const v = ABC.indexOf(c); if (v < 0) return null; acc = (acc << 5) | v; n += 5; if (n >= 8) { n -= 8; out.push((acc >> n) & 255); } acc &= 255; } return n < 5 && !(acc & ((1 << n) - 1)) ? out : null; }
/** The checksum: a letter changed or lost on the way is found out. It is not a seal: whoever wants to write a boxer by hand can, within the limits of the game. */
function sum(bytes, format) { let c = 0xffff ^ format; for (const b of bytes) { c ^= b << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff; } return c; }
/** A name as it may be shown: letters of any alphabet, digits, spaces and a few signs; one space at a time, eighteen signs at most. */
export function cleanName(x) { return [...String(x ?? '').slice(0, 200).normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, ' ').replace(/\p{M}{3,}/gu, '').replace(/ +/g, ' ').trim()].slice(0, LONG).join('').trim(); }
/**
 * By what a career knows its own boxer again: three bytes made from the moment it began, which cannot be read back from them. A career too old to know when it began
 * makes them from its name and face: good enough to see that an answer is for it.
 */
export function markOf(s) { let h = 0x811c9dc5; for (const c of s.born ? `oath ${s.born}` : `${s.id} ${s.name}`) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0; return (h ^ (h >>> 24)) & 0xffffff || 1; }
const favourite = (s) => { const l = COMBOS.map((c) => [c.id, s.combos[c.name] || 0]).sort((a, b) => b[1] - a[1])[0]; return l[1] >= OFTEN ? l[0] : ''; };
const three = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255], within = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.round(n || 0)));

// ---- there and back ---------------------------------------------------------------------------------
/**
 * The player's boxer in a text, sixty to seventy letters long. answer: { to, r }, when it goes back to whoever sent a challenge: the mark of his boxer and how the fight
 * ended, as Match says it ({ winner: 'p' | 'f' | null, how, round }), seen from here: 'p' is who is writing.
 */
export function pack(career, answer = null) {
  const s = career.s, t = career.boxer('me').stats, id = Math.max(0, FACES.indexOf(s.id)), name = new TextEncoder().encode(cleanName(s.name) || T.names[FACES[id]]), b = [];
  const far = (n) => { n = within(n, 0, MOST); if (n > 127) b.push(128 | (n & 127), n >> 7); else b.push(n); }; // small numbers in one byte, the others in two
  const worn = (k) => Math.max(0, KIT[k].indexOf(s.gear[k])), more = MORE.map(worn), format = more.some(Boolean) ? 2 : 1;
  b.push((s.south ? 1 : 0) | (answer ? 2 : 0) | (Math.max(0, COMBO.indexOf(favourite(s))) << 2), id, ...SLOTS.map(worn), ...(format === 2 ? more : []));
  for (const k of TEN) b.push(within(t[k], START, 100));
  for (const n of [s.rec.w, s.rec.l, s.rec.d, Math.min(s.rec.w, s.rec.ko)]) far(n);
  b.push(records(s).belts, place(s).pos, ...three(markOf(s)), name.length, ...name);
  if (answer) { const { winner, how, round } = answer.r; b.push((winner === 'p' ? 1 : winner === 'f' ? 2 : 0) | (Math.max(0, ENDS.indexOf(how)) << 2), within(round, 1, 15), ...three(answer.to || 0)); }
  const c = sum(b, format); return `S${format}-${write([...b, c >> 8, c & 255])}`;
}
/**
 * What the text says, or null if anything in it is not as it should be. { name, id, south, gear: one for each of SLOTS and MORE, stats: ten, rec: [w, l, d], ko, belts, pos (in the ranking of his own world),
 * favourite (id of a combination, or ''), mark, answer: null or { to, won, draw, how, round } } - won: by whoever has written.
 */
export function unpack(text) {
  const m = /^S(\d{1,2})-([0-9A-Z]{30,190})$/.exec(typeof text === 'string' ? text.trim().toUpperCase() : ''); if (!m || (m[1] !== '1' && m[1] !== `${FORMAT}`)) return null; const format = +m[1];
  const all = spell(m[2]); if (!all || all.length < 26) return null;
  const b = all.slice(0, -2); if (sum(b, format) !== all.at(-2) * 256 + all.at(-1)) return null;
  let i = 0, bad = false; const one = () => { if (i >= b.length) { bad = true; return 0; } return b[i++]; }, far = () => { const a = one(); return a < 128 ? a : (a & 127) | (one() << 7); }, mark = () => (one() << 16) | (one() << 8) | one();
  const flags = one(), id = FACES[one()], gear = {}; for (const k of SLOTS) gear[k] = KIT[k][one()] || KIT[k][0]; // gear of a newer game: the plain one in its place
  for (const k of MORE) gear[k] = (format === 2 && KIT[k][one()]) || KIT[k][0];
  const stats = {}; for (const k of TEN) { const v = one(); if (v < START || v > 100) bad = true; stats[k] = v; }
  const [w, l, d, ko] = [far(), far(), far(), far()], belts = one(), pos = one(), by = mark(), n = one(); if (bad || !id || n < 1 || i + n > b.length || flags > 63 || Math.max(w, l, d) > MOST || ko > w || pos < 1) return null;
  let name; try { name = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(b.slice(i, i + n))); } catch { return null; } i += n;
  let answer = null; if (flags & 2) { const x = one(), round = one(), to = mark(), who = x & 3, how = ENDS[x >> 2]; if (who > 2 || !how || round < 1 || round > 15 || (who === 0 && how !== 'PUNTI')) return null; answer = { to, won: who === 1, draw: who === 0, how, round }; }
  return bad || i !== b.length ? null : { name: cleanName(name) || T.names[id], id, south: !!(flags & 1), gear, stats, rec: [w, l, d], ko, belts: Math.min(belts, BELTS.length + 1), pos: Math.min(pos, ALL.length + 1), favourite: COMBO[(flags >> 2) & 15] || '', mark: by, answer };
}

// ---- from the address, or from a message ------------------------------------------------------------------
/**
 * Looks for a challenge in anything that has been pasted, or in the address of the page. { k: 'boxer', c, text } a boxer; { k: 'live', code } the six letters of a live match;
 * { k: 'newer' } from a game more recent than this one; { k: 'broken' } a challenge with something missing; { k: 'none' } nothing of the kind.
 */
export function find(text) {
  const t = (typeof text === 'string' ? text : '').slice(0, 4000).replace(/[\u2010-\u2015\u2212]/g, '-'); let k = 'none'; // a dash that some program has made more elegant
  for (const q of [t, t.replace(/[\s\u200b-\u200f\u2060\ufeff]+/g, '')]) for (const m of q.matchAll(/S(\d{1,2})-([0-9A-Z]{12,})/gi)) { // once as it is, once without the spaces that a message may have put in the middle
    if (+m[1] > FORMAT) { if (m[2].length >= 30) k = 'newer'; continue; }
    const x = m[2].slice(0, 190).toUpperCase(); for (let n = x.length; n >= 30; n--) { const code = `S${m[1]}-${x.slice(0, n)}`, c = unpack(code); if (c) return { k: 'boxer', c, text: code }; } // other letters may be stuck to its end
    if (k !== 'newer') k = 'broken';
  }
  if (k !== 'none') return { k };
  const alone = [...t.matchAll(/(?:^|[^\p{L}\p{N}])([A-HJ-NP-Z]{6})(?![\p{L}\p{N}])/gu)]; // six capitals standing by themselves in a sentence of his own («il codice è …»), if nothing else in it could be one
  const live = (/[?&]sfida=([A-Z]{6})(?![A-Z0-9])/i.exec(t) || /codice della sfida:?\s*([A-Z]{6})(?![A-Z0-9])/i.exec(t) || /^[^A-Z0-9]*([A-Z]{6})[^A-Z0-9]*$/i.exec(t) || [])[1]?.toUpperCase() || (alone.length === 1 ? alone[0][1] : ''); // in the link, in the words of the invitation (T.net.invite), or by itself, also between quotes
  return live && CODE.test(live) ? { k: 'live', code: live } : { k: /[#?&]sfida=./i.test(t) ? 'broken' : 'none' };
}
const mine = () => (globalThis.top === globalThis.self ? pageUrl() : ''); // a page inside another one has an address that is not good for a friend
/** The address that opens the game with this challenge, or '' where there is none that another device could open: an app when the game has no public address, a computer of one's own. */
export function link(text, here = mine()) { try { const u = new URL(here); if (!/^https?:$/.test(u.protocol) || /^(localhost|127\.|\[::1\])|\.localhost$/.test(u.hostname)) return ''; u.search = ''; u.hash = `sfida=${text}`; return u.href; } catch { return ''; } }
/** The same address without the challenge: for history.replaceState, once it has been dealt with, so that a reload does not bring it back. */
export function without(here) { try { const u = new URL(here); if (/[#&]sfida=/.test(u.hash)) u.hash = ''; return u.href.replace(/#$/, ''); } catch { return here; } }
/**
 * What is sent to a friend. { text: the code; url: the link, or ''; share: for navigator.share; copy: for the clipboard }. answer: as in pack(). The words say what it is: his boxer, led by
 * the computer. Whoever has the game on his Home Screen copies the link and pastes it there: find() takes the code out of it.
 */
export function letter(career, { answer = null, here } = {}) {
  const text = pack(career, answer), url = link(text, here), W = T.menu.post, r = answer?.r, name = cleanName(career.s.name) || T.names[career.s.id];
  const words = `${r ? W.back(name, { won: r.winner === 'p', draw: !r.winner, how: r.how, round: r.round }) : W.invite(name)}\n${url ? W.byLink : `${W.byCode}\n${text}`}`;
  return { text, url, share: { title: T.title, text: words, ...(url ? { url } : {}) }, copy: url ? `${words}\n${url}` : words };
}

// ---- the fight ---------------------------------------------------------------------------------------
/** His boxer dressed as he sent him; other gloves or trunks if they were the same as the ones in this corner: who is who must be seen at once. */
export const looks = (c, mine = null) => { const l = lookOf(c.id, Object.values(c.gear)); return mine ? apart(l, mine) : l; };
const script = (id) => { const q = COMBOS.find((x) => x.id === id); return q ? q.seq.map((x) => { const [type, side] = x.split(' '); return { straight: '', hook: 'H', upper: 'U', body: 'B' }[type] + side; }).join(' ') : ''; };
/** That boxer as an opponent, led by the computer. level: left out, as strong as his ten stats say. */
export const rival = (c, { level = null, mine = null } = {}) => asFoe({ name: c.name, id: c.id, look: looks(c, mine), stats: c.stats, south: c.south, level, record: `${c.rec[0]}-${c.rec[1]}${c.rec[2] ? `-${c.rec[2]}` : ''}`, favourite: script(c.favourite) });
/** How the two boxers stand to each other before anything is chosen: the level of each, which side the numbers are on ('up': he is stronger, 'even', 'down') and their overall, [mine, his]. */
export function measure(career, c) { const t = career.boxer('me').stats, his = levelOfStats(c.stats), my = levelOfStats(t), gap = his - my; return { his, my, side: gap > 0.8 ? 'up' : gap < -0.8 ? 'down' : 'even', overall: [overall(t), overall(c.stats)] }; }
/**
 * The free fight against him, as main.js wants it. even: false, he comes as he is; true, he comes with his shape and his ways but at the level of the boxer in this corner.
 * The same challenge is fought in the same place, as long as the career has not opened new ones. How it goes is told to a friend: he comes with what he has won, not with what he has bought.
 */
export function duel(career, c, { even = false, rounds = 3 } = {}) {
  const me = career.player({ bought: false }), P = places(career.s), at = P[Math.floor(rng(c.mark + 7)() * P.length)], foe = rival(c, { level: even ? measure(career, c).my : null, mine: me.look });
  return free(foe, at, rounds, { guest: true, even, me, tag: foe.nick.toLowerCase() === me.name.split(' ')[0].toLowerCase() ? T.net.you : '' });
}

// ---- what to do with it ---------------------------------------------------------------------------------------
/**
 * What a page shows for something that has come in, from the address or pasted: plain data, the words are in text.js.
 *  k: 'none' 'broken' 'newer' 'live' as find() says (live: { code }, for the page of the live match);
 *     'own'    it is the boxer of this very career: the link was meant for somebody else. He can be fought all the same: one's own double;
 *     'start'  there is no career yet: first a boxer of one's own, and the challenge waits;
 *     'ready'  it can be fought. m: measure(). answer: what the friend says of the fight against this boxer, if that is what he has sent back.
 */
export function judge(career, text) {
  const f = find(text); if (f.k !== 'boxer') return f; const { c } = f, s = career.s; if (!career.started) return { ...f, k: 'start' };
  const t = career.boxer('me').stats, own = c.mark === markOf(s) && (s.born > 0 || TEN.every((k) => c.stats[k] === Math.round(t[k])));
  return { ...f, k: own ? 'own' : 'ready', m: measure(career, c), answer: !own && c.answer && c.answer.to === markOf(s) ? c.answer : null };
}
/** What goes back after the fight, to be sent like the rest: how it ended, and the boxer of whoever answers. r: the end of the match, seen from here. */
export const reply = (career, c, r, here) => letter(career, { answer: { to: c.mark, r }, here });
/** What he wears, by name: for the page. */
export const wears = (c) => SLOTS.map((k) => item(c.gear[k]).name);

/**
 * Where a challenge waits for its moment. It looks at the address when the game starts and every time the address changes (a link pasted in a tab that is already open does not
 * load the page again), and at whatever is pasted. Nothing is saved: until it has been dealt with it stays in the address, so a reload does not lose it.
 *   on: called when something new has come in while the game was running. page: window, or something like it.
 */
export class Mailbox {
  constructor(on = () => {}, page = globalThis) { this.page = page; this.text = ''; this.k = 'none'; this.look(); page.addEventListener?.('hashchange', () => { if (this.look()) on(this); }); }
  /** Is there something in the address? A live invitation (`?sfida=ABCDEF`) is not for this box. */
  look() { const h = this.page.location?.hash || ''; return h.length > 1 && this.take(h); }
  /** Anything pasted, or found in the address. True if it is a challenge, whole or not. */
  take(text) { const f = find(text); if (f.k === 'none' || f.k === 'live') return false; this.k = f.k; this.text = f.text || ''; return true; }
  /** Whether something is waiting; and who, for the line of the menu. */
  get waiting() { return this.k !== 'none'; }
  get who() { return this.k === 'boxer' ? unpack(this.text) : null; }
  /** What the page shows now: judge(), or in what way what has come in is not good. */
  open(career) { return this.k === 'boxer' ? judge(career, this.text) : { k: this.k }; }
  /** Fought, or put aside for good. */
  done() { this.k = 'none'; this.text = ''; const { location: l, history: h } = this.page; if (h && /[#&]sfida=/.test(l?.hash || '')) try { h.replaceState(null, '', without(l.href)); } catch { /* left as it is */ } }
}
