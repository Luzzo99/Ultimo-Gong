// The automatic steps: the distance they keep, what they never do, the ropes, and the one place where the app asks them. What they do to whole fights is measured in legs.mjs.
// Run: node --test tests/steps.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REACH } from '../web/src/moves.js';
import { ROPES } from '../web/src/feet.js';
import { Match, playerSpec, rng } from '../web/src/sim.js';
import { Sparring } from '../web/src/sparring.js';
import { Steps } from '../web/src/steps.js';
import { MOST, pack, unpack } from '../web/src/tape.js';
import { again } from '../web/src/replay.js';
import { foe } from '../web/src/roster.js';
import { CONTROLS, repair } from '../web/src/career.js';
import { fight } from './legs.mjs';
import { BODY, SIZE } from './gymbots.mjs';

const spec = { ...playerSpec({ power: 0, speed: 0, wind: 0, chin: 0 }), hp: 9999, chin: 99 }, edge = (b) => Math.max(Math.abs(b.x), Math.abs(b.z)), len = (g) => Math.hypot(g.r, g.f);
/** Alone with somebody who only looks. o: size, south, seed. A long round: nothing may end before the looking does. */
function ring(d = 1.4, x = 0, z = 0, yaw = 0, o = {}) { const m = new Match({ player: spec, foe: { ...structuredClone(foe('bullone')), hp: 5000, south: !!o.south }, seed: o.seed || 4, size: o.size || { p: 1, f: 1 }, assist: false, rounds: 1, roundTime: 120 }); m.start(); m.stand(d, x, z, yaw); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.ai.step = () => {}; m.drain(); return m; }
/** The app: the steps are asked once a picture. each(m, g) after every answer. Returns what has happened. */
function go(m, st, secs, each = () => {}, every = 2) { const ev = []; for (let i = 0; i < secs * 120; i++) { if (i % every === 0) { const g = st.step(every / 120, m); if (g) m.move(g.r, g.f); each(m, g); } m.step(); ev.push(...m.drain()); } return ev; }
const steps = (seed = 1) => new Steps({ rnd: rng(seed) });

test('from far away he comes to where the hook and the straight both arrive, and stays there', () => {
  for (const size of [0.92, 1, 1.08]) for (const from of [1.9, 2.6, 3.4]) for (let seed = 1; seed <= 6; seed++) {
    const m = ring(from, 0, 0, seed, { size: { p: size, f: 1 } }), st = steps(seed), said = `${size} from ${from}, ${seed}`; go(m, st, 3.2); const seen = []; go(m, st, 8, (q) => seen.push(q.gap));
    assert.ok(Math.max(...seen) <= (REACH.hook.best[0] + REACH.hook.step) * size + 0.12, `${said}: as far as ${Math.max(...seen)}`); assert.ok(Math.min(...seen) > (1.04 * (1 + size)) / 2, `${said}: as near as ${Math.min(...seen)}`);
  }
  for (const type of ['straight', 'hook']) for (const side of ['L', 'R']) for (let seed = 1; seed <= 5; seed++) { const m = ring(2.8), st = steps(seed); go(m, st, 4 + seed * 0.3); m.punch(type, side); const ev = go(m, st, 1); assert.ok(ev.some((e) => e.who === 'f' && (e.ev === 'hit' || e.ev === 'block')), `${type} ${side} ${seed}: ${ev.map((e) => e.ev)}`); }
});
test('a short one stops nearer than a tall one', () => {
  const at = (size) => { let sum = 0; for (let seed = 1; seed <= 8; seed++) { const m = ring(3, 0, 0, 0, { size: { p: size, f: 1 } }), st = steps(seed); go(m, st, 3); let q = 0, n = 0; go(m, st, 6, () => { q += m.gap; n++; }); sum += q / n; } return sum / 8; };
  const [s, m, t] = [at(0.9), at(1), at(1.1)]; assert.ok(s < m - 0.04 && m < t - 0.04, `${s} ${m} ${t}`);
});
test('he goes after whoever runs, and makes himself room when they are chest to chest', () => {
  for (let seed = 1; seed <= 5; seed++) { const m = ring(1.5), st = steps(seed); let far = 0, n = 0; go(m, st, 10, () => { m.move(Math.sin(m.clock) > 0 ? 0.6 : -0.6, m.gap < 2.2 ? -0.5 : 0, m.f); far += m.gap > 2.4; n++; }); assert.ok(far / n < 0.25, `${seed}: ${far / n}`); }
  for (let seed = 1; seed <= 5; seed++) { const m = ring(1.0), st = steps(seed); go(m, st, 2); assert.ok(m.gap > 1.05, `${seed}: ${m.gap}`); }
});
test('behind the gloves he stands his ground, and after a dodge he does not walk back to where the glove was', () => {
  const m = ring(2.4), st = steps(3); go(m, st, 0.5); m.guard(true); const seen = []; go(m, st, 1.5, (q, g) => seen.push(len(g))); assert.ok(seen.slice(40).every((v) => v === 0), 'still');
  for (const dir of [-1, 1]) { const q = ring(1.9), s = steps(4); go(q, s, 0.4); q.evade(dir); let since = 0, was = false; go(q, s, 1.2, (k, g) => { const on = !!k.p.act; if (was && !on) since = k.clock; was = on; if (on || (since && k.clock - since < 0.35)) assert.ok(g.f <= 0.001, `${dir}: ${g.f} at ${k.clock - since}`); }); assert.ok(since > 0, 'he has dodged'); }
});
test('nothing at all while somebody counts, between the rounds, when it is over and in a special move', () => {
  for (const [what, make, back] of [['count', (m) => { m.phase = 'count'; }], ['break', (m) => { m.phase = 'break'; }], ['over', (m) => { m.phase = 'over'; }], ['ready', (m) => { m.phase = 'ready'; }], ['his special', (m) => { m.p.act = { k: 'special', t: 0 }; }], ['theirs', (m) => { m.f.act = { k: 'special', t: 0, sure: true }; }]]) {
    const m = ring(3), st = steps(2); go(m, st, 0.5); assert.ok(len(m.p.go) > 0.5, 'he was walking'); make(m); assert.deepEqual(st.step(1 / 60, m), { r: 0, f: 0 }, `${what}: the feet are put to rest, once`); for (let i = 0; i < 30; i++) assert.equal(st.step(1 / 60, m), null, what); assert.equal(st.rest(), null, 'and there is nothing left to say');
  }
  const m = ring(3), st = steps(2); assert.equal(st.rest(), null); go(m, st, 0.5); assert.deepEqual(st.rest(), { r: 0, f: 0 }); assert.equal(st.rest(), null);
});
test('they defend nobody: from a glove that comes he does not go away, and it lands on him as on somebody who stands still', () => {
  let came = 0, auto = 0, still = 0;
  for (const type of ['straight', 'hook', 'upper', 'body']) for (const side of ['L', 'R']) for (let seed = 1; seed <= 12; seed++) for (const walks of [true, false]) {
    const m = ring(1.35, 0, 0, seed), st = steps(seed); go(m, st, 1 + seed * 0.17); if (!walks) m.move(0, 0); const was = m.p.go.f; m.throwPunch(m.f, type, side, { tell: 0.7 }); const ev = go(m, walks ? st : { step: () => null }, 1.1, (q, g) => { const a = q.f.act; if (g && a && a.k === 'punch' && !a.done) assert.ok(g.f >= Math.min(was, 0) - 0.05, `${type} ${side} ${seed}: back at ${g.f}`); });
    assert.ok(!ev.some((e) => e.who === 'p' && ['dodge', 'slip', 'punch', 'parry', 'block'].includes(e.ev)), `${type} ${side}: ${ev.map((e) => e.ev)}`); const hit = ev.some((e) => e.ev === 'hit' && e.who === 'p'); if (walks) { came++; auto += hit; } else still += hit;
  }
  assert.ok(still > came * 0.9, `${still} of ${came}: the gloves do arrive`); assert.ok(auto >= still - came * 0.04, `${auto} of ${came} land, ${still} on somebody still`);
});
test('they only move the feet, with what a thumb could have asked, and never so fast that a dodge turns into something else', () => {
  for (const id of ['cemento', 'fulmine', 'specchio', 'colibri']) for (let seed = 1; seed <= 3; seed++) {
    const m = new Match({ player: spec, foe: foe(id), seed, rounds: 1, roundTime: 40 }), st = steps(seed); m.start(); for (const k of ['punch', 'evade', 'guard', 'special', 'ask']) { const was = m[k]; m[k] = function (...a) { assert.ok(!(k === 'ask' ? (a[1] || m.p) === m.p : false), `${k} was asked`); return was.apply(this, a); }; }
    go(m, st, 30, (q, g) => { if (!g) return; q.p.hp = q.p.max; assert.ok(Math.abs(g.r) <= 1 && Math.abs(g.f) <= 1 && Number.isFinite(g.r + g.f), `${g.r} ${g.f}`); assert.ok(g.f >= -0.3, `${id}: back at ${g.f}`); if (q.gap < 1.8) assert.ok(g.f <= 0.55, `${id}: ${g.f} at ${q.gap}`); assert.ok(Math.abs(g.r * 20 - Math.round(g.r * 20)) < 1e-9, 'in steps that travel well'); });
  }
});
test('with his back to the ropes or in the corner he slides out, also when somebody presses', () => {
  for (const [name, x, z] of [['ropes', ROPES, 0.3], ['corner', ROPES, ROPES], ['ropes, other side', -0.4, -ROPES]]) {
    for (let seed = 1; seed <= 6; seed++) { const s = Math.hypot(x, z), m = ring(1.4), st = steps(seed); m.put('p', x, z); m.put('f', x - (x / s) * 1.4, z - (z / s) * 1.4); m.face(); let out = 0; go(m, st, 6, (q) => { if (!out && edge(q.p) < 1.95) out = q.clock; }); assert.ok(out > 0, `${name} ${seed}: still at ${edge(m.p)}`); }
    for (const id of ['cemento', 'tamburo']) { let left = 0, stay = 0; for (const auto of [true, false]) for (let seed = 1; seed <= 12; seed++) { const s = Math.hypot(x, z), m = new Match({ player: spec, foe: foe(id), seed, rounds: 1, roundTime: 60 }), st = auto ? steps(seed) : { step: () => null }; m.start(); m.put('p', x, z); m.put('f', x - (x / s) * 1.5, z - (z / s) * 1.5); m.face(); m.walkIn = 0; let out = false; go(m, st, 12, (q) => { q.p.hp = q.p.max; q.p.stun = 0; out ||= edge(q.p) < 1.9; }); if (auto) left += out; else stay += !out; } assert.ok(left >= 8, `${id}, ${name}: out ${left} of 12`); assert.ok(stay >= 9, `${id}, ${name}: without steps ${stay} of 12 stay there`); }
  }
});
test('the push that takes him off the ropes waits until no glove is in the air', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) { const m = ring(1.35, 0, 0, 0), st = steps(seed); m.put('p', 0, ROPES); m.put('f', 0, ROPES - 1.35); m.face(); let air = false; const ev = []; for (let k = 0; k < 4; k++) { m.throwPunch(m.f, 'straight', k % 2 ? 'L' : 'R', { tell: 0.8 }); for (let i = 0; i < 60; i++) { air = !!m.f.act && !m.f.act.done; const now = go(m, st, 1 / 60); ev.push(...now); if (air) assert.ok(!now.some((e) => e.ev === 'step' && e.who === 'p'), `${seed}: a push under the glove`); } } ev.push(...go(m, st, 2.5)); assert.ok(edge(m.p) < ROPES - 0.3, `${seed}: ${edge(m.p)}`); assert.ok(!ev.some((e) => e.ev === 'slip')); }
});
test('calm: few changes of direction, no trembling round the right distance, and no beat in it', () => {
  for (const south of [false, true]) for (let seed = 1; seed <= 6; seed++) {
    const m = ring(1.5, 0, 0, seed, { south }), st = steps(seed); go(m, st, 1); let turns = 0, moves = 0, n = 0, jump = 0, way = null, last = null, on = false; const starts = [];
    go(m, st, 60, (q, g) => { n++; const l = len(g); moves += l > 0.12; if (last) jump = Math.max(jump, Math.hypot(g.r - last.r, g.f - last.f)); last = g; if (l > 0.12) { if (!on) starts.push(q.clock); if (way && way.r * g.r + way.f * g.f < -0.02) { turns++; way = g; } else if (!way || l > 0.2) way = g; } on = l > 0.12; });
    const said = `${south} ${seed}`, d = starts.slice(1).map((t, i) => t - starts[i]), mean = d.reduce((a, b) => a + b, 0) / d.length, dev = Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / d.length);
    assert.ok(turns <= 16, `${said}: ${turns} turns in a minute`); assert.ok(moves / n > 0.15 && moves / n < 0.6, `${said}: on the move ${moves / n}`); assert.ok(jump < 0.3, `${said}: a jump of ${jump}`); assert.ok(starts.length > 12 && dev / mean > 0.2, `${said}: ${starts.length} starts, as regular as ${dev / mean}`);
  }
});
test('round the right distance there is a band in which he does not set off again', () => {
  for (const size of [0.92, 1, 1.08]) for (let seed = 1; seed <= 4; seed++) { const m = ring(1.36 * size, 0, 0, 0, { size: { p: size, f: 1 } }), st = steps(seed); for (let i = 0; i < 1200; i++) { m.stand((1.44 + 0.07 * Math.sin(i / 9)) * size); const g = st.step(1 / 60, m); assert.ok(g.f <= 0.25, `${size} ${seed}: ${g.f} at ${m.gap / size}`); } m.stand(1.62 * size); let f = 0; for (let i = 0; i < 40; i++) f = Math.max(f, st.step(1 / 60, m).f); assert.ok(f >= 0.45, `${size} ${seed}: beyond it he comes, ${f}`); }
});
test('with a glove about to land the feet go on as they were: neither a start nor a stop makes it miss', () => {
  let walking = 0, still = 0;
  for (const type of ['straight', 'hook', 'upper', 'body']) for (const from of [1.3, 1.7, 2.1]) for (let seed = 1; seed <= 6; seed++) { const m = ring(from, 0, 0, seed), st = steps(seed); go(m, st, 0.2 + seed * 0.05); m.throwPunch(m.f, type, seed % 2 ? 'L' : 'R', { tell: 0.4 }); let first = null; go(m, st, 1, (q, g) => { const c = q.f.act; if (!c || c.done || c.hit - c.t >= 0.40) return; if (!first) { first = g; len(g) > 0.12 ? walking++ : still++; } if (q.gap >= 1.85) return; assert.ok(Math.abs(g.r - first.r) < 0.06 && (Math.abs(g.f - first.f) < 0.06 || first.f > 0.5), `${type} from ${from}, ${seed}: ${JSON.stringify(first)} then ${JSON.stringify(g)}`); }); }
  assert.ok(walking > 10 && still > 5, `${walking} on the move, ${still} still`);
});
test('at any number of pictures a second it is the same boxer', () => {
  for (const every of [1, 2, 4, 12]) { let near = 0, n = 0; for (let seed = 1; seed <= 6; seed++) { const m = ring(3), st = steps(seed); go(m, st, 3.5, undefined, every); go(m, st, 8, () => { near += m.gap <= REACH.hook.best[0] + REACH.hook.step + 0.1 && m.gap > 1.05; n++; }, every); } assert.ok(near / n > 0.97, `${120 / every} a second: ${near / n}`); }
});
test('a round of sparring with them stays small on the tape, the server takes it, and it gives the same round', () => {
  const opt = { level: 2, seed: 7, player: { id: 'p_nino', ...BODY }, size: SIZE, lv: 0 }, S = new Sparring('spar', opt), st = steps(7); for (let i = 0; !S.over && i < 120 * 90; i++) { S.step(1 / 120); if (i % 2 === 0) { const g = st.step(1 / 60, S.m); if (g) S.m.move(g.r, g.f); } if (i % 150 === 0) S.m.punch(i % 300 ? 'straight' : 'hook', i % 300 ? 'L' : 'R'); }
  assert.ok(S.over && S.tape.length > 60 && S.tape.length < MOST.rows / 4, `${S.tape.length} rows`); const sent = JSON.stringify(pack(S.tape)); assert.ok(sent.length < 20000);
  const got = unpack(JSON.parse(sent), true); assert.equal(got.why, undefined, 'the server takes it'); const R = again('spar', opt, got.tape).D, sum = (D) => [D.y.points, D.y.stars, D.y.n, D.m.ticks, D.m.p.x, D.m.p.z, D.m.f.x, D.m.f.z, D.m.p.st, D.m.f.st]; assert.ok(R.over); assert.deepEqual(sum(R), sum(S));
});
test('whole fights: whoever leaves the legs to them does as well as before', () => {
  for (const who of ['novice', 'average']) { let own = 0, auto = 0, short = [0, 0], thrown = [0, 0]; for (const id of ['tamburo', 'cemento', 'specchio', 'fulmine', 'gru']) for (let k = 0; k < 8; k++) { const a = fight(foe(id), who, 'own', 900 + k * 13), b = fight(foe(id), who, 'auto', 900 + k * 13); own += a.won; auto += b.won; short[0] += a.short; short[1] += b.short; thrown[0] += a.thrown; thrown[1] += b.thrown; } assert.ok(auto >= own - 9, `${who}: ${auto} against ${own} of 40`); assert.ok(short[1] / thrown[1] <= short[0] / thrown[0] + 0.005, `${who}: short ${short[1] / thrown[1]} against ${short[0] / thrown[0]}`); }
});
test('the setting: on for everybody, also for careers that did not have it, and off when he says so', () => {
  assert.equal(CONTROLS.tAuto, true); const s = repair({ name: 'Nino', set: { tKnob: 1.2 } }); assert.equal(s.set.tAuto, true); assert.equal(s.set.tKnob, 1.2); assert.equal(repair({ set: { tAuto: false } }).set.tAuto, false); assert.equal(repair({ set: { tAuto: 'no' } }).set.tAuto, true);
});
test('the app asks them in one place, only on the glass and only while no finger walks; the module knows no page and no picture', () => {
  const src = (f) => readFileSync(new URL(`../web/src/${f}.js`, import.meta.url), 'utf8'), main = src('main'), body = main.slice(main.indexOf('  walkAlone(dt) {'), main.indexOf('\n  }\n', main.indexOf('  walkAlone(dt) {')));
  assert.equal(main.split('this.walkAlone(').length, 2); assert.equal(main.split('steps.step(').length, 2); assert.ok(main.indexOf('this.walkAlone(dt);') < main.indexOf('this.fightFrame(dt);'), 'before the fight goes on');
  // The method itself, with an app made of nothing.
  const walkAlone = new Function(`return function (dt) {${body.slice(body.indexOf('{') + 1)}\n}`)(), said = [];
  const app = (o = {}, thumbs = {}) => ({ round: { match: { move: (r, f) => said.push([r, f]) } }, input: { glass: true, thumbs: { stick: null, go: [0, 0], ...thumbs } }, opt: { tAuto: true }, mode: 'fight', bout: {}, steps: { step: () => ({ r: 0.2, f: 0.5 }), rest: () => ({ r: 0, f: 0 }) }, ...o });
  const ask = (...a) => { said.length = 0; walkAlone.call(app(...a), 1 / 60); return JSON.stringify(said); }, ON = '[[0.2,0.5]]', REST = '[[0,0]]';
  assert.equal(ask(), ON); assert.equal(ask({ bout: null, mode: 'drill' }), ON, 'sparring'); assert.equal(ask({}, { stick: {} }), REST, 'a finger that is about to walk, or the guard held'); assert.equal(ask({}, { stick: {}, go: [0, 1] }), '[]', 'a finger that walks is left alone');
  assert.equal(ask({ input: { glass: false, thumbs: { stick: null, go: [0, 0] } } }), REST, 'keys and controllers'); assert.equal(ask({ opt: { tAuto: false } }), REST); assert.equal(ask({ paused: true }), REST); assert.equal(ask({ mode: 'intro' }), REST); assert.equal(ask({ round: null }), '[]', 'no fight, no feet');
  assert.ok(!/document\.|window\.|from 'three'|Date\.|performance\./.test(src('steps')));
});
