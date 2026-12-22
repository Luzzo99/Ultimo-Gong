// "Your thumbs are your fists": left half of the screen = left glove, right half = right. What each gesture says is written
// in thumbs.js; here fingers, keys and gamepad are brought to it.
// The top strip of the screen belongs to the camera: one finger turns and lifts it, two move it closer.
import { Thumbs } from './thumbs.js';

const ALL = {
  Space: ['guard'], Enter: ['special'], NumpadEnter: ['special'], Escape: ['pause'], KeyP: ['pause'],
  KeyC: ['cam', { next: true }], Digit0: ['cam', { reset: true }], KeyR: ['turn', 'zoom', 1], KeyV: ['turn', 'zoom', -1], PageUp: ['turn', 'rise', 1], PageDown: ['turn', 'rise', -1],
};
/** Two ways to share the keyboard. gloves: each hand is a glove, and Shift lends them the legs. legs: the left hand has the legs, the right one the punches. */
const KEYS = {
  gloves: { ...ALL,
    KeyF: ['punch', 'straight', 'L'], KeyJ: ['punch', 'straight', 'R'], KeyH: ['punch', 'straight', 'R'],
    KeyW: ['flick', 'L', 'up'], KeyA: ['flick', 'L', 'left'], KeyS: ['flick', 'L', 'down'], KeyD: ['flick', 'L', 'right'],
    ArrowUp: ['flick', 'R', 'up'], ArrowLeft: ['flick', 'R', 'left'], ArrowDown: ['flick', 'R', 'down'], ArrowRight: ['flick', 'R', 'right'],
    KeyX: ['duck'], ShiftLeft: ['legs'], ShiftRight: ['legs'], KeyQ: ['turn', 'turn', -1], KeyE: ['turn', 'turn', 1],
  },
  legs: { ...ALL,
    KeyW: ['go', 0, 1], KeyA: ['go', -1, 0], KeyS: ['go', 0, -1], KeyD: ['go', 1, 0], KeyQ: ['slip', -1], KeyE: ['slip', 1], KeyZ: ['pivot', -1], KeyX: ['pivot', 1], ShiftLeft: ['duck'], ShiftRight: ['duck'], KeyF: ['special'],
    KeyJ: ['punch', 'straight', 'L'], KeyL: ['punch', 'straight', 'R'], KeyU: ['punch', 'hook', 'L'], KeyO: ['punch', 'hook', 'R'], KeyK: ['punch', 'upper', 'L'], KeyI: ['punch', 'upper', 'R'], KeyM: ['punch', 'body', 'L'], Period: ['punch', 'body', 'R'],
    ArrowLeft: ['turn', 'turn', -1], ArrowRight: ['turn', 'turn', 1], ArrowUp: ['turn', 'zoom', 1], ArrowDown: ['turn', 'zoom', -1],
  },
};
const WAY = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
const STRIP = 0.25, SPEED = { turn: 55, zoom: 1.1, rise: 0.9 }; // share of the screen for the camera; units per second for keys and gamepad

export class Input {
  /** el: surface that receives touches. send(cmd): what thumbs.js says, plus { k: 'special' }, { k: 'pause' } and { k: 'cam', … }. */
  constructor(el, send) {
    this.eye = new Map(); this.roam = false; this.spin = new Map(); // fingers on the camera strip; whether there is a camera to move; keys held down that move it
    this.el = el; this.send = send; this.on = false; this.keys = new Map(); this.pad = {}; this.typed = false; this.grip = 'gloves'; // how keyboard and gamepad are shared: gloves or legs
    this.thumbs = new Thumbs((c) => this.send(c));
    this.raw = null; // when set, every touch counts at once: getting up, timing the signature punch
    const time = (e) => { const n = performance.now(); return Math.abs(n - e.timeStamp) < 400 ? e.timeStamp : n; };
    const down = (e) => {
      this.typed = false;
      if (!this.on) return;
      if (e.pointerType === 'mouse' && e.button !== 0 && !(this.roam && e.button === 2)) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), high = e.clientY - r.top < el.clientHeight * STRIP, side = e.clientX - r.left < el.clientWidth / 2 ? 'L' : 'R';
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
      if (this.raw) return this.raw(side);
      if (this.roam && (e.button === 2 || (high && e.pointerType !== 'mouse'))) { this.eye.set(e.pointerId, { x: e.clientX, y: e.clientY, t: time(e), side, moved: e.button === 2 }); return; }
      this.thumbs.step = this.step; this.thumbs.down(e.pointerId, e.clientX, e.clientY, time(e), side);
    };
    const move = (e) => { if (this.eye.has(e.pointerId)) this.look(e); else this.thumbs.move(e.pointerId, e.clientX, e.clientY, time(e)); };
    const up = (e) => {
      const q = this.eye.get(e.pointerId);
      if (q) { this.eye.delete(e.pointerId); if (!q.moved && e.type === 'pointerup' && time(e) - q.t < 190) this.send({ k: 'punch', type: 'straight', side: q.side, tap: true }); return; }
      this.thumbs.up(e.pointerId, time(e), e.type !== 'pointerup');
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { if (!this.on || !this.roam) return; e.preventDefault(); this.send({ k: 'cam', zoom: Math.max(-0.2, Math.min(0.2, -e.deltaY * 0.0016)) }); }, { passive: false });
    // iOS: no scroll, no loupe, no double-tap zoom on the playfield.
    for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) el.addEventListener(k, (e) => { if (this.on) e.preventDefault(); }, { passive: false });
    this.kd = (e) => {
      if (!this.on || e.repeat || e.metaKey || e.ctrlKey) return;
      const c = KEYS[this.grip][e.code];
      if (!c) return;
      this.typed = true;
      if (c[0] !== 'pause' && e.target.closest?.('#ui')) return; // a focused button or field keeps its keys
      e.preventDefault();
      if (c[0] === 'pause') return this.send({ k: 'pause' });
      if (this.raw && c[0] !== 'guard') { const s = { punch: c[2], flick: c[1], slip: c[1] < 0 ? 'L' : 'R', pivot: c[1] < 0 ? 'L' : 'R', go: c[1] < 0 ? 'L' : c[1] > 0 ? 'R' : 0 }[c[0]] || (this.lastRaw === 'L' ? 'R' : 'L'); this.lastRaw = s; return this.raw(s); }
      if (c[0] === 'cam' || c[0] === 'turn') { if (this.roam) { if (c[0] === 'cam') this.send({ k: 'cam', ...c[1] }); else this.spin.set(e.code, c); } return; }
      const o = { on: true, c }, t = time(e); this.keys.set(e.code, o);
      if (c[0] === 'punch') this.send({ k: 'punch', type: c[1], side: c[2], tap: c[1] === 'straight' });
      else if (c[0] === 'flick') { if (!this.legs) this.thumbs.press(c[1], c[2], t, o); }
      else if (c[0] === 'slip') { this.send({ k: 'slip', dir: c[1] }); this.thumbs.hold(c[1], t, o); }
      else if (c[0] === 'pivot') this.send({ k: 'pivot', dir: c[1] }); else if (c[0] === 'duck' || c[0] === 'special') this.send({ k: c[0] });
      this.stance();
    };
    this.ku = (e) => { const o = this.keys.get(e.code); if (o) o.on = false; this.keys.delete(e.code); this.spin.delete(e.code); this.stance(); };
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
  /** Whether a key lends the gloves' keys to the legs. */
  get legs() { for (const o of this.keys.values()) if (o.c[0] === 'legs') return true; return false; }
  /** Guard and legs asked by keys and gamepad: they last as long as somebody holds them. */
  stance() {
    const p = this.pad, T = this.thumbs, legs = this.legs; let x = p.x || 0, y = p.y || 0, guard = !!p.guard, sit = !!p.sit;
    for (const o of this.keys.values()) { const c = o.c, w = c[0] === 'go' ? [c[1], c[2]] : legs && c[0] === 'flick' ? WAY[c[2]] : null; if (w) { x += w[0]; y += w[1]; } if (c[0] === 'guard') guard = true; if (c[0] === 'duck') sit = true; }
    const l = Math.max(1, Math.hypot(x, y)); T.brace = guard; T.sit = sit; T.feet = [x / l, y / l]; T.sync();
  }
  enable(on) { this.on = on; if (!on) this.release(); }
  release() { this.eye.clear(); for (const o of this.keys.values()) o.on = false; this.keys.clear(); this.spin.clear(); this.thumbs.clear(); }

  /** Once a frame: thumbs at rest, and the gamepad, which has no events. */
  poll(dt = 1 / 60) {
    if (!this.on) return;
    const now = performance.now(); this.thumbs.tick(now);
    if (this.roam) for (const [, what, way] of this.spin.values()) this.send({ k: 'cam', [what]: way * dt * SPEED[what] });
    if (!navigator.getGamepads) return;
    let g = null; try { g = [...navigator.getGamepads()].find((x) => x && x.connected); } catch { return; }
    if (!g) return;
    this.seen = true; // there is a gamepad: the options speak of it
    const p = this.pad, legs = this.grip === 'legs', b = (i) => !!(g.buttons[i] && g.buttons[i].pressed), edge = (k, v) => { const r = v && !p[k]; p[k] = v; return r; }, ax = (i) => g.axes[i] || 0;
    if (edge('start', b(9))) this.send({ k: 'pause' });
    if (this.raw) { const l = Math.hypot(ax(0), ax(1)) > 0.62, r = Math.hypot(ax(2), ax(3)) > 0.62; if (edge('rawL', l || b(4) || b(2) || b(6))) this.raw('L'); if (edge('rawR', r || b(5) || b(1) || b(7) || b(0) || b(3))) this.raw('R'); return; }
    const lt = b(6), rt = b(7), walk = legs || lt; // the left trigger lends the left stick to the legs
    if (this.roam) {
      const h = legs ? 0 : (b(15) ? 1 : 0) - (b(14) ? 1 : 0), z = (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
      if (h) this.send({ k: 'cam', turn: h * dt * SPEED.turn }); if (z) this.send({ k: 'cam', zoom: z * dt * SPEED.zoom });
      if (edge('r3', b(11))) this.send({ k: 'cam', next: true }); if (edge('l3', b(10))) this.send({ k: 'cam', reset: true });
    }
    for (const [side, i] of [['L', 0], ['R', 2]]) {
      if (side === 'L' && walk) { if (p.L) p.L.on = false; p.L = null; continue; }
      const x = ax(i), y = ax(i + 1), l = Math.hypot(x, y), o = p[side]; if (o) { if (l < 0.5) { o.on = false; p[side] = null; } continue; } if (l < 0.62) continue;
      const way = Math.abs(y) > Math.abs(x) ? (y < 0 ? 'up' : 'down') : x < 0 ? 'left' : 'right', q = (p[side] = { on: true, way });
      if (!legs) this.thumbs.press(side, way, now, q); // the sticks are the two gloves
      else if (way === 'down') this.send({ k: 'duck' }); else if (way !== 'up') { const dir = way === 'left' ? -1 : 1; this.send({ k: 'slip', dir }); this.thumbs.hold(dir, now, q); } // the right one is the head
    }
    const say = (k, i, type, side) => { if (edge(k, b(i))) this.send({ k: 'punch', type, side, tap: type === 'straight' }); };
    if (legs) {
      const m = b(4) ? 'body' : b(5) ? 'upper' : ''; say('b2', 2, m || 'straight', 'L'); say('b3', 3, m || 'straight', 'R'); say('b0', 0, m || 'hook', 'L'); say('b1', 1, m || 'hook', 'R');
      if (edge('both', b(4) && b(5))) this.send({ k: 'special' }); if (edge('left', b(14))) this.send({ k: 'pivot', dir: -1 }); if (edge('right', b(15))) this.send({ k: 'pivot', dir: 1 }); if (edge('lt', lt)) this.send({ k: 'duck' });
    } else {
      if (edge('lb', b(4) || b(2))) this.send({ k: 'punch', type: 'straight', side: 'L', tap: true });
      if (edge('rb', b(5) || b(1))) this.send({ k: 'punch', type: 'straight', side: 'R', tap: true });
      if (edge('a', b(0) || b(3))) this.send({ k: 'special' }); if (edge('both', lt && rt)) this.send({ k: 'duck' });
    }
    const x = walk ? ax(0) : 0, y = walk ? -ax(1) : 0, l = Math.hypot(x, y), k = l > 0.22 ? Math.min(1, (l - 0.22) / 0.68) / l : 0;
    p.x = x * k; p.y = y * k; p.guard = legs ? rt : lt || rt; p.sit = legs ? lt || p.R?.way === 'down' : lt && rt; this.stance();
  }
}
