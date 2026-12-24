// The scenes of the menu, without pictures: nobody's joints jump, no foot goes through the floor, no number breaks, whatever is on.
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { body } from './shadow.mjs';
const THREE = await import('three'); const { Animator } = await import('../web/src/anim.js'); const A = await import('../web/src/acts.js'), M = await import('../web/src/moments.js'); const { SPOTS } = await import('../web/src/palace.js');

const actor = (id, o = {}) => { const f = body(id); return { fighter: f, animator: new Animator(f, { seed: 3, ...o }) }; };
const angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 57.3, look = new THREE.Vector3(0.95, 1.3, 8.3), RING = { x: 0, y: 1.4, z: 0 };
const H = actor('p_nino'), K = actor('p_malik'), C = actor('ada'), S = actor('p_rocco', { south: true });
/** Plays an act for T seconds. Gives back the widest step of a joint between two pictures, and the lowest that a toe has been. */
function play(act, men, T, each) {
  const last = new Map(); let worst = 0, low = 9; act.start();
  for (let i = 0; i < T * 60; i++) {
    act.step(1 / 60, { look }); if (each) each(i);
    for (const X of men) {
      const r = X.animator.rig, was = last.get(X), now = {};
      for (const k in r.q) { const q = r.q[k], p = r.p[k]; assert.ok(Number.isFinite(q.w + p.x + p.y + p.z), `${k} at ${i}`); now[k] = q.clone(); if (was && i > 2) worst = Math.max(worst, angle(was[k], q)); if (/toe/i.test(k)) low = Math.min(low, p.y); }
      last.set(X, now);
    }
  }
  act.end(); return { worst, low };
}
const still = (r, most) => { assert.ok(r.worst < most, `a joint turns ${r.worst.toFixed(0)}° in one picture`); assert.ok(r.low > -0.01, `a toe at ${r.low.toFixed(3)}`); };

test('two men spar in the ring: they touch, they slip, and they stay where the camera looks', () => {
  const act = new M.Spar({ A: K, B: S, spot: SPOTS.spar, seed: 4 }), seen = {}, on = act.event.bind(act); let far = 0, near = 9; act.event = (e) => { seen[e.ev] = (seen[e.ev] || 0) + 1; on(e); };
  still(play(act, [K, S], 40, () => { const { p, f, gap } = act.m; far = Math.max(far, Math.hypot((p.x + f.x) / 2 - act.mid.x, (p.z + f.z) / 2 - act.mid.z)); near = Math.min(near, gap); }), 80);
  assert.ok(seen.hit > 8, 'punches that land'); assert.ok(far < 1.1, `they wander ${far.toFixed(2)} m`); assert.ok(near > 0.9, 'never one inside the other');
  assert.ok(act.m.p.hp > 0 && act.m.f.hp > 0 && !act.m.p.downs && !act.m.f.downs, 'nobody is hurt in the menu');
});
test('the corner: she speaks, he breathes, and before the bell he gets up', () => {
  let up = 0; const act = new M.Corner({ A: H, B: C, spot: SPOTS.corner, seed: 2, rise: 9 }), on = act.say; act.say = (n, d) => { if (n === 'up') up++; on.call(act, n, d); };
  let sat = 0, stood = 0; still(play(act, [H, C], 14, (i) => { const y = H.animator.rig.p.head.y; if (i === 300) sat = y; if (i === 830) stood = y; }), 40);
  assert.ok(stood > sat + 0.3, `head from ${sat.toFixed(2)} to ${stood.toFixed(2)}`); assert.equal(up, 1);
});
test('the gong: the fist lands once, soon after it has been asked', () => {
  const heard = []; const act = new M.Strike({ A: H, spot: { x: 5.52, z: 5.74, yaw: 2.94 }, seed: 2, on: (e) => heard.push([e, act.t]) });
  still(play(act, [H], 3, (i) => { if (i === 60) act.hit(new THREE.Vector3(5.7, 1.45, 5.09)); }), 40);
  const g = heard.filter(([e]) => e === 'gong'); assert.equal(g.length, 1); assert.ok(g[0][1] > 1 && g[0][1] < 1.6, `at ${g[0][1].toFixed(2)}`);
});
test('alone, before a mirror, on the road, champion: calm bodies', () => {
  still(play(new M.Face({ A: H, B: S, spot: SPOTS.face, seed: 2 }), [H, S], 12), 25);
  { const act = new M.Dress({ A: H, spot: SPOTS.turn, seed: 2 }), L = ['gloves', 'shorts', 'boots', '', 'gloves', 'face']; still(play(act, [H], 12, (i) => { act.yaw += 0.42 / 60; if (i % 120 === 0) act.show(L[(i / 120) % 6]); }), 50); }
  still(play(new M.Glory({ A: H, spot: SPOTS.hero, seed: 2 }), [H], 8), 25);
  still(play(new M.Road({ A: H, spot: SPOTS.road, ring: RING, seed: 2 }), [H], 15), 45); still(play(new A.Idle({ A: H, spot: SPOTS.hero, ring: RING, seed: 2 }), [H], 20), 45);
});
test('the entrance: from the light to the camera, and there he stops', () => {
  const act = new A.Walk({ A: H, spot: { from: { x: 0, z: -14.2 }, to: { x: 0, z: -8.5 } }, rolling: true, finish: 'roar', seed: 2 }); still(play(act, [H], 10), 45);
  assert.ok(Math.abs(H.animator.rig.p.pelvis.z + 8.5) < 0.6, `he ends at ${H.animator.rig.p.pelvis.z.toFixed(2)}`);
});
