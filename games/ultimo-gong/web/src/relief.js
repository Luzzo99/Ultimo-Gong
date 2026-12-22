// The muscles all boxers share: slopes, creases and height, sculpted by tools/build_muscles.py.
// The maps hold the left half of the body; the right half is its mirror image.
let H = null;
const HW = 256, HH = 512;

export async function image(url) { const im = new Image(); im.src = url; await im.decode(); return im; }

/** Pixels of an image, or of one tile of a tall strip of `tiles`. */
export function pixels(im, w, h, tile = 0, tiles = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, (im.naturalHeight / tiles) * tile, im.naturalWidth, im.naturalHeight / tiles, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  c.width = c.height = 0; // iOS keeps canvases around until they shrink
  return d;
}

export async function loadHeight(base) {
  if (H) return;
  const d = pixels(await image(base + 'relief_h.png'), HW, HH);
  H = new Float32Array(HW * HH);
  for (let i = 0; i < H.length; i++) H[i] = (d[i * 4] / 255 - 0.5) * 0.016;
}

/** Height of the relief in metres at a point of the body's own layout. */
export function heightAt(u, v) {
  if (!H) return 0;
  const x = Math.min(HW - 1.001, Math.max(0, Math.abs(u - 0.5) * 2 * HW - 0.5)), y = Math.min(HH - 1.001, Math.max(0, (1 - v) * HH - 0.5));
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, o = j * HW + i;
  return (H[o] * (1 - fx) + H[o + 1] * fx) * (1 - fy) + (H[o + HW] * (1 - fx) + H[o + HW + 1] * fx) * fy;
}
