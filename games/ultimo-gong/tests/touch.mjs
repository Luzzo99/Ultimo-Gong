// A hand that is not a ruler: touches as a glass reports them, made up from how thumbs move. Each hand holds its lower corner of the phone and turns
// around it; it lands a little off, rolls, starts late, goes at an uneven speed, along an arc, stops short or lifts while still going, and springs back.
// Places in pixels, times in milliseconds. The numbers are guesses on the generous side, from what is written about thumbs on phones: they are not
// measures of anybody. Everything comes from rnd(), so a seed is a hand.
import { rest } from '../web/src/thumbs.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;
export const SCREENS = [['small', 320, 568, {}], ['iPhone', 390, 844, { bottom: 34, top: 59 }], ['iPhone lying down', 844, 390, { bottom: 21, left: 59, right: 59 }], ['iPad', 1024, 768, { bottom: 20 }]];
export const HZ = [60, 120];

export function dice(rnd) {
  const n = (m = 0, s = 1) => m + s * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd()), u = (a, b) => a + (b - a) * rnd();
  return { rnd, n, u, ln: (m, s, a = 0, b = 1e9) => clamp(m * Math.exp(n(0, s)), a, b), yes: (p) => rnd() < p };
}
/** From rest to rest: how much of the way is done at a share of the time. skew: under 1 it starts in a hurry. */
const ease = (x, skew) => { x = clamp(x, 0, 1) ** skew; return x * x * x * (10 - 15 * x + 6 * x * x); };

/**
 * One touch. what: tap, slow (a tap without hurry), in, up, down, out, swing (away and back), walk, rest (it only rests there), drift (it slides without wanting to), guard (kept down), step (guard, then the feet).
 * hand: L or R; from: where it was aimed at, or where that thumb rests; spread: how badly; rough: how many degrees it goes off. Returns { id, ev: [[ms, 'down' | 'move' | 'up', x, y]], go: when the thumb starts to move, end: when it lifts }.
 */
export function touch(what, hand, [, w, h, inset], D, { id = 1, t0 = 0, hz = 60, from = null, spread = 14, rough = 8 } = {}) {
  const { n, u, ln, yes } = D, s = hand === 'L' ? 1 : -1, at = from || rest(w, h, inset)[hand === 'L' ? 'left' : 'right'], side = (x) => (hand === 'L' ? clamp(x, 6, w * 0.46) : clamp(x, w * 0.54, w - 6)); // s: towards the middle
  const X = side(at.x + n(0, spread)), Y = clamp(at.y + n(0, spread), h * 0.3, h - 10), P = { x: hand === 'L' ? n(-12, 12) : w + n(12, 12), y: h + n(25, 25) }; // the root of the thumb
  const key = [[0, 0, 0]], roll = { a: u(0.1, 0.9) * Math.PI, d: ln(1.6, 0.6, 0, 5) }, dir = { in: 0, up: 90, down: -90, out: 180, swing: 180 }[what]; let path = () => [0, 0], go = 0, end = 0; // path: from the time since the start of the movement
  const stroke = (deg, len, ms, cut, back) => { // a swipe towards deg, as that hand sees it
    const a = ((deg + n(0, rough)) * Math.PI) / 180, dx = Math.cos(a) * s, dy = -Math.sin(a), rx = X - P.x, ry = Y - P.y, r = Math.hypot(rx, ry) || 1, along = (tx, ty) => (tx * dx + ty * dy >= 0 ? [tx, ty] : [-tx, -ty]), spin = along(-ry / r, rx / r), pull = along(rx / r, ry / r), c = clamp(n(0.30, 0.12), 0, 0.6), e = deg === 90 || deg === -90 ? clamp(n(0.14, 0.08), 0, 0.35) : 0, skew = u(0.75, 1.1), sign = Math.sign(spin[0] * -ry + spin[1] * rx) || 1;
    const spot = (q) => { const f = (sign * q) / r, ax = rx * Math.cos(f) - ry * Math.sin(f) - rx, ay = rx * Math.sin(f) + ry * Math.cos(f) - ry; return [(1 - c - e) * dx * q + c * ax + e * pull[0] * q, (1 - c - e) * dy * q + c * ay + e * pull[1] * q]; }; // a part of it is only the thumb that turns, another only the thumb that stretches or folds
    return (t) => { const x = t / ms; let q = len * ease(Math.min(x, cut), skew); if (x > 1 && back) q -= back * ease((x - 1) / 0.35, 1); return spot(q); };
  };
  const swipe = (deg, scale = 1) => {
    const len = clamp(ln(86, 0.32, 40, 190) * scale, 36, h * 0.42), ms = clamp(ln(135, 0.33, 60, 300) * Math.sqrt(len / 86), 55, 340), loose = yes(0.5), cut = loose ? u(0.72, 1) : 1; go = yes(0.4) ? u(0, 8) : ln(28, 0.6, 3, 105); // half of them lift while the thumb is still going
    const f = stroke(deg, len, ms, cut, loose ? 0 : yes(0.6) ? u(1, 0.10 * len) : 0); end = go + ms * cut + (loose ? u(0, 6) : u(8, 70)); return f;
  };
  if (what === 'tap' || what === 'slow') { end = what === 'tap' ? ln(74, 0.32, 34, 175) : u(200, 480); const a = u(0, TAU), d = ln(3, 0.6, 0, 13); go = end * u(0, 0.7); path = (t) => { const k = ease(t / (end - go), 1); return [Math.cos(a) * d * k, Math.sin(a) * d * k + 0.6 * k]; }; }
  else if (what === 'swing') { const l = ln(38, 0.3, 24, 70), m = u(70, 130), out = stroke(180, l, m, 1, 0), len = l + ln(70, 0.3, 40, 120), ms = u(110, 220), f = stroke(0, len, ms, 1, 0); go = u(0, 40); path = (t) => { const [a, b] = out(Math.min(t, m)), [c, d] = t > m * 0.92 ? f(t - m * 0.92) : [0, 0]; return [a + c, b + d]; }; end = go + m * 0.92 + ms * u(0.8, 1); }
  else if (dir !== undefined) path = swipe(dir);
  else if (what === 'walk' || what === 'step') { go = what === 'step' ? ln(330, 0.35, 170, 900) : ln(240, 0.28, 150, 600); const a = u(0, TAU), l = ln(44, 0.25, 26, 80), m = u(110, 340), b = a + n(0, 0.9), turn = yes(0.4) ? m + u(150, 500) : 1e9; path = (t) => { const k = ease(t / m, 1), g = ease((t - turn) / 200, 1); return [l * (Math.cos(a) * k * (1 - g) + Math.cos(b) * g), l * (Math.sin(a) * k * (1 - g) + Math.sin(b) * g)]; }; end = go + m + u(260, 1100); }
  else { end = what === 'guard' ? u(260, 1200) : u(680, 1800); if (what === 'drift') { const a = u(0, TAU), l = u(12, 40); path = (t) => [(l * Math.cos(a) * t) / end, (l * Math.sin(a) * t) / end]; } } // guard, rest, drift
  const ev = [[t0, 'down', X, Y]], gap = 1000 / hz, tail = u(0, 2.5), noise = () => n(0, 0.45); let px = 0, py = 0;
  for (let t = u(0.2, 1) * gap; t < end; t += gap) { const [x, y] = path(Math.max(0, t - go)), land = Math.min(1, t / 40) * roll.d, off = t > end - 22 ? tail : 0; px = X + x + Math.cos(roll.a) * land + noise(); py = Y + y + Math.sin(roll.a) * land + off + noise(); ev.push([t0 + t, 'move', px, py]); }
  ev.push([t0 + end, 'up', px, py]); return { id, ev, go: t0 + go, end: t0 + end, x: X, y: Y };
}
/** Plays touches on the glass, all together, with a frame every 1000 / hz ms. each(t): once a frame. Times go on from `start`. */
export function play(T, touches, { hz = 60, tail = 420, start = 1000, each = null } = {}) {
  const ev = touches.flatMap((q) => q.ev.map((e) => [...e, q.id])).sort((a, b) => a[0] - b[0]), end = ev.at(-1)[0] + tail; let i = 0;
  for (let t = 0; t <= end; t += 1000 / hz) { while (i < ev.length && ev[i][0] <= t) { const [at, k, x, y, id] = ev[i++]; if (k === 'up') T.up(id, start + at); else T[k](id, x, y, start + at); } T.tick(start + t); if (each) each(start + t); }
}
