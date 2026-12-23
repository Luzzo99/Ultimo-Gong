import test from 'node:test';
import assert from 'node:assert/strict';
import { Drill, LEN } from '../web/src/drills.js';

const run = (kind, act, seed = 3, south = false) => {
  const d = new Drill(kind, { seed, south }); let guard = 0; const ev = [];
  while (!d.over && guard++ < 120 * 90) { d.step(1 / 120); act(d); ev.push(...d.drain()); }
  return { d, ev };
};
const player = (off) => (d) => {
  const n = d.next; if (!n) return;
  if (d.kind === 'dodge') {
    if (n.type === 'body') { if (!n.g && d.t > n.at - 0.3) { n.g = 1; d.command({ k: 'guard', on: true }); } } else { if (d.guard >= 0) d.command({ k: 'guard', on: false }); if (!n.s && d.t > n.at - 0.16 + off) { n.s = 1; d.command({ k: 'dodge', dir: n.side === 'L' ? -1 : 1 }); } }
  } else if (d.t >= n.at + off) d.command({ k: 'punch', type: n.type || 'straight', side: n.side });
};
for (const kind of ['bag', 'mitts', 'rope', 'dodge']) {
  test(`${kind}: perfect timing scores 100, doing nothing scores 0, and it always ends`, () => {
    const a = run(kind, player(0)), b = run(kind, () => {});
    assert.equal(a.d.score, 100); assert.ok(a.d.n > 12, `only ${a.d.n} notes`);
    assert.equal(b.d.score, 0); assert.ok(b.d.t < LEN + 4);
    assert.equal(a.ev.filter((e) => e.ev === 'end').length, 1);
  });
  test(`${kind}: sloppy timing lands in between`, () => { const s = run(kind, player(kind === 'dodge' ? -0.12 : 0.15)).d.score; assert.ok(s > 25 && s < 96, `score ${s}`); });
}
test('mitts: the wrong hand is a miss, and a southpaw gets mirrored calls', () => {
  const w = run('mitts', (d) => { const n = d.next; if (n && d.t >= n.at) d.command({ k: 'punch', type: n.type, side: n.side === 'L' ? 'R' : 'L' }); });
  assert.equal(w.d.score, 0);
  const o = new Drill('mitts', { seed: 5 }), s = new Drill('mitts', { seed: 5, south: true });
  for (let i = 0; i < 400; i++) { o.step(1 / 60); s.step(1 / 60); }
  assert.ok(o.notes.every((n, i) => n.side !== s.notes[i].side && n.type === s.notes[i].type));
});
test('dodge: stepping towards a hook does not work', () => {
  const r = run('dodge', (d) => { const n = d.next; if (n && !n.s && d.t > n.at - 0.16) { n.s = 1; d.command({ k: 'dodge', dir: n.side === 'L' ? 1 : -1 }); } });
  const h = r.d.n; assert.ok(h > 10 && r.d.score < 75);
});
test('bag and rope positions stay finite and bounded', () => {
  const act = player(0.05), seen = { b: [], r: [] };
  run('bag', (d) => { act(d); seen.b.push(d.bag()); }); run('rope', (d) => { if (Math.random() < 0.9) act(d); seen.r.push(d.turn()); });
  assert.ok(seen.b.every((x) => Number.isFinite(x) && Math.abs(x) < 0.6)); assert.ok(seen.r.every((x) => Number.isFinite(x) && x >= 0 && x <= 1.01));
});
