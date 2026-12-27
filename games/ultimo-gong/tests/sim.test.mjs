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

// A tired boxer obeys. He used to go deaf for more than a second whenever the air ran out, and to answer one order in two just before: in the hand it felt as if the game had stuck.
test('every order is answered at once, however tired he is: fatigue takes strength, never control', () => {
  const ORDERS = [['straight', 'L'], ['straight', 'R'], ['hook', 'L'], ['hook', 'R'], ['upper', 'L'], ['upper', 'R'], ['body', 'L'], ['body', 'R']];
  for (const share of [1, 0.5, 0.25, 0.1, 0]) {
    const tired = (m) => { m.f.hp = m.f.max = 9999; m.p.st = m.p.stMax * share; return m; };
    for (const [type, side] of ORDERS) { const m = tired(ring({ nerve: 99 })); m.punch(type, side); assert.ok(find(run(m, 0.03), 'punch', 'p'), `${type} ${side} with ${share * 100}% of the stamina`); }
    let m = tired(ring()); m.evade(1); assert.ok(find(run(m, 0.03), 'dodge', 'p'), `the side dodge with ${share * 100}%`);
    m = tired(ring()); m.back(); assert.ok(find(run(m, 0.03), 'dodge', 'p'), `the step back with ${share * 100}%`);
    m = tired(ring()); m.guard(true); run(m, 0.03); assert.ok(m.p.guardOn, `the guard with ${share * 100}%`);
    m = tired(ring({}, 2.4)); m.move(1, 0); assert.ok(find(run(m, 0.05), 'step', 'p'), `the first quick step with ${share * 100}%`);
  }
});
test('throwing without a pause empties him: the blows lose their weight, but none is ever refused', () => {
  const m = ring({ nerve: 99 }); m.f.hp = m.f.max = 99999; let taps = 0, thrown = 0, gasps = [], deaf = 0, wait = 0, fresh = 0, spent = 0, stood = 9;
  for (let k = 0; k < 24 * 6; k++) { // a jab, a cross, a hook, again and again, for more than a minute
    m.time = 60; m.p.hp = m.p.max; taps++; m.punch(...[['straight', 'L'], ['straight', 'R'], ['hook', 'L']][k % 3]);
    for (let t = 0; t < 0.45; t += DT) { m.step(); wait += DT; for (const e of m.drain()) { if (e.ev === 'punch' && e.who === 'p') { thrown++; deaf = Math.max(deaf, wait); wait = 0; } if (e.ev === 'gasp') { gasps.push(m.clock); stood = Math.min(stood, m.p.bal); } if (e.ev === 'hit' && e.who === 'f' && e.type === 'straight') { if (k < 4) fresh = Math.max(fresh, e.dmg); else if (k > 60) spent = Math.max(spent, e.dmg); } } }
  }
  assert.ok(thrown >= taps * 0.98, `${thrown} punches for ${taps} orders`); assert.ok(deaf < 0.75, `${deaf.toFixed(2)} s without an answer`);
  assert.ok(gasps.length >= 2, 'the air does run out'); for (let i = 1; i < gasps.length; i++) assert.ok(gasps[i] - gasps[i - 1] > 7.9, 'and it is told now and then, not at every punch');
  assert.ok(stood < 0.4, 'without air he stands badly'); assert.ok(spent < fresh * 0.5, `a tired straight hurts ${spent.toFixed(1)}, a fresh one ${fresh.toFixed(1)}`); assert.ok(m.p.stCap < m.p.stMax * 0.75, 'and the stamina that comes back is less');
});
test('a punch with nothing behind it does not stop the other one: throwing without air is no defence', () => {
  for (const [share, stops] of [[1, true], [0, false]]) {
    const m = ring({ nerve: 99, poise: 0.01 }); m.f.hp = m.f.max = 9999; m.p.st = m.p.stMax * share; m.p.spent = 8; attack(m, 'hook', 'R', 0.7); m.punch('straight', 'L'); run(m, 0.4);
    assert.equal(!m.f.act || m.f.act.k === 'hit', stops, `with ${share * 100}% of the stamina`);
  }
});
test('the opponent sees it when the air has gone, and comes in', () => {
  const m = ring({ nerve: 99 }); m.p.st = 0; m.ai.wait = 5; m.punch('straight', 'L'); const ev = run(m, 0.05); assert.ok(find(ev, 'gasp', 'p')); assert.ok(ev.some((e) => e.ev === 'mind' && e.k === 'tired')); assert.ok(m.ai.wait < 0.5, 'he does not wait any longer');
});

test('blows to the body wear an opponent down, but they do not switch him off: whoever throws nothing else does not win with them', () => {
  const m = ring({ nerve: 99 }); m.f.hp = m.f.max = m.f.cap = 99999; m.ai.reacts = () => {}; let low = 1; for (let k = 0; k < 60; k++) { m.time = 60; m.p.st = m.p.stMax; m.punch('body', k % 2 ? 'R' : 'L'); for (let t = 0; t < 0.45; t += DT) { m.step(); m.f.rest = 0; low = Math.min(low, m.f.st / m.f.stMax); } }
  assert.ok(low > 0.14 && low < 0.3, `down to ${(low * 100).toFixed(0)}% of his breath`); m.f.st = 1; m.punch('body', 'L'); run(m, 0.3); assert.ok(m.f.st < m.f.stMax * 0.15, 'and none is given back');
  const rate = (chain) => { let w = 0; for (let k = 0; k < 20; k++) w += playMatch({ stats: { power: 5.2, speed: 4.4, wind: 4.4, chin: 4.4 }, foe: foe('santoro'), seed: 4000 + k * 71, skill: 'novice', chain }).winner === 'p'; return w / 20; }; assert.ok(rate([['body L', 'body R']]) <= 0.3, 'against the last of the home circuit');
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
