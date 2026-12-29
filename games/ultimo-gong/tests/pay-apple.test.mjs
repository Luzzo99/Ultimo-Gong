// Apple: what it has signed and what it has not. The certificates are ours (shops.mjs), made like its own; its true root is only looked at. No purchase and no call to a shop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { apple, ROOT, rooted, SEAL } from '../server/apple.js';
import { CONFIG } from '../server/config.js';
import { bytes, cert, openJws } from '../server/jws.js';
import { blend } from '../server/live.js';
import { APP, authority, b64u, both, BUNDLE, DAY, DROID, INTER, IOS, LEAF, T0 } from './shops.mjs';

const A = authority(), good = (more) => A.tx('gems_starter', null, more), open = (text, root = A.root, now = T0) => openJws(text, root, now);

test('the root certificate is the one of Apple, and another one is not taken for it', async () => {
  const b = await rooted(), c = cert(b); assert.equal(b.length, 583); assert.equal(SEAL, '63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179'); assert.equal(c.curve, 'P-384'); assert.equal(c.issuer, c.subject); assert.ok(Buffer.from(c.subject, 'hex').includes('Apple Root CA - G3')); assert.equal(new Date(c.to).getUTCFullYear(), 2039);
  const other = bytes(ROOT); other[100] ^= 1; await assert.rejects(rooted(Buffer.from(other).toString('base64')), /not the one of Apple/); await assert.rejects(rooted(A.x5c[2]), /not the one of Apple/);
  const bank = apple({ bundle: BUNDLE, appId: APP, fetch: () => assert.fail('it asks nobody'), now: () => T0 }); assert.equal(await bank.verify(A.sign(good())), null, 'and with the true root what is signed by ours is worth nothing');
});

test('a chain that is not exactly right is refused, whatever it has signed', async () => {
  assert.equal((await open(A.sign(good()))).bundleId, BUNDLE); const B = authority(); assert.equal(await open(B.sign(good())), null, 'another root'); assert.equal(await open(A.sign(good(), { chain: [A.x5c[0], B.x5c[1], A.x5c[2]] })), null, 'an intermediate of somebody else');
  for (const [say, how] of Object.entries({ 'no mark on the leaf': { leaf: { marks: [] } }, 'the mark of the intermediate on the leaf': { leaf: { marks: [INTER] } }, 'no mark on the intermediate': { mid: { marks: [] } }, 'the mark of the leaf on the intermediate': { mid: { marks: [LEAF] } }, 'an intermediate that may not sign': { mid: { ca: false } }, 'an intermediate that does not say whether it may': { mid: { ca: null } }, 'a leaf that was over': { leaf: { to: T0 - 2 * 60000 } }, 'a leaf that had not begun': { leaf: { from: T0 + 2 * 60000 } }, 'an intermediate that was over': { mid: { to: T0 - DAY } } })) { const X = authority(how); assert.equal(await open(X.sign(good()), X.root), null, say); }
  const X = authority({ leaf: { to: T0 + 60000 } }), text = X.sign(good()); assert.ok(await open(text, X.root, T0 + 400 * DAY), 'what was signed while it was good is good for ever'); assert.equal(await open(X.sign(good({ signedDate: T0 + 3 * 60000 })), X.root, T0 + DAY), null, 'and what was signed after, no'); assert.equal(await open(A.sign(good({ signedDate: T0 + DAY }))), null, 'nobody signs tomorrow');
  for (const chain of [[], A.x5c.slice(0, 2), [...A.x5c, A.x5c[2]], [A.x5c[1], A.x5c[0], A.x5c[2]], ['', '', ''], ['AAAA', 'AAAA', 'AAAA'], null, 'x', [1, 2, 3], [{}, {}, {}]]) assert.equal(await open(A.sign(good(), { chain })), null, JSON.stringify(chain)?.slice(0, 40)); assert.ok(await open(A.sign(good(), { chain: [...A.x5c.slice(0, 2), 'whatever'] })), 'the root that comes with it is not even read');
  const leaf = Buffer.from(A.x5c[0], 'base64'); for (let i = 0; i < leaf.length; i++) { const bad = Buffer.from(leaf); bad[i] ^= 1 << i % 8; assert.equal(await open(A.sign(good(), { chain: [bad.toString('base64'), A.x5c[1], A.x5c[2]] })), null, `a bit of the leaf, ${i}`); }
});

test('a signature that is not of that text, another way of signing, no way at all', async () => {
  const text = A.sign(good()), [h, p, s] = text.split('.'); assert.ok(await open(text)); const rich = b64u(good({ productId: `${BUNDLE}.gems_ultimate` })); assert.equal(await open(`${h}.${rich}.${s}`), null, 'another payload'); assert.equal(await open(`${h}.${p}.${s.slice(0, -2)}${s.endsWith('AA') ? 'AQ' : 'AA'}`), null, 'another signature'); assert.equal(await open(`${h}.${p}.`), null); assert.equal(await open(`${h}.${p}`), null); assert.equal(await open(`${text}.x`), null);
  const mine = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey; assert.equal(await open(A.sign(good(), { key: mine })), null, 'the chain of Apple, and a key of one’s own'); for (const alg of ['none', 'HS256', 'RS256', 'ES384', 'es256', '', null, ['ES256']]) assert.equal(await open(A.sign(good(), { alg })), null, `alg ${alg}`); assert.equal(await open(A.sign(good(), { head: { crit: ['b64'] } })), null);
  assert.equal(await open(`${b64u({ alg: 'none', x5c: A.x5c })}.${p}.`), null); for (const x of ['', ' ', '...', 'a.b.c', '{}', 'null', null, 7, {}, `${b64u([])}.${b64u([])}.${s}`, `${h}.${b64u('"x"')}.${s}`]) assert.equal(await open(x), null, String(x).slice(0, 20));
});

test('a purchase in the app for iPhone, from the order to the thing, and once only', async () => {
  const w = both({ A }), p = await w.phone(), o = await p.order('gems_starter'); assert.equal(o.status, 200); assert.deepEqual(o.go, { store: 'apple', product: 'gems_starter', account: p.ref }); assert.match(p.ref, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/); assert.deepEqual(o.state.pay, { kind: 'apple' });
  const text = A.sign(A.tx('gems_starter', p.ref.toUpperCase())), r = await p.bring(text); assert.deepEqual([r.status, r.got, r.order.id, r.order.state, r.state.gems], [200, { gems: 100 }, o.order.id, 'paid', 100]); const again = await p.bring(text); assert.deepEqual([again.again, again.state.gems], [true, 100]);
  const back = await p.ask('restore', { receipts: [text, text] }); assert.deepEqual([back.got, back.known, back.state.gems], [[], 1, 100]); assert.equal(p.me().orders.length, 1); assert.equal(r.state.month.spent, 99); assert.equal(r.order.test, undefined);
  const k = (await p.order('k_complete')).order, got = await p.bring(A.sign(A.tx('k_complete', p.ref))); assert.deepEqual([got.order.id, got.got], [k.id, { ids: ['k_complete'] }]); assert.ok(p.me().own.k_complete);
});

test('what is signed by Apple and is not ours, or is not a purchase', async () => {
  const w = both({ A }), p = await w.phone(); await p.order('gems_starter'); const no = async (more, say, error = 'receipt') => { const r = await p.bring(A.sign(A.tx('gems_starter', p.ref, more))); assert.deepEqual([r.status, r.error, r.state.gems], [409, error, 0], say); };
  await no({ bundleId: 'com.altri.gioco' }, 'another app'); await no({ environment: 'Xcode' }, 'made by Xcode'); await no({ environment: 'LocalTesting' }, 'made on a computer'); await no({ type: 'Auto-Renewable Subscription' }, 'a subscription'); await no({ inAppOwnershipType: 'FAMILY_SHARED' }, 'of the family'); await no({ quantity: 10 }, 'ten at once'); await no({ transactionId: undefined }, 'no number'); await no({ productId: 7 }, 'no product'); await no({ environment: 'Sandbox' }, 'the sandbox, where nobody has said that it is good');
  await no({ productId: `${BUNDLE}.gems_moon`, transactionId: 'moon' }, 'genuine, and nobody knows what it is: it is kept, and the log says so', 'what'); assert.ok(w.logs.some(([k, x]) => k === 'unknown product' && x.sku === 'gems_moon')); assert.ok(w.logs.some(([k]) => k === 'quantity'));
  const signed = A.sign({ bundleId: BUNDLE, signedDate: T0, environment: 'Production', receiptType: 'Production' }); assert.equal((await p.bring(signed)).error, 'receipt', 'the one of the app itself is not a purchase'); assert.equal((await p.bring('x'.repeat(20001))).error, 'receipt'); assert.equal((await p.bring('{"google":{"token":"token-1-xxxxxxxx","sku":"gems_starter"}}')).error, 'receipt', 'a receipt of the other shop');
});

test('a bare id is good too, and a payment that nobody was waiting for is delivered', async () => {
  const w = both({ A }), p = await w.phone(), r = await p.bring(A.sign(A.tx('x', p.ref, { productId: 'coins_5', type: 'Consumable' }))); assert.deepEqual([r.status, r.got, r.state.coins, r.state.bought.coins], [200, { monete: 5000 }, 0, 5000]); assert.match(r.order.id, /^[0-9a-f]{24}$/); assert.equal(r.order.eur, 99);
  const off = both({ A, config: { market: { ...CONFIG.market, off: ['pk_casa', 'gems_pro'] } } }), q = await off.phone(); assert.equal((await q.order('gems_pro')).error, 'what', 'not sold any more'); assert.deepEqual((await q.bring(A.sign(A.tx('gems_pro', q.ref)))).got, { gems: 650 }, 'but what has been paid is honoured'); assert.deepEqual((await q.bring(A.sign(A.tx('pk_casa', q.ref)))).got, { ids: ['volpe', 'tamburo', 'scirocco'] });
  const twice = await q.bring(A.sign(A.tx('volpe', q.ref))); assert.ok(twice.got.gems > 0 && !twice.got.ids, 'a thing that he had already is worth its gems');
});

test('only what is in the till is sold for money, and only up to so much a month', async () => {
  const w = both({ A }), p = await w.phone(), s = await p.ask('shop'), eur = Object.entries(s.wares).filter(([, x]) => x.eur).map(([id]) => id); assert.deepEqual([...eur, ...s.gems.map((x) => x.id), ...s.coins.map((x) => x.id), 'noads'].sort(), [...CONFIG.market.till].sort()); assert.ok(s.noads); assert.ok(s.wares.volpe.worth === 299 && s.wares.volpe.gems, 'the rest says what it is worth');
  assert.equal((await p.order('volpe', { price: 299 })).error, 'what'); assert.equal((await p.order('gems_starter', { price: 1 })).error, 'price'); assert.equal((await p.order('gems_starter', { ok: false })).error, 'consent');
  for (const what of ['gems_ultimate', 'coins_500']) { await p.order(what); assert.equal((await p.bring(A.sign(A.tx(what, p.ref)))).status, 200); } let r = await p.order('gems_fighter'); assert.deepEqual([r.error, r.cap, r.spent], ['cap', 10000, 9998]); assert.equal((await p.bring(A.sign(A.tx('gems_fighter', p.ref)))).status, 200, 'money that has come all the same is honoured');
  w.now += 25 * DAY; r = await p.order('gems_fighter'); assert.equal(r.status, 200, 'and next month it starts again'); assert.equal((await p.order('gems_starter')).state.month.spent, 0);
  const free = both({ A, config: { market: { ...CONFIG.market, orders: { ...CONFIG.market.orders, cap: 0 } } } }), q = await free.phone(); await q.bring(A.sign(A.tx('gems_ultimate', q.ref))); await q.bring(A.sign(A.tx('gems_ultimate', q.ref))); await q.bring(A.sign(A.tx('gems_ultimate', q.ref))); assert.equal((await q.order('gems_ultimate')).status, 200); assert.equal((await q.ask('state')).state.month, undefined);
});

test('the sandbox: taken only where the configuration says so, and marked', async () => {
  const w = both({ A, config: { sandbox: true } }), p = await w.phone(); await p.order('gems_starter'); const r = await p.bring(A.sign(A.tx('gems_starter', p.ref, { environment: 'Sandbox' }))); assert.deepEqual([r.status, r.order.test, r.state.gems, r.state.month.spent], [200, true, 100, 0]); assert.equal(p.me().orders[0].test, true);
});

test('notices: a refund, one that is undone, one that comes before its payment, and the same one again', async () => {
  const w = both({ A }), p = await w.phone(), say = (...x) => w.post('/n/apple', A.note(...x)); await p.order('gems_starter'); const t = A.tx('gems_starter', p.ref); assert.equal(await say('ONE_TIME_CHARGE', t), 200); assert.equal(p.me().gems, 100, 'told by Apple, with nobody at the phone'); assert.equal((await p.bring(A.sign(t))).again, true);
  const back = { ...t, signedDate: T0 + 1000, revocationDate: T0 + 900, revocationReason: 0, revocationType: 'REFUND_FULL', revocationPercentage: 100000 }; w.now += 5000; await p.spend('wk_aurora'); assert.equal(await say('REFUND', back), 200); assert.deepEqual([p.me().gems, p.me().orders[0].state], [-100, 'refunded']); assert.equal(await say('REFUND', back), 200); assert.equal(p.me().gems, -100, 'twice is once');
  assert.equal((await p.bring(A.sign(t))).got.gems, undefined, 'the receipt that the phone had kept is of before'); assert.equal(await say('REFUND_REVERSED', { ...t, signedDate: T0 + 2000 }), 200); assert.equal(p.me().gems, 0); assert.equal(await say('REFUND', back), 200); assert.equal(p.me().gems, 0, 'an old notice changes nothing');
  const u = A.tx('gems_pro', p.ref), gone = { ...u, signedDate: T0 + 3000, revocationDate: T0 + 3000 }; assert.equal(await say('REFUND', gone), 200); assert.equal((await p.bring(A.sign(u))).error, 'receipt', 'given back before it was brought: it is worth nothing any more'); assert.equal(p.me().gems, 0);
  const v = A.tx('noads', p.ref); await p.bring(A.sign(v)); assert.equal((await p.ask('state')).state.noads, true); assert.equal((await p.bring(A.sign({ ...v, signedDate: T0 + 4000, revocationDate: T0 + 4000 }))).status, 200, 'the phone too may bring the news'); assert.equal((await p.ask('state')).state.noads, false);
});

test('a part of the money given back: it is written in the log, and somebody has to look at it', async () => {
  const w = both({ A }), p = await w.phone(), t = A.tx('k_complete', p.ref); await p.bring(A.sign(t)); assert.equal(await w.post('/n/apple', A.note('REFUND', { ...t, signedDate: T0 + 9, revocationDate: T0 + 9, revocationType: 'REFUND_PRORATED', revocationPercentage: 40000 })), 200); assert.ok(p.me().own.k_complete); assert.deepEqual(w.logs.find(([k]) => k === 'partial refund')[1], { tx: t.transactionId, sku: `${BUNDLE}.k_complete`, percent: 40 });
  assert.equal(await w.post('/n/apple', A.note('REFUND', { ...t, signedDate: T0 + 10, revocationDate: T0 + 10, revocationType: 'REFUND_PRORATED', revocationPercentage: 100000 })), 200); assert.equal(p.me().own.k_complete, undefined, 'all of it, by whatever name');
});

test('a notice that is not of Apple, or not for this app, and the ones that change nothing', async () => {
  const w = both({ A }), p = await w.phone(), t = A.tx('gems_starter', p.ref), B = authority(); assert.equal(await w.post('/n/apple', B.note('ONE_TIME_CHARGE', t)), 401); assert.equal(await w.post('/n/apple', '{}'), 401); assert.equal(await w.post('/n/apple', 'x'), 401); assert.equal(await w.post('/n/apple', JSON.stringify({ signedPayload: 7 })), 401); assert.equal(await w.post('/n/apple', 'x'.repeat(70000)), 413); assert.equal((await w.api.other({ method: 'GET', path: '/n/apple' }, async () => '')).status, 405);
  assert.equal(await w.post('/n/apple', A.note('ONE_TIME_CHARGE', t, { data: { bundleId: 'com.altri.gioco' } })), 401); assert.equal(await w.post('/n/apple', A.note('ONE_TIME_CHARGE', t, { data: { appAppleId: 42 } })), 401); assert.equal(await w.post('/n/apple', A.note('ONE_TIME_CHARGE', t, { data: { signedTransactionInfo: B.sign(t) } })), 401, 'a true notice with a false payment inside');
  for (const type of ['CONSUMPTION_REQUEST', 'REFUND_DECLINED', 'RESCIND_CONSENT', 'PRICE_INCREASE', 'SOMETHING_NEW']) assert.equal(await w.post('/n/apple', A.note(type, t)), 200, type); assert.equal(await w.post('/n/apple', A.note('TEST', null)), 200); assert.equal(await w.post('/n/apple', A.note('ONE_TIME_CHARGE', { ...t, inAppOwnershipType: 'FAMILY_SHARED' })), 200); assert.equal(p.me().gems, 0);
  assert.equal(await w.post('/n/apple', A.note('ONE_TIME_CHARGE', A.tx('gems_starter', '00000000-0000-4000-8000-000000000000'))), 200, 'of a customer that is not here: it is understood, and the log says so'); assert.ok(w.logs.some(([k, x]) => k === 'notice' && x.error === 'other')); w.api.store.put = () => { throw new Error('disk'); }; assert.equal(await w.post('/n/apple', A.note('ONE_TIME_CHARGE', t)), 503, 'what could not be written is asked for again');
});

test('bought outside the game, with no name on it: of the first who brings it', async () => {
  const w = both({ A }), p = await w.phone(), q = await w.phone(), t = A.tx('gems_pro', null), text = A.sign(t); assert.equal(await w.post('/n/apple', A.note('ONE_TIME_CHARGE', t)), 200); assert.equal((await p.bring(text)).state.gems, 650); assert.equal((await q.bring(text)).error, 'other'); assert.equal((await q.ask('restore', { receipts: [text] })).error, 'other'); assert.equal(q.me().gems, 0);
  assert.equal(await w.post('/n/apple', A.note('REFUND', { ...t, signedDate: T0 + 5, revocationDate: T0 + 5 })), 200); assert.equal(p.me().gems, 0, 'and its refund finds him, though it has no name either');
  const lost = A.tx('noads', null); assert.equal(await w.post('/n/apple', A.note('REFUND', { ...lost, signedDate: T0 + 5, revocationDate: T0 + 5 })), 200); assert.equal((await p.bring(A.sign(lost))).error, 'receipt', 'given back before anybody brought it');
});

test('a payment brought by the wrong phone goes to whom it is of', async () => {
  const w = both({ A }), p = await w.phone(), q = await w.phone(); await p.order('gems_starter'); const r = await q.bring(A.sign(A.tx('gems_starter', p.ref))); assert.deepEqual([r.status, r.error, r.state.gems, p.me().gems, p.me().orders[0].state], [409, 'other', 0, 100, 'paid']);
});

test('what is for ever follows its customer to a new account, one owner at a time and not too often; Coins and gems never', async () => {
  const w = both({ A }), old = await w.phone(), text = A.sign(A.tx('pk_elite', old.ref)), gems = A.sign(A.tx('gems_pro', old.ref)), noads = A.sign(A.tx('noads', old.ref)), all = { receipts: [text, gems, noads] }; for (const t of all.receipts) await old.bring(t); await old.ask('wear', { slot: 'pupil', id: 'vespa' });
  const young = await w.phone(); assert.equal((await young.bring(text)).error, 'other', 'not by itself: only when he asks for his purchases back'); const r = await young.ask('restore', all); assert.deepEqual([r.status, r.got.map((x) => x.what).sort(), r.state.gems, r.state.noads], [200, ['noads', 'pk_elite'], 0, true]); assert.ok(young.me().own.vespa && young.me().own.origami);
  const o = (await old.ask('state')).state; assert.deepEqual([o.noads, o.own.vespa, o.pupil, o.gems], [false, undefined, 'me', 650]); assert.ok(!o.orders.some((x) => x.what === 'pk_elite')); assert.equal((await young.ask('restore', all)).known, 2, 'again: nothing more'); assert.equal(young.me().ledger.filter((e) => 'eur' in e).length, 0, 'the money was counted once, where it was paid');
  assert.equal(await w.post('/n/apple', A.note('REFUND', { ...JSON.parse(Buffer.from(noads.split('.')[1], 'base64url')), signedDate: T0 + 7, revocationDate: T0 + 7 })), 200); assert.equal((await young.ask('state')).state.noads, false, 'a refund finds it where it is now'); assert.equal((await old.ask('restore', { receipts: [noads] })).error, 'receipt', 'and nobody can have it any more');
  for (const x of [old, young]) { const y = await x.ask('restore', { receipts: [text] }); assert.equal(y.got.length, 1); } const third = await w.phone(); assert.equal((await third.ask('restore', { receipts: [text] })).error, 'moves'); assert.ok(young.me().own.vespa); assert.ok(!old.me().own.vespa); w.now += 366 * DAY; assert.equal((await third.ask('restore', { receipts: [text] })).got.length, 1); assert.ok(third.me().own.vespa && !young.me().own.vespa);
});

test('a purchase that is restored has a number of its own, and is the same payment', async () => {
  const w = both({ A }), p = await w.phone(), t = A.tx('falco', p.ref), again = (more = {}) => A.sign({ ...t, transactionId: `30000000${++w.now}`, signedDate: w.now, ...more }); await p.bring(A.sign(t)); for (let i = 0; i < 3; i++) { const r = await p.ask('restore', { receipts: [again()] }); assert.deepEqual([r.status, r.got, r.known, r.state.gems], [200, [], 1, 0]); } assert.equal((await p.bring(again())).again, true);
  const l = [p]; for (let i = 0; i < 3; i++) { const q = await w.phone(); assert.equal((await q.ask('restore', { receipts: [again(i ? { appAccountToken: undefined } : {})] })).got.length, 1); l.push(q); assert.equal(l.filter((x) => x.me().own.falco).length, 1, 'one payment, one owner'); } assert.equal((await (await w.phone()).ask('restore', { receipts: [again()] })).error, 'moves');
  w.now += 1000; assert.equal(await w.post('/n/apple', A.note('REFUND', { ...t, signedDate: w.now, revocationDate: w.now })), 200); assert.ok(l.every((x) => !x.me().own.falco && x.me().gems === 0), 'and when its money goes back nobody has it');
});

test('approved after the profile was erased: of the first who brings it, and only what has not been delivered', async () => {
  const w = both({ A }), p = await w.phone(); await p.order('gems_ultimate'); const had = A.sign(A.tx('gems_pro', p.ref)); await p.bring(had); await p.ask('erase', { sure: true }); w.now += DAY; const t = A.tx('gems_ultimate', p.ref, { signedDate: w.now }), text = A.sign(t), u = A.sign(A.tx('coins_5', p.ref)); assert.equal(await w.post('/n/apple', A.note('ONE_TIME_CHARGE', t)), 200);
  const q = await w.phone(), r = await q.bring(text); assert.deepEqual([r.status, r.got, r.state.gems], [200, { gems: 8500 }, 8500]); const s = await q.ask('restore', { receipts: [text, u, had] }); assert.deepEqual([s.got.map((x) => x.what), s.known, s.state.gems], [['coins_5'], 1, 8500], 'what the other profile had already spent is nobody\u2019s'); assert.equal((await q.bring(had)).error, 'other');
  const x = await w.phone(); assert.equal((await x.bring(text)).error, 'other', 'and then it is his'); w.now += 9; assert.equal(await w.post('/n/apple', A.note('REFUND', { ...t, signedDate: w.now, revocationDate: w.now })), 200); assert.equal(q.me().gems, 0); const y = await w.phone(); assert.equal((await x.bring(A.sign(A.tx('gems_pro', y.ref)))).error, 'other', 'of somebody who is there: to him'); assert.equal(y.me().gems, 650);
});

test('a thing that has no price in money any more follows its customer all the same, and nobody lets go before the other can have it', async () => {
  const w = both({ A }), M = w.C.market, p = await w.phone(), q = await w.phone(), text = A.sign(A.tx('k_complete', p.ref)), line = M.prices.k_complete || M.prices.kit; await p.bring(text); w.api.C = blend(w.C, JSON.stringify({ prices: { k_complete: { coins: 180000, gems: 3000 } }, till: M.till.filter((x) => x !== 'k_complete') })); assert.ok(line.eur);
  const r = await q.ask('restore', { receipts: [text] }); assert.deepEqual([r.status, r.got?.[0].what, !!q.me().own.k_complete, !!p.me().own.k_complete], [200, 'k_complete', true, false]); assert.equal((await p.bring(A.sign(A.tx('k_complete', p.ref)))).status, 200, 'and a payment of a moment before, with no order here'); assert.ok(p.me().own.k_complete);
  const v = both({ A }), a = await v.phone(), b = await v.phone(), t = A.sign(A.tx('noads', a.ref)), tell = v.api.tell.bind(v.api); await a.bring(t); v.api.tell = (m) => (m.op === 'settle' && m.id === b.id ? { status: 200, body: { results: [{ error: 'what' }] } } : tell(m)); assert.equal((await b.ask('restore', { receipts: [t] })).error, 'what'); assert.equal((await a.ask('state')).state.noads, true, 'it cannot be given there: it stays here'); v.api.tell = tell; assert.equal((await b.ask('restore', { receipts: [t] })).got.length, 1);
});

test('given back before it was delivered: nobody can ask for it back, until the money comes again', async () => {
  for (const what of ['falco', 'noads']) { const w = both({ A }), p = await w.phone(), q = await w.phone(), t = A.tx(what, p.ref), say = (type, more) => { w.now += 1000; return w.post('/n/apple', A.note(type, { ...t, signedDate: w.now, ...more })); }, has = async (x) => { const s = (await x.ask('state')).state; return what === 'noads' ? s.noads : !!s.own[what]; }; assert.equal(await say('REFUND', { revocationDate: w.now }), 200); assert.equal((await p.bring(A.sign(t))).error, 'receipt');
    assert.equal((await q.ask('restore', { receipts: [A.sign(t)] })).error, 'receipt'); assert.equal(await has(q), false); assert.equal(await say('REFUND_REVERSED'), 200); assert.equal(await has(p), true); assert.equal((await q.ask('restore', { receipts: [A.sign(t)] })).got.length, 1); assert.deepEqual([await has(p), await has(q)], [false, true]); assert.equal(await say('REFUND', { revocationDate: w.now }), 200); assert.equal(await has(q), false); assert.equal((await p.ask('restore', { receipts: [A.sign(t)] })).error, 'receipt'); }
});

test('paid twice, the first money given back: what the gems of the second had bought is held', async () => {
  const w = both({ A }), p = await w.phone(), t = A.tx('falco', p.ref); await p.bring(A.sign(t)); await p.bring(A.sign(A.tx('falco', p.ref))); assert.equal(p.me().gems, 1400); await p.spend('fulmine'); assert.equal(p.me().gems, 0); w.now += 1000; await w.post('/n/apple', A.note('REFUND', { ...t, signedDate: w.now, revocationDate: w.now })); let s = (await p.ask('state')).state; assert.deepEqual([s.gems, s.own.falco.held, s.own.fulmine.held], [-1400, undefined, true]); assert.equal((await p.ask('wear', { slot: 'pupil', id: 'fulmine' })).error, 'held');
  await p.bring(A.sign(A.tx('gems_champion', p.ref))); s = (await p.ask('state')).state; assert.ok(s.gems >= 0); assert.equal(s.own.fulmine.held, undefined, 'and with the gems it comes back');
});

test('what has become gems stays gems, and what he has already is not taken from anybody', async () => {
  const w = both({ A }), p = await w.phone(), q = await w.phone(), a = A.sign(A.tx('noads', p.ref)), b = A.sign(A.tx('noads', p.ref)); await p.bring(a); const swap = await p.bring(b); assert.ok(swap.got.gems > 0); assert.equal((await q.ask('restore', { receipts: [b] })).error, 'other'); const c = A.sign(A.tx('noads', q.ref)); await q.bring(c); const r = await q.ask('restore', { receipts: [a] }); assert.deepEqual([r.known, r.got], [1, []]); assert.equal((await p.ask('state')).state.noads, true, 'he keeps his'); assert.equal(q.me().gems, 0);
});

test('two at the same time: one owner', async () => {
  const w = both({ A }), text = A.sign(A.tx('fulmine', null)), l = await Promise.all([1, 2, 3, 4, 5].map(() => w.phone())), r = await Promise.all(l.map((p) => p.bring(text))); assert.equal(r.filter((x) => x.status === 200).length, 1); assert.equal(l.filter((p) => p.me().own.fulmine).length, 1);
  const s = await Promise.all(l.map((p) => p.ask('restore', { receipts: [text] }))); assert.ok(s.some((x) => x.status === 200)); assert.equal(l.filter((p) => p.me().own.fulmine).length, 1);
});

test('many receipts at once go in by groups, and what there is no time for is said', async () => {
  const w = both({ A }), p = await w.phone(), l = Array.from({ length: 70 }, () => A.sign(A.tx('coins_5', p.ref))), r = await p.ask('restore', { receipts: l }); assert.deepEqual([r.status, r.got.length, r.rest, r.state.bought.coins], [200, 60, 10, 300000]); const s = await p.ask('restore', { receipts: l.slice(60) }); assert.deepEqual([s.got.length, s.rest], [10, undefined]);
  const t = process.cpuUsage(), B = authority(); for (let i = 0; i < 20; i++) await openJws(A.sign(good()), A.root, T0); const u = process.cpuUsage(t); assert.ok(u.user + u.system < 5e6, `${u.user + u.system} µs`); assert.ok(B);
});

// ---- the App Store Server API ------------------------------------------------------------------------------------------------
const ec = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), KEY = { issuer: '57246542-96fe-1a63-e053-0824d011072a', kid: 'PROVA12345', pem: ec.privateKey.export({ type: 'pkcs8', format: 'pem' }) };
test('Apple is asked again about what was signed long ago, with a token of ours, and if it does not answer the signature is enough', async () => {
  const asked = []; let answer = null; const fetch = async (url, how) => { asked.push([how.method, url, how.headers.authorization, how.body]); if (!answer) throw new Error('network'); return new Response(JSON.stringify(answer[1]), { status: answer[0] }); }, w = both({ A, key: KEY, fetch }), p = await w.phone(), t = A.tx('noads', p.ref), text = A.sign(t); await p.bring(text); assert.equal(asked.length, 0, 'signed today'); w.now += 3 * DAY; assert.equal((await p.bring(text)).again, true); assert.equal(asked.length, 1); assert.ok(w.logs.some(([k]) => k === 'apple'));
  assert.equal(asked[0][1], `https://api.storekit.apple.com/inApps/v1/transactions/${t.transactionId}`); const [h, c, s] = asked[0][2].slice(7).split('.'), claims = JSON.parse(Buffer.from(c, 'base64url')); assert.deepEqual(JSON.parse(Buffer.from(h, 'base64url')), { alg: 'ES256', kid: KEY.kid, typ: 'JWT' }); assert.deepEqual(claims, { iss: KEY.issuer, iat: w.now / 1000, exp: w.now / 1000 + 600, aud: 'appstoreconnect-v1', bid: BUNDLE });
  const { verify } = await import('node:crypto'); assert.ok(verify('sha256', Buffer.from(`${h}.${c}`), { key: ec.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'))); answer = [200, { signedTransactionInfo: A.sign({ ...t, signedDate: w.now, revocationDate: w.now - 5 }) }]; assert.equal((await p.bring(text)).state.noads, false, 'it had been given back in the meantime');
  answer = [404, {}]; const q = await w.phone(), u = A.sign(A.tx('noads', q.ref)); assert.equal((await q.bring(u)).status, 200);
});
test('the notices that never arrived are looked for', async () => {
  const pages = [], bodies = []; const w = both({ A, key: KEY, config: { sandbox: true }, fetch: async (url, how) => { bodies.push([url, JSON.parse(how.body)]); const sand = url.includes('sandbox'), l = sand ? [] : pages[+(new URL(url).searchParams.get('paginationToken') || 0)] || []; return new Response(JSON.stringify({ notificationHistory: l.map((n) => ({ signedPayload: JSON.parse(n).signedPayload, sendAttempts: [] })), hasMore: !sand && url.indexOf('?') < 0, ...(url.indexOf('?') < 0 && { paginationToken: '1' }) })); } });
  delete w.api.banks.google; const p = await w.phone(), t = A.tx('gems_starter', p.ref), u = A.tx('gems_pro', p.ref); await p.bring(A.sign(t)); pages.push([A.note('REFUND', { ...t, signedDate: T0 + 5, revocationDate: T0 + 5 }), A.note('TEST', null)], [A.note('ONE_TIME_CHARGE', u)]); w.now += DAY; const out = await w.api.sweep(); assert.deepEqual(out.apple, { again: 0, news: 2, failed: 0 }); assert.equal(p.me().gems, 650); assert.equal(bodies.length, 3); assert.equal(bodies[0][1].onlyFailures, true); assert.ok(bodies[0][1].startDate >= w.now - 180 * DAY);
  bodies.length = 0; w.now += DAY; assert.equal((await w.api.sweep()).apple.news, 0); assert.equal(bodies[0][1].startDate, w.now - 2 * DAY, 'from the last time, and one day before');
});
test('in the app for iPhone nobody speaks of Google, and the other way round; on the page of the web nobody sells', async () => {
  const w = both({ A }); assert.deepEqual((await (await w.phone(DROID)).ask('state')).state.pay, { kind: 'google' }); assert.deepEqual((await (await w.phone(IOS)).ask('state')).state.pay, { kind: 'apple' }); const web = await w.phone('https://luzzo99.github.io'), s = await web.ask('shop'); assert.deepEqual([s.pay, s.gems, s.wares.k_complete.eur], [null, [], undefined]); assert.equal((await web.ask('order', { what: 'gems_starter', key: 'prova-web-1', price: 99, ok: true })).error, 'pay');
});
test('more notices than there is time for: the rest is heard the next times, and only then it is written that all has been heard', async () => {
  const lost = [], page = 20, w = both({ A, key: KEY, fetch: async (url, how) => { const u = new URL(url), { startDate, endDate } = JSON.parse(how.body), at = u.searchParams.get('paginationToken') || ''; if (u.host.includes('sandbox')) return Response.json({ notificationHistory: [], hasMore: false }); if (w.stale) return new Response('{}', { status: 400 }); asked.push([startDate, endDate]); const l = lost.filter((n) => n.at >= startDate && n.at <= endDate), i = +at; return Response.json({ notificationHistory: l.slice(i, i + page).map((n) => ({ signedPayload: n.text })), hasMore: l.length > i + page, ...(l.length > i + page && { paginationToken: String(i + page) }) }); } }), asked = [], p = await w.phone(); await w.api.sweep(); const first = (await w.api.links.todo('apple')).at;
  const buy = async (n) => { for (let i = 0; i < n; i++) { const t = A.tx('gems_starter', p.ref); await p.bring(A.sign(t)); lost.push({ at: w.now + DAY, text: JSON.parse(A.note('REFUND', { ...t, signedDate: w.now + DAY, revocationDate: w.now + DAY })).signedPayload }); } }; await buy(900); assert.equal(p.me().gems, 90000); w.now += 2 * DAY; const from = asked.length; await w.api.sweep(); assert.equal(p.me().gems, 50000); assert.equal((await w.api.links.todo('apple')).at, first, 'it is not over'); w.now += DAY / 4; await w.api.sweep(); assert.equal(p.me().gems, 10000); w.now += DAY / 4; await w.api.sweep(); assert.equal(p.me().gems, 0);
  assert.equal(new Set(asked.slice(from).map(String)).size, 1, 'the same question, or Apple does not know the page'); const T = await w.api.links.todo('apple'); assert.deepEqual([T.at, T.rest, T.begun], [w.now - DAY / 2, undefined, undefined]);
  w.now += 3 * DAY; for (let i = 0; i < 3; i++) await w.api.sweep(); await buy(500); w.now += 2 * DAY; await w.api.sweep(); assert.equal(p.me().gems, 10000); w.stale = true; assert.equal((await w.api.sweep()).apple.failed, 1); w.stale = false; await w.api.sweep(); await w.api.sweep(); assert.equal(p.me().gems, 0, 'the page is not good any more: from the beginning');
});
