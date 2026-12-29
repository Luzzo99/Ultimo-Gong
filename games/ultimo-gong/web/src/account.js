// Training online: seven sessions that the server counts, gives back a little at a time and lets go for gems, and the account that they make stronger: its boxers, its
// Coins, its gems and what has been bought with them. Loaded only when somebody opens one of its pages, and only where there is a server (netcfg.js). Nothing is decided
// here: the page shows the server's last answer, an exercise is played with the seed of its ticket, and at the end the tape is sent and the server says how it went. The
// career that is played alone is never touched, but for one thing: the techniques bought here that are good there too, that the career is told of (gifts) and never writes down, and the Monete and the gems that were bought here and that he sends there (land): the only things that are written in it. The shop is in market.js.
import { shell } from './bridge.js';
import { Career } from './career.js';
import { Clips } from './clips.js';
import { count as lit, LEVELS } from './games.js';
import { LOOKS } from './looks.js';
import { here, need } from './more.js';
import { accountsUrl } from './netcfg.js';
import { deckOf, keepDeck, keepOwned } from './owned.js';
import { menu, sized } from './pages.js';
import { RULES } from './replay.js';
import { ALL } from './roster.js';
import { metrics } from './metrics.js';
import { arrange, MOVES, slotOf } from './specials.js';
import { engine, overall, recipe } from './stats.js';
import { pack } from './tape.js';
import { dots, T } from './text.js';
import { afloat, LATER, Till } from './till.js';
import { dressed, giftsOf, kitted, recipesOf, ware } from './wares.js';
import { esc } from './hud.js';
import { btn, clock, coins, face, head, levelNote, mug, purses, teaches, tenBars } from './bits.js';
import { icon, star } from './icons.js';

const TOKEN = 'oath-online'; // the key of the account: it stays on this device; an app keeps it in its safe place too, where it outlives the page's memory
const PATIENCE = 12000; // ms for an answer
const time = (ms) => clock(Math.ceil(ms / 1000)), span = (ms) => { const s = Math.round(ms / 1000); return T.online.span(Math.floor(s / 60), s % 60); };
/** One for each thing that is asked for and paid: the same one again, when an answer has got lost, is not another purchase. */
export const makeKey = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');

export class Account {
  constructor(app) {
    Object.assign(this, { app, token: '', state: null, at: 0, career: null, busy: false, playing: null, sent: null, deal: null, ticker: 0 }); try { this.token = localStorage.getItem(TOKEN) || ''; } catch { /* private mode: until the page is closed */ } if (this.token) shell.keep('token', this.token); else this.token = shell.kept('token');
    this.host = accountsUrl().replace(/^ws/, 'http').replace(/\/+$/, ''); this.till = new Till(this); this.clips = new Clips(this);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.here) this.refresh(); }); // while the phone sleeps its clock may stand still
  }
  /** His own boxer: the face and the guard of the career, nothing else of it. */
  get me() { const s = this.app.career.s; return { boxer: s.id || 'p_nino', south: s.south }; }
  /** Whether a thing is his and can be used: what was paid with a currency that is below zero, after a refund, waits (held). */
  has(id) { const o = this.state?.own?.[id]; return !!o && !o.held; }
  /** The boxers of the roster that he can use here. */
  get hired() { return ALL.filter((f) => this.has(f.id)); }
  /** Who trains: 'me', or one of them. */
  get pupil() { const id = this.state?.pupil; return id && id !== 'me' && this.has(id) ? id : 'me'; }
  /** What his own boxer wears in the career, under the things of the account. The same object while it is the same gear: nobody is dressed again for nothing. */
  get plain() { const c = this.app.career, g = c.s.gear, k = [c.s.id, ...Object.values(g)].join(); if (this.under?.k !== k) this.under = { k, look: c.look() }; return this.under.look; }
  /**
   * A boxer of the account as the ring, the gym and the hall want him: his numbers from the server, his looks, his stance; for the ring also his kit, and the techniques, the combinations and the finishing
   * move that have been bought. Nothing of the career is in him but face, name and guard. seen: what is only being looked at on him, { wear, kit }.
   */
  fighter(who = this.pupil, seen = {}) {
    const f = who === 'me' ? null : ALL.find((x) => x.id === who), s = this.app.career.s, own = Object.keys(this.state.own || {}).filter((id) => this.has(id)), name = f ? `${f.nick.replace(/ /g, '\u00a0')} ${f.first} ${f.last}` : s.name || T.names[this.me.boxer], wear = seen.wear || this.worn, kit = 'kit' in seen ? seen.kit : this.kitOf(who);
    const ten = kitted(this.career.boxer(who).stats, kit), refs = own.map(ware).filter((w) => w?.kind === 'move').map((w) => w.ref), spec = { ...engine(ten, {}, [...(f ? [recipe(f)] : []), ...recipesOf(own)]), moves: arrange(Object.keys(MOVES).filter((k) => !MOVES[k].from || refs.includes(k)), deckOf()), finish: ware(wear.finisher)?.ref || 'gong' };
    return { online: true, id: f ? f.id : this.me.boxer, key: who, name, look: f ? LOOKS[f.id] : dressed(this.plain, wear, name), stats: {}, ten, perks: {}, spec, south: f ? !!f.south : this.me.south, ...(f ? { style: f.id } : {}) };
  }
  /** What he has on, less what is suspended. */
  get worn() { return Object.fromEntries(Object.entries(this.state.wear || {}).filter(([, id]) => this.has(id))); }
  /** What he owns that is good in the career too, for the career and for the days without a network. What waits, after a refund, is not there. */
  gifts() { const l = giftsOf(Object.keys(this.state?.own || {}).filter((id) => this.has(id))); keepOwned(l); this.app.career.teach(l); }
  /** Every move that he knows for the way in of this one, in the two places where it is good: the online boxer and, for what is good there too, the career. */
  sides(w) { const c = this.app.career, way = slotOf(w.ref); return [this.fighter('me').spec.moves, ...(giftsOf([w.id]).length && c.started ? [c.techniques.moves] : [])].map((l) => l.filter((id) => slotOf(id) === way)); }
  /** Whether it is the one that answers, in both. */
  uses(w) { return this.sides(w).every((l) => l[0] === w.ref); }
  /** Chooses it, or with off goes back to the older one. What is good in the career too is chosen there as well. */
  use(w, off = false) {
    const id = w.ref, c = this.app.career, gift = giftsOf([w.id]).length > 0 && c.started; if (w.kind === 'finisher') { if (gift && (!off || c.s.finish === id)) c.finisher(off ? 'gong' : id); return; }
    const way = slotOf(id), d = deckOf(); if (!off) d[way] = id; else if (d[way] === id) delete d[way]; keepDeck(d); if (gift && (!off || c.s.deck[way] === id)) c.equip(way, off ? '' : id);
  }
  /** The kit of a boxer, '' for none. */
  kitOf(who) { const k = this.state.kit?.[who]; return this.has(k) ? k : ''; }
  /** The hall he has chosen for the fights of his online boxer, as main.js calls a place; null: wherever the other one is at home. */
  get ring() { const w = ware(this.worn.arena); return w ? { arena: w.ref, song: w.song, name: w.name } : null; }
  /** Whoever trains, if his body is here; his own boxer meanwhile. */
  get trainee() { const p = this.fighter(); return here(p.id) ? p : this.fighter('me'); }
  /** The boxer of a ticket: who it says, with the stance and the numbers that the server has written on it, so that here and there the same exercise is played. */
  athlete(ticket) { return { ...this.fighter(ticket.who || 'me'), ...ticket.player, south: ticket.south }; }
  /** Fetches a body of the second wave. False: it has not come. */
  async body(id) { if (here(id)) return true; const slow = setTimeout(() => this.app.toast(T.pupil.wait(T.online.him)), 500), ok = await need(id).then(() => true, () => false); clearTimeout(slow); if (!ok) this.app.toast(T.online.noBody); return ok; }
  /** The page with the seven sessions is on the screen. */
  get open() { return !!this.app.ui.root.querySelector('[data-page="online"]'); }
  /** That one, or a page of the shop: the sessions can be had back from there too. */
  get here() { return this.open || !!this.shop?.open; }
  again() { if (this.open) this.draw(); else if (this.shop?.open) this.shop.draw(); }
  /** The pages of the exercises are the ones of the gym, over the account instead of the career. */
  get pages() { const { app: { ui }, career } = this; return { __proto__: ui, get c() { return career; }, set: (html) => ui.set(html.replace(/class="screen ([^"]*)"/, 'class="screen $1 online"')) }; }

  // ---- the line to the server ---------------------------------------------------------------------
  /** One question. Returns the answer, with { error } when it is a no or when nobody has answered: also when what has come is not from our server, but from something on the way to it. */
  async ask(op, body = {}) {
    let out, fine; try {
      const r = await fetch(`${this.host}/t/${op}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(op !== 'hello' && this.token ? { authorization: `Bearer ${this.token}` } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(PATIENCE), cache: 'no-store' }); fine = r.ok; out = await r.json();
    } catch { return { error: 'unreachable' }; } if (!out || typeof out !== 'object' || (typeof out.error !== 'string' && (out.error || !fine || Array.isArray(out)))) return { error: 'unreachable' };
    if (out.token) this.hold(out.token);
    if (out.state) { const s = (this.state = out.state); this.at = performance.now(); this.career = new Career({ read: () => ({ ...s.career, name: this.app.career.s.name, sessions: s.sessions.left }), write() {} }, { hired: Object.keys(s.own || {}) }); this.gifts(); if ('noads' in s) this.app.ads?.note(s.noads); if (s.carried?.length && this.land(s.carried)) out.landed = true; } return out;
  }
  /** What has left this account for the career: with whatever answer it is heard of, and once, because the career knows the keys of what it has had. True: something has come in now. */
  land(list) { const got = this.app.career.arrive(list); if (!got.coins && !got.gems) return false; this.app.toast(T.money.carry.did(got)); this.app.told5?.(got, 'account'); this.app.anew5?.(); return true; } // and for the statistics the purse of the career has had them, as the other one has let them go
  /** One at a time: a second touch while the first one is on its way is not another request. */
  async talk(op, body, el) { if (this.busy) return null; this.busy = true; if (el) { el.classList.add('sent'); el.setAttribute('aria-busy', 'true'); } try { return await this.ask(op, body); } finally { this.busy = false; if (el) { el.classList.remove('sent'); el.removeAttribute('aria-busy'); } } }

  // ---- buttons -----------------------------------------------------------------------------------
  /** Whether this button is one of ours: it is on a page of ours, or it is the way out of an exercise of ours. */
  take(a, v, el) {
    if (this.playing && a === 'quit' && this.app.mode === 'drill') { this.modal(`<h2>${T.online.quitAsk}</h2><p>${T.online.quitSay}</p>${btn('acc', T.online.quitYes, 'red wide', 'leave')}${btn('acc', T.online.quitNo, 'ghost wide', 'shut')}`); return true; }
    if (!el?.closest('.online')) return false; // the game itself also goes from page to page, without a button
    const f = { acc: () => this.sub(v, el), mk: () => this.market(v, el), train: () => this.show(), drill: () => this.intro(v), drillGo: () => this.play(v, el) }[a]; if (f) f(); return !!f;
  }
  sub(v = '', el = null) {
    const [k, what] = v.split(':'); return ({ '': () => { this.stop(); this.app.do('train', '', this.app.ui.host); }, retry: () => this.show(), fresh: () => this.renew(false, el), pupils: () => { this.picking = !this.picking; this.draw(); }, pupil: () => this.coach(what, el), deal: () => this.offer(what, el), yes: () => { if (!this.app.hasty?.()) return this.pay(el); }, video: () => this.clip(what, el), shut: () => el.closest('.modal').remove(), leave: () => this.leave(), send: () => this.send() })[k]?.();
  }
  /** Before this profile is left for another one, or for good: what had set off from it when the line went down is asked about now, because nobody asks a profile that is not here any more. '': he can go; or the word for why not yet; null: another question is on its way. */
  async leaving(el = null) {
    if (!this.token || !afloat(this.till.store)) return ''; const out = await this.talk('state', this.me, el); if (!out) return null; if (LATER.includes(out.error)) return 'afloat'; this.till.float(false); return '';
  }
  /** Another profile, from nothing. It is asked twice: whoever has not kept the code of this one does not get back to it. */
  async renew(sure = false, el = null) {
    if (!sure && this.token && this.rich) return this.market('fresh'); const no = await this.leaving(el); if (no !== '') return no && this.app.toast(T.online.errors[no]); if (el?.isConnected === false) return; this.token = ''; this.state = this.career = null; this.sent = null; this.gifts(); keepDeck({}); this.show();
  }
  /** Something in this account would be missed: something bought, or any money. */
  get rich() { const s = this.state; return !!s && (!!s.noads || s.coins > 0 || s.bought?.coins > 0 || s.gems > 0 || Object.values(s.own || {}).some((o) => o.by !== 'start') || !!s.orders?.length); }
  /** Enters the account of this code, if there is one: the one of before comes back if there is not. True: it is open. */
  async login(code, el) {
    const no = await this.leaving(el); if (no !== '') return no || 'busy'; const was = [this.token, this.state, this.career]; [this.token, this.state, this.career] = [code, null, null]; const out = await this.talk('state', this.me, el);
    if (out && !out.error) { this.hold(code); this.sent = null; return ''; } [this.token, this.state, this.career] = was; return out ? out.error : 'busy';
  }
  hold(token) { this.token = token; try { localStorage.setItem(TOKEN, token); } catch { /* private mode: until the page is closed */ } shell.keep('token', token); }
  /** The account is no more: nothing of it stays on this device. */
  forget() { this.stop(); this.token = ''; this.state = this.career = this.sent = this.shop = null; try { localStorage.removeItem(TOKEN); localStorage.removeItem('oath-kept'); } catch { /* there was nothing */ } shell.keep('token', null); this.till.file([]); this.clips.keep(null); this.app.ads?.note(false); }
  /** Who trains from now on: his body first, or he could not be seen doing it. */
  async coach(id, el) {
    if (id === this.pupil) { this.picking = false; return this.draw(); } const f = ALL.find((x) => x.id === id); if (f) { el.classList.add('sent'); const ok = await this.body(id); el.classList.remove('sent'); if (!ok || !this.open) return; }
    const out = await this.talk('wear', { slot: 'pupil', id }, el); if (!out || !this.open) return; if (out.error) return out.error === 'auth' ? this.trouble('auth') : this.app.toast(T.online.errors[out.error] || T.online.errors.bad); this.picking = false; this.stand(); this.draw();
  }
  /** The shop, and everything about what is owned: it comes the first time that it is asked for. from: the page to go back to. */
  async market(v = '', el = null, from = '') { const M = await this.store(); if (M) return M.do(v, el, from); }
  async store() { if (!this.shop) { let M; try { M = await import('./market.js'); } catch { this.app.toast(T.online.errors.unreachable); return null; } this.shop ||= new M.Market(this); } return this.shop; }
  modal(html) { for (const m of this.app.ui.root.querySelectorAll('.modal.online')) m.remove(); return this.app.ui.add(`<div class="modal online"><div class="sheet">${html}</div></div>`); }

  // ---- the page -----------------------------------------------------------------------------------
  /** Opens it: at once with what is known, and then with what the server says. */
  async show(note = '') {
    const { app } = this; app.mode = 'menu'; this.stand(); app.veil(false); app.sound.music('palestra', 0.35);
    if (this.sent) return this.send(); // an exercise that the server has not heard of yet comes first
    if (this.state) this.draw(); else this.wait(T.online.connecting); const out = await this.hail(); if (!out || !(this.open || this.waiting)) return;
    if (out.error) return this.trouble(out.error); this.stand(true); this.draw(); if (note) app.toast(note); if (this.sells && this.state.gem && (await this.till.load([this.state.gem.id])) && this.open) this.draw();
  }
  /** Whoever trains in the picture behind the page. If his body is still on its way, his own boxer meanwhile. */
  stand(again = false) {
    const { app } = this, g = app.gym, p = this.state ? this.trainee : app.career.player(), id = this.state && this.pupil; if (again && app.wears(p)) { /* he is there already: the picture does not move */ } else if (app.world === g) { app.swap(p); g.view('hub', { cut: true }); } else { app.lobby.player(p); app.hall('train'); }
    if (id && p.key !== id && this.coming !== id) { this.coming = id; this.body(id).then((ok) => { this.coming = ''; if (ok && this.open) this.stand(true); }); }
  }
  /** Who he is and how things are: the first time ever the server makes him an account. */
  hail() { return this.ask(this.token ? 'state' : 'hello', this.me); }
  async refresh() { if (this.asking) return; this.asking = true; try { if (!(await this.hail()).error) this.again(); } finally { this.asking = false; } }
  get waiting() { return !!this.app.ui.root.querySelector('[data-page="onwait"]'); }
  /** A page with one thing to say. */
  say(text, more = '') { this.stop(); this.app.ui.set(`<section class="screen pg train online" data-page="onwait">${head(T.online.title, 'acc')}<div class="air sight" aria-hidden="true"></div><div class="desk">${text}${more}</div></section>`); }
  wait(text) { this.say(`<p class="why pulse">${text}</p>`); }
  /** What went wrong, and what can be done about it. */
  trouble(code) {
    const E = T.online.errors, mine = code === 'auth'; if (code === 'none') return this.show(E.none); if (['auth', 'ticket', 'expired', 'tape'].includes(code)) this.sent = null;
    this.say(`<p class="why bad">${E[code] || E.bad}</p>`, this.sent ? `${btn('acc', T.net.retry, 'red wide', 'send')}` : mine ? btn('mk', T.online.market.code.have, 'red wide', 'code') + btn('acc', T.online.renew, 'ghost wide', 'fresh') : btn('acc', T.net.retry, 'red wide', 'retry'));
  }
  draw() {
    const O = T.online, s = this.state, S = s.sessions, c = this.career, b = c.boxer(this.pupil), top = this.open ? this.app.ui.root.querySelector('.scroll').scrollTop : 0, at = this.app.ui.root.querySelector('.online .lane')?.scrollLeft, sheet = this.app.ui.root.querySelector('.modal.online:not(.mk)');
    const id = this.pupil, known = this.hired, W = O.wallet, name = (x) => (x === 'me' ? c.s.name.split(' ')[0] : known.find((f) => f.id === x).nick);
    this.app.ui.set(`<section class="screen pg train online" data-page="online">${head(O.title, 'acc', this.wallet)}<div class="air sight" aria-hidden="true"></div><div class="desk"><div class="scroll">
      ${this.seven(false)}
      <div class="who"><button class="pupil" data-a="acc" data-v="pupils" aria-expanded="${!!this.picking}" aria-label="${T.pupil.who}: ${esc(name(id))}. ${T.pupil.change}"><img src="${face(id === 'me' ? this.me.boxer : id)}" alt=""><span class="grow"><small>${T.pupil.who}, ${T.growth.level(b.level).toLowerCase()}</small><b${sized(name(id))}>${esc(name(id))}</b><span class="ink"><i style="transform:scaleX(${Math.min(1, b.into / b.need)})"></i></span></span><em>${b.overall}</em><u></u></button><button class="bk" data-a="mk" data-v="open">${icon('tag')}<b>${O.market.title}</b></button></div>
      ${this.picking ? `<div class="lane">${mug('acc', 'pupil:me', name('me'), id === 'me', false, this.me.boxer)}${known.map((f) => mug('acc', `pupil:${f.id}`, f.nick, f.id === id, false, f.id)).join('')}</div>` : ''}
      ${this.clips.button('session', 'acc', () => this.open && this.draw())}${s.open ? `<button class="say ask" data-a="drillGo" data-v="${s.open.kind}:${s.open.level}"><p>${O.half(T.drills[s.open.kind].name, s.open.level + 1)}<b>${O.resume}</b></p></button>` : ''}
      ${this.deals()}
      <h3 class="lbl">${O.pick}</h3><ol class="rows">${s.kinds.map((k) => { const st = c.stars(k); return `<li><button class="rw" data-a="drill" data-v="${k}">${icon(k)}<span class="grow"><b>${T.drills[k].name}</b><small>${teaches(k).map((x) => T.stats[x]).join(', ')}</small></span><span class="lv">${T.levels[c.top(k)]}</span><em class="row">${st}${star(st > 0)}</em></button></li>`; }).join('')}</ol>
      ${menu([['mk', O.market.title, W.shopSay, 'tag', '', 'open'], ['mk', W.title, W.say((s.goals || []).filter((g) => g.done).length, (s.goals || []).length), 'coin', '', 'goals']], 'two')}
      <h3 class="lbl">${id === 'me' ? O.boxer : esc(name(id))}</h3><div class="grown">${levelNote(b, `${T.ranks[b.rank.id]} · ${T.roster.worth} ${b.overall} · ${T.growth.level(b.level)}`)}${tenBars(b.stats)}<p class="small">${O.apart}</p></div>
      ${(s.moves || s.ledger).length ? `<h3 class="lbl">${W.moves}</h3><ol class="rows">${this.moves(5)}</ol>` : ''}</div></div></section>`, sheet);
    if (sheet && sheet.parentNode !== this.app.ui.root) this.app.ui.root.append(sheet); // a session may come back while he is making up his mind about a price
    const page = this.app.ui.root.querySelector('.scroll'); page.scrollTop = top; this.arm(page); const l = page.querySelector('.lane'), on = l?.querySelector('.on'); if (on) l.scrollLeft = at ?? on.offsetLeft - l.offsetLeft - l.clientWidth / 2 + on.clientWidth / 2;
  }
  /** The seven sessions and the time that is left. more: with the two ways of not waiting for them. */
  seven(more = true) { const O = T.online, S = this.state.sessions; return `<div class="seven" role="img" aria-label="${O.left(S.left, S.size)}">${Array.from({ length: S.size }, (_, i) => `<i${i < S.left ? ' class="on"' : ''}><s></s></i>`).join('')}</div><p class="nextin"><b></b><span></span></p><p class="why quick" hidden></p>${more ? this.deals() : ''}`; }
  deals() {
    const O = T.online, s = this.state, deal = (k) => { const q = s.shop[k], no = q.why === 'full' || q.why === 'limit' || q.why === 'ahead'; return `<li><button class="rw deal${no ? ' off' : ''}" data-a="acc" data-v="deal:${k}">${icon(k === 'session' ? 'train' : 'grit')}<span class="grow"><b>${O.deals[k].name}</b><small>${no ? O.errors[q.why] : O.deals[k].say(q)}</small></span><em class="row${this.worth(q.gems) ? ' two' : ''}">${this.worth(q.gems) ? `<span class="row">${q.gems}${icon('gem')}</span><small>${this.worth(q.gems)}</small>` : `${q.gems}${icon('gem')}`}</em></button></li>`; };
    return `<ol class="rows">${deal('session')}${deal('fast')}</ol><p class="small hintline">${O.free(span(s.sessions.every))}</p>`;
  }
  /** Who takes real money here, or null: then there is none on any page. Nobody does for whoever is under fourteen, and while the server says that it is not the moment. */
  get sells() { const p = (this.shop?.list || this.state)?.pay || null; return p && this.app.host.money ? p : null; }
  /** What this many gems are worth in money, or '' where nobody takes any. Coins are worth none: they are earned, and nobody sells them. */
  worth(n, k = 'gems') { return this.sells && k === 'gems' ? this.till.worth(n, this.state?.gem) : ''; }
  /** A video for a session, or after an exercise: from the button. */
  async clip(place, el) { const page = el.closest('.clip7'); if ((await this.clips.watch(place, el)) && page?.isConnected && place === 'train') page.remove(); }
  /** Lets the time go by on a page that shows it. */
  arm(page) {
    this.stop(); const f = (q) => page.querySelector(q); if (!f('.seven')) return; this.marks = { n: f('.nextin b'), all: f('.nextin span'), quick: f('.quick'), bar: page.querySelectorAll('.seven s')[this.state.sessions.left] || null, was: null };
    this.count(); this.ticker = setInterval(() => (this.here ? this.count() : this.stop()), 250);
  }
  /** The corner of the quick fight when his boxers online go up from it, as free() of pages.js wants it: who is chosen ('' for his own) and who else there is. */
  corner(id) { const f = ALL.find((x) => x.id === id); return { id, known: this.hired, who: f ? { id, name: f.nick, sub: `${f.first} ${f.last}`, rec: f.record, worth: overall(this.fighter(id).ten) } : null }; }
  /** The two balances, in the header of every page of the account: a touch tells how they are earned and where they have gone. */
  get wallet() { if (!this.state) return ''; const { coins: c = 0, gems: g } = this.state, O = T.online; return `<button class="wallet${(dots(c) + dots(g)).length > 7 || c < 0 || g < 0 ? ' many' : ''}" data-a="mk" data-v="goals" aria-label="${O.coin(c)}, ${O.gem(g)}"><span${c < 0 ? ' class="low"' : ''}><b>${dots(c)}</b>${icon('coin')}</span><span${g < 0 ? ' class="low"' : ''}><b>${dots(g)}</b>${icon('gem')}</span></button>`; }
  /** The last movements of all of them, the latest first. Money without how much in an app: only its store knows it. */
  moves(most) {
    const W = T.online.wallet, O = T.online, s = this.state, all = s.moves || s.ledger; return all.slice(-most).reverse().map((e) => { const w = ware(e.item), k = ['coins', 'monete', 'gems'].find((c) => e[c]) || 'eur', n = e[k] || 0, what = w ? O.market.name(w) : e.item === 'noads' ? T.ads.name : W.goals[e.item]?.[0] || T.drills[e.item]?.name || '';
      return `<li class="rw"><span class="grow"><b>${O.did[e.what] || what || W.other}</b><small>${[O.did[e.what] ? what : '', k === 'monete' ? T.money.carry.name : '', k === 'eur' ? '' : O.after(e.left)].filter(Boolean).join('. ')}</small></span>${k === 'eur' && this.till.native ? '' : `<em class="row${n < 0 ? ' minus' : ''}">${n > 0 ? '+' : '−'}${k === 'eur' ? O.money(Math.abs(n)) : dots(Math.abs(n))}${k === 'eur' ? '' : icon(k === 'gems' ? 'gem' : 'coin')}</em>`}</li>`; }).join('');
  }
  stop() { clearInterval(this.ticker); this.ticker = 0; }
  /** The time that is left, from the server's answer on: how long ago that was is told by a clock that starts with the page, not by the one of the phone, which can be set. */
  count() {
    const S = this.state.sessions, M = this.marks, gone = performance.now() - this.at, next = Math.max(0, S.next - gone), fast = S.fast - gone, O = T.online, words = S.next ? time(next) : '', line = `${words} ${fast > 0 ? time(fast) : ''} ${S.next && next <= 0 ? Math.floor(gone / 5000) : ''}`; if (M.was === line) return; M.was = line; // when a session is due and the line is down, it asks again every five seconds
    M.n.textContent = S.next ? O.next(words) : O.full; M.all.textContent = S.next && S.full > S.next ? O.all(time(Math.max(0, S.full - gone))) : ''; M.quick.hidden = !(fast > 0); if (fast > 0) M.quick.textContent = O.faster(S.speed, time(fast));
    if (M.bar) M.bar.style.transform = `scaleX(${(S.got + (1 - S.got) * (1 - next / S.next)).toFixed(3)})`; if (S.next && next <= 0) this.refresh(); // it is back: how many there are now, only the server knows
  }

  // ---- gems --------------------------------------------------------------------------------------
  /** What it costs and what it does, asked again now: only after this can anybody say yes. */
  async offer(what, el) { if (this.app.quick?.()) return; const out = await this.talk('quote', { what }, el); if (!out || !this.here) return; if (out.error) return out.error === 'auth' ? this.trouble('auth') : this.app.toast(T.online.errors[out.error] || T.online.errors.bad); this.deal = { q: out.quote, key: makeKey() }; this.bill(); }
  bill(note = '') {
    this.app.asks5?.(); const O = T.online, { q } = this.deal, D = O.deals[q.what], row = (l, n) => `<div><span>${l}</span><b>${dots(n)}${icon('gem')}</b></div>`;
    this.modal(`<h2>${D.title}</h2>${note ? `<p class="bad">${note}</p>` : ''}<p>${q.why ? O.errors[q.why] : D.what(q, this.state.sessions.size, time, this.state.sessions.fast)}</p>${q.why && q.why !== 'gems' ? '' : `<div class="bill7">${row(O.price, q.gems)}${this.worth(q.gems) ? `<div class="soft"><span></span><small>${this.worth(q.gems)}</small></div>` : ''}${row(O.have, q.have)}${q.after >= 0 ? row(O.then, q.after) : ''}</div>`}${q.why ? '' : `<p class="small">${O.today(q.today)}</p>${btn('acc', O.pay(q.gems), 'red wide', 'yes')}`}${btn('acc', q.why ? T.close : O.notNow, 'ghost wide', 'shut')}`);
  }
  /** The price that was on the screen goes with the request: if it is not that one any more, nothing is taken. The same key every time: an answer that gets lost is not paid twice. */
  async pay(el) {
    const { q, key } = this.deal, out = await this.talk('buy', { what: q.what, key, price: q.gems }, el), O = T.online; if (!out || !this.here) return;
    if (out.error === 'unreachable') return this.bill(O.payLost); if (out.error === 'auth') return this.trouble('auth'); if (out.quote) { this.deal.q = out.quote; return this.bill(out.error === 'price' ? O.errors.price : ''); } if (out.error) return this.bill(O.errors.bad);
    this.deal = null; metrics.log('spend_virtual_currency', { virtual_currency_name: 'gems', value: q.gems, item_name: q.what }); this.app.sound.play('coins'); this.app.buzz('success'); this.modal('').remove(); this.app.paid5?.(); this.again(); this.app.toast(O.deals[q.what].done);
  }

  // ---- an exercise --------------------------------------------------------------------------------
  /** Its page: levels, goals, how it works. */
  async intro(v) {
    const { app } = this, [k, l] = v.split(':'), g = app.gym; if (!(await app.settle()) || !(await app.outside(k))) return; app.swap(this.trainee); app.veil(false); if (g.name !== k) g.view(k, { cut: true }); this.career.s.sessions = Math.max(1, this.state.sessions.left); // without sessions the button says no by itself: there is no training for nothing here
    this.pages.drillIntro(k, Math.min(l === undefined ? 9 : +l, this.career.top(k)), app.input.padded ? T.pads.drills[k]((...a) => app.key(...a) || '?') : app.desk ? T.drills[k].keys : '');
  }
  async play(v, el) {
    const [kind, l] = v.split(':'), level = Math.min(+l || 0, LEVELS - 1), half = !!el.closest('[data-page="online"]'); if (!(await this.body(this.fighter().id)) || !el.isConnected) return; const out = await this.talk('start', { kind, level, rules: RULES, ...this.me }, el); if (!out) return;
    if (half ? !this.open : !el.isConnected || el.closest('.leave')) { if (out.ticket && !out.again) this.ask('drop', { ticket: out.ticket.id }); return; } if (out.error) return this.trouble(out.error); // on a slow line he may have gone elsewhere: nothing starts under his hands, and one half done stays his. half: from the page of the sessions, which is drawn again whenever they change, so the button is another one
    const p = this.athlete(out.ticket); if (!(await this.body(p.id))) return this.give(out.ticket); // one half done, by somebody else
    if (!(await this.app.settle()) || !(await this.app.outside(kind))) return; this.stop(); this.sent = null; this.app.swap(p); this.app.startDrill(`${kind}:${level}`, out.ticket); // it puts the ticket in `playing`
  }
  /** The mate of a round of sparring has not come: nothing has been played, and nothing has to be paid for it if the server hears it at once. */
  give(ticket) { this.playing = null; this.ask('drop', { ticket: ticket.id }); }
  /** Out of it before the end. */
  async leave() {
    const { app } = this, t = this.playing; this.playing = null; app.paused = false; app.sound.unlock(); app.endDrill(); this.wait(T.online.connecting); const out = await this.ask('drop', { ticket: t.id }); if (this.waiting) this.show(out.kept ? T.online.kept : T.online.lost);
  }
  /** The bell at the end: what is on the screen is only what the phone has counted. */
  over(D) {
    const { app } = this, t = this.playing; this.playing = null; this.sent = { ticket: t.id, tape: pack(D.tape), seen: { points: D.y.points, stars: D.y.stars } };
    app.endDrill(); if (t.kind !== 'spar') app.sound.play('bell', { v: 0.6, room: 0.3 }); app.sound.target = 0.35; app.gym.view('hub', { cut: true }); this.send();
  }
  /** What the session has paid, above that line: the Coins of the work, and the goals of the day and of the week that it has reached. */
  won(r, line) {
    for (const [x, source] of [[r, 'train'], ...(r.goals || []).map((g) => [g, 'goal'])]) for (const k of ['coins', 'gems']) if (x[k] > 0) metrics.log('earn_virtual_currency', { virtual_currency_name: k, value: x[k], source });
    const W = T.online.wallet, list = [...(r.coins ? [`<span>+${coins(r.coins)}</span>`] : []), ...(r.goals || []).map((g) => `<span class="alt">${icon('check')}${W.goals[g.id]?.[0] || W.goal} <b>${purses(g, '+')}</b></span>`)]; if (!list.length) return;
    let box = this.app.ui.root.querySelector('.sum .gain'); if (!box) { box = document.createElement('div'); box.className = 'gain'; line.before(box); } box.insertAdjacentHTML('beforeend', list.join('')); this.app.sound.play('coins', { at: 0.75, v: 0.6 });
  }
  async send() {
    this.wait(T.online.counting); const out = await this.ask('finish', this.sent), here = this.waiting; if (!out.error) this.sent = null; if (!here) return; if (out.error) return this.trouble(out.error); const { app } = this, S = app.sound, r = out.result, g = r.gain;
    this.pages.drillEnd(r.kind, r.level, { points: r.points, score: r.score, stars: r.stars, value: (w) => r.values[w] }, g, r.why);
    const n = this.state.sessions, p = document.createElement('p'); p.className = 'small'; p.textContent = `${r.same ? '' : `${T.online.other} `}${n.left ? T.online.left(n.left, n.size) : T.online.noneLeft(time(n.next))}`; (app.ui.root.querySelector('.sum .out') || app.ui.root.querySelector('.sum .row'))?.before(p); this.won(r, p); metrics.log('training_end', { drill: r.kind, stars: lit(r.stars) });
    const page = app.ui.root.firstElementChild, spot = () => { if (!p.isConnected || page.querySelector('.clip7')) return; const h = this.clips.button('train', 'acc', spot); if (h) p.insertAdjacentHTML('afterend', h); }; spot();
    if (g.opened) S.play('stamp', { at: 0.5 }); if (r.stars) { S.play('win', { at: 0.35, v: 0.5 }); app.buzz('success'); }
  }
}
