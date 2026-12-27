// What the tests of the shops need: an Apple of our own, with its chain of certificates and its signature, a Google that answers what it is told to, and a server with both of them in the place of the true ones. Nothing here speaks to anybody.
import { createPrivateKey, createSign, generateKeyPairSync, randomUUID, sign as signs } from 'node:crypto';
import { apple } from '../server/apple.js';
import { Api, CHANCE } from '../server/api.js';
import { CONFIG } from '../server/config.js';
import { google } from '../server/google.js';
import { Memory } from '../server/store.js';
import { quoteWare } from '../server/shop.js';
import { ssv } from '../server/ssv.js';

export const DAY = 86400000, T0 = Date.UTC(2027, 0, 11, 10), IOS = 'gong://localhost', DROID = 'https://appassets.androidplatform.net', BUNDLE = 'it.prova.oath', APP = '1234567890', PKG = 'it.prova.oath';
export const b64u = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');

// ---- certificates, written by hand --------------------------------------------------------------------------
const tlv = (tag, ...parts) => { const b = Buffer.concat(parts.map((p) => Buffer.from(p))), n = b.length; return Buffer.concat([Buffer.from(n < 128 ? [tag, n] : n < 256 ? [tag, 0x81, n] : [tag, 0x82, n >> 8, n & 255]), b]); }, seq = (...p) => tlv(0x30, ...p);
const oid = (s) => { const [a, b, ...r] = s.split('.').map(Number), o = [a * 40 + b]; for (let n of r) { const p = [n & 127]; while ((n = Math.floor(n / 128))) p.unshift((n & 127) | 128); o.push(...p); } return tlv(6, o); };
const name = (cn) => seq(tlv(0x31, seq(oid('2.5.4.3'), tlv(0x0c, Buffer.from(cn))))), time = (ms) => { const s = new Date(ms).toISOString().replace(/[-:T]/g, '').slice(0, 14); return +s.slice(0, 4) < 2050 ? tlv(0x17, Buffer.from(`${s.slice(2)}Z`)) : tlv(0x18, Buffer.from(`${s}Z`)); };
const ALG = { sha256: '1.2.840.10045.4.3.2', sha384: '1.2.840.10045.4.3.3' }, pair = (c) => generateKeyPairSync('ec', { namedCurve: c });
export const LEAF = '1.2.840.113635.100.6.11.1', INTER = '1.2.840.113635.100.6.2.1';
let serial = 1;
/** A certificate: of whom, signed by whom ({ cn, key }), with which marks. */
function made({ cn, keys, by, from, to, marks = [], ca = null, hash = 'sha384' }) {
  const ext = [...marks.map((m) => seq(oid(m), tlv(4, tlv(5)))), ...(ca === null ? [] : [seq(oid('2.5.29.19'), tlv(1, [255]), tlv(4, seq(...(ca ? [tlv(1, [255])] : []))))])], alg = seq(oid(ALG[hash]));
  const tbs = seq(tlv(0xa0, tlv(2, [2])), tlv(2, [++serial]), alg, name(by.cn), seq(time(from), time(to)), name(cn), keys.publicKey.export({ type: 'spki', format: 'der' }), ...(ext.length ? [tlv(0xa3, seq(...ext))] : [])); return seq(tbs, alg, tlv(3, [0], signs(hash, tbs, by.keys.privateKey)));
}
/** An Apple of our own. leaf, mid: what is different in them, for what has to be refused. */
export function authority({ leaf = {}, mid = {}, at = T0 } = {}) {
  const from = at - 900 * DAY, to = at + 900 * DAY, R = { cn: 'Prova Root', keys: pair('secp384r1') }, I = { cn: 'Prova Intermedia', keys: pair('secp384r1') }, L = { cn: 'Prova Firma', keys: pair('prime256v1') };
  const root = made({ ...R, by: R, from, to, ca: true }), inter = made({ ...I, by: R, from, to, marks: [INTER], ca: true, ...mid }), end = made({ ...L, by: I, from, to, marks: [LEAF], ca: false, ...leaf }), x5c = [end, inter, root].map((c) => c.toString('base64'));
  const sign = (payload, { alg = 'ES256', chain = x5c, key = L.keys.privateKey, head = {} } = {}) => { const s = `${b64u({ alg, x5c: chain, ...head })}.${b64u(payload)}`; return `${s}.${signs('sha256', Buffer.from(s), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`; };
  let n = 0; return { root: new Uint8Array(root), x5c, sign, keys: { R, I, L },
    /** A transaction, as Apple writes it. */
    tx: (sku, ref, more = {}) => ({ transactionId: `20000000${++n}`, originalTransactionId: `20000000${n}`, bundleId: BUNDLE, productId: `${BUNDLE}.${sku}`, purchaseDate: T0, originalPurchaseDate: T0, quantity: 1, type: /^(gems|coins)_/.test(sku) ? 'Consumable' : 'Non-Consumable', inAppOwnershipType: 'PURCHASED', signedDate: T0, environment: 'Production', transactionReason: 'PURCHASE', storefront: 'ITA', storefrontId: '143450', price: 990, currency: 'EUR', ...(ref && { appAccountToken: ref }), ...more }),
    /** A notice about a transaction. */
    note(type, tx, { env = tx?.environment || 'Production', data = {}, ...more } = {}) { return JSON.stringify({ signedPayload: sign({ notificationType: type, notificationUUID: randomUUID(), version: '2.0', signedDate: tx?.signedDate || T0, data: { ...(env === 'Production' && { appAppleId: +APP }), bundleId: BUNDLE, bundleVersion: '1', environment: env, ...(tx && { signedTransactionInfo: sign(tx) }), ...data }, ...more }) }); } };
}

// ---- Google ----------------------------------------------------------------------------------------------------
const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 }), jwk = { ...rsa.publicKey.export({ format: 'jwk' }), kid: 'prova-1', alg: 'RS256', use: 'sig' };
export const PUSH = { audience: 'https://server.prova/n/google', email: 'avvisi@prova.iam.gserviceaccount.com' }, MAIL = 'negozio@prova.iam.gserviceaccount.com', PEM = rsa.privateKey.export({ type: 'pkcs8', format: 'pem' });
export const oidc = (more = {}, head = {}, key = rsa.privateKey) => { const s = `${b64u({ alg: 'RS256', kid: 'prova-1', typ: 'JWT', ...head })}.${b64u({ iss: 'https://accounts.google.com', aud: PUSH.audience, email: PUSH.email, email_verified: true, iat: T0 / 1000, exp: T0 / 1000 + 3600, ...more })}`; return `Bearer ${s}.${createSign('RSA-SHA256').update(s).sign(key).toString('base64url')}`; };
export const pushed = (what) => JSON.stringify({ message: { data: Buffer.from(JSON.stringify({ version: '1.0', packageName: PKG, eventTimeMillis: String(T0), ...what })).toString('base64'), messageId: '1' }, subscription: 'projects/prova/subscriptions/prova' });
/** What Google would answer. all: the purchases, by token; asked: every question, in order; down: it does not answer any more. */
export function play() {
  const P = { all: new Map(), asked: [], voided: [], down: false, deaf: false, logins: 0 }, answer = (status, body = {}) => new Response(JSON.stringify(body), { status });
  P.buy = (sku, ref, more = {}) => { const token = `token-${P.all.size + 1}-${'x'.repeat(20)}`, eats = /^(gems|coins)_/.test(sku); P.all.set(token, { kind: 'androidpublisher#productPurchaseV2', orderId: `GPA.${P.all.size}`, purchaseStateContext: { purchaseState: 'PURCHASED' }, acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING', productLineItem: [{ productId: sku, productOfferDetails: { quantity: 1, ...(eats && { consumptionState: 'CONSUMPTION_STATE_YET_TO_BE_CONSUMED' }) } }], ...(ref && { obfuscatedExternalAccountId: ref }), ...more }); return token; };
  P.fetch = async (url, how = {}) => {
    const u = new URL(url), at = decodeURIComponent(u.pathname); P.asked.push(`${how.method || 'GET'} ${u.host}${at}`); if (P.down) throw new Error('network'); if (u.host === 'www.googleapis.com') return answer(200, { keys: [jwk] });
    if (u.host === 'oauth2.googleapis.com') { P.logins++; const q = new URLSearchParams(how.body), c = JSON.parse(Buffer.from(q.get('assertion').split('.')[1], 'base64url')); return q.get('grant_type') === 'urn:ietf:params:oauth:grant-type:jwt-bearer' && c.iss === MAIL && c.aud === 'https://oauth2.googleapis.com/token' && c.scope.endsWith('/androidpublisher') ? answer(200, { access_token: `pass-${P.logins}`, expires_in: 3599 }) : answer(400); }
    if (how.headers?.authorization !== `Bearer pass-${P.logins}`) return answer(401); const base = `/androidpublisher/v3/applications/${PKG}/purchases/`; if (!at.startsWith(base)) return answer(404); const rest = at.slice(base.length);
    if (rest === 'voidedpurchases') { const page = +(u.searchParams.get('token') || 0), l = P.voided.slice(page * 2, page * 2 + 2); return answer(200, { voidedPurchases: l, ...(P.voided.length > page * 2 + 2 && { tokenPagination: { nextPageToken: String(page + 1) } }) }); }
    let m = /^productsv2\/tokens\/(.+)$/.exec(rest); if (m) return P.all.has(m[1]) ? answer(200, P.all.get(m[1])) : answer(404);
    m = /^products\/([^/]+)\/tokens\/(.+):(consume|acknowledge)$/.exec(rest); const x = m && P.all.get(m[2]); if (!x || how.method !== 'POST' || x.productLineItem[0].productId !== m[1]) return answer(404); if (P.deaf) return answer(500);
    if (m[3] === 'consume') x.productLineItem[0].productOfferDetails.consumptionState = 'CONSUMPTION_STATE_CONSUMED'; x.acknowledgementState = 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED'; return answer(200);
  }; return P;
}

// ---- the videos of AdMob ----------------------------------------------------------------------------------------
// The key is the one that Google publishes for the tests of its own library (github.com/tink-crypto/tink-java-apps, RewardedAdsVerifierTest.java): it opens nothing.
export const PUBLIC = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEPYnHwS8uegWAewQtlxizmLFynwHcxRT1PK07cDA6/C4sXrVI1SzZCUx8U8S0LjMrT6ird/VW7be3Mz6t/srtRQ==', PRIVATE = createPrivateKey({ format: 'der', type: 'pkcs8', key: Buffer.from('MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgZj/Dldxz8fvKVF5OTeAtK6tY3G1McmvhMppe6ayW6GahRANCAAQ9icfBLy56BYB7BC2XGLOYsXKfAdzFFPU8rTtwMDr8LixetUjVLNkJTHxTxLQuMytPqKt39Vbtt7czPq3+yu1F', 'base64') });
export const OTHER = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEU8E6JppGKFG40r5dDU1idHRN52NuwsemFzXZh1oUqh3bGUPgPioH+RoWnmVSUQz1WfM2426w9f0GADuXzpUkcw=='; export const KOBLITZ = 'MFYwEAYHKoZIzj0CAQYFK4EEAAoDQgAEtxg2BsK/fllIeADtLspezS6YfHFWXZ8tiJncm8LDBa/NxEC84akdWbWDCUrMMGIV27/3/e7UuKSEonjGvaDUsw=='; // the two others of the same page: a second key, and one of a curve that is not of here
export const UNIT = '2747237135', KEYS = [{ keyId: 3901585526, base64: KOBLITZ }, { keyId: 1234, base64: PUBLIC }, { keyId: 5678, base64: OTHER }];
/** As Google writes it: what is signed is the text before the signature, decoded. */
export const signed = (q, { id = 1234, pad = false } = {}) => { const s = signs('sha256', Buffer.from(decodeURIComponent(q)), PRIVATE), t = s.toString('base64url'); return `${q}&signature=${t}${pad ? '='.repeat((4 - (t.length % 4)) % 4) : ''}&key_id=${id}`; };
export const call = (acc, clip, more = {}) => { const q = { ad_network: '5450213213286189855', ad_unit: UNIT, custom_data: `${acc}.${clip}`, reward_amount: '1', reward_item: 'Reward', timestamp: String(T0), transaction_id: '18fa792de1bca816048293fc71035638', user_id: acc, ...more }; return Object.entries(q).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'); };
export const reader = (more = {}) => { const s = { asked: 0, keys: KEYS, now: T0, logs: [], down: false }; s.v = ssv({ units: [`ca-app-pub-3940256099942544/${UNIT}`], now: () => s.now, log: (...x) => s.logs.push(x), fetch: async (url) => { if (url !== 'https://www.gstatic.com/admob/reward/verifier-keys.json') throw new Error(url); s.asked++; if (s.down) throw new Error('network'); return new Response(JSON.stringify({ keys: s.keys })); }, ...more }); return s; };
// ---- a server that sells in both --------------------------------------------------------------------------------------
/** Both shops, on one clock. A phone is phone(origin): it has an account of its own, and asks as an app does. */
export function both({ config = {}, A = authority(), P = play(), key = null, fetch = P.fetch, store = new Memory() } = {}) {
  const w = { now: T0, A, P, store, logs: [] }, now = () => w.now, log = (...e) => { w.logs.push(e); }; w.C = { ...CONFIG, rate: { account: 1e9, address: 1e9, hello: 1e9, room: 1e9 }, ...config };
  w.banks = { apple: apple({ bundle: BUNDLE, appId: APP, key, sandbox: true, root: A.root, fetch, now, log }), google: google({ pkg: PKG, key: { email: MAIL, pem: PEM }, push: PUSH, fetch, now, log }) }; w.api = new Api({ store, config: w.C, now, banks: w.banks, log, chance: CHANCE, ssv: w.ssv || null }); let n = 0;
  w.phone = async (origin = IOS, token = null) => {
    const p = { origin, token }; p.ask = async (op, body = {}) => { const r = await w.api.answer({ method: 'POST', path: `/t/${op}`, origin, auth: p.token ? `Bearer ${p.token}` : '', ip: '1' }, async () => JSON.stringify(body)); return { status: r.status, ...JSON.parse(r.text) }; };
    if (!token) { const h = await p.ask('hello'); p.token = h.token; } p.id = p.token.split('.')[0]; p.me = () => store.get(p.id); p.ref = (await p.ask('state')).state.ref; const M = w.C.market, eur = (what) => [...M.gems, ...M.coins].find((x) => x.id === what)?.eur ?? (what === 'noads' ? M.noads.eur : undefined);
    p.order = async (what, more = {}) => { let price = eur(what); if (price === undefined) price = (await p.ask('shop')).wares[what]?.eur; return p.ask('order', { what, key: `prova-key-${String(++n).padStart(4, '0')}`, price, ok: true, ...more }); };
    p.bring = (receipt) => p.ask('receipt', { receipt }); p.spend = async (what, by = 'gems') => p.ask('buy', { what, with: by, key: `prova-key-${String(++n).padStart(4, '0')}`, price: quoteWare(p.me(), w.now, { what, with: by }, w.C).price }); return p;
  };
  /** Somebody who has no account: a shop, or a stranger. */
  w.post = async (path, body, auth = '') => (await w.api.other({ method: 'POST', path, headers: { authorization: auth } }, async (most) => (Buffer.byteLength(body) > most ? null : body))).status; return w;
}
export const droid = (token, sku = 'x') => JSON.stringify({ google: { token, sku } });
/** AdMob for this server: google(id, acc, extra) says that a video has been watched to its end, as Google does, and returns how it was answered. s: what it is asked. */
export function admob(w) {
  const s = reader(), read = s.v.read; let n = 0; s.v.read = (q) => { s.now = w.now; return read(q); }; w.api.ssv = s.v;
  return { s, google: async (id, acc, extra = {}) => (await w.api.other({ method: 'GET', path: '/ads/ssv', query: signed(call(acc, id, { transaction_id: (++n).toString(16).padStart(32, '0'), ...extra })) }, async () => '')).status };
}

// ---- the two shops, asked the same way ------------------------------------------------------------------------------
const paper = (r) => JSON.parse(Buffer.from(r.split('.')[1], 'base64url')), slip = (r) => JSON.parse(r).google.token, push = (w, what) => w.post('/n/google', pushed(what), oidc({ iat: Math.floor(w.now / 1000), exp: Math.floor(w.now / 1000) + 3600 }));
/** What each shop does with money, against the server w. pay: the receipt that the phone has in its hands (order: of our order; more: written in another way); wait: somebody else has to pay it first, '' if the phone has nothing to show meanwhile; good: he has paid,
 *  → the receipt, and the shop says so to the server; back: the money is given back, and the shop says so; done: what the shop knows of the delivery; down: the shop does not answer the server. */
export const SHOP = {
  ios: {
    origin: IOS, bank: 'apple', pay: (w, id, ref, order, more = {}) => w.A.sign(w.A.tx(id, ref, { purchaseDate: w.now, originalPurchaseDate: w.now, signedDate: w.now, ...more })), wait: () => '', good: async (w, r, { id, ref, tell = true }) => { const t = SHOP.ios.pay(w, id, ref); if (tell) await w.post('/n/apple', w.A.note('ONE_TIME_CHARGE', paper(t))); return t; },
    back: (w, r) => w.post('/n/apple', w.A.note('REFUND', { ...paper(r), signedDate: w.now, revocationDate: w.now, revocationReason: 0 })), done: () => null, down: () => {},
  },
  android: {
    origin: DROID, bank: 'google', pay: (w, id, ref, order, more = {}) => droid(w.P.buy(id, ref, { ...(order && { obfuscatedExternalProfileId: order }), ...more }), id), wait: (w, id, ref, order) => SHOP.android.pay(w, id, ref, order, { purchaseStateContext: { purchaseState: 'PENDING' } }),
    good: async (w, r, { id, tell = true }) => { w.P.all.get(slip(r)).purchaseStateContext.purchaseState = 'PURCHASED'; if (tell) await push(w, { oneTimeProductNotification: { version: '1.0', notificationType: 1, purchaseToken: slip(r), sku: id } }); return r; },
    back: (w, r) => { const x = w.P.all.get(slip(r)); x.purchaseStateContext.purchaseState = 'CANCELLED'; return push(w, { voidedPurchaseNotification: { purchaseToken: slip(r), orderId: x.orderId, productType: 2, refundType: 1 } }); },
    done: (w, r) => { const x = w.P.all.get(slip(r)); return x.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' && (x.productLineItem[0].productOfferDetails.consumptionState ?? 'CONSUMPTION_STATE_CONSUMED') === 'CONSUMPTION_STATE_CONSUMED'; }, down: (w, on) => { w.P.down = on; },
  },
};
