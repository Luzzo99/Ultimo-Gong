// The places without a ring, put up and moved for a few pictures as the game does: the road by the sea is an Arena with other things in it, and a name used by both would stop the game there.
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const THREE = await import('three');
/** Node has no canvas: this one takes every stroke and gives back an empty picture. */
const ctx = (c) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? c : k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => { const W = h === undefined ? x : w, H = h === undefined ? y : h; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; } : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(k) ? () => ({ addColorStop() {} }) : () => null) });
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, style: {} }; c.getContext = () => (c.ctx ??= ctx(c)); return c; }, createElementNS: () => ({ style: {} }) };
THREE.PMREMGenerator.prototype.fromScene = () => new THREE.WebGLRenderTarget(4, 4); THREE.PMREMGenerator.prototype._compileMaterial = () => {};
const { Arena } = await import('../web/src/arena.js'), { Promenade } = await import('../web/src/promenade.js');
const stage = () => ({ tier: 2, r: new Proxy({}, { get: () => () => null }), fx: { exposure: 1, sat: 1, lift: new THREE.Color(), gain: new THREE.Color() } });
const rig = () => ({ p: new Proxy({}, { get: (o, k) => (o[k] ??= new THREE.Vector3(0, 1, 0)) }), anchor: new Proxy({}, { get: (o, k) => (o[k] ??= new THREE.Vector3(0, 1, 0)) }), scale: 1 });

test('the road by the sea is put up, runs and is taken down, without the shadow that the gym lays on its planks', () => {
  const scene = new THREE.Scene(), P = new Promenade(stage()); P.enter(scene); assert.ok(!P.under, 'its own shadow is enough'); assert.ok(P.shade.isMesh);
  for (let i = 0; i < 5; i++) { P.gone += 3; P.lay(0.1 * i); P.update(1 / 60, 0.1 * i, undefined, 1, [rig()]); if (P.look) P.look(1.6); }
  scene.traverse((o) => { for (const v of o.matrix.elements) assert.ok(Number.isFinite(v), o.type); }); P.dispose(); assert.equal(scene.children.length, 0);
});

test('the gym has it, and it goes with the gym', () => {
  const scene = new THREE.Scene(), A = new Arena('palestra', stage(), ''); A.enter(scene); assert.ok(A.under, 'the planks'); let gone = 0; const was = A.under.dispose.bind(A.under); A.under.dispose = () => { gone++; was(); };
  for (let i = 0; i < 3; i++) A.update(1 / 60, 0, undefined, 1, [rig()]); A.dispose(); assert.equal(gone, 1);
});
