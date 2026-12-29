// What is heard when everything is heard together, out of the speaker of a phone and with headphones: the heart of whoever has little life left, over a round; a special move that lands; the loudest moments that there are. Worked out from the class Sound itself (mix.mjs) and from what the game asks it for (asked.mjs). Run: node --test tests/mix.test.mjs
import './three.mjs';
import { heard, thrown } from './asked.mjs';
import { apart, cook, lufs, phone, print, strokes, thirds } from './ear.mjs';
import { tape } from './mix.mjs';
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { recipes, TOP } = await import('../web/src/audio.js'), { moveSound, RingApp } = await import('../web/src/app-ring.js'), { CUES } = await import('../web/src/bout.js'), LIST = recipes(), MADE = {}; for (const j of LIST) if (!/^(n_|a_|u_)/.test(j.name)) (MADE[j.name] ||= []).push(cook(j));
const some = (re) => Object.entries(MADE).filter(([n]) => re.test(n)).flatMap(([name, l]) => l.map((o) => ({ name, o }))), dB = (k) => 20 * Math.log10(k), one = (name) => MADE[name][0];
/** A round that goes on: the music at that heat, and the throats of the hall. */
const goes = (S, at, sec, song, heat, hype) => { S.heat = S.target = heat; S.music(song, heat); S.crowd.gain.value = 0.10 + hype * 0.55; for (let t = 0; t < sec; t += 0.04) { at(t); S.tickSong(); } };
/** One speaker for both sides. */
const small = ([l, r], sr) => phone({ a: Float64Array.from(l, (x, i) => (x + r[i]) / 2), sr }), round = (song, heat, hype, sec = 4) => tape(sec, some(/^(i_|m\d|c_murmur)/), (S, at) => goes(S, at, sec, song, heat, hype), { rate: 22050, before: true }).dry;

test('whoever has little life left hears it from the speaker of a phone too: over the rounds in which it is heard, that are never colder than 0.70, the two beats of the heart come out by 6 dB somewhere above 300 Hz; with headphones it is as loud as it was', () => {
  const [, ko, v] = /S\.play\('heart', \{ v: this\.mode === 'ko' \? ([\d.]+) : ([\d.]+) \}\)/.exec(fs.readFileSync(new URL('../web/src/main.js', import.meta.url), 'utf8')).map(Number); // as loud as the game asks for it, on the page of the knockout and in the round
  const beats = thirds(small(tape(0.7, some(/^heart$/), (S) => S.play('heart', { v, exact: true }), { rate: 22050, before: true }).dry, 22050)), top = (from, to) => beats.map((b) => Math.max(...b.slice(from / 0.005, to / 0.005))), two = [top(0, 0.1), top(0.17, 0.3)];
  for (const heat of [0.7, 0.82]) for (const song of ['arsenale', 'mondo']) { // with little life left (see frame() in main.js), and in the last round or in the middle of a series; the two songs that cover it most
    const under = thirds(small(round(song, heat, 0.25), 22050)).map((b) => 10 * Math.log10(b.slice(100).reduce((s, x) => s + 10 ** (x / 10), 0) / (b.length - 100))); for (const [i, b] of two.entries()) { const over = Math.max(...b.map((x, k) => x - under[k])); assert.ok(over > 6, `${song}, heat ${heat}, beat ${i + 1}: ${over.toFixed(1)} dB over the round`); }
  }
  const h = one('heart'); for (const [asked, once] of [[v, 0.8], [ko, 0.5]]) for (const [sec, was] of [[0.05, -7.35], [0.4, -12.79]]) { const more = lufs(h, sec) + dB(asked / once) - was; assert.ok(Math.abs(more) < 1, `with headphones, asked for at ${asked}: ${more.toFixed(2)} dB more than before it had its overtones`); }
});
test('it is still a heart: two soft beats, that swell and do not knock, far from a guard that is hit and from the call of the move to the body', () => {
  const h = phone(one('heart')), at = strokes(h), e = []; assert.equal(at.length, 2, `${at}`); assert.ok(at[1] - at[0] > 0.15 && at[1] - at[0] < 0.25, `${at}`);
  /** How strong its first thousandths are, against the strongest of its first tenth of a second, in dB. */
  const first = ({ a, sr }, sec) => { const w = Math.round(sr * 0.002), l = []; for (let i = 0; i + w <= sr * 0.1; i += w) { let e = 0; for (let k = 0; k < w; k++) e += a[i + k] ** 2; l.push(e); } return 10 * Math.log10(l.slice(0, Math.round(sec / 0.002)).reduce((m, x) => Math.max(m, x), 1e-12) / Math.max(...l)); };
  const knocks = ['block', 'tock', 'jab', 'press', 'body'].map((n) => first(phone(one(n)), 0.002)); assert.ok(first(h, 0.002) < -12 && first(h, 0.008) < -3 && Math.min(...knocks) > -6, `the beginning of it is ${first(h, 0.002).toFixed(1)} dB under its top, that of a knock ${knocks.map((x) => x.toFixed(1))}`);
  const P = (n) => MADE[n].map((o) => print(phone(o))), least = P('hook').flatMap((x) => P('upper').map((y) => apart(x, y))).reduce((s, x, _, l) => s + x / l.length, 0); for (const n of ['call_body', 'block']) for (const x of P(n)) { const d = apart(P('heart')[0], x); assert.ok(d > least + 6, `${n}: ${d.toFixed(1)} dB; a hook and an uppercut that land: ${least.toFixed(1)}`); }
});
test('a special move that lands, with its place and the hall around it, comes out of the loudspeaker as loud as when it had neither; my left hand on the left, his on the right', () => {
  const blows = some(/^(crush|heavy|hook|upper|body|jab)$/), rate = 22050, ear = (a, sec = 0.4) => 10 ** (lufs({ a, sr: rate }, sec) / 10), loud = ([l, r]) => 10 * Math.log10(ear(l) + ear(r));
  for (const [id, type] of [['stoccata', 'straight'], ['risacca', 'hook'], ['chiavistello', 'upper'], ['cardine', 'body'], ['grandine', 'hook']]) {
    const [n, { r }] = moveSound(id), was = loud(tape(0.6, blows, (S) => { S.play('crush', { v: 0.6, r: 1.15 }); S.play(n, { v: n === 'body' ? 0.9 : 0.6, r }); }, { rate }));
    for (const by of ['p', 'f']) { const T = tape(0.6, blows, (S) => RingApp.thumped.call({ sound: S }, { ev: 'hit', who: by === 'p' ? 'f' : 'p', by, type, side: 'L', move: id, power: 0.75, body: type === 'body' }), { rate }), now = loud(T), way = 10 * Math.log10(ear(T[1]) / ear(T[0])); assert.ok(Math.abs(now - was) < 0.5, `${id}: ${now.toFixed(2)} dB, before ${was.toFixed(2)}`); assert.ok(by === 'p' ? way < -1 : way > 1, `${id}, ${by}: ${way.toFixed(1)} dB more on the right`); }
  }
});
test('never over the top: the last blow of a finishing move, that puts down, over the hottest round that there is, stays well under what a loudspeaker can give; what is not at the very top comes out as it went in', () => {
  const all = some(/^(i_|m\d|c_|crush|heavy|body|gong|tine|slam|shutter|whoosh)/); for (const [id, seed] of [['saracinesca', 108], ['carillon', 108], ['faro', 209], ['altalena', 310]]) {
    const e = thrown(id).findLast((x) => x.beat), asked = [...heard([e, { ev: 'knockdown', who: 'f' }]), ...(CUES[id]?.[e.beat] || []).map(([n, up, v, at = 0]) => [n, { v, r: 2 ** (up / 12), at, exact: true, room: 0.45 }])]; assert.ok(asked.length > 4 && asked.filter(([n]) => n === 'crush').length === 2, `${id}: ${asked.map(([n]) => n)}`);
    const T = tape(0.6, all, (S, at) => { goes(S, at, 0.6, 'porto', 1, 1); at(0.3); for (const [n, o] of asked) S.play(n, o); S.cheer(1); S.cheer(1); }, { seed }); let top = 0, bent = 0; for (const c of T) for (const x of c) { top = Math.max(top, Math.abs(x)); if (Math.abs(x) > 0.85) bent++; }
    assert.ok(dB(top) < -0.3 && dB(top) > -1.5, `${id}: ${dB(top).toFixed(2)} dB`); assert.ok(bent > 0 && bent < 0.02 * 2 * T[0].length, `${id}: ${bent} samples are touched`);
  }
  const mid = (TOP.length - 1) / 2; assert.equal(TOP[mid], 0); TOP.forEach((y, i) => { const x = (i - mid) / mid; if (Math.abs(x) <= 0.85) assert.equal(y, Math.fround(x)); assert.ok(Math.abs(y) <= 0.921 && Math.abs(y) <= Math.abs(x) + 1e-6 && (!i || y >= TOP[i - 1]), `${x}: ${y}`); });
});
