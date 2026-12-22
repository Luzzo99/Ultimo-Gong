// "Your thumbs are your fists": left half of the screen = left glove, right half = right.
// Tap = straight, up = uppercut, inwards = hook, down = body, outwards = slip, hold = guard.
// The top strip of the screen belongs to the camera: one finger turns and lifts it, two move it closer.
// The same commands come from keyboard and gamepad.
const KEYS = {
  KeyF: ['punch', 'straight', 'L'], KeyW: ['punch', 'upper', 'L'], KeyD: ['punch', 'hook', 'L'], KeyS: ['punch', 'body', 'L'], KeyA: ['slip', -1],
  KeyJ: ['punch', 'straight', 'R'], ArrowUp: ['punch', 'upper', 'R'], ArrowLeft: ['punch', 'hook', 'R'], ArrowDown: ['punch', 'body', 'R'], ArrowRight: ['slip', 1],
  KeyH: ['punch', 'straight', 'R'], Space: ['guard'], Enter: ['special'], Escape: ['pause'], KeyP: ['pause'],
  KeyC: ['cam', { next: true }], Digit0: ['cam', { reset: true }], KeyQ: ['turn', 'turn', -1], KeyE: ['turn', 'turn', 1], KeyR: ['turn', 'zoom', 1], KeyV: ['turn', 'zoom', -1], PageUp: ['turn', 'rise', 1], PageDown: ['turn', 'rise', -1],
};

const STRIP = 0.25, SPEED = { turn: 55, zoom: 1.1, rise: 0.9 }; // share of the screen for the camera; units per second for keys and gamepad

export class Input {
  /** el: surface that receives touches. send(cmd): { k, type, side, dir, on }. */
  constructor(el, send) {
    this.eye = new Map(); this.roam = false; this.spin = new Map(); // fingers on the camera strip; whether there is a camera to move; keys held down
    this.el = el; this.send = send; this.on = false; this.touch = new Map(); this.keys = new Set(); this.held = false; this.pad = {}; this.trace = null; this.typed = false;
    this.raw = null; // when set, every touch counts at once: getting up, timing the signature punch
    const down = (e) => {
      this.typed = false;
      if (!this.on) return;
      if (e.pointerType === 'mouse' && e.button !== 0 && !(this.roam && e.button === 2)) return;
      e.preventDefault();
      const w = el.clientWidth, high = e.clientY - el.getBoundingClientRect().top < el.clientHeight * STRIP, side = e.clientX - el.getBoundingClientRect().left < w / 2 ? 'L' : 'R';
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
      if (this.raw) return this.raw(side);
      if (this.roam && (e.button === 2 || (high && e.pointerType !== 'mouse'))) { this.eye.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, side, moved: e.button === 2 }); return; }
      this.touch.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, side, done: false });
      if (this.trace) this.trace('down', e.pointerId, e.clientX, e.clientY, side);
      this.guard();
    };
    const move = (e) => {
      if (this.eye.has(e.pointerId)) return this.look(e);
      const t = this.touch.get(e.pointerId);
      if (!t || t.done) return;
      const dx = e.clientX - t.x, dy = e.clientY - t.y, d = Math.hypot(dx, dy);
      if (d < this.step) return;
      t.done = true;
      // A bit of extra tolerance for thumbs, which move in arcs.
      const inward = t.side === 'L' ? dx : -dx;
      let cmd;
      if (Math.abs(dy) > Math.abs(dx) * 0.95) cmd = dy < 0 ? { k: 'punch', type: 'upper', side: t.side } : { k: 'punch', type: 'body', side: t.side };
      else cmd = inward > 0 ? { k: 'punch', type: 'hook', side: t.side } : { k: 'slip', dir: t.side === 'L' ? -1 : 1 };
      this.guard();
      if (this.trace) this.trace('swipe', e.pointerId, e.clientX, e.clientY, t.side, cmd);
      this.send(cmd);
    };
    const up = (e) => {
      const q = this.eye.get(e.pointerId);
      if (q) { this.eye.delete(e.pointerId); if (!q.moved && e.type === 'pointerup' && e.timeStamp - q.t < 190) this.send({ k: 'punch', type: 'straight', side: q.side, tap: true }); return; }
      const t = this.touch.get(e.pointerId);
      if (!t) return;
      this.touch.delete(e.pointerId);
      this.guard();
      if (this.trace) this.trace('up', e.pointerId, e.clientX, e.clientY, t.side);
      if (!t.done && e.type === 'pointerup' && e.timeStamp - t.t < 190) this.send({ k: 'punch', type: 'straight', side: t.side, tap: true });
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { if (!this.on || !this.roam) return; e.preventDefault(); this.send({ k: 'cam', zoom: Math.max(-0.2, Math.min(0.2, -e.deltaY * 0.0016)) }); }, { passive: false });
    // iOS: no scroll, no loupe, no double-tap zoom on the playfield.
    for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) el.addEventListener(k, (e) => { if (this.on) e.preventDefault(); }, { passive: false });
    this.kd = (e) => {
      if (!this.on || e.repeat || e.metaKey || e.ctrlKey) return;
      const c = KEYS[e.code];
      if (!c) return;
      this.typed = true;
      if (c[0] !== 'pause' && e.target.closest?.('#ui')) return; // a focused button or field keeps its keys
      e.preventDefault();
      if (c[0] === 'pause') return this.send({ k: 'pause' });
      if (this.raw && c[0] !== 'guard') return this.raw(c[0] === 'punch' ? c[2] : c[1] === -1 ? 'L' : 'R');
      if (c[0] === 'cam' || c[0] === 'turn') { if (this.roam) { if (c[0] === 'cam') this.send({ k: 'cam', ...c[1] }); else this.spin.set(e.code, c); } return; }
      this.keys.add(e.code);
      if (c[0] === 'guard') this.guard(); else if (c[0] === 'punch') this.send({ k: 'punch', type: c[1], side: c[2], tap: c[1] === 'straight' }); else if (c[0] === 'slip') this.send({ k: 'slip', dir: c[1] }); else this.send({ k: 'special' });
    };
    this.ku = (e) => { this.keys.delete(e.code); this.spin.delete(e.code); this.guard(); };
    addEventListener('keydown', this.kd); addEventListener('keyup', this.ku);
    this.blur = () => this.release();
    addEventListener('blur', this.blur);
  }
  /** A finger on the camera strip. Alone it turns and lifts, with another it brings the camera closer. */
  look(e) {
    const q = this.eye.get(e.pointerId), dx = e.clientX - q.x, dy = e.clientY - q.y;
    if (!q.moved && Math.hypot(dx, dy) < 8) return;
    q.moved = true;
    const other = [...this.eye].find(([id]) => id !== e.pointerId)?.[1], far = (o, x, y) => Math.hypot(o.x - x, o.y - y);
    const c = other ? { zoom: (far(other, e.clientX, e.clientY) - far(other, q.x, q.y)) / 130 } : { turn: -dx * 0.26, rise: dy / 150 };
    q.x = e.clientX; q.y = e.clientY; this.send({ k: 'cam', ...c });
  }
  /** Swipe length in CSS pixels: short enough for a flick, long enough for a shaky tap. */
  get step() { return Math.max(16, Math.min(26, Math.min(innerWidth, innerHeight) * 0.05)); }
  guard() {
    let g = this.keys.has('Space') || !!this.pad.guard;
    for (const t of this.touch.values()) if (!t.done) g = true;
    if (g !== this.held) { this.held = g; this.send({ k: 'guard', on: g }); }
  }
  enable(on) { this.on = on; if (!on) this.release(); }
  release() { this.touch.clear(); this.eye.clear(); this.keys.clear(); this.spin.clear(); this.guard(); }

  /** Gamepads have no events: call once per frame. Sticks are the two gloves, the cross is the camera. */
  poll(dt = 1 / 60) {
    if (!this.on) return;
    if (this.roam) for (const [, what, way] of this.spin.values()) this.send({ k: 'cam', [what]: way * dt * SPEED[what] });
    if (!navigator.getGamepads) return;
    let g = null; try { g = [...navigator.getGamepads()].find((x) => x && x.connected); } catch { return; }
    if (!g) return;
    const p = this.pad, b = (i) => !!(g.buttons[i] && g.buttons[i].pressed), edge = (k, v) => { const r = v && !p[k]; p[k] = v; return r; };
    if (edge('start', b(9))) this.send({ k: 'pause' });
    if (this.raw) { const l = Math.hypot(g.axes[0] || 0, g.axes[1] || 0) > 0.62, r = Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.62; if (edge('rawL', l || b(4) || b(2) || b(6))) this.raw('L'); if (edge('rawR', r || b(5) || b(1) || b(7) || b(0) || b(3))) this.raw('R'); return; }
    if (this.roam) {
      const h = (b(15) ? 1 : 0) - (b(14) ? 1 : 0), z = (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
      if (h) this.send({ k: 'cam', turn: h * dt * SPEED.turn }); if (z) this.send({ k: 'cam', zoom: z * dt * SPEED.zoom });
      if (edge('r3', b(11))) this.send({ k: 'cam', next: true }); if (edge('l3', b(10))) this.send({ k: 'cam', reset: true });
    }
    for (const [side, ax, ay] of [['L', 0, 1], ['R', 2, 3]]) {
      const x = g.axes[ax] || 0, y = g.axes[ay] || 0, far = Math.hypot(x, y) > 0.62;
      if (edge('stick' + side, far)) {
        const inward = side === 'L' ? x : -x;
        if (Math.abs(y) > Math.abs(x)) this.send({ k: 'punch', type: y < 0 ? 'upper' : 'body', side }); else this.send(inward > 0 ? { k: 'punch', type: 'hook', side } : { k: 'slip', dir: side === 'L' ? -1 : 1 });
      }
    }
    if (edge('lb', b(4) || b(2))) this.send({ k: 'punch', type: 'straight', side: 'L', tap: true });
    if (edge('rb', b(5) || b(1))) this.send({ k: 'punch', type: 'straight', side: 'R', tap: true });
    if (edge('a', b(0) || b(3))) this.send({ k: 'special' });
    const gd = b(6) || b(7); if (gd !== !!p.guard) { p.guard = gd; this.guard(); }
  }
}
