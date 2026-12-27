// Apple, as one of those who take the money (pay.js). A payment is a transaction that Apple has signed: the phone brings it, or Apple itself does with a notice, and nothing else is believed. The addresses of Apple are needed only to ask
// again about what was signed long ago, and to look for notices that never arrived: without a key for them (APPLE_KEY) the rest works all the same.
import { bytes, hex, openJws, privateKey, signJwt } from './jws.js';

/** Apple Root CA - G3, the certificate that everything has to come from, until April 2039. Its bytes are in what Apple publishes to test its own library (github.com/apple/app-store-server-library-python, tests/test_x509_verification.py); SEAL is
 *  the fingerprint that Apple gives at https://www.apple.com/certificateauthority/: rooted() compares the two before the first signature is looked at, and if they are not the same nothing is accepted. */
export const ROOT = 'MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA==';
export const SEAL = '63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179';
export async function rooted(text = ROOT, seal = SEAL) { const b = bytes(text), is = hex(await crypto.subtle.digest('SHA-256', b)); if (is !== seal) throw new Error(`apple: the root certificate is not the one of Apple (${is})`); return b; }

const HOST = { Production: 'https://api.storekit.apple.com', Sandbox: 'https://api.storekit-sandbox.apple.com' }, DAY = 86400000, PAGES = 20;
const SAYS = { ONE_TIME_CHARGE: 'paid', REFUND: 'refund', REVOKE: 'refund', REFUND_REVERSED: 'unrefund' }; // of all that Apple can tell, what changes something here

/**
 * bundle: of the app; appId: its number in the App Store, that the real notices carry; key: { issuer, kid, pem }, or null; sandbox: also the payments of whoever is only trying, never to be mixed up with the true ones: they come out with
 * live false, and it is the account that takes them or not. root: another one, only for the tests. log(what, more).
 */
export function apple({ bundle, appId, key = null, sandbox = false, root = null, fetch, now = Date.now, log = () => {} }) {
  let base = null, sign = null; const top = async () => { base ||= root || (await rooted()); return base; }, open = async (text) => openJws(text, await top(), now()), front = `${bundle}.`;
  /** One question to Apple. null: it does not know. It throws when it cannot be reached. */
  async function ask(env, path, body = null) {
    sign ||= await privateKey('ES256', key.pem); const t = Math.floor(now() / 1000), token = await signJwt({ alg: 'ES256', kid: key.kid, key: sign, claims: { iss: key.issuer, iat: t, exp: t + 600, aud: 'appstoreconnect-v1', bid: bundle } });
    const r = await fetch(`${HOST[env]}${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}`, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) }); if (r.status === 404) return null; if (!r.ok) throw new Error(`apple ${r.status}`); return r.json();
  }
  /** What a transaction says, in the words of pay.js, or null if it is none of ours. say: what the notice that brought it says of it, if there is one. A purchase that is restored has a new number, and keeps the one that it was paid with in
   *  originalTransactionId: that is the payment, or the same money would be good every time that somebody asks for his purchases back. */
  function proof(x, say = '') {
    if (!x || x.bundleId !== bundle || !HOST[x.environment] || typeof x.transactionId !== 'string' || !['Consumable', 'Non-Consumable'].includes(x.type) || typeof x.productId !== 'string') return null; if ((x.inAppOwnershipType || 'PURCHASED') !== 'PURCHASED') return null; // shared by somebody of the family: it is of who has paid
    const what = { tx: x.transactionId, sku: x.productId }; if ((x.quantity ?? 1) !== 1) { log('quantity', what); return null; } // the app never asks for more than one
    let kind = say || (x.revocationDate ? 'refund' : 'paid'); if (kind === 'paid' && x.revocationDate) kind = 'refund'; if (kind === 'refund' && (x.revocationPercentage > 0 ? x.revocationPercentage < 100000 : x.revocationType === 'REFUND_PRORATED')) { log('partial refund', { ...what, percent: x.revocationPercentage / 1000 }); return null; } // a part of the money: somebody has to look at it
    return { live: x.environment === 'Production', tx: typeof x.originalTransactionId === 'string' && x.originalTransactionId ? x.originalTransactionId : x.transactionId, kind, sku: x.productId.startsWith(front) ? x.productId.slice(front.length) : x.productId, order: null, ref: typeof x.appAccountToken === 'string' ? x.appAccountToken.toLowerCase() : null, seq: x.signedDate };
  }
  /** A notice, once it is open. */
  async function told(n) {
    const d = n.data, kind = SAYS[n.notificationType]; if (!d || d.bundleId !== bundle || !HOST[d.environment] || (d.environment === 'Production' && String(d.appAppleId) !== String(appId))) return n.notificationType === 'TEST' && d?.bundleId === bundle ? [] : null; if (!kind) return []; const x = await open(d.signedTransactionInfo); if (!x) return null; const p = proof(x, kind); return p ? [p] : [];
  }
  return {
    id: 'apple', live: true, priced: false,
    open: ({ what, ref }) => ({ store: 'apple', product: what, account: ref }),
    /** text: a transaction, or the body of a notice. null: Apple has not signed it. */
    async verify(text) {
      if (text.trimStart().startsWith('{')) { let b; try { b = JSON.parse(text); } catch { return null; } const n = await open(b?.signedPayload); return n ? told(n) : null; }
      let x = await open(text); if (!x) return null; if (key && x.bundleId === bundle && HOST[x.environment] && /^\d{1,30}$/.test(x.transactionId) && now() - x.signedDate > DAY) try { const r = await ask(x.environment, `/inApps/v1/transactions/${x.transactionId}`), y = r && (await open(r.signedTransactionInfo)); if (y) x = y; } catch (e) { log('apple', String(e)); } // what the phone has kept may be old: how it is today, if Apple answers
      const p = proof(x); return p ? [p] : [];
    },
    list: () => [], // Apple gives nobody the payments of a customer by his name: the phone brings them
    /** The notices that could not be delivered since then: so a night without the server loses nothing. rest: where it had got to, when there are too many for one time: the next page, and the question that Apple wants the same. */
    async *sweep(since, rest = {}) {
      if (!key) return; for (const env of ['Production', ...(sandbox ? ['Sandbox'] : [])]) { const { body, page: from = '' } = rest[env] || { body: { startDate: Math.max(since, now() - (env === 'Sandbox' ? 29 : 179) * DAY), endDate: now(), onlyFailures: true } }; let page = from;
        for (let i = 0; i < PAGES; i++) { const r = await ask(env, `/inApps/v1/notifications/history${page && `?paginationToken=${encodeURIComponent(page)}`}`, body).catch((e) => { if (page && e.message === 'apple 400') delete rest[env]; throw e; }); // a page that is not good any more: from the beginning, the next time
          for (const h of r?.notificationHistory || []) { const n = await open(h.signedPayload), l = n && (await told(n)); if (l?.length) yield l; } page = r?.hasMore ? r.paginationToken : ''; if (!page) { delete rest[env]; break; } rest[env] = { body, page }; } }
    },
  };
}
