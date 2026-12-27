// A video that somebody has watched in one of the apps: Google (AdMob) says so to the server by itself, at GET /ads/ssv, with a signature. What is signed is everything that comes before &signature=, but DECODED: and so a query can be cut again
// in another way, with a %26 where there was a & or the other way round, and the signature is still good. For this reason what is read is the text that has been signed and never the address as it came, cut at every &: whoever has written a
// name of his own inside another value finds it twice, and then nothing of it is good. How much a video is worth is never read from here: it is in config.js.
import { bytes, flat } from './jws.js';

const KEYS = 'https://www.gstatic.com/admob/reward/verifier-keys.json', DAY = 86400000, FRESH = 12 * 3600000, AGAIN = 60000, LONG = 4000, WHO = /^([a-f0-9]{24})\.([a-f0-9]{24})$/;
/** units: the advertising units of ours, by their number (what comes after the / of ca-app-pub-…/…): without this anybody with an account at AdMob could sign videos for us. */
export function ssv({ units, fetch, now = Date.now, log = () => {} }) {
  const ours = new Set(units.map((u) => String(u).trim().split('/').pop()).filter(Boolean)); let keys = null, asked = -Infinity;
  /** The keys of Google, that change now and then. Kept for a day at most; for one that is not there they are asked for again, once a minute. One that cannot be used (of another curve) is left out, and does not stop the others. */
  async function key(id) {
    const t = now(), old = !keys || t - keys.at > FRESH; if ((old || !keys.all.has(id)) && t - asked > AGAIN) { asked = t; try {
      const r = await fetch(KEYS); if (!r.ok) throw new Error(`keys ${r.status}`); const all = new Map(); for (const k of (await r.json()).keys || []) try { all.set(String(k.keyId), await crypto.subtle.importKey('spki', bytes(k.base64), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])); } catch { log('ssv', `the key ${k.keyId} cannot be used`); } if (!all.size) throw new Error('keys: none'); keys = { all, at: t };
    } catch (e) { log('ssv', String(e)); } } if (!keys || t - keys.at > DAY) throw new Error('ssv: no keys'); return keys.all.get(id) || null;
  }
  return {
    /** query: as it has come, without the ?. Returns null if Google has not signed it, {} if it has and there is nothing to do (the Verify URL button of AdMob, somebody else's unit), or { id: the account, clip: { id, tx } }. It throws when the keys cannot be had. */
    async read(query) {
      const m = query.length <= LONG && /^(.+)&signature=([A-Za-z0-9_-]+={0,2})&key_id=(\d{1,20})$/.exec(query); if (!m) return null; let said, sig; try { said = decodeURIComponent(m[1]); sig = flat(bytes(m[2]), 32); } catch { return null; }
      const k = await key(m[3]); if (!k || !(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, sig, new TextEncoder().encode(said)))) return null;
      const q = {}; for (const pair of said.split('&')) { const at = pair.indexOf('='), name = pair.slice(0, at); if (at < 1 || Object.hasOwn(q, name)) return {}; q[name] = pair.slice(at + 1); }
      const who = WHO.exec(q.custom_data || ''); if (!who || !ours.has(q.ad_unit) || !/^[a-f0-9]{8,64}$/i.test(q.transaction_id || '') || (q.user_id !== undefined && q.user_id !== who[1])) return {};
      return { id: who[1], clip: { id: who[2], tx: q.transaction_id.toLowerCase() } };
    },
  };
}
