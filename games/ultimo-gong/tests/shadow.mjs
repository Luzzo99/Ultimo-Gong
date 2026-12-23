// Two boxers without graphics: the real match, the real footwork and the real animator, measured frame by frame.
import './three.mjs';
const { Rig } = await import('../web/src/rig.js');
const { Animator } = await import('../web/src/anim.js');
const { hasteOf, newPair, watch } = await import('../web/src/pair.js');
const { ahead } = await import('../web/src/feet.js');
const { boxerGeometry } = await import('../web/src/mesh.js');
const { Match, DT, playerSpec } = await import('../web/src/sim.js');
const { FOES } = await import('../web/src/roster.js');

const joints = {};
export function body(id) { const J = (joints[id] ||= boxerGeometry(id, 0, 0).J), rig = new Rig(J); return { rig, squash: { L: 0, R: 0 }, gaze: { x: 0, y: 0 }, tension: [0, 0], set() {}, flex(l, r) { this.tension = [l, r]; }, sync() { rig.commit(); } }; }
export const foeOf = (id) => FOES.find((r) => r.id === id) || FOES[0];

/** Plays `seconds` at `fps`; `play(match, t, frame)` is the player. `each(frame, a, b, match)` sees every frame. */
export function shadow({ foe = 'metronomo', id = 'p_nino', seconds = 10, fps = 60, seed = 3, south = false, quiet = false, start = 1.7, play = () => {}, each = () => {} }) {
  const F = foeOf(foe), A = body(id), B = body(foe), a = new Animator(A, { south, seed: 1 }), b = new Animator(B, { south: !!F.south, style: foe, seed: 2 });
  const m = new Match({ player: playerSpec({ power: 3, speed: 3, wind: 3, chin: 3 }), foe: F, seed, playerSouth: south, size: { p: A.rig.scale, f: B.rig.scale } }), c = newPair(), dt = 1 / fps;
  const both = (rem = 0) => { for (const [n, x] of [[a, m.p], [b, m.f]]) { if (n.fall) continue; const q = ahead(x, rem); n.base.x = q.x; n.base.z = q.z; n.base.yaw = q.yaw; } };
  m.stand(start); both(); for (const n of [a, b]) n.place(n.base.x, n.base.z, n.base.yaw); watch(c, a.base, b.base);
  m.start(); let acc = 0;
  for (let i = 0; i < seconds * fps; i++) {
    play(m, i * dt, i); if (quiet) { m.ai.wait = 9; m.ai.reacts = () => {}; }
    acc += dt; while (acc >= DT) { acc -= DT; m.step(); }
    for (const e of m.drain()) {
      const T = e.who === 'p' ? a : b, W = e.who === 'p' ? b : a;
      if (e.ev === 'hit') { T.react(e); W.recoil(e); } else if (e.ev === 'block') { T.react({ ...e, power: Math.min(1, e.power / 12) }); W.recoil({ ...e, power: 0.5 }); } else if (e.ev === 'parry') W.react(e); else if (e.ev === 'guardbreak') T.react(e); else if (e.ev === 'shove') b.thrust = 1;
    }
    if (m.phase !== 'fight') break;
    both(acc); watch(c, a.base, b.base, dt, hasteOf(m.p, m.clock));
    a.update(dt, m.p, b, { rem: acc }); b.update(dt, m.f, a, F.beat ? { rem: acc, beat: m.ai.beatT / F.beat } : { rem: acc });
    each(i, a, b, m, c);
  }
  return { a, b, m, c };
}
