// Frames what a picture is about inside the part of the screen that the words leave free, whatever its shape: the lens is shifted
// (as with a view camera), so the perspective stays that of a camera aimed straight at the subject.
/** shot: { at: [x,y,z] camera, to: [x,y,z] middle of the subject, tall, wide: metres round it that must be seen, most: widest lens allowed (degrees) }.
 *  free: [x0, y0, x1, y1] in fractions of the screen from its top left. Returns { fov, x, y }: the lens of the whole screen (degrees, up and down) and its shift. */
export function lens({ at, to, tall = 2, wide = 1.2, most = 74 }, free, aspect) {
  const d = Math.max(0.2, Math.hypot(at[0] - to[0], at[1] - to[1], at[2] - to[2])), w = Math.max(0.08, free[2] - free[0]), h = Math.max(0.08, free[3] - free[1]);
  const t = Math.min(Math.tan((most * Math.PI) / 360), Math.max(tall / (2 * d * h), wide / (2 * d * aspect * w)));
  const over = Math.max(0, tall / (2 * d * t) - h); // no lens is wide enough: the feet go out of the picture, not the head
  return { fov: (Math.atan(t) * 360) / Math.PI, x: free[0] + free[2] - 1, y: 1 - free[1] - free[3] - over };
}
/** Puts the shift on a camera of three.js. x, y: where the middle goes, from -1 (left, bottom) to 1. */
export function shift(cam, x, y) { const a = cam.aspect; cam.setViewOffset(a, 1, (-x * a) / 2, y / 2, a, 1); } // three.js takes the shape of the picture from the first two numbers
