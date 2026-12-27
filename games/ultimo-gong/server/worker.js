// The server on Cloudflare: a Worker sends each code to its own Durable Object, which keeps the room while somebody is in
// it, and each account of the training sessions to another one, which keeps it for good. `npx wrangler deploy` in this folder publishes it; `npx wrangler dev` runs it here (README.md says all of it, step by step).
import { CHANCE, digest, gate, house, PAPERS, parse, Rates, reply, take } from './api.js';
import { shops } from './banks.js';
import { CONFIG } from './config.js';
import { open } from './doors.js';
import { linked, NONE, turn } from './links.js';
import { blend, Live } from './live.js';
import { PROVIDERS, sweep, way } from './pay.js';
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

const log = (what, ...more) => console.log(JSON.stringify({ what, more })); // one line each, for `npx wrangler tail` and the page of the logs
/** The numbers of this server: config.js, what its environment says, and what the text in KV puts over them, that the account is told with every request. */
const base = (env) => (env?.SANDBOX === '1' ? { ...CONFIG, sandbox: true } : CONFIG);

/** One account of the training sessions: the only copy, and one request at a time. In its storage: 'a', the account; 'l' and a number, one line of the ledger each. */
export class AccountObject {
  constructor(ctx, env) { this.kv = ctx.storage; this.env = env; this.a = undefined; this.rates = new Rates(); this.live = ''; }
  async fetch(request) {
    const { live = '', ...m } = await request.json(); if (this.a === undefined) this.a = (await this.kv.get('a')) || null; // while it reads nobody else comes in
    if (live !== this.live) { this.over = live ? blend(base(this.env), live) : null; this.live = live; } const r = act(this.a, m, Date.now(), this.over || base(this.env), this.rates, CHANCE); if (r.note) log(r.note, m.id); // nothing is waited for between what it reads and what it writes: whoever takes money is heard outside, see way() in pay.js
    if (r.erase) try { this.a = undefined; await this.kv.deleteAll(); this.a = null; } catch (e) { this.a = undefined; throw e; }
    if (r.account) try { this.a = r.account; await this.kv.put(Object.fromEntries([['a', r.account], ...r.lines.map((e) => [`l${String(e.n).padStart(9, '0')}`, e])])); } catch (e) { this.a = undefined; throw e; } // all of it or nothing: if it was not written, what is in the storage is what counts
    if (r.body.data) r.body.data.ledger = [...(await this.kv.list({ prefix: 'l' })).values()]; return new Response(JSON.stringify(r.body), { status: r.status });
  }
}

/** One name of the index (links.js): whose a customer, or a payment, is. In its storage: 'v'. */
export class LinkObject {
  constructor(ctx) { this.kv = ctx.storage; this.v = undefined; }
  async fetch(request) {
    const m = await request.json(); if (this.v === undefined) this.v = (await this.kv.get('v')) || null; const { out, v } = turn(this.v, m, Date.now());
    if (v !== undefined) try { this.v = v; await this.kv.put({ v }); } catch (e) { this.v = undefined; throw e; } return new Response(JSON.stringify(out));
  }
}

/** Where the objects are: with JURISDICTION = "eu" they are kept, and run, only in the European Union. It is not to be changed once there are accounts: the same name would be another object, and they would be lost. */
const where = (space, env) => (env.JURISDICTION ? space.jurisdiction(env.JURISDICTION) : space), post = (o, m) => o.fetch('https://object/', { method: 'POST', body: JSON.stringify(m) }), named = (space, env, name) => { const s = where(space, env); return s.get(s.idFromName(name)); };
const made = new WeakMap();
/** What does not change from a request to the next: who takes the money, who reads the videos, the text of KV. */
function kit(env) { let k = made.get(env); if (!k) { const { banks, ssv } = shops(env, { log }); made.set(env, (k = { banks: env.LINKS ? banks : {}, ssv, live: new Live(base(env), env.LIVE, { log }), links: env.LINKS ? linked(async (name, m) => (await post(named(env.LINKS, env, name), m)).json()) : NONE })); } return k; }
/** What way() in pay.js wants to know. */
async function desk(env) {
  const { banks, ssv, live, links } = kit(env), { C, text } = await live.get(); return { C, banks: { ...PROVIDERS, ...banks }, ssv, boss: env.OWNER_KEY || '', links, log, now: Date.now, tell: async (m) => { const r = await post(named(env.ACCOUNTS, env, m.id), { ...m, ...(text && { live: text }) }); return { status: r.status, body: await r.json() }; } };
}
const to = (a) => new Response(a.text || null, { status: a.status, headers: a.headers }), from = (request) => house(request.headers.get('CF-Connecting-IP'));

/** The training sessions: what can be refused without waking anybody is refused here. The limits on the addresses are Cloudflare's own (wrangler.toml). */
async function sessions(request, env, path) {
  const H = request.headers, g = gate({ method: request.method, path, origin: H.get('Origin') || '', auth: H.get('Authorization') || '' }, CONFIG); if (g.answer) return to(g.answer);
  const { op, cors } = g, no = (status, error) => to(reply(status, { error }, cors)), key = from(request);
  try {
    for (const B of [env.CALLS, op === 'hello' && env.HELLOS, PAPERS.includes(op) && env.PAPERS]) if (B && !(await B.limit({ key })).success) return no(429, 'busy');
    const text = await take(request, CONFIG.body); if (text === null) return no(413, 'size'); const body = parse(text); if (!body) return no(400, 'json');
    const id = op === 'hello' ? CHANCE.id() : g.id, secret = op === 'hello' ? CHANCE.secret() : g.secret, out = await way({ op, id, hash: await digest(secret), body }, H.get('Origin'), await desk(env)); if (op === 'hello' && out.status === 200) out.body.token = `${id}.${secret}`; return to(reply(out.status, out.body, cors));
  } catch (e) { console.error(e); return no(500, 'server'); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname; if (path.startsWith('/t/')) return sessions(request, env, path); const code = path.match(/^\/r\/([A-Z]{6})$/)?.[1];
    if (code && CODE.test(code)) {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 }); // no room is woken for this
      if (env.KNOCKS && !(await env.KNOCKS.limit({ key: from(request) })).success) return new Response('too many', { status: 429 }); if ((await kit(env).live.get()).C.stop.online) return new Response('closed', { status: 503 }); return named(env.ROOMS, env, code).fetch(request);
    }
    if (/^\/(n|o|ads|config)(\/|$)/.test(path)) {
      if (env.NOTES && path !== '/config' && !(await env.NOTES.limit({ key: from(request) })).success) return new Response('too many', { status: 429 });
      const a = await open({ method: request.method, path, query: url.search.slice(1), headers: { authorization: request.headers.get('Authorization') || '' } }, (most) => take(request, most), await desk(env)); if (a) return to(a);
    }
    return new Response('OATH OF THE RING', { status: path === '/' ? 200 : 404 });
  },
  /** Every few hours (wrangler.toml): what the shops have not been told yet, and what they had to say and nobody has heard. */
  async scheduled(event, env) { log('sweep', await sweep(await desk(env))); },
};
