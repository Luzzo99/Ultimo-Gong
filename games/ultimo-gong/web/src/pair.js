// Where the two boxers stand in the ring: they circle in short bursts, wander around the middle and step
// in and out of range. Numbers only, no graphics.

/** c: { x, z, yaw } is the middle of the pair; `out` is how far each boxer has stepped back (metres). */
export const newPair = () => ({ x: 0, z: 0, yaw: 0, vyaw: 0, tx: 0, tz: 0, dir: 1, go: 0, wait: 1.2, far: 0, still: 0, out: { p: 0, f: 0 }, want: { p: 0, f: 0 }, next: { p: 1.5, f: 0.8 } });

/** busy: someone is punching, slipping or taking a punch, so both set their feet. life: how restless each one is. */
export function circle(c, dt, { busy = false, life = { p: 1, f: 1 }, rnd = Math.random } = {}) {
  c.still = busy ? 0.35 : Math.max(0, c.still - dt);
  const calm = c.still > 0;
  c.wait -= dt; c.far -= dt;
  if (c.wait < 0) {
    if (c.go) { c.go = 0; c.wait = 0.6 + rnd() * 1.3; } else { c.go = 0.17 + rnd() * 0.15; c.wait = 0.8 + rnd() * 1.1; if (rnd() < 0.35) c.dir = -c.dir; }
  }
  if (c.far < 0) { c.far = 2.5 + rnd() * 3.5; const a = rnd() * 6.283, r = rnd() * 0.75; c.tx = Math.cos(a) * r; c.tz = Math.sin(a) * r; }
  c.vyaw += ((calm ? 0.02 : c.go || 0.03) * c.dir - c.vyaw) * (1 - Math.exp(-dt * (calm ? 6 : 3.2)));
  c.yaw += c.vyaw * dt;
  const k = 1 - Math.exp(-dt * (calm ? 0.15 : 0.6)); c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k;
  for (const w of ['p', 'f']) {
    c.next[w] -= dt;
    if (calm) { c.want[w] = 0; c.next[w] = Math.max(c.next[w], 0.5); } else if (c.next[w] < 0) { c.next[w] = 0.9 + rnd() * 2.2; c.want[w] = [0.08, 0.04, 0, -0.035][Math.floor(rnd() * 4)] * life[w]; }
    const d = c.want[w] - c.out[w], v = Math.min(Math.abs(d) * 11, 0.62) * dt; c.out[w] += Math.abs(d) <= v ? d : Math.sign(d) * v;
  }
}
