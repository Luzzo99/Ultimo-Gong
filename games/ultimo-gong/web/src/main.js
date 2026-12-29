// Start-up, the frame loop, and the road between title, gym, exercises and fights.
import { Stage, reveal } from './stage.js';
import { Arena } from './arena.js';
import { Bout } from './bout.js';
import { Cast } from './cast.js';
import { PAGES } from './director.js';
import { CHOICES, rateOf } from './pacer.js';
import { Faults } from './faults.js';
import { eased, falls, held, plan } from './falls.js';
import { Lobby } from './lobby.js';
import { Gym } from './gym.js';
import { Hud } from './hud.js';
import { Ui } from './ui.js';
import { BOTH, Input } from './input.js';
import { Career, choosePicture, CONTROLS, DRILLS, farther, isSave, item, pictureOf } from './career.js';
import { apart, Friend } from './friend.js';
import { Sound } from './audio.js';
import { Ads, plain } from './ads.js';
import { accountsUrl } from './netcfg.js';
import { shell } from './bridge.js';
import { metrics } from './metrics.js';
import { Outside } from './outside.js';
import { openCloud } from './cloud.js';
import { Home } from './home.js';
import { VERSION } from './version.js';
import { loadMasks } from './skin.js';
import { CIRCUITS, foe as foeById } from './roster.js';
import { Atlas } from './atlas.js';
import { here, need } from './more.js';
import { beat, card, homeOf, levelOf, seen, stop, zone } from './world.js';
import { free, levelFor, levelOfStats, mate, MATES, matesOf, places, quick } from './mates.js';
import { LOOKS } from './looks.js';
import { duel, find, letter, Mailbox, reply, rival } from './challenge.js';
import { tallyOf } from './stats.js';
import { today } from './bits.js';
import { obey, room, STEPS } from './spar.js';
import { partner } from './sparring.js';
import { Studio } from './studio.js';
import { bodyId, bring as shapes, measure, ready as shapesReady } from './maker.js';
import { shaped } from './maker-rules.js';
import { deal } from './season.js';
import { dots, sided, T } from './text.js';
import { BUTTONS, count, GOALS, HALVES, LIVE } from './games.js';
import { MOST, NAMES } from './combos.js';
import { Haptics } from './haptics.js';
import { Heat } from './heat.js';
import { adjust, hand, steer } from './camera.js';
import { sight } from './flow.js';
import { isDodge, DODGE } from './moves.js';
import { owned } from './owned.js';
import { COST, FINISH, FINISHERS } from './specials.js';
import { knobs, parseSigns, printSigns, REACH, rest } from './thumbs.js';
import { Steps } from './steps.js';
import { ACTIONS, bind, DEFAULT, label, parseMap, printMap, same } from './pads.js';
import { dayOf } from './wallet.js';
import { mendKept } from './kept.js';
import { RingApp, sideOf } from './app-ring.js';
import { CareerApp } from './app-career.js';

const $ = (id) => document.getElementById(id);
/** What a touch in the menus sounds like: a way in, a way back, a choice; everything else is a plain press. */
const TOUCH = { hub: 'back', onward: 'back', career: 'open', quick: 'open', multi: 'open', train: 'open', custom: 'open', book: 'open', rank: 'open', shop: 'open', market: 'open', locker: 'open', prizes: 'open', options: 'open', me: 'open', division: 'open', cups: 'open', bag: 'open', combos: 'open', season: 'open', life: 'open', map: 'open', board: 'open', roster: 'open', ...Object.fromEntries('rankTab rankIn slot shelf try fit myface guard guard2 pupil pupils freeMe freeFoe freeSide freeRounds postEven zone set'.split(' ').map((k) => [k, 'tab'])) };
const FULL = ['guard', 'dodge'], NONE = []; // the buttons of the glass
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const painted = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });
const native = () => window.webkit?.messageHandlers?.gong;
const PACE = 'ultimo-gong-pace2', PACE_OLD = 'ultimo-gong-pace'; // how much picture this device held the last time: it stays on the device, the career may travel. The old key held pictures made lighter without proof that it helped: it is not read

export class App {
  constructor() {
    this.faults = new Faults({ hide: () => [this.career?.s.name] }).watch(); // first of all: what goes wrong while the rest is made is kept too
    this.career = new Career(undefined, { taught: owned() }); this.career.mesh = bodyId; this.career.moved = (was) => this.moved(was); this.studio = new Studio(this); this.mail = new Mailbox(() => this.mailed()); this.sound = new Sound(); this.mode = 'boot'; this.world = null; this.paused = false; this.last = 0; this.then = 0; this.beat = 0; this.bad = 0; this.kind = ''; this.sceneKind = ''; this.pageCh = null; this.pageAt = 0; this.page = 0;
    this.career.today = () => dayOf(Date.now(), this.host?.remote?.c.skew || 0); this.career.full = (no) => this.unkept(no); // the day of whoever plays; no room to save
    this.haptics = new Haptics(); this.canBuzz = !!native() || shell.has('haptic') || !!this.haptics.way;
    this.atlas = new Atlas(this);
    this.ads = new Ads({ member: () => shell.inside && this.member, hush: (on) => (on ? this.sound.ctx?.suspend().catch(() => {}) : this.hears()) });
    this.steps = new Steps(); this.strode = 0; // his legs on the glass, see walkAlone()
    this.heat = new Heat(this); // a hot phone, or one that spares the battery, where an app can tell: heat.js
    this.friend = new Friend(this); this.sheet = false; this.loading = false; // sheet: the page over a fight that does not stop; loading: a fight is being put together
    this.host = new Outside(this); // the app around the game, the server's news, consent: outside.js
    this.home = new Home(() => { if (this.ui) this.ui.strip(); });
    this.acc = null; // the training sessions online, once somebody has opened their page: see sessions()
  }
  get opt() { return this.career.s.set; }
  /** Settings in the form the fight wants them. */
  get set() { const o = this.opt; return { blood: o.blood, shake: [0, 0.5, 1][Math.round(o.shake)], aid: Math.round(o.aid), flash: o.flash, calm: o.calm, cam: Math.round(o.cam), camTurn: o.camTurn, camZoom: o.camZoom, camRise: o.camRise, camSide: Math.round(o.camSide), camLive: o.camLive }; }

  /** What is to be drawn: his choice in the options, under the step that the falls of this phone ask for. */
  get wish() { return plan(pictureOf(this.opt), { step: falls.step, low: falls.s.low }); }

  /** The gym of the zone where he is, as halls.js calls it: '' for the one at home. */
  get place() { const g = zone(this.career.s.at).gym; return g === 'casa' ? '' : g; }
  /** Keys and mouse rather than thumbs: instructions name the keys. */
  get desk() { return !this.input.glass; }

  async boot() {
    const bar = (k, i) => { $('bootbar').style.transform = `scaleX(${k})`; if (i !== undefined) $('bootline').textContent = T.loading[i]; };
    const fallen = falls.open(shell.fell); bar(0.05, 0); await this.home.open((k) => { bar(0.05 + 0.95 * k); $('bootline').textContent = T.home.fresh; }); await fallen; bar(0.05, 0);
    this.searching = this.search().catch(() => {}).then(() => { this.searching = null; });
    const fonts = Promise.all(['40px Anton', '40px "Oath Block"', '40px Ultra', '40px Punch', '500 20px "Barlow Condensed"', '700 20px "Barlow Condensed"'].map((f) => document.fonts.load(f).catch(() => 0)));
    let memo = null; try { memo = JSON.parse(localStorage.getItem(PACE)); localStorage.removeItem(PACE_OLD); } catch { /* no memory: it finds out again */ }
    if (!memo && !pictureOf(this.opt)) falls.first(navigator.deviceMemory); const { small, ...how } = this.wish; await falls.begin(how.tier, !document.hidden); const beat = () => { if (this.tick || this.mode === 'dead') return; falls.tick(); requestAnimationFrame(beat); }; beat(); // from here on it keeps its mark: what weighs comes now; and as long as nothing is drawn it hears from here whether the browser still asks for pictures
    await Promise.all([fonts, loadMasks(undefined, small)]); // the light picture has smaller skins
    bar(0.3, 1); await painted();
    try { this.stage = new Stage($('stage'), { ...how, memo, rate: rateOf(this.opt.rate) }); } catch (e) { console.error(e); return this.dead(this.refused(memo)); }
    this.scene('menu'); falls.look = () => [!this.veiled && this.stage.pacer.late() > 1, this.stage.pic]; // under a dark sheet half the pictures are left out, and nobody counts them
    this.stage.canvas.addEventListener('webglcontextlost', () => this.blind());
    this.stage.canvas.addEventListener('webglcontextrestored', () => { if (!this.ended) this.restart(); });
    addEventListener('resize', () => this.resize()); if (window.visualViewport) visualViewport.addEventListener('resize', () => this.resize());
    this.input = new Input($('play'), (c) => this.command(c), (n) => this.heard(n)); this.input.thumbs.room = (side) => { const m = this.bout ? this.bout.match : this.gym && this.gym.spar && this.gym.spar.m; return !m || room(m, side); };
    this.ui = new Ui($('ui'), this); $('ui').addEventListener('pointerdown', () => this.walked(null));
    this.hud = new Hud($('hud'), $('top'), { pause: () => this.pause() }); this.controls(); this.meter();
    if (window.ResizeObserver) new ResizeObserver(() => this.boxed()).observe(this.stage.canvas); // after the one of the pages (ui.js): the room that they leave to the scene is already the new one
    bar(0.45, 2); await painted(); if (this.unlit()) return;
    if (shaped(this.career.s.made)) await shapes().catch(() => {}); if (this.unlit()) return; // his own boxer, as he was shaped
    this.cast = new Cast(this.stage); this.cast.player(this.career.player()); const opts = { sound: this.sound, set: this.set, on: (e) => this.gymEvent(e), place: this.place };
    this.gym = new Gym(this.stage, this.cast, opts); // its walls are put up the first time somebody trains
    bar(0.6, 3); await painted(); if (this.unlit()) return;
    this.lobby = new Lobby(this.stage, this.cast, opts); this.lobby.enter(); this.lobby.show('title', { cut: true }); this.world = this.lobby;
    bar(0.8); await painted(); if (this.unlit()) return;
    await this.compile(this.lobby); if (this.unlit()) return; bar(1);
    this.sound.vol.music = this.opt.music; this.sound.vol.sfx = this.opt.sfx; this.sound.vol.amb = this.opt.amb;
    // Sound starts with the first touch, and again after a phone call or a trip to another app.
    addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat && this.mode === 'menu' && this.world && this.world === this.atlas.globe && this.atlas.root) { e.preventDefault(); this.atlas.back(); } }); // the game's own keys are off in the menus
    const wake = () => { if (!this.sound.ctx || this.sound.ctx.state !== 'running') this.hears(); };
    for (const k of ['pointerup', 'touchend', 'keydown']) addEventListener(k, wake, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.away(); else this.back(); });
    addEventListener('pagehide', () => { this.keep(); this.friend.shut(); });
    addEventListener('pageshow', () => this.glance()); addEventListener('storage', (e) => { if (!document.hidden && isSave(e.key)) this.glance(); }); // another page of this browser: see moved()
    this.mode = 'title'; this.ready = true; this.glance(); if (this.went) { this.went = null; this.suit(-1); } this.take(this.waiting);
    this.ui.title(); this.sound.music('lobby', 0.2); this.sound.prepare();
    this.tick = (t) => this.frame(t); requestAnimationFrame(this.tick);
    await painted(); if (this.unlit()) return; $('veil').classList.add('off'); falls.title(); if (this.friend.due) this.enter(); // a fight between two phones is waiting for him
    this.home.start(); this.host.start(); this.ads.warm(); if (shaped(this.career.s.made)) setTimeout(() => this.studio.portrait(), 400);
  }
  keep() { this.career.save(); const c = this.career.store.cloud; if (c) c.flush(); const P = this.stage && this.stage.pacer; if (P && P.auto && !this.stage.least) try { localStorage.setItem(PACE, JSON.stringify(falls.step ? held(P.kept, JSON.parse(localStorage.getItem(PACE)), P.top) : P.kept)); } catch { /* private mode */ } }

  // ---- the career kept on claude.ai --------------------------------------------------------
  async search() {
    const c = await openCloud((save) => this.found(save)); if (!c) return;
    const s = this.career.s, same = c.save && c.save.born === s.born && c.save.n === s.n;
    this.career.store.cloud = c;
    if (c.save && farther(s, c.save) !== s) this.found(c.save); else if (s.n && !same) c.write(JSON.stringify(s));
  }
  /** A career kept elsewhere may go farther than this one. It is taken between fights, never during one. */
  found(save) {
    if (!this.ready || !['title', 'menu'].includes(this.mode) || this.friend.active) { this.waiting = save; return; }
    if (this.mode === 'title') { this.take(save); return; }
    if (farther(this.career.s, save) !== this.career.s) { this.waiting = save; this.hub(); }
  }
  take(save) {
    this.waiting = null;
    if (!save || farther(this.career.s, save) === this.career.s) return false;
    const q = pictureOf(this.opt); this.career.adopt(save); this.suit(q); return true;
  }
  /** What is seen and heard follows the settings and the boxer of a career that has just come from somewhere else. q: the quality of the picture until now; busy: something is going on here, and he is dressed when he goes back to the pages. */
  suit(q, busy = false) {
    if (pictureOf(this.opt) !== q) this.quality(); this.stage.pacer.prefer(rateOf(this.opt.rate)); this.meter();
    for (const k of ['music', 'sfx', 'amb']) this.sound.setVolume(k, this.opt[k]);
    this.newSet(); if (this.round) Object.assign(this.round.set, this.set); this.controls(); if (busy) return; this.lobby.player(this.career.player()); this.reshaped();
  }

  // ---- the same career in another page of this browser ------------------------------------
  /** Looks whether another page has gone on with it: when this one comes back in front, when that one writes, at every touch, and before anything is written about a fight. True: it had, and he is on his way to the main page: what he has just pressed was of before, and is not done. */
  glance() { this.swept = false; return !!this.ready && this.career.follow() && this.swept; }
  /** This page has just taken the career as it is there (follow() in career.js); was: as it had it here. It is said on the main page, as soon as there is nothing to break off. A fight, an exercise and the lesson go on, and end in the career of now: he loses nothing of what he is doing. Only a fight that
   *  the career does not wait for any more as this page had left it (taken up over there, finished, given up, or with another one in its place) is over here too, and nothing is written about it. */
  moved(was) {
    const { career: c, ui, bout } = this, { s } = c, pic = (x) => JSON.stringify(mendKept(x)), how = !was.id ? 2 : was.born !== s.born ? 1 : this.went?.how || 0; this.went = { how, too: !!this.went?.too };
    if (this.kept && (pic(was.fight) !== pic(s.fight) || !c.stands(this.card))) this.gone = true; if (!this.ready || this.mode === 'dead') return;
    this.suit(pictureOf(was.set), !this.idle && this.mode !== 'title'); if (this.mode === 'corner' && this.kept) ui.lifted?.(bout.match, c.boosts(this.kept.stake)); if (this.mode === 'ko' && this.koOn === bout && !this.gone) this.koPage(!!ui.root.querySelector('[data-a="koVideo"]')); // what he can pay for now
    if (document.hidden) document.addEventListener('visibilitychange', () => this.homeward(), { once: true }); else this.swept = this.homeward();
  }
  /** Nothing is broken off by going to the main page: he is on one of the pages, or on that of a result. Not while he shapes his boxer, nor on the pages of the profile online, nor with a friend. */
  get idle() { return this.mode === 'result' || (this.mode === 'menu' && !this.ads.hushed && !this.friend.active && !this.studio.on && !this.acc?.here); }
  /** To the main page, where it is said: from a page, or out of a fight that is over (gone). Anywhere else it waits until he comes there by himself. True: he goes. */
  homeward() {
    if (this.mode === 'title') { this.went = null; return false; } // nobody has come in yet: there is nothing to say
    const ring = !!this.gone && !this.over && !!this.bout && ['intro', 'fight', 'corner', 'ko'].includes(this.mode); if (!this.went || document.hidden || !(ring || this.idle)) return false;
    if (ring) setTimeout(() => { if (!this.gone || !this.bout) return; this.paused = this.sheet = false; this.toPages(); this.hears(); }); // not from inside the ring, which may be the one that has asked
    else if (this.mode === 'result') this.toPages(); else this.hub(); return true;
  }
  /** The career has come from somewhere else, and with it perhaps another body: its shapes and its portrait. */
  reshaped() {
    if (!shaped(this.career.s.made) || shapesReady()) return this.studio.portrait();
    shapes().then(() => { if (this.mode === 'menu' || this.mode === 'title') { this.lobby.player(this.career.player()); this.studio.portrait(); } }, () => {});
  }
  /** How the body he has shaped measures on the face he has now. */
  refit() { const s = this.career.s; if (shaped(s.made) && shapesReady()) this.career.make({ ...s.made, m: measure(s.id, s.made) }); }
  quality() { const { tier, auto, top, lean } = this.wish; this.stage.lean = lean; this.stage.choose(tier, auto, top); if (this.world) this.world.arena.shadowSize(); this.dirty = true; }
  /** The kind of scene about to be shown (gym, fight, map): the picture begins as this device held it in the last one like it. */
  scene(kind) { this.sceneKind = kind; this.heat.ask(); if (this.stage.pacer.scene(kind)) this.stage.resize(true); } // not `kind`: that one is the exercise in the gym
  kindOf(w) { return w === this.lobby ? 'menu' : w === this.gym ? 'gym' : w === this.atlas.globe ? 'map' : 'fight'; }
  /** The settings that the places need to know. */
  newSet() { this.gym.set = this.lobby.set = this.set; }
  /** Nothing is missed if a picture comes late: the device may try a richer one. */
  get quiet() { return !(this.mode === 'drill' || this.mode === 'lesson' || (this.mode === 'fight' && this.bout && this.bout.match.phase === 'fight')); }

  /** The browser does not draw in three dimensions. Where the game has been drawn before (it has a memory of that, or of a fall) it is not that the phone is too old: a browser that has lost the card a few times does not give it any more until it is closed. */
  refused(memo) { return memo || falls.s.falls.length ? T.falls.no(shell.inside) : shell.inside ? T.noGlApp : T.noGl; }
  dead(text) { $('veil').classList.remove('off'); $('veil').innerHTML = `<div class="boot"><p>${text}</p></div>`; $('veil').onclick = () => shell.reload(); this.mode = 'dead'; falls.bye(false); this.sound?.ctx?.suspend().catch(() => {}); if (this.blank) this.still(); }

  /** The card that draws has gone while he is looking (behind another app it waits until he is back): on the glass there is the last picture, or more often nothing at all. The fight stops and is put by, he is told, and the game starts again by itself, as soon as the card is there again and after three seconds all the same. Against a friend nothing stops,
   *  and there are only a few seconds to go back to one's place: at once, whatever has fallen: the server does not wait for ever. Otherwise, when even the least picture has fallen it does not start again for ever: he is told how things are, and it is he who tries. */
  blind() {
    if (this.mode === 'dead' || this.blank || document.hidden) return; this.blank = true; const live = this.friend.active; falls.card(); this.ended = !live && !!falls.words?.end; if (!live) this.hold(); this.keep();
    this.dead(this.blank = this.ended ? `${T.falls.end(shell.inside)} ${T.falls.touch}` : T.falls.still(!live && !this.room?.no)); if (this.ended) return; if (live) this.restart(); else setTimeout(() => this.restart(), 3000);
  }
  /** While the game is being opened: whether the card has gone meanwhile. Then it ends here: what comes next would take the words away, and leave under them a picture that stands still, for ever if it is the least one. It may have gone while he was somewhere else, and there nobody is told: he is told now. */
  unlit() { if (this.stage.lost && !this.blank) this.blind(); return !!this.blank; }
  /** What is said of the card stays there: whatever was being put together fails now, and does not write over it. And nobody asks for his thumbs meanwhile, if he was getting up. */
  still() { this.hud?.rise(false); const v = $('veil'); v.innerHTML = `<div class="boot"><p>${this.blank}</p></div>`; v.classList.add('over'); if (this.ended) v.onclick = () => { falls.told(); this.restart(); }; }
  restart() { if (this.leaving) return; this.leaving = true; this.keep(); shell.reload(); }
  /** A kind of scene is about to be put together, and the screen is covered until it is there. */
  loads(kind) { this.mode = 'loading'; falls.scene(kind, false); }
  /** Shaders and textures are prepared while a poster covers the screen. */
  async compile(world) {
    const r = this.stage.r, scene = world.scene, cam = world.eye.cam;
    this.scene(this.kindOf(world)); world.arena.shadowSize();
    world.update(1 / 60);
    const back = world.warm ? world.warm() : reveal(scene); // what the scene shows only later is there for this picture
    r.setRenderTarget(this.stage.main);
    try { await Promise.race([r.compileAsync(scene, cam), wait(6000)]); } catch { /* compiled on first use */ }
    r.setRenderTarget(null);
    world.render();
    back(); world.render();
  }

  // ---- loop --------------------------------------------------------------------------------
  frame(now) {
    if (this.mode === 'dead' || this.blank) return;
    requestAnimationFrame(this.tick); falls.tick();
    const beat = now - this.then; this.then = now;
    const w = this.world, P = this.stage.pacer; if (document.hidden || beat <= 0 || !w) { this.last = now; return; }
    this.input.roam = !!this.round && this.mode === (this.bout ? 'fight' : 'drill') && !this.sheet; this.input.nav = (this.paused || this.sheet || !this.input.on) && !this.ui.ctl; this.input.poll(Math.min(0.1, beat / 1000));
    const still = this.paused || this.mode === 'loading' || this.ads.hushed, half = !still && this.veiled && (this.odd = !this.odd); // menus over a dark sheet: half the pictures are enough
    if (P.tick(now, !still && !half)) { if (still) { this.last = now; if (this.heat.step(now)) { this.anew = false; this.dirty = true; } if (this.dirty && this.paused) { this.dirty = false; w.render(); } } else if (this.stage.bare) w.render(); return; } // no picture on this beat: the pace stays even on a fast screen. But if the stage has just been made anew in the same box (another density, a picture chosen in the options) what was on the glass is gone, and is drawn again
    const ms = Math.max(1, now - this.last); this.last = now; // never a step back: a place takes its time from the moment in which it was entered (last), and the browser may date its next picture before that. With a tenth of a second below zero whatever follows something slowly runs away from it: the map opened with a sky of neon
    const dt = Math.min(0.1, P.smooth(ms) / 1000), began = performance.now();
    if (this.pageAt) { this.page = Math.max(0, began - this.pageAt); this.pageAt = 0; } // the browser never came back to the page between two pictures: it was busy all that time
    try {
      if (this.heat.step(now)) this.anew = false; if (this.anew && !P.still) { this.anew = false; this.stage.resize(true); w.arena.shadowSize(); } this.walkAlone(dt);
      const kind = this.bout ? 'fight' : this.kindOf(w); if (kind !== this.sceneKind) { this.scene(kind); w.arena.shadowSize(); } falls.scene(kind, true); falls.tick(ms);
      if (this.bout) this.fightFrame(dt); else if (w === this.lobby) w.update(dt); else if (w === this.atlas.globe) { w.update(dt); this.atlas.place(); } else { this.gym.update(dt); const G = this.gym.game, sp = this.gym.spar; if (G) this.hud.drillFrame(G, this.gym.cue); { const n = (G && this.gym.cue && this.gym.cue.now) || ''; this.hud.glow(n === 'guard' || this.desk ? n : ''); } this.knobs(); if (sp && (this.mode === 'lesson' || this.gym.ring)) this.deeds(sp.m); else this.input.thumbs.offer(''); this.input.thumbs.full = !!sp && !!(this.gym.ring || (sp.s && sp.s.grit)) && sp.m.ripe(); this.hud.charge(sp && !this.paused ? this.loadOf(sp.m) : 0, this.input.thumbs.keep); }
      this.sound.update(dt, this.bout && this.bout.arena.crowd ? this.bout.arena.crowd.hype || 0 : 0);
      w.render(); if (this.fpsEl) this.counted(ms);
      const work = Math.max(0, performance.now() - began), I = this.input; // what the game itself took for this picture: its sums and the orders to draw, not the time the graphics chip takes after
      if (this.bout && this.mode === 'fight') { this.stage.note(ms, { work, held: I.thumbs.fingers.size + I.eye.size > 0, scene: !!this.bout.cine || this.bout.match.phase !== 'fight', events: I.meter.n, input: I.meter.ms, page: this.page }); this.timePage(); }
      I.meter.n = 0; I.meter.ms = 0;
      if (!this.veiled && P.step(ms, this.quiet, work) === 'tier') this.anew = true; // made anew just before the next picture, because it leaves the glass empty; if the phone is hot and the gong has rung meanwhile, in the next corner. A change of scale needs nothing
      this.bad = 0;
    } catch (e) { console.error(e); if (++this.bad > 4) this.dead(T.crash); }
  }
  /** Automatic steps (steps.js): in a fight and in sparring, for whoever plays on the glass, while no finger walks. strode: how long he has gone with his own hands in this fight. Keys and controllers have legs of their own, and the other exercises say themselves what the feet do. */
  walkAlone(dt) {
    const R = this.round, H = this.input.thumbs, still = !H.go[0] && !H.go[1], on = R && this.opt.tAuto && this.input.glass && !H.stick && still && !this.paused && !this.sheet && !R.cine && this.mode === (this.bout ? 'fight' : 'drill');
    const g = on ? this.steps.step(dt, R.match) : this.steps.rest(); if (g && R && still) R.match.move(g.r, g.f); if (!still && this.bout && this.mode === 'fight') this.strode += dt;
  }
  /** Where the thumbs rest and the two buttons are, whichever way the screen is held. */
  layout() {
    const el = $('play'), w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight, p = document.createElement('i'); p.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(p);
    const s = getComputedStyle(p), px = (k) => parseFloat(s[k]) || 0, H = this.input.thumbs, o = this.opt, E = this.host.edges, edge = { right: Math.max(px('paddingRight'), E.r || 0), bottom: Math.max(px('paddingBottom'), E.b || 0), left: Math.max(px('paddingLeft'), E.l || 0), top: Math.max(px('paddingTop'), E.t || 0) }, at = rest(w, h, edge, { size: o.tKnob }); p.remove(); H.lay(w, h);
    H.knobs = knobs(w, h, edge, { size: o.tKnob, flip: H.flip }); this.hud.lay({ ...at, ...H.knobs, leg: H.leg === 'R' ? at.right : at.left, split: H.split, flip: H.flip }, o.tShade);
  }
  /** The way he plays, from the options to the fingers and to the controller. The glass is as he has set it only where he asked for that. */
  controls() {
    const o = this.opt, I = this.input, H = I.thumbs, D = I.device, mode = Math.round(o.ctrl), own = mode === 1 || mode === 3;
    I.mode = mode; I.strip = own ? o.tStrip : 0.25;
    H.reach = REACH / o.tMove; H.gain = 1 / o.tFlick; H.hold = o.tHold; H.split = own ? o.tSplit : 0.5; H.flip = own && o.tSwap; H.map = own ? parseSigns(o.tMap) : {}; H.vee = !o.tDeed;
    D.sens = o.pSens; D.dead = o.pDead; D.trig = o.pTrig; D.cam = o.pCam; D.camY = Math.round(o.pCamY); D.map = parseMap(o.pMap);
    this.layout(); this.spoken();
  }
  /** What is written on the button of the controller that does a thing: the first of these that has one. */
  key(...acts) { const I = this.input; for (const a of acts) { const i = I.device.map[a]; if (i !== undefined) return label(I.kind, i); } return ''; }
  /** What does it on the controller, for each thing Ada asks. */
  padKey(id) {
    const L = (...a) => this.key(...a), P = T.pads, two = (a, b) => (L(a) && L(b) ? `${L(a)} + ${L(b)}` : '');
    return { walk: P.left, jab: L('jab'), cross: L('cross'), hook: L('hookL'), hookR: L('hookR'), upper: two('upperMod', 'cross') || L('upperR', 'upperL'), body: two('bodyMod', 'jab') || L('bodyL', 'bodyR'), guard: L('guard'), load: L('guard'), back: L('back', 'dash'),
      right: L('dodgeR'), left: L('dodgeL'), counter: L('dodgeR'), counter2: L('cross'), special: L('dodgeR'), special2: L('special'), low: L('low', 'bodyMod'), pivot: L('dash') ? `${P.fwd} + ${L('dash')}` : L('pivotR', 'pivotL'), pivot2: L('jab') }[id] || '';
  }
  /** Advice speaks the language of what he is playing with: gestures, keys, or the buttons of his controller as they are written on it. */
  spoken() {
    const I = this.input, none = '\u0000', L = (...a) => this.key(...a) || none;
    if (this.hud) { this.hud.sign = I.padded ? L('special') : this.desk ? 'F' : ''; if (this.hud.sign === none) this.hud.sign = ''; this.hud.says = I.padded ? (id) => { const f = T.pads.tips[id], t = f ? f(L) : T.tips[id]; return t.includes(none) ? '' : t; } : this.desk ? (id) => T.tipKeys[id] || T.tips[id] : null; }
    if (this.mode === 'lesson' && this.gym && this.gym.spar && !this.paused) { const S = this.gym.spar; if (S.s && !S.ok) this.lessonShow(S.s); }
  }
  /** What the input has to say: a controller that comes or goes, a player who passes from the glass to the controller, a button that was felt. */
  heard(n) {
    const P = T.pads, I = this.input;
    if (n.pad) {
      this.toast(P[n.pad](P.names[n.kind] || P.names.pad)); this.binding = '';
      if (n.pad === 'off' && n.active) this.pause(); // nobody is left without a guard because a battery has run out
      if (this.ui.ctl) this.ui.controls(undefined, true);
    }
    if (n.by !== undefined) { this.spoken(); if (I.padOn && I.mode !== 3 && (n.by === 'pad' || n.by === 'touch') && this.input.on && !this.paused && this.ready) this.toast(P[n.by]); }
    if (n.btn !== undefined && this.ui.ctl) { const a = ACTIONS.find((x) => I.device.map[x] === n.btn); this.ui.controlShow('padtest', T.controls.seen(label(I.kind, n.btn), a ? T.controls.acts[a] : '')); }
  }
  /** The count of pictures in a corner, for whoever wants to see it: pictures a second, the slowest of the last half second, how much of the full picture is drawn. */
  meter() {
    if (!this.opt.fps) { if (this.fpsEl) this.fpsEl.remove(); this.fpsEl = null; return; }
    if (!this.fpsEl) { this.fpsEl = document.createElement('div'); this.fpsEl.id = 'fps'; this.fpsEl.setAttribute('aria-hidden', 'true'); document.body.append(this.fpsEl); this.fpsN = this.fpsT = this.fpsW = 0; }
  }
  counted(ms) { this.fpsN++; this.fpsT += ms; if (ms > this.fpsW) this.fpsW = ms; if (this.fpsT < 500) return; this.fpsEl.textContent = `${Math.round((this.fpsN * 1000) / this.fpsT)} · ${Math.round(this.fpsW)} ms · ${Math.round(this.stage.pacer.scale * 100)}%`; this.fpsN = this.fpsT = this.fpsW = 0; }
  /** The device, in a few words, from what the browser says of itself. Nothing of this leaves the device unless he copies it. */
  env() {
    const ua = navigator.userAgent, I = this.input, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), v = ua.match(/OS (\d+)[_.](\d+)/) || (ios && ua.match(/Version\/(\d+)\.(\d+)/)) || [];
    const device = /iPhone/.test(ua) ? 'iPhone' : ios ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : '';
    let gpu = ''; try { const gl = this.stage.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || ''); } catch { /* not told */ }
    return { version: VERSION, device, ios, os: v[1] ? `${v[1]}.${v[2]}` : '', where: native() || shell.inside ? 'app' : navigator.standalone || matchMedia('(display-mode: standalone)').matches ? 'home' : 'browser', gpu: gpu.slice(0, 90), screen: [screen.width, screen.height], dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100,
      hz: Math.round(1000 / this.stage.pacer.sync), aim: Math.round(1000 / this.stage.pacer.gap), rate: CHOICES.indexOf(rateOf(this.opt.rate)), faults: this.faults.last, quality: pictureOf(this.opt), ctrl: Math.round(this.opt.ctrl), pad: I.padOn ? T.pads.names[I.kind] || T.pads.names.pad : '', by: I.by };
  }
  /** How long the browser stays busy after the game has done its part of a picture (styles, layout and painting of what lies over the 3D picture, and handing
   *  the picture over to the graphics chip): a message sent now is read when it has finished. The figure goes into the fluidity report with the next picture. */
  timePage() {
    if (!this.pageCh) { try { this.pageCh = new MessageChannel(); this.pageCh.port1.onmessage = () => { if (this.pageAt) { this.page = Math.max(0, performance.now() - this.pageAt); this.pageAt = 0; } }; } catch { this.pageCh = { port2: { postMessage() {} } }; } }
    if (this.pageAt) return; this.pageAt = performance.now(); this.pageCh.port2.postMessage(0);
  }
  /** What this device does with the game, to read and to copy. */
  report() { return T.diag.text(this.stage.pulse, { ...this.env(), heat: this.heat.state, pic: this.stage.pic, fell: falls.s, eased: eased(pictureOf(this.opt), falls.s) }); }
  /** A line that says something and goes away by itself. */
  toast(text, ms = 2600) { const e = $('toast'); if (!e || !text) return; e.textContent = text; e.classList.add('on'); clearTimeout(this.toasting); this.toasting = setTimeout(() => e.classList.remove('on'), ms); }
  /** no: the last save is nowhere but in the memory of the page. He is told once, on a page where he can read it and not in a fight, with what he can do; and once when there is room again. */
  unkept(no) {
    const R = (this.room ||= { told: false, t: 0 }); R.no = no; if (R.t || no === R.told) return;
    const tell = () => { R.t = 0; if (R.no === R.told) return; if (this.mode !== 'menu' && this.mode !== 'title') { R.t = setTimeout(tell, 1000); return; } R.told = R.no; this.toast(T.money.full(R.no, shell.inside), 7000); }; R.t = setTimeout(tell, 1200);
  }
  /** A button of the controller for a thing to do: the next one pressed takes it. Asked again while waiting: the thing is left without a button. */
  bindAsk(a) {
    const I = this.input, D = I.device, done = (m) => { this.binding = ''; I.capture = null; if (m) { D.map = parseMap(printMap(m)); this.opt.pMap = same(D.map, DEFAULT) ? '' : printMap(D.map); this.career.save(); this.spoken(); } if (this.ui.ctl) this.ui.controls(undefined, true); };
    if (!I.padOn) return this.toast(T.controls.needPad);
    if (this.binding === a) return done(bind(D.map, a, -1));
    this.binding = a; I.capture = (i) => done(bind(D.map, a, i)); this.ui.controls(undefined, true);
  }
  /** The controller in the pages: from one button to the nearest in that direction; ok chooses it, back is the arrow of the page. */
  walk(d) {
    const root = this.ui.root, box = [...root.querySelectorAll('.modal')].at(-1) || root, all = [...box.querySelectorAll('button:not([disabled]), input, select, [data-a][role="button"], .page[data-a]')].filter((e) => e.getClientRects().length), cur = all.includes(this.navEl) ? this.navEl : null;
    if (d === 'back') { const b = box.querySelector('.head .icon') || box.querySelector('[data-a="resume"]') || (box !== root && box.querySelector('.btn.ghost')); if (b) b.click(); return; }
    if (d === 'ok') { if (cur) cur.click(); else if (all.length === 1) all[0].click(); else this.walked(box.querySelector('.prime, .btn.red') || all[0]); return; }
    if (!cur) return this.walked(box.querySelector('.prime, .btn.red') || all[0]);
    const side = d === 'left' || d === 'right', way = d === 'right' || d === 'down' ? 1 : -1;
    if (side && cur.type === 'range') { cur.value = +cur.value + way * (+cur.step || 0.05) * 2; cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (side && cur.tagName === 'SELECT') { const i = cur.selectedIndex + way; if (i >= 0 && i < cur.options.length) { cur.selectedIndex = i; cur.dispatchEvent(new Event('change', { bubbles: true })); } return; }
    const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2; let best = null, least = 1e9;
    for (const e of all) { if (e === cur) continue; const r = e.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, along = (side ? dx : dy) * way, off = Math.abs(side ? dy : dx); if (along < 6) continue; const cost = along + off * 2.2; if (cost < least) { least = cost; best = e; } }
    if (best) { this.walked(best); this.sound.ui('move'); }
  }
  walked(e) { if (this.navEl) this.navEl.classList.remove('navon'); this.navEl = e || null; if (e) { e.classList.add('navon'); try { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); } catch { /* gone */ } } const L = this.lobby; if (L && L.inside && this.world === L) L.dir.peek(e && e.closest('.home') && e.dataset.a in PAGES ? e.dataset.a : ''); }
  /** The canvas may have another size: the browser says so. What is made of the size is made again, the stage only where it is really another. */
  resize() {
    const c = this.stage.canvas; if (!(c.clientWidth || innerWidth) || !(c.clientHeight || innerHeight)) return; // no room at all for a moment, as in a window that is put away: what there is stays as it is, for when it comes back
    if (this.stage.resize()) { this.anew = false; if (this.world) this.world.arena.shadowSize(); /* for the level of now: one that was waiting for it has nothing left to wait for */ if (this.paused && this.round) this.round.preview(); } // a fight that stands still has nobody else who frames it
    this.layout(); this.dirty = true;
    if (this.world && this.world === this.atlas.globe) this.atlas.look(true); if (this.gym && this.world === this.gym && this.gym.name === 'hub') this.gym.pose();
  }
  /** The box of the canvas is another one, and the browser may have said it before it was true, or not at all: an iPhone that is turned has the new width when it says `resize`, and gets the height later, without a word. This comes when the page is laid out and not shown yet:
   *  nobody sees the scene with the shape of before, nor an empty glass where the picture of this beat was left out. */
  boxed() {
    const S = this.stage, c = S.canvas; if (this.mode === 'dead' || !c.clientWidth || !c.clientHeight) return; if (c.clientWidth !== S.w || c.clientHeight !== S.h) this.resize(); if (!this.tick) return; // still being opened: under the veil
    this.host.look(); this.ui.look(); this.ui.cameraDraw(); // the strip of the adverts, the room for the scene, the plan of the camera: they ask the window for its size, and at the word of the browser it may not have had it yet
    if (S.bare && this.world && this.mode !== 'loading') { this.world.render(); if (this.world === this.atlas.globe) this.atlas.place(); } // a poster covers what is being loaded; the names stay over their towns
  }
  away() {
    if (this.friend.active) { this.friend.away(true); this.input.release(); } else if (['fight', 'intro', 'drill', 'lesson'].includes(this.mode) && !this.paused) this.pause(); // against another phone nothing stops: the server is told, and waits a little
    this.keep(); if (this.sound.ctx) this.sound.ctx.suspend().catch(() => {}); falls.bye();
  }
  back() { this.last = performance.now(); falls.again(); if (this.stage?.lost) return this.blind(); this.hears(); this.friend.away(false); if (!this.glance() && this.room?.no) this.career.save(); } // he may have made room: it is tried again at once
  /** The sound goes on, if there is somebody to hear it: the end of an advertisement, or a touch, wakes nothing behind another app, in the pause or on the page of a crash. */
  hears() { if (!document.hidden && !this.paused && !this.ads.hushed && !this.host.asleep && this.mode !== 'dead') this.sound.unlock(); }

  buzz(k) {
    if (!this.opt.haptics) return;
    if (this.input.padded && this.input.rumble(k)) return; // the hands are on the controller: it is the one that shakes
    if (shell.has('haptic')) return shell.tell('app.haptic', { v: k }); const n = native(); if (n) { try { n.postMessage({ k: 'haptic', v: k }); } catch { /* not listening */ } return; }
    this.haptics.play(k);
  }

  // ---- buttons ---------------------------------------------------------------------------------
  do(a, v, el) {
    if (this.mode === 'advert' || this.ads.hushed || this.glance()) return; // nothing is pressed under an advertisement, nor on a page of a career that has gone on elsewhere
    if (this.mode === 'result' && a === 'after' && plain(this.out) && this.ads.due) return this.advert(a, v, el); // only on the way back, never before another fight
    const s = this.career.s, g = this.gym;
    if (this.binding && a !== 'bind') { this.binding = ''; this.input.capture = null; }
    if (a !== 'gong') { if (this.mode === 'menu' && this.world !== this.gym) this.sound.ui(TOUCH[a] || (el.closest('.head') ? 'back' : 'press')); else this.sound.play('press', { v: 0.45 }); }
    if (this.acc && this.acc.take(a, v, el)) return;
    if (a.startsWith('set:')) { const k = a.slice(4), was = s.set[k]; if (k === 'quality') choosePicture(s.set, +v); else s.set[k] = typeof was === 'boolean' ? v === '1' : +v; this.career.save(); this.newSet(); if (this.bout) Object.assign(this.bout.set, this.set); if (k.startsWith('cam')) { this.camera({ page: true }); this.ui.cameraDraw(); } if (k === 'quality') { falls.choose(); this.quality(); this.ui.root?.querySelector('[data-o="fell"]')?.remove(); } if (k === 'rate') this.stage.pacer.prefer(rateOf(s.set.rate)); if (k === 'haptics' && s.set.haptics) this.buzz('medium'); for (const b of el.parentNode.children) { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } if (k in CONTROLS) { this.controls(); if (k === 'ctrl' || k === 'tSwap') this.ui.controls(undefined, true); } if (k === 'fps') this.meter(); return; }
    const go = {
      gong: () => { this.sound.unlock(); if (this.lobby.busy) return; el.classList.add('go'); this.lobby.ring(() => this.enter()); },
      look: () => { this.keepName(); const d = this.draft, plain = !d.name || Object.values(T.names).includes(d.name); d.id = v; if (plain) d.name = T.names[v]; this.showDraft(); },
      guard: () => { this.keepName(); this.draft.south = v === '1'; this.showDraft(); },
      born: () => { this.keepName(); const d = this.draft; this.career.begin({ ...d, name: d.name.trim() || T.names[d.id] }); this.studio.portrait(); this.sound.play('stamp'); this.lesson(); },
      hub: () => this.hub(), fellOk: () => this.hub(), fellUndo: () => this.asWas(), life: () => { const at = el.closest('[data-page]')?.dataset.page; if (at !== 'life') this.lifeFrom = at === 'me' ? 'me' : 'career'; this.story(+v || 0); }, season: () => this.season(), seasonNew: () => { if (this.career.newSeason((Math.random() * 1e9) | 0)) { this.sound.play('stamp', { v: 0.6 }); this.buzz('success'); } this.season(); }, seasonGo: () => this.told('seasonGo', '', () => this.fight('', this.seasonCard())),
      hubNew: () => { const news = this.news || []; this.news = null; if (news.length) return this.map({ zone: 'mondo', news }); this.hub(); },
      board: () => { this.onMap = this.world === this.atlas.globe; this.from = 'board'; this.veil(true); this.ui.board(); }, boardOrHub: () => (this.from === 'division' ? this.league() : this.from === 'board' ? this.do('board') : this.from === 'map' ? this.do('mapAt', 'it-bout') : this.road()),
      foe: () => { if (!el.closest('.solid')) this.from = this.world === this.atlas.globe ? 'map' : el.closest('.division') ? 'division' : 'career'; this.veil(true); this.ui.sheet(foeById(v)); },
      map: () => this.map({}), mapAt: () => this.map({ stop: v }), mapBack: () => this.atlas.back(), zone: () => { if (this.atlas.busy) return; this.atlas.town = ''; this.atlas.go(v); this.tune(); }, stop: () => { if (!this.atlas.busy) this.atlas.go('', v); }, town: () => { if (!this.atlas.busy) this.atlas.town_(v); },
      go: () => this.told('go', v, () => this.depart(v)), camp: () => this.camp(v),
      fight: () => this.told('fight', v, () => this.fight(v)), corner: () => (this.friend.active ? this.friend.choose(v) : this.leaveCorner(v)), after: () => this.after(),
      online: () => this.live(), netHome: () => { this.friend.drop(); this.netHome(); }, netMe: () => this.friend.select(v), netCreate: () => this.friend.create(), netJoin: () => this.friend.join(), netShare: () => this.friend.share(),
      netLeave: () => this.friend.leave(), netBack: () => this.friend.show(), netAgain: () => this.friend.again(), netOut: () => this.friend.leave(), netForfeit: () => { if (!this.hasty()) this.friend.leave(); }, netStay: () => el.closest('.modal').remove(),
      career: () => this.road(), quick: () => this.freePage(), multi: () => this.post(), custom: () => { const at = el.closest('[data-page]')?.dataset.page; if (at === 'me' || at === 'home') this.ownFrom = at === 'me' ? 'me' : 'hub'; this.mirror(); }, rank: () => this.ranking(), // the entries of the main menu, with train and options
      train: () => this.wall(), pupils: () => { this.picking = !this.picking; this.ui.train(this.picking); }, pupil: () => { if (this.career.coach(v)) this.wall(true); }, book: () => { this.veil(false); this.ui.book(); },
      drill: async () => { const [k, l] = v.split(':'), page = () => this.ui.root.firstElementChild?.dataset.page, at = page(); await this.bodied(); if (page() !== at || !(await this.settle())) return; this.swap(this.athlete); if (!(await this.outside(k))) return; this.veil(false); if (g.name !== k) g.view(k, { cut: true }); this.ui.drillIntro(k, Math.min(l === undefined ? 9 : +l, this.career.top(k)), this.input.padded ? T.pads.drills[k]((...a) => this.key(...a) || '?') : this.desk ? T.drills[k].keys : ''); }, drillGo: () => this.startDrill(v),
      acc: () => this.sessions(), market: () => this.sessions('shop'),
      wear: () => { this.career.wear(v); this.sound.play('stamp', { v: 0.6 }); if (el.closest('.custom')) this.mirror(item(v).slot); else if (el.closest('.bag5')) this.ownBag(this.bagAt.tab, v); else this.locker(this.lock.slot, v); },
      guard2: () => { this.career.identity({ south: v === '1' }); this.mirror(); }, myface: () => { this.keepName(); this.career.identity({ id: v }); this.refit(); this.mirror(); setTimeout(() => this.studio.portrait(), 60); },
      maker: () => { this.keepName(); this.studio.open(); }, makeBack: () => this.studio.back(), makeTab: () => this.studio.show(+v), makePick: () => this.studio.pick(v), makeReset: () => this.studio.reset(), makeSave: () => this.studio.save(), makeDrop: () => this.studio.close(), makeStay: () => el.closest('.modal').remove(),
      rankTab: () => this.ranking(+v), rankIn: () => this.ranking(0, v), rankBoxer: () => this.boxer(v, 'rank'), post: () => this.post(v), postSend: () => this.postSend(), postOpen: () => this.postOpen(), postDrop: () => this.post(''), postEven: () => { this.even = v === '1'; this.post(); }, postReply: () => this.postSend(true), postGo: () => { if (this.guest) this.told('postGo', '', () => this.fight('', this.guestCard())); }, again: () => this.fight('', this.card.season ? this.seasonCard() : this.card),
      roster: () => this.roster(v), boxer: () => this.boxer(v), free: () => this.freePage(), freeMe: () => this.freePage({ me: v || '', ...(el.closest('.boxer') ? { side: 'career' } : {}) }), freeFoe: () => this.freePage({ foe: v }), freeSide: () => this.freeSide(v === '1' ? 'online' : 'career'), freeRounds: () => this.freePage({ rounds: [1, 3, 5][+v] || 3 }),
      freeGo: () => this.told('freeGo', '', () => this.fight('', this.freeCard())),
      combos: () => { const at = el.closest('[data-page]')?.dataset.page; if (at === 'me' || at === 'train' || at === 'shop') this.movesFrom = at; this.veil(true); if (this.series) this.ui.listAt = this.ui.keptAt; this.series = null; if (!s.told) { s.told = true; this.career.save(); } this.ui.combos(); },
      compose: () => { const i = +v, q = s.mine[i], used = s.mine.map((x) => x && x.n), n = q ? q.n : NAMES.findIndex((_, j) => !used.includes(j)); this.series = { i, n, seq: q ? q.seq.slice() : [] }; this.ui.compose(this.series); },
      cAdd: () => { const q = this.series; if (q.seq.length < MOST) q.seq.push(v); this.ui.compose(q); }, cUndo: () => { this.series.seq.pop(); this.ui.compose(this.series); },
      cName: () => { const q = this.series, used = s.mine.filter((x, j) => x && j !== q.i).map((x) => x.n); do q.n = (q.n + 1) % NAMES.length; while (used.includes(q.n)); this.ui.compose(q); },
      cSave: () => { const q = this.series, why = this.career.compose(q.i, q.seq, q.n); if (why) return this.toast(T.tech.compose.fault[why]); this.sound.play('stamp', { v: 0.5 }); this.toast(T.tech.compose.saved); this.do('combos', '', el); }, cDrop: () => { this.career.compose(this.series.i, null); this.do('combos', '', el); }, finisher: () => { if (this.career.finisher(v)) this.sound.play('stamp', { v: 0.5 }); this.ui.combos(); }, equip: () => { if (this.career.equip(...v.split(':'))) this.sound.play('stamp', { v: 0.5 }); this.ui.combos(); }, options: () => { this.hall('options'); this.veil(false); this.ui.options(); }, camPage: async () => { if (v !== 'pause') { if (!(await this.settle())) return; this.veil(false); g.view('camera', { cut: true }); } this.ui.camera(v); }, camView: () => { this.camera({ page: true, view: +v }); this.ui.camera(this.ui.camFrom); }, camReset: () => { this.camera({ page: true, reset: true }); this.ui.camera(this.ui.camFrom); }, optionsPause: () => this.ui.options('pause'), pauseBack: () => this.ui.pause(this.bout ? (this.friend.active ? 'net' : 'fight') : this.gym.ring ? 'spar' : 'drill'),
      home: () => { const h = this.home; if (h.news) h.renew(); else if (h.way === 'ask') h.ask(); else this.ui.homeSteps(); }, homeShut: () => el.closest('.modal').remove(),
      how: () => this.ui.how(v), credits: () => this.ui.credits(v), lesson: () => this.lesson(), lessonTap: () => g.lessonTap(), lessonSkip: () => this.lessonDone(), lessonHere: () => this.lesson(), known: () => { s.swipe = s.flow = s.dual = s.halves = true; s.advice = Math.max(s.advice, s.fights + 2); this.career.save(); this.do(...el.dataset.then.split('|'), el); }, heard: () => { s.told = true; this.career.save(); this.do(...el.dataset.then.split('|'), el); },
      controls: () => { if (v !== 'pause') this.veil(true); this.ui.controls(v || 'hub'); }, bind: () => this.bindAsk(v),
      diag: () => { if (v !== 'pause') this.veil(true); this.ui.diag(v || 'hub'); },
      privacy: () => { this.veil(false); this.host.privacy.page(); }, prv: () => this.host.privacy.take(v, el), notice: () => shell.url(v),
      diagCopy: async () => { const no = () => { const e = this.ui.root.querySelector('.diag'); if (e) { const r = document.createRange(); r.selectNodeContents(e); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } this.toast(T.diag.noCopy); }; if (await shell.copy(this.report())) this.toast(T.diag.copied); else no(); },
      ctlReset: () => { Object.assign(s.set, CONTROLS); this.career.save(); this.controls(); this.ui.controls(undefined, true); this.toast(T.controls.resetDone); },
      resetAsk: () => { this.asks5(); this.ui.confirm(T.options.resetAsk, T.options.resetYes, 'resetYes', T.options.resetNo, 'options', T.money.again.say(this.career.s.eco.bank > 0)); }, resetYes: () => { if (this.hasty()) return; this.career.reset(); this.create(); }, // nor is a whole career lost for the second of two quick touches
      pause: () => this.pause(), resume: () => this.resume(), quit: () => this.quit(),
    }[a] || this.doRing(v, el)[a] || this.doCareer(v, el)[a];
    if (go) go();
  }
  input_(k, v) {
    if (k === 'name') this.draft.name = v;
    if (k === 'myname') { this.career.identity({ name: v }); this.lobby.player(this.career.player()); }
    if (k === 'postCode') this.postCode = v;
    if (k.startsWith('mk:')) this.studio.slide(k.slice(3), v);
    if (k === 'netName') this.friend.typed('name', v);
    if (k === 'netCode') this.ui.friendCode(this.friend.typed('code', v), this.friend.invite);
    if (k.startsWith('cam')) { const o = this.opt, h = hand(Math.round(o.camSide), this.south); o[k] = k === 'camTurn' ? +v * h : k === 'camZoom' ? -v : +v; this.camera({ page: true }); this.ui.cameraDraw(); }
    if (k.startsWith('vol:')) { const n = k.slice(4); this.opt[n] = +v; this.sound.setVolume(n, +v); this.career.save(); }
    if (k.startsWith('ctl:')) { const n = k.slice(4); if (!(n in CONTROLS)) return; this.opt[n] = +v; this.controls(); this.ui.controlShow(n, +v); clearTimeout(this.ctlSave); this.ctlSave = setTimeout(() => this.career.save(), 500); } // not at every step of a drag
    if (k.startsWith('sign:')) { const m = parseSigns(this.opt.tMap); m[k.slice(5)] = v; this.opt.tMap = printSigns(m); this.controls(); this.career.save(); }
  }
  veil(on) { this.veiled = on; }

  // ---- places ----------------------------------------------------------------------------------------
  /** After the first gong. A phone that has forgotten the career gets a few seconds to hear about it. */
  async enter() {
    if (!this.career.started && this.searching) { this.ui.searching(); await Promise.race([this.searching, wait(6000)]); if (this.mode !== 'title') return; }
    const F = this.friend; if (F.due) return F.join(); if (F.invite && F.closed) { await Promise.race([this.host.remote.ask(), wait(2500)]); if (this.mode !== 'title') return; } // stopped, the last time that it was asked: perhaps no longer
    if (F.invite && F.offered) { this.sound.music('lobby', 0.4); return this.live(); }
    const code = F.invite, why = F.closed; F.drop(); // an invitation to a ring that is not there: it is said, once
    if (!this.career.started) { this.create(); if (code) this.toast(why || T.menu.post.bad.live); } else if (this.mail.waiting) this.post(); else if (code) this.post(code); else this.hub(); // whoever comes in with a friend's challenge finds it in front of him
  }
  create() { this.mode = 'menu'; this.veil(false); this.draft = { id: 'p_nino', name: T.names.p_nino, south: false }; this.showDraft(); this.sound.music('palestra', 0.3); }
  keepName() { const i = document.querySelector('[data-i=name]'), j = document.querySelector('[data-i=myname]'); if (i) this.draft.name = i.value; if (j) this.career.identity({ name: j.value }); }
  showDraft() { const d = this.draft; this.lobby.player({ ...this.career.player(), id: d.id, look: { ...this.career.look(), ...this.lookOf(d.id) }, south: d.south }); this.hall('create'); this.ui.create(d); }
  lookOf(id) { const was = this.career.s.id; this.career.s.id = id; const l = this.career.look(); this.career.s.id = was; return l; }
  /** The map. at: { stop, zone, news: zones just opened }. */
  async map(at) {
    const A = this.atlas; if (this.mode === 'loading') return; this.endDrill();
    if (!A.globe) { this.loads('map'); await painted(); try { this.scene('map'); A.make(); A.globe.enter(); await this.compile(A.globe); } catch (e) { console.error(e); return this.dead(T.crash); } }
    if (this.world !== A.globe) this.part();
    this.mode = 'menu'; this.veil(false); this.input.enable(false); this.hud.clear(); A.globe.enter(); this.world = A.globe; this.last = performance.now(); this.sound.audience(0); this.sound.muffle(false); A.open(at); this.tune();
  }
  /** Every zone has its own music, when he stays to look at it. */
  tune() { clearTimeout(this.tuning); this.tuning = setTimeout(() => { if (this.world !== this.atlas.globe || this.mode !== 'menu') return; const z = zone(this.atlas.zone); this.sound.music(z && z.id !== 'mondo' ? (z.id === 'italia' ? 'porto' : z.song) : 'menu', 0.3); }, 700); }
  /** From the map to a fight: first the trip. */
  async depart(id) { const p = stop(id); if (!p || this.atlas.busy || this.mode !== 'menu') return; await this.atlas.fly(p); if (this.world === this.atlas.globe && this.mode === 'menu') this.fight(id); }
  /** From the map to a gym, to stay. */
  async camp(id) { const p = stop(id); if (this.atlas.busy || this.mode !== 'menu') return; if (p.zone !== this.career.s.at) await this.atlas.fly(p); if (this.mode !== 'menu') return; this.career.travel(p.zone); if (await this.settle()) { this.gym.view('hub', { cut: true }); this.do('train'); } }
  /** Out of the place that is on the screen. */
  part() { const w = this.world; this.sound.arena(0); if (w && !this.bout) w.leave(); this.world = null; }
  /** The hall of the menus, behind a page (see PAGES in lobby.js). Whoever comes from another place walks in out of the dark. */
  hall(page, o = {}) {
    const L = this.lobby, away = this.world !== L; if (away) { this.part(); L.enter(); this.world = L; this.last = performance.now(); } this.sound.arena(page === 'title' ? 0.12 : page === 'home' || page === 'ending' || page === 'legend' ? 0.6 : 0.35); L.show(page, { cut: away, ...o });
    clearTimeout(this.posing); if (page === 'home' || page === 'career' || page === 'quick') this.posing = setTimeout(() => { if (this.mode === 'menu') this.studio.portrait(); }, 900); // he has changed something in the shop or in the wardrobe: his poster is taken here, not between a touch and the bell
  }
  /** Into the gym of the zone where he is, to train. Its walls are put up the first time: a card covers it. */
  async settle() {
    const g = this.gym, ready = g.ready(this.place), t0 = performance.now(); if (ready && this.world === g) return true;
    if (!ready) { this.loads('gym'); this.ui.going(zone(this.career.s.at)); this.hud.clear(); await painted(); }
    try {
      const other = this.world !== g; if (other) this.part(); g.move(this.place); if (other) g.enter(); this.world = g; g.player(this.athlete); g.view('hub', { cut: true });
      if (!ready) await this.compile(g);
    } catch (e) { console.error(e); this.dead(T.crash); return false; }
    if (!ready) await wait(Math.max(0, 1500 - (performance.now() - t0))); this.mode = 'menu'; this.last = performance.now(); return true;
  }
  /** An exercise that has a place of its own, outside the gym: it is put up the first time its page is opened, under a card. */
  async outside(k) {
    const g = this.gym, S = g.sceneOf(k), t0 = performance.now(); if (!S || !S.build || S.built) return true;
    this.loads('gym'); this.hud.clear(); await this.ui.wipe(); if (this.mode !== 'loading') return false; this.veil(false); this.ui.going({ id: 'italia', stops: [{ kind: 'gym', ...T.road }] }); await painted();
    try { S.build(); await painted(); g.view(k, { cut: true }); await this.compile(g); } catch (e) { console.error(e); this.dead(T.crash); return false; }
    await wait(Math.max(0, 1500 - (performance.now() - t0))); if (this.mode !== 'loading') return false; this.mode = 'menu'; this.last = performance.now(); return true;
  }
  /** The main page. A new day of the career begins here: what had been earned the day before and not taken is paid, and said. */
  async hub() {
    this.endDrill(); this.mode = 'menu'; const fell = this.career.started && falls.words, back = this.take(this.waiting) || !!this.regained, went = fell ? null : this.went; this.regained = !!fell && back; if (fell) falls.told(); else this.went = null; if (!this.career.started) { this.create(); if (went) this.toast(T.adaMoved(went.how)); return; } if (this.host.unheard) this.host.numbers(); const late = this.career.tick(); if (late) this.career.save(); if (late?.coins || late?.gems) this.toast(T.money.page.kept(late));
    this.veil(false); this.input.enable(false); this.hud.clear(); this.lobby.player(this.career.player()); this.hall('home');
    const s = this.career.s, tell = !fell && !back && !went && this.career.unsaid && !(s.lesson && !s.swipe); if (tell) { s.act = true; this.career.save(); } // once
    const got = fell || back || went || tell || (s.lesson && !s.swipe) ? null : this.career.arrears(); // she says one thing at a time: what waits is said the next time, or on the result of a fight
    const D = T.division; this.ui.hub(fell ? { fell: fell.end ? T.falls.end(shell.inside) : T.falls.told, undo: fell.undo } : back ? T.adaFound : went ? T.adaMoved(went.how, went.too) : got ? [D.found(T.pt(got.coins), got.gems ? T.gm(got.gems) : '', got.moves.map((id) => T.moves[id].name)), 'division', D.see, D.news] : '', tell); this.sound.audience(0); this.sound.muffle(false); this.sound.music('lobby', 0.4);
  }
  /** «Rimetti com’era»: the picture of before the fall. What was made when the game was opened (the skins, the least picture) is made again only by opening it again. */
  asWas() { const a = this.wish; falls.undo(); const b = this.wish; if (a.small !== b.small || a.tier < 0 !== b.tier < 0) return this.restart(); this.quality(); this.hub(); }
  /** A page of the hall: who is there, and what is seen behind it. */
  seat(page, who = this.career.player(), o) { this.mode = 'menu'; this.veil(false); this.lobby.player(who); this.hall(page, o); }
  /** The career: the next fight, and the ways into its world. */
  road() { this.endDrill(); this.seat('career'); this.ui.career(); this.sound.music('lobby', 0.55); }
  /** His book, and the seasons after the world title. */
  story(tab = 0) { this.seat('life'); this.ui.life(tab); }
  season() { this.endDrill(); this.seat('season'); this.ui.season(); this.sound.music('lobby', 0.55); }
  /** The next fight of the season, as fight() wants it. */
  seasonCard() { return { ...deal(this.career.s), me: this.career.player() }; }
  /** His own boxer, before a mirror. slot: what has just been put on. */
  mirror(slot = '') { this.seat('custom', this.career.player(), { slot }); this.ui.custom(); }
  ranking(tab = 0, weight = '') { this.rankAt = [tab, weight]; this.seat('rank'); this.ui.rank(tab, weight); }
  /** Everybody there is to meet, a zone at a time. */
  roster(z) { this.rosterZone = z ?? this.rosterZone ?? ''; this.seat('career'); this.ui.roster(this.rosterZone); }
  /** One of them, under his model. The bodies of the second wave may still be on their way: his poster meanwhile, and for good if they do not come. */
  async boxer(id, from = '') {
    const f = foeById(id); if (!f || !seen(this.career.s, id)) return; this.mode = 'menu'; this.cardAt = id; this.cardFrom = from;
    const show = () => { this.lobby.player(this.career.playAs(f.id)); this.hall('card'); this.ui.boxer(f); this.veil(false); };
    if (here(id)) return show();
    this.veil(true); this.ui.boxer(f, 'wait'); const ok = await need(id).then(() => true, () => false);
    if (this.cardAt !== id || !this.ui.root.querySelector('.boxer')) return; // another card, or another page, meanwhile
    if (ok) show(); else this.ui.boxer(f, 'late');
  }
  /** Anybody who can be met outside the career: a mate of the gym, as strong as the career is by now, or a boxer of the roster. */
  rival(id) { return MATES[id] ? mate(id, this.fair) : foeById(id); }
  /** Where he is met: his own ring or, for whoever has none, the best hall of the city that has opened its doors. */
  ringFor(f) { const mine = this.freeSel?.side === 'online' && this.acc?.ring; if (mine) return mine; const P = places(this.career.s), own = MATES[f.id] ? null : homeOf(f), city = P.filter((p) => CIRCUITS.some((c) => c.id === p.song)).at(-1); return own ? { ...own, name: P.find((p) => p.arena === own.arena)?.name || zone(f.zone || 'italia').name } : city; }
  ringOf(f) { return this.ringFor(f).name; }
  /** A fight outside the career: who stands in which corner. The mates of the gym are always there, the others once they have been beaten; never the same in both.
   *  side: whose boxers go up from the player's corner, those of the career or those of the account online (account.js); each side remembers its own (S.me, S.on: the id, '' for the player's own boxer). */
  freePage(ch = {}) {
    const S = (this.freeSel ||= { me: '', foe: '', rounds: 3, side: 'career', on: '' }), s = this.career.s, A = this.acc; S.side = ch.side || S.side; if (S.side === 'online' && !A?.state) S.side = 'career'; const on = S.side === 'online', k = on ? 'on' : 'me', mine = 'me' in ch; if (mine) S[k] = ch.me; for (const x of ['foe', 'rounds']) if (x in ch) S[x] = ch[x];
    if (S.me && !beat(s, S.me)) S.me = ''; if (S.on && !A?.has(S.on)) S.on = ''; if (S.foe && !this.known(S.foe)) S.foe = '';
    if (S[k] && S[k] === S.foe) S[mine ? 'foe' : k] = '';
    const me = this.mine, f = S.foe ? this.rival(S.foe) : null, live = !!f && (!!MATES[f.id] || here(f.id)), was = this.face, back = () => { if (this.mode === 'menu' && this.ui.root.querySelector('.quick')) this.freePage(); }; // face: who is there in flesh and blood
    if (f && !live) need(f.id).then(() => { if (this.freeSel.foe === f.id) back(); }, () => {}); // his body is still on its way: his poster meanwhile
    if (S[k] && me.key !== S[k]) need(S[k]).then(() => { if (this.freeSel[k] === S[k]) back(); }, () => {});
    this.face = live ? `${f.id} ${me.look.gloves.main} ${me.look.shorts.main}` : ''; if (this.face !== was || !this.lobby.rival) this.lobby.rival = live ? { id: f.id, look: apart(f.look || LOOKS[f.id], me.look), south: f.south } : null;
    this.seat(live ? 'quick' : 'lot', me, { again: !!live && this.face !== was }); this.ui.free(S, live, on ? { ...A.corner(S.on), foes: this.foes } : null);
  }
  /** Whoever goes up from the player's corner, with his body: the one chosen or, until it comes, the player's own boxer. */
  get mine() { const S = this.freeSel, on = S.side === 'online', id = on ? S.on : S.me, ok = id && here(id); return on ? this.acc.fighter(ok ? id : 'me') : ok ? this.career.playAs(id) : this.career.player(); }
  /** The boxers of the roster that can be met: those beaten in the career and, for whoever comes from the account online, also his own ones there. */
  get foes() { const S = this.freeSel, l = this.career.usable; return S?.side === 'online' ? [...l, ...this.acc.hired.filter((f) => !l.includes(f))] : l; }
  known(id) { return matesOf(this.career.s).includes(id) || this.foes.some((f) => f.id === id); }
  /** From one side to the other. The account may not be open yet: whoever has one gets it now. */
  async freeSide(side) {
    if (side === 'online' && !(await this.account())) return; if (this.mode === 'menu' && this.ui.root.querySelector('.quick')) this.freePage({ side });
  }
  /** How strong the others are for whoever goes up: the level of the career, or the one that the numbers of the online boxer are worth. */
  get fair() { return this.freeSel?.side === 'online' && this.acc?.state ? levelOfStats(this.mine.ten) : levelFor(this.career.s); }
  /** That fight as fight() wants it. Nothing of it reaches the career: see settled(). Nobody chosen: somebody fair, somewhere already open, and not the same as the last time. */
  freeCard() {
    const S = this.freeSel, s = this.career.s, on = S.side === 'online', me = on ? this.acc.fighter(S.on || 'me') : S.me ? this.career.playAs(S.me) : this.career.player(), f = S.foe && this.rival(S.foe);
    const c = f ? free(f, this.ringFor(f)) : { ...quick(s, (Math.random() * 1e9) | 0, { last: [this.lately, on ? S.on : S.me], here, ...(on ? { lv: this.fair } : {}) }), ...(on && this.acc.ring ? { arena: this.acc.ring.arena, song: this.acc.ring.song } : {}) }; this.lately = c.foe.id; return { ...c, me, rounds: S.rounds, back: 'quick' };
  }
  /** «Gioca con un amico»: the two ways, and a friend's boxer that has come in the post. text: what has been pasted, a boxer or the code of a live fight, that opens its page; '': nothing any more; left out: whatever is waiting. */
  post(text) {
    const l = text && this.friend.offered ? find(text) : null; if (l?.k === 'live') return this.live(l.code);
    const M = this.mail, me = this.career.player(); if (text !== undefined) { this.postCode = text; this.wrong = ''; if (!text) M.done(); else if (!M.take(text)) { M.done(); this.wrong = find(text).k; } }
    if (this.wrong === 'live' && this.friend.offered) this.wrong = ''; // the ring has opened again since then
    this.face = ''; const j = M.waiting ? M.open(this.career) : null, ok = !!j && !!j.c, other = ok && this.sent?.text !== j.text; if (other) { this.guest = rival(j.c, { mine: me.look }); this.fought = null; } this.sent = ok ? j : null; if (!ok) this.guest = null;
    const again = this.lobby.rival !== this.guest; this.lobby.rival = this.guest; this.seat('multi', me, { again }); this.ui.multi({ guest: this.guest, sent: this.sent, even: this.even ?? true, fought: this.fought, code: ok ? '' : this.postCode || '', bad: ok ? '' : j ? j.k : this.wrong || '' });
    this.lit = this.friend.offered; this.host.remote.ask(); // the owner may have stopped the live fights: heardLive()
  }
  postOpen() { const i = this.ui.root.querySelector('[data-i=postCode]'); this.post(i ? i.value : this.postCode || ''); this.sound.ui(this.guest || !this.ui.root.querySelector('.multi') ? 'open' : 'no'); }
  /** The page of the live fight. code: the one that a friend has sent. */
  live(code = '') { if (!this.friend.offered) return this.noRing(); this.postCode = this.wrong = ''; this.friend.open(code); this.host.remote.ask(); }
  /** A door that was drawn before, and now is shut: why, and back to the page of the two ways. */
  noRing() { this.toast(this.host.why); this.friend.drop(); this.netHome(); }
  /** The server has said whether the live fights are open: the two pages where one could go to them follow, unless he is already in one. */
  heardLive() {
    const F = this.friend, on = F.offered, R = this.ui.root; if (this.mode !== 'menu' || F.active) return;
    if (R.querySelector('.multi')) { if (on !== this.lit) this.post(); } else if (!on && R.querySelector('.net')) this.noRing();
  }
  /** A challenge has come in while the game was open. */
  mailed() { if (this.mode === 'menu' && this.world === this.lobby && this.career.started && !this.draft) this.post(); else this.toast(T.menu.post.busy(this.mail.who?.name || '')); }
  /** back: with the news of how it went against the boxer that had come. */
  async postSend(back = false) {
    const l = back && this.fought && this.sent ? reply(this.career, this.sent.c, this.fought) : letter(this.career);
    if ((await shell.share(l.share)) !== 'no') return;
    if (await shell.copy(l.copy)) this.toast(T.menu.post.copied); else this.ui.postCode(l.copy);
  }
  /** The fight against him, led by the computer: on even terms, until somebody chooses otherwise. The sessions that a career may have paid for count only if he wants them to. */
  guestCard() { return { ...duel(this.career, this.sent.c, { even: this.even ?? true }), back: 'multi' }; }

  // ---- lesson and exercises -------------------------------------------------------------------------
  /** The page of the gym, with whoever trains in the picture. pick: the faces are open. */
  wall(pick = false) {
    this.endDrill(); this.mode = 'menu'; this.picking = pick; const g = this.gym, me = this.athlete;
    if (this.world === g) { this.swap(me); g.view('hub', { cut: true }); } else { this.lobby.player(me); this.hall('train'); }
    this.veil(false); this.ui.train(pick); this.sound.music('palestra', 0.35);
    if (me.key !== this.career.pupil) this.bodied().then(() => { if (this.mode === 'menu' && this.ui.root.querySelector('[data-page=train]')) this.wall(this.picking); }); // his body is on its way: the player's own meanwhile
  }
  /** Whoever trains, if his body is here; the player's own boxer otherwise. */
  get athlete() { const p = this.career.trainee; return here(p.id) ? p : this.career.player(); }
  /** Another body in the gym, if it is another boxer: the same one is not dressed again. */
  swap(p) { if (!this.wears(p)) this.gym.player(p); }
  /** This boxer is the one on the scene, dressed like this. What the account puts on him has a mark (wares.js), and the career has none: going from one to the other he is dressed again. */
  wears(p) { return this.cast.is(p); }
  /** The bodies of the second wave are fetched the first time one of them trains; if they do not come, the player's own boxer trains. */
  async bodied() {
    const c = this.career, id = c.pupil; if (id === 'me' || here(id)) return; const slow = setTimeout(() => this.toast(T.pupil.wait(c.nameOf(id))), 500), ok = await need(id).then(() => true, () => false);
    clearTimeout(slow); if (!ok && c.pupil === id) { c.coach('me'); this.toast(T.pupil.late(c.nameOf(id))); }
  }
  async lesson() {
    if (!(await this.settle())) return; this.mode = 'lesson'; metrics.log('tutorial_begin'); this.veil(false); this.ui.clear(); this.hud.drill(T.lesson.title); this.hud.root.querySelector('.drillbar').hidden = true;
    const me = this.career.player(); this.gym.player(me); this.hands(); this.gym.startLesson(me, this.opt.tAuto && this.input.glass); this.input.enable(true); this.sound.music('palestra', 0.45);
  }
  /** all: she got to the end of it. Whoever leaves before keeps getting advice in the ring. */
  lessonDone(all) { this.glance(); const s = this.career.s; this.gym.stop(); s.lesson = true; if (all) { metrics.log('tutorial_complete'); s.swipe = s.flow = s.dual = s.halves = true; s.advice = Math.min(s.advice, s.fights + 1); } this.career.save(); this.hub(); }
  /** What the gestures need to know: which hand is in front, and that one walks here, see glass(). */
  hands(south = this.career.s.south) {
    const T = this.input.thumbs; T.south = south; T.full = false; T.walk = 1;
  }
  /** How much of a punch is gathered behind the gloves, to show: nothing while a dodge has an answer ready, which is another thing. */
  loadOf(m) { return m.phase === 'fight' && !(m.p.counter > 0) && !(m.p.act && m.p.act.k !== 'hit') ? m.p.load : 0; }
  /** Whoever has a career from before the gestures, from before the two buttons, or from before each half of the glass was a hand, sees them once, on paper, before the next bell. */
  told(a, v, go) {
    if (this.world === this.atlas.globe && this.atlas.busy) return go(); const s = this.career.s, new_ = this.career.news; if (!(s.swipe && s.flow && s.dual && s.halves) && !this.desk) return this.ui.news(a, v);
    if (new_.length) return this.ui.taught(a, v, new_); go(); // and the techniques that came into the game after he had won them
  }
  /** What the lesson is asking for: words, and a finger that shows it. A word for each hand: the one of the hand that is wanted. */
  lessonShow(w) {
    const L = T.lesson, S = this.gym.spar, half = S.half, desk = this.desk, bare = half && w.then === 'special' && !desk && !this.opt.tDeed; // bare: the special move without its button
    const words = (bare && L.bare) || (half && !(desk && w.alone) && L.then[w.id]) || (desk && L.desk[w.id]) || L.steps[w.id], key = !desk ? '' : this.input.padded ? (half && this.padKey(w.id + '2')) || this.padKey(w.id) : (half && L.keys[w.id + '2']) || L.keys[w.id];
    this.ui.lesson(sided(words[S.side] || words, this.input.thumbs.flip), w.tap ? w.id : ''); this.hud.ask(desk && !key ? null : bare ? [['right', 'vee']] : S.show, key);
  }
  /** The training sessions online, and the shop of that account: only with a server, and what they need comes only now. */
  async sessions(to = '') { if (!accountsUrl()) return; if (this.host.shut) return this.toast(this.host.why); if (!(await this.online())) return; if (to === 'shop') this.acc.market('open', null, 'shop'); else this.acc.show(); }
  /** What the accounts need, and the one of this phone. quiet: nobody has asked for it with a finger, and if it does not come nothing is said. */
  async online(quiet = false) { if (!accountsUrl()) return null; if (!this.acc) { let M; try { M = await import('./account.js'); } catch { if (!quiet) this.toast(T.online.errors.unreachable); return null; } this.acc ||= new M.Account(this); } return this.acc; }
  /** Whether the accounts and what goes with them, the training online and its shop, may be shown now: another switch than the one of the live fights (netcfg.js). */
  get accounts() { return this.traded && !this.host?.shut; }
  /** Whether this game has accounts and a shop online at all, also while they are shut for a while. */
  get traded() { return !!accountsUrl(); }
  /** Whether there is an account on this device: it may not have been opened yet. Also while the parts online are shut: what is paid arrives all the same, and what is his can be copied or deleted. */
  get member() { if (!accountsUrl()) return false; try { return !!this.acc?.state || !!localStorage.getItem('oath-online') || !!shell.kept('token'); } catch { return !!this.acc?.state || !!shell.kept('token'); } }
  /** The account, open: null, and why, if the server does not answer. */
  async account() { const A = await this.online(); if (!A || A.state) return A; const out = await A.hail(); if (out.error) { this.toast(T.online.errors[out.error] || T.online.errors.bad); return null; } return A; }
  /** An exercise at a level: 'bag:2'. ticket: it is one of the server's, with its seed and its boxer. */
  async startDrill(v, ticket = null) {
    const [kind, l] = String(v).split(':'); if (!DRILLS.includes(kind) || this.mode === 'loading') return; const level = ticket ? ticket.level : Math.min(+l || 0, this.career.top(kind)), I = this.input, spar = kind === 'spar'; if (this.acc) this.acc.playing = ticket; if (spar && !(await this.sparring(level, ticket))) { if (ticket) this.acc.give(ticket); return; }
    this.mode = 'drill'; this.veil(false); this.ui.clear(); this.kind = kind; this.level = level; this.mult = 1; this.hud.drill(T.drills[kind].name, { kind, level, goals: GOALS[kind][level] }); if (!spar) this.gym.start(kind, ticket || { level, seed: (Math.random() * 1e6) | 0, player: this.athlete });
    this.hands(this.gym.fa.south); I.enable(true); this.glass(this.doing);
    this.sound.music('palestra', 0.6); this.hud.big(T.drills[kind].name, `${T.level} ${level + 1}`, 1300); if (!spar) this.sound.play('bell', { at: this.gym.drill ? -this.gym.drill.t - 0.25 : 1.45, v: 0.5, room: 0.3 });
    if (spar && document.hidden) this.pause(); // he has gone away while the mate was getting ready
  }
  /** Sparring: whoever is there today gets ready behind a page with his face, and everything is drawn once before the page goes. False: it did not come to that. */
  async sparring(level, ticket = null) {
    const S = this.sound, player = ticket ? this.acc.athlete(ticket) : this.athlete, seed = ticket ? ticket.seed : (Math.random() * 1e6) | 0, id = partner(player.id, seed), f = mate(id);
    this.loads('gym'); S.ui('cut'); await this.ui.wipe(); if (this.mode !== 'loading') return false; this.ui.mate(id, f); S.play('stamp', { at: 0.12, v: 0.7 });
    const t0 = performance.now(), body = await need(id).then(() => true, () => false); if (!body) { this.dead(T.fetch); return false; } await painted();
    try { this.gym.start('spar', { level, seed, player, south: player.south, size: ticket?.size, lv: ticket ? ticket.lv : levelFor(this.career.s), look: apart(f.look, player.look) }); this.ui.progress(0.5); await painted(); await this.compile(this.gym); this.ui.progress(1); } catch (e) { console.error(e); this.dead(T.crash); return false; }
    await wait(Math.max(250, 1500 - (performance.now() - t0))); this.last = performance.now(); return true;
  }
  /** What he is doing now: the exercise, or the station of a circuit. */
  get doing() { const W = this.gym.doing; return W ? W.kind : this.kind; }
  /** What the glass is for in it: both halves of the screen, where there is no stick, or the gestures of a fight. The legs: at once where there is nothing else to do, not at all where he does not go anywhere. */
  glass(kind) { this.hud.glass(kind); this.input.thumbs.walk = kind === 'feet' ? 2 : kind === 'spar' ? 1 : 0; this.input.raw = HALVES.includes(kind) ? (side) => { if (!this.paused) this.gym.command({ k: 'punch', type: 'straight', side }); } : null; }
  endDrill() { if (this.gym.drill || this.gym.spar) this.gym.stop(); if (this.mode === 'drill') { this.mode = 'menu'; this.input.enable(false); this.input.raw = null; this.hud.clear(); } }
  /** One thing done in an exercise: a word when it is worth reading, and nothing where they come too fast to be read. */
  judged(e) {
    const h = this.hud, k = this.doing, ring = !!this.gym.ring, // in a round of sparring the ring has already said, sounded and shaken everything but the marks
      bad = e.q < 0.5, fast = HALVES.includes(k), y = this.gym.game && this.gym.game.y, up = y && y.mult > this.mult; if (y) this.mult = y.mult;
    const word = k === 'rope' && !e.q ? T.trip : e.tag === 'hit' && !LIVE.includes(k) ? T.miss : T[e.tag] || '', small = e.ms ? T.reaction(e.ms) : k === 'bag' && e.kg && e.kg >= this.gym.doing.L.heavy ? T.kilos(e.kg) : '';
    if (up) h.pop(`×${y.mult}`, 'hot', small); else if (e.quiet) return this.buzz('light'); else if (bad || (!ring && !fast && (e.tag !== 'good' || small))) h.pop(word, bad ? 'bad sm' : 'hot sm', small);
    if (ring) { /* felt already */ } else if (bad) this.buzz('heavy'); else if (fast || LIVE.includes(k)) this.buzz('light'); this.sound.target = Math.min(0.95, 0.5 + e.streak * 0.02);
  }
  /** The bell at the end: the career learns, the page tells. */
  drillOver(e) {
    if (this.acc && this.acc.playing) return this.acc.over(this.gym.game);
    const S = this.sound, k = this.kind, l = this.level, rung = !!this.gym.ring, y = this.gym.game.y, r = this.career.train({ ...e, day: today() }); if (this.went) this.went.too = true; this.host.trained(k, count(y.stars), r); this.mode = 'menu'; this.input.enable(false); this.input.raw = null; this.hud.clear(); this.gym.stop();
    if (!rung) S.play('bell', { v: 0.6, room: 0.3 }); S.target = 0.35; if (r.purse) S.play('coins', { at: 0.75, v: 0.6 }); if (r.prizes.length || r.opened) S.play('stamp', { at: 0.5 }); if (e.stars) { S.play('win', { at: 0.35, v: 0.5 }); this.buzz('success'); }
    if (r.growth?.up > 0) S.play('ready', { at: 0.9, v: 0.5 }); if (r.prizes.length) this.gym.player(this.career.trainee); this.gym.view('hub', { cut: true }); this.ui.drillEnd(k, l, y, r, e.why);
  }
  gymEvent(e) {
    const h = this.hud, S = this.sound; if (this.gym.ring && e.ev !== 'judge' && e.ev !== 'end') { S.alone = true; this.fightEvent(e); S.alone = false; return; } // sparring sounds and feels as a fight does, with nobody to cheer
    if (e.ev === 'punch' && e.move && !e.i) this.called(e); // where a special move is taught it is heard as in a fight
    if (e.ev === 'gong') { S.play('gong', { v: 1, exact: true, room: 0.35 }); this.buzz('heavy'); }
    if (e.ev === 'cut') S.ui('cut', { k: e.by ? 0.45 : 1 });
    if (e.ev === 'bank') S.ui('light', { i: e.i, n: 6 }); if (e.ev === 'bank' && e.i === 4) S.cheer(0.8);
    if (e.ev === 'contact') this.buzz(e.strong ? 'medium' : 'light');
    if (e.ev === 'lesson') this.lessonShow(e.step);
    if (e.ev === 'lessonHalf') this.lessonShow(e.step);
    if (e.ev === 'lessonOk') { h.pop(T.good, 'cool sm low'); h.ask(null); S.play('ready', { v: 0.4 }); this.buzz('success'); }
    if (e.ev === 'lessonWrong' && !(this.desk && e.why === 'drag')) { const W = T.lesson.why, y = e.why === 'half' && this.desk ? 'side' : e.why === 'vee' && !this.opt.tDeed && !this.desk ? 'bare' : e.why; h.pop((!this.desk || y === 'far' || y === 'side') && W[y] ? W[y] : T.wrong, 'bad sm low'); }
    if (e.ev === 'lessonAgain') { h.pop(T.lesson.why[e.rush && !this.desk ? 'drag' : e.why] || T.late, 'bad sm low'); this.lessonShow(e.step); this.buzz('medium'); }
    if (e.ev === 'lessonEnd') this.lessonDone(true);
    if (e.ev === 'slip' && e.who === 'p') this.buzz('success');
    if (e.ev === 'call' && e.name) h.pop(e.name, 'sm');
    if (e.ev === 'call' && e.step) h.pop(T.steps[e.step], 'sm');
    if (e.ev === 'judge') this.judged(e);
    if (e.ev === 'station') { this.input.release(); this.glass(e.kind); S.play('swish', { v: 0.4 }); } // a thumb still down belongs to the station before: it has to be lifted and put down again
    if (e.ev === 'done') { S.play('bell', { v: 0.45, room: 0.3 }); h.pop(e.clean ? T.tour.clean : T.tour.change, e.clean ? 'hot sm' : 'cool sm', e.clean ? `+${dots(e.pts)}` : ''); if (e.clean) { S.play('ready', { at: 0.1, v: 0.4 }); this.buzz('success'); } }
    if (e.ev === 'go') S.play('bell', { v: 0.45, room: 0.3 });
    if (e.ev === 'lamp' && e.lamp !== 'amber') this.buzz(e.lamp === 'green' ? 'medium' : 'heavy');
    if (e.ev === 'series' && e.of > 1) h.pop(e.name || T.series, 'hot sm', `+${dots(e.pts)}`);
    if (e.ev === 'dodged') h.pop(T.call.dodged.side, 'cool sm', `+${dots(e.pts)}`);
    if (e.ev === 'empty') h.pop(T.early, 'bad sm');
    if (e.ev === 'end') this.drillOver(e);
  }

  // ---- the fight ---------------------------------------------------------------------------------------
  /** id: a stop of the map or an opponent at home. free: a fight that somebody else has dealt instead: outside the career, see freeCard(), or of a season, see seasonCard(). back: the fight of the career that was set aside and
   *  is taken up again (s.fight, app-ring.js). There is one at a time: while it waits, every door of another one asks first what is to become of it. */
  async fight(id, free = null, back = null) {
    const p = free ? null : stop(id === 'it-title' ? '' : id), s = this.career.s, c = free || (!p ? null : back ? this.keptCard(back) : card(p, s.cup?.id === p.id ? s.cup.step : 0, levelOf(s, p))), f = c ? c.foe : p ? null : foeById(id === 'it-title' ? 'santoro' : id), S = this.sound; if (this.mode === 'loading') return;
    if (back && (!f || (free && (String(free.season) !== back.id || free.step !== back.step)))) return this.spoilt(back); if (!f) return;
    if (!back && s.fight && this.career.stake(c, f) > 0) { const who = this.keptFoe(); this.keptT = performance.now(); return who ? this.ui.kept(who) : this.spoilt(s.fight); }
    let me = free ? free.me : this.career.player(); if (back?.pic?.p) me = { ...me, south: !!back.pic.p.south }; const terms = this.terms(c, f, back);
    if (!back) { if (!free) this.career.travel(p ? p.zone : 'italia'); this.host.began(c, f); } this.card = c; this.ads.warm(); const carry = c && c.season ? c.carry : c && c.step ? s.cup?.hp ?? 1 : 1, H = CIRCUITS[f.circuit], net = c && c.net;
    this.loads('fight'); this.loading = true; this.veil(false); this.hud.clear(); this.input.enable(false); this.sound.ui('cut'); await this.ui.wipe(); if (this.mode !== 'loading') { this.loading = false; return; } this.ui.vs(me, f, c);
    // Against another phone the fight may stop being wanted while it is put together: the other one has gone. Or the card that draws has, and the game is about to start again.
    const unwanted = () => { if (this.blank) return true; if (!net || !net.dead) return false; this.loading = false; if (this.bout) this.dropBout(); this.toHall('multi'); return true; };
    S.play('stamp', { at: 0.02 }); S.play('stamp', { at: 0.22, r: 0.9 }); S.play('stamp', { at: 0.42, r: 0.75, v: 1.2 }); this.opening(c, f, back); S.muffle(false);
    const t0 = performance.now(), body = need(f.id, me.id).then(() => true, () => false); await wait(620); // the bodies of the second wave are fetched the first time one is met
    if (!(await body)) return this.dead(T.fetch);
    if (unwanted()) return;
    try {
      if (this.bout) this.dropBout(); else this.part();
      this.ui.progress(0.15); await painted();
      this.scene('fight'); // before anything is built: the arena and the boxers are made for the picture this device holds in a fight
      const aid = c ? c.arena : H.arena;
      if (!this.arena || this.arena.id !== aid) { if (this.arena) this.arena.dispose(); this.arena = new Arena(aid, this.stage); }
      this.ui.progress(0.5); await painted();
      this.arena.lights(1); this.arena.dim = 1;
      this.stage.log = null; // the figures of fluidity are those of this fight
      this.bout = new Bout({ stage: this.stage, arena: this.arena, player: me, foe: f, set: this.set, seed: (Math.random() * 1e9) | 0, ease: this.career.ease, second: this.cast.C, ...terms, ...(c ? { rounds: c.rounds, roundTime: c.time, rule: c.rule, carry } : {}), ...(net ? { match: net.match, foeLook: net.look } : free ? { foeLook: apart(f.look || LOOKS[f.id], me.look) } : {}), on: (e) => this.fightEvent(e) });
      if (back && !this.brought(back)) return this.spoilt(back);
      this.ui.progress(0.8); await painted();
      await this.compile(this.bout);
      this.ui.progress(1);
    } catch (e) { console.error(e); return this.dead(T.crash); }
    this.foe = f; this.me = me; this.bout.match.name = me.name; this.world = this.bout; this.over = false;
    await wait(Math.max(0, (back ? 1200 : 2500) - (performance.now() - t0)));
    if (unwanted()) return;
    this.loading = false; this.strode = 0; this.ui.clear(); this.mode = 'intro'; this.last = performance.now(); S.audience(1); S.target = 0.4; S.cheer(1);
    this.hands(me.south); this.hud.fight(net?.tag || me.name.split(' ')[0], f.nick, this.bout.match.rounds, me.south, c && c.rule, c && c.of > 1 ? T.map.round(c.step, c.of) : '', this.bout.match.p.finish ? [COST, FINISH.cost] : []); this.hud.root.classList.toggle('aided', this.bout.match.boosts > 0); this.hud.act.aid = () => this.aid(); this.hud.act.gaze = (q, from, end) => this.gaze(q, from, end); if (back) return this.taken(); this.hud.root.hidden = true; $('top').hidden = true;
    this.bout.intro(() => this.rung(net), this.grand); if (net?.late && net.match.phase !== 'ready') this.bout.t = 7; // he comes back to a fight that is going on: no show, the other one is waiting
    if (!this.grand) this.announce('p'); this.input.enable(true);
  }
  /** The first bell: the two of them have come in. A fight can be over before it (the other phone has gone while they were walking in): then the page of the result stays, and nobody fights under it. */
  rung(net) { if (this.over) return; this.hud.root.hidden = false; $('top').hidden = false; this.mode = 'fight'; this.input.enable(true); this.bout.fight(); if (net) this.friend.ready(); }
  dropBout() { if (this.bout) { this.bout.dispose(); this.bout = null; } this.input.raw = null; }
  /** Back in the hall, from the ring. */
  toHall(page = 'home') { this.world = null; $('top').hidden = false; this.sound.audience(0); this.sound.muffle(false); this.input.enable(false); this.hud.clear(); this.lobby.player(this.career.player()); this.hall(page); }
  /** A friendly match is over, or has been broken off: whatever was built for it is put away. */
  netDrop() { this.sheet = false; this.over = true; this.mode = 'menu'; if (!this.loading && this.bout) { this.dropBout(); this.toHall('multi'); } }
  /** Back from the live fight: to the page of the two ways, where he came from. */
  netHome() { if (!this.career.started) return this.create(); this.sound.music('lobby', 0.5); this.post(); }

  command(c) {
    if (c.k === 'nav') return this.walk(c.d);
    if (c.k === 'pause') return this.paused || this.sheet ? this.resume() : this.pause();
    if (c.k === 'cam') return this.camera(c);
    if (this.paused || this.sheet) return;
    if (this.mode === 'lesson' || this.mode === 'drill') return this.gym.command(c);
    if (!this.bout) return;
    if (this.mode === 'intro') { if (c.k === 'punch') this.bout.skip(); return; }
    if (this.mode !== 'fight') return; if (c.k === 'empty') { if (this.novice) this.hud.tip('out', 2); return; } // a swipe that does nothing: why
    const m = this.bout.match;
    if (c.k !== 'special' && c.k !== 'finish') return obey(m, c, this.bout.dyn.az);
    const a = m.p.act; if (c.k === 'finish' && !m.chance() && !(a && a.k === 'special')) return m.phase === 'fight' ? this.hud.pop(T.nospecial.finish, 'sm') : undefined; // a button for the finishing move alone never spends the grit on anything else
    if (a && a.k === 'special') m.tap('R'); else m.special();
  }

  /** What is going on between two boxers: a fight, or a round of sparring in the gym. And the stance of the one who is being led: a boxer of the roster has his own. */
  get round() { return this.bout || this.gym.ring; }
  get south() { return this.round ? this.round.match.p.south : this.career.s.south; }

  /** Moves the fight camera: { next, reset, view, turn, zoom, rise }. turn: positive = the camera goes to the right. */
  camera(c) {
    if (this.paused && !c.page) return;
    const o = this.opt, b = this.round; adjust(o, { ...c, turn: (c.turn || 0) * hand(Math.round(o.camSide), this.south) });
    this.newSet(); if (b) { Object.assign(b.set, this.set); b.steer(); }
    if (c.next || c.reset) { if (b && b.mode === 'fight' && !b.cine) { b.gameCam(); b.eye.cut(); } this.hud.view(T.camera.names[o.cam]); }
    if (this.paused && b && b.preview()) this.dirty = true;
    clearTimeout(this.camSave); this.camSave = setTimeout(() => this.career.save(), 900); // not at every step of a drag
  }

  fightFrame(dt) {
    const b = this.bout, m = b.match, S = this.sound;
    b.update(dt);
    if (this.bout !== b) return;
    const a = m.p.act, down = m.phase === 'count' && m.count && m.count.who === 'p' && !m.count.up, timing = a && a.k === 'special' && !a.tapped && (!a.beats || (a.sure && a.t > a.from)); // until it is sealed the two buttons are there, to call it off
    this.input.raw = this.mode === 'intro' ? () => b.skip() : this.over && b.mourned ? () => { if (b.hurry()) this.curtain(0, b.result.how); } : this.mode === 'fight' && (down || timing) ? (side) => { if (this.paused || this.sheet) return; m.tap(side); if (down) { S.play('tick', { v: 0.5 }); this.buzz('light'); } } : null;
    this.knobs(); if (this.mode === 'fight') { this.hud.frame(m, dt); this.hud.charge(this.loadOf(m), this.input.thumbs.keep); this.input.thumbs.full = m.ripe(); this.deeds(m); this.mark(m); this.tenth(m); this.hud.glow(this.desk && this.novice && this.set.aid && m.phase === 'fight' ? this.advise(m.f.act) : ''); if (down) this.hud.riseStep(m.count); this.coach(m, dt); }
    // The heart is heard when little health is left.
    const low = this.mode === 'fight' ? (m.phase === 'fight' ? m.p.hp < m.p.max * 0.25 : down) : this.mode === 'ko'; // and on the floor, slower, while he makes up his mind
    this.beat -= dt; if (low && this.beat < 0) { this.beat = this.mode === 'ko' ? 1.15 : 0.62 + (m.p.hp / m.p.max) * 1.4; S.play('heart', { v: this.mode === 'ko' ? 0.5 : 0.8 }); }
    if (this.mode === 'ko') this.ui.deaf(this.koDeaf());
    if (m.phase === 'fight') S.target = Math.min(1, 0.50 + (m.round === m.rounds ? 0.12 : 0) + (m.p.streak > 2 ? 0.12 : 0) + (m.f.hp < m.f.max * 0.3 || m.p.hp < m.p.max * 0.3 ? 0.20 : 0) + (m.p.grit >= 100 ? 0.08 : 0));
  }

  /** The special move that is possible now, while it is: a button for whoever plays on the glass, its name and its key for the others (the signature
   *  punch is told by the line of the grit). It is felt when it comes, more when it is the one that can end it. */
  deeds(m) {
    const glass = this.input.glass || (this.input.mode === BOTH && this.input.touchy), button = glass && this.opt.tDeed, H = this.input.thumbs, scene = this.bout ? this.mode !== 'fight' || this.bout.cine : false;
    let w = m.phase === 'fight' && !scene && !(glass && this.input.raw) ? m.offers(m.p, this.offered ? 0.15 : 0) : null; if (w && w.k === 'sign' && !button) w = null;
    const k = w ? w.k + w.id : ''; this.hud.deed(w, m.left(w), button); H.offer(button ? k : '', performance.now()); if (k === this.offered) return; this.offered = k; if (!k) return;
    if (w.k === 'finish') { this.sound.play('ready', { v: 0.7, r: 0.8 }); this.buzz('success'); } else if (w.k === 'move') { this.sound.play('tick', { v: 0.35, r: 1.5 }); this.buzz('light'); }
  }
  /** The two buttons: there while a thumb can use them, gone in every scene, while somebody counts, and for whoever plays with keys or a controller. */
  knobs() {
    const I = this.input, H = I.thumbs, S = this.gym.spar, D = this.gym.doing, m = this.bout ? this.bout.match : S && S.m, list = this.bout ? (this.mode === 'fight' && m.phase === 'fight' && !this.bout.cine && !(m.p.act && m.p.act.k === 'special' && !(m.p.act.beats && !m.p.act.sure)) ? FULL : NONE) : this.mode === 'lesson' && S ? FULL : this.mode === 'drill' ? ((D && !D.L.slip) || (S && S.over) ? NONE : BUTTONS[this.doing] || NONE) : NONE;
    const on = list.length > 0 && !I.raw && (I.glass || (I.mode === BOTH && I.touchy)), guard = on && list.includes('guard'), dodge = on && list.includes('dodge'); H.shown.guard = guard; H.shown.dodge = dodge; this.hud.offer(guard, dodge); if (!on) return;
    if (!m) { const n = D.next, slip = n && n.act === 'slip'; return this.hud.press({ way: slip && n.side === 'L' ? 'L' : 'R', held: H.held('dodge'), ready: !!slip, now: slip && n.at - D.t < 0.34 && n.at - D.t > 0.06 }); }
    const p = m.p, a = p.act, g = steer(H.go[0], H.go[1], this.bout ? this.bout.dyn.az : this.gym.dyn.az), learn = this.bout ? this.novice && this.set.aid > 0 : true;
    this.hud.press({ on: p.guardOn, low: p.guardLow, left: p.guard / p.guardMax, way: sight(m, g.r, g.f), held: H.held('dodge'), ready: p.stun <= 0 && !(isDodge(a) && a.t * a.quick < DODGE[a.k].again), now: learn && !!this.advise(m.f.act) });
  }
  /** In the first fights the edge of the screen lights up when it is time to go there: away from the glove that comes. Not for thumbs: a half that lights up
   *  says «touch here», and here that is a punch. They have the button of the dodge, which lights up in its place with the way it would go. */
  advise(a) { const left = a && a.k === 'punch' && !a.feint && !a.done ? a.hit - a.t : 9; return left < 0.46 && left > 0.06 ? (a.side === 'R' ? 'right' : 'left') : ''; }
  /** Advice about legs and dodges, for whoever is new to these gestures. */
  get novice() { return this.career.s.fights < this.career.s.advice; }
  coach(m, dt) {
    if (m.phase !== 'fight' || !this.novice || (m.p.act && m.p.act.k === 'special')) return; const h = this.hud, p = m.p;
    this.cornered = Math.abs(p.x) > 2.25 || Math.abs(p.z) > 2.25 ? (this.cornered || 0) + dt : 0;
    if (this.cornered > 1.6 && h.tip('ropes', 2)) this.cornered = -6;
    if (this.strode < 0.4 && m.round * 60 - m.time > 22 && (this.career.s.fights > 0 || m.round > 1)) h.tip('walk', 1);
  }

  fightEvent(e) {
    const h = this.hud, S = this.sound, b = this.bout || this.gym.ring, m = b.match, me = e.who === 'p', C = T.call, learn = !!this.bout && this.career.s.fights < 3, novice = !!this.bout && this.novice;
    switch (e.ev) {
      case 'faceoff': S.play('stamp', { v: 0.8 }); this.announce(this.grand ? '' : 'f'); break;
      case 'enter': this.announce(e.who); S.cheer(me ? 0.7 : 0.5); break; // a big night: his name comes with him
      case 'roar': S.cheer(1); break;
      case 'ready?': this.near(); break;
      case 'bell': this.hold();
        if (e.start) { if (this.friend.active) this.friend.bell(); S.play('bell', { room: 0.35 }); S.muffle(false); h.big(T.fight, !this.bout ? this.gym.spar.foe.nick : e.round === m.rounds && e.round > 1 ? T.last : T.round(e.round), 900, 'high bell'); if (e.round === 1 && learn) h.soon(1700, () => h.tip('slip', 1)); if (e.round === 1 && novice && !this.friend.active) h.soon(9000, () => { if (m.phase === 'fight') h.tip('pause', 1); }); } else { h.hush(); for (let i = 0; i < 3; i++) S.play('bell', { at: i * 0.27, room: 0.35 }); S.muffle(false); if (m.round < m.rounds) { this.input.release(); h.soon(1500, () => this.corner()); } }
        break;
      case 'punch': { let air = null, voice = null; const big = e.move && !e.i;
        if (e.anew) this.unsaid(e); if (big) { this.called(e); if (me && !e.anew) this.buzz('medium'); } // live, told again: it is heard again, not felt; and written only if it was of another kind
        if (me && e.again && this.swish) { try { this.swish.stop(); } catch { /* it had not been heard yet, or it is over */ } } // the punch that this one takes the place of makes no sound
        if (!e.feint) { air = S.play('whoosh', { v: (me ? 0.24 : 0.30) * (big ? 0.5 : 1), at: Math.max(0, e.hit - 0.13), pan: sideOf(e, me) * 0.15 }); if (me) this.swish = air; } // the air of the arm makes room for a call
        if (e.type !== 'straight' && Math.random() < 0.5) voice = S.play('grunt', { v: 0.16, at: Math.max(0, e.hit - 0.08), r: me ? 1.08 : 0.92 });
        if (me && big) this.stir = { n: e.n, all: [air, voice] };
        if (!me && novice && m.rule !== 'bare' && e.tell && !e.feint) { if (e.type === 'hook' && !e.pierce && h.tip('hook', 1)) break; if (e.type === 'body' && h.tip('guard', 2)) break; if (learn) h.tip(e.pierce ? 'pierce' : e.type === 'body' ? 'guard' : 'slip'); }
        break; }
      case 'dodge': S.play('swish', { v: me ? 0.30 : 0.18 }); if (e.move === 'pivot' || e.move === 'side' || e.move === 'back') S.play('squeak', { v: 0.10, at: 0.05 }); break;
      case 'loaded': if (me) { S.play('tick', { v: 0.45, r: 0.7 }); this.buzz('light'); if (novice) h.tip('load', 2); } break;
      case 'slip': if (me && e.perfect) { S.play('perfect', { v: 0.7 }); h.pop(C.dodged[e.move] || C.perfect, 'cool'); this.buzz('success'); } else if (me) this.buzz('light'); if (me && novice && !(m.p.grit >= COST && m.p.moves.length && h.tip('move', 3))) h.tip('counter', 3); break;
      case 'foot': S.play('step', { v: Math.min(0.18, 0.05 + e.v * 0.07) * (me ? 1 : 0.8), room: 0.08 }); break;
      case 'ropes': S.play('swish', { v: 0.25 + Math.min(0.3, e.speed * 0.18), r: 0.6 }); S.play('body', { v: 0.12 + Math.min(0.2, e.speed * 0.1), r: 0.7 }); if (me && e.speed > 0.9) this.buzz('light'); break;
      case 'whiff': if (me && novice && e.why === 'short' && (this.shorts = (this.shorts || 0) + 1) > 1 && h.tip('far', 3)) this.shorts = 0; break;
      case 'parry': S.play('parry', { v: 0.6, room: 0.2 }); S.play('block', { v: 0.7 }); h.pop(C.parry, me ? 'cool' : 'bad sm'); this.buzz(me ? 'success' : 'light'); break;
      case 'block': S.play('block', { v: 0.45 + Math.min(0.4, e.power * 0.03), pan: sideOf(e, !me) * 0.12 }); if (me) this.buzz('light'); else if (learn && (this.blocked = (this.blocked || 0) + 1) > 4) { this.blocked = 0; h.tip(m.f.guardLow ? 'low' : 'covered'); } break;
      case 'guardbreak': S.play('crush', { v: 0.7 }); h.pop(me ? C.guardP : C.guardF, me ? 'bad' : 'hot'); this.buzz('heavy'); break;
      case 'hit': {
        const p = e.power; if (e.beat) { this.blow(e); break; } if (e.move) { this.thumped(e); S.cheer(me ? 0.5 : 0.95); this.buzz('heavy'); h.pop(T.moves[e.move].name, me ? 'bad' : 'hot', me ? '' : T.moves[e.move].did); this.landed = e.move; break; }
        this.landed = '';
        this.thumped(e);
        if (me) { this.buzz(p > 0.5 ? 'heavy' : 'medium'); if (e.tag === 'caught') h.pop(C.caught, 'bad sm'); } else {
          if (p > 0.45) this.buzz('medium');
          if (e.combo) { h.pop(e.combo, 'hot', e.streak > 3 ? C.streak(e.streak) : ''); if (this.bout && !this.friend.active && !this.me?.online) this.career.combo(e.combo); } else if (e.tag === 'counter' && p > 0.4) h.pop(C.counter, 'hot'); else if (e.loaded && p > 0.3) h.pop(C.loaded, 'hot'); else if (e.angle && p > 0.3) h.pop(C.side, 'sm'); else if (e.streak > 0 && e.streak % 5 === 0) h.pop(C.streak(e.streak), 'sm');
        }
        if (p > 0.7 || e.combo) S.cheer(me ? 0.5 : 0.85);
        break;
      }
      case 'void': if ((this.voids = (this.voids || 0) + 1) % 3 === 1) h.pop(T.map.void, 'bad sm'); break;
      case 'stun': if (!me && this.landed) h.pop(T.moves[this.landed].name, 'hot', C.stunF); else h.pop(me ? C.stunP : C.stunF, me ? 'bad' : 'hot'); S.cheer(0.9); this.buzz('heavy'); break;
      case 'gasp': if (me) { S.play('gasp', { v: 0.6 }); h.pop(C.gasp, 'bad sm'); if (learn) h.tip('tired'); } break;
      case 'grit': if (me) { S.play('ready', { v: 0.6 }); this.buzz('success'); h.tip('grit', 3); } break;
      case 'special': h.hush(true); this.swells(e); if (e.anew !== 'special') h.pop(T.special, 'hot', me ? T.hud.tapNow : ''); if (!e.anew) this.buzz('medium'); break;
      case 'finisher': h.hush(true); this.swells(e); this.called(e, 0.6); if (e.anew !== 'finisher') h.pop(T.finishers[e.move].name, me ? 'hot' : 'bad'); if (!e.anew) this.buzz('medium'); break;
      case 'unsaid': this.unsaid(e); break; // live: a special move of mine that the server does not make begin
      case 'sealed': S.play('gong', { v: 0.35, r: 0.7, room: 0.5 }); S.muffle(true, true); S.target = 0.95; this.buzz('heavy'); break;
      case 'fizzle': S.play('swish', { v: 0.5, r: 0.7 }); if (me) h.pop(T.fizzle[e.why], 'bad sm'); break;
      case 'nospecial': if (me && (!this.shyT || performance.now() - this.shyT > 2500)) { this.shyT = performance.now(); h.pop(T.nospecial[e.why], 'bad sm'); } break;
      case 'tapped': if (me) h.pop(T.specialQ[e.quality > 0.8 ? 2 : e.quality > 0.4 ? 1 : 0], e.quality > 0.8 ? 'hot' : 'sm'); S.play(e.quality > 0.8 ? 'ready' : 'tick', { v: 0.7 }); this.buzz(e.quality > 0.8 ? 'success' : 'light'); break;
      case 'signature': S.play('gong', { v: 0.45, r: 1.3, room: 0.3 }); h.sig(e.name, e.tip); this.buzz('heavy'); break;
      case 'wall': h.pop(C.wall, 'bad'); break;
      case 'wallbreak': h.pop(C.wallbreak, 'bad'); break;
      case 'shove': S.play('swish', { v: 0.5, r: 0.7 }); h.pop(C.shove, 'sm'); break;
      case 'knockdown': h.hush(); S.play('crush', { v: 1.2, room: 0.5 }); S.cheer(1); S.muffle(true, !me); S.target = 0.25; this.buzz('heavy'); this.input.release(); this.hold(); if (me && this.sheet) this.resume(); /* live, with a page over the ring: he has to see that he is down */ if (me && m.rescue && m.rule !== 'sudden') this.reel().catch(() => {}); /* a video, in case he needs one: ready before it is asked for */ if (me) h.soon(1500, () => { if (m.phase === 'count' && !m.count.up && !m.count.tko) h.rise(true); }); break;
      case 'thud': S.play('thud', { v: 1 }); this.buzz('heavy'); h.big(C.down, '', 1000, 'high'); break; // the word lands with the body, and is gone before the count
      case 'count': S.play('tock', { v: 0.8, room: 0.4 }); h.number(e.n); break;
      case 'getup': h.rise(false); h.number(0); h.pop(C.up, 'sm'); S.cheer(0.8); break;
      case 'resume': S.muffle(false); this.hold(); break;
      case 'lost': h.hush(); this.lost(); break;
      case 'boost': S.play('swish', { v: 0.4, r: 1.4 }); S.play('ready', { v: 0.4 }); this.buzz('success'); if (this.mode === 'fight') h.pop(T.aid.got[e.id], 'cool sm'); break;
      case 'over': h.hush(); this.finish(e); break;
      case 'mind': { const M = T.mind; if (e.k === 'state') h.mind(M.state[e.v]); else if (e.k === 'read') { h.mind(M.read[e.what === 'guard' ? e.v : e.what], true); S.play('tick', { v: 0.3, r: 0.8 }); } else if (e.k === 'lost') h.mind(M.lost, true); else if (e.k === 'tired') h.mind(M.tired, true); break; }
    }
  }

  /** One blow of a finishing move. The last one has the sound of everything. */
  blow(e) {
    const S = this.sound, h = this.hud, me = e.who === 'p', n = FINISHERS[e.move].beats.length, last = e.beat === n, pan = sideOf(e, !me) * 0.12;
    S.play(e.body ? 'body' : 'heavy', { v: 0.95, pan, room: 0.25 }); this.buzz('heavy'); if (!last) S.play('grunt', { v: 0.2, r: 0.85 });
    if (e.beat === n - 1) { S.play('whoosh', { v: 0.6, r: 0.55, at: 0.5 }); if (!me) h.pop(T.finishers[e.move].name, 'hot', T.hud.tapNow); }
    if (last) { S.muffle(false); S.play('crush', { v: 1.2, room: 0.5 }); S.play('heavy', { v: 1.1, r: 0.7, room: 0.4 }); S.play('gong', { v: 0.8, exact: true, room: 0.5, at: 0.05 }); S.cheer(1); }
  }

  corner() {
    if (!this.bout || this.bout.match.phase !== 'break' || this.mode === 'corner') return; // he is there already: his line came back before the bell had been heard to the end
    this.sheet = false; this.mode = 'corner'; this.input.enable(false); this.bout.corner(); this.hud.root.hidden = true; $('top').hidden = true; this.sound.target = 0.22;
    if (this.friend.active) this.friend.corner(); else { this.ui.corner(this.bout.match, this.foe, this.kept ? this.career.boosts(this.kept.stake) : null); this.hold(); }
  }
  leaveCorner(v) { if (this.mode !== 'corner') return; this.ui.clear(); this.hud.root.hidden = false; $('top').hidden = false; this.mode = 'fight'; this.input.enable(true); this.sound.play(v === 'ice' ? 'tick' : v === 'water' ? 'swish' : 'stamp', { v: 0.7 }); this.bout.leaveCorner(v); }

  finish(r) {
    if (this.over) return; this.over = true;
    const S = this.sound, w = r.winner === 'p', b = this.bout; this.input.raw = null; this.input.enable(false); this.hud.rise(false);
    S.muffle(false); S.play('gong', { v: 0.9, exact: true, room: 0.4 }); S.play(w ? 'win' : 'lose', { at: 0.9, v: 0.8 }); S.target = w ? 0.9 : 0.15; if (w) S.cheer(1); this.buzz(w ? 'success' : 'error');
    if (r.how !== 'PUNTI') this.hud.big({ KO: 'K.O.', TKO: 'K.O.T.', TEMPO: 'Tempo!', COLPI: 'Troppi colpi', ABBANDONO: 'Abbandono', NULLO: 'Annullato' }[r.how], '', 1900, 'end'); // upright it stands below his face, that is what one looks at now
    this.twice(r); // a video for the prize of this fight is asked for now, while there is something else to look at
    const net = this.friend.active, out = net ? null : (this.out = this.settled(r)); this.sheet = false; // a friendly match leaves no mark on the career
    this.host.ended(r, out, this.card, this.foe, this.me?.key); if (!net) this.ads.fought(); if (this.filmed()) this.ads.pending = false; if (this.gone && !net) return void setTimeout(() => { this.paused = this.sheet = false; this.toPages(); });
    this.verdict = () => { if (this.bout !== b) return; this.mode = 'result'; this.input.raw = null; this.input.enable(false); this.hud.clear(); if (net) return this.friend.result(r); this.ui.result(r, out, b.match, this.foe); if (out.purse) S.play('coins', { at: 0.5, v: 0.6 }); };
    if (b.mourned) this.input.enable(true); this.curtain(b.film || 0, r.how); // a defeat is looked at for a moment longer, unless a touch says that it is enough
  }
  /** When the page of the result comes: late, for how many seconds there is something else to see before who has won. */
  curtain(late, how) { clearTimeout(this.lastT); this.lastT = setTimeout(this.verdict, (how === 'PUNTI' ? 2300 : 2900) + late * 1000); }
  /** Between the result of a fight and what comes next, now and then, an advertisement (ads.js). */
  async advert(a, v, el) { this.mode = 'advert'; await this.ads.show(); this.mode = 'result'; this.do(a, v, el); }
  /** What the career makes of a fight that is over. */
  settled(r) {
    this.glance(); const m = this.bout.match, tally = tallyOf(m), cup = this.went && this.career.s.cup;
    if (this.card?.free && this.me.online) return { free: true, online: true, win: r.winner === 'p', first: false, purse: 0, sessions: 0, zones: [], growth: null }; // the boxer of the account: this phone played it alone, so it counts for nothing, here and there
    if (this.went) this.went.too = !(r.forfeit && (this.card?.free || this.gone)); if (this.card?.free || this.gone) { const growth = r.forfeit ? null : this.career.earn(this.me.key, r, tally, this.foe, true); if (!r.forfeit) { if (!this.card?.guest) this.career.seen({ ...r, tally }); this.career.save(); } if (this.card?.guest) this.fought = r; return { free: true, win: r.winner === 'p', first: false, purse: 0, sessions: 0, zones: [], growth }; } // no purse and no record: experience all the same
    if (this.card?.season) return this.career.settleSeason(this.card, { ...r, left: m.p.hp / m.p.max, tally });
    const out = this.card ? this.career.settleStop(this.card, { ...r, left: m.p.hp / m.p.max, tally }) : this.career.settle(this.foe, { ...r, tally }); if (cup && this.card && cup.id !== this.card.stop.id) { this.career.s.cup = cup; this.career.save(); } return out; // (a cup that he has begun in another page meanwhile is not forgotten for this one)
  }
  after() {
    const o = this.out || {}, crown = o.crown || o.world || o.legend, news = o.zones || []; if (this.went && !crown) { if (this.bout) this.dropBout(); this.toHall(); return this.hub(); }
    if (o.season) { this.dropBout(); this.toHall('season'); return this.season(); }
    if (o.free) { const back = this.card?.back === 'multi' ? 'multi' : 'quick'; this.dropBout(); this.toHall(back); this.mode = 'menu'; this.sound.music('lobby', 0.5); return back === 'multi' ? this.post() : this.freePage(); } // back where the corners are chosen
    if (!crown && (o.stop || news.length)) { // back on the map, where there is something to see
      this.dropBout(); this.atlas.over = o.stop && o.win && !o.more ? o.stop.id : ''; this.world = null; $('top').hidden = false; this.mode = 'menu'; this.lobby.player(this.career.player()); return this.map(news.length ? { zone: 'mondo', news } : o.win && o.first && !o.more ? { zone: o.stop.zone } : { stop: o.stop.id });
    }
    this.news = news; this.dropBout(); this.toHall(o.legend ? 'legend' : crown ? 'ending' : 'career');
    if (crown) { this.mode = 'menu'; this.ui.ending(this.career.s.name, o.legend ? 'legend' : o.world ? 'world' : 'end'); this.sound.music('entrance', 0.9); this.sound.play('gong', { v: 0.8, exact: true, room: 0.5 }); } else if (this.waiting) this.hub(); else this.road();
  }

  // ---- pause ----------------------------------------------------------------------------------------------
  pause() {
    if (this.friend.active) { // the ring does not stop: a page over it, and the hands rest
      if (this.sheet || !this.bout || this.over || !['fight', 'intro'].includes(this.mode)) return;
      this.input.release(); this.sheet = true; this.hud.hush(); this.ui.pause('net'); if (this.input.typed) this.ui.root.querySelector('button').focus(); return;
    }
    if (this.paused || !['fight', 'intro', 'drill', 'lesson'].includes(this.mode) || (this.bout ? this.over : this.gym.game && this.gym.game.over)) return; this.input.release(); this.paused = true; this.hud.hush(); this.ui.pause(this.bout ? 'fight' : this.gym.ring ? 'spar' : 'drill'); if (this.input.typed) this.ui.root.querySelector('button').focus(); if (this.sound.ctx) this.sound.ctx.suspend().catch(() => {}); this.hold(); }
  resume() { if (this.sheet) { this.sheet = false; this.ui.clear(); this.friend.waits(); return; } if (!this.paused) return; this.paused = false; this.ui.clear(); this.last = performance.now(); this.sound.unlock(); if (this.mode === 'lesson' && this.gym.spar) { const L = this.gym.spar; if (L.s && !L.ok) this.lessonShow(L.s); } }
  quit() {
    if (this.friend.active) { this.asks5(); return this.ui.confirm(this.bout && this.bout.match.phase === 'ready' ? T.net.leaveAsk : T.net.forfeitAsk, T.net.forfeitYes, 'netForfeit', T.net.stay, 'netStay'); } // before the bell there is nothing to lose
    this.paused = false; this.sound.unlock();
    if (!this.bout) { if (this.mode === 'lesson') return this.lessonDone(); this.endDrill(); return this.hub(); }
    if (!this.over) { this.over = true; this.out = this.settled({ winner: 'f', how: 'TKO', round: this.bout.match.round, time: 0, forfeit: true }); }
    this.after();
  }
}

Object.assign(App.prototype, RingApp, CareerApp);
const app = (window.gong = new App());
addEventListener('pagehide', () => app.hold()); // the game is closed in the middle of a round: it goes on from there
// How this page ends is written down from its first moment, also while it is being opened: put away, or closed, it says goodbye. And from the list of the open apps, a call or another window he may leave without a word.
const front = () => { if (document.hidden) falls.bye(); else falls.again(); }; document.addEventListener('visibilitychange', front); addEventListener('pageshow', front); addEventListener('pagehide', () => falls.bye());
for (const k of ['blur', 'focus']) addEventListener(k, () => falls.aside(k === 'blur')); for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => falls.aside(false), true); // the window may never say that it has the fingers again (an advertisement that has been closed): a touch says it
app.boot().catch((e) => { console.error(e); app.dead(T.crash); });
