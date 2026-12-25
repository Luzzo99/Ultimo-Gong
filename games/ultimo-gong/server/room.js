// The room of one friendly match: it keeps the fight, the only true one, and talks to the two phones. It trusts nothing
// they send beyond the orders of their own boxer. Nothing here knows what carries the messages: Node and Cloudflare bring
// their own (node.mjs, worker.js). A connection is anything with send(object) and close().
import { DT, Match } from '../web/src/sim.js';
import { delta, fighter, give, known, mirror, mirrorEvent, order, PROTOCOL, SNAP_EVERY, snapshot } from '../web/src/net.js';

export const ROUNDS = 3, ROUND_TIME = 60;
const COME_BACK = 10000, CORNER = 15000, LEAD = 60; // ms to return in a fight, ms to choose in the corner, ticks an order may wait
// Outside a fight a phone may be away longer: whoever has made a room goes to another app to send the invitation.
const LOBBY = 180000, PAUSE = 60000;
// Whoever connects has a few seconds to say who he is; and a room where nobody fights is closed after a quarter of an hour,
// or a page left open and forgotten would keep the server at work for days.
const DOOR = 10000, FORGOTTEN = 900000;
// In a fight a phone says something at least once a second: after this long without a word its line is gone, whether the
// socket knows it or not, and nobody must be left to hit a boxer that cannot answer.
const SILENT = 3000;
const CHOICES = ['ice', 'water', 'grit'];
const SEATS = ['p', 'f'], other = (s) => (s === 'p' ? 'f' : 'p');
const clean = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const gearOf = (g) => (Array.isArray(g) ? g.filter((x) => typeof x === 'string' && /^[gtbkwma]_[a-z]{1,20}$/.test(x)).slice(0, 7) : []);

export class Room {
  /** token(): a secret for one seat; seed(): a number for one fight; rounds, roundTime: how long a fight is (the tests
   *  make it short). */
  constructor({ token = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), seed = () => (Math.random() * 1e9) | 0, rounds = ROUNDS, roundTime = ROUND_TIME } = {}) {
    Object.assign(this, { token, seed, rounds, roundTime, seats: { p: null, f: null }, match: null, state: 'waiting', since: 0, at: 0, acc: 0, events: [], until: 0, door: new Map() });
  }
  /** Nobody is here, at the door or expected back. As long as somebody is, tick() has to be called: often while the state is
   *  'playing', once a second otherwise. */
  get empty() { return !this.door.size && !SEATS.some((s) => this.seats[s]); }
  /** How long a phone that has gone quiet is waited for. */
  get grace() { return this.state === 'playing' ? COME_BACK : this.state === 'over' ? PAUSE : LOBBY; }
  seatOf(conn) { return SEATS.find((s) => this.seats[s]?.conn === conn); }
  send(seat, msg) { try { this.seats[seat]?.conn?.send(msg); } catch { /* it has gone: leave() will say so */ } }

  // ---- coming and going ----------------------------------------------------------------------
  /** A connection has been opened: whose it is, its first message will say. */
  knock(conn, now) { this.door.set(conn, now); }
  refuse(conn, why) { this.door.delete(conn); try { if (why) conn.send({ t: 'no', why }); conn.close(); } catch { /* gone already */ } }
  message(conn, msg, now) {
    if (!msg || typeof msg !== 'object') return;
    const seat = this.seatOf(conn);
    if (!seat) return msg.t === 'hello' ? this.hello(conn, msg, now) : undefined;
    const s = this.seats[seat];
    if (!this.pace(s, now)) return;
    s.heard = now;
    if (s.silent) this.back(seat, now); // it was only the line, and it is back
    switch (msg.t) {
      case 'ping': return this.send(seat, { t: 'pong', c: +msg.c || 0 });
      case 'c': return this.command(seat, msg);
      case 'ready': s.ready = true; return this.begin(now);
      case 'corner': if (this.match?.phase === 'break' && CHOICES.includes(msg.choice)) { s.choice = msg.choice; this.send(other(seat), { t: 'chose' }); this.corner(now); } return;
      case 'again': if (this.state === 'over') { s.again = true; this.send(other(seat), { t: 'again' }); if (SEATS.every((x) => this.seats[x]?.again)) this.load(now); } return;
      case 'away': return msg.on ? this.state === 'playing' && this.lose(seat, now) : this.back(seat, now);
      case 'bye': return this.quit(seat);
    }
  }
  /** No more than sixty messages a second from anybody, with room for a burst. */
  pace(s, now) { s.tokens = Math.min(120, s.tokens + ((now - s.paced) / 1000) * 60); s.paced = now; if (s.tokens < 1) return false; s.tokens--; return true; }
  hello(conn, m, now) {
    const no = (why) => this.refuse(conn, why);
    if (m.v !== PROTOCOL) return no('version');
    if (m.token) {
      const seat = SEATS.find((x) => this.seats[x]?.token === m.token);
      if (!seat) return no('none');
      const s = this.seats[seat]; try { s.conn?.close(); } catch { /* the old one */ }
      this.door.delete(conn); s.conn = conn; s.seen = null; this.send(seat, { t: 'hi', seat, token: s.token });
      if (this.match) this.send(seat, this.setup(seat, true));
      return this.back(seat, now);
    }
    const boxer = String(m.boxer || '');
    if (!known(boxer)) return no('bad');
    const free = !this.seats.p ? 'p' : !this.seats.f ? 'f' : null;
    if (m.create && free !== 'p') return no('taken');
    if (!m.create && !this.seats.p) return no('none');
    if (!free) return no('full');
    this.door.delete(conn); if (free === 'p') this.since = now;
    this.seats[free] = { conn, boxer, name: clean(m.name), gear: gearOf(m.gear), token: this.token(), tokens: 120, paced: now, ready: false, again: false, choice: '', inbox: [], last: 0, ack: 0, slack: null, lost: 0, heard: now, silent: false };
    this.send(free, { t: 'hi', seat: free, token: this.seats[free].token });
    if (free === 'f') this.load(now);
  }
  who(seat) { const s = this.seats[seat]; return { boxer: s.boxer, name: s.name, gear: s.gear }; }
  setup(seat, resume = false) { return { t: 'go', seat, resume, seed: this.seedNow, rounds: this.rounds, roundTime: this.roundTime, me: this.who(seat), foe: this.who(other(seat)) }; }
  /** Both are here: a new fight is prepared, and it starts when both phones have it on their screens. */
  load(now) {
    const a = fighter(this.seats.p.boxer), b = fighter(this.seats.f.boxer);
    this.seedNow = this.seed();
    this.match = new Match({ player: a.spec, rival: b, playerSouth: a.south, size: { p: a.size, f: b.size }, seed: this.seedNow, rounds: this.rounds, roundTime: this.roundTime });
    this.match.stand(2.9 * (a.size + b.size) / 2);
    this.state = 'loading'; this.events = []; this.since = this.at = now; this.acc = 0;
    for (const seat of SEATS) { const s = this.seats[seat]; Object.assign(s, { ready: false, again: false, choice: '', inbox: [], last: 0, ack: 0, slack: null, lost: s.conn ? 0 : now || 1, silent: false, seen: null }); this.send(seat, this.setup(seat)); } // whoever is away gets the whole time again, from the moment there is a fight to come back to
    for (const seat of SEATS) if (this.seats[seat].lost) this.send(other(seat), { t: 'wait', on: true, ms: this.grace });
  }
  begin(now) {
    if (this.state !== 'loading' || this.paused || !SEATS.every((s) => this.seats[s]?.ready)) return;
    this.match.start(); this.state = 'playing'; this.at = now; this.acc = 0; this.events.push(...this.match.drain()); this.flush();
    for (const seat of SEATS) this.seats[seat].heard = now;
  }

  // ---- orders --------------------------------------------------------------------------------
  command(seat, msg) {
    const s = this.seats[seat], m = this.match, c = order(msg.c);
    if (!m || !c || !Number.isInteger(msg.n) || msg.n <= s.last) return;
    s.last = msg.n;
    if (this.paused) { s.ack = msg.n; return; }
    if (this.state !== 'playing' || (m.phase !== 'fight' && m.phase !== 'count')) { give(m, m[seat], c, msg.n); s.ack = msg.n; return; }
    const k = Number.isInteger(msg.k) ? msg.k : m.ticks;
    s.slack = Math.max(-LEAD, Math.min(LEAD, k - m.ticks));
    // Never in the past, never far ahead, and never before an order given earlier.
    s.inbox.push({ at: Math.max(Math.min(Math.max(k, m.ticks), m.ticks + LEAD), s.inbox.at(-1)?.at || 0), n: msg.n, c });
  }

  // ---- time ----------------------------------------------------------------------------------
  get paused() { return SEATS.some((s) => this.seats[s]?.lost); }
  tick(now) {
    for (const [conn, at] of this.door) if (now - at > DOOR) this.refuse(conn);
    if (this.state !== 'playing' && now - this.since > FORGOTTEN) return this.close('late');
    if (this.state === 'playing') for (const seat of SEATS) { const s = this.seats[seat]; if (s && !s.lost && now - s.heard > SILENT) { this.lose(seat, now); s.silent = true; } }
    for (const seat of SEATS) { const s = this.seats[seat]; if (s?.lost && now - s.lost > this.grace) return this.state === 'playing' ? this.forfeit(seat) : this.drop(seat); }
    const m = this.match;
    if (this.state !== 'playing' || !m) return void (this.at = now);
    if (m.phase === 'break') { if (now > this.until) this.corner(now, true); return void (this.at = now); }
    if (this.paused) return void (this.at = now);
    this.acc += Math.min(0.25, Math.max(0, (now - this.at) / 1000)); this.at = now;
    while (this.acc >= DT && this.state === 'playing' && (m.phase === 'fight' || m.phase === 'count')) { this.acc -= DT; this.advance(now); }
  }
  advance(now) {
    const m = this.match;
    for (const seat of SEATS) { const s = this.seats[seat]; while (s.inbox.length && s.inbox[0].at <= m.ticks) { const o = s.inbox.shift(); give(m, m[seat], o.c, o.n); s.ack = o.n; } }
    m.step();
    const ev = m.drain(); this.events.push(...ev);
    if (m.phase === 'break') { this.until = now + CORNER; for (const seat of SEATS) { const s = this.seats[seat]; s.choice = ''; for (const o of s.inbox.splice(0)) s.ack = o.n; } }
    if (m.phase === 'over') { this.state = 'over'; this.since = now; }
    if (ev.length || (m.phase !== 'fight' && m.phase !== 'count') || m.ticks % SNAP_EVERY === 0) this.flush();
  }
  corner(now, late = false) {
    const m = this.match; if (m.phase !== 'break') return;
    if (!late && !SEATS.every((s) => this.seats[s]?.choice)) return;
    if (this.paused) return;
    m.corner(this.seats.p.choice || 'water', this.seats.f.choice || 'water');
    this.events.push(...m.drain()); this.at = now; this.acc = 0; this.flush();
  }
  /** The picture of the fight, to each from his own corner, with what has happened since the last one. */
  flush() {
    const m = this.match, snap = snapshot(m), ev = this.events.splice(0);
    for (const seat of SEATS) {
      const s = this.seats[seat]; if (!s?.conn) continue;
      const own = seat === 'p', now = own ? snap : mirror(snap), full = !s.seen;
      this.send(seat, { t: 's', s: delta(s.seen, now), ...(full ? { full } : {}), ack: s.ack, slack: s.slack, ev: own ? ev : ev.map(mirrorEvent) }); s.slack = null; s.seen = now;
    }
  }

  // ---- trouble -------------------------------------------------------------------------------
  /** A phone has gone quiet: the fight waits for it a while. */
  lose(seat, now) {
    const s = this.seats[seat]; if (!s || s.lost) return;
    s.lost = now || 1; this.send(other(seat), { t: 'wait', on: true, ms: this.grace });
  }
  back(seat, now) {
    const s = this.seats[seat]; if (!s) return;
    s.lost = 0; s.silent = false; s.heard = now; this.at = now; this.acc = 0;
    if (!this.paused) this.send(other(seat), { t: 'wait', on: false });
    if (this.match) this.flush();
    if (this.match?.phase === 'break') this.until = now + CORNER;
    this.begin(now);
  }
  /** The socket has closed: the seat is kept for a while, in case it was only the line. Who means to leave says `bye`. */
  leave(conn, now) {
    this.door.delete(conn);
    const seat = this.seatOf(conn); if (!seat) return;
    this.seats[seat].conn = null; this.lose(seat, now);
  }
  quit(seat) {
    if (this.state === 'playing') return this.forfeit(seat);
    this.drop(seat);
  }
  /** Outside a fight: a guest who leaves before it begins frees his corner for another; otherwise the room closes. */
  drop(seat) {
    const mine = this.seats[seat]?.conn, waits = seat === 'f' && this.state !== 'over';
    this.seats[seat] = null; this.send(other(seat), { t: 'gone', wait: waits });
    if (!waits) { const o = this.seats[other(seat)]; this.seats[other(seat)] = null; try { o?.conn?.close(); } catch { /* gone */ } }
    this.state = 'waiting'; this.match = null;
    try { mine?.close(); } catch { /* gone */ }
  }
  /** Everybody out. why: what they are told. */
  close(why) {
    for (const seat of SEATS) { const s = this.seats[seat]; this.seats[seat] = null; if (s?.conn) this.refuse(s.conn, why); }
    this.state = 'waiting'; this.match = null;
  }
  /** Whoever does not come back, or walks out, has lost: the other one is told, and there is nothing left to do here. */
  forfeit(seat) {
    const m = this.match;
    m.finish(other(seat), 'ABBANDONO'); this.events.push(...m.drain());
    this.state = 'over'; this.seats[seat].lost = 0; this.flush(); this.drop(seat);
  }
}
