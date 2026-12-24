// Sparring: a real round with a mate, big gloves, a mark at the end. What gym.test.mjs asks of every exercise is asked there; here is what is special in this one,
// and the promise made to whoever has to check a result: seed, player and tape make the same round again. Run: node --test tests/sparring.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exercise } from '../web/src/exercise.js';
import { GOALS, LEVELS, Tally } from '../web/src/games.js';
import { MATES, mate } from '../web/src/mates.js';
import { playerSpec, rng } from '../web/src/sim.js';
import { MOVES } from '../web/src/specials.js';
import { again } from '../web/src/replay.js';
import { opponent, partner, LS, Sparring, WORTH } from '../web/src/sparring.js';

const replay = (o, tape) => again('spar', o, tape).D;
import { BODY, human, PEOPLE, SIZE } from './gymbots.mjs';

const F = 1 / 120, BEST = { beat: 0, slip: 0, rt: 0.30, aim: 0, bait: 0, legs: 0.10, fast: 8 };
const MID = { power: 3, speed: 3, wind: 3, chin: 3 }, ALL = { id: 'p_nino', stats: MID, perks: {}, spec: { ...playerSpec(MID), moves: Object.keys(MOVES), finish: 'gong' } }; // somebody in the middle of a career, who has learned everything
const start = (o = {}) => new Sparring('spar', { player: { id: 'p_nino', ...BODY }, size: SIZE, ...o });
/** act(S, i) after every tick; look(S) as well. */
const run = (S, act = () => {}) => { const ev = []; let i = 0; while (!S.over && i++ < 120 * 90) { ev.push(...S.step(F)); act(S, i); } ev.push(...S.step(F)); return { S, ev, y: S.y, tags: ev.filter((e) => e.ev === 'judge').map((e) => e.tag) }; };
const near = (S) => { const a = S.m.f.act; return a && a.k === 'punch' && !a.done && !a.feint ? a.hit - a.t : 9; };
const sum = (S) => [S.y.points, S.y.score, S.y.stars, S.y.best, S.y.n, S.y.c, S.m.ticks, S.m.p.x, S.m.p.z, S.m.f.x, S.m.f.z, S.m.p.st, S.m.f.st, S.m.p.stat, S.m.f.stat];

test('the mate is one of the four, never the player himself, and the seed chooses him', () => {
  for (const me of Object.keys(MATES)) { const met = new Set(); for (let s = 1; s <= 60; s++) { const id = partner(me, s); assert.notEqual(id, me); assert.equal(id, partner(me, s)); met.add(id); } assert.equal(met.size, Object.keys(MATES).length - 1, me); }
  assert.equal(start({ seed: 9 }).foe.id, partner('p_nino', 9)); assert.equal(start({ mate: 'p_rocco' }).foe.id, 'p_rocco'); assert.ok(MATES[partner('bullone', 3)], 'a boxer of the roster trains with them too');
});
test('each level brings a mate who shows less, waits less and answers sooner, and a career brings a stronger one', () => {
  for (const id of Object.keys(MATES)) for (const lv of [0, 4, 11.5]) for (let l = 1; l < LEVELS; l++) { const a = opponent(id, lv, LS[l - 1]), b = opponent(id, lv, LS[l]); assert.ok(b.tell < a.tell, `${id} ${lv} ${l}`); assert.ok(b.gap[0] <= a.gap[0] && b.gap[1] <= a.gap[1]); assert.ok(b.guard.react >= a.guard.react); assert.ok(LS[l].len >= LS[l - 1].len); }
  const a = opponent('p_malik', 0, LS[2]), b = opponent('p_malik', 10, LS[2]); assert.ok(b.speed > a.speed && b.hp > a.hp && b.tell < a.tell); for (const r of LS) assert.ok(r.len >= 45 && r.len <= 60);
  const was = JSON.stringify(mate('p_nino', 3)); opponent('p_nino', 3, LS[0]); assert.equal(JSON.stringify(mate('p_nino', 3)), was, 'the mate of the free fights stays as he is');
});
test('big gloves: whoever stands there taking everything stays up, whole and awake, and so does the mate', () => {
  for (const [level, lv, id] of [[4, 11.5, 'p_rocco'], [4, 6, 'p_nino'], [0, 0, 'p_kenji']]) for (const act of [() => {}, (S, i) => { if (i % 40 === 0) S.m.punch(['hook', 'upper', 'body', 'straight'][(i / 40) % 4], i % 80 ? 'L' : 'R'); }]) {
    const { S, ev } = run(start({ level, lv, mate: id, seed: 4, player: ALL }), (S, i) => { act(S, i); for (const b of [S.m.p, S.m.f]) { assert.equal(b.hp, b.max); assert.equal(b.cap, b.max); assert.ok(b.grit < 100); assert.ok(b.stCap > 0 && b.stCap <= b.stMax); } });
    for (const x of ['knockdown', 'count', 'special', 'signature', 'finisher', 'sealed', 'over', 'ropes', 'stun']) assert.ok(!ev.some((e) => e.ev === x), `${id} ${level + 1}: ${x}`); assert.equal(S.m.p.downs + S.m.f.downs, 0);
  }
});
test('one round, from bell to bell: it starts by itself, lasts what it says, and the marks come once', () => {
  for (let level = 0; level < LEVELS; level++) {
    const S = start({ level }); assert.ok(S.t < -1.6 && S.t > -1.8); assert.equal(S.p, 0); assert.equal(S.over, false); assert.ok(S.obeys({ k: 'move' })); const { ev } = run(S);
    const bells = ev.filter((e) => e.ev === 'bell'), end = ev.filter((e) => e.ev === 'end'); assert.deepEqual(bells.map((e) => e.start), [true, false]); assert.equal(end.length, 1); assert.equal(end[0].why, ''); assert.equal(end[0].kind, 'spar'); assert.equal(end[0].level, level);
    assert.ok(Math.abs(S.m.ticks / 120 - LS[level].len - 1.7) < 0.1, `${S.m.ticks / 120}`); assert.equal(S.t, S.len); assert.equal(S.p, 1); assert.ok(S.over && !S.obeys({ k: 'punch' })); assert.deepEqual(S.step(1), []); assert.equal(ev.indexOf(end[0]), ev.length - 1, 'nothing after the marks');
  }
});
test('a counter is a blow after a dodge or a parry that has turned something aside', () => {
  let was = 9; // dodges at the last moment, answers with the hand that is ready
  const good = run(start({ level: 1, seed: 3 }), (S) => { const { m } = S, l = near(S); if (l < 0.15 && was >= 0.15 && !m.p.act) m.evade(m.f.act.side === 'L' ? -1 : 1); else if (m.p.counter > 0 && !m.p.act) m.punch(m.p.suits[0], m.p.loaded[0]); was = l; });
  assert.ok(good.y.c.slips >= 4 && good.y.c.counters >= 3, JSON.stringify(good.y.c)); assert.ok(good.tags.includes('counter') && good.tags.some((t) => t === 'perfect')); assert.ok(good.y.score > 60);
  const parry = run(start({ level: 1, seed: 3 }), (S) => { const { m } = S, a = m.f.act, l = near(S); if (l < 0.10) m.guard(true, a.type === 'body'); else if (l > 0.5) m.guard(false); if (m.p.counter > 0 && !m.p.act) { m.guard(false); m.punch(m.p.suits[0], m.p.loaded[0]); } }); assert.ok(parry.y.c.parries >= 3 && parry.y.c.counters >= 2, JSON.stringify(parry.y.c));
  const none = run(start({ level: 1, seed: 3 }), (S, i) => { if (i % 90 === 0) S.m.punch('straight', 'L'); }); assert.equal(none.y.c.counters, 0, 'punching alone is never a counter');
});
test('the same punch again and again is worth little, different ones more, a combination most', () => {
  const S = start({ seed: 2 }), y = S.y, hit = (type, side, more = {}) => { const p = y.points; S.m.clock += 2; S.judge('hit', { who: 'f', type, side, ...more }); return (y.points - p) / y.mult; };
  const first = hit('straight', 'L'), again = hit('straight', 'L'), third = hit('straight', 'L'), other = hit('hook', 'R'), row = hit('body', 'L', { combo: 'Uno-due al corpo' }), graze = hit('upper', 'R', { graze: true });
  assert.equal(first, WORTH.clean[1]); assert.ok(again < first / 2 && third <= again && third <= 10, `${first} ${again} ${third}`); assert.equal(hit('body', 'R'), first); assert.equal(other, first); assert.ok(row > first && graze < again + 1, `${row} ${graze}`);
  S.judge('hit', { who: 'p', type: 'hook', side: 'L' }); assert.equal(y.c.taken, 1); assert.equal(y.mult, 1); assert.equal(S.streak, 0); S.judge('hit', { who: 'p', type: 'hook', side: 'L', guarded: true }); assert.equal(y.c.taken, 1, 'what comes through the gloves is not a clean blow');
});
test('nothing done, gloves up all the time, thumbs that hammer: never the first star', () => {
  const K = ['straight', 'hook', 'body', 'upper'], ways = {
    nothing: () => {}, covered: (m) => m.guard(true, false), jab: (m) => m.punch('straight', 'L'), alternate: (m, i) => m.punch('straight', i % 2 ? 'L' : 'R'), every: (m, i) => m.punch(K[i % 4], i % 2 ? 'L' : 'R'),
    dodges: (m, i) => m.evade(i % 2 ? 1 : -1), both: (m, i) => (i % 2 ? m.evade(i % 4 > 1 ? 1 : -1) : m.punch(K[(i >> 1) % 4], i % 4 ? 'L' : 'R')), guard: (m, i) => { if (i % 2) m.guard(true, false); else { m.guard(false); m.punch(K[(i >> 1) % 4], i % 4 ? 'L' : 'R'); } }, random: (m, i, r) => { const x = Math.floor(r() * 10); if (x < 8) m.punch(K[x >> 1], x & 1 ? 'L' : 'R'); else m.evade(x & 1 ? 1 : -1); },
  };
  for (const level of [0, 2, 4]) for (const w in ways) for (const hz of w === 'nothing' || w === 'covered' ? [4] : [4, 5, 6, 8]) for (const seed of [1, 2, 3]) {
    const n = Math.round(120 / hz), r = rng(seed * 91 + hz), { y } = run(start({ level, seed }), (S, i) => { if (i % n === 0) ways[w](S.m, i / n, r); }); assert.equal(y.stars & 3, 0, `${w}, ${hz} a second, level ${level + 1}: ${y.points} points of ${GOALS.spar[level][0][1]}, ${y.c.counters} counters`); if (w === 'nothing') { assert.equal(y.stars, 0); assert.ok(y.score < 40); }
  }
});
test('whoever is at the beginning gets the first star at level 1 more often than not, and level 5 is hard for a good player', () => {
  const rate = (who, level, bit) => { let n = 0; for (let s = 1; s <= 16; s++) { const S = start({ level, seed: s }), act = human(S, PEOPLE[who], s); if (run(S, act).y.stars & bit) n++; } return n / 16; };
  assert.ok(rate('nuovo', 0, 1) > 0.5); assert.ok(rate('campione', 4, 1) > 0.7); assert.ok(rate('nuovo', 4, 1) < 0.1);
});
test('at every point of a career the best player gets three stars, sooner or later', () => {
  const spec = (lv) => ({ id: 'p_nino', stats: { power: lv / 1.6, speed: lv / 1.6, wind: lv / 1.6, chin: lv / 1.6 }, perks: {} });
  for (const lv of [0, 6, 11.5]) for (const level of [0, 4]) { let best = 0; for (let s = 1; s <= 6 && best !== 7; s++) { const S = start({ level, lv, seed: s, player: spec(lv) }); const st = run(S, human(S, BEST, s)).y.stars; if (st === 7) best = 7; } assert.equal(best, 7, `career ${lv}, level ${level + 1}`); }
});
test('same seed, same player, same tape: the same round, tick for tick', () => {
  let orders = 0; const kinds = new Set();
  for (const [seed, level, south, lv, who, player] of [[1, 0, false, 0, 'medio', { id: 'p_nino', ...BODY }], [2, 2, true, 5, 'campione', ALL], [3, 4, false, 11.5, 'bravo', { ...ALL, id: 'p_rocco' }], [4, 1, false, 3, 'nuovo', ALL]]) {
    const o = { level, seed, south, lv, player, size: { p: 1.03 } }; const S = start(o), act = human(S, PEOPLE[who], seed), r = rng(seed); // the thumbs walk as well, turn half gestures into others and press on the special
    run(S, (D, i) => { act(D); if (i % 47 === 0) D.m.move(r() * 2.4 - 1.2, r() * 2 - 1); if (i % 200 === 199) D.m.special(); });
    const tape = JSON.parse(JSON.stringify(S.tape)); assert.deepEqual(tape, S.tape, 'a tape is made of plain numbers and words'); const R = replay({ ...o, size: { p: 1.03, f: 9 } }, tape); assert.ok(R.over); assert.deepEqual(sum(R), sum(S)); orders += tape.length; for (const [, c] of tape) kinds.add(c.k); assert.deepEqual(R.tape, S.tape, 'and it writes the same tape');
  }
  assert.ok(orders > 200, `${orders}`); for (const k of ['punch', 'side', 'guard', 'move', 'special']) assert.ok(kinds.has(k), [...kinds].join());
});
test('a tape that has been touched gives another result, and rubbish on it is left out', () => {
  const o = { level: 1, seed: 8, player: ALL, size: { p: 1 } }, S = start(o); run(S, human(S, PEOPLE.campione, 8)); const T = S.tape;
  assert.notDeepEqual(sum(replay(o, T.slice(0, T.length >> 1))), sum(S)); assert.notDeepEqual(sum(replay({ ...o, seed: 9 }, T)), sum(S));
  const odd = [...T.slice(0, 10), [T[10][0], { k: 'win' }], [T[10][0], { k: 'punch', type: 'hammer', side: 'X' }], [T[10][0], null], ...T.slice(10)]; assert.deepEqual(sum(replay(o, odd)), sum(S)); assert.ok(replay(o, []).over, 'an empty tape ends too');
});
test('pictures that come late or in bunches change nothing: only the ticks count', () => {
  const o = { level: 2, seed: 6, player: ALL, size: { p: 1 } }, S = start(o); run(S, human(S, PEOPLE.bravo, 6)); const T = S.tape, r = rng(5);
  for (const beat of [() => 1 / 60, () => 1 / 30, () => 0.004 + 0.09 * r()]) { // the orders are given again between two pictures, when their tick has come
    const D = start(o); let i = 0; while (!D.over) { let dt = beat(); while (dt > 0) { while (i < T.length && T[i][0] <= D.m.ticks) { const c = T[i++][1]; c.k === 'move' ? D.m.move(c.r, c.f) : c.k === 'guard' ? D.m.guard(c.on, c.low) : D.m.ask(c); } const h = Math.min(dt, F * 0.999); D.step(h); dt -= h; } } assert.deepEqual(sum(D), sum(S));
  }
  const a = start(o), b = start(o); for (let i = 0; i < 2400; i++) a.step(F); for (let t = 0; t < 2400;) { const n = 1 + Math.floor(r() * 9); b.step(Math.min(n, 2400 - t) * F + 1e-12); t += n; } assert.equal(a.m.ticks >= b.m.ticks - 1 && a.m.ticks <= b.m.ticks + 1, true);
});
test('the rules know nothing of clocks, of chance and of pictures; the gym, the tests and the server build it the same way', () => {
  const src = readFileSync(new URL('../web/src/sparring.js', import.meta.url), 'utf8'); assert.ok(!/Math\.random|Date\.|performance\.|from 'three'|document\.|window\./.test(src)); assert.ok(exercise('spar', { level: 1, seed: 2, player: { id: 'p_nino', ...BODY }, size: SIZE }) instanceof Sparring); assert.ok(start().y instanceof Tally);
});

test('the round of sparring answers to everything that a fight answers to: the gesture of the special moves, the line that names them, the camera', () => {
  const src = (f) => readFileSync(new URL(`../web/src/${f}.js`, import.meta.url), 'utf8'), main = src('main'), hud = src('hud'), ui = src('ui');
  assert.match(main, /thumbs\.full = !!sp && !!\(this\.gym\.ring \|\| /, 'the gesture'); assert.match(main, /input\.roam = !!this\.round && /, 'the camera'); assert.match(main, /get round\(\) \{ return this\.bout \|\| this\.gym\.ring; \}/);
  assert.match(hud, /game\.kind === 'spar'\) this\.moves\(\)/, 'the line'); assert.match(ui, /kind !== 'drill' \? btn\('camPage'/, 'the camera in the pause');
});
