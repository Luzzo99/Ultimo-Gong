// The rooms and their porters on a Cloudflare that is only pretended: objects that keep nothing in memory when they fall asleep, sockets that stay open while they sleep, alarms, and a meter of how long each of them is awake. Everything runs on one clock, that the test moves.
import { mock } from 'node:test';

const Real = Response, ANSWER = class extends Real { constructor(body, o = {}) { super(o.status === 101 ? null : body, o.status === 101 ? { ...o, status: 200 } : o); if (o.status === 101) { Object.defineProperty(this, 'status', { value: 101 }); this.webSocket = o.webSocket; } } };
let copies = 0; // each test has a Worker of its own, with nothing in its memory
const NAP = 10000; // ms before an object that has nothing to do falls asleep. The clock starts at midnight, when the day of the porters begins

export async function cloud(t, more = {}) {
  mock.timers.reset(); mock.timers.enable({ apis: ['setInterval', 'Date'], now: 20834 * 86400000 }); const W = await import(`../server/worker.js?copy=${++copies}`), w = { woken: 0, all: new Map(), awake: 0, sockets: new Set() }, was = [globalThis.Response, globalThis.WebSocketPair, globalThis.WebSocketRequestResponsePair, console.log];
  t.after(() => { mock.timers.reset(); [globalThis.Response, globalThis.WebSocketPair, globalThis.WebSocketRequestResponsePair, console.log] = was; }); globalThis.Response = ANSWER; console.log = () => {}; globalThis.WebSocketRequestResponsePair = class { constructor(a, b) { this.a = a; this.b = b; } };
  class End { constructor() { this.readyState = 1; this.note = null; this.got = []; } accept() { this.plain = true; } serializeAttachment(x) { this.note = structuredClone(x); } deserializeAttachment() { return structuredClone(this.note); }
    send(s) { if (this.readyState !== 1) throw new Error('closed'); this.other.got.push(JSON.parse(s)); } close() { if (this.readyState > 1) return; this.readyState = 3; if (this.other.readyState === 1) { this.other.readyState = 3; this.other.gone?.(); } } }
  globalThis.WebSocketPair = class { constructor() { const a = new End(), b = new End(); a.other = b; b.other = a; this[0] = a; this[1] = b; } };
  /** Objects of one class, by name. Each has its storage, and an instance as long as it is awake. */
  const space = (Class, kind) => {
    const of = (name) => {
      const id = `${kind}:${name}`; let o = w.all.get(id); if (o) return o; w.all.set(id, (o = { id, store: new Map(), alarm: 0, it: null, until: 0, ends: new Set(), awake: 0, wakes: 0, timer: 0 }));
      const storage = { get: async (k) => structuredClone(o.store.get(k)), put: async (k, v) => { o.store.set(k, structuredClone(v)); }, deleteAll: async () => o.store.clear(), setAlarm: async (at) => { o.alarm = at; }, deleteAlarm: async () => { o.alarm = 0; } };
      o.up = async () => { const now = Date.now(); o.awake += Math.min(NAP, Math.max(0, now + NAP - Math.max(now, o.until))) / 1000; o.until = now + NAP; if (o.it) { await o.first; return o.it; } o.wakes++; w.woken++; o.first = null; o.waits = []; o.it = new Class({ storage, blockConcurrencyWhile: (f) => { o.first = f(); }, waitUntil: (p) => o.waits.push(p), getWebSockets: () => [...o.ends].filter((e) => !e.lost), acceptWebSocket: (e) => { o.ends.add(e); e.gone = () => o.call('webSocketClose', e); }, setWebSocketAutoResponse: (p) => { o.auto = p; } }, w.env); await o.first; return o.it; };
      o.call = async (f, ...a) => { const it = await o.up(), r = await it[f](...a); await settle(); return r; };
      return o;
    };
    return { idFromName: (n) => ({ n, toString: () => `id-of-${n}` }), idFromString: (s) => ({ n: s.replace('id-of-', ''), toString: () => s }), get: (i) => ({ id: i, fetch: async (r, init) => of(i.n).call('fetch', typeof r === 'string' ? new Request(r, init) : r) }) };
  };
  const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); await new Promise((ok) => setImmediate(ok)); };
  w.env = { ROOMS: space(W.RoomObject, 'room'), PORTERS: space(W.PorterObject, 'porter'), ...more }; w.settle = settle; w.room = (code) => w.all.get(`room:${code}`);
  /** A phone knocks. from: its address; make: a room of its own; seat: it says that it had a place in there, as it does whenever its hello has a token. Returns { status, got: what it has been told, say(message), close() }. */
  w.call = async (code, { make = false, from = '1.2.3.4', v = null, headers = {}, hello = null, seat = !!hello?.token } = {}) => {
    const { PROTOCOL } = await import('../web/src/net.js'), url = `https://x.example/r/${code}?${v === '' ? '' : `v=${v ?? PROTOCOL}`}${make ? '&new=1' : ''}${seat ? '&seat=1' : ''}`, r = await W.default.fetch(new Request(url, { headers: { upgrade: 'websocket', 'CF-Connecting-IP': from, ...headers } }), w.env), ws = r.webSocket, o = w.room(code), c = { status: r.status, ws, got: ws?.got || [], close: async () => { if (ws) { ws.close(); await settle(); } }, last: (k) => c.got.findLast((m) => m.t === k), say: async (m) => { const s = JSON.stringify(m), e = ws.other; if (e.readyState !== 1) return; if (o.auto && s === o.auto.a) return void ws.got.push(JSON.parse(o.auto.b)); await w.room(code).call('webSocketMessage', e, s); } };
    await settle(); if (hello && ws?.readyState === 1) await c.say({ t: 'hello', v: PROTOCOL, create: make, boxer: 'p_nino', name: 'Zaccaria', ...hello }); return c;
  };
  /** The seconds pass: timers, alarms, and sleep for whoever has nothing to do. */
  w.run = async (s, step = 0.25) => {
    for (let k = 0; k < s / step; k++) {
      mock.timers.tick(step * 1000); const now = Date.now(); for (const o of w.all.values()) { if (o.alarm && now >= o.alarm) { o.alarm = 0; await o.call('alarm'); } if (o.it?.timer) { o.awake += Math.max(0, now + NAP - o.until) / 1000; o.until = now + NAP; } if (o.it && now > o.until) { await Promise.all(o.waits); o.it = null; } }
      if (k % 40 === 0) await settle();
    }
  };
  /** The object is thrown out of memory, as when a new version is put on line: its sockets are closed and nobody is told. */
  w.restart = (code) => { const o = w.room(code); clearInterval(o.it?.timer); o.it = null; o.until = 0; for (const e of o.ends) { e.lost = true; e.readyState = 3; e.other.readyState = 3; } o.ends.clear(); };
  w.seconds = () => [...w.all.values()].reduce((n, o) => n + o.awake, 0); return w;
}
