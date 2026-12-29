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
  assert.ok(f.shade.castShadow); assert.equal(f.shade.layers.mask, 1 << SHADE); assert.equal(f.body.castShadow, false); eye.enable(SHADE); assert.ok(f.shade.layers.test(eye)); assert.equal(f.shade.material.shadowSide, THREE.FrontSide, 'or the lamp shines through his arm on the fold under it');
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
  const { BOUNCE, EXTRA } = await import('../web/src/quality.js'), { shoot } = await import('../web/src/portrait.js'), warn = console.warn; EXTRA.value = 0.7; BOUNCE.value.setRGB(0.3, 0.2, 0.1);
  let seen = null; const gl = new Proxy({ xr: {}, coordinateSystem: 2000, state: { buffers: { depth: { getReversed: () => false } } }, extensions: { has: () => true }, capabilities: {}, toneMapping: 0, autoClear: true, getClearAlpha: () => 1, getClearColor: (c) => c, render(sc) { if (sc.children.some((o) => o.userData.rig)) seen = [EXTRA.value, BOUNCE.value.r]; } }, { get: (o, k) => (k in o ? o[k] : () => null) });
  console.warn = () => {}; shoot(gl, 'metronomo', LOOKS.metronomo); console.warn = warn; assert.deepEqual(seen, [0, 0], 'in its own light');
  assert.deepEqual([EXTRA.value, BOUNCE.value.r], [0.7, 0.3]); EXTRA.value = 0; BOUNCE.value.setRGB(0, 0, 0);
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

test('every opponent has a face of his own, a few millimetres of it, and nothing but his head knows', async () => {
  const { boxerGeometry, carve, pushes } = await import('../web/src/mesh.js'), { HAIRLINES } = await import('../web/src/skin.js'), withFace = Object.keys(LOOKS).filter((id) => LOOKS[id].face), seen = new Set();
  assert.ok(withFace.length > 50); assert.ok(!Object.keys(LOOKS).some((id) => id.startsWith('p_') && LOOKS[id].face), 'whoever the player is keeps the face he chose'); for (const id in LOOKS) if (LOOKS[id].line) assert.ok(HAIRLINES.includes(LOOKS[id].line), id);
  for (const id of withFace) { assert.equal(LOOKS[id].face.length, 8, id); for (const v of LOOKS[id].face) assert.ok(Math.abs(v) <= 4, id); seen.add(LOOKS[id].face.join()); } assert.ok(seen.size > withFace.length * 0.9, 'no two alike');
  for (const id of ['metronomo', 'bullone', 'cemento', 'santoro']) for (const level of [0, 1]) {
    const a = boxerGeometry(id, level).geometry, b = boxerGeometry(id, level).geometry; carve(b, LOOKS[id].face); const p = a.attributes.position, q = b.attributes.position, n = b.attributes.normal, chin = Math.min(...pushes(a).map((o) => o.at[1])); let most = 0, moved = 0, body = 0; // a short neck follows the jaw, the shoulders do not
    for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - q.getX(i), p.getY(i) - q.getY(i), p.getZ(i) - q.getZ(i)); most = Math.max(most, d); if (d > 1e-5) moved++; if (p.getY(i) < chin - 0.06) body = Math.max(body, d); assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.02, 'a normal is as long as one'); }
    assert.ok(moved > 40 && most < 0.007 && body < 0.0002, `${id} ${level}: ${moved} points, ${(most * 1000).toFixed(1)} mm, at the shoulders ${(body * 1000).toFixed(1)} mm`);
  }
  const one = make('santoro').body.geometry.attributes.position.array, two = make('santoro').body.geometry.attributes.position.array; assert.deepEqual([...one.slice(-300)], [...two.slice(-300)], 'the second time that he comes he is the same man'); // nothing piles up on a shape that is shared
});

test('the dark behind the teeth stays in the mouth: nothing of it comes out under a small chin', async () => {
  await (await import('../web/src/more.js')).bring(); const ray = new THREE.Raycaster(), at = new THREE.Vector3(), to = new THREE.Vector3(), from = [[-1.1, 0], [-1.1, 1.2], [-0.7, 0], [-0.7, 0.9], [-0.7, 1.6], [-0.3, 0], [-0.3, 1.2]];
  for (const id of ['talpa', 'giada', 'vespa', 'respiro', 'neon', 'fulmine', 'metronomo', 'cemento']) {
    const f = make(id), g = f.body.geometry, p = g.attributes.position, I = g.index.array, h = f.rig.J.head, y0 = f.face.mouth.y + h.y, near = []; for (let t = 0; t < I.length; t += 3) if (Math.abs(p.getX(I[t])) < 0.09 && Math.abs(p.getY(I[t]) - y0 + 0.03) < 0.12) near.push(I[t], I[t + 1], I[t + 2]);
    const skin = new THREE.BufferGeometry(); skin.setAttribute('position', p); skin.setIndex(near); const wall = new THREE.Mesh(skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), m = f.mouth.geometry.attributes, out = [];
    for (let i = 0; i < m.position.count; i++) { if (m.color.getX(i) > 0.5 || m.position.getY(i) > f.face.mouth.y - 0.011) continue; at.fromBufferAttribute(m.position, i).add(h); if (at.x < 0) continue; for (const [up, side] of from) if (!(ray.set(at, to.set(Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up))), ray.intersectObject(wall)).length) out.push(`${(at.x * 100).toFixed(1)},${((at.y - y0) * 100).toFixed(1)}`); }
    assert.equal(out.length, 0, `${id}: ${[...new Set(out)].join(' ')}`);
  }
});

test('the shade between the legs of the trunks grows row by row: no line where the inside begins', async () => {
  const { shortsGeometry } = await import('../web/src/gear.js'), g = shortsGeometry('metronomo'), a = g.attributes.inner, i = g.index.array, by = new Set(); for (let k = 0; k < a.count; k++) { const v = a.getX(k); assert.ok(v >= 0 && v <= 1); by.add(v.toFixed(2)); }
  assert.ok(by.size >= 6); for (let t = 0; t < i.length; t += 3) for (let e = 0; e < 3; e++) { const d = Math.abs(a.getX(i[t + e]) - a.getX(i[t + (e + 1) % 3])); assert.ok(d < 0.42, String(d)); }
});

test('the trunks hold together when the legs fall apart: between them no point is thrown away from those around it, and below the fifth row each leg has its own cloth', async () => {
  const { shortsGeometry } = await import('../web/src/gear.js');
  for (const id of ['metronomo', 'cemento']) {
    const { J } = make(id).rig, g = shortsGeometry(id), { position: p, inner, uv, skinIndex: si, skinWeight: sw } = g.attributes, i = g.index.array, near = new Map(), v = new THREE.Vector3(), sum = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), at = [];
    const apart = { 14: ['thighL', 0.7], 15: ['thighR', -0.7], 28: ['thighL', 0.35], 29: ['thighR', -0.35] }; // forty degrees each; the bones of the hips go half way
    for (let k = 0; k < p.count; k++) { sum.set(0, 0, 0); let all = 0; for (let c = 0; c < 4; c++) { const w = sw.getComponent(k, c), [joint, turn] = apart[si.getComponent(k, c)] || ['pelvis', 0]; all += w; sum.addScaledVector(v.fromBufferAttribute(p, k).sub(J[joint]).applyAxisAngle(Z, turn).add(J[joint]), w); } assert.ok(Math.abs(all - 1) < 0.01); at.push(sum.clone()); }
    for (let k = 0; k < p.count; k++) if (inner.getX(k) > 0.25 && uv.getY(k) < 0.99) near.set(k, new Set()); for (let t = 0; t < i.length; t += 3) for (let e = 0; e < 3; e++) { near.get(i[t + e])?.add(i[t + (e + 1) % 3]); near.get(i[t + (e + 1) % 3])?.add(i[t + e]); }
    let worst = 0; for (const [k, l] of near) { if (l.size < 4) continue; sum.set(0, 0, 0); for (const o of l) sum.addScaledVector(at[o], 1 / l.size); worst = Math.max(worst, sum.distanceTo(at[k])); } assert.ok(near.size > 500 && worst < 0.014, `${id}: a point thrown ${(worst * 1000).toFixed(0)} mm away`);
    for (let k = 0; k < p.count; k++) if (uv.getY(k) > 0.5) { const other = p.getX(k) > 0 ? [15, 29] : [14, 28]; for (let c = 0; c < 4; c++) if (Math.abs(p.getX(k)) > 0.004 && other.includes(si.getComponent(k, c))) assert.ok(sw.getComponent(k, c) < 0.03, `${id}: the other leg pulls a point at ${uv.getY(k).toFixed(2)}`); }
  }
});

test('sweat and blows are in the one shader of the skin: what level 4 adds is a number that it shares with the halls, never another program', async () => {
  const { EXTRA } = await import('../web/src/quality.js'), f = make('metronomo'), m = f.skinMat, build = () => { const L = THREE.ShaderLib.physical, s = { uniforms: { ...L.uniforms }, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader, defines: {} }; m.onBeforeCompile(s, {}); return s; };
  const a = build(), key = m.customProgramCacheKey(), v = m.version, was = EXTRA.value; EXTRA.value = 1; f.sync(); const b = build(); EXTRA.value = was;
  assert.equal(a.uniforms.uExtra, EXTRA); assert.equal(a.fragmentShader, b.fragmentShader); assert.equal(a.vertexShader, b.vertexShader); assert.equal(m.customProgramCacheKey(), key); assert.equal(m.version, v);
  for (const w of ['if ( uExtra > 0.0 )', 'gWet = smoothstep(', 'float isle =']) assert.equal(a.fragmentShader.split(w).length, 2, w); // each is there, once: nothing that three.js renamed was left out
  assert.ok(a.vertexShader.indexOf('if (uHit.w > 0.0)') < a.vertexShader.indexOf('#include <skinning_vertex>'), 'a blow is measured on the body at rest, where bout.js says that it landed'); assert.equal(f.skinMat.userData.u.uHit.value.w, 0, 'whoever is not hit does not move');
});

test('the small light that a very dark face gets under a single lamp: whole on his face, little on his chest, none on what he wears, and nobody has it until it is lent', () => {
  for (const id of ['metronomo', 'gru']) { // of the tallest too the light has to find the face
    const F = make(id), m = F.skinMat, L = THREE.ShaderLib.physical, s = { uniforms: { ...L.uniforms }, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader, defines: {} }; m.onBeforeCompile(s, {}); const f = s.fragmentShader, at = (t) => { const i = f.indexOf(t); assert.ok(i > 0, t); return i; }, rule = f.match(/gLit = (uLit [^;]+);/)[1];
    const g = new Function('uLit, uNeck, gKit, vObj', `const mix = (a, b, t) => a + (b - a) * t, smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; return ${rule};`), { neck, chest, head } = F.rig.J, on = (y, kit = 0, k = 3) => g(k, s.uniforms.uNeck.value, kit, { y });
    assert.equal(s.uniforms.uLit, m.userData.u.uLit); assert.equal(s.uniforms.uLit.value, 0); assert.equal(s.uniforms.uNeck.value, neck.y, id); assert.equal(on(head.y), 3, 'his face'); assert.ok(on(chest.y) > 0 && on(chest.y) < 1.2, `his chest: ${on(chest.y)}`); assert.equal(on(head.y, 1), 0, 'what he wears'); assert.equal(on(head.y, 0, 0), 0);
    let was = 3; for (let y = head.y; y > chest.y; y -= 0.01) { const k = on(y); assert.ok(k <= was && was - k < 0.35, `an edge on his neck at ${y.toFixed(2)}`); was = k; }
    assert.ok(at('gKit = 0.0;') < at('gLit = uLit') && f.lastIndexOf('gKit = ') < at('gLit = uLit') && at('gLit = uLit') < at('material.specularColorBlended *= 1.0 + gLit') && at('material.specularColorBlended *= 1.0 + gLit') < at('#include <lights_fragment_begin>'), 'when it is known what he wears, and before any lamp is counted'); assert.ok(at('#include <lights_physical_fragment>') < at('material.specularColorBlended *= 1.0 + gLit') && THREE.ShaderChunk.lights_physical_fragment.includes('material.specularColorBlended =') && THREE.ShaderChunk.lights_physical_pars_fragment.includes('f0 = material.specularColorBlended'), 'it is what three.js counts with');
    // It shows his face, and does not paint it: from the front it gives less than the lamp does (about 0.4 of the same measure, in the pictures), so whoever has the darker skin in a fight has it here too. With twice as much the darkest foreheads came near to a white man's.
    const [r, gr, b] = f.match(/diffuseColor\.rgb \* vec3\(([\d.]+), ([\d.]+), ([\d.]+)\) \* \(gLit \* \(0\.35 \+/).slice(1).map(Number), front = (0.2126 * r + 0.7152 * gr + 0.0722 * b) * 1.35, shine = 1 + 4.7 * +f.match(/specularColorBlended \*= 1\.0 \+ gLit \* ([\d.]+)/)[1]; assert.ok(front > 0.25 && front < 0.4, `from the front ${front.toFixed(2)}`); assert.ok(shine > 1.5 && shine < 3, `the darkest of all shines ${shine.toFixed(1)} times as much`); }
});

test('hair finer than a point of the picture is as thick as all of its strands together, and on a clear ground it is no window', async () => {
  const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; let n = 1; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (const D of [1, 1.15]) for (let x = 0.05; x < 1; x += 0.1) { let m = 0; const N = 20000; for (let i = 0; i < N; i++) { const a = r(), b = r(), rel = x / (0.55 + 0.45 * a); if (rel < 1) m += S(-0.12, 0.10, (1 - rel) * 0.85 * D + 0.12 - Math.hypot(r() - 0.5 + (a - 0.5) * 0.45, r() - 0.5 + (b - 0.5) * 0.45)); }
    assert.ok(Math.abs(m / N - (1 - S(0.1, 0.9, x + (1 - D) * 0.3))) < 0.06, `${D} ${x.toFixed(2)}`); }
  const { onClear } = await import('../web/src/skin.js'), { readFileSync } = await import('node:fs'), f = make('fulmine'), h = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ alphaToCoverage: true })); h.userData.layer = 0.1; f.group.add(h); f.at = null; // without masks nobody has hair here
  const key = h.material.customProgramCacheKey(), v = h.material.version; onClear(h); f.sync(); onClear(null);
  assert.ok(h.renderOrder > Math.max(...f.group.children.filter((o) => o !== h).map((o) => o.renderOrder)), 'after what it stands on'); assert.equal(h.material.blendEquationAlpha, THREE.MaxEquation); assert.equal(h.material.customProgramCacheKey(), key); assert.equal(h.material.version, v);
  const page = readFileSync(new URL('../tools/portrait.html', import.meta.url), 'utf8'); for (const s of [page, readFileSync(new URL('../web/src/portrait.js', import.meta.url), 'utf8')]) assert.match(s, /onClear\(f\.hair\)/); assert.match(page, /key\.shadow\.camera\.layers\.enable\(SHADE\)/, 'the lamp of the cards sees the body that casts the shadow');
});
