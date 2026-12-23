// The ten stats, the ranks, the combinations and the growth of whoever is played (stats.js), and the save that keeps them.
// Run: node --test tests/stats.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL, foe } from '../web/src/roster.js';
import { COMBOS, DT, Match, playerSpec } from '../web/src/sim.js';
import { BLANK, corner, CRAFT, current, engine, fightXp, grow, GYM_CAP, levelOfXp, mine, overall, POINTS, rankOf, recipe, spread, START, STATS, STYLE_PERKS, tallyOf, tierOf, TIERS, work, xpFor } from '../web/src/stats.js';
import { browserStore, Career, repair, VERSION } from '../web/src/career.js';
import { T } from '../web/src/text.js';

const flat = (v = START) => Object.fromEntries(STATS.map((k) => [k, v]));
/** A man who stands there: no guard, no answers, no end of health. */
const still = () => ({ ...structuredClone(foe('bullone')), gap: [1e6, 1e6], hp: 5000, chin: 50, guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 }, feet: { ...foe('bullone').feet, range: 1.3, press: 0, circ: 0, out: 0, moves: {} } });
const match = (stats, more = {}, against = still(), recipes = []) => { const m = new Match({ player: engine(stats, {}, recipes), foe: against, seed: 3, assist: false, ...more }); m.start(); m.ai.wait = 1e9; return m; };
const run = (m, t, seen = []) => { for (let i = 0; i < t / DT; i++) { m.step(); seen.push(...m.drain()); } return seen; };
/** One punch thrown from a given distance; what it did. */
const one = (stats, d, type = 'straight', side = 'L') => { const m = match(stats); m.stand(d); m.punch(type, side); const ev = run(m, 0.8); return { m, hit: ev.find((e) => e.ev === 'hit' && e.who === 'f'), ev }; };
const memory = (raw) => { const kept = []; let now = raw && structuredClone(raw); return { kept, read: () => now, write: (s) => { now = structuredClone(s); }, backup: (r) => kept.push(structuredClone(r)) }; };

test('ranks: everybody starts in your corner below what he can become, the strongest at three quarters', () => {
  assert.deepEqual(TIERS.map((t) => t.id), ['rookie', 'amateur', 'pro', 'elite', 'legend', 'mythic']); assert.equal(Math.max(...TIERS.map((t) => t.start)), 75); assert.equal(Math.max(...TIERS.map((t) => t.max)), 100);
  for (const t of TIERS) assert.ok(ALL.filter((f) => tierOf(f) === t).length >= 3, t.id);
  for (const f of ALL) {
    const { base, cap } = corner(f), t = tierOf(f);
    for (const k of STATS) { assert.ok(Number.isInteger(base[k]) && base[k] >= 25 && base[k] <= 95, `${f.id} ${k} ${base[k]}`); assert.ok(cap[k] >= base[k] && cap[k] <= 100); assert.equal(cap[k], Math.min(100, base[k] + t.max - t.start)); }
    assert.ok(Math.abs(overall(base) - t.start) <= 1, `${f.id} starts at ${overall(base)}, his rank at ${t.start}`); assert.ok(overall(base) <= 76, `${f.id}: nobody can be had near his limit`); assert.ok(overall(cap) <= t.max + 1);
    assert.ok(Math.max(...Object.values(base)) - Math.min(...Object.values(base)) >= 8, `${f.id} is good at some things and not at others`);
  }
  assert.equal(tierOf(foe('bullone')).id, 'rookie'); assert.equal(tierOf(foe('baobab')).id, 'mythic');
  assert.equal(rankOf(40).id, 'rookie'); assert.equal(rankOf(60).id, 'pro'); assert.equal(rankOf(90).id, 'mythic');
});

test('a style gives as much as it takes', () => {
  for (const [style, p] of Object.entries(STYLE_PERKS)) { assert.equal(Object.values(p).reduce((a, b) => a + b, 0), 0, style); if (style !== 'completo') assert.ok(Object.values(p).some((v) => v > 0) && Object.values(p).some((v) => v < 0), style); }
  assert.deepEqual(Object.keys(STYLE_PERKS).sort(), [...new Set(ALL.map((f) => f.style))].sort());
});

test('the boxer of the first day is the one the career has always had', () => {
  for (const q of [{ power: 0, speed: 0, wind: 0, chin: 0 }, { power: 3.37, speed: 2.5, wind: 4.2, chin: 6 }, { power: 10, speed: 10, wind: 10, chin: 10 }]) {
    const perks = { power: 0.08, hp: 6, guard: 4 }, was = playerSpec(q, perks), now = engine(mine(q).base, perks);
    for (const k in was) assert.ok(Math.abs(now[k] - was[k]) < 1e-9, `${k}: ${now[k]} for ${was[k]}`);
    assert.deepEqual([now.aim, now.cost, now.combo, now.leak, now.slip, now.window, now.dodge, now.steady], [0, 1, 1, 1, 1, 1, 1, 1]);
  }
  assert.equal(overall(mine({ power: 0, speed: 0, wind: 0, chin: 0 }).base), START);
});

test('each of the ten changes something in the ring', () => {
  const top = (k) => ({ ...flat(), [k]: 100 });
  // power: the same punch takes more
  assert.ok(one(top('power'), 1.3).hit.dmg > one(flat(), 1.3).hit.dmg * 1.5);
  // speed: it gets there sooner
  { const a = match(flat()), b = match(top('speed')); for (const m of [a, b]) { m.punch('straight', 'L'); run(m, 0.05); } assert.ok(b.p.act.hit < a.p.act.hit * 0.85); }
  // accuracy: the punch can still be corrected a little later, so a man who steps aside is caught more often
  {
    const caught = (s) => { let n = 0; for (let k = 0; k < 40; k++) { const m = match(s); m.stand(1.3); m.punch('straight', 'L'); m.step(); const at = m.p.act.hit * (k / 40); let done = false, hit = false; for (let i = 0; i < 120; i++) { if (!done && m.p.act && m.p.act.t >= at) { done = true; m.dodge(m.f, 'side', k % 2 ? 1 : -1); } m.step(); hit ||= m.drain().some((e) => e.ev === 'hit' && e.who === 'f'); } n += hit; } return n; };
    const a = caught(flat()), b = caught(top('accuracy')); assert.ok(b >= a + 3, `${b} of 40 against ${a}`);
  }
  // technique: the punch takes less breath
  { const a = one(flat(), 3, 'hook').m, b = one(top('technique'), 3, 'hook').m; assert.ok(a.p.stMax === b.p.stMax && b.p.st > a.p.st + 1); }
  // defense: the gloves let less through
  { const lost = (s) => { const m = match(s); m.stand(1.3); m.guard(true); run(m, 0.5); const hp = m.p.hp; m.throwPunch(m.f, 'hook', 'L', { tell: 0.4 }); const ev = run(m, 0.8); assert.ok(ev.some((e) => e.ev === 'block'), 'the hook meets the gloves'); return hp - m.p.hp; }; assert.ok(lost(top('defense')) < lost(flat()) * 0.9); }
  // evasion: the head goes farther, and the step costs less
  { const a = match(flat()), b = match(top('evasion')); for (const m of [a, b]) { m.evade(1); run(m, 0.14); } assert.ok(b.p.head[0] > a.p.head[0] * 1.07 && b.p.st > a.p.st); }
  // stamina and recovery
  assert.ok(match(top('stamina')).p.stMax > match(flat()).p.stMax * 1.5);
  { const back = (s) => { const m = match(s); m.p.st = 20; run(m, 2); return m.p.st - 20; }; assert.ok(back(top('recovery')) > back(flat()) * 1.3); }
  // balance: a punch into the air throws you less
  { const left = (s) => { const m = match(s); m.stand(3); m.punch('hook', 'R'); let low = 1; for (let i = 0; i < 90; i++) { m.step(); m.drain(); low = Math.min(low, m.p.bal); } return low; }; assert.ok(left(top('balance')) > left(flat()) + 0.035, `${left(top('balance'))} against ${left(flat())}`); }
  // chin: more health and a harder head
  { const a = match(flat()).p, b = match(top('chin')).p; assert.ok(b.max > a.max + 50 && b.chin > a.chin * 1.5); }
});

test('everybody has a combination of his own, and it can be thrown', () => {
  const known = new Set(COMBOS.map((c) => c.seq.join()));
  for (const f of ALL) {
    const r = recipe(f);
    assert.ok(r.name === f.sig.name && r.seq.length >= 2 && r.seq.length <= 4 && !known.has(r.seq.join()), `${f.id}: ${r.seq}`); assert.ok(r.seq.every((x) => /^(straight|hook|upper|body) [LR]$/.test(x)), `${f.id}: ${r.seq}`); assert.ok(r.bonus > 1.2 && r.bonus <= 1.6);
  }
  assert.deepEqual(recipe(foe('gru')), recipe(foe('gru')));
  // thrown to the end it is called by its name, and the last punch is worth more than the same series without it
  for (const id of ['bullone', 'metronomo', 'baobab', 'falco']) {
    const r = recipe(foe(id)), throwAll = (recipes) => {
      const m = match(flat(60), { playerSouth: !!foe(id).south }, still(), recipes); m.stand(1.3); let last = null;
      for (const x of r.seq) {
        const [type, side] = x.split(' '), own = foe(id).south ? (side === 'L' ? 'R' : 'L') : side;
        if (m.gap > 1.35) m.stand(1.3); m.punch(type, own);
        let got = null; for (let i = 0; i < 90 && !got; i++) { m.step(); got = m.drain().find((e) => e.ev === 'hit' && e.who === 'f') || null; }
        assert.ok(got, `${id}: ${x} lands`); last = got;
      }
      return last;
    };
    const with1 = throwAll([r]), without = throwAll([]);
    assert.equal(with1.combo, r.name, id); assert.ok(with1.dmg > without.dmg * 1.1, `${id}: ${with1.dmg} against ${without.dmg}`);
  }
});

test('experience: something always, more for winning and for daring', () => {
  const xp = (o) => fightXp({ winner: 'p', how: 'PUNTI', opp: 60, me: 60, ...o });
  assert.equal(xp({}), 100); assert.equal(xp({ how: 'KO' }), 125); assert.equal(xp({ winner: 'f' }), 50); assert.equal(xp({ winner: null }), 70); assert.equal(xp({ free: true }), 50);
  assert.ok(xp({ opp: 80 }) > 100 && xp({ opp: 40 }) < 100 && xp({ opp: 999 }) === 200 && xp({ opp: 1 }) === 40);
  assert.equal(xpFor(0), 0); for (let n = 1; n < 80; n++) { assert.ok(xpFor(n) - xpFor(n - 1) === 200 + 60 * (n - 1)); assert.equal(levelOfXp(xpFor(n)), n); assert.equal(levelOfXp(xpFor(n) - 1), n - 1); }
});

test('a level brings three points, where the work was, never past the limit', () => {
  const work1 = work({ thrown: 30, landed: 12, power: 4, dodged: 30, parried: 0, blocked: 2, countered: 1, combos: 0, loaded: 0, downsGiven: 0, downsTaken: 0, taken: 20, rounds: 2 });
  const rec = structuredClone(BLANK), { base, cap } = mine({ power: 0, speed: 0, wind: 0, chin: 0 });
  const out = grow(rec, 500, work1, base, cap);
  assert.equal(out.level, 2); assert.equal(out.up, 2); assert.equal(Object.values(out.gains).reduce((a, b) => a + b, 0), 2 * POINTS);
  assert.ok(out.gains.evasion >= Math.max(...Object.values(out.gains)), 'a dodger gets better at dodging'); assert.deepEqual(rec.use, {}); assert.equal(rec.lv, 2);
  assert.equal(grow(rec, 5, work1, base, cap).up, 0); assert.ok(Object.keys(rec.use).length, 'kept for the next level');
  const full = { xp: 0, lv: 0, pts: Object.fromEntries(STATS.map((k) => [k, 100])), use: {} };
  assert.deepEqual(grow(full, 5000, work1, base, cap).gains, {}); for (const k of STATS) assert.equal(current(base, cap, full.pts)[k], 100);
  assert.deepEqual(spread(6, { power: 3, speed: 1 }, { ...flat(0), power: 2, speed: 3, chin: 1 }), { power: 2, speed: 3, chin: 1 }, 'what is full passes on');
});

const KO = { winner: 'p', how: 'KO', tally: { thrown: 40, landed: 25, power: 10, dodged: 8, parried: 2, blocked: 6, countered: 4, combos: 2, loaded: 1, downsGiven: 2, downsTaken: 0, taken: 40, rounds: 2 } };
test('the career: whoever is played grows, and a thrown towel brings nothing', () => {
  const store = memory(), c = new Career(store); c.begin({ id: 'p_nino', name: 'Nino', south: false });
  const a = c.settle(foe('bullone'), KO);
  assert.ok(a.growth.xp > 100 && a.growth.id === 'me' && a.growth.after >= a.growth.before && a.growth.up === 0, 'one fight is not yet a level');
  assert.equal(store.read().boxers.me.xp, a.growth.xp, 'and it is saved');
  const two = c.settle(foe('metronomo'), KO); assert.ok(two.growth.up === 1 && c.boxer().level === 1); assert.ok(Object.keys(two.growth.gains).every((k) => CRAFT.includes(k)), `fights teach your own boxer the craft: ${Object.keys(two.growth.gains)}`); assert.equal(Object.values(two.growth.gains).reduce((x, y) => x + y, 0), POINTS);
  const xpNow = c.record('me').xp, b = c.settle(foe('sampietrino'), { ...KO, winner: 'f', how: 'TKO', forfeit: true }); assert.equal(b.growth, undefined); assert.equal(c.record('me').xp, xpNow);
  const before = { ...c.record('bullone') }, g = c.earn('bullone', KO, KO.tally, foe('bullone'), true); c.save();
  assert.ok(g.xp > 0 && g.xp < a.growth.xp && g.id === 'bullone', `${g.xp}`); assert.equal(before.xp, 0); assert.equal(c.boxer('bullone').into, g.xp - xpFor(c.boxer('bullone').level)); assert.equal(c.s.boxers.bullone.xp, g.xp);
  // the boxer in your corner is the grown one, with his own combination and none of your gear
  const me = c.playAs('bullone'); assert.equal(me.key, 'bullone'); assert.equal(me.spec.recipes[0].name, foe('bullone').sig.name); assert.deepEqual(me.perks, {}); assert.equal(c.player().key, 'me'); assert.equal(c.player().spec.recipes.length, 0);
});

test('the gym teaches the other stats too, up to a point', () => {
  const c = new Career(memory()); c.begin({ id: 'p_nino', name: 'Nino' }); c.s.sessions = 99;
  const a = c.train({ kind: 'dodge', level: 2, points: 5000, score: 80, stars: 1 }); assert.ok(a.skills.evasion > 0 && a.gains.chin > 0);
  for (let i = 0; i < 80; i++) { c.s.sessions = 1; c.train({ kind: 'dodge', level: 4, points: 9000, score: 100 }); }
  assert.ok(START + c.record('me').pts.evasion <= GYM_CAP + 1e-9 && c.boxer().stats.evasion > 60);
  c.s.sessions = 0; assert.deepEqual(c.train({ kind: 'dodge', level: 4, points: 1, score: 100 }).skills, {});
});

test('an older save is set aside untouched, and nothing of it is lost', () => {
  const old = { v: 1, id: 'p_nino', name: 'Nino', stats: { power: 3.2, speed: 2, wind: 1, chin: 4 }, purse: 1234, beaten: ['bullone', 'metronomo'], won: [], rec: { w: 2, l: 1, d: 0, ko: 1 }, sessions: 3, combos: { 'Uno-Due': 4 }, born: 5, n: 7 };
  const store = memory(old), c = new Career(store);
  assert.equal(c.s.v, VERSION); assert.deepEqual(c.s.stats, old.stats); assert.equal(c.s.purse, 1234); assert.deepEqual(c.s.beaten, old.beaten); assert.deepEqual(c.s.rec, old.rec); assert.equal(c.s.sessions, 3); assert.deepEqual(c.s.combos, old.combos); assert.deepEqual(c.s.boxers, {});
  assert.deepEqual(store.kept, [old], 'the old one is kept as it was'); c.s.purse += 1; c.save(); assert.equal(store.read().v, VERSION); new Career(store); assert.equal(store.kept.length, 1, 'once it has been written anew');
  // in the browser the copy goes under its own key, and is never written over
  { const box = new Map(); globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }; try { const st = browserStore(); st.backup(old); st.backup({ ...old, purse: 0 }); assert.deepEqual([...box.keys()], ['ultimo-gong-v1']); assert.equal(JSON.parse(box.get('ultimo-gong-v1')).purse, 1234); } finally { delete globalThis.localStorage; } }
  // the boxer in the ring is the same as the day before
  const was = playerSpec(old.stats, c.perks()), now = c.player().spec; for (const k in was) assert.ok(Math.abs(now[k] - was[k]) < 1e-9, k);
  // and what cannot be read is thrown away, not trusted
  const s = repair({ v: 2, boxers: { me: { xp: -5, lv: 99, pts: { power: 1e9, nope: 3 } }, bullone: 'x', nobody: { xp: 5 }, gru: { xp: 500, lv: 99, use: { speed: -1, chin: 2 } } } });
  assert.deepEqual(s.boxers.me, { xp: 0, lv: 0, pts: { power: 100 }, use: {} }); assert.deepEqual(Object.keys(s.boxers), ['me', 'gru']); assert.deepEqual(s.boxers.gru, { xp: 500, lv: levelOfXp(500), pts: {}, use: { chin: 2 } });
});

test('the words of the new pages', () => {
  assert.deepEqual(Object.keys(T.stats), STATS); assert.deepEqual(Object.keys(T.ranks), TIERS.map((t) => t.id));
  const m = match(flat()); run(m, 0.2); const t = tallyOf(m); assert.deepEqual([t.thrown, t.landed, t.rounds], [0, 0, 1]);
  assert.ok(!/abbass|levetta|frecc|scudo|joystick/i.test(JSON.stringify(T.growth) + JSON.stringify(T.stats)));
});
