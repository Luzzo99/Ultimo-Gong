// What the game does on the pages of the career, and the videos that somebody asks for: methods of App, joined in main.js. None has the name of a method that is there already (tests/seams.test.mjs).
import { metrics } from './metrics.js';
import { T } from './text.js';

export const CareerApp = {
  /** Its actions, by name: see doRing() in app-ring.js. */
  doCareer() { return {}; },
  /** A video that is ready to be shown, or null. Asked for once and kept until it is used; two who ask together wait for the same answer. Whoever draws a page with a button for it calls this first: without a video there is no button. */
  async reel() { return (this.film ||= await (this.filming ||= this.ads.offer().catch(() => null).finally(() => { this.filming = null; }))); },
  /** From a tap, never by itself. place: what it is for. True: watched to the end; false: closed before; null: nothing was shown. */
  async screen(place) {
    const play = this.film; this.film = null; if (!play) return null; const seen = await play().catch(() => null);
    metrics.log(seen ? 'video_reward' : 'video_skipped', { placement: place }); if (!seen) this.toast(seen === null ? T.money.page.gone : T.money.page.missed); return seen;
  },
};
