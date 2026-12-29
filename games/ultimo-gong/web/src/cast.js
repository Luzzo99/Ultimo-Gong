// Who and what goes from one place to the other: the player's boxer, Ada, and the things they use. There is one of each, and it is
// lent to whichever place is on the screen: the hall of the menus, the gym of the exercises, the corner of a fight.
import * as THREE from 'three';
import { Fighter } from './fighter.js';
import { Animator } from './anim.js';
import { ADA } from './looks.js';
import { bagMesh, gongMesh, Rope } from './props.js';
import { LEAST } from './quality.js';

/** Just enough of a boxer for the animator. */
export const doll = (who, south) => ({ who, act: null, guardOn: false, guardLow: false, stun: 0, open: 0, counter: 0, st: 100, stMax: 100, lead: south ? 'R' : 'L', south: !!south });
/** Somebody who is not there: what a punch is thrown at, and what the eyes look for, when there is nobody in front. */
export const nobody = () => ({ rig: { anchor: { head: new THREE.Vector3(), body: new THREE.Vector3() }, scale: 1 }, guardK: 0, lowK: 0, spot: new THREE.Vector3() });

/** Whose body it is. What he wears is not in it: a haircut must not make a second body (see Fighter.dress). The colour of his
 *  skin and of his eyes are: only his own boxer can change them, and dress() does not paint them again. With the least picture it is a lighter body: whoever chooses that, or goes back from it, finds the other one on the next page. */
const bodyOf = (p) => [p.id, p.south ? 'S' : '', p.look.skin, p.look.eyes, ...(LEAST.on ? ['least'] : [])].join();

export class Cast {
  constructor(stage) {
    this.stage = stage; this.key = ''; this.A = this.a = this.fa = null; this.bodies = [];
    this.C = new Fighter('ada', ADA, { level: 1, hairLayers: stage.own ? 8 : 6 });
    this.b = new Animator(this.C, { seed: 3 }); this.b.style = { ...this.b.style, bounce: 0.25, sway: 0.7, rate: 1.1 };
    this.fb = doll('f');
    this.gong = gongMesh(); this.bag = bagMesh(); this.rope = new Rope();
  }
  /** He is here already, and dressed like this: the clothes of the shop are told apart by their mark (see dressed() in wares.js), those of the career by themselves. */
  is(p) { return this.key === bodyOf(p) && (this.A.look.mark || '') === (p.look.mark || ''); }
  /** Dresses the boxer of the player. True when it is another body: only then does whoever is looking at him have to place him again.
   *  The body before this one is kept: from somebody's card back to one's own boxer nothing has to be built. */
  player(p) {
    const key = bodyOf(p); if (this.key === key) { this.A.dress(p.look); return false; }
    const home = this.A && this.A.group.parent, i = this.bodies.findIndex((o) => o.key === key); if (home) home.remove(this.A.group);
    let one = this.bodies[i]; if (one) { this.bodies.splice(i, 1); one.A.dress(p.look); }
    else { const A = new Fighter(p.id, p.look, { level: 1, hairLayers: this.stage.own ? 9 : 6 }); one = { key, A, a: new Animator(A, { south: p.south, style: p.style, seed: 1 }), fa: doll('p', p.south) }; } // a boxer of the roster stands as he does in the ring
    this.bodies.unshift(one); while (this.bodies.length > (this.stage.least ? 1 : 2)) this.bodies.pop().A.dispose();
    this.key = key; this.A = one.A; this.a = one.a; this.fa = one.fa; if (home) home.add(this.A.group);
    return true;
  }
  /** The boxer of the player while he is being shaped (studio.js): another body in the place of the one that is there, which is
   *  not kept. His painted skin goes over to the new one while its colour is the same. True when it was built again. */
  reshape(p) {
    const key = bodyOf(p); if (this.key === key) { this.A.dress(p.look); return false; }
    const old = this.bodies.shift(), home = old.A.group.parent, i = this.bodies.findIndex((o) => o.key === key); if (home) home.remove(old.A.group);
    if (i >= 0) this.bodies.splice(i, 1)[0].A.dispose(); // one of the same kept from before may be dressed or haired otherwise
    const paint = old.A.look.skin === p.look.skin && !old.A.bare ? old.A.handOver() : null, was = paint?.look;
    const A = new Fighter(p.id, paint ? { ...p.look, hair: was.hair, beard: was.beard, browCol: was.browCol } : p.look, { level: 1, hairLayers: this.stage.own ? 9 : 6, skin: paint?.mat });
    if (paint) A.dress(p.look); // hair and beard as they are wanted now
    old.A.dispose();
    const one = { key, A, a: new Animator(A, { south: p.south, style: p.style, seed: 1 }), fa: doll('p', p.south) };
    this.bodies.unshift(one); this.key = key; this.A = one.A; this.a = one.a; this.fa = one.fa; if (home) home.add(A.group);
    return true;
  }
}
