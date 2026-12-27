// Videos that whoever wants can watch: with the goals and after an online exercise they bring Coins, and when the sessions are all finished they bring one back. The button says what it gives and on what condition, and is there only
// when the network has a video ready and the server still pays one today, in that place. The server says what it is worth and when it has been seen; one that was watched and not yet paid is kept on this device until it is.
import { shell } from './bridge.js';
import { btn } from './bits.js';
import { metrics } from './metrics.js';
import { T } from './text.js';

const OWED = 'oath-owed', TRIES = [1000, 2000, 4000, 8000, 15000, 35000], LOST = ['video', 'limit', 'what', 'full', 'auth']; // ms before asking again, while the network has not yet told the server; the answers after which there is nothing to wait for
const device = () => { try { return globalThis.localStorage; } catch { return null; } };
/** The one that is still to be paid, on this device or in the app: { id, who }, or null. */
export function owed(bridge = shell, store = device()) { let t = ''; try { t = store.getItem(OWED) || ''; } catch { /* nothing is kept here */ } try { const o = JSON.parse(t || bridge.kept('owed')); return o && typeof o.id === 'string' && typeof o.who === 'string' ? { id: o.id, who: o.who } : null; } catch { return null; } }

export class Clips {
  constructor(acc, { bridge = shell, store = device(), nap = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
    Object.assign(this, { acc, app: acc.app, bridge, store, nap, play: undefined, claiming: false, tried: -1e15, now: () => Date.now(), told: '', due: owed(bridge, store) }); const N = this.app.ads?.net; if (N && 'ready' in N) N.ready = (k) => { if (k === 'reward' && !this.play) { this.play = undefined; this.app.host.fresh(); } };
  }
  /** Which account this is: the half of its key that is no secret. */
  get who() { return this.acc.token.slice(0, 24); }
  keep(o) { this.due = o; const t = o ? JSON.stringify(o) : null; try { if (t) this.store.setItem(OWED, t); else this.store.removeItem(OWED); } catch { /* private mode: until the page is closed */ } this.bridge.keep('owed', t); }
  /** Whether the server would pay one here, now. */
  open(place) { const v = this.acc.state?.videos; return !!this.app.ads?.on && v?.left > 0 && (v.places ? v.places.includes(place) : place === 'goals'); }
  /** The button for a place, or nothing: 'goals', 'train', 'session'. a: the action of the page it is on. again(): draws that page once more, when a video has come. */
  button(place, a, again) {
    if (this.due) { if (this.now() - this.tried > 60000) this.claim(); return ''; } if (!this.open(place)) return ''; // one at a time: first the one that is still to be paid
    const A = T.ads, v = this.acc.state.videos;
    if (this.play === undefined) { this.play = null; this.app.ads.offer().then((play) => { this.play = play || false; if (play) again(); }); } if (!this.play) return ''; if (this.told !== place) { this.told = place; metrics.log('video_offer', { placement: place }); }
    return `<div class="clip7">${btn(a, place === 'session' ? A.videoSession : A.video(v.coins), 'ghost wide', `video:${place}`)}<p class="why">${A.videoSay(v.left)}</p></div>`;
  }
  /** From the button. Where the network wants to know what the server calls this video, the server is heard first; elsewhere the video starts at once, from the tap, and the server is heard meanwhile. Whoever has gone elsewhere while the server was thinking, to a fight or to another page, does not find a video over it. True: it has been watched. */
  async watch(place, el) {
    const play = this.play, { acc, app } = this, A = T.ads, ask = () => acc.talk('video', { for: place }, el), no = (out) => { if (!out) return true; if (out.error) app.toast(T.online.errors[out.error] || T.online.errors.bad); return !!out.error; }; const spot = () => `${app.mode} ${app.host?.page}`, at = spot(); if (!play || acc.busy) return false; this.play = undefined; let seen = null, out;
    if (app.ads.asks) { out = await ask(); if (no(out) || spot() !== at || app.host?.modal) return false; seen = await play({ user: this.who, data: out.video.data || `${this.who}.${out.video.id}` }).catch(() => null); }
    else { const asked = ask(); seen = await play().catch(() => null); out = await asked; if (no(out)) return false; }
    this.told = ''; if (!seen) { metrics.log('video_skipped', { placement: place }); app.toast(seen === null ? A.gone : A.skipped); return false; }
    this.keep({ id: out.video.id, who: this.who }); this.place = place; await this.claim(); return true;
  }
  /** What it is worth, asked until the server has an answer: the same one is paid once. */
  async claim() {
    const o = this.due, { acc, app } = this; if (!o || this.claiming) return; if (o.who !== this.who) return this.keep(null); this.claiming = true; this.tried = this.now(); // of another profile: it is not of this one
    try {
      for (let i = 0; ; i++) {
        const out = await acc.ask('watched', { id: o.id, video: o.id }), wait = out.wait || out.error === 'wait' || out.error === 'early'; if (!wait && out.error && !LOST.includes(out.error)) return app.toast(T.ads.later); // no network: it stays there for the next time
        if (wait) { if (i >= TRIES.length) return app.toast(T.ads.later); await this.nap(TRIES[i]); continue; }
        this.keep(null); if (out.error) return app.toast(T.online.errors[out.error] || T.online.errors.bad); if (!out.again) { metrics.log('video_reward', { placement: this.place || 'goals' }); if (out.coins) metrics.log('earn_virtual_currency', { virtual_currency_name: 'coins', value: out.coins, source: 'video' }); app.toast(out.session ? T.ads.thanksSession : T.ads.thanks(out.coins)); app.sound.play('coins'); } return acc.again();
      }
    } finally { this.claiming = false; }
  }
}
