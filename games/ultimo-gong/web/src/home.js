// On a site of its own the game keeps a complete copy on the device, so that it opens without a network, takes a
// newer version between one visit and the next, and shows the way to the Home Screen.
// Inside claude.ai (a frame) and inside the apps for iPhone and Android there is nothing to do, and this file does nothing: there the files are already on the device, and the store brings the new ones.
// To try it on a computer open http://gong.localhost:PORT/ : plain localhost keeps no copy, so that every change shows at once.
import { shell } from './bridge.js';

const sw = navigator.serviceWorker;
const own = !!sw && !shell.inside && isSecureContext && window.top === window && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const later = (ms) => new Promise((r) => setTimeout(r, ms));
const LOOK = 2500, FETCH = 20000, TURN = 'gong-turned'; // how long the start of the game waits for word of a newer version, and for the version itself; when this page last started again for one
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

export class Home {
  /** on(): something changed in what say() and way answer. */
  constructor(on) {
    this.on = on; this.k = null; this.news = false; this.reg = null; this.offer = null; this.tries = 0; this.looked = 0;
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

  /** Before anything else the newest version takes over, and the page starts again, once. One that arrived during the last visit is ready; one that has come
   *  out since is fetched now, if the network is quick about it: whoever opens the game after an update plays the update, not the version before.
   *  say(k): it is on its way, and how much of it is here. */
  async open(say = () => {}) {
    if (!own) return;
    const reg = this.reg = await Promise.race([sw.getRegistration(), later(1500)]).catch(() => null); await this.renew();
    let turned = 0; try { turned = +sessionStorage.getItem(TURN) || 0; } catch { /* no memory of it */ }
    if (!reg || !sw.controller || navigator.onLine === false || Date.now() - turned < 6e4) return; // just started again for a new version: servers that disagree for a minute must not make it go round and round
    await Promise.race([reg.update().catch(() => 0), later(LOOK)]); this.looked = Date.now();
    const w = reg.installing; if (!w) return this.renew();
    const hear = (e) => { if (typeof e.data?.k === 'number') say(e.data.k); }; sw.addEventListener('message', hear); say(0);
    await Promise.race([new Promise((ok) => { w.onstatechange = () => { if (w.state !== 'installing') ok(); }; }), later(FETCH)]); sw.removeEventListener('message', hear);
    await this.renew();
  }
  async renew() {
    const w = this.reg && this.reg.waiting; if (!w) return;
    const turn = new Promise((ok) => sw.addEventListener('controllerchange', () => ok(true), { once: true }));
    w.postMessage('go');
    if (await Promise.race([turn, later(4000)])) { try { sessionStorage.setItem(TURN, String(Date.now())); } catch { /* it only avoids a second round */ } location.reload(); await new Promise(() => {}); }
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
    const look = () => { if (!document.hidden && Date.now() - this.looked > 6e5) { this.looked = Date.now(); reg.update().catch(() => {}); } };
    look(); document.addEventListener('visibilitychange', look);
  }

  async ask() { const e = this.offer; if (!e) return; this.offer = null; e.prompt(); await e.userChoice.catch(() => 0); this.on(); }
}
