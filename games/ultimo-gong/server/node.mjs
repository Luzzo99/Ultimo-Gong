// The rooms on a computer: `npm start` in this folder, or `node node.mjs [port]`. The tests use it, and whoever wants to
// try on a network of their own.
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { Room } from './room.js';
import { CODE } from '../web/src/net.js';

export function serve(port = 8787, { log = () => {}, delay = 0, room = () => new Room() } = {}) {
  const rooms = new Map();
  const http = createServer((req, res) => { res.writeHead(req.url === '/' ? 200 : 404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('OATH OF THE RING'); });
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
  return new Promise((ok) => http.listen(port, () => { log('listening on', http.address().port); ok({ port: http.address().port, rooms, close: () => { clearInterval(clock); for (const c of wss.clients) c.terminate(); wss.close(); http.close(); } }); }));
}

if (process.argv[1]?.endsWith('node.mjs')) serve(+process.argv[2] || 8787, { log: console.log, delay: +process.env.DELAY || 0 });
