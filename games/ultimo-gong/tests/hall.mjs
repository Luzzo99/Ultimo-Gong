// Two phones and a real room, as in duo.test.mjs, for the tests of what goes wrong between them: caught.test.mjs, one thing at a time, and storm.test.mjs, all of them together.
import './three.mjs';
import { mock } from 'node:test';
import assert from 'node:assert/strict';

export let T = 0; // the clock, in ms
const el = () => ({ hidden: true, textContent: '', dataset: {}, setAttribute() {}, append() {}, querySelector: () => null });
globalThis.document = { hidden: false, body: { append() {} }, createElement: el, querySelector: () => null }; globalThis.location = { hostname: 'localhost', search: '', href: 'http://localhost/' }; globalThis.history = { replaceState() {} };
const { Friend } = await import('../web/src/friend.js'), { Room } = await import('../server/room.js'), { Career } = await import('../web/src/career.js'), { T: W } = await import('../web/src/text.js'), { PROTOCOL } = await import('../web/src/net.js'), { DT } = await import('../web/src/sim.js');
const store = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

/** A place with one server and as many phones as are wanted. Each phone has a wire of its own, that can be cut, and a window that remembers. */
function hall(t, opt = {}) {
  T = 1000; mock.timers.reset(); mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1e12 }); mock.method(performance, 'now', () => T); t.after(() => { mock.timers.reset(); mock.restoreAll(); }); const H = { rooms: new Map(), phones: [], wires: {} };
  globalThis.WebSocket = class {
    constructor(url) { const [, port, code, v, , make, seat] = /:(\d+)\/r\/([A-Z]{6})\?v=(\d+)((&new=1)|(&seat=1))?$/.exec(url); assert.equal(+v, PROTOCOL); this.readyState = 0; this.w = H.wires[port]; this.w.all.add(this); this.w.calls = (this.w.calls || 0) + 1; this.conn = { send: (m) => { const s = JSON.stringify(m); this.w.heard.push(s); setTimeout(() => { if (this.readyState === 1) this.onmessage?.({ data: s }); }, 10); }, close: () => setTimeout(() => this.gone(), 10) }; setTimeout(() => { if (this.w.cut) return this.gone(); this.readyState = 1; if (!H.rooms.has(code) && make) H.rooms.set(code, new Room({ seed: () => 5, ...opt })); this.room = H.rooms.get(code); const why = this.w.no || (this.room ? this.room.shut(!!make, !!seat) : 'none'); if (why) { this.room = null; this.conn.send({ t: 'no', why }); return this.conn.close(); } this.room.knock(this.conn, T, !!make); this.onopen?.(); }, 10); }
    send(s) { setTimeout(() => { if (this.readyState === 1) this.room?.message(this.conn, JSON.parse(s), T); }, 10); }
    gone() { if (this.readyState === 3) return; const was = this.readyState; this.readyState = 3; this.w.all.delete(this); if (was === 1) this.room?.leave(this.conn, T); this.onclose?.(); }
    close() { setTimeout(() => this.gone(), 15); } // what has been said before leaving still arrives
  };
  /** old: a phone whose page is loaded again. */
  H.phone = (name, old = null) => {
    const P = old || { port: 1001 + H.phones.length, disk: store(), window: store() }; if (!old) { H.wires[P.port] = P.w = { all: new Set(), cut: false, heard: [] }; H.phones.push(P); } else H.shut(P);
    P.in = (f) => { globalThis.localStorage = P.disk; globalThis.sessionStorage = P.window; location.search = `?server=ws://127.0.0.1:${P.port}&accounts=no${P.link ? `&sfida=${P.link}` : ''}`; location.href = `http://localhost/${location.search}`; return f(); };
    const page = (k) => (...a) => { P.page = [k, ...a]; }, app = (P.app = { career: P.career || new Career({ read: () => ({ v: 2, id: 'p_nino', name, born: 7, fights: 1, beaten: [] }), write() {} }), mode: 'menu', loading: false, said: [], words: '', veil() {}, hall() {}, host: { shut: false, why: '' }, sound: { unlock() {}, play() {}, muffle: (on) => { P.muffled = on; } }, input: { release: () => { P.let = true; } }, sheet: false, resume: () => { app.sheet = false; P.F.waits(); }, toast: (x) => app.said.push(x), netHome: () => { P.page = ['home']; }, netDrop() {}, leaveCorner() {}, corner: () => { P.corner = true; P.F.corner(); }, fight: (id, card) => { P.card = card; }, hud: { hint: (t, ms) => { app.words = t; app.until = T + ms; }, hush: () => { app.words = ''; }, root: { querySelector: () => null } }, ui: { root: { querySelector: () => null }, friend: page('live'), lobby: page('lobby'), netFail: page('fail'), netCorner: page('corner'), netResult: page('result') } });
    P.F = P.in(() => new Friend(app)); for (const k of ['open', 'join', 'create', 'leave', 'typed', 'me', 'draw', 'away', 'ready']) P[k] = (...a) => P.in(() => P.F[k](...a)); for (const k of ['tick', 'heard', 'ended', 'cut']) { const f = P.F[k].bind(P.F); P.F[k] = (...a) => P.in(() => f(...a)); } P.cut = () => { P.w.cut = true; for (const s of [...P.w.all]) s.gone(); }; P.mend = () => { P.w.cut = false; }; return P;
  };
  /** The page goes away, and so does its line. */
  H.shut = (P) => { P.in(() => P.F.shut()); P.F.line?.stop(); clearInterval(P.F.ticker); for (const s of [...P.w.all]) s.gone(); P.F.s = P.ring = null; };
  /** The server is put on again: what was in its memory is gone, and what it had written down is there. */
  H.restart = () => { for (const P of H.phones) for (const s of [...P.w.all]) { s.room = null; s.gone(); } for (const [c, R] of H.rooms) { const r = JSON.stringify(R.record()); H.rooms.set(c, new Room({ seed: () => 5, ...opt, kept: JSON.parse(r), now: T })); } };
  H.run = (s, until = null) => { for (let i = 0; i < s / DT; i++) { T += DT * 1000; mock.timers.tick(DT * 1000); for (const [c, R] of H.rooms) { R.tick(T); if (R.empty) H.rooms.delete(c); } for (const P of H.phones) { const S = P.F.s; if (P.ring) { if (i % 2) P.in(() => P.ring.update(2 * DT)); } else if (S?.match && (S.phase === 'fight' || S.phase === 'corner')) { S.match.step(); for (const e of S.match.drain()) if (e.ev === 'bell' && e.start) P.F.bell(); } } if (until?.()) return true; } return false; };
  /** The two of them in the ring, after the bell. */
  H.fight = () => { const A = H.phone('Nino'), B = H.phone('Malik'); A.create(); H.run(0.2); const code = A.F.s.code; B.typed('code', code); B.join(); H.run(0.3); assert.ok(A.F.s.match && B.F.s.match); A.ready(); B.ready(); assert.ok(H.run(3, () => H.room(code).state === 'playing')); H.run(1); for (const P of [A, B]) assert.equal(P.F.s.match.paused, false); return { A, B, code, R: H.room(code) }; };
  H.room = (code) => H.rooms.get(code); return H;
}
const note = (P) => (P.F.el && !P.F.el.hidden ? P.F.el.textContent : ''), jab = (P) => P.F.s.match.punch('straight', 'L');
/** The line falls and the server does not know it yet, as when a phone goes from one network to another: for three seconds it goes on speaking to nobody. */
const fall = (P) => { P.w.cut = true; for (const s of [...P.w.all]) { s.room = null; s.gone(); } };
/** What the ring on the glass of this phone does with what it is told: who lies on the canvas, and the page of the corner. */
const glass = (P) => { const B = (P.app.bout = { a: { fall: null }, b: { fall: null }, again() { const c = P.F.s.match.count, d = c && P.F.s.match.phase === 'count' && !c.up ? c.who : ''; this.a.fall = d === 'p' ? {} : null; this.b.fall = d === 'f' ? {} : null; } }); P.app.hud.number = () => {}; P.app.hud.rise = (on) => { P.rise = on; }; P.muffled = false;  const D = P.F.s.match.drain.bind(P.F.s.match); P.F.s.match.drain = () => { const out = D(); for (const e of out) { if (e.ev === 'knockdown') { P.muffled = true; B[e.who === 'p' ? 'a' : 'b'].fall = {}; if (e.who === 'p') P.rise = true; } if (e.ev === 'getup') P.rise = false; if (e.ev === 'resume') { P.muffled = false; B.a.fall = B.b.fall = null; } if (e.ev === 'bell' && !e.start) P.app.corner(); } return out; }; return B; };
const floor = (R, who) => { const m = R.match; m[who].hp = 1; m[who].guardOn = false; const o = who === 'p' ? 'f' : 'p'; m[who].x = 0; m[who].z = 0.6; m[o].x = 0; m[o].z = -0.6; m.face?.(); };

// ---- the same with the ring of the game ----
// Above, the ring on the glass is a few lines that say who lies on the canvas. Here it is the real one (bout.js) with the real app around it (main.js): bodies, camera, page of the corner, hands. Nothing is drawn; hud, sound and pages write down what they are asked.
let taken = null; const game = () => (taken ??= (async () => {
  const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() }), page = globalThis.document, loud = console.error;
  Object.assign(globalThis, { window: globalThis, document: any(), addEventListener() {}, requestAnimationFrame: () => 0, innerWidth: 390, innerHeight: 844, localStorage: store(), sessionStorage: store() }); console.error = () => {}; const { App } = await import('../web/src/main.js'); await new Promise((ok) => setTimeout(ok, 50)); console.error = loud; globalThis.document = page; // main.js never gets as far as starting, as in joined.test.mjs
  const ctx = (c) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? c : /ImageData$/.test(String(k)) ? (x, y, w = x, h = y) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }), plain = page.createElement; // canvases that take every stroke and give back an empty picture, as in heat.test.mjs
  Object.assign(page, { createElement: (k) => { if (k !== 'canvas') return plain(k); const c = { width: 1, height: 1, style: {} }; c.getContext = () => (c.ctx ??= ctx(c)); return c; }, createElementNS: () => ({ style: {} }), getElementById: () => ({ hidden: false, classList: { add() {}, remove() {}, toggle() {} } }) }); globalThis.Image = class { naturalWidth = 8; naturalHeight = 8; async decode() {} };
  const THREE = await import('three'), { Bout } = await import('../web/src/bout.js'), { loadMasks } = await import('../web/src/skin.js'); await loadMasks(undefined, true); return { App, Bout, THREE };
})());
/** Two phones after the bell, each with the ring of the game on its glass. */
async function real(t, opt = {}) {
  const { App, Bout, THREE } = await game(), H = hall(t, opt), A = H.phone('Nino'), B = H.phone('Malik'), talk = (more = {}) => new Proxy(more, { get: (o, k) => (k in o ? o[k] : (o[k] = () => {})), set: (o, k, v) => { o[k] = v; return true; } }); A.create(); H.run(0.2); const code = A.F.s.code; B.typed('code', code); B.join(); H.run(0.3);
  /** The poster is over, and the ring is there; after it the phone says that it is ready. */
  H.ring = (P) => {
    const was = P.app, app = (P.app = P.F.app = Object.create(App.prototype)), c = P.card, stage = { own: 0, tier: 0, aspect: 0.46, r: new Proxy({}, { get: () => () => null }), fx: { exposure: 1, sat: 1, soft: 0, lift: new THREE.Color(), gain: new THREE.Color(), center: new THREE.Vector2() }, render() {} }; for (const k of ['career', 'host', 'toast', 'netHome', 'netDrop', 'veil', 'hall', 'buzz', 'hold']) Object.defineProperty(app, k, { value: was[k] || (() => {}), writable: true });
    Object.assign(app, { mode: 'fight', loading: false, paused: false, sheet: false, over: false, gym: {}, friend: P.F, ads: talk(), sound: talk({ muffle: (on) => { P.muffled = on; } }), input: { enable(on) { this.on = on; }, release() {}, on: true, raw: null }, resume() { this.sheet = false; }, hud: talk({ root: { hidden: false, querySelector: () => null }, tip: () => false, soon: (ms, f) => setTimeout(f, ms), rise: (on) => { P.rise = !!on; }, number: (n) => { P.said = n; } }), ui: talk({ root: { querySelector: () => null }, clear() { P.page = null; }, netCorner: () => { P.page = ['corner']; }, netResult: (r) => { P.page = ['result', r.winner, r.how]; } }), twice() {}, filmed: () => false }); app.host.ended ||= () => {};
    app.bout = P.ring = new Bout({ stage, arena: talk({ A: { sat: 1, ring: { words: ['', ''] } }, crowd: null, boards: null }), player: c.me, foe: c.foe, set: { blood: 1 }, match: P.F.s.match, foeLook: c.net.look, rounds: c.rounds, roundTime: c.time, on: (e) => P.in(() => app.fightEvent(e)) }); app.bout.fight(); P.page = null; P.muffled = P.rise = false; P.said = 0;
  };
  for (const P of [A, B]) H.ring(P); A.ready(); B.ready(); const R = H.room(code); assert.ok(H.run(3, () => R.state === 'playing')); H.run(1); return { H, A, B, R };
}
/** What is on this glass, against what should be: the page, the ring and its camera, how each of the two stands, the hands, the hall. And each body is where the rules have it. */
const shows = (P, want, what) => {
  const b = P.ring, m = b.match, man = (x) => (x.fall ? 'down' : x.hold === 'sit' ? 'sits' : 'up'), all = { number: P.said, rule: m.phase, page: P.F.s.phase, mode: P.app.mode, corner: P.page?.[0] === 'corner', ring: b.mode, scene: b.cine?.k || '', mine: man(b.a), his: man(b.b), rise: !!P.rise, hands: P.app.input.on, muffled: !!P.muffled, note: note(P) }; assert.deepEqual(all, { ...all, ...want }, what);
  if (b.mode === 'fight') for (const [x, y] of [[b.a, m.p], [b.b, m.f]]) assert.ok(Math.hypot(x.base.x - y.x, x.base.z - y.z) < 0.6, `${what}: a body is not where he is`);
};
const FIGHTS = { rule: 'fight', number: 0, page: 'fight', mode: 'fight', corner: false, ring: 'fight', scene: '', mine: 'up', his: 'up', rise: false, hands: true, muffled: false, note: '' }, COUNTS = { rule: 'count', page: 'fight', mode: 'fight', corner: false, ring: 'fight', scene: 'down', hands: true, muffled: true, note: '' }, SITS = { rule: 'break', page: 'corner', mode: 'corner', corner: true, ring: 'corner', scene: '', mine: 'sits', his: 'sits', hands: false, note: '' };
/** He goes down, and has almost made it: four touches are missing. */
const almost = (H, R, A, B) => { floor(R, 'f'); H.run(0.3); jab(A); assert.ok(H.run(2, () => R.match.phase === 'count'), 'he falls'); H.run(2.4); shows(A, { ...COUNTS, mine: 'up', his: 'down', rise: false }, 'he counts'); shows(B, { ...COUNTS, mine: 'down', his: 'up', rise: true }, 'he is counted'); for (let i = 0; i < 80 && R.match.count.fill < 0.88; i++) { B.F.s.match.tap(i % 2 ? 'R' : 'L'); H.run(0.08); } return () => { for (let i = 0; i < 4; i++) B.F.s.match.tap(i % 2 ? 'R' : 'L'); }; };

export { COUNTS, FIGHTS, SITS, W, almost, fall, floor, glass, hall, jab, note, real, shows };
