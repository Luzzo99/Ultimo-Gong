// The gym between fights: title scene, menus with the boxer in view, the exercises and Ada's lesson. Some exercises go by the clock
// (beat.js), others (floor.js) and the lesson (spar.js) are real fights led by a script, and sparring (sparring.js) is a round of the ring held here. Those with a scene of their own are in scenes.js.
import * as THREE from 'three';
import { Arena } from './arena.js';
import { Bout, Eye } from './bout.js';
import { Fx, shine, signal } from './fx.js';
import { ADA } from './looks.js';
import { nobody } from './cast.js';
import { make, POSE } from './poses.js';
import { CH } from './rig.js';
import { FLICK, LAND } from './drills.js';
import { exercise } from './exercise.js';
import { SCENES } from './scenes.js';
import { KINDS, LIVE } from './games.js';
import { arrowMesh, ballMesh, markMesh, tapeMesh } from './props.js';
import { PUNCH } from './sim.js';
import { Follow, frame, hand } from './camera.js';
import { ahead } from './feet.js';
import { DODGE, isDodge, turnOf } from './moves.js';
import { hasteOf, newPair, watch } from './pair.js';
import { sideOf } from './app-ring.js';
import { obey, Spar } from './spar.js';
import { shift } from './shot.js';
import { reveal } from './stage.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const t1 = V(), t2 = V(), t3 = V();

// Ada's mitts, one pose per punch and side. s = +1: her left mitt (channel L).
const UP = { pel: [0, -0.05, 0], pelR: [0.02, -0.18, 0], spn: [0.10, 0.02, 0], hed: [0.06, 0, 0], heeR: [0.1, 0] };
const PAD = {
  rest: (s) => ({ han: [0.23 * s, 0.06, 0.36], dir: [-0.10 * s, 1, 0.05], dor: [0.15 * s, -0.1, -1], pol: [0.6 * s, -1, 0] }),
  straight: (s) => ({ han: [0.21 * s, 0.16, 0.42], dir: [-0.05 * s, 1, -0.10], dor: [0.05 * s, -0.1, -1], pol: [0.6 * s, -1, 0] }),
  hook: (s) => ({ han: [0.16 * s, 0.14, 0.42], dir: [-0.02 * s, 1, 0.04], dor: [-1 * s, 0, -0.22], pol: [0.7 * s, -1, 0] }), // upright, square to a glove that comes level
  upper: (s) => ({ han: [0.18 * s, 0.05, 0.42], dir: [-0.35 * s, 0.05, 1], dor: [0, 1, -0.15], pol: [0.9 * s, -0.5, 0] }),
  body: (s) => ({ han: [0.17 * s, -0.24, 0.36], dir: [-0.55 * s, 0.75, 0.10], dor: [0, 0, -1], pol: [1 * s, -0.5, -0.2] }),
};
const pads = (l, r) => { const a = PAD[l](1), b = PAD[r](-1); return make(POSE.ready, { ...UP, hanL: a.han, dirL: a.dir, dorL: a.dor, polL: a.pol, hanR: b.han, dirR: b.dir, dorR: b.dor, polR: b.pol, claL: [0.04, 0.2], claR: [0.04, 0.2] }); };
const POSES = {}; for (const a in PAD) for (const b in PAD) POSES[a + b] = pads(a, b);
const IDLE = make(POSE.ready, { ...UP, pel: [0, -0.015, 0], spn: [0.04, 0.02, 0], claL: [-0.08, 0], claR: [-0.08, 0], hanL: [0.24, -0.42, 0.10], dirL: [0.05, -1, 0.25], dorL: [1, 0, 0.1], polL: [0.6, 0, -1], hanR: [-0.24, -0.42, 0.10], dirR: [-0.05, -1, 0.25], dorR: [-1, 0, 0.1], polR: [-0.6, 0, -1] });
const HANDS = make(POSE.ready, { pel: [0, -0.03, 0], pelR: [0, 0, 0], spn: [0.05, 0, 0], hed: [0.05, 0, 0], claL: [-0.12, -0.04], claR: [-0.12, -0.04], hanL: [0.35, -0.40, 0.22], dirL: [0.75, -0.05, 0.66], dorL: [0.2, 0.9, 0], polL: [-0.05, -0.8, -1], hanR: [-0.35, -0.40, 0.22], dirR: [-0.75, -0.05, 0.66], dorR: [-0.2, 0.9, 0], polR: [0.05, -0.8, -1], heeL: [0.25, 0], heeR: [0.25, 0], fooL: [-0.05, -0.16, 0.25], fooR: [0.05, 0.14, 0.85] });

// Under the speed bag: both fists up, close to the leather; see rolls().
const QUICK = make(POSE.ready, { pel: [0, -0.03, 0], pelR: [0.02, -0.16, 0], spn: [0.04, 0.02, 0], hed: [-0.02, 0, 0], claL: [0.10, 0.20], claR: [0.10, 0.20], hanL: [0.085, 0.17, 0.33], dirL: [-0.30, 0.62, 0.72], dorL: [0.35, 0.70, -0.45], polL: [0.8, -0.8, 0], hanR: [-0.085, 0.17, 0.33], dirR: [0.30, 0.62, 0.72], dorR: [-0.35, 0.70, -0.45], polR: [-0.8, -0.8, 0], heeR: [0.2, 0] });
const PEAR = { y: 1.90, z: -0.25 }; // the board of the speed bag, on a body of 1.80 m
const MIDDLE = { x: 0, z: 0 };
const REST = 1.1; // seconds between the last bell of a sparring round and the page with the marks
const ASIDE = { rope: -0.80, fast: -0.64, bag: -0.54, ball: -0.54 }; // how far the picture moves over on a screen that lies down, while the page is there
const facesAda = (n) => n === 'mitts' || n === 'camera' || LIVE.includes(n);

export class Gym {
  /** place: whose gym it is, '' for the one at home (see GYMS in halls.js). */
  constructor(stage, cast, { sound, set, on, place = '' }) {
    Object.assign(this, { stage, cast, sound, set, on: on || (() => {}) });
    this.scene = new THREE.Scene();
    this.place = place; this.arena = null; // the walls are put up the first time somebody comes in: see move()
    this.eye = new Eye(stage.aspect);
    this.fx = new Fx(this.scene, { blood: false, tier: stage.own });
    this.ball = ballMesh();
    this.name = ''; this.t = 0; this.stopT = 0; this.timers = []; this.spot = nobody();
    this.bagX = 0; this.bagV = 0; this.bagS = this.bagW = 0; this.drill = null; this.spar = null; this.turnY = 0; this.stepT = 9; this.stepK = this.home = 0;
    this.pair = newPair(); this.dyn = new Follow(); this.lamp = 0; this.mark = markMesh(); this.tape = tapeMesh(); this.arrow = arrowMesh(); this.fist = { L: 9, R: 9 }; this.quick = QUICK.slice();
    this.ring = null; // the round of sparring that is going on: see square()
    this.own = {}; this.beside = [0, 0]; this.extra = null; // the scenes of scenes.js that have been made so far, and the one on the screen
  }
  /** The exercise in progress, whichever kind it is: what the screen shows and the career counts. */
  get game() { return this.drill || (this.spar && this.spar.y ? this.spar : null); }
  /** What is being done now: the exercise itself, or the station of a circuit. */
  get doing() { const D = this.drill; return D && D.station ? D.station : D; }
  later(t, f) { this.timers.push({ t, f }); }
  sceneOf(n) { return SCENES[n] ? (this.own[n] ||= new SCENES[n](this)) : null; }
  // The two bodies, their things: lent by the cast, see cast.js.
  get A() { return this.cast.A; } get a() { return this.cast.a; } get fa() { return this.cast.fa; } get C() { return this.cast.C; } get b() { return this.cast.b; } get fb() { return this.cast.fb; }
  get gong() { return this.cast.gong; } get bag() { return this.cast.bag; } get rope() { return this.cast.rope; }

  /** Shows this boxer. Only gear changes keep the same body. */
  player(p) { const other = this.cast.player(p); this.fx.setColors(p.look.gloves.main, ADA.gloves.palm); if (other && this.inside) this.pose(); }
  /** These walls are up. */
  ready(place) { return !!this.arena && this.place === place; }
  /** Puts up the gym of another place of the tour, or the first one. */
  move(place) {
    if (this.ready(place)) return; const inside = this.inside; if (this.arena) { this.gong.removeFromParent(); this.arena.dispose(); }
    this.place = place; this.arena = new Arena('palestra', this.stage, place); if (inside) this.enter();
  }
  /** Under the poster: what the exercises show only later (the bag, the ball, the rope, the marks on the floor, the sparks) is drawn once,
   *  so that nothing has to be made in the first second of an exercise. Returns what puts everything back. */
  warm() {
    if (this.ring) return reveal(this.scene); const all = [this.C.group, this.bag, this.ball, this.rope.mesh, this.mark, this.tape, this.arrow, ...Object.keys(SCENES).flatMap((n) => this.sceneOf(n).things())], out = all.filter((o) => !o.parent); this.scene.add(...out); const back = reveal(this.scene);
    return () => { back(); this.scene.remove(...out); };
  }
  /** Everybody comes in. */
  enter() {
    this.move(this.place); this.inside = true; this.arena.enter(this.scene); this.arena.lights(1); this.arena.dim = 1; Object.assign(this.stage.fx, { vignette: 0.72, zoom: 0, shift: 0, flash: 0, fade: 1, soft: 0 });
    this.arena.group.add(this.gong); this.gong.position.set(0, 2.53, -9.3); if (this.A) this.scene.add(this.A.group); this.name = ''; this.air();
  }
  /** What a big room sounds like when nobody speaks, and somebody else who trains in it. */
  air() { this.sound?.place('aria', 0.09); }
  leave() { if (this.ring) this.stop(); if (this.extra) this.extra.leave(); this.extra = null; this.arena.leave(); this.inside = false; this.drill = this.spar = null; this.scene.remove(this.C.group, this.bag, this.rope.mesh); this.sound?.place(''); }

  /** name: hub (nobody trains), camera, or an exercise. cut = jump instead of gliding. */
  view(name, { cut = false } = {}) {
    const was = this.name; this.name = name; this.vt = 0; this.cutNext = cut || !was;
    if (was === name) return; if (this.extra) this.extra.leave(); this.extra = this.sceneOf(name); this.pose();
  }
  /** Puts everybody where the current view wants them. */
  pose() {
    if (!this.A) return;
    const n = this.name, a = this.a, b = this.b, facing = facesAda(n) || n === 'bag' || n === 'ball';
    if (this.spar) return this.poseSpar();
    this.timers.length = 0; this.fa.act = this.fb.act = null; this.fa.guardOn = false; a.hold = null; a.hop = 0; b.hold = IDLE; b.holdD = 0.3; this.nextMove = 1.5;
    this.scene.remove(this.C.group, this.bag, this.ball, this.rope.mesh, this.mark, this.tape, this.arrow); this.off = 0; this.stepT = 9; this.stepK = 0; b.spot = null;
    if (facing) a.place(0, n === 'bag' ? 0.28 : n === 'ball' ? 0.24 : 0.60, PI);
    else a.place(0, 0, n === 'rope' ? 0 : -0.12);
    if (n === 'mitts' || LIVE.includes(n)) { b.place(0.11 * (this.fa.south ? -1 : 1), -0.60, 0); b.hold = POSES.restrest; this.scene.add(this.C.group); }
    if (n === 'camera') { a.place(0, 0.64, PI); b.place(0, -0.64, 0); b.hold = null; this.scene.add(this.C.group); }
    if (n === 'hub') { b.place(this.wide > 0.6 ? 0.95 : 0.62, -1.35, -0.32); this.scene.add(this.C.group); }
    if (n === 'bag') { this.bag.position.set(0, 3.4, -0.62); this.scene.add(this.bag); this.bagX = this.bagV = this.bagS = this.bagW = this.bag.userData.twist = this.bag.userData.spin = 0; }
    if (n === 'ball') { a.hold = this.quick; a.holdD = 0.2; this.fist.L = this.fist.R = 9; const k = this.A.rig.scale; this.ball.position.set(0, PEAR.y * k, PEAR.z); this.ball.userData.swing.rotation.x = 0; this.scene.add(this.ball); }
    if (n === 'rope') { a.hold = HANDS; a.holdD = 0.2; this.scene.add(this.rope.mesh); }
    if (this.extra) this.extra.pose();
    a.update(1 / 60, this.fa, null); b.update(1 / 60, this.fb, null);
  }
  get wide() { return clamp((this.stage.aspect - 0.55) / 1.1); }

  // ---- things that happen ---------------------------------------------------------------
  throwAt(f, type, side, spot, hit = LAND, opt = {}) {
    f.act = { k: 'punch', type, side, rear: side !== f.lead, t: 0, hit, end: hit + PUNCH[type].lead.rec * (opt.rec || 0.9), done: false, opt, feint: false };
    if (spot) this.spot.spot.copy(spot);
    return f.act;
  }
  /** size, south: those that the server has written on the ticket of a session, for whoever is on it; else those of whoever is here. lv, look: for sparring, how far the career is and how the mate is dressed. */
  start(kind, { level = 0, seed = 1, player, size, lv = 0, look, south = this.fa.south } = {}) {
    if (LIVE.includes(kind)) { this.spar = exercise(kind, { level, seed, south, player, lv, size: size || { p: this.A.rig.scale, f: this.C.rig.scale } }); if (this.spar.foe) this.square(player, look); this.name = ''; return this.view('floor', { cut: true }); }
    this.drill = exercise(kind, { level, seed, south }); this.station(this.doing.kind);
  }
  /** In front of what he has to do now: at the beginning, and at every station of a circuit. */
  station(kind) { this.view(kind, { cut: true }); this.padNote = null; this.jumpT = 9; this.knock = this.lastTurn = 0; this.twice = false; }
  clear(d) { const u = this.arena?.set?.material?.uniforms.uClear; if (u) u.value = d; }
  stop() { if (this.ring) { this.ring.dispose(); this.ring = null; this.clear(0); this.timers.length = 0; this.dyn = new Follow(); this.fx.setColors(this.A.look.gloves.main, ADA.gloves.palm); } for (const w of [this.A, this.C]) for (const k of 'LR') w.gloveMat[k].userData.u.uGlow.value = 0; this.drill = this.spar = null; this.cue = null; this.mark.visible = this.arrow.visible = false; this.b.spot = null; for (let i = 0; i < 4; i++) this.fx.cue(i, t1, 0, 'n', 0); for (const s of 'LR') this.C.gloveMat[s].userData.u.uGlow.value = 0; }

  /** Where the glove has to land on Ada's mitt for this punch. */
  mittSpot(type, side, out) {
    const p = this.C.rig.anchor['fist' + (side === 'L' ? 'R' : 'L')], s = side === 'L' ? -1 : 1, y = this.a.base.yaw, c = Math.cos(y), n = Math.sin(y); // s: his left or right
    out.copy(p);
    if (type === 'hook') { out.x -= c * s * 0.095; out.z += n * s * 0.095; } else if (type === 'upper') out.y -= 0.095; else { out.x -= n * 0.090; out.z -= c * 0.090; }
    if (type !== 'upper') out.y -= 0.035;
    return out;
  }
  /** Player commands, already filtered by main. */
  command(c) {
    if (!this.A) return;
    if (c.k === 'empty') return this.spar?.empty?.(); if (this.spar) { const S = this.spar; if (S.s && S.s.tap && (c.k === 'punch' || c.k === 'special')) S.tap(); else if (!S.obeys || S.obeys(c)) obey(S.m, c, this.dyn.az); return; }
    if (c.k === 'move') return; // here he comes back to his place by himself
    const f = this.fa, n = this.name, D = this.drill, W = this.doing;
    if (c.k === 'dash') { const s = W && W.next; c = { k: 'dodge', dir: Math.abs(c.x) > 0.3 ? Math.sign(c.x) : s && s.act === 'slip' && s.side === 'L' ? -1 : 1 }; } // away from the glove that she is about to throw
    if (c.k === 'dodge' && n === 'mitts' && this.stepT > DODGE.side.again) { f.act = { k: 'side', dir: c.dir, t: 0, end: 0.40 }; this.stepT = 0; this.stepK = c.dir; this.home = this.off || 0; if (this.sound) this.sound.play('swish', { v: 0.35 }); }
    if (!D) return; const note = W.next; if (c.k === 'punch' && !c.side) c = { ...c, side: (note && note.type === c.type && note.side) || ((c.type === 'upper') !== !!f.south ? 'R' : 'L') }; const used = D.tell(c); // a gesture that does not say which hand is the one that was asked for
    if (this.extra) return this.extra.command(c, used, note);
    if (c.k !== 'punch' || n === 'rope') return;
    if (n === 'ball') { if (used) this.fist[c.side] = 0; return; }
    // The punch is always thrown; it lands on the target when it answers a note.
    const spot = n === 'bag' ? t1.set(c.side === 'L' ? -0.05 : 0.05, c.type === 'body' ? 1.10 : c.type === 'upper' ? 1.26 : 1.38, -0.62 + 0.29) : this.mittSpot(note && used && note.type ? note.type : c.type, c.side, t1);
    if (n === 'bag' && c.type === 'hook') { spot.x = c.side === 'L' ? -0.20 : 0.20; spot.z -= 0.16; }
    const a = this.throwAt(f, c.type, c.side, spot, c.type === 'straight' ? LAND : LAND + 0.03); if (this.sound) this.sound.play('whoosh', { v: 0.22, at: 0.05, pan: sideOf(c, true) * 0.15 }); if (used && note.q > 0) this.later(a.hit, () => this.contact(note, c));
  }
  contact(note, c) {
    const p = this.a.rig.anchor['fist' + c.side], strong = note.q >= 1, s = c.side === 'L' ? 1 : -1, big = !note.of || note.j === note.of - 1; // the last blow of a series has all the weight
    this.a.squash[c.side] = 0.25; this.eye.shake(strong ? 0.30 : 0.16); this.stopT = strong ? 0.045 : 0.02;
    if (this.name === 'bag') { const u = this.bag.userData, hook = c.type === 'hook', W = (strong ? 1.6 : 1.0) * (big ? 1.2 : 0.8); this.bagV += W * (hook ? 0.6 : 1); u.spin = (u.spin || 0) + s * (hook ? 2.6 : 1.0); if (hook) this.bagW += s * W * 0.17; // a hook turns the leather with the glove and sends the bag to the other side
      this.fx.impact(p, hook ? t2.set(s, 0.1, -0.15) : t2.set(0, 0.3, -1), strong ? 0.75 : 0.4, { wet: 0.8 }); if (this.sound) this.sound.play(!strong ? 'body' : !big ? 'jab' : hook ? 'hook' : c.type === 'upper' ? 'upper' : 'heavy', { v: strong ? 0.75 : 0.5, room: 0.25 }); } else {
      this.fx.block(p, strong ? 12 : 5); if (strong) this.fx.cards.put(1, p, 0.09, [1.5, 1.0, 0.4], 0.22, { grow: 2 });
      if (c.type === 'hook') { this.b.sp.spn.kick(-0.3, s * 1.2, -s * 0.9); this.b.sp.pel.kick(s * 0.12, 0, 0); this.b.lagS.kick(s * 1.3, 0, -0.2); } else this.b.sp.spn.kick(-1.2, -s * 1.6, 0); if (this.sound) this.sound.play('block', { v: strong ? 0.9 : 0.55, r: strong ? 1.25 : 1.05, room: 0.25 });
    }
    this.on({ ev: 'contact', strong });
  }

  // ---- Ada's lesson: a fight with a script, see spar.js ---------------------------------------------
  startLesson(player, auto) {
    this.spar = new Spar({ player, auto, south: this.fa.south, size: { p: this.A.rig.scale, f: this.C.rig.scale } }); this.name = '';
    this.view('lesson', { cut: true }); this.spar.next();
  }
  lessonTap() { if (this.spar) this.spar.tap(); }
  /** Sparring is a round of the ring held in the gym: the same scene as a fight (bout.js) between these walls, on a square of tape, with the body the
   *  player has here. Only the mate is made for it, and goes away with it. */
  square(player, look) {
    const { foe, m } = this.spar; this.ring = new Bout({ stage: this.stage, arena: this.arena, player, foe, foeLook: look, match: m, set: this.set, host: this, on: (e) => this.ringEvent(e) }); this.aside(0, 0); this.ring.mode = 'fight'; this.dyn = this.ring.dyn; this.clear(7); // the floor that they fight on is in focus, the walls are not; the page is gone, and camera() does not run while the ring has the eye
  }
  /** After the last bell the two of them lower their hands, and only then somebody counts. */
  ringEvent(e) { if (e.ev !== 'end') return this.on(e); this.a.hold = this.ring.b.hold = 'rest'; this.a.holdD = this.ring.b.holdD = 0.4; this.later(REST, () => this.on(e)); }
  poseSpar() {
    if (this.ring) { this.timers.length = 0; this.a.hold = null; this.a.hop = 0; this.scene.remove(this.C.group, this.bag, this.ball, this.rope.mesh, this.mark, this.arrow); this.scene.add(this.tape); this.ring.settle(); this.ring.gameCam(); this.cutNext = false; return this.eye.cut(); }
    const { m } = this.spar; this.timers.length = 0; this.a.hold = null; this.a.hop = 0; this.b.hold = IDLE; this.b.holdD = 0.3; this.b.spot = null; this.scene.remove(this.bag, this.ball, this.rope.mesh); this.scene.add(this.C.group, this.mark, this.arrow, this.tape);
    for (const [an, q] of [[this.a, m.p], [this.b, m.f]]) an.place(q.x, q.z, q.yaw);
    watch(this.pair, m.p, m.f); this.lamp = this.pair.yaw; this.dyn = new Follow(); this.a.update(1 / 60, m.p, this.b); this.b.update(1 / 60, m.f, this.a);
  }
  /** Bodies, mitts, lights and floor follow the rules. */
  sparStep(dt) {
    const S = this.spar; for (const e of S.step(dt)) { this.sparEvent(e); if (this.spar !== S) return; }
    const { m, rem, s } = S, w = this.b, hit = m.p.act && m.p.act.k === 'punch' ? m.p.act : null, busy = m.f.act && m.f.act.k === 'punch', N = S.now, lit = N && (N.k === 'light' || N.k === 'open' || N.k === 'strike') ? N : null, sd = lit && (lit.side === 'L' ? 'R' : 'L');
    for (const [an, q] of [[this.a, m.p], [w, m.f]]) { const o = ahead(q, rem); an.base.x = o.x; an.base.z = o.z; an.base.yaw = o.yaw; }
    watch(this.pair, this.a.base, w.base, dt, hasteOf(m.p, m.clock));
    // The mitt goes where the punch arrives; otherwise both are up, or one opens and waits, or she throws one herself.
    const open = busy ? null : hit ? POSES[hit.side === 'R' ? hit.type + 'rest' : 'rest' + hit.type] : lit ? POSES[sd === 'L' ? 'straightrest' : 'reststraight'] : s && s.tap ? IDLE : POSES.restrest; if (w.hold !== open) { w.holdD = hit || lit ? 0.10 : 0.28; w.hold = open; }
    w.spot = hit ? this.mittSpot(hit.type, hit.side, this.mitt || (this.mitt = V())) : null;
    const q = signal(m.f, rem), go = lit ? { side: sd, kind: 'go', k: 0.55 + 0.45 * Math.sin(lit.t * 16) ** 2, sent: true } : null; for (const k of 'LR') shine(this.C.gloveMat[k], q && q.side === k ? q : go && go.side === k ? go : null, 1, dt);
    const span = lit ? clamp(lit.t / (S.kind === 'dodge' ? S.L.light[0] : S.kind === 'block' ? S.L.open : 1.5)) : 0;
    this.fx.cue(0, q ? this.C.rig.anchor['fist' + q.side] : lit ? this.C.rig.anchor['fist' + sd] : t1, q ? q.k : span, q ? q.kind : lit ? 'go' : '', q ? (q.sent ? 1.4 : 1) : lit ? 1.3 : 0);
    for (const k of 'LR') { const g = this.A.gloveMat[k].userData.u, load = m.p.counter > 0 ? 0 : m.p.load, lit = m.p.counter > 0 && !S.y ? (m.p.loaded.includes(k) ? 0.55 : 0.12) : load > 0 ? 0.10 + 0.40 * load : 0; if (lit > 0) g.uGlowCol.value.set(load > 0 ? '#ff6a2a' : '#ffb52e'); g.uGlow.value += (lit - g.uGlow.value) * (1 - Math.exp(-dt * 14)); }
    const M = this.mark, u = M.userData, A = this.arrow; M.visible = !!S.mark; if (S.mark) { M.position.set(S.mark.x, 0, S.mark.z); const k = 0.5 + 0.5 * Math.sin(this.t * 5); u.ring.scale.setScalar(1 + 0.10 * k); u.glow.scale.y = 0.8 + 0.35 * k; const T = N && N.k === 'mark' ? clamp(1 - N.t / N.time) : -1; u.time.visible = T >= 0; u.time.scale.setScalar(1 + 1.5 * Math.max(0, T)); u.tint(S.mark.hot ? '#37e08a' : T >= 0 && T < 0.3 ? '#ff5a35' : '#ffb52e'); }
    const far = S.kind === 'feet' && S.mark ? Math.hypot(S.mark.x - m.p.x, S.mark.z - m.p.z) : 0; A.visible = far > 0.5; if (A.visible) { A.position.set(this.a.base.x, 0, this.a.base.z); A.rotation.y = Math.atan2(S.mark.x - m.p.x, S.mark.z - m.p.z); A.userData.a.material.color.set(S.mark.hot ? '#37e08a' : '#ffb52e'); }
    if (S.y) this.liveCue(S, N, lit, sd);
  }
  /** What the screen says while Ada works with him: the glove to use now and, at the first level, the way out. */
  liveCue(S, N, lit, sd) {
    const cue = (this.cue = { show: !!lit, go: true, k: 1, side: lit ? lit.side : '', type: 'straight', now: '' }); if (lit) { t2.copy(this.C.rig.anchor['fist' + sd]).project(this.eye.cam); cue.x = (t2.x * 0.5 + 0.5) * this.stage.w; cue.y = (-t2.y * 0.5 + 0.5) * this.stage.h; }
    const a = S.m.f.act, left = a && a.k === 'punch' && !a.feint && !a.done ? a.hit - a.t : 9; if (S.level === 0 && left < 0.5 && left > 0.04) cue.now = S.kind === 'block' ? 'guard' : a.side === 'L' ? 'left' : 'right';
  }
  sparEvent(e) {
    const A = this.a, B = this.b, S = this.sound, me = e.who === 'p', play = (n, o) => { if (S) S.play(n, o); };
    if (e.ev === 'punch') { if (me && e.again && this.swish) { try { this.swish.stop(); } catch { /* already over */ } } const w = S ? S.play('whoosh', { v: (me ? 0.22 : 0.28) * (e.move && !e.i ? 0.5 : 1), at: Math.max(0, e.hit - 0.13), pan: sideOf(e, me) * 0.15 }) : null; if (me) this.swish = w; }
    if (e.ev === 'loaded' && me) play('tick', { v: 0.45, r: 0.7 });
    if (e.ev === 'dodge') { play('swish', { v: me ? 0.30 : 0.18 }); if (e.move === 'pivot' || e.move === 'side' || e.move === 'back') play('squeak', { v: 0.10, at: 0.05 }); }
    if (e.ev === 'slip' && me) { this.fx.perfect(this.A.rig.anchor.head); play('perfect', { v: e.perfect ? 0.6 : 0.35 }); }
    if ((e.ev === 'hit' || e.ev === 'block') && !me) { A.recoil({ ...e, power: 0.5 }); this.contact({ q: 1 }, { side: e.side, type: e.type }); }
    if (e.ev === 'block' && me) { A.react({ ...e, power: 0.4 }); B.recoil({ ...e, power: 0.5 }); this.fx.block(t1.copy(this.C.rig.anchor['fist' + e.side]), 8); play('block', { v: 0.7 }); }
    if (e.ev === 'parry') { B.react(e); A.swat(e); this.fx.parry(t1.copy(this.C.rig.anchor['fist' + e.side])); play('parry', { v: 0.5 }); play('block', { v: 0.6 }); }
    if (e.ev === 'hit' && me) { A.react({ ...e, power: 0.2 }); B.recoil({ ...e, power: 0.3 }); this.eye.shake(0.3); this.fx.impact(t1.copy(this.C.rig.anchor['fist' + e.side]), t2.set(Math.sin(B.base.yaw), 0, Math.cos(B.base.yaw)), 0.25, { body: e.body, wet: 0.5 }); play('body', { v: 0.45 }); }
    if (e.ev === 'lessonMark' || e.ev === 'place') play('tick', { v: e.hot ? 0.8 : 0.5 });
    if (e.ev === 'light') play('tick', { v: 0.7, r: 1.5 });
    if (e.ev === 'reached') { play('tock', { v: 0.45, r: 1.25 }); this.fx.cards.put(1, t1.set(e.x, 0.08, e.z), 0.22, [1.6, 1.0, 0.3], 0.30, { grow: 2.2 }); }
    this.on(e);
  }

  // ---- every frame ------------------------------------------------------------------------------
  update(real) {
    if (!this.A) return;
    let dt = Math.min(real, 0.05); if (this.stopT > 0) { this.stopT -= dt; dt *= 0.08; }
    this.t += dt; this.vt += real;
    for (const x of this.timers) x.t -= dt;
    for (const x of this.timers.filter((q) => q.t <= 0)) { const i = this.timers.indexOf(x); if (i >= 0) { this.timers.splice(i, 1); x.f(); } }
    if (this.ring) { this.ring.set = this.set; this.ring.update(real); return this.liveCue(this.spar, null, null, ''); }
    for (const f of [this.fa, this.fb]) { const a = f.act; if (a) { a.t += dt; if (a.t >= a.hit) a.done = true; if (a.t >= a.end) f.act = null; } }
    let n = this.name; const D = this.drill;
    if (this.spar) this.sparStep(dt);
    if (n === 'mitts') { // the step to the side, and back to the middle
      this.stepT += dt; const g = DODGE.side.go, to = clamp(this.home + this.stepK * g.lat, -0.5, 0.5); this.off = this.stepT < g.t ? this.home + (to - this.home) * ss(this.stepT / g.t) : to * (1 - ss((this.stepT - g.t - 0.10) / 0.55)); this.a.base.x = this.off;
    }
    const M = this.spar && this.spar.m, fa = M ? M.p : this.fa, fb = M ? M.f : this.fb;
    if (D) { D.advance(dt); for (const e of D.drain()) { if (e.ev === 'station') this.station(e.kind); this.drillEvent(e, this.doing || D); } if (this.drill) this.drillStep(this.doing, dt); n = this.name; } // another station, or the end: this picture is already of the new place
    if (n === 'hub' && !this.fa.act) { this.nextMove -= dt; if (this.nextMove < 0) this.shadowBox(); }

    const partner = facesAda(n);
    const look = this.extra ? this.extra.look(t3) : partner ? this.C.rig.anchor.head : n === 'bag' ? t3.set(0, 1.45, -0.62) : n === 'ball' ? t3.set(0, PEAR.y * this.A.rig.scale - 0.2, PEAR.z) : t3.copy(this.eye.cam.position).setY(this.A.rig.anchor.head.y - 0.02);
    if (M) { const o = { rem: this.spar.rem }; this.a.update(dt, fa, this.b, o); this.b.update(dt, fb, this.a, o); for (const an of [this.a, this.b]) if (an.stepped) { an.stepped = null; const v = Math.hypot(an.vel.x, an.vel.z); if (v > 0.22 && this.sound) this.sound.play('step', { v: Math.min(0.13, 0.05 + v * 0.05) }); } } else this.a.update(dt, this.fa, n === 'mitts' && this.fb.act && !this.fa.act ? this.b : this.spot, { look: look.clone() });
    if (!M && this.C.group.parent) this.b.update(dt, this.fb, partner ? this.a : this.spot, { look: partner ? this.A.rig.anchor.head : this.A.rig.anchor.head });
    if (n === 'rope') this.rope.set(this.A.rig.anchor.fistL, this.A.rig.anchor.fistR, this.doing ? this.doing.turn() : 0.5, this.a.base.yaw);
    for (const s of 'LR') { const on = (f, S) => f.act && f.act.k === 'punch' && f.act.side === S && f.act.t > f.act.hit - 0.14 && f.act.t < f.act.hit + 0.08; this.fx.trails['p' + s].step(dt, this.A.rig.anchor['fist' + s], this.eye.cam.position, on(fa, s), 0.6); this.fx.trails['f' + s].step(dt, this.C.rig.anchor['fist' + s], this.eye.cam.position, (partner || M) && on(fb, s), 0.6); }
    this.A.skinMat.userData.u.uSweat.value = lerp(0.18, 0.75, D ? D.p : 0);
    this.camera(real);
    this.fx.step(dt, this.eye.cam, real);
    if (M) this.lamp = turnOf(this.lamp + turnOf(this.pair.yaw - this.lamp) * (1 - Math.exp(-dt * 1.8)));
    this.arena.update(dt, M ? this.lamp : 0, M ? this.pair : MIDDLE);
  }

  /** Loose shadow boxing while menus are open. */
  shadowBox() {
    const L = [['straight', 'L'], ['straight', 'R'], ['hook', 'L'], ['upper', 'R'], ['body', 'L']], k = 1 + Math.floor(Math.random() * 3), h = this.A.rig.anchor.head, y = this.a.base.yaw;
    let t = 0; for (let i = 0; i < k; i++) { const [type, side] = L[(i + (Math.random() < 0.3 ? 2 : 0)) % 5]; this.later(t, () => this.throwAt(this.fa, type, side, t1.set(h.x + Math.sin(y) * 0.62, 1.50 + (type === 'body' ? -0.4 : 0), h.z + Math.cos(y) * 0.62), 0.24)); t += 0.36; }
    this.nextMove = t + 1.6 + Math.random() * 3;
  }

  drillEvent(e, D) {
    const S = this.sound, play = (n, o) => { if (S) S.play(n, o); }, n = e.note;
    if (e.ev === 'note' && n.act === 'slip') this.later(Math.max(0, n.at - n.tell - D.t), () => { this.b.hold = null; this.throwAt(this.fb, n.type, n.side, null, n.tell, { tell: n.tell }); });
    if (e.ev === 'judge') {
      if (D.kind === 'bag' && !e.q) this.later(0.1, () => { this.a.shove(0.9); this.a.sp.spn.kick(-1.5, 0, 0); this.eye.shake(0.25); play('body', { v: 0.35 }); });
      if (D.kind === 'ball') { if (e.q > 0.3) this.later(FLICK, () => { play('jab', { v: e.q >= 1 ? 0.42 : 0.28, r: 1.35 }); if (e.q >= 1) this.fx.cards.put(0, t1.set(0, this.ball.position.y - 0.22, PEAR.z + 0.10), 0.13, [1.7, 1.2, 0.6], 0.07); }); else { this.eye.shake(0.12); play('board', { v: 0.25, r: 0.7 }); } }
      if (D.kind === 'rope') { if (e.q) { this.jumpT = 0; this.foot = n.side; this.twice = n.twice; play('step', { v: e.q >= 1 ? 0.7 : 0.4, room: 0.2 }); if (n.twice && e.q > 0.3) play('swish', { v: 0.5, r: 1.5 }); } else { this.eye.shake(0.18); this.a.sp.spn.kick(2.2, 0, 0); play('squeak', { v: 0.4 }); } }
      if (n.act === 'slip') {
        if (e.q) { this.fx.perfect(this.A.rig.anchor.head); play('perfect', { v: e.q >= 1 ? 0.5 : 0.3 }); } else { this.a.react({ ev: 'hit', type: n.type, side: n.side, power: 0.25 }); this.eye.shake(0.4); this.fx.impact(t1.copy(this.C.rig.anchor['fist' + n.side]), t2.set(0, 0, 1), 0.3, { wet: 0.6 }); play('body', { v: 0.6 }); }
      }
    }
    if (this.extra) this.extra.event(e, D);
    this.on(e);
  }

  /** Cues, rings, mitts and swinging things for the exercise in progress. */
  drillStep(D, dt) {
    const n = D.next, K = D.kind, now = D.shown, cue = { show: false, now: '' };
    if (K === 'bag') {
      const x = D.bag(); this.bagX += (x - this.bagX) * (1 - Math.exp(-dt * 26)); this.bagV *= Math.exp(-dt * 6);
      this.bagW = (this.bagW - this.bagS * 4.63 * dt) * Math.exp(-dt * 1.8); this.bagS += this.bagW * dt; this.bag.rotation.x = this.bagX / 2.12; this.bag.rotation.z = this.bagS / 2.12; const tw = this.bag.userData; tw.spin = ((tw.spin || 0) - tw.twist * 25 * dt) * Math.exp(-dt * 4.4); tw.twist += tw.spin * dt; tw.body.rotation.y = tw.twist; tw.body.scale.set(1 + this.bagV * 0.02, 1, 1 - this.bagV * 0.03);
      if (n) { const lead = 0.8, s = n.side === 'L' ? -1 : 1; Object.assign(cue, { show: now > n.at - lead, k: clamp(1 - (n.at - now) / lead), side: n.side, type: n.type, pos: t1.set(s * (n.type === 'hook' ? 0.21 : 0.10), n.type === 'body' ? 1.10 : n.type === 'upper' ? 1.24 : 1.38, -0.62 - this.bagX + (n.type === 'hook' ? 0.06 : 0.20)) }); }
    }
    if (K === 'ball') {
      const B = D.ball(), u = this.ball.userData; u.swing.rotation.x = B.x * 1.08; if (B.knock > this.knock && this.sound) this.sound.play('board', { v: 0.34 - 0.07 * (B.knock % 3), r: 0.96 + 0.05 * (B.knock % 3) }); this.knock = B.knock; this.rolls(D, dt);
      if (n) { const lead = Math.min(0.6, D.gap * 1.2); Object.assign(cue, { show: true, k: clamp(1 - (n.at - now) / lead), side: '', beat: n.side, pos: t1.set(0, this.ball.position.y - 0.20, PEAR.z + 0.04) }); }
    }
    if (K === 'mitts') {
      const f = this.fb.act, on = f && !f.done && f.opt.tell, slip = n && n.act === 'slip', g = this.fa.act, fly = g && g.k === 'punch' && g.t < g.hit + 0.04; if (!f && !n && !fly && this.b.hold !== POSES.restrest) this.b.hold = POSES.restrest;
      for (const s of 'LR') shine(this.C.gloveMat[s], on && f.side === s ? { side: s, k: f.t / f.hit, kind: 'n', sent: f.hit - f.t < 0.3 } : null, 1, dt);
      if (slip) { if (!f) this.b.hold = POSES.restrest; if (on) Object.assign(cue, { show: true, k: f.t / f.hit, side: '', now: f.side === 'L' ? 'left' : 'right', pos: t1.copy(this.C.rig.anchor['fist' + f.side]) }); } else if (n) {
        const lead = D.L.show, sd = n.side === 'L' ? 'R' : 'L', near = n.at - now;
        if (this.padNote !== n && !on && !fly) { // the pad waits for the glove that is on its way to it
           this.padNote = n; this.b.holdD = Math.min(0.16, lead * 0.3); this.b.hold = POSES[sd === 'L' ? n.type + 'rest' : 'rest' + n.type]; }
        Object.assign(cue, { show: near < lead, k: clamp(1 - near / lead), side: n.side, type: n.type, pos: this.mittSpot(n.type, n.side, t1) });
      }
    }
    if (K === 'rope') {
      this.jumpT += dt; const tu = D.turn(), u = D.near(), up = this.twice ? 0.15 * Math.sin(PI * clamp((this.jumpT + 0.05) / 0.36)) : 0, one = this.foot === 'L' || this.foot === 'R'; // in the air while the rope passes below
      this.a.hop = Math.max(n ? Math.max(0.075 * ss(u), up) : 0, (this.a.hop || 0) - dt); this.a.hopL = !one ? 1.3 : this.foot === 'L' ? 1.9 : 0.9; this.a.hopR = !one ? 1.3 : this.foot === 'L' ? 0.9 : 1.9;
      if (tu < (this.lastTurn ?? 0) && this.sound) { this.sound.play('swish', { v: 0.22, r: 1.7 }); this.sound.play('tick', { v: 0.16 }); } this.lastTurn = tu; // the whip of the rope, and where it touches the floor
      if (n) Object.assign(cue, { show: true, k: clamp(1 - (n.at - now) / n.per), side: '', beat: n.side, pos: t1.copy(this.A.rig.p.footL).add(this.A.rig.p.footR).multiplyScalar(0.5).setY(0.05).add(t2.set(n.side === 'L' ? -0.18 : n.side === 'R' ? 0.18 : 0, 0, 0.1)) });
    }
    if (this.extra) this.extra.step(D, dt, cue);
    this.fx.cue(0, cue.show ? cue.pos : t1.set(0, 0, 0), cue.k || 0, cue.now ? 'n' : cue.beat === 'B' ? 'body' : 'n', cue.show ? 1 : 0);
    if (cue.show) { t2.copy(cue.pos).project(this.eye.cam); cue.x = (t2.x * 0.5 + 0.5) * this.stage.w; cue.y = (-t2.y * 0.5 + 0.5) * this.stage.h; }
    this.cue = cue;
  }
  /** The fists in front of the speed bag go round, one after the other: forwards and up into the leather, down and back. */
  rolls(D, dt) {
    const P = this.quick, k = clamp(0.34 / D.gap, 0.6, 1.4); P.set(QUICK); const idle = D.t < 0 || !D.next ? 0.35 : 1;
    for (const s of 'LR') {
      this.fist[s] += dt; const t = this.fist[s], own = (this.fa.south ? (s === 'L' ? 'R' : 'L') : s), H = CH['han' + own], a = t / FLICK, w = a < 1 ? ss(a) : 1 - ss((t - FLICK) / 0.20), ph = this.t * 9 * k + (s === 'L' ? 0 : PI);
      P[H + 2] += 0.115 * w + 0.022 * Math.cos(ph) * idle * (1 - w); P[H + 1] += 0.035 * w + 0.030 * Math.sin(ph) * idle * (1 - w); P[H] *= 1 - 0.45 * w; P[CH.spn + 1] += (own === 'L' ? -0.10 : 0.10) * w;
    }
  }

  camera(real) {
    const e = this.eye, w = this.wide, n = this.name; let sp = 4; const page = !this.doing && !this.spar && w > 0.5 && n !== 'run' && n !== 'circuit' && KINDS.includes(n); this.aside(page ? ASIDE[n] ?? -0.58 : 0, n === 'run' && this.doing && this.squat ? -0.22 : 0);
    if (this.spar) return this.sparCamera(real);
    const P = (x, y, z, a, b, c, f) => e.aim(t1.set(x, y, z), t2.set(a, b, c), f);
    if (n === 'hub' || n === 'circuit') P(Math.sin(this.t * 0.16) * 0.18 - 0.1, 1.42, lerp(3.15, 3.0, w), lerp(0.10, 0.80, w), lerp(0.72, 1.08, w), 0, lerp(50, 40, w));
    else if (n === 'bag') P(lerp(-1.25, -1.65, w), lerp(1.80, 1.62, w), lerp(2.35, 1.75, w), 0, lerp(1.12, 1.22, w), -0.30, lerp(50, 42, w));
    else if (n === 'ball') P(lerp(-1.02, -1.30, w), lerp(1.86, 1.72, w), lerp(2.05, 1.55, w), lerp(0.02, 0.30, w), lerp(1.36, 1.48, w), -0.25, lerp(47, 40, w)); else if (facesAda(n)) { // behind the shoulders, as in a fight
      const S = this.set, f = frame({ aspect: this.stage.aspect, view: S.cam, turn: S.camTurn, zoom: S.camZoom, rise: S.camRise, hand: hand(S.camSide, this.fa.south) }), az = this.b.base.z, turn = n === 'mitts' ? Math.atan2(this.off || 0, this.a.base.z - az) : 0; this.around = this.cutNext ? 0 : (this.around || 0) + (turn - (this.around || 0)) * (1 - Math.exp(-real * 9));
      const c = Math.cos(this.around), k = Math.sin(this.around), X = (x, z) => x * c + (z - az) * k, Z = (x, z) => az - x * k + (z - az) * c; P(X(f.x, f.z), f.y, Z(f.x, f.z), X(f.lx, f.lz), f.ly, Z(f.lx, f.lz), f.fov); sp = n === 'camera' ? 16 : 11; // it goes round Ada with him, so that he never hides her
    } else if (n === 'rope') P(lerp(0.15, -0.52, w), 1.25, lerp(3.55, 3.4, w), lerp(0, -0.66, w), lerp(1.10, 0.94, w), 0, lerp(50, 38, w)); // lying down: beside the score, not under it
    else if (this.extra) sp = this.extra.camera(P, w, real) || sp;
    if (this.cutNext) { e.cut(); this.cutNext = false; }
    e.update(real, sp, this.set ? this.set.shake : 1);
  }
  /** The page of an exercise lies over the right half of a screen that lies down: the lens is shifted, so that he stands beside it and not behind it. */
  aside(x, y) { const c = this.eye.cam, S = this.beside; if (x === S[0] && y === S[1]) return; S[0] = x; S[1] = y; if (x || y) shift(c, x, y); else c.clearViewOffset(); }
  /** A small upright screen: the gauges take a third of it. */
  get squat() { return this.stage.h < 640 && this.wide < 0.3; }
  /** The camera of the fights, as the player has set it; it steps back while there are places to reach. */
  sparCamera(real) {
    const e = this.eye, S = this.set, { m, rem, s } = this.spar, far = !!(s && s.marks) || this.spar.kind === 'feet', A = this.A.rig, o = m.lean(m.p, rem), act = m.p.act;
    this.dyn.step(this.cutNext ? 0 : real, {
      aspect: this.stage.aspect, view: S.cam, turn: S.camTurn, zoom: far ? Math.min(S.camZoom, -0.9) : S.camZoom, rise: far ? Math.max(S.camRise, 0.75) : S.camRise, hand: hand(S.camSide, m.p.south), gap: this.pair.gap, scale: (A.scale + this.C.rig.scale) / 2, c: this.pair,
      foe: this.C.rig.anchor.head, head: A.anchor.head, gloves: ['L', 'R'].filter((k) => !(act && !isDodge(act) && act.side === k)).map((k) => A.anchor['fist' + k]), near: far ? -0.16 - 0.12 * this.wide : 0, slip: clamp(o[0] / 0.26, -1, 1), live: S.camLive === false ? 0 : S.calm ? 0.3 : 1, time: this.t,
    });
    e.aim(t1.copy(this.dyn.p), t2.copy(this.dyn.l), this.dyn.fov, this.dyn.roll); if (this.cutNext) { e.cut(); this.cutNext = false; }
    e.update(real, far || this.wasFar > 0 ? 3 : 6.5, S.shake, { foe: this.C.rig.anchor.head, me: A.p.chest }); this.wasFar = far ? 1.2 : Math.max(0, (this.wasFar || 0) - real);
  }
  render() { const c = this.eye.cam; if (c.aspect !== this.stage.aspect) { c.aspect = this.stage.aspect; c.updateProjectionMatrix(); } this.stage.render(this.scene, c, this.t); } // the phone can be turned while everything is still
}
