// The bridge with the apps for iPhone and Android: the only file that knows about them. What the two sides say to each other is in docs/PONTE.md. In a browser there is no app on the other side: has() always says no, whoever
// asks is told 'unsupported', and the game goes on as it always has. Nothing here ever throws while the game is loading: the server too reads files that come through here.
const PATIENCE = 15000, LONG = { 'ads.show': 600000, 'ads.load': 60000, 'store.buy': 900000, 'store.restore': 180000, 'store.products': 30000, 'consent.gather': 600000, 'consent.options': 600000, 'app.share': 600000 }; // ms for an answer: longer where somebody is reading, watching or paying
const KEYS = ['token', 'receipts', 'owed'], TOLD = 'oath-keep', EARLY = 20;
const fault = (code, msg = '') => Object.assign(new Error(msg || code), { code });

export class Bridge {
  constructor(win = globalThis.window) {
    const h = win?.__oathHost, H = h && typeof h === 'object' ? h : null; Object.assign(this, { win, host: H, platform: H ? (H.platform === 'android' ? 'android' : 'ios') : 'web', caps: new Set(H?.v === 1 && Array.isArray(H.caps) ? H.caps : []), asked: new Map(), ears: {}, early: [], line: [], next: 1, open: false, told: {} });
    if (!H) return; try { this.told = JSON.parse(win.sessionStorage.getItem(TOLD)) || {}; } catch { /* nothing told since the app opened the page */ }
    const hear = (m) => this.take(m); try { win.__oathIn = hear; if (win.oathNative) win.oathNative.onmessage = (e) => hear(e.data); } catch { /* a page that may not: nobody will answer */ }
  }
  /** The game is running inside an app. */
  get inside() { return !!this.host; }
  /** Whether this app, as it has been built, can do a thing. */
  has(cap) { return this.caps.has(cap); }

  // ---- the envelope ------------------------------------------------------------------------------
  /** Puts a text on the way. Before app.hello, which is always the first thing that is said, it waits. */
  send(m) { if (!this.open) { this.line.push(m); return; } const t = JSON.stringify(m), W = this.win; try { if (W.oathNative) W.oathNative.postMessage(t); else W.webkit.messageHandlers.oath.postMessage(t); } catch { if (m.id) this.take({ v: 1, id: m.id, ok: false, e: { code: 'internal' } }); } }
  /** A question. The answer, or an error with its code: 'offline', 'nofill', 'busy', 'cancelled', 'consent', 'unavailable', 'unsupported', 'bad', 'timeout', 'internal'. An answer that comes after its time is dropped. */
  ask(op, a = {}, ms = LONG[op] || PATIENCE) {
    if (!this.inside) return Promise.reject(fault('unsupported')); const id = this.next++;
    return new Promise((ok, no) => { const t = setTimeout(() => { this.asked.delete(id); no(fault('timeout')); }, ms); t.unref?.(); this.asked.set(id, { ok, no, t }); this.send({ v: 1, id, op, a }); });
  }
  /** Something that needs no answer. */
  tell(op, a = {}) { if (this.inside) this.send({ v: 1, id: 0, op, a }); }
  /** Listens to an event. What had come before anybody listened is heard now. Gives back how to stop. */
  hear(ev, f) { const l = (this.ears[ev] ||= new Set()); l.add(f); const old = this.early.filter((m) => m.ev === ev); if (old.length) { this.early = this.early.filter((m) => m.ev !== ev); for (const m of old) this.call(f, m.d); } return () => l.delete(f); }
  call(f, d) { try { f(d); } catch (e) { console.error(e); } }
  /** What the app says: a text, or already an object. Whatever is not in the envelope is left where it is. */
  take(m) {
    try { if (typeof m === 'string') m = JSON.parse(m); } catch { return; } if (!m || typeof m !== 'object' || m.v !== 1) return;
    if (typeof m.ev === 'string') { const d = m.d && typeof m.d === 'object' ? m.d : {}, l = this.ears[m.ev]; if (l?.size) for (const f of [...l]) this.call(f, d); else { this.early.push({ ev: m.ev, d }); this.early.splice(0, this.early.length - EARLY); } return; }
    const q = this.asked.get(m.id); if (!q) return; this.asked.delete(m.id); clearTimeout(q.t); if (m.ok === true) q.ok(m.r && typeof m.r === 'object' ? m.r : {}); else q.no(fault(typeof m.e?.code === 'string' ? m.e.code : 'internal', String(m.e?.msg || '')));
  }
  /** The first thing that is said, once everybody is listening: only now the app lets go what it had kept waiting. */
  hello() { if (!this.inside || this.open) return Promise.resolve({}); const rest = this.line; this.line = []; this.open = true; const out = this.ask('app.hello').catch(() => ({})); for (const m of rest) this.send(m); return out; }

  // ---- the little things that a page cannot do as well ----------------------------------------------
  /** What the app keeps for the game in a safe place: the key of the account, the receipts, the video not yet paid. The app puts them in the page only when it opens it: after a reload what has been told since is newer. */
  kept(k) { const v = k in this.told ? this.told[k] : this.host?.keep?.[k]; return typeof v === 'string' ? v : ''; }
  keep(k, v) { if (!this.has('keep') || !KEYS.includes(k) || (v || '') === this.kept(k)) return; this.told[k] = v || null; try { this.win.sessionStorage.setItem(TOLD, JSON.stringify(this.told)); } catch { /* until the page is closed */ } this.tell('app.keep', { k, v: v || null }); }
  /** What the app says of the time before, once: the page has gone by itself while somebody was looking ('crash', 'memory', 'gone'), or ''. */
  get fell() { const H = this.host; return H?.v === 1 && ['crash', 'memory', 'gone'].includes(H.fell) ? H.fell : ''; }
  /** Starts again, with the career as it is now. */
  reload() { const again = () => this.win.location.reload(); if (!this.inside) return again(); this.ask('app.reload', {}, 3000).then(() => setTimeout(again, 3000), again); }
  /** An address, outside the game. */
  url(to) { if (!/^https:\/\//.test(to)) return; if (this.has('url')) this.tell('app.url', { url: to }); else this.win?.open?.(to, '_blank', 'noopener'); }
  /** Copies a text. False: it could not. */
  async copy(text) { try { if (this.has('copy')) await this.ask('app.copy', { text }); else await this.win.navigator.clipboard.writeText(text); return true; } catch { return false; } }
  /** Shares it: 'done', 'closed' when he has thought better of it, 'no' where nothing can share. what: { title, text, url }. */
  async share(what) {
    if (this.has('share')) try { return (await this.ask('app.share', what)).done ? 'done' : 'closed'; } catch (e) { return e.code === 'cancelled' ? 'closed' : 'no'; }
    const N = this.win?.navigator; if (!N?.share) return 'no'; try { await N.share(what); return 'done'; } catch (e) { return e?.name === 'AbortError' ? 'closed' : 'no'; }
  }
}

export const shell = new Bridge();
