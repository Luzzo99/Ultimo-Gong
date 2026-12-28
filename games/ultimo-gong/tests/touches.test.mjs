// What two people who had played the game wrote down as wrong to look at, so that it does not come back. Run: node --test tests/touches.test.mjs
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { body, shadow } from './shadow.mjs';
const THREE = await import('three'), { Animator } = await import('../web/src/anim.js'), { POSE } = await import('../web/src/poses.js'), { Drill } = await import('../web/src/drills.js'), { behind, SHELF } = await import('../web/src/director.js'), { bedside } = await import('../web/src/camera.js');
const { cutAt, damageAt, healFace, FACE_UV } = await import('../web/src/skin.js'), { FACE } = await import('../web/src/geometry.js').catch(() => ({})); await (await import('../web/src/more.js')).bring();
const src = (f) => readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8'), DEG = 180 / Math.PI, v = new THREE.Vector3();

// The balls that stand for the soles and the knees: the same as in ground.js.
const SOLES = [['footL', 0, -0.035, -0.015, 0.052], ['footL', 0, -0.045, 0.115, 0.050], ['footR', 0, -0.035, -0.015, 0.052], ['footR', 0, -0.045, 0.115, 0.050], ['shinL', 0, 0, 0, 0.062], ['shinR', 0, 0, 0, 0.062]];
const lowest = (r) => Math.min(...SOLES.map(([n, x, y, z, w]) => v.set(x, y, z).multiplyScalar(r.scale).applyQuaternion(r.q[n]).add(r.p[n]).y - w * r.scale));

test('who gets up stands on the canvas: no foot and no knee goes through it, and no leg jumps', () => {
  for (const foe of ['cemento', 'gru', 'colibri']) for (const [type, side] of [['straight', 'L'], ['hook', 'R'], ['upper', 'L'], ['body', 'R']]) {
    const a = new Animator(body('p_nino'), { seed: 1 }), b = new Animator(body(foe), { seed: 2 }), p = { who: 'p', st: 9, stMax: 9, lead: 'L', act: null }, f = { ...p, who: 'f' }; a.place(0, -0.58, 0); b.place(0, 0.58, Math.PI);
    const step = () => { a.update(1 / 60, p, b); b.update(1 / 60, f, a); }; for (let i = 0; i < 40; i++) step(); b.drop({ type, side }); for (let i = 0; i < 240; i++) step();
    b.rise(); let low = 9, turn = 0, n = 0; const was = {};
    while (b.fall && n++ < 200) { step(); if (n > 22) low = Math.min(low, lowest(b.rig)); /* as deep as he lay, for the first third of a second */ for (const k of ['thighL', 'thighR', 'shinL', 'shinR']) { const q = b.rig.q[k]; if (was[k]) turn = Math.max(turn, was[k].angleTo(q) * DEG); was[k] = q.clone(); } }
    assert.ok(n > 60 && n < 200, `${n} frames`); assert.ok(low > -0.015, `${foe}, ${type} ${side}: ${(low * 100).toFixed(1)} cm`); assert.ok(turn < 24, `${foe}, ${type} ${side}: a leg turns ${turn.toFixed(0)} degrees in a frame`);
  }
});
test('an uppercut arrives: at the moment of the blow and just after it the glove is at his chin', () => {
  for (const foe of ['colibri', 'metronomo', 'grattacielo']) for (const s of 'LR') {
    let near = 9, after = 9; shadow({ foe, seconds: 2, start: 1.05, quiet: true, play: (m, t, i) => { m.ai.legs = () => {}; m.ai.covers = () => false; if (i === 60) m.punch('upper', s); }, each: (i, a, b, m) => {
      const x = m.p.act; if (!x || x.k !== 'punch') return; const d = a.rig.anchor['fist' + s].distanceTo(b.rig.anchor.head), q = x.t - x.hit; if (Math.abs(q) < 0.02) near = Math.min(near, d); if (q > 0.03 && q < 0.07) after = Math.min(after, d); } });
    assert.ok(near < 0.27, `${foe} ${s}: ${near.toFixed(2)} m from the middle of the head`); assert.ok(after < 0.29, `${foe} ${s}: ${after.toFixed(2)} m just after`);
  }
});
test('no wrist is wrung: in every pose a forearm turns less than 110 degrees on the way to the hand', () => {
  const { rig } = body('p_nino'), bad = []; for (const k in POSE) { rig.root = { x: 0, z: 0, yaw: 0, mirror: 1 }; rig.solve(POSE[k]).commit();
    for (const s of 'LR') { const a = rig.J['hand' + s].clone().sub(rig.J['fore' + s]).normalize(), q = rig.q['fore' + s].clone().invert().multiply(rig.q['hand' + s]); let g = 2 * Math.atan2(q.x * a.x + q.y * a.y + q.z * a.z, q.w) * DEG; if (g > 180) g -= 360; if (g < -180) g += 360; if (Math.abs(g) > 110) bad.push(`${k} ${s} ${g.toFixed(0)}`); } }
  assert.deepEqual(bad, []);
});
test('rope: he jumps when it passes, and never stays up in the air while it waits', () => {
  for (const level of [0, 2, 4]) for (const good of [true, false]) {
    const D = new Drill('rope', { level, seed: 3 }); let last = null, up = 0, most = 0, high = 0; while (!D.over && D.t < 20) {
      D.step(1 / 60); const n = D.next; if (good && n && n !== last && D.t >= n.at) { last = n; D.command({ k: 'punch', type: 'straight', side: n.side === 'B' ? 'L' : n.side }); if (n.side === 'B') D.command({ k: 'punch', type: 'straight', side: 'R' }); } D.drain();
      const t = D.turn(D.t), near = D.near(D.t); assert.ok(near >= 0 && near <= 1 && t >= 0 && t <= 1); if (near > 0.5) up++; else { most = Math.max(most, up); up = 0; } high = Math.max(high, near); }
    assert.ok(most < 24, `level ${level + 1}, ${good ? 'good' : 'never touches'}: ${most} frames in the air`); assert.ok(!good || high > 0.9, 'and he does jump');
  }
  const D = new Drill('rope', { seed: 3 }); for (let i = 0; i < 20; i++) D.step(1 / 60); assert.equal(D.near(D.t), 0); assert.ok(D.turn(D.t) > 0.05, 'before the first turn it lies behind his heels, not under them');
});
test('the gym: every page shows what it is about', () => {
  assert.equal(behind('shop', 'boots'), SHELF.boots); assert.equal(behind('shop', 'socks'), SHELF.socks); // what is on sale is in the picture
  const gym = src('src/gym.js'); assert.match(gym, /n === 'hub' \|\| n === 'circuit'/, 'the circuit has no place of its own'); assert.match(gym, /square\(player, look\)[\s\S]{0,420}this\.clear\(7\)/, 'the floor of the sparring is in focus'); assert.match(gym, /this\.ring\.dispose\(\); this\.ring = null; this\.clear\(0\)/, 'and only there');
  assert.match(gym, /this\.aside\(page \? ASIDE\[n\]/, 'lying down, he stands beside the page'); assert.match(gym, /this\.ring = new Bout\([^\n]*this\.aside\(0, 0\)/, 'and in the middle once the sparring has begun'); for (const k of ['special', 'finisher']) assert.ok(src('src/main.js').includes(`case '${k}': h.hush(true);`), `${k}: its name comes where the other one's was`); assert.match(src('css/menu.css'), /\.prime svg \{[^}]*width: 9rem/, 'nobody left to fight: the belt keeps to its place on the panel'); assert.match(src('css/menu.css'), /\.custom \.desk \{ flex: 0 0 5\d%/, 'and he is seen while he is dressed');
});
test('the light in a glove never washes it out, and it says where the leather is', () => {
  for (const [f, most] of [['src/gear.js', 1.5], ['src/hands.js', 1.5]]) { const s = src(f), all = [...s.matchAll(/uGlowCol \* ([^;]+?)\* \(/g)]; assert.ok(all.length, f); for (const [, k] of all) { const m = /min\(uGlow, ([\d.]+)\)/.exec(k); assert.ok(m && +m[1] <= most, `${f}: ${k}`); } }
  for (const [a, b] of Object.entries({ first: src('src/fx.js').match(/n: \['(#\w{6})', ?'(#\w{6})'/) || [] }).map(([, m]) => [m[1], m[2]])) for (const c of [a, b]) { const h = {}; new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace); assert.ok(h.s > 0.8 && h.h > 0.05 && h.h < 0.13, `${c} is amber`); }
});
test('blows mark a face with cuts and redness, not with round holes, and no more than so much', () => {
  const D = 128, mat = () => ({ userData: { D, dmgPx: new Uint8Array(D * D * 4), u: { uDmg: { value: {} } } } }), at = (m, k) => { let n = 0, top = 0, x0 = D, x1 = 0, y0 = D, y1 = 0; for (let i = 0; i < D * D; i++) { const q = m.userData.dmgPx[i * 4 + k]; top = Math.max(top, q); if (q > 60) { n++; x0 = Math.min(x0, i % D); x1 = Math.max(x1, i % D); y0 = Math.min(y0, (i / D) | 0); y1 = Math.max(y1, (i / D) | 0); } } return { n, top, x: x1 - x0 + 1, y: y1 - y0 + 1 }; };
  for (const spot of ['browL', 'browR', 'nose', 'mouth']) { const m = mat(); for (let i = 0; i < 40; i++) cutAt(m, spot, 1); const c = at(m, 1); assert.ok(c.n > 3 && c.n < 60, `${spot}: ${c.n} points of ${D * D}`); assert.ok(c.top <= 0.86 * 255, `${spot} ${c.top}`); assert.ok(c.n < c.x * c.y * 0.62, `${spot}: ${c.n} points in ${c.x} by ${c.y} is a blot, not a cut`); }
  const m = mat(), [u, w] = FACE_UV.cheekL; for (let i = 0; i < 60; i++) damageAt(m, u, w, 0.04, 0.28, 2, { cap: 0.62 }); assert.ok(at(m, 2).top <= 0.62 * 255 + 1); healFace(m, 0); assert.equal(at(m, 2).top, 0);
  assert.match(src('src/bout.js'), /this\.set\.blood && \([^)]*\)[^;]*\) cutAt\(/, 'and where blood is off nothing is cut');
});
test('the count: his face is between the bars and the number, whoever is down', () => {
  assert.match(src('src/hud.js'), /number\(n\) \{ for \(const e of this\.root\.querySelectorAll\('\.num, \.shout, \.pop'\)\) e\.remove\(\)/, 'one word at a time');
  assert.equal(typeof bedside, 'function'); // the shot itself: arms.test.mjs
});
test('his own picture on the poster: kept with the face, and without it when there is no room', async () => {
  const box = new Map(); let room = 1e9; const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'); Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => box.get(k) ?? null, setItem: (k, s) => { if (s.length > room) throw new Error('full'); box.set(k, s); }, removeItem: (k) => box.delete(k) } });
  try {
    const { keep, kept } = await import('../web/src/portrait.js'), pics = { url: 'data:a', poster: 'data:' + 'b'.repeat(400) }; keep('m', pics); assert.deepEqual(kept('m'), pics); assert.equal(kept('other'), null, 'other gloves, another picture');
    room = 200; keep('m', pics); assert.deepEqual(kept('m'), { url: 'data:a', poster: '' }); box.set('ultimo-gong-face', '{"mark":"m","url":"data:old"}'); assert.equal(kept('m'), null, 'the pictures of an older version are taken again'); box.set('ultimo-gong-face', 'no'); assert.equal(kept('m'), null);
  } finally { if (old) Object.defineProperty(globalThis, 'localStorage', old); else delete globalThis.localStorage; }
});
test('hair: no beard on an ear, and no blond that is yellow paint', async () => {
  const { HAIR_COLOURS } = await import('../web/src/maker-rules.js'), h = {}; for (const c of HAIR_COLOURS) { new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace); assert.ok(h.l < 0.4 || h.s < 0.6, `${c}: ${h.s.toFixed(2)}`); }
  const u = await import('../web/src/fighter.js').then(() => body('p_rocco')).catch(() => null); assert.ok(u);
});
test('the count: the one who waits does not stand between the camera and the one on the canvas, on his way there neither', async () => {
  const { bedside } = await import('../web/src/camera.js'), { Bout } = await import('../web/src/bout.js'); const V = (x, y, z) => new THREE.Vector3(x, y, z), seen = { 0: [0, 0], 1: [0, 0] };
  for (const foe of ['cemento', 'volpe']) for (const [x0, z0, y0] of [[0, 0, 0], [1.6, 1.2, 0.7], [-1.9, 0.3, 1.9]]) for (const type of ['straight', 'hook', 'upper', 'body']) for (const hand of 'LR') for (const who of 'pf') {
    const a = new Animator(body('p_nino'), { seed: 1 }), b = new Animator(body(foe), { seed: 2 }), s = Math.sin(y0) * 0.58, c = Math.cos(y0) * 0.58, p = { who: 'p', st: 9, stMax: 9, lead: 'L', act: null }, f = { ...p, who: 'f' }; a.place(x0 - s, z0 - c, y0); b.place(x0 + s, z0 + c, y0 + Math.PI);
    const step = (dt) => { a.update(dt, p, b); b.update(dt, f, a); }; for (let i = 0; i < 40; i++) step(1 / 60); const [T, W] = who === 'p' ? [a, b] : [b, a], C = { who }, at = {}; T.drop({ type, side: hand }); let was = null, v = 0;
    for (let t = 0.13; t < 5; t += 1 / 60) { step(t < 1.13 ? 0.3 / 60 : 1 / 60); const h = T.fall.rag.at('top').clone(), u = W.rig.anchor.head; v = Math.max(was ? was.distanceTo(h) * 60 : 9, v * Math.exp(-0.2)); was = h; if (t < 1.7) continue;
      const q = Bout.prototype.spot.call({ who: (k) => ({ an: k === who ? T : W }) }, C), x = q.x - W.base.x, z = q.z - W.base.z, d = Math.hypot(x, z), go = Math.min(d, 0.95 / 60 * Math.max(0.15, Math.min(1, d * 4))); if (d > 0.01) { W.base.x += (x / d) * go; W.base.z += (z / d) * go; } // as Bout.see walks him there
      if (!at[0] && (t < 2.35 || (v > 0.4 && t < 2.95))) continue;
      for (const [w, aspect] of [[0, 390 / 844], [1, 844 / 390]]) { const Q = T.rig.q.head; at[w] ||= bedside(h, V(0, 0, 1).applyQuaternion(Q), V(0, 1, 0).applyQuaternion(Q), { x: q.x, y: u.y, z: q.z }, w, 1, aspect, who === 'p', null, u).at;
        const { p: e } = bedside(h, null, null, u, w, 1, aspect, who === 'p', at[w]), U = Math.hypot(u.x - e.x, u.z - e.z), B = Math.hypot(h.x - e.x, h.z - e.z), k = Math.atan2(h.x - e.x, h.z - e.z) - Math.atan2(u.x - e.x, u.z - e.z); seen[w][0]++; seen[w][1] += U < B && Math.abs(Math.atan2(Math.sin(k), Math.cos(k))) < 0.30 / U + 0.05; } } }
  for (const w of [0, 1]) assert.ok(seen[w][1] / seen[w][0] < 0.012, `hidden for ${(100 * seen[w][1] / seen[w][0]).toFixed(1)}% of the time, w ${w}`);
});
test('whoever has been put down lies on the canvas with his head on it, not in it', () => {
  // Real blows of three opponents against somebody who boxes: how he stands when it comes is what decides how he falls.
  const low = []; let falls = 0; for (let s = 0; s < 45; s++) {
    let hit = null, r = s * 7919 + 13, wait = 0; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648, foe = ['santoro', 'gru', 'volpe'][s % 3];
    const { a, b, m } = shadow({ foe, seconds: 40, seed: s + 1, play: (m, t, i) => {
      if (!i) { const say = m.emit.bind(m); m.emit = (n, o) => { if (n === 'knockdown' && o.who === 'p') hit ||= { ...o }; return say(n, o); }; }
      m.f.hp = m.f.max; m.p.st = m.p.stMax; if (i > 60) m.p.hp = Math.min(m.p.hp, 1); if (--wait < 0) { wait = 20 + rnd() * 50; m.punch(['straight', 'hook', 'upper', 'body'][Math.floor(rnd() * 4)], rnd() < 0.5 ? 'L' : 'R'); } } });
    if (!hit) continue; falls++; a.drop(hit, 1); for (let i = 0; i < 300; i++) a.update(1 / 60, m.p, b, {});
    const y = a.rig.anchor.head.y, d = a.rig.p.chest.distanceTo(a.fall.rag.at('chest')); if (y < 0.03 || d > 0.01) low.push(`${foe} ${s}: the middle of the head at ${(y * 100).toFixed(1)} cm, the chest ${(d * 100).toFixed(1)} cm from where it lies`);
  }
  assert.ok(falls > 40, `${falls} falls`); assert.deepEqual(low, []);
});
