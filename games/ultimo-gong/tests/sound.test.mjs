// The way of each sound to the ear: three volumes, and each one moves only what is its own. The audio of the browser is a stand-in that notes what is joined to what.
import './three.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.window ||= globalThis; const { Sound } = await import('../web/src/audio.js');
const param = (v = 0) => ({ value: v, setTargetAtTime(x) { this.value = x; }, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
const node = (kind) => ({ kind, to: [], gain: param(1), frequency: param(), Q: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), pan: param(), playbackRate: param(1), connect(n) { this.to.push(n); return n; }, start() {}, stop() {} });
const ctx = () => { const c = { sampleRate: 8000, currentTime: 0, state: 'running', made: [], createBuffer: (n, len) => { const d = Array.from({ length: n }, () => new Float32Array(len)); return { getChannelData: (i) => d[i], length: len }; } }; for (const k of ['Gain', 'DynamicsCompressor', 'BiquadFilter', 'Convolver', 'BufferSource', 'StereoPanner']) c[`create${k}`] = () => { const n = node(k); c.made.push(n); return n; }; return c; };
const born = (vol = {}) => { const S = new Sound(), c = ctx(); Object.assign(S.vol, vol); S.ctx = c; S.wire(c, node('ear')); return S; };
/** Whether somewhere on its way from a to the ear a sound goes through b. */
const through = (a, b, seen = new Set()) => a === b || (!seen.has(a) && (seen.add(a), a.to.some((n) => through(n, b, seen)))), sent = (S, name, o) => { S.buf[name] = [{}]; return S.play(name, o); };
test('the crowd and the far voices go through the volume of the place, the punches through that of the effects', () => {
  const S = born(); for (const n of [S.crowd, S.night.away, S.night.people]) { assert.ok(through(n, S.amb)); assert.ok(!through(n, S.sfx)); assert.ok(!through(n, S.mus)); } const jab = sent(S, 'jab', { room: 0.2 }); assert.ok(through(jab, S.sfx) && through(jab, S.send) && !through(jab, S.amb) && !through(jab, S.sendAmb));
  const far = sent(S, 'c_ooh', { bus: S.amb, room: 0.3 }); assert.ok(through(far, S.amb) && through(far, S.sendAmb) && !through(far, S.sfx) && !through(far, S.send)); for (const n of [S.sfx, S.amb, S.mus]) assert.ok(through(n, S.master));
});
test('a cheer is of the crowd, loud or not', () => { for (const k of [1, 0.5]) { const S = born(); S.buf.c_roar = S.buf.c_ooh = [{}]; const was = S.ctx.made.length; S.cheer(k); const s = S.ctx.made.slice(was).find((n) => n.kind === 'BufferSource'); assert.ok(s, `${k}`); assert.ok(through(s, S.amb) && !through(s, S.sfx) && !through(s, S.send)); } });
test('a volume moves its own sounds and their echo, and nothing else; a name that is not one does nothing', () => {
  const S = born(), at = () => [S.mus.gain.value, S.sfx.gain.value, S.send.gain.value, S.amb.gain.value, S.sendAmb.gain.value].map((x) => +x.toFixed(4)), [m, x, e, a, ea] = at(); assert.deepEqual([x, e, a, ea], [0.9, 1, 0.9, 1], 'at the start the echo is as it always was');
  S.setVolume('amb', 0); assert.deepEqual(at(), [m, x, e, 0, 0]); S.setVolume('sfx', 0.45); assert.deepEqual(at(), [m, 0.45, 0.5, 0, 0]); S.setVolume('music', 0.2); assert.deepEqual(at(), [0.1, 0.45, 0.5, 0, 0]); const was = JSON.stringify(S.vol); S.setVolume('boh', 0); assert.deepEqual(at(), [0.1, 0.45, 0.5, 0, 0]); assert.equal(JSON.stringify(S.vol), was); S.setVolume('amb', 0.9); assert.deepEqual(at().slice(3), [0.9, 1]);
  const low = born({ amb: 0.3, sfx: 0 }); assert.deepEqual([low.amb.gain.value, low.sfx.gain.value, low.send.gain.value].map((v) => +v.toFixed(3)), [0.3, 0, 0], 'chosen before the first touch');
});
