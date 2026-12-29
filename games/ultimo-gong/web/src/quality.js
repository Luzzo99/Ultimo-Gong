// The few numbers that both halves of the picture read: the halls write them (stage.js, arena.js), the boxers only read them.
// Each starts at the value that changes nothing, so whoever draws without a hall (the portrait, a card) sees no difference.
import * as THREE from 'three';

/** 0..1: what is drawn only at level 4 and only while the phone holds it. A uniform: `if (uExtra > 0.0)`, never another shader. */
export const EXTRA = { value: 0 };
/** The light that the floor throws up on legs, gloves and trunks: colour of the floor times the light that falls on it. */
export const BOUNCE = { value: new THREE.Color(0, 0, 0) };
/** What is drawn first covers what comes after, and what is covered costs nothing: near things first. */
export const ORDER = { boxer: -20, ring: -19, floor: -18, crowd: -17, hall: -16, boards: -15, far: -14 };
/** The least picture is being drawn («Minima», see stage.js): whoever puts together a boxer from here on takes the light body, a few layers of hair and a small face, and whoever paints a large sheet for a place paints it at half its size (half). */
export const LEAST = { on: false, get half() { return this.on ? 0.5 : 1; } };
/** Things that only cast a shadow live on this layer: the main lamp sees it, the camera does not. */
export const SHADE = 1;

/** Takes the extras of level 4 away before the pacer takes points away (it waits 600 ms of late pictures, this 300), and tells the pacer to
 *  count again from there. They do not come back while the scene lasts, and after two losses in scenes of a kind never again in that kind. */
export class Extras {
  constructor(out = EXTRA) { this.out = out; this.lost = {}; this.firm = {}; this.off = false; this.kind = null; this.at = 0; this.full = 0; }
  /** Once a picture, after pacer.tick() and before the picture is drawn. */
  step(P) {
    const ms = Math.min(100, Math.max(0, P.at - this.at)), top = P.tier === 3 && P.scale > 0.999 && !P.held; this.at = P.at; // held: the phone is hot, and a hot phone has no extras
    const who = P.low ? `${P.kind}, spared` : P.kind; if (P.kind !== this.kind) { this.kind = P.kind; this.off = (this.lost[who] || 0) >= 2; } // a phone that spares its battery is another phone: what it loses is not lost for the days without
    this.full = this.out.value < 1 ? 0 : this.full + ms; if (P.sure && this.full > 60000) this.firm[P.kind] = true; // they have held for as long as the picture had to
    const asks = P.twice >= 6 && !P.told && P.at - P.sureAt > 20000 && P.t - P.upT > 5000; // the pacer is about to ask whether it is the screen that is slow (power saving): the answer first
    if (!this.off && this.out.value > 0 && P.slowT > 300 && !asks && !(P.will && this.firm[P.kind]) && (P.gap > 15 || P.rate === 2)) { this.off = true; this.lost[who] = (this.lost[who] || 0) + 1; P.again(); } // will: he spares the battery, and what had held is not to blame. Without that proof they go first as ever
    const to = top && !this.off ? 1 : 0, by = ms / (to ? 1500 : 120); return (this.out.value += Math.max(-by, Math.min(by, to - this.out.value)));
  }
}
