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
import { find } from './challenge.js';
import { T } from './text.js';
import { beat, own } from './world.js';

const NAME = 'oath-name'; // what he calls himself against friends: it stays on the device
const CORNER = 15, LATE = 1.5; // seconds that the server waits in the corner, and the ones that pass before the page is there
const AT_ONCE = 10000, IN_ALL = 20000; // ms that a phone may be missing in a fight, at a time and in the whole of it: server/room.js decides, here they are only told
// The place that he has in a challenge: { code, token, create, on, shut, at }. It is for a page loaded again, an app closed and opened, or put away by the phone while he was sending the invitation from another one. Only this phone has it, it is never
// shown nor sent to anybody but the server, and it goes when the challenge is over. on: a fight is going on; shut: that page has been left; at: the last time that it was in use. KEPT: as long as the server keeps it, in a fight and outside.
const SEAT = 'oath-seat', KEPT = { on: 90000, off: 600000 }, NOTED = 2000, TICK = 250, BUSY = 5000, WARM = 25000, DRAWERS = ['sessionStorage', 'localStorage'];
const drawer = (k) => { try { return globalThis[k] || null; } catch { return null; } };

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
    this.seat = this.kept(); if (this.seat && this.invite && this.seat.code !== this.invite) this.seat = null; if (this.seat) this.invite = this.seat.code; // he was in one a moment ago: back to that
    let name = null; try { name = localStorage.getItem(NAME); } catch { /* private mode */ }
    this.token = ''; this.first = null; this.sel = { boxer: '', name, code: this.invite }; this.tried = ''; // name: null until he writes one, and then what he has written, also nothing at all. tried: the code that he has already gone in with
    if (this.due) { const { code, token, create } = this.seat; this.first = []; this.line = new Line({ url: serverUrl(), code, token, load: true, hello: { create }, on: (m) => this.first.push(m), end: (why) => this.first.push({ t: 'lost', why }) }); } // the seconds are few: the line first, and what is said on it is heard by start() when the rest of the game is there
  }
  /** The place he had, if it may still be his: this window's, or that of a page of this phone which is not using it any more. */
  kept() {
    for (const k of DRAWERS) try {
      const s = JSON.parse(drawer(k).getItem(SEAT)), old = Date.now() - s.at; if (!CODE.test(s.code) || typeof s.token !== 'string' || !s.token || !(old >= 0 && old < KEPT[s.on === true ? 'on' : 'off'])) continue;
      if (k === 'localStorage' && !s.shut && old < BUSY) continue; return { code: s.code, token: s.token, create: s.create === true, on: s.on === true, at: s.at };
    } catch { /* nothing there */ } return null;
  }
  keep(shut = false) { const S = this.s, token = this.line?.token; if (!S || !token || S.left) return; S.noted = Date.now(); this.token = token; for (const k of DRAWERS) try { drawer(k).setItem(SEAT, JSON.stringify({ code: S.code, token, create: S.create, on: S.on, shut, at: S.noted })); } catch { /* it lasts as long as the page */ } }
  /** drawers: one that another page of this phone has taken over is left to it. */
  unkeep(drawers = DRAWERS) { const mine = this.seat?.token || this.token; this.seat = null; for (const k of drawers) try { let s = null; try { s = JSON.parse(drawer(k).getItem(SEAT)); } catch { /* not one of ours */ } if (!s || !mine || s.token === mine || k === 'sessionStorage') drawer(k).removeItem(SEAT); } catch { /* it was not there */ } }
  /** The page is being left, for good or to be loaded again. */
  shut() { this.keep(true); }
  /** A fight that he was in may still be going on: straight back to it, without asking. */
  get due() { return !!this.first || (!!this.seat?.on && this.offered && Date.now() - this.seat.at < WARM); }
  get offered() { return !!serverUrl() && !this.app.host?.shut; }
  /** Why there is no live fight for now where there would be one: the owner has stopped them, or this version is too old. '' when they are open, and where there is no server at all. */
  get closed() { return serverUrl() && this.app.host?.shut ? this.app.host.why : ''; }
  /** A friendly match is under way, from the moment the line is opened until it is left. */
  get active() { return !!this.s; }
  get theirName() { const t = this.s?.them; return t ? t.name || nickOf(t.boxer) : ''; }

  // ---- the page where one is chosen and the code is given or typed ----------------------------
  /** code: the one that has been pasted, taken like an invitation. */
  open(code = '') { if (code) { this.invite = this.sel.code = code; if (this.seat?.code !== code) this.seat = null; } this.app.mode = 'menu'; this.app.veil(false); this.app.hall('multi'); this.draw(); }
  draw() {
    const c = this.app.career.s, beaten = c.id ? ALL.filter((f) => beat(c, f.id)).sort((a, b) => own(a) - own(b)) : [];
    const mine = c.id ? [{ id: '', img: c.id, name: c.name.split(' ')[0] }] : OWN.map((id) => ({ id, img: id, name: T.names[id].split(' ')[0] }));
    const choices = [...mine, ...beaten.map((f) => ({ id: f.id, img: f.id, name: f.nick }))];
    this.app.ui.friend({ choices, sel: this.sel.boxer || choices[0].id, name: this.sel.name ?? c.name ?? '', code: this.sel.code, invite: this.invite, still: !!this.seat });
  }
  select(id) { this.sel.boxer = id; this.draw(); }
  /** What has been typed: the name as it is, the code in the letters that a code has. More than a code may have been pasted: the whole invitation, or another code after one that is already there. */
  typed(k, v) {
    if (k === 'name') { this.sel.name = v; return v; }
    const only = (t) => t.toUpperCase().replace(/[^A-HJ-NP-Z]/g, ''), was = this.sel.code, more = v.toUpperCase().startsWith(was) ? v.slice(was.length) : ''; let l = only(v);
    if (l.length > 6) { const f = [more, v].map(find).find((x) => x.k === 'live'); if (f) l = f.code; else if (was.length === 6 && was === this.tried && more) l = only(more); } // letters after a code that has been used already begin a new one
    return (this.sel.code = l.slice(0, 6));
  }
  /** Who goes up from this phone. */
  me() {
    const c = this.app.career.s, face = c.id || 'p_nino', boxer = this.sel.boxer || face, name = (this.sel.name ?? c.name ?? '').trim(); // whoever empties the field does not want to say it: his boxer has a name too
    try { if (this.sel.name !== null) localStorage.setItem(NAME, name); } catch { /* private mode */ }
    return { boxer, name: (name || nickOf(boxer)).slice(0, 16), gear: c.id && boxer === face ? Object.values(c.gear) : [] };
  }

  // ---- the line -------------------------------------------------------------------------------
  create() { this.start(newCode(), true); }
  join() { const code = this.invite || this.sel.code, own = this.seat; if (CODE.test(code)) this.start(code, !!own?.create, own?.token); }
  /** token: of the place he already has there. late: he had one, and it is no longer his. */
  start(code, create, token = '', late = false) {
    if (this.s) return;
    const me = this.me(); this.tried = code;
    this.app.sound.unlock();
    this.s = { code, create, me, them: null, phase: 'joining', match: null, net: null, r: null, end: null, n: 0, on: !!this.seat?.on && !!token, again: false, theirs: false, choice: '', chose: false, left: false, away: 0, why: '', all: null, cut: false, rest: IN_ALL, ends: 0, back: !!token, late, noted: 0 };
    this.app.mode = 'menu'; this.app.veil(true); this.show();
    const hear = { on: (m) => this.heard(m), end: (why) => this.ended(why), cut: (on) => this.cut(on) }, first = this.first; this.first = null;
    if (first) Object.assign(this.line, hear); else this.line = new Line({ url: serverUrl(), code, token, load: !!token, hello: { create, boxer: me.boxer, name: me.name, gear: me.gear }, ...hear });
    clearInterval(this.ticker); this.ticker = setInterval(() => this.tick(), TICK); for (const m of first || []) if (m.t === 'lost') this.ended(m.why); else this.heard(m);
  }
  /** The page that waits for the other one. */
  show() { const S = this.s; if (S && (S.phase === 'joining' || S.phase === 'lobby')) this.app.ui.lobby({ code: S.code, connecting: S.phase === 'joining', create: S.create }); }
  heard(m) {
    const S = this.s; if (!S) return;
    switch (m.t) {
      case 'hi': this.keep(); if (S.phase === 'joining') { S.phase = 'lobby'; this.line.pace(false); this.show(); } else this.repeat(); break;
      case 'go': if (!(m.resume && S.match && S.n === m.n)) { if (m.over) this.missed(m); else this.go(m); } break;
      case 's': if (S.match) { S.match.receive(m); if (m.full && S.on) { this.sits(m.left); this.level(); } if (m.ev?.some((e) => e.ev === 'over' && e.how === 'ABBANDONO')) this.over(); } break;
      case 'pong': if (S.match && this.line.rtt !== null) S.match.rtt = this.line.rtt; break;
      case 'wait': Object.assign(S, { away: m.on ? performance.now() + (m.ms || 0) : 0, why: m.why || '', all: m.all ?? null }); this.sits(m.left); this.freeze(); break;
      case 'back': S.rest = m.all; if (S.phase === 'fight') this.app.hud.hint(T.net.backIn(Math.round(m.all / 1000)), 4500); break;
      case 'end': this.told(m); break;
      case 'gone': if (S.them || !m.wait) this.gone(m.wait); break;
      case 'chose': S.chose = true; if (S.phase === 'corner') this.corner(true); break;
      case 'again': S.theirs = true; if (S.phase === 'result') this.result(); break;
    }
  }
  /** Somebody has walked out, or has been away too long: the room is closed, and the line with it. */
  over() { const S = this.s; S.left = true; S.cut = false; S.away = 0; this.unkeep(); this.hangUp(); this.freeze(); }
  /** How it has ended. late: it was over before he came back, and his ring does not know it: it ends there too, or, if he has none, on the page. */
  told(m) {
    const S = this.s, M = S.match; S.end = m; S.on = S.back = false; S.away = 0; if (this.line) { this.line.load = false; this.line.pace(false); } this.keep(); this.freeze(); if (!m.late || !M || S.r || M.phase === 'over') return;
    M.phase = 'over'; M.result = { ...m.r }; for (const [b, x] of [[M.p, m.me], [M.f, m.foe]]) if (x) { const { downs, ...stat } = x; b.downs = downs; Object.assign(b.stat, stat); }
    if (S.net) { M.heard.push({ ev: 'over', ...m.r }); return; } this.app.mode = 'result'; this.result(M.result);
  }
  /** Back in a room where the fight is over: nothing to put together, only the page that says how it went, and the rematch. */
  missed(m) { const S = this.s; if (S.net) S.net.dead = true; Object.assign(S, { them: m.foe, me: { ...S.me, ...m.me }, n: m.n, net: null, r: null, again: false, theirs: false, left: false, match: this.ring(m) }); }
  ring(m) { return new NetMatch({ me: fighter(m.me.boxer), them: fighter(m.foe.boxer), seat: m.seat, rounds: m.rounds, roundTime: m.roundTime, send: (x) => this.line?.send(x) }); }
  /** The other one is here (or wants a rematch): the fight is put together. */
  async go(m) {
    const S = this.s, app = this.app;
    if (S.net) S.net.dead = true;
    Object.assign(S, { them: m.foe, me: { ...S.me, ...m.me }, phase: 'loading', n: m.n, on: true, end: null, rest: IN_ALL, again: false, theirs: false, chose: false, choice: '', left: false, r: null, away: 0 }); this.keep(); this.line.pace(true);
    const match = (S.match = this.ring(m)); if (this.line.rtt !== null) match.rtt = this.line.rtt;
    const myLook = lookOf(m.me.boxer, m.me.gear), look = apart(lookOf(m.foe.boxer, m.foe.gear), myLook), C = CIRCUITS[m.arena % CIRCUITS.length];
    // Two who go by the same name: mine is "you", in the fight and on the result.
    const same = (m.me.name || nickOf(m.me.boxer)).toLowerCase() === (m.foe.name || nickOf(m.foe.boxer)).toLowerCase();
    const net = (S.net = { match, look, dead: false, late: !!m.resume, tag: same ? T.net.you : '' }); // late: the fight is going on already
    S.back &&= !!m.resume; // the ring stands still until he has it on his screen again: the server knows it from his first word, see ready()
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
    S.phase = 'fight'; this.line?.measure(); if (this.line) this.line.load = false; if (S.back) { S.back = false; this.line?.send({ t: 'away', on: false }); } this.line?.send({ t: 'ready' });
    if (S.match.phase === 'break') return this.app.corner(); // he has come back between two rounds
    if (S.match.phase === 'count') return this.level(); // or while somebody is on the canvas
    this.waits();
  }
  /** Before the bell: who it is that is waited for, and the way out. Until it rings, because a slow phone can take longer than anybody thinks. */
  waits() { const S = this.s; if (S?.phase !== 'fight' || S.match.phase !== 'ready') return; S.quiet = true; this.app.hud.hint(`${T.net.ready(this.theirName)} ${T.net.way}`, 900000); }
  /** What he said while the line was down has reached nobody: it is said again. */
  repeat() { const S = this.s; if (S.phase === 'result') { if (S.again) this.line?.send({ t: 'again' }); } else if (S.phase === 'corner') { if (S.choice) S.match.corner(S.choice); } else if (S.phase === 'fight' && S.match.phase === 'ready') this.line?.send({ t: 'ready' }); }
  /** Back on the line: what happened meanwhile was told to nobody. The ring on this glass, its sounds and its words are put as the rules have it: who lies, who stands, whether the bell has rung, and whether there is a corner. */
  level() {
    const S = this.s, a = this.app, B = a.bout, m = S.match, c = m.count; if (!B || (S.phase !== 'fight' && S.phase !== 'corner')) return;
    if (m.phase !== 'break' && (S.phase === 'corner' || (S.quiet && m.phase !== 'ready'))) this.bell();
    const down = (x) => x.fall && !x.fall.up, lies = down(B.a) ? 'p' : down(B.b) ? 'f' : '', count = m.phase === 'count', who = count && !c.up ? c.who : '';
    if ((count || m.phase === 'fight' || m.phase === 'break') && (lies !== who || (!count && B.cine?.k === 'down'))) { // the last: he has got up on this glass too, and the picture is still that of the count
      B.again(); a.hud.number(0); a.hud.rise(who === 'p' && !c.tko); a.sound.muffle(!!who, who === 'f'); if (who) { a.sound.target = 0.25; a.input.release(); if (who === 'p' && a.sheet) a.resume(); }
    }
    if (m.phase === 'break' && S.phase === 'fight') a.corner();
  }
  /** What is left of the corner, in ms, as the server says: also before its page is there. */
  sits(ms) { const S = this.s; if (ms === undefined) return; S.till = performance.now() + ms; if (S.phase === 'corner') S.ends = S.till; }
  bell() {
    const S = this.s; if (!S) return;
    S.chose = S.quiet = false; S.till = undefined; this.app.hud.hush();
    if (S.phase === 'corner') { S.phase = 'fight'; this.app.leaveCorner(S.choice || 'water'); }
  }
  /** Between rounds. redraw: the same corner, with something new to say. */
  corner(redraw = false) {
    const S = this.s; if (!S) return;
    if (!redraw) { S.phase = 'corner'; S.choice = ''; S.ends = S.till ?? performance.now() + (CORNER - LATE) * 1000; }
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
    this.app.ui.netResult(S.r, S.match, { them: this.theirName, again: S.again, theirs: S.theirs, left: S.left, shut: S.shut, why: S.end?.why });
    this.note();
  }
  again() { const S = this.s; if (!S || S.again || S.left) return; S.again = true; this.line?.send({ t: 'again' }); this.result(); }

  // ---- trouble --------------------------------------------------------------------------------
  /** The app has gone behind another one, or has come back. */
  away(on) { const S = this.s; if (!S) return; if (on || !S.back) this.line?.send({ t: 'away', on }); else this.line?.send({ t: 'away', on: true, why: 'load' }); this.keep(on); }
  cut(on) { const S = this.s; if (!S) return; S.cut = on ? performance.now() + Math.min(AT_ONCE, S.rest) : false; this.freeze(); }
  /** While either phone is away the picture stands still, and says why. */
  freeze() { const S = this.s; if (S?.match) S.match.paused = !!S.cut || !!S.away; this.note(); }
  seconds(until) { return Math.max(0, Math.ceil((until - performance.now()) / 1000)); }
  note() {
    const S = this.s, N = T.net, on = S?.phase === 'loading' || S?.phase === 'fight' || S?.phase === 'corner', name = this.theirName, left = S && this.seconds(S.cut || S.away);
    const bell = S?.phase === 'fight' && S.match.phase === 'ready' ? ` ${N.way}` : ''; // before the bell the wait can be long, and the way out is not in sight
    const text = !S ? '' : S.cut ? (on && S.match.phase !== 'ready' && left ? N.cutIn(left) : N.cut) : S.away && on ? (S.why === 'load' ? N.waitLoad(name, left) : N.waitFor(name, left)) + (S.all !== null ? ` ${N.thenWon}` : bell) : '';
    if (!text) { if (this.el) this.el.hidden = true; return; }
    if (!this.el) { this.el = document.createElement('div'); this.el.className = 'netnote'; this.el.setAttribute('role', 'status'); document.body.append(this.el); }
    this.el.hidden = false; this.el.className = this.app.ui.root.querySelector('.modal') ? 'netnote low' : 'netnote'; if (this.el.textContent !== text) this.el.textContent = text;
  }
  /** Four times a second: the seconds that run, and whether an order takes long to come back: then it is said, in words, and otherwise nothing is. */
  tick() {
    const S = this.s; if (!S) return;
    if (S.away || S.cut) this.note(); if (this.line && Date.now() - S.noted > NOTED) this.keep();
    if (S.phase === 'corner') { if (S.away || S.cut) S.ends += TICK; /* they stand still too */ const e = this.app.ui.root.querySelector('.netleft'); if (e) e.textContent = this.seconds(S.ends); }
    const hud = this.app.hud.root;
    if (!this.line || this.line.rtt === null || !hud.querySelector('.bars')) return;
    if (!this.pingEl || this.pingEl.parentNode !== hud) { this.pingEl = document.createElement('div'); this.pingEl.className = 'ping'; hud.append(this.pingEl); }
    const ms = this.line.rtt * 1000, q = ms < 90 ? 'good' : ms < 180 ? 'fair' : 'poor'; this.pingEl.textContent = T.net.slow[q]; this.pingEl.hidden = !T.net.slow[q]; this.pingEl.dataset.q = q;
  }
  /** The other one has left. wait: the room is still open, for another one. */
  gone(wait) {
    const S = this.s; if (!S) return;
    const name = this.theirName; S.away = 0; this.freeze(); if (!wait) this.unkeep();
    if (S.match && S.match.phase === 'over') { S.left = true; if (!wait) this.hangUp(); if (S.phase === 'result') this.result(); return; }
    if (wait) {
      if (S.net) S.net.dead = true; Object.assign(S, { net: null, match: null, them: null, phase: 'lobby', on: false }); this.keep(); this.line?.pace(false);
      this.app.netDrop(); this.show(); this.app.toast(T.net.left(name)); return;
    }
    this.fail(T.net.left(name));
  }
  ended(why) {
    const S = this.s; if (!S) return;
    this.line = null; if (why === 'moved') this.unkeep(['sessionStorage']); else if (why !== 'unreachable') this.unkeep(); // that place may still be his: the server has not said anything, or another page of this phone has it
    if (S.back && S.phase === 'joining' && why === 'lost' && !S.create) { this.s = null; return this.start(S.code, false, '', true); } // the place is no longer his: in by the door, if there is still somebody
    if (why === 'taken' && S.create) { this.s = null; return this.create(); } // the code was somebody else's: another one
    if (S.match && S.match.phase === 'over') { S.left = true; S.shut = why === 'late' || why === 'spent' ? why : ''; if (S.phase === 'result') this.result(); return; }
    if (why === 'none') this.drop(); // an invitation that leads nowhere is not offered again
    this.fail(T.net.errors[why === 'none' && S.late ? 'lost' : why] || T.net.errors.bad);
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
    this.line?.close(); this.line = null; this.forget(); this.unkeep(); this.drop(); this.sel.code = ''; // a code is good for one challenge
    this.app.netHome();
  }
  /** The invitation has been used: it is not to be offered again, nor taken again by reloading the page. */
  drop() {
    if (this.seat) this.unkeep(); if (!this.invite) return;
    this.invite = ''; this.sel.code = '';
    try { const u = new URL(location.href); u.searchParams.delete('sfida'); history.replaceState(null, '', u); } catch { /* left as it is */ }
  }
  async share() {
    const S = this.s; if (!S) return;
    const text = T.net.invite(S.code); let url = ''; try { const u = new URL(pageUrl()); u.hash = ''; u.search = ''; u.searchParams.set('sfida', S.code); url = u.href; } catch { /* an app, and no public address: the six letters are enough */ }
    if ((await shell.share({ title: 'Oath of the Ring', text, ...(url && { url }) })) !== 'no') return;
    this.app.toast((await shell.copy(`${text} ${url}`.trim())) ? T.net.copied : url || S.code);
  }
}
