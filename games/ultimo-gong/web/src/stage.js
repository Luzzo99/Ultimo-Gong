// Renderer, HDR post effects (bloom, impact blur, grade, grain) and adaptive quality.
import * as THREE from 'three';

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const flat = new THREE.Camera();
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });

const BRIGHT = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
  vec3 tap(vec2 o){ vec3 c = min(texture2D(tSrc, vUv + o * uTexel).rgb, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(0.85, 1.9, l); }
  void main(){ gl_FragColor = vec4((tap(vec2(-1.0,-1.0)) + tap(vec2(1.0,-1.0)) + tap(vec2(-1.0,1.0)) + tap(vec2(1.0,1.0))) * 0.25, 1.0); }`;
const DOWN = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
  void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0); c += texture2D(tSrc, vUv + o * uTexel).rgb; } gl_FragColor = vec4(c / 8.0, 1.0); }`;
const UP = `varying vec2 vUv; uniform sampler2D tSrc, tAdd; uniform vec2 uTexel; uniform float uK;
  void main(){ vec3 c = vec3(0.0); vec2 t = uTexel;
    c += texture2D(tSrc, vUv + vec2(-2.0, 0.0) * t).rgb + texture2D(tSrc, vUv + vec2(2.0, 0.0) * t).rgb + texture2D(tSrc, vUv + vec2(0.0, 2.0) * t).rgb + texture2D(tSrc, vUv + vec2(0.0, -2.0) * t).rgb;
    c += 2.0 * (texture2D(tSrc, vUv + vec2(-1.0, 1.0) * t).rgb + texture2D(tSrc, vUv + vec2(1.0, 1.0) * t).rgb + texture2D(tSrc, vUv + vec2(1.0, -1.0) * t).rgb + texture2D(tSrc, vUv + vec2(-1.0, -1.0) * t).rgb);
    gl_FragColor = vec4(c / 12.0 * uK + texture2D(tAdd, vUv).rgb, 1.0); }`;
// Out of focus: what lies behind the ring writes alpha 0 (see FAR and NEAR below). It is gathered without the
// people in front, so they leave no halo, then spread over a disc like in a long lens.
const GATHER = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
  void main(){ vec4 s = vec4(0.0); for (int i = 0; i < 4; i++) { vec4 c = texture2D(tSrc, vUv + vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0) * uTexel); float w = 1.0 - clamp(c.a, 0.0, 1.0); s += vec4(min(c.rgb, vec3(24.0)) * w, w); } gl_FragColor = s * 0.25; }`;
const LENS = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uK;
  void main(){ vec4 s = texture2D(tSrc, vUv); for (int i = 1; i < 19; i++) { float f = float(i), r = sqrt(f / 18.0) * uK, a = f * 2.39996; s += texture2D(tSrc, vUv + vec2(cos(a), sin(a)) * r * uTexel); } gl_FragColor = s / 19.0; }`;
const FINAL = `varying vec2 vUv; uniform sampler2D tSrc, tBloom, tSoft; uniform float uSoft; uniform float uBloom, uExp, uVig, uGrain, uShift, uZoom, uTime, uSat, uFade, uAspect, uFlash; uniform vec2 uCenter; uniform vec3 uLift, uGain;
  vec3 rrt(vec3 v){ return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
  vec3 aces(vec3 c){ const mat3 I = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
    const mat3 O = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    return clamp(O * rrt(I * (c * uExp / 0.6)), 0.0, 1.0); }
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){
    vec2 d = vUv - uCenter; vec3 c;
    if (uZoom > 0.001) { // radial smear away from the point of impact
      c = vec3(0.0); float j = hash(gl_FragCoord.xy + uTime) * 0.8;
      for (int i = 0; i < 7; i++) c += texture2D(tSrc, uCenter + d * (1.0 - uZoom * (float(i) + j) / 7.0)).rgb;
      c /= 7.0;
    } else if (uShift > 0.0005) {
      vec2 o = d * uShift * dot(d, d) * 4.0;
      c = vec3(texture2D(tSrc, vUv - o).r, texture2D(tSrc, vUv).g, texture2D(tSrc, vUv + o).b);
    } else c = texture2D(tSrc, vUv).rgb;
    if (uSoft > 0.0) { vec4 f = texture2D(tSoft, vUv); float a = clamp(texture2D(tSrc, vUv).a, 0.0, 1.0); c = mix(c, f.rgb / max(f.a, 0.002), (1.0 - a) * uSoft * smoothstep(0.0, 0.06, f.a)); }
    c += texture2D(tBloom, vUv).rgb * uBloom;
    c *= 1.0 + uFlash * 5.0; c += vec3(1.0, 0.86, 0.66) * uFlash * 0.35;
    c = aces(c);
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, uSat);
    c = c * uGain + uLift * (1.0 - l) * (1.0 - l);
    vec2 e = (vUv - 0.5) * vec2(min(1.0, uAspect * 1.15), min(1.0, 1.15 / uAspect));
    c *= 1.0 - uVig * smoothstep(0.10, 0.62, dot(e, e) * 1.7);
    c *= uFade;
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * uGrain * 2.0;
    gl_FragColor = vec4(c, 1.0);
  }`;

export const TIERS = [ // pixel ratio cap, msaa, shadow map
  { dpr: 1.0, aa: 2, shadow: 1024, soft: 0 }, { dpr: 1.3, aa: 4, shadow: 1536, soft: 1 }, { dpr: 1.7, aa: 4, shadow: 2048, soft: 1 }, { dpr: 2.2, aa: 4, shadow: 2048, soft: 1 },
];
// Blending for the scenery: the colour as usual, the alpha of the picture untouched (0 = far, to be blurred).
const keep = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const FAR = {
  solid: { ...keep, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor },
  card: { ...keep, transparent: true, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor },
  light: { ...keep, transparent: true, depthWrite: false, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor },
};
/** Light that shines in front of everything: its alpha says how much of it must stay sharp. */
export const NEAR = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };

export class Stage {
  constructor(canvas, { tier = 2, auto = true } = {}) {
    this.canvas = canvas;
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    r.setClearColor(0, 0); // empty = far
    // Every iPhone that runs the game can draw in HDR. Elsewhere, better flat highlights than a black screen.
    this.hdr = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
    this.auto = auto;
    this.tier = tier;
    this.fx = { exposure: 1, bloom: 0.40, vignette: 0.75, grain: 0.012, shift: 0, zoom: 0, sat: 1, fade: 1, flash: 0, soft: 0, center: new THREE.Vector2(0.5, 0.5), lift: new THREE.Color(0, 0, 0), gain: new THREE.Color(1, 1, 1) };
    this.slowT = 0; this.fastT = 0; this.ema = 16;
    const tex = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() });
    this.m = {
      bright: pass({ tSrc: tex(), uTexel: v2() }, BRIGHT), down: pass({ tSrc: tex(), uTexel: v2() }, DOWN), up: pass({ tSrc: tex(), tAdd: tex(), uTexel: v2(), uK: { value: 0.9 } }, UP),
      gather: pass({ tSrc: tex(), uTexel: v2() }, GATHER), lens: pass({ tSrc: tex(), uTexel: v2(), uK: { value: 3 } }, LENS),
      final: pass({ tSrc: tex(), tBloom: tex(), tSoft: tex(), uSoft: { value: 0 }, uBloom: { value: 0 }, uExp: { value: 1 }, uVig: { value: 0 }, uGrain: { value: 0 }, uShift: { value: 0 }, uZoom: { value: 0 }, uTime: { value: 0 }, uSat: { value: 1 }, uFade: { value: 1 }, uFlash: { value: 0 }, uAspect: { value: 1 }, uCenter: v2(), uLift: { value: new THREE.Color() }, uGain: { value: new THREE.Color(1, 1, 1) } }, FINAL),
    };
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.resize(true); });
    this.onresize = null;
    this.resize(true);
  }

  resize(force) {
    const w = Math.max(1, this.canvas.clientWidth || innerWidth), h = Math.max(1, this.canvas.clientHeight || innerHeight), T = TIERS[this.tier];
    const k = Math.min(window.devicePixelRatio || 1, T.dpr), W = Math.round(w * k), H = Math.round(h * k);
    if (!force && W === this.W && H === this.H) return;
    Object.assign(this, { w, h, W, H });
    this.r.setPixelRatio(1);
    this.r.setSize(W, H, false);
    for (const t of this.rt || []) t.dispose();
    const half = this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, o = { type: half, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(W, H, { type: half, samples: T.aa });
    this.mips = [4, 8, 16, 32].map((d) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W / d)), Math.max(2, Math.round(H / d)), o));
    this.ups = [4, 8, 16].map((d) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W / d)), Math.max(2, Math.round(H / d)), o));
    this.softs = T.soft ? [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W / 4)), Math.max(2, Math.round(H / 4)), o)) : [];
    this.rt = [this.main, ...this.mips, ...this.ups, ...this.softs];
    if (this.onresize) this.onresize(w, h);
  }
  get aspect() { return this.w / this.h; }

  blit(mat, target) { quad.material = mat; this.r.setRenderTarget(target); this.r.render(quad, flat); }

  render(scene, camera, t = 0) {
    if (this.lost) return;
    const { r, m, fx } = this;
    r.info.reset();
    r.setRenderTarget(this.main);
    r.render(scene, camera);
    let src = this.main;
    this.mips.forEach((d, i) => {
      const p = i ? m.down : m.bright;
      p.uniforms.tSrc.value = src.texture;
      p.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.blit(p, d);
      src = d;
    });
    for (let i = 2; i >= 0; i--) {
      m.up.uniforms.tSrc.value = src.texture;
      m.up.uniforms.tAdd.value = this.mips[i].texture;
      m.up.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.blit(m.up, this.ups[i]);
      src = this.ups[i];
    }
    const u = m.final.uniforms, soft = this.softs.length ? fx.soft : 0;
    if (soft > 0.01) {
      const [a, b] = this.softs; m.gather.uniforms.tSrc.value = this.main.texture; m.gather.uniforms.uTexel.value.set(1 / this.W, 1 / this.H); this.blit(m.gather, a);
      m.lens.uniforms.tSrc.value = a.texture; m.lens.uniforms.uTexel.value.set(1 / a.width, 1 / a.height); m.lens.uniforms.uK.value = Math.max(a.width, a.height) * 0.0062 * soft; this.blit(m.lens, b);
      u.tSoft.value = b.texture;
    }
    u.uSoft.value = soft > 0.01 ? Math.min(1, soft * 3) : 0;
    u.tSrc.value = this.main.texture; u.tBloom.value = src.texture;
    u.uBloom.value = fx.bloom; u.uExp.value = fx.exposure; u.uVig.value = fx.vignette; u.uGrain.value = fx.grain; u.uShift.value = fx.shift; u.uZoom.value = fx.zoom; u.uTime.value = t % 100;
    u.uSat.value = fx.sat; u.uFade.value = fx.fade; u.uFlash.value = fx.flash; u.uAspect.value = this.aspect; u.uCenter.value.copy(fx.center); u.uLift.value.copy(fx.lift); u.uGain.value.copy(fx.gain);
    this.blit(m.final, null);
  }

  /** Notes how long the last frame of a fight took: half a minute of them is kept. */
  note(ms) { if (ms > 250) return; const L = (this.log ??= { t: new Float32Array(1800), n: 0 }); L.t[L.n++ % 1800] = ms; }
  /** What this device really does: frames a second on average and in the worst moments (1 in 50), or null before the first fight. */
  get pulse() {
    const L = this.log, n = L ? Math.min(L.n, 1800) : 0; if (n < 120) return null;
    const t = L.t.slice(0, n).sort(), sum = t.reduce((a, b) => a + b, 0);
    return { fps: Math.round((n * 1000) / sum), low: Math.round(1000 / t[Math.floor(n * 0.98)]), tier: this.tier, w: this.W, h: this.H };
  }

  /** Lowers or raises the quality tier from the measured frame time. */
  pace(ms) {
    if (!this.auto || ms > 250) return;
    this.ema += (ms - this.ema) * 0.05;
    const go = (tier) => { this.tier = tier; this.slowT = this.fastT = 0; this.ema = 16; this.resize(true); };
    // Low Power Mode holds the browser at 30 frames: a lower tier changes nothing there, so the
    // picture gets its quality back once. If it is really too slow, 37 ms sends it down for good.
    const slow = this.capped ? 37 : 21, held = this.ema > 31 && this.ema < 36;
    this.slowT = this.ema > slow ? this.slowT + ms : 0;
    this.fastT = this.ema < 17.4 ? this.fastT + ms : 0;
    if (this.slowT > 1500 && this.tier > 0) { this.from ??= this.tier; go((this.ceil = this.tier - 1)); } else if (this.slowT > 2500 && held && this.from && !this.capped) { this.capped = true; go(this.from); } else if (this.fastT > 12000 && this.tier < 2 && this.tier < (this.ceil ?? 9)) go(this.tier + 1);
  }
}
