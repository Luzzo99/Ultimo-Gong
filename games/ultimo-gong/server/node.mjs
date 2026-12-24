// The server on a computer: `npm start` in this folder, or `node node.mjs [port]`. The rooms of the friendly matches, and the training sessions online
// (api.js). The tests use it, and whoever wants to try on a network of their own. DATA=folder keeps the accounts there, otherwise they go when it stops;
// GEMS=200 gives them to every new account, to try the purchases: there are no payments, and no other way to have any.
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { Api } from './api.js';
import { CONFIG } from './config.js';
import { Room } from './room.js';
import { Folder, Memory } from './store.js';
import { CODE } from '../web/src/net.js';

/** The body of a request, or null if it is longer than it may be: what comes after that is not even kept. */
const read = (req, most) => new Promise((ok, no) => { const all = []; let n = 0; req.on('data', (b) => { n += b.length; if (n <= most) all.push(b); }); req.on('end', () => ok(n > most ? null : Buffer.concat(all).toString('utf8'))); req.on('error', no); });

/** training: { store, config, now }, for the tests: a store of their own, other numbers, a clock that they move. */
export function serve(port = 8787, { log = () => {}, delay = 0, room = () => new Room(), training = {} } = {}) {
  const rooms = new Map(), api = new Api({ store: new Memory(), config: CONFIG, log, ...training });
  const sessions = async (req, res) => {
    const a = await api.answer({ method: req.method, path: req.url.split('?')[0], origin: req.headers.origin || '', auth: req.headers.authorization || '', ip: req.socket.remoteAddress || '' }, () => read(req, api.C.body));
    const send = () => { res.writeHead(a.status, a.headers); res.end(a.text); }; if (delay) setTimeout(send, delay * 2); else send();
  };
  const http = createServer((req, res) => { if (req.url.startsWith('/t/')) return sessions(req, res).catch(() => res.destroy()); res.writeHead(req.url === '/' ? 200 : 404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('OATH OF THE RING'); });
  const wss = new WebSocketServer({ server: http, maxPayload: 1024 });
  wss.on('connection', (ws, req) => {
    const code = new URL(req.url, 'http://x').pathname.match(/^\/r\/([A-Z]{4})$/)?.[1];
    if (!code || !CODE.test(code) || rooms.size >= 500) return ws.close(1008);
    let R = rooms.get(code); if (!R) { rooms.set(code, (R = room())); log('room', code); }
    // delay: milliseconds added each way, to try a slow line at one's desk.
    const later = (f) => (delay ? setTimeout(f, delay) : f());
    const conn = { send: (m) => { const text = JSON.stringify(m); later(() => { if (ws.readyState === 1) ws.send(text); }); }, close: () => later(() => ws.close()) };
    ws.on('message', (data) => { let m; try { m = JSON.parse(data); } catch { return; } later(() => R.message(conn, m, Date.now())); });
    ws.on('close', () => later(() => R.leave(conn, Date.now())));
    ws.on('error', () => {});
    R.knock(conn, Date.now());
  });
  const clock = setInterval(() => { const now = Date.now(); for (const [code, R] of rooms) { R.tick(now); if (R.empty) rooms.delete(code); } }, 8);
  return new Promise((ok) => http.listen(port, () => { log('listening on', http.address().port); ok({ port: http.address().port, rooms, api, close: () => { clearInterval(clock); for (const c of wss.clients) c.terminate(); wss.close(); http.close(); } }); }));
}

if (process.argv[1]?.endsWith('node.mjs')) {
  const { DATA, GEMS, ORIGINS } = process.env, config = { ...CONFIG, welcome: { gems: Math.max(0, parseInt(GEMS, 10) || 0) || CONFIG.welcome.gems }, origins: [...CONFIG.origins, ...(ORIGINS ? ORIGINS.split(',') : [])] };
  serve(+process.argv[2] || 8787, { log: console.log, delay: +process.env.DELAY || 0, training: { config, store: DATA ? new Folder(DATA) : new Memory() } });
}
