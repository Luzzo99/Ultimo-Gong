// The line to the room of a friendly match: it opens, says who is calling, knocks every second to measure the way, and
// comes back by itself when a phone loses it for a moment. What is said on it is between friend.js and server/room.js.
import { PROTOCOL } from './net.js';

const EVERY = 250, KNOCK = 1000, SILENCE = 4000, AGAIN = 1000, TRIES = 30, KEPT = 5; // ms, ms, ms, ms, times, times
/** The time there and back that is typical of the last knocks: one that arrived late because this phone was busy (a fight
 *  being put together) does not count. */
export const typical = (samples) => [...samples].sort((a, b) => a - b)[(samples.length - 1) >> 1];

export class Line {
  /** url: the server; code: the room; hello: { create, boxer, name, gear }; token: of the place he already has in there. on(message): all that the server says;
   *  end(why): the line is gone and will not come back; cut(on): gone for a moment (true), or back (false). */
  constructor({ url, code, hello, token = '', on, end, cut = () => {}, socket = (u) => new WebSocket(u), now = () => performance.now() }) {
    Object.assign(this, { url, code, hello, on, end, cut, socket, now });
    this.ws = null; this.token = token; this.seated = false; this.rtt = null; this.samples = []; this.done = false; this.tries = 0; this.broken = false;
    this.heard = this.knocked = this.tried = this.beaten = now();
    this.open();
    this.timer = setInterval(() => this.beat(), EVERY);
  }
  open() {
    this.tried = this.now();
    let ws;
    try { ws = this.socket(`${this.url.replace(/\/$/, '')}/r/${this.code}`); } catch { return this.drop(); }
    this.ws = ws; this.heard = this.now();
    ws.onopen = () => { if (ws === this.ws) this.send({ t: 'hello', v: PROTOCOL, ...(this.token ? { token: this.token, boxer: this.hello.boxer } : this.hello) }); };
    ws.onmessage = (e) => { if (ws !== this.ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } this.hear(m); };
    ws.onclose = ws.onerror = () => { if (ws === this.ws) this.drop(); };
  }
  send(msg) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(msg)); }
  hear(m) {
    this.heard = this.now();
    if (m.t === 'no') return this.finish(m.why === 'none' && this.token ? 'lost' : m.why);
    if (m.t === 'hi') { this.token = m.token; this.seated = true; this.tries = 0; if (this.broken) { this.broken = false; this.cut(false); } this.knock(); }
    if (m.t === 'pong') { this.samples = [...this.samples.slice(1 - KEPT), Math.max(0, (this.now() - m.c) / 1000)]; this.rtt = typical(this.samples); }
    this.on(m);
  }
  knock() { this.knocked = this.now(); this.send({ t: 'ping', c: this.knocked }); }
  /** The way is measured afresh, three knocks in a row: what was measured while a fight was being put together is worth
   *  nothing. */
  measure() { this.samples = []; this.knock(); for (const ms of [120, 240]) setTimeout(() => { if (!this.done) this.knock(); }, ms); }
  /** The socket is gone, or has said nothing for too long. */
  drop() {
    const ws = this.ws; this.ws = null;
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* closed already */ } }
    if (this.done) return;
    if (!this.seated) return this.finish('unreachable'); // never got in
    if (!this.broken) { this.broken = true; this.cut(true); }
  }
  beat() {
    if (this.done) return;
    const t = this.now(), slept = t - this.beaten > 2000; this.beaten = t;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (slept) this.heard = t; // the page has just woken up: the socket may still be good
    if (this.ws) {
      if (t - this.heard > SILENCE) return this.drop();
      if (this.token && t - this.knocked >= KNOCK) this.knock();
    } else if (t - this.tried >= AGAIN) {
      if (this.tries++ >= TRIES) return this.finish('lost');
      this.open();
    }
  }
  /** Leaves on purpose: the server frees the place at once. */
  close() { if (this.done) return; this.send({ t: 'bye' }); this.stop(); }
  stop() { this.done = true; clearInterval(this.timer); const ws = this.ws; this.ws = null; if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* closed already */ } } }
  finish(why) { if (this.done) return; this.stop(); this.end(why); }
}
