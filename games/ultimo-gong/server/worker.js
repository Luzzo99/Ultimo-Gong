// The rooms on Cloudflare: a Worker sends each code to its own Durable Object, which keeps the room while somebody is in
// it. `npx wrangler deploy` in this folder publishes it; `npx wrangler dev` runs it here.
import { Room } from './room.js';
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url), code = url.pathname.match(/^\/r\/([A-Z]{4})$/)?.[1];
    if (!code || !CODE.test(code)) return new Response('OATH OF THE RING', { status: url.pathname === '/' ? 200 : 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 }); // no room is woken for this
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  },
};
