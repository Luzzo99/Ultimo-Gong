// Everything that flies, flashes and burns: sweat, blood, impact stars, shock rings,
// glove trails, timing rings on the opponent's gloves, dust and confetti.
import * as THREE from 'three';
import { mulberry } from './gear.js';
import { NEAR as add } from './stage.js';
import { TINT } from './signs.js';

const v = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Color(), port = new THREE.Vector4();
/** The colours of the signs as lights, none much stronger than another. */
const LAMP = Object.fromEntries(Object.entries(TINT).map(([k, h]) => { c.set(h); const m = 0.7 / Math.sqrt(0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b); return [k, [c.r * m, c.g * m, c.b * m]]; })), lamp = (fx, m) => LAMP[fx].map((x) => x * m);

/** Drops drawn as short streaks along their speed. None is thinner than a point and a half of the picture between its soft edges: farther away it only grows fainter. */
class Drops {
  constructor(n) {
    this.n = n; this.i = 0; this.live = 0;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.size = new Float32Array(n); this.col = new Float32Array(n * 3); this.grav = new Float32Array(n);
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (k, a, d) => { const b = new THREE.InstancedBufferAttribute(a, d); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
    this.at = [at('iP', this.p, 3), at('iV', this.v, 3), at('iC', this.col, 3), at('iS', (this.s = new Float32Array(n * 2)), 2)];
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uStretch: { value: 0.019 }, uPx: { value: 1000 } },
      vertexShader: `attribute vec3 iP, iV, iC; attribute vec2 iS; uniform float uStretch, uPx; varying vec2 vQ; varying vec4 vC; varying float vP;
        void main(){ vec4 a = viewMatrix * vec4(iP, 1.0), b = viewMatrix * vec4(iP - iV * min(uStretch, 0.050 / (length(iV) + 0.01)), 1.0); vec2 d = a.xy - b.xy; float L = length(d); vec2 t = L > 1e-4 ? d / L : vec2(0.0, 1.0), n = vec2(t.y, -t.x); // turned so that the card faces us
          float R = max(iS.x, -3.0 * a.z / (projectionMatrix[1][1] * uPx)); float turn = sin(iP.y * 11.0 + iC.r * 9.0 + iP.x * 5.0); vP = step(0.0125, iS.x) * (1.0 + 0.45 + 0.60 * abs(turn) - 0.22 * step(turn, 0.0)); n *= vP > 0.5 ? 0.25 + 0.75 * abs(turn) : 1.0; // the large ones are scraps of paper: square, solid, and they turn over as they fall, lighter when they face the lamps, darker on their back
          float close = vP > 0.5 ? smoothstep(0.9, 2.0, -a.z) : smoothstep(0.5, 1.1, -a.z); // what flies past the lens is not there
          vec4 q = mix(b, a, position.y * 0.5 + 0.5); q.xy += (n * position.x * (vP > 0.5 ? 1.0 : 0.65 + 0.35 * position.y) + t * position.y) * R; vQ = position.xy; vC = vec4(iC, iS.y * iS.x / R * close); gl_Position = iS.y * close > 0.0 ? projectionMatrix * q : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vP; void main(){ vec2 q = vQ * vQ; float d = vP > 0.5 ? max(q.x, q.y) : q.x + q.y; if (d > 1.0) discard; float k = vP > 0.5 ? (vP - 1.0) * (0.86 + 0.20 * vQ.y) : 0.55 + 0.9 * smoothstep(0.5, 0.0, distance(vQ, vec2(-0.3, 0.4)));
        gl_FragColor = vec4(vC.rgb * k, vC.a * smoothstep(1.0, vP > 0.5 ? 0.8 : 0.4, d) * (vP > 0.5 ? 1.0 : 0.27 + 0.23 * vQ.y)); }` }); // water is clear, with a head and a tail
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
    this.mesh.onBeforeRender = (r) => { this.m.uniforms.uPx.value = r.getCurrentViewport(port).w; };
  }
  put(x, y, z, vx, vy, vz, life, size, col, grav = 9.8) {
    const i = this.i; this.i = (i + 1) % this.n;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.col.set(col, i * 3); this.life[i] = this.max[i] = life; this.size[i] = size; this.grav[i] = grav; this.live = Math.max(this.live, life + 0.1);
  }
  step(dt, land) {
    if (this.live <= 0) { this.mesh.visible = false; return; }
    this.mesh.visible = true; this.live -= dt;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.s[i * 2 + 1] = 0; continue; }
      this.life[i] -= dt; const j = i * 3, k = Math.exp(-dt * (this.grav[i] < 4 ? 1.8 : 0.9));
      this.v[j] *= k; this.v[j + 1] = this.v[j + 1] * k - this.grav[i] * dt; this.v[j + 2] *= k;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
      if (this.p[j + 1] < 0.006 && Math.abs(this.p[j]) < 3.5 && Math.abs(this.p[j + 2]) < 3.5) { this.p[j + 1] = 0.006; this.v[j] = this.v[j + 1] = this.v[j + 2] = 0; if (land) land(i); }
      this.s[i * 2] = this.size[i]; this.s[i * 2 + 1] = Math.min(1, (this.life[i] / this.max[i]) * 2.2);
    }
    for (const a of this.at) a.needsUpdate = true;
  }
}

/** The signs of the special moves (see Fx.sign), as they are drawn on their card. q: from -1 to 1, y the way of the punch; p: from the blow to the end; s: chance, another one each time. All of them are made of threads, like something fast that has been photographed for too long; the threads are written out one by one, and not in a loop: ground.js says why. */
const SIGNS = `float hs(float n){ return fract(sin(n * 91.7) * 4373.7); } float ns(float x){ float i = floor(x), f = fract(x); return mix(hs(i), hs(i + 1.0), f * f * (3.0 - 2.0 * f)); }
        float lance(vec2 q, float p, float s){ float t = q.y * 0.5 + 0.5, x = q.x, z = 1.0 - p, tip = 1.0 - 0.40 * z * z * z * z, tail = 0.9 * p * sqrt(p), b = smoothstep(tail, tail + 0.10, t) * (1.0 - smoothstep(tip - 0.10, tip, t)), w = mix(0.17, 0.05, t) * (1.0 - 0.6 * p), k = 1.5 * exp(-x * x / (w * w)) + 0.20 * exp(-x * x * 7.0) * max(0.0, 1.0 - x * x);
          ${['- 0.50', '+ 0.62'].map((o, i) => `{ float d = x ${o} * (0.8 + 0.4 * hs(s * 9.0 + ${i}.0)) * (1.0 - 0.5 * t); k += 0.60 * exp(-d * d * 500.0) * smoothstep(tail + 0.05, tail + 0.30, t) * (1.0 - smoothstep(tip - 0.45, tip - 0.12, t + 0.15 * hs(s * 5.0 + ${i}.0))); }`).join(' ')} return b * k; }
        float thread(float u, float t, float up, float s, float f){ float h = hs(s * 7.0 + f), o = (f - 4.0) * 0.215 + (h - 0.5) * 0.14, d = (u - o) * mix(0.8, 1.6, t), top = up * (0.60 + 0.38 * hs(s * 3.0 + f * 1.7)), w = 0.020 + 0.045 * h * h; return (0.6 + 1.0 * h) * exp(-d * d / (w * w)) * (1.0 - smoothstep(top - 0.50, top, t)); }
        float jet(vec2 q, float p, float s){ float t = clamp(q.y * 0.5 + 0.5, 0.0, 1.0), z = 1.0 - p, u = q.x / mix(0.38, 1.0, t), v = max(0.0, 1.0 - u * u), up = 1.0 - 0.45 * z * z * z, foot = p * (0.10 + 0.75 * p), k = 0.16 * v * v * (1.0 - smoothstep(up - 0.7, up, t)) + ${[...Array(9)].map((_, i) => `thread(u, t, up, s, ${i}.0)`).join(' + ')};
          return smoothstep(1.0, 0.86, abs(u)) * smoothstep(foot, foot + 0.30, t) * k; }
        float blade(vec2 q, float p, float s){ float r = length(q), z = 1.0 - p, u = (atan(q.y, q.x) + 0.12) / 2.95, go = 0.50 + 1.0 * (1.0 - z * z), m = clamp((u - go + 0.95) / 0.95, 0.0, 1.0), th = 0.55 * pow(max(0.0, sin(3.1416 * m)), 0.8) + 0.001, d = (0.95 - r) / th, n = ns(r * 26.0 + s * 9.0);
          return d < 0.0 ? 0.0 : smoothstep(0.0, 0.08, d) * (exp(-d * 2.0) + 0.9 * exp(-d * 16.0)) * m * (1.0 - smoothstep(0.94, 1.0, m)) * smoothstep(-0.02, 0.10, u) * (1.0 - smoothstep(0.90, 1.0, u)) * (0.75 + 2.0 * n * n); }
        float wave(vec2 q, float p, float s){ float r = length(q), z = 1.0 - p, R = 0.42 + 0.50 * (1.0 - z * z * sqrt(z)), d = r - R, w = mix(0.055, 0.025, p), n = ns(atan(q.y, q.x) * 4.0 + s * 13.0); n = n * n * (3.0 - 2.0 * n);
          return (d > 0.0 ? exp(-d * d / (w * w * 0.3)) : exp(-d * d / (w * w)) + 0.30 * exp(d * 7.0) * ns(r * 24.0 + s * 5.0)) * mix(0.30 + n, 1.4 * n, p) * mix(smoothstep(0.30, 0.75, abs(q.x)), 1.0, smoothstep(-0.45, 0.05, q.y)); }`;

/** Billboards driven by one shader: impact stars, shock rings and timing rings, and the signs of the special moves. */
class Cards {
  constructor(n) {
    this.items = [...Array(n)].map(() => ({ t: 0, d: 0 })); this.n = n;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.P = new Float32Array(n * 4); this.C = new Float32Array(n * 4); this.K = new Float32Array(n * 4); this.D = new Float32Array(n * 4);
    this.at = [['iP', this.P], ['iC', this.C], ['iK', this.K], ['iD', this.D]].map(([k, a]) => { const b = new THREE.InstancedBufferAttribute(a, 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
    const m = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, forceSinglePass: true, depthTest: true, // timing rings, and what `through` asks for, show in front of everything
      vertexShader: `attribute vec4 iP, iC, iK, iD; varying vec2 vQ; varying vec4 vC, vK; void main(){ vQ = position.xy; vC = iC; vK = iK; vec4 c = viewMatrix * vec4(iP.xyz, 1.0);
        if (iK.x > 4.5) { mat3 V = mat3(viewMatrix); vec3 d = V * iD.xyz; // a sign: a ribbon along iD that turns to face us, or a sheet that lies flat, a little raised at the far side for an eye as low as it is, and never at one end. It is where it is: whatever is nearer hides it, and it is never across the lens
          if (iK.x < 6.5) c.xyz += (iK.x > 5.5 ? normalize(c.xyz) * 0.20 : vec3(0.0)) + d * position.y * iP.w + normalize(cross(d, c.xyz) + vec3(1e-5)) * position.x * iD.w; else { vec3 o = (iD.xyz * position.y + vec3(iD.z, 0.0, -iD.x) * position.x) * iP.w, e = iP.xyz - cameraPosition; float h = length(e.xz); o.y = dot(o.xz, e.xz) / h * max(0.0, 0.26 + e.y / h); c.xyz += V * o; vQ.x *= iD.w; } vC.a *= smoothstep(0.4, 1.0, -c.z); }
        else { c.xy += position.xy * iP.w; c.z += 0.12; } gl_Position = iC.a > 0.0 ? projectionMatrix * c : vec4(2.0, 2.0, 2.0, 1.0); if (iC.a > 0.0 && ((iK.x > 1.5 && iK.x < 3.5) || iK.w > 0.5)) gl_Position.z = -gl_Position.w; }`,
      // iK.x kind: 0 star, 1 shock ring, 2 timing ring, 3 down arrow, 4 the warm middle of a blow, 5 to 8 the signs. y: phase 0..1, z: random, w: width
      fragmentShader: `varying vec2 vQ; varying vec4 vC, vK;
        ${SIGNS}
        void main(){ float r = length(vQ), a = atan(vQ.y, vQ.x), k = 0.0;
          if (vK.x > 4.5) { float s = floor(vK.z * 64.0 + 0.5) / 64.0; k = vK.x < 5.5 ? lance(vQ, vK.y, s) : vK.x < 6.5 ? jet(vQ, vK.y, s) : vK.x < 7.5 ? blade(vQ, vK.y, s) : wave(vQ, vK.y, s); } // the chance is one of 64, and it is rounded: from corner to corner a card hands it on with a small error, and every point would have threads of its own
          else if (vK.x < 0.5) { float s = abs(sin(a * 4.0 + vK.z * 6.0)) * 0.6 + abs(sin(a * 7.0 + vK.z * 17.0)) * 0.4; float ray = smoothstep(0.2 + 0.8 * s * (0.6 + 0.4 * vK.y), 0.0, r); k = ray * (0.35 + 1.5 * exp(-r * 7.0)) + 1.6 * exp(-r * r * 26.0); }
          else if (vK.x < 1.5) { float d = abs(r - 0.86), tw = mix(0.12, 0.035, vK.y); k = smoothstep(tw, 0.0, d) + smoothstep(0.30, 0.0, d) * 0.10 * (1.0 - smoothstep(0.86, 1.0, r)); }
          else if (vK.x < 2.5) { float R = mix(0.93, 0.30, vK.y); k = smoothstep(vK.w, vK.w * 0.35, abs(r - R)) + 0.55 * smoothstep(0.035, 0.012, abs(r - 0.30)); }
          else if (vK.x > 3.5) k = r < 1.0 ? exp(-r * r * 5.0) * (1.0 - r * r) : 0.0;
          else { vec2 q = vQ; q.y += 0.12; float body = step(abs(q.x), 0.13) * step(-0.05, q.y) * step(q.y, 0.75); float head = step(-0.62, q.y) * step(q.y, 0.0) * step(abs(q.x), (q.y + 0.62) * 0.75); k = max(body, head); }
          gl_FragColor = vec4(vC.rgb * vC.a * k, (vK.x > 3.5 && vK.x < 4.5) || vK.z > 1.5 ? 0.0 : min(1.0, vC.a * k)); }` }); // z 2: the light of a blow does not bring into focus the wall behind it; the signals are always sharp
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 12;
    this.next = 0;
  }
  put(kind, pos, size, col, dur, o = {}) { const it = this.items[this.next]; this.next = (this.next + 1) % (this.n - 4); Object.assign(it, { kind, x: pos.x, y: pos.y, z: pos.z, size, col, t: 0, d: dur, r: o.soft ? 2 : Math.floor(Math.random() * 64) / 64, grow: o.grow || 0, wd: o.through === false ? 0 : 1, on: null, real: !!o.real }); return it; }
  /** A sign. d: its way, one metre long; w: half its width, or the side of the hand (1 left, -1 right) for one that lies flat; on: the anchor of whoever has been hit: it goes with him, never lower than where it began. */
  sign(kind, pos, size, col, d, w, on, dur) { Object.assign(this.put(kind, pos, size, col, dur, { through: false, real: true }), { dx: d.x, dy: d.y, dz: d.z, dw: w, on, ox: pos.x - on.x, oy: pos.y - on.y, oz: pos.z - on.z, low: pos.y }); }
  /** The last four slots are set by hand every frame. */
  fix(slot, kind, pos, size, col, alpha, phase, width) { const it = this.items[this.n - 4 + slot]; it.fix = alpha > 0; if (it.fix) Object.assign(it, { kind, x: pos.x, y: pos.y, z: pos.z, size, col, a: alpha, ph: phase, wd: width }); }
  /** dt: the time of the sparks; real: the one of the clock, for the signs and their light: no slow motion keeps them on a face. */
  step(dt, real = dt) {
    this.items.forEach((it, i) => {
      const o = i * 4; let a = 0, s = it.size, ph = 0;
      if (it.fix) { a = it.a; ph = it.ph; } else if (it.t < it.d) { it.t += it.real ? real : dt; const u = Math.min(1, it.t / it.d), on = it.on; a = it.kind > 4 ? 1 - u ** 3 : it.kind === 4 ? 1 - u * u : (1 - u) ** 1.6; if (on) { it.x = on.x + it.ox; it.y = Math.max(it.low, on.y + it.oy); it.z = on.z + it.oz; this.D.set([it.dx, it.dy, it.dz, it.dw], o); } ph = u; s = it.size * (1 + it.grow * (1 - (1 - u) ** 3)); }
      if (a > 0) { this.P.set([it.x, it.y, it.z, s], o); this.C.set([it.col[0], it.col[1], it.col[2], a], o); this.K.set([it.kind, ph, it.r || 0, it.wd || 0.06], o); } else this.C[o + 3] = 0;
    });
    for (const b of this.at) b.needsUpdate = true;
  }
}

/** Ribbon behind a fast glove: a smooth curve through the places where it has been, soft at the sides. */
const PAST = 14, FINE = 3, CUTS = (PAST - 1) * FINE + 1, WIDTH = 0.045; // pictures that it remembers, pieces between one and the next, sections, half its width in metres
class Trail {
  constructor(color) {
    this.h = []; this.k = 0; const g = (this.g = new THREE.BufferGeometry()), side = new Float32Array(CUTS * 2), I = [];
    this.P = new Float32Array(CUTS * 6); this.A = new Float32Array(CUTS * 2);
    for (let i = 0; i < CUTS; i++) { side[i * 2] = 1; side[i * 2 + 1] = -1; if (i < CUTS - 1) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('al', new THREE.BufferAttribute(this.A, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setIndex(I);
    this.u = { uC: { value: new THREE.Color(color) } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, forceSinglePass: true, uniforms: this.u, vertexShader: 'attribute float al, side; varying vec2 vA; void main(){ vA = vec2(al, side); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; varying vec2 vA; void main(){ float s = max(0.0, 1.0 - vA.y * vA.y), x = clamp(vA.x, 0.0, 1.0), k = x * x * s * s * 1.35; gl_FragColor = vec4(uC * k, min(1.0, k)); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.onAfterRender = () => { this.made = true; if (this.k < 0.02) this.mesh.visible = false; }; // drawn once with nothing in it, under the poster: its buffers are there before the first punch
  }
  step(dt, p, cam, on, k = 1) {
    this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (on ? 40 : 9)));
    const H = this.h; H.unshift((H.length < PAST ? new THREE.Vector3() : H.pop()).copy(p));
    if (this.k < 0.02 || H.length < 3) { this.mesh.visible = !this.made; return; }
    this.mesh.visible = true; const last = H.length - 1, P = this.P;
    for (let i = 0; i < CUTS; i++) {
      const f = Math.min(last, i / FINE), j = Math.min(last - 1, Math.floor(f)), u = f - j, a = H[Math.max(0, j - 1)], b = H[j], e = H[j + 1], d = H[Math.min(last, j + 2)], u2 = u * u, u3 = u2 * u;
      const A = (-u3 + 2 * u2 - u) / 2, B = (3 * u3 - 5 * u2 + 2) / 2, E = (-3 * u3 + 4 * u2 + u) / 2, D = (u3 - u2) / 2, A1 = (-3 * u2 + 4 * u - 1) / 2, B1 = (9 * u2 - 10 * u) / 2, E1 = (-9 * u2 + 8 * u + 1) / 2, D1 = (3 * u2 - 2 * u) / 2; // Catmull-Rom, and which way it goes
      const x = a.x * A + b.x * B + e.x * E + d.x * D, y = a.y * A + b.y * B + e.y * E + d.y * D, z = a.z * A + b.z * B + e.z * E + d.z * D;
      v.set(a.x * A1 + b.x * B1 + e.x * E1 + d.x * D1, a.y * A1 + b.y * B1 + e.y * E1 + d.y * D1, a.z * A1 + b.z * B1 + e.z * E1 + d.z * D1); if (v.lengthSq() < 1e-8) v.set(0, 1e-3, 0);
      w.set(cam.x - x, cam.y - y, cam.z - z).cross(v).normalize().multiplyScalar(WIDTH * (1 - (i / CUTS) * 0.75));
      const o = i * 6; P[o] = x + w.x; P[o + 1] = y + w.y; P[o + 2] = z + w.z; P[o + 3] = x - w.x; P[o + 4] = y - w.y; P[o + 5] = z - w.z; this.A[i * 2] = this.A[i * 2 + 1] = this.k * k * (1 - i / (CUTS - 1));
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.al.needsUpdate = true;
  }
}

/** What a punch on its way shows: the glove that throws it, how near it is, its kind, and whether it has left: from there on it cannot follow the head. Feints stay dark. */
export function signal(b, rem = 0) { const a = b.act; return !a || a.k !== 'punch' || a.done || a.feint || !a.opt.tell ? null : { side: a.side, k: Math.min(1, Math.max(0, (a.t + rem) / a.hit)), kind: a.type === 'body' ? 'body' : a.opt.pierce ? 'pierce' : 'n', sent: !!a.aim }; }
const LIGHT = { n: ['#ff962a', '#ffac3c'], body: ['#3d8bff', '#6aa8ff'], pierce: ['#ff3b26', '#ff7a5c'], go: ['#28d07c', '#48f09a'] }; // coming, and sent; go: a mitt that waits for a punch
/** Lights one glove, or lets it fade. q: signal(), or null for a dark glove. k: how strong. */
export function shine(mat, q, k, dt) {
  const g = mat.userData.u, to = q ? (0.55 + 0.9 * q.k) * (q.sent ? 1.5 : 1) * k : 0;
  g.uGlow.value += (to - g.uGlow.value) * (1 - Math.exp(-dt * (to > g.uGlow.value ? 26 : 12))); if (q) g.uGlowCol.value.set(LIGHT[q.kind][q.sent ? 1 : 0]);
}

export class Fx {
  constructor(scene, { blood = true, spray = false, calm = false, tier = 2 } = {}) { // spray: red drops in the air too, where blood is on
    this.blood = blood && spray; this.calm = calm; this.r = mulberry(99);
    this.drops = new Drops(tier ? 260 : 140); this.cards = new Cards(22);
    this.trails = { pL: new Trail('#ff7a4a'), pR: new Trail('#ff7a4a'), fL: new Trail('#ffc266'), fR: new Trail('#ffc266') };
    this.group = new THREE.Group();
    this.group.add(this.drops.mesh, this.cards.mesh, ...Object.values(this.trails).map((t) => t.mesh));
    scene.add(this.group);
    this.confetti = this.owed = 0;
  }
  setColors(p, f) { for (const s of 'LR') { this.trails['p' + s].u.uC.value.set(p).lerp(c.set('#ffffff'), 0.25).multiplyScalar(0.55); this.trails['f' + s].u.uC.value.set(f).lerp(c.set('#ffffff'), 0.25).multiplyScalar(0.55); } for (const k in this.trails) this.trails[k].own = this.trails[k].u.uC.value.clone(); }
  /** While a glove throws a special move its trail has the colour of the sign. fx: a key of TINT; '' for any other punch, and nothing for a glove that throws none: then it goes back to its own colour once it has faded. */
  tint(k, fx) { const t = this.trails[k], col = t.u.uC.value; if (fx) col.setRGB(...lamp(fx, 0.4)); else if (t.own && (fx === '' || t.k < 0.05)) col.copy(t.own); }

  /** pos: contact point, dir: direction the punch travels. A warm light as wide as the glove, for an instant, and a fan of drops thrown the way the
   *  punch goes: whoever is hit keeps his face in sight. plain: no ring in the air round the heaviest punches (the scenes of the menu). */
  impact(pos, dir, power, { body, special, blood, wet = 0.5, sign, through = true } = {}) { // through: seen even with a body in front; sign: the colour of a special move, that has a drawing of its own (see sign): no ring then, and of the light only a spark, for two pictures, unless it is the end of a finishing move
    const r = this.r, k = Math.min(1.4, power), n = Math.round((body ? 3 : 6) + k * 12 * (0.5 + wet));
    if (sign && !special) this.cards.put(4, pos, 0.07 + k * 0.015, lamp(sign, 1.7), 0.05, { through: false, real: true }); else this.cards.put(4, pos, 0.11 + k * 0.03 + (special ? 0.03 : 0), special ? [2.5, 1.5, 0.55] : [2.1, 1.5, 0.86], 0.06 + (special ? 0.03 : 0), { through });
    if (!sign && ((k > 0.9 && !this.plain) || special)) this.cards.put(1, pos, 0.10 + 0.08 * k, special ? [0.64, 0.34, 0.09] : [0.24, 0.17, 0.10], 0.24 + k * 0.08, { grow: special ? 5 : 2.4, through, soft: true });
    for (let i = 0; i < n; i++) {
      const s = 1.2 + r() * (2.2 + k * 3.4), red = blood && this.blood && r() < 0.30 + (special ? 0.2 : 0);
      this.drops.put(pos.x + (r() - 0.5) * 0.06, pos.y + (r() - 0.5) * 0.06, pos.z + (r() - 0.5) * 0.06, dir.x * s + (r() - 0.5) * 2.6, dir.y * s + r() * 2.4 - 0.3, dir.z * s + (r() - 0.5) * 2.6, 0.30 + r() * 0.26, red ? 0.0040 + r() * 0.0050 : 0.0022 + r() * 0.0034, red ? [0.30, 0.012, 0.012] : [0.92, 0.95, 1.0]);
    }
    const L = Math.hypot(dir.x, dir.y, dir.z) || 1, H = Math.hypot(dir.x, dir.z) || 1, up = dir.y > L * 0.6, off = up ? ((through ? 1 : -1) * 0.13) / H : 0, fan = Math.round(6 + Math.min(1, k) * (body ? 3 : 8));
    for (let i = 0; i < fan; i++) { // the long ones: fast, along the punch, gone in a moment
      const s = (3.2 + r() * 3.6) * (0.75 + 0.35 * k) * (up ? 0.6 : 1), wide = s * 0.62, x = (dir.x / L) * s + (r() - 0.5) * wide, y = (dir.y / L) * s + (r() - 0.35) * wide, z = (dir.z / L) * s + (r() - 0.5) * wide, q = 0.02 + r() * 0.02; // q: seconds that it has already flown
      this.drops.put(pos.x + dir.x * off + x * q, pos.y + y * q, pos.z + dir.z * off + z * q, x, y, z, 0.10 + r() * 0.12, 0.0016 + r() * 0.0022, up ? [0.72, 0.68, 0.62] : [1.05, 0.97, 0.86]); // an uppercut throws them up behind the head that it lifts, not across the face
    }
  }
  block(pos, power) { this.cards.put(0, pos, 0.09 + power * 0.010, [0.9, 1.0, 1.3], 0.08); }
  parry(pos) { this.cards.put(1, pos, 0.12, [1.2, 2.8, 3.8], 0.30, { grow: 2.4 }); this.cards.put(0, pos, 0.24, [2.0, 4.0, 5.4], 0.14); }
  perfect(pos) { this.cards.put(1, pos, 0.12, [0.5, 1.3, 1.75], 0.22, { grow: 1.1 }); } // small and brief: the other one's face has to stay in sight
  /** The sign of a special move where it has landed: a lance that goes through him, a blade that lies flat and goes round from the side of the hand, a jet behind the head, a low wave round the trunk. q: what signs.js says of it; at: where; dir: the way of the
   *  punch; side: the hand; on: the head or the trunk that has been hit; less: smaller and paler, for whoever wants less movement or has the light graphics. It is gone in a third of a second, whatever the slow motion does, and the head that it goes with is always between it and us. */
  sign(q, at, dir, side, on, less = false) {
    const k = q.k * (less ? 0.6 : 1), H = Math.hypot(dir.x, dir.z) || 1, x = dir.x / H, z = dir.z / H, col = lamp(q.fx, (q.dull ? 0.6 : 2) * (less ? 0.6 : 1));
    if (q.way === 'straight') { const L = 0.75 * k, y = Math.max(-0.16, Math.min(0.05, dir.y)), n = Math.hypot(1, y); w.set(x / n, y / n, z / n); this.cards.sign(5, v.copy(at).addScaledVector(w, L), L, col, w, 0.060 * k, on, 0.30); }
    else if (q.way === 'upper') { const L = 0.26 + 0.12 * k; this.cards.sign(6, v.set(on.x, on.y - 0.40 + L, on.z), L, col, w.set(0, 1, 0), 0.16 + 0.16 * k, on, 0.30); } // from behind his neck, open over his head: threads that go by on both sides of it, and no flame on top
    else if (q.way === 'hook') this.cards.sign(7, v.set(on.x, at.y - 0.07, on.z), 0.48 * k, col, w.set(x, 0, z), side === 'L' ? 1 : -1, on, 0.30);
    else this.cards.sign(8, v.set(on.x + x * 0.10, at.y, on.z + z * 0.10), 0.30 + 0.40 * k, col, w.set(x, 0, z), 1, on, 0.32);
  }
  thud(x, z, k = 1) { const r = this.r; for (let i = 0; i < 26 * k; i++) { const a = r() * 6.28, s = 0.6 + r() * 1.8; this.drops.put(x + Math.cos(a) * 0.3, 0.03, z + Math.sin(a) * 0.3, Math.cos(a) * s, 0.2 + r() * 0.7, Math.sin(a) * s, 0.4 + r() * 0.5, 0.005 + r() * 0.007, [0.45, 0.42, 0.36], 1.5); } }
  party(t = 4) { this.confetti = t; }

  /** Timing ring around a glove that is about to strike. k: 0..1 towards contact. */
  cue(slot, pos, k, kind, strength) {
    if (!strength) return this.cards.fix(slot, 2, v.set(0, 0, 0), 1, [0, 0, 0], 0, 0, 0);
    const col = kind === 'body' ? [0.08, 0.50, 1.9] : kind === 'pierce' ? [2.0, 0.10, 0.05] : kind === 'go' ? [0.10, 1.7, 0.55] : [1.7, 0.72, 0.06], a = strength * Math.min(1, k * 5) * (0.45 + 0.55 * k);
    this.cards.fix(slot, 2, pos, 0.32, col, a, k, 0.040);
  }

  step(dt, cam, soft = dt, real = soft) {
    if (this.confetti > 0) {
      this.confetti -= dt; const r = this.r, pal = [[0.9, 0.7, 0.2], [0.8, 0.1, 0.12], [0.95, 0.92, 0.84], [0.1, 0.5, 0.5]];
      for (this.owed += (dt * this.drops.n) / 3.3; this.owed >= 1; this.owed--) this.drops.put((r() - 0.5) * 6, 4.0 + r(), (r() - 0.5) * 6, (r() - 0.5) * 1.2, -0.4, (r() - 0.5) * 1.2, 3.2, 0.013 + r() * 0.009, pal[Math.floor(r() * 4)], 2.4); // as many as there is room for: none is called back before it lands
    }
    this.drops.step(dt); this.cards.step(soft, real);
  }
  dispose() { this.group.removeFromParent(); this.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
}
