// Two phones and a room on one table: messages take their time between them, and everything runs on a clock of its own.
import { Room } from '../server/room.js';
import { NetMatch } from '../web/src/netmatch.js';
import { fighter, PROTOCOL } from '../web/src/net.js';
import { DT, rng } from '../web/src/sim.js';

/** A line with a delay: what is put in comes out later, in the same order, as text (nothing is shared by accident). stall: [every, for], in ms: now and then nothing comes through for a while, and then everything at once. */
const line = (delay, jitter, r, stall) => {
  const q = []; let last = 0, next = stall ? stall[0] : Infinity;
  return { put: (now, msg) => { if (now > next) { last = Math.max(last, now + stall[1] * (0.5 + r())); next = last + stall[0] * (0.5 + r()); } last = Math.max(last, now + delay + jitter * r()); q.push({ at: last, text: JSON.stringify(msg) }); }, due: (now) => { const out = []; while (q.length && q[0].at <= now) out.push(JSON.parse(q.shift().text)); return out; } };
};

export function table({ delay = 40, jitter = 0, stall = null, seed = 1, boxers = ['p_nino', 'p_nino'], room = new Room({ seed: () => seed, token: (() => { let n = 0; return () => 't' + ++n; })() }) } = {}) {
  const r = rng(seed * 31 + 7), T = { room, now: 0, phones: [] };
  T.phone = (i, hello = {}) => {
    const up = line(delay, jitter, r, stall), down = line(delay, jitter, r, stall);
    const P = { i, up, down, got: [], events: [], match: null, open: true, online: true, ready: true, beat: 0 };
    P.conn = { send: (m) => down.put(T.now, m), close: () => { P.open = false; } };
    P.send = (m) => { if (P.online) up.put(T.now, m); };
    P.send({ t: 'hello', v: PROTOCOL, create: i === 0, boxer: boxers[i], name: `Telefono ${i + 1}`, ...hello });
    P.receive = (m) => {
      P.got.push(m);
      if (m.t === 'hi') { P.seat = m.seat; P.token = m.token; }
      if (m.t === 'go' && !(m.resume && P.match)) {
        P.match = new NetMatch({ me: fighter(m.me.boxer), them: fighter(m.foe.boxer), seat: m.seat, rounds: m.rounds, roundTime: m.roundTime, send: P.send });
        P.events = [];
        P.send({ t: 'ping', c: T.now }); // how far the server is, before anything has to be timed
        if (P.ready) P.send({ t: 'ready' });
      }
      if (m.t === 's' && P.match) P.match.receive(m);
      if (m.t === 'pong' && P.match) { const rtt = (T.now - m.c) / 1000; P.match.rtt = P.pinged ? P.match.rtt * 0.8 + rtt * 0.2 : rtt; P.pinged = true; }
      if (m.t === 'wait' && P.match) P.match.paused = m.on;
    };
    T.phones[i] = P; return P;
  };
  /** One step of the clock: 1/120 s. bots(phone) plays for each. */
  T.step = (bots) => {
    T.now += DT * 1000;
    for (const P of T.phones) {
      if (!P) continue;
      for (const m of P.up.due(T.now)) room.message(P.conn, m, T.now);
      for (const m of P.down.due(T.now)) if (P.online) P.receive(m);
    }
    room.tick(T.now);
    for (const P of T.phones) {
      if (!P?.match || !P.online) continue;
      if (++P.beat % 120 === 0) P.send({ t: 'ping', c: T.now });
      if (bots) bots(P, T);
      P.match.step();
      P.match.smooth(DT);
      for (const e of P.match.drain()) P.events.push({ ...e, at: T.now });
    }
  };
  T.run = (seconds, bots, stop) => { for (let i = 0; i < seconds / DT; i++) { T.step(bots); if (stop?.(T)) return true; } return false; };
  return T;
}

/** Plays a phone with random orders, at the rhythm of somebody who is trying. */
export function scrapper(seed) {
  const r = rng(seed); let next = 0, hold = 0;
  return (P, T) => {
    const m = P.match, p = m.p;
    if (m.phase === 'break') { if (!P.chose) { P.chose = true; m.corner(['ice', 'water', 'grit'][Math.floor(r() * 3)]); } return; }
    P.chose = false;
    if (m.phase === 'count') { if (m.count?.who === 'p' && T.now > next) { next = T.now + 160; m.tap((P.tapped = !P.tapped) ? 'L' : 'R'); } return; }
    if (m.phase !== 'fight') return;
    if (hold && T.now > hold) { hold = 0; m.guard(false); }
    const d = m.gap;
    m.move(r() < 0.02 ? r() * 2 - 1 : p.go.r, d > 1.35 ? 1 : d < 1.05 ? -0.5 : 0);
    if (T.now < next) return;
    next = T.now + 250 + r() * 450;
    const x = r();
    if (x < 0.62) m.punch(['straight', 'straight', 'hook', 'upper', 'body'][Math.floor(r() * 5)], r() < 0.5 ? 'L' : 'R');
    else if (x < 0.72) { m.guard(true, r() < 0.3); hold = T.now + 300 + r() * 500; }
    else if (x < 0.90) m.evade(r() < 0.5 ? -1 : 1);
    else if (x < 0.95) m.back();
    else if (p.grit >= 100) m.special();
    else m.pivot(r() < 0.5 ? -1 : 1);
  };
}
