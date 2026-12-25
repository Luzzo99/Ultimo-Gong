// Advertising: when one is shown and when not, that the game always goes on, and that what a video is worth and «Senza pubblicità» are decided by the server. No network: Google is a stand-in that does what its
// documentation says, and the money is pretended.
import test from 'node:test';
import assert from 'node:assert/strict';
import { adsense, Ads, EVERY, FIRST } from '../web/src/ads.js';
import { ADS, adsId } from '../web/src/netcfg.js';
import { Api, CHANCE } from '../server/api.js';
import { CONFIG } from '../server/config.js';
import { sells } from '../server/pay.js';
import { Memory } from '../server/store.js';
import { testbank } from '../server/testbank.js';

const nap = (ms) => new Promise((r) => setTimeout(r, ms));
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
