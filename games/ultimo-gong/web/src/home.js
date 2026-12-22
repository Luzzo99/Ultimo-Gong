// On a site of its own the game keeps a complete copy on the device, so that it opens without a network, takes a
// newer version between one visit and the next, and shows the way to the Home Screen.
// Inside claude.ai (a frame) and inside the iOS app there is nothing to do, and this file does nothing.
// To try it on a computer open http://gong.localhost:PORT/ : plain localhost keeps no copy, so that every change shows at once.
const sw = navigator.serviceWorker;
const own = !!sw && isSecureContext && window.top === window && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const later = (ms) => new Promise((r) => setTimeout(r, ms));
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

export class Home {
  /** on(): something changed in what say() and way answer. */
  constructor(on) {
    this.on = on; this.k = null; this.news = false; this.reg = null; this.offer = null; this.tries = 0;
    if (!own) return;
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.offer = e; on(); });
    addEventListener('appinstalled', () => { this.offer = null; on(); });
  }

  /** How this browser puts the game among the apps: 'ask' (it has a button), 'steps' (iPhone and iPad: through the share menu), '' (it cannot, or it is done). */
  get way() { return !own || installed() ? '' : this.offer ? 'ask' : navigator.standalone === false && navigator.maxTouchPoints > 1 ? 'steps' : ''; }

  /** The copy is complete: only then does the worker look after this page. */
  get kept() { return own && !!sw.controller; }

  /** What the title should tell the player, as [kind, share of the copy made so far]; null when there is nothing to tell. */
  say() { return this.news ? ['news'] : this.way ? [this.way] : this.k === null ? null : this.k < 1 ? ['copy', this.k] : ['ready']; }

  /** Before anything else: a version that arrived during the last visit takes over. The page then starts again, once. */
  async open() {
    if (!own) return;
    this.reg = await Promise.race([sw.getRegistration(), later(1500)]).catch(() => null);
    await this.renew();
  }
  async renew() {
    const w = this.reg && this.reg.waiting; if (!w) return;
    const turn = new Promise((ok) => sw.addEventListener('controllerchange', () => ok(true), { once: true }));
    w.postMessage('go');
    if (await Promise.race([turn, later(4000)])) { location.reload(); await new Promise(() => {}); }
  }

  /** Once the title is up: make the copy, or look for a newer version. */
  start() {
    if (!own) return;
    const first = !sw.controller;
    if (first) sw.addEventListener('message', (e) => { if (this.k !== 1 && typeof e.data?.k === 'number') { this.k = Math.min(0.99, Math.max(this.k || 0, e.data.k)); this.on(); } }); // the last ones may come late
    if (installed() && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    this.copy(first);
  }
  async copy(first) {
    let reg; try { reg = this.reg = await sw.register('sw.js', { updateViaCache: 'none' }); } catch { return; } // private browsing: the game works all the same
    const watch = (w) => { if (w) w.onstatechange = () => {
      if (w.state === 'activated' && first) { this.k = 1; this.on(); }
      if (w.state === 'installed' && !first) { this.news = true; this.on(); }
      if (w.state === 'redundant' && first && this.k !== 1 && ++this.tries < 6) later(5000 * this.tries).then(() => this.copy(first)); // the network dropped: go on from there
    }; };
    watch(reg.installing); reg.onupdatefound = () => watch(reg.installing);
    if (first && !reg.installing && reg.active) { this.k = 1; this.on(); } // it was quicker than this page
    if (first) return;
    if (reg.waiting) { this.news = true; this.on(); }
    // Browsers are in no hurry to look for a newer worker, and an app on the Home Screen can stay open for days.
    let last = 0; const look = () => { if (!document.hidden && Date.now() - last > 36e5) { last = Date.now(); reg.update().catch(() => {}); } };
    look(); document.addEventListener('visibilitychange', look);
  }

  async ask() { const e = this.offer; if (!e) return; this.offer = null; e.prompt(); await e.userChoice.catch(() => 0); this.on(); }
}
