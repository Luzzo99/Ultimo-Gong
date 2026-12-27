// From one end to the other, without any shop: the page of the game (its till, its videos, what it hears from the server), the pretend app of host.mjs around it, the real code of the server, and behind that an Apple with a root of our own and a Google that answers
// what it is told to (shops.mjs). Every story is told twice, once for each app. In a browser, with the pages drawn, the same is done by stage.mjs.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
import { page } from './host.mjs';
import { admob, both, DAY, SHOP } from './shops.mjs';
import { CONFIG } from '../server/config.js';
import { Live } from '../server/live.js';

const { inApp, Ads, DAY: MOST, EVERY, FIRST } = await import('../web/src/ads.js'), { Bridge } = await import('../web/src/bridge.js'), { Clips, owed } = await import('../web/src/clips.js'), { Remote } = await import('../web/src/remote.js'), { T } = await import('../web/src/text.js'), { papers, Till } = await import('../web/src/till.js');
const hold = setInterval(() => {}, 1000); after(() => clearInterval(hold)); const nap = (ms = 5) => new Promise((r) => setTimeout(r, ms)), R = CONFIG.ads.reward, GEMS = Object.fromEntries(CONFIG.market.gems.map((p) => [p.id, p.gems]));
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

/** A server that sells in the two shops, with the videos of AdMob and a text that can change its numbers. */
function house() { const w = both(), M = admob(w); w.google = M.google; w.kv = { text: '' }; w.api.live = new Live(w.C, { get: async () => w.kv.text }, { now: () => w.now, log: (...e) => w.logs.push(e) }); w.down = false; return w; }
/** A phone with the app on it, and the page inside. kind: 'ios' or 'android'; app: what the pretend app does, as in host.mjs. */
async function phone(w, kind, app = {}) {
  const S = SHOP[kind], p = { w, kind, S, local: memory(), session: memory(), toasts: [], said: [], token: '', state: null, n: 0, slips: [] };
  const talk = async (r, body) => (await w.api.answer({ method: 'POST', origin: S.origin, ip: '1', ...r }, async () => body)).text;
  p.ask = async (op, body = {}) => { p.said.push(op); if (w.down) return { error: 'unreachable' }; const out = JSON.parse(await talk({ path: `/t/${op}`, auth: p.token ? `Bearer ${p.token}` : '' }, JSON.stringify(body))); if (out.token) p.token = out.token; if (out.state) { p.state = out.state; if ('noads' in out.state) p.ads?.note(out.state.noads); } return out; };
  p.me = () => w.store.get(p.token.split('.')[0]); p.hello = async () => { p.token = ''; await p.ask('hello'); await p.ask('state'); return p; }; await p.hello();
  /** The game is opened, or its page is loaded again: what was in memory is gone, what the phone keeps is there. */
  p.open = async () => {
    p.win = page({ platform: kind, local: p.local, session: p.session, cents: Object.fromEntries([...CONFIG.market.gems, ...CONFIG.market.coins].map((x) => [x.id, x.eur])), receipt: async (id, order, account) => { const r = S.pay(w, id, account, order); p.slips.push(r); return r; }, ...app }); p.app = p.win.__app; p.bridge = new Bridge(p.win); await p.bridge.hello();
    const net = inApp(p.bridge), acc = { get token() { return p.token; }, get state() { return p.state; }, busy: false, ask: p.ask, talk: p.ask, again() {}, app: { toast: (t) => p.toasts.push(t), sound: { play() {} }, host: { fresh() {} } } }; p.ads = acc.app.ads = new Ads({ id: 'app', net, store: p.local, now: () => w.now, online: () => true });
    p.till = new Till(acc, { bridge: p.bridge, store: p.local }); p.clips = new Clips(acc, { bridge: p.bridge, store: p.local, nap: async (ms) => { w.now += ms; await p.meanwhile?.(ms); } }); p.clips.now = () => w.now; await net.start('adult'); return p;
  };
  /** As the page of the shop does it: the prices, the order, the till. */
  p.buy = async (what) => { const L = await p.ask('shop'), x = [...L.gems, ...L.coins].find((k) => k.id === what) || (what === 'noads' ? L.noads : L.wares[what]), o = await p.ask('order', { what, key: `ends-key-${String(++p.n).padStart(5, '0')}-${kind}`, price: x.eur, ok: true }); assert.ok(o.go, JSON.stringify(o).slice(0, 200)); return p.till.buy({ id: what, order: o.order, go: o.go }); };
  /** The app says that a purchase has gone through by itself: as outside.js hears it. */
  p.lands = (id, receipt) => { if (!p.app.owed.some((x) => x.receipt === receipt)) { const x = { tx: `tx${++p.app.n}`, id, receipt }; p.app.owed.push(x); p.app.bought.push(x); } return p.till.sweep((name) => p.toasts.push(name)); };
  p.clean = () => { assert.deepEqual(p.app.faults, [], 'the app was asked only what the contract says'); assert.deepEqual(papers(p.bridge, p.local), []); assert.deepEqual(p.app.owed, []); }; return p.open();
}
const each = (name, f) => { for (const kind of ['ios', 'android']) test(`${kind}: ${name}`, () => f(kind)); };

each('gems: the price of the shop, the order, the money, the receipt checked, given once, and only then the shop hears that it is done', async (kind) => {
  const w = house(), p = await phone(w, kind); assert.equal(p.state.pay.kind, p.S.bank); assert.equal(await p.till.load(['gems_starter', 'noads']), true); assert.match(p.till.cash('gems_starter', 99), /0,99/); const out = await p.buy('gems_starter'); await nap(); assert.equal(out.state, 'paid'); assert.equal(out.got.got.gems, GEMS.gems_starter); assert.equal(p.me().gems, GEMS.gems_starter);
  const b = p.app.last('store.buy'); assert.equal(b.account, p.state.ref); assert.ok(!JSON.stringify(p.app.log.filter((x) => x.op !== 'app.keep')).includes(p.token.split('.')[1]), 'the secret half of the key goes nowhere but to the safe place of the phone'); assert.deepEqual(p.app.done, ['tx1']); assert.notEqual(p.S.done(w, p.slips[0]), false); assert.deepEqual(p.state.month, { spent: 99, cap: CONFIG.market.orders.cap });
  assert.equal((await p.ask('receipt', { receipt: p.slips[0] })).again, true); assert.equal(p.me().gems, GEMS.gems_starter, 'shown again: nothing'); const o = await phone(w, kind), at = p.slips[0].indexOf(kind === 'ios' ? '.' : 'token-') + 8, forged = `${p.slips[0].slice(0, at)}${p.slips[0][at] === 'z' ? 'y' : 'z'}${p.slips[0].slice(at + 1)}`; assert.equal((await o.ask('receipt', { receipt: p.slips[0] })).error, 'other'); assert.equal(o.me().gems, 0); assert.equal((await o.ask('receipt', { receipt: forged })).error, 'receipt', 'changed by a letter'); p.clean();
});

each('no advertising: bought, and from that moment nothing of it is shown', async (kind) => {
  const w = house(), p = await phone(w, kind); assert.equal(p.ads.removed, false); assert.equal((await p.buy('noads')).state, 'paid'); await nap(); assert.equal(p.state.noads, true); assert.equal(p.ads.removed, true); assert.notEqual(p.S.done(w, p.slips[0]), false); await p.open(); assert.equal(p.ads.removed, true, 'also when it is opened again, before the server has spoken'); assert.equal((await p.ask('order', { what: 'noads', key: 'ends-key-twice', price: 499, ok: true })).error, 'owned'); assert.ok(T.online.errors.owned); p.clean();
});

each('cancelled, no network, a shop that is busy: nobody pays and nothing is given', async (kind) => {
  const w = house(), p = await phone(w, kind); for (const [buy, want] of [['cancelled', 'cancelled'], ['offline', 'offline'], ['busy', 'busy'], ['unavailable', 'failed']]) { p.app.o.buy = buy; assert.equal((await p.buy('gems_starter')).state, want); } assert.equal(p.me().gems, 0); assert.equal(p.said.includes('receipt'), false); assert.equal(p.app.count('store.finish'), 0); p.app.o.buy = 'paid'; assert.equal((await p.buy('gems_starter')).state, 'paid', 'and then it can be bought'); await nap(); p.clean();
});

each('somebody else has to pay it first: nothing until he has, then it arrives, once', async (kind) => {
  const w = house(), p = await phone(w, kind); p.app.o.buy = 'pending'; assert.equal((await p.buy('gems_fighter')).state, 'pending'); const a = p.app.waits, early = p.S.wait(w, a.id, a.account, a.order);
  if (early) { const r = await p.ask('receipt', { receipt: early }); assert.deepEqual([r.pending, r.error, r.order.state], [true, undefined, 'open']); assert.equal(await p.lands(a.id, early), 0); assert.equal(papers(p.bridge, p.local).length, 1, 'kept'); assert.deepEqual(p.app.done, []); } assert.equal(p.me().gems, 0); w.now += DAY;
  const r = await p.S.good(w, early, { id: a.id, ref: a.account }); assert.equal(p.me().gems, GEMS.gems_fighter, 'the shop has told the server, and nobody has to open the game'); assert.equal(await p.lands(a.id, r), 0, 'the phone brings what is already there'); await nap(); assert.equal(p.me().gems, GEMS.gems_fighter); assert.equal(p.app.done.length, 1); assert.notEqual(p.S.done(w, r), false); p.clean();
  const q = await phone(w, kind); q.app.o.buy = 'pending'; await q.buy('gems_starter'); const b = q.app.waits, slip = await q.S.good(w, q.S.wait(w, b.id, b.account, b.order), { id: b.id, ref: b.account, tell: false }); assert.equal(q.me().gems, 0); assert.equal(await q.lands(b.id, slip), 1, 'without the word of the shop it is the phone that brings it'); await nap(); assert.equal(q.me().gems, GEMS.gems_starter); q.clean();
});

each('the page is loaded again between the payment and the delivery: found when it is opened, given once', async (kind) => {
  const w = house(), p = await phone(w, kind); p.app.o.buy = 'late'; p.buy('gems_starter'); await nap(30); assert.equal(p.me().gems, 0); assert.equal(p.app.owed.length, 1); await p.open(); assert.equal(await p.till.sweep((n) => p.toasts.push(n)), 1); await nap(); assert.equal(p.toasts.length, 1); assert.equal(p.me().gems, GEMS.gems_starter); assert.equal(await p.till.sweep(), 0); assert.equal(p.me().gems, GEMS.gems_starter); p.clean();
});

each('the server is down, then the shop behind it: the receipt waits, the shop is not told, and everything arrives when they are back', async (kind) => {
  const w = house(), p = await phone(w, kind), b = p.app.o.receipt; p.app.o.receipt = async (...a) => { const r = await b(...a); w.down = true; return r; }; const out = await p.buy('gems_starter'); assert.deepEqual([out.state, out.why], ['kept', 'unreachable']); assert.equal(papers(p.bridge, p.local).length, 1); assert.deepEqual(p.app.done, []); await p.open(); assert.equal(await p.till.sweep(), 0); assert.equal(papers(p.bridge, p.local).length, 1); w.down = false;
  if (kind === 'android') { p.S.down(w, true); assert.equal(await p.till.sweep(), 0); assert.deepEqual([papers(p.bridge, p.local).length, p.app.done.length, p.me().gems], [1, 0, 0], 'the server is there, and Google is not'); p.S.down(w, false); }
  assert.equal(await p.till.sweep(), 1); await nap(); assert.equal(p.me().gems, GEMS.gems_starter); p.clean();
});

each('the money is given back: the shop tells the server, what was bought goes away, and the old receipt does not bring it back', async (kind) => {
  const w = house(), p = await phone(w, kind); await p.buy('gems_starter'); await p.buy('noads'); const worn = await p.buy('wo_tempesta'); await nap(); const suit = worn.got.got.ids; assert.ok(suit.length > 1 && suit.every((id) => p.me().own[id]), 'a suit is all of its pieces'); w.now += 60000; for (const r of p.slips) assert.equal(await p.S.back(w, r), 200); await p.ask('state'); assert.deepEqual([p.state.gems, p.state.noads, suit.some((id) => p.state.own[id])], [0, false, false]); assert.equal(p.ads.removed, false, 'the page knows it too'); assert.ok(p.state.orders.every((o) => o.state === 'refunded'), JSON.stringify(p.state.orders.map((o) => o.state)));
  for (const receipt of p.slips) await p.ask('receipt', { receipt }); await p.till.bring(await p.till.look(), (receipts) => p.ask('restore', { receipts })); assert.deepEqual([p.me().gems, p.state.noads, suit.some((id) => p.me().own[id])], [0, false, false]); assert.deepEqual(p.app.faults, []);
  const q = await phone(w, kind); await q.buy('gems_starter'); await q.ask('buy', { what: 'session', with: 'gems', key: 'ends-key-spend', price: 10 }); q.me().gems = 40; w.now += 1000; await q.S.back(w, q.slips[0]); assert.equal(q.me().gems, 40 - GEMS.gems_starter, 'what was spent becomes a debt, and nothing breaks');
});

each('a new profile on the same phone: «Ripristina» brings back what lasts, and never gems', async (kind) => {
  const w = house(), p = await phone(w, kind); await p.buy('gems_starter'); await p.buy('noads'); await p.buy('k_complete'); await nap(); const old = p.token; await p.hello(); assert.notEqual(p.token, old); assert.deepEqual([p.state.noads, p.state.gems, p.state.own.k_complete], [false, 0, undefined]); const got = await p.till.bring(await p.till.look(), (receipts) => p.ask('restore', { receipts }));
  assert.deepEqual([got.n, got.down], [2, false]); assert.deepEqual([p.state.noads, p.state.gems, !!p.state.own.k_complete], [true, 0, true]); const was = w.store.get(old.split('.')[0]); assert.deepEqual([!!was.own.k_complete, was.gems], [false, GEMS.gems_starter], 'it has moved, it has not been copied'); assert.equal((await p.till.bring(await p.till.look(), (receipts) => p.ask('restore', { receipts }))).n, 0); p.clean();
});

each('the profile is deleted: nothing is left of it, a refund that comes later hurts nobody, and what lasts can be had back on a new one', async (kind) => {
  const w = house(), p = await phone(w, kind); await p.buy('gems_starter'); await p.buy('noads'); await nap(); const ref = p.state.ref, mine = await p.ask('export'); assert.equal(mine.data.ledger.length > 0, true); assert.ok(!JSON.stringify(mine.data).includes(p.token.split('.')[1])); const id = p.token.split('.')[0]; assert.equal((await p.ask('erase', {})).erased, undefined, 'only if he is sure'); assert.equal((await p.ask('erase', { sure: true })).erased, true); assert.equal(w.store.get(id), null); assert.equal((await p.ask('state')).error, 'auth');
  await p.hello(); assert.notEqual(p.state.ref, ref); const dead = await p.ask('receipt', { receipt: p.slips[0] }); assert.equal(dead.error, 'other', 'it was used, by somebody who is no more'); assert.equal(p.me().gems, 0, 'the gems were of the profile that is no more'); const got = await p.till.bring(await p.till.look(), (receipts) => p.ask('restore', { receipts })); assert.equal(got.n, 1); assert.deepEqual([p.state.noads, p.state.gems], [true, 0]); w.now += 60000; assert.equal(await p.S.back(w, p.slips[0]), 200); assert.equal(p.me().gems, 0); assert.equal(await p.S.back(w, p.slips[1]), 200); await p.ask('state'); assert.equal(p.state.noads, false);
});

each('a video: paid when Google says that it was watched; late; and when Google says nothing', async (kind) => {
  const w = house(), p = await phone(w, kind), show = async () => { p.clips.button('goals', 'mk', () => {}); await nap(20); return p.clips.button('goals', 'mk', () => {}); }, sent = () => { const a = p.app.last('ads.show'), [acc, id] = a.data.split('.'); assert.equal(a.user, acc); return [id, acc]; };
  let waited = 0; p.meanwhile = async (ms) => { waited += ms; if (ms === 1000) assert.equal(await w.google(...sent()), 200); }; assert.ok((await show()).includes(String(R.coins))); assert.equal(await p.clips.watch('goals', null), true); assert.equal(waited, 1000); assert.equal(p.me().coins, R.coins); assert.equal(p.toasts.at(-1), T.ads.thanks(R.coins)); assert.equal(await w.google(...sent()), 200); assert.equal(p.me().coins, R.coins, 'said twice, paid once');
  p.meanwhile = null; waited = 0; w.now += 1000; await show(); await p.clips.watch('goals', null); assert.equal(p.me().coins, R.coins * 2, 'Google has been silent for a minute: once a day our word is enough'); w.now += 1000; await show(); await p.clips.watch('goals', null); assert.equal(p.me().coins, R.coins * 2, 'and only once'); assert.equal(p.toasts.at(-1), T.ads.later); assert.ok(owed(p.bridge, p.local)); assert.equal(await show(), '', 'first the one that is still to be paid');
  const late = sent(); await p.open(); assert.ok(p.clips.due, 'the phone remembers it'); w.now += (R.late - 20) * 60000; assert.equal(await w.google(...late), 200); await p.clips.claim(); assert.equal(p.me().coins, R.coins * 3); assert.equal(owed(p.bridge, p.local), null); w.now += 1000; await show(); await p.clips.watch('goals', null); assert.ok(p.clips.due); w.now += (R.late + 1) * 60000; await p.clips.claim(); assert.equal(p.clips.due, null, 'after an hour nobody waits for it any more, and another one can be watched'); assert.equal(p.me().coins, R.coins * 3); p.app.o.unseen = true; await show(); assert.equal(await p.clips.watch('goals', null), false); assert.equal(p.me().coins, R.coins * 3, 'closed before its end'); assert.deepEqual(p.app.faults, []);
});

each('numbers that change without publishing: the page can only become stricter, and a text that is wrong changes nothing', async (kind) => {
  const w = house(), p = await phone(w, kind), heard = async () => { w.now += 31000; const C = new Remote({ url: 'wss://prova', store: p.local, now: () => w.now, load: async () => { const r = await w.api.other({ method: 'GET', path: '/config', query: '' }, async () => ''); return new Response(r.text, { status: r.status }); } }); await C.ask(); p.ads.limit(C.ads); return C; }; let C = await heard(); assert.deepEqual([p.ads.most.on, p.ads.most.every, p.ads.most.day, p.ads.most.first], [true, EVERY, Math.min(MOST, CONFIG.ads.day), FIRST]);
  w.kv.text = JSON.stringify({ ads: { every: 600000, day: 3, first: 5 }, reward: { coins: 200 }, news: [{ id: 'ciao', title: 'Ciao', text: 'Una novità.', url: 'https://example.com/a' }], events: [{ id: 'sacco', title: 'Settimana del sacco', count: 'train', n: 10, coins: 500, from: w.now - DAY, to: w.now + DAY }], stop: { shop: true } }); C = await heard(); assert.deepEqual([p.ads.most.every, p.ads.most.day, p.ads.most.first], [600000, 3, 5]); await p.ask('state'); assert.equal(p.state.videos.coins, 200);
  assert.deepEqual([C.live('news')[0].url, C.live('events')[0].title, C.stop.shop], ['https://example.com/a', 'Settimana del sacco', true]); assert.equal((await p.ask('order', { what: 'gems_starter', key: 'ends-key-stop', price: 99, ok: true })).error, 'stop'); assert.ok(T.online.errors.stop); assert.equal(await p.lands('gems_starter', p.S.pay(w, 'gems_starter', p.state.ref)), 1, 'what was already paid arrives all the same'); assert.equal(p.me().gems, GEMS.gems_starter);
  w.kv.text = JSON.stringify({ ads: { every: 60000, day: 100, first: 0 } }); await heard(); assert.deepEqual([p.ads.most.every, p.ads.most.day, p.ads.most.first], [EVERY, MOST, FIRST], 'more advertising than the game would do by itself: no'); for (const bad of ['{', '[]', '{"reward":{"coins":-5}}', '{"reward":{"coins":200},"adz":{}}', '{"stop":{"shop":"yes"}}']) { w.kv.text = bad; C = await heard(); await p.ask('state'); assert.equal(p.state.videos.coins, R.coins, bad); assert.equal(C.stop.shop, false); } assert.ok(w.logs.some(([k]) => /ignored/.test(k)));
  w.kv.text = JSON.stringify({ stop: { online: true, ads: true } }); C = await heard(); assert.deepEqual([C.stop.online, p.ads.most.on], [true, false]); assert.equal((await p.ask('export')).data.account.gems, GEMS.gems_starter, 'what is his can always be copied');
});
