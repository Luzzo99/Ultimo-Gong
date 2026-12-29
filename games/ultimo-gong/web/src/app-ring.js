// What the game does in a fight of the career beyond the blows: methods of App, joined in main.js. None has the name of a method that is there already (tests/seams.test.mjs).
import { ADREN, handy, RESCUE } from './boosts.js';
import { ECO } from './economy.js';
import { freeze, KEPT, thaw } from './kept.js';
import { HOME, SEASON } from './life.js';
import { CIRCUITS, foe } from './roster.js';
import { divisionOf } from './divisions.js';
import { familyOf } from './signs.js';
import { card, stop } from './world.js';
import { T } from './text.js';

const DEAF = 400, DEAFEST = 2000, TWICE = 350, ARMED = 3000, STAYS = 1500, AWAY = 1500, SEEK = 3000, SELDOM = 30000; // ms: a page that comes under thumbs that were hammering is deaf until they have been still for so long, and this long at most; between the two touches of the mark, at least and at most; how long the mark stays the same;
// how soon he has to be back for the fight to go on by itself; from one question to the network to the next, at first and at most
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** What is drawn over the fight: all of it, or nothing. */
const glass = (A, on) => { A.hud.root.hidden = !on; const top = globalThis.document?.getElementById('top'); if (top) top.hidden = !on; };

/** The sound of a blow that lands: to the head a hook and an uppercut are not a straight, however light they are (how strong it is, says how loud: see thumped). Only a straight has two, the jab and the heavy one. */
export const thump = (e) => (e.special ? 'crush' : e.body ? 'body' : { hook: 'hook', upper: 'upper' }[e.type] || (e.power < 0.36 ? 'jab' : 'heavy'));
/** From which side what a hand does is heard: my left is on the left (-1), that of whoever stands in front of me on the right (1); 0 if it is of both hands. mine: the hand is mine. */
export const sideOf = (e, mine) => (!e.side ? 0 : (e.side === 'L') === mine ? -1 : 1);
/** What is heard of a special move, by its family: its call when it starts, which says what is coming before it comes, and its blow when it lands. [sound, how]. pan, to: from the side of the hand (1) towards the other one (-1); a hook goes round. */
const FAMILY = {
  straight: { call: ['call_straight', { pan: 0.2 }], blow: ['heavy', { v: 0.88, r: 1 }] }, hook: { call: ['call_hook', { pan: 0.8, to: -0.8 }], blow: ['hook', { v: 0.88, r: 0.92 }] },
  upper: { call: ['call_upper', { pan: 0.2 }], blow: ['upper', { v: 0.88, r: 0.88 }] }, body: { call: ['call_body', { pan: 0.2 }], blow: ['body', { v: 1.36, r: 0.8 }] }, blows: { call: ['call_blows', { pan: 0.2 }], blow: ['jab', { v: 0.88, r: 0.95 }] },
};
const heard = (id) => FAMILY[familyOf(id)];
/** The sound of a special move that starts. */
export const moveCall = (id) => heard(id).call;
/** That of one that lands, under the crash that they all have. */
export const moveSound = (id) => heard(id).blow;
const bossOf = (c, f) => (c ? !!c.stop && divisionOf(c.stop.id)?.boss === c.stop.id : divisionOf(f.id)?.boss === f.id);
/** A night that begins with music of its own: belts, defences, legends, the last fight of a cup or of a season, the champion of a division. c: the card, or null at home; f: who is in the other corner. */
export const bigFight = (c, f) => !c?.free && !c?.net && (c?.season ? !!c.last : ['title', 'defence', 'legend'].includes(c?.stop?.kind) || (c?.stop?.kind === 'cup' && c.step === c.of - 1) || bossOf(c, f));
/** Whether he has stood in this ring against this man before, however it ended: then the evening begins like any other. s: his career. Of what is older than his last ten fights it is only known how many
 *  he has lost there: when one of those is missing from the book, it may have been this one. In a season the same man can come back a year later: only the last fight of this one counts. */
export const metBefore = (s, c, f) => {
  const p = c?.stop, at = c?.season ? SEASON : p ? p.id : HOME, there = s.book.ten.filter((x) => x[5] === at), l = there.at(-1); if (c?.season) return !!l && l[0] === f.id && l[1] !== 1;
  return (p ? s.won.includes(p.id) : s.beaten.includes(f.id)) || there.some((x) => x[0] === f.id) || (s.eco.sore[p ? p.id : f.id] || 0) > there.filter((x) => x[1] !== 1).length;
};

export const RingApp = {
  /** Its actions: what a button with data-a does, by name. do() in main.js looks here after its own. v: data-v; el: the button. */
  doRing(v, el) {
    return {
      boost: () => { if (this.mode === 'corner' && this.lift(v)) this.ui.lifted?.(this.bout.match, this.career.boosts(this.kept.stake)); },
      koVideo: () => this.koVideo(), koGems: () => this.koGems(), koEnd: () => this.koEnd(), koLater: () => this.koLater(),
      fightBack: () => { const k = this.career.s.fight; if (k) this.fight(k.kind === 'season' ? '' : k.id, k.kind === 'season' ? this.seasonCard() : null, k); },
      fightDrop: () => { if (!(performance.now() - this.keptT < DEAF)) this.fightDrop(); }, keptStay: () => { if (this.mode !== 'loading') el.closest('.modal').remove(); }, // the question is answered once; and a defeat is not to come from two quick taps on the button that brought it
    };
  },

  // ---- a fight begins ----------------------------------------------------------------------------------------
  /** What a fight is for the career, and so for the rules of the ring: { boosts, rescue }, see Match. What would be written if it were set aside is prepared here. In a fight where there is nothing to win there is neither. back: the one that is taken up. */
  terms(c, f, back) {
    const k = this.career, stake = back ? back.stake : k.stake(c, f), on = stake > 0 && k.stake(c, f) > 0; this.armed = this.aidId = ''; this.armT = 0; this.aidT = -9e9; this.koOn = null; this.ten = 0; this.gone = false;
    this.kept = !on ? null : back ? { ...back, pic: null } : { v: KEPT, kind: c?.season ? 'season' : c?.stop ? 'stop' : 'home', id: c?.season ? String(c.season) : c?.stop ? c.stop.id : f.id, step: c?.step || 0, lv: c?.lv ?? null, stake, spent: { coins: 0, gems: 0 }, pic: null }; if (on) this.price5?.(); // what the gems of the second chance are worth is known before they are wanted
    return { boosts: on && k.boosts(stake).length ? ECO.boosts.most : 0, rescue: on };
  },
  /** The new match becomes the one that was set aside. */
  brought(back) { return thaw(this.bout.match, back.pic); },
  /** Under the poster: the music of the place, low; on a big night the one of the entrance, until the bell is near. grand: the hall goes dark too, and each of them is shown as he comes in; only the first time. */
  opening(c, f, back) { this.big = !back && bigFight(c, f); this.grand = this.big && !metBefore(this.career.s, c, f); this.sound.music(this.big ? 'entrance' : this.songOf(c, f), this.big ? 0.6 : 0.25); },
  songOf: (c, f) => (c ? c.song : CIRCUITS[f.circuit].id),
  /** The bell is near: nobody is announced any more, and the ring has its own music. */
  near() { this.announce(''); if (this.big) this.sound.music(this.songOf(this.card, this.foe), 0.4); },
  /** A special move starts: the call of its family, from the side where the hand is (he stands in front: his left is on the right), in the time that there is before it lands. The same whoever throws it, because it is a warning too, and lower when it is not mine. One that starts
   *  while another of the same boxer is still heard takes its place. A finishing move, which is of both hands, says from the middle, and softly (k), which way it will end: its own sound is not heard before half a second. */
  called(e, k = 1) {
    const S = this.sound, me = e.who === 'p', way = sideOf(e, me), [name, { pan, to = pan }] = moveCall(e.move), was = (this.calls ||= {}); S.drop(was[e.who]); if (me) was.n = e.n;
    was[e.who] = S.play(name, { v: (me ? 0.42 : 0.3) * k, pan: pan * way, to: to * way, room: 0.15, in: e.hit ? e.hit - 0.01 : 0 }); // the step in which it starts is of the punch already
  },
  /** The big sound of a finishing move, or of the signature punch, as it starts. */
  swells(e) { if (e.anew) this.unsaid(e); const big = this.sound.play('power', { v: 0.8, exact: true }); if (e.who === 'p') this.stir = { n: e.n, all: [big] }; },
  /** Live, a special move of mine does not begin after all, or it is another one (unsaid and anew, netmatch.js): its call is let down, and so is what else has been asked for it as it started (stir: the air of the arm and the voice, or the big sound of a finishing one). Its own, and not that of the one that has come after it. */
  unsaid(e) { if (this.calls?.n === e.n) this.sound.drop(this.calls.p); if (this.stir?.n === e.n) { for (const s of this.stir.all) this.sound.drop(s); this.stir = null; } },
  /** A blow that lands, as it is heard: from the side of the hand that has thrown it, with the hall around it. Under a special move there is the crash that they all have. (What has a side is shared between the two ears: 3 dB less than the same number from the middle.) */
  thumped(e) {
    const p = e.power, at = { pan: sideOf(e, e.by === 'p') * 0.12, room: 0.12 + p * 0.2 }; if (!e.move) return this.sound.play(thump(e), { v: Math.min(1.2, 0.55 + p * 0.55), r: 1.08 - p * 0.12, ...at });
    const [name, how] = moveSound(e.move); this.sound.play('crush', { v: 0.88, r: 1.15, ...at }); this.sound.play(name, { ...how, ...at });
  },
  /** Ten seconds to the end of a round: the wood is struck three times, once a round. */
  tenth(m) { if (m.phase !== 'fight' || m.time > 10 || m.roundTime <= 20 || this.ten === m.round) return; this.ten = m.round; for (const at of [0, 0.16, 0.32]) this.sound.play('board', { v: 0.55, r: 0.8, at, room: 0.35 }); },

  // ---- they go up to the ring --------------------------------------------------------------------------------
  /** who: 'p', 'f', or '' when there is no more to say, as when it is over already. The words are these, no voice; never against another phone. */
  announce(who) {
    const c = this.card, f = this.foe, me = this.me, s = this.career.s, R = T.ring; if (c?.net) return; if (!who || this.over) return this.ui.calls('');
    if (who === 'p') return this.ui.calls('a', R.mine, me.name, me.online ? '' : me.key && me.key !== 'me' ? foe(me.key)?.record || '' : s.rec.w ? R.rec(s.rec.w, s.rec.ko) : s.fights ? '' : R.first);
    const d = !c?.free && !c?.season && bossOf(c, f) && divisionOf(c ? c.stop.id : f.id); this.ui.calls('b', R.his, `${f.first} ${f.last}`.trim() || f.nick, d ? T.division.bossFight(T.division.names[d.id][2]) : f.record || '', ...(this.grand && this.input.glass && (this.shows = (this.shows || 0) + 1) < 4 ? [T.skip] : [])); // a great evening lasts longer: the first few say that nobody has to wait
  },

  // ---- a boost ---------------------------------------------------------------------------------------------
  /** From the corner or from the mark: the ring says yes, then it is paid, then both are written in one save. */
  lift(id) {
    const m = this.bout?.match, k = this.kept; if (!m || !k || this.over) return false; this.glance?.(); if (this.gone) return false; const b = this.career.boosts(k.stake).find((x) => x.id === id);
    if (!b || !b.can || !m.boost(id)) return false; this.career.payBoost(id, k.stake); k.spent.coins += b.coins; this.hold(); return true;
  },
  /** The mark at the top: the first touch says what it is and what it costs, the second one takes it. Two quick taps up there change the view, and must not spend anything. */
  aid() {
    const id = this.aidId, t = performance.now(), ago = t - this.armT; if (!id || this.mode !== 'fight' || this.paused || this.sheet) return;
    if (this.armed !== id || ago > ARMED) { this.armed = id; this.armT = t; this.sound.play('tick', { v: 0.4 }); return; } if (ago < TWICE) return; this.armed = ''; this.lift(id);
  },
  /** A finger that went down on the mark and has moved turns the view, as one that goes down anywhere else in the strip of the camera. from: where it went down; end: it has been lifted. */
  gaze(q, from, end = false) { const I = this.input; if (end) return void I.eye.delete(q.pointerId); if (!I.on || !I.roam) return; if (!I.eye.has(q.pointerId)) I.eye.set(q.pointerId, { x: from.x, y: from.y, t: 0, moved: true }); I.look(q); },
  /** Every picture: which boost would help now, if any, and how much is left of the one that lasts. It does not change under the thumb. */
  mark(m) {
    const t = performance.now(), k = this.kept, on = !!k && m.boosts > 0 && m.phase === 'fight' && !this.bout.cine && !this.input.raw, L = on ? this.career.boosts(k.stake) : [], id = on ? handy(m, L.filter((x) => x.can).map((x) => x.id)) : '', held = this.armed && t - this.armT < ARMED && !m.why(this.armed);
    if (id !== this.aidId && !held && (!id || t - this.aidT > STAYS)) { this.aidId = id; this.aidT = t; this.armed = ''; }
    this.hud.aid(on ? this.aidId : '', L.find((x) => x.id === this.aidId)?.coins, !!this.armed && this.armed === this.aidId && t - this.armT < ARMED, on ? m.p.adren / ADREN.t : 0, this.input.strip * innerHeight);
  },

  // ---- he has not beaten the count ---------------------------------------------------------------------------
  /** Once in a fight he may choose; the ring stands still until he has. The page always comes, also with no video and not enough gems: then it says what is missing, and it is he who ends the fight or leaves it as it is. By itself it ends only where standing up is switched off from
   *  outside, and not if he has had the page before him (koOn): from then on a chance goes away only with a tap of his. So he finds it again after a video that was not seen, and when a fight that was closed there is taken up. */
  async lost() {
    const b = this.bout, turn = (this.koTurn = (this.koTurn || 0) + 1), n = this.career.rescue; this.mode = 'ko'; this.koT = this.koAt = Infinity; this.hold(); this.hud.rise(false); this.input.raw = null; this.input.enable(false); this.ui.busy?.(); this.price5?.();
    let film; const asked = (n > 0 ? this.reel().catch(() => null) : Promise.resolve(null)).then((f) => (film = typeof f === 'function' ? f : null)); await wait(900); if (!this.koOpen(turn)) return; // film: undefined while the network has not answered
    if (film === null && this.koOn !== b && !(n > 0)) return this.koDown();
    this.koPage(!!film); if (!film && this.koNet()) this.koSeek(turn, asked);
  },
  /** Whether the page is still the one of that moment. */
  koOpen(turn) { return this.mode === 'ko' && this.koTurn === turn; },
  /** Whether a video may still come: somebody has them, and they are given for this. */
  koNet() { return this.career.rescue > 0 && !!this.ads.on && this.ads.most?.reward !== false; },
  /** The page as it is now: the ways that there are, or why there is none. It is deaf again each time: it has just moved under his thumbs. */
  koPage(video) {
    const c = this.career, n = c.rescue, can = n > 0 && c.s.gems >= n; this.koOn = this.bout; glass(this, false);
    this.ui.ko({ video, gems: can ? n : 0, have: c.s.gems, need: n, worth: this.worth5?.(n), none: video || can ? '' : !(n > 0) ? 'off' : this.koNet() ? 'seek' : 'gems', foe: this.foe.nick, round: this.bout.match.round, left: Math.round(RESCUE.hp * 100) }); this.koT = this.koAt = performance.now(); if (this.ui.root) this.ui.root.onpointerdown = () => this.koTouch();
  },
  /** While the page is there without a video the network is asked again, more and more rarely (as often as at first while the phone is offline: that costs nothing). When one comes, its button is on the page. asked: the answer that is on its way. */
  async koSeek(turn, asked) {
    for (let ms = SEEK; ; ms = this.ads.online?.() === false ? SEEK : Math.min(SELDOM, ms * 2)) { const film = await asked; if (!this.koOpen(turn)) return; if (typeof film === 'function') return this.koPage(true); await wait(ms); if (!this.koOpen(turn)) return; asked = this.reel().catch(() => null); }
  },
  /** The first instants are deaf, for all of its buttons: until a moment ago he was hammering the glass to beat the count, and a defeat cannot be taken back. Whoever goes on hammering keeps it deaf, for a while. */
  koDeaf() { const t = performance.now(); return t - this.koT < DEAF && t - this.koAt < DEAFEST; },
  koReady() { return this.mode === 'ko' && !this.koDeaf(); },
  /** Something has touched the page. */
  koTouch() { if (this.mode === 'ko' && this.koT < Infinity && this.koDeaf()) this.koT = performance.now(); },
  /** A button of the page has been pressed: whether it is to be listened to. */
  koHears() { if (this.koReady()) return true; this.koTouch(); return false; },
  async koVideo() {
    if (!this.koHears()) return; const b = this.bout; this.mode = 'advert'; const seen = await this.screen('rescue'); if (this.bout !== b) return; this.mode = 'ko'; this.unseen();
    if (seen === true) this.rise(); else this.lost(); // closed before the end, or never started: the same page again, with what there is now
  },
  /** What was on the screen has ended while nobody was looking: the game stays silent (hears() in main.js), and he finds the pause, as every time that he comes back. Not if he is back at once: in the app of Android a video may end an instant before the game is in front again. */
  unseen() {
    const D = globalThis.document, t = performance.now(); if (!D?.hidden) return;
    const back = () => { if (D.hidden) return; D.removeEventListener('visibilitychange', back); if (performance.now() - t > AWAY) this.pause(); }; D.addEventListener('visibilitychange', back);
  },
  koGems() { const c = this.career, n = c.rescue; if (!this.koHears() || !(n > 0) || c.s.gems < n) return; this.rise(() => { if (c.payRescue()) this.kept.spent.gems += n; }); },
  /** «Finisce qui». */
  koEnd() { if (this.koHears()) this.koDown(); },
  /** «Esci per ora», where there is no way to stand up: the fight waits as it is, and with it this page. */
  koLater() { if (this.koHears() && this.hold()) this.toPages(); },
  koDown() { if (this.bout.match.giveUp()) this.toRing(false); },
  /** On his feet: then it is paid, and written together. */
  rise(pay) { if (!this.bout.match.standUp()) return; pay?.(); this.hold(); this.toRing(); },
  /** He stood up in this fight, and not with gems: it was a video. Then there is no other advertisement on the way out. */
  filmed() { return !!this.kept && !!this.bout?.match.p.rose && !this.kept.spent.gems; },
  toRing(on = true) { this.ui.clear(); glass(this, true); this.mode = 'fight'; this.input.enable(on); this.last = performance.now(); },

  // ---- a fight set aside, and taken up again -------------------------------------------------------------------
  /** What is going on goes in the save, so that it can be taken up again. False: there is nothing of the sort, or the career has gone on with it in another page (gone, see moved() in main.js), and this one must not cover it. */
  hold() { const m = this.bout?.match; if (!m || !this.kept || this.over || !['fight', 'count', 'lost', 'break'].includes(m.phase)) return false; this.glance?.(); if (this.gone) { this.homeward(); return false; } this.career.s.fight = { ...this.kept, pic: freeze(m) }; this.career.save(); return true; },
  /** The fight that was set aside is on the stage: he finds it as he left it, and it goes on when he says so. */
  taken() {
    const m = this.bout.match; this.toRing(); this.bout.again(); this.hud.still(m); if (m.phase === 'break') return this.corner(); if (m.phase === 'lost') { this.koOn = this.bout; this.sound.muffle(true); return this.lost(); }
    if (m.phase === 'count') { this.sound.muffle(true, m.count.who === 'f'); if (m.count.who === 'p' && !m.count.up && !m.count.tko) this.hud.rise(true); if (m.count.who === 'p' && m.rescue) this.reel().catch(() => {}); } this.dirty = true; this.pause();
  },
  /** Out of the ring and back to the pages, with nothing written about the fight. */
  toPages() { this.kept = null; this.gone = this.loading = false; if (this.bout) this.dropBout(); this.toHall('career'); this.mode = 'menu'; this.hub(); },
  /** It cannot be read any more: it never happened, and what he had spent in it comes back. */
  spoilt(k) { const c = this.career; c.s.fight = null; const got = c.gain(k.spent, 'boost'); c.save(); this.toPages(); this.toast(T.kept.gone(got.coins || got.gems ? T.money.both(got) : '')); },
  /** The card of a fight of the map that was set aside, or null. */
  keptCard(k) { const p = k.kind === 'stop' && stop(k.id); return p && (p.foe || p.field) && k.step < (p.field?.length || 1) ? card(p, k.step, k.lv ?? p.lv) : null; },
  /** The short name of who is in the fight that was set aside; '' if he is not in the game any more. */
  keptFoe() { const k = this.career.s.fight; if (!k) return ''; return (k.kind === 'home' ? foe(k.id) : k.kind === 'season' ? this.seasonCard()?.foe : this.keptCard(k)?.foe)?.nick || ''; },
  /** He does not want it any more: a defeat, as the towel. */
  fightDrop() {
    const k = this.career.s.fight, c = this.career; if (!k || this.mode === 'loading') return; if (!this.keptFoe()) return this.spoilt(k); const r = { winner: 'f', how: 'TKO', round: k.pic?.m?.round || 1, time: 0, forfeit: true, left: 0, tally: {} };
    if (k.kind === 'home') c.settle(foe(k.id), r); else if (k.kind === 'season') c.settleSeason(this.seasonCard(), r); else c.settleStop(this.keptCard(k), r); this.hub();
  },
};
