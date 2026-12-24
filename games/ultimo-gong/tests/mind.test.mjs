// The head of every boxer: the plan he starts with, what being hurt or the cards do to him, what he learns of the player and what he
// does with it. Run: node --test tests/mind.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Brain } from '../web/src/brain.js';
import { Match, playerSpec } from '../web/src/sim.js';
import { ALL, FOES, foe } from '../web/src/roster.js';
import { READS, STYLES, TRAITS } from '../web/src/traits.js';
import { T } from '../web/src/text.js';
import { playMatch, SKILL } from './bots.mjs';
import { body } from './ladder.mjs';

const STARTS = ['study', 'rush', 'slow'], HURTS = ['rage', 'shell', 'flee', 'cold'], LEADS = ['coast', 'press'];
const tough = playerSpec({ power: 1, speed: 1, wind: 10, chin: 10 });
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/** The same boxer with another head. */
const with_ = (id, mind) => ({ ...foe(id), mind });
/** A match against somebody who does nothing: the bell, the walk to the middle, and then `set` decides how things stand. */
function quiet(f, set = () => {}, seed = 1) {
  const m = new Match({ player: tough, foe: f, seed, assist: false, rounds: 3 }); m.start();
  for (let i = 0; i < 180; i++) { m.step(); m.drain(); }
  set(m); return m;
}
/** What he does in `secs` seconds in front of somebody who does nothing and cannot be hurt: punches thrown, mean distance, the states he has been in. */
function watch(f, set, secs = 15, seeds = 12) {
  let n = 0, gap = 0, steps = 0; const states = new Set();
  for (let seed = 1; seed <= seeds; seed++) {
    const m = quiet(f, set, seed);
    for (let i = 0; i < 120 * secs; i++) { m.p.hp = m.p.max; m.step(); for (const e of m.drain()) if (e.ev === 'punch' && e.who === 'f' && !e.feint) n++; gap += m.gap; steps++; if (i > 60) states.add(m.ai.state); }
  }
  return { n: n / seeds, gap: gap / steps, states: [...states] };
}
/** Fights against a simulated player with a habit, listening to everything. */
function fights(f, skill, n = 20, lv = f.lv ?? 6) {
  const o = { n, won: 0, told: {}, caught: 0, hooks: 0, leaked: 0, stopHits: 0, bodyShare: 0, thrown: 0, body: 0, chances: {}, answers: {} }, emit = Match.prototype.emit, blocked = Brain.prototype.blocked, dodged = Brain.prototype.dodged;
  const count = (fn) => function (...a) { const k = `${this.read.series ?? '-'}:${this.burst}`, t = this.told.answer || 0; o.chances[k] = (o.chances[k] || 0) + 1; const r = fn.apply(this, a); if ((this.told.answer || 0) > t) o.answers[k] = (o.answers[k] || 0) + 1; return r; };
  Brain.prototype.blocked = count(blocked); Brain.prototype.dodged = count(dodged);
  try {
    for (let i = 0; i < n; i++) {
      let stopT = -9;
      Match.prototype.emit = function (ev, d) {
        if (ev === 'mind' && d.k === 'stop') stopT = this.clock;
        if (ev === 'punch' && d.who === 'f' && !d.feint) { o.thrown++; if (d.type === 'body') o.body++; }
        if (ev === 'hit' && d.who === 'p') { if (d.tag === 'caught') o.caught++; if (d.type === 'hook') o.hooks++; if (this.clock - stopT < 0.9) o.stopHits++; }
        if (ev === 'block' && d.who === 'p') o.leaked += d.power * d.leak;
        return emit.call(this, ev, d);
      };
      const r = playMatch({ ...body(lv), foe: f, seed: 500 + i, skill }); o.won += r.winner === 'p';
      for (const k in r.m.ai.told) o.told[k] = (o.told[k] || 0) + r.m.ai.told[k];
    }
  } finally { Match.prototype.emit = emit; Brain.prototype.blocked = blocked; Brain.prototype.dodged = dodged; }
  o.bodyShare = o.body / o.thrown; return o;
}
const reads = (id, list) => with_(id, { ...foe(id).mind, reads: list });

test('every boxer has a country, a style and a head of his own', () => {
  assert.equal(ALL.length, 48); assert.deepEqual(Object.keys(TRAITS).sort(), ALL.map((f) => f.id).sort());
  const tokens = /^(~?(L|R|HL|HR|UL|UR|BL|BR)\*?|w\d+|W\d+)$/;
  for (const f of ALL) {
    const M = f.mind; assert.ok(M && typeof M === 'object', f.id); assert.match(f.cc, /^[A-Z]{2}$/, f.id); assert.ok(f.nation && f.from.includes(f.nation === 'Inghilterra' ? 'Inghilterra' : f.nation) || f.from, f.id);
    assert.ok(STYLES.includes(f.style), `${f.id}: ${f.style}`);
    if (M.start) assert.ok(STARTS.includes(M.start), f.id); if (M.hurt) assert.ok(HURTS.includes(M.hurt), f.id); if (M.lead) assert.ok(LEADS.includes(M.lead), f.id); if (M.trail) assert.equal(M.trail, 'gamble', f.id);
    for (const r of M.reads || []) assert.ok(READS.includes(r), `${f.id}: ${r}`); assert.equal(new Set(M.reads || []).size, (M.reads || []).length, f.id);
    for (const k of ['ropes', 'kill']) if (M[k]) for (const t of M[k].split(' ')) assert.match(t, tokens, `${f.id}.${k}: ${t}`);
    for (const k in M) assert.ok(['start', 'hurt', 'lead', 'trail', 'reads', 'ropes', 'kill'].includes(k), `${f.id}.${k}`);
  }
  assert.equal(new Set(ALL.map((f) => JSON.stringify(f.mind))).size, 48, 'no two heads are the same');
  for (const s of STYLES) assert.ok(ALL.filter((f) => f.style === s).length >= 3, s);
  for (const r of READS) assert.ok(ALL.filter((f) => f.mind.reads?.includes(r)).length >= 8, r);
  for (const k of [...STARTS, ...HURTS, ...LEADS]) assert.ok(ALL.some((f) => [f.mind.start, f.mind.hurt, f.mind.lead].includes(k)), k);
  // Whoever is met first learns nothing of anybody, and the last ones nearly everything.
  for (const f of FOES.slice(0, 3)) assert.equal(f.mind.reads, undefined, f.id);
  assert.equal(foe('nessuno').mind.reads.length, 4); for (const id of ['respiro', 'orologiaio', 'diamante', 'silenzio', 'baobab']) assert.ok(foe(id).mind.reads.length >= 2, id);
  const smart = (l) => l.reduce((s, f) => s + (f.mind.reads?.length || 0), 0) / l.length; assert.ok(smart(FOES.slice(0, 5)) < smart(ALL.filter((f) => (f.lv ?? 0) > 8)));
});

test('every state of mind and every habit he can learn has its words on the screen and at the corner', () => {
  const M = T.mind;
  for (const k of [...STARTS, 'grown', ...HURTS, ...LEADS, 'gamble']) assert.ok(M.state[k] && M.state[k].length <= 24, k);
  for (const k of ['side', 'hi', 'lo', 'series', 'step']) { assert.ok(M.read[k] && M.read[k].length <= 24, k); assert.ok(M.ada[k] && M.ada[k].length < 90, k); }
  assert.ok(M.lost);
});

test('the plan of the fight: who studies sends one punch at a time, who rushes hurries, who starts slowly grows', () => {
  const early = (mind) => {
    let n = 0; const emit = Match.prototype.emit;
    Match.prototype.emit = function (ev, d) { if (ev === 'punch' && d.who === 'f' && !d.feint && this.round === 1 && this.roundTime - this.time < 12) n++; return emit.call(this, ev, d); };
    try { for (let i = 0; i < 16; i++) playMatch({ stats: { power: 1, speed: 1, wind: 10, chin: 10 }, foe: { ...with_('catena', mind), power: 0.2 }, seed: 40 + i, skill: 'novice' }); } finally { Match.prototype.emit = emit; }
    return n / 16;
  };
  const none = early({}), study = early({ start: 'study' }), rush = early({ start: 'rush' }), slow = early({ start: 'slow' });
  assert.ok(study < none * 0.75, `study ${study} of ${none}`); assert.ok(rush > none * 1.08, `rush ${rush} of ${none}`); assert.ok(slow < none * 0.97, `slow ${slow} of ${none}`);
  // The states are told, once each, and the studying lasts twenty seconds of the first round only.
  const m = quiet(with_('catena', { start: 'study' })); assert.equal(m.ai.state, 'study'); assert.equal(m.ai.probe('~L R HL'), '~L R');
  for (let i = 0; i < 120 * 21; i++) { m.p.hp = m.p.max; m.step(); } assert.equal(m.ai.state, ''); assert.equal(m.ai.told.state, 2);
  const s = quiet(with_('catena', { start: 'slow' })); assert.equal(s.ai.state, 'slow'); s.round = 3; for (let i = 0; i < 40; i++) s.step(); assert.equal(s.ai.state, 'grown'); assert.ok(s.ai.k.gap < 0.8);
  assert.equal(quiet(with_('catena', { start: 'rush' })).ai.state, 'rush');
  assert.equal(quiet(with_('catena', {})).ai.state, ''); assert.equal(quiet(with_('catena', null)).ai.told.state, undefined, 'a boxer without a head has no states');
});

test('hurt: one goes wild, one closes up, one runs, one does not change', () => {
  const hurt = (m) => { m.f.hp = m.f.max * 0.3; }, of = (h) => watch(with_('catena', h ? { hurt: h } : {}), hurt);
  const rage = of('rage'), shell = of('shell'), flee = of('flee'), cold = of('cold'), none = of('');
  assert.deepEqual(rage.states, ['rage']); assert.deepEqual(shell.states, ['shell']); assert.deepEqual(flee.states, ['flee']); assert.deepEqual(cold.states, ['cold']); assert.deepEqual(none.states, ['']);
  assert.ok(rage.n > cold.n * 1.05, `rage ${rage.n} cold ${cold.n}`); assert.ok(shell.n < cold.n * 0.95, `shell ${shell.n} cold ${cold.n}`); assert.ok(flee.gap > cold.gap + 0.08, `flee ${flee.gap} cold ${cold.gap}`);
  assert.equal(cold.n, none.n, 'cold: hurt changes nothing');
  // He comes back to himself only when he is well again, not at the first point of health.
  const m = quiet(with_('catena', { hurt: 'rage' }), hurt); for (let i = 0; i < 60; i++) m.step(); assert.equal(m.ai.state, 'rage');
  m.f.hp = m.f.max * 0.40; for (let i = 0; i < 60; i++) m.step(); assert.equal(m.ai.state, 'rage'); m.f.hp = m.f.max * 0.5; for (let i = 0; i < 60; i++) m.step(); assert.equal(m.ai.state, '');
});

test('the cards: ahead he manages or wants to finish, far behind he stakes everything', () => {
  const ahead = (m) => { m.cards.push([[9, 10], [9, 10], [9, 10]]); }, behind = (m) => { m.cards.push([[10, 8], [10, 8], [10, 8]]); };
  const coast = watch(with_('catena', { lead: 'coast' }), ahead), press = watch(with_('catena', { lead: 'press' }), ahead), none = watch(with_('catena', {}), ahead);
  assert.deepEqual(coast.states, ['coast']); assert.deepEqual(press.states, ['press']);
  assert.ok(coast.n < none.n && coast.gap > none.gap + 0.03, `coast ${coast.n}/${coast.gap} none ${none.n}/${none.gap}`); assert.ok(press.n > none.n, `press ${press.n} none ${none.n}`);
  const gamble = watch(with_('catena', { trail: 'gamble' }), behind), calm = watch(with_('catena', {}), behind);
  assert.deepEqual(gamble.states, ['gamble']); assert.ok(gamble.n > calm.n * 1.05, `gamble ${gamble.n} calm ${calm.n}`);
  // One round lost is not enough to stake everything, unless it is the last one; and being hurt comes before the cards.
  const one = (m) => { m.cards.push([[10, 9], [10, 9], [10, 9]]); };
  assert.deepEqual(watch(with_('catena', { trail: 'gamble' }), one, 3, 2).states, ['']);
  assert.deepEqual(watch(with_('catena', { trail: 'gamble' }), (m) => { one(m); m.round = 3; }, 3, 2).states, ['gamble']);
  assert.deepEqual(watch(with_('catena', { trail: 'gamble', hurt: 'shell' }), (m) => { behind(m); m.f.hp = m.f.max * 0.2; }, 3, 2).states, ['shell']);
});

test('a habit is learnt from what he sees, kept while it lasts, and lost when the player changes', () => {
  const m = quiet(with_('catena', { reads: ['side', 'guard', 'series', 'step'] })), ai = m.ai, later = () => { m.clock += 6; };
  for (let i = 0; i < 3; i++) ai.learn('side', 1); assert.equal(ai.read.side, undefined, 'three dodges are not a habit yet');
  ai.learn('side', 1); assert.equal(ai.read.side, 1); assert.equal(ai.told.read, 1);
  ai.learn('side', -1); ai.learn('side', -1); assert.equal(ai.read.side, 1, 'two the other way: he still believes it'); later(); ai.learn('side', -1); assert.equal(ai.read.side, undefined); assert.equal(ai.told.lost, 1);
  later(); for (let i = 0; i < 6; i++) ai.learn('side', -1); assert.equal(ai.read.side, -1);
  // The guard: what his punches find. Nothing found is not a habit; gloves up half of the time is.
  for (const x of ['hi', '0', 'hi', '0', 'hi']) ai.learn('guard', x); assert.equal(ai.read.guard, 'hi');
  later(); for (let i = 0; i < 8; i++) ai.learn('guard', '0'); assert.equal(ai.read.guard, undefined);
  later(); for (let i = 0; i < 5; i++) ai.learn('guard', 'lo'); assert.equal(ai.read.guard, 'lo');
  // The series: how many punches before the player stops. Counted from the punches he sees thrown.
  const jab = () => ai.reacts({ type: 'straight', side: 'L', hit: 0.2, commit: 0.1, t: 0 }), stop = () => { m.clock += 1; ai.closes(); };
  for (let s = 0; s < 5; s++) { jab(); jab(); jab(); stop(); } assert.equal(ai.read.series, 3);
  ai.burst = 1; assert.ok(ai.timed() < 0.5); ai.burst = 3; assert.equal(ai.timed(), 3); delete ai.read.series; assert.equal(ai.timed(), 1);
  // Somebody who cannot learn a thing does not learn it, and a boxer without a head learns nothing.
  const dull = quiet(with_('catena', { reads: ['guard'] })).ai; for (let i = 0; i < 9; i++) dull.learn('side', 1); assert.deepEqual(dull.read, {});
  const none = quiet(with_('catena', null)).ai; for (let i = 0; i < 9; i++) none.learn('side', 1); assert.deepEqual(none.read, {}); assert.equal(sum(none.told), 0);
  // Whoever starts by studying needs one look less.
  const keen = quiet(with_('catena', { start: 'study', reads: ['side'] })).ai; for (let i = 0; i < 3; i++) keen.learn('side', 1); assert.equal(keen.read.side, 1);
});

test('what he knows changes his attacks: the hook that waits on the side of the dodge, the punch under or over the gloves', () => {
  const m = quiet(with_('catena', { reads: ['side', 'guard'] })), ai = m.ai, many = (script, n = 300) => Array.from({ length: n }, () => ai.suits(script));
  assert.equal(ai.suits('L R HL'), 'L R HL', 'nothing known, nothing changed');
  ai.read.side = 1; // he always goes to his right: the left hook finds him
  for (const s of many('L R HR')) { assert.ok(!s.includes('HR'), s); assert.match(s, /^(L|HL) (R|HL) HL$/); assert.ok(!/HL HL HL/.test(s), s); }
  assert.ok(many('L R').filter((s) => s.includes('HL')).length > 150); assert.ok(ai.told.catch > 300);
  ai.read.side = -1; for (const s of many('L R HL*')) assert.ok(s.endsWith('HR*'), s);
  for (const s of many('~L UR BL')) assert.equal(s, '~L UR BL', 'feints, uppercuts and body punches stay what they are');
  delete ai.read.side; ai.read.guard = 'hi';
  const low = many('L R HL'); assert.ok(low.filter((s) => s.startsWith('BL')).length > 140 && low.filter((s) => s.startsWith('BL')).length < 220); for (const s of low) assert.match(s, /^B?L B?R HL$/);
  ai.read.guard = 'lo'; const high = many('BL BR UL'); assert.ok(high.includes('HL HR UL') && high.includes('BL BR UL')); for (const s of high) assert.match(s, /^(HL HR|BL BR) UL$/);
});

test('whoever always dodges to the same side is found there by the hook', () => {
  for (const [id, side] of [['specchio', 1], ['nebbia', -1], ['abuelo', -1]]) {
    const habit = { ...SKILL.average, side, dodger: true }, sees = fights(reads(id, ['side']), habit), blind = fights(reads(id, []), habit);
    assert.ok(sees.told.read >= 18, `${id}: he understands in nearly every fight (${sees.told.read})`); assert.equal(blind.told.read, undefined);
    assert.ok(sees.caught > blind.caught * 1.5, `${id}: caught ${sees.caught} against ${blind.caught}`); assert.ok(sees.hooks > blind.hooks * 1.25, `${id}: hooks ${sees.hooks} against ${blind.hooks}`);
  }
  // Against somebody who goes now here and now there, the idea comes less often and does not last.
  const mixed = fights(reads('nebbia', ['side']), SKILL.average); assert.ok(mixed.told.lost > 0); assert.ok(mixed.told.catch < fights(reads('nebbia', ['side']), { ...SKILL.average, side: -1, dodger: true }).told.catch / 2);
});

test('whoever keeps the gloves high all the time gets it under them', () => {
  const habit = { ...SKILL.average, turtle: 'hi', pause: 1.6 };
  for (const id of ['gondola', 'jackpot']) {
    const sees = fights(reads(id, ['guard']), habit, 80), blind = fights(reads(id, []), habit, 80); // twenty fights are too few: the same rules gave from 1.25 to 1.75 times
    assert.ok(sees.told.low > 160, `${id}: ${sees.told.low}`); assert.ok(sees.bodyShare > blind.bodyShare + 0.08, `${id}: body ${sees.bodyShare} against ${blind.bodyShare}`);
    assert.ok(sees.leaked > blind.leaked * 1.3, `${id}: through the gloves ${sees.leaked} against ${blind.leaked}`);
  }
});

test('whoever always throws the same number of punches is answered after the last one', () => {
  const habit = { ...SKILL.average, series: 2 }, sees = fights(reads('incenso', ['series']), habit), blind = fights(reads('incenso', []), habit);
  assert.ok(sees.told.read > 20); const rate = (o, k) => (o.answers[k] || 0) / o.chances[k];
  // While he believes in two punches: after the first he mostly waits, after the second he hardly ever misses the chance.
  assert.ok(sees.chances['2:1'] > 40 && sees.chances['2:2'] > 25, JSON.stringify(sees.chances));
  assert.ok(rate(sees, '2:1') < rate(blind, '-:1') * 0.7, `first punch: ${rate(sees, '2:1')} against ${rate(blind, '-:1')}`); assert.ok(rate(sees, '2:2') > rate(blind, '-:2') * 1.3, `second punch: ${rate(sees, '2:2')} against ${rate(blind, '-:2')}`);
});

test('whoever always walks straight in is met by the lead hand', () => {
  const habit = { ...SKILL.average, walk: true };
  for (const id of ['boreale', 'orologiaio']) {
    const sees = fights(reads(id, ['step']), habit), blind = fights(reads(id, []), habit);
    assert.ok(sees.told.stop > 20, `${id}: ${sees.told.stop}`); assert.ok(sees.stopHits > 20, `${id}: ${sees.stopHits} land`); assert.equal(blind.told.stop, undefined); assert.equal(blind.stopHits, 0);
  }
  assert.ok((fights(reads('boreale', ['step']), SKILL.average).told.stop || 0) < 12, 'not against somebody who comes in now and then');
});

test('against the ropes and in front of somebody shaken he has an attack of his own, if he has one', () => {
  const f = with_('catena', { ropes: 'BL BR HL', kill: 'UL UR' });
  let ropes = 0, plain = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const m = quiet(f, () => {}, seed), ai = m.ai; m.p.x = 2.3; m.p.z = 0; ai.last = ''; const a = ai.pick(); ropes += a === 'BL BR HL';
    m.p.x = 0; m.p.z = 0; ai.last = ''; plain += ai.pick() === 'BL BR HL';
  }
  assert.ok(ropes >= 12 && ropes <= 24, `on the ropes ${ropes} of 30`); assert.equal(plain, 0);
  const m = quiet(f), ai = m.ai; ai.wait = 0.5; ai.plan = []; m.p.stun = 0.6; assert.equal(ai.cuts(), true); assert.deepEqual(ai.plan.map((q) => q.type + q.side), ['upperL', 'upperR']); assert.equal(ai.told.kill, 1);
  ai.plan = []; assert.equal(ai.cuts(), false, 'not twice in a row');
});

test('the same fight twice gives the same fight, heads included', () => {
  const run = () => { const r = playMatch({ ...body(8), foe: foe('nessuno'), seed: 9, skill: 'average' }); return [r.winner, r.how, r.round, Math.round(r.time * 1000), r.p.stat.landed, r.f.stat.landed, JSON.stringify(r.m.ai.told)]; };
  assert.deepEqual(run(), run());
});
