// What the server says when the game is opened: only what has its form is taken, the last good answer is kept, nobody waits for it, and it can never make the advertisements more frequent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Ads, DAY, EVERY, FIRST } from '../web/src/ads.js';
import { before, Remote, sane } from '../web/src/remote.js';

const T0 = 20822 * 86400000, memory = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }, says = (o, ok = true) => async () => ({ ok, text: async () => (typeof o === 'string' ? o : JSON.stringify(o)) });
const remote = (o = {}) => new Remote({ url: 'wss://example.com/', store: memory(), now: () => T0, load: says({ v: 1 }), ...o });

test('no server, no question; an address of the server becomes the one of its settings', async () => {
  let n = 0; const R = remote({ url: '', load: async () => { n++; } }); assert.equal(await R.ask(), false); assert.equal(n, 0); assert.deepEqual([R.stop.shop, R.live('news'), R.ads.on], [false, [], true]); let url; await remote({ load: async (u) => { url = u; throw new Error(); } }).ask(); assert.equal(url, 'https://example.com/config');
});

test('whatever comes, the game goes on: nothing, an error, a page, half an answer, one that is too long', async () => {
  for (const load of [async () => { throw new Error(); }, says({}, false), says('<html>'), says('[]'), says('null'), says({ v: 'x' }), says('{"v":1'), says(`{"v":1,"a":"${'x'.repeat(50000)}"}`)]) { const R = remote({ load }); assert.equal(await R.ask(), false); assert.deepEqual(R.c, sane({ v: 0 })); assert.equal(R.store.m.size, 0); }
  const no = { getItem() { throw new Error(); }, setItem() { throw new Error(); } }, R = remote({ store: no, load: says({ v: 2, stop: { ads: true } }) }); assert.equal(await R.ask(), true); assert.equal(R.ads.on, false);
});

test('the last good answer is kept and holds until there is another; a bad one does not take its place; not asked twice in a while', async () => {
  let n = 0, now = T0; const store = memory(), told = [], A = remote({ store, now: () => now, told: (c) => told.push(c.v), load: async () => { n++; return says({ v: 3, stop: { online: true } })(); } }); assert.equal(await A.ask(), true); assert.equal(await A.ask(), false); assert.equal(n, 1); assert.deepEqual(told, [3]); now += 3600000; assert.equal(await A.ask(), false, 'the same'); assert.equal(n, 2); assert.deepEqual(told, [3]);
  const B = remote({ store, load: says('rotto') }); assert.equal(B.stop.online, true, 'before asking'); await B.ask(); assert.equal(B.stop.online, true); store.setItem('oath-config', '{rotto'); assert.equal(remote({ store }).stop.online, false); let let_ = 0; const C = remote({ load: async () => { let_++; await 0; return says({ v: 1 })(); } }); C.ask(); C.ask(); await C.ask(); assert.equal(let_, 1);
  let k = 0, at = T0; const D = remote({ now: () => at, load: async () => { k++; throw new Error(); } }); await D.ask(); await D.ask(); assert.equal(k, 1, 'after a no, not at once'); at += 60000; await D.ask(); assert.equal(k, 2);
});

test('only what has its form: texts are cut, addresses are https, an id is an id, dates are dates, and there are never more than three', async () => {
  const c = sane({ v: 1, ads: { on: 'no', first: '9', every: -5, day: 1e9 }, min: { ios: '1.2', android: '<b>' }, stop: { shop: 'true', ads: 1, online: true }, news: [{ id: 'a', title: 'x'.repeat(200), text: ' due  righe\n ', url: 'https://example.com/a' }, { id: 'b c', title: 'x' }, { id: 'd', title: 'x', url: 'javascript:alert(1)' }, { id: 'e', title: 'x', from: 'mai' }, 7, { id: 'f' }, { id: 'g', text: 'solo testo' }, { id: 'h', title: 'quarta' }], events: 'x' });
  assert.deepEqual(c.ads, { on: true, first: 0, every: 0, day: 1000, banner: true, reward: true }); assert.deepEqual(c.min, { ios: '1.2', android: '' }); assert.deepEqual(c.stop, { shop: false, ads: false, online: true }); assert.deepEqual(c.news.map((x) => x.id), ['a', 'd', 'g']); assert.equal(c.news[0].title.length, 60); assert.equal(c.news[0].text, 'due righe'); assert.equal(c.news[1].url, ''); assert.deepEqual(c.events, []); assert.equal(c.gem, null);
  for (const [gem, ok] of [[{ id: 'gems_starter', gems: 100, eur: 1 }, { id: 'gems_starter', gems: 100 }], [{ id: 'gems starter', gems: 100 }, null], [{ id: 'g', gems: '100' }, null], [{ id: 'g', gems: 0 }, null], [{ id: 'g', gems: 1e9 }, null], [7, null]]) assert.deepEqual(sane({ v: 1, gem }).gem, ok, JSON.stringify(gem));
  const R = remote({ load: says({ v: 1, events: [{ id: 'ieri', title: 'x', to: '2027-01-03T00:00:00Z' }, { id: 'oggi', title: 'x', from: T0 - 5, to: T0 + 5 }, { id: 'domani', title: 'x', from: T0 + 5 }] }) }); await R.ask(); assert.deepEqual(R.live('events').map((x) => x.id), T0 < Date.parse('2027-01-03') ? ['ieri', 'oggi'] : ['oggi']);
});

test('what the server of the game really sends: words of an event, an offer that has only its number, and the hour of the server where the one of the phone is wrong', async () => {
  const R = remote({ load: says({ v: 1, now: T0 + 7200000, ads: { on: true, first: 2, every: 180000, day: 12, banner: true, reward: { coins: 120, day: 5 } }, min: { ios: '1.0.0', android: '1.0.0' }, stop: { shop: false, ads: false, online: false }, events: [{ id: 'festa', title: 'Festa', words: 'Tre allenamenti', count: 'train', n: 3, coins: 100, from: T0 + 3600000, to: T0 + 9000000 }], offers: [{ id: 'gloves', what: 'gloves', off: 20, from: T0, to: T0 + 9000000 }], news: [] }) }); await R.ask();
  assert.equal(R.live('events')[0].text, 'Tre allenamenti', 'by the clock of the server it has begun'); assert.equal(R.live('offers')[0].off, 20); assert.deepEqual([R.ads.on, R.ads.reward, R.ads.every, R.ads.day], [true, true, 180000, 12]);
});

test('the server can only make the advertisements rarer', () => {
  const net = { between: async () => 'shown', offer: async () => null }, A = new Ads({ id: 'x', net, store: memory(), online: () => true, now: () => T0 }), put = (ads) => A.limit(remote({ store: (() => { const s = memory(); s.setItem('oath-config', JSON.stringify({ v: 1, ads })); return s; })() }).ads);
  put({ first: 0, every: 1, day: 500 }); assert.deepEqual([A.most.first, A.most.every, A.most.day], [FIRST, EVERY, DAY]); put({ first: 5, every: 600, day: 3 }); assert.deepEqual([A.most.first, A.most.every, A.most.day], [5, 600000, 3], 'seconds'); put({ every: 600000 }); assert.equal(A.most.every, 600000, 'or ms'); assert.equal(A.on, true); put({ on: false }); assert.equal(A.on, false); put({}); assert.equal(A.on, true);
});

test('the oldest version that is still good, for each of the two apps', async () => {
  assert.deepEqual([['1.2', '1.10'], ['1.10', '1.2'], ['2', '2.0.0'], ['1.9.9', '2'], ['1.0.0.1', '1.0.0.2']].map(([a, b]) => before(a, b)), [true, false, false, true, true]); const R = remote({ load: says({ v: 1, min: { ios: '1.3', android: '' } }) }); await R.ask();
  assert.equal(R.old({ platform: 'ios', app: { version: '1.2.9' } }), true); assert.equal(R.old({ platform: 'ios', app: { version: '1.3' } }), false); assert.equal(R.old({ platform: 'android', app: { version: '0.1' } }), false); assert.equal(R.old(null), false); assert.equal(R.old({ platform: 'ios', app: { version: 'prova' } }), false);
});

test('the numbers of the career come with the rest, and only as far as they may go; without them everything is as it is written in the game', async () => {
  const { ECO, tune, blend } = await import('../web/src/economy.js'), E = async () => (await import('../web/src/economy.js')).ECO; const plain = structuredClone(ECO);
  for (const x of [undefined, null, 7, 'x', [], [1]]) assert.equal(sane({ v: 1, career: x }).career, null, JSON.stringify(x)); const R = remote({ load: says({ v: 1, career: { gear: { g_incudine: [8000, 160, 2], g_bora: [1, 1, 3], boh: [1, 1, 1] }, video: { gems: 3 }, caps: { power: 0.2 }, off: ['offer', 'boh'], boosts: { most: 5 } } }) });
  assert.equal(await R.ask(), true); tune(R.c.career); const now = await E(); assert.deepEqual(now.gear.g_incudine, [8000, 160, 2]); assert.equal(now.video.gems, 3); assert.deepEqual(now.gear.g_bora, plain.gear.g_bora, 'a price that is a present is not believed'); assert.equal(now.gear.boh, undefined); assert.deepEqual(now.caps, plain.caps); assert.deepEqual(now.off, ['offer']); assert.equal(now.boosts.most, plain.boosts.most, 'fewer, never more');
  assert.throws(() => blend(R.c.career, true), /^Error: career\./, 'the server says no before anybody sees it'); tune(remote().c.career); assert.deepEqual(await E(), plain);
});
