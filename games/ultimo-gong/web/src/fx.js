// Everything that flies, flashes and burns: sweat, blood, impact stars, shock rings,
// glove trails, timing rings on the opponent's gloves, dust and confetti.
import * as THREE from 'three';
import { mulberry } from './gear.js';
import { NEAR as add } from './stage.js';

const v = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Color();

/** Drops drawn as short streaks along their speed. */
class Drops {
  constructor(n) {
    this.n = n; this.i = 0; this.live = 0;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.size = new Float32Array(n); this.col = new Float32Array(n * 3); this.grav = new Float32Array(n);
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (k, a, d) => { const b = new THREE.InstancedBufferAttribute(a, d); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
    this.at = [at('iP', this.p, 3), at('iV', this.v, 3), at('iC', this.col, 3), at('iS', (this.s = new Float32Array(n * 2)), 2)];
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uStretch: { value: 0.030 } },
      vertexShader: `attribute vec3 iP, iV, iC; attribute vec2 iS; uniform float uStretch; varying vec2 vQ; varying vec4 vC;
        void main(){ vec4 a = viewMatrix * vec4(iP, 1.0), b = viewMatrix * vec4(iP - iV * uStretch, 1.0); vec2 d = a.xy - b.xy; float L = length(d); vec2 t = L > 1e-4 ? d / L : vec2(0.0, 1.0), n = vec2(-t.y, t.x);
          vec4 q = mix(b, a, position.y * 0.5 + 0.5); q.xy += n * position.x * iS.x + t * position.y * iS.x; vQ = position.xy; vC = vec4(iC, iS.y); gl_Position = iS.y > 0.0 ? projectionMatrix * q : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: 'varying vec2 vQ; varying vec4 vC; void main(){ float d = dot(vQ, vQ); if (d > 1.0) discard; float k = 0.55 + 0.9 * smoothstep(0.5, 0.0, distance(vQ, vec2(-0.3, 0.4))); gl_FragColor = vec4(vC.rgb * k, vC.a * smoothstep(1.0, 0.5, d)); }' });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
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

/** Billboards driven by one shader: impact stars, shock rings and timing rings. */
class Cards {
  constructor(n) {
    this.items = [...Array(n)].map(() => ({ t: 0, d: 0 })); this.n = n;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.P = new Float32Array(n * 4); this.C = new Float32Array(n * 4); this.K = new Float32Array(n * 4);
    this.at = [['iP', this.P], ['iC', this.C], ['iK', this.K]].map(([k, a]) => { const b = new THREE.InstancedBufferAttribute(a, 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
    const m = new THREE.ShaderMaterial({ ...add, depthTest: true, // timing rings, and what `through` asks for, show in front of everything
      vertexShader: `attribute vec4 iP, iC, iK; varying vec2 vQ; varying vec4 vC, vK; void main(){ vQ = position.xy; vC = iC; vK = iK; vec4 c = viewMatrix * vec4(iP.xyz, 1.0); c.xy += position.xy * iP.w; c.z += 0.12; gl_Position = iC.a > 0.0 ? projectionMatrix * c : vec4(2.0, 2.0, 2.0, 1.0); if (iC.a > 0.0 && (iK.x > 1.5 || iK.w > 0.5)) gl_Position.z = -gl_Position.w; }`,
      // iK.x kind: 0 star, 1 shock ring, 2 timing ring, 3 down arrow. y: phase 0..1, z: random, w: width
      fragmentShader: `varying vec2 vQ; varying vec4 vC, vK;
        void main(){ float r = length(vQ), a = atan(vQ.y, vQ.x), k = 0.0;
          if (vK.x < 0.5) { float s = abs(sin(a * 4.0 + vK.z * 6.0)) * 0.6 + abs(sin(a * 7.0 + vK.z * 17.0)) * 0.4; float ray = smoothstep(0.2 + 0.8 * s * (0.6 + 0.4 * vK.y), 0.0, r); k = ray * (0.35 + 1.5 * exp(-r * 7.0)) + 1.6 * exp(-r * r * 26.0); }
          else if (vK.x < 1.5) { float d = abs(r - 0.86), tw = mix(0.12, 0.035, vK.y); k = smoothstep(tw, 0.0, d) + smoothstep(0.30, 0.0, d) * 0.10 * (1.0 - smoothstep(0.86, 1.0, r)); }
          else if (vK.x < 2.5) { float R = mix(0.93, 0.30, vK.y); k = smoothstep(vK.w, vK.w * 0.35, abs(r - R)) + 0.55 * smoothstep(0.035, 0.012, abs(r - 0.30)); }
          else { vec2 q = vQ; q.y += 0.12; float body = step(abs(q.x), 0.13) * step(-0.05, q.y) * step(q.y, 0.75); float head = step(-0.62, q.y) * step(q.y, 0.0) * step(abs(q.x), (q.y + 0.62) * 0.75); k = max(body, head); }
          gl_FragColor = vec4(vC.rgb * vC.a * k, min(1.0, vC.a * k)); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 12;
    this.next = 0;
  }
  put(kind, pos, size, col, dur, o = {}) { const it = this.items[this.next]; this.next = (this.next + 1) % (this.n - 4); Object.assign(it, { kind, x: pos.x, y: pos.y, z: pos.z, size, col, t: 0, d: dur, r: Math.random(), grow: o.grow || 0, wd: o.through === false ? 0 : 1 }); }
  /** The last four slots are set by hand every frame. */
  fix(slot, kind, pos, size, col, alpha, phase, width) { const it = this.items[this.n - 4 + slot]; it.fix = alpha > 0; if (it.fix) Object.assign(it, { kind, x: pos.x, y: pos.y, z: pos.z, size, col, a: alpha, ph: phase, wd: width }); }
  step(dt) {
    this.items.forEach((it, i) => {
      const o = i * 4; let a = 0, s = it.size, ph = 0;
      if (it.fix) { a = it.a; ph = it.ph; } else if (it.t < it.d) { it.t += dt; const u = Math.min(1, it.t / it.d); a = (1 - u) ** 1.6; ph = u; s = it.size * (1 + it.grow * (1 - (1 - u) ** 3)); }
      if (a > 0) { this.P.set([it.x, it.y, it.z, s], o); this.C.set([it.col[0], it.col[1], it.col[2], a], o); this.K.set([it.kind, ph, it.r || 0, it.wd || 0.06], o); } else this.C[o + 3] = 0;
    });
    for (const b of this.at) b.needsUpdate = true;
  }
}

/** Ribbon behind a fast glove. */
class Trail {
  constructor(color) {
    this.N = 14; this.h = []; this.k = 0;
    const g = (this.g = new THREE.BufferGeometry()), n = this.N;
    this.P = new Float32Array(n * 6); this.A = new Float32Array(n * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('al', new THREE.BufferAttribute(this.A, 1).setUsage(THREE.DynamicDrawUsage));
    const I = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I);
    this.u = { uC: { value: new THREE.Color(color) } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, forceSinglePass: true, uniforms: this.u, vertexShader: 'attribute float al; varying float vA; void main(){ vA = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ gl_FragColor = vec4(uC * vA * vA, min(1.0, vA * vA)); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.visible = false;
  }
  step(dt, p, cam, on, k = 1) {
    this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (on ? 40 : 9)));
    this.h.unshift(p.clone()); if (this.h.length > this.N) this.h.pop();
    if (this.k < 0.02 || this.h.length < 3) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const n = this.h.length;
    for (let i = 0; i < this.N; i++) {
      const j = Math.min(i, n - 1), a = this.h[j], b = this.h[Math.min(j + 1, n - 1)]; v.subVectors(a, b); if (v.lengthSq() < 1e-8) v.set(0, 1e-3, 0);
      w.subVectors(cam, a).cross(v).normalize().multiplyScalar(0.062 * (1 - i / this.N * 0.75));
      this.P.set([a.x + w.x, a.y + w.y, a.z + w.z, a.x - w.x, a.y - w.y, a.z - w.z], i * 6);
      const f = this.k * k * (1 - i / (this.N - 1)); this.A[i * 2] = f; this.A[i * 2 + 1] = f;
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.al.needsUpdate = true;
  }
}

/** What a punch on its way shows: the glove that throws it, how near it is, its kind, and whether it has left: from there on it cannot follow the head. Feints stay dark. */
export function signal(b, rem = 0) { const a = b.act; return !a || a.k !== 'punch' || a.done || a.feint || !a.opt.tell ? null : { side: a.side, k: Math.min(1, Math.max(0, (a.t + rem) / a.hit)), kind: a.type === 'body' ? 'body' : a.opt.pierce ? 'pierce' : 'n', sent: !!a.aim }; }
const LIGHT = { n: ['#ffa63d', '#ffdf9a'], body: ['#3d8bff', '#8cc0ff'], pierce: ['#ff3b26', '#ff7a5c'], go: ['#28d07c', '#48f09a'] }; // coming, and sent; go: a mitt that waits for a punch
/** Lights one glove, or lets it fade. q: signal(), or null for a dark glove. k: how strong. */
export function shine(mat, q, k, dt) {
  const g = mat.userData.u, to = q ? (0.55 + 0.9 * q.k) * (q.sent ? 1.5 : 1) * k : 0;
  g.uGlow.value += (to - g.uGlow.value) * (1 - Math.exp(-dt * (to > g.uGlow.value ? 26 : 12))); if (q) g.uGlowCol.value.set(LIGHT[q.kind][q.sent ? 1 : 0]);
}

export class Fx {
  constructor(scene, { blood = true, calm = false, tier = 2 } = {}) {
    this.blood = blood; this.calm = calm; this.r = mulberry(99);
    this.drops = new Drops(tier ? 260 : 140); this.cards = new Cards(22);
    this.trails = { pL: new Trail('#ff7a4a'), pR: new Trail('#ff7a4a'), fL: new Trail('#ffc266'), fR: new Trail('#ffc266') };
    this.group = new THREE.Group();
    this.group.add(this.drops.mesh, this.cards.mesh, ...Object.values(this.trails).map((t) => t.mesh));
    scene.add(this.group);
    this.confetti = 0;
  }
  setColors(p, f) { for (const s of 'LR') { this.trails['p' + s].u.uC.value.set(p).lerp(c.set('#ffffff'), 0.25).multiplyScalar(0.55); this.trails['f' + s].u.uC.value.set(f).lerp(c.set('#ffffff'), 0.25).multiplyScalar(0.55); } }

  /** pos: contact point, dir: direction the punch travels. */
  /** plain: no ring in the air round a heavy punch (the scenes of the menu). */
  impact(pos, dir, power, { body, special, blood, wet = 0.5, col, through = true } = {}) { // through: seen even with a body in front
    const r = this.r, k = Math.min(1.4, power), n = Math.round((body ? 6 : 14) + k * 30 * (0.5 + wet));
    this.cards.put(0, pos, 0.10 + k * 0.20 + (special ? 0.16 : 0), col || (special ? [2.6, 1.5, 0.45] : [2.0, 1.45, 0.85]), 0.09 + k * 0.06, { through });
    if ((k > 0.55 && !this.plain) || special) this.cards.put(1, pos, 0.10 + 0.08 * k, special ? [1.6, 0.85, 0.22] : [0.6, 0.42, 0.26], 0.24 + k * 0.08, { grow: special ? 5 : 2.4, through });
    for (let i = 0; i < n; i++) {
      const s = 1.2 + r() * (2.2 + k * 3.4), red = blood && this.blood && r() < 0.30 + (special ? 0.2 : 0);
      this.drops.put(pos.x + (r() - 0.5) * 0.06, pos.y + (r() - 0.5) * 0.06, pos.z + (r() - 0.5) * 0.06, dir.x * s + (r() - 0.5) * 2.6, dir.y * s + r() * 2.4 - 0.3, dir.z * s + (r() - 0.5) * 2.6, 0.35 + r() * 0.5, red ? 0.0040 + r() * 0.0050 : 0.0022 + r() * 0.0034, red ? [0.30, 0.012, 0.012] : [0.92, 0.95, 1.0]);
    }
  }
  block(pos, power) { this.cards.put(0, pos, 0.09 + power * 0.010, [0.9, 1.0, 1.3], 0.08); }
  parry(pos) { this.cards.put(1, pos, 0.12, [1.2, 2.8, 3.8], 0.30, { grow: 2.4 }); this.cards.put(0, pos, 0.24, [2.0, 4.0, 5.4], 0.14); }
  perfect(pos) { this.cards.put(1, pos, 0.12, [0.5, 1.3, 1.75], 0.22, { grow: 1.1 }); } // small and brief: the other one's face has to stay in sight
  thud(x, z, k = 1) { const r = this.r; for (let i = 0; i < 26 * k; i++) { const a = r() * 6.28, s = 0.6 + r() * 1.8; this.drops.put(x + Math.cos(a) * 0.3, 0.03, z + Math.sin(a) * 0.3, Math.cos(a) * s, 0.2 + r() * 0.7, Math.sin(a) * s, 0.4 + r() * 0.5, 0.006 + r() * 0.012, [0.45, 0.42, 0.36], 1.5); } }
  party(t = 4) { this.confetti = t; }

  /** Timing ring around a glove that is about to strike. k: 0..1 towards contact. */
  cue(slot, pos, k, kind, strength) {
    if (!strength) return this.cards.fix(slot, 2, v.set(0, 0, 0), 1, [0, 0, 0], 0, 0, 0);
    const col = kind === 'body' ? [0.08, 0.50, 1.9] : kind === 'pierce' ? [2.0, 0.10, 0.05] : kind === 'go' ? [0.10, 1.7, 0.55] : [1.7, 0.72, 0.06], a = strength * Math.min(1, k * 5) * (0.45 + 0.55 * k);
    this.cards.fix(slot, 2, pos, 0.32, col, a, k, 0.040);
  }

  step(dt, cam, soft = dt) {
    if (this.confetti > 0) {
      this.confetti -= dt; const r = this.r, pal = [[0.9, 0.7, 0.2], [0.8, 0.1, 0.12], [0.95, 0.92, 0.84], [0.1, 0.5, 0.5]];
      for (let i = 0; i < 3; i++) this.drops.put((r() - 0.5) * 6, 4.2 + r(), (r() - 0.5) * 6, (r() - 0.5) * 1.2, -0.3, (r() - 0.5) * 1.2, 3.2, 0.012 + r() * 0.010, pal[Math.floor(r() * 4)], 0.9);
    }
    this.drops.step(dt); this.cards.step(soft);
  }
  dispose() { this.group.removeFromParent(); this.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
}
