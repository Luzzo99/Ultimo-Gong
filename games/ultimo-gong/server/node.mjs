// The server on a computer: `npm start` in this folder, or `node node.mjs [port]`. The rooms of the friendly matches, and the training sessions online
// (api.js). The tests use it, and whoever wants to try on a network of their own. DATA=folder keeps the accounts there, otherwise they go when it stops;
// GEMS=200 and COINS=50000 give them to every new account, to try the purchases; OFFER=1 puts something on offer for a week. PAY=prova sells for euros too, but only pretends: no money
// moves, and nothing leaves this computer (testbank.js); TILL=1 sells for them only what the shops of the apps will have. A folder where somebody has bought things that way is not opened without it: they were never paid.
// LIVE=file puts its numbers over the configuration, as the text in KV does on Cloudflare (live.js).
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { Api, house } from './api.js';
import { CONFIG } from './config.js';
import { Live } from './live.js';
import { porter } from './porter.js';
import { Room } from './room.js';
import { Folder, Memory } from './store.js';
import { CODE, PROTOCOL } from '../web/src/net.js';

/** The body of a request, or null if it is longer than it may be: what comes after that is not even kept. */
const read = (req, most) => new Promise((ok, no) => { const all = []; let n = 0; req.on('data', (b) => { n += b.length; if (n <= most) all.push(b); }); req.on('end', () => ok(n > most ? null : Buffer.concat(all).toString('utf8'))); req.on('error', no); });

/** training: { store, config, now, banks, extra }, for the tests: a store of their own, other numbers, a clock that they move, somebody who takes money. */
export function serve(port = 8787, { log = () => {}, delay = 0, room = () => new Room(), training = {} } = {}) {
  const rooms = new Map(), api = new Api({ store: new Memory(), config: CONFIG, log, ...training });
  const sessions = async (req, res) => {
    const a = await api.answer({ method: req.method, path: req.url.split('?')[0], origin: req.headers.origin || '', auth: req.headers.authorization || '', ip: req.socket.remoteAddress || '' }, () => read(req, api.C.body));
    const send = () => { res.writeHead(a.status, a.headers); res.end(a.text); }; if (delay) setTimeout(send, delay * 2); else send();
  };
  const other = async (req, res) => { const [path, ...q] = req.url.split('?'), a = await api.other({ method: req.method, path, query: q.join('?'), headers: { authorization: req.headers.authorization || '' } }, (most) => read(req, most)); if (!a) return false; res.writeHead(a.status, a.headers); res.end(a.text); return true; };
  const http = createServer(async (req, res) => { try { if (req.url.startsWith('/t/')) return await sessions(req, res); if (await other(req, res)) return; } catch { return res.destroy(); } res.writeHead(req.url === '/' ? 200 : 404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('OATH OF THE RING'); });
  const wss = new WebSocketServer({ server: http, maxPayload: 1024 });
  const doors = new Map(), ask = (ip, m) => { const { v, out } = porter(doors.get(ip), m, Date.now(), api.C.rate.rooms); if (v) doors.set(ip, v); else doors.delete(ip); return out; }; // as on Cloudflare (worker.js): a room wakes up for its first word, and its porter hears how long the fights have been
  wss.on('connection', (ws, req) => {
    const [path, q] = req.url.split('?'), code = path.match(/^\/r\/([A-Z]{6})$/)?.[1], say = (why) => { ws.send(JSON.stringify({ t: 'no', why })); ws.close(1000); }, url = new URLSearchParams(q), make = url.get('new') === '1', seat = !make && url.get('seat') === '1', ip = house(req.socket.remoteAddress);
    if (!code || !CODE.test(code) || !api.rates.ok(`r ${ip}`, api.C.rate.room, Date.now())) return ws.close(1008); if (url.get('v') !== String(PROTOCOL) && !seat) return say('version'); if (api.C.stop.online) return ws.close(1013);
    let R = rooms.get(code); const why = R ? R.shut(make, seat) : make ? (rooms.size >= 500 ? 'busy' : ask(ip, { op: 'open', code }).why) : 'none'; if (why) return say(why); if (!R) { rooms.set(code, (R = room())); Object.assign(R, { by: ip, bell: 0 }); log('room', code); }
    // delay: milliseconds added each way, to try a slow line at one's desk.
    const later = (f) => (delay ? setTimeout(f, delay) : f());
    const conn = { send: (m) => { const text = JSON.stringify(m); later(() => { if (ws.readyState === 1) ws.send(text); }); }, close: () => later(() => ws.close()) };
    ws.on('message', (data) => { let m = null; try { m = JSON.parse(data); } catch { /* counted with the others */ } later(() => R.message(conn, m, Date.now())); });
    ws.on('close', () => later(() => R.leave(conn, Date.now())));
    ws.on('error', () => {});
    R.knock(conn, Date.now(), make);
  });
  const clock = setInterval(() => { const now = Date.now(); for (const [code, R] of rooms) { if (R.state === 'playing') R.bell ||= now; R.tick(now); if (R.bell && (R.state !== 'playing' || R.empty)) { const { left } = ask(R.by, { op: 'used', code, s: (now - R.bell) / 1000 }); R.bell = 0; R.spent = left <= 0; } if (R.empty) { rooms.delete(code); ask(R.by, { op: 'close', code, s: 0 }); } } }, 8);
  return new Promise((ok) => http.listen(port, () => { log('listening on', http.address().port); ok({ port: http.address().port, rooms, api, close: () => { clearInterval(clock); for (const c of wss.clients) c.terminate(); wss.close(); http.close(); } }); }));
}

if (process.argv[1]?.endsWith('node.mjs')) {
  const { DATA, GEMS, COINS, ORIGINS, PAY, OFFER, TILL, LIVE } = process.env, n = (s, or) => Math.max(0, parseInt(s, 10) || 0) || or, now = Date.now(), store = DATA ? new Folder(DATA) : new Memory(), stop = (why) => { console.error(why); process.exit(1); };
  const config = { ...CONFIG, welcome: { gems: n(GEMS, CONFIG.welcome.gems), coins: n(COINS, CONFIG.welcome.coins) }, origins: [...CONFIG.origins, ...(ORIGINS ? ORIGINS.split(',') : [])], market: { ...CONFIG.market, offers: [...CONFIG.market.offers, ...(OFFER === '1' ? [{ id: 'prova', what: 'gloves', off: 30, from: now, to: now + 7 * 86400000 }] : [])] } };
  if (PAY && PAY !== 'prova') stop(`PAY=${PAY}: the only provider there is only pretends, and is called prova.`); const banks = {}, training = { config, store, banks }; let tell = null;
  if (PAY) { const { testbank } = await import('./testbank.js'); banks.prova = testbank({ tell: (text) => tell(text) }); config.trial = 'prova'; if (TILL === '1') config.strict = true; training.extra = ['testpay']; console.log('PAY=prova: the payments are a pretence, nobody is charged.'); }
  else if (DATA) for (const a of store.each()) if (a.orders?.some((x) => x.provider === 'prova')) stop(`${DATA} has orders that were only pretended (${a.id}): start it with PAY=prova, or with another folder.`);
  if (LIVE) { const over = new Live(config, null, { log: console.log }).put(readFileSync(LIVE, 'utf8')); if (over.bad) stop(`${LIVE} is not good.`); training.config = over.C; }
  const { api } = await serve(+process.argv[2] || 8787, { log: console.log, delay: +process.env.DELAY || 0, training }); tell = (text) => api.notice('prova', text).catch((e) => console.error('notice', e));
}
