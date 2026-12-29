// The shop of the career, with its four shelves, and the page of the rewards: methods of Ui, joined with those of pages-career.js. Every price is what career.price() says and every no what career.hinder() says; every reward is a line of career.claims(). Nothing here counts, and nothing here
// has a number of its own.
import { abt, boons, btn, coins, comma, does, edges5, FILM, gems, head, moveNums, perks, pieceRow, rare, sale, swatch, topIn, trade, wallet, wayOf, whole } from './bits.js';
import { BASE, GEAR, isFree, item, TABS } from './career.js';
import { division, DIVISIONS, goals } from './divisions.js';
import { ECO } from './economy.js';
import { esc } from './hud.js';
import { icon, moveSign, star } from './icons.js';
import { costOf, FINISH, FINISHERS, MOVES, slotOf, SLOTS as WAYS, waysTo } from './specials.js';
import { T } from './text.js';
import { weekOf } from './wallet.js';
import { stop, STOPS, stopOpen } from './world.js';

export const SHELVES = ['gear', 'moves', 'packs', 'bank'];
const tech = (id) => T.moves[id] || T.finishers[id], isMove = (id) => Object.hasOwn(ECO.moves, id), isPack = (id) => Object.hasOwn(ECO.packs, id);
/** On which shelf a thing is. */
export const shelfOf = (id) => (isPack(id) ? 'packs' : isMove(id) ? 'moves' : id === 'session' ? 'bank' : 'gear');
/** What a thing of the shop is called. */
export const wareName = (id) => (id === 'session' ? T.money.shop.session : isPack(id) ? T.money.packs[id] : isMove(id) ? tech(id).name : item(id)?.name || '');
/** A day of the wallet as it is written: 28 dicembre, or 28 dic. */
const dayName = (d, month = 'long') => new Date(d * 864e5).toLocaleDateString('it-IT', { day: 'numeric', month, timeZone: 'UTC' });
const off = (t) => `<button class="btn grow" disabled>${t}</button>`;
/** What was bought for the career and waits in the profile online, { coins, gems }, with a button for each: here, and in the shop online (market.js). '': nothing does. go(k, words): that button; more: what else there is to say. */
export const waiting = (b, career, go, more = '') => {
  const W = T.money.carry, on = ['coins', 'gems'].filter((k) => b?.[k] > 0); if (!on.length) return more && `<h3 class="lbl">${W.title}</h3>${more}`;
  return `<h3 class="lbl">${W.title}</h3><p class="why">${W.say(b)}</p>${more}${career.safe ? `<div class="ways">${on.map((k) => go(k, W.take(T.money.both({ [k]: b[k] })))).join('')}</div>` : `<p class="why">${W.no}</p>`}`;
};
/** What moves between one technique and another. Only more damage is better: the breath is what the blows cost to him, like the grit, and the last figure is how long he is left open. */
const against = (a, b) => ['dmg', 'st', 'cost', 'rec'].filter((k) => a[k] !== b[k]).map((k) => { const good = b[k] > a[k] === (k === 'dmg'), w = T.tech.nums[k], n = (v) => (k === 'rec' ? T.tech.sec(comma(v)) : comma(v)); return `<span class="${good ? 'more' : 'less'}" role="img" aria-label="${T.bag.trade(w, n(a[k]), n(b[k]))}"><small>${w}</small>${n(a[k])}<u></u><b>${n(b[k])}</b></span>`; }).join('');

export const MoneyPages = {
  // ---- the shop --------------------------------------------------------------------------------------------------------
  /** The shop, as every shelf has it: the boxer who tries things on, the four shelves, what is on this one, and under it what is looked at. at: what tells one list from another, to keep it where it was. tabs: the places of the gear; foot: name, difference, how to pay. */
  store(shelf, { at = shelf, tabs = '', list = '', foot = '', on = '.rw.on' }) {
    const S = T.money.shelves, was = this.root.querySelector('.shop'), same = was?.dataset.slot === at, box0 = same ? was.querySelector('.scroll').scrollTop : 0, rolls = (k) => was?.querySelector(k)?.scrollLeft || 0, x1 = rolls('.shelves'), x2 = rolls('.tabs5');
    this.set(`<section class="screen pg train shop shop5" data-page="shop" data-shelf="${shelf}" data-slot="${at}">${head(T.menu.shop, 'hub', wallet(this.c.s))}<div class="air sight" aria-hidden="true"></div>
      <div class="desk"><div class="chips shelves">${SHELVES.map((k) => `<button data-a="shelf" data-v="${k}" class="${k === shelf ? 'on' : ''}" aria-pressed="${k === shelf}">${S[k]}</button>`).join('')}</div>${tabs}<div class="scroll">${list}</div></div>${foot ? `<div class="sheet7">${foot}</div>` : ''}</section>`);
    const show = (q, x) => { const e = this.root.querySelector(q), o = e?.querySelector('.on'); if (!e) return; e.scrollLeft = x; if (o) { const l = o.offsetLeft - e.offsetLeft; if (l < e.scrollLeft || l + o.clientWidth > e.scrollLeft + e.clientWidth) e.scrollLeft = l - e.clientWidth / 2 + o.clientWidth / 2; } }; show('.shelves', x1); show('.tabs5', x2); edges5(this.root.querySelector('.shelves')); edges5(this.root.querySelector('.tabs5'));
    const box = this.root.querySelector('.shop .scroll'), sel = box?.querySelector?.(on); if (!box) return; box.scrollTop = box0; if (sel) { const top = topIn(box, sel), h = sel.clientHeight; if (top < box.scrollTop || top + h > box.scrollTop + box.clientHeight) box.scrollTop = h > box.clientHeight * 0.7 ? top : whole(box, sel); }
  },
  /** A price of the career at the end of a line, with what its gems are worth in money where somebody takes any: a prize has no such figure, and is written by sale() alone. */
  cost5(p, how) { return sale(p, { ...how, worth: this.app.worth5?.(p.gems) }); },
  /** That figure has come with a page on the screen: it is written in the places that waited for it (abt() in bits.js), and nothing is drawn again. The lines of a list grow with it, and the button that is under the list; for whoever has gone down the list the first line that he sees from its beginning stays where it is. */
  priced() {
    const box = this.root?.querySelector('.shop5 .scroll'), y = box?.scrollTop, l = y > 0 ? [...box.querySelectorAll('.rw')] : [], from = (e) => topIn(box, e) - y, on = l.find((e) => from(e) >= 0 && from(e) < box.clientHeight) || l.find((e) => from(e) + e.offsetHeight > 0), at = () => on.getBoundingClientRect().top, was = on && at();
    for (const e of this.root?.querySelectorAll('.abt:empty') || []) {
      const n = +e.dataset.gems, t = this.app.worth5(n), em = e.closest('.cost'); if (!t) continue; e.textContent = t; em?.setAttribute('aria-label', em.getAttribute('aria-label').replace(T.gm(n), `${T.gm(n)}, ${t}`));
    } if (on) box.scrollTop += at() - was;
  },
  /** The one thing that costs less this week, on the top of a shelf; '' when there is none, or he has it. It says until when only while that is true: it changes with the first thing done in a new week. */
  offer() {
    const c = this.c, id = c.s.eco.offer, p = id && c.price(id), S = T.money.shop, day = c.today(); if (!p?.full || p.off) return '';
    const until = !day ? '' : weekOf(day) <= c.s.eco.week ? S.until : T.store.soon; return `<button class="deal5" data-a="try" data-v="${id}"><span class="grow"><small>${S.offer}</small><b>${esc(wareName(id))}</b>${until ? `<small class="till">${until}</small>` : ''}</span>${this.cost5(p, { full: p.full, cut: T.money.less(p.cut) })}</button>`;
  },
  /** How what is looked at can be had: a button for every way to pay it, or the reason why not. A price is only written where it is asked for. */
  till(id) {
    const c = this.c, s = c.s, S = T.money.shop, p = c.price(id); if (!p) return ''; const first = c.hinder(id, p.coins ? 'coins' : 'gems'); if (first === 'off') return off(S.off); if (first === 'div') return btn('division', S.div(p.div + 1), 'ghost grow', p.div);
    const ways = ['coins', 'gems'].filter((by) => p[by]).map((by) => ({ by, no: c.hinder(id, by), said: by === 'gems' ? T.gm(p.gems) : T.pt(p.coins), worth: by === 'gems' ? abt(p.gems, this.app.worth5?.(p.gems)) : '', full: p.full && (by === 'gems' ? T.gm(p.full.gems) : T.pt(p.full.coins)) })), one = ways.length < 2; let red = false;
    return ways.map(({ by, no, said, worth, full }, i) => {
      if (no) return off(by === 'gems' ? S.shortGems(p.gems - s.gems) : S.short(p.coins - s.purse)); const main = !red; red = true;
      return `<button class="btn grow pay5${one ? '' : ' half'} ${main ? 'red' : 'ghost'}" data-a="buy" data-v="${id}${by === 'gems' ? ':gems' : ''}">${full ? `<small>${i ? S.or : T.locker.buy}, <s>${full}</s></small>${said}` : one ? S.take(said) : `<small>${i ? S.or : T.locker.buy}</small>${said}`}${worth}</button>`;
    }).join('');
  },
  /** The gear: tab, one of TABS; sel: the piece tried on. For what he wears and cannot take off there is nothing to say under the list, that its own line does not say already. just: he has bought it a moment ago, and a second touch in the same place must not take it off. */
  locker(tab, sel, just = false) {
    const c = this.c, s = c.s, L = T.locker, M = T.menu.shopping, S = T.money.shop, g = item(sel), have = s.own.includes(sel), worn = s.gear[g.slot] === sel;
    const state = (x) => { if (s.gear[x.slot] === x.id) return `<em class="t">${L.worn}</em>`; if (s.own.includes(x.id)) return `<em class="t">${L.owned}</em>`; if (x.stars) return `<em class="row">${x.stars}${star(true)}</em>`; if (x.stop) return `<em class="t">${M.won}</em>`; if (x.wins) return `<em class="t">${L.wins(x.wins)}</em>`; return this.tag5(x.id); };
    const row = (x) => pieceRow(x, { a: 'try', on: x.id === sel, state: state(x), more: x.id === sel ? does(x) : '' }), group = (title, list) => (list.length ? `<h3 class="lbl">${title}</h3>${list.map(row).join('')}` : ''), of = (k) => GEAR.filter((x) => x.slot === k);
    // What is free and what the career gives, in this order; the two little things that share a tab are told apart first of all.
    const list = TABS[tab].length > 1 ? TABS[tab].map((k) => group(L.one[k], of(k))).join('') : group(L.free, of(tab).filter(isFree)) + group(L.earned, of(tab).filter((x) => !isFree(x)));
    const change = worn ? boons(g.perks) : trade(c.perks(), c.perks({ ...s.gear, [g.slot]: sel })) || `<i>${T.bag.same}</i>`;
    const pay = worn ? (just ? off(L.worn) : BASE[g.slot] === sel ? '' : btn('bare', T.bag.off, 'ghost grow', g.slot)) : have ? btn('wear', L.wear, 'red grow', sel) : g.stars ? btn('train', M.stars(g.stars - c.allStars), 'ghost grow') : g.stop ? btn('mapAt', L.from(stop(g.stop).name, stop(g.stop).city), 'ghost grow', g.stop) : g.wins ? off(L.needWins(g.wins - s.rec.w)) : this.till(sel);
    this.store('gear', { at: tab, list: this.offer() + list, tabs: `<div class="tabs5">${Object.keys(TABS).map((k) => `<button data-a="slot" data-v="${k}" class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}">${L[k]}</button>`).join('')}</div>`, foot: pay && `<p><b>${esc(g.name)}</b>${rare(g)}<small>${worn ? L.worn : T.store.then}</small></p><div class="trade">${change}</div><div class="row">${pay}</div>` });
  },
  /** The price of a thing on its line, or from which division it is had. */
  tag5(id) {
    const c = this.c, p = c.price(id); if (!p) return ''; if (p.off) return `<em class="t">${T.store.off}</em>`; const no = ['coins', 'gems'].filter((by) => p[by]).map((by) => c.hinder(id, by));
    return this.cost5(p, { full: p.full, far: no.every(Boolean), under: no[0] === 'div' ? T.store.from(p.div + 1) : '', cut: p.full ? T.money.less(p.cut) : '' });
  },
  /** For how much the shop teaches a technique, in the words that the page of the moves puts after the other ways; '' when it does not, or he knows it. */
  moveSale(id) { const p = this.c.price(id); return p && !p.off ? T.store.teach(T.pt(p.coins), p.div > division(this.c.s) ? p.div + 1 : 0) : ''; },
  /** The techniques that the shop teaches, by what calls them, as on the page of the moves; the ones that close a fight last. Open: what it does, in the figures of the rules, and how else it is learnt. */
  movesShelf(sel, just = false) {
    const c = this.c, S = T.money.shop, X = T.tech, has = c.techniques, knows = (id) => has.moves.includes(id) || has.finishers.includes(id), list = WAYS.map((k) => [k, Object.keys(MOVES).filter((id) => isMove(id) && slotOf(id) === k)]), fin = Object.keys(FINISHERS).filter(isMove), M = MOVES[sel], F = FINISHERS[sel];
    const free = (id) => { const w = waysTo(MOVES[id] || FINISHERS[id]).filter((x) => x !== 'shop'); return w.length ? S.free(X.or(w.map((x) => wayOf(x).replace(/^(\S+): (.+)$/, '$1 «$2»')))) : S.only; }, now = (id) => id === has.finish || c.answers(MOVES[id] ? slotOf(id) : '') === id;
    const row = (id) => { const on = id === sel, n = MOVES[id] && moveNums(id), k = knows(id), fx = (n?.fx || []).filter((x) => !tech(id).what.toLowerCase().includes(x.toLowerCase())); return `<button class="rw mv5${on ? ' on' : ''}" data-a="try" data-v="${id}" aria-pressed="${on}"><span class="grow"><b>${tech(id).name}${moveSign(id)}</b><small>${n ? `${X.nums.dmg} ${comma(n.dmg)}, ${X.nums.cost.toLowerCase()} ${n.cost}` : `${X.nums.cost} ${FINISH.cost}`}</small>${on ? `<span class="does5"><i>${tech(id).what}</i>${fx.length ? `<i>${fx.join(', ')}</i>` : ''}<i class="how">${k ? S.known : free(id)}</i></span>` : ''}</span>${k ? `<em class="t">${now(id) ? T.store.used : S.known}</em>` : this.tag5(id)}</button>`; };
    const cur = M ? c.answers(slotOf(sel)) : has.finish, k = sel && knows(sel), change = !sel ? '' : k ? `<i>${now(sel) ? T.store.inUse : S.known}</i>` : F ? `<i>${T.store.same(tech(cur).name)}</i>` : cur ? `<i>${T.store.versus(tech(cur).name)}</i>${against(moveNums(cur), moveNums(sel))}` : `<i>${T.store.empty}</i>`;
    this.store('moves', { list: `${this.offer()}<p class="why">${T.store.movesSay}</p>${list.map(([, l]) => (l.length ? `<h3 class="lbl">${tech(l[0]).when}</h3>${l.map(row).join('')}` : '')).join('')}<h3 class="lbl">${X.finals}</h3>${fin.map(row).join('')}`, foot: sel ? `<p><b>${tech(sel).name}</b><small>${M ? `${X.nums.cost} ${costOf(sel)}` : X.finals}</small></p><div class="trade">${change}</div><div class="row">${k ? (just ? off(S.known) : btn('combos', T.me.tech[0], 'ghost grow')) : this.till(sel)}</div>` : '' });
  },
  /** The packs: what is inside, with its own price and what it does; what he has already is not paid again. */
  packsShelf(sel) {
    const c = this.c, s = c.s, S = T.money.shop, P = T.store, all = Object.keys(ECO.packs), has = (id) => !c.lacks(id);
    const inside = (id) => { const g = item(id), p = c.price(id); return `<i class="in5">${g ? swatch(g) : ''}<span class="grow"><b>${esc(wareName(id))}</b>${g ? perks(g) : `${T.tech.nums.dmg} ${comma(moveNums(id).dmg)}`}</span>${has(id) ? `<em class="t">${P.have}</em>` : p ? this.cost5(p) : ''}</i>`; };
    const row = (id) => { const l = ECO.packs[id].of, n = l.filter(c.lacks, c).length, on = id === sel, g = item(l[0]); return `<button class="rw pk5${on ? ' on' : ''}" data-a="try" data-v="${id}" aria-pressed="${on}">${g ? `<span class="trio5">${l.map((x) => swatch(item(x))).join('')}</span>` : icon('combos')}<span class="grow"><b>${wareName(id)}</b><small>${g ? `${rare(g)} ` : ''}${n && n < l.length ? P.miss(n) : P.n(l.length, !g)}</small></span>${n ? this.tag5(id) : `<em class="t">${P.all}</em>`}${on ? `<span class="does5">${l.map(inside).join('')}${n && n < l.length ? `<i class="how">${S.rest}</i>` : ''}</span>` : ''}</button>`; };
    const l = sel ? ECO.packs[sel].of : [], gear = l.filter((x) => item(x)), then = gear.length ? trade(c.perks(), c.perks({ ...s.gear, ...Object.fromEntries(gear.map((x) => [item(x).slot, x])) })) || `<i>${T.bag.same}</i>` : `<i>${P.ways}</i>`;
    this.store('packs', { list: `<p class="why">${P.packsSay}</p>${all.map(row).join('')}`, foot: sel ? `<p><b>${wareName(sel)}</b><small>${gear.length ? P.set : ''}</small></p><div class="trade">${then}</div><div class="row">${c.price(sel) ? this.till(sel) : off(P.all)}</div>` : '' });
  },
  /** Where Monete and gems come from, and what else they are for. video: one is ready to be shown. Nothing here is paid with money; what has been paid online and waits there is on top, where there is an account to wait in. */
  bankShelf(video = false) {
    const c = this.c, W = T.money.what, P = T.store, S = T.money.shop, p = c.price('session'), no = this.whySession(), left = Math.max(0, ECO.session.day - c.s.eco.sold), n = c.claims().filter((x) => x.ok).length;
    this.store('bank', { list: `${this.due5()}<h3 class="lbl">${P.earn}</h3><div class="how7"><p>${icon('coin')}<span><b>${T.money.coins}</b>${W.coins}</span></p><p>${icon('gem')}<span><b>${T.money.gems}</b>${video ? W.gems : P.gems}</span></p></div>${btn('prizes', n ? `${T.prizes.title}: ${T.prizes.some(n)}` : T.prizes.title, 'red wide')}${this.films(video)}
      ${p ? `<h3 class="lbl">${S.session}</h3><div class="goal ses5">${icon('train')}<span class="grow"><b>${S.session}</b><small>${no || S.sessionSay(left, ECO.session.most)}</small></span>${this.cost5(p)}</div>${no ? '' : `<div class="row one5">${this.till('session')}</div>`}` : ''}
      ${this.online5()}` });
  },
  /** What he has bought and not brought here yet, as far as this phone knows: see bank5() in app-career.js. Not a word of it while the accounts are off, or shut. */
  due5() { return this.app.accounts ? waiting(this.app.acc?.state?.bought, this.c, (k, t) => btn('bring', t, 'red', k)) : ''; },
  /** The way to the online shop, where there is one. */
  online5() { const [name, say] = T.menu.shopping.online; return this.app.accounts ? `<button class="way" data-a="market">${icon('gem')}<span><b>${name}</b><small>${say}</small></span></button>` : ''; },
  /** Why a session is not to be had now, or ''; not having the money is said by the button. */
  whySession() {
    const c = this.c, s = c.s, e = s.eco, day = c.today(), why = c.hinder('session'), shut = c.claims().find((x) => x.kind === 'in')?.shut; if (why === 'off') return T.money.shop.off; if (why !== 'full') return ''; if (s.sessions >= ECO.session.most) return T.store.sessions; if (!day) return T.money.page.clock; if (e.day && day < e.day) return T.money.page.wait(dayName(e.day)); return shut === 'date' ? T.prizes.dateAt : shut ? T.money.tasks.shut.play : T.money.shop.full;
  },
  /** The videos that can be watched now for a prize, and only when one is ready: without a network of advertisements none of this is there. */
  films(video) {
    const P = T.prizes, l = video ? this.c.claims({ video: true }).filter((x) => (x.kind === 'double' || x.kind === 'video') && x.ok) : []; if (!l.length) return '';
    return `<h3 class="lbl">${P.video}</h3><ol class="rows">${l.map((x) => `<li><button class="goal film5" data-a="watch" data-v="${x.kind}">${FILM}<span class="grow"><b>${x.name}</b><small>${x.kind === 'double' ? T.money.tasks.doubled : T.money.page.left(x.left)}</small></span>${sale(x)}<em class="go5">${P.watch}</em></button></li>`).join('')}</ol>`;
  },

  // ---- the rewards --------------------------------------------------------------------------------------------------------
  /** What there is to take, what is on its way, and where to look for more. video: one is ready to be shown; back: where the arrow leads, 'hub' or 'onward' for whoever comes from the page of a result. Nothing blinks, nothing runs out while it is looked at, and what has been done is never lost. */
  prizes(video = false, back = 'hub') {
    const c = this.c, s = c.s, P = T.prizes, G = T.money.page, all = c.claims(), day = c.today(), e = s.eco, ok = all.filter((x) => x.ok), box = this.root.querySelector('.prizes'), keep = box?.querySelector('.scroll')?.scrollTop || 0, open = [...(box?.querySelectorAll?.('details[open]') || [])].map((d) => d.dataset.k);
    // What has been taken since the page was opened stays in its row, without a button: nothing moves up under a finger that touches twice.
    const has = (l, x) => l.find((y) => y.id === x.id), was = box ? this.shown5 || [] : [], ready = this.shown5 = [...was.filter((x) => has(all, x)?.done || has(ok, x)).map((x) => has(ok, x) || x), ...ok.filter((x) => !has(was, x))], is = (k) => all.filter((x) => x.kind === k && !has(ready, x));
    const bar = (x) => (x.of > 1 ? `<span class="ink"><i style="transform:scaleX(${Math.round((x.n / x.of) * 100) / 100})"></i></span>` : ''), pic = { day: 'aim', week: 'aim', feat: 'cup' };
    const take = (x) => `<li>${has(ok, x) ? `<button class="goal take5" data-a="claim" data-v="${x.id}">` : '<div class="goal take5 done">'}${icon('check')}<span class="grow"><b>${esc(x.name)}</b><small>${x.kind === 'in' ? x.say : x.kind === 'feat' ? x.say : x.kind === 'week' ? G.week : P.today}</small></span>${sale(x)}<em class="go5">${has(ok, x) ? P.take : P.taken}</em></${has(ok, x) ? 'button' : 'div'}></li>`;
    const line = (x) => `<li class="goal${x.done ? ' done' : ''}">${icon(x.done ? 'check' : pic[x.kind])}<span class="grow"><b>${esc(x.name)}</b>${x.done ? '' : bar(x)}<small>${x.done ? P.taken : x.kind === 'feat' ? `${x.say}${x.of > 1 ? `, ${P.of(x.n, x.of)}` : ''}` : P.of(x.n, x.of)}</small></span>${sale(x)}</li>`;
    const steps = (x) => `<i class="bars9 seven" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<u${i < x.step + (x.done ? 1 : 0) ? ' class="on"' : i === x.step ? ' class="now"' : ''}></u>`).join('')}</i>`;
    const entry = is('in').map((x) => `<li class="goal${x.done ? ' done' : ''}">${icon(x.done ? 'check' : 'gong')}<span class="grow"><b>${esc(x.name)}</b>${x.shut ? '' : steps(x)}<small class="wrap">${x.done ? `${P.taken}. ${x.say}` : x.say}</small></span>${sale(x)}</li>${x.shut === 'date' ? `<li>${btn('trust', T.money.tasks.yes, 'ghost wide')}</li>` : ''}`).join('');
    const clock = !day ? G.clock : e.day && day < e.day ? G.wait(dayName(e.day)) : '', done = all.filter((x) => x.kind === 'in' || x.kind === 'day'), none = done.length > 1 && done.every((x) => x.done), today = entry + is('day').map(line).join('');
    const feats = is('feat').filter((x) => !x.done).sort((a, b) => b.n / b.of - a.n / a.of), got = all.filter((x) => x.kind === 'feat' && x.done), log = [...e.log].reverse(), moved = (n, by) => (n ? `<span>${n > 0 ? '+' : '\u2212'}${by(Math.abs(n))}</span>` : '');
    const k = division(s), D = T.division, way = goals(s, DIVISIONS[k]).at(-1), gym = c.prize, dare = STOPS.find((p) => p.kind === 'dare' && !s.won.includes(p.id) && GEAR.some((g) => g.stop === p.id && !s.own.includes(g.id)) && stopOpen(s, p)) || STOPS.find((p) => p.kind === 'dare' && !s.won.includes(p.id) && GEAR.some((g) => g.stop === p.id && !s.own.includes(g.id))), won = dare && GEAR.find((g) => g.stop === dare.id && !s.own.includes(g.id));
    const go = (a, v, ic, name, say, more = '') => `<li><button class="goal" data-a="${a}"${v === '' ? '' : ` data-v="${v}"`}>${ic}<span class="grow"><b>${esc(name)}</b>${more}<small>${say}</small></span></button></li>`, block = (t, h) => (h ? `<div class="blk5"><h3 class="lbl">${t}</h3><ol class="rows">${h}</ol></div>` : ''), shut = (key, t, h) => (h ? `<details class="blk5" data-k="${key}"${open.includes(key) ? ' open' : ''}><summary class="lbl">${t}</summary><ol class="rows">${h}</ol></details>` : '');
    this.set(`<section class="screen pg rank prizes" data-page="prizes">${head(P.title, back, wallet(s))}<div class="first live"><p>${ok.length ? `<i>${ok.length}</i>` : ''}<b>${P.toTake(ok.length)}</b><small>${ok.length ? P.wait : none ? P.none : P.play}</small></p><div class="sight" aria-hidden="true"></div></div>
      <div class="desk"><div class="scroll"><div class="cols5">${ready.length ? block(P.ready, `${ok.length && ready.length > 2 ? `<li><button class="btn red wide pay5" data-a="claim" data-v="all"><small>${P.every}</small>${T.money.both({ coins: ok.reduce((n, x) => n + x.coins, 0), gems: ok.reduce((n, x) => n + x.gems, 0) })}</button></li>` : ''}${ready.map(take).join('')}`) : ''}
      ${clock ? `<div class="blk5"><h3 class="lbl">${P.today}</h3><p class="why">${clock}</p></div>` : block(P.today, today)}${block(G.week, is('week').map(line).join(''))}${block(G.feats, feats.slice(0, 5).map(line).join(''))}${shut('more', P.others(feats.length - 5), feats.slice(5).map(line).join(''))}
      ${block(P.yours, go('division', '', icon('belt'), D.names[DIVISIONS[k].id][0], D.fights(way.n, way.of), `<span class="ink"><i style="transform:scaleX(${Math.round((way.n / way.of) * 100) / 100})"></i></span>`))}
      ${block(P.next, (gym ? go('train', '', icon('bag'), gym.name, P.stars(gym.stars - c.allStars)) : '') + (won ? go('mapAt', dare.id, icon(T.map.icons.dare), won.name, T.locker.from(dare.name, dare.city)) : ''))}
      ${shut('taken', `${G.taken}: ${got.length}`, got.map(line).join(''))}${shut('log', G.moves, log.map(([d, why, co, ge]) => `<li class="goal log5"><span class="grow"><b>${T.money.log[why] || T.money.log.other}</b>${d ? `<small>${dayName(d)}</small>` : ''}</span><em class="cost">${moved(co, coins)}${moved(ge, gems)}</em></li>`).join(''))}
      ${video ? `<div class="blk5">${this.films(video)}</div>` : ''}</div></div></div></section>`);
    if (keep) this.root.querySelector('.prizes .scroll').scrollTop = keep;
  },
};
