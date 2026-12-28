// The boxers as they are drawn: how many pieces, which of them only the lamp sees, in what order, and that whoever comes out of a save or out of the maker is dressed.
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const THREE = await import('three');
/** Node has no canvas: this one takes every stroke and gives back an empty picture. */
const ctx = (c) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? c : k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => { const W = h === undefined ? x : w, H = h === undefined ? y : h; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; } : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, style: {} }; c.getContext = () => (c.ctx ??= ctx(c)); return c; }, createElementNS: () => ({ style: {} }) };
globalThis.Image ??= class { naturalWidth = 8; naturalHeight = 8; async decode() {} };
const { Fighter } = await import('../web/src/fighter.js'), { LOOKS } = await import('../web/src/looks.js'), { ORDER, SHADE } = await import('../web/src/quality.js');
const { loadMasks } = await import('../web/src/skin.js'); await loadMasks(undefined, true);
const make = (id, o = {}) => new Fighter(id, { ...LOOKS[id], ...o }, { level: 1, hairLayers: 3 });


test('a boxer is seven things to draw and his hair: both eyes are one, both boots are one, and only the lamp sees the light body that casts his shadow', () => {
  const f = make('metronomo'), all = f.group.children, eye = new THREE.Layers(), seen = all.filter((o) => o.layers.test(eye) && o.visible && o !== f.hair);
  assert.equal(f.eyes.count, 2); assert.equal(f.boots.length, 1); assert.equal(seen.length, 7, seen.map((o) => o.material.type).join()); assert.equal(all.filter((o) => !o.layers.test(eye)).length, 1);
  assert.ok(f.shade.castShadow); assert.equal(f.shade.layers.mask, 1 << SHADE); assert.equal(f.body.castShadow, false); eye.enable(SHADE); assert.ok(f.shade.layers.test(eye));
  const p = f.boots[0].geometry.attributes.position, i = f.boots[0].geometry.index.array; let l = 0, r = 0; for (let k = 0; k < p.count; k++) if (p.getX(k) > 0) l++; else r++; assert.equal(l, r, 'a left one and a right one'); assert.equal(Math.max(...i), p.count - 1);
});

test('his eyes sit in his head wherever he looks, and every number of the picture is a number', () => {
  const f = make('metronomo'), m = new THREE.Matrix4(), at = new THREE.Vector3(); f.gaze.x = 0.2; f.gaze.y = -0.3; f.sync(); const a = f.eyes.instanceMatrix.array; assert.ok([...a].every(Number.isFinite));
  for (let i = 0; i < 2; i++) { f.eyes.getMatrixAt(i, m); at.setFromMatrixPosition(m); assert.ok(at.distanceTo(f.rig.p.head) < 0.2, 'in the head'); assert.ok(Math.sign(at.x - f.rig.p.head.x) !== 0); }
});

test('he is drawn before the hall that he hides, but after a sky that is painted over everything', () => {
  const f = make('metronomo'), S = new THREE.Scene(), P = new THREE.Group(), sky = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ depthTest: false })); S.add(f.group); f.sync();
  assert.equal(f.body.renderOrder, ORDER.boxer); assert.ok(f.gloves.L.renderOrder < f.body.renderOrder && f.body.renderOrder < f.eyes.renderOrder && f.eyes.renderOrder < ORDER.ring);
  sky.renderOrder = -6; P.add(sky); S.add(P); f.sync(); for (const o of f.group.children) if (o !== f.shade) assert.ok(o.renderOrder > -6 && o.renderOrder < 0); P.visible = false; f.sync(); assert.equal(f.body.renderOrder, ORDER.boxer);
});

test('whoever is dressed wears long trousers that reach the boot, made of the same points as the trunks', async () => {
  const { ADA } = await import('../web/src/looks.js'), f = new Fighter('ada', ADA, { level: 1, hairLayers: 3 }), g = f.trunks.geometry, p = g.attributes.position, w = g.attributes.skinWeight, top = f.boots[0].geometry; top.computeBoundingBox();
  assert.ok([...p.array, ...w.array, ...g.attributes.normal.array].every(Number.isFinite)); assert.ok(g.boundingBox.min.y < top.boundingBox.max.y, 'over the boot'); assert.equal(p.count, make('metronomo').trunks.geometry.attributes.position.count);
  for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 0.01); f.sync();
});

test('what stands close to the skin is told to it without a jump, and a card is shot in the same light whatever hall is on', async () => {
  const a = make('metronomo'), b = make('volpe'), S = new THREE.Group(), N = a.skinMat.userData.u.uNear.value; S.add(a.group, b.group); b.sync(); a.sync(); const fin = () => N.every((v) => [v.x, v.y, v.z, v.w].every(Number.isFinite));
  assert.ok(fin()); assert.equal(N.length, 6); assert.ok(N.slice(0, 5).every((v) => v.w > 0.03 && v.w < 0.15)); const head = a.rig.anchor.head, L = b.rig.anchor.fistL, R = b.rig.anchor.fistR; b.rig.p.handL.copy(L); b.rig.p.handR.copy(R);
  const at = (l, r) => { for (const [p, q, d] of [[L, b.rig.p.handL, l], [R, b.rig.p.handR, r]]) { p.copy(head); p.x += d; q.copy(p); } a.near(); return N[5].w; };
  assert.ok(at(0.2, 0.6) > 0.08); assert.ok(at(0.300, 0.301) < 0.002 && at(0.301, 0.300) < 0.002, 'the two fists as near as each other'); assert.ok(at(0.2, 5) > 0.08 && fin()); assert.ok(Math.abs(N[5].x - head.x - 0.2) < 1e-6); assert.ok(at(3, 4) === 0, 'far away');
  const { BOUNCE, EXTRA, TIER } = await import('../web/src/quality.js'), { shoot } = await import('../web/src/portrait.js'), warn = console.warn; EXTRA.value = 0.7; TIER.value = 1; BOUNCE.value.setRGB(0.3, 0.2, 0.1);
  let seen = null; const gl = new Proxy({ xr: {}, coordinateSystem: 2000, state: { buffers: { depth: { getReversed: () => false } } }, extensions: { has: () => true }, capabilities: {}, toneMapping: 0, autoClear: true, getClearAlpha: () => 1, getClearColor: (c) => c, render(sc) { if (sc.children.some((o) => o.userData.rig)) seen = [EXTRA.value, TIER.value, BOUNCE.value.r]; } }, { get: (o, k) => (k in o ? o[k] : () => null) });
  console.warn = () => {}; shoot(gl, 'metronomo', LOOKS.metronomo); console.warn = warn; assert.deepEqual(seen, [0, 3, 0], 'in its own light');
  assert.deepEqual([EXTRA.value, TIER.value, BOUNCE.value.r], [0.7, 1, 0.3]); EXTRA.value = 0; TIER.value = 2; BOUNCE.value.setRGB(0, 0, 0);
});

test('the thread of a glove knows how far along its seam it is, and the leather has no facets', async () => {
  const { gloveGeometry } = await import('../web/src/gear.js');
  for (const side of [1, -1]) {
    const g = gloveGeometry(side), run = g.attributes.run.array, seam = g.attributes.panel, p = g.attributes.position, n = g.attributes.normal, idx = g.index.array; let on = 0, worst = 0;
    assert.equal(run.length, p.count); assert.ok([...run, ...n.array].every(Number.isFinite)); for (let i = 0; i < n.count; i++) assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.02);
    for (let i = 0; i < run.length; i++) if (seam.getY(i) > 0.45) { on++; assert.ok(run[i] >= 0 && run[i] < 1.2, 'metres of thread'); }
    assert.ok(on > 200); for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3]; if (seam.getY(a) > 0.45 && seam.getY(b) > 0.45) worst = Math.max(worst, Math.abs(run[a] - run[b]) - Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b))); }
    assert.ok(worst < 1e-4, 'two points of a seam are never further apart along it than they are');
  }
});
