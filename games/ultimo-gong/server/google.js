// Google, as one of those who take the money (pay.js). A payment is a token: it is worth what Google answers when it is asked about it, and nothing of what the phone says around it. After the account has written it, it is this server that
// tells Google (done): what is used up is consumed, so that it can be bought again, and the rest is acknowledged. Within three days: after those Google gives the money back.
import { openJwt, privateKey, signJwt } from './jws.js';

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications', LOGIN = 'https://oauth2.googleapis.com/token', CERTS = 'https://www.googleapis.com/oauth2/v3/certs', SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const ISS = ['accounts.google.com', 'https://accounts.google.com'], HOUR = 3600000, DAY = 24 * HOUR, PAGES = 20, SKEW = 60; // SKEW: seconds
const TOKEN = /^[A-Za-z0-9._-]{8,1500}$/, SKU = /^[a-z0-9][a-z0-9_.]{0,146}$/;

/**
 * pkg: of the app; key: { email, pem, kid? } of the service account; push: { audience, email } of whoever brings its notices, or null: then none is accepted. eats(sku): whether it is used up, and can be bought again. log(what, more).
 */
export function google({ pkg, key, push = null, eats = (sku) => /^(gems|coins)_/.test(sku), fetch, now = Date.now, log = () => {} }) {
  let sign = null, pass = null, certs = null; const at = `${API}/${encodeURIComponent(pkg)}`;
  /** The token that opens the doors of Google, asked for again five minutes before it is over. */
  async function login() {
    if (pass && now() < pass.until) return pass.token; sign ||= await privateKey('RS256', key.pem); const t = Math.floor(now() / 1000), assertion = await signJwt({ alg: 'RS256', kid: key.kid, key: sign, claims: { iss: key.email, scope: SCOPE, aud: LOGIN, iat: t, exp: t + 3600 } });
    const r = await fetch(LOGIN, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${assertion}` }); if (!r.ok) throw new Error(`google login ${r.status}`);
    const x = await r.json(); pass = { token: x.access_token, until: now() + ((x.expires_in || 3600) - 300) * 1000 }; return pass.token;
  }
  /** One question to Google. null: it does not know, or it is over. It throws when it cannot be reached. */
  async function ask(path, post = false) { const r = await fetch(`${at}${path}`, { method: post ? 'POST' : 'GET', headers: { authorization: `Bearer ${await login()}`, ...(post && { 'content-type': 'application/json' }) }, ...(post && { body: '{}' }) }); if (r.status === 401) pass = null; if ([400, 404, 410].includes(r.status) && !post) return null; if (!r.ok) throw new Error(`google ${r.status}`); return post ? true : r.json(); }
  /** What a token is worth now. */
  async function look(token) {
    const x = TOKEN.test(token || '') ? await ask(`/purchases/productsv2/tokens/${encodeURIComponent(token)}`) : null; if (!x) return []; const l = x.productLineItem || [], state = x.purchaseStateContext?.purchaseState, kind = { PURCHASED: 'paid', CANCELLED: 'refund', PENDING: 'pending' }[state], [i] = l, sku = i?.productId, o = i?.productOfferDetails;
    if (!kind || !sku) return []; if (l.length > 1 || (o?.quantity ?? 1) !== 1) { log('quantity', { order: x.orderId, sku }); return []; } // the app never asks for more than one
    const due = eats(sku) ? o?.consumptionState !== 'CONSUMPTION_STATE_CONSUMED' : x.acknowledgementState !== 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED';
    return [{ live: !x.testPurchaseContext, tx: token, kind, sku, order: x.obfuscatedExternalProfileId || null, ref: x.obfuscatedExternalAccountId?.toLowerCase() || null, seq: null, due: kind === 'paid' && due }]; // it says how things are now: there is no older and no newer
  }
  const gone = (token, more) => ({ live: true, tx: token, kind: 'refund', sku: null, order: null, ref: null, seq: null, ...more });
  /** The keys that Google signs its notices with: once an hour, and at most once a minute for one that is not there. */
  async function cert(kid) {
    const find = () => certs?.keys.find((k) => k.kid === kid), old = !certs || now() - certs.at > HOUR || (!find() && now() - certs.at > 60000); if (old) { const r = await fetch(CERTS); if (!r.ok) throw new Error(`google certs ${r.status}`); certs = { keys: (await r.json()).keys || [], at: now() }; } return find();
  }
  /** A notice of Pub/Sub. null: Google has not sent it, or not for us. */
  async function notice(b, auth) {
    const c = push && (await openJwt(/^Bearer (.+)$/.exec(auth || '')?.[1], cert)), t = now() / 1000; if (!c || !ISS.includes(c.iss) || c.aud !== push.audience || c.email !== push.email || c.email_verified !== true || !(c.exp > t - SKEW) || c.iat > t + SKEW) return null;
    let d; try { d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b.message.data), (x) => x.charCodeAt(0)))); } catch { return []; } if (d?.packageName !== pkg) return [];
    const one = d.oneTimeProductNotification, v = d.voidedPurchaseNotification; if (one) return look(one.purchaseToken); if (!v || v.productType !== 2 || !TOKEN.test(v.purchaseToken || '')) return []; if (v.refundType !== 1) { log('partial refund', { order: v.orderId }); return []; } return [gone(v.purchaseToken)];
  }
  return {
    id: 'google', live: true, priced: false,
    open: ({ what, ref }) => ({ store: 'google', product: what, account: ref }),
    /** text: { google: { token, sku } } from the phone, or the body of a notice. null: it is neither. */
    async verify(text, headers = {}) { let b; try { b = JSON.parse(text); } catch { return null; } if (b?.message) return notice(b, headers.authorization); return typeof b?.google?.token === 'string' ? look(b.google.token) : null; },
    list: () => [],
    asks: (text) => /^\s*\{\s*"google"/.test(text), // it costs a question to Google, and those are counted
    again: (p) => JSON.stringify({ google: { token: p.tx, sku: p.sku } }),
    async done(p) { if (p.kind !== 'paid' || !p.due) return; if (!SKU.test(p.sku)) throw new Error('google sku'); await ask(`/purchases/products/${encodeURIComponent(p.sku)}/tokens/${encodeURIComponent(p.tx)}:${eats(p.sku) ? 'consume' : 'acknowledge'}`, true); },
    /** Everything whose money has gone back since then, whoever has asked for it: a notice may get lost, this does not. Google remembers thirty days. rest: as in apple.js. */
    async *sweep(since, rest = {}) {
      let { from, page } = rest.voided || { from: Math.floor(Math.max(since, now() - 29 * DAY)), page: '' }; for (let i = 0; i < PAGES; i++) { const r = await ask(`/purchases/voidedpurchases?type=0&startTime=${from}${page && `&token=${encodeURIComponent(page)}`}`), l = (r?.voidedPurchases || []).filter((v) => TOKEN.test(v.purchaseToken || '')); if (l.length) yield l.map((v) => gone(v.purchaseToken)); page = r?.tokenPagination?.nextPageToken || ''; if (!page) { delete rest.voided; break; } rest.voided = { from, page }; }
    },
  };
}
