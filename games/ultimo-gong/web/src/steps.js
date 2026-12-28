// Automatic steps: on the glass both thumbs punch, so the legs look after themselves. Asked once a picture, they say where the feet go, in the
// frame of m.move(r, f): right and forwards, -1 to 1, what a thumb could have asked, at the same speed and for the same breath. They keep him at
// boxing distance, a little alive, and off the ropes. They do not defend him: nobody in here goes away from a glove, dodges, covers up or punches.
// No graphics, no page, and not one rule of the fight is different because of them.
import { clamp, isDodge, REACH } from './moves.js';
import { ROPES, span } from './feet.js';
import { coming } from './flow.js';

// Metres on a body of 1.80 m: a shorter one stops nearer, a taller one farther away.
const STOP = REACH.hook.best[0] + 0.24, GO = REACH.hook.best[0] + 0.40; // where the hook and the straight both arrive (a punch covers 0.34 by itself), and from where he sets off again
const TIGHT = 1.06, ROOM = 1.16, INSIDE = 1.30; // chest to chest he makes himself some room, up to here; nearer than the last one half a step goes out, not in. These three by the size of both
const AWAY = 1.95, TURN = 1.85;     // m: farther than this he walks at full speed; nearer than this never faster than a small step, or a dodge would go round the other one instead of to the side (sim.js)
const SMALL = 0.5, SLIDE = 0.45, HALF = 0.24; // a small step; the beginning of one along the ropes; half a step, less than what takes the weight out of a punch
const EDGE = 1.95, FREE = 1.55;     // m from the middle: from here his back is too near to the ropes, and here it is no longer
const AFTER = 0.45;                 // s after a dodge in which he does not go back to where the glove was
const LATE = 0.42;                  // s: with a glove this near the feet go on as they were: stopping or starting now would be a dodge
const SOFT = 0.10;                  // s: how gently a step begins and ends
const fine = (v) => (Math.abs(v) < 0.08 ? 0 : Math.round(v * 20) / 20);

export class Steps {
  /** rnd: where the small irregularities come from. */
  constructor({ rnd = Math.random } = {}) { this.rnd = rnd; this.side = rnd() < 0.5 ? -1 : 1; this.clear(); }
  clear() { this.r = this.f = 0; this.on = this.walks = this.out = this.tight = false; this.hold = this.life = 0; this.idle = 0.4; this.half = { r: 0, f: 0 }; }
  /** Somebody else has the legs now, or nobody has. Returns the feet at rest if they were moving, else null. */
  rest() { const on = this.on; this.clear(); return on ? { r: 0, f: 0 } : null; }

  /** dt: seconds since the last time; m: the match; b: whose legs. Returns { r, f }, or null when there is nothing to say: while somebody counts, between the rounds, in a special move. */
  step(dt, m, b = m.p) {
    if (m.phase !== 'fight' || b.act?.k === 'special' || b.foe.act?.sure) return this.rest();
    const a = coming(b), late = a && a.hit - a.t < LATE && !b.guardOn, slide = this.out ? this.side * (a ? SLIDE : 1) : 0, e = 1 - Math.exp(-dt / SOFT);
    const [r, f] = !late ? this.want(dt, m, b, a) : [Math.abs(this.r) < SLIDE && slide ? slide : this.r, this.f];
    if (b.act && b.act.k !== 'punch') { this.r = slide; this.f = 0; } else { this.r += (r - this.r) * e; this.f += (f - this.f) * e; } // after a blow or a dodge the feet begin again from nothing: at full speed at once they push off, and that is only to leave the ropes, with no glove in the air
    if (m.gap < TURN) this.f = Math.min(this.f, SMALL);
    const o = { r: fine(this.r), f: fine(this.f) }; this.on = !!(o.r || o.f); return o;
  }
  /** Where the feet should be going, before it is made gentle. a: the punch that is coming. */
  want(dt, m, b, a) {
    const o = b.foe, d = m.gap / b.size, s = span(b, o), at = Math.max(Math.abs(b.x), Math.abs(b.z)), q = this.rnd, w = this.half;
    if (isDodge(b.act)) { this.hold = AFTER; this.life = 0; } else this.hold = Math.max(0, this.hold - dt);
    if (b.guardOn || b.stun > 0) { this.walks = this.out = false; this.life = 0; return [0, 0]; } // behind the gloves he stands his ground
    if (d > GO) this.walks = true; else if (d <= STOP) this.walks = false;
    let f = this.walks && !this.hold && !a ? (m.gap > AWAY ? 1 : SMALL) : 0;
    // With his back to the ropes: along them, the way that leads out, without changing his mind half way.
    if (!this.out && at > EDGE) { this.out = true; this.side = this.exit(b, s); } else if (at < FREE) this.out = false;
    if (this.out) return [this.hold && b.last?.dir === -this.side ? 0 : this.side, f];
    if (this.walks) return [clamp((o.vx * -s.z + o.vz * s.x) * 0.5, -SMALL, SMALL), f]; // whoever runs has the ring cut off in front of him
    const k = (2 * m.gap) / (b.size + o.size); if (k < TIGHT) this.tight = true; else if (k > ROOM) this.tight = false; if (this.tight && !a && at < FREE) f = -HALF;
    // Alive: a slow turn round him, now and then half a step in or out, and stillness in between. There is no beat in it.
    if ((this.life -= dt) > 0) return [w.r, f || (a || this.hold ? 0 : w.f)];
    if ((this.idle -= dt) > 0 || this.hold) return [0, f];
    this.life = 0.35 + q() * 0.75; this.idle = 0.45 + q() * 1.5; if (at > 1.7) this.side = this.exit(b, s); else if (q() < 0.12) this.side = -this.side;
    if (q() < 0.7) { w.r = this.side * (0.22 + q() * 0.26); w.f = 0; } else { this.life *= 0.6; w.r = this.side * 0.14; w.f = k > INSIDE ? HALF : -HALF; }
    return [w.r, f || w.f];
  }
  /** The way round the other one that leads away from the ropes: 1 right, -1 left. */
  exit(b, s) { const to = (w) => clamp(b.x - s.z * w, -ROPES, ROPES) ** 4 + clamp(b.z + s.x * w, -ROPES, ROPES) ** 4, l = to(-0.8), r = to(0.8); return Math.abs(l - r) < 0.5 ? this.side : r < l ? 1 : -1; }
}
