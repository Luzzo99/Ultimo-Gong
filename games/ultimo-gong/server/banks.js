// What the environment of the server says (wrangler.toml for what everybody may read, `wrangler secret put` for the keys), made into who takes the money and who reads the videos. A shop is there only when everything that it needs is there:
// half a configuration sells nothing, and the log says what is missing.
import { apple } from './apple.js';
import { google } from './google.js';
import { ssv } from './ssv.js';

/** Only the tests put something here: another root for Apple, and somebody who answers in the place of the shops. In what is published it stays empty. */
export const LENT = {};
const full = (l) => l.every((x) => typeof x === 'string' && x.trim());
/** The key of Google as it is downloaded: the whole file of the service account, or its PEM with the address in GOOGLE_EMAIL. */
function service(env) { const t = (env.GOOGLE_KEY || '').trim(); if (!t.startsWith('{')) return { email: env.GOOGLE_EMAIL, pem: t }; try { const x = JSON.parse(t); return { email: x.client_email, pem: x.private_key, kid: x.private_key_id }; } catch { return {}; } }

/** env: the bindings of the Worker. Returns { banks: { apple?, google? }, ssv: or null, sandbox }. */
export function shops(env, { fetch = LENT.fetch || ((...a) => globalThis.fetch(...a)), now = Date.now, log = () => {}, root = LENT.root || null } = {}) {
  const banks = {}, sandbox = env.SANDBOX === '1', part = (what, l) => { if (l.some((x) => typeof x === 'string' && x.trim())) log('config', `${what}: something is missing, and it does not sell`); };
  const A = [env.APPLE_BUNDLE, env.APPLE_APP_ID]; if (full(A)) { const K = [env.APPLE_ISSUER, env.APPLE_KEY_ID, env.APPLE_KEY]; if (!full(K)) log('config', 'apple: without APPLE_ISSUER, APPLE_KEY_ID and APPLE_KEY it sells, but the notices that get lost are not looked for'); banks.apple = apple({ bundle: env.APPLE_BUNDLE, appId: env.APPLE_APP_ID, key: full(K) ? { issuer: env.APPLE_ISSUER, kid: env.APPLE_KEY_ID, pem: env.APPLE_KEY } : null, sandbox, root, fetch, now, log }); } else part('apple', [...A, env.APPLE_KEY]);
  const key = service(env); if (full([env.GOOGLE_PACKAGE, key.email, key.pem])) { const P = [env.GOOGLE_PUSH_AUDIENCE, env.GOOGLE_PUSH_EMAIL]; if (!full(P)) log('config', 'google: without GOOGLE_PUSH_AUDIENCE and GOOGLE_PUSH_EMAIL its notices are refused'); banks.google = google({ pkg: env.GOOGLE_PACKAGE, key, push: full(P) ? { audience: env.GOOGLE_PUSH_AUDIENCE, email: env.GOOGLE_PUSH_EMAIL } : null, fetch, now, log }); } else part('google', [env.GOOGLE_PACKAGE, env.GOOGLE_KEY]);
  const units = (env.ADMOB_UNITS || '').split(',').map((u) => u.trim()).filter(Boolean); return { banks, ssv: units.length ? ssv({ units, fetch, now, log }) : null, sandbox };
}
