// External controllers: which one it is, what each of its buttons does, and what a frame of sticks and buttons means.
// No page in here: a test can hold the controller. input.js asks the browser for it and passes on what this says.
//
// Buttons and sticks are numbered as the Gamepad API numbers them ("standard" layout): 0 bottom, 1 right, 2 left, 3 top of the
// four in front; 4, 5 the shoulders; 6, 7 the triggers; 8, 9 the two small ones in the middle; 10, 11 the sticks pressed;
// 12–15 the cross (up, down, left, right); 16 the one with the logo. Axes: 0, 1 the left stick, 2, 3 the right one, down is +1.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Which controller it is, from the name the system gives it: ps5, ps4, xbox, switch, or pad for any other. */
export function kindOf(id = '') {
  const s = String(id).toLowerCase();
  if (/dualsense|ps5|054c.*0(ce6|df2)|0ce6|0df2/.test(s)) return 'ps5';       // DualSense 054c:0ce6, DualSense Edge 054c:0df2
  if (/xbox|xinput|045e|x-box/.test(s)) return 'xbox';                         // before "wireless controller", which an Xbox one is called too
  if (/switch|pro controller|joy-?con|057e|nintendo/.test(s)) return 'switch';
  if (/dualshock|ps4|playstation|054c|05c4|09cc|0ba0|wireless controller/.test(s)) return 'ps4'; // DualShock 4: 054c:05c4, 054c:09cc; plain "Wireless Controller" is its name on many systems
  return 'pad';
}

/** What is written on each button, by controller. */
const SONY = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS', 'Touchpad'];
export const LABELS = {
  ps4: SONY, ps5: SONY.map((x) => (x === 'Share' ? 'Create' : x)),
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox', 'Share'],
  switch: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→', 'Home', 'Capture'],
  pad: ['1', '2', '3', '4', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Home'],
};
export const label = (kind, i) => (i === undefined || i < 0 ? '' : (LABELS[kind] || LABELS.pad)[i] || `${i + 1}`);

/** Everything a button may be asked to do, in the order of the page that lists them.
 *  jab, cross: the straight of the hand in front and of the other. upperMod, bodyMod: kept down, the punches become uppercuts or
 *  go to the body (bodyMod alone is the low guard). dash: the dodge to where the left stick points, the quick step back when it
 *  points nowhere or backwards. */
export const ACTIONS = ['jab', 'cross', 'hookL', 'hookR', 'upperMod', 'bodyMod', 'guard', 'dash', 'dodgeL', 'dodgeR', 'back', 'special', 'finish', 'upperL', 'upperR', 'bodyL', 'bodyR', 'low', 'pivotL', 'pivotR', 'view', 'camReset', 'pause'];
/** Until somebody changes it: the four in front are the two straights and the two hooks, the right shoulder turns them into
 *  uppercuts, the left trigger sends them to the body, the right trigger is the guard, the left shoulder the dodge. */
export const DEFAULT = { jab: 2, cross: 3, hookL: 0, hookR: 1, upperMod: 5, bodyMod: 6, guard: 7, dash: 4, dodgeL: 14, dodgeR: 15, back: 13, special: 12, view: 11, camReset: 10, pause: 9 };
const MOST = 32; // no controller has more buttons than this

/** A map as it is saved: "jab:2,cross:3". Nothing saved: the usual one. What is not understood is left out. */
export function parseMap(text) {
  if (typeof text !== 'string' || !text) return { ...DEFAULT };
  const m = {}; for (const part of text.slice(0, 400).split(',')) { const [a, n] = part.split(':'), i = Number(n); if (ACTIONS.includes(a) && Number.isInteger(i) && i >= 0 && i < MOST && !(a in m) && !Object.values(m).includes(i)) m[a] = i; }
  if (m.pause === undefined) { const free = [9, 8, 16].find((i) => !Object.values(m).includes(i)); if (free !== undefined) m.pause = free; } // there is always a way to stop
  return m;
}
export const printMap = (m) => ACTIONS.filter((a) => m[a] !== undefined).map((a) => `${a}:${m[a]}`).join(',');
/** One button, one thing: whoever had it loses it. button -1: the action is left without one. */
export function bind(map, action, button) {
  const m = {}; for (const a of ACTIONS) if (map[a] !== undefined && map[a] !== button && a !== action) m[a] = map[a];
  if (ACTIONS.includes(action) && button >= 0 && button < MOST) m[action] = button; return m;
}
export const same = (a, b) => printMap(a) === printMap(b);

const HANDS = { jab: 'lead', cross: 'rear', hookL: 'L', hookR: 'R', upperL: 'L', upperR: 'R', bodyL: 'L', bodyR: 'R' };
const PUNCH = { jab: 'straight', cross: 'straight', hookL: 'hook', hookR: 'hook', upperL: 'upper', upperR: 'upper', bodyL: 'body', bodyR: 'body' };
const TURN = 55, ZOOM = 1.1, RISE = 0.9; // camera, units a second with the stick all the way
const LEFT = [4, 6, 2, 14, 12], RIGHT = [5, 7, 0, 1, 3, 15, 13]; // the two halves of a controller

export class Pad {
  constructor() {
    this.map = { ...DEFAULT };
    // What a player may change: where a stick begins to count, how soon it is all the way (1 = as it is made), how far a trigger
    // has to be pulled, how fast the right stick moves the camera, and whether up and down bring it closer or lift it.
    this.dead = 0.22; this.sens = 1; this.trig = 0.35; this.cam = 1; this.camY = 0;
    this.was = []; this.far = [false, false]; this.both = false;
  }
  down(g, i) { const b = g.buttons[i]; return !!b && (typeof b === 'object' ? b.pressed || b.value > (i === 6 || i === 7 ? this.trig : 0.5) : b > 0.5); }
  held(g, action) { const i = this.map[action]; return i !== undefined && this.down(g, i); }
  /** A stick as a direction and a strength: nothing inside the dead zone, all the way a little before its edge; in between, sooner or
   *  later as the player likes it (sens above 1: more speed for the same push). Up is +1. */
  stick(g, a) {
    const x = g.axes[a] || 0, y = -(g.axes[a + 1] || 0), l = Math.hypot(x, y); if (l <= this.dead) return [0, 0, l];
    const k = Math.pow(clamp((l - this.dead) / Math.max(0.05, 0.90 - this.dead)), 1 / this.sens) / l; return [x * k, y * k, l];
  }
  /** The first button that has just gone down, or -1: for whoever is waiting to give a button a new job. */
  pressed(g) { let hit = -1; for (let i = 0; i < Math.min(MOST, g.buttons.length); i++) { const d = this.down(g, i); if (d && !this.was[i] && hit < 0) hit = i; this.was[i] = d; } return hit; }
  /** Looks without acting: what is down now will not count as just pressed later. */
  sync(g) { for (let i = 0; i < Math.min(MOST, g.buttons.length); i++) this.was[i] = this.down(g, i); for (const s of [0, 1]) this.far[s] = Math.hypot(g.axes[s * 2] || 0, g.axes[s * 2 + 1] || 0) > 0.5; }

  /**
   * One frame of the controller. g: { buttons: [{ pressed, value }], axes: [] }; south: whether the right hand is in front.
   * → { active: somebody is using it, move: [x, y] for the feet, guard, low, cam: what the right stick asks of the camera, a second,
   *     cmds: what was asked for in this frame, taps: 'L' and 'R' for whoever only counts touches (getting up, the signature punch), any: a button just pressed, or -1 }
   */
  read(g, { south = false } = {}) {
    const was = this.was.slice(), n = Math.min(MOST, g.buttons.length), now = []; let any = -1;
    for (let i = 0; i < n; i++) { now[i] = this.down(g, i); if (now[i] && !was[i] && any < 0) any = i; }
    this.was = now;
    const M = this.map, on = (a) => M[a] !== undefined && !!now[M[a]], edge = (a) => M[a] !== undefined && !!now[M[a]] && !was[M[a]];
    const [x, y, l] = this.stick(g, 0), [cx, cy, cl] = this.stick(g, 2), cmds = [], taps = [];
    const far = [l > 0.5, cl > 0.5], active = any >= 0 || (far[0] && !this.far[0]) || (far[1] && !this.far[1]);
    // For whoever only counts touches: the left half of the controller and the right one.
    const hit = (list) => list.some((i) => now[i] && !was[i]);
    if (hit(LEFT) || (far[0] && !this.far[0])) taps.push('L'); if (hit(RIGHT) || (far[1] && !this.far[1])) taps.push('R');
    this.far = far;
    if (edge('pause')) cmds.push({ k: 'pause' });
    if (edge('view')) cmds.push({ k: 'cam', next: true });
    if (edge('camReset')) cmds.push({ k: 'cam', reset: true });
    // Punches: the hand is the one of the button; what is kept down says where it goes.
    const up = on('upperMod'), body = on('bodyMod'), both = up && body, lead = south ? 'R' : 'L', rear = south ? 'L' : 'R';
    if ((both && !this.both) || edge('special')) cmds.push({ k: 'special' }); else if (edge('finish')) cmds.push({ k: 'finish' });
    this.both = both;
    if (!both) for (const a in PUNCH) if (edge(a)) { const h = HANDS[a], side = h === 'lead' ? lead : h === 'rear' ? rear : h; cmds.push({ k: 'punch', type: up && PUNCH[a] !== 'body' ? 'upper' : body ? 'body' : PUNCH[a], side }); }
    // Defence: the dodge goes where the left stick points; with the stick at rest, or pulled back, it is the quick step back.
    if (edge('dodgeL')) cmds.push({ k: 'dodge', dir: -1 }); if (edge('dodgeR')) cmds.push({ k: 'dodge', dir: 1 });
    if (edge('back')) cmds.push({ k: 'back' });
    if (edge('dash')) cmds.push(Math.abs(x) > 0.3 && Math.abs(x) > -y * 0.8 ? { k: 'dodge', dir: x < 0 ? -1 : 1 } : y > 0.45 ? { k: 'dodge', dir: south ? -1 : 1 } : { k: 'back' });
    if (edge('pivotL')) cmds.push({ k: 'pivot', dir: -1 }); if (edge('pivotR')) cmds.push({ k: 'pivot', dir: 1 });
    const low = on('low') || (body && !both), guard = on('guard') || low;
    const cam = cl > this.dead ? { turn: cx * TURN * this.cam, [this.camY ? 'rise' : 'zoom']: cy * (this.camY ? RISE : ZOOM) * this.cam } : null;
    return { active, move: [x, y], guard, low, cam, cmds, taps, any };
  }
}

/** Shaking the controller, where the browser lets a page do it: a short one for a touch, a long one for a blow. */
export function rumble(g, kind = 'light') {
  const a = g && g.vibrationActuator; if (!a || typeof a.playEffect !== 'function') return false;
  const [ms, weak, strong] = { light: [40, 0.35, 0], medium: [70, 0.5, 0.35], heavy: [130, 0.7, 0.8], success: [90, 0.6, 0.2], error: [160, 0.4, 0.6] }[kind] || [40, 0.3, 0];
  try { const p = a.playEffect('dual-rumble', { startDelay: 0, duration: ms, weakMagnitude: weak, strongMagnitude: strong }); if (p && p.catch) p.catch(() => {}); return true; } catch { return false; }
}
