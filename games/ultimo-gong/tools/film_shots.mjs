// What the promotional film shows, how long, what is heard and what is written on it: only tables, read by film.mjs, which makes it, and by tests/store.test.mjs. Nothing else has to be touched to cut it again, to change a word, or to have it in another language.
// Every shot is something that a player sees in the game, from a camera of the game: a fight at a moment of it, an exercise, a page, the hall of the menu. What happens in it is what fingers would ask for (m.punch, m.evade…, the calls that input.js makes) and what the rules answer.
import { CAREER, far } from './shoot.mjs';
import { ALL } from '../web/src/roster.js';
import { DIVISIONS } from '../web/src/divisions.js';
import { MOVES } from '../web/src/specials.js';

export const FPS = 30;
/** Time is counted as the music of the hall counts it, in steps: four to the bar, 0.536 s each (56 beats a minute in 6/8, two steps a beat). Every cut falls on one. */
export const BEAT = 60 / 56 / 2, END = 55.5;
/** The picture that is there on a step. */
export const at = (b) => Math.round(b * BEAT * FPS);
/** view: the screen, in points; scale: how many dots each has; size: the film; trim: what is cut from the middle of it for the iPhones without a round button. */
export const CUTS = { wide: { view: [768, 432], scale: 2.5, size: [1920, 1080] }, tall: { view: [432, 768], scale: 2.5, size: [1080, 1920], trim: [886, 1920] } };

// ---- what fingers do -----------------------------------------------------------------------------------------------------------------------------
/** Seconds from the beginning of a shot, for something that has to be there in the picture of its step b. */
const on = (b) => at(b) / FPS + 1 / 60, LAG = { straightL: 7 / 60, straightR: 11 / 60, hookL: 13 / 60, hookR: 13 / 60, upperL: 16 / 60, upperR: 16 / 60 }; // from the order to the glove that lands
/** A punch that lands on step b of the shot. */
const punch = (b, type, side) => [on(b) - LAG[type + side], `m.punch('${type}', '${side}')`];
/** A straight of the opponent, and the step to the side that lets it go by, just before a blow that lands on step b. */
const slip = (b) => [[on(b) - 0.83, "m.throwPunch(m.f, 'straight', 'R', { tell: 0.48 })"], [on(b) - 0.57, 'm.evade(1)']];
/** An exercise done as it asks: each punch, stride or turn of the rope at its moment. */
export const WELL = "const D = g.gym.game, n = D && D.next; if (n && n.at !== D.__at && D.t >= n.at) { D.__at = n.at; g.gym.command({ k: 'punch', type: n.type, side: n.side === 'A' ? 'L' : n.side }); }";
/** The moment of an exercise from which, lead seconds later, one of its notes is there on the first picture. late: seconds from the order to when it is seen; which: what is asked of that note. */
export const note = (late, which = 'true', lead = 0.6) => `() => { const D = window.gong.gym.game, n = D?.next; return !!n && D.t > 3 && (${which}) && n.at - D.t <= ${(lead - late + 1 / 120).toFixed(4)}; }`, HOOK = "n.j === 0 && n.type === 'hook' && n.side === 'L'"; // a series that begins with the left hook: it lands on the side that is seen
/** He goes down, and the count comes to six: again and again, until the camera of the count sees his face, and not the back of the one who waits. How a body falls is never the same twice. */
const lies = async (g, m, type, side) => {
  for (let i = 0; i < 9; i++) {
    m.p.downs = m.p.downsRound = 0; m.knockdown(m.p, { type, side, power: 1 }, false); while (m.count.n < 6) await window.__run(1 / 60);
    const C = g.bout.eye.cam, R = g.bout.A.rig, h = R.p.head, to = C.position.clone().sub(h), x = h.clone().project(C).x, face = to.clone().set(0, 0, 1).applyQuaternion(R.q.head).dot(to) / to.length(); if (face > 0.45 && Math.abs(x) < 0.72 && to.length() < C.position.distanceTo(g.bout.B.rig.p.head)) return;
    while (m.phase === 'count') { if (!m.count.up) { m.tap('L'); m.tap('R'); } await window.__run(1 / 60); } m.stand(1.12); await window.__run(1 + i * 0.13);
  }
};
/** A piece put on from the page of his things. */
const wear = (b, tab, id) => [on(b), `g.ownBag('${tab}', '${id}'); g.do('wear', '${id}', document.querySelector('.bag5 [data-a="wear"]') || document.querySelector('.bag5 button'));`];
const set = (o) => ({ set: { ...CAREER.set, ...o } });
/** What he wears: when nobody knows him, what the gym gives to everybody; on the great night, what a champion has, with everything won that leads to it. */
const POOR = { gear: { gloves: 'g_base', shorts: 't_base', boots: 'b_base', socks: 'k_none', wraps: 'w_base', guard: 'm_base', band: 'a_none' } }, OWN = { own: [...CAREER.own, 't_velluto', 'b_scena'] }, GREAT = { ...far('mondo', 'mo-title', 'mo-leggeri', 'mo-welter', 'mo-medi', 'mo-mediomassimi'), ...OWN, gear: { ...CAREER.gear, gloves: 'g_mondo', shorts: 't_velluto', boots: 'b_scena' } };
/** Everything that is written over the fight away, or all but the bars; the line under the logo that says to touch it. */
const BARE = '#hud, #ui, #top, #play, #toast, #brow { opacity: 0 !important; }', BARS = '#hud > :not(.bars), #ui, #top, #play, #toast, #brow { opacity: 0 !important; }', NOTAP = '.title .tap { visibility: hidden !important; }';

/** The end of the great night: he has hit hard, the other one is about to go. The finishing move is the longest of those that a career teaches, four quick blows and a slow one: LAST_BLOW seconds from the order to that one, so the shot can begin when its camera is already there, and the slow blow falls on the cut. */
const LAST = { fight: 'mo-massimi', ring: { round: 3, time: 18, p: 0.46, f: 0.2, grit: 100 }, save: { ...GREAT, finish: 'mareggiata' }, css: BARE }, LAST_BLOW = 3.35;

/** One after the other. id; to: the step on which it ends; what is done to get there: fight (a stop of the map, or somebody of the roster) with ring (how it stands), night (the same, but only up to the entrance), drill (an exercise), page, hall (a view of the hall and what is done there),
 *  then more of it (then: something done at once; until: what is waited for; run: seconds); acts: [second, what]; every: at every step of the clock; lead: seconds that are played before it begins and not shown; tail: for how long it is still heard under the next one; gain: decibels;
 *  save: what is different in the career; css: what is not shown; lands: the steps of the shot on which a blow has to land; sees: [step, what else has to happen there]; tall: what is different in the tall one. */
export const SHOTS = [
  { id: 'hook', to: 4, fight: 'specchio', ring: { round: 2, time: 41, p: 0.78, f: 0.55, grit: 20 }, save: set({ cam: 3, camZoom: 1, camTurn: 20, camRise: -0.6 }), acts: [...slip(1), punch(1, 'hook', 'R'), punch(2, 'straight', 'L'), punch(2.6, 'straight', 'R'), punch(3.5, 'hook', 'L')], lands: [1, 2, 2.6, 3.5], tall: { save: set({ cam: 3, camZoom: 0.3, camTurn: 20, camRise: -0.6 }) } },
  { id: 'dawn', to: 8, drill: 'run:1', run: 0.5, lead: 4, every: WELL, save: POOR, css: BARE },
  { id: 'rope', to: 10, drill: 'rope:1', until: note(-0.05), every: WELL, save: POOR, css: BARE },
  { id: 'bag', to: 12, drill: 'bag:3', until: note(0.2, HOOK), every: WELL, save: POOR, css: BARE },
  { id: 'mitts', to: 14, drill: 'mitts:1', until: note(0.2, HOOK), every: WELL, save: POOR, css: BARE },
  { id: 'map', to: 18, gain: -4, page: ['map'], then: "window.__Z = (await import('/src/world.js')).ZONES;", run: 1, save: far('mondo'), lead: 1.7, acts: [[on(0) - 1.5, "g.map({ zone: 'mondo', news: window.__Z.filter((z) => ['europa', 'messico', 'usa', 'medio', 'asia', 'resto'].includes(z.id)) })"], ...[0.2, 1, 2, 3].map((b) => [on(b), 'g.atlas.hurry = true;'])] },
  { id: 'europe', to: 20, fight: 'eu-bout', ring: { round: 1, time: 52, p: 0.9, f: 0.7, grit: 30, d: 1 }, save: { ...far('europa'), ...set({ cam: 0, camZoom: 0.7 }) }, css: BARS, acts: [punch(0.5, 'hook', 'L'), punch(1.5, 'straight', 'R')], lands: [0.5, 1.5] },
  // Four blows as quick as the rules say: the last one, the wide one, is on the step; the third comes a moment before the half of it.
  { id: 'special', to: 23, fight: 'me-title', ring: { round: 2, time: 41, p: 0.78, f: 0.55, grit: 70 }, save: { ...far('messico', 'me-bout', 'me-cup'), ...set({ cam: 3, camZoom: 0.8, camTurn: -15, camRise: -0.4 }) }, css: BARE, lead: 1.4, acts: [punch(-1.8, 'straight', 'L'), punch(-1.2, 'straight', 'R'), punch(-0.5, 'hook', 'L'), [on(2) - 0.92, 'm.special()']], lands: [0.5, 1, 1.43, 2], tall: { css: BARS, save: { ...far('messico', 'me-bout', 'me-cup'), ...set({ cam: 3, camZoom: 0.3, camTurn: 5, camRise: -0.9 }) } } },
  { id: 'gear', to: 25, gain: -4, page: ['bag', 'gloves'], run: 1, save: { ...GREAT, gear: CAREER.gear }, acts: [wear(0, 'gloves', 'g_mondo'), wear(0.7, 'shorts', 't_velluto'), wear(1.35, 'boots', 'b_scena')] },
  { id: 'walk', to: 27, night: 'mo-massimi', save: GREAT, lead: 5.85 },
  { id: 'rival', to: 29, night: 'mo-massimi', save: GREAT, lead: 7.95 },
  { id: 'down', to: 32, fight: 'mo-massimi', ring: { round: 2, time: 33, p: 0.12, f: 0.6 }, save: GREAT, css: BARS, acts: [[on(0), "m.emit('bell', { round: m.round, start: true })"], [on(0.5) - 0.6, "m.throwPunch(m.f, 'hook', 'L', { tell: 0.6, dmg: 3 })"]], lands: [0.5] },
  { id: 'count', to: 37, fight: 'mo-massimi', ring: { round: 2, time: 33, p: 0.12, f: 0.6 }, save: GREAT, then: `await (${lies})(g, m, 'straight', 'L');`, lead: 1.25, acts: Array.from({ length: 15 }, (_, i) => [on(2) - (14 - i) * 0.072, `m.tap('${'LR'[i % 2]}')`]), sees: [[2, 'getup']], tall: { then: `await (${lies})(g, m, 'body', 'L');` } },
  { id: 'finisher', to: 42, ...LAST, lead: 1, acts: [[on(5) - LAST_BLOW, 'm.f.stun = 1.4; m.special();']] },
  { id: 'fall', to: 45, ...LAST, lead: 11 / 3, acts: [[on(0) - LAST_BLOW, 'm.f.stun = 1.4; m.special();']], lands: [0] },
  { id: 'winner', to: 47, ...LAST, then: "m.knockdown(m.f, { type: 'hook', side: 'R', power: 1 }, true, 9);", run: 3, lead: 1.6, acts: [[-1.55, "m.finish('p', 'KO')"]] },
  { id: 'belt', to: 50, hall: ['rank', 'belt'], run: 1.2, save: GREAT, css: BARE },
  { id: 'logo', to: END, still: true, run: 2, css: NOTAP, acts: [[on(0) - 0.25, 'g.lobby.ring(() => {})']], heard: ['gong'], lands: [0] },
];
/** The shots of a cut, one after the other: from, n: its first picture in the film and how many it has; beat: the step on which it begins. */
export const plan = (cut) => SHOTS.map((q, i) => { const beat = SHOTS[i - 1]?.to || 0, { tall, ...S } = q; return { ...S, ...(cut === 'tall' ? tall : {}), beat, from: at(beat), n: at(q.to) - at(beat) }; });

// ---- the words -----------------------------------------------------------------------------------------------------------------------------------
/** From which step to which; look: high (on top, where the game writes below), end (small, under the logo); stay: until the end. */
export const CARDS = [
  { id: 'nobody', from: 4.5, to: 8, look: 'high' }, { id: 'train', from: 10, to: 14 }, { id: 'divisions', from: 14.5, to: 16, look: 'high' }, { id: 'bouts', from: 16, to: 18, look: 'high' }, { id: 'boxers', from: 18, to: 20 }, { id: 'moves', from: 20.5, to: 23 }, { id: 'free', from: 51.5, to: END, look: 'end', stay: true },
];
/** What is written: a number, if there is one, and the words after it. |: where the line is broken in the tall one. Only what the code can prove: the numbers are counted here, never written by hand, and tests/store.test.mjs counts them again. */
const N = Object.fromEntries(Object.entries({ divisions: DIVISIONS.length, bouts: DIVISIONS.reduce((n, d) => n + d.fights.length, 0), boxers: ALL.length, moves: Object.keys(MOVES).length }).map(([k, n]) => [k, String(n)]));
export const LINES = {
  it: { nobody: ['Nessuno|ti conosce'], train: ['Ogni allenamento|ti cambia'], divisions: [N.divisions, 'divisioni'], bouts: [N.bouts, 'incontri'], boxers: [N.boxers, 'pugili'], moves: [N.moves, 'mosse|speciali'], free: ['Fino all’ultimo incontro|senza comprare niente'] },
  en: { nobody: ['Nobody|knows you'], train: ['Every workout|changes you'], divisions: [N.divisions, 'divisions'], bouts: [N.bouts, 'fights'], boxers: [N.boxers, 'boxers'], moves: [N.moves, 'special|moves'], free: ['To the last fight|without buying anything'] },
};

// ---- the music -----------------------------------------------------------------------------------------------------------------------------------
/** Of the song of the hall, the part that climbs and then the one of the great blow, eight bars each. from: the second of its first note, on the second blow of the film: so the great blow falls on step 34, when he gets up, and the last chord on step 50, with the gong. last: after this
 *  sixteenth nothing more is played, what sounds dies away by itself. heat: [second, 0 to 1], how much of the orchestra is there; hush: [second, under water or not, a little or much], while he is on the canvas. gain, duck: decibels, of all of it and of the step back for a blow; fade: the last seconds of everything. */
const s = (b) => +(b * BEAT).toFixed(4);
export const MUSIC = { from: s(2), last: 144, heat: [[s(2), 0.35], [s(14), 0.5], [s(20), 0.7], [s(26), 0.85], [s(29.5), 0.5], [s(33), 1], [s(END), 1]], hush: [[s(29.5), true, false], [s(33.3), false]], gain: 5, duck: 5, fade: 0.6 };
