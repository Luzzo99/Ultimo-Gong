// What reaches the game from outside it: the app around it (bridge.js), what the server says when it is opened (remote.js), what may leave the phone (privacy.js), the strip of the advertisements. In a browser, with no server,
// everything here stays still. One place, so that the rest of the game only has to say what happens.
import { shell } from './bridge.js';
import { Banner } from './ads.js';
import { owed } from './clips.js';
import { tune } from './economy.js';
import { metrics } from './metrics.js';
import { Privacy } from './privacy.js';
import { Remote } from './remote.js';
import { afloat, LATER, papers } from './till.js';
import { esc } from './hud.js';
import { T } from './text.js';

const SIDES = { t: '--st', r: '--sr', b: '--sb', l: '--sl' }, CALM = ['title', 'menu']; // the edges of the screen as the app measures them; where the game is not being played
const root = () => document.documentElement.style;

export class Outside {
  constructor(app) {
    Object.assign(this, { app, bridge: shell, keyboard: false, edges: {}, at: '', last: '', deep: null, asleep: false, late: false, wait: 0, tries: 0 }); this.remote = new Remote({ told: () => this.heard() }); tune(this.remote.c.career); this.privacy = new Privacy(app); this.banner = new Banner(shell, { lay: (px) => { root().setProperty('--ad', `${px}px`); document.documentElement.classList.toggle('ad', px > 0); } });
    if (shell.inside) this.insets(shell.host.insets || {}); app.ads.limit(this.remote.ads);
  }
  /** Real money may be spoken of. */
  get money() { return this.privacy.money && !this.remote.stop.shop; }
  /** The parts online are shut for now, or this version of the app is too old for them. */
  get shut() { return this.remote.stop.online || this.remote.old(shell.host); }
  /** Why, for whoever knocks at a door that was drawn before. */
  get why() { return this.remote.old(shell.host) ? T.notice.old[1] : T.notice.shut; }

  /** The server is asked as soon as the game is opened: where there is something on the main page, or advertisements, that it may have stopped or opened again. What it said the last time has no say in this, or a door once shut would stay shut. */
  get early() { const A = this.app; return shell.inside || !!A.traded || !!A.ads.net; }

  /** Once the title is on the screen. */
  start() {
    const B = shell, A = this.app; if (this.early) this.remote.ask(); if (!B.inside) return; // with the live fights alone, in a browser, only whoever opens the page of Multiplayer calls the server: App.post()
    new MutationObserver(() => { if (this.late) return; this.late = true; queueMicrotask(() => { this.late = false; this.seen(); }); }).observe(A.ui.host, { childList: true, subtree: true });
    B.hear('app.insets', (d) => { this.insets(d); A.layout(); this.look(); }); B.hear('app.back', () => this.back()); B.hear('app.pause', () => { this.asleep = true; A.away(); }); B.hear('app.resume', () => { this.asleep = false; A.back(); this.remote.ask(); this.soon(); }); B.hear('store.update', (d) => this.sold(d));
    B.hello().then((r) => { if (r.insets || r.keyboard !== undefined) { this.insets({ ...r.insets, keyboard: r.keyboard }); A.layout(); } this.seen(); }); addEventListener('resize', () => this.look()); addEventListener('online', () => { this.soon(); this.privacy.retry(true); }); for (const k of ['focusin', 'focusout']) addEventListener(k, () => setTimeout(() => this.look(), 0)); this.sweep();
  }
  insets(d) { for (const k in SIDES) if (Number.isFinite(d[k])) { this.edges[k] = Math.max(0, Math.min(200, d[k])); root().setProperty(SIDES[k], `${this.edges[k]}px`); } if (typeof d.keyboard === 'boolean') this.keyboard = d.keyboard; }
  /** What the server says of the numbers of the career (economy.js). Never in the middle of a fight or of an exercise: then they wait for the next page of the menu, hub() in main.js; and never under a page that is open, see heard(). */
  numbers() { this.unheard = !CALM.includes(this.app.mode); if (!this.unheard) tune(this.remote.c.career); }
  /** The server has said something new. A page of the career that is open says what things cost, or what they pay, and what is on the button is what has to happen: the numbers are taken at once only where none is written, the title and the main page with nothing over it. */
  heard() { if (this.page === 'title' || (this.page === 'home' && !this.modal)) this.numbers(); else this.unheard = true; this.app.ads.limit(this.remote.ads); this.look(); if (this.app.mode === 'menu' && this.page === 'home') this.app.ui.strip(); this.app.heardLive(); } // under a question too: it is the only time that it is drawn

  // ---- the page on the screen -----------------------------------------------------------------------
  get root() { return this.app.ui.root; }
  /** Its name, the same for the statistics and for the strip. */
  get page() { const e = this.root.firstElementChild; if (!e) return this.app.mode; const k = e.dataset.at || e.dataset.page || e.classList[1] || e.classList[0] || ''; return k === 'market' ? { wait: 'market' }[(e.dataset.view || '').split(':')[0]] || `market_${(e.dataset.view || '').split(':')[0]}` : k; }
  get modal() { return this.root.querySelector('.modal'); }
  /** Something has changed on the screen. */
  seen() {
    const p = this.page, A = this.app; this.privacy.again(); if (p !== this.at) { this.at = p; if (p && p !== 'title') { metrics.log('screen_view', { screen_name: p, screen_class: 'web' }); metrics.user('career_stage', A.career.s.at); metrics.user('no_ads', A.ads.removed); } }
    if (A.mode === 'menu' && (p === 'home' || p === 'career')) { this.remote.ask(); this.ask(A.career.s.fights > 0); A.ads.warm(); if (this.swept === false) this.sweep(); } this.look();
  }
  look() {
    const A = this.app, P = this.privacy, typing = this.keyboard || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range' && document.activeElement.type !== 'checkbox', p = this.page, modal = !!this.modal;
    this.banner.look({ mode: A.mode, page: p, modal, keyboard: typing, w: innerWidth, h: innerHeight, ok: A.ads.on && !A.ads.spared && P.s.can && !!P.s.age && !P.child && this.remote.ads.banner && A.ads.net?.started });
    const deep = !CALM.includes(A.mode) || modal || !!this.root.querySelector('.head .icon'); if (deep !== this.deep && shell.platform === 'android') { this.deep = deep; shell.tell('app.depth', { back: deep }); }
  }
  /** What has to be asked once (privacy.js), if this is the moment. */
  ask(first = true) { return this.privacy.open(first); }
  /** Something about what may be shown or sold has changed. */
  fresh() { const S = this.app.acc?.shop; if (S?.open) { S.draw(); S.stock(); } else { this.app.acc?.again(); this.app.anew5?.(); } this.look(); }

  // ---- what has happened, for the statistics ------------------------------------------------------------
  /** A fight begins. c: how it was dealt, f: who is in the other corner. */
  began(c, f) { if (!c?.net) metrics.log('level_start', { level_name: this.level(c, f) }); }
  level(c, f) { return c?.free ? 'free' : c?.stop?.id || f?.id; }
  /** It is over. out: what the career has made of it, or null against another phone. who: whoever has grown with it. */
  ended(r, out, c, f, who = 'me') {
    const win = r.winner === 'p'; if (c?.net || !out) return metrics.log('duel_end', { success: win }); metrics.log('level_end', { level_name: this.level(c, f), success: win, method: r.how, round: r.round }); this.grew(out.growth, who); if (out.title) metrics.log('unlock_achievement', { achievement_id: `belt_${out.stop?.id || f?.id}` });
    if (out.circuit) metrics.log('unlock_achievement', { achievement_id: `circuit_${f?.id}` }); if (out.crown) metrics.log('unlock_achievement', { achievement_id: 'crown' }); if (out.world) metrics.log('unlock_achievement', { achievement_id: 'world' }); for (const k of ['moves', 'finishers']) for (const id of out.learned?.[k] || []) metrics.log('move_unlocked', { move_id: id, way: 'career' });
  }
  grew(g, who) { if (g?.up > 0) metrics.log('level_up', { level: g.level, character: who || 'me' }); }
  /** An exercise of the career is over. */
  trained(kind, stars, r) { metrics.log('training_end', { drill: kind, stars }); this.grew(r.growth, r.who); }

  // ---- the button of Android --------------------------------------------------------------------------
  /** Back: whatever is on top goes away; in a fight and in an exercise it is the pause; on the main page the app does as the phone wants. */
  back() {
    const A = this.app, B = this.modal, m = A.mode; if (['advert', 'loading', 'boot', 'dead'].includes(m) || A.ads.hushed) return;
    if (!A.paused && !A.sheet && ['fight', 'intro', 'drill', 'lesson'].includes(m) && !B) return A.pause(); if (m === 'result') return this.root.querySelector('[data-a="after"], [data-a="netOut"]')?.click(); A.walk('back');
  }

  // ---- purchases and videos of another moment ------------------------------------------------------------
  /** What was paid and has not arrived, first, and a video that was watched and not paid: looked for when the game is opened, without anybody having to ask, and then again, later and later, until the server has answered. Only between fights, and only where there is a profile; also
   *  while the parts online are shut, that stops nothing of what is paid. The profile is asked also when it has not said yet whether it has paid for no advertisements. */
  async sweep() {
    const A = this.app; clearTimeout(this.wait); this.wait = 0; this.swept = false; if (!CALM.includes(A.mode)) return; this.swept = true; if (!A.member) return; let some = papers().length > 0 || afloat() || !!owed() || (A.ads.on && A.ads.unsure); if (!some && shell.has('store')) try { some = !!(await shell.ask('store.owed')).items?.length; } catch { /* the store does not answer: the next time */ }
    if (!some) return; const acc = await A.online(), no = acc && !acc.state && (await acc.hail()).error; if (LATER.includes(no)) return this.later(); if (!acc || no) return;
    if (afloat()) { if (LATER.includes((await acc.hail()).error)) return this.later(); acc.till.float(false); } // what had already left the account has come with that answer
    await acc.till.sweep((name) => A.toast(T.online.market.got(name))); if (acc.till.due) this.later(); else { this.tries = 0; acc.clips.claim(); } if (A.mode === 'menu') this.fresh();
  }
  /** The server did not answer: it is asked again after a while, or as soon as there is a sign that it could (soon). */
  later() { clearTimeout(this.wait); this.wait = setTimeout(() => this.sweep(), Math.min(600000, 15000 * 2 ** this.tries++)); }
  soon() { if (this.wait) { this.tries = 0; this.sweep(); } }
  /** The store has something to say by itself: a purchase that a parent has approved, one made outside the game, a refund. A receipt goes to the server in any case. */
  async sold(d) {
    if (d.state === 'pending') return this.app.toast(T.online.market.bank.late); if (!d.receipt) return; const A = this.app; if (d.state === 'refunded') { if (!A.member) return; const acc = A.acc || (await A.online()); if (!acc) return; if (!acc.state) await acc.hail(); await acc.ask('receipt', { receipt: String(d.receipt) }); return this.fresh(); }
    if (A.acc?.till.buying) return; this.sweep();
  }

  // ---- what the server has to tell, on the main page ---------------------------------------------------------
  /** The one line that there is room for: a version that is too old first, then what is going on, what is on offer, the news. Null: nothing, as nearly always. What is going on pays in Coins, and what is on offer is in the shop of the account: only where there is one. */
  get notice() {
    const N = T.notice, R = this.remote; if (R.old(shell.host)) return { k: 'old', title: N.old[0], text: N.old[1] }; const e = this.app.accounts && R.live('events')[0]; if (e) return { k: 'event', ...e }; const o = this.app.accounts && R.live('offers')[0]; if (o) return { k: 'offer', ...o, title: o.title || N.offer, text: o.text || (o.off ? N.off(o.off) : ''), go: true }; const n = R.live('news')[0]; return n ? { k: 'news', ...n } : null;
  }
  /** That line, or ''. */
  strip() { const n = this.notice; if (!n) return ''; if (n.k === 'offer' && this.last !== n.id) { this.last = n.id; metrics.log('offer_view', { offer_id: n.id }); } const does = n.go ? 'market' : n.url ? 'notice' : ''; return `<${does ? `button data-a="${does}"${n.url && !n.go ? ` data-v="${esc(n.url)}"` : ''}` : 'div role="status"'} class="strip" data-kind="${n.k}"><img src="assets/icon.png" alt=""><span class="grow"><b>${esc(n.title)}</b><span>${esc(n.text)}</span></span>${does ? `<span class="cta">${n.go ? T.notice.go : T.notice.open}</span>` : ''}</${does ? 'button' : 'div'}>`; }
}
