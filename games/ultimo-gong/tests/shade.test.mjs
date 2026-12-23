// The soft edge of the shadows is written into a piece of the renderer's own shader: this checks that the piece is still the one it was written for.
import test from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
const THREE = await import('three');
const { tent } = await import('../web/src/shade.js');

test('the tent filter takes the place of the renderer\'s own in its shadow shader', () => {
  const was = THREE.ShaderChunk.shadowmap_pars_fragment, now = tent(was);
  assert.notEqual(now, was, 'the renderer was changed and its shadow shader is another: shade.js has to follow');
  assert.ok(!/float getShadow\( sampler2DShadow[^}]*vogelDiskSample/.test(now.slice(now.indexOf('float getShadow( sampler2DShadow'), now.indexOf('return mix('))), 'the noisy disk is gone from the shadows of spot and sun lights');
  const body = now.slice(now.indexOf('float getShadow( sampler2DShadow'), now.indexOf('return mix(', now.indexOf('float getShadow( sampler2DShadow')));
  assert.equal(body.split('texture( shadowMap').length - 1, 13, 'nine samples for the wide window and four for the small one');
  for (const [a, b] of ['()', '{}']) assert.equal(now.split(a).length, now.split(b).length, `every ${a} is closed`);
  assert.ok(now.includes('getPointShadow') || !was.includes('getPointShadow'), 'the rest of the shader is untouched');
  assert.equal(now.length - body.length, was.length - was.slice(was.indexOf('float getShadow( sampler2DShadow'), was.indexOf('return mix(', was.indexOf('float getShadow( sampler2DShadow'))).length, 'nothing else changed');
});

test('a shader it does not know is left as it is', () => {
  for (const s of ['', 'float getShadow( sampler2D shadowMap ) { return 1.0; }', 'float getShadow( sampler2DShadow shadowMap ) { return mix( 1.0, 0.0, 1.0 ); } vec2 texelSize = vec2( 1.0 ) / shadowMapSize; ) * 0.2;']) assert.equal(tent(s), s);
});

test('the weights of the tent add up to one and its samples stay inside the window', () => {
  for (let k = 0; k <= 10; k++) { const s = k / 10;
    const w3 = [3 - 2 * s, 1 + 2 * s], u3 = [(2 - s) / w3[0] - 1, s / w3[1] + 1]; assert.ok(Math.abs(w3[0] + w3[1] - 4) < 1e-12); assert.ok(u3[0] >= -1 && u3[0] <= 0 && u3[1] >= 1 && u3[1] <= 2, `3×3 at ${s}: ${u3}`);
    const w5 = [4 - 3 * s, 7, 1 + 3 * s], u5 = [(3 - 2 * s) / w5[0] - 2, (3 + s) / 7, s / w5[2] + 2]; assert.ok(Math.abs(w5[0] + w5[1] + w5[2] - 12) < 1e-12); assert.ok(u5[0] >= -2 && u5[0] <= -1 && u5[1] >= 0 && u5[1] <= 1 && u5[2] >= 2 && u5[2] <= 3, `5×5 at ${s}: ${u5}`);
  }
});
