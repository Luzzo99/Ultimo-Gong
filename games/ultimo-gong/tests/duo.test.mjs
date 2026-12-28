// Two phones and a real room, through friend.js: what happens when one of them goes away, when both do, when a line falls, when a page is loaded again; and the code and the name as they are typed. Everything runs on one clock, that the test moves.
import './three.mjs';
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

let T = 0; const notes = [], el = () => { const e = { hidden: true, textContent: '', dataset: {}, setAttribute() {}, append() {}, querySelector: () => null }; notes.push(e); return e; };
globalThis.document = { hidden: false, body: { append() {} }, createElement: el, querySelector: () => null }; globalThis.location = { hostname: 'localhost', search: '', href: 'http://localhost/' }; globalThis.history = { replaceState() {} };
const { Friend } = await import('../web/src/friend.js'), { Room } = await import('../server/room.js'), { Career } = await import('../web/src/career.js'), { T: W } = await import('../web/src/text.js'), { PROTOCOL } = await import('../web/src/net.js'), { DT } = await import('../web/src/sim.js'), { pack } = await import('../web/src/challenge.js');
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
    const page = (k) => (...a) => { P.page = [k, ...a]; }, app = (P.app = { career: P.career || new Career({ read: () => ({ v: 2, id: 'p_nino', name, born: 7, fights: 1, beaten: [] }), write() {} }), mode: 'menu', loading: false, said: [], veil() {}, hall() {}, host: { shut: false, why: '' }, sound: { unlock() {}, play() {} }, toast: (x) => app.said.push(x), netHome: () => { P.page = ['home']; }, netDrop() {}, leaveCorner() {}, corner: () => { P.corner = true; P.F.corner(); }, fight: (id, card) => { P.card = card; }, hud: { hint() {}, hush() {}, root: { querySelector: () => null } }, ui: { root: { querySelector: () => null }, friend: page('live'), lobby: page('lobby'), netFail: page('fail'), netCorner: page('corner'), netResult: page('result') } });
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

test('both of them away for a moment: whoever comes back last is not left frozen while the ring goes on', (t) => {
  for (const last of ['A', 'B']) for (const first of ['A', 'B']) {
    const H = hall(t), { A, B, R } = H.fight(), L = last === 'A' ? A : B, F = L === A ? B : A, [one, two] = first === 'A' ? [A, B] : [B, A]; one.away(true); H.run(0.6); two.away(true); H.run(0.6); F.away(false); H.run(0.4); assert.equal(F.F.s.match.paused, true, 'the other one is still away'); assert.match(note(F), /Aspettiamo \d+ s/);
    const at = R.match.ticks; L.away(false); H.run(0.5); assert.ok(R.match.ticks > at, 'the ring goes on'); for (const P of [L, F]) { assert.equal(P.F.s.match.paused, false, `${last} back last, ${first} away first`); assert.equal(note(P), ''); }
    jab(L); assert.ok(H.run(0.5, () => R.match[L === A ? 'p' : 'f'].act?.k === 'punch'), 'and his punches are punches'); L.leave(); F.leave();
  }
});

test('the same between two rounds: the choice of the other one, or the end of the seconds, is enough to know that he is there', (t) => {
  const H = hall(t, { roundTime: 2, rounds: 3 }), { A, B, R } = H.fight(); assert.ok(H.run(5, () => R.match.phase === 'break')); H.run(0.1); for (const P of [A, B]) P.F.corner(); A.away(true); H.run(0.5); B.away(true); H.run(0.5); B.away(false); H.run(0.2); A.away(false); H.run(0.3);
  B.F.choose('ice'); H.run(0.2); assert.equal(note(A), ''); assert.equal(A.F.s.match.paused, false); A.F.choose('water'); assert.ok(H.run(2, () => R.match.phase === 'fight')); H.run(0.3); for (const P of [A, B]) { assert.equal(P.F.s.match.paused, false); assert.equal(P.F.s.phase, 'fight'); }
});

test('one away for real: the other one waits, as before, and wins when the seconds are over', (t) => {
  const H = hall(t), { A, B, R } = H.fight(); B.away(true); H.run(0.3); const at = R.match.ticks; H.run(6); assert.equal(A.F.s.match.paused, true, 'nothing sets him free before'); assert.equal(R.match.ticks, at); assert.match(note(A), /Aspettiamo [34] s/); H.run(5); assert.equal(A.F.s.left, true); assert.equal(A.F.s.match.result?.how, 'ABBANDONO'); assert.equal(note(A), '');
});

test('the two lines fall and one comes back: he is told that the other one is not there, and nothing he does is thrown away', (t) => {
  const H = hall(t), { A, B, R } = H.fight(); A.cut(); B.cut(); H.run(1); assert.match(note(A), /^Collegamento perso\. Hai (9|10) s/); A.mend(); H.run(4); assert.equal(R.seats.f.lost > 0, true); assert.equal(A.F.s.cut, false); assert.equal(A.F.s.match.paused, true, 'his ring stands still like the one of the server'); assert.match(note(A), /^Malik ha perso il collegamento\. Aspettiamo \d+ s\. Poi hai vinto tu\.$/); assert.ok(Math.abs(A.F.s.match.ticks - R.match.ticks) < 40 + 2.5 / DT);
  B.mend(); H.run(2.5); for (const P of [A, B]) { assert.equal(P.F.s.match.paused, false); assert.equal(note(P), ''); } assert.ok(Math.abs(A.F.s.match.ticks - R.match.ticks) < 40, 'and the two clocks are together');
});

test('a fight that goes well is never taken for one that stands still', (t) => { const H = hall(t), { A, B, R } = H.fight(); let held = 0; H.run(12, () => { held += note(A) || note(B) || A.F.s.match.paused || B.F.s.match.paused ? 1 : 0; return false; }); assert.equal(held, 0); assert.ok(R.match.time < 60); });

test('before the bell the wait can be long: it says how to leave', (t) => {
  const H = hall(t), A = H.phone('Nino'), B = H.phone('Malik'); A.create(); H.run(0.2); B.typed('code', A.F.s.code); B.join(); H.run(0.3); A.ready(); B.cut(); H.run(1); assert.match(note(A), /Aspettiamo 1\d\d s/); assert.ok(note(A).endsWith(W.net.way)); const F = hall(t).fight(); F.B.away(true); mock.timers.tick(300); assert.doesNotMatch(note(F.A), /uscire/);
});

test('the page of whoever has made the challenge is loaded again, as phones do with a page left behind another app: he finds the same challenge, and the friend comes in', (t) => {
  const H = hall(t), A = H.phone('Nino'); A.create(); H.run(0.3); const code = A.F.s.code; A.away(true); H.run(20); H.phone('Nino', A); assert.equal(A.F.invite, code); A.draw(); assert.equal(A.page[1].still, true); assert.ok(W.net.still(code).includes(code)); H.run(1); A.join(); H.run(0.3); assert.deepEqual([A.page[0], A.page[1].code, A.page[1].create, A.page[1].connecting], ['lobby', code, true, false]);
  const B = H.phone('Malik'); B.typed('code', code); B.join(); H.run(0.4); A.ready(); B.ready(); assert.ok(H.run(2, () => H.room(code).state === 'playing')); H.run(0.5); for (const P of [A, B]) assert.equal(P.F.s.match.paused, false); assert.equal(A.card.net.late, false);
});

test('a page loaded again in the middle of a fight: he goes back to his corner, and the ring waits until he has it on his screen', (t) => {
  const H = hall(t), { A, B, code, R } = H.fight(); B.link = code; R.match.f.hp = 40; H.run(0.2); H.phone('Malik', B); assert.equal(B.F.invite, code); H.run(2); B.join(); H.run(0.3); assert.ok(B.F.s?.match, 'not «already full»'); assert.equal(B.card.net.late, true, 'no show before it'); const at = R.match.ticks; H.run(4); assert.ok(R.match.ticks - at <= 1, 'nobody hits him while he is not there'); assert.match(note(A), /Aspettiamo/);
  B.ready(); H.run(0.6); for (const P of [A, B]) assert.equal(P.F.s.match.paused, false); assert.ok(Math.abs(B.F.s.match.p.hp - R.match.f.hp) < 1, 'as he had left it'); B.leave(); assert.equal(B.window.m.size + B.disk.m.size, 0, 'and once it is over nothing is kept'); A.in(() => H.run(0.2)); assert.equal(A.F.s.left, true); assert.equal(A.window.m.size + A.disk.m.size, 0);
});

test('too late to come back: it is said, and a place that has become free is taken again by the door', (t) => {
  let H = hall(t), { A, B, code } = H.fight(); H.shut(B); H.run(11); assert.equal(A.F.s.match.result?.how, 'ABBANDONO'); H.phone('Malik', B); B.join(); H.run(0.5); assert.deepEqual(B.page, ['fail', W.net.errors.lost]); assert.equal(B.window.m.size + B.disk.m.size, 0);
  H = hall(t); const C = H.phone('Nino'), D = H.phone('Malik'); C.create(); H.run(0.2); code = C.F.s.code; D.typed('code', code); D.join(); H.run(0.3); H.shut(D); H.run(170); C.F.tick(); H.run(15); assert.equal(H.room(code).seats.f, null, 'the server has given his place back'); D.window.m.clear(); D.disk.m.clear(); H.phone('Malik', D); D.F.seat = { code, token: 'vecchio', create: false }; D.F.invite = code; D.join(); H.run(0.5); assert.ok(D.F.s?.match, 'he is in all the same');
});

test('the server does not answer for a moment: he goes on trying, and the place is not thrown away', (t) => {
  let H = hall(t), { A, B, code } = H.fight(); B.cut(); H.phone('Malik', B); B.join(); H.run(3); assert.deepEqual([B.page[0], B.page[1].connecting], ['lobby', true]); B.mend(); H.run(1.5); assert.ok(B.F.s?.match, 'in by himself'); assert.equal(A.F.s.code, code);
  H = hall(t); ({ A, B, code } = H.fight()); H.shut(A); B.cut(); H.phone('Malik', B); B.join(); H.run(22); assert.deepEqual(B.page, ['fail', W.net.errors.unreachable]); B.mend(); B.open(); assert.equal(B.page[1].still, true); B.join(); H.run(1); assert.ok(B.F.s, 'and the page that says how it has ended'); assert.equal(B.page[0], 'result'); assert.equal(B.page[1].how, 'NULLO');
});

test('the place belongs to one window and to one challenge', (t) => {
  const H = hall(t), A = H.phone('Nino'); A.create(); H.run(0.3); const code = A.F.s.code, other = code === 'KRTNBA' ? 'KRTNBC' : 'KRTNBA', B = H.phone('Malik'); B.link = code; H.phone('Malik', B); assert.equal(B.F.seat, null, 'somebody else with the link is somebody else'); assert.equal(B.F.invite, code); A.link = other; H.phone('Nino', A); assert.equal(A.F.seat, null); assert.equal(A.F.invite, other, 'a new invitation goes before the old place');
  for (const junk of ['', '{}', 'null', '[1]', JSON.stringify({ code, token: 'x', create: true, at: Date.now() - 700000 }), JSON.stringify({ code, token: 'x', create: true, on: true, at: Date.now() - 100000 }), JSON.stringify({ code: 'boh', token: 'x', at: Date.now() }), JSON.stringify({ code, at: Date.now() })]) { A.link = ''; A.F.s = null; A.window.setItem('oath-seat', junk); A.disk.setItem('oath-seat', junk); H.phone('Nino', A); assert.equal(A.F.seat, null, junk); assert.equal(A.F.invite, ''); }
});

test('the code of the challenge that is over does not stay in the field, and one that has been tried gives way to the next', (t) => {
  const H = hall(t), { B, code } = H.fight(); B.leave(); assert.equal(B.F.sel.code, ''); B.open(); assert.equal(B.page[1].code, ''); const X = 'LVPVHZ'; B.typed('code', 'JKRLDU'); B.join(); H.run(0.5); assert.deepEqual(B.page, ['fail', W.net.errors.none]); B.open(); assert.equal(B.page[1].code, 'JKRLDU', 'a wrong letter can be put right'); assert.equal(B.typed('code', 'JKRLDUL'), 'L', 'a letter more begins the new one'); let v = ''; for (const c of X.toLowerCase()) v = B.typed('code', v + c); assert.equal(v, X); assert.equal(B.typed('code', `${X}Q`), X, 'one that has not been tried is not spoiled by a letter too many'); assert.notEqual(code, X);
});

test('anything that has the code in it can be pasted in the field of the code', (t) => {
  const P = hall(t).phone('Nino'), X = 'LVPVHZ', all = [X, ` ${X}`, `\n${X}\n`, X.toLowerCase(), `«${X}»`, W.net.invite(X), `${W.net.invite(X)} https://esempio.it/gioco/?sfida=${X}`, `https://esempio.it/gioco/?sfida=${X}`, `Il codice è ${X}, ti aspetto`];
  for (const was of ['', 'JKR', 'JKRLDU']) for (const text of all) for (const v of [was + text, ...(was ? [text] : [])]) { P.F.sel.code = was; assert.equal(P.typed('code', v), X, JSON.stringify([was, v])); }
  P.F.sel.code = ''; for (const v of [pack(P.app.career), 'ciao come stai', '<b>12345</b>']) assert.match(P.typed('code', v), /^[A-HJ-NP-Z]{0,6}$/);
});

test('the name: the one of the career until he writes another; whoever empties the field gives the name of the boxer and not his own', (t) => {
  const P = hall(t).phone('Carla Bianchi'); P.draw(); assert.equal(P.page[1].name, 'Carla Bianchi'); assert.equal(P.me().name, 'Carla Bianchi'); assert.equal(P.disk.m.size, 0, 'nothing is kept that he has not written'); P.typed('name', 'Lampo'); assert.equal(P.me().name, 'Lampo'); assert.equal(P.disk.getItem('oath-name'), 'Lampo');
  P.typed('name', '  '); assert.equal(P.me().name, W.names.p_nino.slice(0, 16)); P.typed('name', ''); P.draw(); assert.equal(P.page[1].name, '', 'and the field stays empty'); P.me(); const again = hall(t).phone('Carla Bianchi'); again.disk.setItem('oath-name', P.disk.getItem('oath-name')); P.F = again.in(() => new Friend(again.app)); assert.equal(P.F.sel.name, '', 'also the next time');
});

test('away again and again: ten seconds at a time and twenty in all, told to both of them, and then the fight is lost', (t) => {
  const H = hall(t), { A, B, R } = H.fight(), hints = []; B.app.hud.hint = (x) => hints.push(x); for (const n of [1, 2]) { B.away(true); H.run(8); assert.match(note(A), /Aspettiamo [23] s\. Poi hai vinto tu\./); B.away(false); H.run(1); assert.equal(note(A), ''); assert.equal(hints.at(-1), W.net.backIn(20 - 8 * n)); }
  assert.match(hints[0], /ancora 12 s/); B.away(true); H.run(3); assert.match(note(A), /Aspettiamo [12] s/); H.run(1.5); assert.equal(R.state, 'waiting'); assert.deepEqual([A.F.s.match.result.winner, A.F.s.match.result.how, A.F.s.end.why], ['p', 'ABBANDONO', 'all']); assert.deepEqual([B.F.s.match.result.winner, B.F.s.left], ['f', true]);
});

test('a line cut ten times: every time costs a second at least, and he loses only when the twenty are over', (t) => {
  const H = hall(t), { A, B, R } = H.fight(); let n = 0; for (; n < 10 && R.state === 'playing'; n++) { B.cut(); H.run(0.4); B.mend(); H.run(2); } assert.equal(n, 10); assert.equal(R.state, 'playing'); assert.ok(R.seats.f.used > 9900 && R.seats.f.used < 20000, String(R.seats.f.used)); for (const P of [A, B]) assert.equal(P.F.s.match.paused, false); assert.ok(R.seats.p.used === 0, 'and the other one has spent nothing');
});

test('both gone: nobody wins, it is written on the page of whoever comes back, and they can begin again', (t) => {
  const H = hall(t), { A, B, code } = H.fight(), over = H.room(code).match; A.cut(); H.run(2); B.cut(); H.run(11); assert.deepEqual([over.result.winner, over.result.how], [null, 'NULLO']); A.mend(); H.run(3); assert.deepEqual([A.F.s.end.why, A.F.s.match.result.how, A.F.s.match.result.winner], ['both', 'NULLO', null]);
  H.phone('Malik', B); B.mend(); B.join(); H.run(1); assert.deepEqual([B.page[0], B.page[1].how, B.page[3].why], ['result', 'NULLO', 'both']); A.F.result(A.F.s.match.result); A.F.again(); B.F.again(); H.run(0.5); assert.equal(H.room(code).state, 'loading', 'a new one'); assert.equal(A.F.s.end, null);
});

test('the server is put on again in the middle of a fight: nobody loses, both are told, and they can begin again', (t) => {
  const H = hall(t), { A, B, code } = H.fight(); H.restart(); H.run(3); for (const P of [A, B]) { assert.deepEqual([P.F.s.end.why, P.F.s.match.result.how, P.F.s.match.result.winner, P.F.s.left], ['server', 'NULLO', null, false]); P.F.result(P.F.s.match.result); P.F.again(); } H.run(0.5); assert.equal(H.room(code).state, 'loading'); A.ready(); B.ready(); assert.ok(H.run(3, () => H.room(code).state === 'playing'));
});

test('an app closed and opened again: another window, the same phone, the same corner; a second page does not take the place of one that is in use', (t) => {
  let H = hall(t), { A, B, code, R } = H.fight(); H.shut(B); B.window = store(); H.run(3); H.phone('Malik', B); assert.equal(B.F.due, true, 'straight back to it'); assert.equal(B.F.invite, code); B.join(); H.run(0.5); assert.ok(B.F.s.match); assert.match(note(A), /^Malik sta rientrando\. Aspettiamo 1\d s/); B.ready(); H.run(0.5); assert.equal(R.paused, false); assert.equal(note(A), '');
  H = hall(t); ({ A, B, code } = H.fight()); const two = { port: B.port, disk: B.disk, window: store(), w: B.w, F: { shut() {}, line: null } }; H.shut = () => {}; H.phone('Malik', two); assert.equal(two.F.seat, null); assert.equal(two.F.due, false);
});

test('a page that is shut, and the same place asked for from another one: the first is told, and does not take away what the second needs', (t) => {
  const H = hall(t), { B, R } = H.fight(), token = R.seats.f.token, two = { port: B.port, disk: B.disk, window: store(), w: B.w, F: { shut() {}, line: null } }, shut = H.shut; B.in(() => B.F.shut()); H.shut = () => {}; H.phone('Malik', two); H.shut = shut; two.join(); H.run(0.5); assert.ok(two.F.s.match); assert.deepEqual(B.page, ['fail', W.net.errors.moved]); assert.equal(JSON.parse(two.disk.getItem('oath-seat')).token, token); assert.equal(R.seats.f.token, token);
});

test('a stranger with the code finds it taken, and the secret of a place is never said to the other one', (t) => {
  const H = hall(t), { A, B, code, R } = H.fight(), C = H.phone('Intruso'); C.typed('code', code); C.join(); H.run(0.5); assert.deepEqual(C.page, ['fail', W.net.errors.full]); assert.equal(R.state, 'playing'); for (const [P, x] of [[A, 'f'], [B, 'p'], [C, 'p'], [C, 'f']]) assert.ok(!P.w.heard.some((s) => s.includes(R.seats[x].token)), `${P.port} ${x}`);
  const D = H.phone('Malik'); D.F.seat = { code, token: 'x'.repeat(36), create: false, on: true, at: Date.now() }; D.F.invite = code; D.join(); H.run(0.5); assert.equal(D.F.s, null, 'nor with a secret that he has made up'); assert.equal(R.paused, false);
});

test('there is a crowd at the door, or the network has tried too many codes: whoever has a place does not lose it, he knocks again; a stranger is told', (t) => {
  for (const why of ['full', 'tries', 'busy']) for (const again of [false, true]) {
    const H = hall(t), { A, B, code, R } = H.fight(), token = R.seats.f.token; B.w.no = why; if (again) { H.phone('Malik', B); B.join(); } else { B.cut(); B.mend(); } H.run(3); assert.ok(B.F.s, `${why}: he is not thrown out`); if (!again) assert.match(note(B), /^Collegamento perso/); H.shut === null || B.in(() => B.F.keep()); assert.equal(JSON.parse(B.disk.getItem('oath-seat')).token, token); B.w.no = ''; H.run(1.6); if (again) { B.ready(); H.run(0.3); } assert.equal(R.paused, false, `${why}: back`); assert.equal(note(A), ''); assert.ok(R.seats.f.used < 7000);
    const C = H.phone('Intruso'); C.w.no = why; C.typed('code', code); C.join(); H.run(0.5); assert.deepEqual(C.page, ['fail', W.net.errors[why]]); for (const P of [A, B]) P.leave();
  }
});

test('whoever waits for a friend knocks rarely, with the same word, and still finds his place after ten minutes', (t) => {
  const H = hall(t), A = H.phone('Nino'); A.create(); H.run(0.5); const said = [], send = WebSocket.prototype.send; WebSocket.prototype.send = function (s) { said.push(s); send.call(this, s); }; H.run(60); assert.deepEqual([...new Set(said)], ['{"t":"p"}']); assert.ok(said.length <= 13, String(said.length)); WebSocket.prototype.send = send; H.run(540); const B = H.phone('Malik'); B.typed('code', A.F.s.code); B.join(); H.run(0.5); assert.ok(A.F.s.match && B.F.s.match); A.ready(); B.ready(); assert.ok(H.run(2, () => H.room(A.F.s.code).state === 'playing'));
});
