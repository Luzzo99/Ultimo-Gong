// The arm that stays at home, seen from behind: a stump if the upper arm points forwards and hides its own forearm. And who is in the picture when somebody is down, or has won.
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { body, shadow } from './shadow.mjs';
const THREE = await import('three'), { Animator } = await import('../web/src/anim.js'), { POSE, STRIKE, STYLE } = await import('../web/src/poses.js'), { bedside } = await import('../web/src/camera.js'), { CH } = await import('../web/src/rig.js');
await (await import('../web/src/more.js')).bring(); // the bodies of the second wave, as the game fetches them
const DEG = 180 / Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), other = (c) => (c === 'L' ? 'R' : 'L');

/** The arm s of a rig as it is now. lift: how far forwards the upper arm points for a camera behind him on either side, degrees from hanging; elbow: from the chest, in its frame; glove: from the middle of the head, to its side, up, forwards. */
function arm(rig, s, yaw, mirror = 1) {
  const u = V().subVectors(rig.p['fore' + s], rig.p['arm' + s]), g = s === 'L' ? 1 : -1, k = rig.scale, lift = Math.max(...[-0.42, 0.42].map((a) => Math.atan2(u.x * Math.sin(yaw + a) + u.z * Math.cos(yaw + a), -u.y) * DEG));
  const e = V().subVectors(rig.p['fore' + s], rig.p.chest).applyQuaternion(rig.q.chest.clone().invert()), d = V().subVectors(rig.anchor['fist' + s], rig.anchor.head);
  return { lift, elbow: [(e.x * g) / k, e.y / k, e.z / k], glove: [((d.x * Math.cos(yaw) - d.z * Math.sin(yaw)) * g) / k, d.y / k, (d.x * Math.sin(yaw) + d.z * Math.cos(yaw)) / k] };
}
const still = (rig, P) => { rig.root = { x: 0, z: 0, yaw: 0, mirror: 1 }; rig.solve(P).commit(); };
const say = (a) => `lift ${a.lift.toFixed(0)}, elbow ${a.elbow.map((x) => x.toFixed(2))}, glove ${a.glove.map((x) => x.toFixed(2))}`;

test('no stump: in every stance and at the end of every punch the other elbow hangs by the ribs', () => {
  const { rig } = body('p_nino'), bad = [], see = (name, P, s, most) => { still(rig, P); const a = arm(rig, s, 0); if (a.lift > most || (P[CH['han' + s] + 1] > 0.02 && (a.elbow[0] < 0.06 || a.elbow[0] > 0.34 || a.elbow[2] > 0.40))) bad.push(`${name} ${s}: ${say(a)}`); };
  for (const k in STYLE) see('stance ' + k, STYLE[k].pose, 'R', 36);
  for (const s of 'LR') { see('high guard', POSE.high, s, 36); see('cover', POSE.cover, s, 36); }
  for (const k in STRIKE) { const s = k.endsWith('L') ? 'R' : 'L'; for (const at of ['hitP', 'thruP']) see(`${k} ${at}`, STRIKE[k][at], s, 40); }
  assert.deepEqual(bad, []);
});
test('the glove at home is by the cheek: beside the face, not before it, not in it', () => {
  const { rig } = body('p_nino'); let n = 0;
  for (const k in STRIKE) for (const at of ['hitP', 'thruP']) { const P = STRIKE[k][at], s = k.endsWith('L') ? 'R' : 'L'; if (P[CH['han' + s] + 1] < 0.02) continue; // a hand that is low on purpose
    still(rig, P); const a = arm(rig, s, 0), [x, y, z] = a.glove; n++; assert.ok(x > 0.05 && x < 0.20 && y > -0.26 && y < 0 && Math.abs(z) < 0.16, `${k} ${at}: ${say(a)}`); assert.ok(Math.hypot(x, y, z) > 0.13, `${k} ${at}: the glove is in the face`); }
  assert.ok(n > 70, `${n} pictures`);
});
test('and so it stays while he moves: both hands, southpaws, big and small, punches, guard, steps, tired, blows that he takes', () => {
  const DO = { ...Object.fromEntries(['straight', 'hook', 'upper', 'body'].flatMap((t) => ['L', 'R'].map((c) => [`${t} ${c}`, [other(c), (m, i, s) => { if (i === 60) m.punch(t, s(c)); }]]))), rest: ['R', () => {}], guard: ['R', (m, i) => { if (i === 60) m.guard(true); }], tired: ['R', (m) => { m.p.st = 3; }], ...Object.fromEntries([['slip', -1], ['slip', 1], ['side', -1], ['side', 1], ['back', 0]].map(([k, d]) => [`${k} ${d}`, ['R', (m, i) => { if (i === 60) m.dodge(m.p, k, d, m.ticks); }]])), ...Object.fromEntries(['straight', 'hook', 'upper', 'body'].flatMap((t) => ['L', 'R'].map((c) => [`takes ${t} ${c}`, ['R', (m, i, s) => { if (i === 40) { m.stand(1.15); m.throwPunch(m.f, t, s(c), { tell: 0.3 }); } }]]))) };
  for (const foe of ['colibri', 'cemento']) for (const south of [false, true]) for (const k in DO) {
    const [c, play] = DO[k], s = (x) => (south ? other(x) : x), last = {}, takes = k.startsWith('takes'); let worst = null, jump = 0, met = 0;
    shadow({ foe, south, seconds: 1.5, fps: 60, start: 1.26, quiet: true, play: (m, t, i) => { m.ai.legs = () => {}; m.ai.covers = () => false; play(m, i, s); }, each: (i, a, b, m) => { if (i < 28) return; if (a.pain > 0.4) met = 1; const h = s(c), v = arm(a.rig, h, a.base.yaw), p = m.p.act; for (const n of ['arm', 'fore', 'hand']) { const q = a.rig.q[n + h]; if (last[n]) jump = Math.max(jump, last[n].angleTo(q) * DEG); (last[n] ||= q.clone()).copy(q); } if (p && p.k === 'punch' && p.t < p.hit - 0.03) return; if (!worst || v.lift > worst.lift) worst = v; } }); // before the blow the lead hand still comes home from the front
    assert.equal(met, +takes, `${k}: ${met ? 'he is' : 'nobody is'} hit`); assert.ok(worst.lift < (takes ? 50 : 45), `${foe}${south ? ' southpaw' : ''}, ${k}: ${say(worst)}`); /* a hook that he takes turns his trunk under the arm for a tenth of a second */ assert.ok(jump < 34, `${foe}${south ? ' southpaw' : ''}, ${k}: the arm jumps ${jump.toFixed(0)} degrees`);
  }
});

test('the shoulder is half way between collar bone and arm, however far round the arm is: it never turns over because the same arm is written the other way; well past half a turn it turns once, to the short way', () => {
  const { rig } = body('p_nino'), Q = (x, a) => new THREE.Quaternion().setFromAxisAngle(x, a / DEG); let n = 0;
  for (const s of 'LR') for (const axis of [V(1, 0, 0), V(0.3, 0.9, 0.2).normalize(), V(-0.5, 0.1, -0.8).normalize()]) for (const odd of [false, true]) {
    still(rig, POSE.high); const b = rig.q['clav' + s].clone(), arm = rig.q['arm' + s], sho = rig.q['sho' + s], turns = []; let last = null, i = 0;
    const go = (from, to) => { for (let a = from; a !== to; a += Math.sign(to - from) * 5) { arm.copy(b).multiply(Q(axis, a)); if (odd && i++ % 2) arm.set(-arm.x, -arm.y, -arm.z, -arm.w); rig.commit(); const way = sho.angleTo(b.clone().multiply(Q(axis, a / 2))) * DEG, jump = last ? last.angleTo(sho) * DEG : 0, why = `${s}, ${a} degrees round: ${way.toFixed(0)} from half way, ${jump.toFixed(0)} from the picture before`; last = sho.clone(); n++; assert.ok(way < 0.1 || Math.abs(way - 180) < 0.1, why); if (jump > 3) turns.push(a); else assert.ok(Math.abs(jump - 2.5) < 0.1 || jump < 0.1, why); if (a < 145) assert.ok(way < 0.1, why); if (a > 215) assert.ok(way > 179, why); } };
    go(60, 165); go(165, 60); assert.deepEqual(turns, [], 'there and back, on this side of half a turn and a little past it'); go(60, 330); go(330, 60); assert.deepEqual(turns, [215, 145], 'all the way round, and back');
  }
  assert.ok(n > 1500);
});
test('in whole fights no bone turns over from one picture to the next: the three in which a shoulder did', async () => {
  const { hands } = await import('./bots.mjs');
  for (const [foe, seed, seconds] of [['tamburo', 1, 22], ['fulmine', 3, 29], ['santoro', 11, 35]]) { let H = null, last = null, n = 0;
    shadow({ foe, seed, seconds, south: seed % 2 === 0, play: (m) => { if (!H) { H = hands(m, { skill: 'expert', seed }); const d = m.drain.bind(m); m.drain = () => { const E = d(); H.hear(E); return E; }; } H.act(); }, each: (i, a, b) => { const now = [a, b].flatMap((x, w) => Object.entries(x.rig.q).map(([k, q]) => [`${foe}, picture ${i}: ${k} of ${w ? 'his' : 'mine'}`, q.clone()])); if (last) now.forEach(([k, q], j) => { const t = q.angleTo(last[j][1]) * DEG; assert.ok(t < 100, `${k} turns ${t.toFixed(0)} degrees`); }); last = now; n++; } }); assert.ok(n > 1200, `${foe}: ${n} pictures`); }
});

/** Real falls, up to the moment when the camera of the count cuts in: where his head is, where it looks, and where the other one goes to wait. */
function* falls() {
  for (const foe of ['cemento', 'gru']) for (const [x0, z0, y0] of [[0, 0, 0], [1.6, 1.2, 0.7], [-1.9, 0.3, 1.9]]) for (const type of ['straight', 'hook', 'upper', 'body']) for (const side of 'LR') for (const who of 'pf') {
    const a = new Animator(body('p_nino'), { seed: 1 }), b = new Animator(body(foe), { seed: 2 }), s = Math.sin(y0) * 0.58, c = Math.cos(y0) * 0.58, p = { who: 'p', st: 9, stMax: 9, lead: 'L', act: null }, f = { ...p, who: 'f' }; a.place(x0 - s, z0 - c, y0); b.place(x0 + s, z0 + c, y0 + Math.PI);
    const step = (dt) => { a.update(dt, p, b); b.update(dt, f, a); }; for (let i = 0; i < 40; i++) step(1 / 60); const [T, W] = who === 'p' ? [a, b] : [b, a]; T.drop({ type, side }); for (let t = 0.13; t < 2.35; t += 1 / 60) step(t < 1.13 ? 0.3 / 60 : 1 / 60);
    const h = T.fall.rag.at('top'), q = T.rig.q.head, way = Math.atan2(W.base.x - h.x, W.base.z - h.z), at = (v) => ({ x: Math.max(-2.2, Math.min(2.2, h.x + Math.sin(way + v) * 2.1)), y: 1.66 * W.rig.scale, z: Math.max(-2.2, Math.min(2.2, h.z + Math.cos(way + v) * 2.1)) });
    const u = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2].map((v) => [at(v), v]).map(([o, v]) => [o, Math.hypot(o.x - h.x, o.z - h.z) - Math.abs(v) * 0.3]).sort((m, n) => n[1] - m[1])[0][0]; // as Bout.spot
    yield { name: `${foe}, ${type} ${side} on ${who} at ${x0},${z0}`, h, face: V(0, 0, 1).applyQuaternion(q), crown: V(0, 1, 0).applyQuaternion(q), u, low: who === 'p' };
  }
}
test('the count is seen from beside the face or from above, not from behind the skull, with the other one in the picture', () => {
  for (const [w, aspect] of [[0, 390 / 844], [1, 844 / 390]]) { let n = 0, crown = 0, nape = 0, out = 0; const cam = new THREE.PerspectiveCamera(50, aspect, 0.05, 40);
    for (const { h, face, crown: top, u, low, name } of falls()) for (const side of [1, -1]) {
      const { at } = bedside(h, face, top, u, w, side, aspect, low), { p, l, fov } = bedside(h, null, null, u, w, side, aspect, low, at); assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) < 2.75 && p.y > 0.25, name); assert.ok(Math.hypot(p.x - u.x, p.z - u.z) > 0.9, `${name}: in the back of the one who waits`);
      cam.fov = fov; cam.position.copy(p); cam.lookAt(l.x, l.y, l.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const eye = V().subVectors(cam.position, h).normalize(); n++; crown += eye.dot(top) > 0.75; nape += face.y > -0.3 && eye.dot(face) < 0;
      for (const o of [h, u]) { const q = V(o.x, o.y, o.z).project(cam); if (Math.max(Math.abs(q.x), Math.abs(q.y)) > 1) { out++; break; } }
    }
    assert.ok(crown / n < 0.12, `the crown of the head first in ${crown} of ${n}`); assert.ok(nape / n < 0.12, `a face that is there to be seen, from behind, in ${nape} of ${n}`); assert.ok(out / n < 0.08, `one of the two is out of the picture in ${out} of ${n}`);
  }
});
test('whoever has lost on his feet is out of the way of the winner, however it ended', async () => {
  const { Bout } = await import('../web/src/bout.js');
  for (const how of ['PUNTI', 'COLPI', 'TEMPO', 'ABBANDONO']) for (const winner of ['p', 'f']) for (const soon of [false, true]) for (const [x, z] of [[0, 0], [1.9, 1.7], [-2.1, 0.2]]) for (let yaw = 0; yaw < 6.2; yaw += 0.7) {
    const one = (dx, dz, m) => ({ m, F: { look: { gloves: { main: '#a00' } }, rig: { anchor: { head: { x: x + dx, z: z + dz } } } }, an: { base: { x: x + dx, z: z + dz, yaw }, place(X, Z, y) { Object.assign(this.base, { x: X, z: Z, yaw: y }); }, cut() {} } }), W = one(0, 0, {}), L = one(Math.sin(yaw) * 1.1, Math.cos(yaw) * 1.1, {}), c = yaw + 0.5, laters = [];
    Bout.prototype.crown.call({ who: (k) => (k === winner ? W : L), arena: { lights() {}, frenzy() {} }, fx: { party() {} }, later: (t, f) => laters.push(f), c: { yaw }, match: { p: {} }, wide: 0, podium: Bout.prototype.podium }, { winner, how }, soon); if (soon) assert.ok(Math.hypot(L.an.base.x - x, L.an.base.z - z) > 1.35, 'after the film of the defeat he is gone at once, in the picture of the winner'); for (const f of laters) f();
    const dx = L.an.base.x - x, dz = L.an.base.z - z, d = Math.hypot(dx, dz), before = (dx * Math.sin(c) + dz * Math.cos(c)) / d, why = `${how} ${winner} at ${x},${z} turned ${yaw.toFixed(1)}`; assert.ok(d > 1.35, `${why}: ${d.toFixed(2)} m from him`); assert.ok(before < 0.35, `${why}: between him and the camera`);
  }
});
