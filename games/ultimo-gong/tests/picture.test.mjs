// What the halls draw, as far as it can be checked without a screen: nothing is drawn for nothing, nothing far is drawn before what stands in front of it, every number that goes to the picture is a number.
import test from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
const THREE = await import('three'), { FAR } = await import('../web/src/stage.js'), { shadowMap } = await import('../web/src/shade.js'), { ORDER } = await import('../web/src/quality.js');
const { boxes, Crowd } = await import('../web/src/crowd.js'), { ARENAS, thrown } = await import('../web/src/arena.js'), { groundMaterial, groundTrack } = await import('../web/src/ground.js');

const finite = (a, at) => { for (const v of a) if (!Number.isFinite(v)) assert.fail(`${at}: ${v}`); };
const HALLS = Object.entries(ARENAS).filter(([, A]) => A.crowd);

test('a card of the crowd is as large as the figure on it: nothing of the figure is lost, and an empty cell is left whole', () => {
  const w = 32, h = 64, a = new Uint8Array(w * 8 * h * 8 * 4), put = (r, c, x, y) => { a[((r * h + y) * w * 8 + c * w + x) * 4] = 255; };
  put(0, 0, 10, 3); put(0, 0, 20, 50); put(3, 5, 0, 0); put(3, 5, 31, 63);
  const b = boxes(a), at = (r, c) => [...b.subarray((r * 8 + c) * 4, (r * 8 + c) * 4 + 4)]; finite(b, 'boxes'); assert.equal(b.length, 256);
  const [x0, y0, x1, y1] = at(0, 0), cell = (v) => 0.01 + v * 0.98; // from the card to the cell
  assert.ok(cell(x0) <= 10 / 32 - 3.9 / 128 && cell(x1) >= 21 / 32 + 3.9 / 128 && cell(y0) <= 3 / 64 && cell(y1) >= 51 / 64 + 3.9 / 256, `${at(0, 0)}`); assert.ok((x1 - x0) * (y1 - y0) < 0.45, 'and no larger than it needs');
  assert.deepEqual(at(3, 5), [0, 0, 1, 1]); assert.deepEqual(at(7, 7), [0, 0, 1, 1]);
});

test('the people of every hall: from the nearest to the farthest, whole numbers where a cell is chosen, and the same people every time', () => {
  for (const [id, A] of HALLS) {
    const make = () => { const c = new Crowd(null, { ...A.crowd, wash: A.wash }); A.fill(c); return c.people(); }, q = make(), again = make();
    for (const k of ['P', 'S', 'A', 'B']) { finite(q[k], `${id} ${k}`); assert.deepEqual(q[k], again[k], `${id} ${k}`); }
    let last = 0; for (let i = 0; i < q.n; i++) { const d = Math.hypot(q.P[i * 4], q.P[i * 4 + 2]); assert.ok(d >= last - 1e-4, `${id}: ${i}`); last = d; const c = q.S[i * 4]; assert.ok(Number.isInteger(c) && c >= 0 && c < 8, `${id}: cell ${c}`); }
  }
});

test('what is solid says that it is far, what is laid over it leaves what is there; near things come first', () => {
  assert.equal(FAR.solid.blendDst, THREE.ZeroFactor); assert.equal(FAR.solid.blendSrcAlpha, THREE.ZeroFactor); assert.equal(FAR.solid.blendDstAlpha, THREE.ZeroFactor);
  for (const k of ['card', 'light']) { assert.equal(FAR[k].blendSrcAlpha, THREE.ZeroFactor); assert.equal(FAR[k].blendDstAlpha, THREE.OneFactor, k); assert.equal(FAR[k].transparent, true); }
  const o = ['boxer', 'ring', 'floor', 'crowd', 'hall', 'boards', 'far'].map((k) => ORDER[k]); assert.deepEqual(o, [...o].sort((a, b) => a - b)); assert.ok(o.at(-1) < -10, 'the curtain of the menu comes after');
});

test('the map of the shadows is the one the renderer would make, with one byte of colour', () => {
  const m = shadowMap(1536), d = m.depthTexture; assert.equal(m.width, 1536); assert.equal(m.texture.format, THREE.RedFormat); assert.equal(m.texture.type, THREE.UnsignedByteType);
  assert.deepEqual([d.image.width, d.type, d.format, d.compareFunction, d.minFilter, d.magFilter], [1536, THREE.UnsignedIntType, THREE.DepthFormat, THREE.LessEqualCompare, THREE.LinearFilter, THREE.LinearFilter]);
});

test('the light that the floor throws up: a colour of the floor, never a lamp', () => {
  const c = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
  for (const [id, A] of Object.entries(ARENAS)) { const up = thrown(c(A.ring ? A.ring.mat : '#a57c50'), c(A.key[0], 2.5), c(A.hemi[0], A.hemi[2])); finite([up.r, up.g, up.b], id); for (const k of 'rgb') assert.ok(up[k] > 0 && up[k] <= 0.35, `${id} ${k}: ${up[k]}`); }
  assert.equal(thrown(c('#ffffff'), c('#ffffff', 9), c('#ffffff', 9)).r, 0.35);
});
