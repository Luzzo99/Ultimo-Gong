// What the new entries of the menu stand on: the world ranking, the opponents of a quick fight, a friend's boxer that comes in a message.
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { Career } = await import('../web/src/career.js'), { ALL, FOES } = await import('../web/src/roster.js'), R = await import('../web/src/ranking.js'), M = await import('../web/src/mates.js'), C = await import('../web/src/challenge.js'), { TOP } = await import('../web/src/world.js');
const { playMatch } = await import('./bots.mjs'), { tallyOf } = await import('../web/src/stats.js');
const born = (extra = {}) => new Career({ read: () => ({ v: 1, id: 'p_nino', name: 'Nino Ferraro', lesson: true, born: 77, ...extra }), write() {} }), KO = { winner: 'p', how: 'KO', round: 1, time: 20 }, LOST = { winner: 'f', how: 'KO', round: 2, time: 30 };

test('every piece that can be worn has its number in the text for a friend, and no two the same', async () => {
  const { GEAR } = await import('../web/src/career.js'); for (const g of GEAR) assert.ok(C.KIT[g.slot].includes(g.id), `${g.slot} ${g.id}`); for (const L of Object.values(C.KIT)) assert.equal(new Set(L).size, L.length);
  assert.deepEqual([C.KIT.gloves[9], C.KIT.shorts[9], C.KIT.boots[6]], ['g_mondo', 't_cinque', 'b_lanterne'], 'the places of the texts already sent');
});
test('the ranking holds everybody once, in order, and a win never takes a place away', () => {
  const c = born(); let last = R.place(c.s).pos;
  const rows = R.table(c.s); assert.equal(rows.length, ALL.length + 1); assert.equal(new Set(rows.map((r) => r.id || 'me')).size, rows.length); rows.forEach((r, i) => { assert.equal(r.pos, i + 1); if (i) assert.ok(rows[i - 1].points >= r.points); });
  assert.equal(rows.filter((r) => r.me).length, 1);
  for (const f of FOES) { c.settle(f, KO); const now = R.place(c.s).pos; assert.ok(now <= last, `${f.id}: from ${last} to ${now}`); last = now; }
  assert.ok(last < R.place(born().s).pos, 'nine wins take him up'); const w = R.weights(R.table(c.s)); assert.equal(w.reduce((a, x) => a + x.n, 0), ALL.length + 1); assert.equal(w.filter((x) => x.mine).length, 1);
});
test('the belts: whoever has not won one sees who holds it', () => { const b = R.belts(born().s); assert.ok(b.length >= 7); for (const x of b) { assert.ok(!x.me); assert.ok(x.holder && x.holder !== 'me'); } });

test('there is somebody to fight from the first minute, and he is fair', () => {
  const c = born(), seen = new Set(); assert.ok(M.matesOf(c.s).length >= 3); assert.ok(!M.matesOf(c.s).includes('p_nino'));
  for (let i = 1; i < 60; i++) { const q = M.quick(c.s, i); assert.ok(q.free && q.foe && q.arena && q.song); assert.ok(q.foe.id !== c.s.id); seen.add(q.foe.id); } assert.ok(seen.size >= 3, `only ${seen.size} different ones`);
  for (const id of Object.keys(M.MATES)) for (const lv of [0, 4, TOP]) { const f = M.mate(id, lv); for (const k of ['hp', 'dmg', 'speed']) if (k in f) assert.ok(f[k] > 0 && Number.isFinite(f[k]), `${id} ${lv} ${k}`); assert.ok(f.lines.win && f.look); }
});
test('a mate or a friend can really be fought, and it leaves no mark on the career but experience', () => {
  const c = born(), foes = [M.mate('p_malik', 1), M.mate('p_kenji', 6), C.rival(C.unpack(C.pack(born({ name: 'Luca', id: 'p_rocco', south: true }))))];
  for (const foe of foes) { const r = playMatch({ stats: c.s.stats, foe, seed: 3, skill: 'average' }), s = r.m || r.match || r; const was = JSON.stringify([c.s.purse, c.s.rec, c.s.beaten]); assert.ok(s.p.stat.landed > 3, `${foe.id}: he has not been hit`); assert.ok(s.f.stat.landed > 0, `${foe.id} has not landed`); c.earn('me', { winner: 'p', how: 'KO', round: 1, time: 20 }, tallyOf(s), foe, true); assert.equal(JSON.stringify([c.s.purse, c.s.rec, c.s.beaten]), was); }
});

test('a boxer in a message comes out as he went in', () => {
  const c = born({ name: 'Nina D’Alò', south: true }), t = C.pack(c), b = C.unpack(t); assert.match(t, /^S1-[0-9A-Z]+$/); assert.ok(t.length < 200);
  assert.equal(b.name, 'Nina D’Alò'); assert.equal(b.id, 'p_nino'); assert.equal(b.south, true); const st = c.boxer('me').stats; for (const k of C.TEN) assert.ok(Math.abs(b.stats[k] - st[k]) <= 0.5, k);
  for (const around of [`Ciao! ${t} a dopo`, t.toLowerCase(), `https://esempio.it/gioco/#sfida=${t}`]) assert.equal(C.find(around).c?.name, 'Nina D’Alò', around);
});
test('what is not a boxer says what is wrong with it, and never breaks', () => {
  const t = C.pack(born()); assert.equal(C.judge(born(), 'ciao').k, 'none'); assert.equal(C.judge(born(), '').k, 'none');
  assert.equal(C.judge(born({ born: 9 }), t.slice(0, -6)).k, 'broken'); assert.equal(C.judge(born({ born: 9 }), t.slice(0, 20) + (t[20] === 'A' ? 'B' : 'A') + t.slice(21)).k, 'broken', 'a changed letter is noticed');
  assert.equal(C.judge(born(), t).k, 'own'); assert.ok(['ready', 'start'].includes(C.judge(born({ born: 9, name: 'Altro' }), t).k)); assert.equal(C.judge(born(), t.replace('S1-', 'S9-')).k, 'newer');
  let x = 7; const rnd = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); for (let i = 0; i < 3000; i++) { const s = 'S1-' + Array.from({ length: 1 + Math.floor(rnd() * 90) }, () => '0123456789ABCDEFGHJKMNPQRSTVWXYZ'[Math.floor(rnd() * 32)]).join(''); const j = C.judge(born(), s); assert.ok(j && j.k); if (j.c) for (const k of C.TEN) assert.ok(j.c.stats[k] >= 0 && j.c.stats[k] <= 100); }
});
test('a name cannot carry anything but a name', () => { for (const bad of ['<img src=x onerror=1>', '"><script>', 'a\u202Eb', '   ', 'x'.repeat(400)]) { const n = C.cleanName(bad); assert.doesNotMatch(n, /[<>"&\u202a-\u202e]/); assert.ok(n.length <= 40); } });
test('the answer carries how it went, seen by whoever has written it', () => {
  const me = born({ born: 5, name: 'Nino' }), friend = born({ born: 9, name: 'Luca', id: 'p_malik' }), his = C.unpack(C.pack(friend)), l = C.reply(me, his, { winner: 'p', how: 'KO', round: 2 }, 'https://esempio.it/gioco/');
  const j = C.judge(friend, l.text); assert.ok(j.answer, 'the friend is told'); assert.equal(j.answer.won, true); assert.equal(j.answer.round, 2); assert.equal(j.c.name, 'Nino'); assert.ok(!C.judge(born({ born: 11, name: 'Terzo' }), l.text).answer, 'nobody else is'); assert.ok(l.copy.includes(l.text) || l.copy.includes('#sfida='));
});
test('on even terms he comes at the level of the one in this corner', () => {
  const c = born(), strong = born({ born: 9, name: 'Luca', id: 'p_malik', stats: { power: 9, speed: 9, wind: 9, chin: 9 } }), his = C.unpack(C.pack(strong)), as = C.duel(c, his), even = C.duel(c, his, { even: true });
  assert.ok(even.foe.lv < as.foe.lv, `${as.foe.lv} and ${even.foe.lv}`); assert.ok(as.free && as.guest);
});
test('name, face and stance change without touching the career', () => { const c = born(); c.settle(FOES[0], KO); c.settle(FOES[1], LOST); const was = JSON.stringify([c.s.rec, c.s.purse, c.s.beaten, c.s.stats]); c.identity({ name: '  Rocco   Neri ', id: 'p_rocco', south: true }); assert.equal(c.s.id, 'p_rocco'); assert.equal(c.s.south, true); assert.match(c.s.name, /^Rocco Neri$/); assert.equal(JSON.stringify([c.s.rec, c.s.purse, c.s.beaten, c.s.stats]), was); c.identity({ id: 'nessuno' }); assert.equal(c.s.id, 'p_rocco'); });
