// Bodies in space: how far punches go, what a dodge is worth by its moment, its side and the distance, legs, ropes, breath.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, Match, playerSpec } from '../web/src/sim.js';
import { DODGE, headPath, REACH } from '../web/src/moves.js';
import { angleTo, CLOSE, ROPES, span } from '../web/src/feet.js';
import { foe, FOES } from '../web/src/roster.js';

const flat = { power: 0, speed: 0, wind: 0, chin: 0 };
/** Two boxers of 1.80 m, `d` metres apart. The opponent only does what the test tells him to. */
function ring(d = 1.4, over = {}, o = {}) {
  const f = { ...structuredClone(foe('bullone')), gap: [1e6, 1e6], speed: 1, nerve: 99, ...over }; f.guard = { hi: 0, lo: 0, react: 0, slip: 0, adapt: 0, counter: 0, ...(over.guard || {}) };
  const m = new Match({ player: playerSpec(flat), foe: f, seed: 4, size: { p: 1, f: 1 }, ...o });
  m.start(); m.stand(d); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain(); return m;
}
const run = (m, s, each) => { const out = []; for (let t = 0; t < s; t += DT) { m.step(); out.push(...m.drain()); if (each) each(m); } return out; };
const find = (ev, name, who) => ev.find((e) => e.ev === name && (!who || e.who === who));
/** A blow announced for 0.6 s, `act` done `before` seconds ahead of the contact. */
const meet = (act, before, type, side, d = 1.4, over) => { const m = ring(d, over); m.throwPunch(m.f, type, side, { tell: 0.6 }); run(m, 0.6 - before); act(m); const ev = run(m, before + 0.12); return { m, slip: find(ev, 'slip', 'p'), hit: find(ev, 'hit', 'p'), whiff: find(ev, 'whiff', 'f') }; };
const does = (k, dir = 1) => (m) => m.dodge(m.p, k, dir);

test('every punch has its distance: it arrives with a step, falls short from too far, is smothered from too near', () => {
  for (const type of ['straight', 'hook', 'upper', 'body']) for (const side of 'LR') {
    const at = (d) => { const m = ring(d); m.punch(type, side); const ev = run(m, 0.6); return { dmg: find(ev, 'hit', 'f')?.dmg ?? 0, why: find(ev, 'whiff', 'p')?.why, gap: m.gap }; }, good = at(REACH[type].best[side === 'L' ? 0 : 1] + 0.15), far = at(1.98), near = at(1.0);
    assert.ok(good.dmg > 0, `${type} ${side} lands`); assert.equal(far.dmg, 0, `${type} ${side} from 1.98 m`); assert.equal(far.why, 'short'); assert.ok(near.dmg < good.dmg, `${type} ${side} chest to chest: ${near.dmg} against ${good.dmg}`);
  }
  const reach = (type) => { for (let d = 2.1; d > 1; d -= 0.02) { const m = ring(d); m.punch(type, 'L'); if (find(run(m, 0.6), 'hit', 'f')) return d; } return 0; };
  assert.ok(reach('straight') > reach('hook') && reach('hook') > 1.55, `straight ${reach('straight').toFixed(2)}, hook ${reach('hook').toFixed(2)}`);
});

test('timing: too early he follows you, too late you are hit, at the last moment it is perfect', () => {
  for (const k of ['slip', 'duck', 'weave', 'side', 'sway']) {
    const early = meet(does(k), 0.52, 'straight', 'R'), late = meet(does(k), 0.02, 'straight', 'R'), good = meet(does(k), 0.28, 'straight', 'R'), best = meet(does(k), 0.15, 'straight', 'R');
    assert.ok(early.hit && !early.slip, `${k} half a second before`); assert.ok(late.hit && !late.slip, `${k} two hundredths before`);
    assert.ok(good.slip && !good.hit, `${k} 0.28 s before`); assert.equal(best.slip?.perfect, true, `${k} 0.15 s before`); assert.ok(best.m.p.counter > good.m.p.counter && best.m.p.counterK > good.m.p.counterK, `${k}: the later, the better the answer`);
  }
});

test('direction: a hook is escaped away from its glove or from below, never into it', () => {
  for (const side of 'LR') { // his left glove comes from the player's right
    const from = side === 'L' ? 1 : -1;
    for (const k of ['slip', 'side']) { assert.ok(meet(does(k, -from), 0.2, 'hook', side).slip, `${k} away`); const into = meet(does(k, from), 0.2, 'hook', side); assert.ok(into.hit && into.hit.tag === 'caught', `${k} into it`); }
    for (const k of ['duck', 'weave']) for (const dir of [1, -1]) assert.ok(meet(does(k, dir), 0.2, 'hook', side).slip, `${k} goes under`);
  }
});

test('position: what beats a straight may be the worst idea against another punch', () => {
  for (const k of ['duck', 'weave']) for (const type of ['upper', 'body']) { const r = meet(does(k), 0.17, type, 'R'); assert.ok(r.hit, `${k} against ${type}`); assert.equal(r.hit.tag, 'caught'); }
  assert.ok(meet(does('slip'), 0.2, 'body', 'L').hit, 'the head moves, the body stays'); assert.ok(meet(does('side'), 0.27, 'body', 'L').slip, 'a step to the side takes the body away too');
  assert.ok(meet(does('slip'), 0.2, 'upper', 'R').slip);
});

test('feet: a step back leaves him short, a step to the side takes you off his line', () => {
  const back = meet((m) => m.move(0, -1), 0.3, 'straight', 'R'), side = meet((m) => m.move(1, 0), 0.26, 'straight', 'R'), still = meet(() => {}, 0.3, 'straight', 'R');
  assert.ok(still.hit); assert.ok(back.slip, 'one step back'); assert.equal(back.slip.move, 'step'); assert.equal(back.slip.why, 'short'); assert.ok(side.slip, 'one step to the side'); assert.equal(side.slip.why, 'side');
  // Going back in a straight line does not work for ever: he comes after you, and behind you there are the ropes.
  const m = ring(1.5, { feet: { pace: 1.2, range: 1.4 } }); delete m.ai.legs; m.move(0, -1); run(m, 4); assert.ok(Math.max(Math.abs(m.p.x), Math.abs(m.p.z)) > ROPES - 0.01); assert.ok(m.gap < 1.6, `he is there: ${m.gap.toFixed(2)}`);
});

test('a pivot leaves him facing the wrong way, and gloves in front do not cover the side', () => {
  const r = meet(does('pivot', 1), 0.24, 'straight', 'R', 1.4, { feet: { turn: 150, lag: 0.2 } }); assert.ok(r.slip); let far = 0; run(r.m, 0.3, (m) => { far = Math.max(far, angleTo(m.f, m.p)); });
  assert.ok(far > 0.38, `${far.toFixed(2)} rad out of his sight`); assert.ok(angleTo(r.m.p, r.m.f) < 0.25, 'you face him');
  const at = (angle) => { const m = ring(1.35); m.ai.shift = m.ai.cover = 1e6; m.f.guardOn = true; m.f.guardLow = false; m.punch('straight', 'R'); let e = null; for (let t = 0; t < 0.6 && !e; t += DT) { m.f.yaw = m.f.see = span(m.f, m.p).yaw + angle; m.step(); e = m.drain().find((x) => x.ev === 'hit' || x.ev === 'block'); } return e; };
  assert.equal(at(0).ev, 'block'); const e = at(0.7); assert.equal(e.ev, 'hit'); assert.equal(e.angle, true);
});

test('each guard covers its half: high the head, low the body', () => {
  const take = (low, type) => { const m = ring(); m.guard(true, low); run(m, 0.4); const hp = m.p.hp; m.throwPunch(m.f, type, 'R', { tell: 0.4 }); const ev = run(m, 0.6); return { lost: hp - m.p.hp, block: !!find(ev, 'block', 'p') }; };
  const bare = (type) => { const m = ring(), hp = m.p.hp; m.throwPunch(m.f, type, 'R', { tell: 0.4 }); run(m, 0.6); return hp - m.p.hp; };
  assert.ok(take(false, 'straight').block); assert.ok(take(false, 'straight').lost < bare('straight') * 0.15); assert.ok(take(true, 'body').block); assert.ok(take(true, 'body').lost < bare('body') * 0.2);
  assert.ok(take(false, 'body').lost > take(true, 'body').lost * 2.5, 'the high guard leaves something of the body'); assert.ok(take(true, 'straight').lost > take(false, 'straight').lost * 3, 'the low guard leaves the face');
  assert.ok(take(true, 'straight').lost < bare('straight'), 'but it takes the edge off');
  const m = ring(); m.guard(true, true); run(m, 0.3); assert.ok(m.target(m.p, 'head').y < 1.45, 'crouched');
});

test('a dodge prepares its own counter', () => {
  const hit = (type, side) => { const { m } = meet(does('slip', -1), 0.15, 'straight', 'R'); m.punch(type, side); return find(run(m, 0.6), 'hit', 'f'); };
  const natural = hit('hook', 'L'), other = hit('hook', 'R'); assert.equal(natural.tag, 'counter'); assert.equal(other.tag, 'counter');
  const bare = (side) => { const m = ring(); m.punch('hook', side); return find(run(m, 0.6), 'hit', 'f').dmg; }; assert.ok(natural.dmg / bare('L') > (other.dmg / bare('R')) * 1.08, `left ${natural.dmg / bare('L')}, right ${other.dmg / bare('R')}`);
});

test('a move that takes more doing pays more', () => {
  const after = (k) => { const { m, slip } = meet(does(k, 1), 0.15, 'straight', 'R'); assert.ok(slip.perfect, k); return m.p.counterK; }, slip = after('slip'), duck = after('duck'), side = after('side'), weave = after('weave'), pivot = after('pivot');
  assert.ok(duck > slip && side > slip && pivot > slip && weave > duck && weave > side, JSON.stringify({ slip, duck, side, weave, pivot })); assert.ok(weave / slip < 1.35, 'but the plain slip is still a good idea');
});

test('gestures chain: the same side again is a step, the other side goes under', () => {
  const kinds = (f) => { const m = ring(), out = []; f(m, (s) => run(m, s).forEach((e) => e.ev === 'dodge' && out.push(e.move))); run(m, 0.6).forEach((e) => e.ev === 'dodge' && out.push(e.move)); return out.join(' '); };
  assert.equal(kinds((m, go) => { m.slip(-1); go(0.6); m.slip(-1); go(0.1); }), 'slip slip'); assert.equal(kinds((m, go) => { m.slip(-1); go(0.12); m.slip(-1); go(0.1); }), 'slip side');
  assert.equal(kinds((m, go) => { m.slip(-1); go(0.3); m.slip(1); go(0.3); m.slip(-1); go(0.3); }), 'slip weave weave'); assert.equal(kinds((m, go) => { m.duck(); go(0.2); m.slip(1); go(0.1); }), 'duck weave');
  assert.equal(kinds((m, go) => { m.guard(true, true); go(0.3); m.slip(1); go(0.1); }), 'weave'); assert.equal(kinds((m, go) => { m.slip(1, true); go(0.1); }), 'side');
  assert.equal(kinds((m, go) => { m.slip(-1); go(0.15); m.slip(1); go(0.1); m.slip(1, true); go(0.2); }), 'slip weave', 'a long gesture under the punches is still going under'); assert.equal(kinds((m, go) => { m.slip(-1); go(0.15); m.slip(1); go(0.2); m.slip(1); go(0.1); }), 'slip weave side', 'asked again it is the step');
  // Two thumbs: the first one had started a punch, the second makes it a move of the whole body and gives the breath back.
  const m = ring(), st = m.p.st; m.punch('body', 'L'); run(m, 0.05); assert.ok(m.p.st < st); m.duck(true); run(m, 0.02); assert.equal(m.p.act.k, 'duck'); assert.ok(Math.abs(m.p.st - (st - DODGE.duck.cost)) < 0.5, `${st} ${m.p.st}`); assert.equal(m.p.stat.thrown, 0);
});

test('breath: dodging without end empties you, body blows lower the ceiling, distance and the corner give it back', () => {
  const m = ring(); let first = 0; for (let i = 0; i < 6; i++) { const st = m.p.st; m.dodge(m.p, 'weave', i % 2 ? 1 : -1); if (!i) first = st - m.p.st; else if (i === 5) assert.ok(st - m.p.st > first * 2, 'the sixth in a row costs more than twice the first'); run(m, 0.3); }
  assert.ok(m.p.st < m.p.stMax * 0.55, `${m.p.st}`);
  const b = ring(); for (let i = 0; i < 5; i++) { b.throwPunch(b.f, 'body', 'R', { tell: 0.3 }); run(b, 0.8); } assert.ok(b.p.stCap < b.p.stMax * 0.9, `${b.p.stCap}`); b.ai.wait = 1e6; run(b, 3); assert.ok(b.p.st <= b.p.stCap + 1e-6);
  const cap = b.p.stCap; b.phase = 'break'; b.corner('grit'); assert.ok(b.p.stCap > cap);
  const rest = (d) => { const q = ring(d); q.p.st = 20; q.p.rest = 1; run(q, 1); return q.p.st; }; assert.ok(rest(2.2) > rest(1.4) * 1.1, 'out of range you breathe better');
});

test('nobody leaves the ring or walks through the other, the heavier one gives less ground', () => {
  for (const id of ['fulmine', 'gru']) { const m = new Match({ player: playerSpec(flat), foe: foe(id), seed: 8, size: { p: 1 } }); m.start(); let near = 9, out = 0, i = 0; m.p.hp = m.f.hp = m.p.max = m.f.max = m.p.cap = m.f.cap = 1e5;
    run(m, 40, () => { if (i++ % 50 === 0) m.move(Math.sin(i * 0.013), Math.cos(i * 0.007) * 1.2); if (i % 70 === 0) m.punch(['straight', 'hook', 'body'][i % 3], i % 140 ? 'L' : 'R'); near = Math.min(near, m.gap); for (const b of [m.p, m.f]) out = Math.max(out, Math.abs(b.x), Math.abs(b.z)); assert.ok(Number.isFinite(b0(m)), 'numbers'); });
    assert.ok(near > CLOSE * 0.97, `${id}: ${near.toFixed(2)} m`); assert.ok(out <= ROPES + 1e-6, `${id}: ${out.toFixed(2)}`); }
  const push = (mass) => { const m = ring(1.02, { feet: { mass } }), x = m.f.z; m.move(0, 1); run(m, 0.8); return Math.abs(m.f.z - x); }; assert.ok(push(1.5) < push(0.8) * 0.75, `${push(1.5)} ${push(0.8)}`);
});
const b0 = (m) => m.p.x + m.p.z + m.f.x + m.f.z + m.p.yaw + m.f.yaw + m.p.st + m.f.st;

test('blows carry the body away, more from a heavy hand, less for a heavy man', () => {
  const moved = (type, side, mass) => { const m = ring(1.35, { feet: { mass } }), a = { x: m.f.x, z: m.f.z }; m.punch(type, side); run(m, 0.9); return { x: m.f.x - a.x, z: m.f.z - a.z, d: Math.hypot(m.f.x - a.x, m.f.z - a.z) }; };
  assert.ok(moved('straight', 'R', 1).d > moved('straight', 'L', 1).d); assert.ok(moved('straight', 'R', 1).d > moved('straight', 'R', 1.5).d * 1.2);
  const l = moved('hook', 'L', 1), r = moved('hook', 'R', 1); assert.ok(l.x * r.x < 0, 'hooks push to the side, each its own');
});

test('opponents know their distance: they come to you, and never swing at the air', () => {
  for (const f of FOES) {
    const m = new Match({ player: playerSpec({ power: 0, speed: 3, wind: 3, chin: 9 }), foe: f, seed: 5 }); m.start(); m.p.hp = m.p.max = m.p.cap = 1e5; let near = 0, n = 0, thrown = 0, short = 0, ropes = 0;
    run(m, 58, () => { if (m.phase !== 'fight') return; n++; if (m.gap < 1.72) near++; if (Math.max(Math.abs(m.f.x), Math.abs(m.f.z)) > 2.3) ropes++; }).forEach((e) => { if (e.ev === 'punch' && e.who === 'f' && !e.feint) thrown++; if (e.ev === 'whiff' && e.who === 'f') short++; });
    assert.ok(near / n > 0.62, `${f.id} within reach ${Math.round((100 * near) / n)}% of the time`); assert.ok(thrown > 14, `${f.id} threw ${thrown}`); assert.ok(short / thrown < 0.06, `${f.id} missed a man who stood still ${short} times out of ${thrown}`); assert.ok(ropes / n < 0.15, `${f.id} on the ropes ${Math.round((100 * ropes) / n)}%`);
  }
});

test('opponents dodge with their body: the same punch, slower to commit, would have caught them', () => {
  let slipped = 0, n = 0; for (let seed = 1; seed < 40; seed++) for (const [type, side] of [['straight', 'L'], ['hook', 'R']]) {
    const m = new Match({ player: playerSpec(flat), foe: { ...structuredClone(foe('fulmine')), guard: { hi: 0, lo: 0, react: 1, slip: 9, adapt: 0, counter: 0 } }, seed, size: { p: 1, f: 1 } }); m.start(); m.stand(1.4); m.walkIn = 0; m.ai.wait = 1e6; m.ai.legs = () => {}; m.drain();
    m.punch(type, side); const ev = run(m, 0.6), s = find(ev, 'slip', 'f'); n++; if (s) { slipped++; assert.ok(find(ev, 'dodge', 'f'), 'the move is there to be seen'); } else assert.ok(find(ev, 'hit', 'f') || find(ev, 'block', 'f'));
  }
  assert.ok(slipped / n > 0.75, `${slipped} of ${n}`);
});

test('the path of the head is smooth and starts from where it is', () => {
  for (const k in DODGE) for (const from of [[0, 0, 0], [0, -0.24, 0.05], ...(k === 'weave' ? [[-0.26, -0.12, 0.03]] : [])]) { const end = DODGE[k].path.at(-1)[0]; let a = headPath(k, 1, 0, from); assert.deepEqual(a, from); let top = 0; for (let t = 0.004; t <= end + 0.02; t += 0.004) { const b = headPath(k, 1, t, from); top = Math.max(top, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.004); a = b; } assert.deepEqual(a, [0, 0, 0]); assert.ok(top < 4.8, `${k}: ${top.toFixed(1)} m/s`); }
});

test('the player who never touches the feet still walks in, keeps to the middle and can fight', () => {
  const m = new Match({ player: playerSpec(flat), foe: foe('bullone'), seed: 3 }); m.start(); m.ai.wait = 1e6; run(m, 2.5); assert.ok(m.gap < 1.8, `${m.gap.toFixed(2)} m after the bell`);
  m.put('p', 0.2, 2.2); m.put('f', 0.2, 0.7); m.face(); m.f.hp = 1e5; run(m, 5); const x = (m.p.x + m.f.x) / 2, z = (m.p.z + m.f.z) / 2; assert.ok(Math.hypot(x, z) < 1.25, `${x.toFixed(2)} ${z.toFixed(2)}`);
});

test('down to stay there: the body is covered from the first instant, an uppercut still finds you', () => {
  const down = (T, type, stay) => { const m = ring(), hp = m.p.hp; m.throwPunch(m.f, type, 'R', { tell: 0.5 }); run(m, 0.5 - T); m.duck(true); if (stay) m.guard(true, true); const ev = run(m, T + 0.1); return { ev, lost: hp - m.p.hp }; };
  for (const T of [0.38, 0.28, 0.2]) { const q = down(T, 'body', true); assert.ok(find(q.ev, 'block', 'p') && !find(q.ev, 'hit', 'p'), `${T} s before`); assert.ok(q.lost < down(T, 'body', false).lost * 0.2); }
  assert.ok(find(down(0.08, 'body', true).ev, 'parry', 'p'), 'just in time it is a parry'); assert.equal(find(down(0.2, 'body', false).ev, 'hit', 'p').tag, 'caught', 'a duck that comes straight back up runs into it');
  assert.equal(find(down(0.2, 'upper', true).ev, 'hit', 'p').tag, 'caught'); assert.ok(find(down(0.2, 'hook', true).ev, 'slip', 'p'), 'and hooks go over');
});

test('whoever always goes down finds uppercuts waiting for him', () => {
  const share = (move) => { const m = ring(1.4, foe('cemento')); for (let i = 0; i < 8; i++) m.ai.saw(move); let n = 0; for (let i = 0; i < 600; i++) if (/U/.test(m.ai.pick())) n++; return n / 600; };
  const calm = share('slip'), low = share('duck'); assert.ok(low > calm * 1.7, `uppercuts in ${(calm * 100).toFixed(0)}% of the attacks, ${(low * 100).toFixed(0)}% against somebody who ducks`); assert.ok(low < 0.75, 'but not only those');
});
