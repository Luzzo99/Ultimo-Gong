// What the game does on the pages of the career, and the videos that somebody asks for: methods of App, joined in main.js. None has the name of a method that is there already (tests/seams.test.mjs).
import { abt } from './bits.js';
import { GEAR, item, TABS, tabOf } from './career.js';
import { DIVISIONS } from './divisions.js';
import { ECO } from './economy.js';
import { metrics } from './metrics.js';
import { shelfOf, SHELVES, wareName } from './pages-money.js';
import { FINISHERS, MOVES } from './specials.js';
import { T } from './text.js';
import { Till } from './till.js';

const TWICE = 420, AGAIN = 20000; // ms: a second touch so soon after something has been paid, or taken, was not meant for what has come under the finger since; how long before whoever did not say what gems are worth is asked again
export const CareerApp = {
  /** Its actions, by name: see doRing() in app-ring.js. */
  doCareer(v, el) {
    const from = () => el.closest('[data-page]')?.dataset.page;
    return {
      me: () => this.myself(), division: () => this.league(v), cups: () => this.trophies(v),
      bag: () => { const at = from(); if (at !== 'bag') this.bagAt = { from: at === 'custom' ? 'custom' : 'me' }; this.ownBag(v in TABS ? v : ''); }, fit: () => this.ownBag(this.bagAt?.tab, v),
      bare: () => { if (this.quick()) return; const was = this.career.s.gear[v], shop = from() === 'shop'; if (this.career.bare(v)) this.sound.play('stamp', { v: 0.4, r: 1.2 }); if (shop) this.locker(tabOf(v), was); else this.ownBag(this.bagAt?.tab, was); }, // the piece just taken off is the one looked at, so that it can be put back
      // The shop: a shelf, a place of the gear, something looked at; then what is paid. v: the thing, or the thing and gems (g_bora:gems).
      shop: () => (from() === 'combos' && this.lock ? this.shelf(this.lock.shelf, this.lock.sel) : this.locker()), locker: () => this.locker(), shelf: () => this.shelf(v), slot: () => this.locker(v), try: () => this.shelf(shelfOf(v), v),
      buy: () => { const [id, by = 'coins'] = v.split(':'); if (this.quick()) return; if (by === 'gems' || Object.hasOwn(ECO.packs, id)) { this.asks5(); this.askBuy(id, by); } else this.pays(id, by); },
      buyYes: () => { if (this.hasty()) return; const D = this.deal; this.deal = null; if (!D) return; if (this.career.price(D.id)?.[D.by] !== D.n) { this.toast(T.store.moved); return this.shelf(shelfOf(D.id), D.id); } this.pays(D.id, D.by); }, // the price that he has read, or nothing
      buyNo: () => { const D = this.deal; this.deal = null; if (D) this.shelf(shelfOf(D.id), D.id); },
      prizes: () => { this.onway = this.mode === 'result'; if (this.onway) { this.dropBout(); this.toHall('prizes'); this.mode = 'menu'; } this.rewards(); }, onward: () => { this.onway = false; this.part(); this.after(); }, below: () => this.ui.below(),
      bring: () => this.bring5(v, el), claim: () => this.takes(v), trust: () => { const got = this.career.trust(); if (got?.coins || got?.gems) this.toast(T.money.page.kept(got)); this.rewards(); }, watch: () => this.watches(v, from()),
    };
  },
  /** His own page. */
  myself() { this.seat('me'); this.ui.me(); },
  /** One of the five divisions, 0 to 4; '' or nothing: the one looked at last while he was away from it on its account, or else the one where he is. */
  league(v) { const k = v === undefined ? this.leagueAt : v === '' ? undefined : +v; this.leagueAt = DIVISIONS[k] ? k : undefined; this.seat('division'); this.ui.division(this.leagueAt); },
  /** The eight cups, open on one of them. */
  trophies(v = '') { this.seat('cups'); this.ui.cups(v); },
  /** What he owns to wear: tab, one of TABS or '' for everything; sel: a piece tried on, seen on him from near like in the shop. */
  ownBag(tab = '', sel = '') {
    const s = this.career.s, g = GEAR.some((x) => x.id === sel) && s.own.includes(sel) ? item(sel) : null, B = (this.bagAt = { from: 'me', ...this.bagAt, tab, sel: g ? sel : '' });
    this.seat('shop', g ? { ...this.career.player(), look: this.career.look({ ...s.gear, [g.slot]: sel }) } : this.career.player(), g ? { slot: g.slot } : {}); this.ui.mybag(tab, B.sel, B.from);
  },
  // ---- the shop -------------------------------------------------------------------------------------------------------
  /** Gear for the money of the career, tried on before it is paid. tab: one of TABS; sel: the piece looked at. just: he has bought it now. */
  locker(tab = 'gloves', sel = '', just = false) {
    this.price5(); const s = this.career.s; sel ||= s.gear[TABS[tab][0]]; const at = item(sel).slot; this.lock = { shelf: 'gear', slot: tab, sel };
    this.seat('shop', { ...this.career.player(), look: this.career.look({ ...s.gear, [at]: sel }) }, { slot: at }); this.ui.locker(tab, sel, just);
  },
  /** One of the four shelves, open on something of it: at first on what he has not got. Whoever is before the glass wears a whole pack, when it is one of clothes. */
  shelf(k, sel = '', just = false) {
    if (!SHELVES.includes(k)) k = 'gear'; if (k === 'gear') return item(sel) ? this.locker(tabOf(item(sel).slot), sel, just) : this.locker(); this.price5(); const c = this.career, s = c.s, kept = this.lock?.shelf === k ? this.lock : null, l = k === 'bank' ? [] : Object.keys(ECO[k]); sel ||= kept?.sel || l.find((id) => c.price(id)) || l[0] || '';
    this.lock = { shelf: k, slot: this.lock?.slot, sel }; const set = k === 'packs' ? ECO.packs[sel].of.filter((x) => item(x)) : []; this.seat('shop', set.length ? { ...c.player(), look: c.look({ ...s.gear, ...Object.fromEntries(set.map((x) => [item(x).slot, x])) }) } : c.player(), set.length ? { slot: 'pack' } : undefined);
    if (k === 'moves') this.ui.movesShelf(sel, just); else if (k === 'packs') this.ui.packsShelf(sel); else this.bank5();
  },
  /** The shelf of the money, and what may come to it while it is there: a video, and what was bought online and waits to be brought here, that the server is asked about only when nobody has done it yet, and only for a profile that this phone has. */
  bank5() {
    this.ui.bankShelf(!!this.film); this.filmed5(() => this.again5());
    if (!this.acc?.state) this.profile5().then((A) => { const b = A?.state?.bought; if ((b?.coins > 0 || b?.gems > 0) && !this.ui.root.querySelector('.modal')) this.again5(); });
  },
  /** The profile online that this phone has, with what the server says of it: asked for only when nobody has done it yet, and two who want it together wait for the same answer. Null: nobody has answered, or there is no profile. Then nothing is asked: the first thing that the server would do is to make one. */
  async profile5() {
    if (!this.accounts || !this.member) return null; if (this.acc?.state) return this.acc;
    return (this.hailing ||= this.online(true).then(async (A) => (!A?.token || (await A.hail()).error ? null : A)).finally(() => { this.hailing = null; }));
  },
  /** What this many gems are worth in money: what the shop online says of them (worth() in account.js), wherever the career asks for gems. Null where nobody takes any money for them, and where it is not known; '' while it is on its way. */
  worth5(n) { return (this.accounts && (this.acc?.worth(n) || (this.host.money && this.till5?.worth(n, this.pack5())))) || (this.pricing ? '' : null); },
  /** The smallest pack as the server says it to every phone (remote.js), for whoever has no profile yet: only in an app, where the store of the phone knows what it costs. */
  pack5() { return this.member ? null : this.host.remote?.c.gem; },
  /** Gets to know it before the shop online has been opened. The profile says which is the smallest pack, or what the server says to everybody where there is none, and, in an app, the store of the phone how much it costs: without both there is no figure at all. When it comes it is written in the page that is there. */
  price5() {
    if (this.pricing || !this.accounts || !this.host.money) return; const A = this.acc, t = performance.now(), pack = this.pack5(); if (this.member ? A?.state && (!A.sells || !A.state.gem || A.worth(1)) : !pack || !(this.till5 ||= new Till({ app: this })).native || this.till5.worth(1, pack)) return; if (t - (this.pricedAt ?? -AGAIN) < AGAIN) return; this.pricedAt = t;
    this.pricing = (this.member ? this.profile5().then((P) => P?.sells && P.state.gem && P.till.load([P.state.gem.id])) : this.till5.load([pack.id])).catch(() => {}).then(() => { this.pricing = null; this.ui.priced?.(); });
  },
  /** That shelf once more, if he is still in front of it. */
  again5() { return this.lock?.shelf === 'bank' && !!this.ui.root.querySelector('[data-shelf="bank"]') && (this.ui.bankShelf(!!this.film), true); },
  /** Something has come to the purse, or waits to be brought here, and nobody touched anything on this page: the one that is open and says how much there is of it is drawn again, where it was. What Ada was saying is put back, and measured again: the live picture begins below it. Under a question it stays as it is: whoever answers draws it. */
  anew5() {
    const U = this.ui, R = U.root, at = this.mode === 'menu' && !R.querySelector('.modal') && R.querySelector('[data-page]')?.dataset.page, { shelf, slot, sel } = this.lock || {}, said = R.querySelector('.note1')?.innerHTML;
    if (at === 'home') { U.hub(); if (said) { U.root.querySelector('.note1').innerHTML = said; U.look(); } } else if (at === 'me') U.me(); else if (at === 'prizes') U.prizes(!!this.film, this.onway ? 'onward' : 'hub'); else if (at === 'shop' && shelf) ({ gear: () => U.locker(slot, sel), moves: () => U.movesShelf(sel), packs: () => U.packsShelf(sel), bank: () => U.bankShelf(!!this.film) })[shelf]();
  },
  /** Brings here the Monete, or the gems, that wait in the profile online: the question and the journey are those of the shop there (market.js), over this page. */
  async bring5(k, el) {
    if (this.quick()) return; el.classList.add('sent'); const A = await this.account(), M = A && (await A.store()), n = A?.state?.bought?.[k]; el.classList.remove('sent'); if (!M || !this.ui.root.querySelector('[data-shelf="bank"]')) return; if (n > 0) M.carry(k, n, '', () => this.again5()); else this.again5();
  },
  /** Two quick touches are one. By the clock that only goes forward: the one of the phone may be put back while the game is open. */
  quick() { return !!this.paidAt && performance.now() - this.paidAt < TWICE; },
  /** A question about something that is paid, or that does not come back, has just come up. hasty: nobody can have read it yet: a yes so soon is the second of two quick touches on the button that has brought it. */
  asks5() { this.askAt = performance.now(); },
  hasty() { return !!this.askAt && performance.now() - this.askAt < TWICE; },
  /** Something has been paid. The wait begins again once the new page can be seen: on a slow phone that comes later than the wait would last, and the second touch would fall on what has moved under the finger. */
  paid5() { const now = () => { this.paidAt = performance.now(); }, next = globalThis.requestAnimationFrame; now(); next?.(() => next(now)); },
  /** Gems, and several things at once, are asked about before they are paid: and what the gems are worth in money is under the question. */
  askBuy(id, by) {
    const c = this.career, p = c.price(id), S = T.money.shop; if (c.hinder(id, by)) return this.shelf(shelfOf(id), id); this.deal = { id, by, n: p[by] };
    this.ui.confirm(S.ask(wareName(id), by === 'gems' ? T.gm(p.gems) : T.pt(p.coins)), S.yes, 'buyYes', S.no, 'buyNo', (by === 'gems' ? abt(p.gems, this.worth5(p.gems)) : '') + (p.ids.length > 1 ? T.store.ask(p.ids.map(wareName).join(', ')) : ''));
  },
  /** Pays for something and says it; when it cannot be, the page says why. */
  pays(id, by) {
    const c = this.career, p = c.price(id), ok = c.buy(id, by); if (ok) {
      this.paid5(); this.sound.play('coins'); this.buzz('success'); this.toast(T.money.shop.got(wareName(id))); metrics.log('spend_virtual_currency', { virtual_currency_name: by === 'gems' ? 'gemme' : 'monete', value: p[by], item_name: id }); for (const x of p.ids) if (MOVES[x] || FINISHERS[x]) metrics.log('move_unlocked', { move_id: x, way: by === 'gems' ? 'gemme' : 'monete' });
    } this.shelf(shelfOf(id), id, ok); return ok;
  },

  // ---- the rewards ------------------------------------------------------------------------------------------------------
  /** What there is to take. It is on the screen at once; a video, where there is one, comes in at the end of it when the network has answered. onway: he comes from the page of a result, and the arrow goes on from there, as «Continua» would have. */
  rewards() {
    const late = this.career.tick(); if (late) this.career.save(); if (late?.coins || late?.gems) this.toast(T.money.page.kept(late));
    const back = this.onway ? 'onward' : 'hub'; this.seat('prizes'); this.ui.prizes(!!this.film, back); this.filmed5(() => !!this.ui.root.querySelector('.prizes') && (this.ui.prizes(true, back), true));
  },
  /** Asks for a video when none is ready, and draws again only when there is one and he is still there. again: true when it has. One that comes when nobody waits for it any more finds its place all the same, if this is still the page that has asked last. Over a question nothing is drawn: whoever answers draws it. */
  filmed5(again) {
    if (this.film) return; const n = this.filmsAt = (this.filmsAt || 0) + 1, put = (f) => { if (f && this.mode === 'menu' && !this.ui.root.querySelector('.modal') && again()) metrics.log('video_offer', { placement: 'video' }); return f; };
    this.reel().then(put).then(async (f) => { if (!f && (await this.ads.late?.()) && n === this.filmsAt) put(await this.reel()); });
  },
  /** Takes one reward, or all those that are ready. Nothing happens twice: what has been taken is no longer there. */
  takes(id) {
    if (this.quick()) return; const c = this.career, l = c.claims().filter((x) => x.ok && (id === 'all' || x.id === id)), sum = { coins: 0, gems: 0 }; let n = 0;
    for (const x of l) { const got = c.claim(x.id); if (!got) continue; n++; sum.coins += got.coins; sum.gems += got.gems; this.told5(got, { in: 'access', day: 'mission', week: 'mission', feat: 'feat' }[x.kind]); if (x.kind === 'feat') metrics.log('unlock_achievement', { achievement_id: `feat_${x.id.slice(5)}` }); }
    if (n) { this.paid5(); this.sound.play('coins'); this.buzz('success'); this.toast(T.money.page.got(sum)); } this.rewards();
  },
  told5(got, source) { for (const [k, name] of [['coins', 'monete'], ['gems', 'gemme']]) if (got[k]) metrics.log('earn_virtual_currency', { virtual_currency_name: name, value: got[k], source }); },

  // ---- the videos ---------------------------------------------------------------------------------------------------------
  /** The end of a fight of the career that he has won: a video is asked for while the end is still being looked at, so that the page of the result knows from the start whether there is one. */
  twice(r) { if (r.winner !== 'p' || !this.card5()) return; this.reel().then((f) => { if (f) metrics.log('video_offer', { placement: 'double' }); }); },
  /** Is this fight one with a purse? */
  card5() { return !this.friend?.active && !this.card?.free; },
  /** From a touch on a button that says so. what: 'double', the prize of the last fight once more, or 'video', the gems of the day; at: the page it was on. Only what has been watched to the end pays, and once. */
  async watches(what, at) {
    const seen = await this.screen(what), got = seen === true ? (what === 'double' ? this.career.double(this.out) : this.career.claim('video')) : null; if (got) { this.ads.pending = false; this.sound.play('coins'); this.buzz('success'); this.toast(T.money.page.got(got)); this.told5(got, what); }
    if (at === 'prizes') return this.ui.root.querySelector('.prizes') && this.rewards(); if (at === 'shop') return this.ui.root.querySelector('[data-shelf="bank"]') && this.shelf('bank');
    const b = this.ui.root.querySelector('.film7'); if (!b) return; if (got) { b.remove(); this.ui.root.querySelector('.gain')?.insertAdjacentHTML('afterbegin', `<span>+ ${T.pt(got.coins)}</span>`); this.ui.room7(); return; }
    b.disabled = true; if (await this.reel()) b.disabled = false; else b.remove(); // closed too early: it can be tried again only if there is another one
  },
  /** A video that is ready to be shown, or null. Asked for once and kept until it is used; two who ask together wait for the same answer. Whoever draws a page with a button for it calls this first: without a video there is no button. */
  async reel() { return (this.film ||= await (this.filming ||= this.ads.offer().catch(() => null).finally(() => { this.filming = null; }))); },
  /** From a tap, never by itself. place: what it is for. True: watched to the end; false: closed before; null: nothing was shown. */
  async screen(place) {
    const play = this.film; this.film = null; if (!play) return null; const seen = await play().catch(() => null);
    metrics.log(seen ? 'video_reward' : 'video_skipped', { placement: place }); if (!seen) this.toast(seen === null ? T.money.page.gone : T.money.page.missed); return seen;
  },
};
