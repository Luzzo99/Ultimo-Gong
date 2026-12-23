// Rules of the fight. Run with: node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMBOS, DT, Match, playerSpec } from '../web/src/sim.js';
import { FOES, foe } from '../web/src/roster.js';
import { playMatch } from './bots.mjs';

const flat = { power: 0, speed: 0, wind: 0, chin: 0 };
/** A match whose opponent only does what the test tells him to, `d` metres away. */
function ring(over = {}, d = 1.4) {
  const f = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], ...over };
  f.guard = { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0, ...(over.guard || {}) };
  const m = new Match({ player: playerSpec(flat), foe: f, seed: 4 });
  m.start(); m.stand(d); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain();
  return m;
}
const run = (m, s) => { const out = []; for (let t = 0; t < s; t += DT) { m.step(); out.push(...m.drain()); } return out; };
const attack = (m, type, side, tell = 0.5, opt = {}) => m.throwPunch(m.f, type, side, { tell, ...opt });
const find = (ev, name, who) => ev.find((e) => e.ev === name && (!who || e.who === who));

test('a clean punch hurts and is reported once', () => {
  const m = ring(), hp = m.f.hp;
  m.punch('straight', 'L');
  const hits = run(m, 0.6).filter((e) => e.ev === 'hit');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].who, 'f');
  assert.equal(hits[0].type, 'straight');
  assert.ok(m.f.hp < hp);
});

test('the side dodge works both ways on straights and body blows, one way on hooks', () => {
  for (const [type, side, dir, ok] of [['straight', 'L', 1, true], ['straight', 'L', -1, true], ['upper', 'R', 1, true], ['hook', 'L', -1, true], ['hook', 'L', 1, false], ['hook', 'R', 1, true], ['hook', 'R', -1, false], ['body', 'L', -1, true]]) {
    const m = ring();
    attack(m, type, side);
    const ev = run(m, 0.33);
    m.evade(dir);
    ev.push(...run(m, 0.4));
    assert.equal(!!find(ev, 'slip', 'p'), ok, `${type} ${side} dir ${dir}`);
    assert.equal(!!find(ev, 'hit', 'p'), !ok, `${type} ${side} dir ${dir}`);
  }
});

test('a late dodge is perfect and opens a stronger, unblockable counter', () => {
  const m = ring({ guard: { hi: 1 } });
  attack(m, 'straight', 'R');
  run(m, 0.38);
  m.evade(1);
  assert.equal(find(run(m, 0.25), 'slip', 'p').perfect, true);
  assert.ok(m.p.counter > 0);
  m.f.guardOn = true;
  m.punch('hook', 'L');
  assert.equal(find(run(m, 0.6), 'hit', 'f').tag, 'counter');
});

test('the answer comes from inside the dodge, and neither touch cancels the other', () => {
  for (const dir of [1, -1]) for (const wait of [0, 0.05, 0.14, 0.2]) {
    const m = ring(), side = dir > 0 ? 'R' : 'L'; m.throwPunch(m.f, 'straight', side, { tell: 0.5 }); while (m.f.act.hit - m.f.act.t > 0.2) m.step(); m.drain();
    const t = m.clock; m.evade(dir); const ev = run(m, wait); m.punch('straight', side); let at = null; for (let i = 0; i < 60; i++) { m.step(); for (const e of m.drain()) { ev.push(e); if (e.ev === 'punch' && e.who === 'p') at = m.clock - t; } }
    assert.ok(ev.some((e) => e.ev === 'slip' && e.who === 'p' && e.perfect), `${dir} ${wait}: the blow is dodged`); assert.ok(at !== null && at < Math.max(wait, 0.14) + 0.03, `${dir} ${wait}: the answer leaves after ${at}`); assert.ok(ev.some((e) => e.ev === 'hit' && e.who === 'f' && e.tag === 'counter'), `${dir} ${wait}: and lands as a counter`);
  }
});

test('the guard absorbs, a last-moment guard parries, a piercing blow breaks it', () => {
  let m = ring(); m.guard(true); run(m, 0.3); let hp = m.p.hp;
  attack(m, 'straight', 'R'); let ev = run(m, 0.7);
  assert.ok(find(ev, 'block', 'p')); assert.ok(hp - m.p.hp < 1);
  m = ring(); attack(m, 'hook', 'R'); run(m, 0.42); hp = m.p.hp; m.guard(true); ev = run(m, 0.3);
  assert.ok(find(ev, 'parry', 'p')); assert.equal(m.p.hp, hp);
  m = ring(); m.guard(true); run(m, 0.3); attack(m, 'hook', 'R', 0.5, { pierce: true, dmg: 2 }); ev = run(m, 0.7);
  assert.ok(find(ev, 'guardbreak', 'p')); assert.ok(find(ev, 'hit', 'p'));
});

test('a high guard leaves the body open and the other way round', () => {
  for (const [low, type, hit] of [[false, 'body', true], [false, 'straight', false], [true, 'straight', true], [true, 'body', false]]) {
    const m = ring(); m.f.guardOn = true; m.f.guardLow = low; m.ai.shift = m.ai.cover = 1e6;
    m.punch(type, 'L');
    assert.equal(!!find(run(m, 0.6), 'hit', 'f'), hit, `low=${low} ${type}`);
  }
});

test('every combination can be thrown and is named', () => {
  for (const c of COMBOS) {
    const m = ring({ nerve: 99 }); m.f.hp = m.f.max = 9999;
    let named = null;
    for (const s of c.seq) { const [type, side] = s.split(' '); m.punch(type, side); for (const e of run(m, 0.48)) if (e.combo) named = e.combo; }
    assert.equal(named, c.name);
  }
});

test('running out of breath leaves you open', () => {
  const m = ring({ nerve: 99 }); m.f.hp = m.f.max = 9999;
  let gasp = false;
  for (let i = 0; i < 60 && !gasp; i++) { m.punch('upper', i % 2 ? 'L' : 'R'); gasp = run(m, 0.3).some((e) => e.ev === 'gasp'); }
  assert.ok(gasp);
  m.punch('straight', 'L');
  assert.equal(run(m, 0.5).some((e) => e.ev === 'punch' && e.who === 'p'), false);
});

test('knockdown: alternate taps beat the count, no taps lose the fight', () => {
  for (const tap of [true, false]) {
    const m = ring(); m.p.hp = 1; attack(m, 'hook', 'R', 0.3);
    const ev = run(m, 0.6); assert.ok(find(ev, 'knockdown', 'p')); assert.equal(m.phase, 'count');
    for (let i = 0; i < 110 && m.phase === 'count'; i++) { if (tap) m.tap(i % 2 ? 'L' : 'R'); ev.push(...run(m, 0.14)); }
    assert.equal(m.phase, tap ? 'fight' : 'over');
    if (!tap) { assert.equal(m.result.how, 'KO'); assert.equal(m.result.winner, 'f'); assert.equal(ev.filter((e) => e.ev === 'count').length, 10); }
  }
});

test('the signature punch needs full grit and always lands', () => {
  const m = ring({ guard: { hi: 1 } });
  m.special(); assert.equal(find(run(m, 0.3), 'special'), undefined);
  m.p.grit = 100; m.special(); run(m, 0.8); m.tap('R');
  const h = find(run(m, 0.6), 'hit', 'f');
  assert.equal(h.special, true); assert.ok(h.quality > 0.8); assert.equal(m.p.grit, 0);
});

test('same seed, same fight', () => {
  const a = playMatch({ stats: flat, foe: FOES[3], seed: 11, skill: 'average' }), b = playMatch({ stats: flat, foe: FOES[3], seed: 11, skill: 'average' });
  assert.deepEqual([a.winner, a.how, a.secs, a.p.stat], [b.winner, b.how, b.secs, b.p.stat]);
});

test('every opponent script is valid and each signature shows up', () => {
  for (const f of FOES) {
    const m = new Match({ player: playerSpec(flat), foe: f, seed: 2 });
    for (const [, s] of f.seqs) assert.ok(m.ai.parse(s).length);
    let seen = 0;
    for (let k = 1; k < 9; k++) { const r = playMatch({ stats: { power: 0, speed: 3, wind: 3, chin: 8 }, foe: f, seed: k, skill: 'average' }); assert.ok(r.winner !== undefined); seen += r.m.ai.sigs || 0; }
    assert.ok(seen > 0, `${f.id} never used ${f.sig.name}`);
  }
});

test('defence matters: button mashing does not beat the bosses, skill does', () => {
  const lv = (i) => ({ power: i * 0.64, speed: i * 0.55, wind: i * 0.55, chin: i * 0.55 });
  const rate = (i, skill) => { let w = 0; for (let k = 1; k <= 24; k++) w += playMatch({ stats: lv(i), foe: FOES[i], seed: k, skill }).winner === 'p'; return w / 24; };
  assert.ok(rate(0, 'novice') > 0.8, 'the first fight must be friendly');
  for (const i of [2, 5, 8]) { assert.ok(rate(i, 'masher') < 0.45, FOES[i].id); assert.ok(rate(i, 'expert') > 0.75, FOES[i].id); }
});
