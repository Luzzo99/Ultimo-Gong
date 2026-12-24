// Two thumbs at once. Everything the left one can be doing, with everything the right one can ask for, begun in every order: nothing gets lost, doubled or
// taken for something else. Then the button that comes and goes: when it is there, what a touch on it says, and which touches it leaves alone.
// Run: node --test tests/dual.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, Match, playerSpec } from '../web/src/sim.js';
import { foe } from '../web/src/roster.js';
import { COST, MOVES } from '../web/src/specials.js';
import { obey } from '../web/src/spar.js';
import { knobs, rest, Thumbs } from '../web/src/thumbs.js';
import { Haptics } from '../web/src/haptics.js';

const SCREENS = [['iPhone', 390, 844, { bottom: 34, top: 59 }], ['lying down', 844, 390, { bottom: 21, right: 59, left: 59 }], ['small', 320, 568, {}], ['iPad', 1180, 820, { bottom: 20 }]];
function glass([, w, h, edge] = SCREENS[0], more = {}) {
  const log = [], T = Object.assign(new Thumbs((c) => log.push({ ...c, at: T.now })), { twin: false }, more); T.lay(w, h); T.knobs = knobs(w, h, edge, { flip: T.flip }); T.shown = { guard: true, dodge: true, deed: '' }; const R = rest(w, h, edge);
  return { T, log, at: { ...(T.flip ? { left: R.right, right: R.left } : R), ...T.knobs } };
}
/** One finger as a list of moments: [ms, kind, x, y]. from: the place on the glass; path: [ms, dx, dy] from there; it lifts at the end. */
const finger = (id, [x, y], path, t0 = 0) => { const out = [[t0, 'down', x, y, id]]; let px = 0, py = 0, pt = 0; for (const [t, dx, dy] of path) { const n = Math.max(1, Math.round((t - pt) / 8)); for (let i = 1; i <= n; i++) out.push([t0 + pt + ((t - pt) * i) / n, 'move', x + px + ((dx - px) * i) / n, y + py + ((dy - py) * i) / n, id]); px = dx; py = dy; pt = t; } out.push([t0 + pt + 1, 'up', 0, 0, id]); return out; };
/** Plays fingers on the glass, all together, with a frame every 8 ms. each(t): once a frame. */
function play(g, fingers, { each, tail = 400, start = 1000 } = {}) {
  const ev = fingers.flat().sort((a, b) => a[0] - b[0]), end = ev.at(-1)[0] + tail; let i = 0;
  for (let t = 0; t <= end; t += 8) { while (i < ev.length && ev[i][0] <= t) { const [at, k, x, y, id] = ev[i++]; g.T[k](id, ...(k === 'up' ? [start + at] : [x, y, start + at])); } g.T.tick(start + t); if (each) each(start + t); }
  return g;
}
/** What was asked for, one line for each gesture: a punch that turned into another one while the thumb was going counts for what it became. */
function said(log) { const out = [], by = new Map(); for (const c of log) { if (c.k === 'move' || c.k === 'guard') continue; const w = [c.k, c.type, c.side, c.dir, c.power].filter((v) => v !== undefined && v !== '').join(' '), key = c.k === 'punch' && c.g !== undefined ? 'g' + c.g : ''; if (key && by.has(key)) out[by.get(key)] = w; else { if (key) by.set(key, out.length); out.push(w); } } return out.sort(); }

const p = (q) => [q.x, q.y];
/** What the left thumb can be doing for the time that a right one needs. */
const LEFT = {
  nothing: null, ...Object.fromEntries([[0, -40], [28, -28], [40, 0], [28, 28], [0, 40], [-28, 28], [-40, 0], [-28, -28]].map(([x, y], i) => [`walks ${i * 45}°`, { path: [[90, x, y], [900, x, y]] }])), 'keeps the guard': { on: 'guard', path: [[900, 0, 0]], guard: true }, 'guards and walks': { on: 'guard', path: [[120, 0, 0], [240, 34, -10], [900, 34, -10]], guard: true }, 'changes its mind': { path: [[90, -40, 0], [400, 40, 0], [900, 0, -40]] },
};
/** What the right one can ask for: where, how it goes, and what has to be said. */
const RIGHT = {
  jab: [[60, 0, 0]], straight: [[70, 0, -46]], 'left hook': [[80, -44, -44]], 'right hook': [[80, 44, -44]], uppercut: [[120, 3, -150]], 'body blow': [[80, 2, 56]], 'dodge left': [[70, -62, 3]], 'dodge right': [[70, 62, -3]], 'right upper': [[150, 110, -112]], 'left body': [[90, -46, 48]],
};
const alone = (scr, path, on, more) => said(play(glass(scr, more), [finger(2, p(glass(scr, more).at[on || 'right']), path)]).log);

test('every punch and every dodge of the right thumb is the same whatever the left one is doing, and whichever of the two came first', () => {
  let n = 0; const bad = [];
  for (const [i, scr] of SCREENS.entries()) for (const flip of [false, true]) { // full: a special move is possible, and the glass listens for its gesture too
    const more = { flip, full: (i + flip) % 2 === 1 }, want = Object.fromEntries(Object.entries(RIGHT).map(([k, path]) => [k, alone(scr, path, 'right', more)])); for (const k in want) assert.equal(want[k].length, 1, `${scr[0]}: ${k} is one order (${want[k]})`); assert.equal(new Set(Object.values(want).map(String)).size, Object.keys(want).length, 'ten gestures, ten orders');
    for (const [l, L] of Object.entries(LEFT)) for (const [r, path] of Object.entries(RIGHT)) for (const t0 of L ? [-60, 0, 30, 130, 300, 780] : [0]) { // the right one before, together, after, and while the left one leaves
      const g = glass(scr, more), left = L ? [finger(1, p(g.at[L.on || 'left']), L.path, 100)] : []; play(g, [...left, finger(2, p(g.at.right), path, 100 + t0)]); n++;
      if (String(said(g.log)) !== String(want[r])) bad.push(`${scr[0]}${flip ? ' flipped' : ''}: left ${l}, right ${r}, ${t0} ms: ${said(g.log)}`);
      if (L?.guard) { const G = g.log.filter((c) => c.k === 'guard').map((c) => !!c.on); assert.deepEqual(G, [true, false], `${l} with ${r} at ${t0}: the guard goes up once and comes down once`); }
      const w = g.log.filter((c) => c.k === 'move').pop(); if (L && !(L.on === 'guard' && l === 'keeps the guard')) assert.deepEqual([Math.abs(w.x ?? w.r), Math.abs(w.y ?? w.f)], [0, 0], `${l} with ${r}: the legs stop when the thumb lifts`); assert.equal(g.T.fingers.size, 0);
    }
  }
  assert.ok(n > 4000, `${n} tried`); assert.deepEqual(bad.slice(0, 8), [], `${bad.length} of ${n}`);
});
test('the dodge button, alone and with an answer drawn from it, while the left thumb walks or guards', () => {
  for (const scr of SCREENS) for (const [l, L] of Object.entries(LEFT)) for (const [r, path, extra] of [['touch', [[50, 0, 0]], []], ['touch and straight', [[40, 0, 0], [200, 0, 0], [270, 0, -60]], ['punch straight']]]) for (const t0 of [-40, 0, 200, 600]) {
    const g = glass(scr), left = L ? [finger(1, p(g.at[L.on || 'left']), L.path, 100)] : []; play(g, [...left, finger(2, p(g.at.dodge), path, 100 + t0)]); const s = said(g.log); assert.equal(s.filter((x) => x.startsWith('dash')).length, 1, `${scr[0]}, ${l}, ${r} at ${t0}: ${s}`); assert.equal(s.length, 1 + extra.length, `${l}, ${r} at ${t0}: ${s}`); if (extra.length) assert.ok(s.some((x) => x.startsWith(extra[0])), `${l}: ${s}`);
  }
});
test('a left thumb thrown aside is one dodge, and the punch drawn at the same time is still there', () => {
  for (const scr of SCREENS) for (const [d, dx, dy] of [['left', -62, 4], ['right', 62, -4]]) for (const [r, path] of Object.entries(RIGHT)) { if (r.startsWith('dodge')) continue; for (const t0 of [-50, 0, 40, 90]) { const g = glass(scr), s = said(play(g, [finger(1, p(g.at.left), [[70, dx, dy]], 100), finger(2, p(g.at.right), path, 100 + t0)]).log); assert.equal(s.length, 2, `${scr[0]} ${d} with ${r} at ${t0}: ${s}`); assert.equal(s.filter((x) => x.startsWith('punch')).length, 1); } }
});

// ---- the button that comes and goes ----------------------------------------------------------------------------------------
test('it has its own place on every screen: clear of the dodge, of the thumb at rest and of the strip of the camera', () => {
  for (const [name, w, h, e] of [...SCREENS, ['small lying down', 568, 320, {}], ['large', 430, 932, { bottom: 34, top: 59 }], ['iPad', 820, 1180, { bottom: 20 }]]) for (const size of [0.8, 1, 1.35]) for (const flip of [false, true]) {
    const K = knobs(w, h, e, { size, flip }), R = rest(w, h, e), r = flip ? { x: w - R.right.x, y: R.right.y } : R.right, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), say = `${name} ${size}${flip ? ' flipped' : ''}`;
    for (const q of [K.deed, K.last]) { assert.ok(q.x - q.r >= (e.left || 0) + 8 && q.x + q.r <= w - (e.right || 0) - 8, `${say}: inside`); assert.ok(q.y - q.r > h * 0.25, `${say}: under the strip of the camera`); assert.ok(d(q, K.dodge) > q.r + K.dodge.r + 6, `${say}: apart from the dodge`); assert.ok(q.r >= 27, `${say}: large enough`); }
    if (Math.abs((e.left || 0) - (e.right || 0)) < 1) { assert.ok(d(K.deed, r) > K.deed.r * 1.22, `${say}: a jab from where the thumb rests is a jab (${(d(K.deed, r) / K.deed.r).toFixed(2)})`); if (size <= 1) assert.ok(d(K.last, r) > K.last.r * 1.22, `${say}: with the large one too`); }
    assert.equal(K.deed.x > w / 2, !flip); assert.ok(K.last.r > K.deed.r);
  }
});
const deed = (o = {}) => { const g = glass(o.scr); g.T.offer('moverisacca', 1000 - (o.seen ?? 500)); return g; };
test('touched, it asks for the special move once: when the thumb lifts, or as soon as it is clear that it stays', () => {
  for (const scr of SCREENS) for (const ms of [16, 50, 120, 900]) for (const [l, L] of Object.entries(LEFT)) { const g = deed({ scr }); play(g, [...(L ? [finger(1, p(g.at[L.on || 'left']), L.path, 0)] : []), finger(2, p(g.at.deed), [[ms, 2, 1]], 40)]); assert.deepEqual(said(g.log), ['special'], `${scr[0]}, left ${l}, ${ms} ms`); assert.ok(g.log.find((c) => c.k === 'special').at - 1040 <= 60, 'at once'); if (!L?.guard) assert.ok(!g.log.some((c) => c.k === 'guard' && c.on), `a thumb left there is not a guard (${l})`); }
});
test('where there is nothing to offer it is glass like the rest, and so it is for a gesture that only begins there', () => {
  for (const scr of SCREENS) { const g = glass(scr); play(g, [finger(2, p(g.at.deed), [[50, 0, 0]])]); assert.equal(said(g.log)[0]?.split(' ')[0], 'punch'); }
  for (const [r, path] of Object.entries(RIGHT)) { if (r === 'jab') continue; const g = deed(); play(g, [finger(2, p(g.at.deed), path.map(([t, x, y]) => [Math.min(t, 80), x, y]))]); assert.deepEqual(said(g.log), alone(SCREENS[0], path), r); }
});
test('a touch that began before anybody could have seen it is the jab it was meant to be; and so are the touches of a thumb that was already jabbing there', () => {
  const g = deed({ seen: 40 }); play(g, [finger(2, p(g.at.deed), [[40, 0, 0]])]); assert.equal(said(g.log)[0].split(' ')[0], 'punch');
  const b = glass(), at = p(b.at.deed); let shown = 0; play(b, [0, 150, 300, 450, 600, 750].map((t, i) => finger(10 + i, at, [[40, 0, 0]], t)), { each: (t) => { if (!shown && t >= 1200) { shown = t; b.T.offer('moverisacca', t); } } }); const k = b.log.filter((c) => c.k === 'punch' || c.k === 'special'); assert.deepEqual(k.map((c) => c.k), ['punch', 'punch', 'punch', 'punch', 'punch', 'special'], 'he sees it, and then it is the button');
  const c = glass(); play(c, [finger(9, p(c.at.right), [[40, 0, 0]], 0), finger(10, p(c.at.deed), [[40, 0, 0]], 300)], { each: (t) => { if (t >= 1150) c.T.offer('moverisacca', 1150); } }); assert.deepEqual(said(c.log).map((x) => x.split(' ')[0]), ['punch', 'special'], 'whoever comes from somewhere else has seen it');
  const d = glass(), q = p(d.at.deed); play(d, [finger(9, q, [[70, -44, -44]], 0), finger(10, q, [[40, 0, 0]], 430)], { each: (t) => { if (t >= 1150) d.T.offer('moverisacca', 1150); } }); assert.deepEqual(said(d.log).map((x) => x.split(' ')[0]), ['punch', 'special'], 'whoever was drawing there and now only touches is heard sooner');
});
test('another thing in its place is another button; gone, it is glass', () => {
  const g = deed(); g.T.offer('finishgong', 995); play(g, [finger(2, p(g.at.last), [[30, 0, 0]])]); assert.equal(said(g.log)[0].split(' ')[0], 'punch', 'he was going to touch the other one'); const h = deed(); h.T.offer(''); play(h, [finger(2, p(h.at.deed), [[30, 0, 0]])]); assert.equal(said(h.log)[0].split(' ')[0], 'punch');
});
test('the two buttons and the third together: between two that touch, the nearer one', () => {
  for (const scr of SCREENS) { const g = deed({ scr }); for (const k of ['guard', 'dodge', 'deed']) assert.equal(g.T.over(...p(g.at[k])), k); const a = g.at.dodge, b = g.at.deed; let was = 'dodge', turns = 0; for (let i = 0; i <= 40; i++) { const o = g.T.over(a.x + ((b.x - a.x) * i) / 40, a.y + ((b.y - a.y) * i) / 40); if (o !== was) { turns++; was = o; } } assert.equal(was, 'deed'); assert.ok(turns <= 2); }
});

// ---- in a real fight -------------------------------------------------------------------------------------------------------
/** Somebody with two thumbs, quick and careless, against a real opponent: what he touches goes through the glass, as on a phone. */
function brawl(seed, id = 'metronomo') {
  let s = seed * 7919 + 1; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), one = (a) => a[Math.floor(rnd() * a.length)];
  const m = new Match({ player: { ...playerSpec({ power: 8, speed: 8, wind: 8, chin: 8 }), moves: Object.keys(MOVES), finish: 'gong' }, foe: structuredClone(foe(id)), seed, ease: 0.5 }), g = glass(one(SCREENS)), out = { touched: 0, done: 0, lost: [], offers: {}, m, wrong: 0 }; m.start(); let told = 0, now = 1000, ev = [], n = 0, wait = null, offered = '', leftFree = 0, rightFree = 0;
  for (let i = 0; i < 100 / DT && m.phase !== 'over'; i++) {
    now += DT * 1000; if (m.phase === 'break') { if (m.nextRound) m.nextRound(); } if (m.phase !== 'fight' && m.phase !== 'count') { m.step(); m.drain(); if (m.phase === 'fight') continue; if (m.phase === 'break' || m.phase === 'over') break; continue; }
    if (now > leftFree && rnd() < 0.05) { const w = one(['walk', 'guard', 'fling', 'near']), ms = 150 + rnd() * 700, a = rnd() * 6.28; ev.push(...finger(++n * 10 + 1, p(w === 'guard' ? g.at.guard : g.at.left), w === 'walk' ? [[80, 40 * Math.cos(a), 40 * Math.sin(a)], [ms, 40 * Math.cos(a), 40 * Math.sin(a)]] : w === 'near' ? [[80, 0, -44], [ms, 0, -44]] : w === 'guard' ? [[ms, 3, 0]] : [[70, rnd() < 0.5 ? 62 : -62, 2]], now)); leftFree = now + (w === 'fling' ? 80 : ms) + 30; }
    const w = m.phase === 'fight' ? m.offers(m.p, offered ? 0.15 : 0) : null, k = w ? w.k + w.id : ''; if (k !== offered) { offered = k; if (k) out.offers[k] = (out.offers[k] || 0) + 1; } g.T.offer(k, now); g.T.full = m.ripe();
    if (now > rightFree && rnd() < 0.09) { const seen = k && now - g.T.came.t > 250; const c = seen ? 'deed' : one(['jab', 'jab', 'straight', 'left hook', 'right hook', 'uppercut', 'body blow', 'dodge']); const at = c === 'deed' ? g.T.third : c === 'dodge' ? g.at.dodge : g.at.right, path = c === 'deed' || c === 'dodge' ? [[50, 1, 1]] : RIGHT[c]; ev.push(...finger(++n * 10 + 2, p(at), path, now)); rightFree = now + path.at(-1)[0] + 60 + rnd() * 160; }
    ev.sort((a, b) => a[0] - b[0]); while (ev.length && ev[0][0] <= now) { const [t, kind, x, y, f] = ev.shift(); g.T[kind](f, ...(kind === 'up' ? [t] : [x, y, t])); } g.T.tick(now);
    while (told < g.log.length) { const c = g.log[told++]; if (c.k === 'special') { if (m.p.act?.k === 'special') { m.tap('R'); continue; } out.touched++; wait = { t: now, k: offered }; } obey(m, c); }
    m.step(); for (const e of m.drain()) { if (wait && e.who === 'p' && ((e.ev === 'punch' && e.move) || e.ev === 'finisher' || e.ev === 'special')) { out.done++; wait = null; } else if (wait && e.ev === 'nospecial') { out.lost.push(`${wait.k} ${e.why}`); wait = null; } }
    if (wait && now - wait.t > 700) { out.lost.push(`${wait.k} nothing`); wait = null; }
    for (const b of [m.p, m.f]) for (const x of ['x', 'z', 'hp', 'st', 'grit', 'stun', 'bal']) assert.ok(Number.isFinite(b[x]), `${x} at ${i}`); assert.ok(m.p.grit >= 0 && m.p.grit <= 100);
    if (!g.T.fingers.size && m.p.guardOn && ++out.wrong > 2) assert.fail('a guard that nobody holds'); if (!m.p.guardOn) out.wrong = 0;
  }
  return out;
}
test('in a fight with two careless thumbs, a touch on the button does what the button said', () => {
  const R = []; for (let i = 1; i <= 32; i++) R.push(brawl(i, ['metronomo', 'gru', 'tamburo', 'bullone'][i % 4])); const touched = R.reduce((a, r) => a + r.touched, 0), done = R.reduce((a, r) => a + r.done, 0), lost = R.flatMap((r) => r.lost), kinds = new Set(R.flatMap((r) => Object.keys(r.offers)));
  assert.ok(touched >= 60, `${touched} touches`); assert.ok(done / touched > 0.93, `${done} of ${touched}: ${lost.join(', ')}`); assert.ok(kinds.size >= 5, [...kinds].join());
});
test('what is offered can be done: at the moment it is shown the order is always taken', () => {
  let n = 0; for (let i = 1; i <= 6; i++) { const m = new Match({ player: { ...playerSpec({ power: 6, speed: 6, wind: 6, chin: 6 }), moves: Object.keys(MOVES), finish: 'gong' }, foe: structuredClone(foe('gru')), seed: i, ease: 0.5 }); m.start(); for (let j = 0; j < 60 / DT && m.phase === 'fight'; j++) { if (j % 40 === 0) m.punch(['straight', 'hook', 'body', 'upper'][(j / 40) % 4], (j / 40) % 2 ? 'L' : 'R'); if (j % 170 === 90) m.evade(j % 340 === 90 ? 1 : -1); const w = m.offers(); if (w) { n++; assert.ok(m.able(m.p) && m.p.stun <= 0 && (w.k !== 'move' || m.p.grit >= COST) && m.gap < 2.9, `${w.id} at ${m.gap}`); const l = m.left(w); assert.ok(l >= 0 && l <= 1); } m.step(); m.drain(); } } assert.ok(n > 100, String(n));
});

test('the phone that is felt: a pattern where the browser has one, a tap where the system gives it, nothing and no error elsewhere', () => {
  const asked = [], a = new Haptics({ vibrate: (x) => { asked.push(x); return true; } }, null); for (const k of ['light', 'medium', 'heavy', 'success', 'error']) assert.ok(a.play(k)); assert.equal(asked.length, 5); assert.ok(Array.isArray(asked[3])); assert.equal(new Haptics({ vibrate() { throw new Error('not allowed'); } }, null).play('light'), false);
  assert.equal(new Haptics({}, null).way, ''); assert.equal(new Haptics({}, null).play('heavy'), false);
  let taps = 0; const el = () => ({ style: {}, setAttribute() {}, append() {}, addEventListener() {}, click() { taps++; } }), was = globalThis.HTMLInputElement; globalThis.HTMLInputElement = class { get switch() { return true; } }; try { const h = new Haptics({}, { createElement: el, head: { append() {} } }); assert.equal(h.way, 'switch'); assert.ok(h.play('light')); assert.equal(h.play('light'), false, 'two taps in the same instant are one'); assert.equal(taps, 1); } finally { if (was) globalThis.HTMLInputElement = was; else delete globalThis.HTMLInputElement; }
});
