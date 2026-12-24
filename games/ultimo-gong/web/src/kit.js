// Builds static scenery out of simple shapes: one mesh, one draw call. All its lamps are
// baked into vertex colours, so an arena can have a hundred lights and cost none.
import * as THREE from 'three';
import { mulberry } from './gear.js';

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), col = new THREE.Color();

export class Kit {
  constructor() { this.P = []; this.N = []; this.C = []; this.G = []; this.U = []; this.I = []; this.lamps = []; this.count = 0; this.base = new THREE.Matrix4(); }

  /** o: x y z, rx ry rz, sx sy sz, tex (layer), tile, glow (emissive strength), ao */
  add(g, color, o = {}) {
    e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    m.compose(p.set(o.x || 0, o.y || 0, o.z || 0), q.setFromEuler(e), s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)).premultiply(this.base);
    n3.getNormalMatrix(m);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, off = this.count, t = o.tile || [1, 1], L = o.tex ?? 0;
    col.set(color);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(n3).normalize();
      this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z);
      this.C.push(col.r, col.g, col.b); this.G.push(o.glow || 0);
      this.U.push(U ? U.getX(i) * t[0] : 0, U ? U.getY(i) * t[1] : 0, L);
    }
    const I = g.index;
    if (I) for (let i = 0; i < I.count; i++) this.I.push(I.getX(i) + off); else for (let i = 0; i < P.count; i++) this.I.push(i + off);
    this.count += P.count;
    return this;
  }
  /** open: without its two faces across z, for a long thing that goes on in the next piece. */
  box(w, h, d, color, o = {}) { const k = o.seg || 0, f = (a) => Math.max(1, k ? Math.round(a / k) : 1), g = new THREE.BoxGeometry(w, h, d, f(w), f(h), f(d)); if (o.open) g.setIndex([...g.index.array].slice(0, g.groups[4].start)); return this.add(g, color, { tile: [Math.max(w, d), h], ...o }); }
  cyl(r1, r2, h, color, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.n || 12, o.hs || 1, !!o.open), color, { tile: [r1 * 6, h], ...o }); }
  ball(r, color, o = {}) { return this.add(new THREE.SphereGeometry(r, o.n || 10, o.m || 8), color, o); }
  /** Wall or floor made of a grid of cells of about `k` metres. */
  plane(w, h, color, o = {}) { const k = o.seg || 1; return this.add(new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))), color, { tile: [w, h], ...o }); }
  tube(pts, r, color, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a))), o.seg || pts.length * 4, r, o.n || 6), color, o); }
  lathe(pts, color, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((a) => new THREE.Vector2(...a)), o.n || 16, o.from || 0, o.arc || Math.PI * 2), color, o); }
  /** A straight bar between two points. */
  bar(a, b, r, color, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.BoxGeometry(r, L, o.r2 || r);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    return this.add(g, color, o);
  }
  lamp(x, y, z, color, power, o = {}) { v.set(x, y, z).applyMatrix4(this.base); this.lamps.push({ x: v.x, y: v.y, z: v.z, c: new THREE.Color(color), k: power, wrap: o.wrap ?? 0.25, r: o.r ?? 0.5, dir: o.dir ? new THREE.Vector3(...o.dir).normalize() : null, cone: o.cone ?? 0.5 }); return this; }

  /** ambient: [sky, ground] colours. */
  build(ambient, layers, { fog = '#000', near = 12, far = 40, fogMax = 0.85, jitter = 0.05 } = {}) {
    const nV = this.count, C = new Float32Array(nV * 3), r = mulberry(3), sky = new THREE.Color(ambient[0]), gnd = new THREE.Color(ambient[1]);
    for (let i = 0; i < nV; i++) {
      const x = this.P[i * 3], y = this.P[i * 3 + 1], z = this.P[i * 3 + 2], a = this.N[i * 3], b = this.N[i * 3 + 1], c = this.N[i * 3 + 2], h = b * 0.5 + 0.5;
      let R = gnd.r + (sky.r - gnd.r) * h, G = gnd.g + (sky.g - gnd.g) * h, B = gnd.b + (sky.b - gnd.b) * h;
      for (const l of this.lamps) {
        const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-3;
        let k = ((dx * a + dy * b + dz * c) / d + l.wrap) / (1 + l.wrap);
        if (k <= 0) continue;
        k *= l.k / (d2 + l.r);
        if (l.dir) { const t = -(dx * l.dir.x + dy * l.dir.y + dz * l.dir.z) / d; k *= Math.min(1, Math.max(0, (t - l.cone) / (1 - l.cone) * 1.6)); }
        R += l.c.r * k; G += l.c.g * k; B += l.c.b * k;
      }
      const g = this.G[i], j = 1 + (r() - 0.5) * jitter;
      C[i * 3] = this.C[i * 3] * (g ? g : R * j); C[i * 3 + 1] = this.C[i * 3 + 1] * (g ? g : G * j); C[i * 3 + 2] = this.C[i * 3 + 2] * (g ? g : B * j);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geo.setAttribute('uvl', new THREE.Float32BufferAttribute(this.U, 3));
    geo.setAttribute('glow', new THREE.Float32BufferAttribute(this.G.map((g) => (g ? 1 : 0)), 1));
    geo.setIndex(this.I);
    geo.computeBoundingSphere();
    const mat = new THREE.ShaderMaterial({
      uniforms: { tLay: { value: layers }, uFog: { value: new THREE.Color(fog) }, uRange: { value: new THREE.Vector3(near, far, fogMax) }, uDim: { value: 1 }, uGlow: { value: 1 }, uOn: { value: 1e3 }, uClear: { value: 0 } }, // uOn: what lies beyond z = -uOn is still dark; uClear: metres from the lens within which it stays sharp (see palace.js)
      vertexShader: `attribute vec3 color, uvl; attribute float glow; uniform float uOn; varying vec3 vC, vU; varying float vG, vD, vOn;
        void main(){ vOn = clamp(uOn + position.z, 0.0, 1.0); vC = color; vU = uvl; vG = glow; vec4 p = modelViewMatrix * vec4(position, 1.0); vD = -p.z; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray tLay; uniform vec3 uFog, uRange; uniform float uDim, uGlow, uClear; varying vec3 vC, vU; varying float vG, vD, vOn;
        void main(){ vec3 t = texture(tLay, vU).rgb * 2.0; t *= t; float g = step(0.5, vG);
          vec3 c = vC * mix(t * uDim, vec3(uGlow), g) * vOn; c = mix(vec3(dot(c, vec3(0.3, 0.5, 0.2))), c, 0.84);
          float f = smoothstep(uRange.x, uRange.y, vD) * uRange.z * (1.0 - g * 0.6);
          gl_FragColor = vec4(mix(c, uFog * mix(0.15, 1.0, uDim), f), 1.0 - smoothstep(uClear * 0.6, uClear + 0.001, vD)); }`, // alpha 0: far
      side: THREE.DoubleSide, toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.matrixAutoUpdate = false;
    this.P = this.N = this.C = this.G = this.U = this.I = null;
    return mesh;
  }
}

// ---- detail textures: grey multipliers around 0.5, one square metre (or more) per tile -------
export const TEX = { plain: 0, metal: 1, brick: 2, wood: 3, cloth: 4, concrete: 5, tiles: 6, gold: 7, awning: 8, poster: 9 };
let layers = null;
export function detailLayers() {
  if (layers) return layers;
  const S = 256, D = 10, data = new Uint8Array(S * S * 4 * D), c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }), r = mulberry(21);
  const grey = (x) => { const a = Math.max(0, Math.min(255, Math.round(x * 128))); return `rgb(${a},${a},${a})`; };
  const fill = (x) => { g.fillStyle = grey(x); g.fillRect(0, 0, S, S); };
  const grunge = (n, a, size = 40) => { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, R = 4 + r() * size, k = r() > 0.5 ? '255,255,255' : '0,0,0'; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -R || x + ox > S + R || y + oy < -R || y + oy > S + R) continue; const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); gr.addColorStop(0, `rgba(${k},${a})`); gr.addColorStop(1, `rgba(${k},0)`); g.fillStyle = gr; g.fillRect(x + ox - R, y + oy - R, R * 2, R * 2); } } };
  const speck = (k) => { const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) { const x = (r() - 0.5) * k; d[i] += x; d[i + 1] += x; d[i + 2] += x; } g.putImageData(im, 0, 0); };
  const draw = [
    () => { fill(1); grunge(60, 0.05); },
    () => { // corrugated sheet: 8 ribs per tile
      for (let x = 0; x < S; x++) { const a = (x / S) * 8, f = a - Math.floor(a), k = f < 0.18 ? 1.25 : f < 0.5 ? 1.02 : f < 0.68 ? 0.55 : 0.82; g.fillStyle = grey(k); g.fillRect(x, 0, 1, S); }
      grunge(50, 0.07); for (let i = 0; i < 14; i++) { const x = r() * S, h = 30 + r() * 120, y = r() * S; g.fillStyle = `rgba(0,0,0,${0.06 + r() * 0.10})`; g.fillRect(x, y, 1 + r() * 4, h); }
    },
    () => { fill(0.52); for (let j = 0; j < 14; j++) for (let i = -1; i < 5; i++) { const w = S / 4, h = S / 14, x = i * w + (j % 2 ? w / 2 : 0), k = 0.80 + r() * 0.42; g.fillStyle = grey(k); g.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3); g.fillStyle = grey(k * 1.18); g.fillRect(x + 1.5, j * h + 1.5, w - 3, 1.5); } grunge(40, 0.10); },
    () => { for (let i = 0; i < 6; i++) { const w = S / 6; g.fillStyle = grey(0.86 + r() * 0.3); g.fillRect(i * w, 0, w, S); for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(i * w + r() * w, 0, 1, S); } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(i * w, 0, 2, S); const y = r() * S; g.fillRect(i * w, y, w, 2); } grunge(24, 0.08); },
    () => { for (let x = 0; x < S; x++) { const a = (x / S) * Math.PI * 2, k = 0.86 + 0.30 * Math.sin(a * 5) + 0.16 * Math.sin(a * 11 + 1) + 0.08 * Math.sin(a * 23); g.fillStyle = grey(k); g.fillRect(x, 0, 1, S); } },
    () => { fill(0.98); grunge(120, 0.09, 60); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); } speck(14); },
    () => { fill(0.5); const n = 4, w = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = ((i + j) % 2 ? 1.16 : 0.84) + (r() - 0.5) * 0.10; g.fillStyle = grey(k); g.fillRect(i * w + 1.5, j * w + 1.5, w - 3, w - 3); } grunge(30, 0.08); },
    () => { // gilded relief: scrolls and leaves
      fill(0.72); g.lineCap = 'round';
      for (const [dx, k, lw] of [[2.5, 0.35, 11], [-1.5, 1.7, 8], [0, 1.15, 7]]) { g.strokeStyle = grey(k); g.lineWidth = lw; for (const [cx, sg] of [[64, 1], [192, -1]]) { for (const s of [1, -1]) { g.beginPath(); for (let t = 0; t < 1; t += 0.03) { const a = t * 8.5, R = 46 * (1 - t); g[t ? 'lineTo' : 'moveTo'](cx + dx + Math.cos(a * sg) * R, 128 + dx + s * (60 - R * 0.2) + Math.sin(a) * R * 0.9 * s); } g.stroke(); } g.beginPath(); g.arc(cx + dx, 128 + dx, 14, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(0, 8 + dx); g.lineTo(S, 8 + dx); g.moveTo(0, S - 8 + dx); g.lineTo(S, S - 8 + dx); g.stroke(); }
    },
    () => { for (let i = 0; i < 8; i++) { g.fillStyle = grey(i % 2 ? 1.5 : 0.62); g.fillRect((i * S) / 8, 0, S / 8, S); } grunge(16, 0.07); },
    () => { fill(1.2); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = i * 128, y = j * 128; g.fillStyle = grey(0.8 + r() * 0.6); g.fillRect(x + 6, y + 6, 116, 116); g.fillStyle = grey(0.35); g.fillRect(x + 14, y + 16, 100, 22); g.fillRect(x + 14, y + 44, 70 + r() * 30, 10); g.fillStyle = grey(0.6); g.beginPath(); g.arc(x + 64, y + 84, 24, 0, 7); g.fill(); } grunge(26, 0.12); },
  ];
  draw.forEach((f, i) => { g.globalAlpha = 1; f(); data.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); });
  layers = new THREE.DataArrayTexture(data, S, S, D);
  layers.wrapS = layers.wrapT = THREE.RepeatWrapping;
  layers.magFilter = THREE.LinearFilter;
  layers.minFilter = THREE.LinearMipmapLinearFilter;
  layers.generateMipmaps = true;
  layers.anisotropy = 4;
  layers.needsUpdate = true;
  return layers;
}
