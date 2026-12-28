// The canvas of the ring: woven cloth, and what the boxers do to its light. The shadow map gives the shadow
// of the main lamp. Here come the soft shadows of the other lamps of the truss and the dark touch under
// boots and fallen bodies, both worked out from a few balls on each body: no extra pass, no texture.
import * as THREE from 'three';
import { grain } from './gear.js';

const NEAR = 12, WIDE = 8, REACH = 1.8, v = new THREE.Vector3(); // REACH: metres from the hips beyond which a body changes nothing on the canvas
// Balls that touch the canvas: [bone, x, y, z in the bone, radius]
const TOUCH = [['footL', 0, -0.035, -0.015, 0.052], ['footL', 0, -0.045, 0.115, 0.050], ['footR', 0, -0.035, -0.015, 0.052], ['footR', 0, -0.045, 0.115, 0.050], ['shinL', 0, 0, 0, 0.062], ['shinR', 0, 0, 0, 0.062]];
// Balls that only stand in the light.
const BODY = [['pelvis', 0, 0, 0, 0.17], ['chest', 0, 0.02, 0, 0.21], ['head', 0, 0.06, 0, 0.115], ['spineA', 0, 0.02, 0, 0.16]];

export function groundMaterial(map) {
  const far = () => new THREE.Vector4(0, -50, 0, 0.01);
  const u = { uTouch: { value: [...Array(NEAR)].map(far) }, uBody: { value: [...Array(WIDE)].map(far) }, uLampA: { value: new THREE.Vector3(-2.4, 5.4, -1.5).normalize() }, uLampB: { value: new THREE.Vector3(1.2, 5.4, -3.0).normalize() }, uCloth: { value: grain() }, uShine: { value: 1 } }; // uShine: less for a black floor, which must stay black
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.86 });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform vec4 uTouch[${NEAR}], uBody[${WIDE}]; uniform vec3 uLampA, uLampB; uniform float uShine; uniform sampler2D uCloth;
      // How much of one lamp a ball hides from this spot: sharper the nearer it is to the canvas.
      float hides(vec4 b, vec3 L){ vec3 d = b.xyz - vW; float t = dot(d, L), e = length(d - L * t), p = 0.05 + 0.10 * max(t, 0.0), k = min(1.0, b.w / p); return (1.0 - smoothstep(b.w - p, b.w + p, e)) * k * step(0.0, t); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 cw = vW.xz; float weave = texture2D(uCloth, cw * 7.0).a * 0.55 + texture2D(uCloth, cw.yx * 1.7 + 0.3).a * 0.45;
      diffuseColor.rgb *= 0.90 + 0.20 * weave;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - 0.12 * weave + 0.06, 0.5, 1.0);')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float ao = 1.0, a = 1.0, b = 1.0;
        for (int k = 0; k < 2; k++) { // one boxer after the other, and only near him: what he does to the light has faded away by ${REACH} m
          vec3 to = uBody[k * ${WIDE / 2}].xyz - vW; float far = dot(to.xz, to.xz); if (far > ${(REACH * REACH).toFixed(3)} || to.y < -9.0) continue;
          vec3 m = vec3(1.0);
          for (int i = k * ${NEAR / 2}; i < (k + 1) * ${NEAR / 2}; i++) { vec4 q = uTouch[i]; vec3 d = q.xyz - vW; float l = dot(d, d); m *= 1.0 - vec3(min(0.88, max(0.0, d.y + 0.01) * q.w * q.w / (l * sqrt(l) + 1e-5)), hides(q, uLampA) * 0.8, hides(q, uLampB) * 0.8); }
          for (int i = k * ${WIDE / 2}; i < (k + 1) * ${WIDE / 2}; i++) { vec4 q = uBody[i]; vec3 d = q.xyz - vW; float l = dot(d, d); m *= 1.0 - vec3(min(0.80, max(0.0, d.y) * q.w * q.w / (l * sqrt(l) + 1e-4) * 1.6), hides(q, uLampA), hides(q, uLampB)); }
          m = mix(m, vec3(1.0), smoothstep(${(REACH - 0.3).toFixed(2)}, ${REACH.toFixed(2)}, sqrt(far))); ao *= m.x; a *= m.y; b *= m.z; }
        reflectedLight.directDiffuse *= mix(1.0, ao, 0.75) * (1.0 - 0.26 * (1.0 - a) - 0.22 * (1.0 - b)); reflectedLight.indirectDiffuse *= ao; reflectedLight.directSpecular *= ao * uShine; reflectedLight.indirectSpecular *= ao * uShine; }`);
  };
  m.customProgramCacheKey = () => 'ground';
  return m;
}

/** Tells the canvas where the bodies are. rigs: the ones in the ring, two at most. */
export function groundTrack(m, rigs) {
  const u = m.userData.u;
  for (let k = 0; k < 2; k++) {
    const r = rigs[k];
    const put = (arr, list, n) => list.forEach(([bone, x, y, z, rad], i) => { const q = arr[k * n + i]; if (!r) { q.y = -50; return; } v.set(x, y, z).multiplyScalar(r.scale).applyQuaternion(r.q[bone]).add(r.p[bone]); q.set(v.x, v.y, v.z, rad * r.scale); });
    put(u.uTouch.value, TOUCH, NEAR / 2); put(u.uBody.value, BODY, WIDE / 2);
  }
}
