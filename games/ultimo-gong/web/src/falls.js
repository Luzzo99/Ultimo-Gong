// What this device remembers of the times when the game has fallen on it: the card that draws has gone, the phone has closed the page, nothing moved any more. After a fall the next start draws one step less, and when that has held for a while the step is given back. The career knows nothing of
// this (it travels, the phone does not), and nothing of it leaves the device. First the rules, which know neither a page nor three.js; then the place where the open pages leave their mark; last, who keeps it all up to date while the game is open. Never an exception, and never a fall that nobody
// has seen: where nothing can be kept nothing is remembered, and the game draws as it always has. A phone on which it has never fallen finds nothing of this anywhere.
import { VERSION } from './version.js';

/** The key of what is kept; the name of a page in its own tab, and of the lock that says that it is alive. */
export const KEY = 'ultimo-gong-falls', TAB = 'ultimo-gong-page';
/** The picture under the lightest tier of stage.js («Minima»), and how many steps there are before it: 0 free, 1 never above tier 1, 2 tier 0 and the small skins, 3 the least picture. */
export const LEAST = -1, STEPS = 3;
const SEC = 1000, MIN = 60 * SEC, DAY = 1440 * MIN, MOST = 5, FIRST = 5, KINDS = ['start', 'menu', 'gym', 'fight', 'map'], HOLDS = 20, WHY = ['card', 'app', 'making', 'soon', 'late', 'still', 'back', 'gone'];

// ---- the rules ---------------------------------------------------------------------------------
/** The step under a picture: one lighter than what was being drawn. */
const under = (pic) => (pic >= 2 ? 1 : pic === 1 ? 2 : STEPS);
const int = (x, a, b, d) => (Number.isInteger(x) && x >= a && x <= b ? x : d), day = (x) => (Number.isFinite(x) && x > 0 ? x : 0), closed = (o) => (o && int(o.s, 0, STEPS, -1) >= 0 && typeof o.v === 'string' ? { s: o.s, v: o.v } : null);
/** step: how much lighter it draws now, was: before the last fall; kind, at: where and when that was; seen: the title has been on the screen since; say: he has not been told yet; end: it was the least picture that fell; good: the visits that have held since; gave: the last step given back, and with which
 *  version of the game; shut: the one that has fallen again after that; low: 1 or 2, a phone that began with little memory; doubt: the ends that may have been a fall and may not (see how), how many in a row for each kind of scene; falls, mute: for the report, the falls and the times it was closed without a goodbye; n: how many times it has been
 *  written; byes: the last pages that have said goodbye. */
const NEW = { n: 0, step: 0, was: 0, kind: '', at: 0, seen: true, say: false, end: false, good: 0, gave: null, shut: null, low: 0, doubt: {}, falls: [], mute: [], byes: [] };
/** The ends in doubt without the kinds of scene that have held since. */
const but = (doubt, held) => Object.fromEntries(Object.entries(doubt).filter(([k]) => !held(k)));
/** What was kept, put right: whatever is there, it comes out as something that can be used, and rubbish is no fall. */
export function mend(raw) {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, d = r.doubt || {}, list = (a, f, n) => (Array.isArray(a) ? a.filter((x) => x && day(x.at) && KINDS.includes(x.kind) && f(x)).slice(-n) : []), step = int(r.step, 0, STEPS, 0);
  return { n: int(r.n, 0, 1e9, 0), step, was: Math.min(step, int(r.was, 0, STEPS, 0)), kind: KINDS.includes(r.kind) ? r.kind : '', at: day(r.at), seen: r.seen !== false, say: r.say === true && step > 0, end: r.end === true && step === STEPS, good: int(r.good, 0, 99, 0), gave: closed(r.gave), shut: closed(r.shut), low: int(r.low, 0, 2, 0), doubt: Object.fromEntries(KINDS.map((k) => [k, int(d[k], 1, 99, 0)]).filter(([, n]) => n)),
    falls: list(r.falls, (x) => WHY.includes(x.why) && int(x.pic, LEAST, 3, 9) < 9, MOST), mute: list(r.mute, () => true, 3), byes: Array.isArray(r.byes) ? r.byes.filter((x) => typeof x === 'string').slice(-4) : [] };
}
/** A mark put right, or null: t: when it was last written; kind, made: the scene, and whether it was on the screen or still being put together; fresh: not even that, or only its first pictures were there (tick); on: for how many seconds; late: the last pictures took more than twice their time, or none came; still: everything has stood still for too long (stood); left: he has gone away from a picture that stood still (see hung); far: the window was no longer under his fingers; flat: the battery was nearly empty; ok: this visit had held for as long as it
 *  takes to have a step back; pic, step: what was being drawn; turn: which time it was in front, a goodbye is worth only for its own. */
const mark = (m) => (m && day(m.t) && KINDS.includes(m.kind) ? { t: m.t, kind: m.kind, made: m.made === true, fresh: m.fresh === true, on: Number.isFinite(m.on) ? m.on : 0, late: m.late === true, still: m.still === true, left: m.left === true, far: m.far === true, flat: m.flat === true, ok: m.ok === true, pic: int(m.pic, LEAST, 3, 2), step: int(m.step, 0, STEPS, 0), turn: int(m.turn, 0, 1e9, 0) } : null);

/** How the page that has left this mark has ended, when it has said no goodbye, or has said it over a picture that stood still: [why that was a fall, or '' if nobody can say so (then it is only written in the report); whether it is sure]. at: when this page has begun to load; same: that one was the page before this one in this very tab; deaf: see below. The page that is
 *  back at once in its own tab has not been thrown away by anybody: there the browser was alive, and it alone has gone. An empty battery takes everything away, and nothing has fallen. While a scene is being put together the page may stand still for longer than the half second that a browser waits for its goodbye (seen in
 *  Chrome), and for the first pictures of it too: there it may be a fall as well as somebody who had enough, and so it is with a picture that stood still when he left, and wherever the goodbye may not be heard at all. There nothing is said of the title, of the gym and of the map as long as a picture comes, however slowly: whoever only looks in leaves within those seconds,
 *  and a computer that draws without a graphics card is late at every one of them, each time that it is closed. */
export function how(m, { at, same = false, deaf = false }) {
  if (m.left) return [m.made ? 'still' : 'making', false]; if (m.far) return ['', true]; const why = !m.made ? 'making' : m.late ? 'late' : m.on < HOLDS ? 'soon' : '';
  if (same && at >= m.t && at - m.t <= 20 * SEC) return [why || 'back', true]; if (m.flat) return ['', true];
  return deaf ? [m.kind === 'fight' || !m.made || m.still ? why : '', false] : [why || 'gone', !m.fresh];
}
/** Whether an end that may have been a fall was one: it was if this phone has fallen already in the same kind of scene, and if it is the second of them in a row, before that kind of scene has held. While the game is being opened, where it may be thrown away unheard, it is the third: the network keeps one waiting there too, and who is tired of it leaves. */
export const proved = (s, m, deaf) => (m.kind === 'start' ? !s.seen : s.step > 0 && s.kind === m.kind) || (s.doubt[m.kind] || 0) + 1 >= (m.kind === 'start' && deaf ? 3 : 2);
/** After a fall. f: when (at), in which kind of scene, with which picture (pic, none if nobody knows) and step, and why. One step lighter than what was being drawn, and never heavier than before; twice in ten minutes, or again before the title has been seen (after a fall, or after an end that may have been one), and it is the least picture at once. */
export function fall(s, f, version) {
  const had = f.step ?? s.step, pic = f.pic ?? [2, 1, 0, LEAST][had], gap = f.at - s.at, twice = (s.at > 0 && ((gap >= 0 && gap <= 10 * MIN) || !s.seen)) || (f.kind === 'start' && s.doubt.start > 0), again = s.gave && s.gave.v === version && s.gave.s === had;
  return { ...s, step: twice ? STEPS : Math.max(had, under(pic)), was: had, kind: f.kind, at: f.at, seen: false, say: true, end: pic === LEAST, good: 0, doubt: but(s.doubt, (k) => k === f.kind), gave: null, shut: again ? s.gave : s.shut, falls: [...s.falls, { at: f.at, kind: f.kind, pic, why: f.why }].slice(-MOST) };
}
/** Whether a visit that ended well proves something: three minutes in the kind of scene that had fallen. Nobody stays so long at the title or on the map: there it is enough to have been in it, with three minutes in all. secs: for how long each kind of scene has moved. */
export const proves = (kind, secs) => { const all = Object.values(secs).reduce((a, b) => a + b, 0); return kind === 'fight' || kind === 'gym' ? (secs[kind] || 0) >= 180 : all >= 180 && (kind === 'start' || (secs[kind] || 0) > 0); };
/** A start after an end that was no fall: when three visits have held one step is given back, on trial. One that has fallen again stays closed for this version of the game; with another version it is tried again, by the same rule. */
export function giveBack(s, version) {
  const n = s.shut && s.shut.v !== version ? { ...s, shut: null, good: 0 } : s, to = n.step - 1; if (to < 0 || n.good < 3 || (n.shut && to <= n.shut.s)) return n;
  return { ...n, step: to, was: to, good: 0, end: false, say: false, gave: { s: to, v: version } };
}
/** He has touched the quality of the picture in the options: it is his phone, and everything starts from zero. What has happened stays in the report. */
export const chosen = (s) => ({ ...NEW, n: s.n, falls: s.falls, mute: s.mute, byes: s.byes });
/** «Rimetti com’era»: the step of before. When it was still remains: if it falls again at once, it is twice in ten minutes. */
export const undo = (s) => ({ ...s, step: s.was, say: false, end: false, good: 0 });
/** What is drawn for the choice in the options (q: 0 left to the game, 1 Leggera, 2 Alta, 3 Minima) under this step. tier: where it begins; auto: the pace of the device decides; top: the richest that it may reach; small: the small skins; lean: whatever leaves the screen leaves the card too (letGo in stage.js). */
export function plan(q, { step = 0, low = 0 } = {}) {
  if (q === 3 || step >= STEPS) return { tier: LEAST, auto: true, top: LEAST, small: true, lean: true };
  if (step === 2) return { tier: 0, auto: q !== 1, top: 0, small: true, lean: true };
  if (step === 1 && q !== 1) return { tier: 1, auto: true, top: 1, small: low > 0, lean: true };
  if (q === 0 && low) return { tier: low === 1 ? 0 : 1, auto: true, top: 2, small: true, lean: true };
  return { tier: [2, 0, 3][q] ?? 2, auto: q === 0, top: 3, small: q === 1, lean: step > 0 };
}
/** Why the picture is lighter than the choice in the options says (q): 'step' after a fall, 'low' on a phone that began with little memory, or ''. */
export const eased = (q, { step = 0, low = 0 } = {}) => (q !== 3 && (step >= STEPS || (step && q !== 1)) ? 'step' : low && q === 0 ? 'low' : '');
/** What the pace of this device has held (pacer.js, kept), under a ceiling that is ours: where it came up against it the picture says nothing of the phone, and what was kept before stays (was), or nothing. So the picture of before is there again the day that the step is given back. */
export const held = (kept, was, top) => Object.fromEntries(Object.entries(kept).map(([k, m]) => [k, m[0] >= top && m[1] >= 1 ? was?.[k] : m]).filter(([, m]) => Array.isArray(m)));
/** The first start on a phone that says how much memory it has (only Android does, in GB): 0 nothing to do, 2 little, 1 very little. */
export const little = (gb) => (gb > 0 && gb <= 1 ? 1 : gb > 0 && gb <= 2 ? 2 : 0);
/** Where the game may be closed without the page hearing it: every browser of an iPhone or an iPad; a computer, when the whole browser is closed or the computer is switched off with the game in front (seen in Chrome); and a page that another app shows inside itself (who follows a link in Instagram or in Facebook). A browser of
 *  Android puts the page away before it goes, and so does our own app there. */
export const deaf = (ua = globalThis.navigator?.userAgent || '', app = !!globalThis.__oathHost) => !/Android/.test(ua) || (!app && /; wv\)/.test(ua));
/** Whether this tab is here because the browser itself has been started again and has opened it once more: a computer, «restart to update», with the game in front. Its goodbye may be lost, it knows its name from before and is back within seconds, and yet nothing has fallen. Chrome calls such a page «back_forward», and «reload» a tab that
 *  has fallen (tried). The browsers made by Apple may well call both the same, and there it is not asked; nor on Android, where nobody closes a browser that he is looking at. type: how this page has been opened, in the words of the browser. */
export const anew = (type = globalThis.performance?.getEntriesByType?.('navigation')[0]?.type, ua = globalThis.navigator?.userAgent || '') => type === 'back_forward' && /(Chrome|Firefox)\//.test(ua) && !/Android/.test(ua);

// ---- where the open pages leave their mark -----------------------------------------------------
/** A small database of the browser, and not only localStorage, where the career is. Chromium keeps what is written there in its own memory for a while: when the browser itself is killed eight seconds later the disk has not seen it yet (measured). The goodbye of a game thrown away from the list of the apps
 *  would look like a fall, and an app that goes down with the card that draws would forget each time that it had just fallen. What is put in here is there at once. Where there is no such place there are no marks. The start of the game waits for it only a moment (wait): one that answers later is used from then on. */
export class Shelf {
  constructor(idb = () => indexedDB, wait = 1200) { this.idb = idb; this.wait = wait; }
  open() {
    return (this.db ||= new Promise((ok) => {
      const no = () => ok(null); setTimeout(no, this.wait);
      try { const q = this.idb().open(KEY, 1); q.onupgradeneeded = () => q.result.createObjectStore('marks'); q.onerror = q.onblocked = no; q.onsuccess = () => { const d = q.result; d.onversionchange = () => d.close(); this.d = d; this.db = Promise.resolve(d); ok(d); }; } catch { no(); }
    }));
  }
  /** Something is done to the marks, and it is on its way before this comes back: whatever keeps the page busy next, or closes it, does not stop it. sure: on the disk before anything else. Otherwise the browser only hands it over, and the phone writes it when it likes, up to half a minute later: one that goes down altogether, and has to be
   *  started again, would remember nothing. The page waits no longer for that (measured), but the disk of an old phone has something to do. */
  act(d, f, sure) { try { const t = d.transaction('marks', 'readwrite', { durability: sure ? 'strict' : 'relaxed' }); f(t.objectStore('marks')); t.onabort = t.onerror = (e) => e.preventDefault?.(); t.commit?.(); } catch { /* closed meanwhile */ } }
  set(id, m, sure) { return this.open().then((d) => { if (d) this.act(d, (s) => (m ? s.put(m, id) : s.delete(id)), sure); this.d = d; }); }
  /** The same, for when there is no time to wait: the page is going away. */
  now(id, m, sure) { if (this.d) this.act(this.d, (s) => (m ? s.put(m, id) : s.delete(id)), sure); else this.set(id, m, sure); }
  async all() {
    const d = (this.d = await this.open()), out = {}; if (!d) return out;
    await new Promise((ok) => { setTimeout(ok, this.wait); try { const q = d.transaction('marks').objectStore('marks').openCursor(); q.onerror = ok; q.onsuccess = () => { const c = q.result; if (!c) return ok(); out[c.key] = c.value; c.continue(); }; } catch { ok(); } }); return out;
  }
}

// ---- who keeps it up to date -------------------------------------------------------------------
export class Falls {
  /** look: () => [the last pictures were late, what is being drawn], once there is a stage. */
  constructor({ box = () => localStorage, tab = () => sessionStorage, shelf = new Shelf(), locks = () => navigator.locks, now = () => Date.now(), clock = () => performance.now(), battery = () => navigator.getBattery(), version = VERSION, deaf: d = deaf(), anew: a = anew, every = 5000 } = {}) {
    Object.assign(this, { box, tab, shelf, locks, now, clock, battery, version, deaf: d, anew: a, every, s: mend(), step: 0, id: '', m: null, up: false, done: false, flat: false, front: 0, shown: {}, frame: 0, drawn: 0, thaw: -1e9, hung: false, secs: {}, proved: false, left: 0, turn: 0, look: () => [false, this.m.pic] });
  }
  load() { try { return mend(JSON.parse(this.box().getItem(KEY))); } catch { return mend(); } }
  /** f: what becomes of what is kept there now: another page may have written meanwhile. It is written in both places; a goodbye, which comes at every end, only here: on the shelf it is the mark that goes. deep: what was found on the shelf, if the browser was killed before this place had been written on the disk. */
  put(f, deep = null) {
    const was = this.load(), old = deep && deep.n > was.n ? { ...deep, byes: was.byes } : was, s = (this.s = f(old)), text = (x) => JSON.stringify({ ...x, byes: 0 }), news = text(s) !== text(old); if (news) { s.n = old.n + 1; this.shelf.now(KEY, s, true); }
    if (JSON.stringify(s) !== JSON.stringify(was)) try { this.box().setItem(KEY, JSON.stringify(s)); } catch { /* no room, or private mode: only until the page is closed */ } return s;
  }
  /** The name of the page in this tab: it stays there when the page falls and is opened again. */
  name(id) { try { const S = this.tab(), was = S.getItem(TAB) || ''; if (id) S.setItem(TAB, id); return was; } catch { return ''; } }
  /** The pages that are in front right now, or null where nobody can say. */
  async living() { try { const q = await Promise.race([this.locks().query(), new Promise((ok) => setTimeout(ok, 800))]); return q ? new Set(q.held.map((l) => l.name)) : null; } catch { return null; } }

  /** The start: how the last time has ended, and with it what this one may draw. said: what the app says of it, '' if it says nothing or there is no app. It takes a moment, and never fails. */
  async open(said = '') {
    this.id = `${TAB}-${[...crypto.getRandomValues(new Uint32Array(2))].map((x) => x.toString(36)).join('')}`; const before = this.anew() ? '' : this.name(), all = await this.shelf.all(), deep = all[KEY] ? mend(all[KEY]) : null, ids = Object.keys(all).filter((k) => k !== KEY), alive = ids.length ? await this.living() : null, now = this.now(), { byes } = this.load(); let last = null;
    for (const id of ids) {
      const m = mark(all[id]), same = id === before, bye = `${id}:${m?.turn}`; if (alive?.has(id)) continue; // it is still there: a page of its own, or this tab was made as a copy of that one
      const sure = same || alive; if (m && !sure && Math.abs(now - m.t) < DAY) continue; // nobody can say whether it is there: it never counts, and is thrown away a day later
      this.shelf.set(id, null); if (m && byes.includes(`${bye}!`)) m.left = true; if (m && sure && !byes.includes(bye) && !(last && last.m.t >= m.t)) last = { m, same };
    }
    const m = last?.m, [why, sure] = said ? ['app', true] : m ? how(m, { at: now - this.clock(), same: last.same, deaf: this.deaf }) : ['', true];
    this.put((s) => {
      if (why === 'app' && !m && s.at && now >= s.at && now - s.at < 20 * SEC) return s; // the card had gone first, and that has been written already: one fall, not two
      if (why && (sure || proved(s, m, this.deaf))) return fall(s, { at: m?.t ?? now, kind: m?.kind || 'start', pic: m?.pic, step: m?.step, why }, this.version); if (!m) return giveBack(s, this.version);
      return giveBack({ ...s, good: s.good + (m.ok && !why ? 1 : 0), doubt: why ? { ...s.doubt, [m.kind]: (s.doubt[m.kind] || 0) + 1 } : m.on >= HOLDS ? but(s.doubt, (k) => k === m.kind) : s.doubt, mute: [...s.mute, { at: m.t, kind: m.kind }].slice(-3) }, this.version);
    }, deep);
    this.step = this.s.step; return this;
  }
  /** From here on this page leaves its mark, as soon as it is in front. pic: what it is about to draw. */
  async begin(pic, front = true) { this.power(); this.m = { kind: 'start', made: false, late: false, far: false, pic, step: this.step }; if (front) await this.again(true); }

  /** Chromium says how much there is in the battery, the others do not. Android itself calls it low from here down, and an old phone may switch off long before nothing is left. */
  async power() { try { const b = await this.battery(), see = () => { this.flat = !b.charging && b.level <= 0.15; }; see(); for (const k of ['levelchange', 'chargingchange']) b.addEventListener(k, see); } catch { /* it does not say */ } }

  /** It is in front: a lock with its name says to the others that it is alive, and then it leaves its mark. opened: it has been opened there; otherwise it comes back from behind something else. */
  async again(opened = false) {
    if (this.up || !this.m || this.done) return; const t = this.clock(); if (this.left && t - this.left > 30 * MIN) { this.secs = {}; this.proved = false; } // after half an hour it is another visit
    this.up = true; this.opened = opened; this.front = this.frame = t; Object.assign(this.m, { far: false, turn: ++this.turn }); this.name(this.id); this.beat = setInterval(() => this.write(), this.every); this.beat.unref?.(); await this.alive(); this.write(true);
  }
  alive() {
    const L = this.locks(); if (!L?.request) return null;
    return new Promise((ok) => { setTimeout(ok, 500); try { L.request(this.id, () => { ok(); return this.up ? new Promise((free) => { this.free = free; }) : null; }).catch(ok); } catch { ok(); } });
  }
  /** The mark, as things are now. sure: see the shelf; for the ones that say something new, and not every five seconds. */
  write(sure = false) {
    if (!this.up) return; this.slept(); const m = this.m, t = this.clock(), [late, pic] = this.look(), still = this.stood(t);
    Object.assign(m, { t: this.now(), fresh: this.drawn < FIRST, on: m.made ? Math.floor((t - this.shown[m.kind]) / SEC) : 0, late: m.made && (late || still), still, left: this.hung && m.far, flat: this.flat, ok: this.held(), pic }); this.shelf.now(this.id, { ...m }, sure);
  }
  /** A computer that has slept with the game open (its last mark is minutes old, and there is one every five seconds) comes back from somewhere else too. */
  slept() { if (this.now() - this.m.t > 2 * MIN) { this.front = this.frame = this.clock(); this.thaw = -1e9; this.opened = false; } }
  /** hung: he has gone away, or the window has lost his fingers, when everything stood still (stood), or within three seconds of that (thaw: a page that was stuck itself hears only afterwards that he has gone); and nothing has moved since under his fingers, nor has the scene changed. The page is alive then, and says goodbye as it should, but whoever has a frozen game before him leaves just like this: he throws it away,
   *  and the next time it would be as heavy as before, for ever. So the mark stays there, and says it. It may also have been a slow moment of a phone that is well: it takes two of them in a row (how). going: he is leaving now. */
  stuck(going) { const t = this.clock(); return (this.hung ||= going && !this.m.far && (this.stood(t) || t - this.thaw < 3000)); }
  /** With the page in front of him the browser has not even asked for a picture, for more than four seconds; for more than ten while a scene is being put together, and at the first few pictures of it. That is still part of the work: the card prepares what it has not seen yet, and the whole page waits for it, at the title from three to seven
   *  seconds on a computer without a graphics card. Whoever leaves just then has not seen the game freeze. While the network is slow the browser goes on asking. */
  stood(t) { const { m } = this; return !!m && !m.far && t - this.frame > (this.drawn < FIRST ? 10 : 4) * SEC; }
  /** This visit has held for as long as it takes, and has not been counted yet. */
  held() { return this.step > 0 && !this.proved && proves(this.load().kind, this.secs); }
  /** It goes away as it should: hidden, closed, opened again by the game itself, or stopped by a mistake of ours (well: false, and then this page leaves no more marks: it only waits to be opened again). The goodbye is said twice, because each of the two places has its own way of losing it: this one when the browser is killed, the other when the page is closed at once. */
  bye(well = true) {
    if (!well) this.done = true; if (!this.up) return; this.slept(); const m = this.m, hung = this.stuck(well);
    this.up = false; this.left = this.clock(); clearInterval(this.beat); this.shelf.now(this.id, hung ? { ...m, t: this.now(), left: true } : null, true); this.free?.(); this.free = null;
    const good = well && !hung && this.held(); if (good) this.proved = true;
    this.put((s) => ({ ...s, good: s.good + (good ? 1 : 0), doubt: but(s.doubt, (k) => !(hung && k === m.kind) && (this.secs[k] || 0) >= (k === 'map' ? 5 : HOLDS)), byes: [...s.byes.filter((x) => !x.startsWith(this.id)), `${this.id}:${this.turn}${hung ? '!' : ''}`].slice(-4) }));
  }
  /** Something else is over the page, or its window is no longer under his fingers: from here he may leave without a word. */
  aside(on) { if (!this.up || this.m.far === on) return; this.slept(); this.stuck(on); this.m.far = on; if (!on) { this.front = this.frame = this.clock(); this.opened = false; } this.write(); }
  /** A kind of scene is being put together, or is on the screen. One that was there already and comes back is not a new one: only what has just been put together may be too much. */
  scene(kind, made) { const m = this.m; if (!m || (m.kind === kind && m.made === made)) return; this.drawn = 0; this.thaw = -1e9; if (!m.far) this.hung = false; if (made && (!m.made || !(kind in this.shown))) this.shown[kind] = this.clock(); Object.assign(m, { kind, made }); this.write(true); }
  /** The title is on the screen: whatever may have gone wrong while the game was being opened has not, this time. */
  title() { this.scene('menu', true); if (!this.s.seen || this.s.doubt.start) this.put((s) => ({ ...s, seen: true, doubt: but(s.doubt, (k) => k === 'start') })); }
  /** The browser asks for a picture; ms: a scene that moves has been drawn, so long after the one before. */
  tick(ms = 0) {
    const t = this.clock(), m = this.m; if (this.stood(t)) this.thaw = t; this.frame = t; if (!ms || !m) return;
    if (!m.far) this.hung = false; this.secs[m.kind] = (this.secs[m.kind] || 0) + Math.min(ms, 250) / SEC; if (++this.drawn === FIRST) this.write();
  }

  /** The card that draws has gone. True: somebody was looking, and it is a fall. In the background, and in the first moments after coming back, an iPhone takes it away as a habit, and so does a computer that has slept: then the game only starts again, however often. In the first moments of a page that has just been opened too, but not
   *  twice in a minute, or it would start again for ever. Two windows with the game in them lose it together: that is one fall, and the first of them has written it. */
  card() {
    if (!this.up || this.m.far) return false; this.slept(); const now = this.now();
    if (this.clock() - this.front < 3 * SEC) { if (!this.opened) return false; let was = 0; try { was = +this.tab().getItem(`${TAB}-early`) || 0; this.tab().setItem(`${TAB}-early`, String(now)); } catch { /* no such place */ } if (!(now >= was && now - was < MIN)) return false; }
    const { kind, step } = this.m, pic = this.look()[1]; this.hung = false; this.put((s) => (s.at !== this.s.at && Math.abs(now - s.at) < 20 * SEC ? s : fall(s, { at: now, kind, pic, step, why: 'card' }, this.version))); this.bye(false); return true;
  }
  /** What has to be said on the main page, once: null, or whether the picture of before can be had again (undo), and whether it was the least one that fell (end). */
  get words() { const { s } = this; return s.say ? { undo: !s.end, end: s.end } : null; }
  told() { if (this.s.say) this.put((s) => ({ ...s, say: false })); }
  undo() { this.step = this.put(undo).step; this.mine(); }
  /** The quality has been chosen by hand. */
  choose() { this.step = this.put(chosen).step; this.mine(); }
  mine() { if (this.m) this.m.step = this.step; }
  /** A first start on a phone with little memory: it stays written, because the second one is no longer the first. */
  first(gb) { const low = little(gb); if (low && !this.s.low) this.put((s) => ({ ...s, low })); }
}

export const falls = new Falls();
