// Google: a token is worth what Google answers. Here Google is a stand-in that does what its documents say (shops.mjs). No purchase and no call to a shop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { shops } from '../server/banks.js';
import { both, DAY, droid, DROID, MAIL, oidc, PEM, PKG, play, PUSH, pushed, T0 } from './shops.mjs';

const KEEPS = (P) => P.asked.filter((x) => /:(consume|acknowledge)$/.test(x)).map((x) => x.split(':').at(-1));
test('a purchase in the app for Android: asked of Google, written, and only then confirmed', async () => {
  const w = both(), { P } = w, p = await w.phone(DROID), o = await p.order('gems_starter'); assert.deepEqual(o.go, { store: 'google', product: 'gems_starter', account: p.ref }); const token = P.buy('gems_starter', p.ref, { obfuscatedExternalProfileId: o.order.id }), r = await p.bring(droid(token, 'gems_starter')); assert.deepEqual([r.status, r.order.id, r.got, r.state.gems], [200, o.order.id, { gems: 100 }, 100]);
  assert.deepEqual(KEEPS(P), ['consume'], 'gems are used up: they can be bought again'); assert.deepEqual(P.asked.filter((x) => !x.includes('oauth2')), [`GET androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}/purchases/productsv2/tokens/${token}`, `POST androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}/purchases/products/gems_starter/tokens/${token}:consume`]); const again = await p.bring(droid(token)); assert.deepEqual([again.again, again.state.gems], [true, 100]); assert.equal(KEEPS(P).length, 1, 'confirmed once');
  await p.order('noads'); await p.bring(droid(P.buy('noads', p.ref))); assert.deepEqual(KEEPS(P), ['consume', 'acknowledge'], 'what is for ever is only confirmed'); assert.equal(P.logins, 1, 'one key for an hour'); w.now += 56 * 60000; await p.bring(droid(token)); assert.equal(P.logins, 2);
  assert.deepEqual((await w.api.links.todo('google')).list, {}, 'nothing left to say');
});

test('what the phone says around the token counts for nothing', async () => {
  const w = both(), { P } = w, p = await w.phone(DROID), q = await w.phone(DROID), t = P.buy('gems_starter', p.ref); await p.order('gems_ultimate'); const r = await p.bring(droid(t, 'gems_ultimate')); assert.deepEqual([r.got, r.order.what], [{ gems: 100 }, 'gems_starter']); assert.equal((await q.bring(droid(t))).error, 'other');
  for (const x of ['invented-token-000000', '', '../../oauth', 'a b', 'x'.repeat(2000)]) assert.equal((await p.bring(droid(x))).error, 'receipt', x.slice(0, 20)); for (const x of ['{}', '[]', 'null', '{"google":7}', '{"google":{"token":["x"]}}', 'nonsense', '{"google":{"token":"token-1-xxxxxxxxxxxxxxxxxxxx"']) assert.equal((await p.bring(x)).error, 'receipt', x); assert.equal(p.me().gems, 100);
  const m = P.buy('coins_5', p.ref); P.all.get(m).productLineItem[0].productOfferDetails.quantity = 3; assert.equal((await p.bring(droid(m))).error, 'receipt', 'more than one at once'); const l = P.buy('gems_moon', p.ref); assert.equal((await p.bring(droid(l))).error, 'what'); assert.ok(!P.asked.some((x) => x.includes('gems_moon')), 'what was not delivered is not confirmed: Google gives the money back');
});

test('a payment that takes days: an answer of its own, nothing given, and it arrives by itself', async () => {
  const w = both(), { P } = w, p = await w.phone(DROID), o = await p.order('gems_pro'), t = P.buy('gems_pro', p.ref, { purchaseStateContext: { purchaseState: 'PENDING' } }), r = await p.bring(droid(t)); assert.deepEqual([r.status, r.pending, r.order.id, r.order.state, r.state.gems, r.error], [202, true, o.order.id, 'open', 0, undefined]); assert.deepEqual(KEEPS(P), []);
  assert.deepEqual((await w.api.sweep()).google, { again: 1, news: 0, failed: 0 }); assert.equal(p.me().gems, 0); P.all.get(t).purchaseStateContext.purchaseState = 'PURCHASED'; assert.equal(await w.post('/n/google', pushed({ oneTimeProductNotification: { version: '1.0', notificationType: 1, purchaseToken: t, sku: 'gems_pro' } }), oidc()), 200); assert.deepEqual([p.me().gems, p.me().orders[0].state], [650, 'paid']); assert.deepEqual(KEEPS(P), ['consume']); assert.deepEqual((await w.api.links.todo('google')).list, {});
  const q = await w.phone(DROID), u = P.buy('noads', q.ref, { purchaseStateContext: { purchaseState: 'PENDING' } }); assert.equal((await q.bring(droid(u))).status, 202); P.all.get(u).purchaseStateContext.purchaseState = 'PURCHASED'; await w.api.sweep(); assert.equal((await q.ask('state')).state.noads, true, 'even if the notice is lost'); const no = P.buy('noads', q.ref, { purchaseStateContext: { purchaseState: 'PENDING' } }); await q.bring(droid(no)); P.all.get(no).purchaseStateContext.purchaseState = 'CANCELLED'; await w.api.sweep(); assert.deepEqual((await w.api.links.todo('google')).list, {});
});

test('an order that somebody else has still to pay says so, one that was only begun does not: the page of an app shows the first alone', async () => {
  const w = both(), { P } = w, p = await w.phone(DROID); let s = (await p.order('gems_starter')).state; assert.deepEqual(s.orders.map((o) => [o.state, 'wait' in o]), [['open', false]]); await p.order('gems_pro'); const t = P.buy('gems_pro', p.ref, { purchaseStateContext: { purchaseState: 'PENDING' } }), r = await p.bring(droid(t)); assert.equal(r.order.wait, true); assert.deepEqual(r.state.orders.map((o) => [o.what, o.wait]), [['gems_starter', undefined], ['gems_pro', true]]);
  P.all.get(t).purchaseStateContext.purchaseState = 'PURCHASED'; s = (await p.bring(droid(t))).state; assert.deepEqual(s.orders.map((o) => [o.what, o.state, 'wait' in o]), [['gems_starter', 'open', false], ['gems_pro', 'paid', false]]);
});

test('what could not be confirmed is confirmed later, long before the three days', async () => {
  const w = both(), { P } = w, p = await w.phone(DROID), t = P.buy('gems_starter', p.ref); P.deaf = true; assert.equal((await p.bring(droid(t))).status, 200); assert.equal(p.me().gems, 100); assert.equal(Object.keys((await w.api.links.todo('google')).list).length, 1); w.now += DAY / 4; await w.api.sweep(); assert.equal(Object.keys((await w.api.links.todo('google')).list).length, 1); P.deaf = false; w.now += DAY / 4; await w.api.sweep(); assert.equal(P.all.get(t).acknowledgementState, 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED'); assert.deepEqual((await w.api.links.todo('google')).list, {}); assert.equal(p.me().gems, 100);
});

test('Google does not answer: nothing is lost, and Apple goes on', async () => {
  const w = both(), { P, A } = w, p = await w.phone(DROID), t = P.buy('gems_starter', p.ref); P.down = true; let r = await p.bring(droid(t)); assert.deepEqual([r.status, r.error], [503, 'unreachable']); r = await p.ask('restore', { receipts: [droid(t)] }); assert.deepEqual([r.status, r.error], [503, 'unreachable']); const a = A.sign(A.tx('noads', p.ref)); r = await p.ask('restore', { receipts: [droid(t), a] }); assert.deepEqual([r.status, r.got.length, r.down, r.state.noads], [200, 1, ['google'], true]);
  assert.equal((await w.api.sweep()).google.failed, 1); assert.equal(await w.post('/n/google', pushed({ oneTimeProductNotification: { notificationType: 1, purchaseToken: t } }), oidc()), 503, 'and it will call again'); P.down = false; assert.equal((await p.bring(droid(t))).state.gems, 100); assert.ok(w.logs.length);
});

test('refunds: told by a notice, found by the sweep, and of a payment never seen', async () => {
  const w = both(), { P } = w, p = await w.phone(DROID), t = P.buy('gems_starter', p.ref), u = P.buy('k_complete', p.ref); for (const x of [t, u]) await p.bring(droid(x)); const voided = (purchaseToken, more = {}) => pushed({ voidedPurchaseNotification: { purchaseToken, orderId: 'GPA.1', productType: 2, refundType: 1, ...more } });
  assert.equal(await w.post('/n/google', voided(t), oidc()), 200); assert.deepEqual([p.me().gems, p.me().orders.find((x) => x.what === 'gems_starter').state], [0, 'refunded']); assert.equal(await w.post('/n/google', voided(t), oidc()), 200); assert.equal((await p.bring(droid(t))).got.gems, undefined, 'Google may still say that it was paid: what has gone back has gone back'); assert.equal(p.me().gems, 0);
  assert.equal(await w.post('/n/google', voided(u, { refundType: 2 }), oidc()), 200); assert.ok(p.me().own.k_complete); assert.ok(w.logs.some(([k]) => k === 'partial refund')); assert.equal(await w.post('/n/google', voided(u, { productType: 1 }), oidc()), 200); assert.ok(p.me().own.k_complete, 'a subscription: there are none');
  const n = P.buy('noads', p.ref); P.voided = [u, n, 'token-unknown-0000', 'x'].map((purchaseToken) => ({ purchaseToken, orderId: 'GPA', voidedTimeMillis: String(T0), voidedSource: 0, voidedReason: 0 })); assert.deepEqual((await w.api.sweep()).google, { again: 0, news: 1, failed: 0 }); assert.equal(p.me().own.k_complete, undefined, 'the second page is read too'); assert.equal((await p.bring(droid(n))).error, 'receipt', 'given back before it was brought');
  const c = P.buy('noads', p.ref, { purchaseStateContext: { purchaseState: 'CANCELLED' } }); assert.equal((await p.bring(droid(c))).got.ids, undefined); assert.equal((await p.ask('state')).state.noads, false);
});

test('a notice that Google has not sent', async () => {
  const w = both(), { P } = w, p = await w.phone(DROID), t = P.buy('gems_starter', p.ref), body = pushed({ oneTimeProductNotification: { notificationType: 1, purchaseToken: t } }), other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey, say = (auth, b = body) => w.post('/n/google', b, auth);
  for (const [k, auth] of Object.entries({ 'no token': '', 'another word': 'Basic x', 'not a token': 'Bearer x', 'another key': oidc({}, {}, other), 'a key that is not there': oidc({}, { kid: 'nobody' }), 'another way of signing': oidc({}, { alg: 'HS256' }), 'none': oidc({}, { alg: 'none' }), 'for somebody else': oidc({ aud: 'https://altro.prova' }), 'from somebody else': oidc({ email: 'altro@prova.iam.gserviceaccount.com' }), 'an address not verified': oidc({ email_verified: false }), 'not of Google': oidc({ iss: 'https://prova.example' }), 'over': oidc({ exp: T0 / 1000 - 120 }), 'of tomorrow': oidc({ iat: T0 / 1000 + 86400 }) })) assert.equal(await say(auth), 401, k);
  assert.equal(p.me().gems, 0); assert.equal(await say(oidc(), pushed({ packageName: 'com.altri', oneTimeProductNotification: { purchaseToken: t } })), 200, 'of another app: understood, and nothing to do'); assert.equal(await say(oidc(), pushed({ testNotification: { version: '1.0' } })), 200); assert.equal(await say(oidc(), JSON.stringify({ message: { data: '!!' } })), 200); assert.equal(p.me().gems, 0); assert.equal(await say(oidc({ iss: 'accounts.google.com' })), 200); assert.equal(p.me().gems, 100); assert.equal(await say(oidc(), 'x'), 401); assert.equal(P.asked.filter((x) => x.includes('/certs')).length, 1, 'its keys are asked for once an hour');
});

test('questions to Google are counted, for each account and for each address: a stranger does not use them all up', async () => {
  const w = both({ config: { rate: { account: 90, address: 240, hello: 10, papers: 30, asks: 60 } } }), { P, A } = w, p = await w.phone(DROID), q = await w.phone(DROID), n = () => P.asked.filter((x) => x.includes('/productsv2/')).length, junk = (k) => Array.from({ length: k }, (_, i) => droid(`nonsense-${w.now}-${i}-${'z'.repeat(20)}`)); let r = await p.ask('restore', { receipts: junk(60) }); assert.equal(r.error, 'receipt'); assert.equal(n(), 60); r = await p.ask('restore', { receipts: junk(59) }); assert.deepEqual([r.status, r.error, n()], [429, 'busy', 60]); assert.equal((await p.bring(droid(P.buy('gems_pro', p.ref)))).status, 429);
  const t = P.buy('gems_pro', q.ref), a = A.sign(A.tx('noads', p.ref)); assert.equal((await q.bring(droid(t))).state.gems, 650, 'another account is not stopped'); r = await p.ask('restore', { receipts: [...junk(3), a] }); assert.deepEqual([r.status, r.got.length, r.rest], [200, 1, 3], 'what costs no question goes on, and the rest is said'); w.now += 60000; assert.equal((await p.ask('restore', { receipts: junk(1) })).status, 409);
  for (let i = 0; i < 29; i++) await p.ask('restore', { receipts: [] }); assert.equal((await p.ask('restore', { receipts: [a] })).status, 429, 'and so many requests with receipts from an address');
});

test('testers of Google: only where the configuration says so', async () => {
  const w = both(), p = await w.phone(DROID); assert.equal((await p.bring(droid(w.P.buy('gems_starter', p.ref, { testPurchaseContext: { fopType: 'TEST' } })))).error, 'receipt'); const v = both({ config: { sandbox: true } }), q = await v.phone(DROID), r = await q.bring(droid(v.P.buy('gems_starter', q.ref, { testPurchaseContext: { fopType: 'TEST' } }))); assert.deepEqual([r.status, r.order.test], [200, true]);
});

test('a promotional code: no order and no name', async () => {
  const w = both(), p = await w.phone(DROID), t = w.P.buy('falco', null, { orderId: undefined }), r = await p.bring(droid(t)); assert.deepEqual([r.status, r.got], [200, { ids: ['falco'] }]); const q = await w.phone(DROID); assert.equal((await q.bring(droid(t))).error, 'other'); assert.equal((await q.ask('restore', { receipts: [droid(t)] })).got.length, 1, 'asked back by its customer it follows him'); assert.equal(p.me().own.falco, undefined);
});

test('the shops are there only with everything that they need', async () => {
  const logs = [], log = (...x) => logs.push(x), s = (env) => Object.keys(shops(env, { log }).banks), file = JSON.stringify({ type: 'service_account', private_key_id: 'k', private_key: PEM, client_email: MAIL }); assert.deepEqual(s({}), []); assert.equal(logs.length, 0, 'nothing is missing where nothing is wanted'); assert.deepEqual(s({ APPLE_BUNDLE: 'it.prova', APPLE_APP_ID: '' }), []); assert.ok(logs.some(([, x]) => /^apple: something/.test(x))); assert.deepEqual(s({ APPLE_BUNDLE: 'it.prova', APPLE_APP_ID: '1' }), ['apple']); assert.deepEqual(s({ GOOGLE_PACKAGE: PKG }), []); assert.deepEqual(s({ GOOGLE_PACKAGE: PKG, GOOGLE_KEY: '{broken' }), []);
  assert.deepEqual(s({ GOOGLE_PACKAGE: PKG, GOOGLE_KEY: file, GOOGLE_PUSH_AUDIENCE: PUSH.audience, GOOGLE_PUSH_EMAIL: PUSH.email }), ['google']); assert.deepEqual(s({ GOOGLE_PACKAGE: PKG, GOOGLE_KEY: PEM, GOOGLE_EMAIL: MAIL }), ['google']); assert.equal(shops({}).ssv, null); assert.ok(shops({ ADMOB_UNITS: 'ca-app-pub-1/2' }).ssv); assert.equal(shops({ SANDBOX: 'true' }).sandbox, false); assert.equal(shops({ SANDBOX: '1' }).sandbox, true);
  const P = play(), { banks } = shops({ GOOGLE_PACKAGE: PKG, GOOGLE_KEY: file.replaceAll('\\n', '\\\\n') }, { fetch: P.fetch, now: () => T0 }), t = P.buy('noads', 'x'); assert.equal((await banks.google.verify(droid(t)))[0].kind, 'paid', 'the key with its \\n written out');
});
