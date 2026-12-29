// Renderer, HDR post effects (bloom, impact blur, grade, grain) and the picture that follows the pace of the device.
import * as THREE from 'three';
import { Pacer } from './pacer.js';
import { Extras, LEAST } from './quality.js';
import { tent } from './shade.js';

THREE.ShaderChunk.shadowmap_pars_fragment = tent(THREE.ShaderChunk.shadowmap_pars_fragment); // before the first material is made
// The shadow map goes to its function where all the points go together: inside «directLight.visible && …» the old card of the Android emulator takes the number of the map from a point that is waiting, that is from whatever is in memory (ground.js tells the story). Where a light is not visible its colour is already nothing.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll('( directLight.visible && receiveShadow )', 'receiveShadow');

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const flat = new THREE.Camera();
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });

// The scene is drawn in the lower left part of its target, as large as the device can afford (uScale): what reads it stays inside (uMax).
const BRIGHT = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel, uScale, uMax;
  vec3 tap(vec2 o){ vec3 c = min(texture2D(tSrc, min(vUv * uScale + o * uTexel, uMax)).rgb, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(0.85, 1.9, l); }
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
const GATHER = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel, uScale, uMax;
  void main(){ vec4 s = vec4(0.0); for (int i = 0; i < 4; i++) { vec4 c = texture2D(tSrc, min(vUv * uScale + vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0) * uTexel, uMax)); float w = 1.0 - clamp(c.a, 0.0, 1.0); s += vec4(min(c.rgb, vec3(24.0)) * w, w); } gl_FragColor = s * 0.25; }`;
const LENS = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uK;
  void main(){ vec4 s = texture2D(tSrc, vUv); for (int i = 1; i < 19; i++) { float f = float(i), r = sqrt(f / 18.0) * uK, a = f * 2.39996; s += texture2D(tSrc, vUv + vec2(cos(a), sin(a)) * r * uTexel); } gl_FragColor = s / 19.0; }`;
// The finished picture has more points than the scene: it is enlarged here, and what the enlargement blurs is drawn sharp again
// (the difference from the four neighbours, never beyond the lightest and the darkest of them: no halo).
export const FINAL = `varying vec2 vUv; uniform sampler2D tSrc, tBloom, tSoft; uniform float uSoft; uniform float uBloom, uExp, uVig, uGrain, uShift, uZoom, uTime, uSat, uFade, uAspect, uFlash, uSharp, uEdge; uniform vec2 uCenter, uScale, uMax, uTexel; uniform vec3 uLift, uGain;
  vec4 src(vec2 u){ return texture2D(tSrc, min(u * uScale, uMax)); }
  vec3 soften(vec3 c){ return c / (1.0 + max(c.r, max(c.g, c.b))); }
  vec3 rrt(vec3 v){ return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
  vec3 aces(vec3 c){ const mat3 I = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
    const mat3 O = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    return clamp(O * rrt(I * (c * uExp / 0.6)), 0.0, 1.0); }
  float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){
    vec2 d = vUv - uCenter; vec4 here = src(vUv); vec3 c = here.rgb;
    #ifndef LEAST
    float far = length(d * vec2(min(1.0, uAspect), min(1.0, 1.0 / uAspect))), smear = uZoom * (1.0 - smoothstep(0.35, 0.60, far)) * smoothstep(-0.26, -0.10, d.y); // from the point of impact outwards, and never over the canvas and the shoes
    if (smear < 0.012) {
      float split = uShift * dot(d, d) * 4.0 * smoothstep(-0.26, -0.10, d.y) * (1.0 - clamp(here.a, 0.0, 1.0)); // the coloured fringe of a hit: only on what is far behind, or shoes, ropes and letters would fall apart into bands of colour
      if (split > 0.0005) {
        vec2 o = d * split;
        c = vec3(src(vUv - o).r, here.g, src(vUv + o).b);
      } else if (uSharp > 0.0) {
        vec3 m = soften(c), n = soften(src(vUv + vec2(0.0, uTexel.y)).rgb), s = soften(src(vUv - vec2(0.0, uTexel.y)).rgb), e = soften(src(vUv + vec2(uTexel.x, 0.0)).rgb), w = soften(src(vUv - vec2(uTexel.x, 0.0)).rgb);
        const vec3 LU = vec3(0.3, 0.6, 0.1); float ln = dot(n, LU), ls = dot(s, LU), le = dot(e, LU), lw = dot(w, LU), lm = dot(m, LU);
        float edge = uEdge * clamp(here.a, 0.0, 1.0) * smoothstep(0.12, 0.28, max(max(max(ln, ls), max(le, lw)), lm) - min(min(min(ln, ls), min(le, lw)), lm));
        vec3 k = clamp(m + (4.0 * m - n - s - e - w) * uSharp, min(m, min(min(n, s), min(e, w))), max(m, max(max(n, s), max(e, w))));
        if (edge > 0.0) { // a rope against a lamp, a shoulder against the canvas: its steps are smoothed along the edge, never across it
          vec2 t = normalize(vec2(ls - ln, le - lw) + 1e-5) * uTexel; vec3 q = soften(src(vUv + t * 1.1).rgb) + soften(src(vUv - t * 1.1).rgb), z = soften(src(vUv + t * 2.3).rgb) + soften(src(vUv - t * 2.3).rgb);
          k = mix(k, m * 0.28 + q * 0.22 + z * 0.14, edge);
        }
        m = k;
        c = m / max(1.0 - max(m.r, max(m.g, m.b)), 0.002);
      }
    }
    if (smear > 0.001) {
      vec3 z = vec3(0.0); float j = hash(gl_FragCoord.xy + uTime);
      for (int i = 0; i < 8; i++) z += min(src(uCenter + d * (1.0 - smear * (float(i) + j) / 8.0)).rgb, vec3(6.0)); // a lamp is not dragged across the picture
      c = mix(c, z / 8.0, smoothstep(0.001, 0.012, smear));
    }
    if (uSoft > 0.0) { vec4 f = texture2D(tSoft, vUv); float a = clamp(here.a, 0.0, 1.0); c = mix(c, f.rgb / max(f.a, 0.002), (1.0 - a) * uSoft * smoothstep(0.0, 0.06, f.a)); }
    c += texture2D(tBloom, vUv).rgb * uBloom;
    #endif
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

export const TIERS = [ // points of the scene and of the finished picture for each point of the page (no more than the screen has), msaa, shadow map, blur behind the ring, sharpening
  { dpr: 1.0, out: 1.0, aa: 2, shadow: 1024, soft: 0, sharp: 0 }, { dpr: 1.3, out: 1.8, aa: 4, shadow: 1536, soft: 1, sharp: 1 }, { dpr: 1.7, out: 2.4, aa: 4, shadow: 2048, soft: 1, sharp: 1 }, { dpr: 2.2, out: 3.0, aa: 4, shadow: 2048, soft: 1, sharp: 1 },
];
/** «Minima», under all of them: what is drawn when the lightest of them has fallen too (falls.js), or for whoever asks for it. No map of the shadows and no shader that reads one, one sample for each point, a target of half the weight, and one pass after the scene and not eight; when it is late it gives up more points than tier 0 may. */
const SPARE = { dpr: 1.0, out: 1.0, aa: 0, soft: 0, sharp: 0 }, FEWEST = 185000;
const ratios = () => TIERS.map((T) => Math.min(window.devicePixelRatio || 1, T.dpr));
// Blending for the scenery: the colour as usual; the alpha of the picture says what is far (0, to be blurred). What is solid is drawn from near to far
// and writes that 0 where it stands (see ORDER in quality.js); what is laid over it leaves the alpha that is there.
const keep = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const FAR = {
  solid: { ...keep, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor },
  card: { ...keep, transparent: true, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor },
  light: { ...keep, transparent: true, depthWrite: false, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor },
};
/** For one picture under a poster: everything in the scene is drawn, also what shows only later, so that its shaders, textures and buffers
 *  are made now and not while the boxers move. Lights stay as they are: the shaders are made for them. Returns what puts everything back. */
export function reveal(scene) {
  const was = [];
  scene.traverse((o) => { if (o.isLight) return; was.push(o, o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; });
  return () => { for (let i = 0; i < was.length; i += 3) { was[i].visible = was[i + 1]; was[i].frustumCulled = was[i + 2]; } };
}
/** Takes back from the card the pictures of what has just left the screen: during a fight the hall of the menu and who is in it are still worth fifty megabytes. They stay in the page, and go to the card again by themselves the day they are drawn: only for a phone that needs the room more than
 *  that moment (Stage.lean). What the card itself has drawn stays: nobody could give it back. */
export function letGo(root) {
  const put = (t) => { if (t?.isTexture && !t.isRenderTargetTexture) t.dispose(); };
  root.traverse((o) => { for (const m of [o.material].flat()) if (m) { Object.values(m).forEach(put); for (const s of [m.uniforms, m.userData?.u]) for (const u of Object.values(s || {})) [u?.value].flat().forEach(put); } });
}
/** Light that shines in front of everything: its alpha says how much of it must stay sharp. */
export const NEAR = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };

export class Stage {
  constructor(canvas, { tier = 2, auto = true, top = TIERS.length - 1, memo = null, rate = 0, lean = false } = {}) {
    this.canvas = canvas; this.lean = lean; this.least = LEAST.on = tier < 0; // lean: see letGo()
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, depth: false, powerPreference: 'high-performance' })); // the scene has its own depth: the page's canvas needs none
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = !this.least;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    r.setClearColor(0, 0); // empty = far
    // Every iPhone that runs the game can draw in HDR. Elsewhere, better flat highlights than a black screen.
    this.hdr = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
    this.pacer = new Pacer(ratios(), { tier: Math.max(0, tier), auto, top: Math.max(0, top), memo, rate }); this.extras = new Extras();
    this.fx = { edge: 1, exposure: 1, bloom: 0.40, vignette: 0.75, grain: 0.012, shift: 0, zoom: 0, sat: 1, fade: 1, flash: 0, soft: 0, center: new THREE.Vector2(0.5, 0.5), lift: new THREE.Color(0, 0, 0), gain: new THREE.Color(1, 1, 1) };
    const tex = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() }), part = () => ({ uScale: { value: new THREE.Vector2(1, 1) }, uMax: { value: new THREE.Vector2(1, 1) } });
    this.m = {
      bright: pass({ tSrc: tex(), uTexel: v2(), ...part() }, BRIGHT), down: pass({ tSrc: tex(), uTexel: v2() }, DOWN), up: pass({ tSrc: tex(), tAdd: tex(), uTexel: v2(), uK: { value: 0.9 } }, UP),
      gather: pass({ tSrc: tex(), uTexel: v2(), ...part() }, GATHER), lens: pass({ tSrc: tex(), uTexel: v2(), uK: { value: 3 } }, LENS),
      final: pass({ tSrc: tex(), tBloom: tex(), tSoft: tex(), uSoft: { value: 0 }, uBloom: { value: 0 }, uExp: { value: 1 }, uVig: { value: 0 }, uGrain: { value: 0 }, uShift: { value: 0 }, uZoom: { value: 0 }, uEdge: { value: 0 }, uTime: { value: 0 }, uSat: { value: 1 }, uFade: { value: 1 }, uFlash: { value: 0 }, uAspect: { value: 1 }, uCenter: v2(), uLift: { value: new THREE.Color() }, uGain: { value: new THREE.Color(1, 1, 1) }, uSharp: { value: 0 }, uTexel: v2(), ...part() }, FINAL),
    };
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.resize(true); });
    this.onresize = null;
    this.resize(true);
  }

  get tier() { return this.pacer.tier; }
  /** The level this device holds when it is cool. What is put together once and stays (the halls, the globe, who stands in the menus) is made for this one, and not for the lighter one that a hot phone draws (heat.js). */
  get own() { return this.pacer.held?.tier ?? this.pacer.tier; }
  get auto() { return this.pacer.auto; }
  set auto(on) { this.pacer.auto = !!on; }
  /** What is being drawn: a tier, or -1 for the least picture. */
  get pic() { return this.least ? -1 : this.tier; }
  /** A picture chosen by hand, or left to the device (auto), which goes no further than top. */
  choose(tier, auto, top = TIERS.length - 1) { const P = this.pacer, most = Math.max(0, top); if (tier < 0 !== !!this.least) { this.least = LEAST.on = tier < 0; this.r.shadowMap.enabled = !this.least; } if (P.top !== most) { P.top = most; P.first = Math.max(0, tier); } P.set(Math.max(0, tier), auto); this.resize(true); }

  /** Whether the stage has been made anew: then the canvas is empty (bare) until the next picture. */
  resize(force) {
    const w = Math.max(1, this.canvas.clientWidth || innerWidth), h = Math.max(1, this.canvas.clientHeight || innerHeight), T = this.least ? SPARE : TIERS[this.tier], P = this.pacer, dpr = window.devicePixelRatio || 1;
    P.ratio = ratios(); P.min = Math.min(0.7, Math.max(0.5, Math.sqrt(900000 / (w * h * P.ratio[0] ** 2)))); // a very large window may give up more points
    P.floor = Math.min(P.ratio[0], Math.sqrt((this.least ? FEWEST : 335000) / (w * h))); P.scale = Math.max(P.scale, P.lowest); // ...and a phone never fewer than its lightest setting draws: a point for each point of the page
    const k = P.ratio[this.tier], W = Math.round(w * k), H = Math.round(h * k), o = Math.max(k, Math.min(dpr, T.out)), OW = Math.round(w * o), OH = Math.round(h * o);
    this.w = w; this.h = h; if (!force && W === this.W && H === this.H && OW === this.OW && OH === this.OH) return false; // a page made larger by hand on a computer has another size and the same points: whoever puts a name over the picture asks for the size
    Object.assign(this, { W, H, OW, OH, sw: 0, sh: 0, bare: true });
    this.r.setPixelRatio(1);
    this.r.setSize(OW, OH, false);
    for (const t of this.rt || []) t.dispose();
    const half = this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, opt = { type: half, depthBuffer: false };
    // Nothing reads the depth of the scene once it is drawn: it is neither resolved nor kept, which spares the memory of a phone.
    this.main = new THREE.WebGLRenderTarget(W, H, { type: half, samples: T.aa, resolveDepthBuffer: false, storeMultisampledDepthBuffer: false, ...(this.least && this.slim()) });
    this.mips = this.least ? [] : [4, 8, 16, 32].map((d) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W / d)), Math.max(2, Math.round(H / d)), opt));
    this.ups = this.least ? [] : [4, 8, 16].map((d) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W / d)), Math.max(2, Math.round(H / d)), opt));
    this.softs = T.soft ? [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W / 4)), Math.max(2, Math.round(H / 4)), opt)) : [];
    this.rt = [this.main, ...this.mips, ...this.ups, ...this.softs];
    this.zoom();
    if (this.onresize) this.onresize(w, h); return true;
  }
  /** Colours brighter than white in four bytes and not eight: nothing of the least picture reads how near a point is, which is what the other ones keep in the alpha. A card that cannot draw in them says so here, once, and has the target of always. */
  slim() {
    if (this.thin === undefined) {
      const { r } = this, to = { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type }; this.thin = null;
      if (r.extensions.has('EXT_color_buffer_float')) { const t = new THREE.WebGLRenderTarget(4, 4, to), g = r.getContext(), was = r.getRenderTarget(); r.setRenderTarget(t); if (g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE) this.thin = to; r.setRenderTarget(was); t.dispose(); }
    }
    return this.thin;
  }
  get aspect() { return this.w / this.h; }
  /** The part of the scene's target that is really drawn. It follows the pace of the device and nothing is rebuilt for it. */
  zoom() {
    const s = this.pacer.scale, sw = Math.max(2, Math.round(this.W * s)), sh = Math.max(2, Math.round(this.H * s)); if (sw === this.sw && sh === this.sh) return;
    this.sw = sw; this.sh = sh; this.main.viewport.set(0, 0, sw, sh); this.main.scissor.set(0, 0, sw, sh); this.main.scissorTest = sw < this.W || sh < this.H;
    for (const k of ['bright', 'gather', 'final']) { const u = this.m[k].uniforms; u.uScale.value.set(sw / this.W, sh / this.H); u.uMax.value.set((sw - 0.5) / this.W, (sh - 0.5) / this.H); }
  }

  blit(mat, target) { quad.material = mat; this.r.setRenderTarget(target); this.r.render(quad, flat); }

  render(scene, camera, t = 0) {
    if (this.lost) return;
    const { r, m, fx } = this;
    r.info.reset(); this.extras.step(this.pacer); this.zoom();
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
    for (let i = this.ups.length - 1; i >= 0; i--) {
      m.up.uniforms.tSrc.value = src.texture;
      m.up.uniforms.tAdd.value = this.mips[i].texture;
      m.up.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.blit(m.up, this.ups[i]);
      src = this.ups[i];
    }
    if (m.final.defines.LEAST !== (this.least ? 1 : undefined)) { m.final.defines = this.least ? { LEAST: 1 } : {}; m.final.needsUpdate = true; }
    const u = m.final.uniforms, soft = this.softs.length ? fx.soft : 0;
    if (soft > 0.01) {
      const [a, b] = this.softs; m.gather.uniforms.tSrc.value = this.main.texture; m.gather.uniforms.uTexel.value.set(1 / this.W, 1 / this.H); this.blit(m.gather, a);
      m.lens.uniforms.tSrc.value = a.texture; m.lens.uniforms.uTexel.value.set(1 / a.width, 1 / a.height); m.lens.uniforms.uK.value = Math.max(a.width, a.height) * 0.0062 * soft; this.blit(m.lens, b);
      u.tSoft.value = b.texture;
    }
    u.uSoft.value = soft > 0.01 ? Math.min(1, soft * 3) : 0;
    const grow = this.OW / this.sw; u.uSharp.value = this.least ? 0 : TIERS[this.tier].sharp * (0.16 + 0.26 * Math.min(1, Math.max(0, (grow - 1) / 0.8))); u.uEdge.value = TIERS[this.tier].sharp * this.fx.edge; u.uTexel.value.set(1 / this.sw, 1 / this.sh);
    u.tSrc.value = this.main.texture; u.tBloom.value = src.texture;
    u.uBloom.value = fx.bloom; u.uExp.value = fx.exposure; u.uVig.value = fx.vignette; u.uGrain.value = fx.grain; u.uShift.value = fx.shift; u.uZoom.value = fx.zoom; u.uTime.value = t % 100;
    u.uSat.value = fx.sat; u.uFade.value = fx.fade; u.uFlash.value = fx.flash; u.uAspect.value = this.aspect; u.uCenter.value.copy(fx.center); u.uLift.value.copy(fx.lift); u.uGain.value.copy(fx.gain);
    this.blit(m.final, null); this.bare = false;
  }

  /** Notes how long the last frame of a fight took: half a minute of them is kept. work: the ms the game itself spent on it; held: a finger was on the glass;
   *  scene: nobody was playing (the corner, a count, a replay); events, input: the signals of the fingers since the picture before, and the ms spent on them. */
  note(ms, { work = 0, held = false, scene = false, events = 0, input = 0, page = 0 } = {}) {
    const P = this.pacer, L = (this.log ??= { t: new Float32Array(1800), w: new Float32Array(1800), pg: new Float32Array(1800), latePage: 0, n: 0, late: 0, jolts: 0, worst: 0, stops: 0, beats: [0, 0, 0], by: { free: [0, 0, 0, 0, 0], held: [0, 0, 0, 0, 0], scene: [0, 0, 0, 0, 0] }, lateN: 0, lateWork: 0, tried: P.tried, undone: P.undone, evens: P.evens, light: 0, hot: 0, ms: 0 });
    if (ms > 250) { L.stops++; return; } // a stop that long is the game left for another app, not a picture
    const i = L.n++ % 1800; L.t[i] = ms; L.w[i] = work; L.pg[i] = page; if (ms > P.gap * 1.5) { L.late++; L.lateN++; L.lateWork += work; L.latePage += page; } if (ms > 50) L.jolts++; if (ms > L.worst) L.worst = ms;
    L.beats[Math.min(2, Math.max(0, Math.round(ms / P.gap) - 1))]++; L.ms += ms; if (P.eased) L.hot += ms; else if (P.load < P.ratio[P.first ?? P.tier] - 1e-3) L.light += ms; // hot: lighter because of the phone (heat.js), not because pictures were late
    const B = L.by[scene ? 'scene' : held ? 'held' : 'free']; B[0]++; B[1] += ms; B[2] += work; B[3] += events; B[4] += input;
  }
  /** What this device really does: frames a second on average and in the worst moments (1 in 50), or null before the first fight. */
  get pulse() {
    const L = this.log, n = L ? Math.min(L.n, 1800) : 0; if (n < 120) return null;
    const t = L.t.slice(0, n).sort(), sum = t.reduce((a, b) => a + b, 0);
    const P = this.pacer, at = (p) => t[Math.min(n - 1, Math.floor(n * p))], w = L.w.slice(0, n).sort(), pg = L.pg.slice(0, n).sort(), part = (B) => (B[0] >= 60 ? { n: B[0], fps: Math.round((B[0] * 1000) / B[1]), work: B[2] / B[0], events: B[3] / B[0], input: B[4] / B[0] } : null);
    return { fps: Math.round((n * 1000) / sum), low: Math.round(1000 / at(0.98)), tier: this.tier, pic: this.pic, w: this.sw, h: this.sh, ow: this.OW, oh: this.OH, hz: Math.round(1000 / P.sync),
      n: L.n, mid: at(0.5), p95: at(0.95), p99: at(0.99), worst: L.worst, late: L.late / L.n, jolts: L.jolts, stops: L.stops, aim: Math.round(1000 / P.gap), scale: P.scale, auto: P.auto, rate: P.rate, dpr: window.devicePixelRatio || 1,
      work: { mid: w[n >> 1], p95: w[Math.min(n - 1, Math.floor(n * 0.95))], late: L.lateN >= 10 ? L.lateWork / L.lateN : -1 }, page: { mid: pg[n >> 1], p95: pg[Math.min(n - 1, Math.floor(n * 0.95))], late: L.lateN >= 10 ? L.latePage / L.lateN : -1 }, gap: P.gap, beats: L.beats.map((b) => b / L.n), by: { free: part(L.by.free), held: part(L.by.held), scene: part(L.by.scene) },
      pace: { tried: P.tried - L.tried, undone: P.undone - L.undone, evens: P.evens - L.evens, verdict: P.verdict, even: P.even, hold: Math.max(0, P.holdT), trial: !!P.trial, light: L.light / Math.max(1, L.ms), hot: L.hot / Math.max(1, L.ms), first: P.first ?? P.tier } };
  }
}
