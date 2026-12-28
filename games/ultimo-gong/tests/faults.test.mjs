// The last faults kept for the report: how many, what they say, what they never say. node --test tests/faults.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Faults } from '../web/src/faults.js';
import { T } from '../web/src/text.js';

const box = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const err = (msg, at = 'main.js:120:7') => Object.assign(new TypeError(msg), { stack: `TypeError: ${msg}\n    at App.frame (https://site.example/src/${at})\n    at other (https://x/src/ui.js:3:1)` });

test('five are kept, the newest first, and they are there the next time', () => {
  const b = box(); let t = 1000; const F = new Faults({ box: () => b, now: () => t }); assert.deepEqual(F.last, []); for (let i = 0; i < 8; i++) { t += 1000; F.keep(err(`fault ${i}`)); }
  assert.deepEqual(F.last.map((x) => x.what), [7, 6, 5, 4, 3].map((i) => `TypeError: fault ${i}`)); assert.equal(F.last[0].where, 'main.js:120'); assert.equal(F.last[0].at, 9000);
  assert.deepEqual(new Faults({ box: () => b }).last, F.last);
});
test('one that comes at every picture is one line with a number, writes little and leaves the others there', () => {
  const b = box(); let n = 0; const F = new Faults({ box: () => ({ getItem: b.getItem, setItem: (k, v) => { n++; b.setItem(k, v); } }) }); F.keep(err('first')); for (let i = 0; i < 950; i++) F.keep(err('again')); assert.equal(F.last.length, 2); assert.equal(F.last[0].n, 950); assert.ok(n < 15, `${n} times`);
});
test('no address, no name of the player, nothing long; and a device that keeps nothing is no fault', () => {
  const F = new Faults({ box: () => { throw new Error('SecurityError'); }, hide: () => ['Massimiliano', ''] }); F.keep(new Error('Failed to fetch https://site.example/assets/body.bin?t=SECRET#x for Massimiliano')); assert.equal(F.last[0].what, 'Error: Failed to fetch body.bin for …');
  F.keep('x'.repeat(900), 'https://site.example/src/pages.js?v=1', 12); assert.equal(F.last[0].what.length, 140); assert.equal(F.last[0].where, 'pages.js:12'); F.keep(undefined); F.keep(null); assert.equal(F.last[0].where, '?'); assert.equal(F.last[0].n, 2);
  const bad = box(); for (const x of ['{', '7', '[null,{"at":"x"},{"what":3}]', '{"a":1}']) { bad.setItem('oath-faults', x); assert.deepEqual(new Faults({ box: () => bad }).last, []); }
});
test('it hears what nobody caught, a promise that failed and what the game writes in the console, which still says it', () => {
  const on = {}, said = [], out = { error: (...a) => said.push(a) }, F = new Faults({ box }).watch({ addEventListener: (k, f) => { on[k] = f; } }, out); on.error({ error: err('one') }); on.error({ message: 'Script error.', filename: '', lineno: 0 }); on.error({}); on.unhandledrejection({ reason: err('two', 'atlas.js:9:1') }); out.error('three', err('three')); out.error('THREE.WebGLProgram: Shader Error 0');
  assert.deepEqual(F.last.map((x) => [x.what, x.where]), [['THREE.WebGLProgram: Shader Error 0', '?'], ['TypeError: three', 'main.js:120'], ['TypeError: two', 'atlas.js:9'], ['Script error.', '?'], ['TypeError: one', 'main.js:120']]); assert.equal(said.length, 2); assert.equal(said[0].length, 2);
});
test('the report says them, one line each, and nothing when there is none', () => {
  const env = { version: '1', device: 'iPhone', ios: true, os: '18.1', where: 'home', gpu: '', screen: [390, 844], dpr: 3, hz: 60, aim: 60, rate: 1, quality: 0, ctrl: 0, pad: '', by: 'touch' }, at = new Date(2026, 11, 28, 9, 5).getTime();
  assert.ok(!T.diag.text(null, { ...env, faults: [] }).includes('error')); assert.ok(!T.diag.text(null, env).includes('error')); const one = T.diag.text(null, { ...env, faults: [{ at, what: 'TypeError: x', where: 'main.js:120', n: 1 }] }); assert.match(one, /L’ultimo errore del gioco:\n28\/12\/2026, 09:05: TypeError: x \(main\.js:120\)/); assert.match(one, /Immagini al secondo: 30\./);
  const two = T.diag.text(null, { ...env, faults: [{ at, what: 'a', where: 'b', n: 1200 }, { at, what: 'c', where: 'd', n: 1 }] }); assert.match(two, /Gli ultimi 2 errori del gioco:\n.*\(b\), 1\.200 volte\n.*c \(d\)/);
});
