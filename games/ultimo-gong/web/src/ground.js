// The canvas of the ring: woven threads, and what the boxers do to its light. The shadow map gives the shadow
// of the main lamp. Here come the soft shadows of the other lamps of the truss and the dark touch under
// boots and fallen bodies, both worked out from a few balls on each body: no extra pass, no texture.
// Here the balls are written out one by one, each with its own number, and there is no loop inside an «if» (nor in a function that somebody calls from
// one). A card draws four points at a time: a point that stays out while its neighbours go in has no turn of its own to count, and the old SwiftShader
// (the one that draws for the Android emulator) took whatever was left in memory: it went round for ever, or it read the list of the balls where there
// is no list, and the whole telephone closed. tests/picture.test.mjs keeps watch over every shader of the game.
import * as THREE from 'three';

const NEAR = 12, WIDE = 8, REACH = 1.8, DARK = 0.55, THREAD = 0.0065, v = new THREE.Vector3(); // REACH: metres from the hips beyond which a body changes nothing on the canvas; DARK: what the planks of a gym lose at most; THREAD: metres from one thread of the canvas to the next
// Balls that touch the canvas: [bone, x, y, z in the bone, radius]
const TOUCH = [['footL', 0, -0.035, -0.015, 0.052], ['footL', 0, -0.045, 0.115, 0.050], ['footR', 0, -0.035, -0.015, 0.052], ['footR', 0, -0.045, 0.115, 0.050], ['shinL', 0, 0, 0, 0.062], ['shinR', 0, 0, 0, 0.062]];
// Balls that only stand in the light.
const BODY = [['pelvis', 0, 0, 0, 0.17], ['chest', 0, 0.02, 0, 0.21], ['head', 0, 0.06, 0, 0.115], ['spineA', 0, 0.02, 0, 0.16]];
const each = (n, f) => [...Array(n)].map((_, i) => f(i)).join(' '), pair = (f) => each(2, (k) => `{ ${f(k)} }`), balls_ = (name, n, k, f) => each(n, (i) => f(`${name}[${k * n + i}]`)); // for a shader: the same words once for each boxer, once for each of his balls

export function groundMaterial(map) {
  const far = () => new THREE.Vector4(0, -50, 0, 0.01);
  const u = { uTouch: { value: [...Array(NEAR)].map(far) }, uBody: { value: [...Array(WIDE)].map(far) }, uLampA: { value: new THREE.Vector3(-2.4, 5.4, -1.5).normalize() }, uLampB: { value: new THREE.Vector3(1.2, 5.4, -3.0).normalize() }, uDamp: { value: [far(), far(), far()] }, uWeave: { value: 0 }, uShine: { value: 1 } }; // uDamp: x, z and radius of a wet patch (in x, y, z); uWeave: 1 for woven canvas, 0 for a floor of rubber; uShine: less for a black floor, which must stay black
  for (const q of u.uDamp.value) q.set(0, 0, 0.001, 0);
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.86 });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform vec4 uTouch[${NEAR}], uBody[${WIDE}]; uniform vec3 uLampA, uLampB; uniform vec4 uDamp[3]; uniform float uShine, uWeave;
      // How much of one lamp a ball hides from this spot: sharper the nearer it is to the canvas.
      float hides(vec4 b, vec3 L){ vec3 d = b.xyz - vW; float t = dot(d, L), e = length(d - L * t), p = 0.05 + 0.10 * max(t, 0.0), k = min(1.0, b.w / p); return (1.0 - smoothstep(b.w - p, b.w + p, e)) * k * step(0.0, t); }
      // What a ball leaves of the light of the hall, and of those two lamps: one that touches the canvas, one that only stands in the light.
      vec3 touched(vec4 q){ vec3 d = q.xyz - vW; float l = dot(d, d); return 1.0 - vec3(min(0.88, max(0.0, d.y + 0.01) * q.w * q.w / (l * sqrt(l) + 1e-5)), hides(q, uLampA) * 0.8, hides(q, uLampB) * 0.8); }
      vec3 under(vec4 q){ vec3 d = q.xyz - vW; float l = dot(d, d); return 1.0 - vec3(min(0.80, max(0.0, d.y) * q.w * q.w / (l * sqrt(l) + 1e-4) * 1.6), hides(q, uLampA), hides(q, uLampB)); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 cw = vW.xz * ${(Math.PI / THREAD).toFixed(1)}, cf = fwidth(cw); float weave = uWeave * sin(cw.x) * sin(cw.y) * (0.62 + 0.38 * sin(vW.x * 31.0 + vW.z * 17.0) * sin(vW.z * 23.0 - vW.x * 11.0)) * (1.0 - smoothstep(0.40, 0.95, max(cf.x, cf.y))); // over and under, one thread after the other, tighter here and looser there; gone before a thread is as small as four points, where it would be a net
      diffuseColor.rgb *= 1.014 + 0.062 * weave;
      float wet = 0.0, edge = 0.10 * sin(vW.x * 9.0 + 2.0 * sin(vW.z * 5.0)) * sin(vW.z * 7.0 + 1.3); for (int i = 0; i < 3; i++) wet = max(wet, uDamp[i].w * (1.0 - smoothstep(0.55, 1.0, length(vW.xz - uDamp[i].xy) / uDamp[i].z + edge)));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - 0.01 - 0.05 * weave - 0.34 * wet, 0.42, 1.0);')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float ao = 1.0, a = 1.0, b = 1.0; // one boxer after the other, and only near him: what he does to the light has faded away by ${REACH} m
        ${pair((k) => `vec3 to = uBody[${k * (WIDE / 2)}].xyz - vW; float far = dot(to.xz, to.xz);
          if (far <= ${(REACH * REACH).toFixed(3)} && to.y >= -9.0) { vec3 m = vec3(1.0);
            ${balls_('uTouch', NEAR / 2, k, (q) => `m *= touched(${q});`)}
            ${balls_('uBody', WIDE / 2, k, (q) => `m *= under(${q});`)}
            m = mix(m, vec3(1.0), smoothstep(${(REACH - 0.3).toFixed(2)}, ${REACH.toFixed(2)}, sqrt(far))); ao *= m.x; a *= m.y; b *= m.z; }`)}
        reflectedLight.directDiffuse *= mix(1.0, ao, 0.75) * (1.0 - 0.26 * (1.0 - a) - 0.22 * (1.0 - b)); reflectedLight.indirectDiffuse *= ao; reflectedLight.directSpecular *= ao * uShine; reflectedLight.indirectSpecular *= ao * uShine; }`);
  };
  m.customProgramCacheKey = () => 'ground';
  return m;
}

/** Where there is no canvas (the planks of a gym): a sheet over the floor that shows nothing of its own and only takes light away, under whoever is
 *  there. The shadow of the main lamp, the dark touch under the boots, the dim place under the bodies, and under what hangs near the floor. */
export class Shade {
  constructor() {
    const far = () => new THREE.Vector4(0, -50, 0, 0.01), u = (this.u = { uTouch: { value: [...Array(NEAR)].map(far) }, uBody: { value: [...Array(WIDE)].map(far) }, uHang: { value: far() } });
    const m = new THREE.ShadowMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // what is there, times this; what is far stays far
    m.userData.u = u; m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform vec4 uTouch[${NEAR}], uBody[${WIDE}], uHang;
        float dims(vec4 q, float k){ vec3 d = q.xyz - vW; float l = dot(d, d); return max(0.0, d.y + 0.005) * q.w * q.w / (l * sqrt(l) + 1e-4) * k; }
        float close(vec3 q){ vec2 d = q.xz - vW.xz; return q.y < -9.0 ? 0.0 : 1.0 - smoothstep(${(REACH - 0.5).toFixed(2)}, ${REACH.toFixed(2)}, length(d)); }`)
        .replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', `float ao = 1.0, sole = 1.0, near = 0.0;
        ${pair((k) => `float f = close(uBody[${k * (WIDE / 2)}].xyz), m = 1.0, t = 1.0;
          if (f > 0.0) { // one boxer after the other, and only near him
            ${balls_('uTouch', NEAR / 2, k, (q) => `t *= 1.0 - min(0.84, dims(${q}, 3.6));`)}
            ${balls_('uBody', WIDE / 2, k, (q) => `m *= 1.0 - min(0.80, dims(${q}, 4.0));`)}
            ao *= mix(1.0, m, f); sole *= mix(1.0, t, f); near = max(near, f); }`)}
        { float f = close(uHang.xyz); if (f > 0.0) { ao *= 1.0 - min(0.6, dims(uHang, 3.0)) * f; near = max(near, f); } }
        if (near <= 0.0) discard; // nobody here: the planks stay as they are
        float lamp = (1.0 - getShadowMask()) * near, dark = 1.0 - (1.0 - 0.45 * lamp) * mix(1.0, ao, 0.9);
        dark = dark < ${(DARK / 2).toFixed(3)} ? dark : ${DARK.toFixed(2)} - ${(DARK * DARK / 4).toFixed(5)} / dark; // never darker than this, and it gets there without a step
        gl_FragColor = vec4(vec3((1.0 - dark) * mix(1.0, sole, 0.86)), 1.0); // and the boots stand on it: their own touch comes on top of the dim place under the bodies, or it is lost in it`);
    };
    m.customProgramCacheKey = () => 'shade';
    this.rigs = [null, null]; this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m); this.mesh.receiveShadow = true; this.mesh.renderOrder = -1; this.mesh.position.y = 0.003; this.mesh.visible = false;
  }
  /** Looks for who is in this scene, and lies under them: as large as they need it, and no larger. */
  step(scene) {
    const R = this.rigs, h = this.u.uHang.value, M = this.mesh; let n = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; R[0] = R[1] = null; h.y = -50;
    const at = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    for (const o of scene.children) { const d = o.userData; if (!o.visible) continue;
      if (d.rig && n < 2) { R[n++] = d.rig; const p = d.rig.p.pelvis; at(p.x, p.z); }
      else if (d.hangs) { v.set(0, d.hangs.y, 0).applyQuaternion(o.quaternion).add(o.position); h.set(v.x, v.y, v.z, d.hangs.r); at(v.x, v.z); } }
    M.visible = n > 0; if (!n) return; put(this.u, R);
    M.position.x = (x0 + x1) / 2; M.position.z = (z0 + z1) / 2; M.scale.set(x1 - x0 + 2 * REACH, 1, z1 - z0 + 2 * REACH);
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** Tells the canvas where the bodies are. rigs: the ones in the ring, two at most. */
export function groundTrack(m, rigs) { put(m.userData.u, rigs); }
function put(u, rigs) { for (let k = 0; k < 2; k++) { balls(u.uTouch.value, TOUCH, NEAR / 2, k, rigs[k]); balls(u.uBody.value, BODY, WIDE / 2, k, rigs[k]); } }
function balls(arr, list, n, k, r) {
  for (let i = 0; i < list.length; i++) { const q = arr[k * n + i], b = list[i]; if (!r) { q.y = -50; continue; } v.set(b[1], b[2], b[3]).multiplyScalar(r.scale).applyQuaternion(r.q[b[0]]).add(r.p[b[0]]); q.set(v.x, v.y, v.z, b[4] * r.scale); }
}
