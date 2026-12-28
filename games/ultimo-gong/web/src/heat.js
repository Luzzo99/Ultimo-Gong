// How hot the phone is, and whether he has asked it to spare the battery. A page cannot know: the app says it (capability `heat`, docs/PONTE.md), and it goes no farther than the report that he may copy.
// How much picture is drawn is not decided here: that is for the pacer, which from here only gets a ceiling (limit() in pacer.js). It comes down the moment the phone is hot. It goes up one step at a time, at a moment in which
// nobody is fighting, each step after a whole minute without heat; and when the heat is back soon after a step the next one waits twice as long, so that a phone that cannot stay cool with the whole picture does not swing.
import { shell } from './bridge.js';
import { T } from './text.js';

const MIN = 60000, SOON = 20 * MIN, MOST = 16 * MIN;
const REST = ['title', 'menu', 'intro', 'corner', 'result']; // where a picture that comes late spoils nothing. The count and the page of the knock-out are not here: they are inside a round

export class Heat {
  /** k, low: what the app has said last. rung: how high the ceiling is, from 0 (none) to 4, as limit() wants it. cool: since when there has been no heat. rose: when it went up the last time, until the heat is back. */
  constructor(app, bridge = shell) {
    Object.assign(this, { app, bridge, on: bridge.has('heat'), k: 0, low: false, rung: 0, cool: null, wait: MIN, rose: null, now: 0, said: '' });
    if (this.on) { this.take(bridge.host.heat); bridge.hear('app.heat', (d) => this.take(d)); }
  }
  /** What the app says. What is not written as the contract wants is not believed. */
  take(d) { const { k, low } = d || {}; if (Number.isInteger(k) && k >= 0 && k <= 3) { this.k = k; if (k > 1) this.cool = null; } if (typeof low === 'boolean') this.low = low; }
  get rest() { const A = this.app; return !A.ads.hushed && (A.paused || REST.includes(A.mode)); }

  /** Before every picture, and at every beat on which the game stands still. True: the stage has been made for another tier, and what was on the glass is gone. */
  step(now) {
    if (!this.on) return false; const { stage, world } = this.app, P = stage.pacer, rest = this.rest; if (now - this.now > SOON) this.wait = MIN; this.now = now; // so long without a picture, and any phone has rested
    if (this.rung && this.k < 2) { this.cool ??= now; if (rest && now - this.cool >= this.wait) { this.rung--; this.cool = this.rose = now; } }
    const up = this.ask(), down = P.settle(rest); // a tier is textures, and perhaps a shader never used before: never between the gong and the end of a round
    if (up || down) { stage.resize(true); world.arena.shadowSize(); } this.show(); return up || down;
  }
  /** The ceiling, for the phone as it is now. Whoever is about to put a place together asks first (scene() in main.js): what it is drawn on, and the two of a fight, are made for the tier they find. */
  ask() {
    if (!this.on) return false; const P = this.app.stage.pacer, r = [0, 0, 1, 4][this.k], cap = this.low && this.bridge.platform === 'android'; // an iPhone that spares the battery slows its pages down by itself
    if (r > this.rung) { this.rung = r; if (this.rose !== null) { this.wait = this.now - this.rose < SOON ? Math.min(this.wait * 2, MOST) : MIN; this.rose = null; } } // once for each time it had gone up: hot and then very hot are one heat
    return (this.rung !== P.drop || cap !== P.cap || this.low !== P.low) && P.limit(this.rung, cap, this.low);
  }

  // ---- what he can read: one line in the options, while it is true, and the report ----
  get says() { const { hot, was, low } = T.heat; return [this.app.stage?.pacer.eased ? (this.k > 1 ? hot : was) : '', this.low ? low : ''].filter(Boolean).join(' '); }
  get line() { const s = this.says; return this.on ? `<p class="small pulse" data-o="heat" style="color:var(--gold)"${s ? '' : ' hidden'}>${s}</p>` : ''; }
  show() { const s = this.says; if (s === this.said) return; this.said = s; const e = this.app.ui.root.querySelector('[data-o="heat"]'); if (e) { e.textContent = s; e.hidden = !s; } }
  get state() { return this.on ? { k: this.k, low: this.low, eased: this.app.stage.pacer.eased } : null; }
}
