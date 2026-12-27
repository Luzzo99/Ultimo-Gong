// Statistics of the game, for whoever has said yes to them inside an app: which pages are opened, how fights and trainings end, where a purchase stops. This list is all there is. An event or a detail that is not in it is not
// sent, and what is sent is an id of ours, a number, or yes and no: never a name that the player has written, a code, a key, or anything of his save. In a browser, or before a yes, nothing is even put together.
// Purchases and advertisements shown are not here: the store and the network of the advertisements count those by themselves, and twice would be wrong. Neither are names that Google keeps for itself, like ad_reward.
import { shell } from './bridge.js';

const id = 'id', int = 'int', yes = 'yes';
export const EVENTS = {
  screen_view: { screen_name: id, screen_class: id },
  tutorial_begin: {}, tutorial_complete: {},
  level_start: { level_name: id }, level_end: { level_name: id, success: yes, method: id, round: int }, level_up: { level: int, character: id },
  unlock_achievement: { achievement_id: id }, move_unlocked: { move_id: id, way: id },
  training_end: { drill: id, stars: int },
  earn_virtual_currency: { virtual_currency_name: id, value: int, source: id }, spend_virtual_currency: { virtual_currency_name: id, value: int, item_name: id },
  shop_open: { from: id }, offer_view: { offer_id: id }, checkout_start: { item_id: id }, checkout_end: { item_id: id, state: id },
  video_offer: { placement: id }, video_reward: { placement: id }, video_skipped: { placement: id },
  duel_end: { success: yes },
};
/** What is said of who plays, as a group: how far the career is, and whether the advertisements have been taken away. */
export const TRAITS = { career_stage: id, no_ads: yes };
const FORM = { id: (v) => (typeof v === 'string' && /^[a-z0-9][\w:.-]{0,59}$/i.test(v) ? v : null), int: (v) => (Number.isFinite(v) && Math.abs(v) < 1e9 ? Math.round(v) : null), yes: (v) => (typeof v === 'boolean' ? +v : null) };

export class Metrics {
  constructor(bridge = shell) { Object.assign(this, { bridge, on: false, traits: {}, count: 0 }); }
  /** His answer. */
  allow(on) { on = !!on && this.bridge.has('stats'); if (this.bridge.has('stats')) this.bridge.tell('stats.consent', { on }); this.on = on; if (on) { const t = this.traits; this.traits = {}; for (const k in t) this.user(k, t[k]); } }
  /** One thing that has happened. True: it has been sent. */
  log(name, p = {}) {
    if (!this.on) return false; const E = Object.hasOwn(EVENTS, name) ? EVENTS[name] : null; if (!E) return false; const out = {}; for (const k in E) { const v = FORM[E[k]](p[k]); if (v !== null) out[k] = v; }
    this.count++; this.bridge.tell('stats.log', { name, p: out }); return true;
  }
  /** Said again only when it has changed. */
  user(k, v) { if (!Object.hasOwn(TRAITS, k)) return; const x = FORM[TRAITS[k]](v); if (x === null || (this.on && this.traits[k] === v)) return; this.traits[k] = v; if (this.on) this.bridge.tell('stats.user', { k, v: String(x) }); }
}
export const metrics = new Metrics();
