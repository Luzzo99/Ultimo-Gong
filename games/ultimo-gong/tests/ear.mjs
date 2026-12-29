// What can be said of a sound without having ears: how it is made, how loud it is, what of it stays in the ear, what comes out of the speaker of a phone. For sound.test.mjs, calls.test.mjs and mix.test.mjs.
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
/** How strong it is, every thousandth of a second, over windows of twelve, in dB; and for so many thousandths after its end. */
const course = ({ a, sr }, after = 0) => { const w = Math.round(sr * 0.006), h = Math.round(sr * 0.001), W = Array.from({ length: 2 * w }, (_, j) => 0.5 + 0.5 * Math.cos((Math.PI * (j - w)) / w)), e = []; for (let i = 0; i < a.length + after * h; i += h) { let s = 0; for (let j = Math.max(0, i - w); j < Math.min(a.length, i + w); j++) s += a[j] ** 2 * W[j - i + w]; e.push(10 * Math.log10(s / w + 1e-12)); } return { e, h: h / sr }; };
/** The strokes of a sound: when it is at the top. Between one and the next it goes down by 6 dB at least, and none counts that is 14 under the highest. */
export const strokes = (o) => { const { e, h } = course(o), at = []; let low = -90, up = null; const top = Math.max(...e); e.forEach((x, i) => { if (!up) { low = Math.min(low, x); if (x > low + 6 && x > top - 14) up = [x, i]; } else { if (x > up[0]) up = [x, i]; if (x < up[0] - 6) { at.push(up[1] * h); up = null; low = x; } } }); if (up) at.push(up[1] * h); return at; };
/** How it goes away, in dB. left: what there is still of it in its last hundredths of a second, under its top; falls: the most that it goes down in one hundredth, in its second half, from where an ear still has it (45 under its top). */
export const ending = (o) => { const { e, h } = course(o, 5), top = Math.max(...e), n = Math.round(o.a.length / o.sr / h); let falls = 0; for (let i = n >> 1; i + 10 < e.length; i++) if (e[i] > top - 45) falls = Math.max(falls, e[i] - Math.max(e[i + 10], top - 75)); return { left: Math.max(...e.slice(n - 20, n - 12)) - top, falls }; };
/** In each third of an octave from 315 Hz to 2000, how strong it is in every stretch of 60 thousandths, in dB: [band][stretch, one every 5 thousandths]. */
export const thirds = ({ a, sr }) => [315, 400, 500, 630, 800, 1000, 1250, 1600, 2000].map((hz) => { const w = (2 * Math.PI * hz) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * 2.78), n = 1 + al; let y = a; for (let i = 0; i < 2; i++) y = stage(y, [al / n, 0, -al / n], [(-2 * c) / n, (1 - al) / n]); const h = Math.round(sr * 0.005), out = []; let e = 0; const E = []; for (let i = 0; i < y.length; i++) { e += y[i] ** 2; if (i % h === h - 1) { E.push(e); e = 0; } } for (let i = 0; i + 12 <= E.length; i++) out.push(10 * Math.log10(E.slice(i, i + 12).reduce((s, x) => s + x, 0) / (12 * h) + 1e-14)); return out; });
