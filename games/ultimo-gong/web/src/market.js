// «Vetrina», the online shop, and all that has to do with what somebody owns there: the shelves, the card of a thing, the confirmation, what he has, the goals, the two currencies, the orders, the code of
// his profile. It comes only when it is asked for (account.js), and only where there is a server. What things are is in wares.js; what they cost, whether they can be had and what is left is what the server
// says, asked again before every yes. Euros are written only when the server says that somebody takes them (pay): otherwise nothing here speaks of them.
// Its buttons have one action, 'mk', and what they want is in the value: 'card:fulmine'. The other words of the shop (buy, wear, slot, try) belong to the career.
import { ALL } from './roster.js';
import { btn, coins, edges, face, gems, head, ico, mug, picture, punchSign, purses, rankBadge, tenBars } from './bits.js';
import { division } from './divisions.js';
import { here, need } from './more.js';
import { esc } from './hud.js';
import { deedSign, icon, moveSign } from './icons.js';
import { makeKey } from './account.js';
import { shell } from './bridge.js';
import { LATER } from './till.js';
import { metrics } from './metrics.js';
import { menu, swatch } from './pages.js';
import { waiting } from './pages-money.js';
import { profile } from './profile.js';
import { overall, recipe, STATS, TIERS } from './stats.js';
import { dots, T } from './text.js';
import { FINISHERS, MOVES, waysTo } from './specials.js';
import { kitted, leaves, MINE, SHELVES, ware, WARES, where } from './wares.js';
import { stop } from './world.js';

const ASKS = ['want', 'euro', 'carry', 'refund', 'video'], YESES = ['yes', 'take', 'test', 'freshYes'], ORDERS = 10, FRESH = 60000, LINGER = 250, CODE = /[a-f0-9]{24}\.[a-f0-9]{48}/; // the buttons that open a purchase, or begin one; those that answer yes to something that is paid, or does not come back; how many orders the server shows at most; how long a list of prices is good for on the screen, how long something is looked at before it is put on him, what a code looks like
const TILES = { upgrades: 'kit', gear: 'trunks', custom: 'comb', moves: 'gong', arenas: 'ropes' }, SIGN = { kit: 'kit', outfit: 'trunks', gloves: 'glove', hair: 'comb', beard: 'comb', ink: 'pen', style: 'pen', finisher: 'gong', move: 'combos', recipes: 'combos', arena: 'ropes', guard: 'faces', wraps: 'mitts' };
const HOUR = 3600000, cur = { coins, gems }, colours = (l) => `<span class="sw">${l.map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
const shelfOf = (w) => SHELVES.find((s) => s.kinds.includes(w.kind));

export class Market {
  constructor(acc) { Object.assign(this, { acc, app: acc.app, ui: acc.app.ui, at: { k: 'home' }, path: [], from: 'online', list: null, when: -1e9, who: '', deal: null, flat: '', late: false, shown: '', bad: '', bare: false }); }
  /** One of its pages is on the screen. */
  get open() { return !!this.ui.root.querySelector('[data-page="market"]'); }
  get s() { return this.acc.state; }
  /** Who takes real money, or null: then there is no euro on any page. */
  get pay() { return this.acc.sells; }
  /** The price in money of something on the list, as it is written here; '': no money for it. p: { eur, id }. */
  cash(p, id = p?.id) { return this.pay && p ? this.acc.till.cash(id, p.eur) : ''; }
  get card() { return this.at.k === 'card' ? ware(this.at.id) : null; }
  name(w) { return T.online.market.name(w); }
  own(id) { return this.s?.own?.[id]; }
  /** All of it is his, whether it can be used now or not. */
  mine(w) { return leaves(w.id).every((id) => this.own(id)); }
  held(w) { return leaves(w.id).some((id) => this.own(id)?.held); }
  /** What is chosen now, of the things that are worn or used one at a time. */
  on(w) { const s = this.s; return w.kind === 'move' ? this.acc.uses(w) : w.kind === 'kit' ? Object.values(s.kit || {}).includes(w.id) : w.gives ? w.kind === 'outfit' && w.gives.every((id) => s.wear?.[ware(id).kind] === id) : s.wear?.[w.kind] === w.id; }
  nick(id) { return id === 'me' ? this.acc.fighter('me').name.split(' ')[0] : ware(id).name; }

  // ---- buttons -----------------------------------------------------------------------------------------
  do(v = '', el = null, from = '') {
    const [k, a = '', b = ''] = v.split(':'), go = {
      '': () => this.back(), open: () => this.enter({ k: 'home' }, from || 'online'), home: () => this.go({ k: 'home' }), shelf: () => this.go({ k: 'shelf', id: a }, this.at.k === 'shelf'), card: () => this.go({ k: 'card', id: a }, this.at.k === 'card' && b === 'by'),
      bag: () => this.enter({ k: 'bag' }, from), goals: () => this.enter({ k: 'goals' }, from), bank: () => this.enter({ k: 'bank' }, from), code: () => this.enter({ k: 'code' }, from), who: () => { this.who = a; this.draw(); this.stand(); }, face: () => { this.at.face = a; this.draw(); this.stand(); },
      again: () => this.load(true), want: () => this.want(a, el), yes: () => this.buy(el), shut: () => { this.shut(); if (!this.open) this.app.anew5?.(); }, wear: () => this.wear(a, b, el), use: () => this.use(a, b), kit: () => this.dressKit(a, b, el), pupil: () => this.pupil(a, el), train: () => this.train(a, el), ring: () => this.ring(a, el), watch: () => this.watch(a),
      euro: () => this.euro(a || this.at.id, a), video: () => this.acc.clips.watch(a, el), order: () => this.order(el), test: () => this.test(a, el), refund: () => this.refund(a, el), carry: () => this.carry(a), take: () => this.take(el), restore: () => this.restore(el), copy: () => this.copy(), peek: () => { this.bare = !this.bare; this.draw(); }, login: () => this.login(el), fresh: () => this.freshAsk(el), freshYes: () => this.acc.renew(true, el), gym: () => { clearTimeout(this.soon); this.shut(); this.acc.show(); },
    }[k]; if (go && !(ASKS.includes(k) && this.app.quick?.()) && !(YESES.includes(k) && this.app.hasty?.())) return go(); // the second of two quick touches: on a window that has gone, it was not for the price that was under it; on a price, it is not the answer to the question that has come up
  }
  /** Into it from another page, or from one of its own to another. */
  enter(at, from) { if (!this.open) { this.from = from || (this.acc.open ? 'online' : this.from); metrics.log('shop_open', { from: this.from }); this.path = []; this.at = at; this.shown = ''; return this.show(); } if (this.at.k !== at.k) this.go(at); }
  /** over: in the place of the page that is there: going back does not pass through it. */
  go(at, over = false) { if (!over) this.path.push({ ...this.at, top: this.ui.root.querySelector('.market .scroll')?.scrollTop || 0 }); this.at = at; this.shut(); this.draw(); this.stand(); if (performance.now() - this.when > FRESH) this.load(); }
  back() {
    const was = this.path.pop(); if (was) { this.at = was; this.shut(); if (!this.s) return this.load(true); this.draw(); this.stand(); const e = this.ui.root.querySelector('.market .scroll'); if (e) e.scrollTop = was.top || 0; return; }
    clearTimeout(this.soon); this.acc.stop(); if (this.from === 'shop') this.app.shelf('bank'); else this.acc.show(); // whoever was being looked at goes: both pages put on the scene the one who belongs there
  }
  /** Opens it: at once with what is known, the prices when they come. */
  async show() { const { app, acc } = this; app.endDrill(); app.mode = 'menu'; app.veil(false); app.sound.music('lobby', 0.4); if (this.s || this.at.k === 'code') { this.draw(); if (this.s) this.stand(true); else this.seat(); } else this.say(`<p class="why pulse">${T.online.market.opening}</p>`); await this.load(!this.list || performance.now() - this.when > FRESH / 4); if (acc.state) this.sweep(); app.host.ask(); }
  /** What the server says now: who he is, if nobody has asked yet, and the prices. */
  async load(now = true) {
    if (!now || this.loading) return; this.loading = true; const { acc } = this; let out = {}; try { if (!acc.token || !this.s) out = await acc.hail(); if (!out.error) out = await acc.ask('shop'); } finally { this.loading = false; }
    if (!out.error) { const { wares = {}, gems = [], coins = [], pay = null, noads = null } = out; this.list = { wares, gems, coins, pay, noads }; this.when = performance.now(); this.bad = ''; this.stock(); } else this.bad = out.error;
    if (!this.open) return; if (this.at.k !== 'code' && (out.error === 'auth' || !this.s)) return this.trouble(out.error); this.draw(); this.stand();
  }
  /** The prices of the store of the phone, for all that could be bought there: they come after the page, and what the store does not know stays without a button. */
  async stock() { const L = this.list; if (!this.pay) return; const ids = [...L.gems, ...L.coins].map((p) => p.id).concat(L.noads ? ['noads'] : [], Object.keys(L.wares).filter((id) => L.wares[id].eur)); if ((await this.acc.till.load(ids)) && this.open) this.draw(); }
  /** What was paid and has not arrived yet: as soon as the page is open. */
  sweep() { this.acc.till.sweep((name) => { this.when = -1e9; this.app.toast(T.online.market.got(name)); if (this.open) { this.draw(); this.stand(); } else this.app.anew5?.(); }); }
  say(html) { this.ui.set(`<section class="screen pg shop market online" data-page="market" data-view="wait">${head(T.online.market.title, 'mk')}<div class="air sight" aria-hidden="true"></div><div class="desk">${html}</div></section>`); this.seat(); }
  trouble(code) { const E = T.online.errors; this.at = { k: 'home' }; this.path = []; this.say(`<p class="why bad" role="alert">${E[code] || E.bad}</p>${code === 'auth' ? btn('mk', T.online.market.code.have, 'red wide', 'code') + btn('acc', T.online.renew, 'ghost wide', 'fresh') : btn('mk', T.net.retry, 'red wide', 'again')}`); }
  /** One question, from a button: it says that it is waiting. Null: another one is on its way, or nobody is looking any more at the page it was for. */
  async talk(op, body, el) {
    const was = el?.classList.contains('btn') ? el.innerHTML : null, slow = was !== null && setTimeout(() => { el.style.minWidth = `${el.offsetWidth}px`; el.textContent = T.online.market.wait; }, 350); 
    try { return await this.acc.talk(op, body, el); } finally { clearTimeout(slow); if (was !== null) { el.innerHTML = was; el.style.minWidth = ''; } }
  }
  /** A no, in words. True: there was one, and it has been said. */
  no(out) { if (!out) return true; if (!out.error) return false; if (out.error === 'auth') { this.shut(); this.trouble('auth'); } else this.app.toast(T.online.errors[out.error] || T.online.errors.bad); return true; }

  // ---- who is behind the page ---------------------------------------------------------------------------------
  /** Who is looked at, and what on him: { who, slot: which part the camera goes to, wear: what is tried on }. */
  subject() {
    const w = this.card, k = this.at.k; if (!w) return { who: k === 'shelf' && this.at.id === 'upgrades' ? this.whom : 'me', slot: '' }; if (w.kind === 'fighter') return { who: w.id, slot: 'fighter' }; if (w.kind === 'pack') return { who: this.at.face || w.gives[0], slot: 'pack' };
    if (w.kind === 'kit') return { who: this.whom, slot: 'kit' }; if (MINE.includes(w.kind)) return { who: 'me', slot: w.gives ? ware(this.at.face)?.kind || 'fighter' : w.kind, wear: { ...this.acc.worn, ...Object.fromEntries(leaves(w.id).map((id) => [ware(id).kind, id])) } }; return { who: 'me', slot: w.kind };
  }
  /** The boxer that a kit is looked at on. */
  get whom() { return this.who && (this.who === 'me' || this.acc.has(this.who)) ? this.who : this.acc.pupil; }
  /** Puts him there. What is only passed by is not put on: a haircut or another body takes a moment. at once: the page has just been opened. */
  stand(now = false) {
    clearTimeout(this.soon); if (!this.s) return; const q = this.subject(), p = this.acc.fighter(q.who, q.wear ? { wear: q.wear } : {}), key = [p.id, p.south, p.look.mark || '', q.slot].join(), w = this.card, still = w?.kind === 'arena' ? `assets/halls/${w.ref}.webp` : '';
    if (still) { this.shown = key; return this.poster(still); } const same = this.shown.split(',')[0] === p.id; if (key === this.shown && !this.flat) return; if (!same && this.shown) this.poster(picture(p.id)); else if (this.flat) this.poster('');
    this.soon = setTimeout(async () => {
      if (!here(p.id)) { this.poster(picture(p.id)); const ok = await need(p.id).then(() => true, () => false); if (!this.open || this.key !== key) return; if (!ok) { this.late = true; return this.poster(picture(p.id)); } }
      if (!this.open || this.key !== key) return; this.shown = key; this.late = false; this.app.lobby.player(p); this.app.hall('market', { slot: q.slot }); this.poster('');
    }, now ? 0 : LINGER); this.key = key;
  }
  seat() { if (this.app.world !== this.app.lobby) { this.app.lobby.player(this.app.career.player()); this.app.hall('market'); } }
  /** A picture in the place of the scene: the poster of a boxer until his body is here, the photograph of a hall. */
  poster(src) { if (this.flat === src) return; this.flat = src; const e = this.ui.root.querySelector('.market .air'); if (!e) return; e.classList.toggle('flat', !!src); e.innerHTML = this.still(); }
  still() { return this.flat ? `<img src="${this.flat}" alt="" class="${this.flat.includes('/halls/') ? 'hall' : 'who7'}">${this.late ? `<p>${T.online.market.later}</p>` : ''}` : ''; }

  // ---- the pages -------------------------------------------------------------------------------------------------
  /** Draws the page where he is, and leaves everything else where it was: how far it was scrolled, and what is being confirmed. */
  draw() {
    const { root } = this.ui, M = T.online.market, view = [this.at.k, this.at.id].join(':'), old = root.querySelector('.market'), same = old?.dataset.view === view, keep = same ? [...old.querySelectorAll('.scroll, .lane, .chips')].map((e) => [e.scrollTop, e.scrollLeft]) : null, sheet = root.querySelector('.modal.mk'), typed = same && root.querySelector('.market .field')?.value;
    const [title, body] = this[`_${this.at.k}`]() || this._home(); this.acc.stop();
    this.ui.set(`<section class="screen pg shop market online" data-page="market" data-view="${view}">${head(title, 'mk', this.acc.wallet, title.length > 9 ? 'long' : '')}<div class="air sight${this.flat ? ' flat' : ''}" aria-hidden="true">${this.still()}</div><div class="desk${same ? '' : ' turn'}">${this.bad ? `<p class="why bad" role="alert">${this.list ? M.older : M.stale} <button data-a="mk" data-v="again">${T.net.retry}</button></p>` : ''}${body}</div></section>`, sheet);
    const now = this.ui.root, page = now.querySelector('.market'); // not the root of before: coming from another page, set() has made a new layer
    if (keep) [...page.querySelectorAll('.scroll, .lane, .chips')].forEach((e, i) => { if (keep[i]) [e.scrollTop, e.scrollLeft] = keep[i]; }); else for (const e of page.querySelectorAll('.lane, .chips')) { const on = e.querySelector('.on'); if (on) e.scrollLeft = on.offsetLeft - e.offsetLeft - e.clientWidth / 2 + on.clientWidth / 2; }
    if (sheet && sheet.parentNode !== now) now.append(sheet); if (typed) page.querySelector('.field').value = typed; this.acc.arm(page); this.spin(page.querySelector('.air'));
  }
  /** A finger on him turns him round. */
  spin(pad) {
    const L = this.app.lobby; let x = null; pad.onpointerdown = (e) => { if (this.flat) return; x = e.clientX; try { pad.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } L.turn(0); };
    pad.onpointermove = (e) => { if (x !== null) { L.turn((e.clientX - x) * 0.012); x = e.clientX; } }; pad.onpointerup = pad.onpointercancel = () => { if (x === null) return; x = null; L.turn(0, false); };
  }
  _home() {
    const M = T.online.market, W = T.online.wallet, s = this.s, sale = Object.entries(this.list?.wares || {}).find(([id, p]) => p.was && ware(id) && !this.mine(ware(id))), n = Object.keys(s.own || {}).filter((id) => ware(id)).length, tile = ([id, ic]) => `<button class="tl" data-a="mk" data-v="shelf:${id}">${icon(ic)}<b>${M.shelves[id][0]}</b><span>${M.shelves[id][1]}</span></button>`, quiet = this.app.ads.on && this.cash(this.list?.noads, 'noads'), wait = s.bought?.coins > 0 && this.app.career.safe; // Monete that have been paid for have nowhere else to go: they are said here too, and also while nothing is sold
    return [M.title, `<div class="scroll"><button class="lead7" data-a="mk" data-v="shelf:fighters"><i></i>${['fulmine', 'vespa'].map((id) => `<img src="${picture(id)}" alt="">`).join('')}<b>${M.shelves.fighters[0]}</b><span>${M.shelves.fighters[1]}</span></button>
      <div class="tls">${Object.entries(TILES).map(tile).join('')}</div>${wait ? `<button class="say ask" data-a="mk" data-v="carry:coins"><p>${T.money.carry.title}<b>${T.pt(s.bought.coins)}</b></p></button>` : ''}${sale ? `<button class="say ask" data-a="mk" data-v="card:${sale[0]}"><p>${M.offer}: ${esc(this.name(ware(sale[0])))}<b>${M.until(this.day(sale[1].until))}</b></p></button>` : ''}${quiet ? `<button class="say ask" data-a="mk" data-v="euro:noads"><p>${T.ads.remove}<b>${T.ads.once(quiet)}</b></p></button>` : ''}
      ${menu([['mk', M.bag.title, M.bag.say(n), 'box', '', 'bag'], ['mk', W.title, W.say((s.goals || []).filter((g) => g.done).length, (s.goals || []).length), 'aim', '', 'goals'], ...(this.pay ? [['mk', M.bank.title, M.bank.say, 'gem', '', 'bank']] : []), ['mk', M.code.title, M.code.say, 'key', '', 'code']], 'two')}</div>`];
  }
  /** One shelf: the boxers as cards, everything else a line each. */
  _shelf() {
    const M = T.online.market, s = SHELVES.find((x) => x.id === this.at.id) || SHELVES[0], all = WARES.filter((w) => !w.part && s.kinds.includes(w.kind) && (this.mine(w) || !this.list || this.price(w))), group = (k) => all.filter((w) => w.kind === k);
    const lbl = (t) => `<h3 class="lbl">${t}</h3>`, rows = (l) => `<ol class="rows">${l.map((w) => `<li>${this.row(w)}</li>`).join('')}</ol>`, tiers = [...TIERS].reverse().map((t) => [t.id, group('fighter').filter((w) => w.tier === t.id)]).filter(([, l]) => l.length);
    return [M.title, `<nav class="chips">${SHELVES.map((x) => `<button data-a="mk" data-v="shelf:${x.id}" class="${x === s ? 'on' : ''}" aria-pressed="${x === s}">${M.shelves[x.id][0]}</button>`).join('')}</nav><div class="scroll">${s.id === 'fighters' ? `${group('pack').length ? lbl(M.groups.pack) + rows(group('pack')) : ''}${tiers.map(([t, l]) => `${lbl(T.ranks[t])}<div class="cards">${l.map((w) => this.tileOf(w)).join('')}</div>`).join('')}`
      : `${s.kinds.map((k) => (group(k).length ? lbl(M.groups[k]) + rows(group(k)) : '')).join('')}${s.id === 'upgrades' ? `<div class="sess">${lbl(T.menu.train)}${this.acc.seven()}</div>` : ''}`}</div>`];
  }
  /** A boxer on his shelf. */
  tileOf(w) { const b = this.acc.career.boxer(w.id), o = this.own(w.id); return `<button class="fc ${w.tier}" data-a="mk" data-v="card:${w.id}"><i><img src="${picture(w.id)}" alt="" loading="lazy"><u>${b.overall}</u></i><b>${esc(w.name)}</b>${this.tag(w, o)}</button>`; }
  row(w) { return `<button class="rw" data-a="mk" data-v="card:${w.id}">${this.thumb(w)}<span class="grow"><b>${esc(this.name(w))}${this.sign(w)}</b><small>${this.sub(w)}</small></span>${this.tag(w)}</button>`; }
  /** Beside the name of a technique, the sign that it leaves in the ring. */
  sign(w) { return w.kind === 'move' || w.kind === 'finisher' ? moveSign(w.ref) : ''; }
  /** The line under a name: what it does, in a few words. */
  sub(w) {
    const M = T.online.market, left = this.price(w)?.left; if (left) return M.of(leaves(w.id).length - left.length, leaves(w.id).length); if (w.kind === 'pack') return w.gives.map((id) => ware(id).name).join(', '); if (w.kind === 'kit') return w.stats.length === STATS.length ? T.pupil.all : w.stats.map((k) => T.stats[k]).join(', ');
    return w.say || T.finishers[w.ref]?.what || (w.kind === 'move' ? `${w.maestro ? `${T.tech.masters}. ` : ''}${T.moves[w.ref].when}` : '');
  }
  /** What stands for a thing in a list: the face, the colours, a drawing. */
  thumb(w) {
    if (w.kind === 'fighter') return `<img src="${face(w.id)}" alt="" loading="lazy">`; if (w.kind === 'pack') return `<span class="trio">${w.gives.map((id) => `<img src="${face(id)}" alt="" loading="lazy">`).join('')}</span>`; if (w.kind === 'outfit') { const [g, t, b] = w.gives.map((id) => ware(id).look); return colours([t.main, t.side, g.main, b.trim]); }
    if (['gloves', 'shorts', 'boots'].includes(w.kind)) return swatch(w); if (w.kind === 'wraps' || w.kind === 'guard') return colours(typeof w.look === 'string' ? [w.look] : [w.look.cloth, w.look.tab]); if (w.kind === 'socks' || w.kind === 'band') return colours([w.look.main, w.look.stripe || w.look.knot]); if (w.kind === 'hair' && w.look.col) return colours([w.look.col]); if (w.kind === 'move') return `<svg viewBox="0 0 100 100" class="sign7" aria-hidden="true">${deedSign({ k: 'move', id: w.ref })}</svg>`;
    if (w.kind === 'arena') return `<img src="assets/halls/${w.ref}.webp" alt="" class="hall" loading="lazy">`; return icon(SIGN[w.kind] || 'tag');
  }
  price(w) { return this.list?.wares[w.id] || null; }
  /** What it costs, or that it is his already. */
  tag(w) {
    const M = T.online.market, p = this.price(w); if (this.mine(w)) return `<em class="t have">${this.held(w) ? M.held : this.on(w) ? (MINE.includes(w.kind) ? M.on : M.used) : M.yours}</em>`; if (!this.list) return '<em class="t pulse">…</em>'; if (!p) return `<em class="t">${M.gone}</em>`;
    return `<em class="cost">${['coins', 'gems'].map((k) => (p[k] ? `<span>${p.was?.[k] ? `<s>${dots(p.was[k])}</s>` : ''}${cur[k](p[k])}</span>${this.acc.worth(p[k], k) ? `<small>${this.acc.worth(p[k], k)}</small>` : ''}` : '')).join('')}</em>`;
  }

  // ---- the card of a thing --------------------------------------------------------------------------------------------
  _card() {
    const M = T.online.market, w = this.card; if (!w) return null; const s = shelfOf(w), all = WARES.filter((x) => !x.part && s.kinds.includes(x.kind) && (this.mine(x) || !this.list || this.price(x))), i = all.indexOf(w), n = all.length, by = (d, l) => (n > 1 && i >= 0 ? ico('mk', 'back', l, `card:${all[(i + d + n) % n].id}:by`) : '');
    const where = this.place(w), mine = this.mine(w), toil = mine ? '' : this.toils(w); // twice, and one of the two is seen (market.css, .low7): on a phone that lies on its side what stays under the card is only the buttons, or nothing of what it is could be read
    return [M.title, `<div class="ttl7"><span class="grow"><small>${w.kind === 'fighter' ? `${T.ranks[w.tier]}, ${T.roster.styles[ALL.find((f) => f.id === w.id).style]}` : M.kinds[w.kind]}</small><b>${esc(this.name(w))}${this.sign(w)}</b></span>${by(-1, T.roster.prev)}<span class="flip">${by(1, T.roster.next)}</span></div>
      <div class="scroll">${this.held(w) ? `<p class="why bad">${T.online.wallet.debt}</p>` : ''}${this.about(w)}<div class="low7">${where}${toil}</div></div><div class="foot">${where}${mine ? this.acts(w) : this.costs(w)}${toil}</div>`];
  }
  /** Where it is good for something and where it is not: the only place that says so, on the card and before the yes. */
  place(w, words = false) { const W = T.online.market.where, l = where(w), ring = l.includes('ring'), gym = l.includes('gym'), career = l.includes('career'), less = words && this.elsewhere(w); return words ? `<p class="small">${W.say(ring, gym, career)}</p>${less ? `<p>${less}</p>` : ''}` : `<ul class="place" aria-label="${W.title}">${[[ring, W.ring], [gym, W.gym], [career, W.career], [false, W.multi]].map(([yes, t]) => `<li class="${yes ? 'yes' : 'no'}">${icon(yes ? 'check' : 'close')}<span>${t}</span></li>`).join('')}</ul>`; }
  /** What it does, with its numbers. */
  about(w) {
    const M = T.online.market, R = T.roster, c = this.acc.career, note = (t) => `<p class="why">${t}</p>`;
    if (w.kind === 'fighter') {
      const f = ALL.find((x) => x.id === w.id), b = c.boxer(w.id), p = profile(f), r = recipe(f), fact = (l, v) => `<div><b>${v}</b>${l}</div>`, o = this.own(w.id);
      return `<div class="two7"><div><b>${b.overall}</b><span>${M.now}${o ? `, ${M.level(b.level).toLowerCase()}` : ''}</span></div><u></u><div><b>${b.max}</b><span>${M.top}</span></div></div><div class="facts">${fact(R.class, R.classes[p.weight])}${fact(R.stance, R.stances[p.south ? 1 : 0])}${fact(R.height, R.cm(p.cm))}</div><div class="pad7">${tenBars(b.stats, b.cap)}<p class="small roof">${M.roof}</p>${edges(b.stats)}</div>
        ${note(R.styleSay[f.style])}<div class="note"><b>${T.growth.combo}: ${esc(r.name)}</b>${r.seq.map(punchSign(!!f.south)).join('')}</div>`;
    }
    if (w.kind === 'pack') return `${note(w.say)}<h3 class="lbl">${M.inside}</h3><div class="cards">${w.gives.map((id) => { const x = ware(id), b = c.boxer(id); return `<button class="fc ${x.tier}" data-a="mk" data-v="card:${id}"><i><img src="${picture(id)}" alt=""><u>${b.overall}</u></i><b>${esc(x.name)}</b><em class="t${this.own(id) ? ' have' : ''}">${this.own(id) ? M.yours : T.ranks[x.tier]}</em></button>`; }).join('')}</div>${this.price(w)?.left ? note(M.rest) : ''}`;
    if (w.kind === 'kit') {
      const who = this.whom, was = c.boxer(who).stats, now = kitted(was, w.id), [a, b] = [overall(was), overall(now)];
      return `${note(w.stats.length === STATS.length ? M.kit.all : M.kit.say(w.stats.map((k) => T.stats[k]).join(', ')))}<h3 class="lbl">${M.kit.who}</h3><div class="lane">${['me', ...this.acc.hired.map((f) => f.id)].map((id) => mug('mk', `who:${id}`, this.nick(id), id === who, false, id === 'me' ? this.acc.me.boxer : id)).join('')}</div>${this.rise(was, now)}${note(this.full(w) ? M.kit.none : `${M.kit.worth(a, b)}. ${M.kit.one}`)}`;
    }
    if (w.kind === 'recipes') return `${note(`${w.say}. ${M.recipes}`)}${w.recipes.map((r) => `<div class="note"><b>${esc(r.name)}</b>${r.seq.map(punchSign(this.acc.me.south)).join('')}</div>`).join('')}`;
    if (w.kind === 'move') { const m = T.moves[w.ref]; return `<div class="deed7"><svg viewBox="0 0 100 100" aria-hidden="true">${deedSign({ k: 'move', id: w.ref })}</svg><p><b>${m.when}</b>${m.what}</p></div>${this.lore(w)}`; }
    if (w.kind === 'finisher') return `${note(T.finishers[w.ref]?.what || '')}${this.app.lobby.finale ? btn('mk', M.watch, 'slim', `watch:${w.ref}`) : ''}${this.lore(w)}`;
    if (w.kind === 'arena') return `${note(`${w.say}.`)}${note(M.arena)}`; return `${note(w.part ? M.partOf(this.name(ware(w.part))) : `${w.say}.`)}${w.kind === 'outfit' ? `<div class="pcs">${w.gives.map((id) => { const x = ware(id); return `<button data-a="mk" data-v="face:${this.at.face === id ? '' : id}" class="${this.at.face === id ? 'on' : ''}" aria-pressed="${this.at.face === id}">${swatch(x)}<small>${M.kinds[x.kind]}</small></button>`; }).join('')}</div>` : ''}`;
  }
  /** What there is to know about a technique before paying for it: who else teaches it, what it is really worth, that he knows it already, and what the shop of the career asks today for the same one, which is good there only. One that the career teaches for nothing has said so. */
  lore(w) {
    const M = T.online.market, C = this.app.career, note = (t) => `<p class="why">${t}</p>`, W = w.maestro ? waysTo((w.kind === 'move' ? MOVES : FINISHERS)[w.ref]).map(stop) : [], p = W.at(-1), at = p && [W.map((q) => esc(q.name) + (q === p ? '' : `», ${esc(q.city)}, oppure «`)).join(''), esc(p.city)], k = !C.lacks(w.ref);
    const less = this.elsewhere(w); return `${less ? note(less) : k && !w.school && !this.mine(w) ? note(M.known) : ''}${w.school ? note(M.school) : note(!p ? M.last : w.kind === 'move' ? M.master(...at) : M.lastFrom(...at))}`; // first what may keep him from paying: on a phone the end of the card is under the edge
  }
  /** What the same move costs today in the shop of the career, if it is for sale there too; '' if not. On the card, and again where he says yes (place): on the smallest phones the card has to be scrolled, and nobody should pay without having read it. */
  elsewhere(w) {
    const C = this.app.career; if (!['move', 'finisher'].includes(w.kind) || w.school || this.mine(w) || !C.lacks(w.ref)) return ''; const c = C.price(w.ref), asks = c && !c.off ? [c.coins && T.pt(c.coins), c.gems && T.gm(c.gems)].filter(Boolean).join(' o ') : '';
    return asks && T.online.market.there(asks, c.div > division(C.s) ? c.div + 1 : 0);
  }
  /** The ten stats before and after. */
  rise(was, now) { const M = T.online.market.kit; return `<div class="pad7"><div class="rates two up7">${STATS.map((k) => { const a = Math.round(was[k]), b = Math.round(now[k]), full = a >= 100; return `<div class="stat${b > a ? ' up' : ''}"><span>${T.stats[k]}</span><b class="mv"${b > a ? ` aria-label="${M.before} ${a}, ${M.after} ${b}"` : ''}>${b > a ? `${a}<u></u><i>${b}</i>` : full ? `${a}<small>${M.full}</small>` : a}</b><div class="ink"><s style="transform:scaleX(${b / 100})"></s><i style="transform:scaleX(${a / 100})"></i></div></div>`; }).join('')}</div></div>`; }
  /** This kit would change nothing on him. */
  full(w) { const was = this.acc.career.boxer(this.whom).stats, now = kitted(was, w.id); return STATS.every((k) => now[k] === was[k]); }
  day(ms) { const d = new Date(Date.now() + ms); return `${d.getDate()} ${T.book.months[d.getMonth()]}`; }
  /** The ways to have it, one button for each, and how far he is from it. */
  costs(w) {
    const M = T.online.market, p = this.price(w), s = this.s, none = w.kind === 'kit' && this.full(w), way = (k) => `<button class="btn pay7" data-a="mk" data-v="want:${k}"${none ? ' disabled' : ''}>${p.was?.[k] ? `<s>${dots(p.was[k])}</s>` : ''}<span class="row">${cur[k](p[k])}</span>${this.acc.worth(p[k], k) ? `<small class="abt">${this.acc.worth(p[k], k)}</small>` : ''}${s[k] < p[k] ? `<small>${M.lack(dots(p[k] - s[k]))}</small>` : ''}</button>`; if (!this.list) return `<div class="ways"><button class="btn pay7" disabled><span class="pulse">…</span></button><button class="btn pay7" disabled><span class="pulse">…</span></button></div>`; if (!p) return `<p class="why">${M.gone}</p>`;
    return `${p.until ? `<p class="offer">${M.until(this.day(p.until))}</p>` : ''}<div class="ways">${p.coins ? way('coins') : ''}${p.gems ? way('gems') : ''}</div>${this.cash(p, w.id) ? btn('mk', M.bank.pay(this.cash(p, w.id)), `red wide${none ? ' off' : ''}`, 'euro') : ''}`;
  }
  /** And under them: whether his Coins are enough, or how many trainings are missing. */
  toils(w) { const M = T.online.market, p = this.price(w); if (!p) return ''; const miss = p.coins ? p.coins - this.s.coins : 0, n = this.toil(miss); return `<p class="toil">${miss <= 0 ? M.enough : n ? `${M.toil(n)}, ${dots(this.each)} Coins l’uno.` : M.noToil}</p>`; }
  /** What a good training brings, by the numbers of the server: what it says itself, or what the last ones have brought. */
  get each() { const s = this.s, l = (s.moves || []).filter((e) => e.what === 'train' && e.coins > 0).slice(-5); return Math.round(s.earn?.each || (l.length ? l.reduce((n, e) => n + e.coins, 0) / l.length : 0)); }
  toil(n) { return n > 0 && this.each ? Math.ceil(n / this.each) : 0; }
  /** What can be done with what is his. */
  acts(w) {
    const M = T.online.market.act, held = this.held(w), on = this.on(w), row = (...l) => `<div class="ways">${l.join('')}</div>`, one = (l, v, c = 'red') => `<button class="btn ${c}" data-a="mk" data-v="${v}"${held ? ' disabled' : ''}>${l}</button>`;
    if (w.kind === 'fighter') return row(one(M.train, `train:${w.id}`, ''), one(M.ring, `ring:${w.id}`)); if (w.kind === 'pack') return row(one(M.bag, 'bag')); if (w.kind === 'move') { const has = this.acc.sides(w).some((l) => l.length > 1); return row(on ? (has ? one(M.before, `use:${w.id}:off`, '') : '') : one(M.use, `use:${w.id}`), one(M.ringMe, 'ring:me', on && !has ? 'red' : 'ghost')); } if (w.kind === 'recipes') return row(one(M.ringMe, 'ring:me'));
    if (w.kind === 'kit') { const who = this.whom, has = this.s.kit?.[who] === w.id; return row(has ? one(M.unkit(esc(this.nick(who))), `kit:${who}:`, '') : `<button class="btn red" data-a="mk" data-v="kit:${who}:${w.id}"${held || this.full(w) ? ' disabled' : ''}>${M.kit(esc(this.nick(who)))}</button>`); }
    const [yes, no] = w.kind === 'finisher' ? [M.use, M.unuse] : w.kind === 'arena' ? [M.here, M.away] : [M.wear, M.off]; return row(on ? one(no, `wear:${w.id}:off`, '') : one(yes, `wear:${w.id}`), one(M.ringMe, 'ring:me', 'ghost'));
  }

  // ---- what is his -------------------------------------------------------------------------------------------------------------
  _bag() {
    const M = T.online.market, B = M.bag, A = M.act, s = this.s, c = this.acc.career, all = Object.keys(s.own || {}).map(ware).filter(Boolean), of = (k) => all.filter((w) => w.kind === k), pupil = this.acc.pupil, held = all.some((w) => this.held(w));
    const line = (th, name, small, act, v = '') => `<li class="rw">${v ? `<button class="open7" data-a="mk" data-v="${v}">` : '<div class="open7">'}${th}<span class="grow"><b>${esc(name)}</b><small>${small}</small></span>${v ? '</button>' : '</div>'}${act}</li>`, em = (t) => `<em class="t have">${t}</em>`, act = (l, v, off = false) => `<button class="btn slim" data-a="mk" data-v="${v}"${off ? ' disabled' : ''}>${l}</button>`;
    const team = ['me', ...of('fighter').map((w) => w.id)].map((id) => { const b = c.boxer(id), kit = this.acc.kitOf(id), w = ware(id), h = w && this.held(w); return line(`<img src="${face(id === 'me' ? this.acc.me.boxer : id)}" alt="" loading="lazy">`, this.nick(id), h ? M.held : [`${T.roster.worth} ${b.overall}`, M.level(b.level), kit && B.with(ware(kit).name)].filter(Boolean).join(', '), id === pupil ? em(B.gym) : act(A.train, `pupil:${id}`, h), id === 'me' ? '' : `card:${id}`); });
    const thing = (w) => { const h = this.held(w), on = this.on(w), who = w.kind === 'kit' && Object.keys(s.kit || {}).find((x) => s.kit[x] === w.id), small = h ? M.held : w.kind === 'kit' ? (who ? B.on(this.nick(who)) : B.free) : on ? (MINE.includes(w.kind) ? M.on : M.used) : this.sub(w);
      return line(this.thumb(w), this.name(w), small, w.kind === 'move' ? (on ? '' : act(A.use, `use:${w.id}`, h)) : w.kind === 'kit' || w.kind === 'recipes' ? '' : on ? act(w.kind === 'finisher' || w.kind === 'arena' ? A.off : A.off, `wear:${w.id}:off`, h) : act(w.kind === 'finisher' ? A.use : w.kind === 'arena' ? A.here : A.wear, `wear:${w.id}`, h), `card:${w.id}`); };
    const rest = SHELVES.flatMap((x) => x.kinds).filter((k) => k !== 'fighter' && k !== 'pack' && k !== 'outfit' && of(k).length).map((k) => `<h3 class="lbl">${M.groups[k]}</h3><ol class="rows own7">${of(k).map(thing).join('')}</ol>`).join('');
    return [B.title, `<div class="scroll">${held ? `<p class="why bad">${B.held}</p>` : ''}<h3 class="lbl">${M.groups.fighter}</h3><ol class="rows own7">${team.join('')}</ol>${rest || `<p class="why">${B.empty}</p>`}</div>`];
  }

  // ---- goals and movements -----------------------------------------------------------------------------------------------------------
  _goals() {
    const W = T.online.wallet, s = this.s, G = s.goals || [], big = (k, n) => `<div class="${n < 0 ? 'low' : ''}"><b>${dots(n)}${icon(k === 'coins' ? 'coin' : 'gem')}</b><span>${W[k][0]}</span></div>`;
    const row = (g) => { const [name] = W.goals[g.id] || [W.goal]; return `<li class="goal${g.done ? ' done' : ''}">${icon(g.done ? 'check' : 'aim')}<span class="grow"><b>${name}</b><span class="ink"><i style="transform:scaleX(${Math.min(1, g.n / g.of)})"></i></span><small>${g.done ? W.done : W.far(g.n, g.of)}</small></span><em class="cost">${purses(g, '+')}</em></li>`; };
    const parts = ['day', 'week', 'event'].map((k) => [k, G.filter((g) => g.every === k)]).filter(([, l]) => l.length), debt = s.coins < 0 || s.gems < 0;
    return [W.title, `<div class="scroll"><div class="sums7">${big('coins', s.coins || 0)}${big('gems', s.gems)}</div>${debt ? `<p class="why bad">${W.debt}</p>` : ''}${parts.map(([k, l]) => `<h3 class="lbl">${W.every[k]}<small>${W.again[k](this.span(Math.min(...l.map((g) => g.left))))}</small></h3><ol class="rows">${l.map(row).join('')}</ol>`).join('')}
      <h3 class="lbl">${W.earn}</h3><div class="how7"><p>${icon('coin')}<span><b>${W.coins[0]}</b>${W.coins[1]}</span></p><p>${icon('gem')}<span><b>${W.gems[0]}</b>${W.gems[1]}</span></p></div>${s.earn ? `<p class="why">${W.pace(s.earn.left, s.earn.rate)} ${W.least}</p>` : ''}${btn('mk', W.train, 'red wide', 'gym')}${this.acc.clips.button('goals', 'mk', () => { if (this.open && this.at.k === 'goals') this.draw(); })}
      <h3 class="lbl">${W.moves}</h3>${(s.moves || s.ledger).length ? `<ol class="rows">${this.acc.moves(12)}</ol>` : `<p class="why">${W.never}</p>`}</div>`];
  }
  span(ms) { const W = T.online.wallet, h = Math.floor(ms / HOUR); return h >= 24 ? W.days(Math.floor(h / 24), h % 24) : W.hours(h, Math.floor((ms % HOUR) / 60000)); }

  // ---- buying -----------------------------------------------------------------------------------------------------------------------------
  /** A sheet that comes up from below: whoever is behind it can still be seen. The words come with the buttons that close it. */
  sheet(html, name = '') { this.shut(); this.app.asks5?.(); const e = this.ui.add(`<div class="modal online mk" role="dialog" aria-modal="true"${name ? ` aria-label="${esc(name)}"` : ''}><div class="sheet" tabindex="-1">${html}</div></div>`); e.querySelector('.sheet').focus({ preventScroll: true }); this.app.navEl = null; return e; }
  shut() { const l = this.ui.root.querySelectorAll('.modal.mk'); for (const m of l) m.remove(); if (l.length) this.app.paid5?.(); }
  /** Asks what it costs now and what is left after: only after this can anybody say yes. The key of the purchase is made here, once: the same one goes with every new try. */
  async want(by, el) {
    const w = this.card, view = this.at, out = await this.talk('quote', { what: w.id, with: by, who: this.whom }, el); if (!out || !this.open || this.at !== view) return; if (this.no(out)) return; this.deal = { w, by, q: out.quote, key: makeKey() }; this.bill();
  }
  bill(note = '') {
    const { w, by, q } = this.deal, M = T.online.market, O = T.online, n = this.name(w), row = (l, x, cls = '') => `<div class="${cls}"><span>${l}</span><b>${dots(x)}${icon(by === 'coins' ? 'coin' : 'gem')}</b></div>`, short = q.why === 'coins' || q.why === 'gems', say = q.why && !short ? O.errors[q.why === 'off' ? 'what' : q.why] || O.errors.bad : '', miss = q.price - q.have, t = by === 'coins' && this.toil(miss);
    this.sheet(`<h2>${short ? M.short : say ? esc(n) : M.ask(esc(n))}</h2>${note ? `<p class="bad" role="alert">${note}</p>` : ''}${say ? `<p>${say}</p>` : `<div class="bill7">${row(M.price, q.price)}${this.acc.worth(q.price, by) ? `<div class="soft"><span></span><small>${this.acc.worth(q.price, by)}</small></div>` : ''}${row(M.have, q.have, q.have < 0 ? 'low' : '')}${short ? '' : row(M.then, q.after)}</div>${q.until ? `<p class="small">${M.until(this.day(q.until))}</p>` : ''}${short ? `<p>${M.lack((by === 'coins' ? O.coin : O.gem)(miss))}${t ? `: ${M.toil(t).toLowerCase()}` : ''}.</p>` : this.place(w, true)}`}
      <div class="ways">${btn('mk', q.why ? M.shut : M.notNow, 'ghost', 'shut')}${short ? btn('mk', M.how, 'red', 'goals') : say ? '' : btn('mk', M.pay((by === 'coins' ? O.coin : O.gem)(q.price)), 'red', 'yes')}</div>`, n);
  }
  /** The price that was on the screen goes with the request: if it is not that one any more, nothing is taken and the new one is shown. */
  async buy(el) {
    const { w, by, q, key } = this.deal, view = this.at, out = await this.talk('buy', { what: w.id, with: by, key, price: q.price }, el), O = T.online, M = O.market; if (!out) return; const there = this.open && this.at === view && this.deal?.key === key;
    if (out.error === 'unreachable') return there && this.bill(M.lost); if (!there) { if (!out.error) this.app.toast(M.got(this.name(w))); if (!out.error) this.when = -1e9; return; } if (out.error === 'auth') { this.shut(); return this.trouble('auth'); } if (out.quote) { this.deal.q = out.quote; return this.bill(out.error === 'price' ? M.changed : ''); } if (out.error) return this.bill(O.errors[out.error] || O.errors.bad);
    this.deal = null; metrics.log('spend_virtual_currency', { virtual_currency_name: by, value: q.price, item_name: w.id }); this.done(w);
  }
  /** It is his: what can be done with it now, at once. */
  done(w) {
    if (w.kind === 'move' || w.kind === 'finisher') metrics.log('move_unlocked', { move_id: w.ref, way: 'shop' });
    const M = T.online.market, G = M.gotSay, A = M.act, first = !this.kept, k = w.kind, say = k === 'move' && !w.school ? G.both : G[k] || G.wear, go = (l, v, c = 'red') => btn('mk', l, c, v), two = k === 'fighter' ? [go(A.train, `train:${w.id}`, ''), go(A.ring, `ring:${w.id}`)] : k === 'pack' ? [go(A.bag, 'bag')] : k === 'kit' ? [`<button class="btn red" data-a="mk" data-v="kit:${this.whom}:${w.id}"${this.full(w) ? ' disabled' : ''}>${A.kit(esc(this.nick(this.whom)))}</button>`] : k === 'move' && !this.on(w) ? [go(A.use, `use:${w.id}`)] : k === 'move' || k === 'recipes' ? [go(A.ringMe, 'ring:me')] : [go(k === 'finisher' ? A.use : k === 'arena' ? A.here : A.wear, `wear:${w.id}`)];
    this.app.sound.play('coins'); this.app.sound.play('stamp', { at: 0.25 }); this.app.buzz('success'); this.when = -1e9; this.draw(); this.stand(); this.load();
    this.sheet(`<h2 class="got7">${icon('check')}<span>${M.got(esc(this.name(w)))}</span></h2><p>${say}</p><div class="ways">${two.join('')}</div>${first ? `<p class="small">${M.keepSay}</p>` : ''}<div class="ways">${btn('mk', M.shut, 'ghost', 'shut')}${first ? btn('mk', M.keep, 'ghost', 'code') : ''}</div>`, this.name(w));
  }
  /** The code of the profile has been seen: it is not proposed again. */
  get kept() { try { return localStorage.getItem('oath-kept') === '1'; } catch { return true; } }

  // ---- using -------------------------------------------------------------------------------------------------------------------------------------
  /** Puts it on, or takes it off. An outfit is three pieces, one after the other. */
  async wear(id, off, el) {
    const w = ware(id), M = T.online.market, list = leaves(id).map(ware); for (const x of list) { const out = await this.talk('wear', { slot: x.kind, id: off ? '' : x.id }, el?.isConnected ? el : null); if (this.no(out)) { if (this.open) this.draw(); return; } }
    if (w.kind === 'finisher') this.acc.use(w, !!off); if (!this.open) return; this.shut(); this.app.sound.play('stamp', { v: 0.5 }); this.draw(); this.stand(); this.app.toast(`${off ? M.did.off : M.did.wear}: ${this.name(w)}`);
  }
  /** The move that answers from now on: a choice of this device, the server has no part in it. */
  use(id, off) { const w = ware(id), M = T.online.market; if (!w || !this.acc.has(id)) return; this.acc.use(w, !!off); this.shut(); this.app.sound.play('stamp', { v: 0.5 }); this.draw(); this.app.toast(`${off ? M.did.off : M.did.wear}: ${this.name(w)}`); }
  async dressKit(who, id, el) { const out = await this.talk('wear', { slot: 'kit', who, id }, el), M = T.online.market; if (this.no(out) || !this.open) return; this.shut(); this.app.sound.play('stamp', { v: 0.5 }); this.draw(); this.app.toast(id ? M.did.wear : M.did.off); }
  /** Who trains from now on. True: it is him. */
  async pupil(id, el) { if (id !== this.acc.pupil) { const out = await this.talk('wear', { slot: 'pupil', id }, el); if (this.no(out)) return false; } if (this.open) { this.shut(); this.draw(); this.app.toast(T.online.market.did.pupil(this.nick(id))); } return true; }
  /** To the gym with him, his body first. */
  async train(id, el) { const p = this.acc.fighter(id); el.classList.add('sent'); const ok = await this.acc.body(p.id); el.classList.remove('sent'); if (!ok || !el.isConnected || !(await this.pupil(id, el))) return; clearTimeout(this.soon); this.shut(); this.acc.picking = false; this.acc.show(); }
  /** To the ring: the quick fight, with him in the player's corner. */
  async ring(id, el) { const p = this.acc.fighter(id); el.classList.add('sent'); const ok = await this.acc.body(p.id); el.classList.remove('sent'); if (!ok || !el.isConnected) return; clearTimeout(this.soon); this.shut(); this.acc.stop(); this.app.freePage({ side: 'online', me: id === 'me' ? '' : id }); }
  watch(ref) { this.app.lobby.finale?.(ref); }

  // ---- real money ------------------------------------------------------------------------------------------------------------------------------------
  /** What was bought and waits to be carried to the career, if there is any, the packs of gems and of Monete for the career, the orders, and the way to have back what has been paid. Only where somebody takes the money. In an app an order that nobody has paid is not one, and what was paid is known to the store alone: the server only has its own price. */
  _bank() {
    const M = T.online.market, B = M.bank, O = T.online, s = this.s; if (!this.pay) return null; const { native, slow } = this.acc.till, mine = (s.orders || []).filter((o) => !native || o.state !== 'open' || o.wait || slow.has(o.id)), L = this.list || { gems: [], coins: [] }, pack = (p, k) => `<button class="pk" data-a="mk" data-v="euro:${p.id}"><b>${cur[k](p[k])}</b>${p.name ? `<small>${esc(p.name)}</small>` : ''}<span>${this.cash(p)}</span></button>`, packs = (k) => L[k].filter((p) => this.cash(p)).map((p) => pack(p, k)).join('') || `<p class="why">${B.empty}</p>`, quiet = this.cash(L.noads, 'noads');
    const far = (o) => (o.career ? (o.state !== 'paid' ? '' : o.left > 0 ? B.toGo(dots(o.left)) : B.gone) : o.left > 0 ? B.left(dots(o.left)) : ''), order = (o) => `<li class="rw"><span class="grow"><b>${esc(o.name)}</b><small>${[B.states[o.state] || o.state, far(o)].filter(Boolean).join(', ')}</small></span>${native ? '' : `<em>${O.money(o.eur)}</em>`}${this.pay.kind === 'prova' && !native && o.state === 'paid' ? btn('mk', B.refund, 'slim', `refund:${o.id}`) : ''}</li>`;
    return [B.title, `${this.trial()}<div class="scroll">${this.waits()}<h3 class="lbl">${B.gems}</h3><div class="pks">${packs('gems')}</div><h3 class="lbl">${B.monete[0]}</h3><p class="why">${B.monete[1]}</p>${s.coins < 0 ? `<p class="why bad">${O.errors.debt}</p>` : `<div class="pks">${packs('coins')}</div>`}${this.app.ads.on && (s.noads || quiet) ? `<h3 class="lbl">${T.ads.section}</h3>${s.noads ? `<p class="why">${T.ads.removed}</p>` : btn('mk', `${T.ads.remove}, ${quiet}`, 'red wide', 'euro:noads')}` : ''}<h3 class="lbl">${(s.orders || []).length < ORDERS ? B.orders : B.last}</h3>${mine.length ? `<ol class="rows own7 orders7">${mine.reverse().map(order).join('')}</ol>${(s.orders || []).length < ORDERS ? '' : `<p class="why">${B.rest}</p>`}` : `<p class="why">${B.none}</p>`}${btn('mk', B.restore, 'ghost wide', 'restore')}</div>`];
  }
  /** Why some of the Monete that have been paid for stay here: a refund has left the Coins below zero. '': none do. */
  get debt() { const s = this.s; return s.coins < 0 && (s.bought?.coins > 0 || s.orders?.some((o) => o.career && o.left > 0)) ? T.money.carry.kept(-s.coins) : ''; }
  /** What waits here to go to the career, with a button for each: only where the career is kept. */
  waits() { return waiting(this.s.bought, this.app.career, (k, t) => btn('mk', t, 'red', `carry:${k}`), this.debt && `<p class="why bad">${this.debt}</p>`); }
  /** Before anything goes to the career: how much, what there is now, that it does not come back. got: he has just bought it, and its name; gone: how many more of them there were, that a balance below zero has had. The key is made here, once: asked again after an answer that got lost, it is the same journey. then: what is done once it has gone, on another page than those of the shop (privacy.js, app-career.js). */
  carry(cur, n = this.s?.bought?.[cur], got = '', then = null, gone = 0) { if (!(n > 0)) return; const c = this.app.career; this.trip = { cur, n, got, then, gone, key: `${c.tag}-${makeKey()}` }; this.leave(); }
  leave(note = '') {
    const { cur, n, got, gone } = this.trip, W = T.money.carry, c = this.app.career, now = cur === 'coins' ? c.s.purse : c.s.gems, row = (l, x) => `<div><span>${l}</span><b>${dots(x)}${icon(cur === 'coins' ? 'coin' : 'gem')}</b></div>`, stay = got ? (cur === 'gems' ? W.leave : W.later) : T.online.market.notNow, t = T.money.both({ [cur]: n });
    this.sheet(`<h2${got ? ' class="got7"' : ''}>${got ? `${icon('check')}<span>${T.online.market.got(esc(got))}</span>` : W.ask(t)}</h2>${note ? `<p class="bad" role="alert">${note}</p>` : ''}<div class="bill7">${got ? row(W.there, n) : ''}${cur === 'coins' && this.debt && !note ? row(W.stay, -this.s.coins) : ''}${gone ? row(W.fill, gone) : ''}${row(W.here, now)}${c.safe ? row(W.then, now + n) : ''}</div>${c.safe ? `<p>${W.warn}</p><div class="ways">${btn('mk', stay, 'ghost', 'shut')}${btn('mk', W.go, 'red', 'take')}</div>` : `<p>${W.no}</p>${btn('mk', T.online.market.shut, 'ghost wide', 'shut')}`}`, got || W.title);
  }
  /** Off it goes. What the career gets it gets from the state that the server sends (land, in account.js), with this answer or with any that comes after it. */
  async take(el) {
    const D = this.trip, { till } = this.acc; if (!D || this.acc.busy || !this.app.career.safe) return; till.float(true); const out = await this.talk('carry', { key: D.key, cur: D.cur, n: D.n }, el), there = (this.open || D.then) && this.trip === D && el?.isConnected; if (!out) return;
    if (LATER.includes(out.error)) { this.app.host.later(); if (there) this.leave(out.error === 'unreachable' ? T.money.carry.lost : T.online.errors[out.error]); return; } till.float(false); if (there) { this.trip = null; this.shut(); } this.when = -1e9;
    if (out.error === 'much') { if (!out.landed) this.app.toast(T.money.carry.much); if (this.open) await this.load(); else D.then?.(); return; } if (D.then && out.error) return this.app.toast(T.online.errors[out.error] || T.online.errors.bad); if (this.no(out)) return; metrics.log('spend_virtual_currency', { virtual_currency_name: D.cur === 'coins' ? 'monete' : 'gems', value: D.n, item_name: 'career' }); this.app.sound.play('coins'); this.app.buzz('success'); if (this.open) { this.draw(); this.load(); } else D.then?.();
  }
  trial() { return this.pay?.kind === 'prova' && !this.acc.till.native ? `<p class="trial">${T.online.market.bank.trial}</p>` : ''; }
  /** What it is, how much, and the box to be ticked: before any money. Of gems that go to a balance below zero, how many go there and how many are left. */
  euro(id) {
    const M = T.online.market, B = M.bank, O = T.online, L = this.list, w = ware(id), g = L?.gems.find((p) => p.id === id), c = L?.coins.find((p) => p.id === id), quiet = id === 'noads' ? L?.noads : null, of = w ? this.price(w) : g || c || quiet, eur = of?.eur, cash = this.cash(of, id); if (!cash) return; if (c && this.s.coins < 0) return this.app.toast(O.errors.debt); const name = w ? this.name(w) : quiet ? T.ads.name : g ? O.gem(g.gems) : B.monet(c.coins), had = this.s.gems, hole = g && had < 0, row = (l, n) => `<div${n < 0 ? ' class="low"' : ''}><span>${l}</span><b>${gems(n)}</b></div>`;
    this.bill8 = { id, w, name, eur, cash, key: makeKey() }; const e = this.sheet(`<h2>${B.ask(esc(name))}</h2>${this.trial()}<div class="bill7"><div><span>${M.price}</span><b>${cash}</b></div>${hole ? row(M.have, had) + row(B.after, had + g.gems) : ''}</div>${hole ? `<p>${B.hole(Math.min(-had, g.gems), had + g.gems)}</p>` : ''}${this.trial() ? '' : `<p>${B.real}${this.acc.till.native ? ` ${B.store}` : ''}</p>`}${w ? this.place(w, true) : quiet ? `<p>${T.ads.sale}</p>` : c ? `<p>${B.monete[1]}</p>` : ''}<label class="ok7"><input type="checkbox"><span>${w || quiet ? B.ok : c ? B.okMon : B.okCur}</span></label><div class="ways">${btn('mk', M.notNow, 'ghost', 'shut')}<button class="btn red" data-a="mk" data-v="order" disabled>${B.pay(cash)}</button></div>`, name);
    const box = e.querySelector('input'), pay = e.querySelector('[data-v="order"]'); box.onchange = () => { pay.disabled = !box.checked; };
  }
  async order(el) {
    const D = this.bill8; metrics.log('checkout_start', { item_id: D.id }); const out = await this.talk('order', { what: D.id, key: D.key, price: D.eur, ok: true }, el), M = T.online.market; if (!out || !this.open || this.bill8 !== D || !el.isConnected) return; if (out.error === 'unreachable') return this.app.toast(M.lost); if (out.error === 'price') { this.shut(); this.app.toast(M.changed); return this.load(); } if (this.no(out)) return; // whoever has closed the window in the meantime does not pay
    D.order = out.order; D.go = out.go; this.draw(); if (this.acc.till.native) this.store(D); else if (this.pay.kind === 'prova') this.testSheet(); else if (typeof out.go === 'string') location.href = out.go;
  }
  /** The store of the phone has its own window, over this one: here only that it is on its way, and then how it went. Whoever closes this in the meantime loses nothing. */
  async store(D) {
    const B = T.online.market.bank, e = this.sheet(`<h2>${esc(D.name)}</h2><p class="pulse">${B.opening}</p>${btn('mk', T.close, 'ghost wide', 'shut')}`, D.name), out = await this.acc.till.buy(D); e.remove(); this.when = -1e9; if (out.state === 'paid') { if (this.open) return this.given(D, out.got); this.app.anew5?.(); return this.app.toast(T.online.market.got(D.name)); }
    if (this.open) { this.draw(); this.load(); } if (out.state === 'kept') this.app.host.later(); this.app.toast({ pending: B.late, cancelled: B.cancelled, kept: { unreachable: B.kept, busy: B.kept, server: B.kept, other: B.whose }[out.why] || B.wrong, busy: B.twice, offline: B.offline }[out.state] || B.shutStore);
  }
  /** The till of the trial server: whoever tries it decides how it goes. */
  testSheet() { const B = T.online.market.bank, D = this.bill8; this.sheet(`<h2>${B.pay(D.cash)}</h2>${this.trial()}<p>${esc(D.name)}. ${B.trialSay}</p>${btn('mk', B.how.pay, 'red wide', 'test:pay')}<div class="ways">${btn('mk', B.how.late, 'ghost', 'test:late')}${btn('mk', B.how.refuse, 'ghost', 'test:refuse')}</div>`, D.name); }
  async test(how, el) {
    const D = this.bill8, M = T.online.market, B = M.bank, out = await this.talk('testpay', { order: D.order.id, how }, el); if (!out || !this.open) return; if (this.no(out)) return; if (how === 'refuse') { this.shut(); return this.app.toast(B.refused); } if (how === 'late') { this.shut(); this.draw(); return this.app.toast(B.late); }
    const p = { r: out.receipt }; this.acc.till.keep(p); this.acc.busy = true; let got; try { got = await this.acc.till.hand(p); } finally { this.acc.busy = false; } if (got.error) { this.shut(); return this.no(got); } this.given(D, got);
  }
  /** It has come. Monete are for the career, and it is asked at once; gems too, but only of whoever has come from the shop of the career: from here they may be meant for something here. Nothing goes by itself. */
  given(D, out) {
    const got = out.got || {}, b = this.s.bought || {}, gone = got.gems > 0 ? Math.max(0, Math.min(got.gems, got.gems - this.s.gems)) : 0, have = purses({ coins: this.s.coins, gems: this.s.gems }) || (got.gems > 0 ? gems(0) : ''); for (const k of ['monete', 'coins', 'gems']) if (got[k] > 0) metrics.log('earn_virtual_currency', { virtual_currency_name: k, value: got[k], source: 'pack' }); this.when = -1e9; if (D.w) return this.done(D.w); this.load(); this.app.sound.play('coins'); this.app.buzz('success'); this.draw();
    if (got.monete > 0 && b.coins > 0) return this.carry('coins', b.coins, D.name); if (got.gems > 0 && this.from === 'shop' && b.gems > 0) return this.carry('gems', Math.min(got.gems, b.gems), D.name, null, gone);
    this.sheet(`<h2 class="got7">${icon('check')}<span>${T.online.market.got(esc(D.name))}</span></h2>${got.monete > 0 ? `<p>${this.debt}</p>` : D.id === 'noads' ? `<p>${T.ads.removed}</p>` : `${have ? `<div class="bill7"><div><span>${T.online.market.have}</span><b>${have}</b></div></div>` : ''}${gone ? `<p>${T.online.market.bank.filled(gone)}</p>` : ''}`}${btn('mk', T.online.market.shut, 'ghost wide', 'shut')}`, D.name);
  }
  async refund(id, el) { const out = await this.talk('testpay', { order: id, how: 'refund' }, el); if (this.no(out)) return; if (out.receipt) { const got = await this.acc.till.hand({ r: out.receipt }); if (this.no(got)) return; } this.when = -1e9; if (this.open) { this.draw(); this.stand(); this.load(); this.app.toast(T.online.market.bank.undone); } }
  /** Everything that has been paid, wherever it was: what the store of the phone knows, what is kept here, and what the server finds by itself. */
  async restore(el) {
    const till = this.acc.till, B = T.online.market.bank; el?.classList.add('sent'); const found = await till.look(), mine = till.papers.length; el?.classList.remove('sent'); if (till.why === 'cancelled') return; if (!found && !mine) return this.app.toast(B.shutStore);
    const out = await till.bring(found || [], (receipts) => this.talk('restore', { receipts }, el)); if (out?.error === 'receipt' && till.native && !mine) return this.app.toast(B.restored(0)); if (this.no(out)) return;
    if (till.native) this.sweep(); else if (!out.down) till.file([]); this.when = -1e9; if (this.open) { this.draw(); this.stand(); this.load(); } this.app.toast(out.down || !found ? B.part(out.n) : B.restored(out.n));
  }

  // ---- the profile -----------------------------------------------------------------------------------------------------------------------------------------
  _code() {
    const C = T.online.market.code, code = this.acc.token; if (code) try { localStorage.setItem('oath-kept', '1'); } catch { /* it will be proposed again */ }
    return [C.title, `<div class="scroll">${code ? `<h3 class="lbl">${C.head}</h3><p class="code7${this.bare ? '' : ' shut'}">${this.bare ? code : `${code.slice(0, 4)} ${'•'.repeat(12)} ${code.slice(-4)}`}</p><div class="ways">${btn('mk', C.copy, 'red', 'copy')}${btn('mk', this.bare ? C.hide : C.show, 'ghost', 'peek')}</div><p class="why">${C.what}</p>` : ''}
      <h3 class="lbl">${C.have}</h3><div class="ask7"><input class="field" placeholder="${C.ph}" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="${C.have}">${btn('mk', C.enter, 'slim', 'login')}</div>${this.at.bad ? `<p class="why bad" role="alert">${this.at.bad}</p>` : ''}${code && this.acc.rich ? `<p class="why">${C.swap}</p>` : ''}
      <h3 class="lbl">${C.fresh}</h3><p class="why">${C.kept}</p>${btn('mk', C.fresh, 'ghost wide', 'fresh')}</div>`];
  }
  async copy() { const C = T.online.market.code; if (await shell.copy(this.acc.token)) this.app.toast(C.copied); else { this.bare = true; this.draw(); const e = this.ui.root.querySelector('.code7'), r = document.createRange(), sel = getSelection(); r.selectNodeContents(e); sel.removeAllRanges(); sel.addRange(r); this.app.toast(C.noCopy); } }
  async login(el) {
    const C = T.online.market.code, code = CODE.exec(this.ui.root.querySelector('.market .field').value.toLowerCase())?.[0], bad = (t) => { this.at.bad = t; this.draw(); }; if (!code) return bad(C.bad); const why = await this.acc.login(code, el); if (!this.open) return;
    if (why) return bad(why === 'auth' ? C.wrong : T.online.errors[why] || T.online.errors.bad); this.bare = false; this.list = null; this.path = []; this.at = { k: 'home' }; this.draw(); this.stand(); this.app.toast(C.entered); this.load();
  }
  /** Before starting again from nothing, when there is something to lose. */
  freshAsk(el = null) { const C = T.online.market.code; if (!this.acc.rich) return this.acc.renew(true, el); this.sheet(`<h2>${C.freshAsk}</h2><p>${C.freshSay} ${C.kept}</p>${btn('mk', C.copy, 'wide', 'copy')}<div class="ways">${btn('mk', C.freshNo, 'ghost', 'shut')}${btn('mk', C.freshYes, 'red', 'freshYes')}</div>`, C.freshAsk); }
}
