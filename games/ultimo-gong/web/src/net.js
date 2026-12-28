// What two phones and the server say to each other, and nothing that needs a browser or a server: the state of a fight as
// numbers, the same fight seen from the other corner, and the two boxers as a friendly match makes them equal.
import { ALL } from './roster.js';
import { corner, engine, recipe, START, STATS } from './stats.js';
import { SCALE } from './scales.js';
import { DUEL, FINISH } from './specials.js';
import { AIR, LOAD } from './moves.js';

/** Raised when the messages change: a phone with an old page is told to reload it. */
export const PROTOCOL = 4;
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
    case 'punch': return TYPES.includes(c.type) ? { k: 'punch', type: c.type, side: SIDES.includes(c.side) ? c.side : '', swap: false, g: num(c.g, 0, 1e9) | 0 } : null; // swap: no hand of today changes a punch after it has begun, and whoever says so could begin one after another for nothing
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
      const k = MOVING[j]; if (i && v[j] === null && k in CALM) { const c = CALM[k]; b[k] = typeof c === 'function' ? c(b) : c; continue; } // the other one: this was not told
      const x = v[j] === null ? (k === 'act' || k === 'last' || k === 'pushed' || k === 'lunge' ? null : undefined) : copy(v[j]);
      if (k === 'act') b.act = carry(b.act, x);
      else if (k === 'io') { const flow = x.flow.s; flow.t = x.flow.t; flow.g = x.flow.g; b.io = { ...x, flow }; }
      else b[k] = x;
    }
  });
  MATCH.forEach((k, i) => { m[k] = copy(snap.m[i]); });
}

// ---- what a phone is told of the other boxer --------------------------------------------------------
// Only what its screen shows: whoever reads the line, or changes the game on his phone, finds nothing there that the other players do not see. The orders that wait, the grit, the
// openings, the balance, how long something will last stay on the server; the phone does without them, and what it plays ahead of the server is still the same fight.
/** What is not told, and what the phone believes instead: nothing that moves him by itself. */
const CALM = { last: null, stCap: (b) => b.stMax, guard: (b) => b.guardMax, guardT: 9, daze: 0, counter: 0, counterK: 1, loaded: '', suits: () => [], run: 0, runEnd: '', grit: 0, rest: 0, invul: 0, streak: 0, streakT: 0, downsRound: 0, getup: 0, chain: () => [], chainT: 0, armor: 0,
  dodges: 0, dodgeT: 0, bal: 1, coil: '', coilK: 0, coilT: 0, held: (b) => (b.load > 0 ? LOAD.from + b.load * (LOAD.full - LOAD.from) : 0), loadT: LOAD.keep, fresh: 0, after: '', card: () => ({ dmg: 0, landed: 0, downs: 0 }),
  stat: () => ({ thrown: 0, landed: 0, dmg: 0, power: 0, dodged: 0, parried: 0, best: 0, countered: 0, blocked: 0, combos: 0, moves: {} }), io: () => ({ queue: [], flow: [], sentG: 0, idle: -1e6, walkIn: 0, strolls: 0, wish: '' }) }; // idle: his legs never move by themselves here, see feet()
/** Of what he is doing: what the body does, and how the glove travels. Not what it costs, what it weighs, nor which order it was. */
const DEED = ['k', 'type', 'side', 'rear', 't', 'hit', 'end', 'done', 'missed', 'aim', 'lead', 'dx', 'dz', 'best', 'ground', 'pace', 'speed', 'commit', 'move', 'pose', 'more', 'i', 'beats', 'sure', 'from', 'dir', 'quick', 'dodge', 'id'];
const TALLY = ['landed', 'dodged', 'parried', 'best']; // the page of the result
/** Where his feet are going, whether he says it himself or it is their instinct (stepLegs in sim.js): nobody who looks at him can tell the two apart. */
export function feet(m, b) { const g = b.go, io = b.io, was = [g.r, g.f, io.walkIn]; if (m.assist && io.idle > 0.5) m.legsAlone(b); const out = copy({ r: g.r, f: g.f }); [g.r, g.f, io.walkIn] = was; return out; }
const some = (o, keys) => { const out = {}; for (const k of keys) if (o[k] !== undefined) out[k] = o[k]; return out; };
/** A finishing move is at hand for him: only then does his glass show how long the other one will still be dazed (sim.js, left). */
export const ajar = (b) => !!b.finish && b.grit >= FINISH.cost && b.foe.hp <= b.foe.max * FINISH.hp;
/** The picture for one phone: its own boxer first, with all that he knows of himself, and of the other what is seen. going: feet() of the other; near: ajar() of its own. */
export function view(snap, going, near = false) {
  const v = snap.b[1].slice(), m = snap.m.slice(), a = v[at('act')], c = m[MATCH.indexOf('count')], over = m[MATCH.indexOf('phase')] === 'over', stat = v[at('stat')];
  for (const k in CALM) v[at(k)] = null;
  if (a) v[at('act')] = { ...some(a, DEED), opt: {} }; v[at('go')] = going;
  v[at('open')] = v[at('open')] > 0 ? 9 : 0; if (!near) v[at('stun')] = v[at('stun')] > 0 ? 9 : 0; v[at('spent')] = v[at('spent')] > AIR.again - AIR.spent ? AIR.again : 0; // how he stands, not for how long
  if (over) v[at('stat')] = some(stat, TALLY);
  if (c?.who === 'f') m[MATCH.indexOf('count')] = { ...some(c, ['who', 't', 'n', 'up', 'back', 'tko', 'spot']), fill: 0 }; // how near he is to standing up, only he feels it
  return { b: [snap.b[0], v], m };
}
const HIS = new Set(['loaded', 'grit', 'nospecial', 'gasp', 'ready', 'feint']), DONE = new Set(['punch', 'dodge', 'special', 'finisher', 'tapped']);
const WEIGHT = [[2.5, 2], [6, 4], [Infinity, 9]]; // a punch on the gloves is light, middling or heavy: as much as is heard
/** What has happened, as that phone hears it (told already from its own corner); null: only the other one can know. */
export function hearsay(e) {
  if (e.who === 'f' && HIS.has(e.ev)) return null; const { dmg, leak, ...out } = e;
  if (e.who === 'f') { if (DONE.has(e.ev)) { delete out.n; delete out.load; delete out.commit; } if (e.ev === 'whiff' || e.ev === 'slip') delete out.why; } if (e.ev === 'hit' && e.quality !== undefined) delete out.quality; if (e.ev === 'block') out.power = WEIGHT.find(([most]) => e.power < most)[1]; return out;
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
