// Boosts, the player who stands up after the count, and a fight that is set aside and taken up again: the rules, without a page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expected } from './balance.mjs';
import { ADREN, BOOSTS, handy, RESCUE } from '../web/src/boosts.js';
import { fits, freeze, KEPT, mendKept, thaw } from '../web/src/kept.js';
import { fighter, order } from '../web/src/net.js';
import { FOES } from '../web/src/roster.js';
import { Match, rng, playerSpec } from '../web/src/sim.js';
import { engine } from '../web/src/stats.js';
import { record, rerun } from '../web/src/tape.js';
import { T } from '../web/src/text.js';

const make = (o = {}) => { const m = new Match({ player: playerSpec(expected(2)), foe: FOES[2], seed: 11, boosts: 2, rescue: true, ...o }); m.start(); m.drain(); return m; };
const run = (m, secs, until = () => false) => { const seen = []; for (let i = 0; i < secs * 120 && !until(m); i++) { m.step(); seen.push(...m.drain()); } return seen; };
/** The player is put down, and does not get up by himself. */
const floor = (m) => { run(m, 1); m.p.hp = 0; m.knockdown(m.p, m.f.act || (m.f.act = { k: 'punch', type: 'hook', side: 'L', t: 0, hit: 0.2, end: 0.5, done: true }), false); return run(m, 14, (x) => x.phase === 'lost' || x.phase === 'over'); };
const key = (m) => JSON.stringify([m.result, m.ticks, m.dice, m.p.hp, m.f.hp, m.p.stat, m.f.stat, m.cards, m.p.x, m.f.z]);

test('a fight without boosts and without the second chance has neither', () => {
  const m = make({ boosts: 0, rescue: false }); for (const id in BOOSTS) { assert.equal(m.why(id), 'never'); assert.equal(m.boost(id), false); }
  floor(m); assert.equal(m.phase, 'over'); assert.equal(m.result.how, 'KO');
});
test('two at most, each once, and nothing is taken for one that would be lost', () => {
  const m = make(); assert.equal(m.why('vita'), 'full'); assert.equal(m.why('boh'), 'never'); assert.equal(m.why('constructor'), 'never');
  m.p.hp = m.p.max * 0.3; const hp = m.p.hp; assert.equal(m.boost('vita'), true); assert.ok(Math.abs(m.p.hp - hp - m.p.max * 0.12) < 1e-9);
  assert.equal(m.why('vita'), 'used'); assert.equal(m.boost('adrenalina'), true); assert.equal(m.p.adren, ADREN.t); m.p.grit = 10; assert.equal(m.why('grinta'), 'most'); assert.deepEqual(m.p.boosted, ['vita', 'adrenalina']);
});
test('the adrenaline is worth what its words say: on a blow that lands, and nothing on one that meets the guard', () => {
  const st = engine(Object.fromEntries(['power', 'speed', 'stamina', 'chin', 'recovery', 'defense', 'accuracy', 'technique', 'evasion', 'balance'].map((k) => [k, 40])));
  const blow = (seed, up, on) => { const m = new Match({ player: st, rival: { spec: st, south: false }, seed, rounds: 3 }); m.start(); m.stand(1.05); if (up) { m.guard(true, false, m.f); run(m, 0.6); } m.drain(); if (on) BOOSTS.adrenalina.does(m.p); const hp = m.f.hp, g = m.f.guard; m.punch('hook', 'R'); const e = run(m, 0.45).find((x) => x.ev === (up ? 'block' : 'hit') && x.who === 'f'); assert.ok(e, `${seed} ${up}`); return [hp - m.f.hp, g - m.f.guard]; };
  let more = 0; for (let s = 1; s < 13; s++) { const [a] = blow(s, false, false), [b] = blow(s, false, true); assert.ok(a > 0 && Math.abs(b / a - ADREN.power) < 1e-9, `${s}: ${a} ${b}`); more = b / a - 1; assert.deepEqual(blow(s, true, true), blow(s, true, false), `${s}, on the guard`); }
  assert.equal(T.aid.long.adrenalina, `I colpi che entrano fanno il ${Math.round(more * 100)}% di danno in più per ${ADREN.t} secondi`);
});
test('never during the count, a special move, or the scene of the other', () => {
  const m = make(); m.p.hp = 20; m.p.act = { k: 'special' }; assert.equal(m.why('vita'), 'now'); m.p.act = null; m.f.act = { sure: true }; assert.equal(m.why('vita'), 'now'); m.f.act = null; assert.equal(m.why('vita'), ''); m.phase = 'count'; assert.equal(m.why('vita'), 'now');
});
test('one taken while a punch is on its way does not stop it, nor move it', () => {
  const m = make(), n = make(); run(m, 0.5); run(n, 0.5); for (const x of [m, n]) { x.p.hp = x.p.max * 0.5; x.punch('straight', 'L'); run(x, 0.05); assert.equal(x.p.act?.k, 'punch'); } const act = m.p.act, was = JSON.stringify(act);
  assert.equal(m.boost('vita'), true); assert.equal(m.p.act, act); assert.equal(JSON.stringify(act), was); run(m, 0.1); run(n, 0.1); assert.deepEqual(m.p.act, n.p.act, 'and it goes on as it would have');
});
test('no boost and no second chance between two people, and no order between two phones asks for one', () => {
  const m = new Match({ player: fighter('gru').spec, rival: fighter('falco'), boosts: 2, rescue: true }); assert.equal(m.boosts, 0); assert.equal(m.rescue, false);
  for (const k of ['boost', 'corner', 'standUp', 'giveUp', 'set']) assert.equal(order({ k, id: 'vita', choice: 'ice', who: 'p', x: 0, z: 0, yaw: 0 }), null, k);
});
test('after the count the fight waits; he stands up once, and the second time it is over', () => {
  const m = make(), seen = floor(m); assert.equal(m.phase, 'lost'); assert.equal(seen.filter((e) => e.ev === 'lost').length, 1); assert.ok(!seen.some((e) => e.ev === 'over'));
  const t = m.ticks, time = m.time; run(m, 5); assert.equal(m.ticks, t); assert.equal(m.time, time, 'nothing goes on while he makes up his mind');
  assert.equal(m.standUp(), true); assert.equal(m.standUp(), false); run(m, 4, (x) => x.phase === 'fight'); assert.equal(m.phase, 'fight'); assert.ok(m.p.hp <= m.p.max * RESCUE.hp + 1e-9 && m.p.hp > 0); assert.equal(m.p.downs, 1); assert.equal(m.p.rose, true);
  floor(m); assert.equal(m.phase, 'over'); assert.equal(m.result.winner, 'f');
});
test('giving up is the defeat it would have been', () => {
  const a = make({ rescue: false }), b = make(); floor(a); floor(b); assert.equal(b.giveUp(), true); for (const k of ['winner', 'how', 'round', 'time']) assert.equal(b.result[k], a.result[k], k); assert.equal(b.giveUp(), false);
});
test('a dare at the first knockdown has no second chance', () => { const m = make({ rule: { k: 'sudden' } }); floor(m); assert.equal(m.phase, 'over'); });
test('a fight set aside goes on exactly as it would have, from any moment', () => {
  for (const at of [0, 2, 4, 6, 8]) { const o = { player: playerSpec(expected(at)), foe: FOES[at], seed: 20 + at }, a = make(o), tape = record(a), hand = (m) => { if (m.ticks % 90 === 0) m.punch('straight', m.ticks % 180 ? 'R' : 'L'); if (m.ticks % 400 === 0) m.move(0, 1); if (m.p.hp < 40) m.boost('vita'); if (m.phase === 'break') m.corner('ice'); if (m.phase === 'lost') m.standUp(); };
  const pics = []; for (let i = 0; i < 120 * 600 && a.phase !== 'over'; i++) { a.step(); a.drain(); if (i % 307 === 0 && a.phase !== 'over') pics.push([JSON.stringify(freeze(a)), tape.length]); hand(a); }
  assert.equal(a.phase, 'over'); assert.ok(pics.length > 5); assert.equal(key(rerun(make(o), tape)), key(a), 'from the tape');
  for (const [text, from] of pics) { assert.ok(text.length < 12000); const m = new Match({ ...o, seed: 999, boosts: 2, rescue: true }); assert.ok(thaw(m, JSON.parse(text))); assert.equal(key(rerun(m, tape, from)), key(a)); } }
});
test('what cannot be read is refused, and the new fight is left as it was', () => {
  const good = JSON.stringify(freeze(make())), bad = (f) => { const o = JSON.parse(good); f(o); const m = make(), was = JSON.stringify(freeze(m)); assert.equal(thaw(m, o), false); assert.equal(JSON.stringify(freeze(m)), was); };
  assert.ok(fits(make(), JSON.parse(good))); bad((o) => { o.p.hp = null; }); bad((o) => { delete o.f.st; }); bad((o) => { o.m.phase = 'over'; }); bad((o) => { o.m.phase = 'count'; o.m.count = null; }); bad((o) => { delete o.ai; }); bad((o) => { delete o.p.io; }); bad((o) => { o.p.io.flow = null; }); bad((o) => { o.f.io.flow.s = 'x'; }); bad((o) => { o.p.stat = null; }); bad((o) => { o.ai.plan = 7; }); bad((o) => { o.m.dice = 'x'; }); for (const x of [null, 3, 'a', [], {}]) assert.equal(fits(make(), x), false);
});
test('the four new bonuses do something, and none of them does nothing', () => {
  const st = Object.fromEntries(['power', 'speed', 'stamina', 'chin', 'recovery', 'defense', 'accuracy', 'technique', 'evasion', 'balance'].map((k) => [k, 40])), a = engine(st), b = engine(st, { precision: 0.05, recovery: 0.06, dodge: 0.06, balance: 0.07 });
  assert.equal(b.aim - a.aim, 0.05); assert.ok(Math.abs(b.regen / a.regen - 1.06) < 1e-9 && Math.abs(b.window - 1.06) < 1e-9 && Math.abs(b.slip - 1.0402) < 1e-9 && Math.abs(b.dodge - 0.9598) < 1e-9 && Math.abs(b.steady - 0.93) < 1e-9);
  // The numbers of before these four existed: whoever wears nothing fights as he did.
  const { recipes, ...n } = a; assert.deepEqual(n, { hp: 100, power: 1, speed: 1, chin: 1, stamina: 100, regen: 1, grit: 1, guardMax: 60, aim: 0, cost: 1, combo: 1, leak: 1, slip: 1, window: 1, dodge: 1, steady: 1 }); assert.deepEqual(engine(st, {}), a);
});
test('the mark offers what helps now, and nothing that he cannot have', () => {
  const m = make(), all = Object.keys(BOOSTS); assert.equal(handy(m, all), ''); m.p.hp = m.p.max * 0.3; assert.equal(handy(m, all), 'vita'); assert.equal(handy(m, ['fiato', 'adrenalina']), 'adrenalina'); assert.equal(handy(m, []), '');
  m.boost('vita'); m.p.hp = m.p.max; m.p.st = 5; assert.equal(handy(m, all), 'fiato'); m.p.st = m.p.stMax; m.p.grit = 50; assert.equal(handy(m, all), 'grinta'); m.boost('grinta'); m.p.st = 5; assert.equal(handy(m, all), '', 'two are enough');
});
test('the save of a fight is cleaned, never thrown away because of its picture', () => {
  const pic = freeze(make()), f = { v: KEPT, kind: 'stop', id: 'eu-title', step: 0, lv: 9, stake: 3000, spent: { coins: 240, gems: 0 }, pic }; assert.deepEqual(mendKept(JSON.parse(JSON.stringify(f))), JSON.parse(JSON.stringify(f)));
  assert.equal(mendKept({ ...f, pic: 7 }).pic, null); assert.equal(mendKept({ ...f, v: 0 }).pic, null); assert.equal(mendKept({ ...f, pic: { x: 'a'.repeat(30000) } }).pic, null); assert.deepEqual(mendKept({ ...f, v: 0 }).spent, { coins: 240, gems: 0 }); assert.deepEqual(mendKept({ ...f, spent: { coins: -5, gems: 'x' } }).spent, { coins: 0, gems: 0 });
  for (const x of [null, undefined, 5, [], {}, { kind: 'boh', id: 'a' }, { kind: 'stop' }]) assert.equal(mendKept(x), null);
});
test('a thumb that walks and lets go in the same tick is written down as it was', () => {
  const tape = (m) => record(m), a = make(), w = tape(a); run(a, 2); a.move(0, 1); a.move(0, 0); assert.equal(w.filter((x) => x[1].k === 'move').length, 2);
});
test('a tape played again is the same fight, also when a thumb walks and lets go in the same tick; and one of yesterday, kept in a save, is still read', () => {
  const steer = (m, r) => { const t = r(); if (m.phase === 'break') return m.corner(['ice', 'water', 'grit'][Math.floor(t * 3)]); if (m.phase !== 'fight') { if (t < 0.1) m.tap(t < 0.05 ? 'L' : 'R'); return; } if (t < 0.02) { m.move(r() * 2 - 1, r() * 2 - 1); m.move(0, 0); } else if (t < 0.03) m.move(0, 1); else if (t < 0.04) { m.move(1, 0); m.move(-1, 0); } else if (t < 0.055) m.punch(['straight', 'hook', 'upper', 'body'][Math.floor(r() * 4)], r() < 0.5 ? 'L' : 'R'); else if (t < 0.06) m.guard(!m.p.guardOn, r() < 0.3); else if (t < 0.064) m.evade(r() < 0.5 ? -1 : 1); };
  for (let k = 0; k < 24; k++) { const o = { player: playerSpec(expected(k % 20)), foe: FOES[(k * 7) % FOES.length], seed: k + 1, rounds: 3, roundTime: 30, boosts: 0, rescue: false }, a = make(o), tape = record(a), r = rng(k + 77); for (let i = 0; i < 120 * 400 && a.phase !== 'over'; i++) { steer(a, r); if (a.phase === 'over') break; a.step(); a.drain(); } assert.equal(a.phase, 'over'); assert.equal(key(rerun(make(o), JSON.parse(JSON.stringify(tape)))), key(a), `fight ${k}`); }
  const old = [[12, { k: 'move', r: 0.5, f: 0 }], [12, { k: 'move', r: 0, f: 0 }], [60, { k: 'punch', type: 'straight', side: 'L', swap: false, g: 1 }], [90, { k: 'guard', on: true, low: false }]], m = rerun(make({ boosts: 0, rescue: false }), old); assert.equal(m.phase, 'over'); assert.ok(m.p.stat.thrown >= 1);
});
