// What the gym asks of the scene of an exercise (see scenes.js). Nothing in it has to be there: this is an exercise with nothing to see.
export class Plain {
  /** G: the gym, with its bodies (A and its animator a, C for Ada and b), scene, fx, eye, sound, cast. */
  constructor(G) { this.G = G; }
  /** Meshes that are shown only later: drawn once under the poster, so that nothing has to be made in the first second. */
  things() { return []; }
  /** Everybody at his place: called when the view changes, after the gym has put away what belongs to the others. */
  pose() {}
  /** A command of the player. used: it answered something; note: what was next when it came. */
  command() {}
  /** What the rules have just said (D.emit). The gym tells the app afterwards. */
  event() {}
  /** Every frame, after the rules. cue: what to show over the target, { show, k, side, type, pos, now }, see drillStep() in gym.js. */
  step() {}
  /** Where he looks. */
  look(out) { return out.copy(this.G.eye.cam.position).setY(this.G.A.rig.anchor.head.y - 0.02); }
  /** P(x, y, z, lookX, lookY, lookZ, fov): where the camera is; w: 0 on an upright phone, 1 on a wide screen. Returns how quickly it follows (4 if nothing). */
  camera(P) { P(0, 1.4, 3.2, 0, 1, 0, 46); }
  /** Another view: takes away what it has put in the scene. */
  leave() {}
}
