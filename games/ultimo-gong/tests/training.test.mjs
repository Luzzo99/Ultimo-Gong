// What a training leaves: the experience, the boxer who trains, the notebook, the last two prizes, and saves from before all this.
// Run: node --test tests/training.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, Career, DRILLS, isFree, item, PAGES, PRIZES, repair, VERSION } from '../web/src/career.js';
import { KINDS, LEVELS, TRAINS } from '../web/src/games.js';
import { ALL, foe, FOES } from '../web/src/roster.js';
import { corner, CRAFT, DRILL_SKILLS, GYM_CAP, GYM_FREE, gymXp, roofOf, shares, START, STATS } from '../web/src/stats.js';
import { card, stop } from '../web/src/world.js';
import { T } from '../web/src/text.js';

const memory = (raw) => { const kept = []; let now = raw && structuredClone(raw); return { kept, read: () => now, write: (s) => { now = structuredClone(s); }, backup: (r) => kept.push(structuredClone(r)) }; };
const born = (o = {}) => new Career(memory({ v: 2, id: 'p_nino', name: 'Nino', ...o }));
const work = (kind, o = {}) => ({ kind, level: 0, points: 3000, score: 70, stars: 0, ...o });
const fight = (i = 0) => ({ winner: 'p', how: i % 2 ? 'PUNTI' : 'KO', round: 2, time: 20, left: 0.6, tally: { thrown: 60, landed: 32, power: 10, dodged: 10, parried: 4, blocked: 8, countered: 5, combos: 4, loaded: 2, downsGiven: 1, downsTaken: 0, taken: 90, rounds: 3 } });
/** A whole career, everything won the first time, with so many trainings after each fight. */
function career(per, score) {
  const c = born(); let ring = 0, gym = 0, fights = 0, i = 0;
  for (; fights < 200; fights++) {
    const g = c.goal; if (!g) break; if (c.s.at !== g.zone) c.travel(g.zone); const r = fight(fights), o = g.stop ? c.settleStop(card(g.stop, c.s.cup?.id === g.stop.id ? c.s.cup.step : 0), r) : c.settle(g.foe, r); ring += o.growth.xp;
    for (let n = 0; n < per; n++) { c.s.sessions = 1; const k = DRILLS[i++ % 7]; gym += c.train(work(k, { score, level: Math.min(c.top(k), Math.floor(i / 9)), stars: i % 3 ? 3 : 1 })).growth.xp; }
  }
  return { c, ring, gym, fights };
}

test('experience: ten to thirty-five for a session, by the work and the level, a little less as he grows', () => {
  assert.equal(gymXp({ score: 0, level: 4 }).xp, 0, 'nothing done, nothing learned'); assert.equal(gymXp({ score: 20, level: 0 }).xp, 13); assert.equal(gymXp({ score: 100, level: LEVELS - 1 }).xp, 35);
  for (let lv = 0; lv < 40; lv++) for (let l = 0; l < LEVELS; l++) for (let s = 20; s <= 100; s += 10) { const x = gymXp({ score: s, level: l, lv }), next = gymXp({ score: s, level: l, lv: lv + 1 }); assert.ok(x.xp >= 5 && x.xp <= 35 && next.xp <= x.xp && !x.thin, `${lv} ${l} ${s}: ${x.xp}`); }
  assert.ok(gymXp({ score: 80, level: 2, lv: 1 }).xp >= 0.9 * gymXp({ score: 80, level: 2 }).xp, 'a little, not all at once');
  const c = born({ sessions: 1 }), a = c.train(work('bag', { score: 80 })), b = c.train(work('bag', { score: 80 }));
  assert.ok(a.session && a.growth.xp === 24 && c.record('me').xp === 24 && c.record('me').gym === 24); assert.equal(b.growth, null, 'a free practice gives none'); assert.equal(c.record('me').xp, 24);
  assert.equal(a.was.into + a.growth.xp, a.now.into); for (const k of KINDS) assert.ok(born({ sessions: 1 }).train(work(k)).growth.xp >= 10, k);
});

test('the ring stays the way to grow: over a whole career, two trainings for each opponent bring less than thirty per cent of what the fights do', () => {
  for (const score of [50, 75, 100]) { const { ring, gym, fights } = career(2, score); assert.ok(fights > 55, `${fights}`); assert.ok(gym / ring < 0.3 && gym / ring > 0.12, `work ${score}: ${gym} from the gym, ${ring} from the ring, ${(gym / ring * 100).toFixed(1)}%`); }
  const many = career(7, 75); assert.ok(many.gym < many.ring * 0.5, `even with seven for each: ${many.gym} and ${many.ring}`);
});

test('the four old qualities grow exactly as they did before', () => { // these numbers come from the version without experience in the gym
  const had = ['bag', 'ball', 'dodge', 'rope', 'mitts', 'feet', 'block'], c = born({ sessions: 21 }); for (let i = 0; i < 21; i++) c.train({ kind: had[i % 7], level: i % 5, points: 1000 * i, score: 40 + i * 2, stars: i % 8 });
  assert.deepEqual(c.s.stats, { power: 6.48, speed: 6.59, wind: 5.25, chin: 5.13 }); assert.equal(c.s.purse, 524, 'a star pays 0.8 of what it did (655), because the exercises are eleven and no longer seven');
});

test('the gym alone makes nobody a champion, however long he stays in it', () => {
  for (const id of ['me', 'bullone', 'cemento']) {
    const c = born({ beaten: ['bullone', 'metronomo', 'gru', 'volpe', 'tamburo', 'cemento'] }); assert.ok(c.coach(id)); let last = 0; for (let i = 0; i < 900; i++) { c.s.sessions = 1; last = c.train(work(DRILLS[i % DRILLS.length], { level: 4, score: 100 })).growth.xp; }
    const b = c.boxer(id), r = c.record(id); for (const k of STATS) assert.ok(b.stats[k] <= b.roof[k] + 1e-9, `${id} ${k} ${b.stats[k]} over ${b.roof[k]}`); assert.ok(b.overall >= Math.round(STATS.reduce((a, k) => a + b.roof[k], 0) / 10) - 2, 'and it does give all it has');
    assert.ok(r.xp < 9 * GYM_FREE && last <= 3, `${id}: ${r.xp}, the last one ${last}`);
    // the levels that found no room wait for a fight, and are paid there, whole
    assert.ok(r.lv < b.level, `${id} ${r.lv} ${b.level}`); const owed = c.train({ ...work('bag'), stars: 0 }); assert.equal(owed.growth, null); const g = c.earn(id, fight(), fight().tally, foe('cemento'), true); assert.equal(g.up, g.level - r.lv + g.up); assert.equal(c.record(id).lv, c.boxer(id).level); assert.equal(Object.values(g.gains).reduce((x, y) => x + y, 0), 3 * g.up);
  }
});

test('what an exercise teaches a boxer of the roster is all of it: the old qualities and the finer stats, in shares', () => {
  for (const k of KINDS) { const w = shares(k); assert.ok(Math.abs(Object.values(w).reduce((a, b) => a + b, 0) - 1) < 1e-9, k); const want = new Set([...Object.keys(TRAINS[k]).flatMap((q) => (q === 'wind' ? ['stamina', 'recovery'] : [q])), ...Object.keys(DRILL_SKILLS[k])]); assert.deepEqual(new Set(Object.keys(w)), want, k); }
  assert.equal(new Set(KINDS.slice(0, 7).flatMap((k) => Object.keys(shares(k)))).size, 10, 'the first seven train everything');
  assert.ok(shares('bag').power > 0.5 && shares('fast').speed > 0.5 && shares('ball').accuracy === Math.max(...Object.values(shares('ball'))) && shares('run').stamina > 0.3 && shares('dodge').evasion > 0.4 && shares('spar').defense + shares('spar').technique > 0.7);
});

test('anybody he can use may train: he grows, the stars and the money are the player’s', () => {
  const c = born({ beaten: ['bullone', 'metronomo'], won: ['it-roma'], sessions: 3, stats: { power: 2, speed: 2, wind: 2, chin: 2 } });
  assert.deepEqual(c.usable.map((f) => f.id), ['bullone', 'metronomo', 'sampietrino']); assert.equal(c.pupil, 'me'); assert.equal(c.trainee.key, 'me');
  for (const no of ['gru', 'nobody', 'toString', '', null]) assert.equal(c.coach(no), false, `${no}`); assert.ok(c.coach('bullone')); assert.equal(c.pupil, 'bullone'); assert.equal(c.trainee.key, 'bullone'); assert.deepEqual(c.trainee.spec, c.playAs('bullone').spec); assert.equal(c.trainee.south, !!foe('bullone').south);
  const own = structuredClone([c.s.stats, c.boxer('me').stats]), out = c.train(work('spar', { stars: 1, score: 80, level: 0 }));
  assert.equal(out.who, 'bullone'); assert.deepEqual([c.s.stats, c.boxer('me').stats], own, 'the player’s own boxer has not moved'); assert.deepEqual(out.gains, {}); assert.equal(c.s.sessions, 2, 'the sessions are the same for all');
  for (const k of STATS) assert.equal(out.now.stats[k] > out.was.stats[k], k in shares('spar'), k); assert.equal(c.stars('spar'), 1); assert.ok(out.purse > 0 && c.s.purse === out.purse && out.opened === 1);
  assert.equal(c.s.boxers.bullone.xp, out.growth.xp); assert.equal(c.s.boxers.me, undefined); assert.ok(new Career(memory(c.s)).pupil === 'bullone', 'and it is remembered');
  const before = out.now.stats, free = born({ beaten: ['bullone'], pupil: 'bullone' }).train(work('bag', { stars: 2 })); assert.deepEqual(free.now.stats, free.was.stats, 'nothing without a session'); assert.ok(before);
  const first = born({ beaten: ['bullone'], pupil: 'bullone' }).train(work('bag', { stars: 1 })); assert.ok(first.now.stats.power > first.was.stats.power && first.growth === null, 'but a level passed always leaves something');
});

test('in the gym a boxer of the roster gets half of the way to his limit, step by step; the rest is learned fighting', () => {
  for (const f of ALL) { const { base, cap } = corner(f), roof = roofOf(base, cap, false); for (const k of STATS) assert.ok(roof[k] >= base[k] && Math.abs(roof[k] - (base[k] + cap[k]) / 2) < 1e-9, `${f.id} ${k}`); }
  const me = roofOf({}, {}, true); assert.ok(CRAFT.every((k) => me[k] === GYM_CAP) && me.power === START + 50);
  const c = born({ beaten: ['bullone'], pupil: 'bullone' }), start = c.boxer('bullone'), at = []; for (let i = 1; i <= 80; i++) { c.s.sessions = 1; const r = c.train(work(DRILLS[i % 7], { score: 80, level: 1 })); const moved = STATS.reduce((a, k) => a + r.now.stats[k] - r.was.stats[k], 0); assert.ok(moved < 7 + 3 * r.growth.up, `${i}: ${moved}`); at.push(r.now.overall - start.overall); }
  assert.ok(at[0] <= 1 && at[9] >= 2 && at[9] <= 6 && at[79] >= 12 && at[79] <= 18, `after 1, 10 and 80: ${at[0]} ${at[9]} ${at[79]}`);
  const top = c.boxer('bullone'); for (let i = 0; i < 60; i++) c.earn('bullone', fight(i), fight().tally, foe('cemento'), true); assert.ok(c.boxer('bullone').overall >= top.overall + 2 && STATS.some((k) => c.boxer('bullone').stats[k] > start.roof[k] + 1), 'the ring takes him further');
});

test('the notebook: the last thirty, small, and what they add up to', () => {
  const c = born({ beaten: ['bullone'] }); c.train(work('bag', { day: 20261224 })); assert.deepEqual(c.s.log, [], 'a practice that has left nothing is not worth a line');
  for (let i = 0; i < 40; i++) { c.s.sessions = 1; if (i === 35) c.coach('bullone'); c.train(work(DRILLS[i % 11], { level: i % 5, score: 60 + i, stars: 3, day: 20261100 + (i % 30) + 1 })); }
  assert.equal(c.s.log.length, PAGES); assert.ok(JSON.stringify(c.s.log).length < 4500, `${JSON.stringify(c.s.log).length} letters`); assert.deepEqual(repair(c.s).log, c.s.log);
  const N = c.notebook(), last = N.rows[0]; assert.equal(N.rows.length, PAGES); assert.equal(N.n, 5); assert.deepEqual([last.who, last.kind, last.level, last.score, last.stars, last.day], ['bullone', DRILLS[39 % 11], 4, 99, 2, 20261110]);
  assert.equal(N.xp, N.rows.slice(0, 5).reduce((a, x) => a + x.xp, 0)); for (const k of STATS) assert.ok(Math.abs(N.sum[k] - N.rows.slice(0, 5).reduce((a, x) => a + (x.up[k] || 0), 0)) < 0.051, k); assert.equal(c.notebook('me').n, PAGES - 5); assert.equal(born().notebook().n, 0);
  // the day is a note: nothing depends on it
  const run = (day) => { const x = born({ sessions: 9, born: 5 }); for (let i = 0; i < 12; i++) x.train(work(DRILLS[i % 11], { stars: i % 8, day })); const { log, ...s } = x.s; return [JSON.stringify(s), log.map((l) => l.slice(1))]; }; assert.deepEqual(run(20261224), run(0));
});

test('rubbish in the save: the pupil, the notebook and the experience of the gym', () => {
  for (const pupil of ['gru', 'nobody', 7, null, '__proto__', {}]) assert.equal(repair({ v: 2, id: 'p_nino', beaten: ['bullone'], pupil }).pupil, 'me', `${pupil}`);
  assert.equal(repair({ v: 2, beaten: ['bullone'], pupil: 'bullone' }).pupil, 'bullone'); assert.equal(repair({ v: 2, beaten: ['bullone', 'metronomo', 'gru', 'volpe', 'tamburo', 'cemento'], won: ['eu-bout'], pupil: 'mistral' }).pupil, 'mistral', 'also who has been beaten around the world');
  assert.equal(repair({ v: 2, won: ['eu-bout'], pupil: 'mistral' }).pupil, 'me', 'a stop that was not open does not count');
  const good = [20261224, 'me', 'bag', 1, 70, 2, 20, { power: 1.2 }], log = [good, 'x', null, [], [1, 'me', 'nope'], [1, 'nobody', 'bag'], [NaN, 'bullone', 'run', 99, -4, 9, 1e9, { stamina: '2.04', nope: 3, power: -1, chin: 1e9 }], [20261399, 'me', 'rope', 0, 50, 0, 0, null]];
  assert.deepEqual(repair({ v: 2, log }).log, [good, [0, 'bullone', 'run', LEVELS - 1, 0, 3, 999, { stamina: 2 }], [0, 'me', 'rope', 0, 50, 0, 0, {}]]); assert.equal(repair({ v: 2, log: Array(500).fill(good) }).log.length, PAGES); for (const bad of ['x', 7, {}, null]) assert.deepEqual(repair({ v: 2, log: bad }).log, []);
  const r = repair({ v: 2, boxers: { me: { xp: 100, gym: 1e9 }, bullone: { xp: 50, gym: -4 } } }).boxers; assert.equal(r.me.gym, 100, 'never more than all of it'); assert.ok(!('gym' in r.bullone));
});

/** What he had he still has and still wears; all that has come since is what nobody pays for or what the fights already won have earned, and in the new places the plain thing. */
function kept(now, old) {
  for (const id of old.own) assert.ok(now.own.includes(id), id); for (const id of now.own) assert.ok(old.own.includes(id) || isFree(item(id)) || item(id).wins <= old.rec.w, `${id} was given away`);
  for (const k in now.gear) assert.equal(now.gear[k], old.gear[k] || BASE[k], k);
}

test('a save from before opens unchanged: nothing is lost, nothing moves, and it is set aside once', () => {
  const old = { v: 2, name: 'Nino Ferraro', id: 'p_nino', south: true, stats: { power: 4.31, speed: 2.9, wind: 3.07, chin: 1.55 }, purse: 2310, own: ['g_base', 't_base', 'b_base', 'g_molo', 'g_ada'], gear: { gloves: 'g_molo', shorts: 't_base', boots: 'b_base' }, beaten: ['bullone', 'metronomo', 'gru', 'volpe'], rec: { w: 9, l: 2, d: 1, ko: 5 }, sessions: 3, combos: { 'Uno-Due': 14 }, best: { bag: 88, dodge: 61 }, gym: { bag: [[14200, 7], [15100, 1]], dodge: [[2500, 3]], rope: [[4000, 7]], feet: [[9000, 6], [0, 0]] },
    lesson: true, swipe: true, flow: true, dual: true, advice: 4, crowned: false, fights: 12, set: { ...repair({}).set, level: 2, music: 0.3 }, mine: [{ n: 1, seq: ['straight L', 'hook R', 'body L'] }, null, null], finish: '', won: ['it-roma'], cup: null, at: 'italia', boxers: { me: { xp: 1180, lv: 4, pts: { technique: 5.57, evasion: 4, accuracy: 3, chin: 0.02 }, use: { evasion: 12.5 } }, bullone: { xp: 260, lv: 1, pts: { power: 2, chin: 1 }, use: { speed: 3 } } }, born: 1700000000000, n: 91, after: 0 };
  const store = memory(old), c = new Career(store); for (const k in old) if (!['v', 'own', 'gear'].includes(k)) assert.deepEqual(c.s[k], old[k], k); kept(c.s, old); assert.equal(VERSION, 3); assert.deepEqual(store.kept, [old]); assert.deepEqual([c.s.pupil, c.s.log], ['me', []]);
  assert.deepEqual(Object.keys(c.s).filter((k) => !(k in old)), ['gems', 'eco', 'paid', 'fight', 'told', 'halves', 'deck', 'book', 'season', 'act', 'pupil', 'log']); assert.deepEqual([c.s.told, c.s.deck], [false, {}]); assert.deepEqual(repair(c.s), c.s); assert.equal(c.boxer().level, 4); const r = c.train(work('bag', { score: 90 })); assert.ok(r.growth.xp > 10 && c.s.boxers.me.gym === r.growth.xp && c.s.boxers.me.xp === 1180 + r.growth.xp); assert.deepEqual(repair(c.s), c.s, 'and what is written now is read back as it is'); new Career(store); assert.equal(store.kept.length, 1, 'only once');
});

test('two more prizes, further up, and no stronger than the Maestro by more than a hair', () => {
  assert.equal(PRIZES.length, 6); assert.deepEqual(PRIZES.map((p) => p.stars), [12, 30, 55, 85, 110, 145]); assert.ok(PRIZES.at(-1).stars <= DRILLS.length * LEVELS * 3);
  const unit = { power: 0.05, speed: 0.02, chin: 0.05, grit: 0.1, guard: 8, hp: 10, stamina: 10 }, worth = (g) => Object.entries(g.perks).reduce((a, [k, v]) => a + v / unit[k], 0), M = worth(item('g_maestro')); // in pieces of gear with one effect, as they are on sale
  for (const p of PRIZES.slice(4)) assert.ok(worth(p) > M * 0.8 && worth(p) < M * 1.05, `${p.name}: ${worth(p).toFixed(2)} and ${M}`);
  const gym = Object.fromEntries(DRILLS.slice(0, 8).map((k) => [k, Array(LEVELS).fill([9, 7])])), s = repair({ v: 2, id: 'p_nino', gym }); assert.ok(s.own.includes('t_catena') && !s.own.includes('b_luci'), 'who already has the stars finds the prize'); const c = new Career(memory({ v: 2, id: 'p_nino', gym })); assert.equal(c.prize.id, 'b_luci'); assert.equal(c.shelf('boots').find((g) => g.id === 'b_luci').left, 145 - 120);
});

test('the words: plain, and nothing that the glass does not have', () => {
  const words = JSON.stringify([T.pupil, T.book, T.growth], (k, v) => (typeof v === 'function' ? [v(1), v(3), v('Nino')] : v)); assert.ok(!/abbass|levett|\bleva\b|frecc|scudo|joystick|medaglion|\btast/i.test(words)); assert.ok(!/[a-zàèéìòù]'/i.test(words), 'curly apostrophes'); assert.equal(T.book.months.length, 12);
  assert.ok(stop('it-roma'));
});

test('an exercise left to run by itself teaches nothing, to nobody, and a little work teaches a little', () => {
  for (const who of ['me', 'bullone']) {
    const get = (score) => { const c = born({ sessions: 3, beaten: ['bullone', 'metronomo'] }); c.s.pupil = who; const r = c.train({ kind: 'circuit', level: 0, points: 0, score, stars: 0 }); return { r, up: STATS.reduce((a, k) => a + r.now.stats[k] - r.was.stats[k], 0) }; };
    const none = get(0), some = get(10), work = get(20); assert.equal(none.up, 0); assert.equal(none.r.growth.xp, 0); assert.equal(none.r.session, true, 'the session has been spent'); assert.ok(some.up > 0 && some.up < work.up * 0.6, `${some.up} ${work.up}`); assert.ok(some.r.growth.xp < work.r.growth.xp);
  }
});
