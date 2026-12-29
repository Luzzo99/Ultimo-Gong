// Advertising: when one is shown and when not, that the game always goes on, and that what a video is worth and «Senza pubblicità» are decided by the server. No network: Google is a stand-in that does what its
// documentation says, and the money is pretended.
import test from 'node:test';
import assert from 'node:assert/strict';
import { page as phoneApp } from './host.mjs';
import { adsense, Ads, Banner, DAY, EVERY, FIRST, inApp, plain, QUIET } from '../web/src/ads.js';
import { Bridge } from '../web/src/bridge.js';
import { ADS, adsId } from '../web/src/netcfg.js';
import { Api, CHANCE } from '../server/api.js';
import { CONFIG } from '../server/config.js';
import { sells } from '../server/pay.js';
import { Memory } from '../server/store.js';
import { testbank } from '../server/testbank.js';

const nap = (ms) => new Promise((r) => setTimeout(r, ms));
/** Waits for the thing itself, however slow the machine is, and says what never came. */
const until = async (what, f, ms = 10000) => { for (const end = Date.now() + ms; !f(); await nap(2)) assert.ok(Date.now() < end, `never: ${what}`); };
const shelfStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
/** A network that only counts. */
const fake = (out = 'shown') => { const n = { shown: 0, between: async ({ start, end }) => { if (out === 'throws') throw new Error('x'); if (out === 'shown') { start(); n.shown++; end(); } return out; }, offer: async ({ start, end }) => async () => { start(); end(); return true; } }; return n; };
function phone({ net = fake(), id = 'x', store = shelfStore() } = {}) {
  const w = { now: 1e12, store, net, hushed: [], line: true }; w.ads = new Ads({ id, store, net, now: () => w.now, online: () => w.line, hush: (on) => w.hushed.push(on) });
  w.fight = async () => { w.ads.fought(); return w.ads.due ? w.ads.show() : 'none'; }; return w;
}

test('with no network there is no advertising at all, and the game that is published has none', async () => {
  assert.equal(ADS, ''); const w = phone({ id: '' }); assert.equal(w.ads.on, false);
  for (let i = 0; i < 9; i++) assert.equal(await w.fight(), 'none'); assert.equal(await w.ads.offer(), null); assert.equal(w.store.getItem('oath-ads'), null, 'nothing is even counted');
  const at = (url) => adsId(new URL(url)); assert.equal(at('https://luzzo99.github.io/x/?ads=prova'), '', 'a link cannot turn anything on'); assert.equal(at('http://localhost:1/?ads=prova'), 'prova'); assert.equal(at('http://localhost:1/?ads=ca-pub-1'), '');
});

test('after a fight, not after the first ones, and not too often', async () => {
  const w = phone(); for (let i = 0; i < FIRST; i++) assert.equal(await w.fight(), 'none', 'the first fights are left alone');
  assert.equal(await w.fight(), 'shown'); assert.deepEqual(w.hushed, [true, false], 'the game is silent while it is on the screen');
  w.now += EVERY - 1; assert.equal(await w.fight(), 'none'); w.now += 1; assert.equal(await w.fight(), 'shown'); assert.equal(w.net.shown, 2);
  assert.equal(await w.ads.show(), 'none', 'never twice for the same fight'); w.now += 10 * EVERY; assert.equal(w.ads.due, false, 'and never without a fight just before');
  w.now -= 100 * EVERY; assert.equal(await w.fight(), 'shown', 'a clock set back does not stop them for years');
  const again = new Ads({ id: 'x', store: w.store, net: w.net, now: () => w.now, online: () => true }); again.fought(); assert.equal(again.due, false, 'closing the game does not start the wait again');
});

test('on a device that keeps nothing the game starts all the same', () => {
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('SecurityError'); }, configurable: true });
  try { const ads = new Ads({ id: 'x', net: fake() }); ads.note(true); ads.fought(); assert.equal(ads.removed, true); } finally { delete globalThis.localStorage; }
});

test('whoever has bought «Senza pubblicità» sees none, also without a network, and whoever is offline sees none', async () => {
  const w = phone(); for (let i = 0; i < FIRST; i++) await w.fight();
  w.line = false; assert.equal(await w.fight(), 'none'); assert.equal(await w.ads.offer(), null); w.line = true;
  w.ads.note(true); assert.equal(await w.fight(), 'none'); assert.equal(typeof (await w.ads.offer()), 'function', 'a video for Coins is another thing: it stays for who wants it');
  assert.equal(new Ads({ id: 'x', store: w.store, net: w.net }).removed, true, 'the device remembers it'); w.ads.note(false); assert.equal(await w.fight(), 'shown', 'a refund brings them back');
});

test('a network that fails or says nothing never stops the game', async () => {
  for (const out of ['throws', 'none']) { const w = phone({ net: fake(out) }); for (let i = 0; i < FIRST; i++) await w.fight(); assert.equal(await w.fight(), 'none', out); assert.equal(w.ads.busy, false); assert.deepEqual(w.hushed, []); assert.equal(w.ads.s.at, 0, 'nothing was seen: the next fight may try again'); }
});

/** A page as far as the adapter needs one: the script that is added loads, or not. */
function page({ loads = true } = {}) {
  const win = { scripts: [], document: null }; win.document = { createElement: () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, remove() {} }), head: { append: (s) => { win.scripts.push(s); setTimeout(() => (loads ? s.onload() : s.onerror()), 1); } } };
  return win;
}
/** What Google would do with each thing pushed to it: play(o) for the breaks. */
const google = (win, play) => { win.adsbygoogle = []; win.adsbygoogle.push = (o) => { Array.prototype.push.call(win.adsbygoogle, o); if (o.type) setTimeout(() => play(o), 1); }; };
const hooks = () => { const said = []; return { said, start: () => said.push('start'), end: () => said.push('end') }; };

test('AdSense: the script of the account, an advertisement between fights, and a break that shows nothing', async () => {
  const win = page(); google(win, (o) => { o.beforeAd(); o.afterAd(); o.adBreakDone({}); }); const net = adsense('ca-pub-123', win, 200), h = hooks();
  assert.equal(await net.between(h), 'shown'); assert.deepEqual(h.said, ['start', 'end']); assert.equal(win.scripts.length, 1); assert.match(win.scripts[0].src, /adsbygoogle\.js\?client=ca-pub-123$/); assert.equal(win.adsbygoogle[1].type, 'next');
  google(win, (o) => o.adBreakDone({})); const no = hooks(); assert.equal(await net.between(no), 'none'); assert.deepEqual(no.said, []); assert.equal(win.scripts.length, 1, 'the script is asked for once');
  google(win, () => {}); assert.equal(await net.between(hooks()), 'none', 'no answer: the game goes on');
  assert.equal(await adsense('ca-pub-1', page({ loads: false }), 200).between(hooks()), 'none', 'the script does not come');
});

test('AdSense: a video is offered only when there is one, and counts only if it is watched to the end', async () => {
  for (const [end, seen] of [['adViewed', true], ['adDismissed', false]]) {
    const win = page(); google(win, (o) => o.beforeReward(() => { o.beforeAd(); o[end](); o.afterAd(); o.adBreakDone({}); })); const h = hooks(), play = await adsense('ca-pub-1', win, 200).offer(h);
    assert.equal(typeof play, 'function'); assert.deepEqual(h.said, [], 'nothing starts by itself'); assert.equal(await play(), seen, end); assert.deepEqual(h.said, ['start', 'end']);
  }
  const win = page(); google(win, (o) => o.adBreakDone({})); assert.equal(await adsense('ca-pub-1', win, 200).offer(hooks()), null);
});

// ---- the same rule everywhere, and the network of the apps -----------------------------------------------------
test('only on the way back from a fight that has just ended there: not in a cup, not after a belt, a cup, a crown or a new zone', () => {
  assert.equal(plain({ win: true, stop: { kind: 'bout' } }), true); assert.equal(plain({ win: false, stop: { kind: 'title' } }), true); assert.equal(plain({ free: true }), true); assert.equal(plain({ win: true, zones: [] }), true);
  for (const o of [null, undefined, { more: true }, { title: true }, { crown: true }, { world: true }, { circuit: {} }, { zones: ['x'] }, { win: true, stop: { kind: 'cup' } }, { win: true, stop: { kind: 'title' } }, { legend: true }, { win: true, chapter: 'promessa' }, { win: true, season: 1, badge: [1, 'notaio', 0] }, { win: true, stop: { kind: 'defence' } }, { win: true, stop: { kind: 'legend' } }]) assert.equal(plain(o), false, JSON.stringify(o));
});

test('never more than so many a day, and what the server asks for is taken only if it is less', async () => {
  const w = phone(); for (let i = 0; i < FIRST; i++) await w.fight(); let n = 0; for (let i = 0; i < DAY + 5; i++) { w.now += EVERY; if ((await w.fight()) === 'shown') n++; } assert.equal(n, DAY); w.now += 86400000; assert.equal(await w.fight(), 'shown', 'the day after');
  w.ads.limit({ first: 0, every: 0, day: 999 }); assert.deepEqual([w.ads.most.first, w.ads.most.every, w.ads.most.day], [FIRST, EVERY, DAY]); w.ads.limit({ every: EVERY * 3 }); w.now += EVERY; assert.equal(await w.fight(), 'none'); w.now += EVERY * 2; assert.equal(await w.fight(), 'shown'); w.ads.limit({ on: false }); assert.equal(w.ads.on, false); w.ads.limit({ reward: false }); assert.equal(await w.ads.offer(), null); w.ads.limit(); w.ads.barred = true; assert.equal(w.ads.on, false, 'whoever is under fourteen');
});

const app = async (o = {}, start = true) => { const win = phoneApp(o), B = new Bridge(win), A = win.__app; B.hello(); const w = { win, B, A, now: 1e12, hushed: [] }; w.net = inApp(B, { now: () => w.now, wait: 50 }); if (start) await w.net.start('adult'); w.ads = new Ads({ id: 'app', net: w.net, store: shelfStore(), now: () => w.now, online: () => true, hush: (on) => w.hushed.push(on) }); w.fight = () => { w.ads.fought(); return w.ads.due ? w.ads.show() : Promise.resolve('none'); }; return w; };
test('the key of an account is here and what the account has said is not, as after putting the app back: nothing comes by itself until it has said it', async () => {
  const w = phone(); let member = true; w.ads.member = () => member; w.now += EVERY; for (let i = 0; i < 5; i++) { w.now += EVERY; assert.equal(await w.fight(), 'none'); } assert.equal(w.ads.unsure, true); assert.ok(await w.ads.offer(), 'whoever wants a video has it'); w.ads.note(false); assert.equal(w.ads.unsure, false); w.now += EVERY; assert.equal(await w.fight(), 'shown');
  const again = new Ads({ id: 'x', store: w.store, net: w.net, now: () => w.now, online: () => true, member: () => true }); assert.equal(again.unsure, false, 'it is remembered'); again.note(true); assert.equal(again.spared, true); member = false; const alone = phone({ store: shelfStore() }); alone.ads.member = () => member; for (let i = 0; i < FIRST; i++) await alone.fight(); assert.equal(await alone.fight(), 'shown', 'with no account there is nobody to wait for');
});

test('in the app: nothing is asked for before the consent, everything is ready beforehand, and nobody waits for one that is not', async () => {
  const w = await app({}, false); w.ads.s.n = 5; w.ads.warm(); await nap(10); assert.equal(w.A.count('ads.load'), 0, 'not started'); assert.equal(await w.fight(), 'none'); w.A.o.consent = { can: false }; assert.equal(await w.net.start('adult'), false); w.A.o.consent = { can: true }; assert.equal(await w.net.start('teen'), true); assert.equal(w.A.last('ads.start').age, 'teen');
  w.ads.warm(); w.ads.warm(); await nap(10); assert.deepEqual(w.A.log.filter((x) => x.op === 'ads.load').map((x) => x.a.kind), ['inter', 'reward'], 'one of each, once'); assert.equal(await w.fight(), 'shown'); assert.deepEqual(w.hushed, [true, false], 'silence, and the sound again'); await nap(10); assert.equal(w.A.count('ads.load'), 3, 'the next one is got ready'); assert.deepEqual(w.A.faults, []);
});

test('in the app: other choices about the advertisements throw away what was got ready before them', async () => {
  const w = await app(); w.ads.s.n = 5; w.ads.warm(); await nap(10); assert.equal(w.net.has(), true); assert.equal('fresh' in w.A.last('ads.start'), false); w.A.o.nofill = true; assert.equal(await w.net.start('adult', true), true); assert.equal(w.A.last('ads.start').fresh, true); assert.equal(w.net.has(), false); assert.equal(await w.fight(), 'none'); w.A.o.nofill = false; w.ads.warm(); await nap(10); assert.equal(w.net.has(), true, 'another one is asked for at once'); assert.equal(await w.fight(), 'shown'); assert.deepEqual(w.A.faults, []);
});

test('in the app: with nothing to show the game goes straight on, and the network is asked later and later', async () => {
  const w = await app({ nofill: true }); w.ads.s.n = 5; w.ads.warm(); await nap(10); const n = () => w.A.log.filter((x) => x.op === 'ads.load' && x.a.kind === 'inter').length; assert.equal(n(), 1); w.ads.fought(); assert.equal(w.ads.due, false, 'none ready: none due'); w.ads.warm(); await nap(5); assert.equal(n(), 1, 'not at once'); w.now += 20000; w.ads.warm(); await nap(5); assert.equal(n(), 2); w.now += 20000; w.ads.warm(); await nap(5); assert.equal(n(), 2); w.now += 20000; w.ads.warm(); await nap(5); assert.equal(n(), 3);
  w.A.emit('ads.state', { kind: 'inter', ready: true }); assert.equal(w.ads.due, true, 'one has come by itself'); assert.equal(await w.ads.show(), 'none', 'and it was not true: the game goes on'); assert.deepEqual(w.hushed, [true, false]);
});

test('in the app: a video is watched to its end or not, one at a time; one that could not be shown is another thing', async () => {
  const w = await app(); const play = await w.ads.offer(), ids = { user: 'a'.repeat(24), data: `${'a'.repeat(24)}.${'b'.repeat(24)}` }; assert.equal(await play(ids), true); w.A.o.unseen = true; const two = await w.ads.offer(), going = two(ids); assert.equal(w.ads.hushed, true); assert.equal(await two(ids), null, 'one is on the screen'); assert.equal(w.ads.due, false); assert.equal(await going, false); assert.equal(w.ads.hushed, false); w.A.o.nofill = true; await nap(10); const last = await w.ads.offer(); if (last) await last(ids); await nap(10); assert.equal(await w.ads.offer(), null); assert.deepEqual(w.A.faults, []);
});

test('in the app: a video that comes when nobody waits for it any more is known as soon as it is there, and none is asked for only to know it', async () => {
  const w = await app({ slow: 120 }), n = () => w.A.count('ads.load'); assert.equal(await w.ads.late(), false, 'none is on its way'); assert.equal(n(), 0); assert.equal(await w.ads.offer(), null, 'fifty milliseconds are not enough'); assert.equal(await w.ads.late(), true); assert.equal(n(), 1); const play = await w.ads.offer(); assert.equal(typeof play, 'function'); assert.equal(await play(), true);
  w.A.o.nofill = true; await nap(200); const none = await app({ slow: 120, nofill: true }); assert.equal(await none.ads.offer(), null); assert.equal(await none.ads.late(), false, 'the network had nothing'); assert.equal(await none.ads.late(), false); assert.deepEqual([...w.A.faults, ...none.A.faults], []); assert.equal(await phone().ads.late(), false, 'in the browser there is nothing to wait for');
});

test('in the app: a video of the career is asked for without an account: what is empty is not sent, or the iPhone refuses it before it starts', async () => {
  const w = await app(), play = await w.ads.offer(); assert.equal(await play(), true); assert.deepEqual(w.A.last('ads.show'), { kind: 'reward' }); assert.deepEqual(w.A.faults, []);
});

test('the strip: only on the pages that stand still, upright, with nothing over them and no keyboard; it goes away at once and comes after a moment', async () => {
  const ok = { ok: true, mode: 'menu', page: 'roster', modal: false, keyboard: false, w: 390, h: 844 }; for (const p of QUIET) assert.equal(Banner.may({ ...ok, page: p }), true); for (const no of [{ ok: false }, { mode: 'fight' }, { mode: 'result' }, { mode: 'title' }, { page: 'home' }, { page: 'career' }, { page: 'market' }, { page: 'market_goals' }, { page: 'gym' }, { page: 'options' }, { page: 'privacy' }, { page: 'versus' }, { modal: true }, { keyboard: true }, { w: 844, h: 390 }]) assert.equal(Banner.may({ ...ok, ...no }), false, JSON.stringify(no));
  // told: every height that the strip has heard of. What has to come is waited for; what must not come is looked for after the moment when it would have: the timers of Node go off in their order, also when they are all late.
  const win = phoneApp(), B = new Bridge(win), A = win.__app, laid = [], told = [], soon = 30; B.hello(); const S = new Banner(B, { lay: (px) => laid.push(px), soon }), hears = S.measured; S.measured = (h) => { told.push(h); hears.call(S, h); };
  S.look(ok); S.look({ ...ok, page: 'home' }); await nap(2 * soon); assert.equal(A.count('ads.banner'), 0, 'only passing by'); const t0 = performance.now(); S.look(ok); assert.equal(A.count('ads.banner'), 0, 'not at once'); await until('the strip', () => told.length); assert.ok(performance.now() - t0 > soon - 2, 'after its moment'); assert.equal(A.banner, 60); assert.deepEqual(laid, [72]);
  S.look({ ...ok, page: 'book' }); await nap(2 * soon); assert.equal(A.count('ads.banner'), 1, 'from one quiet page to another it stays'); A.emit('ads.banner', { h: 90 }); assert.deepEqual(laid, [72, 102]);
  S.look({ ...ok, modal: true }); assert.deepEqual(laid, [72, 102, 0], 'the room is given back at once'); await until('the strip put away', () => A.banner === 0); assert.deepEqual([A.count('ads.banner'), A.last('ads.banner')], [2, { on: false }]); A.emit('ads.banner', { h: 90 }); assert.equal(laid.length, 3);
  A.o.nofill = true; const n = told.length; S.look(ok); await until('the answer that there is none', () => told.length > n); assert.deepEqual([A.count('ads.banner'), A.last('ads.banner'), told.at(-1), laid.length], [3, { on: true }, 0, 3], 'nothing to show: no room taken'); assert.deepEqual(A.faults, []); new Banner(new Bridge({})).look(ok);
});

// ---- what the server decides -----------------------------------------------------------------------------------
const T0 = 20822 * 86400000 + 36000000, HOME = 'http://localhost:9000', C = { ...CONFIG, trial: 'prova', rate: { account: 1e9, address: 1e9, hello: 1e9 } };
async function server({ bank = testbank({ wait: -1 }), config = C, origin = HOME } = {}) {
  const w = { now: T0, store: new Memory() }; w.api = new Api({ store: w.store, config, now: () => w.now, banks: bank ? { prova: bank } : {}, extra: ['testpay'], chance: CHANCE });
  w.ask = async (op, body = {}) => JSON.parse((await w.api.answer({ method: 'POST', path: `/t/${op}`, origin, auth: w.token ? `Bearer ${w.token}` : '', ip: '1' }, async () => JSON.stringify(body))).text);
  w.token = ''; w.token = (await w.ask('hello')).token; return w;
}
const watch = async (w, ms = C.ads.reward.seconds * 1000) => { const q = await w.ask('video'); if (q.error) return q; w.now += ms; return { ...(await w.ask('watched', { video: q.video.id })), id: q.video.id }; };

test('a video is paid what the server says, once, not too soon, and only so many a day', async () => {
  const w = await server(), R = C.ads.reward, a = await watch(w); assert.equal(a.coins, R.coins); assert.equal(a.state.coins, R.coins); assert.equal(a.state.videos.left, R.day - 1); assert.equal(a.state.moves.at(-1).what, 'video');
  const again = await w.ask('watched', { video: a.id }); assert.equal(again.again, true); assert.equal(again.state.coins, R.coins, 'the same one said twice is paid once');
  assert.equal((await w.ask('watched', { video: 'made-up-by-the-phone', coins: 999999 })).error, 'video'); assert.equal((await watch(w, 1000)).error, 'early', 'sooner than a video lasts');
  assert.equal((await watch(w, R.minutes * 60000 + 1)).error, 'video', 'a request that has grown old');
  for (let i = 1; i < R.day; i++) assert.equal((await watch(w)).coins, R.coins); assert.equal((await w.ask('video')).error, 'limit'); assert.equal((await w.ask('state')).state.coins, R.coins * R.day);
  w.now += 86400000; assert.equal((await watch(w)).coins, R.coins, 'the next day again');
});

test('«Senza pubblicità»: 4,99 €, only with money, once, given back by a refund and found again by «Ripristina»', async () => {
  const w = await server(), shop = await w.ask('shop'); assert.deepEqual(shop.noads, { eur: 499 }); assert.equal(shop.state.noads, false);
  assert.ok((await w.ask('quote', { what: 'noads', with: 'coins' })).error, 'not for Coins'); assert.ok((await w.ask('buy', { what: 'noads', with: 'gems', key: 'key-noads-0', price: 1 })).error, 'not for gems');
  assert.equal((await w.ask('order', { what: 'noads', key: 'key-noads-1', price: 1, ok: true })).error, 'price', 'the price is the server’s');
  const { order } = await w.ask('order', { what: 'noads', key: 'key-noads-2', price: 499, ok: true }); assert.equal(order.name, 'Senza pubblicità'); assert.equal((await w.ask('state')).state.noads, false, 'an order is not a payment');
  const { receipt } = await w.ask('testpay', { order: order.id, how: 'pay' }), got = await w.ask('receipt', { receipt }); assert.equal(got.state.noads, true); assert.equal(got.state.coins, 0); assert.equal(got.state.gems, 0);
  assert.equal((await w.ask('receipt', { receipt })).state.gems, 0, 'the same receipt gives nothing more');
  const after = await w.ask('shop'); assert.equal(after.noads, undefined, 'not offered to who has it'); assert.equal((await w.ask('order', { what: 'noads', key: 'key-noads-3', price: 499, ok: true })).error, 'owned');
  assert.equal((await w.ask('restore')).state.noads, true);
  const back = await w.ask('testpay', { order: order.id, how: 'refund' }); assert.equal((await w.ask('receipt', { receipt: back.receipt })).state.noads, false, 'the money goes back, and so does this');
});

test('where nobody sells, and where the game is published today, «Senza pubblicità» cannot be bought', async () => {
  const banks = { prova: testbank({ wait: -1 }) }; assert.equal(sells({ ...CONFIG, trial: 'prova' }, banks, 'https://luzzo99.github.io'), null); assert.deepEqual(CONFIG.sells, {});
  const w = await server({ origin: 'https://luzzo99.github.io' }); assert.equal((await w.ask('shop')).noads, undefined); assert.equal((await w.ask('order', { what: 'noads', key: 'key-noads-4', price: 499, ok: true })).error, 'pay');
  const off = await server({ config: { ...C, market: { ...C.market, off: ['noads'] } } }); assert.equal((await off.ask('shop')).noads, undefined);
  await nap(0);
});
