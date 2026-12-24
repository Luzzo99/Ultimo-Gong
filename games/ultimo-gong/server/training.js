// The rule of the training sessions, as the server keeps it: how many are left and when the next one comes back, what gems buy, the ticket of
// an exercise and what it has brought. Pure: `now` comes from the server's clock, chance from whoever calls, and nothing is read or written here. An
// account is a plain object that can be kept as JSON; every function changes it in place and returns what is to be answered, { error } when it is a no. What moves Coins and gems is in ledger.js, the shop in shop.js.
//
// What a phone says is only what it wants to do. How many sessions there are, what they cost, how long an exercise has taken, how many points
// it was worth and how much the boxer has grown is worked out here, with the rules of the game itself (web/src).
import { Career } from '../web/src/career.js';
import { exercise } from '../web/src/exercise.js';
import { KINDS, LEVELS } from '../web/src/games.js';
import { levelOfStats } from '../web/src/mates.js';
import { OWN } from '../web/src/net.js';
import { can, lasts, replay, ring, RULES } from '../web/src/replay.js';
import { SCALE } from '../web/src/scales.js';
import { unpack } from '../web/src/tape.js';
import { DAY, entry, fighters, keyed, no, pupilOf, reward, turn, upgrade, used } from './ledger.js';

export { grant } from './ledger.js';
const RESULTS = 5; // results that stay in the account

// ---- the account --------------------------------------------------------------------------------
/** hash: of its secret; the secret itself is never kept. */
export function open(id, hash, now, C) {
  const a = upgrade({ v: 2, id, hash, born: now, clock: now, left: C.sessions.size, got: 0, at: now, fast: 0, gems: 0, coins: 0, n: 0, ledger: [], day: { d: Math.floor(now / DAY), n: {} }, ticket: null, back: {}, done: [], boxer: { id: OWN[0], south: false }, career: null });
  if (C.welcome.gems > 0) entry(a, 'welcome', 'gems', C.welcome.gems, 'welcome'); if (C.welcome.coins > 0) entry(a, 'welcome', 'coins', C.welcome.coins, 'welcome-coins'); return a;
}

// ---- time ---------------------------------------------------------------------------------------
// Sessions are counted in whole numbers: a millisecond brings `size` grains, a session is made of minutes × 60000 of them. Nothing is ever rounded away.
const ONE = (C) => C.sessions.minutes * 60000;
/** The account at this moment. A clock that has gone back finds it as it was: time starts again from where it had got to. C null: only the clock. */
export function tick(a, now, C) {
  a.clock = Math.max(a.clock, Math.floor(now)); if (!C) return a; now = a.clock; const { size } = C.sessions, one = ONE(C), ms = now - a.at;
  if (ms > 0) {
    if (a.left < size) { const quick = Math.max(0, Math.min(now, a.fast) - a.at), all = a.got + (ms + quick * (C.shop.fast.speed - 1)) * size, n = Math.floor(all / one); a.left += n; a.got = all - n * one; }
    a.at = now;
  }
  if (a.left >= size) { a.left = size; a.got = 0; } // full: the clock stops, and starts again from nothing with the first one that is spent
  const d = Math.floor(now / DAY); if (d > a.day.d) a.day = { d, n: {} }; turn(a, d);
  if (a.ticket && now > a.ticket.until) a.ticket = null; // nobody has finished it in time
  return a;
}
/** Milliseconds until n more sessions are back, if nothing else happens. */
function wait(a, n, C, fast = a.fast) {
  const { size } = C.sessions, k = C.shop.fast.speed, need = n * ONE(C) - a.got, quick = Math.max(0, fast - a.clock); if (n <= 0) return 0;
  return Math.ceil(need <= quick * size * k ? need / (size * k) : quick + (need - quick * size * k) / size);
}
const missing = (a, C) => C.sessions.size - a.left;

// ---- what gems buy --------------------------------------------------------------------------------
/** What it would cost now, and what it would change: shown before anybody says yes. why: the reason, when it cannot be had. */
export function quote(a, now, what, C) {
  tick(a, now, C); const S = typeof what === 'string' && Object.hasOwn(C.shop, what) ? C.shop[what] : null; if (!S) return no('what');
  const q = { what, gems: S.gems, have: a.gems, after: a.gems - S.gems, today: Math.max(0, S.day - (a.day.n[what] || 0)), why: '' }, m = missing(a, C);
  if (what === 'session') Object.assign(q, { left: Math.min(C.sessions.size, a.left + 1) });
  if (what === 'fast') { const to = Math.max(a.clock, a.fast) + S.minutes * 60000; Object.assign(q, { speed: S.speed, minutes: S.minutes, full: [wait(a, m, C), wait(a, m, C, to)], next: [m && wait(a, 1, C), m && wait(a, 1, C, to)] }); if (to > a.clock + S.ahead * 60000) q.why = 'ahead'; }
  if (!m) q.why = 'full'; else if (!q.today) q.why = 'limit'; else if (!q.why && q.after < 0) q.why = 'gems'; return q;
}
/** key: made by the phone for this purchase: the same one sent twice, because an answer got lost, is paid once, whatever has become of the thing in the meantime. price: what was on the screen. */
export function buy(a, now, { what, key, price }, C) {
  if (!keyed(key)) return no('key'); const was = used(a, key); if (was) return was.what === what && was.with === 'gems' ? { bought: was.bought, again: true } : no('key');
  const q = quote(a, now, what, C); if (q.error) return q; if (q.why) return no(q.why, { quote: q }); if (price !== q.gems) return no('price', { quote: q });
  const e = entry(a, what, 'gems', -q.gems, key); a.keys.push(e); a.day.n[what] = (a.day.n[what] || 0) + 1;
  if (what === 'session') a.left++; if (what === 'fast') a.fast = Math.max(a.clock, a.fast) + C.shop.fast.minutes * 60000;
  tick(a, now, C); return { bought: e };
}

// ---- the boxer ------------------------------------------------------------------------------------
// He grows with the functions of the career, over a small career of his own that has nothing but the gym in it: no fights, no euros, no gear, no kit and no technique that was bought.
/** who: 'me', or a boxer of the roster that the account has: he is hired in this career, and he is the one who goes to the gym. */
export const career = (a, who = 'me') => new Career({ read: () => ({ ...a.career, id: a.boxer.id, south: a.boxer.south, pupil: who }), write() {} }, { hired: [...fighters(a), who] });
/** What the server keeps of it: whoever has trained keeps what he has learned, even if a refund takes him away. */
const kept = (s) => ({ stats: s.stats, gym: s.gym, best: s.best, boxers: s.boxers });
/** What a session that the server has counted does to the boxer who did it: the work of train(), with one session to spend. Its answer is what the page shows: who he was, who he is, what he has learned. */
export function applyTraining(a, r, who = 'me') {
  const c = career(a, who); c.s.sessions = 1; const out = c.train({ ...r, day: 0 }); a.career = kept(c.s); return { ...out, purse: 0, prizes: [], local: false, xp: out.growth?.xp || 0 }; // euros and gear belong to the career that is played alone
}

// ---- the ticket of an exercise ----------------------------------------------------------------------
/** What the phone needs to play it: the same things that replay() is given. who: the one who trains, 'me' or a boxer of the roster; he and his guard are the ones of the moment it began, whatever is chosen afterwards. */
const shown = (t) => ({ id: t.id, who: t.who, kind: t.kind, level: t.level, seed: t.seed, south: t.south, player: t.player, size: t.size, lv: t.lv });
/** The player's own boxer: one of the four faces, right or left handed. It is his choice and costs nothing, but it has to be one of them. */
export function dress(a, { boxer, south } = {}) { if (OWN.includes(boxer)) a.boxer.id = boxer; if (typeof south === 'boolean') a.boxer.south = south; }

/**
 * A session begins: one less, and an exercise to play. id, seed: from the server's own chance. Asked again for the same exercise while its ticket
 * is good, it gives the same ticket: the answer had got lost, or the page has been opened again. For another one the ticket that was open is torn up, and its session is gone.
 */
export function start(a, now, { kind, level = 0, rules }, { id, seed }, C) {
  tick(a, now, C); if (rules !== RULES) return no('version'); if (!KINDS.includes(kind) || !can(kind)) return no('kind');
  const who = pupilOf(a), c = career(a, who); if (!Number.isInteger(level) || level < 0 || level >= LEVELS || level > c.top(kind)) return no('level');
  const t = a.ticket, p = c.trainee; if (t && t.kind === kind && t.level === level && t.who === who && t.player.id === p.id && t.south === p.south && a.clock + t.lasts * 1000 < t.until) return { ticket: shown(t), again: true };
  if (a.left <= 0) return no('none', { next: wait(a, 1, C) });
  const k = `${kind}:${level}`, back = a.back[k], o = { who, level, seed: back ?? seed >>> 0, south: p.south, player: { id: p.id, spec: p.spec }, size: { p: SCALE[p.id], f: SCALE.ada }, lv: levelOfStats(c.boxer(who).stats) }, len = lasts(exercise(kind, o));
  a.left--; delete a.back[k]; a.ticket = { id, kind, ...o, lasts: len, at: a.clock, until: a.clock + Math.ceil(len + C.ticket.spare) * 1000, again: back !== undefined, tries: 0 };
  return { ticket: shown(a.ticket) };
}
/** Given back. At once, nothing has been played: the session is back too, but the next time the exercise is the same one, so that nobody goes looking for an easy one. */
export function drop(a, now, { ticket }, C) {
  tick(a, now, C); const t = a.ticket; if (!t || t.id !== ticket) return { kept: false }; a.ticket = null; const soon = a.clock - t.at <= C.ticket.grace && !t.again;
  if (soon) { a.left = Math.min(C.sessions.size, a.left + 1); a.back[`${t.kind}:${t.level}`] = t.seed; tick(a, now, C); } return { kept: soon };
}
/**
 * The end of an exercise: the tape, and nothing else is taken from the phone. seen: the points and stars it has on its screen, only to be able to tell it
 * that they are others. The order of the checks: a result already given is given again; the ticket has to be the one that is open; the tape has to be
 * one that hands can make; the exercise played again has to last less than the time that has gone by here.
 */
export function finish(a, now, { ticket, tape, seen }, C) {
  const old = a.ticket; tick(a, now, C); const was = a.done.find((x) => x.ticket === ticket); if (was) return { result: was, again: true };
  const t = a.ticket; if (!t || t.id !== ticket) return no(old && !t && old.id === ticket ? 'expired' : 'ticket');
  const torn = (error) => { a.ticket = null; return no(error); }, gone = a.clock - t.at + C.ticket.slack, late = () => (++t.tries >= C.ticket.tries ? torn('ticket') : no('soon'));
  const u = unpack(tape, ring(t.kind)); if (u.why) return torn('tape'); if ((u.tape.length ? u.tape.at(-1)[0] : 0) * 1000 > gone * 120) return late(); // before playing anything
  const r = replay(t.kind, shown(t), u.tape); if (!r) return torn('tape'); if (r.ticks * 1000 > gone * 120) return late();
  const same = !seen || (seen.points === r.points && seen.stars === r.stars), out = { ticket, at: a.clock, kind: r.kind, level: r.level, points: r.points, score: r.score, stars: r.stars, why: r.why, values: r.values, same, gain: applyTraining(a, r, t.who) };
  Object.assign(out, reward(a, r, out.gain.fresh, ticket, C)); // Coins, and the goals of the day and of the week that it has reached
  a.ticket = null; a.done.push(out); if (a.done.length > RESULTS) a.done.shift(); return { result: out };
}

// ---- what a phone may see of it -----------------------------------------------------------------------
/** All that the page shows, as it is now. Times are in milliseconds from this answer: the phone counts them down with a clock that nobody can set. */
export function look(a, now, C) {
  tick(a, now, C); const m = missing(a, C), c = career(a), b = c.boxer(), t = a.ticket;
  return {
    rules: RULES, sessions: { left: a.left, size: C.sessions.size, every: Math.round(ONE(C) / C.sessions.size), next: m ? wait(a, 1, C) : 0, full: wait(a, m, C), got: a.got / ONE(C), fast: Math.max(0, a.fast - a.clock), speed: C.shop.fast.speed },
    gems: a.gems, shop: Object.fromEntries(Object.keys(C.shop).map((k) => [k, quote(a, now, k, C)])), ledger: a.ledger.filter((e) => 'gems' in e).slice(-8).map(({ at, what, gems, left }) => ({ ago: a.clock - at, what, gems, left })),
    kinds: KINDS.filter(can), career: { id: a.boxer.id, south: a.boxer.south, ...kept(c.s) }, boxer: { overall: b.overall, level: b.level }, open: t ? { kind: t.kind, level: t.level, who: t.who } : null,
  };
}
