// The phone is turned. A browser says it once, twice, too early or not at all, and gives the page its new box in one go or in two halves (docs/GRAFICA.md). Whatever it does, what is on the glass always has the shape of its box, the glass is never
// empty, and the thumbs are where the box is. The loop, the stage, the thumbs and the places are the ones of the game; only the browser is a pretended one, and keeps the order of the true ones: the events, the picture of the game, the page laid out,
// whoever watches a box, the glass. Run: node --test tests/turn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './three.mjs';
// A page that answers anything to whoever asks, as in heat.test.mjs, but for the box that the canvas and the glass of the fingers have in common.
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
const LYING = [874, 402], STANDING = [402, 874], SQUARE = [402, 402], box = { clientWidth: 874, clientHeight: 402 }, page = any(); page.getElementById = (id) => (id === 'play' ? box : any());
Object.assign(globalThis, { window: globalThis, document: page, addEventListener() {}, getComputedStyle: () => ({}), requestAnimationFrame: () => 0, innerWidth: 874, innerHeight: 402, devicePixelRatio: 3, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '', hash: '', hostname: 'localhost', protocol: 'http:', href: 'http://localhost/' } });
const loud = console.error; console.error = () => {}; const { App } = await import('../web/src/main.js'); await new Promise((ok) => setTimeout(ok, 50)); console.error = loud; page.hidden = false;
const THREE = await import('three'), { Pacer } = await import('../web/src/pacer.js'), { Extras } = await import('../web/src/quality.js'), { Stage } = await import('../web/src/stage.js'), { Thumbs } = await import('../web/src/thumbs.js'), { Ui } = await import('../web/src/ui.js');
let clock = 0; performance.now = () => clock;

const RATIO = [1, 1.3, 1.7, 2.2], lensOf = (cam) => cam.projectionMatrix.elements[5] / cam.projectionMatrix.elements[0], near = (a, b, text) => assert.ok(Math.abs(a / b - 1) < 1e-6, `${text}: ${a}, not ${b}`), size = ([w, h]) => Object.assign(box, { clientWidth: w, clientHeight: h }), says = ([w, h]) => Object.assign(globalThis, { innerWidth: w, innerHeight: h });
/** The game on a phone that lies down. every: one picture every so many beats of the screen, as with a slow machine or a pace of thirty; watch: whether the browser can watch a box. */
function phone({ every = 1, watch = true, mode = 'menu', tier = 1, ...more } = {}) {
  size(LYING); says(LYING); const G = { t: 1000, n: 0, built: [], drawn: 0, shadows: 0, asked: {}, lens: 0, saw: '', on: true, thumbs: new Thumbs(() => {}) }, cam = new THREE.PerspectiveCamera(40, 1, 0.1, 50), r = any(); r.setSize = (w, h) => G.built.push([w, h]);
  const S = (G.S = Object.assign(Object.create(Stage.prototype), { canvas: box, pacer: new Pacer(RATIO, { tier, auto: false }), extras: new Extras({ value: 0 }), hdr: true, lost: false, r, m: any(), fx: { soft: 0, edge: 1 } })), draw = S.render; S.resize(true); G.built.length = 0;
  S.render = (scene, c, t) => { draw.call(S, scene, c, t); G.lens = lensOf(c); G.drawn++; };
  const W = { arena: { shadowSize() { G.shadows++; } }, update() {}, render() { if (cam.aspect !== S.aspect) { cam.aspect = S.aspect; cam.updateProjectionMatrix(); } S.render(any(), cam); } }, ask = (k) => () => { G.asked[k] = [innerWidth, innerHeight]; };
  const A = (G.A = Object.assign(Object.create(App.prototype), { stage: S, world: W, lobby: W, gym: {}, atlas: {}, bout: null, mode, paused: false, sheet: false, veiled: false, sceneKind: 'menu', then: 0, last: 1000, bad: 0, ads: { hushed: false }, sound: { update() {} }, career: { s: { set: { quality: 0, rate: 0, tKnob: 1, tShade: 0.8 } } }, faults: { last: [] }, heat: { ask() {}, step: () => false },
    host: { edges: {}, look: ask('strip') }, hud: { lay(at) { G.at = at; } }, ui: { ctl: false, root: any(), look: ask('room'), cameraDraw: ask('plan') }, input: { poll() {}, on: true, meter: { n: 0, ms: 0 }, thumbs: G.thumbs, eye: { size: 0 } }, walkAlone() {}, fightFrame() {}, timePage() {}, tick() {}, dead(t) { throw new Error(t); } }, more)); A.layout();
  /** The browser says that the size has changed: to the game, and to who minds the adverts (outside.js). */
  G.ring = () => { A.resize(); A.host.look(); };
  /** One beat of the screen, and what is on the glass after it. what: what happens to the phone before it. */
  G.beat = (what) => {
    G.t += 1000 / 60; clock = G.t; what?.(); if (++G.n % every === 0) A.frame(G.t); const b = `${box.clientWidth} ${box.clientHeight}`; if (watch && b !== G.saw) { G.saw = b; A.boxed(); }
    return { empty: S.bare, lens: G.lens, shape: box.clientWidth / box.clientHeight };
  };
  G.run = (n = 90) => { for (let i = 0; i < n; i++) G.beat(); return G; };
  /** ...and every one of them has to show something, in the shape of its box. */
  G.good = (n, what, text) => { for (let i = 0; i < n; i++) { const x = G.beat(i ? null : what); assert.equal(x.empty, false, `${text}: the glass is empty at beat ${i}`); near(x.lens, x.shape, `${text}: the shape at beat ${i}`); } };
  G.run(121); return G;
}
/** The ways of saying it. Each is a list: how many beats go by, and what happens before the first of them. */
const WAYS = {
  'in one go': (G) => [[90, () => { size(STANDING); says(STANDING); G.ring(); G.ring(); }]],
  'in two halves': (G) => [[25, () => { size(SQUARE); says(SQUARE); G.ring(); G.ring(); }], [90, () => { size(STANDING); says(STANDING); G.ring(); G.ring(); }]],
  'an iPhone: the word with the width, the height later and without a word': (G) => [[27, () => { size(SQUARE); says(STANDING); G.ring(); G.ring(); }], [90, () => size(STANDING)]],
  'the same, and the window too has its height only later': (G) => [[27, () => { size(SQUARE); says(SQUARE); G.ring(); }], [90, () => { size(STANDING); says(STANDING); }]],
  'too early': (G) => [[1, () => { G.ring(); G.ring(); }], [90, () => { size(STANDING); says(STANDING); }]],
  'too late, and twice': (G) => [[3, () => { size(STANDING); says(STANDING); }], [90, () => { G.ring(); G.ring(); }]],
  'never': () => [[90, () => { size(STANDING); says(STANDING); }]],
};

test('however a browser says it, the glass always has the shape of its box, and is never empty', () => {
  for (const every of [1, 2, 60]) for (const [how, way] of Object.entries(WAYS)) {
    const G = phone({ every }), n = G.shadows, text = `${how}, one picture every ${every}`; near(G.lens, 874 / 402, text); assert.equal(G.built.length, 0, 'nothing yet'); for (const [beats, what] of way(G)) G.good(beats, what, text);
    assert.deepEqual(G.built, (/halves|width|height/.test(how) ? [SQUARE, STANDING] : [STANDING]).map(([w, h]) => [Math.round(w * 1.8), Math.round(h * 1.8)]), `${text}: made anew once for each size`); assert.equal(G.shadows - n, G.built.length);
    assert.deepEqual([G.S.w, G.S.h], STANDING); assert.deepEqual([G.thumbs.w, G.thumbs.h], STANDING, `${text}: the thumbs`); assert.ok(G.at.dodge.y > 700 && G.at.dodge.x < 402, `${text}: the button of the dodge is at the bottom of a phone that stands: ${G.at.dodge.x}, ${G.at.dodge.y}`);
    assert.deepEqual(G.asked, { strip: STANDING, room: STANDING, plan: STANDING }, `${text}: who asks the window for its size has the last one`);
  }
});

test('a browser that cannot watch a box goes by what it says, as before', () => {
  for (const how of ['in one go', 'in two halves', 'too late, and twice']) { const G = phone({ watch: false }); for (const [beats, what] of WAYS[how](G)) { what(); G.run(beats); } near(G.lens, 402 / 874, how); assert.equal(G.S.bare, false); assert.deepEqual([G.thumbs.w, G.thumbs.h], STANDING); }
});

test('a place takes its time from the moment in which it is entered, and the browser may date its next picture before that: there is never a step back, by which everything that follows something slowly runs away from it', () => {
  for (const mode of ['menu', 'fight']) for (const late of [0, 1, 95, 193, 2000]) {
    const steps = [], G = phone({ mode, ...(mode === 'fight' ? { sceneKind: 'fight', bout: { match: { phase: 'fight' }, arena: {} }, fightFrame: (dt) => steps.push(dt) } : {}) }); G.A.world.update = (dt) => steps.push(dt); G.run(3); steps.length = 0; G.beat(() => { G.A.last = G.t + late; }); G.run(3);
    assert.equal(steps.length, 4); assert.ok(steps.every((dt) => dt > 0 && dt <= 0.1), `${mode}, entered ${late} ms after the picture was dated: ${steps}`); near(steps.at(-1), 1 / 60, 'and then as ever');
  }
});

test('nothing changes, nothing is done', () => {
  const G = phone(), n = G.drawn, s = G.shadows; G.good(600, null, 'still'); assert.equal(G.drawn, n + 600, 'one picture for each beat, no more'); for (let i = 0; i < 20; i++) G.good(1, () => { innerHeight = i % 2 ? 402 : 190; G.ring(); }, 'the keyboard goes up and down'); assert.equal(G.built.length, 0); assert.equal(G.shadows, s); assert.equal(G.drawn, n + 620);
  const T = phone(), m = T.drawn; T.good(1, WAYS['in one go'](T)[0][1], 'turned'); assert.equal(T.drawn, m + 1, 'the picture of the beat was there already'); const L = phone({ every: 60 }), k = L.drawn; L.good(1, WAYS['in one go'](L)[0][1], 'turned'); assert.equal(L.drawn, k + 1, 'it was not: this one is drawn for the new box');
});

test('in the middle of a round only the box makes it anew, for the level of that moment, and once', () => {
  const G = phone({ mode: 'fight', sceneKind: 'fight', bout: { match: { phase: 'fight' }, arena: {} } }); G.good(300, null, 'a round'); assert.equal(G.built.length, 0); const P = G.S.pacer; G.A.anew = true; P.tier = 2; Object.defineProperty(P, 'still', { value: true }); G.good(60, null, 'a level that waits for the corner'); assert.equal(G.built.length, 0);
  G.good(60, WAYS.never()[0][1], 'turned meanwhile'); assert.deepEqual(G.built, [[Math.round(402 * 2.4), Math.round(874 * 2.4)]]); assert.equal(G.S.main.width, Math.round(402 * 1.7), 'with the points of the level that was waiting'); assert.equal(G.A.anew, false, 'which has nothing left to wait for');
  Object.defineProperty(P, 'still', { value: false }); G.good(60, null, 'the corner'); assert.equal(G.built.length, 1);
});

test('where nothing is drawn by itself: a pause, a page over the scene, an advertisement, a poster, the end', () => {
  let framed = 0; const P = phone({ mode: 'fight', sceneKind: 'fight', bout: { match: { phase: 'fight' }, arena: {}, preview() { framed++; return true; } }, paused: true }); P.good(200, null, 'the pause'); const n = P.drawn; P.good(60, WAYS['in one go'](P)[0][1], 'turned in the pause'); assert.equal(framed, 1, 'framed again for the new shape'); assert.ok(P.drawn - n <= 2, `${P.drawn - n}`); P.good(300, null, 'and then still'); assert.ok(P.drawn - n <= 2);
  for (const o of [{ veiled: true }, { ads: { hushed: true } }]) for (const [how, way] of Object.entries(WAYS)) { const G = phone(o); if (o.ads) G.A.world.render(); for (const [beats, what] of way(G)) G.good(beats, what, `${JSON.stringify(o)}, ${how}`); }
  const L = phone({ mode: 'loading' }), d = L.drawn; L.beat(WAYS.never()[0][1]); L.run(60); assert.equal(L.drawn, d, 'behind a poster the fight of before may be gone already'); assert.deepEqual([L.S.w, L.S.h], STANDING); L.A.mode = 'menu'; L.good(30, null, 'and then the first picture has its shape');
  const N = phone(); N.A.world = null; N.beat(WAYS.never()[0][1]); N.run(5); assert.deepEqual([N.S.w, N.S.h], STANDING); const E = phone(); E.A.mode = 'dead'; E.beat(WAYS.never()[0][1]); assert.equal(E.built.length, 0); const O = phone(); O.A.tick = undefined; O.beat(WAYS.never()[0][1]); assert.equal(O.built.length, 1, 'while it is being opened the stage follows too');
});

test('a page made larger by hand on a computer: another size, and the same points of the screen. Nothing is made anew for it, and who asks for the size has the new one', () => {
  const G = phone(); try {
    for (const [w, h, d] of [[1280, 720, 1], [1024, 576, 1.25], [1280, 720, 1], [1600, 900, 0.8]]) for (const say of [G.ring, null]) { globalThis.devicePixelRatio = d; says([w, h]); size([w, h]); G.good(3, say, `${d}`); assert.deepEqual([G.S.w, G.S.h], [w, h], `${d}: the towns of the globe and the signs over the bag are put where these say`); }
    assert.deepEqual(G.built, [[1280, 720]]);
  } finally { globalThis.devicePixelRatio = 3; }
});

test('the canvas has no box while it is hidden: nothing is touched, whatever the browser says', () => {
  for (const round of [{}, { mode: 'fight', sceneKind: 'fight', bout: { match: { phase: 'fight' }, arena: {} } }]) for (const [how, gone, back] of [['nobody says it', () => size([0, 0]), (s) => size(s)], ['and the window too, said', (G) => { size([0, 0]); says([0, 0]); G.ring(); }, (s, G) => { size(s); says(s); G.ring(); }], ['said, and the return is not', (G) => { size([0, 0]); says([0, 0]); G.ring(); }, (s) => { size(s); says(s); }]]) {
    const G = phone(round), scale = (G.S.pacer.scale = 0.8), at = G.at; for (let i = 0; i < 20; i++) G.beat(i ? null : () => gone(G)); assert.equal(G.built.length, 0, how); assert.deepEqual([G.S.w, G.S.h, G.thumbs.w, G.thumbs.h], [...LYING, ...LYING], how); assert.deepEqual(G.at, at); assert.equal(G.S.pacer.scale, scale, 'what the device has learned');
    G.good(5, () => back(LYING, G), how); assert.equal(G.built.length, 0, 'the same as before'); assert.deepEqual(G.at.dodge, at.dodge); for (let i = 0; i < 20; i++) G.beat(i ? null : () => gone(G)); G.good(5, () => back(STANDING, G), how); assert.equal(G.built.length, 1, how); assert.deepEqual([G.S.w, G.S.h, G.thumbs.w, G.thumbs.h], [...STANDING, ...STANDING], how);
  }
});

test('a window that a finger pulls larger on a tablet has another size for every picture, said each time, one time in two or never: made anew once for each, and always whole', () => {
  for (const every of [1, 2]) for (const [how, say] of [['said', (G) => G.ring()], ['one time in two', (G) => { if ((G.said = !G.said)) G.ring(); }], ['never', () => {}]]) {
    const G = phone({ every }), n = G.drawn; for (let i = 1; i <= 60; i++) { const s = [600 + i * 7, 800 + i * 3]; G.good(1, () => { size(s); says(s); say(G); }, `${s}, ${how}`); } assert.equal(G.built.length, 60, how); assert.deepEqual([G.S.w, G.S.h, G.thumbs.w, G.thumbs.h], [1020, 980, 1020, 980]); assert.ok(G.drawn - n <= 120, `${how}: ${G.drawn - n} pictures for 60 beats`); G.good(30, null, 'left there'); assert.equal(G.built.length, 60);
  }
});

test('made anew in the same box, by another density or by a picture chosen in the options, while some beats are left without a picture on purpose: the glass is not empty on those either', () => {
  const ways = { 'another density, said': (G) => { globalThis.devicePixelRatio = 1.5; G.ring(); }, 'another picture chosen': (G) => { G.A.opt.quality = 2; G.A.quality(); } };
  for (const [how, what] of Object.entries(ways)) for (const [o, slow] of [[{}, 0.5], [{ veiled: true }, 0], [{ veiled: true }, 0.5], [{ paused: true, bout: { preview: () => false, arena: {} } }, 0]]) for (const late of [0, 1, 2, 3]) try {
    const G = phone(o), text = `${how}, ${JSON.stringify(o)}, thirty: ${!!slow}, ${late} beats later`; if (slow) G.S.pacer.prefer(slow); G.run(120); const n = G.drawn; G.run(60); if (!o.paused) assert.ok(G.drawn - n <= 31, `${text}: ${G.drawn - n} pictures on 60 beats`); G.run(late); const k = G.drawn, d = G.built.length;
    G.good(40, () => what(G), text); assert.equal(G.built.length, d + 1, text); assert.ok(G.drawn - k <= (o.paused ? 1 : 22), `${text}: one more at most, ${G.drawn - k}`);
  } finally { globalThis.devicePixelRatio = 3; }
});

/** Whoever watches boxes, as a browser does it: a box that has another size is told, the outermost first; one that moves again meanwhile is told in the same picture only if it lies further in than those told already. Otherwise the browser writes a fault («ResizeObserver loop completed with undelivered notifications») and tells it with the next picture. */
class Watch {
  static all = []; static faults = 0; constructor(f) { this.f = f; this.of = new Map(); Watch.all.push(this); } observe(e) { this.of.set(e, ''); } unobserve(e) { this.of.delete(e); } disconnect() { this.of.clear(); }
  static tell() {
    for (let past = -1; ;) {
      const moved = Watch.all.map((w) => [w, [...w.of.keys()].filter((e) => e.size !== w.of.get(e))]), now = moved.map(([w, l]) => [w, l.filter((e) => e.deep > past)]).filter(([, l]) => l.length); if (!now.length) { if (moved.some(([, l]) => l.length)) Watch.faults++; return; }
      past = Math.min(...now.flatMap(([, l]) => l.map((e) => e.deep))); for (const [w, l] of now) { for (const e of l) w.of.set(e, e.size); w.f(); }
    }
  }
}
test('the main page while Ada says something: turned, her words take another height and the room for the scene moves twice. It is measured in the same picture, and no browser has a fault to write', () => {
  const was = [globalThis.requestAnimationFrame, innerWidth, innerHeight], next = []; globalThis.requestAnimationFrame = (f) => next.push(f); let room = null, edge = 0; const picture = () => { for (const f of next.splice(0)) f(); Watch.tell(); };
  /** A page: her words above, as tall as their width wants, and the room under them. */
  const pageOf = (words = true) => { const css = {}, P = { isConnected: true, style: { getPropertyValue: (k) => css[k] ?? '', setProperty(k, v) { css[k] = v; } }, querySelector: () => (words ? { get offsetHeight() { return (innerWidth - edge > 600 ? 60 : 118) + edge / 2; } } : null) }, top = () => edge + parseFloat(css['--says1'] ?? '90'); return { P, deep: 5, isConnected: true, parentElement: P, get size() { return `${innerWidth} ${innerHeight - top()}`; }, getBoundingClientRect: () => ({ left: 0, top: top(), right: innerWidth, bottom: innerHeight, width: innerWidth }) }; };
  const open = (e) => { u.root = { querySelector: () => e }; u.aim(); }, right = (text) => { const says = innerWidth - edge > 600 ? 60 : 118; near(room[1] * innerHeight, edge + says + edge / 2, text); assert.equal(Watch.faults, 0, text); }, u = Object.create(Ui.prototype); Object.assign(u, { sight: null, app: { lobby: { frame(...a) { room = a; } } } }); u.sizes = new Watch(() => u.look());
  try {
    for (const canvas of [false, true]) { // whether the box of the scene changes in that same picture: whoever watches it lies further out, and asks the pages too (boxed())
      Watch.all.length = 1; const c = { deep: 2, get size() { return canvas ? `${innerWidth} ${innerHeight}` : ''; } }; if (canvas) new Watch(() => u.look()).observe(c);
      const e = pageOf(); says(LYING); edge = 0; open(e); right('opened'); picture(); picture(); right('and then still');
      for (const s of [STANDING, LYING, STANDING, SQUARE, STANDING]) { says(s); picture(); right(`${s}`); assert.ok(next.length <= 1); picture(); right(`${s}, the next one`); assert.equal(u.sizes.of.get(e), e.size, 'watched as before'); picture(); assert.equal(next.length, 0, 'nothing left to do'); }
      for (const n of [40, 0, 24]) { edge = n; picture(); right(`the edges of the phone: ${n}`); picture(); picture(); }
      says(LYING); picture(); const other = pageOf(); open(other); picture(); assert.deepEqual([...u.sizes.of.keys()], [other], 'the page that has gone away is not watched again'); says(STANDING); picture(); right('and the new one is'); const mute = pageOf(false); open(mute); picture(); says(LYING); picture(); assert.equal(next.length, 0, 'no words, nothing to wait for'); assert.equal(Watch.faults, 0);
    }
  } finally { [globalThis.requestAnimationFrame, globalThis.innerWidth, globalThis.innerHeight] = was; edge = 0; }
});

test('the names over the globe go with their towns in the same picture', () => {
  let placed = 0, turned = 0; const G = phone({ every: 60 }), globe = G.A.world; G.A.atlas = { globe, look(cut) { assert.equal(cut, true); turned++; }, place() { assert.equal(G.S.bare, false, 'after the picture'); placed++; } }; globe.update = () => {}; G.run(120); placed = 0; G.beat(WAYS.never()[0][1]); assert.deepEqual([turned, placed], [1, 1]);
});

test('each place takes its new shape with the very next picture, also when nothing moves in it', async () => {
  const from = (f) => import(`../web/src/${f}.js`), [{ Cast }, { Globe }, { Gym }, { Lobby }, { LOOKS }, { loadMasks }, { Bout }, { foe }] = await Promise.all(['cast', 'globe', 'gym', 'lobby', 'looks', 'skin', 'bout', 'roster'].map(from)), page0 = globalThis.document;
  const ctx = (c) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? c : /ImageData$/.test(String(k)) ? (x, y, w = x, h = y) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); // the drawings of the places, as in heat.test.mjs: strokes that go nowhere
  THREE.PMREMGenerator.prototype.fromScene = () => new THREE.WebGLRenderTarget(4, 4); THREE.PMREMGenerator.prototype._compileMaterial = () => {}; globalThis.Image = class { naturalWidth = 8; naturalHeight = 8; async decode() {} };
  globalThis.document = { createElement: () => { const c = { width: 1, height: 1, style: {} }; c.getContext = () => (c.ctx ??= ctx(c)); return c; }, createElementNS: () => ({ style: {} }) };
  try {
    await loadMasks(undefined, true); let shape = 0; const stage = { own: 0, tier: 0, w: 874, h: 402, get aspect() { return this.w / this.h; }, r: new Proxy({}, { get: () => () => null }), fx: { exposure: 1, sat: 1, soft: 0, center: new THREE.Vector2(), lift: new THREE.Color(), gain: new THREE.Color() }, render(scene, cam) { shape = lensOf(cam); } }, turn = ([w, h]) => Object.assign(stage, { w, h });
    const set = { sound: any(), set: { blood: 1 }, place: '' }, cast = new Cast(stage), me = { id: 'fulmine', look: { ...LOOKS.fulmine }, style: 'fulmine' }; cast.player(me); const lobby = new Lobby(stage, cast, set); lobby.enter(); lobby.show('title', { cut: true }); for (let i = 0; i < 5; i++) lobby.update(1 / 60);
    const gym = new Gym(stage, cast, set), globe = Object.assign(Object.create(Globe.prototype), { stage, scene: {}, t: 0, eye: { cam: new THREE.PerspectiveCamera(30, stage.aspect, 0.02, 40) }, at: { lat: 40, lon: 12, deg: 60 }, free: { x: 0, y: 0, w: 400, h: 300 }, light: new THREE.Vector3(), back: { material: { uniforms: { uAt: { value: new THREE.Vector2() }, uAsp: { value: 1 } } } } });
    gym.name = 'hub'; gym.cutNext = true; gym.camera(1 / 60); assert.ok(gym.eye.cam.position.length() > 1);
    const bout = new Bout({ stage, arena: { enter() {}, leave() {}, lone() {} }, player: { ...me, stats: {}, perks: {} }, foe: foe('volpe'), set: { blood: 1 } });
    for (const [name, w] of Object.entries({ lobby, gym, globe, bout })) {
      turn(LYING); w.render(); near(shape, 874 / 402, name); const p = w.eye.cam.position.clone(), fov = w.eye.fov; for (const s of [SQUARE, STANDING, LYING, STANDING]) { turn(s); w.render(); near(shape, s[0] / s[1], `${name}, ${s}`); } if (fov) { near(w.eye.fov, fov, `${name}: the lens goes the rest of the way as ever`); assert.ok(w.eye.cam.position.distanceTo(p) < 1e-6, `${name}: and so does the camera`); }
    }
    turn(LYING); bout.mode = 'fight'; assert.equal(bout.preview(), true); const wide = bout.eye.fov; turn(STANDING); assert.equal(bout.preview(), true); bout.render(); near(shape, 402 / 874, 'a fight that stands still'); assert.ok(bout.eye.fov > wide + 5, `a phone that stands has a wider lens: ${bout.eye.fov}, and lying ${wide}`);
    lobby.show('options', { cut: true }); assert.equal(cast.A.group.visible, false, 'on the page of the settings he is not in the hall'); lobby.leave(); assert.equal(cast.A.group.visible, true, 'and in the next place he is there again: the page of the camera and the lesson are opened from here');
  } finally { globalThis.document = page0; }
});

test('it is wired: the words of the browser as ever, and whoever watches the box after the pages have been told', () => {
  const src = readFileSync(new URL('../web/src/main.js', import.meta.url), 'utf8'), boot = src.slice(src.indexOf('  async boot('), src.indexOf('\n  keep()')); assert.ok(boot.length > 1000); const at = (s) => { const i = boot.indexOf(s); assert.ok(i >= 0, s); return i; };
  at("addEventListener('resize', () => this.resize())"); at("visualViewport.addEventListener('resize', () => this.resize())"); const watch = at('if (window.ResizeObserver) new ResizeObserver(() => this.boxed()).observe(this.stage.canvas)'); assert.ok(watch > at('this.ui = new Ui(') && watch > at('this.hud = new Hud(')); assert.ok(watch < at('await painted()', watch) || boot.indexOf('await', watch) > watch, 'before the first picture');
});
