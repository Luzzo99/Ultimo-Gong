// What the halls draw, as far as it can be checked without a screen: nothing is drawn for nothing, nothing far is drawn before what stands in front of it, every number that goes to the picture is a number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import './three.mjs';
const THREE = await import('three'), { FAR, FINAL, TIERS } = await import('../web/src/stage.js'), { shadowMap } = await import('../web/src/shade.js'), { ORDER } = await import('../web/src/quality.js');
const { boxes, cloth, Crowd, reach } = await import('../web/src/crowd.js'), { ARENAS, mirror, thrown } = await import('../web/src/arena.js'), { groundMaterial, Shade } = await import('../web/src/ground.js'), { Beams, chairs } = await import('../web/src/venue.js'), { dyed, mulberry } = await import('../web/src/gear.js'), { Fx } = await import('../web/src/fx.js');

const finite = (a, at) => { for (const v of a) if (!Number.isFinite(v)) assert.fail(`${at}: ${v}`); };
const HALLS = Object.entries(ARENAS).filter(([, A]) => A.crowd);

test('a card of the crowd is as large as the figure on it, and the numbers written down are those of the bodies: if this fails, node tools/crowd_boxes.mjs', () => {
  const b = boxes(), q = reach(); finite(b, 'boxes'); assert.equal(b.length, 256); let area = 0;
  for (let i = 0; i < 256; i++) assert.ok(i % 4 < 2 ? b[i] <= q[i] + 1e-6 && b[i] > q[i] - 0.005 : b[i] >= q[i] - 1e-6 && b[i] < q[i] + 0.005, `${i}: ${b[i]} ${q[i]}`);
  for (let i = 0; i < 256; i += 4) { const w = b[i + 2] - b[i], h = b[i + 3] - b[i + 1]; assert.ok(w > 0.2 && h > 0.5, `${i}: ${w} ${h}`); area += (w * h) / 64; } assert.ok(area < 0.6, `and no larger than they need: ${area}`);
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

test('the planks of a gym lose light only while somebody is there, all round him and no farther; what hangs from the ceiling shades them too', () => {
  const rig = (x, z) => ({ scale: 1, p: new Proxy({}, { get: () => new THREE.Vector3(x, 0.5, z) }), q: new Proxy({}, { get: () => new THREE.Quaternion() }) }), S = new Shade(), sc = new THREE.Scene(), M = S.mesh, m = M.material;
  assert.deepEqual([m.blendSrc, m.blendDst, m.blendSrcAlpha, m.blendDstAlpha, m.depthWrite, m.transparent], [THREE.ZeroFactor, THREE.SrcColorFactor, THREE.ZeroFactor, THREE.OneFactor, false, true]);
  S.step(sc); assert.equal(M.visible, false);
  const a = new THREE.Group(); a.userData.rig = rig(1, 0.5); sc.add(a); S.step(sc); assert.equal(M.visible, true); assert.deepEqual([M.position.x, M.position.y, M.position.z, M.scale.x, M.scale.z], [1, 0.003, 0.5, 3.6, 3.6]);
  const b = new THREE.Group(); b.userData.rig = rig(-1, 2.5); sc.add(b); const bag = new THREE.Group(); bag.position.set(0, 3.4, -0.6); bag.userData.hangs = { y: -2.5, r: 0.24 }; sc.add(bag); S.step(sc);
  assert.ok(M.position.x - M.scale.x / 2 <= -1 - 1.8 + 1e-9 && M.position.x + M.scale.x / 2 >= 1 + 1.8 - 1e-9 && M.position.z - M.scale.z / 2 <= -0.6 - 1.8 + 1e-9 && M.position.z + M.scale.z / 2 >= 2.5 + 1.8 - 1e-9);
  for (const k of ['uTouch', 'uBody']) for (const q of S.u[k].value) finite(q.toArray(), k); assert.ok(Math.abs(S.u.uHang.value.y - 0.9) < 1e-6);
  bag.visible = b.visible = false; S.step(sc); assert.equal(S.u.uHang.value.y, -50); assert.equal(S.u.uTouch.value[6].y, -50, 'who has left leaves no shadow'); sc.remove(a, b); S.step(sc); assert.equal(M.visible, false); S.dispose();
});

test('a blow: a warm light no wider than the glove for an instant and a fan of drops the way it goes; a ring only for the heaviest; blood only where it was', () => {
  const dir = new THREE.Vector3(1, 0, 0), at = new THREE.Vector3(0, 1.6, 0), hit = (o, power, opt) => { const f = new Fx(new THREE.Scene(), o); f.impact(at, dir, power, opt); return f; }, kinds = (f) => f.cards.items.filter((q) => q.d > 0).map((q) => q.kind);
  assert.deepEqual(kinds(hit({}, 0.6)), [4]); assert.deepEqual(kinds(hit({}, 1.0)), [4, 1]); assert.deepEqual(kinds(hit({}, 0.3, { special: true })), [4, 1]);
  { const f = new Fx(new THREE.Scene()); f.plain = true; f.impact(at, dir, 1.3); assert.deepEqual(kinds(f), [4], 'the menu'); }
  const c = hit({}, 1.4).cards.items.find((q) => q.kind === 4); assert.ok(c.size <= 0.16 && c.d <= 0.061, `${c.size} ${c.d}`);
  const drops = (f) => [...Array(f.drops.n).keys()].filter((i) => f.drops.life[i] > 0), red = (f) => drops(f).filter((i) => f.drops.col[i * 3 + 1] < 0.1).length;
  assert.equal(red(hit({ blood: false }, 1.4, { blood: true, special: true })), 0); assert.equal(red(hit({ blood: true }, 1.4, { blood: true })), 0, 'nobody has asked for it'); assert.equal(red(hit({ blood: false, spray: true }, 1.4, { blood: true })), 0); assert.ok(red(hit({ spray: true }, 1.4, { blood: true })) > 0);
  for (const tier of [0, 3]) { const f = hit({ tier }, 1.4, { blood: true, special: true, wet: 1 }), long = drops(f).filter((i) => f.drops.max[i] < 0.3); assert.ok(long.length >= 6 && long.length <= 14, `${long.length}`); let x = 0; for (const i of long) x += f.drops.v[i * 3]; assert.ok(x / long.length > 3, 'they fly the way of the punch');
    for (let i = 0; i < 40; i++) f.step(1 / 60, null); for (const a of [f.drops.p, f.drops.v, f.drops.s, f.cards.P, f.cards.C, f.cards.K]) finite(a, 'fx'); }
});

test('the trail of a glove is a smooth ribbon of numbers, also for a glove that stands still, and it asks for no memory once it is full', () => {
  const f = new Fx(new THREE.Scene()), t = f.trails.pL, cam = new THREE.Vector3(0, 1.6, 3), p = new THREE.Vector3();
  t.step(1 / 60, p, cam, false); assert.equal(t.mesh.visible, true, 'its buffers are made under the poster'); assert.ok(t.P.every((v) => v === 0) && t.A.every((v) => v === 0), 'with nothing to see'); t.mesh.onAfterRender(); assert.equal(t.mesh.visible, false); t.step(1 / 60, p, cam, false); assert.equal(t.mesh.visible, false, 'and then only for a punch'); t.h.length = 0;
  t.step(1 / 60, p, cam, true); t.step(1 / 60, p, cam, true); t.step(1 / 60, p, cam, true); finite(t.P, 'still');
  for (let i = 0; i < 30; i++) { p.set(Math.sin(i * 0.4), 1.4 + 0.2 * Math.cos(i * 0.3), -i * 0.05); t.step(1 / 60, p, cam, true); finite(t.P, 'moving'); } const before = new Set(t.h); assert.equal(t.h.length, 14); assert.equal(t.mesh.visible, true);
  for (let i = 0; i < 20; i++) t.step(1 / 60, p, cam, false); for (const q of t.h) assert.ok(before.has(q)); let w = 0; for (let i = 0; i < t.P.length; i += 6) w = Math.max(w, Math.hypot(t.P[i] - t.P[i + 3], t.P[i + 1] - t.P[i + 4], t.P[i + 2] - t.P[i + 5])); assert.ok(w <= 0.0901, `${w}`);
  for (let i = 0; i < 60; i++) t.step(1 / 60, p, cam, false); assert.equal(t.mesh.visible, false);
});

test('photographers: one flash at a time, never more than two a second in the whole hall, from someone who holds a camera', () => {
  for (const [id, A] of HALLS) { const c = new Crowd(null, A.crowd); A.fill(c); const q = c.people(); c.u = { uPop: { value: new THREE.Vector2(-1, 0) } }; c.level = 1; const when = []; let was = 0;
    for (let i = 0; i < 60 * 40; i++) { c.flash(1 / 60); const p = c.u.uPop.value; if (p.y > was) { when.push(i / 60); assert.ok(q.S[p.x * 4 + 3] >= 0.62 && q.S[p.x * 4 + 3] < 0.84, id); } was = p.y; }
    assert.ok(when.length > 10 || !c.lens.length, `${id}: ${when.length}`); for (let i = 1; i < when.length; i++) assert.ok(when[i] - when[i - 1] >= 0.49, `${id}: ${when[i] - when[i - 1]}`); }
});

test('what the boxers reflect is their own hall, and it gives them the light that their skin was chosen under', () => {
  const PI = Math.PI, C = (c, k) => new THREE.Color(c).multiplyScalar(k);
  // As it was when the skins were chosen: four strips of lamps (or one window above), and a coloured wall on each side.
  const old = (A) => { const [a, b, c] = A.env, q = [[0, -5, 0, 20, 20, C(c, 0.5), true]]; if (A.side) q.push(...[[0, -4, 7, 1], [0, 4, 7, 1], [-4, 0, 1, 7], [4, 0, 1, 7]].map(([x, z, w, h]) => [x, 5.4, z, w, h, C(A.key[0], 8), true]), [6, 2.2, -3.4, 2, 4, C(a, 5)], [-6, 2.2, -3.4, 2, 4, C(b, 5)], [6.4, 2.6, 3.6, 1.6, 3.4, C(b, 3.2)], [-6.4, 2.6, 3.6, 1.6, 3.4, C(a, 3.2)]);
    else q.push([0, 6, 1.5, 5, 3.4, C(A.key[0], 9)], [6, 2.4, -2.6, 1.6, 4, C(a, 5)], [-6, 2.4, -2.6, 1.6, 4, C(b, 4)], [5, 4, 5, 1.4, 1.4, C(a, 3)], [-5, 4, 4, 1.4, 1.4, C(a, 2)]); return { back: C(c, 0.1), list: q.map(([x, y, z, w, h, c, flat]) => ({ p: [x, y, z], w, h, c, flat })) }; };
  const ball = (M) => { const o = [0, 0, 0], p = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Object3D(); let seen = 0; for (const q of M.list) { m.rotation.set(q.flat ? PI / 2 : 0, 0, 0); m.position.set(...q.p); if (!q.flat) m.lookAt(0, 0, 0); m.updateMatrixWorld(); n.set(0, 0, 1).transformDirection(m.matrixWorld); const K = q.w > 10 ? 40 : 6;
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { p.set(((i + 0.5) / K - 0.5) * q.w, ((j + 0.5) / K - 0.5) * q.h, 0).applyMatrix4(m.matrixWorld); const d2 = p.lengthSq(), s = (Math.abs(p.normalize().dot(n)) * q.w * q.h) / (K * K * d2); seen += s; o[0] += q.c.r * s; o[1] += q.c.g * s; o[2] += q.c.b * s; } }
    return ['r', 'g', 'b'].map((k, i) => o[i] + M.back[k] * (4 * PI - seen)); };
  for (const [id, A] of Object.entries(ARENAS)) { const M = mirror(A, (A.led || []).map(([x, y, z, a, w]) => [x, y, z, a, w ?? A.ledW])), was = ball(old(A)), is = ball(M); assert.ok(M.list.length <= 60, id); for (const q of M.list) finite([...q.p, q.w, q.h, q.c.r, q.c.g, q.c.b], id);
    is.forEach((v, i) => assert.ok(Math.abs(v / was[i] - 1) < 0.05, `${id} ${'rgb'[i]}: ${v / was[i]}`)); }
});

test('the canvas is woven only in a ring, its threads are gone before they are too fine for the screen, and the damp stays in the corners', () => {
  const m = groundMaterial(new THREE.Texture()), u = m.userData.u, s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <aomap_fragment>' }; m.onBeforeCompile(s);
  assert.equal(u.uWeave.value, 0, 'a floor of rubber has no threads'); for (const q of u.uDamp.value) { finite([q.x, q.y, q.z, q.w], 'dry'); assert.equal(q.w, 0); assert.ok(q.z > 0, 'a shader divides by it'); }
  assert.ok(!/sampler2D/.test(s.fragmentShader), 'no picture more than the painted one'); assert.match(s.fragmentShader, /1\.0 - smoothstep\(0\.40, 0\.95, max\(cf\.x, cf\.y\)\)/); // 0.95 of a half turn from one point to the next: a thread of just over three points
  assert.match(s.fragmentShader, /clamp\(roughnessFactor[^;]*0\.42, 1\.0\)/, 'a wet canvas is no mirror');
});

/** What may keep some points out at this place of a shader, or hand it to somebody who does: an «if», an «else», a «?:», a function. Nothing, where all the points go together. */
const apart = (t, p) => {
  const word = (i) => { let s = t.slice(0, i).trimEnd(); if (s.endsWith(')')) { let j = s.length, d = 0; while (j--) { if (s[j] === ')') d++; if (s[j] === '(' && !--d) break; } s = s.slice(0, j).trimEnd(); } return /\w*$/.exec(s)[0]; };
  const out = []; let d = 0, from = -1, i = p - 1; for (; i >= 0 && t[i] !== '`' && !(t[i] === "'" && !/\w/.test(t[i - 1])); i--) { if (from < 0 && ';{}'.includes(t[i])) from = i; if (t[i] === '}') d++; else if (t[i] === '{') { if (d) d--; else { const w = word(i); if (!['', 'main', 'for'].includes(w)) out.push(w); } } }
  const line = t.slice(Math.max(from, i) + 1, p); if (/\bif\s*\(|\belse\b|\?/.test(line)) out.unshift(line.trim()); return out.join(' < '); };

test('every loop of a shader goes round a number of times that is written in it, nobody leaves it half way, and what is taken from a list by counting is taken where all the points go together: the card of the Android emulator would go round for ever or read outside its memory, and the whole telephone with it', () => {
  const dir = new URL('../web/src/', import.meta.url), end = (t, i, a, b) => { for (let d = 0; i < t.length; i++) { if (t[i] === a) d++; if (t[i] === b && !--d) return i; } return -1; }; let n = 0, lists = 0;
  for (const f of readdirSync(dir, { recursive: true }).filter((x) => x.endsWith('.js'))) { const t = readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\/|(?<![:'"\\/])\/\/.*/g, (x) => x.replace(/[^\n]/g, ' ')), at = (i, what) => `${f}:${t.slice(0, i).split('\n').length} ${what}`;
    for (const m of t.matchAll(/\b(?:for|while)\s*\(\s*(?:(?:highp|mediump|lowp)\s+)?u?int\b/g)) { // «int» is a word of the shaders only
      const open = t.indexOf('(', m.index), shut = end(t, open, '(', ')'), head = t.slice(open, shut + 1), from = shut + 1 + /^\s*/.exec(t.slice(shut + 1))[0].length, body = t.slice(from, (t[from] === '{' ? end(t, from, '{', '}') : t.indexOf(';', from)) + 1), v = /^\(\s*int (\w+) = \d+; \1 < (?:\d+|\$\{[^{}]+\}); (?:\1\+\+|\+\+\1)\s*\)$/.exec(head); n++;
      assert.ok(v, at(m.index, head)); assert.doesNotMatch(body.replace(/\/\/.*/g, ''), /\b(?:continue|break|return|discard|while|do)\b/, at(m.index, head)); if (new RegExp(`\\[[^\\]]*\\b${v[1]}\\b`).test(body)) { lists++; assert.equal(apart(t, m.index), '', at(m.index, head)); } }
    for (const m of t.matchAll(/\bu[A-Z]\w*\[([^\]]*)\]/g)) if (!/^(?:\d+|\$\{[^{}]+\})$/.test(m[1])) assert.equal(apart(t, m.index), '', at(m.index, m[0])); }
  assert.ok(n >= 8 && lists >= 4, `only ${n} loops found, ${lists} with a list`);
  // And it sees the ones that stopped the telephone: the light under the boxers, the photographer behind a face, the height of the road.
  for (const [s, what] of [['`void main(){ for (int k = 0; k < 2; k++) { vec3 to = uBody[k * 4].xyz; if (far < 3.2) { m *= uTouch[@k * 6 + i]; } } }`', 'if'], ['`void main(){ vF = 1.0; if (vF > 0.0) @for (int i = 0; i < 2; i++) h = uHeads[i]; }`', 'if (vF > 0.0)'], ['`float hill(float d){ float h = 0.0; for (int i = 0; i < 5; i++) { vec3 k = uKnee[@i]; } return h; }`', 'hill'], ["`void main(){ if (a) { b(); } else { c = uC[@i]; } }`", 'else'], ['`void main(){ y = foot > 1.0 ? uSea : uC[@i]; }`', 'y = foot > 1.0 ? uSea : uC['], ['`void main(){ if (a) { b(); } { c = uC[@i]; } }`', '']]) assert.equal(apart(s, s.indexOf('@')), what, s);
});

test('each of the balls of the two boxers darkens the floor once, on the canvas and on the planks of a gym: they are written out one by one, and none is forgotten', () => {
  const s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <aomap_fragment>' }, g = { uniforms: {}, vertexShader: s.vertexShader, fragmentShader: '#include <common>\ngl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );' }, sheet = new Shade();
  groundMaterial(new THREE.Texture()).onBeforeCompile(s); sheet.mesh.material.onBeforeCompile(g);
  for (const [what, t, touch, body] of [['canvas', s.fragmentShader, (i) => `m *= touched(uTouch[${i}]);`, (i) => `m *= under(uBody[${i}]);`], ['planks', g.fragmentShader, (i) => `t *= 1.0 - min(0.84, dims(uTouch[${i}], 3.6));`, (i) => `m *= 1.0 - min(0.80, dims(uBody[${i}], 4.0));`]]) {
    const u = t.slice(t.indexOf('float ao = 1.0')), half = u.indexOf('uBody[4].xyz'); assert.ok(half > 0, what); assert.doesNotMatch(u, /\bfor\b|undefined|NaN/, what); assert.equal(u.match(/uTouch\[/g).length, 12, what); assert.equal(u.match(/uBody\[/g).length, 10, `${what}: eight balls, and the hips once more for the distance`);
    for (let i = 0; i < 12; i++) assert.equal(u.indexOf(touch(i)) > half, i > 5, `${what}: touch ${i}`), assert.equal(u.split(touch(i)).length, 2, `${what}: touch ${i}`); for (let i = 0; i < 8; i++) assert.equal(u.indexOf(body(i)) > half, i > 3, `${what}: body ${i}`), assert.equal(u.split(body(i)).length, 2, `${what}: body ${i}`); }
  sheet.dispose();
});

test('the chairs of a hall: behind the rows and never where a television platform or the steps of a corner stand, one piece with the hall, and a crowd that is dressed', () => {
  const r = mulberry(5), c = new THREE.Color(), hsl = {};
  for (const [id, A] of HALLS) { const q = new Crowd(null, { ...A.crowd, wash: A.wash }); A.fill(q); if (id === 'palace') { assert.equal(q.seats.length, 0); continue; }
    assert.ok(q.seats.length > 300 && q.seats.length < 1700, `${id}: ${q.seats.length}`); for (const s of q.seats) { finite(s, id); assert.ok(!q.away(s[0], s[2]) && Math.hypot(s[0], s[2]) > 5.5, id); }
    const sit = q.at.filter((a) => a[4] === 3).length / q.at.length; assert.ok(sit > 0.1 && sit < 0.42, `${id}: ${sit}`); const P = q.people(); for (let i = 0; i < P.n; i++) assert.ok(P.S[i * 4 + 1] !== 1 || P.S[i * 4 + 3] < 0.62, 'who sits holds no camera');
    const parts = [], k = { add: (g, color, o) => parts.push([g, color, o]) }; chairs(k, q.seats, A.ring.skirt); assert.equal(parts.length, q.seats.length * 2); for (const [g, , o] of parts) { finite([o.x, o.y, o.z, o.ry], id); assert.equal(g.index.count, 6, 'two triangles each'); g.dispose(); } }
  for (const [id, A] of HALLS) for (const shirt of A.crowd.shirts || ['#7a2f2a', '#8f4a20', '#7d6a22']) for (let i = 0; i < 60; i++) { cloth(c.set(shirt), r); c.getHSL(hsl, THREE.SRGBColorSpace); finite([c.r, c.g, c.b], id); assert.ok(!(hsl.h > 0.02 && hsl.h < 0.12 && hsl.s > 0.24 && hsl.s < 0.84 && hsl.l > 0.16), `${id} ${shirt}: a shirt of the colour of skin, ${c.getHexString()}`); }
});

test('edges are smoothed only where the picture is sharpened, only on what is near, and not at the lowest level', () => {
  assert.equal(TIERS[0].sharp, 0); const at = FINAL.indexOf('uSharp > 0.0'), use = FINAL.indexOf('uEdge * clamp(here.a'); assert.ok(at > 0 && use > at, 'inside the taps of the sharpening'); assert.ok(FINAL.indexOf('if (edge > 0.0)') > use, 'and its own taps only on an edge');
});

test('«Minima» has the colours of every other picture: its last pass reads the scene once and nothing else, and from there on it is the same', () => {
  const least = FINAL.replace(/#ifndef LEAST\n([\s\S]*?)#endif\n/, ''), from = (t) => t.slice(t.indexOf('c *= 1.0 + uFlash')), main = least.slice(least.indexOf('void main')); assert.ok(least.length < FINAL.length - 2000, 'the part that it leaves out'); assert.ok(from(least).includes('c = aces(c)') && from(least).length > 500); assert.equal(from(least), from(FINAL));
  assert.deepEqual([main.match(/\bsrc\(/g).length, /texture2D|uSharp|uEdge|uBloom|uSoft|uShift|uZoom/.test(main)], [1, false], 'one look at the scene for each point');
});
test('the coloured fringe of a hit touches only what is far behind: neither who boxes, nor the ropes, nor what is written on the canvas', () => {
  const l = FINAL.split('\n').find((q) => /float split/.test(q)); assert.match(l, /uShift/); assert.match(l, /smoothstep\(-0\.26, -0\.10, d\.y\)/, 'not over the canvas'); assert.match(l, /1\.0 - clamp\(here\.a, 0\.0, 1\.0\)/, 'not on what is near'); assert.equal(FINAL.split('uShift').length, 3, 'nowhere else');
});

test('the wake of a glove cannot be brighter than its colour, whatever the card interpolates outside its borders', () => {
  const f = new Fx(new THREE.Scene()), src = Object.values(f.trails).map((t) => t.mesh.material.fragmentShader); assert.ok(src.length); for (const q of src) { assert.match(q, /max\(0\.0, 1\.0 - vA\.y \* vA\.y\)/); assert.match(q, /clamp\(vA\.x, 0\.0, 1\.0\)/); }
});

test('a light cloth keeps its folds, and its waistband the ribs: the colours are lowered together, not each point by itself', () => {
  const k = dyed({ main: '#ffffff', side: '#f4e8c0', trim: '#102030', band: '#fff', text: 'ORO', rough: 0.5, art: 'plain' }), c = new THREE.Color(); assert.equal(k.trim, '#102030'); assert.equal(k.text, 'ORO'); assert.equal(k.rough, 0.5); assert.equal(k.art, 'plain');
  for (const q of ['main', 'side', 'band']) { c.set(k[q]); assert.ok(Math.max(c.r, c.g, c.b) <= 0.81, `${q} ${k[q]}`); } c.set('#f4e8c0'); const d = new THREE.Color(k.side); assert.ok(Math.abs(d.g / d.r - c.g / c.r) < 0.01, 'the same tint');
});

test('a beam is as soft on one side as on the other, from its narrow end to its wide one', () => {
  const b = new Beams([{ at: [0, 5, 0], to: [0, 0, 1], r: 2, color: '#ffffff', k: 1 }, { at: [-9, 18, -33], to: [-9, 15, -33], r: 3, color: '#ffeecc', k: 0.5, sway: 15 }]); for (const k of ['iA', 'iB', 'iC']) finite(b.g.attributes[k].array, k);
  assert.match(b.m.vertexShader, /vQ = vec3\(position\.x \* r, position\.y, r\)/); assert.match(b.m.fragmentShader, /vQ\.x \/ vQ\.z/, 'where it is across the beam is told by the point, not by the corners of the card');
  // The same sum by hand: halfway along a card 0.1 wide at one end and 2 at the other, on the edge that both triangles of the card share and on its two borders.
  const at = (y, u, tri) => { const w = tri ? [[-0.1, 0.1], [2, 2], [-2, 2]] : [[-0.1, 0.1], [0.1, 0.1], [2, 2]], q = tri ? [1 - y, (y * (1 + u)) / 2, (y * (1 - u)) / 2] : [(1 - y) * (1 - u) / 2, (1 - y) * (1 + u) / 2, y]; return q.reduce((a, k, i) => a + k * w[i][0], 0) / q.reduce((a, k, i) => a + k * w[i][1], 0); };
  assert.ok(at(0.5, 1, true) > 0.85, 'the far border is a border also near the lamp'); assert.ok(at(0.5, -1, true) < -0.99);
});
