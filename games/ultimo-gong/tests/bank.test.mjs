// The pages where money is spoken of, without a browser: what is written of a price, of a purchase and of an order, and what is said when something between the page, the store and the server goes wrong. The till itself is in till.test.mjs, the
// whole way with the two stores in ends.test.mjs.
import fs from 'node:fs';
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
import { page } from './host.mjs';
import { Api, CHANCE } from '../server/api.js';
import { CONFIG } from '../server/config.js';
import { Memory } from '../server/store.js';
import { testbank } from '../server/testbank.js';

globalThis.document ||= { addEventListener() {} }; globalThis.location ||= { search: '', href: 'http://localhost/', hostname: 'localhost' };
const { Account } = await import('../web/src/account.js'), { Bridge } = await import('../web/src/bridge.js'), { Market } = await import('../web/src/market.js'), { T } = await import('../web/src/text.js'), { papers, Till } = await import('../web/src/till.js'), { ware } = await import('../web/src/wares.js');
const hold = setInterval(() => {}, 1000), line = globalThis.fetch; after(() => { clearInterval(hold); globalThis.fetch = line; }); const B = T.online.market.bank, plain = (t) => String(t).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

/** The real account and the real shop, on a page that keeps only what is written on it: w.sheets, w.toasts. app: what the pretend app does (host.mjs), null: a browser. w.net(op): what is answered instead of the server. */
async function counter(app = {}) {
  const w = { toasts: [], sheets: [], later: 0, now: 20822 * 86400000, local: memory(), net: null }, api = new Api({ store: new Memory(), config: { ...CONFIG, trial: 'prova', rate: { account: 1e9, address: 1e9, hello: 1e9 } }, now: () => w.now, banks: { prova: testbank({ wait: -1 }) }, extra: ['testpay'], chance: { ...CHANCE, seed: () => 7 } });
  globalThis.fetch = async (url, o) => { const op = String(url).split('/t/')[1], own = await w.net?.(op); if (own) return own; const r = await api.answer({ method: 'POST', path: `/t/${op}`, origin: 'http://localhost:9000', auth: o.headers.authorization || '', ip: '1' }, async () => o.body); return new Response(r.text, { status: r.status }); };
  w.win = page({ local: w.local, receipt: async (id, order) => (await w.acc.ask('testpay', { order, how: 'pay' })).receipt, ...app }); w.app = w.win.__app; w.bridge = new Bridge(app ? w.win : {}); w.bridge.hello();
  const game = { mode: 'menu', ads: { on: true, note() {} }, host: { money: true, later: () => w.later++, fresh() {} }, career: { s: { id: 'p_nino', name: 'Nino', gear: {} }, teach() {} }, toast: (t) => w.toasts.push(t), sound: { play() {} }, buzz() {}, ui: { root: { querySelector: () => null, querySelectorAll: () => [] } } };
  w.acc = new Account(game); w.acc.till = new Till(w.acc, { bridge: w.bridge, store: w.local }); await w.acc.hail(); w.M = w.acc.shop = new Market(w.acc); Object.defineProperty(w.M, 'open', { value: true }); w.M.draw = w.M.stand = w.M.shut = () => {};
  w.M.sheet = (h) => { const parts = {}, e = { h, isConnected: true, remove() { e.isConnected = false; }, querySelector: (q) => (parts[q] ||= {}) }; w.sheets.push(e); return e; }; await w.M.load(); await w.acc.till.load(['gems_starter', 'coins_5', 'noads']);
  /** From the button of a thing to the end of it. */
  w.buy = async (id) => { w.M.euro(id); const el = { isConnected: true, classList: { contains: () => false, add() {}, remove() {} }, setAttribute() {}, removeAttribute() {} }, done = w.M.order(el); w.el = el; await done; await w.sold; return w.toasts.at(-1); }; const store = w.M.store.bind(w.M); w.M.store = (D) => (w.sold = store(D)); w.bank = () => w.M._bank()[1]; return w;
}
const odd = (body, status = 200) => async () => new Response(body, { status });

test('what is not an answer of our server is nobody answering, and nothing stays shut because of it', async () => {
  const w = await counter(); for (const [body, status] of [['null', 200], ['[]', 200], ['"ok"', 200], ['7', 200], ['{}', 502], ['{"message":"too many"}', 429], ['{"error":{"code":1}}', 500], ['<html>', 200]]) { w.net = odd(body, status); assert.deepEqual(await w.acc.ask('state'), { error: 'unreachable' }, `${status} ${body}`); }
  w.net = odd('{"error":"busy"}', 429); assert.deepEqual(await w.acc.ask('state'), { error: 'busy' }, 'a no of ours is told as it is'); w.net = odd('null'); await w.M.load(); assert.equal(w.M.bad, 'unreachable'); await w.acc.refresh(); w.net = null; await w.M.load(); assert.equal(w.M.bad, '', 'the shop opens again without loading the page'); let n = 0; w.acc.hail = async () => { n++; throw new Error('x'); }; await w.acc.refresh().catch(() => {}); await w.acc.refresh().catch(() => {}); assert.equal(n, 2);
});

test('paid, and the server does not say so: that he has paid is what he reads first, whatever has gone wrong', async () => {
  const says = async (body, status) => { const w = await counter(); w.net = async (op) => (op === 'receipt' ? new Response(body, { status }) : null); const t = await w.buy('gems_starter'); assert.match(t, /^Pagato/, body); assert.equal(w.later, 1, 'and it is asked again'); assert.equal(papers(w.bridge, w.local).length, /other/.test(body) ? 0 : 1); assert.deepEqual(w.app.done, []); return t; };
  for (const [body, status] of [['{"error":"server"}', 500], ['{"error":"busy"}', 429], ['null', 200], ['{"ok":true}', 200]]) assert.equal(await says(body, status), B.kept); assert.equal(await says('{"error":"receipt"}', 409), B.wrong); assert.equal(await says('{"error":"other"}', 409), B.whose);
});

test('«Non ora» while the order is on its way: the store of the phone is not opened any more', async () => {
  const w = await counter(); let go; const wait = new Promise((r) => { go = r; }); w.net = async (op) => { if (op === 'order') await wait; return null; }; const done = w.buy('gems_starter'); await new Promise((r) => setTimeout(r, 5)); w.el.isConnected = false; go(); await done; assert.equal(w.app.count('store.buy'), 0); assert.deepEqual(w.toasts, []); w.net = null; await w.buy('gems_starter'); assert.equal(w.app.count('store.buy'), 1);
});

test('the orders in an app: without the one that nobody has paid, with the one that somebody else has to pay, and without a price that is not the one of the store', async () => {
  const w = await counter({ buy: 'cancelled' }); await w.buy('gems_starter'); assert.equal(w.acc.state.orders.length, 1); assert.ok(w.bank().includes(B.none), 'he has thought better of it: there is no payment to wait for'); w.app.o.buy = 'pending'; await w.buy('gems_starter'); assert.ok(w.bank().includes(B.states.open)); w.app.o.buy = 'paid'; await w.buy('coins_5');
  await w.acc.hail(); assert.ok(w.bank().includes(B.states.paid)); assert.doesNotMatch(plain(w.bank().split(B.orders)[1]), /€/); assert.doesNotMatch(plain(w.acc.moves(20)), /€/); assert.match(plain(w.acc.moves(20)), new RegExp(T.online.did.paid));
  const web = await counter(null); await web.acc.ask('order', { what: 'gems_starter', key: 'bank-test-key-1', price: 99, ok: true }); assert.ok(web.bank().includes(B.states.open), 'in a browser the page of the bank may still be open'); assert.match(plain(web.bank().split(B.orders)[1]), /0,99 €/);
});

test('«Ripristina»: nothing is said to be in its place when nobody has looked', async () => {
  const w = await counter(), say = async (code) => { w.app.o.old = []; const ask = w.bridge.ask; w.bridge.ask = (op, ...a) => (op === 'store.restore' ? Promise.reject(Object.assign(new Error(code), { code })) : ask.call(w.bridge, op, ...a)); w.toasts.length = 0; await w.M.restore(null); w.bridge.ask = ask; return w.toasts.join(); };
  for (const code of ['internal', 'unavailable', 'timeout', 'busy', 'offline']) assert.equal(await say(code), B.shutStore, code); assert.equal(await say('cancelled'), '', 'he has closed it himself'); w.toasts.length = 0; await w.M.restore(null); assert.equal(w.toasts.join(), B.restored(0), 'looked at, and it is so');
  const D = await w.acc.ask('order', { what: 'noads', key: 'bank-test-key-2', price: CONFIG.market.noads.eur, ok: true }), { receipt } = await w.acc.ask('testpay', { order: D.order.id, how: 'pay' }); w.acc.till.keep({ r: receipt }); assert.equal(await say('internal'), B.part(1), 'what is kept here goes to the server all the same'); assert.equal(w.acc.state.noads, true);
});

test('what is worth money says how much of it: a price in gems, not one in Coins, that nobody sells, and «Senza pubblicità» what it takes away', async () => {
  const w = await counter(), W = Object.keys(w.M.list.wares).map(ware).find((x) => x && w.M.price(x)?.coins && w.M.price(x)?.gems && !w.M.mine(x)), p = w.M.price(W), { coin, gem } = w.acc.state; assert.equal(coin, undefined, 'the packs of before are Monete for the career (carry.test.mjs): a price in Coins has no price in money'); assert.deepEqual(gem, { id: 'gems_starter', gems: CONFIG.market.gems[0].gems, eur: CONFIG.market.gems[0].eur });
  const g = w.acc.till.worth(p.gems, gem), bill = (by) => { w.M.deal = { w: W, by, q: { price: p[by], have: 0, after: 0 }, key: 'k' }; w.M.bill(); return w.sheets.at(-1).h; }; assert.match(g, /^circa .*€$/); for (const h of [w.M.tag(W), w.M.costs(W)]) { assert.ok(h.includes(g), h); assert.equal(h.split('circa').length, 2, 'only the one in gems'); } assert.ok(bill('gems').includes(g)); assert.doesNotMatch(bill('coins'), /circa|€/);
  w.M.euro('noads'); assert.ok(w.sheets.at(-1).h.includes(T.ads.sale)); w.acc.app.host.money = false; assert.ok(!w.M.tag(W).includes('circa'), 'nobody speaks of money to whoever is under fourteen');
});

test('a move that the shop of the career sells too says so, and for how much today: it costs less there, and is good there only', async () => {
  const { Career } = await import('../web/src/career.js'), { ECO } = await import('../web/src/economy.js'), { FOES } = await import('../web/src/roster.js'), { WARES } = await import('../web/src/wares.js'), { dots } = await import('../web/src/text.js'), M = T.online.market, w = await counter(), as = (extra = {}) => { w.acc.app.career = new Career({ read: () => ({ v: 2, id: 'p_nino', name: 'Nino', ...extra }), write() {} }); w.acc.app.career.s.eco.offer = ''; }, says = (x) => (w.M.lore(x).match(/Nel negozio della carriera[^<]*/g) || []).map((t) => t.replace(/\u00a0/g, ' ')), L = WARES.filter((x) => ['move', 'finisher'].includes(x.kind));
  as(); const both = L.filter((x) => !x.school && ECO.moves[x.ref]); assert.equal(both.length, 9); for (const x of L) assert.deepEqual(says(x).length, both.includes(x) ? 1 : 0, x.id); for (const x of both) { const [coins, gems, div] = ECO.moves[x.ref], p = w.M.price(x); assert.ok(gems < p.gems && coins < p.coins, `${x.id}: it is cheaper there`); assert.equal(says(x)[0], `Nel negozio della carriera costa ${dots(coins)} Monete o ${gems} gemme, dalla divisione ${div + 1}, e vale solo lì.`); assert.match(w.M.lore(x), /^<p class="why">Nel negozio/, `${x.id}: before anything else, where it is seen without looking for it`); }
  const sheet = (x, by) => { const p = w.M.price(x); if (by === 'eur') w.M.euro(x.id); else { w.M.deal = { w: x, by, q: { price: p[by], have: p[by], after: 0 }, key: 'k' }; w.M.bill(); } return w.sheets.at(-1).h.replace(/\u00a0/g, ' '); }; let n = 0; w.acc.app.host.money = true; // the smallest phones show the end of the card only to whoever scrolls: nobody says yes without having read it
  for (const x of WARES) for (const by of ['coins', 'gems', 'eur']) if (w.M.price(x)?.[by] && !w.M.mine(x)) { const h = sheet(x, by), it = both.includes(x); assert.equal(h.includes(says(x)[0] || 'Nel negozio della carriera'), it, `${x.id} for ${by}`); n += it; } assert.ok(n > both.length * 2, `${n} sheets`);
  const c = ware('wm_maroso'), at = (extra) => { as(extra); return says(c)[0]; }, far = { beaten: FOES.map((f) => f.id), belt: true, won: ['eu-title', 'me-title', 'us-title'] }; assert.equal(at(far), 'Nel negozio della carriera costa 15.000 Monete o 300 gemme, e vale solo lì.', 'he is there already'); w.acc.app.career.s.eco.offer = 'maroso'; assert.equal(says(c)[0], 'Nel negozio della carriera costa 12.000 Monete o 240 gemme, e vale solo lì.', 'the offer of the week'); ECO.off.push('maroso'); assert.deepEqual(says(c), [], 'not for sale there now'); ECO.off.pop();
  const mine = w.M.mine; w.M.mine = () => true; assert.equal(at(far), undefined, 'it is his already'); w.M.mine = mine; as({ ...far, eco: { learnt: ['maroso'] } }); assert.deepEqual(says(c), []); assert.ok(w.M.lore(c).includes(M.known), 'he knows it already: he is told that instead');
});

test('the two answers to «Compri?» stand side by side on a phone that lies down too: whoever sees «Paga» sees «Non ora»', () => { // the older sheets of the account give «shut» and «yes» a place of their own in their grid: in the rows of the shop it sent «Non ora» under «Paga», and under the edge
  const css = ['gym', 'market'].map((f) => fs.readFileSync(new URL(`../web/css/${f}.css`, import.meta.url), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''), rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]), weight = (s) => s.match(/\.[\w-]+|\[[^\]]*\]|:(?!is|not|has|where)[\w-]+/g).length;
  const sent = rules.filter(([s, how]) => s.startsWith('.modal.online') && s.includes('[data-v=') && how.includes('grid-area')), back = rules.find(([s, how]) => s.split(',').some((x) => x.trim() === '.modal.online.mk .ways .btn') && /grid-area: auto/.test(how)); assert.ok(sent.length >= 2); assert.ok(back, 'in the shop they stay in their row');
  for (const [s] of sent) assert.ok(weight('.modal.online.mk .ways .btn') > weight(s), s);
});
