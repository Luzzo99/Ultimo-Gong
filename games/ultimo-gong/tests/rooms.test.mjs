// The rooms on Cloudflare (server/worker.js), with a pretended one under them (cloud.mjs), and their porters: a room where nobody fights sleeps, an address has only so many, and nothing is left when they close.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../server/config.js';
import { forgets, porter, STALE } from '../server/porter.js';
import { LOBBY } from '../server/room.js';
import { PROTOCOL } from '../web/src/net.js';
import { cloud } from './cloud.mjs';

const L = CONFIG.rate.rooms, DAY = 86400000, T0 = 20000 * DAY, codes = (n) => Array.from({ length: n }, (_, i) => `AB${'CDEFGHJKLM'[Math.floor(i / 100) % 10]}D${'CDEFGHJKLM'[Math.floor(i / 10) % 10]}${'CDEFGHJKLM'[i % 10]}`), FREE = 13000 / 0.125; // the seconds awake that a free day has: 13,000 GB-s, with 128 MB each
/** Two phones on the ring, after the bell. */
const ring = async (w, code = 'ABCDEF') => { const a = await w.call(code, { make: true, hello: {} }), b = await w.call(code, { from: '5.6.7.8', hello: { name: 'Ludovica' } }); await a.say({ t: 'ready' }); await b.say({ t: 'ready' }); return { a, b, o: w.room(code) }; };

test('two phones, one fight: the clock runs only while they fight, and when the room closes nothing is left of it', async (t) => {
  const w = await cloud(t), { a, b, o } = await ring(w); assert.equal(o.it.room.state, 'playing'); assert.ok(o.it.timer); await w.run(2, 0.05); assert.ok(a.got.filter((m) => m.t === 's').length > 20); assert.ok(JSON.stringify([...o.store.values()]).includes('Zaccaria'), 'while they are there it is written down'); assert.equal(b.last('go').foe.name, 'Zaccaria');
  await a.say({ t: 'bye' }); assert.equal(b.last('end').why, 'left'); assert.equal(b.last('end').r.winner, 'p'); assert.equal(o.it.timer, 0); assert.equal(o.store.size, 0); assert.equal(o.alarm, 0); const door = [...w.all.values()].find((x) => x.id.startsWith('porter')); assert.doesNotMatch(JSON.stringify([...door.store.values()]), /Zaccaria|Ludovica|1\.2\.3\.4|nino/); assert.deepEqual(door.store.get('v').open, {});
});

test('whoever waits ten minutes for a friend waits alone: the server sleeps, the friend comes in, and the fight begins', async (t) => {
  const w = await cloud(t), a = await w.call('ABCDEF', { make: true, hello: {} }), o = w.room('ABCDEF'), long = LOBBY / 1000 - 5; for (let s = 0; s < long; s += 5) { await a.say({ t: 'p' }); await w.run(5, 1); } assert.equal(a.got.filter((m) => m.t === 'q').length, Math.ceil(long / 5), 'he is answered all the time'); assert.equal(o.it, null, 'asleep'); assert.ok(o.awake <= 20, `${o.awake} seconds awake in ${long}`);
  const b = await w.call('ABCDEF', { from: '5.6.7.8', hello: { name: 'Ludovica' } }); assert.equal(b.last('hi')?.seat, 'f'); assert.equal(a.last('go')?.foe.name, 'Ludovica'); await a.say({ t: 'ready' }); await b.say({ t: 'ready' }); assert.equal(o.it.room.state, 'playing');
});

test('asleep, it still knows who is who: a line that falls and comes back, and one that never does', async (t) => {
  const w = await cloud(t), a = await w.call('ABCDEF', { make: true, hello: {} }), token = a.last('hi').token, o = w.room('ABCDEF'); await w.run(60, 1); await a.close(); await w.run(500, 1); assert.equal(o.it, null); assert.ok(o.store.size, 'his place is kept'); const again = await w.call('ABCDEF', { hello: { token } }); assert.equal(again.last('hi').seat, 'p'); await again.close(); await w.run(LOBBY / 1000 + 5, 1); assert.equal(o.store.size, 0, 'nobody has come back'); assert.ok(o.awake < 60, String(o.awake));
});

test('no room for a code that nobody has asked for, nor for whoever is not let in: nothing is written, and it is told', async (t) => {
  const w = await cloud(t), a = await w.call('ABCDEF', { hello: {} }); assert.deepEqual(a.got, [{ t: 'no', why: 'none' }]); assert.equal(w.room('ABCDEF').store.size, 0); assert.equal(w.room('ABCDEF').ends.size, 0); const { b } = await ring(w, 'ABCDEG'); assert.ok(b); assert.deepEqual((await w.call('ABCDEG', { from: '9.9.9.9', hello: {} })).got, [{ t: 'no', why: 'full' }]); assert.deepEqual((await w.call('ABCDEG', { from: '9.9.9.9', make: true })).got, [{ t: 'no', why: 'taken' }]);
  assert.deepEqual([...w.all.values()].find((x) => x.id.endsWith('9.9.9.9')).store.get('v').open, {}, 'and it is not counted among his');
});

test('an old page is told to update itself, and wakes nobody; so is one from tomorrow', async (t) => { const w = await cloud(t); for (const v of ['', '3', String(PROTOCOL + 1)]) assert.deepEqual((await w.call('ABCDEF', { v, make: true })).got, [{ t: 'no', why: 'version' }]); assert.equal(w.woken, 0); });

test('an address has only so many rooms at once, and makes only so many in a minute; the others do not notice', async (t) => {
  const w = await cloud(t), l = codes(20), got = []; for (const c of l.slice(0, L.once + 2)) got.push(await w.call(c, { make: true, hello: {} })); assert.deepEqual(got.map((c) => c.last('no')?.why || 'in'), [...Array(L.once).fill('in'), 'many', 'many']); assert.equal((await w.call(l[10], { make: true, from: '5.6.7.8', hello: {} })).last('hi').seat, 'p'); assert.equal((await w.call(l[11], { make: true, headers: { 'X-By': 'id-of-5.6.7.8', 'X-Room': 'x' }, hello: {} })).last('no').why, 'many', 'and he cannot say that he is somebody else');
  await w.run(61, 1); assert.equal((await w.call(l[12], { make: true, hello: {} })).last('no').why, 'many', 'they are still open'); await got[0].say({ t: 'bye' }); const c = await w.call(l[13], { make: true, hello: {} }); assert.equal(c.last('hi').seat, 'p'); await c.say({ t: 'bye' }); for (let i = 1; i < L.minute; i++) { const x = await w.call(l[13 + i], { make: true, hello: {} }); assert.equal(x.last('hi').seat, 'p'); await x.say({ t: 'bye' }); } assert.equal((await w.call(l[19], { make: true, hello: {} })).last('no').why, 'busy', 'too many in one minute is another thing'); await w.run(61, 1); assert.equal((await w.call(l[19], { make: true, hello: {} })).last('hi').seat, 'p');
});

test('whoever knocks again at the door of his own room does not make the porter forget it', async (t) => {
  const w = await cloud(t), l = codes(60), open = []; let i = 0; for (let m = 0; m < 6; m++) { for (let k = 0; k < 3; k++) { const code = l[i++], c = await w.call(code, { make: true, hello: {} }); if (c.last('hi')) open.push(c); assert.equal((await w.call(code, { make: true, hello: {} })).last('hi'), undefined); } await w.run(61, 1); } const P = [...w.all.values()].find((x) => x.id.startsWith('porter')); assert.equal(open.length, L.once); assert.equal(Object.keys(P.store.get('v').open).length, L.once, 'he remembers all of them');
  for (const c of open) await c.say({ t: 'bye' }); assert.deepEqual(P.store.get('v').open, {}, 'and each of them closes only itself');
});

test('a room that is kept awake says so while it is open; when the day is over one where nobody fights is closed, and a fight goes on', async (t) => {
  const w = await cloud(t), a = await w.call('ABCDEF', { make: true, hello: {} }), f = await ring(w, 'ABCDEG'), P = [...w.all.values()].find((x) => x.id.startsWith('porter')), used = () => P.store.get('v').used; for (let s = 0; s < 130; s += 5) { for (const c of [a, f.a, f.b]) await c.say({ t: 'ping', c: 1 }); if (s < 100) assert.ok(used() < 60, `${s} s: ${used()}`); for (let k = 0; k < 5; k++) { for (const c of [f.a, f.b]) await c.say({ t: 'ping', c: 1 }); await w.run(1, 0.25); } } assert.ok(used() > 230, `${used()}: both of them, before either is over`); assert.equal(f.o.it.room.state, 'playing');
  const v = P.store.get('v'); v.used = L.day; P.store.set('v', v); if (P.it) P.it.v = v; for (let s = 0; s < 130 && a.ws.readyState === 1; s++) { for (const c of [a, f.a, f.b]) await c.say({ t: 'ping', c: 1 }); await w.run(1, 0.25); } assert.equal(a.last('no')?.why, 'spent'); assert.equal(w.room('ABCDEF').store.size, 0); assert.notEqual(f.o.it.room.state, 'waiting'); assert.equal(f.a.ws.readyState, 1);
});

test('an answer of the porter that does not say how much is left closes nothing: both have been away, and they have their rematch', async (t) => {
  const w = await cloud(t), { a, b, o } = await ring(w), of = [a, b].map((c) => c.last('hi').token), P = w.env.PORTERS; w.env.PORTERS = { ...P, get: (i) => ({ id: i, fetch: async (...x) => { await P.get(i).fetch(...x); return new Response('{}'); } }) }; await w.run(1, 0.05); await a.close(); await b.close(); await w.run(12, 0.05); assert.equal(o.it.room.state, 'over');
  const back = []; for (const token of of) back.push(await w.call('ABCDEF', { hello: { token } })); for (const c of back) await c.say({ t: 'again' }); assert.equal(o.it.room.state, 'loading', JSON.stringify(back.map((c) => c.last('no') || null))); assert.equal(o.it.room.nth, 2);
});

test('one computer that opens all the rooms it can, for hours, and lets them stand, or talks in them, does not use up the day of everybody', async (t) => {
  for (const chatty of [false, true]) {
    const w = await cloud(t), H = 24; let n = 0; const l = codes(1000), mine = []; for (let s = 0; s < H * 3600; s += 30) { for (let k = 0; k < 2; k++) { const c = await w.call(l[n++ % 1000], { make: true, hello: {} }); if (c.last('hi')) mine.push(c); } if (chatty) for (const c of mine) await c.say({ t: 'ping', c: 1 }); await w.run(30, 5); }
    assert.ok(w.seconds() < FREE * 0.15, `${chatty ? 'talking' : 'silent'}: ${Math.round(w.seconds())} s in a day, of ${FREE}`); for (const o of w.all.values()) assert.ok(o.id.startsWith('porter') || o.store.size < 2);
  }
});

test('when the day of an address is over it ends the fight it is in, makes no other, and nobody is woken to tell it again', async (t) => {
  const w = await cloud(t), { a, b, o } = await ring(w), P = [...w.all.values()].find((x) => x.id.startsWith('porter')); const v = P.store.get('v'); v.used = L.day - 5; P.store.set('v', v); P.it.v = v; await w.run(12, 0.25); o.it.room.annul('both', Date.now()); o.it.settle(); await Promise.all(o.waits); assert.equal(o.it.room.spent, true); await a.say({ t: 'again' }); await b.say({ t: 'again' }); assert.equal(a.last('no').why, 'spent'); assert.equal(o.store.size, 0);
  const n = P.awake; assert.equal((await w.call('ABCDEG', { make: true, from: '1.2.3.4' })).last('no').why, 'spent'); await w.run(30, 1); const m = P.awake; for (let i = 0; i < 5; i++) assert.equal((await w.call('ABCDEG', { make: true })).last('no').why, 'spent'); assert.equal(P.awake, m); assert.ok(m >= n); await w.run(DAY / 1000, 600); assert.equal((await w.call('ABCDEH', { make: true, hello: {} })).last('hi').seat, 'p', 'tomorrow is another day');
});

test('one of the two, who knows the code, stands in the door with all the lines he can: the other one comes back all the same, and a stranger does not even get there', async (t) => {
  for (const seat of [false, true]) { const w = await cloud(t), { a, b, o } = await ring(w), token = b.last('hi').token; await w.run(1, 0.05); const crowd = []; for (let i = 0; i < 12; i++) crowd.push(await w.call('ABCDEF', { seat })); if (!seat) for (const c of crowd) assert.deepEqual(c.got, [{ t: 'no', why: 'full' }]); await b.close(); assert.equal(a.last('wait').on, true); const c = await w.call('ABCDEF', { from: '5.6.7.8', hello: { token } }); assert.equal(c.last('hi')?.seat, 'f', JSON.stringify(c.got)); assert.equal(a.last('wait').on, false); assert.equal(o.it.room.state, 'playing'); }
});

test('somebody has tried too many codes from this network: it is said, and whoever has a place in a fight, or makes a challenge, is not kept out for it', async (t) => {
  const w = await cloud(t), { b, o } = await ring(w), token = b.last('hi').token, l = codes(400).slice(100), R = CONFIG.rate; for (let i = 0; i < R.wrong; i++) assert.equal((await w.call(l[i], { from: '5.6.7.8' })).last('no').why, 'none'); const n = w.woken; assert.equal((await w.call(l[90], { from: '5.6.7.8' })).last('no').why, 'tries'); assert.equal(w.woken, n, 'nobody is woken for it'); assert.equal((await w.call(l[90], { from: '7.7.7.7' })).last('no').why, 'none', 'elsewhere nobody knows of it');
  for (let i = 0; i < R.gone; i++) assert.equal((await w.call(l[100 + i], { from: '5.6.7.8', seat: true })).last('no').why, 'none', 'who had a place is counted apart'); assert.equal((await w.call(l[190], { from: '5.6.7.8', seat: true })).last('no').why, 'tries', 'and not for ever'); await b.close(); const c = await w.call('ABCDEF', { from: '5.6.7.8', hello: { token } }); assert.equal(c.last('hi')?.seat, 'f', 'he has been in there from here: the door is open'); assert.equal(o.it.room.paused, false); assert.equal((await w.call(l[91], { from: '5.6.7.8', make: true, hello: {} })).last('hi').seat, 'p'); await w.run(3601, 60); assert.equal((await w.call(l[90], { from: '5.6.7.8' })).last('no').why, 'none');
});

test('the Worker does not listen for ever to whoever only makes noise', async (t) => {
  const w = await cloud(t), { a, o } = await ring(w); await w.run(1, 0.05); for (const [ws, most] of [[a.ws.other, 440], [(await w.call('ABCDEF', { seat: true })).ws.other, 1]]) { let n = 0; for (; n < 5000 && ws.readyState === 1; n++) o.it.webSocketMessage(ws, n % 3 ? '{"t":"zz"}' : n % 2 ? 'not even that' : 'x'.repeat(5000)); assert.ok(n <= most, `${n} of ${most}`); o.it.webSocketMessage(ws, '{"t":"zz"}'); } assert.equal(o.it.room.state, 'playing'); assert.ok(o.it.room.seats.p.lost);
});

test('a new version is at the door and the room goes on with the one of before: whoever has a place there is not sent away by the door', async (t) => {
  const w = await cloud(t), { b } = await ring(w), n = PROTOCOL - 1; await b.close(); assert.deepEqual((await w.call('ABCDEF', { v: n })).got, [{ t: 'no', why: 'version' }]); assert.equal((await w.call('ABCDEF', { v: n, seat: true })).status, 101); const c = await w.call('ABCDEF', { v: n, hello: { token: b.last('hi').token } }); assert.equal(c.last('hi')?.seat, 'f', 'the word that counts is the one said in the room'); assert.deepEqual((await w.call('ABCDEF', { v: n, seat: true, hello: { v: n } })).got, [{ t: 'no', why: 'version' }]);
});

test('fights that end at the same moment are all counted', async (t) => {
  const w = await cloud(t), l = codes(4), all = []; for (const c of l) all.push(await ring(w, c)); await w.run(12, 0.5); const P = [...w.all.values()].find((x) => x.id.startsWith('porter')); assert.equal(P.it, null, 'he sleeps'); await Promise.all(all.map(({ a }) => a.say({ t: 'bye' }))); await w.settle(); const v = P.store.get('v'); assert.deepEqual(v.open, {}); assert.ok(v.used > 4 * 12, String(v.used));
});

test('a new version is put on line in the middle of a fight: whoever comes back is told that nobody has lost, and they can begin again', async (t) => {
  const w = await cloud(t), { a, b, o } = await ring(w), [ta, tb] = [a, b].map((c) => c.last('hi').token); await w.run(3); w.restart('ABCDEF'); const A = await w.call('ABCDEF', { hello: { token: ta } }), B = await w.call('ABCDEF', { hello: { token: tb } }); for (const c of [A, B]) { const e = c.last('end'); assert.deepEqual([c.last('go').over, e.why, e.r.how, e.r.winner, e.late], [true, 'server', 'NULLO', null, true]); }
  await A.say({ t: 'again' }); await B.say({ t: 'again' }); assert.equal(o.it.room.state, 'loading'); await A.say({ t: 'ready' }); await B.say({ t: 'ready' }); assert.equal(o.it.room.state, 'playing'); w.restart('ABCDEF'); await w.run(1300, 5); assert.equal(o.store.size, 0, 'and if nobody comes back it is put away all the same');
});

test('the porter: he counts the seconds, forgets what is too old, and remembers nothing when there is nothing to remember', () => {
  let v = null, out; const go = (m, at = T0) => { ({ v, out } = porter(v, m, at, L)); return out; }; assert.equal(go({ op: 'open', code: 'A' }).ok, true); assert.equal(go({ op: 'used', code: 'A', s: 300 }, T0 + 400000).left, L.day - 320); go({ op: 'close', code: 'A', s: 40 }, T0 + 500000); assert.deepEqual([v.open, v.used], [{}, 370]); assert.equal(go({ op: 'close', code: 'A', s: NaN }, T0 + 500000).left, L.day - 370);
  for (let i = 0; i < L.once; i++) assert.equal(go({ op: 'open', code: `B${i}` }, T0 + 600000 + i * 61000).ok, true); assert.equal(go({ op: 'open', code: 'C' }, T0 + 1100000).why, 'many'); go({ op: 'used', code: 'gone', s: 0 }, T0 + 1100001); assert.equal('gone' in v.open, false, 'a last word that arrives late opens nothing'); assert.equal(go({ op: 'open', code: 'C' }, T0 + 600000 + STALE + 1).ok, true, 'one that has gone without a word is not waited for for ever'); assert.equal(go({ op: 'used', code: 'C', s: L.day }, T0 + 4000000).left, 0); assert.equal(go({ op: 'open', code: 'D' }, T0 + 4000000).why, 'spent'); assert.ok(forgets(v) > T0 + DAY); go({ op: 'look' }, forgets(v)); assert.equal(v, null);
});

test('on a computer the same doors, with the same words', { skip: !(await import('../server/node.mjs').catch(() => null)) && 'ws is not installed: npm install in server/' }, async () => {
  const S = await (await import('../server/node.mjs')).serve(0), open = [], ask = (code, q, hello = {}) => new Promise((ok) => { const ws = new WebSocket(`ws://127.0.0.1:${S.port}/r/${code}${q}`); open.push(ws); ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL, create: q.includes('new'), boxer: 'p_nino', name: 'A', ...hello })); ws.onmessage = (e) => ok(JSON.parse(e.data)); }), V = `?v=${PROTOCOL}`;
  try {
    assert.equal((await ask('ABCDEF', '')).why, 'version'); assert.equal((await ask('ABCDEF', V)).why, 'none'); assert.equal(S.rooms.size, 0); for (const c of codes(L.once)) assert.equal((await ask(c, `${V}&new=1`)).t, 'hi'); assert.equal((await ask('ABCDEF', `${V}&new=1`)).why, 'many'); assert.equal((await ask(codes(1)[0], `${V}&new=1`)).why, 'taken'); assert.equal((await ask(codes(1)[0], V)).seat, 'f'); assert.equal((await ask(codes(1)[0], V)).why, 'full');
  } finally { for (const ws of open) ws.close(); S.close(); }
});
