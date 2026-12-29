// The room of one friendly match: it keeps the fight, the only true one, and talks to the two phones. It trusts nothing
// they send beyond the orders of their own boxer. Nothing here knows what carries the messages: Node and Cloudflare bring
// their own (node.mjs, worker.js). A connection is anything with send(object) and close().
import { DT, Match } from '../web/src/sim.js';
import { ajar, delta, feet, fighter, give, hearsay, known, mirror, mirrorEvent, order, PROTOCOL, SNAP_EVERY, snapshot, view } from '../web/src/net.js';

export const ROUNDS = 3, ROUND_TIME = 60;
const CORNER = 15000, LEAD = 60; // ms to choose in the corner, ticks an order may wait
// How long a phone may be missing in a fight, in ms: at a time, and in the whole of it. Every time counts for a second at least, or a line that comes and goes would hold the ring still for ever.
export const AT_ONCE = 10000, IN_ALL = 20000, LEAST = 1000;
// Outside a fight a phone may be away longer: whoever has made a room goes to another app to send the invitation. When the friend is there already he does not wait as long; and after a fight, a minute.
export const LOBBY = 600000, LOADING = 180000, PAUSE = 60000;
// Whoever connects has a few seconds to say who he is; and a room where nobody fights is closed after a quarter of an hour, whoever is in it.
const DOOR = 5000, FORGOTTEN = 900000, DOORS = 8;
// In a fight a phone says something at least once a second: after this long without a word its line is gone, whether the
// socket knows it or not, and nobody must be left to hit a boxer that cannot answer.
const SILENT = 3000;
const WORDS = 600; // messages outside a fight, from one fight to the next: each of them wakes the server
const DEAF = 300; // messages over the sixty a second that are only thrown away: they are paid for all the same, and after these the line is cut
const LONGEST = 1200000; // no fight lasts twenty minutes: a server that has forgotten one puts its room away then
const CHOICES = ['ice', 'water', 'grit'];
const SEATS = ['p', 'f'], other = (s) => (s === 'p' ? 'f' : 'p');
const clean = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const gearOf = (g) => (Array.isArray(g) ? g.filter((x) => typeof x === 'string' && /^[gtbkwma]_[a-z]{1,20}$/.test(x)).slice(0, 7) : []);
const dice = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const place = (who, conn, now) => ({ ...who, conn, tokens: 120, paced: now, words: 0, ready: false, again: false, choice: '', inbox: [], last: 0, ack: 0, slack: null, over: 0, lost: 0, why: '', out: 0, used: 0, heard: now, silent: false, seen: null });

export class Room {
  /** token(): a secret for one seat; seed(): a number for one fight, for the tests: without it every throw of the dice is a new one, and nobody can work out the next; rounds, roundTime: how long a fight is (the tests
   *  make it short). kept: what record() has said, for a server that begins again; now: its clock. */
  constructor({ token = () => crypto.randomUUID(), seed = null, rounds = ROUNDS, roundTime = ROUND_TIME, kept = null, now = 0 } = {}) {
    Object.assign(this, { token, seed, rounds, roundTime, seats: { p: null, f: null }, match: null, state: 'waiting', since: 0, at: 0, acc: 0, events: [], until: 0, both: 0, end: null, nth: 0, arena: 0, spent: false, door: new Map(), cut: new WeakSet() }); // cut: the connections that have been closed from here: what was still on its way is not listened to
    if (!kept) return;
    Object.assign(this, { state: kept.state, since: kept.since, end: kept.end, nth: kept.nth, arena: kept.arena, at: now }); for (const x of SEATS) if (kept.seats[x]) { const { ready, again, lost, ...who } = kept.seats[x]; this.seats[x] = Object.assign(place(who, null, now), { ready, again, lost: lost || now || 1, why: 'line' }); }
    if (this.state === 'playing') this.annul('server', now); // the fight was in the memory of a server that is no longer there: nobody has lost it
  }
  /** Nobody is here, at the door or expected back. As long as somebody is, tick() has to be called: often while the state is
   *  'playing', otherwise when next() says. */
  get empty() { return !this.door.size && !SEATS.some((s) => this.seats[s]); }
  /** What a server must remember to go on after a sleep, or after it has been put on again: who is in here and in what state, never the fight itself. null: nothing. */
  record() { if (!SEATS.some((x) => this.seats[x])) return null; const seats = {}; for (const x of SEATS) { const s = this.seats[x]; seats[x] = s && { boxer: s.boxer, name: s.name, gear: s.gear, token: s.token, ready: s.ready, again: s.again, lost: s.lost }; } return { state: this.state, since: this.since, end: this.end, nth: this.nth, arena: this.arena, seats }; }
  /** After a sleep: this connection was that seat's (its token), or somebody at the door. */
  rejoin(conn, { token = '', at = 0, make = false }) { const x = token && SEATS.find((k) => this.seats[k]?.token === token); if (x) Object.assign(this.seats[x], { conn, lost: 0 }); else this.door.set(conn, { at, make }); }
  /** The moment when something changes by itself, outside a fight. */
  next() {
    if (this.state === 'playing') return this.since + LONGEST; const l = [...this.door.values()].map((d) => d.at + DOOR); if (this.seats.p || this.seats.f) l.push(this.since + FORGOTTEN);
    for (const x of SEATS) if (this.seats[x]?.lost) l.push(this.seats[x].lost + this.grace); return l.length ? Math.min(...l) + 1 : 0;
  }
  /** How long a phone that has gone quiet is waited for, outside a fight. */
  get grace() { return this.state === 'over' ? PAUSE : this.state === 'loading' ? LOADING : LOBBY; }
  seatOf(conn) { return SEATS.find((s) => this.seats[s]?.conn === conn); }
  send(seat, msg) { try { this.seats[seat]?.conn?.send(msg); } catch { /* it has gone: leave() will say so */ } }

  // ---- coming and going ----------------------------------------------------------------------
  /** Why a connection cannot even come to the door: '' it can. make: it wants a room of its own; seat: it says that it has a place in here, and its first message will have to prove it. */
  shut(make, seat = false) { return make ? (this.empty ? '' : 'taken') : !this.seats.p ? 'none' : this.seats.f && !seat ? 'full' : ''; }
  /** A connection has been opened: whose it is, its first message will say. When there are too many the one that has been silent the longest goes: nobody keeps the door shut by standing in it, whoever comes back says at once who he is. */
  knock(conn, now, make = true) { if (this.door.size >= DOORS) this.refuse(this.door.keys().next().value, 'full'); this.door.set(conn, { at: now, make }); }
  refuse(conn, why) { this.door.delete(conn); this.cut.add(conn); try { if (why) conn.send({ t: 'no', why }); conn.close(); } catch { /* gone already */ } }
  message(conn, msg, now) {
    if (this.cut.has(conn)) return; const plain = !!msg && typeof msg === 'object', seat = this.seatOf(conn);
    if (!seat) return plain && msg.t === 'hello' ? this.hello(conn, msg, now) : this.refuse(conn); // at the door only one word is good
    const s = this.seats[seat];
    if (this.state !== 'playing' && ++s.words > WORDS) return this.quit(seat, now); // nobody has so much to say while he waits
    if (!this.pace(s, now)) { if (++s.over > DEAF) { s.over = 0; this.refuse(conn); this.leave(conn, now); } return; } // he may come back like anybody whose line has fallen, and it costs him the same
    if (!plain) return;
    s.heard = now;
    if (s.silent) this.back(seat, now); // it was only the line, and it is back
    switch (msg.t) {
      case 'ping': return this.send(seat, { t: 'pong', c: +msg.c || 0 });
      case 'p': return this.send(seat, { t: 'q' }); // the short knock of whoever waits: where the server sleeps, its answer comes without waking it (worker.js)
      case 'c': return this.command(seat, msg);
      case 'ready': s.ready = true; return this.begin(now);
      case 'corner': if (this.match?.phase === 'break' && CHOICES.includes(msg.choice)) { const first = !s.choice; s.choice = msg.choice; if (first) this.send(other(seat), { t: 'chose' }); this.corner(now); } return; // whoever has loaded the page again may choose again; it is told once
      case 'again': if (this.state === 'over' && !s.again) { s.again = true; this.send(other(seat), { t: 'again' }); if (SEATS.every((x) => this.seats[x]?.again)) { if (this.spent) this.close('spent'); else this.load(now); } } return;
      case 'away': return msg.on ? this.state === 'playing' && this.lose(seat, now, msg.why === 'load' ? 'load' : 'away') : s.lost || this.state !== 'playing' ? this.back(seat, now) : undefined; // whoever has never been away has nothing to come back from
      case 'bye': return this.quit(seat, now);
    }
  }
  /** No more than sixty messages a second from anybody, with room for a burst. */
  pace(s, now) { s.tokens = Math.min(120, s.tokens + ((now - s.paced) / 1000) * 60); s.paced = now; if (s.tokens < 1) return false; s.tokens--; return true; }
  hello(conn, m, now) {
    const no = (why) => this.refuse(conn, why), make = !!m.create && this.door.get(conn)?.make !== false; // who has not said it at the door does not make a room
    if (m.v !== PROTOCOL) return no('version');
    if (m.token) {
      const seat = SEATS.find((x) => this.seats[x]?.token === m.token);
      if (!seat) return no('none');
      const s = this.seats[seat], was = s.conn; this.door.delete(conn); s.conn = conn; s.seen = null; if (was) this.refuse(was, 'moved'); // the same place from another page: the last one that asks has it
      if (m.load) Object.assign(s, { last: 0, ack: 0, slack: null, inbox: [] }); // a page that has been loaded again counts its orders from one
      this.send(seat, { t: 'hi', seat, token: s.token }); if (this.state !== 'waiting') this.send(seat, this.setup(seat, true)); if (this.state === 'over') this.send(seat, { ...this.told(seat), late: true }); const o = this.seats[other(seat)]; if (o?.again) this.send(seat, { t: 'again' }); if (o?.choice && this.match?.phase === 'break') this.send(seat, { t: 'chose' }); if (!o && this.nth) this.send(seat, { t: 'gone', wait: true }); // what the other one has said or done meanwhile
      if (m.load && this.state === 'playing') { s.heard = now; s.silent = false; this.lose(seat, now, 'load'); this.flush(); return this.tell(seat); } // he is here, and he has to put the fight together again: it goes on when he says that he sees it
      return this.back(seat, now, true);
    }
    const boxer = String(m.boxer || '');
    if (!known(boxer)) return no('bad');
    const free = !this.seats.p ? 'p' : !this.seats.f ? 'f' : null;
    if (make && free !== 'p') return no('taken');
    if (!make && !this.seats.p) return no('none');
    if (!free) return no('full');
    this.door.delete(conn); if (free === 'p') this.since = now;
    this.seats[free] = place({ boxer, name: clean(m.name), gear: gearOf(m.gear), token: this.token() }, conn, now);
    this.send(free, { t: 'hi', seat: free, token: this.seats[free].token });
    if (free === 'f') this.load(now);
  }
  who(seat) { const s = this.seats[seat]; return { boxer: s.boxer, name: s.name, gear: s.gear }; }
  setup(seat, resume = false) { return { t: 'go', seat, resume, n: this.nth, arena: this.arena, rounds: this.rounds, roundTime: this.roundTime, me: this.who(seat), foe: this.who(other(seat)), ...(resume && this.state === 'over' && { over: true }) }; }
  /** Both are here: a new fight is prepared, and it starts when both phones have it on their screens. */
  load(now) {
    this.state = 'loading'; this.nth++; this.match = this.end = null; this.events = []; this.since = this.at = now; this.acc = this.both = 0; this.arena = Math.floor(dice() * 1000);
    for (const seat of SEATS) { const s = this.seats[seat]; Object.assign(s, { ready: false, again: false, choice: '', inbox: [], last: 0, ack: 0, slack: null, up: -99, taps: 6, tapAt: 0, lost: s.conn ? 0 : now || 1, why: 'line', over: 0, out: 0, used: 0, words: 0, silent: false, seen: null }); this.send(seat, this.setup(seat)); } // whoever is away gets the whole time again, from the moment there is a fight to come back to
    for (const seat of SEATS) if (this.seats[seat].lost) this.tell(other(seat));
  }
  /** The two boxers in the ring. It is built at the bell: until then there is nothing that a server which falls asleep could forget. */
  ring() {
    const a = fighter(this.seats.p.boxer), b = fighter(this.seats.f.boxer);
    this.match = new Match({ player: a.spec, rival: b, playerSouth: a.south, size: { p: a.size, f: b.size }, seed: this.seed ? this.seed() : 1, rounds: this.rounds, roundTime: this.roundTime }); if (!this.seed) this.match.rnd = dice;
    this.match.stand(2.9 * (a.size + b.size) / 2); return this.match;
  }
  begin(now) {
    if (this.state !== 'loading' || this.paused || !SEATS.every((s) => this.seats[s]?.ready)) return;
    this.ring().start(); this.state = 'playing'; this.since = this.at = now; this.acc = 0; this.events.push(...this.match.drain()); this.flush();
    for (const seat of SEATS) this.seats[seat].heard = now;
  }

  // ---- orders --------------------------------------------------------------------------------
  command(seat, msg) {
    const s = this.seats[seat], m = this.match, c = order(msg.c);
    if (!m || !c || !Number.isInteger(msg.n) || msg.n <= s.last) return;
    s.last = msg.n;
    if (this.paused) { if (c.k === 'guard') { give(m, m[seat], c, msg.n); m[seat].guardT = 9; } s.ack = msg.n; return; } // nothing is done while the ring stands still; but gloves that go up or down then stay as they are, and turn no punch aside
    if (this.state !== 'playing' || (m.phase !== 'fight' && m.phase !== 'count')) { give(m, m[seat], c, msg.n); s.ack = msg.n; return; }
    const k = Number.isInteger(msg.k) ? msg.k : m.ticks;
    s.slack = Math.max(-LEAD, Math.min(LEAD, k - m.ticks));
    // Never in the past, never far ahead, and never before an order given earlier.
    s.inbox.push({ at: Math.max(Math.min(Math.max(k, m.ticks), m.ticks + LEAD), s.inbox.at(-1)?.at || 0), n: msg.n, c });
  }

  // ---- time ----------------------------------------------------------------------------------
  get paused() { return SEATS.some((s) => this.seats[s]?.lost); }
  tick(now) {
    for (const [conn, d] of this.door) if (now - d.at > DOOR) this.refuse(conn);
    if (this.state !== 'playing') {
      if (now - this.since > FORGOTTEN) return this.close('late');
      for (const seat of SEATS) { const s = this.seats[seat]; if (s?.lost && now - s.lost > this.grace) { this.drop(seat, now); break; } } return void (this.at = now);
    }
    const m = this.match, gone = Math.max(0, now - this.at); if (now - this.since > LONGEST) return this.annul('server', now);
    for (const seat of SEATS) { const s = this.seats[seat]; if (!s.lost && now - s.heard > SILENT) { this.lose(seat, now, 'line'); s.silent = true; } }
    if (this.paused) { this.at = now; if (m.phase === 'break') this.until += gone; return this.missing(gone, now); } // the seconds of the corner stand still too, and no more than that
    if (m.phase === 'break') { if (now > this.until) this.corner(now, true); return void (this.at = now); }
    this.acc += Math.min(0.25, gone / 1000); this.at = now;
    while (this.acc >= DT && this.state === 'playing' && (m.phase === 'fight' || m.phase === 'count')) { this.acc -= DT; this.advance(now); }
  }
  /** Somebody is missing, for so many ms more. While the other one waits for him his time runs; when nobody is here it does not run for either, and in the end nobody has won. */
  missing(ms, now) {
    if (SEATS.every((x) => this.seats[x].lost)) { if ((this.both += ms) > (SEATS.some((x) => this.seats[x].why === 'load') ? IN_ALL : AT_ONCE)) this.annul('both', now); return; }
    const seat = SEATS.find((x) => this.seats[x].lost), s = this.seats[seat]; s.out += ms; s.used += ms; if (this.left(seat) < 0) this.forfeit(seat, s.used > IN_ALL ? 'all' : 'away', now);
  }
  /** What is left to whoever is missing, in ms: of the whole fight, and of this time. He who is putting the fight together again is here already: only the first counts. */
  left(seat) { const s = this.seats[seat], all = IN_ALL - s.used; return s.why === 'load' ? all : Math.min(all, AT_ONCE - s.out); }
  advance(now) {
    const m = this.match;
    for (const seat of SEATS) { const s = this.seats[seat]; while (s.inbox.length && s.inbox[0].at <= m.ticks) { const o = s.inbox.shift(), b = m[seat], was = b.guardT; s.ack = o.n; if (o.c.k === 'tap' && !this.thumb(s, m.ticks)) continue; give(m, b, o.c, o.n); if (o.c.k === 'guard' && b.guardOn && b.guardT < was && b.guardT === 0) { if (m.ticks - (s.up ?? -99) < 42) b.guardT = 9; else s.up = m.ticks; } } }
    m.step();
    const ev = m.drain(); this.events.push(...ev);
    if (m.phase === 'break') { this.until = now + CORNER; for (const seat of SEATS) { const s = this.seats[seat]; s.choice = ''; for (const o of s.inbox.splice(0)) s.ack = o.n; } }
    if (m.phase === 'over') this.over('', now);
    if (ev.length || (m.phase !== 'fight' && m.phase !== 'count') || m.ticks % SNAP_EVERY === 0) this.flush();
  }
  /** Two thumbs, fifteen taps a second, with room for a handful that a bad line has kept back: more than that is not a person. */
  thumb(s, now) { s.taps = Math.min(6, (s.taps ?? 6) + (now - (s.tapAt ?? now)) * 0.125); s.tapAt = now; if (s.taps < 1) return false; s.taps--; return true; }
  corner(now, late = false) {
    const m = this.match; if (m.phase !== 'break') return;
    if (!late && !SEATS.every((s) => this.seats[s]?.choice)) return;
    if (this.paused) return;
    m.corner(this.seats.p.choice || 'water', this.seats.f.choice || 'water');
    this.events.push(...m.drain()); this.at = now; this.acc = 0; this.flush();
  }
  /** The picture of the fight, to each from his own corner and with no more of the other than he can see, and what has happened since the last one. left: to whoever is back, the ms that remain in the corner. */
  flush() {
    const m = this.match, snap = snapshot(m), ev = this.events.splice(0);
    for (const seat of SEATS) {
      const s = this.seats[seat]; if (!s?.conn) continue;
      const own = seat === 'p', now = view(own ? snap : mirror(snap), feet(m, m[other(seat)]), ajar(m[seat])), full = !s.seen;
      this.send(seat, { t: 's', s: delta(s.seen, now), ...(full ? { full, ...(m.phase === 'break' && { left: Math.max(0, this.until - this.at) }) } : {}), ack: s.ack, slack: s.slack, ev: (own ? ev : ev.map(mirrorEvent)).map(hearsay).filter(Boolean) }); s.slack = null; s.seen = now;
    }
  }

  // ---- trouble -------------------------------------------------------------------------------
  /** A phone has gone quiet: the fight waits for it a while. why: 'line' nobody hears it, 'away' it has gone behind another app, 'load' it is back and puts the fight together. */
  lose(seat, now, why = 'line') {
    const s = this.seats[seat]; if (!s) return; if (s.lost && s.why === why) return;
    if (!s.lost) { s.lost = now || 1; s.out = this.both = 0; } else if (s.why === 'load') s.out = 0; s.why = why; this.tell(other(seat)); // he had come back, and has gone again
  }
  /** What a phone must know of the other one: that it is missing, how long it may be, now and in the whole fight; or that it is here, and then what is left of the corner, which has stood still. */
  tell(seat) { const o = this.seats[other(seat)]; if (!o) return; const play = this.state === 'playing'; this.send(seat, o.lost ? { t: 'wait', on: true, why: o.why, ms: Math.max(0, play ? this.left(other(seat)) : this.grace), ...(play && { all: Math.max(0, IN_ALL - o.used) }) } : { t: 'wait', on: false, ...(play && this.match.phase === 'break' && { left: Math.max(0, this.until - this.at) }) }); }
  /** Whoever comes back is told how the other one is, and what is left of the corner. fresh: on another line, also when nobody had noticed that the one before was down: meanwhile the other one may have gone, or have come back, and nobody could tell him. Two friends on the same network fall together. */
  back(seat, now, fresh = false) {
    const s = this.seats[seat]; if (!s) return; const was = s.lost, play = this.state === 'playing';
    s.lost = 0; s.silent = false; s.heard = now; if (was) { this.at = now; this.acc = 0; } // only a ring that stood still begins to count again from here: nobody slows it down by saying that he is back
    if (was) { if (play) s.used += Math.max(0, LEAST - s.out); this.tell(other(seat)); if (play) this.send(seat, { t: 'back', all: Math.max(0, IN_ALL - s.used) }); } if (was || fresh || this.paused) this.tell(seat);
    if (play && s.used > IN_ALL) return this.forfeit(seat, 'all', now); if (this.match && play) this.flush();
    this.begin(now);
  }
  /** The socket has closed: the seat is kept for a while, in case it was only the line. Who means to leave says `bye`. */
  leave(conn, now) {
    this.door.delete(conn);
    const seat = this.seatOf(conn); if (!seat) return;
    this.seats[seat].conn = null; this.lose(seat, now, 'line');
  }
  quit(seat, now) {
    if (this.state === 'playing') return this.forfeit(seat, 'left', now);
    this.drop(seat, now);
  }
  /** Outside a fight: a guest who leaves before it begins frees his corner for another; otherwise the room closes. */
  drop(seat, now) {
    const mine = this.seats[seat]?.conn, his = this.seats[other(seat)]?.conn, waits = seat === 'f' && this.state !== 'over';
    this.seats[seat] = null; this.send(other(seat), { t: 'gone', wait: waits });
    if (!waits) { this.seats[other(seat)] = null; if (his) this.refuse(his); } else this.since = now;
    this.state = 'waiting'; this.match = this.end = null;
    if (mine) this.refuse(mine);
  }
  /** Everybody out. why: what they are told. */
  close(why) {
    for (const seat of SEATS) { const s = this.seats[seat]; this.seats[seat] = null; if (s?.conn) this.refuse(s.conn, why); }
    this.state = 'waiting'; this.match = this.end = null;
  }
  /** The fight is over: what each of them is told of it, also if he comes back later. why: '' in the ring; 'left' one has walked out, 'away' or 'all' he has been missing too long; 'both' nobody was here any more; 'server' this one has begun again. */
  over(why, now) {
    const m = this.match, r = m?.result || { winner: null, how: 'NULLO', round: 0, time: 0, totals: null }, of = (b) => (b ? { landed: b.stat.landed, dodged: b.stat.dodged, parried: b.stat.parried, best: b.stat.best, downs: b.downs } : null);
    this.state = 'over'; this.since = now; this.end = { r, why, p: of(m?.p), f: of(m?.f) }; for (const x of SEATS) { const s = this.seats[x]; if (s) { s.words = 0; if (s.lost) s.lost = now || 1; } this.send(x, this.told(x)); }
  }
  told(seat) { const { r, why, p, f } = this.end, own = seat === 'p'; return { t: 'end', why, r: own ? r : mirrorEvent({ ...r, ev: 'over' }), me: own ? p : f, foe: own ? f : p }; }
  /** Whoever does not come back, or walks out, has lost: the other one is told, and there is nothing left to do here. */
  forfeit(seat, why, now) {
    const m = this.match;
    m.finish(other(seat), 'ABBANDONO'); this.events.push(...m.drain());
    this.over(why, now); this.seats[seat].lost = 0; this.flush(); this.drop(seat, now);
  }
  /** Nobody has won and nobody has lost. The places are kept: whoever comes back finds it written, and they can begin again. */
  annul(why, now) { const m = this.match; if (m) { m.finish(null, 'NULLO'); this.events.push(...m.drain()); } this.over(why, now); if (m) this.flush(); }
}
