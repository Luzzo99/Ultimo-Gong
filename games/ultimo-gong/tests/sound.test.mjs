// The way of each sound to the ear: three volumes, and each one moves only what is its own; what every sound is made of; the place that is heard around him and what stops it.
// The audio of the browser is a stand-in that notes what is joined to what, and whose clock goes on only when it is told: what has been played ends by itself, a loop only if somebody stops it.
import './three.mjs';
import fs from 'node:fs';
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.window ||= globalThis; const { AROUND, level, recipes, Sound } = await import('../web/src/audio.js'), { Gym } = await import('../web/src/gym.js'), { RunScene } = await import('../web/src/runview.js'), { Ads } = await import('../web/src/ads.js'), { repair } = await import('../web/src/career.js'), { CUES } = await import('../web/src/bout.js');
/** was: every value that it has been given. */
const param = (v = 0) => { const p = { was: [v], get value() { return p.was.at(-1); }, set value(x) { assert.ok(Number.isFinite(x), `${x}`); p.was.push(x); }, cancelScheduledValues() {} }; for (const k of ['setTargetAtTime', 'setValueAtTime', 'linearRampToValueAtTime']) p[k] = (x) => { p.value = x; }; return p; };
const node = (kind, c) => ({ kind, to: [], gain: param(1), frequency: param(), Q: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), pan: param(), playbackRate: param(1), connect(n) { this.to.push(n); return n; }, disconnect() { this.to = []; }, start(t = 0) { this.from = Math.max(t, c.currentTime); this.on = true; }, stop(t = 0) { assert.ok(this.on, 'stopped before it began'); this.till = Math.max(t, c.currentTime); } });
const ctx = () => {
  const c = { sampleRate: 8000, currentTime: 0, state: 'running', made: [], suspend: async () => { c.state = 'suspended'; }, resume: async () => { c.state = 'running'; }, createBuffer: (n, len, sr) => { const d = Array.from({ length: n }, () => new Float32Array(len)); return { getChannelData: (i) => d[i], length: len, duration: len / sr }; } };
  for (const k of ['Gain', 'DynamicsCompressor', 'BiquadFilter', 'Convolver', 'BufferSource', 'StereoPanner']) c[`create${k}`] = () => { const n = node(k, c); c.made.push(n); return n; };
  c.sources = () => c.made.filter((n) => n.kind === 'BufferSource'); c.alive = () => c.sources().filter((n) => n.on);
  /** sec of the clock of the context: it stands still while it is suspended. */
  c.pass = (sec) => { if (c.state !== 'running') return; c.currentTime += sec; for (const n of c.alive()) { const long = (n.buffer.duration ?? 1) / n.playbackRate.value; if (c.currentTime >= Math.min(n.till ?? Infinity, n.loop ? Infinity : n.from + long)) { n.on = false; n.onended?.(); } } };
  return c;
};
/** ready: as if every sound had been made already, a second long. */
const born = (vol = {}, ready = false) => { const S = new Sound(), c = ctx(); Object.assign(S.vol, vol); S.ctx = c; S.wire(c, node('ear', c)); if (ready) for (const { name } of LIST) S.buf[name] = [{ duration: 1 }]; return S; };
/** The game goes on: a picture every sixtieth of a second, and the clock of the sound with it. */
const live = (S, sec, each) => { for (let i = 0; i < sec * 60; i++) { S.ctx?.pass(1 / 60); S.update(1 / 60); if (each) each(); } };
/** Whether somewhere on its way from a to the ear a sound goes through b; and how much of it gets there: the volumes that it meets, one after the other. */
const through = (a, b, seen = new Set()) => a === b || (!seen.has(a) && (seen.add(a), a.to.some((n) => through(n, b, seen)))), sent = (S, name, o) => { S.buf[name] = [{}]; return S.play(name, o); };
const heard = (n) => (!n ? 0 : n.kind === 'ear' ? 1 : n.to.reduce((s, x) => s + heard(x), 0) * (n.kind === 'Gain' ? n.gain.value : 1));
const LIST = recipes(), SRC = new URL('../web/src/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, SRC), 'utf8');

test('the crowd and the far voices go through the volume of the place, the punches through that of the effects', () => {
  const S = born(); for (const n of [S.crowd, S.night.away, S.night.people]) { assert.ok(through(n, S.amb)); assert.ok(!through(n, S.sfx)); assert.ok(!through(n, S.mus)); } const jab = sent(S, 'jab', { room: 0.2 }); assert.ok(through(jab, S.sfx) && through(jab, S.send) && !through(jab, S.amb) && !through(jab, S.sendAmb));
  const far = sent(S, 'c_ooh', { bus: S.amb, room: 0.3 }); assert.ok(through(far, S.amb) && through(far, S.sendAmb) && !through(far, S.sfx) && !through(far, S.send)); for (const n of [S.sfx, S.amb, S.mus]) assert.ok(through(n, S.master));
});
test('who is in the hall is of the third volume from near too; whoever trains near him is of the effects', () => {
  const S = born({}, true); for (const near of [0.2, 0.9]) for (const k of [0.4, 0.9]) for (const who of ['voice', 'photo', 'clap', 'whistle', 'ooh', 'roar']) { const n = S.night.far(who, { near, k }); assert.ok(through(n, S.amb) && !through(n, S.sfx) && !through(n, S.send), `${who} ${near}`); }
  for (const who of ['bag', 'glove', 'pads', 'step', 'bell']) assert.ok(through(S.night.far(who, { near: 0.9 }), S.sfx), who); const mute = born({ amb: 0 }, true), c = mute.ctx; mute.night.hall = 1; live(mute, 90); assert.equal(c.sources().filter((n) => !n.loop && heard(n) > 0).length, 0, 'a minute and a half in the hall of the menu');
});
test('a cheer is of the crowd, loud or not: throats, hands, whistles', () => {
  for (const k of [1, 0.5]) { const S = born({}, true), was = S.ctx.made.length; for (let i = 0; i < 40; i++) S.cheer(k); const L = S.ctx.made.slice(was).filter((n) => n.kind === 'BufferSource'); assert.ok(L.length, `${k}`); for (const s of L) assert.ok(through(s, S.amb) && !through(s, S.sfx) && !through(s, S.send)); }
  const count = (k) => { const S = born({}, true), n = {}; S.log = []; for (let i = 0; i < 300; i++) { S.cheer(k); S.ctx.pass(2); } for (const x of S.log) n[x] = (n[x] || 0) + 1; return n; };
  const all = count(1), most = count(0.8), some = count(0.5); assert.deepEqual([all.c_roar, all.a_mani], [300, 300]); assert.ok(all.a_fischio > 60 && all.a_fischio < 140, `a whistle one time out of three: ${all.a_fischio}`); assert.deepEqual(most, { c_roar: 300, a_mani: 300 }); assert.deepEqual(some, { c_ooh: 300 }); assert.deepEqual(count(0.2), {});
  const T = born({}, true); T.log = []; let top = 0; T.buf.c_roar = [{ duration: 3 }]; T.buf.a_mani = [{ duration: 1.8 }]; for (let i = 0; i < 40; i++) { T.cheer(1); T.ctx.pass(0.25); top = Math.max(top, T.ctx.alive().filter((n) => n.buffer !== T.buf.c_roar[0]).length); } assert.ok(T.log.filter((x) => x === 'a_mani').length <= 11 && top <= 6, `four blows a second for ten seconds: ${top} other sounds at once, the hands that are clapping already are enough`);
  const S = born({}, true); S.alone = true; S.cheer(1); assert.equal(S.ctx.alive().length, 0, 'nobody cheers in the gym');
});
test('a volume moves its own sounds and their echo, and nothing else; a name that is not one does nothing', () => {
  const S = born(), at = () => [S.mus.gain.value, S.sfx.gain.value, S.send.gain.value, S.amb.gain.value, S.sendAmb.gain.value].map((x) => +x.toFixed(4)), [m, x, e, a, ea] = at(); assert.deepEqual([x, e, a, ea], [0.9, 1, 0.9, 1], 'at the start the echo is as it always was');
  S.setVolume('amb', 0); assert.deepEqual(at(), [m, x, e, 0, 0]); S.setVolume('sfx', 0.45); assert.deepEqual(at(), [m, 0.45, 0.5, 0, 0]); S.setVolume('music', 0.2); assert.deepEqual(at(), [0.1, 0.45, 0.5, 0, 0]); const was = JSON.stringify(S.vol); S.setVolume('boh', 0); assert.deepEqual(at(), [0.1, 0.45, 0.5, 0, 0]); assert.equal(JSON.stringify(S.vol), was); S.setVolume('amb', 0.9); assert.deepEqual(at().slice(3), [0.9, 1]);
  const low = born({ amb: 0.3, sfx: 0 }); assert.deepEqual([low.amb.gain.value, low.sfx.gain.value, low.send.gain.value].map((v) => +v.toFixed(3)), [0.3, 0, 0], 'chosen before the first touch');
});
test('a career of before with low effects has a low crowd; the punches and the crowd can then go each its own way', () => {
  const as = (set) => { const s = repair({ v: 2, id: 'p_nino', set }).set, S = born({ music: s.music, sfx: s.sfx, amb: s.amb }, true); S.audience(1); S.murmur({}); live(S, 1); return [heard(S.play('c_roar', { bus: S.amb })), heard(S.play('heavy')), heard(S.crowd)].map((x) => +x.toFixed(4)); };
  const full = as({}), low = as({ sfx: 0.3 }), none = as({ sfx: 0 }), hush = as({ sfx: 0.9, amb: 0 }); for (const x of full) assert.ok(x > 0.04); assert.deepEqual(low.map((x, i) => +(x / full[i]).toFixed(2)), [0.33, 0.33, 0.33]); assert.deepEqual(none, [0, 0, 0]); assert.deepEqual(hush, [0, full[1], 0]);
});

// ---- what they are made of -----------------------------------------------------------------------------------------------------
/** As prepare() makes it, all in one go. */
const cook = (j) => { let r = j.f(); if (typeof r.next === 'function') { let q; while (!(q = r.next()).done); r = q.value; } return r.from === undefined ? level(r, j.peak) : r; };
/** The loudest twentieth of a second: what an ear calls loud. */
const loud = (o) => { const a = o.a, n = Math.min(a.length, Math.round(o.sr / 20)); let e = 0, m = 0; for (let i = 0; i < a.length; i++) { e += a[i] ** 2 - (i >= n ? a[i - n] ** 2 : 0); m = Math.max(m, e); } return Math.sqrt(m / n); };
const NEW = ['hook', 'upper', 'fiato', 'a_mare', 'a_aria', 'a_gabbiano'], LOOPS = ['a_mare', 'a_aria'], PUNCHES = ['jab', 'heavy', 'body', 'hook', 'upper', 'crush'];
const MADE = LIST.filter((j) => !/^(m\d|i_|n_|c_)/.test(j.name)).map((j) => ({ ...j, o: cook(j) })), made = (name) => MADE.filter((j) => j.name === name).map((j) => j.o);
test('every sound is made to its end: numbers, not silence, not too long, not too tall', () => {
  assert.ok(MADE.length > 60); for (const { name, peak, o } of MADE) for (const a of [o.a, o.b].filter(Boolean)) { let m = 0; for (const x of a) { if (!Number.isFinite(x)) assert.fail(`${name}: ${x}`); m = Math.max(m, Math.abs(x)); } assert.ok(m > 0.3 && m <= peak + 1e-6, `${name}: ${m}`); assert.ok(a.length / o.sr <= 10, name); }
});
test('the new ones begin and end at nothing, and none is louder than the loudest of before', () => {
  const most = Math.max(...made('crush').map(loud)); for (const name of NEW) { const L = made(name); assert.ok(L.length, name); for (const o of L) { assert.ok(loud(o) < most, `${name}: ${loud(o)} of ${most}`); if (LOOPS.includes(name)) continue; assert.equal(Math.abs(o.a[0]), 0, name); assert.equal(Math.abs(o.a.at(-1)), 0, name); assert.ok(Math.max(...o.a.slice(0, 8).map(Math.abs)) < 0.5, `${name} begins with a click`); } }
  for (const [k, n] of [['hook', 3], ['upper', 3]]) assert.equal(made(k).length, n, `${k}: never the same one twice in a row`);
});
test('a loop has no seam: from its last sample to the first the step is one like all the others', () => {
  for (const name of LOOPS) assert.equal(made(name).length, 1, name); for (const name of LOOPS) for (const o of made(name)) { const a = o.a, n = a.length; let step = 0; for (let i = 1; i < n; i++) step = Math.max(step, Math.abs(a[i] - a[i - 1])); assert.ok(Math.abs(a[0] - a[n - 1]) < Math.min(0.1, step), `${name}: ${Math.abs(a[0] - a[n - 1])}`); const part = (i) => Math.sqrt(a.slice(i, i + 2205).reduce((s, x) => s + x * x, 0) / 2205); assert.ok(part(0) < 2 * part(n - 2205) && part(n - 2205) < 2 * part(0), `${name}: the sound jumps where it begins again`); }
});
/** What an ear holds of a blow: how strong it is in eight bands, every 12 ms of its first quarter of a second, in dB. */
const BANDS = [60, 150, 300, 550, 900, 1500, 2500, 4200, 8000], print = ({ a, sr }) => Array.from({ length: 20 }, (_, f) => Array.from({ length: 8 }, (_, b) => { let n = 0; for (let q = 0; q < 6; q++) { const hz = BANDS[b] + ((BANDS[b + 1] - BANDS[b]) * (q + 0.5)) / 6, k = (2 * Math.PI * hz) / sr, at = f * Math.round(sr * 0.012); let x = 0, y = 0; for (let i = 0; i < 1024; i++) { const s = (a[at + i] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 1024)); x += s * Math.cos(k * i); y += s * Math.sin(k * i); } n += (x * x + y * y) / 1024 ** 2; } return Math.max(-60, 10 * Math.log10((n * (BANDS[b + 1] - BANDS[b])) / 600 + 1e-12)); }));
/** How far apart two of them are, in dB: what is loud counts more. */
const apart = (p, q) => { let s = 0, m = 0; p.forEach((row, f) => row.forEach((x, b) => { const y = q[f][b], w = Math.max(0, Math.max(x, y) + 55); s += w * (x - y) ** 2; m += w; })); return Math.sqrt(s / m); };
test('a hook and an uppercut are farther from every other blow, and from each other, than a heavy blow is from one to the body', () => {
  const P = Object.fromEntries(PUNCHES.map((k) => [k, made(k).map(print)])), between = (a, b) => { const L = P[a].flatMap((x) => P[b].map((y) => apart(x, y))); return L.reduce((x, y) => x + y, 0) / L.length; }, least = between('heavy', 'body'); assert.ok(least > 4 && least < 7, `${least}`);
  for (const a of ['hook', 'upper']) for (const b of PUNCHES) if (a !== b) assert.ok(between(a, b) > least, `${a} and ${b}: ${between(a, b).toFixed(1)} dB, heavy and body ${least.toFixed(1)}`);
});
test('every sound that the game asks for by name exists', () => {
  const known = new Set(LIST.map((j) => j.name)), S = new Sound(), ui = new Set(LIST.filter((j) => j.name.startsWith('u_')).map((j) => j.name.slice(2))), asked = new Map(); for (const n of NEW) assert.ok(known.has(n), n);
  /** The first thing between the brackets that open at i. */
  const first = (t, i) => { let d = 0, q = ''; for (let j = i; j < t.length; j++) { const x = t[j]; if (q) { if (x === q) q = ''; } else if ('\'"`'.includes(x)) q = x; else if ('([{'.includes(x)) d++; else if (')]}'.includes(x) && --d < 0) return t.slice(i, j); else if (x === ',' && !d) return t.slice(i, j); } return ''; };
  for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.js'))) { const t = read(f).replace(/^\s*(\/\/|\*|\/\*\*).*$/gm, '');
    for (const m of t.matchAll(/(?<![\w$.])(?:[\w$]+\??\.)*(play|hear|cue|ui)\(/g)) { const how = m[1], a = first(t, m.index + m[0].length).replace(/[!=]==? *'[^']*'/g, ''); if (/haptics|\bnet\./.test(m[0])) continue; for (const [, n] of a.matchAll(/'(\w+)'/g)) { const name = n; if (how === 'ui') { if (/sound\.|\bS\./.test(m[0])) asked.set(`u_${name}`, f); } else if (name !== 'u_') asked.set(name, f); } } }
  for (const [move, L] of Object.entries(CUES)) for (const [n] of L.flat()) asked.set(n, `CUES.${move}`); for (const [k, F] of Object.entries(AROUND)) { asked.set(`a_${k}`, 'AROUND'); assert.ok(F.every[0] > 0 && F.every[1] > F.every[0]); }
  assert.ok(asked.size > 35, `${asked.size}`); for (const n of ['hook', 'upper', 'fiato', 'swish', 'heavy', 'board', 'u_cut']) assert.ok(asked.has(n), `${n} is asked for by nobody`); for (const [n, f] of asked) assert.ok(known.has(n), `${f}: '${n}'`);
  const T = read('main.js').match(/^const TOUCH = \{(.*)$/m)[1]; for (const [, k] of T.matchAll(/: '(\w+)'/g)) assert.ok(ui.has(k), k); for (const k of ['bag', 'pads', 'step', 'hop']) { S.buf = {}; S.log = []; S.night.far(k, { k: 0.3, near: 0.15 }); assert.ok(known.has(S.log[0]), k); }
});

// ---- the place ---------------------------------------------------------------------------------------------------------------------
const bed = (S) => S.ctx.alive().filter((n) => n.loop);
test('the place goes round by itself, comes out of nothing, and is of the third volume', () => {
  const S = born({}, true); S.place('mare', 0.5); live(S, 0.1); const [b, ...more] = bed(S); assert.ok(b && !more.length); assert.equal(b.buffer, S.buf.a_mare[0]); assert.ok(through(b, S.amb) && !through(b, S.sfx) && !through(b, S.mus)); const G = b.to[0]; assert.equal(G.gain.was.find((x) => x !== 1), 0, 'its first sample is not heard'); assert.equal(G.gain.value, 0.5);
  live(S, 30); assert.deepEqual(bed(S), [b], 'the same one, half a minute later'); S.place('mare', 0.2); live(S, 0.1); assert.deepEqual(bed(S), [b]); assert.equal(G.gain.value, 0.2, 'the same place, lower');
});
test('from one place to another, and away: what was there goes to nothing, stops, and is let go', () => {
  const S = born({}, true); S.place('aria', 0.22); live(S, 2); const [a] = bed(S), G = a.to[0]; S.place('mare', 0.5); live(S, 0.05); assert.equal(G.gain.value, 0); const now = bed(S); assert.equal(now.length, 2, 'one goes, one comes'); live(S, 1.5); assert.equal(a.on, false); assert.deepEqual(G.to, [], 'nothing is joined to the volume any more'); assert.equal(bed(S).length, 1);
  S.place(''); assert.equal(bed(S)[0].to[0].gain.value, 0, 'at once: no picture is drawn behind a poster'); S.ctx.pass(2); assert.equal(bed(S).length, 0); live(S, 60); assert.equal(S.ctx.alive().length, 0, 'and nothing is heard from where he is no more');
  for (let i = 0; i < 40; i++) { S.place(i % 2 ? 'mare' : 'aria', 0.3); live(S, 1 / 60); } live(S, 2); assert.equal(bed(S).length, 1, 'in and out in a hurry'); S.place('boh', 1); live(S, 2); assert.equal(bed(S).length, 0, 'a place that nobody knows is silence'); S.place(); live(S, 1); assert.equal(bed(S).length, 0);
});
test('a place asked for before the first touch, or before it has been made, comes as soon as it can', () => {
  const S = new Sound(); S.place('aria', 0.22); S.update(1 / 60); assert.equal(S.play('hook'), null); const c = ctx(); S.ctx = c; S.wire(c, node('ear', c)); live(S, 1); assert.equal(bed(S).length, 0); S.buf.a_aria = [{ duration: 6 }]; c.state = 'suspended'; live(S, 1); assert.equal(c.sources().length, 0, 'an iPhone that waits for a finger'); c.state = 'running'; live(S, 1); assert.equal(bed(S).length, 1);
  c.state = 'interrupted'; const n = c.sources().length; S.place(''); S.place('aria', 0.2); live(S, 60); assert.equal(c.sources().length, n, 'somebody rings: nothing is begun'); assert.equal(S.play('hook'), null); let asked = 0; c.resume = async () => { asked++; c.state = 'running'; }; S.unlock(); live(S, 2); assert.equal(asked, 1); assert.equal(bed(S).length, 1, 'and after the call there is one, not two');
});
test('with the third volume at nothing the crowd, the sea and the room are silent and cost nothing; the punches are heard', () => {
  const S = born({ amb: 0 }, true); S.audience(1); for (const p of ['mare', 'aria']) { S.place(p, 0.5); live(S, 60); assert.equal(S.ctx.sources().length, 0, `${p}: not even begun`); } S.cheer(1); assert.equal(S.night.far('bag', { near: 0.15 }), null); assert.equal(S.ctx.sources().length, 0); const hook = S.play('hook', { room: 0.3 }); assert.ok(heard(hook) > 0.05);
  S.setVolume('amb', 0.6); live(S, 1); const [b] = bed(S); assert.ok(heard(b) > 0.03, 'up again: it is there'); S.setVolume('amb', 0); assert.equal(heard(b), 0); live(S, 2); assert.equal(bed(S).length, 0); live(S, 60); assert.equal(S.ctx.alive().length, 0);
  const mute = born({ sfx: 0 }, true); mute.place('mare', 0.5); live(mute, 1); assert.equal(mute.play('hook'), null, 'no volume, no work'); assert.ok(heard(bed(mute)[0]) > 0.05, 'and the other way round');
});
test('ten minutes in the gym, and by the sea: somebody far away now and then, never a heap of sounds', () => {
  for (const [place, names, least, most] of [['aria', ['body', 'block', 'step'], 10 * 60 / 12, 10 * 60 / 5], ['mare', ['a_gabbiano'], 10 * 60 / 22, 10 * 60 / 9]]) {
    const S = born({}, true); S.log = []; S.place(place, 0.3); let top = 0, times = 0, was = 0; live(S, 600, () => { top = Math.max(top, S.ctx.alive().length); if (S.log.length > was) times++; was = S.log.length; }); assert.ok(times >= least - 1 && times <= most + 1, `${place}: ${times} times`); assert.ok(top <= 6, `${place}: ${top} at once`); assert.deepEqual([...new Set(S.log)].sort(), names.slice().sort()); for (const n of S.ctx.sources()) if (n.on || n.to.length) assert.ok(through(n, S.amb) && !through(n, S.sfx)); for (const n of S.ctx.sources()) if (!n.loop) assert.ok(n.to[0].gain.value < 0.2, 'far away'); assert.equal(bed(S).length, 1);
  }
});
test('an advertisement and a hidden page stop everything: nothing goes on, nothing is begun, and it all comes back', async () => {
  const main = read('main.js'); assert.match(main, /hush: \(on\) => \(on \? this\.sound\.ctx\?\.suspend\(\)\.catch\(\(\) => \{\}\) : this\.hears\(\)\)/); assert.match(main, /away\(\) \{[^}]*\}[^}]*\n\s*this\.keep\(\); if \(this\.sound\.ctx\) this\.sound\.ctx\.suspend\(\)/); assert.match(main, /if \(document\.hidden\) this\.away\(\); else this\.back\(\);/);
  const S = born({}, true), c = S.ctx; S.place('mare', 0.5); live(S, 3); const at = c.currentTime, n = c.sources().length, hush = (on) => (on ? S.ctx?.suspend().catch(() => {}) : S.unlock()), A = new Ads({ id: 'x', net: { between: async () => 'none' }, store: null, hush });
  let calls = 0; await A.quiet(async (h) => { h.start(); await 0; assert.equal(c.state, 'suspended'); live(S, 40); S.cheer(1); assert.equal(S.play('hook'), null); assert.equal(c.currentTime, at, 'the clock stands still'); assert.equal(c.sources().length, n, 'nothing begun under it'); S.place('aria', 0.2); live(S, 40); assert.equal(c.sources().length, n); calls++; h.end(); }); await 0; assert.equal(calls, 1); assert.equal(c.state, 'running'); live(S, 2); assert.equal(bed(S).length, 1); assert.equal(bed(S)[0].buffer, S.buf.a_aria[0], 'where he is now');
  await c.suspend(); const k = c.sources().length; live(S, 600); assert.equal(c.sources().length, k); S.unlock(); await 0; live(S, 0.5); assert.ok(c.sources().length <= k + 1, 'ten minutes away are not paid back all at once');
});
test('there is one engine of sound, and one clock for the songs', () => { const all = fs.readdirSync(SRC).filter((f) => f.endsWith('.js')); assert.deepEqual(all.filter((f) => /AudioContext|webkitAudio/.test(read(f))), ['audio.js']); assert.deepEqual(all.filter((f) => /new Audio\(|<audio/.test(read(f))), []); assert.equal(read('audio.js').match(/setInterval\(/g).length, 1); assert.ok(!/setInterval/.test(read('lobbysound.js') + read('gym.js') + read('runview.js'))); });
test('a volume that is moved is heard in a sound of its own kind, not more than four times a second; another career that is taken is not', () => {
  let t = 1000; const real = performance.now; performance.now = () => t; try {
    const S = born({}, true), go = (sec) => { for (let i = 0; i < sec * 60; i++) { t += 1000 / 60; S.ctx.pass(1 / 60); S.update(1 / 60); } }; S.log = []; go(1); S.setVolume('sfx', 0.5); go(0.1); assert.deepEqual(S.log, ['tick']); go(1); S.setVolume('amb', 0.5); go(0.1); assert.deepEqual(S.log.splice(0), ['tick', 'c_ooh']); go(1);
    for (let i = 0; i < 60; i++) { S.setVolume('sfx', i / 60); go(1 / 60); } go(1); assert.ok(S.log.length >= 4 && S.log.length <= 6, `${S.log.length} in a second`); S.log = []; S.setVolume('music', 0.2); go(1); assert.deepEqual(S.log, [], 'the music is heard already'); for (const [k, v] of [['music', 0.1], ['sfx', 0.2], ['amb', 0.3]]) S.setVolume(k, v); go(1); assert.deepEqual(S.log, []);
    S.ctx.state = 'suspended'; S.setVolume('sfx', 0.8); S.setVolume('sfx', 0.9); S.ctx.state = 'running'; go(1); assert.deepEqual(S.log, [], 'moved in the pause: not a click as soon as the fight goes on'); assert.equal(S.sfx.gain.value, 0.9);
  } finally { performance.now = real; }
});
test('a new sound costs two nodes, at most four, and none of them stays', () => {
  const S = born({}, true), of = (o) => { const n = S.ctx.made.length; S.play('hook', o); return S.ctx.made.length - n; }; assert.deepEqual([of({}), of({ pan: 0.1 }), of({ pan: 0.1, room: 0.2 })], [2, 3, 4]); const n = S.ctx.made.length; S.place('aria', 0.2); live(S, 0.05); assert.equal(S.ctx.made.length - n, 2); S.place(''); live(S, 3); assert.equal(S.ctx.alive().length, 0);
});

// ---- who asks for them ---------------------------------------------------------------------------------------------------------------
const ear = () => { const log = []; return { log, play: (n, o = {}) => { log.push([n, o]); return null; }, place: (...a) => log.push(['place', ...a]), names: () => log.map((x) => x[0]) }; };
test('in the gym there is its air, on the road the sea; whoever goes away takes it with him', () => {
  const S = ear(), it = (more) => ({ sound: S, air: Gym.prototype.air, move() {}, arena: { enter() {}, leave() {}, lights() {}, group: { add() {} } }, stage: { fx: {} }, gong: { position: { set() {} } }, A: null, C: {}, bag: {}, rope: {}, scene: { remove() {} }, ...more }), g = it(); Gym.prototype.enter.call(g); assert.deepEqual(S.log.splice(0), [['place', 'aria', 0.09]]); Gym.prototype.leave.call(g); assert.deepEqual(S.log.splice(0), [['place', '']]);
  const place = { gone: 0, shadowSize() {}, lights() {}, enter() {}, leave() {} }, arena = { leave() {}, enter() {}, shadowSize() {}, lights() {}, key: { shadow: {} } }, G = { sound: S, air: Gym.prototype.air, arena, scene: {}, stage: { fx: {} }, A: { hands() {} }, a: { place() {} } }, R = Object.assign(Object.create(RunScene.prototype), { G, place, home: null, tread: {}, body: [], build() {}, dark() {}, live() {} }); place.key = arena.key;
  R.pose(); assert.deepEqual(S.log.splice(0), [['place', 'mare', 0.16]]); R.pose(); S.log.length = 0; R.leave(); assert.deepEqual(S.log.splice(0), [['place', 'aria', 0.09]]); R.leave(); assert.deepEqual(S.log, [], 'he was not there');
  const q = it({ extra: R }); R.pose(); S.log.length = 0; Gym.prototype.leave.call(q); assert.deepEqual(S.log.at(-1), ['place', ''], 'straight from the road to a fight'); const mute = it({ sound: null }); Gym.prototype.enter.call(mute); Gym.prototype.leave.call(mute);
});
test('on the road his breath is heard every fourth stride, the louder and the quicker the less he has', () => {
  const S = ear(), R = { pulse: 0, G: { sound: S } }, at = (i, breath, t = 3) => { S.log.length = 0; RunScene.prototype.event.call(R, { ev: 'pulse', i }, { t, breath, L: { tick: 1 } }); return S.log.find((x) => x[0] === 'fiato')?.[1]; };
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((i) => !!at(i, 60)), [false, false, false, true, false, false, false, true]); const full = at(4, 100), half = at(4, 50), out = at(4, 0); assert.deepEqual([full.v, full.r, out.v, out.r].map((x) => +x.toFixed(3)), [0.05, 1, 0.27, 1.25]); assert.ok(half.v > full.v && half.v < out.v && half.r > full.r && half.r < out.r); assert.equal(at(4, 50, -1), undefined, 'not before the start'); assert.ok(S.names().length === 0); at(4, 50); assert.ok(S.names().includes('tick'), 'the pace is still told');
});
test('on the bag each punch has its own sound, on the rope the whip is heard at every turn', () => {
  const S = ear(), blow = (type, note = { q: 1 }) => { S.log.length = 0; const g = { name: 'bag', a: { rig: { anchor: { fistL: {}, fistR: {} } }, squash: {} }, eye: { shake() {} }, bag: { userData: {} }, fx: { impact() {} }, sound: S, on() {}, bagV: 0, bagW: 0 }; Gym.prototype.contact.call(g, note, { side: 'L', type }); return S.names(); };
  assert.deepEqual(['straight', 'body', 'hook', 'upper'].map((t) => blow(t)), [['heavy'], ['heavy'], ['hook'], ['upper']]); assert.deepEqual(['hook', 'upper'].map((t) => blow(t, { q: 1, of: 3, j: 0 })), [['jab'], ['jab']], 'not the last of a series'); assert.deepEqual(blow('hook', { q: 0.6 }), ['body'], 'a weak one');
  S.log.length = 0; let turn = 0; const v = { clone() { return this; }, copy() { return this; }, add() { return this; }, multiplyScalar() { return this; }, setY() { return this; } }, g = { sound: S, a: {}, fx: { cue() {} }, A: { rig: { p: { footL: v, footR: v } } }, foot: 'L', jumpT: 0, lastTurn: 0 }; for (let i = 0; i < 200; i++) { turn += 0.02; Gym.prototype.drillStep.call(g, { kind: 'rope', next: null, shown: 0, turn: () => turn % 1, near: () => 0 }, 1 / 60); }
  const whip = S.log.filter((x) => x[0] === 'swish'), tick = S.log.filter((x) => x[0] === 'tick'); assert.ok(whip.length >= 3 && whip.length <= 4 && tick.length === whip.length, `${whip.length} turns`); assert.deepEqual([whip[0][1].v, whip[0][1].r, tick[0][1].v], [0.22, 1.7, 0.16]);
});
