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
  const log = [], T = Object.assign(new Thumbs((c) => log.push({ ...c, at: T.now })), { vee: false }, more); T.lay(w, h); T.knobs = knobs(w, h, edge, { flip: T.flip }); T.shown = { guard: true, dodge: true, deed: '' }; const R = rest(w, h, edge);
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
/** What was asked for, one line for each order. order: as they came, else sorted. */
function said(log, order) { const out = log.filter((c) => !['move', 'guard', 'empty'].includes(c.k)).map((c) => [c.k, c.type, c.side, c.dir].filter((v) => v !== undefined && v !== '').join(' ')); return order ? out : out.sort(); }

const p = (q) => [q.x, q.y];
/** What the thumb that walks can be doing for the time that the other one needs: 'left', unless the two have changed places. It waits a moment, and then it walks. */
const LEFT = {
  nothing: null, ...Object.fromEntries([[0, -40], [28, -28], [40, 0], [28, 28], [0, 40], [-28, 28], [-40, 0], [-28, -28]].map(([x, y], i) => [`walks ${i * 45}°`, { path: [[150, 0, 0], [240, x, y], [900, x, y]] }])), 'keeps the guard': { on: 'guard', path: [[900, 0, 0]], guard: true }, 'guards and walks': { on: 'guard', path: [[160, 0, 0], [280, 34, -10], [900, 34, -10]], guard: true }, 'changes its mind': { path: [[150, 0, 0], [240, -40, 0], [400, 40, 0], [900, 0, -40]] },
};
/** What a hand can ask for: how it goes, as the right one draws it, and the punch. */
const RIGHT = { tap: [[60, 0, 0]], hook: [[80, -60, 6]], uppercut: [[80, 3, -62]], 'long uppercut': [[140, 14, -160]], 'body blow': [[80, 2, 56]], 'body blow, leaning': [[90, 26, 50]], 'hook from far': [[70, 44, 0], [200, -60, 0]] };
const PUNCH = { tap: 'straight', hook: 'hook', uppercut: 'upper', 'long uppercut': 'upper', 'body blow': 'body', 'body blow, leaning': 'body', 'hook from far': 'hook' }, as = (path, side) => (side === 'R' ? path : path.map(([t, x, y]) => [t, -x, y]));

test('every punch of one thumb is the same whatever the one that walks is doing, and whichever of the two came first', () => {
  let n = 0; const bad = [];
  for (const [i, scr] of SCREENS.entries()) for (const flip of [false, true]) for (const vee of [false, true]) { // vee, full: a special move is possible, and the glass listens for its gesture too
    const more = { flip, vee, full: (i + flip) % 2 === 1 }, side = flip ? 'L' : 'R';
    for (const [l, L] of Object.entries(LEFT)) for (const [r, path] of Object.entries(RIGHT)) for (const t0 of L ? [-60, 0, 30, 130, 300, 780] : [0]) { // the right one before, together, after, and while the left one leaves
      const g = glass(scr, more), left = L ? [finger(1, p(g.at[L.on || 'left']), L.path, 100)] : []; play(g, [...left, finger(2, p(g.at.right), as(path, side), 100 + t0)]); n++;
      if (String(said(g.log)) !== `punch ${PUNCH[r]} ${side}`) bad.push(`${scr[0]}${flip ? ' flipped' : ''}: left ${l}, right ${r}, ${t0} ms: ${said(g.log)}`);
      if (L?.guard) { const G = g.log.filter((c) => c.k === 'guard').map((c) => !!c.on); assert.deepEqual(G, [true, false], `${l} with ${r} at ${t0}: the guard goes up once and comes down once`); }
      const w = g.log.filter((c) => c.k === 'move').pop(); if (L && l !== 'keeps the guard') assert.deepEqual([w.x, w.y], [0, 0], `${l} with ${r}: the legs stop when the thumb lifts`); assert.equal(g.T.fingers.size, 0); assert.equal(g.T.line.length, 0);
    }
  }
  assert.ok(n > 6000, `${n} tried`); assert.deepEqual(bad.slice(0, 8), [], `${bad.length} of ${n}`);
});
test('both thumbs punch: every punch of the left with every punch of the right, one over the other, and they come in the order of the touches', () => {
  let n = 0; const bad = [];
  for (const [i, scr] of SCREENS.entries()) for (const [a, pa] of Object.entries(RIGHT)) for (const [b, pb] of Object.entries(RIGHT)) for (const gap of [16, 40, 90, 130, 200, 320]) for (const first of ['L', 'R']) {
    const g = glass(scr, { full: i % 2 === 1 }), second = first === 'L' ? 'R' : 'L', at = { L: p(g.at.left), R: p(g.at.right) }; play(g, [finger(1, at[first], as(pa, first), 0), finger(2, at[second], as(pb, second), gap)]); n++;
    const got = said(g.log, true), want = [`punch ${PUNCH[a]} ${first}`, `punch ${PUNCH[b]} ${second}`]; if (String(a === 'hook from far' ? [...got].sort() : got) !== String(a === 'hook from far' ? want.sort() : want)) bad.push(`${scr[0]}: ${first} ${a}, ${second} ${b} after ${gap}: ${got}`); // the arm that winds up first is not waited for
  }
  assert.ok(n > 2000); assert.deepEqual(bad.slice(0, 8), [], `${bad.length} of ${n}`);
});
test('the dodge button, alone and with an answer drawn from it, while the other thumb walks or guards', () => {
  for (const scr of SCREENS) for (const flip of [false, true]) for (const [l, L] of Object.entries(LEFT)) for (const [r, path, want] of [['touch', [[50, 0, 0]], []], ['touch and uppercut', [[40, 0, 0], [200, 0, 0], [270, 0, -60]], ['upper']], ['touch and hook', [[30, 0, 0], [110, -64, 4]], ['hook']], ['touch and body blow', [[40, 0, 0], [110, 2, 40]], ['body']]]) for (const t0 of [-40, 0, 200, 600]) {
    const g = glass(scr, { flip }), side = flip ? 'L' : 'R', left = L ? [finger(1, p(g.at[L.on || 'left']), L.path, 100)] : []; play(g, [...left, finger(2, p(g.at.dodge), as(path, side), 100 + t0)]); assert.deepEqual(said(g.log), ['dash', ...want.map((t) => `punch ${t} ${side}`)], `${scr[0]}, ${l}, ${r} at ${t0}`);
  }
});
test('a swipe from the guard button, with every punch of the other hand', () => {
  for (const scr of SCREENS) for (const [l, dx, dy] of [['upper', 4, -60], ['hook', 60, 4], ['body', 0, 44]]) for (const [r, path] of Object.entries(RIGHT)) for (const t0 of [-150, -50, 24, 90, 200]) { const g = glass(scr); play(g, [finger(1, p(g.at.guard), [[80, dx, dy]], 200), finger(2, p(g.at.right), path, 200 + t0)]); assert.deepEqual(said(g.log), [`punch ${l} L`, `punch ${PUNCH[r]} R`].sort(), `${scr[0]} ${l} with ${r} at ${t0}`); assert.ok(!g.T.on); }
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
  for (const [r, path] of Object.entries(RIGHT)) { if (r === 'tap') continue; const g = deed(); play(g, [finger(2, p(g.at.deed), path)]); assert.deepEqual(said(g.log), [`punch ${PUNCH[r]} R`], r); }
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
    if (now > leftFree && rnd() < 0.05) { const w = one(['walk', 'guard', 'fling', 'near', 'tap']), ms = 150 + rnd() * 700, a = rnd() * 6.28; ev.push(...finger(++n * 10 + 1, p(w === 'guard' ? g.at.guard : g.at.left), w === 'walk' ? [[140, 0, 0], [220, 40 * Math.cos(a), 40 * Math.sin(a)], [220 + ms, 40 * Math.cos(a), 40 * Math.sin(a)]] : w === 'near' ? [[140, 0, 0], [220, 0, -44], [220 + ms, 0, -44]] : w === 'guard' ? [[ms, 3, 0]] : w === 'tap' ? [[60, 1, 1]] : [[70, rnd() < 0.5 ? 62 : -62, 2]], now)); leftFree = now + (w === 'fling' || w === 'tap' ? 80 : ms + 220) + 30; }
    const w = m.phase === 'fight' ? m.offers(m.p, offered ? 0.15 : 0) : null, k = w ? w.k + w.id : ''; if (k !== offered) { offered = k; if (k) out.offers[k] = (out.offers[k] || 0) + 1; } g.T.offer(k, now); g.T.full = m.ripe();
    if (now > rightFree && rnd() < 0.09) { const seen = k && now - g.T.came.t > 250; const c = seen ? 'deed' : one(['tap', 'tap', 'hook', 'uppercut', 'long uppercut', 'body blow', 'dodge', 'dodge']); const at = c === 'deed' ? g.T.third : c === 'dodge' ? g.at.dodge : g.at.right, path = c === 'deed' || c === 'dodge' ? [[50, 1, 1]] : RIGHT[c]; ev.push(...finger(++n * 10 + 2, p(at), path, now)); rightFree = now + path.at(-1)[0] + 60 + rnd() * 160; }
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
