// Advertising: a short one on the way back from a fight, never during one nor before one, videos that whoever wants can watch, and in the apps a strip under a few pages that stand still. Who shows them is a network: the one of
// the app, where there is an app, or the one named in netcfg.js; with none, nothing of this exists. Whoever has bought «Senza pubblicità» has it on the online account; this device remembers it, so that it holds without a
// network too. Nothing here decides what a video is worth: the server does. What the server says of the advertisements themselves (remote.js) can only make them rarer than the numbers written here.
import { shell } from './bridge.js';
import { adsId } from './netcfg.js';
import { T } from './text.js';

export const EVERY = 180000; // ms from one advertisement to the next, at least
export const FIRST = 2; // fights on this device that are never followed by one
export const DAY = 20; // in one day, at most
const KEPT = 'oath-ads', WAIT = 4000, BRIEF = 900, LONGEST = 90000; // ms to wait for a network to have something, with nobody looking; for it to begin, once he has touched the button; for it to finish
const GOOGLE = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

/** Where the device remembers, or nowhere: where a site may keep nothing, even asking for it throws. */
const device = () => { try { return globalThis.localStorage; } catch { return null; } };
/** The answer of p, or `or` if it has not come in ms. */
const within = (p, ms, or) => new Promise((ok) => { const t = setTimeout(() => ok(or), ms), done = (v) => { clearTimeout(t); ok(v); }; p.then(done, () => done(or)); });

/** Whether the way back from this result is a place for one: not in the middle of a cup, not when a belt, a cup, a crown, a new zone or a season has just been won, or a new chapter begins. o: what the career has made of the fight. */
export const plain = (o) => !!o && !(o.more || o.title || o.crown || o.world || o.legend || o.badge || o.chapter || o.circuit || o.zones?.length || (o.win && ['cup', 'title', 'defence', 'legend'].includes(o.stop?.kind)));
/** The network of this device: the app's own, if it has one; inside an app never the one of the web, that is not for apps. */
const network = (id) => (shell.inside ? (shell.has('ads') ? inApp(shell) : null) : !id ? null : id === 'prova' ? pretend() : adsense(id));

/**
 * A network: between({ start, end }) → 'shown' or 'none', at once if it has nothing ready; offer({ start, end }) → null, or a function, to be called from a tap, that says whether the video was watched to the end. start and
 * end: the game is silent, and draws nothing, while it is on the screen. warm({ inter, reward }): get ready. has(): one is ready now; without it nothing is due, so that nobody ever waits for one. asks: the function of offer() wants
 * to know first what the server calls that video, { user, data }; null from it: nothing was shown.
 */
export class Ads {
  constructor({ id = adsId(), store = device(), now = Date.now, online = () => globalThis.navigator?.onLine !== false, net = null, hush = () => {}, member = () => false } = {}) {
    Object.assign(this, { store, now, online, hush, member, net: net && id ? net : network(id), pending: false, busy: false, hushed: false, barred: false, most: { on: true, first: FIRST, every: EVERY, day: DAY, reward: true } }); this.s = this.read();
  }
  /** barred: nobody is to see any here, whatever the network: whoever is under fourteen. */
  get on() { return !!this.net && !this.barred && this.most.on; }
  get asks() { return !!this.net?.asks; }
  /** What the server would like: taken only where it is stricter than the numbers above. */
  limit({ on = true, first = 0, every = 0, day = DAY, reward = true } = {}) { this.most = { on: on !== false, first: Math.max(FIRST, first), every: Math.max(EVERY, every), day: Math.min(DAY, day), reward: reward !== false }; }
  read() { try { const s = JSON.parse(this.store.getItem(KEPT)), d = Array.isArray(s.day) ? s.day.map(Number) : []; return { n: s.n | 0, at: +s.at || 0, off: !!s.off, told: !!s.told, ...(d.length === 2 && d.every(Number.isFinite) && { day: d }) }; } catch { return { n: 0, at: 0, off: false, told: false }; } }
  /** How many have been shown today. */
  get today() { const d = this.s.day; return d && d[0] === Math.floor(this.now() / 86400000) ? d[1] : 0; }
  keep() { try { this.store.setItem(KEPT, JSON.stringify(this.s)); } catch { /* private mode: remembered until the game is closed */ } }
  get removed() { return this.s.off; }
  /** He has an account, and it has not said yet on this device whether he has paid for none: the app has kept his key, and what this page remembered is gone. */
  get unsure() { return !this.s.told && this.member(); }
  /** None that comes by itself. */
  get spared() { return this.s.off || this.unsure; }
  /** What the online account says. */
  note(removed) { if (!!removed !== this.s.off || !this.s.told) { this.s.off = !!removed; this.s.told = true; this.keep(); } }
  /** Gets ready what may be shown soon, and nothing else. */
  warm() { if (!this.on || !this.online()) return; const inter = !this.spared && this.s.n >= this.most.first - 1; if (inter || this.asks) this.net.warm?.({ inter, reward: this.most.reward }); }
  /** A fight of one's own is over. */
  fought() { if (!this.on) return; this.s.n++; this.pending = true; this.keep(); }
  /** Whether one is to be shown now, before going on from the result. */
  get due() { const since = this.now() - this.s.at, M = this.most; return this.on && this.pending && !this.busy && !this.spared && this.s.n > M.first && (since >= M.every || since < 0) && this.today < M.day && this.online() && (this.net.has?.() ?? true); }
  /** Silent while the network is on the screen, and again as before however it ends. */
  async quiet(f) { let on = false; const start = () => { on = this.hushed = true; this.hush(true); }, end = () => { if (on) { on = this.hushed = false; this.hush(false); } }; try { return await f({ start, end }); } finally { end(); } }
  /** Shows it, if it is due. It always comes back: a network that does not answer does not stop the game. */
  async show() {
    if (!this.due) return 'none'; this.pending = false; this.busy = true;
    try { const out = await this.quiet((h) => this.net.between(h)); if (out === 'shown') { this.s.day = [Math.floor(this.now() / 86400000), this.today + 1]; this.s.at = this.now(); this.keep(); } return out; } catch { return 'none'; } finally { this.busy = false; }
  }
  /** A video for whoever wants one: also for who has no advertisements, that is another thing. One at a time, like the others. */
  async offer() {
    if (!this.on || !this.most.reward || !this.online()) return null;
    try {
      let h = null; const hooks = { start: () => h?.start(), end: () => h?.end() }, play = await this.net.offer(hooks); if (!play) return null;
      return async (...a) => { if (this.busy) return null; this.busy = true; try { return await this.quiet((x) => { h = x; return play(...a); }); } finally { this.busy = false; } };
    } catch { return null; }
  }
  /** offer() waits a few seconds, and no more. A video that was still on its way: true when it has come, false when none is coming. Nothing is asked for here. */
  async late() { try { return !!(await this.net.late?.()); } catch { return false; } }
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
  let loading = null, here = false;
  const load = () => (loading ||= new Promise((ok) => {
    const s = win.document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = `${GOOGLE}?client=${encodeURIComponent(id)}`; s.setAttribute('data-ad-frequency-hint', `${EVERY / 1000}s`);
    s.onload = () => { here = true; ok(true); }; s.onerror = () => { loading = null; s.remove(); ok(false); };
    win.adsbygoogle ||= []; win.adsbygoogle.push({ preloadAdBreaks: 'on', sound: 'on' }); win.document.head.append(s);
  }));
  const ready = () => within(load(), wait, false), ad = (o) => win.adsbygoogle.push(o);
  return {
    warm: () => { load(); }, has: () => here,
    async between({ start, end }) {
      if (!(await ready())) return 'none';
      return new Promise((done) => {
        let shown = false, over = false, t = setTimeout(() => close(), Math.min(wait, BRIEF));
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

/**
 * The advertisements of the app (AdMob), through the bridge. start(age): only after the consent, and only then anything is asked for. fresh: the choices have changed, and what was got ready before them is thrown away, here and in the app. Everything is made ready beforehand: a tap never waits for the network. ready(kind) is
 * called when one has come. After a no it asks again later and later, never by itself: only when somebody passes by.
 */
export function inApp(bridge, { now = Date.now, wait = WAIT } = {}) {
  const has = { inter: false, reward: false }, asked = {}, next = { inter: 0, reward: 0 }, no = { inter: 0, reward: 0 }, net = { asks: true, started: false, ready: () => {} };
  const set = (k, v) => { const was = has[k]; has[k] = v; if (v) { no[k] = next[k] = 0; if (!was) net.ready(k); } };
  const load = (k) => { if (!net.started || has[k] || now() < next[k]) return Promise.resolve(has[k]); return (asked[k] ||= bridge.ask('ads.load', { kind: k }).then((r) => set(k, r.ready === true), () => {}).then(() => { asked[k] = null; if (!has[k]) next[k] = now() + Math.min(600000, 20000 * 2 ** no[k]++); return has[k]; })); };
  const show = async (kind, { start, end }, more = {}) => { has[kind] = false; start(); try { return await bridge.ask('ads.show', { kind, ...more }); } finally { end(); load(kind); } };
  bridge.hear('ads.state', (d) => { if (d.kind in has) set(d.kind, d.ready === true); });
  return Object.assign(net, {
    has: () => net.started && has.inter,
    async start(age, fresh = false) { if (fresh) for (const k in has) { has[k] = false; next[k] = no[k] = 0; } try { net.started = (await bridge.ask('ads.start', { age, ...(fresh && { fresh }) })).ready === true; } catch { /* no consent, or no network: the next time that the game is opened */ } return net.started; },
    stop() { net.started = false; },
    warm({ inter = true, reward = true } = {}) { if (inter) load('inter'); if (reward) load('reward'); },
    late: () => net.started && asked.reward,
    async between(h) { if (!net.started || !has.inter) { load('inter'); return 'none'; } return (await show('inter', h)).shown === true ? 'shown' : 'none'; },
    async offer(h) { if (!net.started || !(has.reward || (await within(load('reward'), wait, false)))) return null; return async ({ user = '', data = '' } = {}) => { if (!has.reward) return null; let r; try { r = await show('reward', h, { ...(user && { user }), ...(data && { data }) }); } catch { return null; } return r.shown === true ? r.earned === true : null; }; },
  });
}

/** The pages under which the strip may stay: lists and texts that stand still, with nothing to be touched near the edge. Everywhere else there is none. */
export const QUIET = ['roster', 'book', 'rank', 'how', 'credits', 'market_bag'];
const SOON = 400, ROOM = 12; // ms on a page before it comes, so that whoever is only passing by does not meet it; px between it and the last thing above it
/** The strip of the app. look(now): what is on the screen; it goes away at once, and comes after a moment. lay(px): how much of the page it takes. */
export class Banner {
  constructor(bridge, { lay = () => {}, soon = SOON } = {}) { Object.assign(this, { bridge, lay, soon, wanted: false, up: false, h: 0, timer: 0 }); if (bridge.has('banner')) bridge.hear('ads.banner', (d) => this.measured(d.h)); }
  /** Whether it may be there. p: { mode, page, modal, keyboard, w, h, ok: consent, no purchase, not switched off }. */
  static may(p) { return !!p.ok && p.mode === 'menu' && QUIET.includes(p.page) && !p.modal && !p.keyboard && p.h > p.w; }
  look(p) {
    if (!this.bridge.has('banner')) return; const yes = Banner.may(p); if (yes === this.wanted) return; this.wanted = yes; clearTimeout(this.timer);
    if (yes) this.timer = setTimeout(() => this.show(), this.soon); else if (this.up) { this.up = false; this.bridge.tell('ads.banner', { on: false }); this.measured(0); }
  }
  show() { this.up = true; this.bridge.ask('ads.banner', { on: true }).then((r) => this.measured(r.h), () => { this.up = false; }); }
  measured(h) { h = this.up && this.wanted && h > 0 ? Math.min(200, Math.ceil(h)) + ROOM : 0; if (h !== this.h) { this.h = h; this.lay(h); } }
}
