// The phone that is felt in the hand. Android lets a page vibrate for so many milliseconds. An iPhone does not, but since iOS 18 it gives a
// tap of its own when a switch of a page changes, and a page may change one: it is the same tap every time, and an iOS to come may stop
// giving it, so nothing in the game depends on it. The app has the real thing (see native() in main.js).
const MS = { light: 10, medium: 20, heavy: 38, success: [12, 40, 24], error: 60 };
const TAPS = { light: [0], medium: [0], heavy: [0, 60], success: [0, 95], error: [0, 60, 120] };
const REST = 45; // ms between two taps: closer than this they are one

export class Haptics {
  constructor(nav = globalThis.navigator, doc = globalThis.document) {
    this.nav = nav; this.doc = doc; this.at = -1e9;
    this.way = nav && typeof nav.vibrate === 'function' ? 'vibrate' : doc && globalThis.HTMLInputElement && 'switch' in HTMLInputElement.prototype ? 'switch' : '';
  }
  /** kind: light, medium, heavy, success, error. Returns whether something was asked for. */
  play(kind) {
    if (this.way === 'vibrate') { try { return this.nav.vibrate(MS[kind] || 10); } catch { return false; } }
    if (this.way !== 'switch') return false; const t = performance.now(); if (t - this.at < REST) return false; this.at = t + (TAPS[kind] || [0]).at(-1);
    for (const ms of TAPS[kind] || [0]) if (ms) setTimeout(() => this.tap(), ms); else this.tap(); return true;
  }
  /** The switch is out of sight and out of reach: nobody can touch it, read it or stop on it with a key. */
  tap() {
    if (!this.el) { const l = this.el = this.doc.createElement('label'), i = this.doc.createElement('input'); l.style.display = 'none'; l.setAttribute('aria-hidden', 'true'); i.type = 'checkbox'; i.tabIndex = -1; i.setAttribute('switch', ''); l.append(i); l.addEventListener('click', (e) => e.stopPropagation()); this.doc.head.append(l); }
    try { this.el.click(); } catch { /* not today */ }
  }
}
