// Advertising: a short one after a fight, never during one, and videos that whoever wants can watch for Coins. Who shows them is a network, named in netcfg.js: with none, nothing of this exists.
// Whoever has bought «Senza pubblicità» has it on the online account; this device remembers it, so that it holds without a network too. Nothing here decides what a video is worth: the server does.
import { adsId } from './netcfg.js';
import { T } from './text.js';

export const EVERY = 180000; // ms from one advertisement to the next, at least
export const FIRST = 2; // fights on this device that are never followed by one
const KEPT = 'oath-ads', WAIT = 4000, LONGEST = 90000; // ms to wait for a network to show something, and for it to finish
const GOOGLE = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

/** Where the device remembers, or nowhere: where a site may keep nothing, even asking for it throws. */
const device = () => { try { return globalThis.localStorage; } catch { return null; } };
/** The answer of p, or `or` if it has not come in ms. */
const within = (p, ms, or) => new Promise((ok) => { const t = setTimeout(() => ok(or), ms), done = (v) => { clearTimeout(t); ok(v); }; p.then(done, () => done(or)); });

/**
 * A network: between({ start, end }) → 'shown' or 'none'; offer({ start, end }) → null, or a function, to be called from a tap, that says whether the video was watched to the end. start and end: the
 * game is silent while it is on the screen. warm(): get ready.
 */
export class Ads {
  constructor({ id = adsId(), store = device(), now = Date.now, online = () => globalThis.navigator?.onLine !== false, net = null, hush = () => {} } = {}) {
    Object.assign(this, { store, now, online, hush, net: id ? net || (id === 'prova' ? pretend() : adsense(id)) : null, pending: false, busy: false }); this.s = this.read();
  }
  get on() { return !!this.net; }
  read() { try { const s = JSON.parse(this.store.getItem(KEPT)); return { n: s.n | 0, at: +s.at || 0, off: !!s.off }; } catch { return { n: 0, at: 0, off: false }; } }
  keep() { try { this.store.setItem(KEPT, JSON.stringify(this.s)); } catch { /* private mode: remembered until the game is closed */ } }
  get removed() { return this.s.off; }
  /** What the online account says. */
  note(removed) { if (!!removed !== this.s.off) { this.s.off = !!removed; this.keep(); } }
  warm() { if (this.on && !this.s.off && this.online()) this.net.warm?.(); }
  /** A fight of one's own is over. */
  fought() { if (!this.on) return; this.s.n++; this.pending = true; this.keep(); }
  /** Whether one is to be shown now, before going on from the result. */
  get due() { const since = this.now() - this.s.at; return this.on && this.pending && !this.busy && !this.s.off && this.s.n > FIRST && (since >= EVERY || since < 0) && this.online(); }
  /** Silent while the network is on the screen, and again as before however it ends. */
  async quiet(f) { let on = false; const start = () => { on = true; this.hush(true); }, end = () => { if (on) { on = false; this.hush(false); } }; try { return await f({ start, end }); } finally { end(); } }
  /** Shows it, if it is due. It always comes back: a network that does not answer does not stop the game. */
  async show() {
    if (!this.due) return 'none'; this.pending = false; this.busy = true;
    try { const out = await this.quiet((h) => this.net.between(h)); if (out === 'shown') { this.s.at = this.now(); this.keep(); } return out; } catch { return 'none'; } finally { this.busy = false; }
  }
  /** A video for whoever wants one: also for who has no advertisements, that is another thing. */
  async offer() {
    if (!this.on || !this.online()) return null;
    try { let h = null; const hooks = { start: () => h?.start(), end: () => h?.end() }, play = await this.net.offer(hooks); return play && (() => this.quiet((x) => { h = x; return play(); })); } catch { return null; }
  }
}

/** For trying on a computer of one's own (?ads=prova): a card that says what it is, where the advertisement will go. second: ms, shorter in a test. */
export function pretend(doc = globalThis.document, second = 1000) {
  const card = (reward) => new Promise((done) => {
    const L = T.ads.trial, e = doc.createElement('div'); e.className = 'advert'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', L.title);
    e.innerHTML = `<p class="mark">${L.mark}</p><b>${L.title}</b><p>${reward ? L.reward : L.between}</p><button class="btn red big" data-ok disabled></button>${reward ? `<button class="btn ghost" data-no>${L.skip}</button>` : ''}`;
    const ok = e.querySelector('[data-ok]'), no = e.querySelector('[data-no]'); let left = reward ? 5 : 3, t = 0;
    const close = (v) => { clearInterval(t); e.remove(); done(v); }, tick = () => { ok.textContent = left > 0 ? L.wait(left) : L.close; ok.disabled = left > 0; if (left <= 0) { clearInterval(t); ok.focus(); } };
    ok.onclick = () => close(true); if (no) no.onclick = () => close(false); tick(); t = setInterval(() => { left--; tick(); }, second); doc.body.append(e);
  });
  return {
    async between({ start, end }) { start(); await card(false); end(); return 'shown'; },
    async offer({ start, end }) { return async () => { start(); const seen = await card(true); end(); return seen; }; },
  };
}

/** Google's Ad Placement API for games (AdSense). Written from what its documentation says and tried only against a stand-in: there is no account yet. */
export function adsense(id, win = globalThis.window, wait = WAIT) {
  let loading = null;
  const load = () => (loading ||= new Promise((ok) => {
    const s = win.document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = `${GOOGLE}?client=${encodeURIComponent(id)}`; s.setAttribute('data-ad-frequency-hint', `${EVERY / 1000}s`);
    s.onload = () => ok(true); s.onerror = () => { loading = null; s.remove(); ok(false); };
    win.adsbygoogle ||= []; win.adsbygoogle.push({ preloadAdBreaks: 'on', sound: 'on' }); win.document.head.append(s);
  }));
  const ready = () => within(load(), wait, false), ad = (o) => win.adsbygoogle.push(o);
  return {
    warm: () => { load(); },
    async between({ start, end }) {
      if (!(await ready())) return 'none';
      return new Promise((done) => {
        let shown = false, over = false, t = setTimeout(() => close(), wait);
        const close = () => { if (over) return; over = true; clearTimeout(t); if (shown) end(); done(shown ? 'shown' : 'none'); };
        ad({ type: 'next', name: 'after-fight', beforeAd: () => { shown = true; clearTimeout(t); t = setTimeout(close, LONGEST); start(); }, afterAd: close, adBreakDone: close });
      });
    },
    async offer({ start, end }) {
      if (!(await ready())) return null;
      return new Promise((have) => {
        let seen = false, on = false, finish = null, long = 0; const t = setTimeout(() => have(null), wait);
        const over = () => { clearTimeout(long); if (on) { on = false; end(); } finish?.(seen); finish = null; };
        ad({
          type: 'reward', name: 'coins',
          beforeReward: (showAd) => { clearTimeout(t); have(() => new Promise((done) => { finish = done; long = setTimeout(over, LONGEST); showAd(); })); },
          beforeAd: () => { on = true; start(); }, adViewed: () => { seen = true; }, adDismissed: () => { seen = false; }, afterAd: over,
          adBreakDone: () => { clearTimeout(t); have(null); over(); },
        });
      });
    },
  };
}
