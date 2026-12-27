// External controllers: which one it is, what its buttons do, and how the game passes from the glass to a controller and back.
// The controller is a made-up one, shaped as the Gamepad API gives it; the page around input.js is the least that it asks for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, bind, DEFAULT, kindOf, label, LABELS, Pad, parseMap, printMap, rumble, same } from '../web/src/pads.js';
import { T } from '../web/src/text.js';

const gamepad = (id = 'DualSense Wireless Controller Extended Gamepad', o = {}) => ({ id, index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), ...o });
const press = (g, i, v = 1) => { g.buttons[i] = { pressed: v >= 1, value: v }; return g; };
const lift = (g, i) => press(g, i, 0);
/** One frame with these buttons newly down: what was asked for. */
const ask = (P, g, o) => P.read(g, o).cmds.map((c) => [c.k, c.type || c.dir || '', c.side || ''].filter((x) => x !== '').join(' '));
const tapped = (P, g, i, o) => { press(g, i); const r = ask(P, g, o); lift(g, i); P.read(g, o); return r; };

test('the controller is recognised by the name the system gives it', () => {
  const names = {
    ps5: ['DualSense Wireless Controller Extended Gamepad', 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', '054c-0ce6-DualSense Wireless Controller', 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'DualSense Edge Wireless Controller (Vendor: 054c Product: 0df2)'],
    ps4: ['DUALSHOCK 4 Wireless Controller Extended Gamepad', 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', '054c-05c4-Wireless Controller', 'Wireless Controller Extended Gamepad'],
    xbox: ['Xbox Wireless Controller Extended Gamepad', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', '045e-02fd-Xbox Wireless Controller', 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'Xbox Elite Wireless Controller Extended Gamepad'],
    switch: ['Pro Controller Extended Gamepad', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'],
    pad: ['Backbone One Extended Gamepad', '8BitDo Pro 2 Extended Gamepad', 'Unknown Gamepad (Vendor: 2dc8 Product: 6101)', ''],
  };
  for (const k in names) for (const n of names[k]) assert.equal(kindOf(n), k, n);
  assert.equal(kindOf(undefined), 'pad');
});

test('every button is called as it is written on that controller', () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => label('ps5', i)), ['✕', '○', '□', '△']); assert.deepEqual([0, 1, 2, 3].map((i) => label('xbox', i)), ['A', 'B', 'X', 'Y']);
  assert.deepEqual([4, 5, 6, 7, 9].map((i) => label('ps4', i)), ['L1', 'R1', 'L2', 'R2', 'Options']); assert.deepEqual([4, 5, 6, 7, 9].map((i) => label('xbox', i)), ['LB', 'RB', 'LT', 'RT', 'Menu']);
  assert.equal(label('ps4', 8), 'Share'); assert.equal(label('ps5', 8), 'Create'); assert.equal(label('nobody', 0), '1'); assert.equal(label('pad', 25), '26'); assert.equal(label('ps5', undefined), ''); assert.equal(label('ps5', -1), '');
  for (const k in LABELS) assert.ok(LABELS[k].length >= 17, k);
});

test('six punches, each with its buttons: two straights, two hooks, two uppercuts', () => {
  const P = new Pad(), g = gamepad();
  assert.deepEqual(tapped(P, g, 2), ['punch straight L']); assert.deepEqual(tapped(P, g, 3), ['punch straight R']); assert.deepEqual(tapped(P, g, 0), ['punch hook L']); assert.deepEqual(tapped(P, g, 1), ['punch hook R']);
  press(g, 5); P.read(g); // the right shoulder, kept down: uppercuts
  assert.deepEqual(tapped(P, g, 2), ['punch upper L']); assert.deepEqual(tapped(P, g, 3), ['punch upper R']); assert.deepEqual(tapped(P, g, 0), ['punch upper L']); assert.deepEqual(tapped(P, g, 1), ['punch upper R']); lift(g, 5); P.read(g);
  press(g, 6); P.read(g); // the left trigger: to the body
  assert.deepEqual(tapped(P, g, 2), ['punch body L']); assert.deepEqual(tapped(P, g, 3), ['punch body R']); lift(g, 6); P.read(g);
  // A button kept down is one punch, not one a frame.
  press(g, 2); assert.deepEqual(ask(P, g), ['punch straight L']); assert.deepEqual(ask(P, g), []); assert.deepEqual(ask(P, g), []);
});

test('with the right hand in front the jab is the right one', () => {
  const P = new Pad(), g = gamepad(), o = { south: true };
  assert.deepEqual(tapped(P, g, 2, o), ['punch straight R']); assert.deepEqual(tapped(P, g, 3, o), ['punch straight L']); assert.deepEqual(tapped(P, g, 0, o), ['punch hook L']);
});

test('defence: guard, low guard, dodges, the quick step back, and the dodge that goes where the stick points', () => {
  const P = new Pad(), g = gamepad();
  assert.deepEqual([P.read(g).guard, P.read(g).low], [false, false]);
  press(g, 7); let r = P.read(g); assert.deepEqual([r.guard, r.low], [true, false]); lift(g, 7);
  press(g, 6); r = P.read(g); assert.deepEqual([r.guard, r.low], [true, true]); lift(g, 6); P.read(g);
  assert.deepEqual(tapped(P, g, 14), ['dodge -1']); assert.deepEqual(tapped(P, g, 15), ['dodge 1']); assert.deepEqual(tapped(P, g, 13), ['back']);
  assert.deepEqual(tapped(P, g, 4), ['back'], 'stick at rest');
  g.axes = [-0.9, 0, 0, 0]; assert.deepEqual(tapped(P, g, 4), ['dodge -1']); g.axes = [0.8, -0.3, 0, 0]; assert.deepEqual(tapped(P, g, 4), ['dodge 1']);
  g.axes = [0, 0.9, 0, 0]; assert.deepEqual(tapped(P, g, 4), ['back'], 'pulled back'); g.axes = [0.2, 0.9, 0, 0]; assert.deepEqual(tapped(P, g, 4), ['back']);
  g.axes = [0, -0.95, 0, 0]; assert.deepEqual(tapped(P, g, 4), ['dodge 1'], 'forwards: the natural side, and the rules make a pivot of it'); assert.deepEqual(tapped(P, g, 4, { south: true }), ['dodge -1']);
  g.axes = [0.5, -0.8, 0, 0]; assert.deepEqual(tapped(P, g, 4), ['dodge 1']); g.axes = [-0.5, -0.8, 0, 0]; assert.deepEqual(tapped(P, g, 4), ['dodge -1']);
});

test('analog triggers count from where the player has set them', () => {
  const P = new Pad(), g = gamepad();
  press(g, 7, 0.2); assert.equal(P.read(g).guard, false); press(g, 7, 0.4); assert.equal(P.read(g).guard, true);
  P.trig = 0.7; assert.equal(P.read(g).guard, false); press(g, 7, 0.75); assert.equal(P.read(g).guard, true);
  P.trig = 0.1; press(g, 7, 0.15); assert.equal(P.read(g).guard, true); press(g, 7, 0.05); assert.equal(P.read(g).guard, false);
  // A controller that gives numbers and no objects is read too.
  const old = { id: 'x', axes: [0, 0, 0, 0], buttons: Array(17).fill(0) }; old.buttons[2] = 1; assert.deepEqual(ask(new Pad(), old), ['punch straight L']);
});

test('the signature punch: its own button, or the two that change a punch kept down together', () => {
  const P = new Pad(), g = gamepad();
  assert.deepEqual(tapped(P, g, 12), ['special']);
  press(g, 5); P.read(g); press(g, 6); assert.deepEqual(ask(P, g), ['special']); assert.deepEqual(ask(P, g), [], 'once'); press(g, 2); assert.deepEqual(ask(P, g), [], 'no punch while both are down');
});

test('the finishing move can have a button of its own, that asks for nothing else; the special moves keep theirs', () => {
  const free = new Pad(), g0 = gamepad(); for (let i = 0; i < 17; i++) assert.ok(!tapped(free, g0, i).includes('finish'), 'nobody has it until he chooses it');
  assert.ok(ACTIONS.includes('finish')); assert.ok(T.controls.acts.finish && T.controls.acts.special); const P = new Pad(), g = gamepad(); P.map = bind(P.map, 'finish', 3); assert.deepEqual(tapped(P, g, 3), ['finish']); assert.deepEqual(tapped(P, g, 12), ['special']); assert.deepEqual(parseMap(printMap(P.map)).finish, 3);
});
test('the left stick is the legs: nothing in the dead zone, all the way a little before its edge', () => {
  const P = new Pad(), g = gamepad(), move = (x, y) => { g.axes = [x, y, 0, 0]; return P.read(g).move; }, len = (m) => Math.hypot(m[0], m[1]);
  assert.deepEqual(move(0.1, 0.1), [0, 0]); assert.deepEqual(move(0.2, 0), [0, 0]);
  assert.ok(Math.abs(len(move(0.95, 0)) - 1) < 1e-9); assert.ok(Math.abs(len(move(0, -1)) - 1) < 1e-9); assert.ok(move(0, -1)[1] > 0, 'up on the stick is forwards');
  const mid = len(move(0.56, 0)); assert.ok(mid > 0.45 && mid < 0.55, `half way: ${mid}`);
  P.sens = 1.6; assert.ok(len(move(0.56, 0)) > mid + 0.1, 'more sensitive: more speed for the same push'); P.sens = 0.6; assert.ok(len(move(0.56, 0)) < mid - 0.1); assert.ok(Math.abs(len(move(1, 0)) - 1) < 1e-9, 'all the way is always all the way');
  P.sens = 1; P.dead = 0.4; assert.deepEqual(move(0.35, 0), [0, 0]); P.dead = 0.08; assert.ok(len(move(0.12, 0)) > 0);
  const d = move(0.7, -0.7); assert.ok(Math.abs(d[0] - d[1]) < 1e-9 && d[0] > 0.6, 'diagonals');
});

test('the right stick is the camera: it turns it and brings it closer, or lifts it', () => {
  const P = new Pad(), g = gamepad();
  assert.equal(P.read(g).cam, null); g.axes = [0, 0, 1, 0]; let c = P.read(g).cam; assert.ok(c.turn > 50 && c.zoom === 0);
  g.axes = [0, 0, 0, -1]; c = P.read(g).cam; assert.ok(c.zoom > 1 && !('rise' in c)); P.camY = 1; c = P.read(g).cam; assert.ok(c.rise > 0.8 && !('zoom' in c));
  P.cam = 2; const fast = P.read(g).cam.rise; P.cam = 0.5; assert.ok(Math.abs(fast / P.read(g).cam.rise - 4) < 1e-9);
  g.axes = [0, 0, 0.1, 0.1]; assert.equal(P.read(g).cam, null, 'a stick that does not come back to the middle moves nothing');
  // It asks nothing of the boxer.
  g.axes = [0, 0, 1, 1]; const r = P.read(g); assert.deepEqual(r.cmds, []); assert.deepEqual(r.move, [0, 0]);
});

test('view, camera, pause: one press, one request', () => {
  const P = new Pad(), g = gamepad(); press(g, 9); assert.deepEqual(P.read(g).cmds, [{ k: 'pause' }]); assert.deepEqual(P.read(g).cmds, []); lift(g, 9); P.read(g);
  press(g, 11); assert.deepEqual(P.read(g).cmds, [{ k: 'cam', next: true }]); lift(g, 11); press(g, 10); assert.deepEqual(P.read(g).cmds, [{ k: 'cam', reset: true }]);
});

test('a map of his own: any button for any thing, one thing for each button, and always a way to stop', () => {
  assert.deepEqual(parseMap(''), DEFAULT); assert.deepEqual(parseMap(undefined), DEFAULT); assert.deepEqual(parseMap(printMap(DEFAULT)), DEFAULT); assert.ok(same(parseMap(''), DEFAULT));
  let m = bind(DEFAULT, 'jab', 0); assert.equal(m.jab, 0); assert.equal(m.hookL, undefined, 'the hook has lost its button'); assert.equal(m.cross, 3);
  m = bind(m, 'hookL', 2); assert.deepEqual([m.jab, m.hookL], [0, 2]); assert.deepEqual(parseMap(printMap(m)), m); assert.ok(!same(m, DEFAULT));
  m = bind(m, 'upperL', 16); m = bind(m, 'upperR', 17); assert.deepEqual(parseMap(printMap(m)), m);
  m = bind(DEFAULT, 'guard', -1); assert.equal(m.guard, undefined); assert.equal(parseMap(printMap(m)).guard, undefined, 'left without a button, as asked');
  // What is saved may come from anywhere.
  assert.deepEqual(parseMap('jab:2,cross:2,fly:1,hookL:x,hookR:-1,dash:99,guard:7,guard:8'), { jab: 2, guard: 7, pause: 9 });
  assert.equal(parseMap('jab:9').pause, 8); assert.equal(parseMap('jab:9,cross:8').pause, 16); assert.equal(parseMap(printMap(bind(DEFAULT, 'pause', -1))).pause, 9);
  assert.ok(Object.keys(parseMap('x'.repeat(5000))).length <= ACTIONS.length);
  const P = new Pad(), g = gamepad(); P.map = parseMap('upperL:0,upperR:1,bodyL:2,bodyR:3,low:6,pivotL:14,pivotR:15,pause:9');
  assert.deepEqual([0, 1, 2, 3, 14, 15].map((i) => tapped(P, g, i)[0]), ['punch upper L', 'punch upper R', 'punch body L', 'punch body R', 'pivot -1', 'pivot 1']);
  press(g, 6); const r = P.read(g); assert.deepEqual([r.guard, r.low], [true, true]);
});

test('for whoever only counts touches, the controller has a left half and a right one', () => {
  const P = new Pad(), g = gamepad(), taps = (i) => { press(g, i); const t = P.read(g).taps; lift(g, i); P.read(g); return t; };
  for (const i of [4, 6, 2, 14, 12]) assert.deepEqual(taps(i), ['L'], `button ${i}`); for (const i of [5, 7, 0, 1, 3, 15, 13]) assert.deepEqual(taps(i), ['R'], `button ${i}`);
  press(g, 4); press(g, 5); assert.deepEqual(P.read(g).taps, ['L', 'R'], 'both together: the double jump of the rope'); assert.deepEqual(P.read(g).taps, []);
  lift(g, 4); lift(g, 5); P.read(g); g.axes = [-1, 0, 0, 0]; assert.deepEqual(P.read(g).taps, ['L']); assert.deepEqual(P.read(g).taps, [], 'a stick kept there is one touch'); g.axes = [-1, 0, 0, 1]; assert.deepEqual(P.read(g).taps, ['R']);
});

test('somebody is using it: a button just pressed, or a stick just pushed', () => {
  const P = new Pad(), g = gamepad(); assert.equal(P.read(g).active, false); press(g, 7); assert.equal(P.read(g).active, true); assert.equal(P.read(g).active, false, 'held is not new');
  g.axes = [0.3, 0, 0, 0]; assert.equal(P.read(g).active, false, 'a stick a little off the middle is nobody'); g.axes = [0.8, 0, 0, 0]; assert.equal(P.read(g).active, true); assert.equal(P.read(g).active, false);
  // What is down when the game looks for the first time is not a press.
  const Q = new Pad(), h = gamepad(); press(h, 2); Q.sync(h); assert.deepEqual(ask(Q, h), []); assert.equal(Q.pressed(h), -1); lift(h, 2); Q.pressed(h); press(h, 3); assert.equal(Q.pressed(h), 3); assert.equal(Q.pressed(h), -1);
});

test('the controller shakes where the browser lets it, and says so', () => {
  assert.equal(rumble(null), false); assert.equal(rumble(gamepad()), false);
  const calls = [], g = gamepad('x', { vibrationActuator: { playEffect: (kind, o) => { calls.push([kind, o.duration, o.strongMagnitude]); return Promise.reject(new Error('no')); } } });
  assert.equal(rumble(g, 'heavy'), true); assert.equal(rumble(g, 'light'), true); assert.deepEqual(calls.map((c) => c[0]), ['dual-rumble', 'dual-rumble']); assert.ok(calls[0][1] > calls[1][1] && calls[0][2] > calls[1][2]);
  assert.equal(rumble(gamepad('x', { vibrationActuator: { playEffect() { throw new Error('no'); } } })), false);
});

// ---- the game around the controller: input.js on the least of a page ------------------------------
const page = { pads: [null, null, null, null], on: {}, now: 1000 };
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { maxTouchPoints: 5, getGamepads: () => page.pads } });
globalThis.matchMedia = () => ({ matches: false }); globalThis.addEventListener = (k, f) => { (page.on[k] ||= []).push(f); };
Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => page.now } }); // the clock of the page is the test's
const { AUTO, BOTH, CUSTOM, Input, PAD } = await import('../web/src/input.js');

/** A game that listens: what was asked of it, what it was told, and a finger to touch the glass with. */
function game(mode = AUTO) {
  page.pads = [null, null, null, null];
  const on = {}, el = { clientWidth: 390, clientHeight: 844, addEventListener: (k, f) => { on[k] = f; }, getBoundingClientRect: () => ({ left: 0, top: 0 }), setPointerCapture() {} };
  const o = { out: [], notes: [], get t() { return page.now; }, set t(v) { page.now = v; } }; o.I = new Input(el, (c) => o.out.push(c), (n) => o.notes.push(n)); o.I.mode = mode; o.I.enable(true); o.out.length = 0;
  const ev = (type, id, x, y) => ({ type, pointerId: id, clientX: x, clientY: y, pointerType: 'touch', button: 0, timeStamp: o.t, preventDefault() {} });
  o.touch = (id, x, y) => on.pointerdown(ev('pointerdown', id, x, y)); o.drag = (id, x, y) => on.pointermove(ev('pointermove', id, x, y)); o.lift = (id, x, y) => on.pointerup(ev('pointerup', id, x, y));
  o.plug = (g) => { page.pads[g.index] = g; o.I.seek = 0; return g; }; o.frame = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) o.I.poll(dt); };
  o.last = (k) => o.out.filter((c) => c.k === k).pop(); o.asked = () => o.out.filter((c) => c.k !== 'move' && c.k !== 'guard').map((c) => [c.k, c.type || c.dir || c.d || '', c.side || ''].filter((x) => x !== '').join(' ')); o.clear = () => { o.out.length = 0; o.notes.length = 0; };
  return o;
}

test('a controller is found by itself, named, and its going away is told', () => {
  const o = game(); o.frame(40); assert.deepEqual(o.notes, []); assert.equal(o.I.padOn, false);
  const g = o.plug(gamepad('Xbox Wireless Controller Extended Gamepad')); o.frame(2);
  assert.deepEqual(o.notes, [{ pad: 'on', kind: 'xbox', name: 'Xbox Wireless Controller Extended Gamepad', standard: true }]); assert.equal(o.I.padOn, true); assert.equal(o.I.by, 'touch', 'nobody has pressed anything yet');
  press(g, 2); o.frame(); assert.equal(o.I.by, 'pad'); assert.deepEqual(o.asked(), ['punch straight L']); o.clear();
  page.pads[0] = null; o.frame(); assert.deepEqual(o.notes, [{ pad: 'off', kind: 'xbox', name: 'Xbox Wireless Controller Extended Gamepad', active: true }, { by: 'touch' }]); assert.equal(o.I.padOn, false);
  // The browser may say it itself; one that is not laid out as usual is told apart.
  o.clear(); const h = gamepad('Unknown Gamepad (Vendor: 2dc8 Product: 6101)', { index: 2, mapping: '' }); page.pads[2] = h; for (const f of page.on.gamepadconnected) f({ gamepad: h });
  const mine = o.notes.find((n) => n.pad === 'on'); assert.deepEqual([mine.kind, mine.standard], ['pad', false]); assert.equal(o.I.index, 2);
  h.connected = false; o.frame(); assert.equal(o.notes.filter((n) => n.pad === 'off').length, 1); assert.equal(o.notes.find((n) => n.pad === 'off').active, false, 'he was not playing with it');
});

test('from the glass to the controller and back, without stopping: the last one used has the boxer, the other lets go', () => {
  const o = game(AUTO), g = o.plug(gamepad()); o.I.thumbs.map = { stillR: 'guard' }; o.frame(2); o.clear(); // a still thumb is a guard only for whoever has asked for it
  o.touch(1, 300, 600); o.t += 200; o.frame(); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: false }, 'a thumb kept on the glass: guard');
  press(g, 3); o.frame(); assert.equal(o.I.by, 'pad'); assert.deepEqual(o.notes, [{ by: 'pad' }]); assert.equal(o.last('guard').on, false, 'the thumb on the glass is let go'); assert.deepEqual(o.asked(), ['punch straight R']);
  lift(g, 3); press(g, 7); g.axes = [0, -1, 0, 0]; o.frame(); assert.equal(o.last('guard').on, true); assert.ok(o.last('move').y > 0.9);
  o.clear(); o.touch(2, 300, 600); assert.equal(o.I.by, 'touch'); assert.deepEqual(o.notes, [{ by: 'touch' }]); assert.equal(o.last('guard').on, false, 'the trigger kept down is let go'); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]);
  o.frame(3); assert.equal(o.I.by, 'touch', 'a trigger and a stick that are only kept there take nothing back'); assert.equal(o.last('guard').on, false);
  o.clear(); o.drag(2, 300, 520); o.lift(2, 300, 520); o.frame(); assert.deepEqual(o.asked(), ['punch upper R'], 'and the glass works as ever');
  o.clear(); press(g, 2); o.frame(); assert.equal(o.I.by, 'pad'); assert.deepEqual(o.asked(), ['punch straight L']); assert.equal(o.last('guard').on, true, 'the trigger is still down: guard again');
});

test('controller only: while one is there the glass is not listened to, and it comes back when it goes', () => {
  const o = game(PAD); o.touch(1, 300, 600); o.drag(1, 300, 520); o.lift(1, 300, 520); assert.deepEqual(o.asked(), ['punch upper R'], 'no controller: gestures');
  const g = o.plug(gamepad()); o.frame(2); assert.equal(o.I.by, 'pad', 'it is his at once'); o.clear();
  o.touch(1, 300, 600); o.drag(1, 300, 520); o.lift(1, 300, 520); o.touch(2, 80, 600); o.drag(2, 80, 540); o.frame(); assert.deepEqual(o.out.filter((c) => c.k === 'punch'), []); assert.equal(o.I.by, 'pad'); assert.equal(o.I.thumbs.busy, false);
  press(g, 0); o.frame(); assert.deepEqual(o.asked(), ['punch hook L']);
  page.pads[0] = null; o.frame(); o.clear(); o.touch(3, 300, 600); o.drag(3, 300, 520); o.lift(3, 300, 520); assert.deepEqual(o.asked(), ['punch upper R']);
});

test('both at once: the legs on the stick, the punches on the glass', () => {
  const o = game(BOTH), g = o.plug(gamepad()); o.I.thumbs.map = { stillR: 'guard' }; o.frame(2); o.clear();
  g.axes = [0, -1, 0, 0]; o.frame(); assert.ok(o.last('move').y > 0.9);
  o.touch(1, 300, 600); o.drag(1, 300, 520); o.lift(1, 300, 520); assert.deepEqual(o.asked(), ['punch upper R']); o.frame(); assert.ok(o.last('move').y > 0.9, 'he keeps walking');
  o.touch(2, 300, 600); o.t += 200; o.frame(); assert.equal(o.last('guard').on, true); press(g, 2); o.frame(); assert.equal(o.last('guard').on, true, 'the thumb on the glass keeps its guard'); assert.ok(o.asked().includes('punch straight L'));
});

test('a button for a new job: the next one pressed is taken, and does nothing else', () => {
  const o = game(), g = o.plug(gamepad()); o.frame(2); o.clear(); let got = -1; o.I.capture = (i) => { got = i; };
  g.axes = [1, 0, 0, 0]; o.frame(); assert.equal(got, -1); assert.deepEqual(o.out, [], 'a stick is not a button');
  press(g, 5); o.frame(); assert.equal(got, 5); assert.equal(o.I.capture, null); assert.deepEqual(o.out.filter((c) => c.k === 'punch' || c.k === 'special'), []);
  // The same in a page, where the game is not listening to the boxer.
  lift(g, 5); o.frame(); o.I.enable(false); o.I.capture = (i) => { got = i; }; press(g, 13); o.frame(); assert.equal(got, 13);
  // A controller that goes away leaves nobody waiting.
  o.I.capture = () => {}; page.pads[0] = null; o.frame(); assert.equal(o.I.capture, null);
});

test('where only touches are counted, the controller gives its two halves', () => {
  const o = game(), g = o.plug(gamepad()); o.frame(2); const got = []; o.I.raw = (s) => got.push(s);
  press(g, 4); o.frame(); press(g, 1); o.frame(); o.frame(); assert.deepEqual(got, ['L', 'R']); assert.deepEqual(o.out.filter((c) => c.k === 'punch' || c.k === 'dodge' || c.k === 'back'), []);
  lift(g, 4); lift(g, 1); o.frame(); press(g, 9); o.frame(); assert.deepEqual(o.last('pause'), { k: 'pause' }, 'the pause is always the pause');
});

test('the right stick moves the camera only where there is one to move', () => {
  const o = game(), g = o.plug(gamepad()); o.frame(2); o.clear(); g.axes = [0, 0, 1, 0]; press(g, 7); o.frame(1, 1 / 60); assert.equal(o.last('cam'), undefined);
  o.I.roam = true; o.frame(1, 1 / 60); const a = o.last('cam').turn; o.frame(1, 1 / 30); const b = o.last('cam').turn; assert.ok(a > 0.8 && a < 1.0, `${a} degrees in a sixtieth`); assert.ok(Math.abs(b / a - 2) < 1e-9, 'by the time, not by the frame');
  o.I.device.cam = 2; o.frame(1, 1 / 60); assert.ok(Math.abs(o.last('cam').turn / a - 2) < 1e-9); o.clear(); press(g, 11); o.frame(); assert.deepEqual(o.last('cam'), { k: 'cam', next: true });
});

test('in the pages the controller goes from one button to the next, chooses and goes back', () => {
  const o = game(), g = o.plug(gamepad()); o.frame(2); o.I.enable(false); o.I.nav = true; o.clear(); const nav = () => o.out.filter((c) => c.k === 'nav').map((c) => c.d);
  press(g, 13); o.frame(); assert.deepEqual(nav(), ['down']); o.frame(10); assert.deepEqual(nav(), ['down'], 'not yet'); o.frame(30); assert.ok(nav().length >= 2 && nav().length <= 4, `kept down it goes on, slowly: ${nav().length}`);
  lift(g, 13); o.frame(); o.clear(); g.axes = [0.9, 0, 0, 0]; o.frame(); g.axes = [0, 0, 0, 0]; o.frame(); g.axes = [0, -0.9, 0, 0]; o.frame(); assert.deepEqual(nav(), ['right', 'up']);
  g.axes = [0, 0, 0, 0]; o.frame(); o.clear(); press(g, 0); o.frame(); lift(g, 0); press(g, 1); o.frame(); assert.deepEqual(nav(), ['ok', 'back']); assert.deepEqual(o.out.filter((c) => c.k === 'punch'), [], 'nobody throws a punch from a page');
  // Where the page wants every button for itself (the list of what each one does), nothing moves.
  lift(g, 1); o.frame(); o.clear(); o.I.nav = false; press(g, 0); o.frame(); press(g, 14); o.frame(); assert.deepEqual(nav(), []); assert.deepEqual(o.notes.filter((n) => 'btn' in n), [{ btn: 0 }, { btn: 14 }], 'but each one is told, to be read on the page');
  // A fight that is stopped is a page too.
  lift(g, 0); lift(g, 14); o.I.enable(true); o.I.nav = true; o.frame(); o.clear(); press(g, 9); o.frame(); assert.deepEqual(o.out, [{ k: 'pause' }]);
});

test('the keyboard has the quick step back too, and takes the boxer like any other', () => {
  const o = game(), g = o.plug(gamepad()); o.frame(2); press(g, 7); o.frame(); assert.equal(o.last('guard').on, true); o.clear();
  const key = (code, type = 'keydown') => { for (const f of page.on[type]) f({ code, repeat: false, target: {}, preventDefault() {} }); };
  key('KeyB'); assert.deepEqual(o.asked(), ['back']); assert.equal(o.I.by, 'keys'); assert.equal(o.last('guard').on, false, 'the trigger is let go'); key('KeyB', 'keyup');
  assert.equal(CUSTOM, 1); // the glass as he has set it: the same rules as the usual one, with his own numbers (thumbs.test.mjs)
});
