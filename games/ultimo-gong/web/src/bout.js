// One fight on stage: owns the simulation, the two bodies, the camera and the drama
// (hit-stop, slow motion, knockdowns, the corner between rounds).
import * as THREE from 'three';
import { faceOf } from './maker-rules.js';
import { OWN_FACE } from './own-face.js';
import { DT, Match, playerSpec } from './sim.js';
import { Fighter } from './fighter.js';
import { Animator } from './anim.js';
import { ahead } from './feet.js';
import { isDodge, turnOf } from './moves.js';
import { hasteOf, newPair, watch } from './pair.js';
import { ADA, LOOKS } from './looks.js';
import { Fx, shine, signal } from './fx.js';
import { cutAt, damageAt, FACE_UV, healFace } from './skin.js';
import { aside, bedside, beside, between, cutBack, Follow, hand, inside, lost, ride, room, sceneOver, seat, upright, veil, within } from './camera.js';
import { reveal } from './stage.js';
import { Entrance } from './entrance.js';
import { Still } from './still.js';
import { cue } from './audio.js';
import { FINISHERS, SHOTS } from './specials.js';
import { landed, tone } from './signs.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const t1 = V(), t2 = V(), t3 = V(), GOLD = new THREE.Color('#ffb52e'), EMBER = new THREE.Color('#ff6a2a');

/** What a finishing move of the shop sounds like, over the blows: when it is asked for (0) and at each of them (1, 2...). [sound, semitones, volume, after how long]. */
export const CUES = {
  carillon: [[['key', 0, 0.55]], [['tine', 3, 0.5]], [['tine', 7, 0.5]], [['tine', 10, 0.5], ['key', -5, 0.45, 0.25], ['tine', 7, 0.34, 0.55], ['tine', 3, 0.28, 0.95], ['tine', 2, 0.22, 1.45]], [['tine', 15, 0.6], ['tine', 12, 0.5, 0.05], ['tine', 7, 0.45, 0.10], ['tine', 3, 0.4, 0.15]]],
  saracinesca: [[], [['slam', 7, 0.35]], [['slam', 5, 0.35], ['shutter', -3, 0.6, 0.2]], [['slam', -3, 1], ['shutter', 5, 0.3, 0.12]]],
};
const sounds = (e, i) => { for (const [n, up, v, at = 0] of (CUES[e.move] || [])[i] || []) cue(n, { v, r: 2 ** (up / 12), at, exact: true, room: 0.45 }); };
/** Of an action, the blow that is being seen: a finishing move has more than one. */
const blowOf = (x) => { const q = x && x.beats && x.beats.find((b) => x.t < b.t + 0.10); return q ? { t: x.t, hit: q.t } : x; };
/** Camera with two springs (place and look) and one shake. */
/** The way of a hook: level, across the face, from the side of the glove to the other. */
const flat = (d, yaw, side) => { const s = side === 'L' ? -1 : 1, n = Math.sin(yaw), c = Math.cos(yaw); return d.set(n * 0.15 + c * s, 0, c * 0.15 - n * s); };
export class Eye {
  constructor(aspect) {
    this.cam = new THREE.PerspectiveCamera(45, aspect, 0.06, 90);
    this.p = V(2, 2, 3); this.l = V(0, 1.2, 0); this.fov = 45; this.roll = 0;
    this.tp = V(); this.tl = V(); this.tfov = 45; this.troll = 0;
    this.trauma = 0; this.t = 0; this.punch = 0; this.side = this.sideV = 0; this.more = 0; // degrees wider than asked, for a moment
  }
  aim(p, l, fov, roll = 0) { this.tp.copy(p); this.tl.copy(l); this.tfov = fov; this.troll = roll; }
  cut() { this.more = 0; this.p.copy(this.tp); this.l.copy(this.tl); this.fov = this.tfov; this.roll = this.troll; }
  shake(k) { this.trauma = Math.min(1, this.trauma + k); }
  /** A blow from the side takes the picture with it for a tenth of a second: d, which way it goes in the world; v in m/s. */
  sway(d, v) { this.sideV = Math.sign(d.dot(t3.set(1, 0, 0).applyQuaternion(this.cam.quaternion))) * v; }
  /** both: { foe, me }, two spots that must not leave the picture. */
  update(dt, speed = 7, shakeK = 1, both = null) {
    this.t += dt;
    const k = 1 - Math.exp(-speed * dt), kl = 1 - Math.exp(-speed * 1.25 * dt);
    this.p.lerp(this.tp, k); this.l.lerp(this.tl, kl); this.fov += (this.tfov - this.fov) * k; this.roll += (this.troll - this.roll) * k;
    const more = both ? within(this.p, this.l, this.fov, this.cam.aspect, both.foe, both.me, dt) : 0; this.more += (more - this.more) * (1 - Math.exp(-dt * (more > this.more ? 10 : 2.5)));
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.punch *= Math.exp(-dt * 11);
    { const q = 17, E = Math.exp(-q * dt), u = (this.sideV + q * this.side) * dt; this.sideV = (this.sideV - q * u) * E; this.side = (this.side + u) * E; }
    const s = this.trauma * this.trauma * shakeK, n = (a, b) => Math.sin(this.t * a + b) * 0.6 + Math.sin(this.t * a * 1.7 + b * 2.3) * 0.4;
    const c = this.cam;
    c.position.copy(this.p).add(t1.set(n(43, 1) * 0.055 * s, n(39, 4) * 0.045 * s, n(47, 7) * 0.04 * s));
    c.up.set(0, 1, 0); c.lookAt(t2.copy(this.l).add(t3.set(n(33, 2) * 0.04 * s, n(37, 5) * 0.04 * s, 0)));
    c.rotateZ(this.roll + n(29, 9) * 0.030 * s); if (Math.abs(this.side) > 1e-5) c.translateX(this.side * Math.min(1, shakeK));
    c.fov = (this.fov + this.more) * (1 - this.punch * 0.06);
    c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
}

export class Bout {
  /** o: stage, arena, player{id,look,stats,perks,south,name}, foe (roster entry), set (settings), seed, on(event), ease; and, for a stop of the
   *  world tour, rounds, roundTime, rule and carry, and for every fight of the career boosts and rescue: see Match. match: a match that somebody else has made. host: whoever lends the place for a round
   *  that is not a fight (the gym, for sparring): the scene, the walls, the sparks, the eye and the body of the player are his and stay with him. */
  constructor(o) {
    Object.assign(this, { stage: o.stage, arena: o.arena, spec: o.foe, set: o.set, on: o.on || (() => {}), pl: o.player });
    const H = (this.host = o.host || null); this.given = !!o.match;
    this.scene = H ? H.scene : o.scene || new THREE.Scene();
    if (!H) this.arena.enter(this.scene);
    const lvl = o.level ?? 1, hair = this.stage.tier ? 9 : 6;
    this.A = H ? H.A : new Fighter(o.player.id, o.player.look, { level: lvl, hairLayers: hair });
    const foeLook = o.foeLook || o.foe.look || LOOKS[o.foe.id]; // in a friendly match the other one wears what he has chosen; a mate of the gym and a friend's boxer bring their own kit
    this.B = o.body || new Fighter(o.foe.id, foeLook, { level: lvl, hairLayers: hair });
    if (o.second) { this.C = o.second; this.lent = true; this.home = o.second.group.parent; }
    this.a = H ? H.a : new Animator(this.A, { south: o.player.south, style: o.player.style, seed: 1 }); // style: somebody of the roster in the player's hands keeps his stance
    this.b = new Animator(this.B, { south: !!o.foe.south, style: o.foe.stance || o.foe.id, seed: 2 }); // stance: somebody of the roster whose guard he borrows
    this.scene.add(this.A.group, this.B.group);
    /** Against another phone the match is given: it is its server that decides, and time never slows for one of the two. */
    this.net = this.given && !H;
    this.match = o.match || new Match({ player: o.player.spec || playerSpec(o.player.stats, o.player.perks), foe: o.foe, seed: o.seed || 1, rounds: o.rounds, roundTime: o.roundTime || 60, playerSouth: o.player.south, ease: o.ease || 0, carry: o.carry ?? 1, rule: o.rule || null, boosts: o.boosts || 0, rescue: !!o.rescue, size: { p: this.A.rig.scale, f: this.B.rig.scale } });
    this.dark = this.match.rule === 'dark'; // a night without lamps: only the gloves can be seen
    this.fx = H ? H.fx : new Fx(this.scene, { blood: this.set.blood, tier: this.stage.tier });
    this.fx.setColors(o.player.look.gloves.main, foeLook.gloves.main);
    this.eye = H ? H.eye : new Eye(this.stage.aspect);
    this.scale = (this.A.rig.scale + this.B.rig.scale) / 2; if (!H) this.arena.lone(0, 4, 0);
    for (const an of [this.a, this.b]) an.still ||= new Still(an, { seed: 1 + (Math.random() * 1e6) | 0 });
    this.mode = 'idle'; this.t = 0; this.real = 0; this.acc = 0; this.rem = 0;
    this.speed = 1; this.slowT = 0; this.slowTo = 1; this.stopT = 0;
    this.c = newPair(); this.lamp = 0;
    this.dyn = new Follow(); this.steerT = 0;
    this.after = []; this.zoom = 0; this.shift = 0; this.flash = 0; this.red = 0; this.focus = 0; this.grey = 0; this.dir = 1; this.hot = 0;
    this.page = [0.03, 1]; this.edge = 1; // between which heights of the picture, shares from the top, and on the left of what width the faces are to be: the page over the ring says it (ui.js, room7)
    this.gaze = V(); this.sweat = { p: 0.22, f: 0.22 }; this.ripple = { p: 0, f: 0 };
    this.settle();
    this.a.update(1 / 60, null, this.b); this.b.update(1 / 60, null, this.a);
    this.marquee();
  }
  /** The LED walls announce the pair of tonight: names at once, faces when their pictures are here. */
  marquee() {
    const w = this.arena.boards; if (!w) return;
    const p = { name: this.pl.name.split(' ').pop().toUpperCase(), color: this.A.look.gloves.main, img: null }, f = { name: (this.spec.last || this.spec.nick).toUpperCase(), sub: this.spec.record, color: this.B.look.gloves.main, img: null };
    w.pair(p, f, true); w.say('ROUND 1', this.arena.A.ring.words[1]);
    let n = 2; for (const [d, id] of [[p, this.pl.id], [f, this.spec.id]]) { const im = new Image(), end = () => { if (!--n && !this.gone) w.pair(p, f); }; im.onload = () => { d.img = im; end(); }; im.onerror = end; im.src = (d === p && this.pl.key === 'me' && OWN_FACE.poster) || `assets/cards/${faceOf(id)}.webp`; }
  }

  who(w) { return w === 'p' ? { an: this.a, F: this.A, m: this.match.p } : { an: this.b, F: this.B, m: this.match.f }; }
  later(t, f) { this.after.push({ t, f }); }

  /** The bodies are where the rules say, a moment ahead in the frames between two steps. */
  bodies() {
    const m = this.match; if (this.free) return;
    for (const [an, b] of [[this.a, m.p], [this.b, m.f]]) { if (an.fall || this.show?.led(an)) continue; const q = m.phase === 'fight' ? ahead(b, this.rem) : b; an.base.x = q.x + (b.ex || 0); an.base.z = q.z + (b.ez || 0); an.base.yaw = q.yaw + (b.eyaw || 0); } // ex, ez, eyaw: what is left of a correction from the server
  }
  /** At their places at once: a new round, a cut. */
  settle() { this.free = false; this.bodies(); for (const an of [this.a, this.b]) an.place(an.base.x, an.base.z, an.base.yaw); this.see(0); }
  /** Eye and lamps on the two of them; dt = 0: at once. */
  see(dt) { watch(this.c, this.a.base, this.b.base, dt, hasteOf(this.match.p, this.match.clock)); }

  // ---- phases of the show -------------------------------------------------------------
  /** big: one of the great evenings of the career, seen for the first time. The hall goes dark, and one lamp follows whoever comes in. */
  intro(done, big = false) {
    const show = this.walkers(); this.mode = 'intro'; this.t = 0; this.done = done; this.match.stand(2.9 * this.scale); this.settle();
    this.arena.lights(big ? 0.12 : 1, big ? 3 : 1.2); this.arena.dim = big ? 0.03 : 0.15; show.start({ p: { ...this.a.base }, f: { ...this.b.base } }, big);
    if (this.arena.crowd) this.arena.crowd.cheer(0.7);
  }
  /** The way to the ring, made under the poster: who walks, from where he is seen, which lamp is on him. */
  walkers() { return (this.show ||= new Entrance({ P: { fighter: this.A, animator: this.a }, F: { fighter: this.B, animator: this.b }, seed: (Math.random() * 1e6) | 0, on: (e) => this.heard(e) })); }
  /** What is heard of it: a shoe on the canvas, two gloves that touch, the people when he greets them. */
  heard({ who, what }) { if (what === 'step') this.on({ ev: 'foot', who, v: 1.2 }); else if (what === 'knock') cue('thud', { v: 0.22, r: 1.5, room: 0.35 }); else if (what === 'roar') { this.arena.crowd?.cheer(1); this.on({ ev: 'roar' }); } }
  /** Whoever is still on his way is at his place, at once. */
  arrive() { if (this.show?.end()) this.settle(); }
  skip() { if (this.mode === 'intro' && this.t > 0.4) { this.arrive(); this.t = Math.max(this.t, this.show.ready); return true; } return false; }
  fight() {
    this.mode = 'fight'; this.t = 0; this.a.hold = this.b.hold = null; this.a.fall = this.b.fall = null;
    if (!this.given && this.match.phase !== 'break') this.match.start(); // and they walk towards each other
  }
  /** Between rounds: the player sits, Ada talks. */
  corner() {
    this.mode = 'corner'; this.t = 0; Object.assign(this.c, newPair());
    this.a.fall = this.b.fall = null;
    this.a.hold = 'sit'; this.b.hold = 'sit'; this.wear();
    this.a.place(2.42, 2.42, Math.PI * 1.25); this.b.place(-2.42, -2.42, Math.PI * 0.25);
    this.second(); this.scene.add(this.C.group, this.stool);
    this.stool.position.set(2.42, 0, 2.42); this.stool.scale.setScalar(this.A.rig.scale);
    this.ad.hold = 'pose'; this.ad.place(1.80, 2.72, Math.PI * 0.62); Object.assign(this.a.still, { heed: this.C.rig.anchor.head, mate: this.ad.still });
    for (const an of [this.a, this.b, this.ad]) an.cut();
    this.cornerCam(); this.eye.cut();
    this.arena.lights(0.75, 3);
    healFace(this.A.skinMat, 0.94);
  }
  /** How tired each of them looks while he waits: the wind he has left, the blows he has taken, the rounds behind him. */
  wear() { const m = this.match; for (const [an, b] of [[this.a, m.p], [this.b, m.f]]) an.still.tire(0.22 + 0.50 * (1 - b.st / b.stMax) + 0.35 * (1 - b.stCap / b.stMax) + 0.25 * (1 - b.hp / b.max) + 0.03 * (m.round - 1)); }
  /** The second and her stool: hers is the body the gym already has, lent for the fight (o.second), or one made here. */
  second() {
    if (!this.C) this.C = new Fighter('ada', ADA, { level: 1, hairLayers: 6 }); this.C.hands?.('wraps'); // the pads stay in the gym
    if (!this.ad) { this.ad = new Animator(this.C, { seed: 3 }); this.ad.style = { ...this.ad.style, bounce: 0.1, sway: 0.5 }; this.stool = stool(); const S = (this.ad.still = new Still(this.ad, { seed: 1 + (Math.random() * 1e6) | 0, talks: true })); S.heed = this.A.rig.anchor.head; S.far = this.B.rig.anchor.head; }
  }
  /** Under the poster, before the bell: what a fight shows only later (the corner, the sparks, the trails of the gloves, the ropes seen through) is drawn once,
   *  so that its shaders, textures and buffers are ready and nothing has to be made while the boxers move; and one of them gets up from the canvas. Returns what puts everything back. */
  warm() {
    this.second(); this.walkers().rehearse(2.9 * this.scale); this.a.rehearse(); this.settle(); const home = this.C.group.parent; this.scene.add(this.C.group, this.stool); const back = reveal(this.scene);
    return () => { back(); this.stool.removeFromParent(); if (home) home.add(this.C.group); else this.C.group.removeFromParent(); };
  }
  leaveCorner(choice) {
    if (choice === 'ice') healFace(this.A.skinMat, 0.45);
    this.C.group.removeFromParent(); this.stool.removeFromParent();
    this.arena.lights(1, 3);
    this.a.hold = this.b.hold = null; this.a.still.heed = this.a.still.mate = null;
    this.mode = 'fight'; this.page = [0.03, 1]; this.edge = 1; this.t = 0; this.rem = 0; this.match.corner(choice); this.settle(); this.a.cut(); this.b.cut();
    this.gameCam(); this.eye.cut();
  }

  // ---- the frame ------------------------------------------------------------------------
  update(real) {
    const S = this.set, m = this.match;
    this.real += real;
    // Time: hit-stop first, then slow motion.
    let dt = real;
    if (this.stopT > 0) { this.stopT -= real; dt *= 0.04; }
    this.slowT = Math.max(0, this.slowT - real);
    this.speed += ((this.slowT > 0 ? this.slowTo : 1) - this.speed) * (1 - Math.exp(-real * (this.slowT > 0 ? 40 : 7)));
    dt *= this.speed;
    this.t += dt;
    for (const x of this.after) x.t -= real;
    for (const x of this.after.filter((q) => q.t <= 0)) { this.after.splice(this.after.indexOf(x), 1); x.f(); }

    if (this.mode === 'fight' || this.mode === 'over') {
      this.acc += dt;
      let n = 0;
      while (this.acc >= DT && n++ < 30) { this.acc -= DT; m.step(); }
      if (n >= 30) this.acc = 0;
      if (this.net) m.smooth(real);
      for (const e of m.drain()) this.event(e);
    } else for (const e of m.drain()) this.event(e);
    this.rem = this.acc;

    if (this.mode !== 'corner') { this.bodies(); if (!['count', 'lost', 'over'].includes(m.phase) && this.mode !== 'intro') this.see(dt); } // nobody follows the one who walks away during a count, or in from his corner

    this.mourn(real); // before the bodies move: the cut to whoever has won finds the other one out of his way
    const inFight = this.mode === 'fight' || this.mode === 'over', pa = inFight ? m.p : null, fb = inFight ? m.f : null;
    const opt = { rem: inFight ? this.rem : 0, count: m.phase === 'count' ? m.count : null };
    const show = this.cine?.k === 'finale' && this.cine.t > 0.4 && this.result ? { ...opt, look: this.eye.cam.position } : null; // the winner plays to the camera
    if (this.mode === 'intro' && this.t >= this.show.ready) this.arrive();
    if (!this.show?.leads(this.a, dt)) this.a.update(dt, pa, this.b, show && this.result.winner === 'p' ? show : this.mode === 'corner' ? { ...opt, look: this.gaze.copy(this.eye.cam.position).lerp(this.C.rig.anchor.head, 0.30) } : opt);
    if (!this.show?.leads(this.b, dt)) this.b.update(dt, fb, this.a, show && this.result.winner === 'f' ? show : this.spec.beat && inFight && !this.net ? { ...opt, beat: m.ai.beatT / this.spec.beat } : opt);
    if (this.mode === 'corner') { this.ad.update(dt, null, this.a); }
    for (const [w, an] of [['p', this.a], ['f', this.b]]) if (an.stepped) { an.stepped = null; const v = Math.hypot(an.vel.x, an.vel.z); if (v > 0.22 && inFight && !an.fall) this.on({ ev: 'foot', who: w, v }); }

    this.bodyFx(dt, real);
    this.glow(dt);
    this.direct(real, dt);
    { const e = this.eye.cam.position, p = this.A.rig.p.pelvis, q = this.B.rig.p.pelvis, out = Math.max(Math.abs(e.x), Math.abs(e.z)) > 2.9 && this.mode !== 'intro' && !this.cine; t1.set(0, 0, -1).applyQuaternion(this.eye.cam.quaternion); this.arena.clear(out ? Math.min(t2.copy(p).sub(e).dot(t1), t3.copy(q).sub(e).dot(t1)) : 0); }
    this.fx.step(dt, this.eye.cam, Math.max(dt, real * 0.55), real);
    const L = this.mode === 'intro' && this.t < this.show.ready && this.show.lamp; this.arena.update(dt, L ? L.yaw : this.lightYaw ?? this.c.yaw, L || this.mode === 'corner' ? L || { x: 1.7, z: 1.7 } : this.c, L ? L.side : this.lightSide || 1, [this.A.rig, this.B.rig]);
    // Screen effects fade on real time.
    const F = this.stage.fx, d = (k, s) => k * Math.exp(-real * s);
    this.zoom = d(this.zoom, 9); this.shift = d(this.shift, 7); this.flash = d(this.flash, 12); this.red = d(this.red, 2.2);
    F.zoom = S.calm ? 0 : this.zoom; F.shift = S.calm ? 0 : this.shift; F.flash = this.flash * (S.flash ? 0.25 : 1);
    const low = this.mode === 'fight' && m.phase === 'fight' ? clamp((0.30 - m.p.hp / m.p.max) / 0.30) : 0;
    this.grey += ((this.cine?.k === 'lost' || this.cine?.k === 'beaten' ? 1 : 0) - this.grey) * (1 - Math.exp(-real * 4)); // he has lost, or is about to: the colours go
    F.vignette = Math.min(0.94, 0.70 + this.red * 0.28 + low * 0.20 + this.focus * 0.14 + this.grey * 0.20);
    F.sat = this.arena.A.sat * (1 - low * 0.25 - (['count', 'lost'].includes(m.phase) && m.count?.who === 'p' ? 0.38 : 0) - this.grey * 0.18);
    this.focus += ((this.slowT > 0 ? 1 : 0) - this.focus) * (1 - Math.exp(-real * 8));
    // The lens: the hall melts behind the two boxers, and comes back into focus when it is the hall that matters.
    const lens = this.mode === 'intro' ? (this.t < 2.6 && !this.show.big ? 0.15 : 1) : this.mode === 'corner' ? 0.8 : this.cine ? { down: 0.55, special: 0.7, finish: 0.8, finale: 0.8, lost: 0.6, beaten: 1 }[this.cine.k] : 1;
    F.soft += (lens - F.soft) * (1 - Math.exp(-real * 5));
  }

  // ---- reactions to the simulation ---------------------------------------------------------
  stop(t) { if (this.net) return; if (!this.set.calm) this.stopT = Math.max(this.stopT, t); else this.stopT = Math.max(this.stopT, t * 0.4); }
  slow(to, t) { if (this.net) return; this.savour = false; this.slowTo = to; this.slowT = Math.max(this.slowT, t); }
  centre(p) { t1.copy(p).project(this.eye.cam); this.stage.fx.center.set(clamp(t1.x * 0.5 + 0.5), clamp(t1.y * 0.5 + 0.5)); }

  event(e) {
    const m = this.match, eye = this.eye, crowd = this.arena.crowd;
    if (e.ev === 'punch') (this.said ||= {})[e.who] = e; // which blow of which move his next one is
    if (e.ev === 'hit') {
      const T = this.who(e.who), B = this.who(e.by), side = e.side, p = e.power, aim = e.body ? T.F.rig.anchor.body : T.F.rig.anchor.head, mine = e.by === 'p';
      const f = B.F.rig.anchor['fist' + side];
      t1.copy(f).lerp(aim, 0.55); const at = t1.clone();
      const dir = t2.set(Math.sin(B.an.base.yaw), 0, Math.cos(B.an.base.yaw)).clone();
      if (e.type === 'hook') { flat(dir, B.an.base.yaw, side); eye.sway(dir, 0.8 + p * 1.5); }
      if (e.type === 'upper') dir.multiplyScalar(0.3).setY(1);
      T.an.react(e); B.an.recoil(e);
      B.an.squash[side] = 0.30;
      const sg = landed(e, this.said?.[e.by]); if (sg) this.fx.sign(sg, at, this.way(B, e, t3), side, aim, this.set.calm || !this.stage.tier);
      this.fx.impact(at, dir, p, { body: e.body, special: e.special, sign: sg?.fx, blood: !e.body && (p > 0.55 || T.m.hp < T.m.max * 0.5), wet: this.sweat[e.who], through: e.who !== 'p' }); // seen from behind, a blow to the belly must not light up the back
      this.stop(e.special ? (e.beat ? 0.22 : 0.16) : 0.035 + p * 0.075 + (e.type === 'hook' ? 0.010 : 0) + (e.loaded ? 0.03 : 0) + (e.move && !e.beat ? 0.05 : 0));
      eye.shake((mine ? 0.16 : 0.26) + p * (mine ? 0.42 : 0.6)); eye.punch = Math.max(eye.punch, p * 0.9); this.dyn.v += mine ? -0.25 - p * 0.35 : 0.45 + p * 0.55;
      this.centre(at); this.zoom = Math.max(this.zoom, p > 0.5 || e.special ? 0.02 + p * 0.04 : 0); this.shift = Math.max(this.shift, p > 0.45 ? p * 0.016 : 0);
      if (!mine) this.red = Math.max(this.red, 0.35 + p * 0.6);
      if (e.special) this.flash = 0.3;
      if (e.beat) { sounds(e, e.beat); // one blow of a finishing move: before the last one time stretches, and lets go just as it leaves
        const F = FINISHERS[e.move].beats, left = F.length - e.beat; if (left === 1) this.slow(0.42, (F[e.beat].t - F[e.beat - 1].t - 0.22) / 0.42); else if (left) this.slow(0.7, 0.2); else { this.slowT = 0; this.arena.lights(1.25, 14); this.later(0.25, () => this.arena.lights(1, 4)); }
        if (crowd) crowd.cheer(left ? 0.6 : 1);
      } else if (e.move) { this.slow(0.38, 0.32); this.flash = Math.max(this.flash, 0.08); if (crowd) crowd.cheer(0.85); }
      this.wound(T, e, at);
      if (crowd && mine && (p > 0.55 || e.combo)) crowd.cheer(0.35 + p * 0.45);
    }
    if (e.ev === 'block') { const T = this.who(e.who), B = this.who(e.who === 'p' ? 'f' : 'p'); T.an.react({ ...e, power: clamp(e.power / 12) }); B.an.recoil({ ...e, power: clamp(e.power / 12) + 0.3 }); B.an.squash[e.side] = 0.18; this.fx.block(t1.copy(B.F.rig.anchor['fist' + e.side]), e.power); eye.shake(0.10 + e.power * 0.012); if (e.type === 'hook') eye.sway(flat(t2, B.an.base.yaw, e.side), 0.6); this.stop(0.02); }
    if (e.ev === 'punch' && e.who === 'p' && this.savour) { this.savour = false; this.slowT = 0; this.speed = Math.max(this.speed, 0.9); }
    if (e.ev === 'parry') { const T = this.who(e.who), B = this.who(e.who === 'p' ? 'f' : 'p'); B.an.react(e); T.an.swat(e); this.fx.parry(t1.copy(B.F.rig.anchor['fist' + e.side])); this.stop(0.07); this.slow(0.45, 0.28); eye.shake(0.15); }
    if (e.ev === 'loaded' && e.who === 'p') this.charged = 1;
    if (e.ev === 'slip') { if (e.who === 'p') { if (e.perfect) { if (!(m.p.act && m.p.act.k === 'punch')) { this.slow(0.32, 0.42); this.savour = true; } // a moment to see the opening; the answer ends it
      this.fx.perfect(this.A.rig.anchor.head); if (crowd) crowd.cheer(0.4); this.shift = 0.012; } } }
    if (e.ev === 'guardbreak') { const T = this.who(e.who); T.an.react(e); this.stop(0.10); eye.shake(0.5); this.fx.cards.put(1, T.F.rig.anchor.head, 0.3, [3.2, 0.7, 0.4], 0.4, { grow: 3 }); }
    if (e.ev === 'shove') { this.a.shove(0.4); this.a.sp.spn.kick(-2.6, 0, 0); this.a.sp.hed.kick(-2.4, 0, 0); this.b.thrust = 1; eye.shake(0.25); }
    if (e.ev === 'ropes') { const T = this.who(e.who), y = T.an.base.yaw, x = e.axis === 'x' ? e.way : 0, z = e.axis === 'z' ? e.way : 0, k = Math.min(1.6, e.speed); this.arena.ropes(e.axis, e.way, e.axis === 'x' ? e.z : e.x, k); T.an.push.vx += x * k * 0.9; T.an.push.vz += z * k * 0.9; const back = -(x * Math.sin(y) + z * Math.cos(y)); T.an.sp.spn.kick(-1.6 * k * back, 0, 0); T.an.sp.hed.kick(-1.2 * k * back, 0, 0); }
    if (e.ev === 'stun') { this.slow(0.4, e.who === 'f' ? 0.5 : 0.35); eye.shake(0.4); if (crowd) crowd.cheer(0.85); }
    // Live, an order of mine that had been seen to begin does not, or it is of another kind, or he has answered with his own, which wipes it out: unless a signature punch of mine is on all the same, its scene is over, with the cut back, and the hall that it had put down is up again with it.
    const on = m.p.act?.k === 'special' && !m.p.act.beats && !m.p.act.done; if ((e.ev === 'unsaid' || e.anew || e.ev === 'special') && !on) { if (this.cine?.k === 'special') { this.cine = null; this.shut = this.real + 0.5; } if (this.hush?.who === 'p') { this.hush = null; this.arena.lights(1, 30); } }
    // The scene is for whoever throws it, once for each order, before it lands (a line that was still can tell it when it has), and not right after one that was taken back, or the picture would jump to and fro: the other one has him in front, and keeps his buttons. While a finishing move has the picture it can only seem to begin.
    if (e.ev === 'special' && this.cine?.k !== 'finish') { if (on && e.who === 'p' && e.anew !== 'special' && !this.cine && !(this.real < this.shut)) this.cine = { k: 'special', t: 0 }; this.slow(0.55, 0.85); this.arena.lights(0.74, 9); this.hush = e; this.later(1.5, () => { if (this.hush === e) this.arena.lights(1, 5); }); }
    if (e.ev === 'finisher') { sounds(e, 0); this.slowT = 0; this.arena.lights(0.60, 7); this.hush = e; if (this.net) this.later(FINISHERS[e.move].end, () => { if (this.hush === e && this.arena.dimTo === 0.60) this.arena.lights(1, 5); }); if (crowd) crowd.cheer(0.6); } // still his choice: the camera stays where it is, and so do the buttons. Live, a line that was still can keep to itself that it has not begun
    if (e.ev === 'sealed') { this.cine = { k: 'finish', t: 0, who: e.who, move: e.move, shot: -1 }; this.arena.lights(0.46, 6); this.slow(0.7, 0.3); }
    if (e.ev === 'fizzle') { this.slowT = 0; this.arena.lights(1, 6); if (this.cine?.k === 'finish') this.cine = null; }
    if (e.ev === 'signature') { this.hot = 1; if (e.dowse) { this.arena.lights(0.02, 5); this.dowse = true; } if (crowd) crowd.cheer(0.6); }
    if (e.ev === 'knockdown') this.down(e);
    if (e.ev === 'lost') { this.cine = { k: 'lost', t: 0, who: e.who, yaw: this.c.yaw }; this.arena.lights(0.55, 2); }
    // After a KO that was not the end the camera comes down to him from up there, while he stands up.
    if (e.ev === 'getup') { const T = this.who(e.who); T.an.rise(1.5); if (this.cine?.k === 'lost') { this.cine = { k: 'down', t: 3, who: e.who, side: 1, yaw: this.c.yaw }; this.arena.lights(0.9, 2); this.arena.frenzy(1); } if (crowd) crowd.cheer(0.7); this.later(0.2, () => { if (!T.an.fall) return; }); }
    if (e.ev === 'resume') { this.cine = null; this.meet(); this.arena.lights(1, 4); }
    if (e.ev === 'bell' && e.start) { this.arena.frenzy(0.5); if (this.arena.boards) this.arena.boards.say(m.round === m.rounds && m.round > 1 ? 'ULTIMO ROUND' : 'ROUND ' + m.round, this.arena.A.ring.words[1]); }
    if (e.ev === 'bell' && !e.start) { this.arena.lights(1, 5); this.dowse = false; if (crowd) crowd.cheer(0.55); }
    if (e.ev === 'over') { this.mode = 'over'; this.t = 0; this.result = e; this.wear(); this.film = this.finale(e); }
    this.on(e);
  }

  /** The way of a special move: where the boxer looks, and for a straight also how his glove has come, from the last pictures of its trail. */
  way(B, e, d) { const y = B.an.base.yaw, h = this.fx.trails[e.by + e.side].h; d.set(Math.sin(y), 0, Math.cos(y)); return e.type === 'straight' && h.length > 3 && h[0].distanceTo(h[3]) > 0.06 ? d.lerp(t2.copy(h[0]).sub(h[3]).normalize(), 0.7) : d; }

  /** Blood, bruises and skin ripple where the punch landed. */
  wound(T, e, at) {
    const u = T.F.skinMat.userData.u, p = e.power;
    if (e.body) { T.F.skinMat.userData.u.uFlush.value = Math.min(0.5, u.uFlush.value + 0.05); } else if (!this.host) { // big gloves leave no mark
      const from = e.side === 'L' ? 'R' : 'L', near = Math.random() < 0.8 ? from : from === 'L' ? 'R' : 'L';
      const spot = { straight: ['nose', 'eye' + near, 'cheek' + near, 'mouth'], hook: ['cheek' + from, 'eye' + from, 'brow' + from, 'jaw' + from], upper: ['mouth', 'jaw' + near, 'nose'] }[e.type] || ['nose'];
      const [a, b] = FACE_UV[spot[Math.floor(Math.random() * spot.length)]], j = () => (Math.random() - 0.5) * 0.014, M = T.F.skinMat;
      damageAt(M, a + j(), b + j(), 0.040, 0.12 + p * 0.16, 2, { cap: 0.62 });
      if (p > 0.35) damageAt(M, a + j(), b + j(), 0.030, 0.05 + p * 0.14, 0, { cap: 0.5 });
      if (this.set.blood && (p > 0.7 || T.m.hp < T.m.max * 0.45)) cutAt(M, e.type === 'hook' ? 'brow' + from : Math.random() < 0.6 ? 'nose' : 'mouth', p);
    }
    // Ripple in bind space.
    const J = T.F.J, q = e.body ? J.chest : J.head;
    u.uHit.value.set((e.side === 'L' ? -1 : 1) * (e.type === 'hook' ? 0.06 : 0.02), q.y + (e.body ? -0.16 : e.type === 'upper' ? 0.0 : 0.06), q.z + 0.09, 0.0035 + p * 0.006);
    this.ripple[e.who] = 1;
  }

  bodyFx(dt) {
    for (const w of ['p', 'f']) {
      const T = this.who(w), u = T.F.skinMat.userData.u;
      this.sweat[w] = Math.min(0.95, this.sweat[w] + dt * (T.m.act && T.m.act.k === 'punch' ? 0.030 : 0.0045));
      u.uSweat.value = this.sweat[w];
      this.ripple[w] = Math.max(0, this.ripple[w] - dt * 4.5);
      u.uHitP.value = 1 - this.ripple[w];
      if (this.ripple[w] > 0) u.uHit.value.w *= Math.exp(-dt * 7); else u.uHit.value.w = 0;
      u.uFlush.value = Math.max(0.05 * this.sweat[w], u.uFlush.value - dt * 0.01);
    }
  }

  /** Glove light, timing rings and trails. Feints stay dark on purpose. */
  glow(dt) {
    const m = this.match, a = m.f.act, lvl = this.set.aid ?? 2, dim = this.dowse || this.dark, q = this.mode === 'fight' && m.phase === 'fight' ? signal(m.f, this.rem) : null;
    this.hot = Math.max(0, this.hot - dt * 0.4); this.charged = Math.max(0, (this.charged || 0) - dt * 3.2);
    for (const s of 'LR') {
      shine(this.B.gloveMat[s], q && q.side === s ? q : null, (lvl === 0 && !dim ? 0.12 : 1) * (dim ? 2.2 : lvl === 1 ? 0.55 : 1), dt);
      const special = m.p.act && (m.p.act.k === 'special' || m.p.act.move) && !m.p.act.done && m.p.act.side === s;
      const pg = this.A.gloveMat[s].userData.u;
      // Gold: the answer after a dodge. Ember: the punch gathered behind the gloves, brighter as it fills, with a flash when it is ready.
      const load = m.p.counter > 0 ? 0 : m.p.load, lit = special ? 0.95 : m.p.counter > 0 ? (m.p.loaded.includes(s) ? 0.55 : 0.12) : load > 0 ? 0.10 + 0.34 * load + 0.5 * this.charged : 0;
      if (lit > 0) pg.uGlowCol.value.copy(load > 0 && !special ? EMBER : GOLD);
      pg.uGlow.value += (lit - pg.uGlow.value) * (1 - Math.exp(-dt * 14));
      // trails
      const on2 = (x, S2) => { if (!x || (x.k !== 'punch' && x.k !== 'special') || x.side !== S2 || x.feint) return false; const q = blowOf(x); return q.t > q.hit - 0.16 && q.t < q.hit + 0.10; };
      this.fx.tint('p' + s, tone(m.p.act, s)); this.fx.tint('f' + s, tone(a, s));
      this.fx.trails['p' + s].step(dt, this.A.rig.anchor['fist' + s], this.eye.cam.position, on2(m.p.act, s), m.p.act?.k === 'special' ? 2.4 : m.p.act?.move ? 1.8 : 0.8);
      this.fx.trails['f' + s].step(dt, this.B.rig.anchor['fist' + s], this.eye.cam.position, on2(a, s), 0.8);
    }
    this.fx.cue(0, q ? this.B.rig.anchor['fist' + q.side] : t1, q ? q.k : 0, q ? q.kind : '', q && lvl === 2 ? (q.sent ? 1.4 : 1) : 0);
    if (this.dark && this.mode === 'fight' && ['fight', 'count', 'lost'].includes(m.phase)) this.arena.dimTo = Math.min(this.arena.dimTo, m.phase === 'fight' ? 0.11 : 0.3);
    if (this.dowse && !m.ai.sig && this.mode === 'fight') { this.dowse = false; this.later(0.4, () => this.arena.lights(1, 3)); }
  }

  // ---- knockdowns ------------------------------------------------------------------------------
  down(e) {
    const T = this.who(e.who), W = this.who(e.who === 'p' ? 'f' : 'p'), crowd = this.arena.crowd;
    this.slow(0.30, 1.0); this.stop(0.13); this.eye.shake(0.8); this.flash = 0.16;
    this.dowse = false; this.arena.lights(1, 4);
    const h = T.F.rig.anchor.head.clone();
    T.an.drop(e, e.special ? 1.35 : 1);
    t2.set(Math.sin(W.an.base.yaw), 0.4, Math.cos(W.an.base.yaw)); if (e.type === 'hook') flat(t2, W.an.base.yaw, e.side);
    this.fx.impact(h, t2, 1.2, { blood: e.type !== 'body', special: e.special });
    const scene = { k: 'down', t: 0, who: e.who, side: Math.random() < 0.5 ? -1 : 1, yaw: this.c.yaw }; if (this.cine?.k === 'finish') Object.assign(this.cine, { then: scene, tail: 0 }); else this.cine = scene; // the last blow is seen to its end before the cut
    this.later(1.35, () => { this.fx.thud(T.an.fall ? T.an.fall.rag.at('pelvis').x : 0, T.an.fall ? T.an.fall.rag.at('pelvis').z : 0); this.eye.shake(0.35); this.on({ ev: 'thud' }); });
    this.later(1.7, () => { this.back = 1; });
    if (crowd) crowd.cheer(1); this.arena.frenzy(1);
    if (this.arena.boards) this.arena.boards.say('KNOCKDOWN', T.m === this.match.p ? this.pl.name.toUpperCase() : (this.spec.first + ' ' + this.spec.last).toUpperCase(), '#c21f24', '#c21f24', true);
  }
  /** After a get-up the rules take the two of them from where the count has left them: they turn and come together on their own legs. */
  meet() {
    const m = this.match; this.back = 0; this.a.fall = this.b.fall = null;
    if (!this.net) for (const [w, an] of [['p', this.a], ['f', this.b]]) m.set(w, an.base.x, an.base.z, an.base.yaw);
    this.free = false; this.see(0);
  }
  /** Where the one who is still up waits during a count: two metres from the other, on the side with the most room. */
  spot(C) {
    if (this.net) { const o = this.who(C.who === 'p' ? 'f' : 'p').m; return { x: o.x, z: o.z }; } // the server walks him there
    if (C.spot) return C.spot;
    const T = this.who(C.who).an, W = this.who(C.who === 'p' ? 'f' : 'p').an.base, h = T.fall ? T.fall.rag.at('pelvis') : T.base, H = T.fall ? T.fall.rag.at('top') : h, a = Math.atan2(W.x - h.x, W.z - h.z); let best = -9; // away from his head too, or he hides it
    for (const v of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7]) { const x = clamp((h.x + H.x) / 2 + Math.sin(a + v) * 2.2, -2.2, 2.2), z = clamp((h.z + H.z) / 2 + Math.cos(a + v) * 2.2, -2.2, 2.2), k = Math.min(Math.hypot(x - h.x, z - h.z), Math.hypot(x - H.x, z - H.z)) - Math.abs(v) * 0.3; if (k > best) { best = k; C.spot = { x, z }; } }
    return C.spot;
  }
  /** A fight that is taken up again: the two of them as the rules have them, at once and with no entrance; who was on the canvas lies there. */
  again() {
    const m = this.match, D = m.count && ['count', 'lost'].includes(m.phase) && !m.count.up ? this.who(m.count.who) : null; this.mode = 'fight'; this.t = 0; this.rem = this.acc = 0;
    this.a.hold = this.b.hold = this.a.fall = this.b.fall = this.cine = null; Object.assign(this.c, newPair()); this.settle();
    if (D) { D.an.drop({ type: 'straight', side: 'L' }); for (let i = 0; i < 260; i++) D.an.fall.rag.tick(1 / 120); }
    const opt = { count: m.phase === 'count' ? m.count : null }; for (let i = 0; i < 40; i++) { this.a.update(1 / 60, m.p, this.b, opt); this.b.update(1 / 60, m.f, this.a, opt); }
    if (D) {
      const C = (this.cine = { k: m.phase === 'lost' ? 'lost' : 'down', t: 2.35, who: m.count.who, side: 1, yaw: this.c.yaw, v: 0, h: D.an.fall.rag.at('top').clone() }), W = this.who(C.who === 'p' ? 'f' : 'p'), q = this.spot(C); this.back = 1; this.free = true; W.an.place(q.x, q.z, Math.atan2(D.an.base.x - q.x, D.an.base.z - q.z)); W.an.update(1 / 60, W.m, D.an); // he lies still already, and the picture is that of the count
      this.arena.lights(m.phase === 'lost' ? 0.55 : 1, 30); this.grey = m.phase === 'lost' ? 1 : 0;
    } else { this.gameCam(); this.eye.cut(); }
    this.direct(1 / 60, 1 / 60); if (this.arena.boards) this.arena.boards.say(m.round === m.rounds && m.round > 1 ? 'ULTIMO ROUND' : 'ROUND ' + m.round, this.arena.A.ring.words[1]);
  }

  // ---- how it ends -----------------------------------------------------------------------------
  /** The player who has lost is seen first: on the canvas from above, or on his feet from the front with the other one rejoicing behind him. Then who has won, as always. Returns how many seconds that takes, 0 when it is not
   *  there: a victory, a draw, another phone, a round in the gym, and whoever has just been looked at from above while he made up his mind. */
  finale(e) {
    if (e.winner !== 'f' || this.net || this.host || this.cine?.k === 'lost') { this.crown(e); return 0; }
    const down = e.how === 'KO' || e.how === 'TKO', left = down ? 1.6 : 1.9; if (!down) this.a.hold = 'rest';
    this.cine = { k: down ? 'lost' : 'beaten', t: 0, who: 'p', alone: true }; this.mourned = { e, left }; this.arena.lights(down ? 0.6 : 0.85, 3); return left;
  }
  /** The film of the defeat goes on; at its end who has won has the picture. */
  mourn(dt) { const M = this.mourned; if (!M || (M.left -= dt) > 0) return; this.mourned = null; this.crown(M.e, true); }
  /** He has seen enough of it. False: there was none. */
  hurry() { if (!this.mourned) return false; this.mourned.left = 0; return true; }
  /** soon: after the film of the defeat, with no more waiting. */
  crown(e, soon = false) {
    const W = e.winner ? this.who(e.winner) : null, crowd = this.arena.crowd;
    const t0 = soon ? 0 : 0.1; // his arms go up while the picture is still the one of before
    this.later(t0, () => { if (W) W.an.hold = 'roar'; }); this.later(t0 + 1.7, () => { if (W && W.an.hold === 'roar') { W.an.hold = 'win'; W.an.holdD = 0.8; } }); this.later(t0 + 1.8, () => { if (W) W.an.holdD = undefined; }); // one arm comes down, and has a long way to go
    // Hidden by the cut to the winner, whoever is still standing and has lost, in whatever way, turns away behind him and to the side: never between him and the camera, nor within reach of his arms.
    const turn = () => {
      const L = this.who(e.winner === 'p' ? 'f' : 'p').an, w = W.an.base, c = C.at.a; let q = null; if (L.fall) return;
      for (const v of [1.25, 1, 1.5, -1.25, -1, -1.5, 1.75, -1.75]) { const x = clamp(w.x - Math.sin(c - v) * 2, -2.6, 2.6), z = clamp(w.z - Math.cos(c - v) * 2, -2.6, 2.6), d = Math.hypot(x - w.x, z - w.z); if (!q || d > q.d + 0.05) q = { x, z, d, v }; }
      this.free = true; L.hold = 'rest'; L.place(q.x, q.z, c + Math.PI - Math.sign(q.v));
    };
    if (e.winner === 'p') { this.fx.party(6); if (crowd) crowd.cheer(1); }
    const C = (this.cine = { k: 'finale', t: soon ? 0.5 : 0, who: e.winner || 'p', yaw: this.c.yaw, at: null }), show = () => { if (this.cine !== C) return; C.at = this.podium(C.who); if (!W) return; W.an.hold = 'roar'; W.an.cut(); W.an.place(W.an.base.x, W.an.base.z, W.an.base.yaw); turn(); }; // the cut: both arms up already, both feet where they belong, the other one out of the way, all in one picture
    if (soon) show(); else this.later(0.6, show);
    this.arena.lights(1, 3); this.arena.frenzy(1);
    if (this.arena.boards) this.arena.boards.say(!W ? 'PARI' : W.m === this.match.p ? this.pl.name.split(' ').pop().toUpperCase() : (this.spec.last || this.spec.nick).toUpperCase(), !W ? 'NESSUN VINCITORE' : { PUNTI: 'VINCE AI PUNTI', TEMPO: 'TEMPO SCADUTO', COLPI: 'TROPPI COLPI PRESI' }[e.how] || 'VINCE PER ' + e.how, W ? W.F.look.gloves.main : undefined, undefined, true);
  }

  /** From where whoever has won is seen: in front of him and a little to one side, the other one for a southpaw. */
  podium(who) { const T = this.who(who), h = T.F.rig.anchor.head, g = T.m.lead === 'R' ? -1 : 1; return stand(h.x, h.z, lerp(2.75, 2.5, this.wide), [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9].map((v) => [T.an.base.yaw + g * (0.5 + v), Math.abs(v)])); }

  // ---- camera -------------------------------------------------------------------------------------
  /** Shape of the screen: 0 = tall phone, 1 = wide. */
  get wide() { return clamp((this.stage.aspect - 0.55) / 1.1); }
  /** The view of the fight. dt = 0 puts everything at rest: previews, cuts. */
  gameCam(dt = 0) {
    const c = this.c, e = this.eye, m = this.match, S = this.set, D = this.dyn, act = m.p.act, sd = hand(S.camSide || 0, m.p.south), A = this.A.rig.anchor;
    // A living camera breathes with the fight, but it never leaves the player's back.
    const live = S.camLive === false ? 0 : S.calm ? 0.3 : 1, o = m.lean(m.p, this.rem), slip = clamp(o[0] / 0.26, -1, 1);
    const near = m.f.stun > 0 ? 0.11 : clamp((m.p.streak - 1) / 5) * 0.07 + (m.p.guardOn && !act ? 0.03 : 0);
    const gloves = this.a.fall ? [] : ['L', 'R'].filter((k) => !(act && !isDodge(act) && act.side === k)).map((k) => A['fist' + k]);
    D.step(dt, { aspect: this.stage.aspect, view: S.cam || 0, turn: S.camTurn, zoom: S.camZoom, rise: S.camRise, hand: sd, gap: c.gap, scale: this.scale, c, foe: this.b.fall ? null : this.B.rig.anchor.head, head: this.a.fall ? null : A.head, gloves, near, slip, live, time: this.real });
    e.aim(t1.copy(D.p), t2.copy(D.l), D.fov, D.roll);
    this.lamp = dt ? turnOf(this.lamp + turnOf(c.yaw - this.lamp) * (1 - Math.exp(-dt * 1.8))) : c.yaw; this.lightYaw = this.lamp; this.lightSide = sd; // the lamps take their time
  }
  /** The player is moving the camera: it follows the finger at once. */
  steer() { this.steerT = 0.35; }
  /** Shows a new framing while the fight stands still. */
  preview() { if (this.cine || this.mode !== 'fight') return false; this.gameCam(); this.eye.cut(); this.eye.update(1e-4, 1, 0); return true; }
  cornerCam() {
    const w = this.wide, h = this.A.rig.anchor.head, H = (this.seats ||= [V(), V(), V()]); if (this.t < 0.3) { H[0].copy(h); H[1].copy(this.C.rig.anchor.head); H[2].copy(h).y -= 0.02; } // the picture is made once, for how they are when it begins, and for him a little lower, on his knees: it does not open with his back, nor turn with her words
    t1.set(lerp(0.75, 0.95, w), 1.30, lerp(0.30, 0.75, w)); t2.set(lerp(2.15, 1.74, w), lerp(0.98, 1.08, w), lerp(2.42, 2.63, w)); // on a wide screen the two of them are on the left, beside the page
    const f = lerp(52, 36, w); beside(t1, t2, f, this.stage.aspect, H[1], this.edge); this.eye.aim(t1, t2, f + between(t1, t2, f, H, ...this.page)); this.lightYaw = Math.PI * 0.25; if (this.t < 0.3) this.eye.cut(); // until he is seated and she is at his side
  }
  direct(real, dt) {
    const e = this.eye, c = this.c, w = this.wide, m = this.match, K = this.set.shake ?? 1;
    let sp = 6.5, keep = null;
    if (this.mode === 'intro') {
      const t = this.t, S = this.show, cut = (k, ev) => { if (this.shot === k) return; this.shot = k; e.cut(); if (ev) this.on({ ev, who: k.at(-1) }); if (ev === 'enter') this.arena.lone(1, 5, 0.05); const L = this.arena.boards, d = ev === 'faceoff' && L?.[k.at(-1)]; if (d) L.say(d.name, d.sub, d.color, undefined, true); }; // the wall behind a face has its name
      if (t < S.ready) { const k = S.shoot(t, w, e); cut(k, { face: 'faceoff', walk: 'enter' }[k.slice(0, 4)]); sp = 9; } else {
        this.gameCam(real); if (S.big && this.shot !== 'ready') { this.arena.lights(1, 4); this.arena.lone(0, 4); } cut('ready', 'ready?'); if (t > S.ready + 1.5) { const f = this.done; this.done = null; this.mode = 'fight'; if (f) f(); } }
      return e.update(real, sp, 0);
    }
    if (this.mode === 'corner') { this.cornerCam(); e.tp.x += Math.sin(this.real * 0.5) * 0.05; return e.update(real, 3, 0); }
    const C = this.cine;
    if (C) {
      C.t += real;
      if (C.k === 'special') {
        // Low, past the opponent's flank, looking up at the player who coils and rises.
        const s = Math.sin(c.yaw), k = Math.cos(c.yaw), u = clamp(C.t / 1.1), sd = m.p.south ? -1 : 1, r = lerp(2.90, 2.25, w), at = (C.at ||= stand(c.x, c.z, r, [0, 0.2, -0.2, 0.4, -0.4, 0.65].map((v) => [c.yaw + sd * (Math.PI / 2 + lerp(0.40, 0.42, w) + v), Math.abs(v)]))), a = at.a + sd * u * lerp(-0.22, -0.16, w), d = Math.min(at.d, lerp(r, lerp(2.35, 1.95, w), u));
        t1.set(inside(c.x + Math.sin(a) * d), lerp(0.66, 1.06, u), inside(c.z + Math.cos(a) * d)); const B = this.A.rig.anchor.body, q = lerp(0.42, 0.30, w); t2.set(lerp(c.x + s * 0.10, B.x, q), lerp(1.06, 1.38, u), lerp(c.z + k * 0.10, B.z, q));
        const f0 = lerp(60, 46, w) + Math.min(12, (r - at.d) * 9), H = [this.A.rig.anchor.head, this.B.rig.anchor.head], f = f0 + abreast(t1, t2, f0, this.stage.aspect, ...H); e.aim(t1, t2, f + upright(t1, t2, f, H), -0.05 * sd); sp = 8; this.lightYaw = Math.atan2(t1.x - c.x, t1.z - c.z);
        if (!C.cut) { C.cut = true; e.cut(); }
        if (sceneOver(C, m.p.act && m.p.act.k === 'special' ? m.p.act : null, real)) this.cine = null;
      } else if (C.k === 'finish') {
        const W1 = this.who(C.who), F = FINISHERS[C.move].beats, x = W1.m.act && W1.m.act.beats ? W1.m.act : null, i = x ? F.findIndex((q) => x.t < q.t + 0.14) : -1, shot = SHOTS[C.move][i < 0 ? F.length - 1 : i];
        const south = W1.m.lead === 'R', way = c.yaw + (C.who === 'p' ? 0 : Math.PI), sd = (F[F.length - 1].hand === 'lead') === south ? 1 : -1, h1 = W1.F.rig.anchor, T1 = this.who(C.who === 'p' ? 'f' : 'p').F.rig.anchor; // from the side of the hand that will end it
        const cut = shot !== C.shot; if (cut) { C.shot = shot; C.st = 0; C.at = seat(shot, c, way, sd, w, [this.a.base, this.b.base]); }
        C.st += real; const q0 = ride(shot, C.at, c, w, C.st), { u, d } = q0, fall = x ? ss(clamp((x.t - x.hit + 0.16) / 0.26)) : 1;
        t1.set(q0.x, [lerp(0.86, 0.98, u), lerp(1.22, 1.10, u), lerp(0.62, 0.92, ss(u)), lerp(1.55, 0.95, ss(u)), lerp(2.35, 0.95, fall)][shot], q0.z);
        const eye1 = [T1.body, h1.head, T1.head, h1.head, T1.head][shot], q = [0.35, 0.45, 0.25, 0.25, 0.25][shot]; t2.set(lerp(c.x, eye1.x, q), [1.12, 1.36, lerp(1.24, 1.32, u), lerp(1.12, 1.34, u), lerp(1.38, 1.20, fall)][shot], lerp(c.z, eye1.z, q));
        const f0 = lerp([54, 52, 58, 65, 64][shot], [42, 38, 44, 46, 47][shot], w) + Math.min(12, (C.at.d - d) * 6), f = f0 + (shot > 1 || C.at.off ? abreast(t1, t2, f0, this.stage.aspect, h1.head, T1.head) : 0); e.aim(t1, t2, f + (shot || w ? upright(t1, t2, f, [h1.head, T1.head], lerp(0.74, 0.60, w)) : 0), C.at.sd * [0.03, -0.04, 0.06, 0.02, -0.05][shot]); if (cut) e.cut(); /* a cut, not a flight through the two of them */ sp = 9; this.lightYaw = Math.atan2(t1.x - c.x, t1.z - c.z);
        if (C.then) { if ((C.tail += real) > 0.62) { this.cine = C.then; this.cine.yaw = c.yaw; } } else if (!x && !(C.who === 'f' && m.p.act?.k === 'special')) this.cine = null; // live, one of mine that has only seemed to begin does not wipe his out
      } else if (C.k === 'down') {
        const T = this.who(C.who), W2 = this.who(C.who === 'p' ? 'f' : 'p').F.rig.anchor.head, down = T.an.fall && !T.an.fall.up, body = down ? t3.copy(T.an.fall.rag.at('chest')).lerp(T.an.fall.rag.at('top'), 0.5) : T.F.rig.anchor.body;
        if (down) { const p = T.an.fall.rag.at('top'); C.v = Math.max(C.h ? C.h.distanceTo(p) / Math.max(real, 0.001) : 9, (C.v || 0) * Math.exp(-real * 12)); (C.h ||= p.clone()).copy(p); }
        if (C.t < 2.35 || (down && !C.cut2 && C.t < 3.5 && (C.v > 0.4 || !(T.an.fall.way || this.match.count?.tko)))) { // the fall, until his head lies still and it is known where he will come up: past the shoulder of the one who hit, more from the side on a wide screen
          const r = lerp(3.05, 2.75, w), off = lerp(0.60, 1.20, w), way = C.yaw + (C.who === 'p' ? Math.PI : 0);
          const at = (C.at ||= { x: c.x, z: c.z, ...stand(c.x, c.z, r, [0, 0.25, 0.5, 0.8, 1.1, -0.2].flatMap((v) => [[way + C.side * (off + v), Math.abs(v)], [way - C.side * (off + v), Math.abs(v) + 0.05]]), 0.45, hidden(c, way)) }), a = at.a + C.side * C.t * 0.06 + (C.go ||= 0), q = lerp(0.92, 0.75, w);
          t1.set(inside(at.x + Math.sin(a) * at.d), 0.80 + (r - at.d) * 0.7, inside(at.z + Math.cos(a) * at.d));
          t2.set(lerp(at.x, body.x, q), Math.max(0.55, body.y * 0.8 + 0.12), lerp(at.z, body.z, q));
          const f = lerp(56, 40, w) + Math.min(12, (r - at.d) * 9), W3 = T.F.rig.anchor.head; C.go += clamp(aside(t1, W2, body) * 3, -0.9, 0.9) * real; // round the one who is up, so that he does not hide the other
          e.aim(t1, t2, f + upright(t1, t2, f, [W2, W3], lerp(0.74, 0.60, w))); if (!C.cut) { C.cut = true; e.cut(); } sp = 5;
        } else if (!down) { // getting up: the camera backs away and rises with him, where the other one is not in the way
          const { head: h, body: q } = T.F.rig.anchor, r = lerp(2.75, 2.5, w), B = T.an.fall || T.an.base, first = !C.at3, at = (C.at3 ||= { x: B.x, z: B.z, ...stand(B.x, B.z, r, [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3, 1.7, -1.7].map((v) => [(C.at2 ? C.at2.a : C.yaw) + v, Math.abs(v)]), 0.7, (x, z) => veil({ x, z }, W2, B, lerp(0.26, 0.73, w)) * 5) }), f = lerp(56, 42, w) + Math.min(12, (r - at.d) * 9);
          t1.set(inside(at.x + Math.sin(at.a) * at.d), 0.95 + (r - at.d) * 0.5, inside(at.z + Math.cos(at.a) * at.d)); t2.set(q.x, Math.max(0.45, h.y * 0.56) - (C.who === 'p' ? lerp(0.12, 0, w) : 0), q.z); // the middle of him: on his hands and knees he is long
          const top = Math.max(h.y, lerp(h.y, 1.66 * T.F.rig.scale, T.an.fall ? clamp((T.an.fall.up - 0.1) / 0.7) : 1)); // it goes up a little before him
          C.far ??= Math.hypot(W2.x - t1.x, W2.z - t1.z) > at.d; const H = { x: h.x, y: top, z: h.z }; e.aim(t1, t2, f + upright(t1, t2, f, C.far ? [H, W2] : [H], lerp(0.74, 0.60, w))); sp = 4.6; // the other one, when he is in the picture
          if (first && (!C.at2 || lost(e.p, e.l, t1, t2, W2, h, Math.atan(Math.tan(f * Math.PI / 360) * this.stage.aspect) * 0.9))) e.cut(); // not a flight from above, where the page of the KO was, nor one that loses him on the way
        } else { // the count: beside the face of the one on the canvas, or above it, the other one waiting in the distance (the player lies higher, above the thumb pads)
          const { J, p: P, q: { head: Q } } = T.F.rig, h = (C.top ||= V()).subVectors(J.headTop, J.head).applyQuaternion(Q).add(P.head), up = h.y - (C.lay = Math.min(C.lay ?? 9, h.y)), q = this.spot(C), A = this.stage.aspect, low = C.who === 'p', at = (C.at2 ||= bedside(h, t1.set(0, 0, 1).applyQuaternion(Q), t2.set(0, 1, 0).applyQuaternion(Q), { x: q.x, y: W2.y, z: q.z }, w, C.side, A, low, null, W2, T.an.fall.way?.will(V())).at), S = bedside(t3.copy(h).setY(h.y - up * 0.8), null, null, W2, w, C.side, A, low, at); // he comes up in the picture, not the picture with him
          t1.copy(S.p); t1.y += (C.t - 2.35) * 0.012; t2.copy(S.l); e.aim(t1, t2, S.fov, C.side * 0.03); if (!C.cut2) { C.cut2 = C.t; e.cut(); } sp = lerp(6, 2.5 + 4 * clamp(T.an.fall.way?.p || 0), clamp(C.t - C.cut2)); keep = { foe: T.F.rig.anchor.head }; // whoever comes to is followed, and does not run out of the picture
        }
        this.lightYaw = Math.atan2(t1.x - t2.x, t1.z - t2.z);
        // The one who is still up goes to wait where there is room, his eyes on the other.
        if (this.back && !this.net) {
          const W = this.who(C.who === 'p' ? 'f' : 'p').an.base, q = this.spot(C), x = q.x - W.x, z = q.z - W.z, d = Math.hypot(x, z), go = Math.min(d, dt * 0.95 * clamp(d * 4, 0.15, 1)); if (d > 0.01) { W.x += (x / d) * go; W.z += (z / d) * go; }
          W.yaw = turnOf(W.yaw + clamp(turnOf(Math.atan2(T.an.base.x - W.x, T.an.base.z - W.z) - W.yaw) * 3, -1.6, 1.6) * dt); this.free = true;
        }
      } else if (C.k === 'lost') {
        // He lies there and the ring stands still: from above, slowly farther away. On a tall screen seen from his feet, high in the picture, on a wide one from his side, on the left: the rest belongs to the page.
        const T = this.who(C.who), G2 = T.an.fall?.rag, h = G2 ? G2.at('top') : T.F.rig.anchor.head, q = G2 ? G2.at('pelvis') : T.F.rig.anchor.body, x = lerp(q.x, h.x, 0.45), z = lerp(q.z, h.z, 0.45), way = Math.atan2(q.x - h.x, q.z - h.z), side = w > 0.45, r = lerp(1.15, 1.5, w); if (C.side !== side) { C.side = side; C.up = null; C.cut = false; } // the phone has been turned
        const at = (C.up ||= { x, z, ...stand(x, z, r, (side ? [Math.PI / 2, -Math.PI / 2] : [0]).flatMap((a) => [0, 0.3, -0.3, 0.6, -0.6].map((v) => [way + a + v, Math.abs(v)])), 0.5) }), a = at.a + Math.min(0.5, C.t * 0.035), up = lerp(3.05, 2.6, w) + Math.min(0.55, C.t * 0.07) + (r - at.d) * 0.5;
        t1.set(inside(at.x + Math.sin(a) * at.d), up, inside(at.z + Math.cos(a) * at.d)); const dx = at.x - t1.x, dz = at.z - t1.z, L = Math.hypot(dx, dz) || 1, low = C.alone ? 0.1 : lerp(0.62, 0.42, w), far = C.alone ? 0 : lerp(0, 1.05, w); // alone: there is no page to leave room for
        t2.set(at.x - (dx / L) * low - (dz / L) * far, 0.1, at.z - (dz / L) * low + (dx / L) * far); e.aim(t1, t2, lerp(56, 44, w), 0.05 * Math.sin(C.t * 0.25)); if (!C.cut) { C.cut = true; e.cut(); } sp = 2.2; this.lightYaw = a + 2.4;
        if (this.back && this.free) { const W = this.who(C.who === 'p' ? 'f' : 'p').an.base; W.yaw = turnOf(W.yaw + clamp(turnOf(Math.atan2(at.x - W.x, at.z - W.z) - W.yaw) * 3, -1.6, 1.6) * dt); }
      } else if (C.k === 'beaten') {
        // On his feet, but he has lost: his face, and beside it, farther back and out of focus, the arms of the other one go up.
        if (C.t < 0.3) this.gameCam(real); else {
          const n = Math.sin(c.yaw), k = Math.cos(c.yaw), u = C.t - 0.3, h = this.A.rig.anchor.head; if (!C.cut) { this.free = true; this.a.place(-n * 0.35, -k * 0.35, c.yaw + Math.PI + 0.25); const o = lerp(0.58, 1.05, w); this.b.place(n * 1.9 - k * o, k * 1.9 + n * o, c.yaw + Math.PI); this.b.hold = 'roar'; this.a.update(1e-3, m.p, this.b); this.b.update(1e-3, m.f, this.a); }
          const r = lerp(1.75, 1.95, w) - u * 0.08, o = lerp(0.11, 0.36, w); t1.set(-n * (0.35 + r) - k * 0.1, h.y - 0.12, -k * (0.35 + r) + n * 0.1); t2.set(h.x - k * o, h.y - lerp(0.30, 0.12, w), h.z + n * o); const f = lerp(46, 32, w); e.aim(t1, t2, f + between(t1, t2, f, h, ...this.page), 0.02); if (!C.cut) { C.cut = true; e.cut(); } sp = 5; this.lightYaw = c.yaw + 0.8;
        }
      } else if (C.k === 'finale' && C.at) { // until then the eye stays where the end has found it: on its way to him it would go through whoever stands there
        const T = this.who(C.who), h = T.F.rig.anchor.head, y = T.an.base.yaw, g = T.m.lead === 'R' ? -1 : 1, r = lerp(2.75, 2.5, w), at = C.at, a = at.a - g * C.t * 0.10, d = Math.min(at.d, r - Math.min(0.5, C.t * 0.08));
        t1.set(inside(h.x + Math.sin(a) * d), 1.05, inside(h.z + Math.cos(a) * d)); const fx = h.x - t1.x, fz = h.z - t1.z, L = Math.hypot(fx, fz) || 1; t2.set(h.x - (fz / L) * 0.66 * w, lerp(1.30, 1.34, w), h.z + (fx / L) * 0.66 * w); const f = lerp(54, 42, w) + Math.min(14, (r - at.d) * 12); e.aim(t1, t2, f + between(t1, t2, f, h, ...this.page)); if (!C.cut) { C.cut = true; e.cut(); } sp = 3; this.lightYaw = y + Math.PI;
      }
    } else if (cutBack(this.wasCine, C)) { this.gameCam(); e.cut(); } // back behind the player with a cut, as it left
    else { this.gameCam(real); if (this.steerT > 0) { this.steerT -= real; sp = 18; } }
    this.wasCine = !!C;
    if (m.phase === 'fight') this.free = false;
    e.update(real, sp, K, C || this.free ? keep : { foe: this.b.fall ? null : this.B.rig.anchor.head, me: this.a.fall ? null : this.A.rig.p.chest });
  }

  resize() { this.eye.cam.aspect = this.stage.aspect; this.eye.cam.updateProjectionMatrix(); }
  render() { if (this.eye.cam.aspect !== this.stage.aspect) this.resize(); this.stage.render(this.scene, this.eye.cam, this.real); }
  dispose() {
    this.gone = true; this.stage.fx.soft = 0;
    if (this.host) { const u = this.A.skinMat.userData.u; u.uFlush.value = u.uHit.value.w = 0; this.B.dispose(); Object.assign(this.stage.fx, { zoom: 0, shift: 0, flash: 0, vignette: 0.72 }); return; } // what was lent stays where it is, as it was
    this.A.dispose(); this.B.dispose(); this.fx.dispose();
    if (this.C) { this.C.hands?.('gloves'); if (!this.lent) this.C.dispose(); else if (this.home) this.home.add(this.C.group); else this.C.group.removeFromParent(); } // the gym gets its trainer back where she was
    if (this.stool) { this.stool.removeFromParent(); this.stool.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
    this.arena.leave();
    Object.assign(this.stage.fx, { zoom: 0, shift: 0, flash: 0, vignette: 0.75 });
  }
}

/** Penalty for places where the one who hit stands in front of the one who falls. */
function hidden(c, way) {
  const s = Math.sin(way), k = Math.cos(way);
  return (x, z) => {
    const ux = c.x + s * 0.5 - x, uz = c.z + k * 0.5 - z, vx = c.x - s * 1.1 - x, vz = c.z - k * 1.1 - z, U = Math.hypot(ux, uz) || 1, L = Math.hypot(vx, vz) || 1;
    return U < L ? Math.max(0, 0.38 / U + 0.32 / L - Math.acos(clamp((ux * vx + uz * vz) / (U * L), -1, 1))) * 3 : 0;
  };
}
/** Turns the camera so that two heads are the same way from the middle of the picture, and says how much wider it has to look for both, shoulders and all. */
function abreast(p, l, fov, aspect, A, B) {
  const way = (q) => Math.atan2(q.x - p.x, q.z - p.z), room = (q) => Math.asin(Math.min(0.9, 0.25 / Math.max(0.3, Math.hypot(q.x - p.x, q.z - p.z)))), a = way(A), b = a + Math.atan2(Math.sin(way(B) - a), Math.cos(way(B) - a)), s = Math.sign(b - a) || 1;
  const from = a - s * room(A), to = b + s * room(B), mid = (from + to) / 2, d = Math.hypot(l.x - p.x, l.z - p.z); l.x = p.x + Math.sin(mid) * d; l.z = p.z + Math.cos(mid) * d;
  return clamp((2 * Math.atan(Math.tan(Math.min(1.2, Math.abs(to - from) / 2)) / aspect) * 180) / Math.PI - fov, 0, 16);
}
/** Where to stand r metres from (x, z): the bearing with the most room among [angle, penalty] pairs. */
function stand(x, z, r, list, strict = 0.45, extra = null) {
  let best = null;
  for (const [a, k] of list) {
    const s = Math.sin(a), c = Math.cos(a), d = room(x, z, a, r), cost = k * strict + (r - d) + (extra ? extra(x + s * d, z + c * d) : 0);
    if (!best || cost < best.cost) best = { a, d, cost };
  }
  return best;
}

function stool() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#7a1a1a', roughness: 0.5 }), k = new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: 0.4, metalness: 0.6 });
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.19, 0.07, 24), m); seat.position.y = 0.46; seat.castShadow = true; g.add(seat);
  const leg = new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, l = new THREE.Mesh(leg, k); l.position.set(Math.cos(a) * 0.16, 0.225, Math.sin(a) * 0.16); l.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18); g.add(l); }
  return g;
}
