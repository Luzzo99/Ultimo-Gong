// The face of the player's own boxer, photographed on the phone as the cards of the others were (tools/portrait.html):
// same lamps, same pose, same lens. It is kept on this device only, and taken again when he changes.
import * as THREE from 'three';
import { Fighter } from './fighter.js';
import { onClear } from './skin.js';
import { Animator } from './anim.js';
import { make, POSE } from './poses.js';
import { BOUNCE, EXTRA, TIER } from './quality.js';

const SIZE = 192, KEPT = 'ultimo-gong-face', DRAWN = 2; // the boxers are drawn in another way: an older picture is taken again
const stored = () => { try { return JSON.parse(globalThis.localStorage.getItem(KEPT)); } catch { return null; } };

/** The picture taken last, if it is of this: what it was taken of is told by `mark`. */
export function kept(mark) { const k = stored(); return k && k.mark === mark && k.drawn === DRAWN ? k.url : ''; }
export function keep(mark, url) { try { if (url) globalThis.localStorage.setItem(KEPT, JSON.stringify({ mark, url, drawn: DRAWN })); else globalThis.localStorage.removeItem(KEPT); } catch { /* no room, or no storage: it is taken again */ } }

// The curve of the studio (ACES, as three.js has it) and the colours of a screen.
const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
const screen = (x) => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); };
function grade(r, g, b, exposure) {
  const k = exposure / 0.6, R = r * k, G = g * k, B = b * k;
  const x = fit(0.59719 * R + 0.35458 * G + 0.04823 * B), y = fit(0.07600 * R + 0.90834 * G + 0.01566 * B), z = fit(0.02840 * R + 0.13383 * G + 0.83777 * B);
  return [screen(1.60475 * x - 0.53108 * y - 0.07367 * z), screen(-0.10208 * x + 1.10813 * y - 0.00605 * z), screen(-0.00327 * x - 0.07276 * y + 1.07602 * z)];
}

/** Draws the portrait of body `id` dressed as `look` with the renderer of the game, on a clear ground. A data URL, or '' where it cannot be done. */
export function shoot(R, id, look, south = false) {
  const sc = new THREE.Scene(), env = new THREE.Scene(); env.background = new THREE.Color(0x141416);
  const made = [], pan = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); made.push(m.geometry, m.material); };
  pan(0, 6, 2, 5, 3, 8); pan(6, 2, -2, 1.6, 4, 5); pan(-6, 2, -2, 1.6, 4, 5);
  const gen = new THREE.PMREMGenerator(R), room = gen.fromScene(env, 0.03); sc.environment = room.texture; sc.environmentIntensity = 0.45;
  const key = new THREE.SpotLight(0xfff0dc, 70, 0, 0.6, 0.6, 2), r1 = new THREE.DirectionalLight(0xffffff, 3.4), r2 = new THREE.DirectionalLight(0xffffff, 2.6);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x6a5646, 0.75), key, key.target, r1, r2);
  const half = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'), n = SIZE * 2;
  const target = new THREE.WebGLRenderTarget(n, n, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: 4 }), cam = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  let f = null, url = '';
  const was = R.getRenderTarget(), clear = R.getClearAlpha(), hall = [EXTRA.value, TIER.value, BOUNCE.value.clone()]; // his face does not change with the hall he is photographed in
  try {
    EXTRA.value = 0; TIER.value = 3; BOUNCE.value.setRGB(0, 0, 0);
    f = new Fighter(id, look, { level: 1, hairLayers: 12, shadow: false }); sc.add(f.group); onClear(f.hair);
    const an = new Animator(f, { south, seed: 1 }); an.place(0, 0, 0);
    const P = make(POSE.pose, { pelR: [0, -0.34, 0], spn: [0.03, 0.10, 0], hed: [0.06, 0.22, 0], hanL: [0.13, -0.085, 0.30], hanR: [-0.13, -0.11, 0.20] });
    an.style = { ...an.style, pose: P, bounce: 0, sway: 0 }; an.P.set(P); for (let i = 0; i < 40; i++) an.update(1 / 60, null, null);
    f.set('effort', 0.45); f.set('open', 0); f.set('blink', 0); f.set('pain', 0); f.gaze.x = 0.02; f.gaze.y = 0.16; f.sync();
    const h = f.rig.anchor.head, k = f.rig.scale;
    key.position.set(h.x + 0.62, h.y + 1.75, h.z + 1.75); key.target.position.set(h.x, h.y - 0.1, h.z); r1.position.set(-2.6, h.y + 0.6, -2); r1.target = key.target; r2.position.set(2.8, h.y + 0.4, -2.2); r2.target = key.target;
    cam.position.set(h.x - 0.42, h.y + 0.02, h.z + 2.35 * k); cam.lookAt(h.x, h.y - 0.155 * k, h.z);
    R.setRenderTarget(target); R.setClearAlpha(0); R.clear(); R.render(sc, cam);
    const raw = half ? new Uint16Array(n * n * 4) : new Uint8Array(n * n * 4); R.readRenderTargetPixels(target, 0, 0, n, n, raw);
    const get = half ? (i) => THREE.DataUtils.fromHalfFloat(raw[i]) : (i) => raw[i] / 255;
    const big = document.createElement('canvas'); big.width = big.height = n; const img = big.getContext('2d').createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const s = ((n - 1 - y) * n + x) * 4, o = (y * n + x) * 4, a = Math.min(1, Math.max(0, get(s + 3))); // rows come bottom first
      if (a < 0.004) continue; // edges are mixed with the clear ground: the colour is that of what is there
      const [r, g, b] = grade(get(s) / a, get(s + 1) / a, get(s + 2) / a, 0.66); img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = Math.round(a * 255);
    }
    big.getContext('2d').putImageData(img, 0, 0);
    const out = document.createElement('canvas'); out.width = out.height = SIZE; const c = out.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(big, 0, 0, SIZE, SIZE);
    url = out.toDataURL('image/webp', 0.9); // a phone that cannot write webp writes png
  } catch (e) { console.warn('portrait', e); } finally {
    R.setRenderTarget(was); R.setClearAlpha(clear); EXTRA.value = hall[0]; TIER.value = hall[1]; BOUNCE.value.copy(hall[2]);
    if (f) f.dispose(); target.dispose(); room.dispose(); gen.dispose(); key.dispose(); for (const o of made) o.dispose();
  }
  return url;
}
