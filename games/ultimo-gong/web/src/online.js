// The line to the room of a friendly match: it opens, says who is calling, knocks every second to measure the way, and
// comes back by itself when a phone loses it for a moment. What is said on it is between friend.js and server/room.js.
import { PROTOCOL } from './net.js';

const EVERY = 250, KNOCK = 1000, SILENCE = 4000, AGAIN = 1000, TRIES = 30, KEPT = 5; // ms, ms, ms, ms, times, times
// While somebody waits for a friend, or reads how it has ended, nothing has to be measured: a short knock now and then, always the same, that the server answers in its sleep; and a line that has fallen is looked for with patience.
const CALM = { knock: 5000, silence: 12500, again: 5000, tries: 140 }, PATIENCE = 20000;
const CROWD = new Set(['full', 'busy', 'tries']); // said to whoever has a place already, it only means that there are too many at the door: he knocks again
/** The time there and back that is typical of the last knocks: one that arrived late because this phone was busy (a fight
 *  being put together) does not count. */
export const typical = (samples) => [...samples].sort((a, b) => a - b)[(samples.length - 1) >> 1];

export class Line {
  /** url: the server; code: the room; hello: { create, boxer, name, gear }; token: of the place he already has in there; load: he comes back to a fight that he does not have on his screen yet. on(message): all that the server says;
   *  end(why): the line is gone and will not come back; cut(on): gone for a moment (true), or back (false). quick: a fight is on, or about to be. */
  constructor({ url, code, hello, token = '', load = false, on, end, cut = () => {}, socket = (u) => new WebSocket(u), now = () => performance.now() }) {
    Object.assign(this, { url, code, hello, load, on, end, cut, socket, now }); this.quick = load;
    this.ws = null; this.token = token; this.seated = false; this.rtt = null; this.samples = []; this.done = false; this.tries = 0; this.broken = false;
    this.heard = this.knocked = this.tried = this.beaten = this.born = now();
    this.open();
    this.timer = setInterval(() => this.beat(), EVERY);
  }
  open() {
    this.tried = this.now();
    let ws;
    try { ws = this.socket(`${this.url.replace(/\/$/, '')}/r/${this.code}?v=${PROTOCOL}${this.token ? '&seat=1' : this.hello.create ? '&new=1' : ''}`); } catch { return this.drop(); }
    this.ws = ws; this.heard = this.now();
    ws.onopen = () => { if (ws === this.ws) this.send({ t: 'hello', v: PROTOCOL, ...(this.token ? { token: this.token, ...(this.load && { load: true }) } : this.hello) }); };
    ws.onmessage = (e) => { if (ws !== this.ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } this.hear(m); };
    ws.onclose = ws.onerror = () => { if (ws === this.ws) this.drop(); };
  }
  send(msg) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(msg)); }
  hear(m) {
    this.heard = this.now();
    if (m.t === 'no') return this.token && CROWD.has(m.why) ? this.drop() : this.finish(m.why === 'none' && this.token ? 'lost' : m.why);
    if (m.t === 'hi') { this.token = m.token; this.seated = true; this.tries = 0; if (this.broken) { this.broken = false; this.cut(false); } this.knock(); }
    if (m.t === 'pong') { this.samples = [...this.samples.slice(1 - KEPT), Math.max(0, (this.now() - m.c) / 1000)]; this.rtt = typical(this.samples); }
    this.on(m);
  }
  knock() { this.knocked = this.now(); this.send(this.quick || !this.samples.length ? { t: 'ping', c: this.knocked } : { t: 'p' }); }
  /** A fight begins, or is over: how often it knocks, and how soon it worries. */
  pace(quick) { if (quick === this.quick) return; this.quick = quick; this.heard = this.now(); if (quick) this.knock(); }
  /** The way is measured afresh, three knocks in a row: what was measured while a fight was being put together is worth
   *  nothing. */
  measure() { this.samples = []; this.knock(); for (const ms of [120, 240]) setTimeout(() => { if (!this.done) this.knock(); }, ms); }
  /** The socket is gone, or has said nothing for too long. */
  drop() {
    const ws = this.ws; this.ws = null;
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* closed already */ } }
    if (this.done) return;
    if (!this.seated) { if (!this.load || this.now() - this.born > PATIENCE) this.finish('unreachable'); return; } // never got in; if a fight is waiting for him, he tries again as long as it may be waiting
    if (!this.broken) { this.broken = true; this.cut(true); }
  }
  beat() {
    if (this.done) return;
    const t = this.now(), slept = t - this.beaten > 2000, C = this.quick ? { knock: KNOCK, silence: SILENCE, again: AGAIN, tries: TRIES } : CALM; this.beaten = t;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (slept) this.heard = t; // the page has just woken up: the socket may still be good
    if (this.ws) {
      if (t - this.heard > C.silence) return this.drop();
      if (this.token && t - this.knocked >= C.knock) this.knock();
    } else if (t - this.tried >= (this.tries < 10 ? AGAIN : C.again)) {
      if (this.tries++ >= C.tries) return this.finish('lost');
      this.open();
    }
  }
  /** Leaves on purpose: the server frees the place at once. */
  close() { if (this.done) return; this.send({ t: 'bye' }); this.stop(); }
  stop() { this.done = true; clearInterval(this.timer); const ws = this.ws; this.ws = null; if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* closed already */ } } }
  finish(why) { if (this.done) return; this.stop(); this.end(why); }
}
