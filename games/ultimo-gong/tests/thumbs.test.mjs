// What the hands say: the legs under the left thumb, every gesture of the right one. Played with numbers, no page.
// Run: node --test tests/thumbs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMBOS, Match, playerSpec, rng } from '../web/src/sim.js';
import { obey } from '../web/src/spar.js';
import { foe } from '../web/src/roster.js';
const { DOES, rest, SIGNS: USUAL, SWEEPS, Thumbs, way } = await import('../web/src/thumbs.js');

const SCREENS = [['iPhone', 390, 844, { bottom: 34 }], ['iPhone lying down', 844, 390, { bottom: 21, right: 47, left: 47 }], ['small', 320, 568, {}], ['small lying down', 568, 320, {}], ['large', 430, 932, { bottom: 34 }], ['iPad', 820, 1180, { bottom: 20 }], ['iPad lying down', 1180, 820, { bottom: 20 }]];
/** A hand: commands heard in `log`; time goes on in frames of 8 ms. */
function hand(w = 390, h = 844, inset = { bottom: 34 }, o2 = {}) {
  const log = [], T = Object.assign(new Thumbs((c) => log.push(c)), o2), at = rest(w, h, inset); T.lay(w, h);
  const o = { T, log, at, t: 1000, id: 0,
    down(x, y) { const id = ++o.id; T.down(id, x, y, o.t); return { id, x, y }; },
    on(b = 'right', dx = 0, dy = 0) { return o.down(at[b].x + dx, at[b].y + dy); },
    /** Moves at an even speed; bend: how far the path swells to its left, like the arc of a thumb; shake: pixels of noise. */
    go(f, dx, dy, ms, { bend = 0, shake = 0, r = Math.random } = {}) { const n = Math.max(1, Math.round(ms / 8)), x = f.x, y = f.y, l = Math.hypot(dx, dy) || 1; for (let i = 1; i <= n; i++) { o.t += ms / n; const k = i / n, b = bend * 4 * k * (1 - k); f.x = x + dx * k + (dy / l) * b + (r() - 0.5) * shake; f.y = y + dy * k - (dx / l) * b + (r() - 0.5) * shake; T.move(f.id, f.x, f.y, o.t); T.tick(o.t); } },
    wait(ms) { for (let i = 0; i < ms / 8; i++) { o.t += 8; T.tick(o.t); } },
    up(f) { T.up(f.id, o.t); },
    /** One whole gesture. */
    flick(dx, dy, ms = 80, more) { const f = o.on(); o.t += 8; o.go(f, dx, dy, ms, more); o.up(f); o.wait(320); return o.acts(); },
    /** What was asked for, one line each. A gesture that has turned out to be something else counts for what it is in the end. */
    acts: () => { const out = []; for (const c of log) { if (['guard', 'move'].includes(c.k)) continue; if (c.swap) { const i = out.findLastIndex((x) => x.g === c.g); if (i >= 0) out.splice(i, 1); } out.push(c); } return out.map((c) => [c.k, c.type, c.side, c.dir].filter((v) => v !== undefined && v !== '').join(' ')); },
    last: (k) => log.filter((c) => c.k === k).pop(), said: (k) => log.filter((c) => c.k === k) };
  return o;
}
const polar = (deg, l) => [Math.cos((deg * Math.PI) / 180) * l, -Math.sin((deg * Math.PI) / 180) * l];
const SIGNS = [['jab', 0, 0, 'punch straight L'], ['straight', 0, -56, 'punch straight R'], ['left hook', -44, -44, 'punch hook L'], ['right hook', 44, -44, 'punch hook R'], ['uppercut', 0, -175, 'punch upper'], ['dodge left', -60, 0, 'dodge -1'], ['dodge right', 60, 0, 'dodge 1'], ['body', 0, 50, 'punch body'], ['body, left hand', -40, 48, 'punch body L'], ['body, right hand', 40, 48, 'punch body R'],
  ['left uppercut', -125, -125, 'punch upper L'], ['right uppercut', 125, -125, 'punch upper R']];
const SIX = ['punch straight L', 'punch straight R', 'punch hook L', 'punch hook R', 'punch upper L', 'punch upper R'];

test('every gesture is what it looks like, on every screen, slow or fast', () => {
  for (const early of [false, true]) for (const [name, w, h, inset] of SCREENS) for (const [what, dx, dy, want] of SIGNS) for (const ms of [40, 80, 120, 170, 260]) { if ((h < 330 && dy < -150) || (what === 'jab' && ms > 200)) continue; assert.deepEqual(hand(w, h, inset, { early }).flick(dx, dy, ms), [want], `${what} in ${ms} ms on ${name}${early ? ', starting at once' : ''}`); }
  assert.deepEqual(hand(568, 320, {}).flick(0, -130, 110), ['punch upper'], 'where there is less room, less is enough');
});

test('six punches, six different signs: none of them can be taken for another', () => {
  const made = new Set(); for (const [what, dx, dy, want] of SIGNS) if (SIX.includes(want)) { for (const early of [false, true]) for (const south of [false, true]) { const got = hand(390, 844, {}, { early, south }).flick(dx, dy, 90), lead = south ? 'R' : 'L', rear = south ? 'L' : 'R'; assert.deepEqual(got, [what === 'jab' ? `punch straight ${lead}` : what === 'straight' ? `punch straight ${rear}` : want], `${what}, south ${south}`); } made.add(want); }
  assert.deepEqual([...made].sort(), [...SIX].sort());
  // The uppercut takes the hand of the side it slants to; straight up, the rules choose.
  for (const [deg, want] of [[135, 'punch upper L'], [128, 'punch upper L'], [90, 'punch upper'], [100, 'punch upper'], [75, 'punch upper'], [45, 'punch upper R'], [52, 'punch upper R']]) for (const ms of [70, 140, 300]) assert.deepEqual(hand().flick(...polar(deg, 170), ms), [want], `${deg}° in ${ms} ms`);
  for (const i of [0, 1, 2]) for (const [deg, short, long] of [[135, 'punch hook L', 'punch upper L'], [45, 'punch hook R', 'punch upper R']]) { const o = () => hand(390, 844, {}, { sweep: i }); assert.deepEqual(o().flick(...polar(deg, SWEEPS[i] - 14), 110), [short]); assert.deepEqual(o().flick(...polar(deg, SWEEPS[i] + 10), 130), [long]); }
});

test('a quick thumb starts its punch before the flick is over; what the flick turns out to be takes its place', () => {
  const start = (dx, dy, ms, early) => { const o = hand(390, 844, {}, { early }), f = o.on(), t0 = o.t; let at = -1; const n = Math.round(ms / 8); for (let i = 1; i <= n; i++) { o.t += 8; o.T.move(f.id, f.x + (dx * i) / n, f.y + (dy * i) / n, o.t); o.T.tick(o.t); if (at < 0 && o.said('punch').length) at = o.t - t0; } o.t += 8; o.up(f); if (at < 0 && o.said('punch').length) at = o.t - t0; o.wait(300); return { at, o }; };
  for (const [what, dx, dy] of [['straight', 0, -64], ['hook', -48, -48]]) {
    const was = start(dx, dy, 80, false), now = start(dx, dy, 80, true); assert.ok(now.at <= was.at - 16, `${what}: ${now.at} ms against ${was.at}`); assert.equal(now.o.said('punch').length, 1); assert.deepEqual(now.o.acts(), was.o.acts());
    assert.deepEqual(start(dx, dy, 300, true).o.said('punch').length, 1, 'a slow thumb says it once, at its end');
  }
  // Long: it had begun as a straight, and becomes the uppercut of the same gesture.
  const up = start(0, -170, 96, true), said = up.o.said('punch'); assert.deepEqual(said.map((c) => [c.type, !!c.swap, c.g === said[0].g]), [['straight', false, true], ['upper', true, true]]); assert.deepEqual(up.o.acts(), ['punch upper']);
  const left = start(-125, -125, 96, true); assert.deepEqual(left.o.said('punch').map((c) => `${c.type} ${c.side}${c.swap ? ' swap' : ''}`), ['hook L', 'upper L swap']);
  // A flick that bends: the end says what it was.
  const o = hand(390, 844, {}, { early: true }), f = o.on(); o.go(f, 0, -40, 32); o.go(f, -62, -8, 40); o.up(f); o.wait(200); assert.deepEqual(o.acts(), ['punch hook L']); assert.ok(o.said('punch').length <= 2);
  // In the rules: one gesture, one punch thrown.
  const quiet = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], hp: 5000, guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }, m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: quiet, seed: 4, size: { p: 1, f: 1 } }), h = hand(390, 844, {}, { early: true }); m.start(); m.stand(1.2); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain();
  let told = 0; const ev = [], live = (ms) => { for (let i = 0; i < ms / 8; i++) { h.t += 8; h.T.tick(h.t); while (told < h.log.length) obey(m, h.log[told++]); m.step(); ev.push(...m.drain()); } }, k = h.on(); for (let i = 1; i <= 12; i++) { h.T.move(k.id, k.x, k.y - 14 * i, h.t); live(8); } h.up(k); live(700);
  assert.deepEqual(ev.filter((e) => e.ev === 'hit').map((e) => e.type), ['upper']); assert.equal(m.p.stat.thrown, 1); assert.equal(m.p.stat.landed, 1);
});

test('south paws: the jab is the hand in front, whichever it is; hooks stay on their side', () => {
  const s = () => hand(390, 844, {}, { south: true }); assert.deepEqual(s().flick(0, 0), ['punch straight R']); assert.deepEqual(s().flick(0, -56), ['punch straight L']); assert.deepEqual(s().flick(-44, -44), ['punch hook L']);
});

test('nothing to aim at: a gesture is the same wherever it is made on the right half', () => {
  for (const [name, w, h] of SCREENS) for (let x = w / 2 + 4; x < w - 4; x += 40) for (let y = h * 0.3; y < h - 8; y += 60) for (const [what, dx, dy, want] of SIGNS) { if (what === 'uppercut') continue; const o = hand(w, h), f = o.down(x, y); o.go(f, dx * 0.8, dy * 0.8, 70); o.up(f); o.wait(300); assert.deepEqual(o.acts(), [want], `${what} from ${Math.round(x)} ${Math.round(y)} on ${name}`); }
});

test('thumbs are not rulers: crooked, curved and shaky flicks', () => {
  const r = rng(5); let n = 0, bad = []; for (let i = 0; i < 1400; i++) {
    const [what, dx, dy, want] = SIGNS[1 + (i % 6)], tilt = (r() - 0.5) * 24, a = (Math.atan2(-dy, dx) * 180) / Math.PI + tilt, l = Math.hypot(dx, dy) * (0.85 + r() * 0.3), o = hand(), got = o.flick(...polar(a, l), 45 + r() * 90, { bend: (r() - 0.35) * l * 0.18, shake: 3, r });
    n++; if (got.length !== 1 || got[0] !== want) bad.push(`${what} ${tilt.toFixed(0)}°: ${got}`);
  }
  assert.ok(bad.length < n * 0.03, `${bad.length} of ${n}: ${bad.slice(0, 12).join(' | ')}`); assert.ok(!bad.some((b) => b.startsWith('dodge') && /punch (straight|upper|hook)/.test(b) && Math.abs(parseFloat(b.split(' ')[2])) < 8), bad.join(' | '));
  for (const a of [0, 12, 20, -25, 180, 165, 160, 205]) assert.equal(way(...polar(a, 50)).k, Math.abs(a) < 90 ? 'right' : 'left', `${a}°`); // dodges have the most room
});

test('how soon: a dodge leaves while the thumb is still going, a jab when it lifts, a guard after a moment', () => {
  const d = hand(), f = d.on(); d.go(f, 60, 0, 80); const c = d.last('dodge'); assert.ok(c); assert.ok(d.log.indexOf(c) >= 0); const e = hand(), g = e.on(); let t = 0; while (!e.last('dodge')) { e.go(g, 6, 0, 8); t += 8; } assert.ok(t <= 40, `${t} ms`);
  const k = hand(), q = k.on(); t = 0; while (!k.last('guard')) { k.wait(8); t += 8; } assert.ok(t >= 120 && t <= 144, `guard after ${t} ms`); assert.deepEqual(k.acts(), []);
  const u = hand(), z = u.on(); t = 0; while (!u.acts().length) { u.go(z, 0, -8, 8); t += 8; } assert.ok(t <= 136, `uppercut after ${t} ms`); assert.deepEqual(u.acts(), ['punch upper']); u.up(z); u.wait(300); assert.deepEqual(u.acts(), ['punch upper'], 'one gesture, one punch');
});

test('forwards and from the bottom to the top differ by how far the thumb goes, as he likes it', () => {
  for (const i of [0, 1, 2]) { const o = () => hand(390, 844, {}, { sweep: i }); assert.deepEqual(o().flick(0, -(SWEEPS[i] - 12), 110), ['punch straight R']); assert.deepEqual(o().flick(0, -(SWEEPS[i] + 8), 130), ['punch upper']); }
  const o = hand(), f = o.on(); o.go(f, 0, -60, 60); o.wait(56); assert.deepEqual(o.acts(), ['punch straight R'], 'a thumb that stops has finished, even without lifting'); o.go(f, 0, -90, 60); o.up(f); o.wait(200); assert.equal(o.acts().length, 1);
  const m = hand(390, 844, {}, { free: true }); assert.deepEqual(m.flick(0, -210, 140), ['punch straight R'], 'while it is being measured every one is a straight'); assert.ok(Math.abs(m.T.last.l - 210) < 2);
});

test('a slow tap is still a jab; a thumb that stays is a guard and never a punch', () => {
  for (const ms of [24, 60, 120, 160, 200]) { const o = hand(), f = o.on(); o.go(f, 3, -4, 16); o.wait(ms - 16); o.up(f); o.wait(300); assert.deepEqual(o.acts(), ['punch straight L'], `${ms} ms`); assert.ok(!o.last('guard') || !o.last('guard').on); }
  for (const ms of [240, 600, 2000]) { const o = hand(), f = o.on(); o.go(f, 3, 3, 40); o.wait(ms); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: false }); o.up(f); assert.equal(o.last('guard').on, false); assert.deepEqual(o.acts(), []); }
});

test('the guard: lower for the body, up again, and flicks from there without lifting', () => {
  const o = hand(), f = o.on(); o.wait(200); o.go(f, 0, 32, 60); assert.equal(o.last('guard').low, true, 'a quick drop is the low guard, not a blow'); o.wait(200); o.go(f, 0, -30, 60); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: false }); assert.deepEqual(o.acts(), []);
  const g = o.down(90, 650); o.go(g, 0, 44, 120); assert.ok(o.last('move').y < -0.9, 'stepping back behind the gloves'); assert.equal(o.last('guard').on, true); o.wait(160); o.up(g); o.wait(200);
  o.go(f, 52, 3, 64); assert.deepEqual(o.acts(), ['dodge 1']); assert.equal(o.last('guard').on, false); o.wait(400); assert.equal(o.last('guard').on, true, 'left there, it goes back to the guard'); o.go(f, 0, -56, 60); o.up(f); o.wait(100); assert.deepEqual(o.acts(), ['dodge 1', 'punch straight R']); assert.equal(o.last('guard').on, false);
  const s = hand(), k = s.on(); s.wait(200); s.go(k, 26, 10, 700); assert.deepEqual(s.acts(), [], 'a thumb that drifts is not a flick');
});

test('a thumb left on the glass: the way back is not another gesture, the next flick is', () => {
  const o = hand(), f = o.on(); o.go(f, -60, 0, 64); o.go(f, 58, 0, 90); o.wait(20); assert.deepEqual(o.acts(), ['dodge -1']); o.wait(170); o.go(f, 0, -56, 60); o.up(f); assert.deepEqual(o.acts(), ['dodge -1', 'punch straight R']);
});

test('fast hands: as many punches as touches, and a dodge with its answer in a moment', () => {
  const o = hand(); for (let i = 0; i < 8; i++) { const f = o.on('right', (i * 7) % 11 - 5, (i * 5) % 9 - 4); o.wait(48); o.up(f); o.wait(48); } assert.equal(o.acts().length, 8);
  const c = hand(), t = c.t; let f = c.on(); c.go(f, 58, 0, 64); c.up(f); c.wait(48); f = c.on(); c.go(f, 0, -54, 56); c.up(f); assert.deepEqual(c.acts(), ['dodge 1', 'punch straight R']); assert.ok(c.t - t < 190, `${c.t - t} ms`);
});

test('the left thumb: any direction, as fast as it is far, from wherever it lands', () => {
  for (const [x, y] of [[86, 660], [150, 520], [40, 760]]) for (let a = 0; a < 360; a += 30) {
    const o = hand(), f = o.down(x, y), dx = Math.cos((a * Math.PI) / 180), dy = Math.sin((a * Math.PI) / 180), far = dx < 0 ? Math.min(46, x - 4) : 46; o.go(f, dx * far, -dy * far, 260); o.wait(40); const m = o.last('move');
    assert.ok(Math.hypot(m.x, m.y) > 0.9, `${a}° from ${x}: ${JSON.stringify(m)}`); assert.ok(Math.abs(Math.atan2(m.y * dx - m.x * dy, m.x * dx + m.y * dy)) < 0.06, `${a}°: ${JSON.stringify(m)}`); o.up(f); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]); assert.deepEqual(o.acts(), []);
  }
  const o = hand(), f = o.down(90, 650); o.go(f, 0, -20, 200); const slow = o.last('move').y; assert.ok(slow > 0.25 && slow < 0.7, `half way: ${slow}`); o.go(f, 0, -70, 200); assert.ok(o.T.stick.y < 650 - 40, 'the middle follows a thumb that goes far'); o.go(f, 44, 44, 120); assert.ok(o.last('move').x > 0.6, 'and it turns at once'); o.wait(500); assert.equal(o.said('guard').length, 0, 'walking is not a guard');
});

test('the left thumb thrown aside is a dodge; pushed and kept there, it is walking', () => {
  for (const dir of [-1, 1]) { const o = hand(), f = o.down(95, 650); o.go(f, dir * 48, 6, 90); assert.ok(o.last('move').x * dir > 0.8, 'the feet are already on their way'); o.up(f); assert.deepEqual(o.acts(), [`dodge ${dir}`]); }
  const slow = hand(), f = slow.down(95, 650); slow.go(f, 48, 0, 90); slow.wait(400); slow.up(f); assert.deepEqual(slow.acts(), []); const up = hand(), g = up.down(95, 650); up.go(g, 10, -48, 90); up.up(g); assert.deepEqual(up.acts(), [], 'forwards it is a step'); const tap = hand(), k = tap.down(95, 650); tap.wait(60); tap.up(k); assert.deepEqual(tap.log, [], 'a tap there does nothing');
});

test('the left thumb thrown back and let go is the quick step back; pulled and kept there, it is walking backwards', () => {
  for (const [dx, dy, ms] of [[0, 46, 80], [8, 40, 60], [-10, 52, 140], [0, 30, 40]]) { const o = hand(), f = o.down(95, 640); o.go(f, dx, dy, ms); assert.ok(o.last('move').y < -0.5, 'the feet are already going'); o.up(f); assert.deepEqual(o.acts(), ['back'], `${dx} ${dy} in ${ms} ms`); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]); }
  const kept = hand(), f = kept.down(95, 640); kept.go(f, 0, 46, 90); kept.wait(300); kept.up(f); assert.deepEqual(kept.acts(), [], 'kept there it was a walk'); const slant = hand(), g = slant.down(95, 640); slant.go(g, 40, 40, 90); slant.up(g); assert.deepEqual(slant.acts(), [], 'neither aside nor back: nothing');
  // In the rules: a blow that was coming finds nobody there, and the straight that answers gets there.
  const quiet = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }, m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: quiet, seed: 4, size: { p: 1, f: 1 } }), o = hand(); m.start(); m.stand(1.5); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain();
  let told = 0; const ev = [], live = (ms) => { for (let i = 0; i < ms / 8; i++) { o.t += 8; o.T.tick(o.t); while (told < o.log.length) obey(m, o.log[told++]); m.step(); ev.push(...m.drain()); } };
  m.throwPunch(m.f, 'hook', 'L', { tell: 0.6 }); live(376); const k = o.down(95, 640); for (let i = 1; i <= 5; i++) { o.T.move(k.id, k.x, k.y + 9 * i, o.t); live(8); } o.up(k); const far = m.gap; live(360); const slip = ev.find((e) => e.ev === 'slip');
  assert.equal(slip?.move, 'back'); assert.equal(slip.who, 'p'); assert.ok(m.gap > far + 0.3, `${far.toFixed(2)} → ${m.gap.toFixed(2)} m`); assert.ok(!ev.some((e) => e.ev === 'hit'));
  const b = o.on(); for (let i = 1; i <= 7; i++) { o.T.move(b.id, b.x, b.y - 8 * i, o.t); live(8); } o.up(b); live(500); const hit = ev.find((e) => e.ev === 'hit'); assert.equal(hit?.who, 'f', 'the straight after the step back lands'); assert.equal(hit.tag, 'counter');
});

test('his own way: where the halves are, how far and how long, and what each sign does', () => {
  const L = hand(390, 844, {}, { flip: true }), a = L.down(300, 650); L.go(a, 0, -44, 120); assert.ok(L.last('move').y > 0.9, 'legs on the right for whoever wants them there'); const b = L.down(90, 600); L.go(b, 0, -56, 64); L.up(b); L.wait(100); assert.deepEqual(L.acts(), ['punch straight R']);
  const S = hand(390, 844, {}, { split: 0.35 }), c = S.down(170, 600); S.go(c, 60, 0, 64); S.up(c); assert.deepEqual(S.acts(), ['dodge 1'], 'a narrower half for the legs');
  for (const [reach, want] of [[30, 0.80], [42, 0.52], [56, 0.36]]) { const o = hand(390, 844, {}, { reach }), f = o.down(90, 650); o.go(f, 0, -22, 200); assert.ok(Math.abs(o.last('move').y - want) < 0.08, `reach ${reach}: ${o.last('move').y.toFixed(2)}`); }
  for (const hold of [100, 130, 170, 220]) { const o = hand(390, 844, {}, { hold }), f = o.on(); let t = 0; while (!o.last('guard')) { o.wait(8); t += 8; } assert.ok(t >= hold - 8 && t <= hold + 16, `guard after ${t} ms, asked ${hold}`); o.up(f); const q = hand(390, 844, {}, { hold }), g = q.on(); q.wait(Math.max(40, hold - 40)); q.up(g); q.wait(200); assert.deepEqual(q.acts(), ['punch straight L'], `a tap of ${hold - 40} ms`); }
  { const o = hand(390, 844, {}, { gain: 1.3 }); o.T.lay(); assert.deepEqual(o.flick(0, -74, 80), ['punch straight R']); const q = hand(390, 844, {}, { gain: 0.75 }); q.T.lay(); assert.deepEqual(q.flick(-30, -30, 70), ['punch hook L'], 'shorter flicks for whoever asks'); }
  const M = (map) => hand(390, 844, {}, { map }); assert.deepEqual(M({ down: 'back' }).flick(0, 50), ['back']); assert.deepEqual(M({ long: 'upperR' }).flick(0, -175, 120), ['punch upper R']); assert.deepEqual(M({ tap: 'cross', up: 'jab' }).flick(0, 0), ['punch straight R']); assert.deepEqual(M({ downleft: 'none' }).flick(-40, 48), []); assert.deepEqual(M({ down: 'nonsense' }).flick(0, 50), ['punch body'], 'what is not understood changes nothing');
  { const o = M({ pull: 'none' }), f = o.down(95, 640); o.go(f, 0, 46, 80); o.up(f); assert.deepEqual(o.acts(), []); }
  for (const k in USUAL) assert.ok(DOES[USUAL[k]], k);
});

test('while one thumb walks, any other finger is a hand', () => { const o = hand(), a = o.down(80, 660); o.go(a, 0, -44, 120); const b = o.down(170, 600); o.go(b, 60, 0, 64); o.up(b); assert.deepEqual(o.acts(), ['dodge 1']); assert.ok(o.last('move').y > 0.9, 'and the legs go on'); });

test('two fingers together, only when the grit is full: the signature punch', () => {
  const two = (full, gap, dx = 0) => { const o = hand(390, 844, {}, { full }), a = o.on('left'); o.wait(gap); const b = o.on('right'); if (dx) o.go(b, dx, 0, 56); o.wait(70); o.up(b); o.up(a); o.wait(300); return o.acts(); };
  assert.deepEqual(two(true, 0), ['special']); assert.deepEqual(two(true, 60), ['special']); assert.deepEqual(two(false, 0), ['punch straight L']); assert.deepEqual(two(true, 260), ['punch straight L'], 'one after the other they are two things'); assert.deepEqual(two(true, 0, 60), ['dodge 1']);
  const o = hand(390, 844, {}, { full: true }), a = o.on('left'); o.go(a, 0, -40, 100); const b = o.on('right'); o.wait(56); o.up(b); assert.deepEqual(o.acts(), ['punch straight L'], 'walking and jabbing is not it'); const q = hand(390, 844, {}, { full: true }), c = q.on('right'), d = q.on('right', -70, 0); q.wait(80); q.up(c); q.up(d); assert.deepEqual(q.acts(), ['special'], 'two fingers of the same hand will do');
});

test('the hand that a gesture does not name comes by itself, and every combination can be drawn', () => {
  const quiet = () => { const f = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], hp: 5000, guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }; return f; }, NAME = { straight: { L: [0, 0], R: [0, -56] }, hook: { L: [-44, -44], R: [44, -44] }, upper: [0, -170], body: [0, 50] };
  for (const south of [false, true]) for (const c of COMBOS) {
    const m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: quiet(), seed: 4, size: { p: 1, f: 1 }, playerSouth: south }), o = hand(390, 844, {}, { south }); m.start(); m.stand(1.25); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain(); let said = 0; const ev = [];
    const live = (ms) => { for (let i = 0; i < ms / 8; i++) { o.t += 8; o.T.tick(o.t); while (said < o.log.length) obey(m, o.log[said++]); m.step(); ev.push(...m.drain()); } };
    for (const x of c.seq) { const [type, side] = x.split(' '), s = south && type !== 'straight' ? (side === 'L' ? 'R' : 'L') : side, [dx, dy] = Array.isArray(NAME[type]) ? NAME[type] : NAME[type][s], f = o.on(); for (let i = 1; i <= 9; i++) { o.T.move(f.id, f.x + (dx * i) / 9, f.y + (dy * i) / 9, o.t); live(8); } o.up(f); live(250); } live(500);
    const thrown = ev.filter((e) => e.ev === 'punch' && e.who === 'p').map((e) => `${e.type} ${south ? (e.side === 'L' ? 'R' : 'L') : e.side}`); assert.deepEqual(thrown, c.seq, `${c.name}, south ${south}`); assert.ok(m.combosSeen[c.id], `${c.name}: ${ev.filter((e) => e.ev === 'hit').map((e) => e.combo || e.type)}`);
  }
  const m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: quiet(), seed: 1 }); m.start(); assert.equal(m.hand('upper'), 'R'); assert.equal(m.hand('body'), 'L'); Object.assign(m.p, { counter: 1, loaded: 'L' }); assert.equal(m.hand('upper'), 'L', 'after a dodge, the loaded one'); m.wish = 'R'; assert.equal(m.hand('upper'), 'R', 'in an exercise, the one that is asked for');
});

test('both hands at once, in a real fight: walk in, dodge, answer', () => {
  const f = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], guard: { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0 } }, m = new Match({ player: playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), foe: f, seed: 4, size: { p: 1, f: 1 } }), o = hand(); m.start(); m.stand(1.9); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain();
  let said = 0, ev = []; const live = (ms) => { for (let i = 0; i < ms / 8; i++) { o.t += 8; o.T.tick(o.t); while (said < o.log.length) obey(m, o.log[said++]); m.step(); ev.push(...m.drain()); } }, slide = (k, dx, dy, ms) => { const n = Math.round(ms / 8), x = k.x, y = k.y; for (let i = 1; i <= n; i++) { k.x = x + (dx * i) / n; k.y = y + (dy * i) / n; o.T.move(k.id, k.x, k.y, o.t); live(8); } };
  let a = o.down(90, 650); slide(a, 0, -46, 100); live(450); assert.ok(m.gap < 1.6, `${m.gap.toFixed(2)} m`); o.up(a); live(200);
  m.throwPunch(m.f, 'straight', 'R', { tell: 0.6 }); live(340); let b = o.on(); slide(b, 58, 0, 64); o.up(b); live(56); const t = m.clock; b = o.on(); slide(b, 0, -54, 56); o.up(b); live(420);
  const slip = ev.find((e) => e.ev === 'slip'), hit = ev.find((e) => e.ev === 'hit'); assert.ok(slip && slip.who === 'p', 'dodged'); assert.equal(hit?.who, 'f'); assert.equal(hit.tag, 'counter'); assert.equal(hit.side, 'R'); assert.ok(m.clock - t < 0.55);
});

test('keys and gamepad: guard, low guard and legs last as long as somebody holds them', () => {
  const o = hand(); o.T.brace = true; o.T.feet = [1, 0]; o.T.sync(); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: false }); assert.equal(o.last('move').x, 1); o.T.brace = false; o.T.sit = true; o.T.sync(); assert.deepEqual(o.last('guard'), { k: 'guard', on: true, low: true });
  o.T.clear(); assert.equal(o.last('guard').on, false); assert.deepEqual([o.last('move').x, o.last('move').y], [0, 0]);
});

test('a finger taken away by the system says nothing', () => { const o = hand(), f = o.on(); o.go(f, 0, -60, 50); o.T.up(f.id, o.t, true); o.wait(300); assert.deepEqual(o.acts(), []); });
