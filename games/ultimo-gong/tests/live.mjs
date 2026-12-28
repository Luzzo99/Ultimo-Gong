// Two players over real sockets against a running server, in real time: `node tests/live.mjs [address] [seconds]`.
// It says how long an order takes to come back, how fast the server's clock goes, and whether a phone that drops can return.
import { NetMatch } from '../web/src/netmatch.js';
import { fighter, newCode, PROTOCOL } from '../web/src/net.js';
import { DT } from '../web/src/sim.js';
import { scrapper } from './duel.mjs';

export async function live({ url = 'ws://127.0.0.1:8787', seconds = 20, drop = true, log = console.log } = {}) {
  const code = newCode(), t0 = Date.now(), R = { rtts: [], snaps: 0, hits: 0, errors: [], over: null, ticks: [], dropped: false, returned: false };
  const phone = (i, hello = {}) => new Promise((ready, fail) => {
    const ws = new WebSocket(`${url}/r/${code}?v=${PROTOCOL}${hello.token ? '&seat=1' : i === 0 ? '&new=1' : ''}`), P = { i, ws, match: hello.match || null, token: '', tapped: false };
    P.send = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
    ws.onopen = () => P.send({ t: 'hello', v: PROTOCOL, create: i === 0 && !hello.token, boxer: ['gru', 'p_nino'][i], name: `Prova ${i + 1}`, ...(hello.token ? { token: hello.token } : {}) });
    ws.onerror = () => fail(new Error('no connection to ' + url));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'no') return fail(new Error('refused: ' + m.why));
      if (m.t === 'hi') { P.token = m.token; ready(P); }
      if (m.t === 'go') { if (!(m.resume && P.match)) { P.match = new NetMatch({ me: fighter(m.me.boxer), them: fighter(m.foe.boxer), seat: m.seat, rounds: m.rounds, roundTime: m.roundTime, send: P.send }); P.send({ t: 'ready' }); } P.send({ t: 'ping', c: Date.now() }); }
      if (m.t === 's' && P.match) { P.match.receive(m); if (i === 0) { R.snaps++; if (P.match.phase === 'fight') R.ticks.push([Date.now(), P.match.ticks]); } }
      if (m.t === 'pong') { const rtt = Date.now() - m.c; R.rtts.push(rtt); if (P.match) P.match.rtt = P.pinged ? P.match.rtt * 0.8 + rtt / 5000 : rtt / 1000; P.pinged = true; }
      if (m.t === 'wait' && P.match) P.match.paused = m.on;
    };
  });
  const a = await phone(0), phones = [a, await phone(1)], bots = [scrapper(1), scrapper(2)];
  const T = { now: 0 };
  let beat = 0, last = Date.now(), acc = 0;
  await new Promise((done) => {
    const clock = setInterval(() => {
      const now = Date.now(); acc += Math.min(0.25, (now - last) / 1000); last = now; T.now = now;
      while (acc >= DT) {
        acc -= DT; beat++;
        for (const P of phones) {
          if (!P.match) continue;
          if (beat % 120 === 0) P.send({ t: 'ping', c: Date.now() });
          bots[P.i](P, T); P.match.step(); P.match.smooth(DT);
          for (const e of P.match.drain()) { if (P.i === 0 && e.ev === 'hit') R.hits++; if (P.i === 0 && e.ev === 'over') R.over = e; }
        }
      }
      // Half way through, the guest's socket dies and comes back with its token.
      if (drop && !R.dropped && now - t0 > (seconds / 2) * 1000 && !R.over) {
        R.dropped = true; const b = phones[1]; b.ws.close();
        setTimeout(() => phone(1, { token: b.token, match: b.match }).then((b2) => { phones[1] = b2; R.returned = true; }, (e) => R.errors.push(e.message)), 1200);
      }
      if (now - t0 > seconds * 1000 || R.over) { clearInterval(clock); done(); }
    }, 4);
  });
  await new Promise((r) => setTimeout(r, 400));
  const m = a.match, b = phones[1].match;
  R.host = { hp: +m.p.hp.toFixed(1), foe: +m.f.hp.toFixed(1), phase: m.phase, round: m.round }; R.guest = { hp: +b.p.hp.toFixed(1), foe: +b.f.hp.toFixed(1), phase: b.phase };
  // How fast the server's clock ran, between the first and the last picture of the fight.
  const [first, end] = [R.ticks[0], R.ticks.at(-1)];
  R.rate = first && end ? (end[1] - first[1]) * DT / ((end[0] - first[0]) / 1000) : 0;
  const rtts = R.rtts.slice().sort((x, y) => x - y);
  log(`server ${url} · room ${code} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  log(`round trip ${rtts[rtts.length >> 1]} ms (worst ${rtts.at(-1)}) · pictures ${R.snaps} · punches landed ${R.hits} · clock of the fight ×${R.rate.toFixed(2)}${drop ? ` · dropped and back: ${R.returned ? 'yes' : 'no'}` : ''}`);
  log(`host ${JSON.stringify(R.host)}  guest ${JSON.stringify(R.guest)}${R.over ? `  over: ${R.over.winner} ${R.over.how}` : ''}`);
  for (const P of phones) P.ws.close();
  return R;
}

if (process.argv[1]?.endsWith('live.mjs')) live({ url: process.argv[2] || 'ws://127.0.0.1:8787', seconds: +process.argv[3] || 20 }).then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); });
