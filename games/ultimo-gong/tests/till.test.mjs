// Real purchases through the app and the videos that whoever wants can watch: a pretend app (host.mjs), the real shop of the server with the bank that pretends, and what is kept on this device in between. Nothing that has been paid may be
// lost, nothing may be given twice, and the store hears that it is done only after the server has said yes.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
import { page } from './host.mjs';
import { Api, CHANCE } from '../server/api.js';
import { CONFIG } from '../server/config.js';
import { Memory } from '../server/store.js';
import { testbank } from '../server/testbank.js';

const { inApp, Ads } = await import('../web/src/ads.js'), { Bridge } = await import('../web/src/bridge.js'), { Clips, owed } = await import('../web/src/clips.js'), { T } = await import('../web/src/text.js'), { papers, Till } = await import('../web/src/till.js');

const hold = setInterval(() => {}, 1000); after(() => clearInterval(hold)); const T0 = 20822 * 86400000 + 36000000, IDS = ['gems_starter', 'gems_fighter', 'coins_5', 'noads'];
/** A moment, and then until the server has nothing in its hands: on a busy machine a signature takes longer than a moment. */
let busy = 0; const rest = (ms) => new Promise((r) => setTimeout(r, ms)), at = async (p) => { busy++; try { return await p; } finally { busy--; } }, nap = async (ms = 5) => { await rest(ms); for (let i = 0, calm = 0; i < 2000 && calm < 3; i++) { calm = busy ? 0 : calm + 1; await rest(1); } };
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

/** A server, a phone with an app, and the account of the game as far as the till and the videos need it. */
async function world({ app = {}, sessions = null, bridge = true } = {}) {
  const w = { now: T0, store: new Memory(), local: memory(), session: memory(), down: false, said: [], toasts: [], n: 0 }, bank = testbank({ wait: -1 });
  w.api = new Api({ store: w.store, config: { ...CONFIG, trial: 'prova', rate: { account: 1e9, address: 1e9, hello: 1e9 } }, now: () => w.now, banks: { prova: bank }, extra: ['testpay'], chance: { ...CHANCE, seed: () => 7 }, log: (...e) => { w.broken = e; } });
  w.ask = async (op, body = {}) => { w.said.push(op); if (w.down) return { error: 'unreachable' }; const r = await at(w.api.answer({ method: 'POST', path: `/t/${op}`, origin: 'http://localhost:9000', auth: w.token ? `Bearer ${w.token}` : '', ip: '1' }, async () => JSON.stringify(body))); if (w.deaf) { w.deaf = false; return { error: 'unreachable' }; } const out = JSON.parse(r.text); if (out.state) w.state = out.state; return out; };
  w.token = (await w.ask('hello')).token; await w.ask('state'); w.me = () => w.store.get(w.token.split('.')[0]);
  w.open = () => { // the game is opened, or the page has been loaded again: everything in memory is gone
    w.win = page({ local: w.local, session: w.session, receipt: async (id, order) => (await w.ask('testpay', { order, how: 'pay' })).receipt, ...app }); w.app = w.win.__app; w.bridge = new Bridge(bridge ? w.win : {}); w.bridge.hello();
    const acc = { token: w.token, get state() { return w.state; }, busy: false, ask: w.ask, talk: w.ask, again() { w.drawn = (w.drawn || 0) + 1; }, app: { ads: w.ads, toast: (t) => w.toasts.push(t), sound: { play() {} }, host: { fresh() {} } } }; w.acc = acc; w.till = new Till(acc, { bridge: w.bridge, store: w.local }); return w;
  };
  w.order = async (what) => { const L = await w.ask('shop'), p = [...L.gems, ...L.coins].find((x) => x.id === what) || L.noads, out = await w.ask('order', { what, key: `test-key-${String(++w.n).padStart(5, '0')}`, price: p.eur, ok: true }); assert.ok(out.order, out.error); return { id: what, order: out.order, go: out.go }; }; return w.open();
}

test('prices are those of the store, with a button only for what it knows; what gems are worth is written by the dearest pack', async () => {
  const w = await world({ app: { prices: { gems_starter: 1190000, coins_5: 2490000 } } }); assert.equal(w.till.native, true); assert.equal(w.till.cash('gems_starter', 99), '', 'nothing before the store has answered'); assert.equal(await w.till.load(IDS), true); assert.equal(await w.till.load(IDS), false, 'once');
  assert.match(w.till.cash('gems_starter', 99), /1,19/); assert.equal(w.till.cash('gems_fighter', 399), '', 'the store does not have it'); assert.equal(w.till.cash('gems_starter', 0), '', 'never where the server has no price');
  assert.equal(w.till.worth(80, { id: 'gems_starter', gems: 80, eur: 99 }).replace(/\s/g, ' '), 'circa 1,20 €', 'rounded up, never less than it costs'); assert.equal(w.till.worth(80, { id: 'gems_fighter', gems: 400, eur: 399 }), '', 'the store does not say: nothing is written'); assert.equal(w.till.worth(0, { id: 'gems_starter', gems: 80, eur: 99 }), '');
  const web = await world({ bridge: false }); assert.equal(web.till.native, false); assert.equal(web.till.cash('gems_fighter', 399), T.online.money(399)); assert.equal(web.till.worth(10, { id: 'gems_starter', gems: 80, eur: 99 }).replace(/\s/g, ' '), 'circa 0,20 €'); assert.equal(await web.till.load(IDS), false);
  const off = await world({ app: { offline: true } }); assert.equal(await off.till.load(IDS), false); off.app.o.offline = false; assert.equal(await off.till.load(IDS), true, 'asked again when there is a network');
  const bits = await world({ app: { prices: {} } }); assert.equal(await bits.till.load(['gems_starter']), false, 'a store that is not ready yet'); bits.app.o.prices = null; assert.equal(await bits.till.load(['gems_starter']), true); assert.equal(await bits.till.load(IDS), true, 'a page asks for one, another for all'); assert.deepEqual(bits.app.last('store.products').ids, IDS.filter((x) => x !== 'gems_starter')); for (const id of IDS) assert.ok(bits.till.cash(id, 99), id);
});

test('the server gives the smallest pack, for the pages that write what gems are worth, only where somebody sells', async () => {
  const w = await world(); const p = CONFIG.market.gems.reduce((a, b) => (b.gems < a.gems ? b : a)); assert.deepEqual(w.state.gem, { id: p.id, gems: p.gems, eur: p.eur }); const no = new Api({ store: new Memory(), config: { ...CONFIG, trial: 'prova', rate: { account: 1e9, address: 1e9, hello: 1e9 } }, now: () => T0, chance: { ...CHANCE, seed: () => 7 } }), ask = async (op, auth) => JSON.parse((await no.answer({ method: 'POST', path: `/t/${op}`, origin: 'http://localhost:9000', auth, ip: '1' }, async () => '{}')).text), t = (await ask('hello', '')).token, out = await ask('state', `Bearer ${t}`); assert.ok(out.state, JSON.stringify(out)); assert.equal(out.state.pay ?? null, null); assert.equal('gem' in out.state, false);
});

test('paid: given once, and only then the store is told that it is done', async () => {
  const w = await world(), D = await w.order('gems_starter'), before = w.state.gems, out = await w.till.buy(D); await nap(20); assert.equal(out.state, 'paid'); assert.equal(out.got.got.gems, 100); assert.equal((await w.me()).gems, before + 100); assert.deepEqual(w.app.done, ['tx1']); assert.deepEqual(papers(w.bridge, w.local), []); assert.deepEqual(w.app.owed, []);
  const said = w.said.indexOf('receipt'); assert.ok(said >= 0); assert.equal(w.app.last('store.buy').order, D.order.id, 'the order goes with it'); assert.deepEqual(w.app.faults, []); assert.equal(await w.till.sweep(), 0, 'and nothing is left');
});

test('cancelled, pending, busy, no network: nothing is given and nothing is kept, and it is said how it went', async () => {
  const w = await world(); for (const [buy, want] of [['cancelled', 'cancelled'], ['pending', 'pending'], ['busy', 'busy'], ['offline', 'offline'], ['unavailable', 'failed']]) { w.app.o.buy = buy; const out = await w.till.buy(await w.order('gems_starter')); assert.equal(out.state, want); } assert.deepEqual(papers(w.bridge, w.local), []); assert.equal(w.app.count('store.finish'), 0); assert.equal((await w.me()).gems, w.state.gems);
  w.app.o.buy = 'paid'; const two = w.till.buy(await w.order('gems_starter')); assert.equal((await w.till.buy(await w.order('gems_starter'))).state, 'busy', 'one at a time'); await two;
});

test('paid while the server cannot be reached: the receipt stays, the store is not told, and the next time that the game is opened it arrives, once', async () => {
  const w = await world(), D = await w.order('gems_starter'); w.ask('state'); const receipt = (await w.ask('testpay', { order: D.order.id, how: 'pay' })).receipt; w.app.o.receipt = () => receipt; w.down = true; const out = await w.till.buy(D); await nap(20); assert.deepEqual([out.state, out.why], ['kept', 'unreachable']); assert.equal(w.app.count('store.finish'), 0); assert.equal(papers(w.bridge, w.local).length, 1); assert.ok(w.app.keep.receipts, 'the app keeps it too');
  w.open(); assert.equal(await w.till.sweep(), 0, 'still nobody'); w.down = false; const names = []; assert.equal(await w.till.sweep((n) => names.push(n)), 1); await nap(20); assert.equal(names.length, 1); assert.ok(names[0]); assert.deepEqual(w.app.done, ['tx1']); assert.equal((await w.me()).gems, 100); assert.equal(await w.till.sweep(), 0); assert.deepEqual(w.app.faults, []);
});

test('the yes of the server is lost on the way: shown again, it is not given twice, and the store hears that it is done', async () => {
  const w = await world(), D = await w.order('gems_starter'), receipt = (await w.ask('testpay', { order: D.order.id, how: 'pay' })).receipt; w.app.o.receipt = () => receipt; w.deaf = true; assert.equal((await w.till.buy(D)).state, 'kept'); const now = (await w.me()).gems; assert.equal(await w.till.sweep(), 0, 'nothing new to say'); await nap(20); assert.equal((await w.me()).gems, now); assert.deepEqual(w.app.done, ['tx1']); assert.deepEqual(papers(w.bridge, w.local), []);
});

test('a payment that the server knows is still to come: nothing is given, nothing is lost, and the store is not told that it is done', async () => {
  const w = await world(), D = await w.order('gems_starter'), ask = w.ask; w.acc.ask = async (op, b) => (op === 'receipt' ? { pending: true, order: D.order } : ask(op, b)); assert.equal((await w.till.buy(D)).state, 'pending'); await nap(20); assert.equal(papers(w.bridge, w.local).length, 1); assert.equal(await w.till.sweep(), 0); assert.equal(w.app.count('store.finish'), 0); w.acc.ask = ask; assert.equal(await w.till.sweep(), 1); await nap(20); assert.deepEqual(w.app.done, ['tx1']);
});

test('the page is loaded again half way: the store still owes it, and it arrives by itself', async () => {
  const w = await world({ app: { buy: 'late' } }), D = await w.order('gems_starter'); w.till.buy(D); await nap(30); assert.deepEqual(papers(w.bridge, w.local), [], 'the page never knew'); w.open(); assert.equal(w.app.owed.length, 1); assert.equal(await w.till.sweep(), 1); await nap(20); assert.equal((await w.me()).gems, 100); assert.deepEqual(w.app.owed, []);
});

test('«Ripristina» asks the store; whoever thinks better of it, or has no network, is not told that there is nothing', async () => {
  const w = await world(); await w.till.buy(await w.order('gems_starter')); await nap(20); const l = await w.till.look(); assert.equal(l.length, 1); assert.ok((await w.ask('restore', { receipts: l })).got); w.app.o.offline = true; assert.equal(await w.till.look(), null); assert.deepEqual(await (await world({ bridge: false })).till.look(), []);
});

test('«Ripristina» with more receipts than the server looks at in one request: none is left behind, and what did not answer is said', async () => {
  const w = await world(), asked = []; w.till.keep({ r: 'kept' }); const l = Array.from({ length: 47 }, (_, i) => `r${i}`), ok = async (part) => { asked.push(part); return { got: part.filter((r) => r.endsWith('7')), known: 0 }; };
  assert.deepEqual(await w.till.bring([...l, 'kept', 'r3'], ok), { n: 4, down: false }); assert.deepEqual(asked.map((p) => p.length), [20, 20, 8]); assert.deepEqual(asked.flat(), ['kept', ...l], 'each once'); asked.length = 0; await w.till.bring(['a'.repeat(19999), ...Array.from({ length: 9 }, (_, i) => `${i}`.repeat(19000))], ok); assert.ok(asked.length > 1 && asked.every((p) => p.join('').length <= 150000), 'the server does not read more than so many letters'); asked.length = 0; w.till.file([]); await w.till.bring([], ok); assert.deepEqual(asked, [[]], 'the server looks for them by itself');
  let n = 0; assert.deepEqual(await w.till.bring(l, async (p) => (n++ === 0 ? { error: 'receipt' } : { got: [1], down: n === 2 ? ['google'] : undefined })), { n: 2, down: true }); n = 0; assert.deepEqual(await w.till.bring(l, async () => (n++ ? { error: 'unreachable' } : { got: [1] })), { n: 1, down: true }); assert.equal((await w.till.bring(l, async () => ({ error: 'moves' }))).error, 'moves'); assert.equal(await w.till.bring(l, async () => null), null);
});

test('every no of the server that a player may meet has its words', () => {
  const files = ['api', 'pay', 'turns', 'shop', 'training', 'links'].map((f) => fs.readFileSync(new URL(`../server/${f}.js`, import.meta.url), 'utf8').replace(/^ *(\/\/|\*|\/\*).*$/gm, '')).join('\n'), codes = new Set([...files.matchAll(/\b(?:no|refuse)\((?:\d+, |\w+, )?'([a-z]+)'/g), ...files.matchAll(/error: '([a-z]+)'/g)].map((m) => m[1])); assert.ok(codes.size > 30, String(codes.size));
  const NEVER = ['path', 'origin', 'method', 'json', 'size', 'sure', 'wait']; // the page never asks in that way; and 'wait' is not a no: clips.js asks again
  for (const c of codes) if (!NEVER.includes(c)) assert.ok(T.online.errors[c], c); for (const c of ['stop', 'moves']) assert.ok(T.online.errors[c], c);
});

test('a receipt that is refused is shown a few times and then left to the store; one of before is still read', async () => {
  const w = await world(); w.local.setItem('oath-receipts', JSON.stringify(['vecchia', { r: 'nuova', tx: 'tx9', id: 'gems_starter' }, 7, null])); assert.deepEqual(papers(w.bridge, w.local).map((p) => p.r), ['vecchia', 'nuova']); for (let i = 0; i < 5; i++) { assert.equal(papers(w.bridge, w.local).length, 2); await w.till.sweep(); } assert.deepEqual(papers(w.bridge, w.local), []); assert.equal(w.app.count('store.finish'), 0, 'the store is never told a lie');
});

// ---- videos ---------------------------------------------------------------------------------------------

/** The same, with the advertisements of the app on. */
async function cinema(app = {}) {
  const w = await world({ app }), ready = async () => { const net = inApp(w.bridge); w.ads = new Ads({ id: 'app', net, store: w.local, online: () => true }); w.acc.app.ads = w.ads; w.clips = new Clips(w.acc, { bridge: w.bridge, store: w.local, nap: async (ms) => { w.waited = (w.waited || 0) + ms; w.now += ms; await w.told?.(); } }); await net.start('adult'); }; await ready(); w.again = async () => { w.open(); await ready(); };
  w.button = async (place, a = 'mk') => { w.clips.button(place, a, () => {}); await nap(20); return w.clips.button(place, a, () => {}); }; w.coins = async () => (await w.me()).coins; return w;
}

test('only a yes of the server closes a purchase: anything else that comes back leaves the receipt where it is, and it is shown again', async () => {
  for (const odd of [{}, null, { ok: true }, { order: { id: 'x' } }, { state: { gems: 100 } }]) { const w = await world(), D = await w.order('gems_starter'), ask = w.ask; w.acc.ask = async (op, b) => (op === 'receipt' ? odd : ask(op, b)); const out = await w.till.buy(D); await nap(20); assert.deepEqual([out.state, out.why], ['kept', 'unreachable'], JSON.stringify(odd)); assert.deepEqual([w.app.done.length, papers(w.bridge, w.local).length], [0, 1]); assert.equal(await w.till.sweep(), 0); assert.equal(w.till.due, true); w.acc.ask = ask; assert.equal(await w.till.sweep(), 1); assert.equal(w.till.due, false); await nap(20); assert.deepEqual(w.app.done, ['tx1']); assert.equal((await w.me()).gems, 100); }
});

test('many receipts that are not of this profile, or that are refused, do not stand in the way of a good one', async () => {
  for (const no of ['other', 'receipt']) { const w = await world(), D = await w.order('gems_starter'), ask = w.ask, receipt = (await ask('testpay', { order: D.order.id, how: 'pay' })).receipt; for (let i = 0; i < 13; i++) w.app.owed.push({ tx: `old${i}`, id: 'noads', receipt: `of-another-${i}` }); w.app.owed.splice(1, 0, { tx: 'mine', id: 'gems_starter', receipt });
    w.acc.ask = async (op, b) => (b?.receipt?.startsWith?.('of-another') ? { error: no } : ask(op, b)); assert.equal(await w.till.sweep(), 1, no); await nap(20); assert.equal((await w.me()).gems, 100); assert.deepEqual(w.app.done, ['mine'], 'and the store is told nothing of the others'); assert.ok(papers(w.bridge, w.local).length <= 10); }
});

test('a video: the button says the amount and the condition, the server names it, and it is paid once', async () => {
  const w = await cinema(), h = await w.button('goals'), v = w.state.videos; assert.ok(h.includes(`${v.coins} Coins`)); assert.ok(h.includes(T.ads.videoSay(v.left))); assert.match(h, /data-a="mk" data-v="video:goals"/); assert.equal(w.said.includes('video'), false, 'a button costs nothing'); const had = await w.coins();
  assert.equal(await w.clips.watch('goals', null), true); assert.equal(await w.coins(), had + v.coins); assert.match(w.app.last('ads.show').data, /^[0-9a-f]{24}\.[0-9a-f]{24}$/); assert.ok(!JSON.stringify(w.app.log).includes(w.token.split('.')[1]), 'the secret half of the key never leaves'); assert.equal(owed(w.bridge, w.local), null); assert.equal(w.toasts.at(-1), T.ads.thanks(v.coins)); assert.deepEqual(w.app.faults, []);
});

test('no button without a video ready, without the server, for whoever is under fourteen, or once the day is finished', async () => {
  const w = await cinema({ nofill: true }); assert.equal(await w.button('goals'), ''); const y = await cinema(); y.ads.barred = true; assert.equal(await y.button('goals'), ''); const z = await cinema(), n = z.state.videos.left; for (let i = 0; i < n; i++) { assert.notEqual(await z.button('goals'), ''); assert.equal(await z.clips.watch('goals', null), true); z.now += 60000; } assert.equal(z.state.videos.left, 0); assert.equal(await z.button('goals'), ''); assert.equal(await z.button('train'), '', 'one number for all the places');
  const s = await cinema(); assert.equal(await s.button('session'), '', 'there are sessions left: nothing to bring back');
});

test('closed before its end: nothing is given, it is said, and the server still has it to give', async () => {
  const w = await cinema({ unseen: true }); await w.button('train'); const had = await w.coins(), left = w.state.videos.left; assert.equal(await w.clips.watch('train', null), false); assert.equal(await w.coins(), had); assert.equal(w.toasts.at(-1), T.ads.skipped); assert.equal(owed(w.bridge, w.local), null); await w.ask('state'); assert.equal(w.state.videos.left, left);
});

test('the server names the video late, and he is in a fight, on another page or in front of a question by then: no video opens over it', async () => {
  for (const goes of [(a) => { a.mode = 'fight'; }, (a) => { a.host.page = 'home'; }, (a) => { a.host.modal = {}; }]) { const w = await cinema(), { app } = w.acc; app.mode = 'menu'; app.host.page = 'market_goals'; await w.button('goals'); const ask = w.ask; w.acc.talk = async (op, b) => { const out = await ask(op, b); goes(app); return out; }; const n = w.toasts.length; assert.equal(await w.clips.watch('goals', null), false); await nap(20); assert.equal(w.app.count('ads.show'), 0); assert.equal(w.toasts.length, n); assert.equal(owed(w.bridge, w.local), null); w.acc.talk = ask; Object.assign(app, { mode: 'menu' }); Object.assign(app.host, { page: 'market_goals', modal: null }); await w.button('goals'); assert.equal(await w.clips.watch('goals', null), true, 'the next time it opens'); }
});

test('watched and the network is not there: it is kept, and paid when the game is opened again, once', async () => {
  const w = await cinema(); await w.button('goals'); const had = await w.coins(), ask = w.ask, coins = w.state.videos.coins; w.acc.ask = async (op, b) => (op === 'watched' ? { error: 'unreachable' } : ask(op, b)); assert.equal(await w.clips.watch('goals', null), true); assert.equal(w.toasts.at(-1), T.ads.later); assert.ok(owed(w.bridge, w.local)); assert.equal(await w.coins(), had);
  await w.again(); assert.ok(w.clips.due); await w.clips.claim(); assert.equal(await w.coins(), had + coins); assert.equal(owed(w.bridge, w.local), null); await w.clips.claim(); assert.equal(await w.coins(), had + coins);
});

test('the server has not been told yet by the network: asked again, later and later, and then left for another time', async () => {
  const w = await cinema(); await w.button('goals'); const ask = w.ask; let n = 0; w.acc.ask = async (op, b) => (op === 'watched' && n++ < 3 ? { error: 'wait' } : ask(op, b)); await w.clips.watch('goals', null); assert.equal(w.waited, 7000); assert.equal(w.toasts.at(-1), T.ads.thanks(w.state.videos.coins));
  await w.button('goals'); w.waited = 0; w.acc.ask = async (op, b) => (op === 'watched' ? { wait: true } : ask(op, b)); await w.clips.watch('goals', null); assert.equal(w.waited, 65000); assert.equal(w.toasts.at(-1), T.ads.later); assert.ok(owed(w.bridge, w.local));
  let asked = 0; w.clips.now = () => w.now; w.clips.tried = w.now; w.acc.ask = async (op, b) => { if (op === 'watched') asked++; return ask(op, b); }; assert.equal(await w.button('goals'), '', 'no other video while one is still to be paid'); assert.equal(asked, 0, 'not at every drawing of the page'); w.now += 60001; w.clips.button('goals', 'mk', () => {}); await nap(20); assert.equal(asked, 1); assert.equal(owed(w.bridge, w.local), null); assert.notEqual(await w.button('goals'), '', 'and then the button is back');
});

test('of another profile it is not of this one', async () => { const w = await cinema(); w.local.setItem('oath-owed', JSON.stringify({ id: 'f'.repeat(24), who: 'b'.repeat(24) })); await w.again(); const n = w.said.length; await w.clips.claim(); assert.equal(w.said.length, n); assert.equal(owed(w.bridge, w.local), null); });
