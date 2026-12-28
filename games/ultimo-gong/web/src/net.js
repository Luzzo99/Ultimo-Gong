// What two phones and the server say to each other, and nothing that needs a browser or a server: the state of a fight as
// numbers, the same fight seen from the other corner, and the two boxers as a friendly match makes them equal.
import { ALL } from './roster.js';
import { corner, engine, recipe, START, STATS } from './stats.js';
import { SCALE } from './scales.js';
import { DUEL } from './specials.js';

/** Raised when the messages change: a phone with an old page is told to reload it. */
export const PROTOCOL = 3;
export const TICK = 1 / 120;
export const SNAP_EVERY = 6; // ticks between two pictures of the fight: 20 a second
export const CODE = /^[A-HJ-NP-Z]{6}$/; // letters that are not mistaken for one another; six, so that nobody finds a room by trying
export const newCode = (random = Math.random) => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(random() * 24)]).join('');
/** The player's own four faces: in a friendly match they are all the same boxer. */
export const OWN = ['p_nino', 'p_malik', 'p_kenji', 'p_rocco'];

const byId = new Map(ALL.map((f) => [f.id, f]));
export const known = (id) => OWN.includes(id) || byId.has(id);

/** Every boxer has the same overall in a friendly match; each keeps what he is better and worse at, and his own combination. */
export const LEVEL = 60;
export function level(id) {
  const f = byId.get(id);
  if (!f) return Object.fromEntries(STATS.map((k) => [k, LEVEL]));
  const base = corner(f).base;
  let v = STATS.map((k) => base[k]);
  for (let i = 0; i < 4; i++) { const d = LEVEL - v.reduce((a, x) => a + x, 0) / v.length; v = v.map((x) => Math.max(START, Math.min(85, x + d))); }
  return Object.fromEntries(STATS.map((k, i) => [k, Math.round(v[i])]));
}
export function fighter(id) {
  const f = byId.get(id);
  return { id, spec: { ...engine(level(id), {}, f ? [recipe(f)] : []), moves: [...DUEL], finish: 'gong' }, // the same techniques for both, and none that can be bought
    south: !!f?.south, size: SCALE[id] || 1 };
}

// ---- what a phone asks ------------------------------------------------------------------------
const SIDES = ['L', 'R'], TYPES = ['straight', 'hook', 'upper', 'body'];
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);
const way = (d) => (d < 0 ? -1 : 1);
/** An order as it arrives, checked and made again from scratch: whatever else it carried is gone. null: not an order. */
export function order(c) {
  switch (c && c.k) {
    case 'punch': return TYPES.includes(c.type) ? { k: 'punch', type: c.type, side: SIDES.includes(c.side) ? c.side : '', swap: !!c.swap, g: num(c.g, 0, 1e9) | 0 } : null;
    case 'side': case 'pivot': return { k: c.k, dir: way(c.dir) };
    case 'back': return { k: 'back', dir: 0 };
    case 'special': return { k: 'special' };
    case 'guard': return { k: 'guard', on: !!c.on, low: !!c.low };
    case 'move': return { k: 'move', r: num(c.r, -1, 1), f: num(c.f, -1, 1) };
    case 'tap': return SIDES.includes(c.side) ? { k: 'tap', side: c.side } : null;
    default: return null;
  }
}
/** Gives a boxer of the match an order that order() has passed. n: its number, so that who sent it knows it again. */
export function give(m, b, c, n) {
  switch (c.k) {
    case 'punch': case 'side': case 'pivot': case 'back': return m.ask({ ...c, n }, b);
    case 'special': return m.able(b) ? m.ask({ k: 'special', n }, b) : undefined;
    case 'guard': return m.guard(c.on, c.low, b);
    case 'move': return m.move(c.r, c.f, b);
    case 'tap': return m.tap(c.side, b);
  }
}

// ---- the state of a fight ----------------------------------------------------------------------
/** What changes in a boxer while the fight goes on. The rest comes from who he is, and both ends build it for themselves. */
export const MOVING = ['hp', 'cap', 'st', 'stCap', 'guard', 'act', 'last', 'guardOn', 'guardLow', 'guardT', 'stun', 'daze', 'counter', 'counterK', 'loaded', 'suits', 'run', 'runEnd', 'open', 'grit', 'rest', 'invul', 'streak', 'streakT',
  'downs', 'downsRound', 'getup', 'chain', 'chainT', 'armor', 'low', 'head', 'dodges', 'dodgeT', 'bal', 'coil', 'coilK', 'coilT', 'load', 'held', 'loadT', 'spent', 'stat', 'card', 'io',
  'x', 'z', 'yaw', 'vx', 'vz', 'px', 'pz', 'see', 'go', 'way', 'lunge', 'stride', 'stepped', 'pushT', 'pushRest', 'pushed', 'rope', 'tired', 'spin', 'fresh', 'after'];
/** What is who he is. */
export const FIXED = ['max', 'stMax', 'power', 'speed', 'chin', 'regen', 'gritRate', 'guardMax', 'lead', 'south', 'human', 'aim', 'costK', 'comboK', 'leakK', 'slipK', 'windowK', 'dodgeK', 'steady', 'recipes', 'moves', 'finish', 'size', 'mass', 'legs', 'turn', 'lag', 'who', 'foe', 'adren'];
const MATCH = ['ticks', 'clock', 'phase', 'round', 'time', 'count', 'cards', 'result', 'totals'];

/** A copy with numbers short enough to travel. */
const copy = (v) => {
  if (typeof v === 'number') return Math.round(v * 1e4) / 1e4;
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(copy);
  const o = {}; for (const k in v) if (v[k] !== undefined) o[k] = copy(v[k]); return o;
};
const flowOf = (io) => ({ ...io, flow: { s: [...io.flow], t: io.flow.t || 0, g: io.flow.g || 0 } });
const boxer = (b) => MOVING.map((k) => (k === 'io' ? copy(flowOf(b.io)) : b[k] === undefined ? null : copy(b[k])));

/** The fight as the server sends it: two boxers, p first, and the match around them. */
export const snapshot = (m) => ({ b: [boxer(m.p), boxer(m.f)], m: MATCH.map((k) => (m[k] === undefined ? null : copy(m[k]))) });

// Most of it stays the same from one picture to the next: after the first one, only what has changed is sent. The line
// keeps the order, so whoever receives it has the picture that the change is made on.
const changes = (was, now) => { const d = []; for (let j = 0; j < now.length; j++) if (!was || JSON.stringify(was[j]) !== JSON.stringify(now[j])) d.push(j, now[j]); return d; };
const changed = (was, d) => { const out = was ? was.slice() : []; for (let i = 0; i < d.length; i += 2) out[d[i]] = d[i + 1]; return out; };
export const delta = (was, now) => ({ b: [changes(was?.b[0], now.b[0]), changes(was?.b[1], now.b[1])], m: changes(was?.m, now.m) });
export const apply = (was, d) => ({ b: [changed(was?.b[0], d.b[0]), changed(was?.b[1], d.b[1])], m: changed(was?.m, d.m) });

/** An action that goes on keeps its object: whoever draws it sees one punch, not a new one at every picture. */
export function carry(was, now) {
  if (!was || !now || was.k !== now.k || was.i !== now.i || !(now.n !== undefined ? was.n === now.n : was.id !== undefined && was.id === now.id)) return now;
  for (const k of Object.keys(was)) if (!(k in now)) delete was[k];
  return Object.assign(was, now);
}
export function restore(m, snap) {
  [m.p, m.f].forEach((b, i) => {
    const v = snap.b[i];
    for (let j = 0; j < MOVING.length; j++) {
      const k = MOVING[j], x = v[j] === null ? (k === 'act' || k === 'last' || k === 'pushed' || k === 'lunge' ? null : undefined) : copy(v[j]);
      if (k === 'act') b.act = carry(b.act, x);
      else if (k === 'io') { const flow = x.flow.s; flow.t = x.flow.t; flow.g = x.flow.g; b.io = { ...x, flow }; }
      else b[k] = x;
    }
  });
  MATCH.forEach((k, i) => { m[k] = copy(snap.m[i]); });
}

// ---- the same fight from the other corner -------------------------------------------------------
// The guest is `p` on his own phone. His picture is the server's turned half way round the middle of the ring, with the two
// boxers swapped: rights stay rights, and what each one does is told in his own terms already (left, right, forwards).
const swapWho = (w) => (w === 'p' ? 'f' : w === 'f' ? 'p' : w);
const at = (j) => MOVING.indexOf(j);
function turned(v) {
  const out = v.slice(), neg = (k) => { if (out[at(k)] !== null) out[at(k)] = -out[at(k)]; }, round = (k) => { out[at(k)] = Math.round((out[at(k)] > 0 ? out[at(k)] - Math.PI : out[at(k)] + Math.PI) * 1e4) / 1e4; };
  for (const k of ['x', 'z', 'vx', 'vz', 'px', 'pz']) neg(k);
  round('yaw'); round('see');
  const a = out[at('act')];
  if (a && (a.dx !== undefined || a.aim)) out[at('act')] = { ...a, ...(a.dx !== undefined ? { dx: -a.dx, dz: -a.dz } : {}), ...(a.aim ? { aim: { x: -a.aim.x, y: a.aim.y, z: -a.aim.z } } : {}), ...(a.lead ? { lead: { x: -a.lead.x, y: a.lead.y, z: -a.lead.z } } : {}) };
  return out;
}
const swapCards = (rows) => rows && rows.map((r) => (Array.isArray(r[0]) ? r.map(([a, b]) => [b, a]) : [r[1], r[0]]));
const swapResult = (r) => r && { ...r, winner: swapWho(r.winner), totals: swapCards(r.totals) };
export function mirror(snap) {
  const m = snap.m.slice(), i = (k) => MATCH.indexOf(k), c = m[i('count')];
  if (c) m[i('count')] = { ...c, who: swapWho(c.who), ...(c.spot ? { spot: { x: -c.spot.x, z: -c.spot.z } } : {}) };
  m[i('cards')] = swapCards(m[i('cards')]);
  m[i('totals')] = swapCards(m[i('totals')]);
  m[i('result')] = swapResult(m[i('result')]);
  return { b: [turned(snap.b[1]), turned(snap.b[0])], m };
}
export function mirrorEvent(e) {
  const out = { ...e };
  if (out.who !== undefined) out.who = swapWho(out.who);
  if (out.by !== undefined) out.by = swapWho(out.by);
  if (e.ev === 'ropes') { out.x = -e.x; out.z = -e.z; out.way = -e.way; }
  if (e.ev === 'over') Object.assign(out, swapResult(e));
  return out;
}
