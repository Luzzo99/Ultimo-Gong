// The globe of the career map: lands cut out like pieces of a poster, coloured zone by zone, on an inked sea.
// It knows where things are and how to look at them; what they mean is up to atlas.js. Same shape as Gym and Bout:
// scene, eye.cam, update(dt), render().
import * as THREE from 'three';
import { lands } from '../assets/world.js';
import { bearing, dir, facing, gap, seat, way } from './atlasmath.js';
import { letGo } from './stage.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ORDER = ['italia', 'europa', 'messico', 'usa', 'medio', 'asia', 'resto', 'ghiaccio'];
export const INK = { italia: '#3c8a55', europa: '#3f6ea8', messico: '#c04a72', usa: '#ad3436', medio: '#cc9436', asia: '#d2602e', resto: '#2b8c7a', mondo: '#d9a83e', ghiaccio: '#b9bfb8' };
const TOP = 0.011, LIMIT = 5; // thickness of a land; longest side of a triangle, in degrees

/** One zone: its lands as flat triangles bent over the sphere, and the cut of their edge. */
function cut(list, n, out) {
  const { P, N, Z, K, I } = out;
  const put = (x, y, top, nx, ny, nz) => { const d = dir(y, x); P.push(d.x, d.y, d.z); if (nx === undefined) N.push(d.x, d.y, d.z); else N.push(nx, ny, nz); Z.push(n); K.push(top); return P.length / 3 - 1; };
  for (const rings of list) {
    const all = rings.flat(), pts = all.map((p) => [p[0], p[1]]), at = [], mid = new Map();
    const face = THREE.ShapeUtils.triangulateShape(rings[0].map((p) => new THREE.Vector2(p[0], p[1])), rings.slice(1).map((r) => r.map((p) => new THREE.Vector2(p[0], p[1]))));
    const long = (a, b) => Math.max(Math.abs(pts[a][0] - pts[b][0]) * Math.cos(((pts[a][1] + pts[b][1]) / 2) * RAD), Math.abs(pts[a][1] - pts[b][1]));
    const half = (a, b) => { const k = a < b ? a * 1e5 + b : b * 1e5 + a; let m = mid.get(k); if (m === undefined) { m = pts.length; pts.push([(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2]); mid.set(k, m); } return m; };
    const spot = (i) => (at[i] ??= put(pts[i][0], pts[i][1], 1));
    while (face.length) { // the longest side is halved until every side is short: neighbours halve the same sides
      const [a, b, c] = face.pop(), x = long(a, b), y = long(b, c), z = long(c, a), m = Math.max(x, y, z);
      if (m <= LIMIT) { const q = [spot(a), spot(b), spot(c)], [A, B, C] = [pts[a], pts[b], pts[c]]; if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0) q.reverse(); I.push(...q); } else if (m === x) { const h = half(a, b); face.push([a, h, c], [h, b, c]); } else if (m === y) { const h = half(b, c); face.push([a, b, h], [a, h, c]); } else { const h = half(c, a); face.push([a, b, h], [h, b, c]); }
    }
    for (const r of rings) {
      const turn = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 === (r === rings[0]) ? 1 : -1;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length]; if (a[1] === -90 || b[1] === -90 || Math.abs(a[0] - b[0]) > 90) continue; // the seam over the pole is no coast
        const p = dir(a[1], a[0]), q = dir(b[1], b[0]), e = V().subVectors(q, p).normalize(), o = V().crossVectors(e, p).multiplyScalar(turn).normalize();
        const k = put(a[0], a[1], 1, o.x, o.y, o.z), l = put(b[0], b[1], 1, o.x, o.y, o.z), m = put(a[0], a[1], 0, o.x, o.y, o.z), w = put(b[0], b[1], 0, o.x, o.y, o.z);
        if (turn > 0) I.push(k, m, w, k, w, l); else I.push(k, w, m, k, l, w);
      }
    }
  }
}

const NOISE = `float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }`;

export class Globe {
  constructor(stage) {
    this.stage = stage; this.scene = new THREE.Scene(); this.eye = { cam: new THREE.PerspectiveCamera(30, stage.aspect, 0.02, 40) }; this.arena = { shadowSize() {} }; // nothing here casts a shadow
    this.t = 0; this.at = { lat: 30, lon: 10, deg: 120 }; this.to = { ...this.at }; this.spin = { x: 0, y: 0 }; this.free = { x: 0, y: 0, w: 1, h: 1 }; this.owned = []; this.flight = null; this.light = V(); this.look = {};
    this.shapes = lands(); this.box = {}; for (const z in this.shapes) this.box[z] = this.shapes[z].map((p) => p[0].reduce((b, q) => [Math.min(b[0], q[0]), Math.max(b[1], q[0]), Math.min(b[2], q[1]), Math.max(b[3], q[1])], [999, -999, 999, -999]));
    this.sky(); this.sea(); this.land(); this.route();
  }
  own(...o) { this.owned.push(...o); return o[0]; }
  mesh(g, m, order = 0) { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; this.own(g, m); this.scene.add(x); return x; }

  // ---- what it is made of -------------------------------------------------------------------------------
  /** Behind everything: the rays of an old poster, in the colour of the zone. */
  sky() {
    const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color('#3a2214') }, uAt: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uCalm: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `varying vec2 vQ; uniform float uT, uAsp; uniform vec3 uC; uniform vec2 uAt; ${NOISE} void main(){ vec2 d = (vQ - uAt) * vec2(uAsp, 1.0); float r = length(d), a = atan(d.y, d.x) + uT * 0.02, w = fwidth(a * 9.0); float s = sin(a * 18.0), k = smoothstep(-0.12, 0.12, s); vec3 c = uC * mix(0.16, 0.25, k) * (0.55 + 0.75 * smoothstep(2.2, 0.2, r)); c *= 0.93 + 0.14 * vnoise(vQ * vec2(uAsp, 1.0) * 160.0); gl_FragColor = vec4(c, 1.0); }` });
    this.back = this.mesh(new THREE.PlaneGeometry(2, 2), m, -10);
    // A rim of air round the ball.
    const air = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color('#e8b45c') } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec3 vN, vP; void main(){ vN = normalize(position); vP = position * 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 1.09, 1.0); }',
      fragmentShader: 'varying vec3 vN, vP; uniform vec3 uC; void main(){ vec3 v = normalize(cameraPosition - vP * 1.09); float k = clamp(-dot(vN, v), 0.0, 1.0); gl_FragColor = vec4(uC * pow(smoothstep(0.0, 0.42, k), 2.0) * 0.20, 1.0); }' });
    this.air = this.mesh(new THREE.SphereGeometry(1, 48, 32), air, -5);
  }
  sea() {
    // How far the coast is, painted flat once: it makes the shallow water round every land, and the shadow it throws.
    const low = this.stage.own === 0, w = low ? 1024 : 2048, h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), k = w / 360; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.lineJoin = 'round';
    const all = new Path2D(); for (const z in this.shapes) for (const rings of this.shapes[z]) for (const s of [-360, 0, 360]) { const b = rings[0]; if (s && !b.some((p) => Math.abs(p[0]) > 150)) continue; b.forEach((p, i) => (i ? all.lineTo((p[0] + 180 + s) * k, (90 - p[1]) * k) : all.moveTo((p[0] + 180 + s) * k, (90 - p[1]) * k))); all.closePath(); }
    for (const [r, v] of [[4.6, 40], [3.1, 84], [1.8, 140], [0.8, 255]]) { g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = r * 2 * k * 0.55; g.stroke(all); }
    const t = this.own(new THREE.CanvasTexture(c)); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
    const m = new THREE.ShaderMaterial({ uniforms: { tCoast: { value: t }, uL: { value: this.light }, uDeg: { value: 90 }, uT: { value: 0 } }, toneMapped: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vP; uniform sampler2D tCoast; uniform vec3 uL; uniform float uDeg, uT; ${NOISE}
        float line(float x, float every, float w){ float f = abs(fract(x / every - 0.5) - 0.5) * every, d = fwidth(x) ; return 1.0 - smoothstep(w * 0.5 * d, (w * 0.5 + 1.0) * d, f); }
        void main(){ vec3 n = normalize(vP); float lat = degrees(asin(clamp(n.y, -1.0, 1.0))), lon = degrees(atan(n.x, n.z)); vec2 uv = vec2(lon / 360.0 + 0.5, lat / 180.0 + 0.5);
          float k = textureGrad(tCoast, uv, vec2(dFdx(lat) / 180.0, 0.0), vec2(0.0, dFdy(lat) / 180.0)).r;
          vec3 c = mix(vec3(0.014, 0.011, 0.012), vec3(0.046, 0.032, 0.024), k); c += vec3(0.052, 0.034, 0.018) * (smoothstep(0.10, 0.16, k) * 0.35 + smoothstep(0.30, 0.36, k) * 0.35 + smoothstep(0.52, 0.58, k) * 0.4); // steps of depth, like on a chart
          float far = smoothstep(80.0, 60.0, abs(lat)); float g = max(line(lat, 15.0, 1.0), line(lon, 15.0, 1.0) * far); c += vec3(0.17, 0.11, 0.045) * g * 0.42; c += vec3(0.22, 0.13, 0.03) * (line(lat + 200.0, 400.0, 0.0) + (1.0 - smoothstep(0.5 * fwidth(lat), 1.5 * fwidth(lat), abs(lat))) * 0.5);
          float w = sin(lat * 4.2 + sin(lon * 0.9 + uT * 0.25) * 1.3 + vnoise(vec2(lon, lat) * 0.35) * 7.0); c += vec3(0.085, 0.058, 0.026) * smoothstep(0.90, 0.99, w) * (1.0 - smoothstep(0.02, 0.25, k)) * smoothstep(1.1, 0.35, fwidth(lat) * 4.2) * 0.42;
          float d = dot(n, uL); vec3 v = normalize(cameraPosition - vP); float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0); c *= 0.62 + 0.62 * clamp(d * 0.6 + 0.4, 0.0, 1.0); c += vec3(0.50, 0.38, 0.22) * pow(clamp(dot(n, normalize(uL + v)), 0.0, 1.0), 60.0) * 0.16; c += vec3(0.34, 0.21, 0.07) * rim * 0.55;
          c *= 0.94 + 0.12 * hash(floor(gl_FragCoord.xy)); gl_FragColor = vec4(c, 1.0); }` });
    this.water = this.mesh(new THREE.SphereGeometry(0.999, 96, 64), m);
  }
  land() {
    const o = { P: [], N: [], Z: [], K: [], I: [] }; ORDER.forEach((z, i) => cut(this.shapes[z], i, o));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.N, 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(o.Z, 1)); g.setAttribute('top', new THREE.Float32BufferAttribute(o.K, 1)); g.setIndex(o.I);
    const n = ORDER.length, fill = (v) => Array.from({ length: n }, () => v);
    this.state = ORDER.map(() => ({ open: 0, on: 0, gold: 0 })); this.want = ORDER.map(() => ({ open: 0, on: 0, gold: 0 }));
    const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: ORDER.map((z) => new THREE.Color(INK[z])) }, uOpen: { value: fill(0) }, uOn: { value: fill(0) }, uGold: { value: fill(0) }, uSome: { value: 0 }, uL: { value: this.light }, uT: { value: 0 } }, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `attribute float zone, top; uniform float uOn[${n}]; varying vec3 vN, vP, vC; varying float vTop; flat varying int vZ; void main(){ int z = int(zone + 0.5); vZ = z; vTop = top; float h = ${TOP.toFixed(4)} * (1.0 + 0.9 * uOn[z]); vec3 p = position * (0.9985 + h * top); vN = normal; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying vec3 vN, vP; varying float vTop; flat varying int vZ; uniform vec3 uC[${n}], uL; uniform float uOpen[${n}], uOn[${n}], uGold[${n}], uSome, uT; ${NOISE}
        void main(){ vec3 n = normalize(vN), u = normalize(vP); bool wall = dot(n, u) < 0.5; float lat = degrees(asin(clamp(u.y, -1.0, 1.0))), lon = degrees(atan(u.x, u.z)); vec2 q = vec2(lon * cos(radians(lat)), lat);
          float open = uOpen[vZ], on = uOn[vZ], gold = uGold[vZ]; vec3 paint = uC[vZ], shut = vec3(0.105, 0.092, 0.076);
          float grain = vnoise(q * 3.1) * 0.5 + vnoise(q * 11.0) * 0.3 + vnoise(q * 37.0) * 0.2; vec3 c = mix(shut, paint, open);
          float s = q.x + q.y, f = abs(fract(s / 1.7) - 0.5) * 1.7, w = fwidth(s); c *= mix(1.0 - 0.30 * smoothstep(w, 0.0, f - 0.16) * smoothstep(1.0, 0.25, w), 1.0, open); // what is still closed is only hatched
          c *= 0.72 + 0.52 * grain; c = mix(c, c * 0.52, uSome * (1.0 - on));
          float d = dot(wall ? n : u, uL); float l = wall ? 0.30 + 0.50 * clamp(d, 0.0, 1.0) : 0.40 + 0.56 * clamp(d * 0.6 + 0.4, 0.0, 1.0); c *= l;
          if (wall) c = mix(c * 0.75 + 0.02 * open, vec3(0.92, 0.56, 0.13) * (0.34 + 0.5 * vTop), gold * 0.92); else { float r = pow(1.0 - clamp(dot(u, normalize(cameraPosition - vP)), 0.0, 1.0), 3.0); c += c * r * 0.8; }
          c *= 1.0 + on * 0.22; gl_FragColor = vec4(c, 1.0); }` });
    this.ground = this.mesh(g, m); this.tris = o.I.length / 3;
  }
  /** Dots from town to town, and the paper plane that follows them. */
  route() {
    const g = new THREE.CircleGeometry(1, 10), m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe9bd').multiplyScalar(1.25), toneMapped: false, side: THREE.DoubleSide }); this.dots = new THREE.InstancedMesh(g, m, 90); this.dots.count = 0; this.dots.frustumCulled = false; this.own(g, m, this.dots); this.scene.add(this.dots);
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1, -0.62, 0.16, -0.7, -0.10, 0.10, -0.55, 0, 0, 1, -0.10, 0.10, -0.55, 0, -0.26, -0.55, 0, 0, 1, 0, -0.26, -0.55, 0.10, 0.10, -0.55, 0, 0, 1, 0.10, 0.10, -0.55, 0.62, 0.16, -0.7], 3)); b.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 0.9, 0.55].flatMap((k) => Array(9).fill(k)), 3));
    this.plane = this.mesh(b, new THREE.MeshBasicMaterial({ color: '#fff3da', vertexColors: true, side: THREE.DoubleSide, toneMapped: false })); this.plane.visible = false;
  }

  // ---- what it shows --------------------------------------------------------------------------------------
  /** states: { zone: { open, gold } }; on: the zone that is lifted, or ''. */
  paint(states, on = '') { ORDER.forEach((z, i) => { const s = states[z] || { open: z === 'ghiaccio' }; Object.assign(this.want[i], { open: s.open ? 1 : 0, gold: s.gold ? 1 : 0, on: z === on ? 1 : 0 }); }); this.some = ORDER.includes(on) ? 1 : 0; this.tint = new THREE.Color(INK[on] || '#4a2a16'); }
  /** The part of the screen that is not covered, in CSS pixels, and the corner of it where a title stands: from x, y to x, y. */
  window(x, y, w, h, roof = null) { this.free = { x, y, w: Math.max(40, w), h: Math.max(40, h), roof }; }
  /** Goes to look at a place: degrees, and how many of them are to be seen. */
  goto(lat, lon, deg, cut = false) { while (lon - this.at.lon > 180) lon -= 360; while (lon - this.at.lon < -180) lon += 360; this.to = { lat, lon, deg }; this.spin.x = this.spin.y = 0; this.going = cut ? 9 : 0; this.from = { ...this.at }; if (cut) this.at = { ...this.to }; }
  /** A line of dots between two towns; null clears it. */
  line(a, b) { this.leg = a && b && gap(a, b) > 1 ? way(a, b) : null; this.legK = 0; if (!this.leg) this.dots.count = 0; }
  /** The plane leaves. Resolves when it lands. */
  fly(a, b, secs = 1.7) { this.line(a, b); if (!this.leg) return Promise.resolve(); this.legK = 1; const k = Math.min(1, gap(a, b) / 70); return new Promise((done) => { this.flight = { t: 0, end: secs * (0.6 + 0.4 * k), deg: 30 + 55 * k, done }; this.plane.visible = true; }); }
  land_() { const f = this.flight; if (!f) return; this.flight = null; this.plane.visible = false; this.to = { ...this.at }; f.done(); }

  // ---- fingers --------------------------------------------------------------------------------------------
  get perPx() { return this.at.deg / Math.min(this.free.w, this.free.h); }
  drag(dx, dy, dt = 0.016) { const k = this.perPx, x = (-dx * k) / Math.max(0.35, Math.cos(this.at.lat * RAD)), y = dy * k; this.from = null; this.at.lon += x; this.at.lat = clamp(this.at.lat + y, -78, 80); this.to = { ...this.at, deg: this.to.deg }; this.spin.x += (x / dt - this.spin.x) * 0.4; this.spin.y += (y / dt - this.spin.y) * 0.4; }
  hold() { this.from = null; this.spin.x = this.spin.y = 0; this.to = { ...this.at }; }
  zoom(k) { this.from = null; this.to.deg = clamp(this.to.deg * k, 9, 150); this.to.lat = this.at.lat; this.to.lon = this.at.lon; }
  /** Where a point of the screen falls: { lat, lon }, or null off the globe. */
  under(x, y) {
    const c = this.eye.cam, p = V((x / this.stage.w) * 2 - 1, 1 - (y / this.stage.h) * 2, 0.5).unproject(c).sub(c.position).normalize(), o = c.position, b = o.dot(p), q = b * b - o.lengthSq() + 1; if (q < 0) return null;
    const h = o.clone().addScaledVector(p, -b - Math.sqrt(q)); return { lat: Math.asin(clamp(h.y, -1, 1)) / RAD, lon: Math.atan2(h.x, h.z) / RAD };
  }
  /** From where to look for all these towns to stay inside the free window with their pins: at least `deg` degrees. When they do not fit around that place the eye goes over the middle of them,
   *  and only then backs off, and it comes nearer while two of them are one on the other: on a short window they would end up in a heap. most: how much further it may go; 1: it stays as it is. Gives where to look, and where the towns will be on the screen. */
  fit([lat, lon, deg], towns, most = 1.7) {
    const was = this.at, F = this.free, M = [F.x + 28, F.y + 58, F.x + F.w - 28, F.y + F.h - 6], inside = (q) => q.k > 0.5 && q.x > M[0] && q.x < M[2] && q.y > M[1] && q.y < M[3], named = (q) => inside(q) && q.y > M[1] + 10, // room for the name over the pin, too
      mid = (l, k) => (Math.min(...l.map((q) => q[k])) + Math.max(...l.map((q) => q[k]))) / 2;
    const see = (v) => { this.at = v; this.place(); return towns.map((t) => this.spot(...t)); }, tight = (l) => l.some((a, i) => l.some((b, j) => { const d = j < i ? Math.hypot(a.x - b.x, a.y - b.y) : 0; return d > 0.5 && d < 20; })); // (two fights of the same town are one pin)
    /** The same distance, over the middle of the towns. ok: they are all in, named: and their names too. */
    const over = (v, top = 0) => { let l = see(v); for (let i = 0; i < 4; i++) { const to = this.under(F.x + F.w / 2 + mid(l, 'x') - (M[0] + M[2]) / 2, F.y + F.h / 2 + mid(l, 'y') - (M[1] + top + M[3]) / 2); if (!to) break; v = { ...to, deg: v.deg }; l = see(v); } return { at: v, spots: l, ok: l.every(inside), named: l.every(named) }; };
    let r = { at: { lat, lon, deg }, spots: see({ lat, lon, deg }) };
    if (most > 1) {
      if (!r.spots.every(named)) for (let d = deg; ; d *= 1.05) { r = over({ ...r.at, deg: d }); if (r.ok || d * 1.05 > Math.min(150, deg * most)) break; }
      while (tight(r.spots) && r.at.deg > deg * 0.7) { const q = over({ ...r.at, deg: r.at.deg / 1.05 }, 10); if (!q.named) break; r = q; } // towns on top of each other, and there is room to come nearer
    }
    if (most > 1 && F.roof) { // a town under the title: the picture goes down until its name can stand over its pin, as far as there is room, also for the names under the lowest
      const low = Math.max(...r.spots.filter((q) => q.x < F.roof[2] + 30).map((q) => F.roof[3] + 74 - q.y), 0), by = Math.min(low, M[3] - 20 - Math.max(...r.spots.map((q) => q.y)));
      if (by > 0) { see(r.at); const to = this.under(F.x + F.w / 2, F.y + F.h / 2 - by); if (to) { const v = { ...to, deg: r.at.deg }; r = { at: v, spots: see(v) }; } }
    }
    this.at = was; this.place(); return { ...r.at, spots: r.spots };
  }
  /** The zone at a place, or ''. */
  zoneAt({ lat, lon }) {
    for (const z in this.shapes) for (let i = 0; i < this.shapes[z].length; i++) { const b = this.box[z][i]; for (const x of [lon, lon + 360, lon - 360]) { if (x < b[0] || x > b[1] || lat < b[2] || lat > b[3]) continue; let ins = false; const r = this.shapes[z][i][0]; for (let j = 0, k = r.length - 1; j < r.length; k = j++) if (r[j][1] > lat !== r[k][1] > lat && x < ((r[k][0] - r[j][0]) * (lat - r[j][1])) / (r[k][1] - r[j][1]) + r[j][0]) ins = !ins; if (ins) return z; } }
    return '';
  }
  /** Where a town is on the screen: { x, y, k }; k: 1 in full view, 0 behind the globe. */
  spot(lat, lon) { const p = dir(lat, lon), k = facing(p, this.eye.cam.position), q = p.multiplyScalar(1 + TOP * 2).project(this.eye.cam); return { x: ((q.x + 1) / 2) * this.stage.w, y: ((1 - q.y) / 2) * this.stage.h, k }; }

  // ---- every frame ----------------------------------------------------------------------------------------
  enter() { Object.assign(this.stage.fx, { exposure: 1.05, sat: 1.04, vignette: 0.55, zoom: 0, shift: 0, flash: 0, fade: 1, soft: 0 }); this.stage.fx.lift.set(0.01, 0.012, 0.012); this.stage.fx.gain.setRGB(1, 1, 1); }
  leave() { if (this.flight) this.land_(); if (this.stage.lean) letGo(this.scene); }
  update(dt) {
    this.t += dt; const a = this.at, b = this.to, f = this.flight, s = this.spin;
    if (f) { // the plane: the eye goes with it, higher in the middle of the way
      f.t += dt; const k = ss(f.t / f.end), p = this.leg(k), e = Math.sin(Math.PI * clamp(f.t / f.end)); a.lat += (p.lat - a.lat) * (1 - Math.exp(-dt * 7)); let d = p.lon - a.lon; while (d > 180) d -= 360; while (d < -180) d += 360; a.lon += d * (1 - Math.exp(-dt * 7)); a.deg += (30 + (f.deg - 30) * e - a.deg) * (1 - Math.exp(-dt * 5));
      if (f.t >= f.end) this.land_();
    } else if (this.from) { // a trip of the eye: out a little, across, and in
      const w = this.from, far = Math.hypot((b.lon - w.lon) * Math.cos(b.lat * RAD), b.lat - w.lat), T = 0.55 + Math.min(0.8, far / 110); this.going = Math.min(1, (this.going || 0) + dt / T); const k = ss(this.going);
      a.lat = w.lat + (b.lat - w.lat) * k; a.lon = w.lon + (b.lon - w.lon) * k; a.deg = w.deg + (b.deg - w.deg) * k + Math.sin(Math.PI * k) * Math.min(40, far * 0.35); if (this.going >= 1) this.from = null;
    } else {
      const q = Math.exp(-dt * 3.2); if (Math.abs(s.x) + Math.abs(s.y) > 0.05 && !this.held) { b.lon += s.x * dt; b.lat = clamp(b.lat + s.y * dt, -78, 80); s.x *= q; s.y *= q; }
      const k = 1 - Math.exp(-dt * 11); a.lat += (b.lat - a.lat) * k; a.lon += (b.lon - a.lon) * k; a.deg += (b.deg - a.deg) * k;
    }
    this.place(); const E = 1 - Math.exp(-dt * 6), u = this.ground.material.uniforms;
    ORDER.forEach((z, i) => { const c = this.state[i], w = this.want[i]; for (const k in c) c[k] += (w[k] - c[k]) * E; u.uOpen.value[i] = c.open; u.uOn.value[i] = c.on; u.uGold.value[i] = c.gold; }); u.uSome.value += ((this.some || 0) - u.uSome.value) * E;
    const bk = this.back.material.uniforms; bk.uT.value = this.water.material.uniforms.uT.value = this.t; if (this.tint) bk.uC.value.lerp(this.tint, E * 0.6);
    this.trail(dt);
  }
  place() {
    const { w: W, h: H } = this.stage, c = this.eye.cam, F = this.free, k = seat(this.at.deg, Math.min(F.w, F.h) / H, 30), a = this.at, p = dir(a.lat, a.lon), n = dir(Math.min(89.9, a.lat + 90 * 0.999), a.lon); n.addScaledVector(p, -n.dot(p)).normalize(); if (a.lat > 0) n.multiplyScalar(1);
    const north = V(0, 1, 0).addScaledVector(p, -p.y).normalize(), tilt = k.tilt * RAD;
    c.position.copy(p).addScaledVector(p, (k.far - 1) * Math.cos(tilt)).addScaledVector(north, -(k.far - 1) * Math.sin(tilt)); c.up.copy(north); c.lookAt(p); c.aspect = W / H; c.near = Math.max(0.01, (k.far - 1) * 0.3); c.far = k.far + 2;
    c.setViewOffset(W, H, W / 2 - (F.x + F.w / 2), H / 2 - (F.y + F.h / 2), W, H); c.updateMatrixWorld();
    const right = V().crossVectors(north, p); this.light.copy(p).multiplyScalar(0.72).addScaledVector(north, 0.55).addScaledVector(right, -0.62).normalize();
    this.back.material.uniforms.uAt.value.set(((F.x + F.w / 2) / W) * 2 - 1, 1 - ((F.y + F.h / 2) / H) * 2); this.back.material.uniforms.uAsp.value = W / H;
  }
  trail(dt) {
    if (!this.leg) return; this.legK = Math.min(1, this.legK + dt * 1.6); const L = this.leg.len, n = clamp(Math.round(L / 1.9), 8, 90), o = new THREE.Object3D(), size = Math.min(0.0065, 0.00011 * this.at.deg), up = (t) => 1 + TOP * 2.2 + Math.sin(Math.PI * t) * Math.min(0.16, L * 0.0022); let c = 0;
    for (let i = 0; i <= n; i++) { const t = i / n; if (t > this.legK) break; const p = this.leg(t), d = dir(p.lat, p.lon); o.position.copy(d).multiplyScalar(up(t)); o.lookAt(o.position.x + d.x, o.position.y + d.y, o.position.z + d.z); o.scale.setScalar(size * (1 + 0.25 * Math.sin(this.t * 5 - i * 0.9))); o.updateMatrix(); this.dots.setMatrixAt(c++, o.matrix); } this.dots.count = c; this.dots.instanceMatrix.needsUpdate = true;
    if (this.flight) { const k = ss(this.flight.t / this.flight.end), a = this.leg(k), b = this.leg(Math.min(1, k + 0.02)), p = dir(a.lat, a.lon).multiplyScalar(up(k) + 0.006), q = dir(b.lat, b.lon).multiplyScalar(up(Math.min(1, k + 0.02)) + 0.006); this.plane.position.copy(p); this.plane.up.copy(p).normalize(); if (q.distanceTo(p) > 1e-5) this.plane.lookAt(q); this.plane.scale.setScalar(0.00052 * this.at.deg * (1 + 0.04 * Math.sin(this.t * 9))); }
  }
  render() { if (this.eye.cam.aspect !== this.stage.aspect) this.place(); this.stage.render(this.scene, this.eye.cam, this.t); }
  dispose() { for (const o of this.owned) o.dispose(); }
}
export { bearing };
