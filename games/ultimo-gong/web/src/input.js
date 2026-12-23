// Fingers, keys and gamepad: three ways to say the same things. What the fingers mean is written in thumbs.js; here they are
// told apart from the camera, and keys and gamepad are translated.
// The top strip of the screen belongs to the camera: one finger turns and lifts it, two move it closer, two taps change the view.
import { Thumbs } from './thumbs.js';

/** The left hand has the legs and the dodges, the right one the punches. */
const KEYS = {
  KeyW: ['go', 0, 1], KeyA: ['go', -1, 0], KeyS: ['go', 0, -1], KeyD: ['go', 1, 0], KeyQ: ['dodge', -1], KeyE: ['dodge', 1], KeyZ: ['pivot', -1], KeyX: ['pivot', 1],
  Space: ['guard'], ShiftLeft: ['low'], ShiftRight: ['low'], KeyF: ['special'], Enter: ['special'], NumpadEnter: ['special'], Escape: ['pause'], KeyP: ['pause'],
  KeyJ: ['punch', 'straight', 'L'], KeyL: ['punch', 'straight', 'R'], KeyU: ['punch', 'hook', 'L'], KeyO: ['punch', 'hook', 'R'], KeyK: ['punch', 'upper', 'L'], KeyI: ['punch', 'upper', 'R'], KeyM: ['punch', 'body', 'L'], Period: ['punch', 'body', 'R'],
  KeyC: ['cam', { next: true }], Digit0: ['cam', { reset: true }], KeyR: ['turn', 'zoom', 1], KeyV: ['turn', 'zoom', -1], PageUp: ['turn', 'rise', 1], PageDown: ['turn', 'rise', -1],
  ArrowLeft: ['turn', 'turn', -1], ArrowRight: ['turn', 'turn', 1], ArrowUp: ['turn', 'zoom', 1], ArrowDown: ['turn', 'zoom', -1],
};
const STRIP = 0.25, SPEED = { turn: 55, zoom: 1.1, rise: 0.9 }; // share of the screen for the camera; units per second for keys and gamepad

export class Input {
  /** el: surface that receives touches. send(cmd): what thumbs.js says, plus { k: 'pivot', dir }, { k: 'pause' } and { k: 'cam', … }. */
  constructor(el, send) {
    this.eye = new Map(); this.roam = false; this.spin = new Map(); // fingers on the camera strip; whether there is a camera to move; keys held down that move it
    this.el = el; this.send = send; this.on = false; this.keys = new Map(); this.pad = {}; this.by = navigator.maxTouchPoints > 0 || !matchMedia('(hover: hover) and (pointer: fine)').matches ? 'touch' : ''; // who gave the last command: touch, keys, pad
    this.thumbs = new Thumbs((c) => this.send(c));
    this.raw = null; // when set, every touch counts at once: getting up, timing the signature punch, the rope
    const time = (e) => { const n = performance.now(); return Math.abs(n - e.timeStamp) < 400 ? e.timeStamp : n; };
    const down = (e) => {
      this.by = 'touch';
      if (!this.on) return;
      if (e.pointerType === 'mouse' && e.button !== 0 && !(this.roam && e.button === 2)) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
      if (this.raw) return this.raw(x < el.clientWidth / 2 ? 'L' : 'R');
      if (this.roam && (e.button === 2 || (y < el.clientHeight * STRIP && e.pointerType !== 'mouse'))) { this.eye.set(e.pointerId, { x: e.clientX, y: e.clientY, t: time(e), moved: e.button === 2 }); return; }
      this.thumbs.down(e.pointerId, x, y, time(e));
    };
    const move = (e) => { if (this.eye.has(e.pointerId)) return this.look(e); const r = el.getBoundingClientRect(); this.thumbs.move(e.pointerId, e.clientX - r.left, e.clientY - r.top, time(e)); };
    const up = (e) => {
      const q = this.eye.get(e.pointerId), t = time(e), ok = e.type === 'pointerup'; if (!q) { if (ok) move(e); return this.thumbs.up(e.pointerId, t, !ok); } // the last stretch of a quick flick comes with the lift
      this.eye.delete(e.pointerId); if (q.moved || !ok || t - q.t > 280) return; if (t - (this.tapped || 0) < 420) { this.tapped = 0; this.send({ k: 'cam', next: true }); } else this.tapped = t;
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { if (!this.on || !this.roam) return; e.preventDefault(); this.send({ k: 'cam', zoom: Math.max(-0.2, Math.min(0.2, -e.deltaY * 0.0016)) }); }, { passive: false });
    // iOS: no scroll, no loupe, no double-tap zoom on the playfield.
    for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) el.addEventListener(k, (e) => { if (this.on) e.preventDefault(); }, { passive: false });
    this.kd = (e) => {
      if (!this.on || e.repeat || e.metaKey || e.ctrlKey) return;
      const c = KEYS[e.code];
      if (!c) return;
      this.by = 'keys';
      if (c[0] !== 'pause' && e.target.closest?.('#ui')) return; // a focused button or field keeps its keys
      e.preventDefault();
      if (c[0] === 'pause') return this.send({ k: 'pause' });
      if (this.raw && c[0] !== 'guard') { const s = { punch: c[2], dodge: c[1] < 0 ? 'L' : 'R', pivot: c[1] < 0 ? 'L' : 'R', go: c[1] < 0 ? 'L' : c[1] > 0 ? 'R' : 0 }[c[0]] || (this.lastRaw === 'L' ? 'R' : 'L'); this.lastRaw = s; return this.raw(s); }
      if (c[0] === 'cam' || c[0] === 'turn') { if (this.roam) { if (c[0] === 'cam') this.send({ k: 'cam', ...c[1] }); else this.spin.set(e.code, c); } return; }
      this.keys.set(e.code, c); this.stance(); // the feet first: they say which dodge it is
      if (c[0] === 'punch') this.send({ k: 'punch', type: c[1], side: c[2] }); else if (c[0] === 'dodge' || c[0] === 'pivot') this.send({ k: c[0], dir: c[1] }); else if (c[0] === 'special') this.send({ k: 'special' });
    };
    this.ku = (e) => { this.keys.delete(e.code); this.spin.delete(e.code); this.stance(); };
    addEventListener('keydown', this.kd); addEventListener('keyup', this.ku);
    this.blur = () => this.release();
    addEventListener('blur', this.blur);
  }
  /** Whether he plays on the glass: gestures are of no use to whoever has keys or a gamepad. */
  get glass() { return this.by === 'touch'; }
  get typed() { return this.by === 'keys' || this.by === 'pad'; }
  /** A finger on the camera strip. Alone it turns and lifts, with another it brings the camera closer. */
  look(e) {
    const q = this.eye.get(e.pointerId), dx = e.clientX - q.x, dy = e.clientY - q.y;
    if (!q.moved && Math.hypot(dx, dy) < 8) return;
    q.moved = true;
    const other = [...this.eye].find(([id]) => id !== e.pointerId)?.[1], far = (o, x, y) => Math.hypot(o.x - x, o.y - y);
    const c = other ? { zoom: (far(other, e.clientX, e.clientY) - far(other, q.x, q.y)) / 130 } : { turn: -dx * 0.26, rise: dy / 150 };
    q.x = e.clientX; q.y = e.clientY; this.send({ k: 'cam', ...c });
  }
  /** Guard and legs asked by keys and gamepad: they last as long as somebody holds them. */
  stance() {
    const p = this.pad, T = this.thumbs; let x = p.x || 0, y = p.y || 0, guard = !!p.guard, low = !!p.low;
    for (const c of this.keys.values()) { if (c[0] === 'go') { x += c[1]; y += c[2]; } if (c[0] === 'guard') guard = true; if (c[0] === 'low') low = true; }
    const l = Math.max(1, Math.hypot(x, y)); T.brace = guard; T.sit = low; T.feet = [x / l, y / l]; T.sync();
  }
  enable(on) { this.on = on; if (!on) this.release(); }
  release() { this.eye.clear(); this.keys.clear(); this.spin.clear(); this.thumbs.clear(); }

  /** Once a frame: thumbs at rest, and the gamepad, which has no events. */
  poll(dt = 1 / 60) {
    if (!this.on) return;
    this.thumbs.tick(performance.now());
    if (this.roam) for (const [, what, way] of this.spin.values()) this.send({ k: 'cam', [what]: way * dt * SPEED[what] });
    if (!navigator.getGamepads) return;
    let g = null; try { g = [...navigator.getGamepads()].find((x) => x && x.connected); } catch { return; }
    if (!g) return;
    const p = this.pad, b = (i) => !!(g.buttons[i] && g.buttons[i].pressed), edge = (k, v) => { const r = v && !p[k]; p[k] = v; return r; }, ax = (i) => g.axes[i] || 0;
    if (g.buttons.some((x) => x && x.pressed) || g.axes.some((v) => Math.abs(v) > 0.5)) this.by = 'pad';
    if (edge('start', b(9))) this.send({ k: 'pause' });
    if (this.raw) { const l = Math.hypot(ax(0), ax(1)) > 0.62, r = Math.hypot(ax(2), ax(3)) > 0.62; if (edge('rawL', l || b(4) || b(2) || b(6))) this.raw('L'); if (edge('rawR', r || b(5) || b(1) || b(7) || b(0) || b(3))) this.raw('R'); return; }
    if (this.roam) {
      const z = (b(12) ? 1 : 0) - (b(13) ? 1 : 0); if (z) this.send({ k: 'cam', zoom: z * dt * SPEED.zoom });
      if (edge('r3', b(11))) this.send({ k: 'cam', next: true }); if (edge('l3', b(10))) this.send({ k: 'cam', reset: true });
    }
    // Left stick: the feet. Right stick, to either side: the dodge.
    const x = ax(0), y = -ax(1), l = Math.hypot(x, y), k = l > 0.22 ? Math.min(1, (l - 0.22) / 0.68) / l : 0, s = ax(2);
    p.x = x * k; p.y = y * k; p.guard = b(7); p.low = b(6); this.stance();
    if (p.flung) { if (Math.abs(s) < 0.45) p.flung = false; } else if (Math.abs(s) > 0.62) { p.flung = true; this.send({ k: 'dodge', dir: s < 0 ? -1 : 1 }); }
    if (edge('left', b(14))) this.send({ k: 'pivot', dir: -1 }); if (edge('right', b(15))) this.send({ k: 'pivot', dir: 1 });
    const m = b(4) ? 'body' : b(5) ? 'upper' : ''; for (const [n, type, side] of [[2, 'straight', 'L'], [3, 'straight', 'R'], [0, 'hook', 'L'], [1, 'hook', 'R']]) if (edge('b' + n, b(n))) this.send({ k: 'punch', type: m || type, side });
    if (edge('both', b(4) && b(5))) this.send({ k: 'special' });
  }
}
