// What the game does in a fight of the career beyond the blows: methods of App, joined in main.js. None has the name of a method that is there already (tests/seams.test.mjs).
import { ADREN, handy, RESCUE } from './boosts.js';
import { ECO } from './economy.js';
import { freeze, KEPT, thaw } from './kept.js';
import { CIRCUITS, foe } from './roster.js';
import { divisionOf } from './divisions.js';
import { MOVES } from './specials.js';
import { card, stop } from './world.js';
import { T } from './text.js';

const DEAF = 400, TWICE = 350, ARMED = 3000, STAYS = 1500; // ms: a page that comes under thumbs that were hammering is deaf at first; between the two touches of the mark, at least and at most; how long the mark stays the same
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** What is drawn over the fight: all of it, or nothing. */
const glass = (A, on) => { A.hud.root.hidden = !on; const top = globalThis.document?.getElementById('top'); if (top) top.hidden = !on; };

/** The sound of a blow that lands: to the head a hook and an uppercut are not a straight. A light one is always the same. */
export const thump = (e) => (e.special ? 'crush' : e.body ? 'body' : e.power < 0.36 ? 'jab' : { hook: 'hook', upper: 'upper' }[e.type] || 'heavy');
const FAMILY = { straight: ['heavy', { v: 0.6, r: 1 }], hook: ['hook', { v: 0.6, r: 0.92 }], upper: ['upper', { v: 0.6, r: 0.88 }], body: ['body', { v: 0.9, r: 0.8 }], blows: ['jab', { v: 0.6, r: 0.95 }] };
/** The same for a special move, under the crash that they all have: [sound, how]. */
export const moveSound = (id) => FAMILY[MOVES[id].blows ? 'blows' : MOVES[id].type];
const bossOf = (c, f) => (c ? !!c.stop && divisionOf(c.stop.id)?.boss === c.stop.id : divisionOf(f.id)?.boss === f.id);
/** A night that begins with music of its own: belts, defences, legends, the last fight of a cup or of a season, the champion of a division. c: the card, or null at home; f: who is in the other corner. */
export const bigFight = (c, f) => !c?.free && !c?.net && (c?.season ? !!c.last : ['title', 'defence', 'legend'].includes(c?.stop?.kind) || (c?.stop?.kind === 'cup' && c.step === c.of - 1) || bossOf(c, f));

export const RingApp = {
  /** Its actions: what a button with data-a does, by name. do() in main.js looks here after its own. v: data-v; el: the button. */
  doRing(v, el) {
    return {
      boost: () => { if (this.mode === 'corner' && this.lift(v)) this.ui.lifted?.(this.bout.match, this.career.boosts(this.kept.stake)); },
      koVideo: () => this.koVideo(), koGems: () => this.koGems(), koEnd: () => this.koEnd(),
      fightBack: () => { const k = this.career.s.fight; if (k) this.fight(k.kind === 'season' ? '' : k.id, k.kind === 'season' ? this.seasonCard() : null, k); },
      fightDrop: () => this.fightDrop(), keptStay: () => el.closest('.modal').remove(),
    };
  },

  // ---- a fight begins ----------------------------------------------------------------------------------------
  /** What a fight is for the career, and so for the rules of the ring: { boosts, rescue }, see Match. What would be written if it were set aside is prepared here. In a fight where there is nothing to win there is neither. back: the one that is taken up. */
  terms(c, f, back) {
    const k = this.career, stake = back ? back.stake : k.stake(c, f), on = stake > 0 && k.stake(c, f) > 0; this.armed = this.aidId = ''; this.armT = 0; this.aidT = -9e9; this.koOn = null; this.ten = 0;
    this.kept = !on ? null : back ? { ...back, pic: null } : { v: KEPT, kind: c?.season ? 'season' : c?.stop ? 'stop' : 'home', id: c?.season ? String(c.season) : c?.stop ? c.stop.id : f.id, step: c?.step || 0, lv: c?.lv ?? null, stake, spent: { coins: 0, gems: 0 }, pic: null };
    return { boosts: on && k.boosts(stake).length ? ECO.boosts.most : 0, rescue: on };
  },
  /** The new match becomes the one that was set aside. */
  brought(back) { return thaw(this.bout.match, back.pic); },
  /** Under the poster: the music of the place, low; on a big night the one of the entrance, until the bell is near. */
  opening(c, f, back) { this.big = !back && bigFight(c, f); this.sound.music(this.big ? 'entrance' : this.songOf(c, f), this.big ? 0.6 : 0.25); },
  songOf: (c, f) => (c ? c.song : CIRCUITS[f.circuit].id),
  /** The bell is near: nobody is announced any more, and the ring has its own music. */
  near() { this.announce(''); if (this.big) this.sound.music(this.songOf(this.card, this.foe), 0.4); },
  /** A blow that lands, as it is heard. */
  thumped(e) { const p = e.power; if (e.move) return this.sound.play(...moveSound(e.move)); this.sound.play(thump(e), { v: Math.min(1.2, 0.55 + p * 0.55), r: 1.08 - p * 0.12, pan: e.side === 'L' ? -0.12 : 0.12, room: 0.12 + p * 0.2 }); },
  /** Ten seconds to the end of a round: the wood is struck three times, once a round. */
  tenth(m) { if (m.phase !== 'fight' || m.time > 10 || m.roundTime <= 20 || this.ten === m.round) return; this.ten = m.round; for (const at of [0, 0.16, 0.32]) this.sound.play('board', { v: 0.55, r: 0.8, at, room: 0.35 }); },

  // ---- they go up to the ring --------------------------------------------------------------------------------
  /** who: 'p', 'f', or '' when there is no more to say. The words are these, no voice; never against another phone. */
  announce(who) {
    const c = this.card, f = this.foe, me = this.me, s = this.career.s, R = T.ring; if (c?.net) return; if (!who) return this.ui.calls('');
    if (who === 'p') return this.ui.calls('a', R.mine, me.name, me.online ? '' : me.key && me.key !== 'me' ? foe(me.key)?.record || '' : s.rec.w ? R.rec(s.rec.w, s.rec.ko) : s.fights ? '' : R.first);
    const d = !c?.free && !c?.season && bossOf(c, f) && divisionOf(c ? c.stop.id : f.id); this.ui.calls('b', R.his, `${f.first} ${f.last}`.trim() || f.nick, d ? T.division.bossFight(T.division.names[d.id][2]) : f.record || '');
  },

  // ---- a boost ---------------------------------------------------------------------------------------------
  /** From the corner or from the mark: the ring says yes, then it is paid, then both are written in one save. */
  lift(id) {
    const m = this.bout?.match, k = this.kept; if (!m || !k || this.over) return false; const b = this.career.boosts(k.stake).find((x) => x.id === id);
    if (!b || !b.can || !m.boost(id)) return false; this.career.payBoost(id, k.stake); k.spent.coins += b.coins; this.hold(); return true;
  },
  /** The mark at the top: the first touch says what it is and what it costs, the second one takes it. Two quick taps up there change the view, and must not spend anything. */
  aid() {
    const id = this.aidId, t = performance.now(), ago = t - this.armT; if (!id || this.mode !== 'fight' || this.paused || this.sheet) return;
    if (this.armed !== id || ago > ARMED) { this.armed = id; this.armT = t; this.sound.play('tick', { v: 0.4 }); return; } if (ago < TWICE) return; this.armed = ''; this.lift(id);
  },
  /** Every picture: which boost would help now, if any, and how much is left of the one that lasts. It does not change under the thumb. */
  mark(m) {
    const t = performance.now(), k = this.kept, on = !!k && m.boosts > 0 && m.phase === 'fight' && !this.bout.cine && !this.input.raw, L = on ? this.career.boosts(k.stake) : [], id = on ? handy(m, L.filter((x) => x.can).map((x) => x.id)) : '', held = this.armed && t - this.armT < ARMED && !m.why(this.armed);
    if (id !== this.aidId && !held && (!id || t - this.aidT > STAYS)) { this.aidId = id; this.aidT = t; this.armed = ''; }
    this.hud.aid(on ? this.aidId : '', L.find((x) => x.id === this.aidId)?.coins, !!this.armed && this.armed === this.aidId && t - this.armT < ARMED, on ? m.p.adren / ADREN.t : 0, this.input.strip * innerHeight);
  },

  // ---- he has not beaten the count ---------------------------------------------------------------------------
  /** Once in a fight he may choose; the ring stands still until he has. Asked again after a video that was not seen, with the page still there: there is more patience for another one, because a chance that he has not used must not go away with it. */
  async lost() {
    const b = this.bout, m = b.match, c = this.career, before = this.koOn === b; this.koOn = b; this.mode = 'ko'; this.koT = Infinity; this.hold(); this.hud.rise(false); this.input.raw = null; this.input.enable(false); if (before) this.ui.busy?.();
    const gems = c.rescue, can = gems > 0 && c.s.gems >= gems, [film] = await Promise.all([gems > 0 ? Promise.race([this.reel().catch(() => null), wait(before && !can ? 3500 : 900)]) : null, wait(900)]); if (this.bout !== b || this.mode !== 'ko') return;
    const video = gems > 0 && typeof film === 'function'; if (!video && !can) return this.koDown();
    glass(this, false); this.ui.ko({ video, gems: can ? gems : 0, have: c.s.gems, foe: this.foe.nick, round: m.round, left: Math.round(RESCUE.hp * 100), again: before }); this.koT = performance.now();
  },
  /** The first instants are deaf, for all three: until a moment ago he was hammering the glass to beat the count, and a defeat cannot be taken back. */
  koReady() { return this.mode === 'ko' && performance.now() - this.koT >= DEAF; },
  async koVideo() {
    if (!this.koReady()) return; const b = this.bout; this.mode = 'advert'; const seen = await this.screen('rescue'); if (this.bout !== b) return; this.mode = 'ko';
    if (seen === true) this.rise(); else this.lost(); // closed before the end, or never started: the same page again, with what there is now
  },
  koGems() { const c = this.career, n = c.rescue; if (!this.koReady() || !(n > 0) || c.s.gems < n) return; this.rise(() => { if (c.payRescue()) this.kept.spent.gems += n; }); },
  /** «Finisce qui». */
  koEnd() { if (this.koReady()) this.koDown(); },
  koDown() { if (this.bout.match.giveUp()) this.toRing(false); },
  /** On his feet: then it is paid, and written together. */
  rise(pay) { if (!this.bout.match.standUp()) return; pay?.(); this.hold(); this.toRing(); },
  /** He stood up in this fight, and not with gems: it was a video. Then there is no other advertisement on the way out. */
  filmed() { return !!this.kept && !!this.bout?.match.p.rose && !this.kept.spent.gems; },
  toRing(on = true) { this.ui.clear(); glass(this, true); this.mode = 'fight'; this.input.enable(on); this.last = performance.now(); },

  // ---- a fight set aside, and taken up again -------------------------------------------------------------------
  /** What is going on goes in the save, so that it can be taken up again. False: there is nothing of the sort. */
  hold() { const m = this.bout?.match; if (!m || !this.kept || this.over || !['fight', 'count', 'lost', 'break'].includes(m.phase)) return false; this.career.s.fight = { ...this.kept, pic: freeze(m) }; this.career.save(); return true; },
  /** The fight that was set aside is on the stage: he finds it as he left it, and it goes on when he says so. */
  taken() {
    const m = this.bout.match; this.toRing(); this.bout.again(); this.hud.still(m); if (m.phase === 'break') return this.corner(); if (m.phase === 'lost') { this.sound.muffle(true); return this.lost(); }
    if (m.phase === 'count') { this.sound.muffle(true, m.count.who === 'f'); if (m.count.who === 'p' && !m.count.up && !m.count.tko) this.hud.rise(true); } this.dirty = true; this.pause();
  },
  /** It cannot be read any more: it never happened, and what he had spent in it comes back. */
  spoilt(k) { const c = this.career; c.s.fight = null; const got = c.gain(k.spent, 'boost'); c.save(); this.kept = null; this.loading = false; if (this.bout) this.dropBout(); this.toHall('career'); this.mode = 'menu'; this.hub(); this.toast(T.kept.gone(got.coins || got.gems ? T.money.both(got) : '')); },
  /** The card of a fight of the map that was set aside, or null. */
  keptCard(k) { const p = k.kind === 'stop' && stop(k.id); return p && (p.foe || p.field) && k.step < (p.field?.length || 1) ? card(p, k.step, k.lv ?? p.lv) : null; },
  /** The short name of who is in the fight that was set aside; '' if he is not in the game any more. */
  keptFoe() { const k = this.career.s.fight; if (!k) return ''; return (k.kind === 'home' ? foe(k.id) : k.kind === 'season' ? this.seasonCard()?.foe : this.keptCard(k)?.foe)?.nick || ''; },
  /** He does not want it any more: a defeat, as the towel. */
  fightDrop() {
    const k = this.career.s.fight, c = this.career; if (!k) return; if (!this.keptFoe()) return this.spoilt(k); const r = { winner: 'f', how: 'TKO', round: k.pic?.m?.round || 1, time: 0, forfeit: true, left: 0, tally: {} };
    if (k.kind === 'home') c.settle(foe(k.id), r); else if (k.kind === 'season') c.settleSeason(this.seasonCard(), r); else c.settleStop(this.keptCard(k), r); this.hub();
  },
};
