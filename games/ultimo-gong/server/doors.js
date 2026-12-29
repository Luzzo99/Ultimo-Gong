// The addresses that are not of an account: what every phone may read (/config), what the shops say by themselves (/n/apple, /n/google), what AdMob says of a video that has been watched (/ads/ssv), what the owner does for a customer who writes to him (/o/export, /o/erase). Nobody here has a secret of the game to
// show: who speaks is known by the signature of what he says, and what is not signed is not even discussed; the owner has a key of his own, and without one his door is not there. The same on a computer and on Cloudflare.
import { shown } from './live.js';
import { digest, notice, office } from './pay.js';
import { smallest } from './shop.js';

const LONG = 65536; // bytes of a notice
const say = (status, body = {}, headers = {}) => ({ status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }, text: JSON.stringify(body) });
/**
 * r: { method, path, query: without the ?, headers: { authorization } }; read(most): the body, or null if it is longer. X: what way() in pay.js wants, ssv, and boss: the key of the owner. Returns an answer, or null if the address is none of these.
 * The shops and AdMob call again when the answer is not 200: so it is 200 for all that has been understood, even if there was nothing to do; 401 or 403 for what is not signed; 503 when somebody here did not answer, and it is worth trying again.
 */
export async function open({ method, path, query = '', headers = {} }, read, X) {
  if (path === '/config') return method === 'GET' ? say(200, shown(X.C, X.now(), Object.keys(X.banks).length > 0 && smallest(X.C)), { 'cache-control': 'public, max-age=60', 'access-control-allow-origin': '*' }) : say(405, { error: 'method' }); // the same for everybody
  const shop = /^\/n\/(apple|google)$/.exec(path)?.[1]; if (shop) {
    if (method !== 'POST') return say(405, { error: 'method' }); if (!Object.hasOwn(X.banks, shop)) return say(404, { error: 'path' }); const text = await read(LONG); if (text === null) return say(413, { error: 'size' });
    try { const out = await notice(X.banks[shop], text, headers, X); return out ? say(200) : say(401, { error: 'signature' }); } catch (e) { X.log('notice', shop, String(e)); return say(503, { error: 'later' }); }
  }
  if (path === '/ads/ssv') {
    if (method !== 'GET') return say(405, { error: 'method' }); if (!X.ssv) return say(404, { error: 'path' });
    try { const x = await X.ssv.read(query); if (!x) return say(403, { error: 'signature' }); if (x.id) await X.tell({ op: 'clip', id: x.id, body: {}, clip: x.clip }); return say(200); } catch (e) { X.log('ssv', String(e)); return say(503, { error: 'later' }); } // an account that is not there: nobody to pay
  }
  const does = /^\/o\/(export|erase)$/.exec(path)?.[1]; if (does) {
    if (!(X.boss?.length >= 32)) return say(404, { error: 'path' }); if (method !== 'POST') return say(405, { error: 'method' }); if ((await digest(/^Bearer (\S+)$/.exec(headers.authorization || '')?.[1] || '')) !== (await digest(X.boss))) return say(403, { error: 'auth' });
    const text = await read(4096); let who; try { who = JSON.parse(text).who; } catch { /* not even an object */ } if (typeof who !== 'string') return say(400, { error: 'json' }); try { const out = await office(does, who.trim().toLowerCase(), X); return out ? say(200, out) : say(404, { error: 'who' }); } catch (e) { X.log('office', String(e)); return say(503, { error: 'later' }); }
  }
  return null;
}
