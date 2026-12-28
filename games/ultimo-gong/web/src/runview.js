// Roadwork: what is seen and heard of run.js, and the pace on the screen. The place is in promenade.js; it is put up the first time the page of
// this exercise is opened (see outside() in main.js) and stays: another gym costs more to throw away and build again than to keep.
import { make, POSE } from './poses.js';
import { CH, NCH } from './rig.js';
import { Promenade } from './promenade.js';
import { LAND, ROADS } from './run.js';
import { Plain } from './scene.js';
import { T } from './text.js';

const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const FEET = { footL: [0, 0, 0], footR: [0, 0, 0], heeL: [0, 0], heeR: [0, 0] };
const BODY = { pel: [0, -0.05, 0], pelR: [0.06, 0, 0], spn: [0.10, 0, 0], hed: [0.02, 0, 0] };
/** The arms of a runner: one hand at its highest in front, and at its farthest behind. Each is written for both sides, so that the elbows are measured once and for all. */
const FRONT = make(POSE.ready, { ...BODY, claL: [0, 0.16], claR: [0, 0.16], hanL: [0.115, -0.13, 0.36], hanR: [-0.115, -0.13, 0.36], dirL: [-0.30, 0.62, 0.72], dirR: [0.30, 0.62, 0.72], dorL: [0.85, 0.10, 0.42], dorR: [-0.85, 0.10, 0.42], polL: [0.25, -0.70, -0.70], polR: [-0.25, -0.70, -0.70] });
const REAR = make(POSE.ready, { ...BODY, claL: [0, -0.18], claR: [0, -0.18], hanL: [0.245, -0.42, 0.06], hanR: [-0.245, -0.42, 0.06], dirL: [0.02, -0.10, 1], dirR: [-0.02, -0.10, 1], dorL: [1, 0.10, 0.05], dorR: [-1, 0.10, 0.05], polL: [0.30, 0.10, -1], polR: [-0.30, 0.10, -1] });
const ARM = ['cla', 2, 'han', 3, 'dir', 3, 'dor', 3, 'pol', 3], SIDES = ['L', 'R'];
/** Curve through a few points: [t, value, t, value …], soft at each of them. */
const curve = (K, t) => { for (let i = 2; i < K.length; i += 2) if (t <= K[i]) return lerp(K[i - 1], K[i + 1], ss((t - K[i - 2]) / (K[i] - K[i - 2]))); return K[K.length - 1]; };
const LIFT = [0, 0, 0.12, 0.16, 0.42, 1, 0.74, 0.52, 1, 0], HEEL = [0, 1.05, 0.30, 1.35, 0.62, 0.55, 0.85, -0.10, 1, -0.16];

export class RunScene extends Plain {
  constructor(G) { super(G); this.place = null; this.body = new Float32Array(NCH); this.tread = { L: 0, R: 0 }; this.reset(); }
  reset() { Object.assign(this, { phase: 0.6, err: 0, go: 0, speed: 0, rate: 2, long: 1.3, slope: 0, push: 0, sag: 0, vhill: 2.7, was: 0, pulse: 0, t: 0 }); }
  /** Puts the place up: under a card, it takes a moment. */
  build() { if (!this.place) this.place = new Promenade(this.G.stage); }
  get built() { return !!this.place; }

  // ---- in and out ------------------------------------------------------------------------------------------
  pose() {
    const G = this.G, a = G.a; this.build(); if (!this.home) { // the gym goes away, and leaves word of how it was
      const fx = G.stage.fx; this.home = { arena: G.arena, dim: G.arena.dim, to: G.arena.dimTo, vignette: fx.vignette }; G.arena.leave(); this.dark(G.arena); G.arena = this.place; this.place.shadowSize(); this.place.dim = 1; this.place.lights(1); this.place.enter(G.scene); fx.vignette = 0.5;
    }
    this.reset(); this.place.gone = 0; G.A.hands('wraps'); a.place(0, 0, PI); a.hold = this.body; a.holdD = 0.25; a.tread = this.tread; this.live(1 / 60, null); G.sound?.place('mare', 0.16);
  }
  leave() {
    const G = this.G, H = this.home; if (!H) return; this.home = null; if (G.a) { G.a.tread = null; G.a.hold = null; G.A.hands('gloves'); }
    this.place.leave(); this.dark(this.place); G.arena = H.arena; H.arena.shadowSize(); H.arena.enter(G.scene); H.arena.dim = H.dim; H.arena.lights(H.to); G.stage.fx.vignette = H.vignette; G.air();
  }
  /** Only the place that is on the screen keeps a shadow map: it is the heaviest thing either of them has, and is made again at the first picture. */
  dark(arena) { const s = arena.key.shadow; if (s.map) { s.map.dispose(); s.map = null; } }

  // ---- what happens ------------------------------------------------------------------------------------------
  event(e, D) {
    const G = this.G, S = G.sound, play = (n, o) => { if (S) S.play(n, o); };
    if (e.ev === 'step') { this.land(e.side); play('step', { v: 0.4, room: 0.05 }); }
    if (e.ev === 'judge' && e.tag !== 'still') {
      if (e.tag !== 'trip') { this.land(e.note.side); play('step', { v: 0.34 + 0.24 * e.q, r: e.note.side === 'L' ? 0.96 : 1.05, room: 0.05 }); }
      else { G.a.sp.spn.kick(2.4, 0, (e.note.side === 'L' ? 1 : -1) * 0.8); G.a.sp.pel.kick(0, -0.5, 0.3); G.eye.shake(0.22); play('squeak', { v: 0.4 }); }
    }
    if (e.ev === 'pulse') { this.pulse = 1; if (D.t > 0) { play('tick', { v: 0.20 * D.L.tick, r: e.i % 2 ? 0.92 : 1.0 }); const w = 1 - D.breath / 100; if (e.i % 4 === 0) play('fiato', { v: 0.05 + 0.22 * w, r: 1 + 0.25 * w }); } } // he breathes every four strides, and is heard more the less he has left
    if (e.ev === 'ahead') play('tock', { v: 0.30, r: e.step === 'sprint' ? 1.5 : 1.15 });
    if (e.ev === 'series') e.name = T.road.clean;
  }
  /** A foot of his has touched the ground now: the legs that are drawn come to it at once, but not in one picture. */
  land(side) { const odd = side === 'R' ? 1 : 0, p = this.phase, n = Math.round((p - odd) / 2) * 2 + odd; this.err = this.go < 0.25 ? 0 : clamp(n - p, -0.8, 0.8); if (this.go < 0.25) this.phase = n + 0.05; }
  step(D, dt) { this.live(dt, D); }

  /** Everything that moves by itself. Without an exercise (its page is open) he jogs along. */
  live(dt, D) {
    const P = this.place, b = D ? D.now : null, ease = (k) => 1 - Math.exp(-dt * k); this.t += dt;
    const speed = D ? D.speed : 2.55, rate = D ? (D.pace > 0 ? D.pace / 60 : 0) : 2.05; this.speed += (speed - this.speed) * ease(9); this.rate += ((rate || this.rate * 0.6) - this.rate) * ease(rate ? 12 : 3);
    this.go += (clamp(D ? (rate ? 1 : 0) * Math.max(this.speed / 1.1, 0.55) : 1) - this.go) * ease(rate ? 10 : 5); const fix = this.err * ease(15); this.err -= fix; this.phase += this.rate * dt * (0.15 + 0.85 * this.go) + fix;
    this.slope += ((D ? D.slope : 0) - this.slope) * ease(8); this.push += ((b && b.k === 'sprint' ? 1 : 0) - this.push) * ease(3); this.sag += ((D ? clamp(1 - D.breath / 55) : 0) - this.sag) * ease(2); this.pulse *= Math.exp(-dt * 7);
    P.gone += this.speed * dt; this.road(D, dt); P.lay(D ? D.climb : 0); this.gait();
  }
  /** Bends the road: where each change of slope is, in metres from him, at the pace that is asked for. */
  road(D, dt) {
    const H = this.place.hill; if (!D) { for (const k of H.knee) k.set(999, 0, 4); return H.set(0); }
    const R = D.road, i = D.i, v = LAND[R[i].k].step * R[i].c / 60; this.vhill += (v - this.vhill) * (1 - Math.exp(-dt * 1.5)); const from = Math.max(0, i - 1); H.line.x = LAND[R[from].k].slope;
    for (let q = 0; q < H.knee.length; q++) { const s = R[from + 1 + q], k = H.knee[q]; if (!s) { k.set(999, 0, 4); continue; } k.set((s.from + D.L.turn / 2 - D.t) * this.vhill, LAND[s.k].slope - LAND[R[from + q].k].slope, 3.2); } H.set(H.line.x);
  }

  // ---- how he runs --------------------------------------------------------------------------------------------
  /** The body at this moment of the stride. phase: a whole number each time a foot comes down, even for the left. The foot on the ground goes back exactly as fast as the road. */
  gait() {
    const G = this.G, a = G.a, B = this.body, go = this.go, p = this.phase, south = a.g < 0, H = this.place.hill, step = clamp(this.speed / Math.max(0.6, this.rate), 0.25, 2.0), sp = this.push, up = this.slope, on = clamp((0.72 + 0.07 * sp - Math.max(0, up) * 1.4) / (2 * step), 0.19, 0.46), way = 2 * step * on, c = Math.cos(PI * p), wait = 1 - go, feet = this.place.feet, k = G.A.rig.scale;
    B.set(FRONT);
    // Hips lowest over the foot that carries him, highest in the air; shoulders turn against them.
    const air = Math.cos(2 * PI * (p - on)), br = Math.sin(this.t * 2.6) * wait; B[CH.pel + 1] = -0.075 - 0.02 * sp - 0.034 * air * go + 0.012 * wait * Math.sin(this.t * 6); B[CH.pel] = -0.018 * Math.sin(PI * p + 0.9) * go * (south ? -1 : 1); B[CH.pel + 2] = 0.02;
    const m = south ? -1 : 1; B[CH.pelR] = 0.07 + 0.05 * sp + Math.max(0, up) * 1.1 + 0.03 * this.sag; B[CH.pelR + 1] = -0.15 * c * go * m; B[CH.pelR + 2] = 0.05 * Math.sin(PI * p + 0.6) * go * m;
    B[CH.spn] = 0.10 + 0.07 * sp + up * 1.3 + 0.16 * this.sag + 0.02 * br; B[CH.spn + 1] = 0.40 * c * go * m; B[CH.spn + 2] = -0.05 * Math.sin(PI * p + 0.6) * go * m; B[CH.hed] = 0.02 + 0.12 * this.sag - up * 0.5; B[CH.hed + 1] = 0; B[CH.hed + 2] = 0.02 * c * go * m;
    for (let j = 0; j < 2; j++) {
      const s = SIDES[j], ch = south ? SIDES[1 - j] : s, sg = ch === 'L' ? 1 : -1, w = clamp((s === 'L' ? -c : c) * go * (0.86 + 0.24 * sp) * 0.5 + 0.5 + 0.08 * wait); // the arm goes with the other leg
      for (let q = 0; q < ARM.length; q += 2) { const i = CH[ARM[q] + ch]; for (let n = 0; n < ARM[q + 1]; n++) B[i + n] = lerp(REAR[i + n], FRONT[i + n], w); }
      // The leg: on the ground for the part `on` of its turn, then the heel comes up behind and the knee goes through.
      const u0 = p / 2 + (j ? 0.5 : 0), u = u0 - Math.floor(u0), F = 0.30 + 0.03 * sp + Math.max(0, up) * 0.4, E = F - way; let z, lift = 0, heel;
      if (u < on) { const t = u / on; z = F - way * t; heel = t < 0.16 ? -0.16 * (1 - t / 0.16) : 1.05 * ss((t - 0.45) / 0.55); }
      else { const t = (u - on) / (1 - on), t2 = t * t, t3 = t2 * t, mo = -way * (1 - on) / on * 0.22; z = (2 * t3 - 3 * t2 + 1) * E + (t3 - 2 * t2 + t) * mo + (3 * t2 - 2 * t3) * F + (t3 - t2) * mo; lift = curve(LIFT, t) * (0.30 + 0.06 * clamp(step - 1) + 0.12 * sp); heel = curve(HEEL, t); }
      z = lerp(j ? -0.10 : 0.12, z, go); lift *= go; heel = lerp(j ? 0.30 : 0.02, heel, go); const x = lerp(0.115, 0.075, go) * sg, ground = H.at(z * k);
      const f = CH['foo' + ch], h = CH['hee' + ch]; B[f] = x - (sg > 0 ? 0.135 : -0.155); B[f + 1] = z - (sg > 0 ? 0.25 : -0.21); B[f + 2] = (sg > 0 ? 0.32 : 0.95) + 0.07 * sg; B[h] = heel - up * (lift > 0.02 ? 0 : 1); B[h + 1] = 0; this.tread[ch] = lift + ground / k;
      feet[j].set(-x * k * m, -z * k, clamp(1 - lift / 0.16), 0); // seen from above, for the touch of dark under it
    }
  }
  look(out) { return out.set(0, 1.55 + this.slope * 6, -9); }

  // ---- where it is seen from ------------------------------------------------------------------------------------
  /** From behind him, a little out to the street, with the road and the sea ahead; his page shows his face instead. */
  camera(P, w, real) {
    const G = this.G, D = G.drill, back = D ? 8 : 80; if (!D) this.live(Math.min(real, 0.05), null); if (this.place.back !== back) { this.place.back = back; this.place.lay(); G.cutNext = true; } // the street that is seen has to be there
    const up = this.slope, sp = this.push; this.place.look(G.eye.cam.position.y, this.t);
    if (!D) { P(lerp(-0.95, -1.9, w), lerp(1.30, 1.25, w), lerp(-3.1, -3.3, w), lerp(0.12, -1.5, w), lerp(0.62, 1.0, w), 0, lerp(46, 40, w)); return 4; }
    P(lerp(0.62, 1.60, w), lerp(1.72, 1.55, w) - up * 2.2, lerp(3.7, 3.9, w) + 0.25 * sp, lerp(-0.12, -1.32, w), lerp(1.02, 0.98, w) + up * 2.6, -3, lerp(G.squat ? 57 : 47, 39, w) + 4 * sp); return D && D.t > -1.2 ? 5 : 9;
  }
}

// ---- the pace on the screen --------------------------------------------------------------------------------------
/** From 80 to 250 strides a minute: the band where the road wants him, the needle where he is, faintly the band that comes next; below, the whole road from the side with him on it. */
export function runGauge(hud) {
  const LOW = 80, SPAN = 170, at = (v) => clamp((v - LOW) / SPAN) * 100, el = document.createElement('div'); el.className = 'pace';
  el.innerHTML = `<div class="dial"><i class="then"></i><i class="band"></i><i class="pin"><b></b></i></div><div class="side"><svg viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"></svg><i class="dot"><b></b></i></div><p><span></span><span class="m"></span><span class="nx"></span></p>`; hud.root.append(el);
  const $ = (q) => el.querySelector(q), dial = $('.dial'), band = $('.band'), then = $('.then'), pin = $('.pin'), dot = $('.dot'), svg = $('svg'), [here, m, next] = el.querySelectorAll('p span'), box = (c, w) => `translateX(${at(c * (1 - w)).toFixed(1)}%) scaleX(${((at(c * (1 + w)) - at(c * (1 - w))) / 100).toFixed(4)})`; let Y = null, needle = 0;
  /** The road from the side: once, when it is known. The bursts are drawn in red. */
  const draw = (D) => {
    let h = 0, low = 0, high = 0; Y = [[0, 0]]; for (const s of D.road) { h += LAND[s.k].slope * (s.to - s.from) * LAND[s.k].step * s.c / 60; Y.push([s.to, h]); low = Math.min(low, h); high = Math.max(high, h); }
    const k = 16 / Math.max(1.2, high - low); for (const q of Y) { q[0] *= 200 / D.len; q[1] = 20 - (q[1] - low) * k; } svg.innerHTML = D.road.map((s, i) => `<path class="${s.k}" d="M${Y[i][0].toFixed(1)} ${Y[i][1].toFixed(1)}L${Y[i + 1][0].toFixed(1)} ${Y[i + 1][1].toFixed(1)}"/>`).join('');
  };
  return {
    frame(D) {
      if (!D.road) return; if (!Y) draw(D); const t = clamp(D.t, 0, D.len), n = D.then, x = D.pace ? D.gap() : 0; needle += ((D.pace || LOW) - needle) * 0.35;
      hud.put('pcB', band, 'transform', box(D.c, D.w)); hud.put('pcP', pin, 'transform', `translateX(${at(needle).toFixed(1)}%)`); hud.cls('pcT', then, 'on', !!n); if (n) hud.put('pcN', then, 'transform', box(n.c, D.L.wide));
      hud.cls('pcIn', dial, 'in', !!D.pace && !x); hud.cls('pcUp', dial, 'fast', x > 0); hud.cls('pcLo', dial, 'slow', x < 0); hud.cls('pcBeat', dial, 'beat', D.pulse - Math.floor(D.pulse) < 0.3);
      const i = D.i, s = D.road[i], u = clamp((t - s.from) / (s.to - s.from)); hud.put('pcD', dot, 'transform', `translateX(${((t / D.len) * 100).toFixed(1)}%)`); hud.put('pcH', dot.firstChild, 'top', `${(lerp(Y[i][1], Y[i + 1][1], u) / 24 * 100).toFixed(0)}%`);
      hud.text('pcK', here, T.steps[s.k]); hud.text('pcM', m, T.road.metres(Math.floor(D.metres))); hud.text('pcX', next, n ? T.road.then(T.steps[n.k]) : ''); hud.cls('pcGo', next, 'hot', !!n && n.k === 'sprint');
    },
  };
}
