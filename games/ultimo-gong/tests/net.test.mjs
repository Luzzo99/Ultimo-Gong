// Two people: the room that decides, the two phones that show it, and what travels between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../server/room.js';
import { NetMatch } from '../web/src/netmatch.js';
import { Match } from '../web/src/sim.js';
import * as net from '../web/src/net.js';
import { AIR } from '../web/src/moves.js';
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

test('a room nobody comes back to closes after ten minutes, and who leaves on purpose closes it at once', () => {
  const { R, caller } = door(), a = caller(); a.hello({ create: true }, 0); R.leave(a.conn, 1000);
  R.tick(600000); assert.ok(!R.empty); R.tick(602000); assert.ok(R.empty);
  const c = caller(); c.hello({ create: true }, 620000); assert.equal(c.out[0].t, 'hi', 'the code is free again');
  c.say({ t: 'bye' }, 621000); assert.ok(R.empty && c.closed);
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
  assert.ok(!R.empty, 'somebody is at the door'); a.hello({ create: true }, 3000); a.say({ t: 'ready' }, 3000);
  R.tick(4000); assert.ok(!b.closed); R.tick(6000); assert.ok(b.closed && !a.closed && !R.empty);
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

test('at the door only one word is good, and nobody keeps it shut by standing in it', () => {
  const { R, caller } = door(), a = caller(), b = caller(); a.hello({ create: true }, 0); for (const junk of [{ t: 'ready' }, null, 7, 'hello', {}]) { const x = caller(); R.knock(x.conn, 100, false); x.say(junk, 100); assert.ok(x.closed, JSON.stringify(junk)); x.hello({}, 200); assert.equal(x.out.length, 0, 'what comes after is not listened to'); } assert.equal(R.seats.f, null);
  const crowd = Array.from({ length: 30 }, caller); for (const x of crowd) { assert.equal(R.shut(false), ''); R.knock(x.conn, 1000, false); } assert.ok(R.door.size <= 8); assert.ok(crowd[0].closed && !crowd.at(-1).closed, 'the first that says nothing goes first'); R.knock(b.conn, 1000, false); for (const x of crowd.slice(0, 7)) R.knock(caller().conn, 1000, false); b.hello({}, 1050); assert.equal(b.out[0].seat, 'f', 'there is always time to say who one is');
  assert.equal(R.shut(false), 'full', 'both are here: a stranger is not even let to the door'); assert.equal(R.shut(false, true), '', 'whoever says that he has a place is'); const c = caller(); R.knock(c.conn, 1100, false); c.hello({}, 1100); assert.deepEqual(c.out, [{ t: 'no', why: 'full' }], 'but he has to prove it');
});

test('a flood of messages is thrown away, and in the end the line is cut: it costs him what a line that falls costs', () => {
  for (const junk of [{ t: 'zz' }, null, 'x', { t: 'ping', c: 1 }]) { const { T, a, b } = seated({ delay: 0, seed: 11 }), R = T.room; T.run(1); let n = 0; while (a.open && n < 5000) { n++; R.message(a.conn, junk, T.now); } assert.ok(n > 400 && n < 440, `${JSON.stringify(junk)}: ${n}`); assert.ok(R.seats.p.lost && R.paused); a.online = false; T.run(0.2); const c = T.phone(0, { token: a.token }); c.match = a.match; T.run(0.5); assert.ok(!R.paused); assert.equal(R.seats.p.used, 1000); assert.equal(R.state, 'playing'); assert.ok(b.open); }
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

/** Taps and guard, about three orders a second, as on the glass; on the floor he taps to get up. */
const thumbs = () => { let next = 0, g = 0; return (P, T) => { const m = P.match; if (m.phase === 'count') { if (m.count?.who === 'p' && T.now > next) { next = T.now + 160; m.tap((P.k = !P.k) ? 'L' : 'R'); } return; } if (m.phase !== 'fight' || T.now < next) return; next = T.now + 380; g++; if (g % 5 === 0) return m.guard(true); if (g % 5 === 1) m.guard(false); m.punch(['straight', 'hook', 'body', 'upper'][g % 4], g % 2 ? 'L' : 'R'); }; };
/** His page is loaded again: another one, with the same place and nothing else. */
const reload = (T, P) => { P.online = false; T.room.leave(P.conn, T.now); T.run(1); const c = T.phone(P.i, { token: P.token, load: true }); T.run(1); c.send({ t: 'away', on: false }); T.run(0.3); return c; };
test('a page loaded again after many orders: his punches, his guard and his taps on the floor count as before', () => {
  for (const seed of [5, 8]) {
    const { T, a, b } = seated({ delay: 40, seed }), R = T.room, m = R.match, B = thumbs(); m.p.power = m.f.power = 0.01; T.run(30, (P) => P === b && B(P, T)); assert.ok(R.seats.f.last > 60, String(R.seats.f.last)); assert.equal(m.phase, 'fight'); let c = reload(T, b); assert.equal(R.paused, false); assert.equal(c.match.n < 5, true, 'a page counts from one');
    T.run(0.5); m.stand(1.2); T.run(0.3); const was = m.f.stat.thrown; c.match.punch('straight', 'L'); T.run(0.4); assert.equal(m.f.stat.thrown, was + 1, 'his first punch is thrown'); assert.equal(c.events.filter((e) => e.ev === 'punch' && e.who === 'p').length, 1, 'and seen once'); c.match.guard(true); T.run(0.4); assert.equal(m.f.guardOn, true); c.match.guard(false); T.run(0.4); assert.equal(m.f.guardOn, false);
    const n = c.match.n; m.f.hp = 0; m.knockdown(m.f, { type: 'hook', side: 'L' }); T.run(0.5); c = reload(T, c); assert.ok(n > 1); assert.equal(m.phase, 'count'); const C = thumbs(); assert.ok(T.run(9, (P) => P === c && C(P, T), () => m.phase === 'fight'), 'he gets up'); assert.equal(m.f.hp > 0, true); assert.ok(a.open);
  }
});
test('gloves never stay up by themselves: let go behind another app, with the line down, or by a page that is no longer there; and those that go up while the ring waits are up when it begins again', () => {
  const start = () => { const { T, a, b } = seated({ delay: 40, seed: 3 }); T.run(1); return { T, a, b, m: T.room.match }; }; let { T, a, b, m } = start(); b.match.guard(true); T.run(0.4); assert.equal(m.f.guardOn, true); b.send({ t: 'away', on: true }); b.match.guard(false); T.run(1); b.send({ t: 'away', on: false }); T.run(0.5); assert.deepEqual([m.f.guardOn, b.match.p.guardOn], [false, false], 'behind another app');
  ({ T, a, b, m } = start()); b.match.guard(true); T.run(0.4); b.online = false; T.room.leave(b.conn, T.now); b.match.guard(false); T.run(1); const c = T.phone(1, { token: b.token }); c.match = b.match; c.match.send = c.send; T.run(1); c.match.punch('straight', 'L'); T.run(1); assert.deepEqual([m.f.guardOn, c.match.p.guardOn], [false, false], 'with the line down');
  ({ T, a, b, m } = start()); b.match.guard(true); T.run(0.4); const d = reload(T, b); T.run(0.5); assert.deepEqual([m.f.guardOn, d.match.p.guardOn], [false, false], 'loaded again');
  ({ T, a, b, m } = start()); a.send({ t: 'away', on: true }); T.run(0.5); b.match.guard(true); T.run(0.5); assert.ok(m.f.guardT > 1, 'nobody waits for a punch with the ring standing still, to turn it aside'); a.send({ t: 'away', on: false }); T.run(0.5); assert.deepEqual([m.f.guardOn, b.match.p.guardOn], [true, true], 'while the ring waits'); m.f.guard = 1; m.f.guardOn = false; T.run(0.5); assert.equal(m.f.guardOn, false, 'and a guard that has been broken does not go up again by itself');
});
test('nobody slows the fight down by saying again and again that he is back, nor by taking his own place again', () => {
  for (const [what, how] of [['nothing', null], ['away off', (T, R, a) => R.message(a.conn, { t: 'away', on: false }, T.now)], ['his place', (T, R, a) => { a.conn = { send: () => {}, close: () => {} }; R.message(a.conn, { t: 'hello', v: net.PROTOCOL, token: a.token }, T.now); }]]) {
    const { T, a, b } = seated({ delay: 0, seed: 2 }), R = T.room; T.run(1); const from = R.match.ticks, t0 = T.now; let due = 0; for (let i = 0; i < 600; i++) { T.now += 16; T.now % 1000 < 16 && [a, b].forEach((P) => R.message(P.conn, { t: 'ping', c: 1 }, T.now)); if (how && ++due % (what === 'his place' ? 6 : 1) === 0) how(T, R, a); R.tick(T.now); } const went = (R.match.ticks - from) / 120, clock = (T.now - t0) / 1000; near(went, clock, 0.05, `${what}: seconds of fight in ${clock} s`); assert.equal(R.seats.p.used, 0);
  }
});

test('a rematch needs both, and starts from zero', () => {
  const { T, a, b } = seated({ delay: 10, seed: 13 }), bots = [scrapper(13), scrapper(31)];
  assert.ok(T.run(400, (P) => bots[P.i](P, T), () => T.room.state === 'over')); T.run(0.5);
  a.send({ t: 'again' }); T.run(0.5); assert.equal(T.room.state, 'over'); assert.ok(b.got.some((m) => m.t === 'again'));
  b.send({ t: 'again' }); T.run(3, null, () => T.room.state === 'playing');
  assert.equal(T.room.state, 'playing'); assert.equal(T.room.match.p.hp, T.room.match.p.max); assert.equal(T.room.match.round, 1);
  T.run(0.5); assert.equal(a.match.p.hp, a.match.p.max); assert.equal(a.match.phase, 'fight');
});

// ---- what must not be seen, and how long one may be away ---------------------------------------------
const HIDDEN = ['last', 'stCap', 'guard', 'guardT', 'daze', 'counter', 'counterK', 'loaded', 'suits', 'run', 'runEnd', 'grit', 'rest', 'invul', 'streak', 'streakT', 'downsRound', 'getup', 'chain', 'chainT', 'armor', 'dodges', 'dodgeT', 'bal', 'coil', 'coilK', 'coilT', 'held', 'loadT', 'fresh', 'after', 'card', 'io'];
test('a phone is told of the other boxer only what its screen shows: no orders that wait, no grit, no openings, no seed', () => {
  for (const seed of [4, 9]) {
    const { T, a, b } = seated({ delay: 30, seed }), bots = [scrapper(seed), scrapper(seed + 40)], names = new Set(), acts = new Set(); T.run(60, (P) => bots[P.i](P, T), () => T.room.state === 'over'); let n = 0, own = 0, blocks = 0;
    for (const P of [a, b]) { let grit = 0, hp = 1e9, near = false; for (const m of P.got) {
      if (m.t === 's') { for (let i = 0; i < m.s.b[0].length; i += 2) if (net.MOVING[m.s.b[0][i]] === 'grit') grit = m.s.b[0][i + 1]; for (let i = 0; i < m.s.b[1].length; i += 2) if (net.MOVING[m.s.b[1][i]] === 'hp') hp = m.s.b[1][i + 1]; near = grit >= 50 && hp <= P.match.f.max * 0.35; } // a finishing move is at hand: his glass shows how long it is
      if (m.t === 'go') { assert.ok(!('seed' in m)); assert.deepEqual(Object.keys(m.foe).sort(), ['boxer', 'gear', 'name']); } if (m.t !== 's') continue; n++; const [mine, his] = m.s.b;
      for (let i = 0; i < his.length; i += 2) { const k = net.MOVING[his[i]], v = his[i + 1]; names.add(k); if (HIDDEN.includes(k)) assert.equal(v, null, k); if (k === 'open' || k === 'spent' || (k === 'stun' && !near)) assert.ok(v === 0 || v === { open: 9, stun: 9, spent: AIR.again }[k], `${k} ${v}: how he stands, not for how long`); if (k === 'act' && v) for (const x in v) acts.add(x); if (k === 'stat' && v) assert.deepEqual(Object.keys(v).sort(), ['best', 'dodged', 'landed', 'parried']); } for (let i = 0; i < mine.length; i += 2) if (mine[i + 1] !== null && HIDDEN.includes(net.MOVING[mine[i]])) own++;
      for (const e of m.ev) { assert.ok(!('dmg' in e) && !('leak' in e), JSON.stringify(e)); if (e.ev === 'block') { blocks++; assert.ok([2, 4, 9].includes(e.power), `${e.power}: light, middling or heavy`); } if (e.who === 'f') { assert.ok(!['loaded', 'grit', 'nospecial', 'gasp', 'ready', 'feint'].includes(e.ev), e.ev); if (['punch', 'dodge', 'special', 'finisher', 'tapped'].includes(e.ev)) for (const k of ['n', 'load', 'commit']) assert.ok(!(k in e), `${e.ev}.${k}`); } }
    } } assert.ok(n > 500); assert.ok(blocks > 0); assert.ok(own > 500, 'of himself he knows everything'); for (const k of ['hp', 'st', 'act', 'guardOn', 'x', 'z']) assert.ok(names.has(k), `${k} is seen`); for (const k of ['dmg', 'cost', 'n', 'quality', 'why', 'heavy']) assert.ok(!acts.has(k), k); assert.deepEqual(a.match.f.grit, 0);
  }
});

test('how long the other one stays dazed is told only to whoever has a finishing move at hand, because his glass shows it', () => {
  const { T, a, b } = seated({ delay: 0, seed: 6 }), m = T.room.match, last = (P) => net.MOVING.indexOf('stun') && P.match.f.stun; T.run(0.5); m.stand(1.3); m.f.stun = 1.5; T.run(0.1); assert.equal(a.match.f.stun > 8, true, 'dazed, and no more than that'); m.p.grit = 70; m.f.hp = m.f.max * 0.3; T.run(0.1); near(last(a), m.f.stun, 0.06, 'at hand'); assert.equal(a.match.chance(), 'gong'); assert.ok(a.match.left({ k: 'finish' }) < 1); m.p.grit = 10; T.run(0.1); assert.ok(last(a) > 8); T.run(1.5); assert.equal(last(a), 0, 'and it ends when it ends'); assert.ok(b.open);
});

test('the dice are thrown by the server, one at a time: nobody can know the next from what he is told', () => {
  const R = () => { const r = new Room(), c = [0, 1].map(() => ({ out: [], send(m) { this.out.push(m); }, close() {} })); r.message(c[0], { t: 'hello', v: net.PROTOCOL, create: true, boxer: 'p_nino' }, 0); r.message(c[1], { t: 'hello', v: net.PROTOCOL, boxer: 'p_malik' }, 0); for (const x of c) r.message(x, { t: 'ready' }, 10); return r.match; }, a = R(), b = R(), throws = (m) => Array.from({ length: 200 }, () => m.rnd()), x = throws(a), y = throws(b); assert.notDeepEqual(x, y); for (const v of [...x, ...y]) assert.ok(v >= 0 && v < 1); near(x.reduce((s, v) => s + v, 0) / 200, 0.5, 0.12, 'and they are fair'); assert.notDeepEqual(throws(new Match({ player: net.fighter('p_nino').spec, rival: net.fighter('p_malik'), seed: 1 })), x);
});

test('away for ten seconds at a time and twenty in all; short ones cost a second each; when nobody is there nobody wins', () => {
  const make = () => { const R = new Room({ seed: () => 3 }), c = [0, 1].map(() => ({ out: [], send(m) { this.out.push(m); }, close() { this.closed = true; } })); R.message(c[0], { t: 'hello', v: net.PROTOCOL, create: true, boxer: 'p_nino' }, 0); R.message(c[1], { t: 'hello', v: net.PROTOCOL, boxer: 'p_malik' }, 0); for (const x of c) R.message(x, { t: 'ready' }, 0); let now = 0; const go = (ms, beat = [0, 1]) => { for (let i = 0; i < ms; i += 100) { now += 100; for (const k of beat) R.message(c[k], { t: 'ping', c: 1 }, now); R.tick(now); } }; return { R, c, go, now: () => now, say: (i, m) => R.message(c[i], m, now) }; };
  let w = make(); w.go(1000); for (let i = 0; i < 19; i++) { w.say(1, { t: 'away', on: true }); w.go(100); w.say(1, { t: 'away', on: false }); w.go(200); } assert.equal(w.R.state, 'playing'); near(w.R.seats.f.used, 19000, 1, 'a second each'); assert.equal(w.c[1].out.findLast((m) => m.t === 'back').all, 1000); w.say(1, { t: 'away', on: true }); assert.deepEqual(w.c[0].out.at(-1), { t: 'wait', on: true, why: 'away', ms: 1000, all: 1000 }); w.go(1200); const e = w.c[0].out.findLast((m) => m.t === 'end'); assert.deepEqual([e.r.winner, e.r.how, e.why], ['p', 'ABBANDONO', 'all']);
  w = make(); w.go(1000); w.say(0, { t: 'away', on: true }); w.go(9900); assert.equal(w.R.state, 'playing'); w.go(300); assert.deepEqual([w.c[1].out.findLast((m) => m.t === 'end').r.winner, w.c[1].out.findLast((m) => m.t === 'end').why], ['p', 'away']);
  w = make(); w.go(1000); w.say(0, { t: 'away', on: true }); w.go(8000); w.say(1, { t: 'away', on: true }); w.go(9000); assert.equal(w.R.state, 'playing', 'the one who had gone first does not lose while nobody waits for him'); w.go(1200); assert.equal(w.R.state, 'over'); for (const c of w.c) { const e = c.out.findLast((m) => m.t === 'end'); assert.deepEqual([e.r.winner, e.r.how, e.why], [null, 'NULLO', 'both']); }
  w = make(); w.R.match.phase = 'break'; w.R.until = w.now() + 15000; w.go(5000); w.say(0, { t: 'away', on: true }); const at = w.R.until; w.go(4000); w.say(0, { t: 'away', on: false }); assert.equal(w.R.until - at, 4000, 'the seconds of the corner stand still, and do not begin again');
});

test('outside a fight nobody may talk for ever, and the short knock is answered with the short word', () => {
  const R = new Room(), c = { out: [], send(m) { this.out.push(m); }, close() { this.closed = true; } }; R.message(c, { t: 'hello', v: net.PROTOCOL, create: true, boxer: 'p_nino' }, 0); R.message(c, { t: 'p' }, 10); assert.deepEqual(c.out.at(-1), { t: 'q' }); for (let i = 0; i < 700; i++) R.message(c, { t: 'ping', c: i }, 100 * i); assert.ok(c.closed && R.empty);
});

/** A changed phone: it sends whatever it likes, whenever it likes, over the true room. count(ev, who): how many times that has happened to that corner. again: a first fight has been fought already, and this is the rematch. */
const changed = (seed = 3, again = false) => {
  const { T, a, b } = seated({ delay: 0, seed }), told = {}; let n = 1e5; const flush = T.room.flush.bind(T.room); T.room.flush = () => { for (const e of T.room.events) told[`${e.ev} ${e.who}`] = (told[`${e.ev} ${e.who}`] || 0) + 1; return flush(); };
  const order = (P, c) => P.send({ t: 'c', n: ++n, k: 0, c }); T.run(1); if (again) { const m = T.room.match; T.run(20); order(a, { k: 'guard', on: true, low: false }); order(a, { k: 'tap', side: 'L' }); T.run(0.2); order(a, { k: 'guard', on: false, low: false }); m.round = m.rounds; m.time = 0.05; assert.ok(T.run(8, null, () => T.room.state === 'over')); for (const P of [a, b]) P.send({ t: 'again' }); assert.ok(T.run(8, null, () => T.room.state === 'playing')); assert.notEqual(T.room.match, m); n += 1e5; T.run(1); for (const k in told) delete told[k]; }
  return { T, a, b, m: T.room.match, count: (ev, who) => told[`${ev} ${who}`] || 0, order };
};
test('gloves put down and up again without rest are gloves that are up: they turn aside no more than those of a person, who raises them when the punch comes and turns aside every one', () => {
  const minute = (how, again) => {
    const { T, a, b, m, count, order } = changed(3, again); let next = 0, up = false, shot = 0; m.f.power = 0.4;
    T.run(40, (P) => { if (P === b) { if (T.now >= shot && !m.f.act) { shot = T.now + 900; m.stand(1.25); m.f.st = m.f.stMax; m.p.guard = 1; m.p.stun = 0; P.match.punch('straight', 'L'); } return; } const A = m.f.act, near_ = A?.k === 'punch' && !A.done && A.hit - A.t < 0.1; if (how === 'held') { if (!m.p.guardOn) order(P, { k: 'guard', on: true, low: false }); } else if (how === 'person') { if (near_ !== up) order(P, { k: 'guard', on: (up = near_), low: false }); } else if (T.now >= next) { next = T.now + how; for (const on of [false, true]) order(P, { k: 'guard', on, low: false }); } }, () => m.phase !== 'fight');
    return { aside: count('parry', 'p'), of: m.f.stat.thrown };
  };
  const held = minute('held'), person = minute('person'); assert.ok(held.of > 30 && person.of > 30, `${held.of} ${person.of}`); assert.ok(held.aside <= 1); assert.ok(person.aside > person.of * 0.9, `whoever raises them in time turns them aside, one after the other: ${person.aside} of ${person.of}`);
  const second = minute('person', true); assert.ok(second.of > 30 && second.aside > second.of * 0.9, `in the rematch too, which counts from nothing: ${second.aside} of ${second.of}`);
  for (const ms of [30, 60, 100, 130]) { const r = minute(ms); assert.ok(r.aside < r.of * 0.4, `down and up every ${ms} ms: ${r.aside} of ${r.of} turned aside`); }
});
test('on the canvas more taps than two thumbs can give are not counted: a phone that sends fifty a second gets up no sooner than somebody very quick, and for a person nothing changes', () => {
  const up = (rate, fall, again) => { const { T, a, m, order } = changed(3, again); m.p.downs = fall - 1; m.p.downsRound = 0; m.knockdown(m.p, { type: 'straight', side: 'R' }, false); let next = T.now, side = 0, t = 99; T.run(12, (P) => { if (P !== a || a.match.phase !== 'count') return; while (T.now >= next) { order(P, { k: 'tap', side: 'LR'[(side ^= 1)] }); next += 1000 / rate; } }, () => { if (m.count?.up) t = m.count.t; return m.phase !== 'count' || t < 99; }); return t; };
  const alone = (rate, fall) => { const m = new Match({ player: net.fighter('p_nino').spec, rival: net.fighter('p_nino'), seed: 3 }); m.start(); m.p.downs = fall - 1; m.knockdown(m.p, { type: 'straight', side: 'R' }, false); let side = 0, next = 0; for (let t = 0; t < 12; t += 1 / 120) { while (t >= next) { m.tap('LR'[(side ^= 1)]); next += 1 / rate; } m.step(); if (m.count?.up) return m.count.t; if (m.phase !== 'count') break; } return 99; };
  for (const fall of [1, 2, 3]) { for (const rate of [5, 8, 11, 13]) near(up(rate, fall), alone(rate, fall), 0.12, `fall ${fall}, ${rate} taps a second`); const quick = up(15, fall); assert.ok(quick < 9); for (const rate of [30, 57]) assert.ok(up(rate, fall) > quick - 0.45, `fall ${fall}: ${rate} a second gets up after ${up(rate, fall).toFixed(2)} s, fifteen after ${quick.toFixed(2)} s`); }
  assert.ok(up(57, 3) > 3, 'the third time it takes its time'); near(up(8, 1, true), alone(8, 1), 0.12, 'in the rematch, which counts from nothing');
});
test('«I have chosen» and «again», said over and over, are told once; a new choice counts, and so does the first word after them', () => {
  const { T, a, b, m } = changed(); m.time = 0.05; T.run(1); assert.equal(m.phase, 'break'); const told = (t) => a.got.filter((x) => x.t === t).length; for (let i = 0; i < 40; i++) { b.send({ t: 'corner', choice: ['ice', 'water', 'grit'][i % 3] }); T.run(0.02); } b.send({ t: 'corner', choice: 'ice' }); T.run(0.1); assert.deepEqual([told('chose'), T.room.seats.f.choice, m.phase], [1, 'ice', 'break']);
  a.send({ t: 'corner', choice: 'grit' }); T.run(0.2); assert.equal(m.phase, 'fight'); m.time = 0.05; T.run(1); assert.equal(m.phase, 'break'); b.send({ t: 'corner', choice: 'water' }); T.run(0.1); assert.equal(told('chose'), 2, 'the next corner is another one'); a.send({ t: 'corner', choice: 'water' }); T.run(0.2);
  T.run(120, null, () => T.room.state === 'over'); if (m.phase === 'break') { for (const P of [a, b]) P.send({ t: 'corner', choice: 'water' }); T.run(80, null, () => T.room.state === 'over'); } assert.equal(T.room.state, 'over'); for (let i = 0; i < 40; i++) { b.send({ t: 'again' }); T.run(0.02); } assert.deepEqual([told('again'), T.room.state], [1, 'over']); const nth = T.room.nth; a.send({ t: 'again' }); T.run(0.3); assert.equal(T.room.nth, nth + 1, 'both have asked');
});
test('one gesture is one punch: a phone that goes on changing what it was pays for every one, and shows no more than it throws', () => {
  assert.equal(net.order({ k: 'punch', type: 'hook', side: 'L', swap: true, g: 7 }).swap, false, 'no hand of today changes a punch that has begun');
  const { T, a, m, count, order } = changed(); m.stand(3); let i = 0, next = 0; const was = m.p.st; T.run(3, (P) => { if (P !== a || T.now < next) return; next = T.now + 60; order(P, { k: 'punch', type: ['straight', 'hook', 'upper', 'body'][i++ % 4], side: 'L', swap: true, g: 7 }); }); assert.equal(count('punch', 'p'), m.p.stat.thrown, `${count('punch', 'p')} seen by the other one, ${m.p.stat.thrown} thrown`); assert.ok(m.p.stat.thrown > 3); assert.ok(was - m.p.st > 15, `breath ${was.toFixed(0)}, then ${m.p.st.toFixed(0)}`);
});
