// The place of the menus: one great hall, ready for a night of boxing, where the player's boxer lives between a page and the next.
// director.js decides what is seen; here the people are put in their places, the camera finds its subject in the part of the screen that the
// page leaves free, and everything moves. palace.js is the place, acts.js and moments.js are what the people do.
import * as THREE from 'three';
import { Fighter } from './fighter.js';
import { Animator } from './anim.js';
import { CUES, Eye } from './bout.js';
import { FINISHERS } from './specials.js';
import { signOf } from './signs.js';
import { moveCall } from './app-ring.js';
import { Fx } from './fx.js';
import { ADA, LOOKS } from './looks.js';
import { gongMesh } from './props.js';
import { faceOf } from './maker-rules.js';
import { Palace, shotFor, SPOTS } from './palace.js';
import { lens, shift } from './shot.js';
import { behind, Director, SCENES } from './director.js';
import { letGo, reveal } from './stage.js';
import { ACTS } from './acts.js';
import * as M from './moments.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), PI = Math.PI;
/** The same shot from farther and higher: where the camera comes from, or goes back to. */
export const away = (S, k, up = 0) => ({ ...S, at: [S.to[0] + (S.at[0] - S.to[0]) * k, S.at[1] + up, S.to[2] + (S.at[2] - S.to[2]) * k] });
/** A place given from another one: x to its left, z in front of it. */
const beside = (o, x, z, yaw = 0) => ({ x: o.x + Math.cos(o.yaw) * x + Math.sin(o.yaw) * z, z: o.z - Math.sin(o.yaw) * x + Math.cos(o.yaw) * z, yaw: o.yaw + yaw });
/** Which way he is turned to show a drawing on his skin, from the shelf he has behind him: see INK in skin.js. */
const INKED = { waves: -0.95, compass: 0.10 };
/** What he does with his arms for a page and a slot: the trunks of the online shop have their drawing on the side, where hands on the belt would cover it. */
const AS = { socks: 'boots', band: 'ink' }; // shown like a boot, or like a drawing on the skin
const pose = (page, slot) => (page === 'market' && slot === 'shorts' ? 'trunks' : AS[slot] || slot);
const MATES = ['p_malik', 'p_rocco', 'p_kenji', 'p_nino'], RING = { x: 0.3, y: 1.4, z: 0.5 }, GONG = { stand: beside(SPOTS.gong, -0.46, 0.80, PI - 0.30), mark: beside(SPOTS.gong, -0.10, 0.06) };
/** What the two in the ring wear: the colours of the house, one corner each. */
const KIT = [
  { gloves: { main: '#7d0f1c', palm: '#4a0810', strap: '#f1ece2', trim: '#f1ece2', stitch: '#f1ece2', rough: 0.36 }, shorts: { art: 'royal', main: '#7d0f1c', side: '#f1ece2', trim: '#f1ece2', band: '#f1ece2', text: '#7d0f1c', name: 'OATH', rough: 0.45 }, boots: { main: '#f1ece2', trim: '#7d0f1c', accent: '#7d0f1c', lace: '#7d0f1c', sole: '#c9973a' } },
  { gloves: { main: '#15131a', palm: '#0d0c10', strap: '#c9973a', trim: '#c9973a', stitch: '#c9973a', rough: 0.34 }, shorts: { art: 'royal', main: '#141216', side: '#c9973a', trim: '#c9973a', band: '#c9973a', text: '#141216', name: 'OATH', rough: 0.4 }, boots: { main: '#141418', trim: '#c9973a', accent: '#c9973a', lace: '#c9973a', sole: '#7a1022' } },
];
/** The lamps go from one shot to the next as the camera does: every number a step nearer. */
function blend(L, G, k) { for (const n in L) if (!(n in G)) delete L[n]; for (const n in G) { const g = G[n], l = L[n]; if (typeof g === 'number') L[n] = typeof l === 'number' ? l + (g - l) * k : g; else if (Array.isArray(l) && l.length === g.length) for (let i = 0; i < g.length; i++) l[i] += (g[i] - l[i]) * k; else L[n] = [...g]; } return L; }

export class Lobby {
  constructor(stage, cast, { sound, set, on } = {}) {
    Object.assign(this, { stage, cast, sound, set, on: on || (() => {}) });
    this.scene = new THREE.Scene(); this.palace = new Palace(stage); this.eye = new Eye(stage.aspect); this.fx = new Fx(this.scene, { blood: false, tier: stage.own }); this.fx.plain = true;
    this.gong = gongMesh(); this.gong.position.set(0, SPOTS.gong.y, 0); this.palace.hang.add(this.gong); this.palace.onbank = (i) => this.on({ ev: 'bank', i });
    this.free = [0, 0, 1, 1]; this.slot = ''; this.shot = null; this.t = 0; this.stopT = 0; this.timers = []; this.busy = false; this.shape = 0;
    this.dir = new Director({ play: (scene) => this.play(scene), land: (name, far) => { if (this.t > 0.3) this.on({ ev: 'cut', by: this.dir.page === 'home' && this.dir.reel > 0 }); this.shot = this.view(name); this.from = far ? away(this.shot, 1.75, 0.95) : away(this.shot, 1.07, 0.02); this.shotT = 0; } });
    this.from = null; this.slow = 0; this.shotT = 0; this.live = { light: {} }; this.sx = this.sy = 0; this.spin = 0; this.held = false; this.swing = this.swingV = this.hum = 0; this.rigs = [];
    this.hero = { get fighter() { return cast.A; }, get animator() { return cast.a; } }; this.coach = { fighter: cast.C, animator: cast.b }; this.mates = [];
    this.ear = { play: (name, { v = 1, r = 1, at, room = 0.3 } = {}) => this.hear(name, v, r, at, room) };
    this.playing = []; this.lead = null; this.rival = null; this.guest = null; // rival: who is in front of him on the page of the friends, { id, look, south }; nobody: a mate of the gym
  }
  get arena() { return this.palace.arena; }
  later(t, f) { this.timers.push({ t, f }); }
  /** The shot for this screen. on: its heights are counted from that joint of whoever is on show (from his head, for the pictures of a face): the shortest and the tallest are framed the same. */
  view(name) { const S = shotFor(name, this.stage.aspect); if (!S.on) return S; const y = this.cast.A.J[S.on].y; return { ...S, at: [S.at[0], S.at[1] + y, S.at[2]], to: [S.to[0], S.to[1] + y, S.to[2]] }; }
  /** A sound of the scene, from where it happens to where the camera is. at: a point; nothing: here. */
  hear(name, v, r, at, room) {
    if (!this.sound) return; let pan = 0; if (at && at.isVector3) { const p = t2.copy(at).applyMatrix4(this.eye.cam.matrixWorldInverse), d = p.length() || 1; pan = Math.max(-0.7, Math.min(0.7, p.x / d)); v *= Math.min(1, 3.2 / d) ** 1.4; room += Math.min(0.3, d * 0.03); } if (v > 0.012) this.sound.play(name, { v: v * 0.6 * this.dir.fade, r, pan, room });
  }

  // ---- who is here ------------------------------------------------------------------------------------
  /** Dresses the player's boxer. Another body starts again what the one before was doing. */
  /** His own boxer, taking shape: the new body goes to the place of the old one, and stays turned the way he was. */
  reshape(p) { const spin = this.spin; if (!this.cast.reshape(p)) return; this.name = ''; if (this.inside && this.dir.scene) { this.play(this.dir.scene); this.spin = spin; } }
  player(p) { const other = this.cast.player(p); this.fx.setColors(p.look.gloves.main, ADA.gloves.palm); if (other) this.name = ''; if (other && this.inside && this.dir.scene) this.play(this.dir.scene); }
  /** The two who spar in the ring: never with the face of the player's own boxer. */
  pair() {
    const ids = MATES.filter((id) => id !== faceOf(this.cast.A.id)).slice(0, 2); if (ids.every((id, i) => this.mates[i]?.fighter.id === id)) return this.mates;
    ids.forEach((id, i) => { const old = this.mates[i]; if (old?.fighter.id === id) return; if (old) { old.fighter.group.removeFromParent(); old.fighter.dispose(); } const f = new Fighter(id, { ...LOOKS[id], ...KIT[i] }, { level: 0, hairLayers: 3, far: true }); this.mates[i] = { fighter: f, animator: new Animator(f, { seed: 5 + i }) }; });
    return this.mates;
  }
  /** Whoever is in the other corner. */
  other() {
    const r = this.rival, g = this.guest; if (!r) return this.pair()[0]; if (g && g.of === r) return g; if (g) { g.fighter.group.removeFromParent(); g.fighter.dispose(); }
    const f = new Fighter(r.id, r.look, { level: 0, hairLayers: 3 }); return (this.guest = { of: r, fighter: f, animator: new Animator(f, { south: !!r.south, seed: 9 }) });
  }
  enter() { this.inside = true; this.dir.clear(); this.palace.enter(this.scene); this.scene.add(this.cast.A.group); }
  leave() { this.end(); this.palace.leave(); if (this.stage.lean) for (const m of [this.cast.A, ...this.mates.map((o) => o.fighter), this.guest?.fighter]) if (m) letGo(m.group); this.inside = false; this.dir.clear(); this.cast.A.hands('gloves'); this.stage.fx.fade = 1; this.stage.fx.soft = 0; this.clearStage(); }
  clearStage() { const C = this.cast; this.scene.remove(C.C.group, C.bag, C.rope.mesh); for (const m of [...this.mates, this.guest]) if (m) this.scene.remove(m.fighter.group); }
  /** Under a card: all that this place will ever show is drawn once. Returns what puts everything back. */
  warm() {
    const C = this.cast, all = [C.C.group, C.bag, C.rope.mesh, ...this.pair().map((m) => m.fighter.group)], out = all.filter((o) => o.parent !== this.scene); this.scene.add(...out); C.A.hands('wraps'); const back = reveal(this.scene);
    return () => { back(); C.A.hands(SCENES[this.what]?.bare || (this.bare && this.what === 'dress') ? 'wraps' : 'gloves'); this.scene.remove(...out); };
  }

  // ---- what is seen --------------------------------------------------------------------------------------
  get page() { return this.dir.page; } get what() { return this.dir.scene; }
  /** The scene of a page. cut: at once, under a card; else the camera glides there, or goes through the dark when the scene is another. slot: what to look at on him. */
  show(page, { cut = false, slot = '', again = false } = {}) {
    this.slot = slot; this.slow = 0; const L = this.lead, bare = (page === 'market' || page === 'shop' || page === 'custom') && slot === 'wraps'; if (L && L.show && page !== 'lot') { L.show(pose(page, slot)); this.spin = this.dirSpin(page); if (this.what === 'dress' && behind(page, slot)[1] === 'dress') this.cast.A.hands(bare ? 'wraps' : 'gloves'); }
    this.bare = bare; this.dir.show(page, cut, again, slot);
  }
  /** What was going on is over, and the player's boxer is there again: on some pages of the hall he is not (play), and in the next place, the camera or the lesson, one saw nobody. */
  end() { for (const a of this.playing) a.end(); this.playing.length = 0; this.lead = null; this.timers.length = 0; this.busy = false; this.cast.A.group.visible = true; }
  /** How he stands on the turntable for what is being looked at: three quarters; for a drawing on his skin, the side it is on. */
  dirSpin(page = this.dir.page) { const ink = this.slot === 'ink' && this.cast.A.look.ink; return SPOTS.turn.yaw + (ink ? INKED[ink] ?? 0.34 : this.slot === 'style' || this.slot === 'head' ? 0.12 : page === 'market' && this.slot === 'shorts' ? 0.80 : 0.34); }
  /** On the shelf of the online shop: a finishing move of the player's boxer, thrown at nobody, before anybody pays for it. False: not now. */
  finale(id) {
    const F = FINISHERS[id], old = this.lead; if (!F || this.what !== 'dress' || !(old instanceof M.Dress || old instanceof M.Finale)) return false; this.timers.length = 0; // the sounds of one that is being watched again
    const spot = { ...SPOTS.turn, yaw: SPOTS.turn.yaw + 0.55 }; this.takes(null); this.cast.A.hands('gloves'); this.spin = spot.yaw; // a little from the side: that is how far an arm goes
    this.shot = away(this.view(this.name), 1.6); // and from farther, with room for both arms
    this.lead = new M.Finale({ A: this.hero, spot, fx: this.fx, sound: this.ear, seed: this.seed, id, move: F, on: (n, i) => { if (n === 'beat') this.blow(id, F, i); } }); this.playing.push(this.lead); this.lead.start();
    for (const [n, up, v, at = 0] of (CUES[id] || [])[0] || []) this.later(at, () => this.hear(n, v, 2 ** (up / 12))); this.hear('power', 0.4, 1); this.hear(moveCall(id)[0], 0.13, 1); return true; // the call under it, as low against it as in the ring
  }
  /** One blow of it lands on the air: its sound, and a flash where the glove is. */
  blow(id, F, i) {
    const q = F.beats[i - 1], last = i === F.beats.length, A = this.cast.A, south = !!this.lead?.r.south, side = (q.hand === 'lead') === south ? 'R' : 'L';
    this.hear(last ? 'heavy' : q.type === 'body' ? 'body' : 'jab', last ? 1 : 0.7, 1); for (const [n, up, v, at = 0] of (CUES[id] || [])[i] || []) this.later(at, () => this.hear(n, v, 2 ** (up / 12)));
    const at = A.rig.anchor['fist' + side]; this.fx.impact(t1.copy(at), t2.set(Math.sin(this.spin), 0.1, Math.cos(this.spin)), last ? 0.9 : 0.45, { special: last });
    if (last) this.fx.sign(signOf(id), t1, t2, side, at.clone(), !!this.set?.calm || !this.stage.tier); // the one that it leaves in the ring
  }
  /** Whoever stands there stops; what: who takes the place, if anybody. */
  takes(what) { const L = this.lead; if (L) { L.end(); const i = this.playing.indexOf(L); if (i >= 0) this.playing.splice(i, 1); } this.lead = what; if (what) { this.playing.push(what); what.start(); } }

  /** Sets the scene: whoever was doing something stops, and each one goes to his place. */
  play(what) {
    this.end(); const S = SCENES[what], C = this.cast; this.clearStage(); C.A.group.visible = !!S.hero; C.A.hands(S.bare || (this.bare && what === 'dress') ? 'wraps' : 'gloves'); this.seed = (this.seed || 0) + 1;
    if (S.hero) { this.lead = this.act(S.hero, S.rival ? this.other() : S.ada ? this.coach : null); this.playing.push(this.lead); }
    if (S.hero === 'gong') this.palace.wake(0); else if (this.palace.front < 0 && this.palace.dawn < 0) this.palace.wake(1, true); // the hall is dark for the title only
    if (S.hero === 'bag') this.scene.add(C.bag); if (S.hero === 'rope') this.scene.add(C.rope.mesh); if (S.ada) this.scene.add(C.C.group); if (S.rival) this.scene.add(this.other().fighter.group);
    if (S.ring) { const [a, b] = this.pair(); this.scene.add(a.fighter.group, b.fighter.group); this.playing.push(new M.Spar({ A: b, B: a, spot: SPOTS.spar, fx: this.fx, sound: this.ear, on: (n, d) => this.on({ ev: 'far', n, d }), seed: this.seed + 3 })); }
    if (S.party) this.palace.party(S.party); this.spin = what === 'alone' ? this.lead.spot.yaw : this.dirSpin() + (what === 'turn' ? 0.5 : 0); this.held = false;
    this.rigs.length = 0; if (S.hero) this.rigs.push(C.A.rig); if (S.rival) this.rigs.push(this.other().fighter.rig); if (S.ring) this.rigs.push(...this.mates.map((m) => m.fighter.rig)); if (S.ada) this.rigs.push(C.C.rig);
    for (const a of this.playing) a.start();
  }
  act(name, B) {
    const S = SPOTS, C = this.cast, o = (spot, more) => ({ A: this.hero, B, spot, props: { bag: C.bag, rope: C.rope }, fx: this.fx, sound: this.ear, on: (n, d) => this.on({ ev: 'act', n, d }), ring: RING, seed: this.seed, ...more });
    switch (name) {
      case 'gong': return new M.Strike(o(GONG.stand)); case 'idle': return new ACTS.idle(o(S.hero)); case 'road': return new M.Road(o(S.road)); case 'shadow': return new ACTS.shadow(o(S.shadow)); case 'corner': return new M.Corner(o(S.corner, { rise: 6.6 }));
      case 'bag': C.bag.position.set(S.bag.pivot.x, S.bag.pivot.y, S.bag.pivot.z); return new ACTS.bag(o({ x: S.bag.x, z: S.bag.z, yaw: S.bag.yaw })); case 'rope': return new ACTS.rope(o(S.rope));
      case 'walk': return new ACTS.walk(o({ from: { x: 0, z: -14.2 }, to: { x: 0, z: -8.5 } }, { rolling: true, finish: 'roar' })); case 'face': return new M.Face(o(S.face)); case 'duel': return new M.Spar(o(S.duel)); case 'alone': return new M.Dress(o({ x: 0, z: -0.95, yaw: 0.22 }, { slot: 'gloves' })); case 'glory': return new M.Glory(o(S.hero)); default: return new M.Dress(o(S.turn, { slot: pose(this.dir.page, this.slot) }));
    }
  }

  /** Where on the screen the page leaves room: the corners of a box, in fractions of the screen from its top left. */
  frame(x0, y0, x1, y1) { this.free = [x0, y0, Math.max(x1, x0 + 0.08), Math.max(y1, y0 + 0.08)]; }
  /** A finger turns him round; let go, and he goes on by himself. */
  turn(d, held = true) { this.spin += d; this.held = held; }

  // ---- the gong ---------------------------------------------------------------------------------------------
  /** Title: he strikes the gong, the hall wakes up, then `done`. */
  ring(done) {
    if (this.what !== 'gong' || this.busy) return; this.busy = true; const g = GONG.mark, at = t1.set(g.x, 1.47, g.z).clone(); let hit = false;
    const bang = () => {
      if (hit) return; hit = true; this.swingV -= 2.6; this.hum = 1; this.eye.shake(0.55); this.fx.impact(at, t2.set(0, 0.2, 1), 0.9, { special: true }); this.stopT = 0.09; this.palace.wake(1); this.on({ ev: 'gong' });
      this.shot = away(this.view('title'), 1.4, 0.35); this.slow = 1.5; this.later(1.05, () => { this.busy = false; if (done) done(); });
    };
    this.lead.on = (n) => { if (n === 'gong') bang(); }; this.lead.hit(at); this.later(0.7, bang); // whatever happens to the punch, the menu opens
  }

  // ---- every picture --------------------------------------------------------------------------------------
  update(real) {
    let dt = Math.min(real, 0.05); if (this.stopT > 0) { this.stopT -= dt; dt *= 0.08; }
    this.t += dt; const calm = !!(this.set && this.set.calm);
    if (this.timers.length) { for (const x of this.timers) x.t -= dt; for (const x of this.timers.filter((q) => q.t <= 0)) { const i = this.timers.indexOf(x); if (i >= 0) { this.timers.splice(i, 1); x.f(); } } }
    this.dir.step(real, calm); this.stage.fx.fade = this.dir.fade; const up = this.stage.aspect < 1; if (!this.busy && this.dir.shot && (this.name !== this.dir.shot || up !== this.up)) { this.shot = this.view((this.name = this.dir.shot)); this.up = up; } else if (this.busy) this.name = '';
    const L = this.lead, eye = { look: this.what === 'gong' ? null : this.eye.cam.position };
    if (L && L.show) { if (this.what === 'turn' && !this.held) this.spin += dt * 0.42; L.yaw += (this.spin - L.yaw) * (1 - Math.exp(-dt * 12)); }
    for (const a of this.playing) a.step(dt, eye);
    if (L?.done && this.what === 'dress') { this.takes(this.act('dress', null)); this.lead.show(pose(this.dir.page, this.slot)); this.spin = this.dirSpin(); this.shot = this.view(this.name); } // the finishing move that was being shown is over
    if (this.what === 'gong') { this.swingV += (-this.swing * 16 - this.swingV * 0.55) * dt; this.swing += this.swingV * dt; this.hum *= Math.exp(-dt * 1.6); const g = this.gong; g.rotation.x = -this.swing * 0.09 + Math.sin(this.t * 71) * 0.006 * this.hum; g.rotation.y = Math.sin(this.t * 2.1) * 0.03 * this.hum; }
    this.camera(real, calm); if (!this.shot) return;
    this.fx.step(dt, this.eye.cam, real); this.palace.update(dt, this.live, this.rigs);
  }
  camera(real, calm) {
    const S = this.shot, e = this.eye, pace = this.slow || this.dir.pace; if (!S) return; const asp = (e.cam.aspect = this.stage.aspect), l = lens(S, this.free, asp), first = !!this.from, k = first ? 1 : 1 - Math.exp(-real * pace), D = S.drift || {};
    // It is never still: from one end of its path to the other and back, as on a rail.
    this.shotT += real; const u = -Math.cos((PI * this.shotT) / (D.time || 14)) * (calm ? 0.3 : 1), a = (D.turn || 0) * u, c = Math.cos(a), s = Math.sin(a), dx = S.at[0] - S.to[0], dz = S.at[2] - S.to[2], q = 1 - ((D.push || 0) * (u + 1)) / 2 / (Math.hypot(dx, dz) || 1);
    const F = this.from; if (F) { e.aim(t1.set(...F.at), t2.set(...F.to), l.fov); e.cut(); this.from = null; }
    e.aim(t1.set(S.to[0] + (dx * c + dz * s) * q, S.at[1] + (D.rise || 0) * u, S.to[2] + (dz * c - dx * s) * q), t2.set(...S.to), l.fov); this.sx += (l.x - this.sx) * k; this.sy += (l.y - this.sy) * k;
    e.update(real, pace, this.set ? this.set.shake : 1); shift(e.cam, this.sx, this.sy); e.cam.updateMatrixWorld();
    const G = this.live.light, soft = this.live.soft; Object.assign(this.live, { smoke: undefined, pool: undefined, gate: undefined, beams: undefined, lit: undefined, gong: undefined, seat: undefined, clear: undefined, focus: undefined, boards: undefined }, S); this.live.light = blend(G, S.light, k); if (!first && soft !== undefined) this.live.soft = soft + ((S.soft ?? 0) - soft) * k;
  }
  render() { if (this.eye.cam.aspect !== this.stage.aspect) this.camera(0); this.stage.render(this.scene, this.eye.cam, this.t); } // turned between two pictures: the shape at once, the rest of the way as ever
}
