// What is seen behind each page of the menus, who does what in it, and what follows what while nobody touches anything: it cuts like the
// director of a broadcast. No graphics here: lobby.js puts it on the screen. The shots are described in palace.js, the scenes are played by acts.js and moments.js.
import { SHOTS } from './palace.js';

/** Behind each page: the shot, and the scene. */
export const PAGES = {
  title: ['title', 'gong'], home: ['home', 'camp'], career: ['career', 'road'], quick: ['quick', 'face'], lot: ['quick', 'alone'], multi: ['multi', 'duel'], train: ['train', 'bag'],
  create: ['custom', 'dress'], custom: ['custom', 'dress'], maker: ['custom', 'dress'], shop: ['shop', 'dress'], card: ['custom', 'turn'], rank: ['rank', 'belt'], ending: ['crown', 'glory'], legend: ['legacy', 'legacy'], life: ['rank', 'belt'], season: ['rank', 'belt'], options: ['options', 'empty'], market: ['market', 'dress'],
  me: ['custom', 'turn'], division: ['rank', 'belt'], cups: ['rank', 'belt'], prizes: ['rank', 'belt'], bag: ['shop', 'dress'], // the pages of pages-career.js
};
/** The page of the online shop is filmed by what is being looked at: the kind of the ware (see wares.js), given as the slot. A kind that is not here: the whole boxer, as PAGES says. */
export const SHELF = {
  gloves: ['mkHands', 'dress'], wraps: ['mkHands', 'dress'], socks: ['mkFeet', 'dress'], band: ['mkInk', 'dress'], shorts: ['mkWaist', 'dress'], style: ['mkName', 'dress'], boots: ['mkFeet', 'dress'], guard: ['mkMouth', 'dress'], hair: ['mkHead', 'dress'], beard: ['mkMouth', 'dress'], ink: ['mkInk', 'dress'],
  fighter: ['custom', 'turn'], pack: ['custom', 'turn'],
};
/** The locker room comes closer to see the small things, and what is under the waist; a whole set is seen whole. */
export const DRAWER = { socks: SHELF.socks, wraps: SHELF.wraps, guard: SHELF.guard, band: SHELF.band, shorts: SHELF.shorts, boots: SHELF.boots, pack: ['custom', 'dress'] };
/** The shot and the scene of a page. */
export const behind = (page, slot = '') => (page === 'market' && SHELF[slot]) || (page === 'shop' && DRAWER[slot]) || (page === 'maker' && slot === 'head' && ['mkHead', 'dress']) || PAGES[page] || PAGES.home;
/** Who is there and what he does. hero: the player's boxer; bare: his hands are only bandaged. ring: two gym mates spar in the ring. rival: a mate, or the boxer of
 *  a friend, is with him. ada: the coach. party: the lamps, the sparks and the crowd of an entrance. */
export const SCENES = {
  gong: { hero: 'gong' }, camp: { hero: 'idle', ring: true }, road: { hero: 'road', ring: true }, bag: { hero: 'bag', ring: true }, rope: { hero: 'rope', ring: true, bare: true }, shadow: { hero: 'shadow', ring: true, bare: true }, corner: { hero: 'corner', ada: true }, entrance: { hero: 'walk', party: 1 },
  face: { hero: 'face', rival: true }, alone: { hero: 'alone' }, duel: { hero: 'duel', rival: true }, dress: { hero: 'dress' }, turn: { hero: 'turn' }, belt: { ring: true }, glory: { hero: 'glory', party: 1 }, legacy: { hero: 'corner', ada: true, party: 1 }, empty: {},
};
/** The main page left alone: shot, scene, seconds. The boxer of the player is what one always comes back to. */
export const REEL = [
  ['home', 'camp', 14], ['bag', 'bag', 8], ['home', 'camp', 11], ['rope', 'rope', 7], ['home', 'camp', 11], ['spar', 'camp', 8],
  ['home', 'camp', 11], ['corner', 'corner', 9], ['home', 'camp', 11], ['shadow', 'shadow', 8], ['home', 'camp', 11], ['entrance', 'entrance', 9],
];
export const DOWN = 0.13, UP = 0.34; // seconds of a cut: into the dark, and out of it

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Two shots so close that whoever holds the camera takes a step instead of cutting. */
export const near = (A, B) => !!A && gap(A.at, B.at) < 2.4 && gap(A.to, B.to) < 2;
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export class Director {
  /** play(scene): puts the people of a scene in their places. land(shot, far): the picture is another one, from now. */
  constructor({ play, land }) { Object.assign(this, { play, land }); this.clear(); }
  clear() { this.page = this.shot = this.scene = this.look = ''; this.cut = null; this.reel = 0; this.left = 0; this.fade = 1; this.pace = 3.2; }

  /** The page on the screen. at once: under a card, nothing to go dark from. again: the same scene with somebody else in it. slot: what is being looked at, for the shop. */
  show(page, atOnce = false, again = false, slot = '') {
    const [shot, scene] = behind(page, slot), first = this.page === 'title' && page === 'home'; this.page = page; this.look = ''; this.rewind(); this.go(shot, scene, atOnce, first, again);
  }
  /** On the main page: the scene of the entry that has the focus, for as long as it keeps it. */
  peek(page) { if (this.page !== 'home' || this.look === page) return; this.look = page; this.rewind(); const [shot, scene] = PAGES[page] || PAGES.home; if (this.cut && this.cut.done) this.cut = null; this.go(shot, scene); }
  rewind() { this.reel = 0; this.left = REEL[0][2]; }
  /** far: the camera comes down from high up, as at the start of a broadcast. */
  go(shot, scene, atOnce = false, far = false, again = false) {
    if (!atOnce && this.cut && !this.cut.done) { Object.assign(this.cut, { shot, scene }); this.cut.again ||= again; return; } // on the way to the dark already: it only comes back somewhere else
    if (!atOnce && !again && this.shot === shot && this.scene === scene) return;
    if (!atOnce && !again && this.scene === scene && near(SHOTS[this.shot], SHOTS[shot])) { this.shot = shot; this.pace = 3.2; return; }
    this.cut = { t: 0, shot, scene, far, again: again || atOnce, done: false }; if (atOnce) { this.swap(); this.fade = 0; }
  }
  swap() { const c = this.cut; c.done = true; c.t = DOWN; if (c.again || c.scene !== this.scene) { this.scene = c.scene; this.play(c.scene); } this.shot = c.shot; this.pace = c.far ? 1.9 : 2.6; this.land(c.shot, c.far); }
  /** calm: no cuts by itself. */
  step(dt, calm = false) {
    if (this.page === 'home' && !this.look && !calm && !this.cut && (this.left -= dt) < 0) { this.reel = (this.reel + 1) % REEL.length; const [shot, scene, sec] = REEL[this.reel]; this.left = sec; this.go(shot, scene); }
    const c = this.cut; if (!c) return; c.t += dt; if (!c.done && c.t >= DOWN) this.swap();
    this.fade = c.done ? ease((c.t - DOWN) / UP) : 1 - ease(c.t / DOWN); if (c.t >= DOWN + UP) { this.cut = null; this.fade = 1; }
  }
}
