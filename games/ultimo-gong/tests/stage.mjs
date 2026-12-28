// The game as it is inside one of the two apps, in any browser, with everything around it pretended: the app (host.mjs), the shop and AdMob (shops.mjs), and in the middle the real code of the server. Nobody pays, and nothing leaves this computer:
//   node tests/stage.mjs [ios|android] [port]     and then open the address that it says
// In the console of the browser __app.o.buy = 'pending', 'cancelled', 'late' (then load the page again) or 'paid' chooses how the next purchase goes. These addresses are what happens elsewhere, to be opened in another page:
//   /stage/good: the last purchase that was waiting has been paid · /stage/back: the last one that was paid is given back · /stage/down, /stage/up: the server goes away, and comes back · /stage/video?now, ?late, ?never: when Google says that a video
//   was watched · /stage/say: Google says it now, for those that it had kept quiet about · /stage/live, with a text of JSON in a POST: other numbers, as from Cloudflare
// tour.mjs does it all by itself, and looks at every page.
import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app } from './host.mjs';
import { admob, authority, both, SHOP } from './shops.mjs';
import { CONFIG } from '../server/config.js';
import { Live } from '../server/live.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', glb: 'model/gltf-binary', webmanifest: 'application/manifest+json', bin: 'application/octet-stream' };
const read = async (req) => { const l = []; for await (const b of req) l.push(b); return Buffer.concat(l).toString('utf8'); };

/** kind: 'ios' or 'android'; app: what the pretend app does, as in host.mjs. Returns the server as shops.mjs makes it, with { url, close, slips: what has been bought, do(what): one of the addresses above }. */
export async function stage({ kind = 'ios', port = 0, app: o = {}, log = () => {} } = {}) {
  const S = SHOP[kind], w = both({ A: authority({ at: Date.now() }), config: {} }), M = admob(w); let ahead = 0; Object.defineProperty(w, 'now', { get: () => Date.now() + ahead, set: (v) => { ahead = v - Date.now(); } }); Object.assign(w, { kv: '', down: false, when: 'now', silent: [], slips: [], waits: null, asked: [] }); w.api.live = new Live(w.C, { get: async () => w.kv }, { now: () => w.now, log });
  const cents = Object.fromEntries([...CONFIG.market.gems, ...CONFIG.market.coins].map((x) => [x.id, x.eur])); cents.noads = CONFIG.market.noads.eur;
  /** The page has only words for the outside: these are the ones that an app and a shop would have for it. */
  const inside = (here) => `<script>(${app})(window, { platform: '${kind}', ms: 20, ad: 900, cents: ${JSON.stringify(cents)}, reload: () => location.reload(), receipt: async (id, order, account) => (await fetch('${here}/stage/pay', { method: 'POST', body: JSON.stringify({ id, order, account }) })).text(), wait: async (id, order, account) => { const r = await (await fetch('${here}/stage/wait', { method: 'POST', body: JSON.stringify({ id, order, account }) })).text(), t = setInterval(async () => { const x = await (await fetch('${here}/stage/paid')).text(); if (x) { clearInterval(t); window.__app.land(id, x); } }, 500); return r; }, seen: (user, data) => { fetch('${here}/stage/seen', { method: 'POST', body: JSON.stringify({ user, data }) }); }, ...${JSON.stringify(o)} });</script>`;
  w.do = async (what, text = '') => {
    const last = w.slips.at(-1), [k, how] = what.split('?'), P = () => JSON.parse(text);
    return { pay: () => { const { id, order, account } = P(), r = S.pay(w, id, account, order); w.slips.push({ id, order, account, r }); return r; }, wait: () => { const { id, order, account } = P(); w.waits = { id, order, account, ref: account, r: S.wait(w, id, account, order) }; return w.waits.r; },
      good: async () => { const x = w.waits; if (!x) return ''; x.r = await S.good(w, x.r, x); w.slips.push(x); w.waits = null; w.paid = x.r; return 'ok'; }, paid: () => { const r = w.paid || ''; w.paid = ''; return r; }, back: async () => (last ? `${await S.back(w, last.r)}` : ''), down: () => { w.down = true; }, up: () => { w.down = false; }, video: () => { w.when = how || 'now'; },
      seen: async () => { const v = P().data.split('.'); if (w.when === 'now') return `${await M.google(v[1], v[0])}`; w.silent.push(v); }, say: async () => { for (const [acc, id] of w.silent.splice(0)) await M.google(id, acc); }, live: () => { w.kv = text; w.api.live.at = -Infinity; } }[k]?.();
  };
  const http = createServer(async (req, res) => {
    const [at, query = ''] = req.url.split('?'), send = (status, body, head = {}) => { res.writeHead(status, { 'cache-control': 'no-store', ...head }); res.end(body); }; try {
      if (at.startsWith('/stage/')) return send(200, `${(await w.do(req.url.slice(7), await read(req))) ?? 'ok'}`, { 'content-type': 'text/plain' });
      if (/^\/(t|n|o|ads)\/|^\/config$/.test(at)) { if (w.down) return res.destroy(); const text = await read(req), auth = req.headers.authorization || ''; w.asked.push(at); const a = at.startsWith('/t/') ? await w.api.answer({ method: req.method, path: at, origin: S.origin, auth, ip: '1' }, async () => text) : await w.api.other({ method: req.method, path: at, query, headers: { authorization: auth } }, async () => text); return send(a?.status || 404, a?.text || '', { ...a?.headers, 'access-control-allow-origin': '*' }); }
      const file = path.join(ROOT, decodeURIComponent(at === '/' ? '/web/index.html' : at)); if (at === '/') return send(302, '', { location: '/web/index.html' }); if (!file.startsWith(`${ROOT}${path.sep}web${path.sep}`) || !statSync(file, { throwIfNoEntry: false })?.isFile()) return send(404, '');
      const here = `http://127.0.0.1:${http.address().port}`; let body = readFileSync(file); if (at === '/web/index.html') body = `${body}`.replace('<head>', `<head>${inside(here)}`); if (at === '/web/src/netcfg.js') body = `${body}`.replace(/SERVER = '[^']*'/, `SERVER = '${here.replace('http', 'ws')}'`).replace('ACCOUNTS = false', 'ACCOUNTS = true'); return send(200, body, { 'content-type': TYPES[file.split('.').at(-1)] || 'application/octet-stream' });
    } catch (e) { log('stage', String(e)); send(500, ''); }
  }); await new Promise((ok) => http.listen(port, '127.0.0.1', ok)); w.url = `http://127.0.0.1:${http.address().port}/web/index.html`; w.close = () => { http.closeAllConnections(); http.close(); }; return w;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { const kind = process.argv[2] === 'android' ? 'android' : 'ios', w = await stage({ kind, port: +process.argv[3] || 8788, log: console.log }); console.log(`${kind}, tutto finto: ${w.url}`); }
