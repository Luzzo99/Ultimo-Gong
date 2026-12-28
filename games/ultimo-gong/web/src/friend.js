// A friendly match with somebody else's phone: the pages to find each other, the line to the room, and what the app does
// differently while the fight is between two people. Nothing of it reaches the career: no purse, no record, no experience.
import { Line } from './online.js';
import { NetMatch } from './netmatch.js';
import { CODE, fighter, newCode, OWN } from './net.js';
import { shell } from './bridge.js';
import { pageUrl, serverUrl } from './netcfg.js';
import { ALL, CIRCUITS, foe as foeById } from './roster.js';
import { GEAR } from './career.js';
import { LOOKS } from './looks.js';
import { T } from './text.js';
import { beat, own } from './world.js';

const NAME = 'oath-name'; // what he calls himself against friends: it stays on the device
const CORNER = 15, LATE = 1.5; // seconds that the server waits in the corner, and the ones that pass before the page is there

const nickOf = (id) => (OWN.includes(id) ? T.names[id] : foeById(id).nick);
/** What a boxer wears: the player's own four faces carry the gear he has put on, the boxers of the roster their own. */
export function lookOf(id, gear = []) {
  if (!OWN.includes(id)) return LOOKS[id] || foeById(id).look;
  const worn = (slot) => (GEAR.find((g) => g.slot === slot && gear.includes(g.id)) || GEAR.find((g) => g.slot === slot)).look; // by name: the first of a slot is the plain one
  const out = { ...LOOKS[id], gloves: worn('gloves'), shorts: { ...worn('shorts') }, boots: worn('boots') };
  for (const k of ['socks', 'wraps', 'guard', 'band']) { const l = worn(k); if (!l.none) out[k] = l; }
  return out;
}
/** If the two would wear the same gloves or trunks, the other one gets another pair: who is who must be seen at once. */
export function apart(theirs, mine) {
  const out = { ...theirs }, other = (slot, main) => GEAR.find((g) => g.slot === slot && g.look.main !== main).look;
  if (theirs.gloves.main === mine.gloves.main) out.gloves = other('gloves', mine.gloves.main);
  if (theirs.shorts.main === mine.shorts.main) out.shorts = { ...other('shorts', mine.shorts.main) };
  return out;
}

export class Friend {
  constructor(app) {
    this.app = app; this.line = null; this.s = null; this.el = this.pingEl = null; this.ticker = 0;
    const q = (new URLSearchParams(location.search).get('sfida') || '').toUpperCase();
    this.invite = CODE.test(q) ? q : ''; // the page was opened from somebody's invitation
    let name = ''; try { name = localStorage.getItem(NAME) || ''; } catch { /* private mode */ }
    this.sel = { boxer: '', name, code: this.invite };
  }
  get offered() { return !!serverUrl() && !this.app.host?.shut; }
  /** Why there is no live fight for now where there would be one: the owner has stopped them, or this version is too old. '' when they are open, and where there is no server at all. */
  get closed() { return serverUrl() && this.app.host?.shut ? this.app.host.why : ''; }
  /** A friendly match is under way, from the moment the line is opened until it is left. */
  get active() { return !!this.s; }
  get theirName() { const t = this.s?.them; return t ? t.name || nickOf(t.boxer) : ''; }

  // ---- the page where one is chosen and the code is given or typed ----------------------------
  /** code: the one that has been pasted, taken like an invitation. */
  open(code = '') { if (code) this.invite = this.sel.code = code; this.app.mode = 'menu'; this.app.veil(false); this.app.hall('multi'); this.draw(); }
  draw() {
    const c = this.app.career.s, beaten = c.id ? ALL.filter((f) => beat(c, f.id)).sort((a, b) => own(a) - own(b)) : [];
    const mine = c.id ? [{ id: '', img: c.id, name: c.name.split(' ')[0] }] : OWN.map((id) => ({ id, img: id, name: T.names[id].split(' ')[0] }));
    const choices = [...mine, ...beaten.map((f) => ({ id: f.id, img: f.id, name: f.nick }))];
    this.app.ui.friend({ choices, sel: this.sel.boxer || choices[0].id, name: this.sel.name || c.name || '', code: this.sel.code, invite: this.invite });
  }
  select(id) { this.sel.boxer = id; this.draw(); }
  /** What has been typed: the name as it is, the code in the letters that a code has. */
  typed(k, v) {
    if (k === 'name') { this.sel.name = v; return v; }
    return (this.sel.code = v.toUpperCase().replace(/[^A-HJ-NP-Z]/g, '').slice(0, 6));
  }
  /** Who goes up from this phone. */
  me() {
    const c = this.app.career.s, face = c.id || 'p_nino', boxer = this.sel.boxer || face, typed = this.sel.name.trim();
    try { if (typed) localStorage.setItem(NAME, typed); } catch { /* private mode */ }
    return { boxer, name: (typed || c.name || nickOf(boxer)).slice(0, 16), gear: c.id && boxer === face ? Object.values(c.gear) : [] };
  }

  // ---- the line -------------------------------------------------------------------------------
  create() { this.start(newCode(), true); }
  join() { const code = this.invite || this.sel.code; if (CODE.test(code)) this.start(code, false); }
  start(code, create) {
    if (this.s) return;
    const me = this.me();
    this.app.sound.unlock();
    this.s = { code, create, me, them: null, phase: 'joining', match: null, net: null, r: null, again: false, theirs: false, choice: '', chose: false, left: false, away: 0, cut: false, ends: 0 };
    this.app.mode = 'menu'; this.app.veil(true); this.show();
    this.line = new Line({ url: serverUrl(), code, hello: { create, boxer: me.boxer, name: me.name, gear: me.gear }, on: (m) => this.heard(m), end: (why) => this.ended(why), cut: (on) => this.cut(on) });
    clearInterval(this.ticker); this.ticker = setInterval(() => this.tick(), 250);
  }
  /** The page that waits for the other one. */
  show() { const S = this.s; if (S && (S.phase === 'joining' || S.phase === 'lobby')) this.app.ui.lobby({ code: S.code, connecting: S.phase === 'joining', create: S.create }); }
  heard(m) {
    const S = this.s; if (!S) return;
    switch (m.t) {
      case 'hi': if (S.phase === 'joining') { S.phase = 'lobby'; this.show(); } break;
      case 'go': if (!(m.resume && S.match)) this.go(m); break;
      case 's': if (S.match) { S.match.receive(m); if (m.ev?.some((e) => e.ev === 'over' && e.how === 'ABBANDONO')) this.over(); } break;
      case 'pong': if (S.match && this.line.rtt !== null) S.match.rtt = this.line.rtt; break;
      case 'wait': S.away = m.on ? performance.now() + (m.ms || 10000) : 0; this.freeze(); break;
      case 'gone': this.gone(m.wait); break;
      case 'chose': S.chose = true; if (S.phase === 'corner') this.corner(true); break;
      case 'again': S.theirs = true; if (S.phase === 'result') this.result(); break;
    }
  }
  /** Somebody has walked out, or has been away too long: the room is closed, and the line with it. */
  over() { const S = this.s; S.left = true; S.cut = false; S.away = 0; this.hangUp(); this.freeze(); }
  /** The other one is here (or wants a rematch): the fight is put together. */
  async go(m) {
    const S = this.s, app = this.app;
    if (S.net) S.net.dead = true;
    Object.assign(S, { them: m.foe, me: { ...S.me, ...m.me }, phase: 'loading', again: false, theirs: false, chose: false, choice: '', left: false, r: null });
    const match = (S.match = new NetMatch({ me: fighter(m.me.boxer), them: fighter(m.foe.boxer), seat: m.seat, seed: m.seed, rounds: m.rounds, roundTime: m.roundTime, send: (x) => this.line?.send(x) }));
    if (this.line.rtt !== null) match.rtt = this.line.rtt;
    const myLook = lookOf(m.me.boxer, m.me.gear), look = apart(lookOf(m.foe.boxer, m.foe.gear), myLook), C = CIRCUITS[m.seed % CIRCUITS.length];
    // Two who go by the same name: mine is "you", in the fight and on the result.
    const same = (m.me.name || nickOf(m.me.boxer)).toLowerCase() === (m.foe.name || nickOf(m.foe.boxer)).toLowerCase();
    const net = (S.net = { match, look, dead: false, tag: same ? T.net.you : '' });
    const card = { free: true, net, me: this.player(m.me, myLook), foe: this.rival(m.foe, look), stop: null, step: 0, of: 1, rule: null, rounds: m.rounds, time: m.roundTime, arena: C.arena, song: C.id, heal: 0 };
    while (app.loading) await new Promise((r) => setTimeout(r, 100)); // a fight that is no longer wanted is still being put away
    if (S.net !== net || net.dead) return;
    app.sheet = false; app.fight('', card);
  }
  player(m, look) {
    const f = fighter(m.boxer);
    return { id: m.boxer, key: 'net', name: (m.name || nickOf(m.boxer)).replace(/ /g, '\u00a0'), look, stats: {}, perks: {}, spec: f.spec, south: f.south, style: OWN.includes(m.boxer) ? undefined : m.boxer };
  }
  rival(m, look) {
    const f = fighter(m.boxer), r = OWN.includes(m.boxer) ? null : foeById(m.boxer), name = m.name || nickOf(m.boxer);
    return { id: m.boxer, nick: name, first: name, last: '', sub: r ? r.nick : '', south: f.south, zone: r ? r.zone : 'italia', circuit: r?.circuit, look };
  }

  // ---- the fight ------------------------------------------------------------------------------
  /** The poster and the walk to the ring are over on this phone: the bell waits for both. */
  ready() {
    const S = this.s; if (!S) return;
    S.phase = 'fight'; this.line?.measure(); this.line?.send({ t: 'ready' });
    if (S.match.phase !== 'fight') this.app.hud.hint(T.net.ready(this.theirName), 20000);
  }
  bell() {
    const S = this.s; if (!S) return;
    S.chose = false; this.app.hud.hush();
    if (S.phase === 'corner') { S.phase = 'fight'; this.app.leaveCorner(S.choice || 'water'); }
  }
  /** Between rounds. redraw: the same corner, with something new to say. */
  corner(redraw = false) {
    const S = this.s; if (!S) return;
    if (!redraw) { S.phase = 'corner'; S.choice = ''; S.ends = performance.now() + (CORNER - LATE) * 1000; }
    this.app.ui.netCorner(S.match, { name: this.theirName, choice: S.choice, chose: S.chose, left: this.seconds(S.ends) });
  }
  choose(v) {
    const S = this.s; if (!S || S.phase !== 'corner' || S.choice) return;
    S.choice = v; S.match.corner(v); this.app.sound.play('tick', { v: 0.6 }); this.corner(true);
  }
  /** r: the end of the fight, the first time; left out, the same page drawn again. */
  result(r) {
    const S = this.s; if (!S) return;
    if (r) { S.phase = 'result'; S.r = r; }
    if (!S.r) return;
    this.app.ui.netResult(S.r, S.match, { them: this.theirName, again: S.again, theirs: S.theirs, left: S.left, shut: S.shut });
    this.note();
  }
  again() { const S = this.s; if (!S || S.again || S.left) return; S.again = true; this.line?.send({ t: 'again' }); this.result(); }

  // ---- trouble --------------------------------------------------------------------------------
  /** The app has gone behind another one, or has come back. */
  away(on) { if (this.s) this.line?.send({ t: 'away', on }); }
  cut(on) { const S = this.s; if (!S) return; S.cut = on; this.freeze(); }
  /** While either phone is away the picture stands still, and says why. */
  freeze() { const S = this.s; if (S?.match) S.match.paused = S.cut || !!S.away; this.note(); }
  seconds(until) { return Math.max(0, Math.ceil((until - performance.now()) / 1000)); }
  note() {
    const S = this.s;
    const text = !S ? '' : S.cut ? T.net.cut : S.away && (S.phase === 'loading' || S.phase === 'fight' || S.phase === 'corner') ? T.net.waitFor(this.theirName, this.seconds(S.away)) : '';
    if (!text) { if (this.el) this.el.hidden = true; return; }
    if (!this.el) { this.el = document.createElement('div'); this.el.className = 'netnote'; this.el.setAttribute('role', 'status'); document.body.append(this.el); }
    this.el.hidden = false; if (this.el.textContent !== text) this.el.textContent = text;
  }
  /** Four times a second: the seconds that run, and how long an order takes to come back. */
  tick() {
    const S = this.s; if (!S) return;
    if (S.away || S.cut) this.note();
    if (S.phase === 'corner') { const e = this.app.ui.root.querySelector('.netleft'); if (e) e.textContent = this.seconds(S.ends); }
    const hud = this.app.hud.root;
    if (!this.line || this.line.rtt === null || !hud.querySelector('.bars')) return;
    if (!this.pingEl || this.pingEl.parentNode !== hud) { this.pingEl = document.createElement('div'); this.pingEl.className = 'ping'; hud.append(this.pingEl); }
    const ms = Math.round(this.line.rtt * 1000); this.pingEl.textContent = T.net.ping(ms); this.pingEl.dataset.q = ms < 90 ? 'good' : ms < 180 ? 'fair' : 'poor';
  }
  /** The other one has left. wait: the room is still open, for another one. */
  gone(wait) {
    const S = this.s; if (!S) return;
    const name = this.theirName; S.away = 0; this.freeze();
    if (S.match && S.match.phase === 'over') { S.left = true; if (!wait) this.hangUp(); if (S.phase === 'result') this.result(); return; }
    if (wait) {
      if (S.net) S.net.dead = true; Object.assign(S, { net: null, match: null, them: null, phase: 'lobby' });
      this.app.netDrop(); this.show(); this.app.toast(T.net.left(name)); return;
    }
    this.fail(T.net.left(name));
  }
  ended(why) {
    const S = this.s; if (!S) return;
    this.line = null;
    if (why === 'taken' && S.create) { this.s = null; return this.create(); } // the code was somebody else's: another one
    if (S.match && S.match.phase === 'over') { S.left = true; S.shut = why === 'late'; if (S.phase === 'result') this.result(); return; }
    if (why === 'none') this.drop(); // an invitation that leads nowhere is not offered again
    this.fail(T.net.errors[why] || T.net.errors.bad);
  }
  hangUp() { this.line?.stop(); this.line = null; }
  /** It cannot go on: what has happened, and the way out. */
  fail(text) {
    this.hangUp(); this.forget();
    this.app.mode = 'menu'; this.app.veil(true); this.app.ui.netFail(text);
  }
  /** Out of the room, whatever its state. */
  forget() {
    const S = this.s; if (S?.net) S.net.dead = true;
    this.s = null; clearInterval(this.ticker); this.note();
    this.app.netDrop();
  }
  /** He has had enough of this one: the page where he started from. */
  leave() {
    this.line?.close(); this.line = null; this.forget(); this.drop();
    this.app.netHome();
  }
  /** The invitation has been used: it is not to be offered again, nor taken again by reloading the page. */
  drop() {
    if (!this.invite) return;
    this.invite = ''; this.sel.code = '';
    try { const u = new URL(location.href); u.searchParams.delete('sfida'); history.replaceState(null, '', u); } catch { /* left as it is */ }
  }
  async share() {
    const S = this.s; if (!S) return;
    const text = T.net.invite(S.code); let url = ''; try { const u = new URL(pageUrl()); u.hash = ''; u.search = ''; u.searchParams.set('sfida', S.code); url = u.href; } catch { /* an app, and no public address: the four letters are enough */ }
    if ((await shell.share({ title: 'Oath of the Ring', text, ...(url && { url }) })) !== 'no') return;
    this.app.toast((await shell.copy(`${text} ${url}`.trim())) ? T.net.copied : url || S.code);
  }
}
