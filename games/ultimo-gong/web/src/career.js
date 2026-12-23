// The career: what is saved, what a win brings, what training and gear change.
import { FOES, CIRCUITS } from './roster.js';
import { LOOKS, PLAYER_GEAR } from './looks.js';
import { T } from './text.js';
import { FREE, RANGE } from './camera.js';
import { count, KINDS, LEVELS, PAY, STEP, TRAINS } from './games.js';

const KEY = 'ultimo-gong';
export const VERSION = 1;

export const GEAR = [
  { id: 'g_base', slot: 'gloves', name: 'Rossi di palestra', price: 0, perks: {}, look: PLAYER_GEAR.gloves },
  { id: 'g_molo', slot: 'gloves', name: 'Banchina', price: 350, perks: { guard: 8 }, look: { main: '#1d3f66', palm: '#142c48', strap: '#e8a04a', trim: '#e8a04a', stitch: '#e8a04a' } },
  { id: 'g_banco', slot: 'gloves', name: 'Banco del pesce', price: 850, perks: { speed: 0.02 }, look: { main: '#1f8a7a', palm: '#12564c', thumb: '#f2efe6', strap: '#f2efe6', trim: '#e4602b' } },
  { id: 'g_notte', slot: 'gloves', name: 'Notte fonda', price: 1600, perks: { power: 0.05 }, look: { main: '#141418', palm: '#2a2a31', strap: '#c2243a', trim: '#c2243a', stitch: '#c2243a', rough: 0.3 } },
  { id: 'g_oro', slot: 'gloves', name: 'Dodici rintocchi', price: 3400, perks: { power: 0.04, grit: 0.15 }, look: { main: '#c9922b', palm: '#7a1522', strap: '#141418', trim: '#141418', metal: 0.4, rough: 0.32 } },

  { id: 't_base', slot: 'shorts', name: 'Ultimo Gong', price: 0, perks: {}, look: PLAYER_GEAR.shorts },
  { id: 't_mare', slot: 'shorts', name: 'Mare lungo', price: 300, perks: { stamina: 6 }, look: { art: 'zigzag', main: '#16405c', side: '#58b6b0', trim: '#f2efe6', band: '#0f2c40', text: '#58b6b0', name: 'ULTIMO GONG' } },
  { id: 't_fuoco', slot: 'shorts', name: 'Fuochista', price: 750, perks: { grit: 0.1 }, look: { art: 'bolt', main: '#1a1614', side: '#e4602b', trim: '#f0b43c', band: '#e4602b', text: '#1a1614', name: 'ULTIMO GONG' } },
  { id: 't_scacco', slot: 'shorts', name: 'Arlecchino', price: 1400, perks: { hp: 8 }, look: { art: 'harlequin', main: '#f1eee4', side: '#c2243a', trim: '#1f6b5e', band: '#1f6b5e', text: '#f1eee4', name: 'ULTIMO GONG' } },
  { id: 't_velluto', slot: 'shorts', name: 'Velluto rosso', price: 3000, perks: { hp: 14 }, look: { art: 'royal', main: '#7a1022', side: '#d9a441', trim: '#d9a441', band: '#141418', text: '#d9a441', name: 'ULTIMO GONG', rough: 0.4 } },

  { id: 'b_base', slot: 'boots', name: 'Da lavoro', price: 0, perks: {}, look: PLAYER_GEAR.boots },
  { id: 'b_bianchi', slot: 'boots', name: 'Passo leggero', price: 300, perks: { speed: 0.015 }, look: { main: '#f1eee4', trim: '#1d3f66', accent: '#e4602b', sole: '#d8c7a4' } },
  { id: 'b_radici', slot: 'boots', name: 'Radici', price: 950, perks: { chin: 0.05 }, look: { main: '#5a3220', trim: '#d8a24a', accent: '#d8a24a', sole: '#c9a36a' } },
  { id: 'b_scena', slot: 'boots', name: 'Proscenio', price: 2500, perks: { speed: 0.02, stamina: 10 }, look: { main: '#141418', trim: '#d9a441', accent: '#d9a441', lace: '#d9a441', sole: '#7a1022' } },
];
// Not for sale: they are earned with the stars of the gym.
export const PRIZES = [
  { id: 'g_ada', slot: 'gloves', name: 'Cuoio di Ada', price: 0, stars: 12, perks: { guard: 6, chin: 0.02 }, look: { main: '#8a5a32', palm: '#5c3a20', strap: '#efe3c6', trim: '#3b2415', stitch: '#efe3c6' } },
  { id: 't_gesso', slot: 'shorts', name: 'Gesso e sudore', price: 0, stars: 30, perks: { stamina: 8, hp: 4 }, look: { art: 'zigzag', main: '#efe8d6', side: '#3b7d72', trim: '#c2243a', band: '#3b7d72', text: '#efe8d6', name: 'ULTIMO GONG' } },
  { id: 'b_corda', slot: 'boots', name: 'Mille salti', price: 0, stars: 55, perks: { speed: 0.02, stamina: 6 }, look: { main: '#3b7d72', trim: '#efe8d6', accent: '#e8a04a', lace: '#efe8d6', sole: '#c9a36a' } },
  { id: 'g_maestro', slot: 'gloves', name: 'Maestro', price: 0, stars: 85, perks: { power: 0.05, speed: 0.015 }, look: { main: '#f1eee4', palm: '#b5141f', strap: '#b5141f', trim: '#d9a441', stitch: '#d9a441', rough: 0.3 } },
];
GEAR.push(...PRIZES);
export const item = (id) => GEAR.find((g) => g.id === id);
export const DRILLS = KINDS;

const defaults = () => ({ music: 0.7, sfx: 0.9, level: 1, aid: 2, shake: 2, flash: false, calm: false, blood: true, haptics: true, quality: 0, ...FREE });
const SPAN = { ...RANGE }, ADVICE = 3; // fights with somebody at the corner who reminds you of what the buttons do
const fresh = () => ({
  v: VERSION, name: '', id: '', south: false, stats: { power: 0, speed: 0, wind: 0, chin: 0 }, purse: 0, own: ['g_base', 't_base', 'b_base'], gear: { gloves: 'g_base', shorts: 't_base', boots: 'b_base' },
  beaten: [], rec: { w: 0, l: 0, d: 0, ko: 0 }, sessions: 0, combos: {}, best: {}, gym: {}, lesson: false, pad: false, advice: ADVICE, crowned: false, fights: 0, set: defaults(),
  // best: the finest work on each exercise, 0-100, since the first careers; gym: for each exercise, one [points, goals] for each level tried
  // pad: he knows the stick and the buttons; a career from before them is told about it
  born: 0, n: 0, after: 0, // when this career began, how many times it was saved, and which career it replaced
});

/** Accepts anything found in storage and returns a complete, sane save. */
export function repair(raw) {
  const s = fresh();
  if (!raw || typeof raw !== 'object') return s;
  const num = (x, d, lo = 0, hi = 1e9) => (typeof x === 'number' && isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d);
  s.name = typeof raw.name === 'string' ? raw.name.slice(0, 18) : '';
  s.id = LOOKS[raw.id] && raw.id.startsWith('p_') ? raw.id : '';
  s.born = num(raw.born, 0, 0, 1e15); s.n = Math.round(num(raw.n, 0)); s.after = num(raw.after, 0, 0, 1e15);
  s.south = !!raw.south; s.lesson = !!raw.lesson; s.pad = !!raw.pad; s.crowned = !!raw.crowned;
  for (const k in s.stats) s.stats[k] = num(raw.stats?.[k], 0, 0, 10);
  s.purse = Math.round(num(raw.purse, 0)); s.sessions = Math.round(num(raw.sessions, 0, 0, 99)); s.fights = Math.round(num(raw.fights, 0)); s.advice = 'pad' in raw ? Math.round(num(raw.advice, s.fights + ADVICE)) : s.fights + ADVICE;
  for (const k in s.rec) s.rec[k] = Math.round(num(raw.rec?.[k], 0));
  if (Array.isArray(raw.own)) s.own = [...new Set([...s.own, ...raw.own.filter((id) => item(id))])];
  if (raw.gym && typeof raw.gym === 'object') for (const d of DRILLS) if (Array.isArray(raw.gym[d])) { const l = raw.gym[d].slice(0, LEVELS).map((x) => (Array.isArray(x) ? [Math.round(num(x[0], 0, 0, 1e6)), Math.round(num(x[1], 0, 0, 7))] : [0, 0])); if (l.length) s.gym[d] = l; }
  const stars = Object.values(s.gym).flat().reduce((n, x) => n + count(x[1]), 0); for (const p of PRIZES) if (stars >= p.stars && !s.own.includes(p.id)) s.own.push(p.id); // earned is earned
  for (const k in s.gear) if (item(raw.gear?.[k])?.slot === k && s.own.includes(raw.gear[k])) s.gear[k] = raw.gear[k];
  // Opponents must have been beaten in order.
  if (Array.isArray(raw.beaten)) for (const f of FOES) { if (raw.beaten.includes(f.id)) s.beaten.push(f.id); else break; }
  if (raw.combos && typeof raw.combos === 'object') for (const k of Object.keys(raw.combos).slice(0, 20)) s.combos[k] = num(raw.combos[k], 0);
  if (raw.best && typeof raw.best === 'object') for (const d of DRILLS) if (raw.best[d]) s.best[d] = Math.round(num(raw.best[d], 0, 0, 100));
  const D = defaults(); for (const k in D) s.set[k] = typeof raw.set?.[k] === typeof D[k] ? (typeof D[k] === 'number' ? num(raw.set[k], D[k], ...(SPAN[k] || [0, 2])) : raw.set[k]) : D[k];
  return s;
}

/** Which of two saves goes farther. The same career: the one saved more often. Two careers: the one that replaced the other, or the one with more behind it. */
export function farther(a, b) {
  if (a.born === b.born && a.born) return b.n > a.n ? b : a;
  if (a.after && a.after === b.born) return a;
  if (b.after && b.after === a.born) return b;
  const way = (s) => (s.id ? 1 : 0) + (s.fights || 0) + (s.beaten?.length || 0) * 100;
  return way(b) > way(a) ? b : a;
}

export class Career {
  constructor(store) { this.store = store || browserStore(); this.s = repair(this.store.read()); this.last = this.text(); }
  text() { return JSON.stringify({ ...this.s, n: 0 }); }
  /** Writes only when something has changed. */
  save() { const t = this.text(); if (t === this.last) return; this.last = t; this.s.n++; this.store.write(this.s); }
  begin(d) { Object.assign(this.s, { id: d.id, name: d.name, south: d.south, born: this.s.born || Date.now() }); this.save(); }
  reset() { const { set, born } = this.s; this.s = { ...fresh(), set, born: Date.now(), after: born }; this.save(); }
  /** Takes the place of the present career with one kept elsewhere. */
  adopt(raw) { this.s = repair(raw); this.last = this.text(); this.store.write(this.s, true); }
  get started() { return !!this.s.id; }

  /** Index of the next career opponent; FOES.length once everybody is beaten. */
  get index() { return this.s.beaten.length; }
  get next() { return FOES[this.index] || null; }
  get champion() { return this.index >= FOES.length; }
  open(i) { return i <= this.index; }
  circuitOf(f) { return CIRCUITS[f.circuit]; }

  perks() { const p = {}; for (const k in this.s.gear) for (const [n, v] of Object.entries(item(this.s.gear[k]).perks)) p[n] = (p[n] || 0) + v; return p; }
  look(gear = this.s.gear) { return { ...LOOKS[this.s.id || 'p_nino'], gloves: item(gear.gloves).look, shorts: { ...item(gear.shorts).look }, boots: item(gear.boots).look }; }
  player() { return { id: this.s.id || 'p_nino', name: this.s.name || T.names[this.s.id || 'p_nino'], look: this.look(), stats: { ...this.s.stats }, perks: this.perks(), south: this.s.south }; }
  /** Difficulty as the simulation wants it. */
  get ease() { return [-0.8, 0, 1][this.s.set.level] ?? 0; }

  /** Applies a finished fight and says what changed. Throwing in the towel (r.forfeit) pays nothing. */
  settle(foe, r) {
    const s = this.s, first = !s.beaten.includes(foe.id), win = r.winner === 'p', out = { win, first, purse: 0, sessions: 0, circuit: false, crown: false };
    s.fights++;
    if (win) { s.rec.w++; if (r.how !== 'PUNTI') s.rec.ko++; } else if (r.winner === 'f') s.rec.l++; else s.rec.d++;
    if (r.forfeit) { this.save(); return out; }
    out.purse = Math.round((win ? foe.purse * (first ? 1 : 0.25) : foe.purse * (first ? 0.2 : 0.05)) / 10) * 10;
    if (win && first && r.how !== 'PUNTI') { out.bonus = Math.round((foe.purse * 0.15) / 10) * 10; out.purse += out.bonus; }
    s.purse += out.purse;
    if (first) { out.sessions = 2; s.sessions = Math.min(12, s.sessions + 2); }
    if (win && first && FOES[this.index] === foe) {
      s.beaten.push(foe.id);
      if (foe.boss && !foe.final) out.circuit = true;
      if (foe.final) { out.crown = true; s.crowned = true; }
    }
    this.save();
    return out;
  }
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
   */
  train({ kind, level = 0, points = 0, score = 0, stars = 0 }) {
    const s = this.s, was = this.mark(kind, level), top = this.top(kind), fresh = stars & ~was[1], out = { gains: {}, record: points > was[0], before: was[0], fresh, purse: count(fresh) * PAY[level], opened: 0, prizes: [], session: s.sessions > 0 };
    const grow = (stat, x) => { const v = s.stats[stat], g = Math.max(0, Math.min(10 - v, x)); if (!g) return; s.stats[stat] = Math.round((v + g) * 100) / 100; out.gains[stat] = (out.gains[stat] || 0) + g; };
    if (out.session) { s.sessions--; for (const [stat, share] of Object.entries(TRAINS[kind])) grow(stat, share * (0.45 + (score / 100) * 1.1) * (1 + 0.05 * level) * (1 - s.stats[stat] * 0.045)); }
    if (fresh & 1) for (const [stat, share] of Object.entries(TRAINS[kind])) grow(stat, share * STEP);
    const g = (s.gym[kind] = s.gym[kind] || []); while (g.length <= level) g.push([0, 0]); g[level] = [Math.max(was[0], Math.round(points)), was[1] | stars];
    s.best[kind] = Math.max(s.best[kind] || 0, Math.round(score)); if (!s.best[kind]) delete s.best[kind]; s.purse += out.purse;
    if (this.top(kind) > top) out.opened = this.top(kind); for (const p of PRIZES) if (this.allStars >= p.stars && !s.own.includes(p.id)) { s.own.push(p.id); out.prizes.push(p); }
    this.save(); return out;
  }
  buy(id) { const g = item(id), s = this.s; if (!g || g.stars || s.own.includes(id) || s.purse < g.price) return false; s.purse -= g.price; s.own.push(id); this.wear(id); return true; }
  wear(id) { const g = item(id); if (!g || !this.s.own.includes(id)) return false; this.s.gear[g.slot] = id; this.save(); return true; }
}

/** localStorage, or the native app when the page runs inside it. */
export function browserStore() {
  let mem = null;
  return {
    cloud: null, // set by main.js where the page has a place of its own to keep the career
    read() {
      try { if (window.__gongSave) return typeof window.__gongSave === 'string' ? JSON.parse(window.__gongSave) : window.__gongSave; } catch { /* fall through */ }
      try { return JSON.parse(localStorage.getItem(KEY)) || mem; } catch { return mem; }
    },
    write(s, there = false) {
      mem = s; const t = JSON.stringify(s);
      try { localStorage.setItem(KEY, t); } catch { /* private mode: keep it in memory */ }
      try { window.webkit?.messageHandlers?.gong?.postMessage({ k: 'save', data: t }); } catch { /* not in the app */ }
      if (this.cloud && !there) this.cloud.write(t);
    },
  };
}
