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
