// Two people: the room that decides, the two phones that show it, and what travels between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../server/room.js';
import { NetMatch } from '../web/src/netmatch.js';
import { Match } from '../web/src/sim.js';
import * as net from '../web/src/net.js';
import { SCALE } from '../web/src/scales.js';
import { ALL } from '../web/src/roster.js';
import { overall } from '../web/src/stats.js';
import { scales } from '../tools/make_scales.mjs';
import { scrapper, table } from './duel.mjs';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} against ${b}`);
/** Two phones at a table, seated and fighting. */
function seated(opt = {}) {
  const T = table(opt); const a = T.phone(0); T.run(0.5); const b = T.phone(1); T.run(1.5, null, () => T.room.state === 'playing');
  assert.equal(T.room.state, 'playing'); return { T, a, b };
}
const fought = (T) => T.room.state === 'over' || (!T.room.match && T.now > 3000);

test('a whole fight over a slow line: both phones end up with the server\'s result, each from his own corner', () => {
  for (const [delay, jitter, seed] of [[15, 5, 3], [60, 40, 1], [150, 80, 5]]) {
    const { T, a, b } = seated({ delay, jitter, seed }), bots = [scrapper(seed), scrapper(seed + 40)];
    const m = T.room.match;
    assert.ok(T.run(400, (P) => bots[P.i](P, T), () => m.phase === 'over'), 'it ends'); T.run(1.5);
    const r = m.result;
    assert.equal(a.match.phase, 'over'); assert.equal(b.match.phase, 'over');
    assert.equal(a.match.result.winner, r.winner); assert.equal(b.match.result.winner, r.winner === 'p' ? 'f' : r.winner === 'f' ? 'p' : null);
    near(a.match.p.hp, m.p.hp, 1e-3, 'host health'); near(a.match.f.hp, m.f.hp, 1e-3, 'guest health on the host');
    near(b.match.p.hp, m.f.hp, 1e-3, 'guest health'); near(b.match.f.hp, m.p.hp, 1e-3, 'host health on the guest');
    near(b.match.p.x, -m.f.x, 1e-3, 'turned round the middle');
    assert.equal(a.events.filter((e) => e.ev === 'over').length, 1); assert.equal(b.events.filter((e) => e.ev === 'over').length, 1);
    // Every landed punch is heard once on each phone, told from its own corner.
    const hits = (P, who) => P.events.filter((e) => e.ev === 'hit' && e.who === who).length;
    assert.equal(hits(a, 'p'), hits(b, 'f')); assert.equal(hits(a, 'f'), hits(b, 'p'));
    assert.ok(hits(a, 'p') + hits(a, 'f') > 5, 'punches landed');
  }
});

test('my punch is on my screen at once, and the server\'s word does not start it again', () => {
  const { T, a } = seated({ delay: 80, seed: 2 }); T.run(1);
  const m = a.match; m.punch('straight', 'L'); T.step();
  const act = m.p.act; assert.equal(act?.k, 'punch', 'thrown on the next tick');
  assert.equal(T.room.match.p.act, null, 'the server has not heard of it yet');
  let seen = false;
  T.run(0.5, null, () => { if (T.room.match.p.act?.k === 'punch') seen = true; if (m.p.act && m.p.act.k === 'punch') assert.equal(m.p.act, act, 'the same punch all along'); return false; });
  assert.ok(seen, 'the server has played it');
  assert.equal(a.events.filter((e) => e.ev === 'punch' && e.who === 'p').length, 1, 'heard once');
  assert.equal(a.match.sent.length, 0, 'and it has been acknowledged');
});

test('a finishing move between two people: the same one on both phones, blow by blow, and each may use it, refuse it or be saved by the bell of his own legs', () => {
  for (const seat of [0, 1]) for (const [what, delay] of [['end', 60], ['end', 150], ['refused', 60], ['up', 60]]) {
    const { T, a, b } = seated({ delay, jitter: 20, seed: 6 + seat }), me = [a, b][seat], him = [b, a][seat], m = T.room.match, P = seat ? m.f : m.p, F = seat ? m.p : m.f; T.run(1);
    m.stand(1.3); P.grit = 70; F.hp = F.max * 0.25; F.stun = 1.7; T.run(0.6, null, () => me.match.chance() !== ''); assert.equal(me.match.chance(), 'gong', 'offered on his glass'); assert.equal(him.match.chance(), '', 'and not on the other');
    const from = [a.events.length, b.events.length]; me.match.special(); T.run(0.22); if (what === 'refused') me.match.evade(1); if (what === 'up') F.stun = 0.01; T.run(3);
    const of = (X, ev, who) => X.events.slice(from[X.i]).filter((e) => e.ev === ev && e.who === who), end = what === 'end';
    for (const [X, mine, his] of [[me, 'p', 'f'], [him, 'f', 'p']]) {
      const tell = `${what}, seat ${seat}, ${delay} ms, ${X === me ? 'his' : 'the other'} phone`; assert.equal(of(X, 'finisher', mine).length, 1, tell); assert.equal(of(X, 'sealed', mine).length, end ? 1 : 0, tell); assert.equal(of(X, 'fizzle', mine).length, end ? 0 : 1, tell); if (!end) assert.equal(of(X, 'fizzle', mine)[0].why, what, tell);
      assert.deepEqual(of(X, 'hit', his).filter((e) => e.beat).map((e) => e.beat), end ? [1, 2, 3] : [], tell); assert.equal(of(X, 'knockdown', his).length, end ? 1 : 0, tell); assert.equal(X.match.p.act?.beats, undefined);
    }
    near(me.match.p.grit, P.grit, 1e-3, 'grit'); near(him.match.p.hp, F.hp, 1e-3, 'health');
  }
});
test('a series between two people: one order, every blow seen once on both phones, in the same order', () => {
  for (const delay of [20, 60, 110]) for (const [end, id, n] of [['hook', 'grandine', 4], ['upper', 'argano', 2]]) {
    const { T, a, b } = seated({ delay, seed: 9 }), m = T.room.match; T.run(1); m.stand(1.12); m.p.grit = 60; m.p.run = 1.2; m.p.runEnd = end; T.run(0.3); const from = [a.events.length, b.events.length]; assert.equal(a.match.offers()?.id, id, `${id}, ${delay} ms: the phone knows that it can`); a.match.special(); T.run(1.9);
    for (const [X, who, k] of [[a, 'p', 0], [b, 'f', 1]]) { const E = X.events.slice(from[k]).filter((e) => e.ev === 'punch' && e.who === who && e.move === id); assert.deepEqual(E.map((e) => e.i || 0), [...Array(n).keys()], `${id}, ${delay} ms, ${k ? 'the other' : 'his'} phone: ${E.map((e) => e.i || 0)}`); }
    assert.ok(m.p.stat.landed >= 1); assert.equal(a.match.p.run, 0);
  }
});
test('a special counter between two people is the same punch on both phones', () => {
  const { T, a, b } = seated({ delay: 60, seed: 9 }), m = T.room.match; T.run(1); m.stand(1.3); m.p.grit = 60; m.p.counter = 1.2; m.p.after = 'side'; m.p.loaded = 'R'; T.run(0.3); a.match.special(); T.run(1.2);
  for (const [X, who] of [[a, 'p'], [b, 'f']]) { const e = X.events.filter((q) => q.ev === 'punch' && q.who === who && q.move); assert.equal(e.length, 1); assert.equal(e[0].move, 'risacca'); const h = X.events.filter((q) => q.ev === 'hit' && q.who !== who && q.move); assert.equal(h.length, 1); } near(a.match.p.grit, m.p.grit, 1e-3, 'grit');
});
test('a phone never decides what a punch does', () => {
  const { T, a } = seated({ delay: 0, seed: 4 }); T.run(1);
  const m = a.match; let hit = false;
  m.receive = () => {}; // the server's word no longer arrives
  for (let i = 0; i < 600; i++) { if (i % 60 === 0) m.punch('straight', 'R'); m.move(0, 1); m.step(); hit ||= m.drain().some((e) => e.ev === 'hit' || e.ev === 'block'); }
  assert.ok(!hit); assert.equal(m.f.hp, m.f.max);
});

test('the other corner\'s picture, turned round twice, is the first one again', () => {
  const { T } = seated({ delay: 30, seed: 8 }), bots = [scrapper(8), scrapper(9)];
  T.run(12, (P) => bots[P.i](P, T));
  const s = net.snapshot(T.room.match), back = net.mirror(net.mirror(s));
  assert.equal(JSON.stringify(back.m), JSON.stringify(s.m));
  for (const i of [0, 1]) for (let j = 0; j < net.MOVING.length; j++) {
    const k = net.MOVING[j];
    if (k === 'yaw' || k === 'see') near(Math.cos(back.b[i][j] - s.b[i][j]), 1, 1e-6, k);
    else if (typeof s.b[i][j] === 'number') near(back.b[i][j], s.b[i][j], 2e-4, k);
    else assert.equal(JSON.stringify(back.b[i][j]), JSON.stringify(s.b[i][j]), k);
  }
  assert.equal(JSON.stringify(net.apply(s, net.delta(s, back))), JSON.stringify(back), 'a picture and its changes make the next one');
});

test('everything that changes in a boxer travels: nothing is forgotten when the rules grow', () => {
  const known = new Set([...net.MOVING, ...net.FIXED]), fresh = Object.keys(new Match({ player: net.fighter('gru').spec, rival: net.fighter('falco') }).p);
  for (const k of fresh) assert.ok(known.has(k), `${k} is neither sent nor fixed`);
  const { T } = seated({ delay: 10, seed: 6 }), bots = [scrapper(6), scrapper(60)];
  T.run(60, (P) => bots[P.i](P, T), () => fought(T));
  for (const b of [T.room.match?.p, T.room.match?.f]) for (const k of Object.keys(b || {})) assert.ok(known.has(k), `${k} appeared during the fight`);
});

test('the sizes a server uses are those of the bodies the game draws', () => {
  assert.deepEqual(SCALE, scales());
  for (const f of ALL) assert.ok(SCALE[f.id], `${f.id} has no size`);
});

test('in a friendly match every boxer is worth the same, and keeps his own shape', () => {
  for (const f of ALL) {
    const st = net.level(f.id);
    near(overall(st), net.LEVEL, 1, f.id);
    assert.ok(Object.values(st).every((v) => v >= 40 && v <= 85), f.id);
    assert.equal(net.fighter(f.id).spec.recipes.length, 1, f.id);
  }
  assert.ok(net.level('gru').chin > net.level('gru').speed, 'the big man is still the big man');
  const own = net.OWN.map((id) => JSON.stringify(net.fighter(id).spec));
  assert.ok(own.every((s) => s === own[0]), 'the four own faces are one boxer');
});

test('orders are checked, rebuilt and nothing else gets through', () => {
  assert.equal(net.order({ k: 'punch', type: 'kick' }), null);
  assert.equal(net.order({ k: 'finish' }), null);
  assert.equal(net.order(null), null);
  assert.deepEqual(net.order({ k: 'move', r: 9, f: -9, speed: 3 }), { k: 'move', r: 1, f: -1 });
  assert.deepEqual(net.order({ k: 'move', r: 'x', f: NaN }), { k: 'move', r: 0, f: 0 });
  assert.deepEqual(net.order({ k: 'side', dir: -7, t: 5 }), { k: 'side', dir: -1 });
  assert.deepEqual(net.order({ k: 'punch', type: 'hook', side: 'Z', dmg: 999 }), { k: 'punch', type: 'hook', side: '', swap: false, g: 0 });
});

test('the door of the room: two players, the right version, a boxer that exists', () => {
  const R = new Room(), got = () => { const c = { out: [], closed: false }; c.conn = { send: (m) => c.out.push(m), close: () => { c.closed = true; } }; return c; };
  const hello = (c, extra) => R.message(c.conn, { t: 'hello', v: net.PROTOCOL, boxer: 'p_nino', ...extra }, 0);
  let c = got(); hello(c, {}); assert.equal(c.out[0].why, 'none', 'nobody to join');
  c = got(); hello(c, { create: true, v: 0 }); assert.equal(c.out[0].why, 'version');
  c = got(); hello(c, { create: true, boxer: 'nobody' }); assert.equal(c.out[0].why, 'bad');
  const a = got(); hello(a, { create: true, name: ' <Ada>\u202e  della palestra lunghissima ', gear: ['g_oro', 'DROP TABLE', 5] });
  assert.equal(a.out[0].t, 'hi');
  c = got(); hello(c, { create: true }); assert.equal(c.out[0].why, 'taken');
  const b = got(); hello(b, {}); assert.equal(b.out[0].t, 'hi'); assert.equal(b.out[1].t, 'go');
  assert.equal(b.out[1].foe.name, 'Ada della palest'); assert.deepEqual(b.out[1].foe.gear, ['g_oro']);
  c = got(); hello(c, {}); assert.equal(c.out[0].why, 'full');
});

const door = () => {
  const R = new Room();
  const caller = () => { const c = { out: [], closed: false }; c.conn = { send: (m) => c.out.push(m), close: () => { c.closed = true; } }; c.say = (msg, now) => R.message(c.conn, msg, now); c.hello = (extra, now) => c.say({ t: 'hello', v: net.PROTOCOL, boxer: 'p_nino', ...extra }, now); return c; };
  return { R, caller };
};

test('who makes a room may go off to send the invitation: the seat waits, and the friend may come in meanwhile', () => {
  const { R, caller } = door(), a = caller(); a.hello({ create: true }, 0);
  const token = a.out[0].token; R.leave(a.conn, 1000);
  assert.ok(!R.empty, 'the seat is kept'); R.tick(60000);
  const b = caller(); b.hello({}, 61000);
  assert.equal(b.out[0].t, 'hi'); assert.equal(b.out[1].t, 'go'); assert.ok(b.out.some((m) => m.t === 'wait' && m.on), 'he is told that the other is away');
  b.say({ t: 'ready' }, 62000); assert.equal(R.state, 'loading', 'no bell without the host');
  const back = caller(); back.hello({ token }, 65000);
  assert.equal(back.out[0].t, 'hi'); assert.equal(back.out[1].t, 'go'); assert.equal(back.out[1].resume, true);
  back.say({ t: 'ready' }, 66000); assert.equal(R.state, 'playing');
  assert.ok(b.out.some((m) => m.t === 'wait' && !m.on));
});

test('a room nobody comes back to closes after three minutes, and who leaves on purpose closes it at once', () => {
  const { R, caller } = door(), a = caller(); a.hello({ create: true }, 0); R.leave(a.conn, 1000);
  R.tick(180000); assert.ok(!R.empty); R.tick(182000); assert.ok(R.empty);
  const c = caller(); c.hello({ create: true }, 200000); assert.equal(c.out[0].t, 'hi', 'the code is free again');
  c.say({ t: 'bye' }, 201000); assert.ok(R.empty && c.closed);
});

test('a room left open and forgotten closes after a quarter of an hour, and tells whoever is still there', () => {
  const { R, caller } = door(), late = (c) => c.closed && c.out.at(-1).why === 'late', min = 60000;
  const a = caller(); a.hello({ create: true }, 0); for (let t = 0; t <= 14 * min; t += min) R.tick(t);
  assert.ok(!R.empty && !a.closed); R.tick(15 * min + 1); assert.ok(late(a) && R.empty);
  // The same room, hours later: the new host has his own quarter of an hour, and a friend who comes in starts it again.
  const b = caller(), c = caller(), T = 500 * min; b.hello({ create: true }, T); R.tick(T + 1000); assert.ok(!b.closed);
  c.hello({}, T + 14 * min); R.tick(T + 20 * min); assert.ok(!b.closed && !c.closed && R.state === 'loading');
  R.tick(T + 30 * min); assert.ok(late(b) && late(c) && R.empty);
});

test('who connects and says nothing is shown the door, and does not keep the room', () => {
  const { R, caller } = door(), a = caller(), b = caller(); R.knock(a.conn, 0); R.knock(b.conn, 0);
  assert.ok(!R.empty, 'somebody is at the door'); a.hello({ create: true }, 5000); a.say({ t: 'ready' }, 5000); b.say({ t: 'ready' }, 5000);
  R.tick(9000); assert.ok(!b.closed); R.tick(11000); assert.ok(b.closed && !a.closed && !R.empty);
  a.say({ t: 'bye' }, 12000); assert.ok(R.empty); R.knock(b.conn, 13000); R.leave(b.conn, 13500); assert.ok(R.empty);
});

test('whoever comes late still leaves the host the time to come back', () => {
  const { R, caller } = door(), a = caller(); a.hello({ create: true }, 0);
  const token = a.out[0].token; R.leave(a.conn, 1000); R.tick(120000);
  const b = caller(); b.hello({}, 150000); R.tick(150500); R.tick(200000);
  assert.ok(!b.out.some((m) => m.t === 'gone') && R.state === 'loading', 'the room is still there');
  const back = caller(); back.hello({ token }, 200500); assert.equal(back.out[1].t, 'go');
});

test('a line that dies without a word: the fight stops after three seconds, not when the socket finds out', () => {
  const { T, a, b } = seated({ delay: 20, seed: 14 }); T.run(2);
  b.online = false; T.run(4);
  assert.ok(a.match.paused, 'the other one is told'); const clock = T.room.match.ticks; T.run(2); assert.equal(T.room.match.ticks, clock, 'and nobody hits a boxer that cannot answer');
  b.online = true; T.run(1.5);
  assert.ok(!a.match.paused && T.room.match.ticks > clock, 'at its first word the fight goes on');
  near(b.match.p.hp, T.room.match.f.hp, 1e-3, 'with the fight as it is');
  b.online = false; T.run(14); assert.equal(a.match.phase, 'over'); assert.equal(a.match.result.how, 'ABBANDONO'); assert.equal(a.match.result.winner, 'p');
});

test('a flood of messages is thrown away', () => {
  const { T, a } = seated({ delay: 0, seed: 11 }); T.run(1);
  for (let i = 0; i < 1000; i++) T.room.message(a.conn, { t: 'ping', c: i }, T.now);
  assert.ok(a.down.due(T.now + 1e9).filter((m) => m.t === 'pong').length <= 121);
});

test('a phone that drops out has ten seconds to come back; after that it has lost', () => {
  const { T, a, b } = seated({ delay: 20, seed: 12 }); T.run(2);
  b.online = false; T.room.leave(b.conn, T.now); T.run(0.5);
  assert.ok(a.got.some((m) => m.t === 'wait' && m.on), 'the other one is told'); assert.ok(a.match.paused);
  const clock = T.room.match.ticks; T.run(3); assert.equal(T.room.match.ticks, clock, 'and the fight stands still');
  // Back with his token, from a new socket.
  const b2 = T.phone(1, { token: b.token, create: false }); b2.match = b.match; T.run(1);
  assert.equal(b2.seat, 'f'); assert.ok(!a.match.paused); T.run(1); assert.ok(T.room.match.ticks > clock);
  near(b2.match.p.hp, T.room.match.f.hp, 1e-3, 'with the fight as it is');
  b2.online = false; T.room.leave(b2.conn, T.now); T.run(11);
  assert.equal(a.match.phase, 'over'); assert.equal(a.match.result.winner, 'p'); assert.equal(a.match.result.how, 'ABBANDONO');
  assert.ok(a.got.some((m) => m.t === 'gone'));
});

test('a rematch needs both, and starts from zero', () => {
  const { T, a, b } = seated({ delay: 10, seed: 13 }), bots = [scrapper(13), scrapper(31)];
  assert.ok(T.run(400, (P) => bots[P.i](P, T), () => T.room.state === 'over')); T.run(0.5);
  a.send({ t: 'again' }); T.run(0.5); assert.equal(T.room.state, 'over'); assert.ok(b.got.some((m) => m.t === 'again'));
  b.send({ t: 'again' }); T.run(3, null, () => T.room.state === 'playing');
  assert.equal(T.room.state, 'playing'); assert.equal(T.room.match.p.hp, T.room.match.p.max); assert.equal(T.room.match.round, 1);
  T.run(0.5); assert.equal(a.match.p.hp, a.match.p.max); assert.equal(a.match.phase, 'fight');
});
