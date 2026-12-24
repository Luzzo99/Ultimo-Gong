// The server on Cloudflare: a Worker sends each code to its own Durable Object, which keeps the room while somebody is in
// it, and each account of the training sessions to another one, which keeps it for good. `npx wrangler deploy` in this folder publishes it; `npx wrangler dev` runs it here.
import { CHANCE, digest, gate, parse, Rates, reply } from './api.js';
import { CONFIG } from './config.js';
import { PROVIDERS, way } from './pay.js';
import { Room } from './room.js';
import { act } from './turns.js';
import { CODE } from '../web/src/net.js';

export class RoomObject {
  constructor() {
    this.room = new Room({ token: () => crypto.randomUUID(), seed: () => crypto.getRandomValues(new Uint32Array(1))[0] % 1e9 });
    this.timer = 0; this.every = 0;
  }
  async fetch(request) {
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    const conn = { send: (m) => server.send(JSON.stringify(m)), close: () => { try { server.close(1000); } catch { /* closed already */ } } };
    server.addEventListener('message', (e) => {
      if (typeof e.data !== 'string' || e.data.length > 1024) return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      this.room.message(conn, m, Date.now()); this.clock();
    });
    const gone = () => { this.room.leave(conn, Date.now()); this.clock(); };
    server.addEventListener('close', gone); server.addEventListener('error', gone);
    this.room.knock(conn, Date.now()); this.clock();
    return new Response(null, { status: 101, webSocket: client });
  }
  /** The room is ticked while somebody is in it: all the time in a fight, once a second otherwise. */
  clock() {
    const every = this.room.empty ? 0 : this.room.state === 'playing' ? 16 : 1000;
    if (every === this.every) return;
    clearInterval(this.timer); this.every = every;
    this.timer = every ? setInterval(() => { this.room.tick(Date.now()); this.clock(); }, every) : 0;
  }
}

/** One account of the training sessions: the only copy, and one request at a time. In its storage: 'a', the account; 'l' and a number, one line of the ledger each. */
export class AccountObject {
  constructor(ctx) { this.kv = ctx.storage; this.a = undefined; this.rates = new Rates(); }
  async fetch(request) {
    const m = await request.json(); if (this.a === undefined) this.a = (await this.kv.get('a')) || null; // while it reads nobody else comes in
    const r = act(this.a, m, Date.now(), CONFIG, this.rates, CHANCE); // nothing is waited for between what it reads and what it writes: whoever takes money is heard outside, see way() in pay.js
    if (r.account) try { this.a = r.account; await this.kv.put(Object.fromEntries([['a', r.account], ...r.lines.map((e) => [`l${String(e.n).padStart(9, '0')}`, e])])); } catch (e) { this.a = undefined; throw e; } // all of it or nothing: if it was not written, what is in the storage is what counts
    return new Response(JSON.stringify(r.body), { status: r.status });
  }
}

/** The training sessions: what can be refused without waking anybody is refused here. The limits on the addresses are Cloudflare's own (wrangler.toml). */
async function sessions(request, env, path) {
  const H = request.headers, g = gate({ method: request.method, path, origin: H.get('Origin') || '', auth: H.get('Authorization') || '' }, CONFIG), to = (a) => new Response(a.text || null, { status: a.status, headers: a.headers }); if (g.answer) return to(g.answer);
  const { op, cors } = g, no = (status, error) => to(reply(status, { error }, cors)), key = H.get('CF-Connecting-IP') || '';
  try {
    for (const B of [env.CALLS, op === 'hello' && env.HELLOS]) if (B && !(await B.limit({ key })).success) return no(429, 'busy');
    if (+H.get('Content-Length') > CONFIG.body) return no(413, 'size'); const text = await request.text(); if (text.length > CONFIG.body) return no(413, 'size'); const body = parse(text); if (!body) return no(400, 'json');
    const id = op === 'hello' ? CHANCE.id() : g.id, secret = op === 'hello' ? CHANCE.secret() : g.secret;
    const o = env.ACCOUNTS.get(env.ACCOUNTS.idFromName(id)), tell = async (m) => { const r = await o.fetch('https://account/', { method: 'POST', body: JSON.stringify(m) }); return { status: r.status, body: await r.json() }; };
    const out = await way({ op, id, hash: await digest(secret), body }, H.get('Origin'), PROVIDERS, CONFIG, tell); if (op === 'hello' && out.status === 200) out.body.token = `${id}.${secret}`; return to(reply(out.status, out.body, cors));
  } catch (e) { console.error(e); return no(500, 'server'); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url); if (url.pathname.startsWith('/t/')) return sessions(request, env, url.pathname); const code = url.pathname.match(/^\/r\/([A-Z]{4})$/)?.[1];
    if (!code || !CODE.test(code)) return new Response('OATH OF THE RING', { status: url.pathname === '/' ? 200 : 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 }); // no room is woken for this
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
};
