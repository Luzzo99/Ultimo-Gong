// The game in a fight, deaf and blind: nothing under it but what it asks to hear, and a move thrown by the rules of the ring to make it ask. For calls.test.mjs and mix.test.mjs.
import './three.mjs';
// A page that answers anything to whoever asks: enough for main.js to be loaded here, as in joined.test.mjs. It never gets as far as starting.
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
Object.assign(globalThis, { window: globalThis, document: any(), addEventListener() {}, requestAnimationFrame: () => 0, innerWidth: 390, innerHeight: 844, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '', hash: '', hostname: 'localhost', protocol: 'http:', href: 'http://localhost/' } });
const said = console.error; console.error = () => {}; const { App } = await import('../web/src/main.js'); await new Promise((ok) => setTimeout(ok, 50)); console.error = said;
const { foe } = await import('../web/src/roster.js'), { MOVES } = await import('../web/src/specials.js'), { DT, Match, playerSpec } = await import('../web/src/sim.js'), { Gym } = await import('../web/src/gym.js');
export const ALL = Object.keys(MOVES), no = () => {};

/** A special move, or a finishing one, thrown by the rules of the ring: all that is told of it, and when. */
export const thrown = (id, spec = {}) => {
  const m = new Match({ player: { ...playerSpec({ power: 3, speed: 3, wind: 3, chin: 3 }), moves: ALL, finish: 'gong', ...spec }, foe: { ...structuredClone(foe('bullone')), gap: [1e6, 1e6] }, seed: 4, size: { p: 1, f: 1 }, assist: false }), M = MOVES[id], p = m.p, out = [];
  m.start(); m.stand(1.24); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = m.ai.reacts = no; m.ai.covers = () => false; m.f.guardOn = false; m.f.guard = 1e6; m.drain(); p.grit = 90;
  if (!M) { p.finish = id; m.f.hp = m.f.max * 0.28; m.f.stun = 1.8; } else { p.moves = [id]; if (M.blows) { p.run = 1.2; p.runEnd = M.ends[0]; } else m.ready(p, 0.6, 1, M.after[0], 1); } m.special(); // ready: what a dodge that has worked leaves, the hand and the blows that it suits; those land an eighth sooner
  for (let i = 1; i < 3 / DT; i++) { m.step(); for (const e of m.drain()) { if (e.ev === 'knockdown') return out; out.push({ ...e, t: i * DT }); } } return out;
};
/** The game in a fight, with nothing under it but what it asks to hear: [name, how, during which event]. */
const deaf = new Proxy({}, { get: () => no });
export const game = () => { const log = [], A = Object.create(App.prototype); let e = null; Object.assign(A, { career: { s: { fights: 9, advice: 0 } }, bout: { match: { p: { moves: [] }, f: {}, rule: '' } }, friend: {}, sheet: false, hud: deaf, sound: { play: (n, o = {}) => { log.push([n, o, e]); return null; }, drop: no, cheer: no, muffle: no }, buzz: no, hold: no, input: deaf }); return { log, does: (x) => { e = x; A.fightEvent(x); }, trains: (x, ring) => { e = x; A.bout = null; A.gym = { ring: ring ? { match: { p: { moves: [] }, f: {}, rule: '' } } : null, spar: { foe: {} } }; if (ring) return A.gymEvent(x); const G = Object.create(Gym.prototype); for (const [k, v] of Object.entries({ sound: A.sound, a: deaf, b: deaf, on: (y) => A.gymEvent(y) })) Object.defineProperty(G, k, { value: v }); G.sparEvent(x); } }; };
export const heard = (events, turn = (e) => e) => { const G = game(); for (const e of events) { const x = turn(e); if (x) G.does(x); } return G.log; }, calls = (log) => log.filter(([n]) => n.startsWith('call_'));
