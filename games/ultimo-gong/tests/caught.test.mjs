// A line that falls for a moment: what was said meanwhile, on either side, is made good when it is back. Two phones and a real room, as in duo.test.mjs: the same hall.
import './three.mjs';
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

let T = 0; const notes = [], el = () => { const e = { hidden: true, textContent: '', dataset: {}, setAttribute() {}, append() {}, querySelector: () => null }; notes.push(e); return e; };
globalThis.document = { hidden: false, body: { append() {} }, createElement: el, querySelector: () => null }; globalThis.location = { hostname: 'localhost', search: '', href: 'http://localhost/' }; globalThis.history = { replaceState() {} };
const { Friend } = await import('../web/src/friend.js'), { Room } = await import('../server/room.js'), { Career } = await import('../web/src/career.js'), { T: W } = await import('../web/src/text.js'), { PROTOCOL } = await import('../web/src/net.js'), { DT } = await import('../web/src/sim.js'), { find } = await import('../web/src/challenge.js');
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
  H.shut = (P) => { P.in(() => P.F.shut()); P.F.line?.stop(); clearInterval(P.F.ticker); for (const s of [...P.w.all]) s.gone(); P.F.s = null; };
  /** The server is put on again: what was in its memory is gone, and what it had written down is there. */
  H.restart = () => { for (const P of H.phones) for (const s of [...P.w.all]) { s.room = null; s.gone(); } for (const [c, R] of H.rooms) { const r = JSON.stringify(R.record()); H.rooms.set(c, new Room({ seed: () => 5, ...opt, kept: JSON.parse(r), now: T })); } };
  H.run = (s, until = null) => { for (let i = 0; i < s / DT; i++) { T += DT * 1000; mock.timers.tick(DT * 1000); for (const [c, R] of H.rooms) { R.tick(T); if (R.empty) H.rooms.delete(c); } for (const P of H.phones) { const S = P.F.s; if (S?.match && (S.phase === 'fight' || S.phase === 'corner')) { S.match.step(); for (const e of S.match.drain()) if (e.ev === 'bell' && e.start) P.F.bell(); } } if (until?.()) return true; } return false; };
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

test('the rematch touched while the line is down is asked all the same', (t) => {
  const H = hall(t, { roundTime: 1, rounds: 1 }), { A, B, R } = H.fight(); assert.ok(H.run(6, () => R.state === 'over')); H.run(0.5); for (const P of [A, B]) P.F.result({ winner: '', how: 'PUNTI' });
  B.cut(); H.run(0.4); B.F.again(); H.run(0.6); B.mend(); H.run(3); assert.equal(B.F.s.again, true); A.F.again(); H.run(4); assert.notEqual(R.state, 'over', 'both have asked for it, and nothing begins');
});
test('a ring that is ready while the line is down: the bell rings all the same', (t) => {
  const H = hall(t), A = H.phone('Nino'), B = H.phone('Malik'); A.create(); H.run(0.2); B.typed('code', A.F.s.code); B.join(); H.run(0.3); A.ready(); B.cut(); H.run(0.4); B.ready(); H.run(0.6); B.mend(); H.run(8); assert.equal(H.room(A.F.s.code).state, 'playing', 'each waits for the other, and nobody says so');
});
test('a choice of the corner made while the line is down counts', (t) => {
  const H = hall(t, { roundTime: 2, rounds: 3 }), { A, B, R } = H.fight(); for (const P of [A, B]) glass(P); assert.ok(H.run(5, () => R.match.phase === 'break')); H.run(0.3); assert.equal(B.F.s.phase, 'corner'); B.cut(); H.run(0.3); B.F.choose('grit'); H.run(0.5); B.mend(); H.run(2); A.F.choose('ice'); H.run(1); assert.equal(R.match.phase, 'fight', 'both have chosen'); assert.ok(R.match.f.grit >= 40, `it was CARICA, and his grit is ${R.match.f.grit}`);
});
test('the corner ends while the line is down: he is not left in it', (t) => {
  const H = hall(t, { roundTime: 20, rounds: 3 }), { A, B, R } = H.fight(); for (const P of [A, B]) glass(P); R.match.time = 0.3; assert.ok(H.run(5, () => R.match.phase === 'break')); H.run(0.3); B.F.choose('ice'); H.run(0.2); fall(B); A.F.choose('ice'); H.run(1); assert.equal(R.match.phase, 'fight'); B.mend(); H.run(2); assert.equal(B.F.s.match.phase, 'fight'); assert.equal(B.F.s.phase, 'fight', 'the fight goes on and he is still in the corner, with his hands tied');
});
test('the round ends while the line is down: he has his corner', (t) => {
  const H = hall(t, { roundTime: 20, rounds: 3 }), { A, B, R } = H.fight(); for (const P of [A, B]) glass(P); R.match.time = 0.5; H.run(0.2); fall(B); assert.ok(H.run(2, () => R.match.phase === 'break')); H.run(0.3); B.mend(); H.run(2); assert.equal(B.F.s.match.phase, 'break'); assert.equal(B.F.s.phase, 'corner', 'the round is over and he cannot choose');
});
test('the other one asks for the rematch, or has chosen in the corner, while the line is down: he is told when it is back', (t) => {
  let H = hall(t, { roundTime: 1, rounds: 1 }), { A, B, R } = H.fight(); assert.ok(H.run(6, () => R.state === 'over')); H.run(0.5); for (const P of [A, B]) P.F.result({ winner: '', how: 'PUNTI' }); B.cut(); H.run(0.4); A.F.again(); H.run(0.6); B.mend(); H.run(3); assert.equal(B.F.s.theirs, true, 'his friend wants the rematch');
  H = hall(t, { roundTime: 20, rounds: 3 }); ({ A, B, R } = H.fight()); for (const P of [A, B]) glass(P); R.match.time = 0.3; assert.ok(H.run(5, () => R.match.phase === 'break')); H.run(0.3); B.cut(); H.run(0.3); A.F.choose('ice'); H.run(0.5); B.mend(); H.run(2); assert.equal(R.match.phase, 'break'); assert.equal(B.F.s.chose, true, 'it is his turn');
});
for (const cut of ['who falls', 'who stands']) for (const part of ['he falls', 'he gets up']) test(`${part} while the line of ${cut} is down: his glass shows it when it is back`, (t) => {
  const H = hall(t), { A, B, R } = H.fight(), a = glass(A), b = glass(B), P = cut === 'who falls' ? B : A, mine = P === B ? 'a' : 'b', G = P === B ? b : a, first = part === 'he falls'; H.run(0.3); floor(R, 'f'); H.run(0.3); jab(A); if (first) { H.run(0.05); fall(P); } assert.ok(H.run(2, () => R.match.phase === 'count'), 'he falls'); H.run(0.3); if (first) { P.app.sheet = true; P.let = false; P.mend(); H.run(2); assert.equal(R.match.phase, 'count'); assert.ok(G[mine].fall, 'nobody lies on this glass while the count goes on'); assert.deepEqual([P.muffled, P.let], [true, true], 'the hall holds its breath, and the hands are his again'); assert.equal(P.app.sheet, P !== B, 'a page over the ring does not hide the count from whoever is down'); if (P === B) assert.equal(P.rise, true, 'and nothing tells him to get up'); return; }
  H.run(1.8); assert.ok(G[mine].fall); fall(P); for (let i = 0; i < 60 && !R.match.count.up; i++) { R.match.tap(i % 2 ? 'R' : 'L', R.match.f); H.run(0.02); } assert.equal(R.match.count.up, true); assert.ok(H.run(2.6, () => R.match.phase === 'fight')); P.mend(); H.run(2); assert.equal(R.match.phase, 'fight'); assert.equal(G[mine].fall, null, 'he is still on the canvas of this glass while the fight goes on'); assert.equal(P.muffled, false, 'and the hall is still holding its breath'); if (P === B) assert.equal(P.rise, false);
});
test('one gets up and the other goes down while the line is down: who lies on the glass is the right one', (t) => {
  const H = hall(t), { A, B, R } = H.fight(), a = glass(A); glass(B); H.run(0.3); floor(R, 'f'); H.run(0.3); jab(A); assert.ok(H.run(2, () => R.match.phase === 'count')); H.run(1.9); for (let i = 0; i < 60 && !R.match.count.up; i++) { R.match.tap(i % 2 ? 'R' : 'L', R.match.f); H.run(0.02); } assert.ok(a.b.fall); fall(A);
  assert.ok(H.run(2.6, () => R.match.phase === 'fight')); H.run(0.1); floor(R, 'p'); jab(B); assert.ok(H.run(1, () => R.match.phase === 'count'), 'he falls in his turn'); assert.equal(R.match.count.who, 'p'); A.mend(); H.run(2); assert.equal(R.match.phase, 'count'); assert.ok(a.a.fall, 'he stands on his own glass while he is counted'); assert.equal(a.b.fall, null, 'and the other one is still on the canvas'); assert.equal(A.rise, true);
});
test('the bell rings while the line is down: the words that waited for it go', (t) => {
  const H = hall(t), A = H.phone('Nino'), B = H.phone('Malik'); A.create(); H.run(0.2); B.typed('code', A.F.s.code); B.join(); H.run(0.3); glass(A); A.ready(); H.run(1); assert.ok(A.app.words.startsWith(W.net.ready('Malik')), A.app.words); fall(A); B.ready(); H.run(0.5); const R = H.room(A.F.s.code); assert.equal(R.state, 'playing', 'the server has not noticed'); A.mend(); H.run(2); assert.equal(A.F.s.match.phase, 'fight'); assert.equal(A.app.words, '', 'he fights, and the glass says that he waits for the other one');
});
test('a slow friend: who is waited for and how to leave stay there until the bell, also after the page that they speak of has been opened and shut', (t) => {
  const H = hall(t), A = H.phone('Nino'), B = H.phone('Malik'), say = () => (A.app.words && A.app.until > T ? A.app.words : ''); A.create(); H.run(0.2); B.typed('code', A.F.s.code); B.join(); H.run(0.3); glass(A); A.ready(); H.run(45); assert.equal(say(), `${W.net.ready('Malik')} ${W.net.way}`, 'two boxers who stand still, and not a word'); A.app.hud.hush(); A.app.sheet = true; A.app.resume(); assert.equal(say(), `${W.net.ready('Malik')} ${W.net.way}`); B.ready(); assert.ok(H.run(3, () => A.F.s.match.phase === 'fight')); H.run(0.1); assert.equal(say(), ''); A.F.waits(); assert.equal(say(), '', 'after the bell nobody is waited for');
});
test('the seconds of the corner are those of the server also for whoever comes back to it: the end of the round was not heard, the line fell in the corner, or the page is loaded again', (t) => {
  for (const how of ['before it', 'in it', 'loaded again']) { const H = hall(t, { roundTime: 20, rounds: 3 }), { A, B, R } = H.fight(); let P = B; for (const x of [A, B]) glass(x); R.match.time = 0.5; H.run(0.2); if (how === 'before it') fall(B); assert.ok(H.run(2, () => R.match.phase === 'break')); H.run(1); if (how !== 'before it') { B.cut(); H.run(4); } B.mend(); if (how === 'loaded again') { P = H.phone('Malik', B); P.join(B.disk.getItem('oath-seat') && A.F.s.code); H.run(2); glass(P); P.ready(); } H.run(3.2);
    assert.deepEqual([R.match.phase, P.F.s.phase], ['break', 'corner'], how); const mine = (P.F.s.ends - T) / 1000, its = (R.until - T) / 1000; assert.ok(Math.abs(mine - its) < 0.3, `${how}: ${mine.toFixed(1)} s on his glass, ${its.toFixed(1)} s for the server`); }
});
test('a page is open over the ring: what is said of the line goes to the bottom of the glass, and covers neither the question nor its buttons', (t) => {
  const H = hall(t), { A, B } = H.fight(); let page = null; A.app.ui.root.querySelector = (q) => (q === '.modal' ? page : null); B.cut(); H.run(0.6); assert.ok(note(A)); assert.doesNotMatch(A.F.el.className, /low/); page = {}; H.run(0.4); assert.match(A.F.el.className, /low/, '«Lasci la sfida?» is under it'); page = null; H.run(0.4); assert.doesNotMatch(A.F.el.className, /low/);
});
test('the invitation has the code where anybody finds it, and says what to do to whoever has a game that does not know it', () => {
  for (const c of ['ABCDEF', 'GHJKLM', 'NPQRST', 'ZZZZZZ']) { const said = W.net.invite(c), { code } = find(said) || {}; assert.equal(code, c); assert.match(said, /non lo riconosce.*rete accesa.*ultima versione/); }
});
