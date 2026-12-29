// One phone's picture of a fight between two people. My orders are played here at once and sent to the server; what the
// server answers is the truth, and whatever it has not played yet is played again on top of it. What a punch does is never
// worked out here: hits, blocks, falls and the result are the server's alone.
import { DT, Match } from './sim.js';
import { apply, carry, order, restore } from './net.js';
import { clamp } from './moves.js';

/** What of my own is seen and heard without waiting for the server: the beginnings of what I asked. */
const FORETOLD = new Set(['punch', 'dodge', 'special', 'finisher', 'tapped']);
const name = (ev, e) => `${ev}${e.n}/${e.i || 0}`; // a series is one order and several beginnings
/** What is said aloud as soon as it begins: a special move, a finishing one, the signature punch. */
const deed = (ev, e) => ev === 'special' || ev === 'finisher' || (ev === 'punch' && !!e.move && !e.i);
const WAITS = Math.round(0.34 / DT), SWELL = Math.round(1.2 / DT); // for so long an order can still begin (KEPT in sim.js, and a little more); and for so long the big sound of a finishing move or of the signature punch is heard. A call is over when the blow lands
const fine = (v) => Math.round(clamp(v, -1, 1) * 20) / 20;
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class NetMatch extends Match {
  /** me, them: the two boxers as net.fighter() makes them. seat: my corner on the server, 'p' or 'f'. send(message): to it. The dice are the server's: nothing is thrown here. */
  constructor({ me, them, seat, rounds, roundTime, send }) {
    super({ player: me.spec, rival: them, playerSouth: me.south, size: { p: me.size, f: them.size }, rounds, roundTime, remote: true });
    this.swapped = seat === 'f'; // both ends give the first word to the same boxer on the same tick
    this.send = send;
    this.n = 0;            // number of the last order given
    this.sent = [];        // orders that the server has not said it has played: { n, k (tick), c }
    this.shown = new Map(); // beginnings already seen here: which move each of them was
    this.told = new Map(); // the orders that have been told as a special move, and as which kind: 'punch', 'special' or 'finisher'
    this.deed = null;      // the last one told here: { n: its order, k: its name, move, until: when it has been said to the end (as age), on: whether it has begun, for all that is known, done: the server has said so, or it has been taken back }
    this.heard = [];       // what the server says has happened, waiting to be shown
    this.picture = null;   // the server's last state, as it travels
    this.known = 0;        // and its clock, in ticks
    this.want = { r: 0, f: 0 }; this.up = false; // where the thumb walks to, and whether it keeps the gloves up
    this.paused = false; this.replay = false;
    this.rtt = 0.12; this.margin = 4; this.drift = 0; this.beat = 0; this.age = 0; // age: how long this has been going on here, in ticks; the clock of the fight can be set back
  }

  // ---- what I ask -------------------------------------------------------------------------
  issue(c) {
    const n = ++this.n, k = this.ticks;
    this.sent.push({ n, k, c }); this.send({ t: 'c', n, k, c }); this.play(c, n);
  }
  /** An order of mine on this phone. */
  play(c, n) {
    switch (c.k) {
      case 'punch': case 'side': case 'pivot': case 'back': super.ask({ ...c, n }, this.p); break;
      case 'special': if (this.able(this.p)) super.ask({ k: 'special', n }, this.p); break;
      case 'guard': super.guard(c.on, c.low, this.p); break;
      case 'move': super.move(c.r, c.f, this.p); break;
      case 'tap': super.tap(c.side, this.p); break;
    }
  }
  ask(c, b = this.p) { if (b !== this.p) return super.ask(c, b); const o = this.phase === 'fight' && !this.paused && order(c); if (o) this.issue(o); }
  guard(on, low = false, b = this.p) { if (b !== this.p) return super.guard(on, low, b); this.up = !!on; if (!!on !== b.guardOn || (!!on && !!low) !== b.guardLow) this.issue({ k: 'guard', on: !!on, low: !!low }); }
  /** The thumb that walks moves all the time: its last word goes out thirty times a second, and at once when it lets go. */
  move(r, f, b = this.p) { if (b !== this.p) return super.move(r, f, b); this.want = { r: fine(r), f: fine(f) }; if (!this.want.r && !this.want.f) this.stride(); }
  stride() { const g = this.p.go, w = this.want; if (w.r !== g.r || w.f !== g.f) this.issue({ k: 'move', r: w.r, f: w.f }); if (this.p.guardOn && !this.up) this.issue({ k: 'guard', on: false, low: false }); } // gloves that nobody keeps up: the word that let them go was lost with the line, or belonged to the page of before
  tap(side, b = this.p) { if (b !== this.p) return super.tap(side, b); if ((side === 'L' || side === 'R') && !this.paused) this.issue({ k: 'tap', side }); }
  corner(choice) { if (this.phase === 'break') this.send({ t: 'corner', choice }); }

  // ---- time -------------------------------------------------------------------------------
  /** A beginning is told once: when the server has put me back before it, and it begins again a moment later, it has been told. A special move is told again all the same if it had been taken back, or if it is another one: then anew says as which kind it had been told. */
  emit(ev, data) {
    if (!FORETOLD.has(ev) || data.who !== 'p') return; const D = this.deed; if (D && D.n === data.n) D.on = true; if (this.replay) return;
    if (data.n !== undefined) {
      if (this.seen({ ev, ...data })) return; const k = name(ev, data), n = data.n; this.shown.set(k, data.move || '');
      if (deed(ev, data)) { if (D && D.n !== n && !D.on) this.unsay(D, this.events); data = { ...data, anew: this.told.get(n) }; this.told.set(n, ev); this.deed = { n, k, move: data.move || '', until: this.age + (ev === 'punch' ? Math.round(data.hit / DT) : SWELL), on: true, done: false }; } // one that was still waiting has left its place to this one
    }
    super.emit(ev, data);
  }
  /** A special move told here does not begin after all: whoever is saying it is told, before anything that comes later. */
  unsay(D, list) { if (D.done) return; D.done = true; list.push({ ev: 'unsaid', who: 'p', n: D.n, k: D.k, move: D.move }); }
  drain() { const out = this.heard.concat(super.drain()); this.heard = []; return out; }
  /** Whether a beginning of mine has been told here already. A special move that turns out to have been another one is told again: the truth is the server's. */
  seen(e) { const m = this.shown.get(name(e.ev, e)); return m !== undefined && (e.ev !== 'punch' || m === (e.move || '')); }
  /** The clock runs ahead of the server's by the time an order takes to reach it; a little more or less, a step at a time. */
  step() {
    this.age++; if (this.paused || (this.phase !== 'fight' && this.phase !== 'count')) return;
    if (this.drift && ++this.beat % 8 === 0) { if (this.drift < 0) { this.drift++; return; } this.drift--; this.forward(); }
    this.forward();
  }
  forward() { if (this.ticks % 4 === 0 && (this.phase === 'fight' || this.phase === 'count')) this.stride(); super.step(); }

  /** A message from the server: { s: what has changed in the state (all of it if `full`), ack: last order of mine it has
   *  played, slack: how early my orders arrive, ev }. */
  receive(msg) {
    const ev = msg.ev || [], D = this.deed, own = (e) => e.who === 'p' && e.n !== undefined; if (D && ev.some((e) => own(e) && e.n === D.n && FORETOLD.has(e.ev))) D.done = true;
    if (msg.full && this.picture) this.sent = []; // another line: what was on its way on the one that has fallen does not arrive any more
    if (msg.s) { this.picture = apply(msg.full ? null : this.picture, msg.s); this.correct(this.picture, msg.ack || 0, msg.slack); }
    for (const e of ev) if (!(own(e) && this.seen(e))) {
      const k = name(e.ev, e), i = own(e) ? this.heard.findIndex((x) => x.k === k && x.move === (e.move || '')) : -1; if (i >= 0) { this.heard.splice(i, 1); this.shown.set(k, e.move || ''); continue; } // taken back and begun after all before anybody has heard of it: nothing has happened
      this.heard.push(own(e) && deed(e.ev, e) ? { ...e, anew: this.told.get(e.n) } : e);
    }
  }
  correct(state, ack, slack) {
    const now = this.ticks, was = [this.p, this.f].map((b) => ({ x: b.x + (b.ex || 0), z: b.z + (b.ez || 0), yaw: b.yaw + (b.eyaw || 0), act: b.act }));
    restore(this, state);
    this.sent = this.sent.filter((o) => o.n > ack);
    if (slack !== undefined && slack !== null) this.margin = slack < 1 ? Math.min(40, this.margin + Math.min(6, 1 - slack)) : slack > 8 ? Math.max(2, this.margin - 1) : this.margin;
    const known = (this.known = this.ticks), ideal = known + Math.min(90, Math.round(this.rtt / DT) + this.margin), far = now < known || Math.abs(now - ideal) > 12;
    const until = far ? ideal : now; this.drift = far ? 0 : Math.trunc((ideal - now) / 2);
    // A special move that has been told here, and that the server has put back: whether it begins a moment later the rules say themselves, played ahead for as long as an order waits. If it does not, it is taken back now: the server's word would come when the call is over.
    const D = this.deed; if (D && !D.done && !(this.p.act && this.p.act.n === D.n)) { const o = this.sent.find((x) => x.n === D.n); D.on = false; this.ahead(Math.max(known, o ? o.k : 0) + WAITS); restore(this, state); if (!D.on) { if (this.age < D.until) { this.shown.delete(D.k); this.unsay(D, this.heard); } else D.done = true; } D.on = false; } // on: not yet, unless it begins in what follows
    this.ahead(until);
    // What the eye sees goes to the new place gently; a jump of half a metre or more is a new scene, not a correction.
    // A punch of mine that the server has not heard of yet has been thrown again just now: it is still the same one.
    [this.p, this.f].forEach((b, j) => {
      b.act = carry(was[j].act, b.act);
      const ex = was[j].x - b.x, ez = was[j].z - b.z, eyaw = turn(was[j].yaw - b.yaw), jump = Math.abs(ex) + Math.abs(ez) > 0.6 || Math.abs(eyaw) > 1.2;
      b.ex = jump ? 0 : ex; b.ez = jump ? 0 : ez; b.eyaw = jump ? 0 : eyaw;
    });
  }
  /** Plays on from the server's picture, with the orders that it has not played yet, each at its time. Nothing is told: it has been already, or it will be. */
  ahead(until) {
    this.replay = true;
    let i = 0; const due = () => { while (i < this.sent.length && this.sent[i].k <= this.ticks) { const o = this.sent[i++]; this.play(o.c, o.n); } };
    due();
    while (this.ticks < until && (this.phase === 'fight' || this.phase === 'count')) { super.step(); due(); }
    while (i < this.sent.length) { const o = this.sent[i++]; this.play(o.c, o.n); }
    this.replay = false;
  }
  smooth(dt) { const k = Math.exp(-14 * dt); for (const b of [this.p, this.f]) { b.ex = (b.ex || 0) * k; b.ez = (b.ez || 0) * k; b.eyaw = (b.eyaw || 0) * k; } }
}
