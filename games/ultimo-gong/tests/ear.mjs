// What can be said of a sound without having ears: how it is made, how loud it is, what of it stays in the ear, what comes out of the speaker of a phone. For sound.test.mjs and calls.test.mjs.
import './three.mjs';
globalThis.window ||= globalThis; const { level } = await import('../web/src/audio.js');

/** As prepare() makes it, all in one go. */
export const cook = (j) => { let r = j.f(); if (typeof r.next === 'function') { let q; while (!(q = r.next()).done); r = q.value; } return r.from === undefined ? level(r, j.peak) : r; };
/** The strongest stretch of so many seconds. */
const swell = ({ a, sr }, sec) => { const n = Math.min(a.length, Math.round(sr * sec)); let e = 0, m = 0; for (let i = 0; i < a.length; i++) { e += a[i] ** 2 - (i >= n ? a[i - n] ** 2 : 0); m = Math.max(m, e); } return Math.sqrt(m / n); };
/** The loudest twentieth of a second: what an ear calls loud. */
export const loud = (o) => swell(o, 1 / 20);
/** What an ear holds of a blow: how strong it is in eight bands, every 12 ms of its first quarter of a second, in dB. */
const BANDS = [60, 150, 300, 550, 900, 1500, 2500, 4200, 8000];
export const print = ({ a, sr }) => Array.from({ length: 20 }, (_, f) => Array.from({ length: 8 }, (_, b) => { let n = 0; for (let q = 0; q < 6; q++) { const hz = BANDS[b] + ((BANDS[b + 1] - BANDS[b]) * (q + 0.5)) / 6, k = (2 * Math.PI * hz) / sr, at = f * Math.round(sr * 0.012); let x = 0, y = 0; for (let i = 0; i < 1024; i++) { const s = (a[at + i] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 1024)); x += s * Math.cos(k * i); y += s * Math.sin(k * i); } n += (x * x + y * y) / 1024 ** 2; } return Math.max(-60, 10 * Math.log10((n * (BANDS[b + 1] - BANDS[b])) / 600 + 1e-12)); }));
/** How far apart two of them are, in dB: what is loud counts more. */
export const apart = (p, q) => { let s = 0, m = 0; p.forEach((row, f) => row.forEach((x, b) => { const y = q[f][b], w = Math.max(0, Math.max(x, y) + 55); s += w * (x - y) ** 2; m += w; })); return Math.sqrt(s / m); };
/** One stage of a filter: b over a, as every book writes it. */
const stage = (a, [b0, b1, b2], [a1, a2]) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return Float64Array.from(a, (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }); };
/** Out of the speaker of a phone: nothing under fc, 24 dB less for every octave. */
export const phone = ({ a, sr }, fc = 300) => { for (const q of [0.5412, 1.3066]) { const w = (2 * Math.PI * fc) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), n = 1 + al; a = stage(a, [(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n], [(-2 * c) / n, (1 - al) / n]); } return { a, sr }; };
/** How loud it is for the radio and the television (ITU-R BS.1770: what an ear hears less counts less), in dB: the loudest stretch of so many seconds. */
export const lufs = ({ a, sr }, sec = 0.05) => {
  const k = Math.tan((Math.PI * 1681.974450955533) / sr), q = 0.7071752369554196, V = 10 ** (3.999843853973347 / 20), W = V ** 0.4996667741545416, n = 1 + k / q + k * k; a = stage(a, [(V + (W * k) / q + k * k) / n, (2 * (k * k - V)) / n, (V - (W * k) / q + k * k) / n], [(2 * (k * k - 1)) / n, (1 - k / q + k * k) / n]);
  const h = Math.tan((Math.PI * 38.13547087602444) / sr), p = 0.5003270373238773, m = 1 + h / p + h * h; return 20 * Math.log10(swell({ a: stage(a, [1, -2, 1], [(2 * (h * h - 1)) / m, (1 - h / p + h * h) / m]), sr }, sec)) - 0.691;
};
