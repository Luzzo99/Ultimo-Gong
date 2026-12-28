// What the game does on the pages of the career, and the videos that somebody asks for: methods of App, joined in main.js. None has the name of a method that is there already (tests/seams.test.mjs).
import { GEAR, item, TABS } from './career.js';
import { DIVISIONS } from './divisions.js';
import { metrics } from './metrics.js';
import { T } from './text.js';

export const CareerApp = {
  /** Its actions, by name: see doRing() in app-ring.js. */
  doCareer(v, el) {
    const from = () => el.closest('[data-page]')?.dataset.page;
    return {
      me: () => this.myself(), division: () => this.league(v), cups: () => this.trophies(v),
      bag: () => { const at = from(); if (at !== 'bag') this.bagAt = { from: at === 'custom' ? 'custom' : 'me' }; this.ownBag(v in TABS ? v : ''); }, fit: () => this.ownBag(this.bagAt?.tab, v),
      bare: () => { const was = this.career.s.gear[v]; if (this.career.bare(v)) this.sound.play('stamp', { v: 0.4, r: 1.2 }); this.ownBag(this.bagAt?.tab, was); }, // the piece just taken off is the one looked at, so that it can be put back
    };
  },
  /** His own page. */
  myself() { this.seat('me'); this.ui.me(); },
  /** One of the five divisions, 0 to 4; '' or nothing: the one looked at last while he was away from it on its account, or else the one where he is. */
  league(v) { const k = v === undefined ? this.leagueAt : v === '' ? undefined : +v; this.leagueAt = DIVISIONS[k] ? k : undefined; this.seat('division'); this.ui.division(this.leagueAt); },
  /** The seven cups, open on one of them. */
  trophies(v = '') { this.seat('cups'); this.ui.cups(v); },
  /** What he owns to wear: tab, one of TABS or '' for everything; sel: a piece tried on, seen on him from near like in the shop. */
  ownBag(tab = '', sel = '') {
    const s = this.career.s, g = GEAR.some((x) => x.id === sel) && s.own.includes(sel) ? item(sel) : null, B = (this.bagAt = { from: 'me', ...this.bagAt, tab, sel: g ? sel : '' });
    this.seat('shop', g ? { ...this.career.player(), look: this.career.look({ ...s.gear, [g.slot]: sel }) } : this.career.player(), g ? { slot: g.slot } : {}); this.ui.mybag(tab, B.sel, B.from);
  },
  /** A video that is ready to be shown, or null. Asked for once and kept until it is used; two who ask together wait for the same answer. Whoever draws a page with a button for it calls this first: without a video there is no button. */
  async reel() { return (this.film ||= await (this.filming ||= this.ads.offer().catch(() => null).finally(() => { this.filming = null; }))); },
  /** From a tap, never by itself. place: what it is for. True: watched to the end; false: closed before; null: nothing was shown. */
  async screen(place) {
    const play = this.film; this.film = null; if (!play) return null; const seen = await play().catch(() => null);
    metrics.log(seen ? 'video_reward' : 'video_skipped', { placement: place }); if (!seen) this.toast(seen === null ? T.money.page.gone : T.money.page.missed); return seen;
  },
};
