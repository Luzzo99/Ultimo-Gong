// The training sessions online: the rule of the seven, the gems, the tickets, and the exercises played again by the server. Everything goes by a clock that the
// tests move; only the last ones go through a real port, and they need `npm install` in server/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Api, digest } from '../server/api.js';
import { CONFIG } from '../server/config.js';
import { Folder, Memory } from '../server/store.js';
import { applyTraining, buy, drop, finish, grant, look, open, quote, start, tick } from '../server/training.js';
import { exercise } from '../web/src/exercise.js';
import { KINDS, LEVELS } from '../web/src/games.js';
import { can, replay, ring, RULES } from '../web/src/replay.js';
import { SCALE } from '../web/src/scales.js';
import { rng } from '../web/src/sim.js';
import { MOST, pack, unpack } from '../web/src/tape.js';
import { human, PEOPLE } from './gymbots.mjs';

const T0 = 1.8e12 - (1.8e12 % 86400000) + 3600000, MIN = 60000, C = { ...CONFIG, welcome: { gems: 0 } }, EVERY = (C.sessions.minutes * MIN) / C.sessions.size, PLAYED = KINDS.filter(can);
const fresh = (gems = 0) => { const a = open('a'.repeat(24), 'h', T0, C); if (gems) grant(a, T0, gems, 'test-gems'); return a; };
let serial = 0; const chance = () => ({ id: `t${++serial}`, seed: (serial * 7919) >>> 0 }), go = (a, now, kind = 'bag', level = 0) => start(a, now, { kind, level, rules: RULES }, chance(), C);
/** Somebody plays the exercise of a ticket, with everything on the tape. Whoever has no way to play it hits at random. */
function perform(t, who = 'bravo', seed = 1) {
  const D = exercise(t.kind, t), m = D.m; let act, k = 0;
  if (!m) { const { command, tell } = D; let on = false; const say = (c) => { on = true; const r = tell.call(D, c); on = false; return r; }; D.command = (c) => (on ? command.call(D, c) : say(c)); D.tell = say; }
  const wild = () => { const r = rng(seed); return () => { if (r() < 0.05) D.command({ k: 'punch', type: 'straight', side: r() < 0.5 ? 'L' : 'R', ago: 0 }); }; };
  try { act = human(D, PEOPLE[who], seed); act(); } catch { act = m ? () => {} : wild(); }
  while (!D.over && k++ < 120 * 100) { if (m) D.step(1 / 120); else { D.advance(1 / 120); D.drain(); } if (D.over) break; act(); if (t.kind === 'block' && !D.now) m.guard(false); }
  return D;
}
const sent = (t, D) => ({ ticket: t.id, tape: JSON.parse(JSON.stringify(pack(D.tape))), seen: { points: D.y.points, stars: D.y.stars } }), secs = (D) => (D.m ? D.m.ticks : D.ticks) * (1000 / 120);

test('seven sessions, and they come back one at a time, one every sixtieth over seven of an hour', () => {
  const a = fresh(); assert.equal(look(a, T0, C).sessions.left, 7); assert.equal(look(a, T0, C).sessions.next, 0);
  for (let i = 0; i < 7; i++) { const r = go(a, T0, 'bag'); assert.ok(r.ticket); a.ticket = null; assert.equal(a.left, 6 - i); }
  assert.equal(go(a, T0).error, 'none'); let s = look(a, T0, C).sessions; assert.equal(s.next, Math.ceil(EVERY)); assert.equal(s.full, 60 * MIN);
  assert.equal(look(a, T0 + Math.floor(EVERY) - 1, C).sessions.left, 0); assert.equal(look(a, T0 + Math.ceil(EVERY), C).sessions.left, 1);
  for (let i = 2; i <= 7; i++) assert.equal(look(a, T0 + Math.ceil(i * EVERY), C).sessions.left, i); s = look(a, T0 + 5 * 3600000, C).sessions; assert.deepEqual([s.left, s.next, s.full], [7, 0, 0], 'never more than seven');
  // Time that has gone by with nothing to give back is not saved up: the clock of the next one starts when one is spent.
  go(a, T0 + 6 * 3600000); assert.equal(look(a, T0 + 6 * 3600000 + 60000, C).sessions.next, Math.ceil(EVERY) - 60000);
});

test('looking a thousand times or once is the same: no crumb of time is lost or made', () => {
  const a = fresh(), b = fresh(), r = rng(5); a.left = b.left = 0; a.fast = b.fast = T0 + 11 * MIN; let t = T0;
  for (let i = 0; i < 1000; i++) { t += Math.floor(r() * 3500); tick(a, t, C); } tick(b, t, C); assert.deepEqual([a.left, a.got], [b.left, b.got]); assert.ok(Number.isInteger(a.got)); assert.ok(a.left > 0 && a.left < 7);
});

test('a clock that goes back changes nothing, and time starts again from where it was', () => {
  const a = fresh(); a.left = 2; tick(a, T0 + MIN, C); const was = JSON.stringify(a);
  for (const t of [T0, T0 - 9e9, 0]) { tick(a, t, C); assert.equal(JSON.stringify(a), was); } assert.equal(look(a, T0, C).sessions.next, Math.ceil(EVERY) - MIN); assert.equal(look(a, T0 + 2 * MIN, C).sessions.next, Math.ceil(EVERY) - 2 * MIN);
  const b = fresh(); const { ticket } = go(b, T0); assert.equal(finish(b, T0 - 9e9, { ticket: ticket.id, tape: [] }, C).error, 'soon', 'an exercise does not end before it has begun');
});

test('a session for gems: the price is seen first, paid once, never on credit', () => {
  const a = fresh(35), S = C.shop.session, key = 'purchase-1'; assert.equal(quote(a, T0, 'session', C).why, 'full'); assert.equal(buy(a, T0, { what: 'session', key, price: S.gems }, C).error, 'full'); assert.equal(a.gems, 35);
  a.left = 0; tick(a, T0 + MIN, C); const q = quote(a, T0 + MIN, 'session', C); assert.deepEqual([q.gems, q.have, q.after, q.left, q.today, q.why], [S.gems, 35, 35 - S.gems, 1, S.day, '']);
  for (const bad of [undefined, 0, S.gems - 1, String(S.gems), NaN]) { const r = buy(a, T0 + MIN, { what: 'session', key, price: bad }, C); assert.equal(r.error, 'price'); assert.equal(r.quote.gems, S.gems, 'the new price comes with the refusal'); }
  for (const bad of [undefined, '', 'short', 'x'.repeat(41), 'with space!', 7]) assert.equal(buy(a, T0 + MIN, { what: 'session', key: bad, price: S.gems }, C).error, 'key'); assert.equal(a.gems, 35);
  const one = buy(a, T0 + MIN, { what: 'session', key, price: S.gems }, C); assert.equal(one.bought.gems, -S.gems); assert.deepEqual([a.left, a.gems], [1, 35 - S.gems]);
  const two = buy(a, T0 + MIN, { what: 'session', key, price: S.gems }, C); assert.ok(two.again); assert.deepEqual([a.left, a.gems], [1, 35 - S.gems], 'the same key is paid once'); assert.equal(buy(a, T0 + MIN, { what: 'fast', key, price: C.shop.fast.gems }, C).error, 'key');
  for (let i = 2; i <= 3; i++) assert.ok(buy(a, T0 + MIN, { what: 'session', key: `purchase-${i}`, price: S.gems }, C).bought); assert.equal(a.gems, 5); assert.equal(buy(a, T0 + MIN, { what: 'session', key: 'purchase-4', price: S.gems }, C).error, 'gems'); assert.equal(a.gems, 5);
  assert.equal(look(a, T0 + MIN, C).sessions.next, Math.ceil(EVERY) - MIN, 'what was already on its way still is'); for (const what of ['gems', '__proto__', 'constructor', null, undefined, {}]) assert.equal(quote(a, T0, what, C).error, 'what');
  assert.equal(a.ledger.reduce((n, e) => n + e.gems, 0), a.gems, 'the lines of the ledger add up to what there is'); a.ledger.forEach((e, i) => assert.equal(e.left, a.ledger.slice(0, i + 1).reduce((n, x) => n + x.gems, 0)));
});

test('a price that has changed since it was seen is not charged', () => {
  const a = fresh(100); a.left = 3; const seen = quote(a, T0, 'session', C).gems, D = { ...C, shop: { ...C.shop, session: { gems: 12, day: 10 } } }, r = buy(a, T0, { what: 'session', key: 'changed-1', price: seen }, D);
  assert.equal(r.error, 'price'); assert.equal(r.quote.gems, 12); assert.deepEqual([a.gems, a.left], [100, 3]); assert.ok(buy(a, T0, { what: 'session', key: 'changed-1', price: 12 }, D).bought); assert.equal(a.gems, 88);
});

test('so many a day and no more, until the day changes', () => {
  const a = fresh(10000), S = C.shop.session; for (let i = 0; i < S.day; i++) { a.left = 0; assert.ok(buy(a, T0, { what: 'session', key: `day-one-${i}`, price: S.gems }, C).bought); } a.left = 0;
  assert.equal(buy(a, T0, { what: 'session', key: 'day-one-more', price: S.gems }, C).error, 'limit'); assert.equal(quote(a, T0, 'session', C).today, 0); assert.ok(quote(a, T0, 'fast', C).today > 0, 'the other one has its own count');
  const next = T0 + 86400000; a.left = 0; tick(a, next, C); a.left = 0; assert.equal(quote(a, next, 'session', C).today, S.day); assert.equal(quote(a, T0, 'session', C).today, S.day, 'and going back does not give the day before again');
});

test('faster recovery: twice as fast for an hour, longer if bought again, never faster, and only so far ahead', () => {
  const F = C.shop.fast, a = fresh(1000); a.left = 0; tick(a, T0, C); const q = quote(a, T0, 'fast', C); assert.deepEqual(q.full, [60 * MIN, 30 * MIN]); assert.deepEqual(q.next, [Math.ceil(EVERY), Math.ceil(EVERY / F.speed)]);
  const get = (k, now) => buy(a, now, { what: 'fast', key: `faster-${k}`, price: F.gems }, C); assert.ok(get(1, T0).bought); assert.equal(look(a, T0, C).sessions.full, 30 * MIN); assert.ok(get(2, T0).bought); assert.equal(look(a, T0, C).sessions.full, 30 * MIN, 'two together are not four times'); assert.equal(a.fast, T0 + 120 * MIN);
  assert.ok(get(3, T0).bought); assert.equal(get(4, T0).error, 'ahead'); assert.equal(a.gems, 1000 - 3 * F.gems); assert.equal(look(a, T0 + Math.ceil(EVERY / 2), C).sessions.left, 1);
  const b = fresh(1000); b.left = 0; tick(b, T0, C); b.fast = T0 + 10 * MIN; const full = look(b, T0, C).sessions.full; assert.equal(full, 50 * MIN, 'ten minutes that count for twenty, and the rest as always'); assert.equal(look(b, T0 + full - 1, C).sessions.left, 6); assert.equal(look(b, T0 + full, C).sessions.left, 7);
});

test('gems come only from the hands of whoever keeps the server', async () => {
  const a = fresh(); for (const bad of [0, -5, 1.5, NaN, Infinity, '10']) assert.throws(() => grant(a, T0, bad, 'grant-key-1')); assert.throws(() => grant(a, T0, 5, 'x')); assert.equal(a.gems, 0);
  grant(a, T0, 50, 'grant-key-1'); grant(a, T0, 50, 'grant-key-1'); assert.equal(a.gems, 50, 'the same key gives once'); const api = readFileSync(new URL('../server/api.js', import.meta.url), 'utf8') + readFileSync(new URL('../server/turns.js', import.meta.url), 'utf8') + readFileSync(new URL('../server/worker.js', import.meta.url), 'utf8'); assert.ok(!/\bgrant\(|\bgrant\b.*from/.test(api), 'nothing that answers the network knows grant()');
});

test('a ticket: only what is open, one at a time, one result', () => {
  const a = fresh(); assert.equal(start(a, T0, { kind: 'bag', level: 0, rules: RULES + 1 }, chance(), C).error, 'version');
  for (const kind of ['', 'gold', '__proto__', null, ['bag']]) assert.equal(go(a, T0, kind).error, 'kind'); for (const level of [1, 4, 5, -1, 0.5, '0', null]) assert.equal(start(a, T0, { kind: 'bag', level, rules: RULES }, chance(), C).error, 'level'); assert.equal(a.left, 7, 'a refusal costs nothing');
  const one = go(a, T0), two = go(a, T0 + 1000); assert.equal(two.ticket.id, one.ticket.id, 'the answer had got lost: it is the same ticket'); assert.equal(a.left, 6);
  const other = go(a, T0 + 2000, 'rope'); assert.equal(a.left, 5); assert.equal(finish(a, T0 + 60000, { ticket: one.ticket.id, tape: [] }, C).error, 'ticket', 'the first one is torn up');
  const t = other.ticket, D = perform(t), m = sent(t, D), end = T0 + 2000 + Math.ceil(secs(D)); for (const id of [undefined, null, '', 'zzz', {}]) assert.equal(finish(a, end, { ...m, ticket: id }, C).error, 'ticket');
  const r = finish(a, end, m, C); assert.equal(r.result.points, D.y.points); const was = JSON.stringify(a.career), again = finish(a, end + 5000, m, C); assert.ok(again.again); assert.equal(again.result.points, r.result.points); assert.equal(JSON.stringify(a.career), was, 'told twice, counted once');
});

test('given back at once it costs nothing, but the next one is the same; later the session is gone', () => {
  const a = fresh(), one = go(a, T0).ticket; assert.deepEqual(drop(a, T0 + 3000, { ticket: 'zzz' }, C), { kept: false }); assert.equal(a.left, 6); assert.ok(drop(a, T0 + 3000, { ticket: one.id }, C).kept); assert.equal(a.left, 7);
  const rope = go(a, T0 + 4000, 'rope').ticket; assert.ok(drop(a, T0 + 5000, { ticket: rope.id }, C).kept); const two = go(a, T0 + 6000).ticket; assert.notEqual(two.id, one.id); assert.equal(two.seed, one.seed, 'nobody goes looking for an easy one'); assert.ok(!drop(a, T0 + 7000, { ticket: two.id }, C).kept, 'only once'); assert.equal(a.left, 6);
  const three = go(a, T0 + 8000).ticket; assert.notEqual(three.seed, one.seed); assert.ok(!drop(a, T0 + 8000 + C.ticket.grace + 1, { ticket: three.id }, C).kept); assert.equal(a.left, 5);
});

test('too soon, too late: the time of an exercise is the server’s', () => {
  const a = fresh(), t = go(a, T0).ticket, D = perform(t), m = sent(t, D), all = secs(D);
  for (let i = 1; i < C.ticket.tries; i++) assert.equal(finish(a, T0 + all - C.ticket.slack - 100, m, C).error, 'soon'); assert.ok(a.ticket, 'it is only early'); assert.ok(finish(a, T0 + Math.ceil(all), m, C).result);
  const b = fresh(), u = go(b, T0).ticket; for (let i = 0; i < C.ticket.tries; i++) finish(b, T0 + 100, { ticket: u.id, tape: [] }, C); assert.equal(b.ticket, null, 'whoever insists loses it');
  const c = fresh(), v = go(c, T0).ticket, late = T0 + (c.ticket.lasts + C.ticket.spare) * 1000 + 2000; assert.equal(finish(c, late, sent(v, perform(v)), C).error, 'expired'); assert.equal(finish(c, late, sent(v, D), C).error, 'ticket'); assert.equal(c.career, null, 'and nothing has been learnt');
});

test('what the phone says about the result is not even read', () => {
  const a = fresh(), t = go(a, T0).ticket, r = finish(a, T0 + 60000, { ticket: t.id, tape: [], seen: { points: 999999, stars: 7 }, points: 999999, stars: 7, score: 100, xp: 1e6, level: 4 }, C).result;
  assert.deepEqual([r.points, r.score, r.stars, r.same], [0, 0, 0, false]); assert.equal(look(a, T0 + 60000, C).career.gym.bag[0][0], 0); assert.ok(r.gain.xp < 20);
});

test('a tape that no hands have made', () => {
  const ok = [[10, 'p', 0, 1, 0]], many = (n, w) => Array.from({ length: n }, () => w);
  const bad = { shape: [null, {}, 'x', 7, [7], [[]], [[1]], [[1, 'z']], [[1, 'toString']], [[1, '__proto__']], [[-1, 'p', 0, 1, 0]], [[0.5, 'p', 0, 1, 0]], [['1', 'p', 0, 1, 0]], [[1, 'p', 4, 1, 0]], [[1, 'p', 0, 3, 0]], [[1, 'p', 0, 1]], [[1, 'p', 0, 1, -0.1]], [[1, 'p', 0, 1, 2]], [[1, 'p', 0, 1, NaN]], [[1, 'd', 0]], [[1, 'd', 5]], [[1, 'm', 3, 4]], [[1, 'p', 0, 1, 0, 9, 9]], [[1e9, 'p', 0, 1, 0]]], long: [many(MOST.rows + 1, [1, 'p', 0, 1, 0]), many(30, [1000, 'p', 0, 1, 0])], quick: [many(200, [0, 'p', 0, 1, 0]), many(200, [2, 'p', 0, 1, 0])] };
  assert.ok(unpack(ok, false).tape); for (const [why, list] of Object.entries(bad)) for (const x of list) assert.equal(unpack(x, false).why, why, JSON.stringify(x)?.slice(0, 60));
  for (const x of [[[1, 'm', 21, 0]], [[1, 'm', 0.5, 0]], [[1, 'g', 3]], [[1, 't', 0]], [[1, 's', 0]], [[1, 'p', 0, 1, 2, 0]], [[1, 'p', 0, 1, 0, 1e10]], [[1, 'd', 1]]]) assert.equal(unpack(x, true).why, 'shape', JSON.stringify(x)); assert.ok(unpack([[1, 'm', 1, 0], [0, 'p', 0, 1, 0, 0], [0, 'm', 2, 0]], true).tape, 'a fast screen can ask twice in a tick'); assert.equal(unpack([[1, 'm', 1, 0], ...many(MOST.feet, [0, 'm', 2, 0])], true).why, 'quick', 'but not all the time');
  const a = fresh(), t = go(a, T0).ticket; assert.equal(finish(a, T0 + 60000, { ticket: t.id, tape: many(200, [0, 'p', 0, 1, 0]) }, C).error, 'tape'); assert.equal(a.ticket, null); assert.equal(a.career, null); assert.equal(a.left, 6, 'the session is gone with it');
});

test('blows thrown at random, as many as are allowed, do not open the next level', () => {
  for (const kind of PLAYED) { const a = fresh(), t = go(a, T0, kind).ticket, r = rng(3), tape = []; for (let i = 0; i < 700; i++) tape.push(ring(kind) ? [8, 'p', Math.floor(r() * 4), 1 + Math.floor(r() * 2), 0, 0] : [8, 'p', Math.floor(r() * 4), 1 + Math.floor(r() * 2), 0]); const x = finish(a, T0 + 120000, { ticket: t.id, tape }, C); assert.ok(x.result, `${kind} ${x.error}`); assert.ok(!(x.result.stars & 1), `${kind} ${x.result.points}`); }
});

for (const kind of PLAYED) test(`${kind}: the server plays it again and finds what was on the screen, at every level`, () => {
  for (let level = 0; level < LEVELS; level++) for (const [who, south] of [['bravo', false], ['nuovo', true]]) {
    const a = fresh(); a.boxer.south = south; a.career = { gym: { [kind]: Array.from({ length: LEVELS - 1 }, () => [1, 1]) } }; const s = go(a, T0, kind, level); assert.ok(s.ticket, s.error); const t = JSON.parse(JSON.stringify(s.ticket)), D = perform(t, who, level + 3), m = sent(t, D), r = finish(a, T0 + Math.ceil(secs(D)), m, C).result;
    assert.deepEqual([r.points, r.stars, r.score, r.same], [D.y.points, D.y.stars, D.y.score, true], `${kind} ${level} ${who}`); assert.ok(JSON.stringify(m).length < C.body / 3, 'and there is room for a longer one'); assert.ok(r.gain.xp > 0); assert.ok(r.gain.now.overall >= r.gain.was.overall);
    assert.deepEqual(replay(kind, t, D.tape), replay(kind, t, D.tape), 'every time the same');
  }
});

test('the boxer of the account grows with the functions of the career, and only there', () => {
  const a = fresh(), r = { kind: 'bag', level: 0, points: 9000, score: 60, stars: 7 }, g = applyTraining(a, r), n = look(a, T0, C); assert.ok(g.now.stats.power > g.was.stats.power); assert.ok(g.now.stats.technique > g.was.stats.technique); assert.equal(g.opened, 1); assert.deepEqual([g.purse, g.prizes], [0, []], 'no euros and no gear on the account');
  assert.deepEqual(n.career.gym.bag[0], [9000, 7]); assert.deepEqual(Object.keys(a.career).sort(), ['best', 'boxers', 'gym', 'stats']); const more = []; for (let i = 0; i < 60; i++) more.push(applyTraining(a, r).now.stats.power); assert.ok(more.every((x, i) => !i || x >= more[i - 1])); assert.ok(more.at(-1) - more.at(-2) < more[1] - more[0], 'every one a little less useful than the one before'); assert.ok(more.at(-1) <= 100);
  assert.ok(go(a, T0, 'bag', 1).ticket, 'the next level is open now');
});

/** An account with these things, as if they had been bought. */
const owns = (a, ...ids) => { for (const id of ids) a.own[id] = { at: T0, by: 'coins', cost: 1, key: `bought-${id}` }; return a; };
test('a boxer that was bought trains with his own numbers and his own guard, and the server plays it again', async () => {
  const { ALL } = await import('../web/src/roster.js'), lefty = ALL.filter((f) => f.south && f.id in SCALE), wave2 = lefty.filter((f) => !['bullone', 'metronomo', 'gru', 'cemento'].includes(f.id)).slice(-2); assert.ok(wave2.length === 2, String(lefty.map((f) => f.id)));
  for (const [f, kind] of [[wave2[0], 'spar'], [wave2[1], 'dodge'], [wave2[1], 'bag'], [ALL.find((x) => x.id === 'diamante'), 'spar']]) {
    let now = T0; const store = new Memory(), api = new Api({ store, config: C, now: () => now }), { token } = (await request(api, '/t/hello', { boxer: 'p_malik', south: !f.south })).body, me = () => store.get(token.split('.')[0]); assert.equal((await request(api, '/t/wear', { slot: 'pupil', id: f.id }, token)).body.error, 'own'); owns(me(), f.id); assert.equal((await request(api, '/t/wear', { slot: 'pupil', id: f.id }, token)).body.state.pupil, f.id);
    const t = (await request(api, '/t/start', { kind, level: 0, rules: RULES, boxer: 'p_malik', south: !f.south }, token)).body.ticket; assert.deepEqual([t.who, t.player.id, t.south, t.size.p], [f.id, f.id, !!f.south, SCALE[f.id]], 'his guard, not the one of the player'); assert.deepEqual(t.player.spec.moves, ['risacca']); assert.equal(t.player.spec.finish, 'gong'); assert.equal(t.player.spec.recipes.length, 1);
    const D = perform(t, 'bravo', 3), m = sent(t, D); now += Math.ceil(secs(D)); assert.ok(!(await request(api, '/t/wear', { slot: 'pupil', id: 'me' }, token)).body.error); const r = (await request(api, '/t/finish', m, token)).body; assert.ok(r.result, r.error); assert.deepEqual([r.result.points, r.result.stars, r.result.same], [D.y.points, D.y.stars, true]); assert.equal(r.result.gain.who, f.id, 'it is he who has done it, whoever was chosen in the meantime');
    assert.ok(r.result.gain.xp > 0); assert.ok(r.result.gain.now.overall >= r.result.gain.was.overall); assert.equal(r.state.career.boxers[f.id].xp, r.result.gain.xp); assert.equal(r.state.career.boxers.me, undefined, 'and nobody else has learned anything'); assert.equal((await request(api, '/t/state', {}, token)).body.state.career.boxers[f.id].xp, r.result.gain.xp, 'and it is not forgotten'); assert.ok(r.result.coins > 0); assert.equal(r.state.boxers[f.id].level, r.result.gain.now.level);
  }
});

test('who trains is written in the ticket: another one is another exercise, and what was bought does not get in', () => {
  const plain = (a) => { const { ticket } = start(a, T0, { kind: 'spar', level: 0, rules: RULES }, { id: 't', seed: 5 }, C); return JSON.stringify(ticket); }, a = owns(fresh(), 'volpe'), b = owns(fresh(), 'volpe', 'k_complete', 'k_power', 'wm_cardine', 'wm_grandine', 'wf_sipario', 'wf_carillon', 'wr_porto', 'wr_teatro', 'wg_brina', 'wa_alba'); a.pupil = b.pupil = 'volpe'; b.kit = { volpe: 'k_complete', me: 'k_power' }; b.wear = { finisher: 'wf_carillon', gloves: 'wg_brina', arena: 'wa_alba' }; assert.equal(plain(a), plain(b), 'no kit, no technique, no combination'); b.pupil = 'me'; b.ticket = null; const c = fresh(); assert.equal(plain(b), plain(c));
  const d = owns(fresh(), 'volpe'), one = go(d, T0).ticket; assert.equal(one.who, 'me'); d.pupil = 'volpe'; const two = go(d, T0 + 1000).ticket; assert.notEqual(two.id, one.id); assert.equal(two.who, 'volpe'); assert.equal(d.left, 5); assert.equal(go(d, T0 + 2000).ticket.id, two.id); assert.equal(look(d, T0 + 2000, C).open.who, 'volpe'); d.pupil = 'nobody'; assert.equal(go(d, T0 + 3000, 'rope').ticket.who, 'me', 'whoever is not his does not go to the gym'); delete d.own.volpe; d.pupil = 'volpe'; assert.equal(go(d, T0 + 4000, 'mitts').ticket.who, 'me');
  const e = owns(fresh(), 'volpe'), r = { kind: 'bag', level: 0, points: 9000, score: 60, stars: 7 }; applyTraining(e, r, 'volpe'); const xp = e.career.boxers.volpe.xp; assert.ok(xp > 0); applyTraining(e, r, 'me'); delete e.own.volpe; applyTraining(e, r, 'me'); assert.equal(e.career.boxers.volpe.xp, xp, 'taken away by a refund, he finds what he had learned if he comes back'); assert.ok(e.career.boxers.me.xp > 0);
});

test('hired boxers: only while somebody says so, and the save of the career is what it always was', async () => {
  const { Career } = await import('../web/src/career.js'), raw = { v: 2, id: 'p_nino', name: 'Nino', beaten: ['bullone'], pupil: 'bullone', born: 5, n: 3, sessions: 4, boxers: { bullone: { xp: 300, lv: 1, pts: { power: 2 }, use: {} } } }, box = (v) => { const b = { v: structuredClone(v), read: () => b.v, write: (s) => { b.v = structuredClone(s); } }; return b; }, work = (c) => { c.train({ kind: 'bag', level: 0, points: 5000, score: 70, stars: 3, day: 20261224 }); c.coach('me'); c.train({ kind: 'rope', level: 0, points: 5000, score: 50, stars: 1, day: 20261224 }); };
  const x = box(raw), y = box(raw), a = new Career(x), b = new Career(y, {}); work(a); work(b); assert.equal(JSON.stringify(x.v), JSON.stringify(y.v)); assert.ok(!('hired' in x.v)); assert.equal(a.coach('orologiaio'), false); assert.deepEqual(a.usable.map((f) => f.id), ['bullone']); const z = box({ ...raw, pupil: 'orologiaio' }), c = new Career(z, { hired: ['orologiaio', 'nobody', '__proto__'] }); assert.equal(c.pupil, 'orologiaio'); assert.equal(c.trainee.id, 'orologiaio'); assert.deepEqual(c.usable.map((f) => f.id).sort(), ['bullone', 'orologiaio']); assert.equal(c.coach('nobody'), false); assert.equal(c.coach('bullone'), true); assert.equal(c.coach('orologiaio'), true); c.save();
  assert.ok(!JSON.stringify(z.v).includes('hired')); assert.equal(new Career(z).pupil, 'me', 'nobody is hired by a save'); assert.deepEqual(c.s.beaten, ['bullone'], 'and nobody has been beaten by hiring him');
});

// ---- the requests -------------------------------------------------------------------------------------------
const PAGE = C.origins[0], request = (api, path, body, token, more = {}) => api.answer({ method: 'POST', path, origin: PAGE, auth: token ? `Bearer ${token}` : '', ip: '1.1.1.1', ...more }, async () => (body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body))).then((r) => ({ ...r, body: r.text ? JSON.parse(r.text) : null }));

test('who may ask, how, and how often', async () => {
  let now = T0; const store = new Memory(), api = new Api({ store, config: C, now: () => now, local: false }), hi = await request(api, '/t/hello', { boxer: 'p_malik', south: true }); assert.equal(hi.status, 200); const { token } = hi.body, [id, secret] = token.split('.');
  assert.equal(hi.body.state.career.id, 'p_malik'); assert.equal(hi.body.state.career.south, true); assert.equal(store.get(id).hash, await digest(secret)); assert.ok(!JSON.stringify(store.get(id)).includes(secret), 'the secret itself is not kept'); assert.equal((await request(api, '/t/state', {}, token)).body.state.sessions.left, 7);
  for (const bad of ['', 'x', `${id}.${'0'.repeat(48)}`, `${'0'.repeat(24)}.${secret}`, `${id}.${secret}0`]) { const r = await request(api, '/t/state', {}, bad); assert.equal(r.status, 401); assert.equal(r.body.error, 'auth'); }
  for (const p of ['/t/grant', '/t/', '/t/admin', '/t/constructor', '/t/state/x']) assert.equal((await request(api, p, {}, token)).status, 404); assert.equal((await request(api, '/t/state', {}, token, { method: 'GET' })).status, 405);
  for (const bad of ['{', '[]', '7', 'null', '"x"']) assert.equal((await request(api, '/t/state', bad, token)).status, 400); assert.equal((await api.answer({ method: 'POST', path: '/t/state', origin: '', auth: `Bearer ${token}`, ip: 'x' }, async () => null)).status, 413);
  const other = await request(api, '/t/state', {}, token, { origin: 'https://example.com' }); assert.equal(other.status, 403); assert.ok(!other.headers['access-control-allow-origin']); assert.equal((await request(api, '/t/state', {}, token, { origin: 'http://localhost:9000' })).status, 403, 'pages on this computer only where the server is for trying');
  const pre = await request(api, '/t/start', undefined, '', { method: 'OPTIONS' }); assert.equal(pre.status, 204); assert.equal(pre.headers['access-control-allow-origin'], PAGE); assert.match(pre.headers['access-control-allow-headers'], /authorization/); assert.equal((await request(api, '/t/state', {}, token)).headers['access-control-allow-origin'], PAGE);
  let busy = 0; for (let i = 0; i < C.rate.account + 5; i++) if ((await request(api, '/t/state', {}, token, { ip: `2.2.2.${i}` })).status === 429) busy++; assert.ok(busy >= 5, String(busy)); now += 61000; assert.equal((await request(api, '/t/state', {}, token)).status, 200, 'a minute later it listens again');
  let made = 0; for (let i = 0; i < C.rate.hello + 5; i++) if ((await request(api, '/t/hello', {}, '', { ip: '9.9.9.9' })).status === 200) made++; assert.equal(made, C.rate.hello);
});

test('a whole session through the requests, and a purchase with the price that was seen', async () => {
  let now = T0; const config = { ...C, welcome: { gems: 40 } }, store = new Memory(), api = new Api({ store, config, now: () => now }), { token } = (await request(api, '/t/hello', {})).body, id = token.split('.')[0]; assert.equal(store.lines.length, 1, 'the gems of the welcome have their line');
  const t = (await request(api, '/t/start', { kind: 'mitts', level: 0, rules: RULES, boxer: 'p_nino', south: false }, token)).body; assert.equal(t.state.sessions.left, 6); const D = perform(t.ticket), m = sent(t.ticket, D); let r = await request(api, '/t/finish', m, token); assert.equal(r.status, 409); assert.equal(r.body.error, 'soon'); assert.ok(r.body.state, 'a refusal says how things are');
  now += Math.ceil(secs(D)); r = await request(api, '/t/finish', m, token); assert.equal(r.status, 200); assert.equal(r.body.result.points, D.y.points); assert.equal(r.body.state.career.gym.mitts[0][0], D.y.points); r = await request(api, '/t/finish', m, token); assert.equal(r.body.result.points, D.y.points); assert.ok(r.body.again);
  const q = (await request(api, '/t/quote', { what: 'session' }, token)).body.quote, key = 'over-the-wire', both = await Promise.all([1, 2, 3].map(() => request(api, '/t/buy', { what: 'session', key, price: q.gems }, token))); assert.ok(both.every((x) => x.status === 200)); assert.equal(both[0].body.state.gems, 40 - q.gems); assert.equal(store.get(id).gems, 40 - q.gems, 'three at the same moment, paid once');
  assert.equal((await request(api, '/t/buy', { what: 'session', key: 'another-key', price: q.gems }, token)).body.error, 'full'); for (const cur of ['gems', 'coins']) assert.equal(store.lines.filter((e) => e.id === id && cur in e).reduce((n, e) => n + e[cur], 0), store.get(id)[cur], cur);
  for (const body of [{ gems: 500 }, { state: { gems: 500 } }, { what: 'session', gems: -500, price: -500, key: 'negative-1' }]) for (const op of ['state', 'start', 'buy', 'quote', 'drop', 'finish']) { await request(api, `/t/${op}`, body, token); assert.equal(store.get(id).gems, 40 - q.gems); }
});

test('accounts on a disk are found again, and every movement of gems has its line', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'oath-')); try {
    const config = { ...C, welcome: { gems: 30 } }, one = new Api({ store: new Folder(dir), config, now: () => T0 }), { token } = (await request(one, '/t/hello', {})).body; await request(one, '/t/start', { kind: 'bag', rules: RULES }, token);
    const two = new Api({ store: new Folder(dir), config, now: () => T0 + 5000 }), s = (await request(two, '/t/state', {}, token)).body.state; assert.deepEqual([s.sessions.left, s.gems, s.open.kind], [6, 30, 'bag']); await request(two, '/t/buy', { what: 'session', key: 'on-the-disk', price: C.shop.session.gems }, token);
    const lines = readFileSync(join(dir, 'ledger.jsonl'), 'utf8').trim().split('\n').map((x) => JSON.parse(x)); assert.deepEqual(lines.map((e) => [e.what, e.gems, e.left]), [['welcome', 30, 30], ['session', -C.shop.session.gems, 30 - C.shop.session.gems]]);
  } finally { rmSync(dir, { recursive: true }); }
});

test('what cannot be written has not happened: no gems taken, no line in the ledger', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'oath-')); try {
    const store = new Folder(dir), a = open('b'.repeat(24), 'h', T0, C); store.put(a, []); rmSync(dir, { recursive: true }); mkdirSync(dir); mkdirSync(join(dir, `${a.id}.json.new`)); // a disk that refuses the account
    assert.throws(() => store.put({ ...a, gems: 5 }, [{ n: 1, what: 'x', gems: 5, left: 5 }])); assert.equal(existsSync(join(dir, 'ledger.jsonl')), false);
  } finally { rmSync(dir, { recursive: true }); }
  const { AccountObject } = await import('../server/worker.js'), kept = new Map(); let full = false; const born = () => new AccountObject({ storage: { get: async (k) => structuredClone(kept.get(k)), put: async (all) => { if (full) throw new Error('disk'); for (const k in all) kept.set(k, structuredClone(all[k])); } } }); let o = born();
  const id = 'c'.repeat(24), ask = async (op, body = {}) => (await o.fetch(new Request('https://account/', { method: 'POST', body: JSON.stringify({ op, id, hash: 'h', body }) }))).json(); await ask('hello'); assert.equal((await ask('start', { kind: 'bag', level: 0, rules: RULES })).state.sessions.left, 6);
  const price = CONFIG.shop.session.gems, had = 100; kept.get('a').gems = had; o = born(); full = true; await assert.rejects(ask('buy', { what: 'session', key: 'never-written', price })); full = false; assert.equal((await ask('state')).state.gems, had); assert.equal((await ask('buy', { what: 'session', key: 'never-written', price })).state.gems, had - price, 'and asked again it is done, once'); assert.equal(kept.get('a').gems, had - price);
});
test('a request with something odd in it is refused, and breaks nothing', () => {
  for (const what of [['session'], { toString: 'x' }, null, 7, '', 'constructor', '__proto__']) { const a = fresh(500), was = a.left; assert.equal(quote(a, T0, what, C).error, 'what'); assert.equal(buy(a, T0, { what, key: 'odd-request', price: 0 }, C).error, 'what'); assert.equal(a.gems, 500); assert.equal(a.left, was); }
});

test('the numbers of the shop make sense', () => {
  for (const S of Object.values(CONFIG.shop)) { assert.ok(Number.isInteger(S.gems) && S.gems > 0); assert.ok(Number.isInteger(S.day) && S.day > 0); } assert.ok(CONFIG.shop.fast.ahead >= CONFIG.shop.fast.minutes && Number.isInteger(CONFIG.shop.fast.speed)); assert.equal(CONFIG.sessions.size, 7); assert.equal(CONFIG.sessions.minutes, 60); assert.ok(CONFIG.origins.every((o) => !o.includes('*')));
});

test('on Cloudflare the same requests go the same way, to one object for each account', async () => {
  const { default: W, AccountObject } = await import('../server/worker.js'), objects = new Map(), env = { ACCOUNTS: { idFromName: (n) => n, get: (n) => { if (!objects.has(n)) { const m = new Map(); objects.set(n, { m, o: new AccountObject({ storage: { get: async (k) => structuredClone(m.get(k)), put: async (all) => { for (const k in all) m.set(k, structuredClone(all[k])); } } }) }); } return { fetch: (u, i) => objects.get(n).o.fetch(new Request(u, i)) }; } } };
  const ask = async (op, body, token, more = {}) => { const r = await W.fetch(new Request(`https://x.example/t/${op}`, { method: 'POST', headers: { origin: PAGE, ...(token ? { authorization: `Bearer ${token}` } : {}), ...more }, body: JSON.stringify(body) }), env); return { status: r.status, body: await r.json(), headers: r.headers }; };
  const hi = await ask('hello', {}), { token } = hi.body; assert.equal(hi.status, 200); assert.equal(hi.headers.get('access-control-allow-origin'), PAGE); assert.equal(objects.size, 1); assert.equal((await ask('state', {})).status, 401); assert.equal(objects.size, 1, 'nobody is woken for a request without a token'); assert.equal((await ask('state', {}, token, { origin: 'https://example.com' })).status, 403);
  const t = (await ask('start', { kind: 'bag', level: 0, rules: RULES }, token)).body; assert.equal(t.state.sessions.left, 6); assert.equal((await ask('finish', { ticket: t.ticket.id, tape: [] }, token)).body.error, 'soon'); const [x] = objects.values(); assert.equal(x.m.get('a').left, 6);
  x.o = new AccountObject({ storage: { get: async (k) => structuredClone(x.m.get(k)), put: async () => {} } }); assert.equal((await ask('state', {}, token)).body.state.sessions.left, 6, 'put to sleep and woken up'); env.HELLOS = { limit: async () => ({ success: false }) }; assert.equal((await ask('hello', {})).status, 429); assert.equal((await W.fetch(new Request('https://x.example/'), env)).status, 200);
});

test('without a server the game does not speak of any of this, and the career keeps the sessions of its fights', async () => {
  await import('./three.mjs'); const { Pages } = await import('../web/src/pages.js'), { Career } = await import('../web/src/career.js'), { serverUrl, SERVER } = await import('../web/src/netcfg.js'), { T } = await import('../web/src/text.js'); const career = new Career({ read: () => ({ v: 2, id: 'p_nino', name: 'Nino', sessions: 3 }), write() {} });
  const page = (accounts) => { let html = ''; Pages.train.call({ c: career, app: { friend: { offered: true }, accounts }, root: { querySelector: () => null }, set: (h) => { html = h; } }); return html; }; assert.ok(!/data-a="acc"|online/i.test(page(false))); assert.match(page(true), /data-a="acc"/); assert.match(page(false), /<b>3<\/b>/);
  assert.equal(serverUrl({ hostname: 'luzzo99.github.io', search: '?server=wss://somewhere.example' }), SERVER, 'no link can choose a server for a player'); assert.equal(serverUrl({ hostname: '127.0.0.1', search: '?server=ws://127.0.0.1:1' }), 'ws://127.0.0.1:1');
  const main = readFileSync(new URL('../web/src/main.js', import.meta.url), 'utf8'); assert.ok(!/from '\.\/account\.js'/.test(main) && /import\('\.\/account\.js'\)/.test(main), 'and its code is not even loaded'); assert.ok(!/T\.online/.test(readFileSync(new URL('../web/src/career.js', import.meta.url), 'utf8')), 'the gems of the career are of the career');
  const say = (full, next) => T.online.deals.fast.what({ speed: 2, minutes: 60, full, next }, 7, String, 5); assert.match(say([9, 6], [4, 2]), /La prossima tra 2 invece di 4, tutte tra 6 invece di 9/); assert.ok(!/prossima/.test(say([9, 6], [2, 2]))); assert.match(say([6, 6], [2, 2]), /non tornano prima/, 'gems that change nothing today are not sold in silence');
  const { Account } = await import('../web/src/account.js'), asked = [], stub = { playing: { id: 'x' }, app: { mode: 'fight' }, modal: () => asked.push('quit'), show: () => asked.push('show') }, take = (...v) => Account.prototype.take.call(stub, ...v), button = (in_) => ({ closest: () => in_ });
  assert.equal(take('train', '', undefined), false, 'the game goes to the gym by itself too'); assert.equal(take('quit', '', button(null)), false, 'a match is left as always'); assert.equal(take('drill', 'bag', button(null)), false, 'the exercises of the career are not ours'); assert.deepEqual(asked, []);
  assert.equal(take('train', '', button({})), true); stub.app.mode = 'drill'; assert.equal(take('quit', '', button(null)), true); assert.deepEqual(asked, ['show', 'quit']);
  const all = JSON.stringify(T.online, (k, v) => (typeof v === 'function' ? String(v) : v)); assert.ok(!/\b(levetta|leva|frecc|scudo|joystick|medaglion\w*|tasto)\b|abbass|[a-zà-ù]'[a-z]/i.test(all.replace(/\$\{[^}]*\}/g, ''))); for (const k of ['unreachable', 'server', 'bad', 'busy', 'auth', 'version', 'none', 'level', 'kind', 'full', 'limit', 'ahead', 'gems', 'price', 'ticket', 'expired', 'soon', 'tape']) assert.ok(T.online.errors[k], k);
});

const node = await import('../server/node.mjs').catch(() => null);
test('over a real port', { skip: !node && 'ws is not installed: npm install in server/' }, async () => {
  let ahead = 0; const S = await node.serve(0, { training: { now: () => Date.now() + ahead } }), at = `http://127.0.0.1:${S.port}`, ask = async (op, body, token, headers = {}) => { const r = await fetch(`${at}/t/${op}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }); return { status: r.status, body: await r.json(), cors: r.headers.get('access-control-allow-origin') }; };
  try {
    const hi = await ask('hello', { boxer: 'p_kenji' }, '', { origin: 'http://127.0.0.1:9861' }); assert.equal(hi.cors, 'http://127.0.0.1:9861'); const { token } = hi.body; for (const kind of ['rope', ...PLAYED.filter(ring).slice(0, 1)]) {
      const t = (await ask('start', { kind, level: 0, rules: RULES, boxer: 'p_kenji' }, token)).body.ticket; assert.equal(t.player.id, 'p_kenji'); const D = perform(t), m = sent(t, D); assert.equal((await ask('finish', m, token)).body.error, 'soon'); ahead += Math.ceil(secs(D)); const r = await ask('finish', m, token); assert.equal(r.status, 200); assert.deepEqual([r.body.result.points, r.body.result.same], [D.y.points, true]);
    }
    assert.equal((await ask('state', 'x'.repeat(CONFIG.body + 10), token)).status, 413); assert.equal((await ask('state', {}, token, { origin: 'https://example.com' })).status, 403); assert.equal(await (await fetch(`${at}/`)).text(), 'OATH OF THE RING'); assert.equal((await fetch(`${at}/t/state`)).status, 405);
  } finally { S.close(); }
});
