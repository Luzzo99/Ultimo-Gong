// The face of the player's own boxer, photographed on the phone as the cards of the others were (tools/portrait.html):
// same lamps, same pose, same lens. From one shot come his face and his poster, cut as build_cards.py cuts the others. They are kept on this device only, and taken again when he changes.
import * as THREE from 'three';
import { Fighter } from './fighter.js';
import { onClear } from './skin.js';
import { Animator } from './anim.js';
import { make, POSE } from './poses.js';
import { BOUNCE, EXTRA, LEAST, SHADE } from './quality.js';

const SHOT = 640, FACE = 192, POSTER = 480, KEPT = 'ultimo-gong-face', DRAWN = 3; // the boxers are drawn in another way: an older picture is taken again
const stored = () => { try { return JSON.parse(globalThis.localStorage.getItem(KEPT)); } catch { return null; } };

/** The pictures taken last, { url, poster }, if they are of this: what they were taken of is told by `mark`. Those taken with the least picture (light) are good only for as long as it lasts. */
export function kept(mark) { const k = stored(); return k && k.mark === mark && k.drawn === DRAWN && k.url && (!k.light || LEAST.on) ? { url: k.url, poster: k.poster || '' } : null; }
export function keep(mark, pics) {
  const put = (o) => { try { globalThis.localStorage.setItem(KEPT, JSON.stringify({ mark, ...o, drawn: DRAWN, ...(LEAST.on && { light: true }) })); return true; } catch { return false; } };
  try { if (!pics || !pics.url || !(put(pics) || put({ url: pics.url }))) globalThis.localStorage.removeItem(KEPT); } catch { /* no storage: they are taken again */ }
}

// The curve of the studio (ACES, as three.js has it) and the colours of a screen.
const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
const screen = (x) => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); };
function grade(r, g, b, exposure) {
  const k = exposure / 0.6, R = r * k, G = g * k, B = b * k;
  const x = fit(0.59719 * R + 0.35458 * G + 0.04823 * B), y = fit(0.07600 * R + 0.90834 * G + 0.01566 * B), z = fit(0.02840 * R + 0.13383 * G + 0.83777 * B);
  return [screen(1.60475 * x - 0.53108 * y - 0.07367 * z), screen(-0.10208 * x + 1.10813 * y - 0.00605 * z), screen(-0.00327 * x - 0.07276 * y + 1.07602 * z)];
}

/** Draws body `id` dressed as `look` with the renderer of the game, on a clear ground. { url, poster }: data URLs, or '' where it cannot be done. */
export function shoot(R, id, look, south = false) {
  const sc = new THREE.Scene(), env = new THREE.Scene(), rgb = (...c) => new THREE.Color(...c); env.background = new THREE.Color(0x141416);
  const made = [], pan = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); made.push(m.geometry, m.material); };
  pan(0, 6, 2, 5, 3, 8); pan(6, 2, -2, 1.6, 4, 5); pan(-6, 2, -2, 1.6, 4, 5);
  const gen = new THREE.PMREMGenerator(R), room = gen.fromScene(env, 0.03); sc.environment = room.texture; sc.environmentIntensity = 0.12;
  const key = new THREE.SpotLight(rgb(1, 0.81, 0.65), 97, 0, 0.6, 0.6, 2), r1 = new THREE.DirectionalLight(rgb(1, 0.50, 0.07), 10), r2 = new THREE.DirectionalLight(rgb(1, 0.03, 0.04), 4.3);
  key.castShadow = true; key.shadow.camera.layers.enable(SHADE); key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012;
  sc.add(new THREE.HemisphereLight(rgb(1, 1, 0.92), rgb(0.44, 0.40, 0.10), 0.35), key, key.target, r1, r2);
  const half = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'), n = SHOT;
  const target = new THREE.WebGLRenderTarget(n, n, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: LEAST.on ? 0 : 4 }), cam = new THREE.PerspectiveCamera(25.2, 1, 0.05, 20), out = { url: '', poster: '' };
  let f = null;
  const was = R.getRenderTarget(), clear = R.getClearAlpha(), hall = [EXTRA.value, BOUNCE.value.clone()]; // his face does not change with the hall he is photographed in
  try {
    EXTRA.value = 0; BOUNCE.value.setRGB(0, 0, 0);
    f = new Fighter(id, look, { level: 1, hairLayers: 12 }); sc.add(f.group); onClear(f.hair); for (const g of Object.values(f.gloves)) g.traverse((o) => { o.castShadow = false; });
    const an = new Animator(f, { south, seed: 1 }); an.place(0, 0, 0);
    const P = make(POSE.pose, { pel: [0.041, 0, 0], pelR: [0.061, -0.34, 0], spn: [0.144, 0.138, 0], hed: [0.10, 0.297, -0.008], hanL: [0.12, -0.116, 0.174], hanR: [-0.12, -0.141, 0.206], dirL: [-0.55, 0.70, 0.35], dirR: [0.55, 0.70, 0.35], polL: [0.55, -0.9, -0.4], polR: [-0.55, -0.9, -0.4] });
    an.style = { ...an.style, pose: P, bounce: 0, sway: 0 }; an.P.set(P); for (let i = 0; i < 40; i++) an.update(1 / 60, null, null);
    f.set('effort', 0.55); f.set('open', 0); f.set('blink', 0.2); f.set('pain', 0); f.gaze.x = 0.03; f.gaze.y = -0.06; f.sync(); f.skinMat.userData.u.uSweat.value = 0.25;
    const h = f.rig.anchor.head, k = f.rig.scale;
    key.position.set(h.x + 1.62, h.y + 1.72, h.z + 1); key.target.position.set(h.x, h.y - 0.1, h.z); r1.position.set(h.x - 4.2, h.y + 1.98, h.z - 1.3); r2.position.set(h.x + 2.97, h.y + 1, h.z - 2.1); r1.target = r2.target = key.target;
    cam.position.set(h.x - 0.26, h.y - 0.365, h.z + 2.35 * k); cam.lookAt(h.x, h.y - 0.285 * k - 0.05, h.z);
    R.setRenderTarget(target); R.setClearAlpha(0); R.clear(); R.render(sc, cam);
    const raw = half ? new Uint16Array(n * n * 4) : new Uint8Array(n * n * 4); R.readRenderTargetPixels(target, 0, 0, n, n, raw);
    const get = half ? (i) => THREE.DataUtils.fromHalfFloat(raw[i]) : (i) => raw[i] / 255, wide = new Uint16Array(n);
    const big = document.createElement('canvas'); big.width = big.height = n; const img = big.getContext('2d').createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const s = ((n - 1 - y) * n + x) * 4, o = (y * n + x) * 4, a = Math.min(1, Math.max(0, get(s + 3))); // rows come bottom first
      if (a < 0.004) continue; // edges are mixed with the clear ground: the colour is that of what is there
      const [r, g, b] = grade(get(s) / a, get(s + 1) / a, get(s + 2) / a, 0.56); img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = Math.round(a * 255); if (a > 0.5) wide[y]++;
    }
    big.getContext('2d').putImageData(img, 0, 0);
    // The head as it hangs, not a lock of hair that stands up; and the middle of it.
    const px = n / 960, top = Math.max(0, wide.findIndex((v) => v > 0)), head = Math.max(0, wide.findIndex((v) => v >= 24 * px)), row = Math.min(n - 1, top + Math.round(60 * px)); let sum = 0, m = 0; for (let x = 0; x < n; x++) if (img.data[(row * n + x) * 4 + 3] > 128) { sum += x; m++; }
    const cut = (w, x, y, q) => { const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, x, y, q, q, 0, 0, w, w); return c.toDataURL('image/webp', 0.88); }; // a phone that cannot write webp writes png
    out.url = cut(FACE, (m ? sum / m : n / 2) - 175 * px, head - 40 * px, 350 * px); out.poster = cut(POSTER, 0, Math.max(0, top - 26 * px), n);
  } catch (e) { console.warn('portrait', e); } finally {
    R.setRenderTarget(was); R.setClearAlpha(clear); EXTRA.value = hall[0]; BOUNCE.value.copy(hall[1]);
    if (f) f.dispose(); target.dispose(); room.dispose(); gen.dispose(); key.dispose(); for (const o of made) o.dispose();
  }
  return out;
}
