// The server on Cloudflare: a Worker sends each code to its own Durable Object, which keeps the room while somebody is in
// it, each address that makes one to its porter, and each account of the training sessions to another one, which keeps it for good. `npx wrangler deploy` in this folder publishes it; `npx wrangler dev` runs it here (README.md says all of it, step by step).
import { CHANCE, digest, gate, house, PAPERS, parse, Rates, reply, take } from './api.js';
import { shops } from './banks.js';
import { CONFIG } from './config.js';
import { open } from './doors.js';
import { linked, NONE, turn } from './links.js';
import { blend, Live } from './live.js';
import { PROVIDERS, sweep, way } from './pay.js';
import { EVERY, forgets, porter, TAIL } from './porter.js';
import { Room } from './room.js';
import { act } from './turns.js';
import { CODE, PROTOCOL } from '../web/src/net.js';

/** The room of one code. While a fight is on it is awake all the time; otherwise it sleeps, with the phones connected, and wakes up when one of them says something or when it is time to close: a room where nobody fights costs next to nothing. A phone that waits knocks with a word
 *  that is always the same, and Cloudflare answers it without waking anybody. In its storage: 'r', who is in here (Room.record), whose porter has to be told and how long it has been awake; all of it goes when the room is empty. */
export class RoomObject {
  constructor(ctx, env) {
    Object.assign(this, { ctx, env, kv: ctx.storage, room: null, timer: 0, wires: new WeakMap(), by: '', code: '', used: 0, told: 0, wrote: 0, last: 0, text: '', alarmed: 0 }); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"p"}', '{"t":"q"}'));
    ctx.blockConcurrencyWhile(async () => {
      const r = (await this.kv.get('r')) || {}, now = Date.now(); Object.assign(this, { by: r.by || '', code: r.code || '', used: r.used || 0, wrote: r.used || 0, told: r.told || 0, text: r.text || '' }); this.room = new Room({ kept: r.text ? JSON.parse(r.text) : null, now }); this.room.spent = !!r.spent;
      for (const ws of ctx.getWebSockets()) if (ws.readyState === 1) this.room.rejoin(this.wire(ws), ws.deserializeAttachment() || {}); if (r.text) this.settle(); // asleep, or put on again: whoever is still connected is where he was
    });
  }
  /** What the room calls a connection. */
  wire(ws) { let c = this.wires.get(ws); if (!c) this.wires.set(ws, (c = { ws, note: '', send: (m) => ws.send(JSON.stringify(m)), close: () => { try { ws.close(1000); } catch { /* closed already */ } } })); return c; }
  async fetch(request) {
    this.meter(); const q = new URL(request.url).searchParams, make = q.get('new') === '1', why = this.room.shut(make, q.get('seat') === '1'); if (why) return new Response(why, { status: why === 'none' ? 404 : 409 }); if (make) { this.by = request.headers.get('X-By') || ''; this.code = request.headers.get('X-Room') || ''; this.told = this.used; this.room.spent = false; }
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); this.room.knock(this.wire(server), Date.now(), make); this.settle(); return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, data) {
    this.meter(); let m = null; if (typeof data === 'string' && data.length <= 1024) try { m = JSON.parse(data); } catch { /* not a message: it is counted with the others */ }
    this.room.message(this.wire(ws), m, Date.now()); if (!this.timer || this.room.state !== 'playing') this.settle(); // in a fight there is nothing to write down
  }
  webSocketClose(ws) { this.meter(); const c = this.wire(ws); c.close(); this.room.leave(c, Date.now()); this.settle(); }
  webSocketError(ws) { this.webSocketClose(ws); }
  alarm() { this.meter(); this.alarmed = 0; this.room.tick(Date.now()); this.settle(); }
  /** How long it has been awake, at the most: after the last thing that has happened it is not asleep at once. */
  meter() { const now = Date.now(); this.used += Math.min(TAIL, Math.max(0, now - this.last) / 1000); this.last = now; }
  /** After everything that happens: what would be needed after a sleep is written down, the clock runs only in a fight, and the alarm is set for the next thing that happens by itself. */
  settle() {
    const R = this.room, now = Date.now(), playing = R.state === 'playing'; for (const ws of this.ctx.getWebSockets()) { const c = this.wires.get(ws); if (!c) continue; const seat = R.seatOf(c), d = R.door.get(c), note = JSON.stringify(seat ? { token: R.seats[seat].token } : d || {}); if (note !== c.note) { c.note = note; try { ws.serializeAttachment(JSON.parse(note)); } catch { /* gone */ } } }
    if (playing && !this.timer) this.timer = setInterval(() => { this.meter(); R.tick(Date.now()); if (R.state !== 'playing') this.settle(); else if (this.used - this.told >= EVERY) this.tell('used'); }, 16); else if (!playing && this.timer) { clearInterval(this.timer); this.timer = 0; if (!R.empty) this.tell('used'); } else if (!playing && !R.empty && this.used - this.told >= EVERY) this.tell('used');
    if (R.empty) { this.tell('close'); this.text = ''; this.alarmed = 0; this.by = ''; this.wrote = this.used; this.kv.deleteAlarm(); this.kv.deleteAll(); return; }
    const kept = R.record(), text = kept ? JSON.stringify(kept) : ''; if (text !== this.text || this.used - this.wrote >= TAIL) { this.text = text; this.wrote = this.used; this.write(); }
    const at = Math.max(R.next(), now + 1); if (at !== this.alarmed) { this.alarmed = at; this.kv.setAlarm(at); }
  }
  write() { this.kv.put('r', { text: this.text, by: this.by, code: this.code, used: this.used, told: this.told, spent: this.room.spent }); }
  /** The porter of the address that has made this room hears how long it has been awake; if his day is over the fight that is on goes on, there is no rematch, and a room where none has begun is closed. */
  tell(op) {
    if (!this.by || !this.env.PORTERS) return; const s = this.used - this.told, space = where(this.env.PORTERS, this.env); this.told = this.used;
    this.ctx.waitUntil(post(space.get(space.idFromString(this.by)), { op, code: this.code, s }).then((r) => r.json()).then(({ left }) => { const R = this.room; if (!(left <= 0) || op !== 'used' || R.empty) return; if (R.state === 'playing' || R.state === 'over') { R.spent = true; this.write(); } else { R.close('spent'); this.settle(); } }).catch((e) => log('porter', String(e))));
  }
}

/** The porter of one address (porter.js). In its storage: 'v'. */
export class PorterObject {
  constructor(ctx, env) { Object.assign(this, { kv: ctx.storage, env, v: null }); ctx.blockConcurrencyWhile(async () => { this.v = (await this.kv.get('v')) || null; }); } // many rooms may have something to tell him at once: nobody comes in before he has remembered
  turn(m) {
    const { v, out } = porter(this.v, m, Date.now(), base(this.env).rate.rooms); this.v = v; if (v) { this.kv.put('v', v); this.kv.setAlarm(forgets(v)); } else { this.kv.deleteAlarm(); this.kv.deleteAll(); } return out;
  }
  async fetch(request) { return new Response(JSON.stringify(this.turn(await request.json()))); }
  alarm() { this.turn({ op: 'look' }); }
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

/** A phone that cannot come in is told why, in the only way in which a page can hear it: the line is opened, one word is said on it, and it is closed. No room is woken for this. */
function say(why) { const [client, server] = Object.values(new WebSocketPair()); server.accept(); server.send(JSON.stringify({ t: 'no', why })); server.close(1000); return new Response(null, { status: 101, webSocket: client }); }
// What this copy of the Worker remembers by itself, for a while, so as not to wake anybody to hear the same again: whose day is over, who goes on trying codes that nobody has made, and in which rooms an address has been let in.
const over = new Map(), wrong = new Rates(), inside = new Map(), HOUR = 3600000;
/** A phone at the door of a room. ?v= the language it speaks; &new=1 if it wants a room of its own; &seat=1 if it had a place in this one: which, it says only to the room. */
async function knock(request, env, url, code) {
  const key = from(request), q = url.searchParams, make = q.get('new') === '1', seat = !make && q.get('seat') === '1', now = Date.now(), L = CONFIG.rate; if (env.KNOCKS && !(await env.KNOCKS.limit({ key })).success) return new Response('too many', { status: 429 });
  if (q.get('v') !== String(PROTOCOL) && !seat) return say('version'); // whoever comes back to a fight that began before a new version hears it from his room, that goes on with the old one
  if ((await kit(env).live.get()).C.stop.online) return new Response('closed', { status: 503 });
  const who = seat ? `${key} seat` : key, here = `${key} ${code}`, w = wrong.m.get(who); if (!make && w && now < w.to && w.n >= (seat ? L.gone : L.wrong) && !(inside.get(here) > now)) return say('tries');
  const H = new Headers(request.headers), name = `${code} ${crypto.randomUUID().slice(0, 8)}`; H.delete('X-By'); H.delete('X-Room'); let mine = null; // nobody says from outside who has to pay
  if (make && env.PORTERS) { const until = over.get(key); if (until > now) return say('spent'); over.delete(key); mine = named(env.PORTERS, env, key); const { why } = await (await post(mine, { op: 'open', code: name })).json(); if (why === 'spent') { if (over.size > 5000) over.clear(); over.set(key, (Math.floor(now / 86400000) + 1) * 86400000); } if (why) return say(why); H.set('X-By', mine.id.toString()); H.set('X-Room', name); }
  const r = await named(env.ROOMS, env, code).fetch(new Request(request, { headers: H })).catch(async (e) => { if (mine) await post(mine, { op: 'close', code: name, s: 0 }); throw e; }); if (r.status === 101) { if (inside.size > 5000) inside.clear(); inside.set(here, now + HOUR); } if (r.status !== 404 && r.status !== 409) return r;
  if (r.status === 404) { inside.delete(here); wrong.ok(who, Infinity, now, HOUR); } if (mine) await post(mine, { op: 'close', code: name, s: 0 }); return say(r.status === 404 ? 'none' : await r.text());
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname; if (path.startsWith('/t/')) return sessions(request, env, path); const code = path.match(/^\/r\/([A-Z]{6})$/)?.[1];
    if (code && CODE.test(code)) {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 }); // no room is woken for this
      return knock(request, env, url, code);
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
