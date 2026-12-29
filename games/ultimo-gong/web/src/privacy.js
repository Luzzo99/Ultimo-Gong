// What has to be asked before anything leaves the phone, and the page where the answers can be changed. The questions exist only inside an app, that can show advertisements, count and sell; they come in this order, once, and
// only over the menu: how old he is, the consent to the advertisements (the window of Google, that the app opens), the statistics. Under fourteen there is nothing else to ask: no advertisements, no statistics, no real money.
// The page is in the settings, inside an app or where there is a server; elsewhere nothing leaves the phone, and there is nothing to say. With the live fights alone it says what goes to the server for those: the policy and the terms speak of accounts and purchases.
import { shell } from './bridge.js';
import { btn, head, seg } from './bits.js';
import { esc } from './hud.js';
import { dated, legal, rich } from './legal.js';
import { metrics } from './metrics.js';
import { OWNER } from './owner.js';
import { T } from './text.js';

const KEPT = 'oath-privacy', AGES = ['child', 'teen', 'adult'], HOLD = 12000, PAUSE = 60000; // ms that the menu waits, the first time, for the window of the consent; and before Google, that has not answered, is asked again: twice as long each time
const device = () => { try { return globalThis.localStorage; } catch { return null; } };

export class Privacy {
  constructor(app, { bridge = shell, store = device(), stats = metrics, pause = PAUSE } = {}) { Object.assign(this, { app, bridge, store, stats, pause, busy: false, done: false, asked: false, tries: 0, timer: 0, sheet: null, answer: null }); this.s = this.read(); this.apply(); }
  read() { try { const s = JSON.parse(this.store.getItem(KEPT)); return { age: AGES.includes(s.age) ? s.age : '', stats: typeof s.stats === 'boolean' ? s.stats : null, can: s.can === true, options: typeof s.options === 'string' ? s.options : '' }; } catch { return { age: '', stats: null, can: false, options: '' }; } }
  put(o) { Object.assign(this.s, o); try { this.store.setItem(KEPT, JSON.stringify(this.s)); } catch { /* private mode: asked again the next time */ } }
  /** There is a reason to ask: this app can do one of the things that depend on the answers. */
  get asks() { const B = this.bridge; return B.inside && ['ads', 'stats', 'store'].some((c) => B.has(c)); }
  get child() { return this.bridge.inside && this.s.age === 'child'; }
  /** Real money may be spoken of: in an app, only after he has said that he is fourteen or more. */
  get money() { return !this.bridge.inside || this.s.age === 'teen' || this.s.age === 'adult'; }
  /** The page has something to say. */
  get shown() { return this.papers || !!this.app.friend?.offered; }
  /** The policy and the terms are about something that is here. */
  get papers() { return this.bridge.inside || !!this.app.accounts || !!this.app.member; }
  apply() { const A = this.app.ads; if (A) A.barred = this.child; if (this.asks) this.stats.allow(this.s.stats === true && !this.child && !!this.s.age); }

  /** Once each time that the game is opened, over the menu: whoever has gone to a fight while Google was answering is asked the rest when he is back. first: this is a good moment for whoever has never been asked. True when it has gone through all of it now. */
  async open(first = false) {
    if (!this.asks || this.busy || this.done || (!this.s.age && !first)) return false; this.busy = true; const B = this.bridge, P = T.privacy, fresh = !this.s.age;
    try {
      if (fresh) { const L = P.age; this.put({ age: await this.choose(`<h2>${L.title}</h2><p>${L.say(B.has('ads'))}</p>${AGES.map((k) => btn('prv', L.bands[k], 'wide', `say:${k}`)).join('')}`, L.title) }); this.apply(); this.app.host?.fresh(); }
      this.done = true; if (this.child) return true;
      if (B.has('consent') && !this.asked) { let r = null; try { r = await this.hold(fresh, (e) => e.remove(), { form: false }); if (r.form === true) { if (this.app.mode !== 'menu') return (this.done = false); r = await this.hold(true, (e) => e.firstElementChild.insertAdjacentHTML('beforeend', btn('prv', T.close, 'ghost wide', 'shut'))); } this.heard(r); } catch { r = null; /* no network: what he had said the last time still holds */ } this.asked = !!r && (r.can === true || r.options !== 'unknown'); if (!this.asked) this.later(); } // «unknown»: how Android says that Google has not answered
      if (B.has('stats') && this.s.stats === null) { if (this.app.mode !== 'menu') return (this.done = false); const L = P.stats; this.put({ stats: (await this.choose(`<h2>${L.ask}</h2><p>${L.say(!!this.app.traded)}</p><div class="ways">${btn('prv', L.no, '', 'say:no')}${btn('prv', L.yes, '', 'say:yes')}</div>`, L.ask)) === 'yes' }); this.apply(); }
      await this.advertise(); return true;
    } finally { this.busy = false; }
  }
  /** Google has not answered: whoever opens the game for the first time without a network would have no video until he closes it and opens it again. So it is asked again after a while, or as soon as the phone says that there is a network (outside.js): on the main page, as the first time, and never in a fight. */
  later() { clearTimeout(this.timer); this.timer = setTimeout(() => this.retry(), Math.min(10 * this.pause, this.pause * 2 ** this.tries++)); this.timer.unref?.(); }
  /** back: there is a network again. While he is answering a question of ours it waits for him, and looks again a moment later. */
  retry(back = false) { if (!this.timer) return; if (back) this.tries = 0; clearTimeout(this.timer); this.timer = 0; if (this.busy) { this.timer = setTimeout(() => this.retry(), this.pause / 60); this.timer.unref?.(); return; } this.done = false; this.app.host?.seen(); }
  /** Google's consent, with the menu that waits under a sheet. more: { form: false } only looks at how things stand, and opens nothing. late(sheet): what is done with it when nobody has answered for too long. */
  async hold(on, late, more = {}) { const e = on && this.up(`<p class="pulse">${T.online.market.wait}</p>`), t = e && setTimeout(() => late(e), HOLD); try { return await this.bridge.ask('consent.gather', { age: this.s.age, ...more }); } finally { clearTimeout(t); if (e) e.remove(); } }
  heard(r) { this.put({ can: r.can === true, options: ['required', 'notRequired', 'unknown'].includes(r.options) ? r.options : 'unknown' }); }
  /** The advertisements may be got ready, or must stop. fresh: after other choices than those of before. */
  async advertise(fresh = false) { const A = this.app.ads, N = A?.net; if (!N?.start) return; if (!this.s.can || this.child) N.stop(); else if (await N.start(this.s.age, fresh)) A.warm(); this.app.host?.look(); }
  /** What an account is called when somebody writes for help: the half of its code that opens nothing. */
  get customer() { let t = this.app.acc?.token || ''; try { t ||= this.store.getItem('oath-online') || ''; } catch { /* only the app knows it */ } return /^[a-f0-9]{24}(?=\.)/.exec(t || this.bridge.kept('token'))?.[0] || ''; }
  /** The till of this phone, or of the server: something may have been paid with money here. */
  get sells() { return this.bridge.has('store') || (!this.bridge.inside && !!this.app.acc?.state?.pay); }
  up(html, name = '') { const e = this.app.ui.add(`<div class="modal prv" role="dialog" aria-modal="true"${name ? ` aria-label="${esc(name)}"` : ''}><div class="sheet" tabindex="-1">${html}</div></div>`); this.app.navEl = null; return e; }
  /** A question that has to be answered: it stays, also when the page under it is drawn again. */
  choose(html, name) { return new Promise((ok) => { this.answer = (v) => { this.answer = null; this.sheet.remove(); this.sheet = null; ok(v); }; this.sheet = this.up(html, name); }); }
  again() { if (this.sheet && !this.sheet.isConnected) this.app.ui.root.append(this.sheet); }

  // ---- the page -------------------------------------------------------------------------------------
  take(v = '', el = null) {
    const [k, a] = v.split(':'), U = this.app.ui, P = T.privacy; return ({
      '': () => this.page(), say: () => this.answer?.(a), stats: () => { this.put({ stats: a === '1' }); this.apply(); this.page(); }, ads: () => this.options(el), policy: () => this.text('policy'), terms: () => this.text('terms'), site: () => this.bridge.url(OWNER[a]), shut: () => el.closest('.modal').remove(),
      restore: () => this.restore(el), who: () => this.copy(this.customer, P.customerCopied), export: () => this.export(el), carry: () => this.carry(el), erase: () => this.eraseAsk(), eraseGo: () => this.eraseSure(el), eraseYes: () => this.erase(el), copy: () => this.copy(U.root.querySelector('.diag')?.textContent || ''),
    })[k]?.();
  }
  page() {
    const P = T.privacy, B = this.bridge, s = this.s, S = s.age && !this.child, lbl = (t) => `<h3 class="lbl">${t}</h3>`, say = (t) => `<p class="why">${t}</p>`, top = this.app.ui.root.querySelector('[data-at="privacy"] .scroll')?.scrollTop || 0, sells = this.sells, link = OWNER.support || OWNER.policy;
    this.app.ui.set(`<section class="screen solid priv" data-at="privacy">${head(P.title, 'options')}<div class="scroll">${this.asks && s.age ? say(P.band[s.age]) : ''}
      ${S && B.has('stats') ? `<div class="opt"><span>${P.stats.title}</span>${seg('prv', [T.options.off, T.options.on], s.stats ? 1 : 0).replace(/data-v="/g, 'data-v="stats:')}</div>${say(P.stats.what(!!this.app.traded))}` : ''}${S && B.has('consent') && s.options === 'required' ? `${btn('prv', P.ads, 'ghost wide', 'ads')}${say(P.adsSay)}` : ''}
      ${this.app.friend?.offered ? `${lbl(T.net.about)}${say(T.net.sent)}${say(T.net.asks(!!this.app.host?.early))}` : ''}${this.papers ? `${lbl(P.read)}<div class="stack">${btn('prv', P.policy, 'ghost wide', 'policy')}${btn('prv', P.terms, 'ghost wide', 'terms')}` : '<div class="stack">'}${link ? btn('prv', P.help, 'ghost wide', `site:${OWNER.support ? 'support' : 'policy'}`) : ''}</div>
      ${sells && this.money && (this.app.accounts || this.app.member) ? `${lbl(P.buys)}${btn('prv', T.online.market.bank.restore, 'ghost wide', 'restore')}` : ''}${this.app.member ? `${lbl(P.data)}${say(P.dataSay)}${this.customer ? say(P.customer(this.customer)) : ''}<div class="stack">${this.stuck ? btn('prv', P.carry, 'ghost wide', 'carry') : ''}${this.customer ? btn('prv', P.customerCopy, 'ghost wide', 'who') : ''}${btn('prv', P.export, 'ghost wide', 'export')}${btn('prv', P.erase, 'ghost wide', 'erase')}</div>` : ''}</div></section>`);
    const e = this.app.ui.root.querySelector('.scroll'); if (e) e.scrollTop = top;
  }
  /** What this copy of the game has, for its texts, also while it is shut for a time: with the accounts there is everything. */
  get has() { const { traded, friend: F } = this.app; return { profile: !!traded, live: !!(traded || F?.offered || F?.closed) }; }
  /** The policy or the terms: the same words as on the pages of the server (legal.js), without the parts about what is not here. */
  text(k) { const D = legal(undefined, null, this.has)[k]; this.app.ui.set(`<section class="screen solid" data-at="${k}">${head(D.title, 'privacy')}<div class="scroll law">${D.parts.map(([t, l]) => `<h3>${t}</h3>${l.map((p) => (p.startsWith('- ') ? `<p class="li">${rich(esc(p.slice(2)))}</p>` : `<p>${rich(esc(p))}</p>`)).join('')}`).join('')}<p class="small">${T.privacy.dated(dated())}</p></div></section>`); this.app.ui.root.querySelector('.scroll').scrollTop = 0; }
  /** The choices about the advertisements again, where the law wants a way back to them. */
  async options(el) { if (this.busy) return; this.busy = true; el?.classList.add('sent'); try { this.heard(await this.bridge.ask('consent.options')); await this.advertise(true); } catch { this.app.toast(T.privacy.adsLate); } finally { this.busy = false; el?.classList.remove('sent'); } }
  /** The account online, open, or null: the reason has already been said. */
  async account() { const A = await this.app.account(); return A?.state ? A : null; }
  async restore(el) { el.classList.add('sent'); const A = await this.account(), M = A && (await A.store()); el.classList.remove('sent'); if (M) await M.restore(el); }
  async export(el) {
    const A = await this.account(); if (!A) return; const out = await A.talk('export', {}, el); if (!out) return; if (out.error) return this.app.toast(T.online.errors[out.error] || T.online.errors.bad);
    const { state, token, ...rest } = out, data = JSON.stringify(rest.data ?? rest.export ?? rest, null, 1), P = T.privacy; this.up(`<h2>${P.exported}</h2><p>${P.exportedSay}</p><pre class="diag">${esc(data)}</pre><div class="ways">${btn('prv', T.close, 'ghost', 'shut')}${btn('prv', T.online.market.code.copy, 'red', 'copy')}</div>`, P.exported);
  }
  async copy(text, said = T.privacy.copied) { this.app.toast((await this.bridge.copy(text)) ? said : T.diag.noCopy); }
  /** What was bought in this profile and waits to go to the career: { coins, gems }, or null: nobody has asked the server yet. */
  get waits() { const s = this.app.acc?.state; return s ? s.bought || {} : null; }
  /** Something of it may be there, and the pages where it is carried are shut for now: the way is here. What is paid is his also then. */
  get stuck() { const b = this.waits; return !!this.app.member && !this.app.accounts && (!b || b.coins > 0 || b.gems > 0); }
  /** Off to the career, with the question of the shop (market.js): the Monete first, and then this again for the gems. */
  async carry(el) {
    if (this.app.quick?.()) return; el?.closest?.('.modal')?.remove(); const c = this.app.career, has = () => `${c?.s?.purse} ${c?.s?.gems}`, had = has(), A = await this.account(); if (!A) return; const b = this.waits || {}, cur = ['coins', 'gems'].find((k) => b[k] > 0), again = () => { if (this.app.ui.root.querySelector('[data-at="privacy"]')) this.page(); }; if (!cur) { again(); if (has() === had) this.app.toast(T.privacy.carryNone); return; } (await A.store())?.carry(cur, b[cur], '', again);
  }
  /** What goes with the profile. Until the server has said what is there, everything that could be. */
  losing() { const s = this.app.acc?.state, l = s?.orders || []; return T.privacy.eraseSay(s ? { wait: T.money.both(this.waits), some: l.some((o) => o.left > 0), paid: l.length > 0 || !!s.noads } : {}); }
  /** Twice, and the second time with a box to be ticked: nothing comes back from this. What was bought and waits is said, and can be carried first; it is asked of the server while the question is already there. */
  async eraseAsk() {
    const P = T.privacy, ask = () => { const b = this.waits, go = (b?.coins > 0 || b?.gems > 0) && this.app.career?.safe; return this.up(`<h2>${P.eraseAsk}</h2><p>${this.losing()}</p>${go ? btn('prv', P.carryFirst, 'wide', 'carry') : ''}<div class="ways">${btn('prv', P.eraseNo, 'red', 'shut')}${btn('prv', P.eraseGo, 'ghost', 'eraseGo')}</div>`, P.eraseAsk); };
    const e = ask(); if (this.waits) return; const A = await this.account(); if (A && this.waits && e.isConnected) { e.remove(); ask(); }
  }
  eraseSure(el) {
    const P = T.privacy; el.closest('.modal').remove(); const e = this.up(`<h2>${P.eraseSure}</h2><p>${this.losing()}</p><label class="ok7"><input type="checkbox"><span>${P.eraseTick}</span></label><div class="ways">${btn('prv', P.eraseNo, '', 'shut')}<button class="btn red" data-a="prv" data-v="eraseYes" disabled>${P.eraseYes}</button></div>`, P.eraseSure);
    const box = e.querySelector('input'); box.onchange = () => { e.querySelector('[data-v="eraseYes"]').disabled = !box.checked; };
  }
  async erase(el) { const A = await this.account(); if (!A) return; const no = await A.leaving(el); if (no !== '') return no && this.app.toast(T.online.errors[no]); if (el?.isConnected === false) return; const out = await A.talk('erase', { sure: true }, el); if (!out) return; if (out.error && out.error !== 'auth') return this.app.toast(T.online.errors[out.error] || T.online.errors.bad); A.forget(); this.page(); this.app.toast(T.privacy.erased); }
}
