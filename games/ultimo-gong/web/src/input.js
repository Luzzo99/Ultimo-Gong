// Fingers, keys and controllers: three ways to say the same things. What the fingers mean is written in thumbs.js, what a
// controller means in pads.js; here they are told apart from the camera, keys are translated, and whoever is playing is
// followed from one to the other without stopping the fight.
// The top strip of the screen belongs to the camera: one finger turns and lifts it, two move it closer, two taps change the view.
import { Thumbs } from './thumbs.js';
import { kindOf, Pad, rumble } from './pads.js';

/** The left hand has the legs and the dodges, the right one the punches. */
const KEYS = {
  KeyW: ['go', 0, 1], KeyA: ['go', -1, 0], KeyS: ['go', 0, -1], KeyD: ['go', 1, 0], KeyQ: ['dodge', -1], KeyE: ['dodge', 1], KeyB: ['back'], KeyZ: ['pivot', -1], KeyX: ['pivot', 1],
  Space: ['guard'], ShiftLeft: ['low'], ShiftRight: ['low'], KeyF: ['special'], Enter: ['special'], NumpadEnter: ['special'], Escape: ['pause'], KeyP: ['pause'],
  KeyJ: ['punch', 'straight', 'L'], KeyL: ['punch', 'straight', 'R'], KeyU: ['punch', 'hook', 'L'], KeyO: ['punch', 'hook', 'R'], KeyK: ['punch', 'upper', 'L'], KeyI: ['punch', 'upper', 'R'], KeyM: ['punch', 'body', 'L'], Period: ['punch', 'body', 'R'],
  KeyC: ['cam', { next: true }], Digit0: ['cam', { reset: true }], KeyR: ['turn', 'zoom', 1], KeyV: ['turn', 'zoom', -1], PageUp: ['turn', 'rise', 1], PageDown: ['turn', 'rise', -1],
  ArrowLeft: ['turn', 'turn', -1], ArrowRight: ['turn', 'turn', 1], ArrowUp: ['turn', 'zoom', 1], ArrowDown: ['turn', 'zoom', -1],
};
const STRIP = 0.25, SPEED = { turn: 55, zoom: 1.1, rise: 0.9 }; // share of the screen for the camera; units per second for keys
/** How the glass and a controller live together. AUTO: whoever is used last has the boxer, the other lets go. PAD: while a controller
 *  is there the glass is not listened to. BOTH: the two at once, one hand on each if he likes. */
export const AUTO = 0, CUSTOM = 1, PAD = 2, BOTH = 3;

export class Input {
  /** el: surface that receives touches. send(cmd): what thumbs.js says, plus { k: 'pivot', dir }, { k: 'pause' }, { k: 'cam', … } and, while a page is
   *  open, { k: 'nav', d: up | down | left | right | ok | back } from a controller. note(what): { pad: 'on' | 'off', kind, name, standard, active } when a
   *  controller comes or goes, { by } when the boxer passes from one way of playing to another. */
  constructor(el, send, note = () => {}) {
    this.eye = new Map(); this.roam = false; this.spin = new Map(); // fingers on the camera strip; whether there is a camera to move; keys held down that move it
    this.el = el; this.send = send; this.note = note; this.on = false; this.keys = new Map(); this.pad = {}; this.touchy = navigator.maxTouchPoints > 0 || !matchMedia('(hover: hover) and (pointer: fine)').matches; this.by = this.touchy ? 'touch' : ''; // who gave the last command: touch, keys, pad
    this.thumbs = new Thumbs((c) => this.send(c));
    this.raw = null; // when set, every touch counts at once: getting up, timing the signature punch, the rope
    this.mode = AUTO; this.strip = STRIP; // see AUTO…BOTH; the share of the screen, from the top, that belongs to the camera
    this.device = new Pad(); this.index = -1; this.kind = ''; this.name = ''; this.standard = true; this.seek = 0; // the controller: what its buttons mean, which one it is
    this.capture = null; // when set, the next button pressed on the controller goes there and does nothing else: giving a button a new job
    this.nav = false; this.navDir = ''; this.navT = 0; // a page is open: the controller walks through it
    const time = (e) => { const n = performance.now(); return Math.abs(n - e.timeStamp) < 400 ? e.timeStamp : n; };
    const down = (e) => {
      if (this.mode === PAD && this.padOn) return; // the phone is in a stand, or in the grip of the controller: a touch is an accident
      this.use('touch');
      if (!this.on) return;
      if (e.pointerType === 'mouse' && e.button !== 0 && !(this.roam && e.button === 2)) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
      if (this.raw) return this.raw(x < el.clientWidth / 2 ? 'L' : 'R');
      if (this.roam && (e.button === 2 || (y < el.clientHeight * this.strip && e.pointerType !== 'mouse'))) { this.eye.set(e.pointerId, { x: e.clientX, y: e.clientY, t: time(e), moved: e.button === 2 }); return; }
      this.thumbs.down(e.pointerId, x, y, time(e));
    };
    const move = (e) => { if (this.eye.has(e.pointerId)) return this.look(e); const r = el.getBoundingClientRect(); this.thumbs.move(e.pointerId, e.clientX - r.left, e.clientY - r.top, time(e)); };
    const up = (e) => {
      const q = this.eye.get(e.pointerId), t = time(e), ok = e.type === 'pointerup'; if (!q) { if (ok) move(e); return this.thumbs.up(e.pointerId, t, !ok); } // the last stretch of a quick flick comes with the lift
      this.eye.delete(e.pointerId); if (q.moved || !ok || t - q.t > 280) return; if (t - (this.tapped || 0) < 420) { this.tapped = 0; this.send({ k: 'cam', next: true }); } else this.tapped = t;
    };
    // How many signals of the fingers arrive and what they cost: the fluidity report tells it, since a phone may send them faster than it draws.
    this.meter = { n: 0, ms: 0 }; const M = this.meter, timed = (f) => (e) => { const t = performance.now(); try { return f(e); } finally { M.n++; M.ms += performance.now() - t; } };
    el.addEventListener('pointerdown', timed(down)); el.addEventListener('pointermove', timed(move)); el.addEventListener('pointerup', timed(up)); el.addEventListener('pointercancel', timed(up));
    el.addEventListener('wheel', (e) => { if (!this.on || !this.roam) return; e.preventDefault(); this.send({ k: 'cam', zoom: Math.max(-0.2, Math.min(0.2, -e.deltaY * 0.0016)) }); }, { passive: false });
    // iOS: no scroll, no loupe, no double-tap zoom on the playfield.
    for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) el.addEventListener(k, timed((e) => { if (this.on) e.preventDefault(); }), { passive: false });
    this.kd = (e) => {
      if (!this.on || e.repeat || e.metaKey || e.ctrlKey) return;
      const c = KEYS[e.code];
      if (!c) return;
      this.use('keys');
      if (c[0] !== 'pause' && e.target.closest?.('#ui')) return; // a focused button or field keeps its keys
      e.preventDefault();
      if (c[0] === 'pause') return this.send({ k: 'pause' });
      if (this.raw && c[0] !== 'guard') { const s = { punch: c[2], dodge: c[1] < 0 ? 'L' : 'R', pivot: c[1] < 0 ? 'L' : 'R', go: c[1] < 0 ? 'L' : c[1] > 0 ? 'R' : 0 }[c[0]] || (this.lastRaw === 'L' ? 'R' : 'L'); this.lastRaw = s; return this.raw(s); }
      if (c[0] === 'cam' || c[0] === 'turn') { if (this.roam) { if (c[0] === 'cam') this.send({ k: 'cam', ...c[1] }); else this.spin.set(e.code, c); } return; }
      this.keys.set(e.code, c); this.stance(); // the feet first: they say which dodge it is
      if (c[0] === 'punch') this.send({ k: 'punch', type: c[1], side: c[2] }); else if (c[0] === 'dodge' || c[0] === 'pivot') this.send({ k: c[0], dir: c[1] }); else if (c[0] === 'special' || c[0] === 'back') this.send({ k: c[0] });
    };
    this.ku = (e) => { this.keys.delete(e.code); this.spin.delete(e.code); this.stance(); };
    addEventListener('keydown', this.kd); addEventListener('keyup', this.ku);
    this.blur = () => this.release();
    addEventListener('blur', this.blur);
    // A controller says that it is there when its first button is pressed; where that is never said, poll() finds it.
    addEventListener('gamepadconnected', (e) => { if (e.gamepad && this.index < 0) this.plug(e.gamepad); });
    addEventListener('gamepaddisconnected', (e) => { if (e.gamepad && e.gamepad.index === this.index) this.unplug(); });
  }
  /** Whether he plays on the glass: gestures are of no use to whoever has keys or a controller. */
  get glass() { return this.by === 'touch'; }
  get typed() { return this.by === 'keys' || this.by === 'pad'; }
  get padded() { return this.by === 'pad'; }
  get padOn() { return this.index >= 0; }
  /** The boxer passes to another way of playing: what the one before was holding is let go, unless both are wanted at once. */
  use(who) {
    if (this.by === who) return; this.by = who;
    if (this.mode !== BOTH) { if (who === 'pad') { this.eye.clear(); this.thumbs.fingers.clear(); } else this.pad = {}; this.stance(); }
    this.note({ by: who });
  }
  plug(g) { this.index = g.index; this.name = String(g.id || ''); this.kind = kindOf(this.name); this.standard = g.mapping === 'standard' || g.mapping === undefined; this.device.sync(g); this.note({ pad: 'on', kind: this.kind, name: this.name, standard: this.standard }); }
  unplug() { const active = this.by === 'pad'; this.index = -1; this.pad = {}; this.stance(); this.capture = null; if (active) this.by = this.touchy ? 'touch' : ''; this.note({ pad: 'off', kind: this.kind, name: this.name, active }); if (active) this.note({ by: this.by }); this.seek = 0; }
  /** The controller as it is now, if there is one. Nobody there: a look twice a second is enough. */
  gamepad() {
    if (!navigator.getGamepads) return null;
    if (this.index < 0 && --this.seek > 0) return null; this.seek = 30;
    let list; try { list = navigator.getGamepads(); } catch { return null; }
    let g = this.index >= 0 ? list[this.index] : null; if (g && g.connected === false) g = null;
    if (!g) { if (this.index >= 0) this.unplug(); for (const x of list) if (x && x.connected !== false) { this.plug(x); g = x; break; } }
    return g;
  }
  /** The controller shakes, where the browser lets a page do it. */
  rumble(kind) { if (this.index < 0 || !navigator.getGamepads) return false; try { return rumble(navigator.getGamepads()[this.index], kind); } catch { return false; } }
  /** A finger on the camera strip. Alone it turns and lifts, with another it brings the camera closer. */
  look(e) {
    const q = this.eye.get(e.pointerId), dx = e.clientX - q.x, dy = e.clientY - q.y;
    if (!q.moved && Math.hypot(dx, dy) < 8) return;
    q.moved = true;
    const other = [...this.eye].find(([id]) => id !== e.pointerId)?.[1], far = (o, x, y) => Math.hypot(o.x - x, o.y - y);
    const c = other ? { zoom: (far(other, e.clientX, e.clientY) - far(other, q.x, q.y)) / 130 } : { turn: -dx * 0.26, rise: dy / 150 };
    q.x = e.clientX; q.y = e.clientY; this.send({ k: 'cam', ...c });
  }
  /** Guard and legs asked by keys and controller: they last as long as somebody holds them. */
  stance() {
    const p = this.pad, T = this.thumbs; let x = p.x || 0, y = p.y || 0, guard = !!p.guard, low = !!p.low;
    for (const c of this.keys.values()) { if (c[0] === 'go') { x += c[1]; y += c[2]; } if (c[0] === 'guard') guard = true; if (c[0] === 'low') low = true; }
    const l = Math.max(1, Math.hypot(x, y)); T.brace = guard; T.sit = low; T.feet = [x / l, y / l]; T.sync();
  }
  enable(on) { this.on = on; if (!on) this.release(); }
  release() { this.eye.clear(); this.keys.clear(); this.spin.clear(); this.pad = {}; this.thumbs.clear(); }

  /** Once a frame: thumbs at rest, and the controller, which has no events. */
  poll(dt = 1 / 60) {
    const g = this.gamepad(), D = this.device;
    if (g && this.capture) { const i = D.pressed(g); if (i >= 0) { const f = this.capture; this.capture = null; f(i); } return; }
    if (this.on) { this.thumbs.tick(performance.now()); if (this.roam) for (const [, what, way] of this.spin.values()) this.send({ k: 'cam', [what]: way * dt * SPEED[what] }); }
    if (!g) return;
    if (this.nav || !this.on) return this.browse(g, dt);
    const r = D.read(g, { south: this.thumbs.south }), p = this.pad;
    if (r.active || (this.mode === PAD && this.by !== 'pad')) this.use('pad');
    for (const c of r.cmds) if (c.k === 'pause') this.send(c);
    if (this.mode !== BOTH && this.by !== 'pad') return; // somebody is playing on the glass or on the keys: the controller waits to be taken
    if (this.raw) { for (const s of r.taps) this.raw(s); return; }
    p.x = r.move[0]; p.y = r.move[1]; p.guard = r.guard; p.low = r.low; this.stance(); // the feet first: they say which dodge it is
    if (this.roam && r.cam) { const c = { k: 'cam' }; for (const k in r.cam) c[k] = r.cam[k] * dt; this.send(c); }
    for (const c of r.cmds) if (c.k !== 'pause' && (c.k !== 'cam' || this.roam)) this.send(c);
  }
  /** A page is open: the cross and the left stick go from one button to the next, the lower button of the four chooses, the one to its right goes back. */
  browse(g, dt) {
    const D = this.device, i = D.pressed(g), [x, y] = D.stick(g, 0); D.far = [false, false]; if (i >= 0) { this.use('pad'); this.note({ btn: i }); } if (!this.nav) return;
    const d = D.down(g, 12) || y > 0.6 ? 'up' : D.down(g, 13) || y < -0.6 ? 'down' : D.down(g, 14) || x < -0.6 ? 'left' : D.down(g, 15) || x > 0.6 ? 'right' : '';
    if (d !== this.navDir) { this.navDir = d; this.navT = 0.42; if (d) { this.use('pad'); this.send({ k: 'nav', d }); } } else if (d && (this.navT -= dt) <= 0) { this.navT = 0.13; this.send({ k: 'nav', d }); }
    if (i === 0) this.send({ k: 'nav', d: 'ok' }); else if (i === 1) this.send({ k: 'nav', d: 'back' }); else if (i >= 0 && i === D.map.pause) this.send({ k: 'pause' });
  }
}
