// The rooms on a computer, over real sockets. It needs `npm install` in server/; without it the test is skipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newCode, PROTOCOL } from '../web/src/net.js';

const server = await import('../server/node.mjs').catch(() => null);
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

test('a room waits for its first words, the friend finds it, and it goes when it is left', { skip: !server && 'ws is not installed: npm install in server/' }, async () => {
  const S = await server.serve(0, { delay: 40 }), code = newCode(), open = [];
  const say = (msg) => new Promise((ok, no) => {
    const ws = new WebSocket(`ws://127.0.0.1:${S.port}/r/${code}?v=${PROTOCOL}${msg.create ? '&new=1' : ''}`); open.push(ws);
    ws.onopen = () => ws.send(JSON.stringify(msg)); ws.onmessage = (e) => ok(JSON.parse(e.data)); ws.onerror = () => no(new Error('no connection'));
  });
  try {
    const host = await say({ t: 'hello', v: PROTOCOL, create: true, boxer: 'p_nino', name: 'A' });
    assert.equal(host.t, 'hi'); assert.equal(host.seat, 'p');
    const guest = await say({ t: 'hello', v: PROTOCOL, create: false, boxer: 'p_nino', name: 'B' });
    assert.equal(guest.t, 'hi', guest.why); assert.equal(guest.seat, 'f');
    // A line that drops keeps its seat for whoever comes back; a room goes when both say they are leaving.
    open[1].close(); await pause(250);
    assert.equal(S.rooms.size, 1);
    open[0].send(JSON.stringify({ t: 'bye' })); await pause(250);
    assert.equal(S.rooms.size, 0);
  } finally { for (const ws of open) ws.close(); S.close(); }
});
