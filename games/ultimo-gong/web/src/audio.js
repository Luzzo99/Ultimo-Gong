// All sound is made here from formulas: no samples, no recordings. Effects are rendered into
// short buffers once; the music is a small sequencer that adds layers as the fight heats up.
import { mulberry } from './gear.js';
import { night } from './lobbysound.js';

const SR = 44100, TAU = Math.PI * 2, rnd = mulberry(4242), noise = () => rnd() * 2 - 1;
const luck = mulberry(1907), air = () => luck() * 2 - 1; // the dice of the sounds that came later: with their own, those of before are not changed by them
const lp = (fc, sr = SR) => { let y = 0; const k = 1 - Math.exp((-TAU * fc) / sr); return (x) => (y += (x - y) * k); };
const hp = (fc, sr = SR) => { const l = lp(fc, sr); return (x) => x - l(x); };
const bp = (fc, q, sr = SR) => {
  const w = (TAU * fc) / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
};
/** A band that goes somewhere: as bp, but where it is, and how wide (k = 1 / q), can be another at every sample. */
const band = (q) => { let a = 0, b = 0; return (x, fc, k = 1 / q) => { const g = Math.tan((Math.PI * fc) / SR), v = (a + g * (x - b)) / (1 + g * (g + k)), w = b + g * v; a = 2 * v - a; b = 2 * w - b; return v * k; }; };
const dec = (t, d) => (t < 0 ? 0 : Math.exp(-t / d));
const make = (sec, f, sr = SR) => { const a = new Float32Array(Math.floor(sec * sr)); f(a, a.length); return { a, sr }; };
const each = (sec, f, sr = SR) => make(sec, (a, n) => { for (let i = 0; i < n; i++) a[i] = f(i / sr, i); fade(a); }, sr);
/** Long sounds are made a piece at a time, so a frame is never missed. */
function* slices(sec, f, sr = SR) { const a = new Float32Array(Math.floor(sec * sr)); for (let i = 0; i < a.length; i++) { a[i] = f(i / sr, i); if ((i & 8191) === 8191) yield; } fade(a); return { a, sr }; }
/** A sound that goes round for ever, a piece at a time: what comes after its end is laid under its beginning, so that nobody hears where it starts again. */
function* around(sec, f, sr) {
  const n = Math.floor(sec * sr), x = Math.floor(0.4 * sr), a = new Float32Array(n + x); for (let i = 0; i < n + x; i++) { a[i] = f(i / sr, i); if ((i & 8191) === 8191) yield; }
  for (let i = 0; i < x; i++) a[i] = a[i] * Math.sqrt(i / x) + a[n + i] * Math.sqrt(1 - i / x); return { a: a.slice(0, n), sr };
}
const fade = (a) => { const n = Math.min(300, a.length >> 2); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; };
export const level = (o, peak = 0.9) => { const C = o.b ? [o.a, o.b] : [o.a]; let m = 1e-6; for (const a of C) for (const x of a) m = Math.max(m, Math.abs(x)); for (const a of C) for (let i = 0; i < a.length; i++) a[i] *= peak / m; return o; };
/** The top of everything that is heard: up to 0.85 it goes by as it is; over that it bends, and it never gets past 0.92 (0.7 dB under the most that there is: between two samples a sound can be higher than both). */
export const TOP = Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, m = Math.abs(x); return m < 0.85 ? x : Math.sign(x) * (0.92 - Math.max(0, 0.99 - m) ** 2 / 0.28); });

/** Pitched-down thump: the heart of every punch. */
function thump(lo, hi, sweep, decay) { let ph = 0; return (t) => { ph += (TAU * (lo + (hi - lo) * dec(t, sweep))) / SR; return Math.sin(ph) * dec(t, decay); }; }
/** What the speaker of a phone gives of a beat that is too low for it: its overtones, from the third to the eighth, and the ear puts the note under them by itself. s: the sine of the beat, x. They are 0.7 sin 3x + cos 4x - sin 5x + 0.8 cos 6x + 0.55 sin 7x - 0.35 cos 8x,
 *  written as powers of it, that cost nothing. A quarter of a turn from one another: so near they would beat together, and it would be a buzz. */
const overtones = (s) => (((((((-44.8 * s - 35.2) * s + 64) * s + 45.6) * s - 9.6) * s - 13.6) * s - 11.2) * s + 0.95) * s + 1.45;
/** One beat of the heart, from the second `at` on: x what is felt of it, z what a phone gives. Both come out of nothing, z slower: at once it would be a knock. */
const beat = (x, z, sr, at, lo, hi, sweep, decay, kx, kz) => { let ph = 0; for (let i = at ? Math.floor(at * sr) + 1 : 0; i < x.length; i++) { const t = i / sr - at; ph += (TAU * (lo + (hi - lo) * Math.exp(-t / sweep))) / sr; const s = Math.sin(ph), e = Math.exp(-t / decay); x[i] += s * e * (t < 0.004 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.004) : 1) * kx; z[i] += overtones(s) * e * (t < 0.014 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.014) : 1) * kz; } };

const SOON = 0.0008; // seconds from nothing to all of it, for a blow that is not to begin with a click
const slicesTo = (sec, f) => slices(sec, f());
const MAKE = {
  jab: () => { const b = thump(96, 300, 0.010, 0.040), c = bp(2100 + rnd() * 500, 0.8), s = bp(860, 1.0), m = bp(330, 1.1); return each(0.22, (t) => Math.tanh(1.5 * (b(t) * 0.55 + c(noise()) * dec(t, 0.006) * 5 + s(noise()) * dec(t, 0.020) * 5 + m(noise()) * dec(t, 0.032) * 3))); },
  heavy: () => { const b = thump(54, 215, 0.018, 0.12), c = bp(1600 + rnd() * 400, 0.7), s = bp(590, 0.8), m = bp(250, 1.0), r = lp(260); return each(0.55, (t) => Math.tanh(1.9 * (b(t) * 0.75 + c(noise()) * dec(t - 0.002, 0.010) * 5.5 + s(noise()) * dec(t, 0.042) * 5.5 + m(noise()) * dec(t, 0.075) * 4 + r(noise()) * dec(t, 0.15) * 1.1))); },
  body: () => { const b = thump(68, 175, 0.014, 0.080), s = bp(390 + rnd() * 80, 0.9), c = lp(1200); return each(0.35, (t) => Math.tanh(1.8 * (b(t) * 0.70 + s(noise()) * dec(t, 0.052) * 5.5 + c(noise()) * dec(t, 0.012) * 1.6))); },
  // A hook comes round and lands with the side of the glove: a wide slap of leather, twice, and little below. An uppercut comes from under: short and dry, and the note goes up.
  hook: () => { const b = thump(62, 240, 0.016, 0.095), c = bp(1550 + luck() * 300, 0.7), s = bp(720, 0.8), m = bp(300, 1), w = bp(1900, 1.4); return each(0.42, (t) => Math.tanh(1.9 * (b(t) * 0.55 + c(air()) * (dec(t, 0.009) + dec(t - 0.026, 0.014)) * 5.2 + s(air()) * dec(t, 0.034) * 3.4 + m(air()) * dec(t, 0.06) * 1.6 + w(air()) * dec(t - 0.02, 0.03) * 2.4)) * Math.min(1, t / SOON)); },
  upper: () => { const b = thump(88, 190, 0.012, 0.07), c = bp(2700 + luck() * 500, 1.1), k = bp(1450, 2.2), m = bp(420, 1); let ph = 0; return each(0.36, (t) => { ph += (TAU * (150 + 260 * Math.min(1, t / 0.05))) / SR; return Math.tanh(1.8 * (b(t) * 0.45 + c(air()) * dec(t, 0.005) * 5.5 + k(air()) * dec(t - 0.004, 0.018) * 6 + m(air()) * dec(t, 0.045) * 2.2 + Math.sin(ph) * dec(t, 0.04) * 0.4)) * Math.min(1, t / SOON); }); },
  block: () => { const b = thump(130, 300, 0.008, 0.032), s = bp(1050 + rnd() * 250, 1.2), c = bp(440, 1.1); return each(0.18, (t) => Math.tanh(1.4 * (b(t) * 0.35 + s(noise()) * dec(t, 0.013) * 4.5 + c(noise()) * dec(t, 0.030) * 4))); },
  crush: () => slicesTo(1.1, () => { const b = thump(42, 190, 0.028, 0.24), c = bp(1350, 0.7), s = bp(470, 0.8), r = lp(420), g = bp(3000, 1.6); return (t) => Math.tanh(2.3 * (b(t) * 0.85 + c(noise()) * dec(t, 0.022) * 6 + s(noise()) * dec(t, 0.095) * 5 + r(noise()) * dec(t, 0.28) * 1.4 + g(noise()) * dec(t - 0.03, 0.06) * 1.2)); }),
  whoosh: () => { let f = lp(400), q = hp(260), y = 0; const hiF = 1500 + rnd() * 500; return each(0.20, (t) => { const u = t / 0.20, e = Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2, k = 1 - Math.exp((-TAU * (300 + hiF * e)) / SR); y += (q(noise()) - y) * k; return f(y) * 0.3 * e + y * e; }); },
  swish: () => { let y = 0; return each(0.34, (t) => { const u = t / 0.34, e = Math.sin(Math.PI * u) ** 1.5, k = 1 - Math.exp((-TAU * (200 + 900 * e)) / SR); y += (noise() - y) * k; return y * e; }); },
  parry: () => { const c = bp(2600, 3), f = [1180, 1770, 2655]; return each(0.6, (t) => c(noise()) * dec(t, 0.010) * 2 + f.reduce((s, x, i) => s + Math.sin(TAU * x * t) * dec(t, 0.16 / (1 + i * 0.5)) * (0.5 / (1 + i)), 0)); },
  perfect: () => { let y = 0; return each(0.9, (t) => { const e = Math.min(1, t / 0.12) * dec(t - 0.12, 0.22), k = 1 - Math.exp((-TAU * (300 + 2600 * Math.min(1, t / 0.16))) / SR); y += (noise() - y) * k; return y * e * 0.6 + (Math.sin(TAU * 880 * t) + 0.6 * Math.sin(TAU * 1318.5 * t)) * dec(t - 0.08, 0.28) * Math.min(1, Math.max(0, t - 0.05) / 0.05) * 0.30; }); },
  thud: () => slicesTo(1.2, () => { const b = thump(38, 110, 0.036, 0.26), r = lp(240), w = bp(270, 1.4), c = lp(1800); return (t) => Math.tanh(2.0 * (b(t) * 0.90 + r(noise()) * dec(t, 0.10) * 1.8 + w(noise()) * dec(t - 0.05, 0.20) * 3.6 * Math.min(1, t / 0.05) + c(noise()) * dec(t, 0.014) * 2.4 + c(noise()) * dec(t - 0.13, 0.03) * 1.5)); }),
  bell: () => { const P = [[1, 1, 1.1], [2.01, 0.6, 0.7], [2.98, 0.5, 0.45], [4.23, 0.35, 0.28], [5.41, 0.22, 0.18], [6.8, 0.12, 0.10]].map(([r, a, d]) => ({ w: TAU * 742 * r, a, d })), c = bp(3400, 1); return each(1.5, (t) => { let s = 0; for (const q of P) s += Math.sin(q.w * t) * q.a * dec(t, q.d); return s * 0.4 + c(noise()) * dec(t, 0.006); }); },
  gong: () => slicesTo(4.8, () => { const R = [1, 1.187, 1.506, 1.782, 2.0, 2.44, 2.83, 3.37, 4.11, 4.86, 5.73, 6.61, 7.7, 8.9, 10.3, 11.8, 13.9, 16.2, 19.1, 22.4], P = R.map((r, i) => ({ f: 96 * r, a: 0.9 / (1 + i * 0.085) * (i % 3 === 1 ? 0.7 : 1), d: 3.2 / (1 + i * 0.20), at: 0.004 + i * 0.016, p: rnd() * 6, b: 0.4 + rnd() * 2.2 })), c = lp(900), s = bp(3200, 0.6), k = bp(420, 0.8); return (t) => { let v = c(noise()) * dec(t, 0.03) * 1.2 + k(noise()) * dec(t, 0.05) * 1.5; for (const q of P) v += (Math.sin(TAU * q.f * t + q.p) + 0.7 * Math.sin(TAU * (q.f + q.b) * t)) * q.a * Math.min(1, t / q.at) * dec(t, q.d) * 0.20; return Math.tanh(1.1 * (v + s(noise()) * Math.min(1, t / 0.22) * dec(t - 0.2, 0.9) * 0.45)); }; }),
  // Two beats, and over each what a phone can give of it. They come out of nothing, the overtones slower than the beat: at once they would be a knock.
  heart: () => { const sr = SR / 2; return make(0.6, (a, n) => { const x = new Float64Array(n), z = new Float64Array(n); beat(x, z, sr, 0, 84, 175, 0.030, 0.070, 1, 1); beat(x, z, sr, 0.19, 72, 140, 0.030, 0.085, 0.8, 0.85); for (let i = 0; i < n; i++) a[i] = Math.tanh(5 * x[i]) * (Math.abs(x[i]) + 0.15) + z[i] * 0.2; fade(a); }, sr); },
  fiato: () => { const a = bp(1500, 0.9), b = bp(700, 1.1), h = hp(500); return each(0.95, (t) => { const n = h(air()), i = t < 0.34 ? Math.sin((Math.PI * t) / 0.34) ** 1.5 * 0.55 : 0, o = t > 0.40 ? Math.max(0, Math.sin(Math.PI * Math.min(1, (t - 0.40) / 0.52))) ** 1.3 : 0; return a(n) * (i * 1.3 + o * 0.5) + b(n) * (o * 1.2 + i * 0.2); }); }, // in through the nose, out through the mouth: somebody who runs
  gasp: () => { const a = bp(1100, 1.2), b = bp(2300, 1.5), c = bp(520, 1.4); return each(1.0, (t) => { const n = noise(), e = Math.max(0, Math.sin(Math.PI * Math.min(1, t / 0.42))) ** 1.4 + 0.75 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t - 0.48) / 0.5))) ** 1.2, k = t < 0.45 ? 1 : 0.5; return (a(n) + b(n) * 0.8 * k + c(n) * (1.4 - k)) * e; }); },
  grunt: () => { const f0 = 105 + rnd() * 35, A = bp(620, 4), B = bp(1080, 5), C = bp(2500, 6), h = lp(3000); let ph = 0; return each(0.26, (t) => { ph += (f0 * (1.25 - t * 1.6)) / SR; const s = (ph % 1) * 2 - 1 + noise() * 0.5, e = Math.min(1, t / 0.012) * dec(t - 0.03, 0.070); return h(A(s) * 1.4 + B(s) + C(s) * 0.4) * e; }); },
  step: () => { const s = bp(300 + rnd() * 160, 1.2), c = lp(1500); return each(0.09, (t) => s(noise()) * dec(t, 0.016) + c(noise()) * dec(t, 0.006) * 0.4); },
  squeak: () => { let ph = 0; const f = 1300 + rnd() * 700; return each(0.09, (t) => { ph += (TAU * (f + 500 * Math.sin(t * 60))) / SR; return Math.sin(ph) * Math.sin((Math.PI * t) / 0.09) * 0.5; }); },
  tock: () => { const b = thump(420, 900, 0.006, 0.05), c = bp(1500, 3); return each(0.2, (t) => b(t) + c(noise()) * dec(t, 0.012) * 1.5); },
  board: () => { const b = thump(150, 420, 0.007, 0.040), c = bp(720, 1.6), d = bp(1650, 2.2); return each(0.16, (t) => Math.tanh(1.5 * (b(t) * 0.6 + c(noise()) * dec(t, 0.014) * 3.2 + d(noise()) * dec(t, 0.006) * 1.6))); },
  tick: () => { const c = bp(2600, 2); return each(0.05, (t) => c(noise()) * dec(t, 0.006) * 2 + Math.sin(TAU * 1250 * t) * dec(t, 0.008) * 0.5); },
  press: () => { const b = thump(110, 260, 0.010, 0.045), c = bp(1300, 1.1); return each(0.16, (t) => b(t) * 0.6 + c(noise()) * dec(t, 0.012) * 3.2); },
  stamp: () => { const b = thump(60, 170, 0.016, 0.13), c = bp(950, 0.8), m = bp(300, 1), p = hp(2500); return each(0.5, (t) => Math.tanh(1.7 * (b(t) * 0.7 + c(noise()) * dec(t, 0.024) * 5 + m(noise()) * dec(t, 0.08) * 3.5 + p(noise()) * dec(t - 0.02, 0.05) * 0.4))); },
  coins: () => { const H = [...Array(9)].map(() => ({ t: rnd() * 0.28, f: 2300 + rnd() * 2900 })); return each(0.7, (t) => H.reduce((s, h) => s + (t > h.t ? (Math.sin(TAU * h.f * (t - h.t)) + 0.5 * Math.sin(TAU * h.f * 1.53 * (t - h.t))) * dec(t - h.t, 0.055) : 0), 0) * 0.3); },
  ready: () => each(1.1, (t) => [392, 587.3, 784].reduce((s, f, i) => { const q = t - i * 0.07; return s + (q > 0 ? (Math.sin(TAU * f * q) + 0.3 * Math.sin(TAU * f * 2 * q)) * dec(q, 0.35) : 0); }, 0) * 0.35),
  win: () => { const N = [[0, 440], [0.13, 554.4], [0.26, 659.3], [0.39, 880], [0.39, 554.4], [0.39, 659.3]]; let l = lp(3200); return each(2.0, (t) => l(N.reduce((s, [a, f]) => { const q = t - a; if (q < 0) return s; const w = ((f * q) % 1) * 2 - 1, w2 = ((f * 1.004 * q) % 1) * 2 - 1; return s + (w + w2) * 0.25 * Math.min(1, q / 0.02) * dec(q - (a > 0.3 ? 0.5 : 0.05), a > 0.3 ? 0.4 : 0.12); }, 0))); },
  lose: () => { let l = lp(900); const N = [[0, 220], [0.32, 207.65], [0.64, 164.8]]; return each(2.2, (t) => l(N.reduce((s, [a, f]) => { const q = t - a; if (q < 0) return s; return s + (((f * q) % 1) * 2 - 1) * 0.4 * Math.min(1, q / 0.04) * dec(q - 0.2, a > 0.6 ? 0.7 : 0.18); }, 0))); },
  // It was over at 1.1, and cut at its loudest: what has been added has dice of its own. In three loops, because a condition that turns inside one makes the browser begin its work again.
  power: () => { let ph = 0, y = 0; const own = mulberry(105), swell = (t, x) => { const u = Math.min(1, t / 1.05); ph += (TAU * (60 + 340 * u * u)) / SR; y += (x - y) * (1 - Math.exp((-TAU * (200 + 5200 * u * u)) / SR)); return (Math.sin(ph) * 0.5 + y * 0.9) * u * u; }; return make(1.2, (a, n) => { const m = Math.round(1.1 * SR); let i = 0; for (; i < m; i++) a[i] = swell(i / SR, noise()); for (; i < n; i++) a[i] = swell(i / SR, own() * 2 - 1); for (i = Math.floor(1.05 * SR) + 1; i < n; i++) a[i] *= dec(i / SR - 1.05, 0.06); fade(a); }); },
};
Object.assign(MAKE, { // the finishing moves of the shop: a tine of a music box (an A), its key that is turned, a shutter that is pulled up, and one that comes down
  tine: () => { const c = bp(5200, 1.5); return each(1.5, (t) => (Math.sin(TAU * 880 * t) * dec(t, 0.55) + 0.42 * Math.sin(TAU * 880 * 3.01 * t) * dec(t, 0.16) + 0.20 * Math.sin(TAU * 880 * 6.23 * t) * dec(t, 0.05) + c(noise()) * dec(t, 0.004) * 0.8) * Math.min(1, t / 0.0015)); },
  key: () => { const c = bp(3300, 5), d = bp(1250, 4); return each(0.75, (t) => { const q = (t % 0.068), n = noise(); return (c(n) * dec(q, 0.006) * 5 + d(n) * dec(q, 0.013) * 2.5) * (0.5 + 0.5 * (t / 0.75)); }); },
  shutter: () => slicesTo(0.95, () => { const A = bp(620, 5), B = bp(1480, 7), C = bp(2750, 6), l = lp(5200); return (t) => { const q = t % 0.052, n = noise(); return l((A(n) * 2.4 + B(n) * 2.6 + C(n) * 1.8) * dec(q, 0.017) * Math.min(1, t / 0.05) * (0.45 + 0.55 * (t / 0.95))); }; }),
  slam: () => slicesTo(1.4, () => { const b = thump(46, 150, 0.030, 0.20), A = bp(410, 7), B = bp(930, 9), C = bp(1710, 9), D = bp(3100, 5); return (t) => { const n = noise(), r = t % 0.041; return Math.tanh(1.8 * (b(t) * 0.8 + (A(n) * 5 + B(n) * 4 + C(n) * 3) * dec(t, 0.16) + D(n) * dec(t, 0.03) * 3 + (B(n) + C(n)) * dec(r, 0.012) * dec(t - 0.05, 0.28) * 3)); }; }),
});
/** Those that would still be ringing where they are over, and the second from which they are let go: little by little, and at the end there is nothing left to cut. Up to there they are as they were, sample by sample. */
const TAILS = { bell: 0.7, gong: 3.2, lose: 1.3, win: 1.2, ready: 0.55, perfect: 0.5, parry: 0.35, crush: 0.7, thud: 0.7, stamp: 0.3, tine: 0.8, heart: 0.42, power: 1.05 };
const letGo = (o, sec) => { const { a, sr } = o, from = Math.round(sec * sr), n = a.length - from; for (let i = 1; i <= n; i++) { const u = i / n; a[from + i - 1] *= 1 - u * u * (3 - 2 * u); } return o; }; // one for all of them: it is slow only the first time
for (const k in TAILS) { const f = MAKE[k]; MAKE[k] = function* () { let o = f(); if (o.next) o = yield* o; return letGo(o, TAILS[k]); }; }
/** The places where he is: the sea under the road, three gulls, the air of a big room with a lamp that hums. Long, so at half the rate, and made last. */
const PLACES = {
  a_gabbiano: () => { let ph = 0; const sr = 22050, c = bp(2600, 2, sr); return each(1.5, (t) => { const k = t % 0.5, on = t < 1.45 && k < 0.34 ? Math.sin((Math.PI * k) / 0.34) ** 0.7 : 0, f = 1050 + 700 * Math.sin(Math.PI * Math.min(1, k / 0.34)) - t * 90; ph += (TAU * f) / sr; return ((Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.3 * Math.sin(3 * ph)) * 0.6 + c(air()) * 0.25) * on * (1 - t * 0.35); }, sr); },
  a_mare: () => { const sr = 22050, l = lp(420, sr), h = lp(1900, sr), b = lp(90, sr); return around(9, (t) => { const e = (0.5 + 0.5 * Math.sin((TAU * t) / 4.5 - 1.3)) ** 3, n = air(), x = l(n); return x * (0.5 + 0.7 * e) * 1.6 + (h(n) - x * 0.3) * e * 0.45 + b(n) * 1.2; }, sr); },
  a_aria: () => { const sr = 22050, l = lp(170, sr), m = bp(480, 0.6, sr); return around(6, (t) => { const n = air(); return l(n) * 2.2 + m(n) * 0.25 * (1 + 0.3 * Math.sin((TAU * t) / 6)) + Math.sin(TAU * 100 * t) * 0.03; }, sr); },
};
/** What a special move says when it starts, one for each family (see signs.js): over before the blow comes, even that of the quickest move. They are made for the speaker of a phone, which gives nothing under 300 Hz, and are told apart by how
 *  many strokes they have, by where they are, and by which way they go. Each with the height that makes it as loud as the others. Made last of all: whatever is made after a sound that throws the dice gets other numbers. */
const CALLS = {
  // straight ahead: a breath drawn in between the teeth, nearer and narrower, that stops on a point
  straight: [() => { const b = band(1), c = bp(3500, 2), k = bp(1700, 1.4), T = 0.186; return each(0.2, (t) => { const u = Math.min(1, t / T), n = air(), e = t < T ? 0.13 + 0.87 * u * u : dec(t - T, 0.0012); return Math.tanh(1.5 * (b(n, 1600 * 2.3 ** u, 1 - 0.6 * u) * e * 1.6 + (c(n) * 2.4 + k(n) * 2.4) * dec(t - T, 0.0045))) * Math.min(1, t / 0.004); }); }, 0.87],
  // round: a skipping rope, or the hem of a robe, that comes past the ear: up, and away again
  hook: [() => { const b = band(5), c = band(1.3), f = lp(55); return each(0.248, (t) => { const s = Math.sin((Math.PI * t) / 0.248), n = air(), fc = 520 + 1180 * s * s; return Math.tanh(1.5 * (b(n, fc) * 3 + c(n, fc * 0.8) * 0.45) * s ** 1.2 * (1 + 5 * f(air()))); }); }, 0.85],
  // from below: air pushed up a tube, two octaves
  upper: [() => { const a = band(11), b = band(8), c = band(1.5), l = lp(2500); let ph = 0; return each(0.266, (t) => { const u = t / 0.266, f = 370 * 4.3 ** (u ** 1.1), n = air(), m = l(n); ph += (TAU * f) / SR; return Math.tanh(1.6 * (a(m, f) * 4 + b(n, f * 3) * 1.2 + c(m, f * 1.5) * 0.3 + Math.sin(ph) * 0.06) * Math.min(1, t / 0.015) * (0.6 + 0.4 * u) * (u > 0.86 ? Math.cos(((u - 0.86) / 0.28) * Math.PI) : 1)); }); }, 0.85],
  // down: a knock on a cask (three ways of the wood, that settle at once) and the air that goes out of it. More air than note, as in the one before: a note alone that slides is a toy
  body: [() => { const a = band(5), b = band(3.5), c = band(2.2), l = lp(2600); let ph = 0; return each(0.24, (t) => { const f = 370 * (1 + 0.7 * dec(t, 0.009)), g = 370 + 520 * dec(t, 0.055), n = l(air()), e = 1 / (1 + (t / 0.12) ** 4); ph += (TAU * f) / SR; return Math.tanh(1.3 * ((Math.sin(ph) * dec(t, 0.055) * 0.55 + Math.sin(2.76 * ph) * dec(t, 0.028) * 0.4 + Math.sin(5.4 * ph) * dec(t, 0.012) * 0.3) * 0.7 + e * (a(n, g) * 5 + b(n, g * 2.7) * dec(t, 0.1) * 4.6 + c(n, g * 5) * dec(t, 0.04) * 3))) * (1 - dec(t, 0.003)); }); }, 0.755],
  // more than one: the gloves on the edge of a table, five times, each sooner than the one before
  blows: [() => { const H = [0, 0.046, 0.083, 0.112, 0.134], a = bp(1300, 1.3), b = bp(760, 1.6), l = lp(2600); return each(0.162, (t) => { const n = l(air()); let e = 0, w = 0; H.forEach((h, i) => { const q = t - h, k = q < 0 ? 0 : (0.56 + i * 0.11) * Math.min(1, q / SOON); e += k * dec(q, 0.004); w += k * dec(q, 0.01); }); return Math.tanh(1.7 * (a(n) * e * 8.5 + b(n) * w * 6.2)); }); }, 0.83],
};
const VARY = { hook: 3, upper: 3, jab: 4, heavy: 4, body: 3, block: 3, whoosh: 3, grunt: 4, step: 3, squeak: 2, board: 3 };

/** Many throats at once: buzzing voices through vowel filters. */
function* choir({ sec, voices, sr = 22050, pitch, vowels, burst, air = 0.25 }) {
    const n = Math.floor(sec * sr), a = new Float32Array(n), x = Math.floor(sr * 0.12), tmp = new Float32Array(n + x);
    for (let v = 0; v < voices; v++) {
      const f0 = pitch(v), V = vowels[Math.floor(rnd() * vowels.length)], A = bp(V[0] * (0.92 + rnd() * 0.16), 5, sr), B = bp(V[1] * (0.92 + rnd() * 0.16), 6, sr), C = bp(2700, 5, sr), vib = 4 + rnd() * 2, vd = 0.012 + rnd() * 0.014, ph0 = rnd() * 6, E = burst(v);
      let ph = rnd();
      for (let i = 0; i < n + x; i++) {
        const t = i / sr, e = E(t % sec); ph += (f0 * (1 + vd * Math.sin(TAU * vib * t + ph0)) * (E.bend ? E.bend(t % sec) : 1)) / sr;
        const s = ((ph % 1) * 2 - 1) * 0.8 + noise() * air;
        tmp[i] = (A(s) * 1.3 + B(s) + C(s) * 0.25) * e;
        if ((i & 16383) === 16383) yield;
      }
      // The tail is blended into the head, so the buffer can loop without a click.
      for (let i = 0; i < n; i++) a[i] += i < x ? tmp[i] * (i / x) + tmp[n + i] * (1 - i / x) : tmp[i];
      yield;
    }
    return { a, sr };
}
const AH = [[750, 1150], [820, 1250], [680, 1080]], OH = [[480, 860], [430, 800]], EH = [[560, 1750], [480, 1900]];
const CROWD = {
  murmur: () => choir({ sec: 5, voices: 22, pitch: () => 95 + rnd() * 190, vowels: [...AH, ...OH, ...EH], air: 0.5, burst: () => { const k = 1 + Math.floor(rnd() * 3), p = rnd() * 6; return (t) => (0.35 + 0.65 * Math.max(0, Math.sin((TAU * k * t) / 5 + p))) * (0.6 + 0.4 * Math.sin(TAU * (3 + k) * t / 5 * 5 + p * 3)); } }),
  roar: () => choir({ sec: 3.2, voices: 26, pitch: () => 150 + rnd() * 260, vowels: [...AH, ...EH], air: 0.9, burst: () => { const a = 0.05 + rnd() * 0.25, d = 0.7 + rnd() * 0.8; const f = (t) => Math.min(1, t / a) * Math.exp(-Math.max(0, t - 0.5 - a) / d) * (t > 3 ? (3.2 - t) / 0.2 : 1); f.bend = (t) => 1 + 0.12 * Math.min(1, t / 0.5) - 0.10 * Math.max(0, t - 1); return f; } }),
  ooh: () => choir({ sec: 1.8, voices: 20, pitch: () => 130 + rnd() * 170, vowels: OH, air: 0.5, burst: () => { const a = 0.06 + rnd() * 0.12; const f = (t) => Math.min(1, t / a) * Math.exp(-Math.max(0, t - 0.35) / 0.38); f.bend = (t) => 1.12 - 0.22 * Math.min(1, t / 0.8); return f; } }),
};

// ---- instruments -----------------------------------------------------------------------
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
/** Plucked double string (Karplus-Strong), bright like a mandolin. */
function pluck(f, sec, bright, damp) {
  return make(sec, (a, n) => {
    for (const det of [1, 1.0035]) {
      // Loop length = whole samples + fraction + the half sample added by the averaging filter.
      const N = SR / (f * det) - 0.5, L = Math.floor(N), fr = N - L, M = L + 1, d = new Float32Array(M), e = lp(bright); let x1 = 0;
      for (let i = 0; i < M; i++) d[i] = e(noise());
      const m = d.reduce((s, x) => s + x, 0) / M; for (let i = 0; i < M; i++) d[i] -= m;
      for (let i = 0, p = 0; i < n; i++) { const q = (p + 1) % M, x = d[q] * (1 - fr) + d[p] * fr; a[i] += x; d[p] = (x + x1) * 0.5 * damp; x1 = x; p = q; }
    }
    for (let i = 0; i < n; i++) a[i] *= Math.min(1, (n - i) / (n * 0.35));
  });
}
const INST = {
  kick: () => { const b = thump(52, 245, 0.020, 0.105), c = bp(2600, 0.7), m = bp(210, 1); return each(0.4, (t) => Math.tanh(1.7 * (b(t) + c(noise()) * dec(t, 0.004) * 2.4 + m(noise()) * dec(t, 0.030) * 1.6))); },
  snare: () => { const b = thump(170, 290, 0.012, 0.05), c = hp(1300), d = bp(2100, 0.7); return each(0.3, (t) => { const n = noise(); return Math.tanh(1.5 * (b(t) * 0.7 + c(n) * dec(t, 0.055) * 0.6 + d(n) * dec(t, 0.09) * 0.9)); }); },
  clap: () => { const d = bp(1250, 1.3), h = hp(700); return each(0.35, (t) => { let e = 0; for (const o of [0, 0.011, 0.022, 0.031]) e += t > o ? dec(t - o, o > 0.03 ? 0.075 : 0.006) : 0; return h(d(noise())) * e * 2; }); },
  hat: () => { const h = hp(7000), c = bp(9800, 1.4); return each(0.07, (t) => { const n = noise(); return (h(n) * 0.6 + c(n)) * dec(t, 0.013); }); },
  ohat: () => { const h = hp(6500), c = bp(9000, 1.2); return each(0.3, (t) => { const n = noise(); return (h(n) * 0.6 + c(n)) * dec(t, 0.085); }); },
  tamb: () => { const J = [6100, 7350, 8420, 9870, 11200].map((f) => ({ f, p: rnd() * 6 })), h = hp(5200), b = thump(190, 330, 0.010, 0.03); return each(0.22, (t) => b(t) * 0.25 + (h(noise()) * 0.7 + J.reduce((s, j) => s + Math.sin(TAU * j.f * t + j.p), 0) * 0.13) * (dec(t, 0.030) + 0.45 * dec(t - 0.022, 0.035) * (t > 0.022 ? 1 : 0))); },
  shake: () => { const h = hp(6200); return each(0.10, (t) => h(noise()) * Math.sin(Math.PI * Math.min(1, t / 0.06)) ** 2 * 0.7); },
  sub: () => { let ph = 0; return each(1.5, (t) => { ph += (TAU * (55 + 70 * dec(t, 0.014))) / SR; return (Math.tanh(3.0 * Math.sin(ph)) * 0.75 + 0.30 * Math.sin(2 * ph) + 0.10 * Math.sin(4 * ph)) * Math.min(1, t / 0.004) * dec(t - 0.05, 0.45); }); }, // A1, with overtones a phone can play
  reed: () => { const l = lp(2300), l2 = lp(3600), h = hp(170); return each(1.6, (t) => { const s = (f) => ((f * t) % 1) * 2 - 1, tr = 1 + 0.14 * Math.sin(TAU * 5.6 * t); return h(l2(l(s(220) + s(221.1) + 0.7 * s(440.7) + 0.35 * s(110)))) * 0.35 * tr * Math.min(1, t / 0.035) * (t > 1.45 ? (1.6 - t) / 0.15 : 1); }); }, // A3
  stab: () => { const l = lp(2600); return each(0.8, (t) => { const s = (f) => ((f * t) % 1) * 2 - 1; return Math.tanh(1.4 * l(s(110) + s(110.7) + s(220.4) + 0.6 * s(329.6) + 0.5 * s(440.9)) * 0.4) * Math.min(1, t / 0.006) * dec(t - 0.05, 0.16); }); }, // A2 + fifth
  // For the world tour: a horn section, big drums, goblet drum, conga and the bell that leads them.
  horn: () => { const l = [lp(900), lp(2600)], h = hp(140); return each(1.5, (t) => { const s = (f) => ((f * t) % 1) * 2 - 1, x = s(220) + 0.9 * s(220.9) + 0.8 * s(219.2) + 0.3 * s(440.3), k = Math.min(1, t / 0.05) * (0.55 + 0.45 * dec(t - 0.05, 0.25)); return Math.tanh(1.3 * h(l[0](x) * (1 - k) + l[1](x) * k)) * 0.5 * Math.min(1, t / 0.018) * (1 + 0.05 * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 3)) * (t > 1.4 ? (1.5 - t) / 0.1 : 1); }); }, // A3
  taiko: () => { const b = thump(92, 210, 0.026, 0.17), b2 = thump(184, 330, 0.02, 0.08), c = bp(420, 0.9), d = bp(1900, 0.8); return each(0.7, (t) => { const n = noise(); return Math.tanh(1.8 * (b(t) * 0.7 + b2(t) * 0.5 + c(n) * dec(t, 0.05) * 1.6 + d(n) * dec(t, 0.006) * 1.5)); }); },
  doum: () => { const b = thump(88, 190, 0.016, 0.15), c = bp(700, 1.2); return each(0.5, (t) => Math.tanh(1.5 * (b(t) + c(noise()) * dec(t, 0.012) * 1.4))); },
  tek: () => { const c = bp(3100, 1.6), d = bp(1450, 5); return each(0.16, (t) => { const n = noise(); return c(n) * dec(t, 0.016) * 1.5 + d(n) * dec(t, 0.035) * 2.2; }); },
  conga: () => { const b = thump(208, 262, 0.010, 0.095), c = bp(1100, 1.4); return each(0.35, (t) => b(t) + c(noise()) * dec(t, 0.008) * 1.2); },
  cow: () => each(0.18, (t) => (Math.sign(Math.sin(TAU * 1410 * t)) * 0.4 + Math.sign(Math.sin(TAU * 2110 * t)) * 0.3) * dec(t, 0.032) * Math.min(1, t / 0.001)),
  voice: () => { const base = [57, 64, 69, 57.06, 63.95, 69.05, 57, 69]; const c = choir({ sec: 3, voices: 16, pitch: (v) => midi(base[v % 8]) * (1 + (rnd() - 0.5) * 0.008), vowels: AH, air: 0.12, burst: () => { const a = 0.18 + rnd() * 0.15; return (t) => Math.min(1, t / a) * Math.min(1, (3 - t) / 0.5); } }); return c; }, // A3 E4 A4
};

// ---- songs: 6/8, twelve sixteenths to the bar -------------------------------------------
// Melody notation: one token per eighth ("." = hold/rest); chords as root and quality.
const NOTE = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 };
const num = (s) => { const m = s.match(/^([A-G][#b]?)(\d)$/); return m ? 12 * (+m[2] + 1) + NOTE[m[1]] : null; };
const line = (s) => s.trim().split(/\s*\|\s*/).map((b) => b.split(/\s+/).map((x) => (x === '.' ? null : num(x))));
export const SONGS = {
  porto: { dq: 92, chords: ['A m', 'A m', 'F M', 'E M', 'A m', 'D m', 'E M', 'A m'], lead: line('A4 C5 E5 D5 C5 B4 | A4 . A4 G#4 A4 B4 | C5 A4 F4 A4 C5 A4 | B4 G#4 E4 G#4 B4 D5 | C5 C5 C5 D5 C5 B4 | A4 A4 A4 B4 A4 F4 | E4 F4 G#4 B4 D5 B4 | A4 . . E4 . .'), hook: line('E5 . . . F5 E5 | . . . . D5 C5 | . . . . D5 C5 | B4 . . . . . | E5 . . . F5 E5 | . . . . F5 D5 | B4 . . G#4 . . | A4 . . . . .'), hats: 1, clap: 'snare', swing: 0.04 },
  mercato: { dq: 104, chords: ['D m', 'G m', 'A M', 'D m', 'Bb M', 'G m', 'A M', 'D m'], lead: line('D5 F5 A5 G5 F5 E5 | D5 G5 Bb5 A5 G5 F5 | E5 C#5 E5 G5 F5 E5 | F5 D5 A4 D5 . . | D5 D5 D5 F5 D5 Bb4 | G4 Bb4 D5 G5 F5 E5 | C#5 E5 A5 G5 F5 E5 | D5 . . A4 . .'), hook: line('A4 . . . Bb4 A4 | . G4 . . A4 G4 | . F4 . . G4 E4 | F4 . . D4 . . | A4 . . . Bb4 A4 | . G4 . . A4 Bb4 | A4 . . C#5 . . | D5 . . . . .'), hats: 1.2, clap: 'clap', swing: 0.0 },
  teatro: { dq: 76, chords: ['G m', 'Eb M', 'C m', 'D M', 'G m', 'Eb M', 'A M', 'D M'], lead: line('G4 Bb4 D5 G5 D5 Bb4 | G4 Bb4 Eb5 G5 Eb5 Bb4 | G4 C5 Eb5 G5 Eb5 C5 | F#4 A4 D5 F#5 D5 A4 | G4 Bb4 D5 G5 D5 Bb4 | G4 Bb4 Eb5 G5 Eb5 Bb4 | A4 C#5 E5 G5 E5 C#5 | F#4 A4 D5 C5 A4 F#4'), hook: line('D5 . . . Eb5 D5 | . . . Bb4 . . | C5 . . . D5 C5 | A4 . . . . . | D5 . . . Eb5 D5 | . . . G5 . . | G5 . . . F5 E5 | F#5 . . . . .'), hats: 0.8, clap: 'snare', voice: 1, swing: 0.0 },
  palestra: { dq: 84, chords: ['E m', 'C M', 'A m', 'B M'], lead: line('E4 G4 B4 . B4 G4 | E4 G4 C5 . B4 G4 | E4 A4 C5 . B4 A4 | F#4 A4 B4 . A4 F#4'), hook: line('B4 . . . A4 G4 | . . . E4 . . | C5 . . . B4 A4 | B4 . . . . .'), hats: 0.7, clap: 'snare', soft: 1, swing: 0.10 },
  menu: { dq: 66, chords: ['A m', 'F M', 'D m', 'E M', 'A m', 'F M', 'E M', 'A m'], lead: line('A4 . C5 E5 . C5 | F4 . A4 C5 . A4 | D4 . F4 A4 . F4 | E4 . G#4 B4 . G#4 | A4 . C5 E5 . C5 | F4 . A4 C5 . A4 | E4 . G#4 D5 . B4 | A4 . E4 A4 . .'), hook: line('E5 . . . D5 C5 | . . . A4 . . | D5 . . . C5 B4 | . . . G#4 . . | E5 . . . F5 E5 | C5 . . A4 . . | B4 . . D5 C5 B4 | A4 . . . . .'), hats: 0.4, clap: 'snare', soft: 1, reed: 1, swing: 0.06 },
  // The world tour. Same band, other towns: horn = who sings the tune; perc = drums of the place, sixteenths of the bar; tamb = how much tambourine.
  europa: { dq: 100, chords: ['A m', 'D m', 'E M', 'A m', 'F M', 'C M', 'B M', 'E M'], lead: line('E5 . C5 A4 C5 E5 | F5 . D5 A4 D5 F5 | E5 D5 B4 G#4 B4 D5 | C5 . A4 E4 A4 C5 | A4 C5 F5 E5 D5 C5 | G4 C5 E5 G5 E5 C5 | F#4 B4 Eb5 F#5 Eb5 B4 | E5 . B4 G#4 . .'), hook: line('A5 . . . G#5 A5 | . . . F5 . . | E5 . . . D5 E5 | . . . C5 . . | F5 . . . E5 D5 | E5 . . . D5 C5 | B4 . . . C5 B4 | E5 . . . . .'), hats: 1.2, clap: 'snare', swing: 0.12, tamb: 0.6 },
  messico: { dq: 98, chords: ['C M', 'F M', 'G M', 'C M', 'A m', 'D m', 'G M', 'C M'], lead: line('G4 C5 E5 G5 E5 C5 | A4 C5 F5 A5 F5 C5 | G4 B4 D5 G5 D5 B4 | C5 E5 G5 E5 D5 C5 | A4 C5 E5 A5 G5 E5 | D5 F5 A5 F5 E5 D5 | B4 D5 G5 F5 D5 B4 | C5 . G4 E4 . .'), hook: line('G4 . G4 C5 . D5 | E5 . . . F5 E5 | D5 . . . E5 D5 | C5 . . . . . | E5 . E5 A5 . G5 | F5 . . . E5 D5 | G5 . . F5 . D5 | C5 . . . . .'), hats: 0.8, clap: 'clap', swing: 0.0, horn: 1, perc: { tek: [0, 4, 8] } },
  usa: { dq: 86, chords: ['E m', 'E m', 'A m', 'E m', 'C M', 'B M', 'E m', 'B M'], lead: line('E4 . G4 A4 Bb4 B4 | . D5 B4 . A4 G4 | A4 . C5 D5 . E5 | . D5 B4 . G4 . | C5 . E5 D5 . C5 | B4 . A4 F#4 . B4 | E5 . D5 B4 . A4 | G4 . F#4 B4 . .'), hook: line('E5 . . B4 . . | D5 . . . E5 D5 | C5 . . A4 . . | B4 . . . . . | E5 . . G5 . . | F#5 . . Eb5 . . | E5 . . . D5 B4 | B4 . . . . .'), hats: 1.4, clap: 'clap', swing: 0.16, tamb: 0.35, horn: 1, perc: { taiko: [0] } },
  medio: { dq: 84, chords: ['D M', 'D M', 'Eb M', 'D M', 'G m', 'D M', 'C m', 'D M'], lead: line('D5 Eb5 F#5 G5 F#5 Eb5 | D5 . A4 D5 . . | Eb5 F#5 G5 A5 G5 F#5 | D5 . Eb5 D5 C5 Bb4 | G4 Bb4 D5 G5 F#5 Eb5 | D5 . F#5 Eb5 . D5 | C5 Eb5 D5 C5 Bb4 C5 | D5 . . A4 . .'), hook: line('A4 . . . Bb4 A4 | . . . F#4 . . | G4 . . . A4 G4 | F#4 . . . . . | D5 . . . Eb5 D5 | . . . C5 Bb4 . | A4 . . G4 . . | A4 . . . . .'), hats: 0.4, clap: 'snare', swing: 0.05, voice: 1, perc: { doum: [0, 5, 6], tek: [2, 3, 8, 10, 11] } },
  asia: { dq: 94, chords: ['A m', 'F M', 'A m', 'E m', 'D m', 'F M', 'E m', 'A m'], lead: line('A4 B4 C5 E5 . C5 | F5 . E5 C5 . B4 | A4 . E4 A4 B4 C5 | B4 . E4 B4 . . | F4 A4 D5 F5 . D5 | C5 . A4 F4 . A4 | E5 . B4 G4 . B4 | A4 . . E4 . .'), hook: line('E5 . . . F5 E5 | C5 . . . . . | E5 . . . C5 B4 | B4 . . . . . | F5 . . . E5 D5 | C5 . . A4 . . | B4 . . . C5 B4 | A4 . . . . .'), hats: 0.7, clap: 'snare', swing: 0.0, tamb: 0.3, perc: { taiko: [0, 3, 6, 10] } },
  resto: { dq: 100, chords: ['G m', 'C m', 'D M', 'G m', 'Eb M', 'C m', 'D M', 'G m'], lead: line('G4 Bb4 D5 . G5 D5 | . Eb5 C5 . G4 C5 | D5 . F#5 A5 . F#5 | . G5 D5 . Bb4 G4 | Eb5 . G5 Eb5 . Bb4 | C5 . Eb5 G5 . Eb5 | D5 C5 A4 . F#4 A4 | G4 . . D5 . .'), hook: line('D5 . D5 . D5 Eb5 | . C5 . . . . | A4 . A4 . Bb4 C5 | . Bb4 . . . . | G5 . F5 . Eb5 . | D5 . C5 . . . | F#5 . Eb5 . C5 . | D5 . . . . .'), hats: 0.6, clap: 'clap', swing: 0.0, tamb: 0.4, horn: 1, perc: { cow: [0, 2, 4, 5, 7, 9, 11], conga: [1, 4, 6, 8, 10, 11] } },
  mondo: { dq: 82, chords: ['C m', 'G# M', 'F m', 'G M', 'C m', 'Eb M', 'F m', 'G M'], lead: line('C5 Eb5 G5 Eb5 C5 G4 | C5 Eb5 G#5 Eb5 C5 G#4 | C5 F5 G#5 F5 C5 G#4 | B4 D5 G5 D5 B4 G4 | C5 Eb5 G5 Eb5 C5 G4 | Bb4 Eb5 G5 Eb5 Bb4 G4 | C5 F5 G#5 F5 C5 F4 | G4 B4 D5 G5 D5 B4'), hook: line('G5 . . . G#5 G5 | . . . Eb5 . . | F5 . . . G5 F5 | D5 . . . . . | G5 . . . G#5 G5 | Bb5 . . G5 . . | G#5 . . . G5 F5 | G5 . . . . .'), hats: 0.9, clap: 'snare', voice: 1, swing: 0.0, horn: 1, perc: { taiko: [0, 6, 9] } },
  // Three halls that belong to one stop: the band of the miners with a hammer on the rails, the lounge of a casino, and a slow one for the last fight, sung by the whole hall.
  miniera: { dq: 88, chords: ['D m', 'D m', 'G m', 'A M', 'Bb M', 'F M', 'G m', 'A M'], lead: line('D4 F4 A4 D5 A4 F4 | D4 . F4 A4 . D5 | G4 Bb4 D5 G5 D5 Bb4 | A4 C#5 E5 A5 E5 C#5 | Bb4 D5 F5 D5 Bb4 F4 | A4 C5 F5 A5 F5 C5 | Bb4 D5 G5 F5 D5 Bb4 | A4 . C#5 E5 . .'), hook: line('D5 . . . E5 F5 | A5 . . . G5 F5 | G5 . . . F5 D5 | E5 . . . . . | F5 . . . G5 F5 | C5 . . . D5 C5 | Bb4 . . D5 . G5 | E5 . . C#5 . .'), hats: 0.6, clap: 'snare', swing: 0.0, tamb: 0.35, horn: 1, perc: { taiko: [0, 6], cow: [3, 9] } },
  casino: { dq: 106, chords: ['G m', 'C m', 'D M', 'G m', 'Bb M', 'Eb M', 'C m', 'D M'], lead: line('G4 Bb4 D5 C#5 D5 G5 | . Eb5 C5 . G4 . | A4 D5 F#5 A5 . F#5 | G5 . D5 Bb4 . G4 | Bb4 D5 F5 . D5 Bb4 | . G5 Eb5 . Bb4 . | C5 Eb5 G5 A5 G5 Eb5 | D5 . F#4 A4 . .'), hook: line('D5 . D5 . . Bb4 | C5 . . . Eb5 . | D5 . D5 . . C5 | Bb4 . . . . . | F5 . F5 . . D5 | Eb5 . . . G5 . | Eb5 . D5 . C5 . | D5 . . . . .'), hats: 1.4, clap: 'clap', swing: 0.18, tamb: 0.4, horn: 1, perc: { conga: [2, 4, 8, 10], cow: [0, 6] } },
  arsenale: { dq: 72, chords: ['A m', 'E m', 'F M', 'C M', 'D m', 'A m', 'E M', 'E M'], lead: line('A4 C5 E5 A5 E5 C5 | G4 B4 E5 G5 E5 B4 | F4 A4 C5 F5 C5 A4 | G4 C5 E5 G5 E5 C5 | D5 F5 A5 F5 D5 A4 | C5 E5 A5 E5 C5 A4 | E4 G#4 B4 E5 B4 G#4 | E4 . B4 D5 . .'), hook: line('A4 . . . B4 C5 | B4 . . . G4 . | A4 . . . C5 D5 | E5 . . . . . | F5 . . . E5 D5 | E5 . . . C5 A4 | B4 . . . C5 D5 | B4 . . . . .'), hats: 0.5, clap: 'snare', swing: 0.04, tamb: 0.3, voice: 1, perc: { taiko: [0, 9] } },
};
const PERC = { taiko: 0.38, doum: 0.52, tek: 0.30, conga: 0.30, cow: 0.13 };
const HOME = ['porto', 'mercato', 'teatro', 'palestra', 'menu'];
const NIGHT = night({ SR, lp, hp, bp, dec, make, each, slices, thump, mulberry, num, line }); Object.assign(SONGS, NIGHT.SONGS); // the night of the great fight: the songs of the main menu

/** Everything there is to make, most urgent first: { name, f: what makes it, all at once or a piece at a time, peak: how tall it ends up }. */
export function recipes() {
  const jobs = [], add = (name, f, peak = 0.9) => jobs.push({ name, f, peak }), first = ['gong', 'press', 'stamp', 'bell', 'whoosh', 'block', 'ready'];
  const notes = (list) => new Set(list.flatMap((k) => SONGS[k].lead.flat()).filter(Boolean)), early = notes(['menu', 'palestra']), P = { murmur: 0.5, roar: 0.8, ooh: 0.7 };
  for (const [k, f] of NIGHT.UI) add(k, f);
  for (const k of first) add(k, MAKE[k]);
  for (const [k, f] of NIGHT.BAND) add(k, f, 0.85);
  for (const k of ['tamb', 'sub', 'reed', 'kick', 'snare', 'clap', 'shake', 'hat', 'ohat', 'stab']) add('i_' + k, INST[k], 0.85);
  for (const n of early) add('m' + n, () => pluck(midi(n), 0.9, 6000, 0.991), 0.8);
  for (const [k, f] of NIGHT.HALL) add(k, f, 0.8);
  for (const k in MAKE) for (let i = first.includes(k) ? 1 : 0; i < (VARY[k] || 1); i++) add(k, MAKE[k]);
  for (const n of notes(HOME)) if (!early.has(n)) add('m' + n, () => pluck(midi(n), 0.9, 6000, 0.991), 0.8);
  for (const k in CROWD) add('c_' + k, CROWD[k], P[k]);
  add('i_voice', INST.voice, 0.7);
  for (const k of ['taiko', 'doum', 'tek', 'conga', 'cow', 'horn']) add('i_' + k, INST[k], 0.85);
  for (const k in PLACES) add(k, PLACES[k], 0.8);
  for (const k in CALLS) add('call_' + k, ...CALLS[k]);
  return jobs;
}

const any = (a, b) => a + Math.random() * (b - a);
/** Somebody who trains at the other end of the gym: what, how many times at most, seconds between one and the next. */
const OTHERS = [['bag', 3, 0.42], ['pads', 2, 0.30], ['step', 4, 0.46]];
/** What happens in a place (see place()) over what is heard there all the time: every so many seconds, and what. */
export const AROUND = {
  aria: { every: [5, 12], say: (S) => { const [who, most, gap] = OTHERS[Math.floor(Math.random() * OTHERS.length)], pan = any(-0.8, 0.8); for (let i = Math.floor(any(1, most + 1)); i--;) S.far(who, { k: 0.3, near: 0.15, pan, wait: i * gap * any(0.94, 1.06) }); } },
  mare: { every: [9, 22], say: (S) => S.play('a_gabbiano', { bus: S.amb, v: any(0.04, 0.08), pan: any(-0.8, 0.8) }) },
};

/** For a scene that has a sound of its own and does not know who plays it. */
let ears = null;
export const cue = (name, o) => ears && ears.play(name, o);
export class Sound {
  constructor() { ears = this; this.vol = { music: 0.7, sfx: 0.9, amb: 0.9 }; this.buf = {}; this.raw = []; this.ready = false; this.want = null; this.song = null; this.heat = 0.3; this.target = 0.3; this.hype = 0; this.last = {}; this.crowdOn = 0; this.log = null; this.where = { name: '', v: 0 }; this.loop = null; this.soon = 0; this.moved = null; this.tried = -1e9; this.hands = 0; this.night = new NIGHT.Night(this); }

  /** Must be called from a tap the first time. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
      this.wire(this.ctx, this.ctx.destination);
      for (const [n, o] of this.raw.splice(0)) this.put(n, o);
      this.prepare();
      this.timer = setInterval(() => this.tickSong(), 40);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  wire(c, out) {
    const g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.16;
    const top = c.createWaveShaper(); top.curve = TOP; lim.connect(top); top.connect(out); // where four big sounds land in the same instant, and whoever is hit falls, the limiter is a thousandth of a second late: what it lets by stops here
    this.master = g(0.74, lim);
    this.duck = g(1, this.master);
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 18000; this.tone.Q.value = 0.4; this.tone.connect(this.duck);
    this.mus = g(this.vol.music * 0.5, this.tone);
    this.sfx = g(this.vol.sfx, this.master); this.amb = g(this.vol.amb, this.master); // amb: the place around the ring, the crowd first of all
    this.crowd = g(0, this.amb);
    // Room: a second and a half of decaying noise. One for all; what goes into it has the volume of its own kind already, so a hall that is silent leaves no echo.
    this.room = c.createConvolver(); this.room.normalize = true;
    const n = Math.floor(c.sampleRate * 1.5), ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch), l = lp(3800, c.sampleRate); for (let i = 0; i < n; i++) d[i] = l(noise()) * Math.exp((-i / c.sampleRate) / 0.34) * (i < 600 ? i / 600 : 1); }
    this.room.buffer = ir; this.wet = g(0.378, this.master); this.room.connect(this.wet); this.send = g(this.vol.sfx / 0.9, this.room); this.sendAmb = g(this.vol.amb / 0.9, this.room);
    this.musRoom = g(0.10, this.room);
    this.mus.connect(this.musRoom); this.night.wire(c);
  }
  /** Sounds made before the first tap wait here until there is an audio context. */
  put(name, o) { if (!this.ctx) { this.raw.push([name, o]); return; } const b = this.ctx.createBuffer(o.b ? 2 : 1, o.a.length, o.sr); b.getChannelData(0).set(o.a); if (o.b) b.getChannelData(1).set(o.b); b.from = o.from; (this.buf[name] = this.buf[name] || []).push(b); if (name === 'c_murmur') this.murmur(); }

  /** Makes everything in small slices, most urgent first. Needs no audio context. */
  prepare() {
    if (this.jobs) return;
    const jobs = recipes();
    this.jobs = jobs.length; this.done = 0;
    let end = 0;
    const run = () => {
      const t = performance.now(), budget = Math.min(40, Math.max(7, (t - end) * 0.5)); // slow frames: do more each time, or it would never finish
      while (jobs.length && performance.now() - t < budget) {
        const j = jobs[0]; if (!j.it) { const r = j.f(); j.it = typeof r.next === 'function' ? r : { next: () => ({ done: true, value: r }) }; }
        const q = j.it.next(); if (!q.done) continue;
        jobs.shift(); this.put(j.name, q.value.from === undefined ? level(q.value, j.peak) : q.value); this.done++; // loops come already levelled
      }
      end = performance.now();
      if (jobs.length) setTimeout(run, 4); else { this.ready = true; if (this.onready) this.onready(); }
    };
    run();
  }
  murmur() { const s = this.ctx.createBufferSource(); s.buffer = this.buf.c_murmur[0]; s.loop = true; s.connect(this.crowd); s.start(); this.bed = s; const s2 = this.ctx.createBufferSource(); s2.buffer = this.buf.c_murmur[0]; s2.loop = true; s2.playbackRate.value = 0.83; s2.connect(this.crowd); s2.start(0, 2.1); for (const x of [s, s2]) x.connect(this.night.people); }

  /** k: music, sfx (blows, bell, buttons) or amb (the crowd, the hall, what is far). The echo goes with its own kind. */
  setVolume(k, v) {
    if (!(k in this.vol)) return; this.vol[k] = v; if (!this.ctx) return; if (this.ctx.state === 'running') this.moved = !this.moved || this.moved === k ? k : 'all'; const to = (n, x) => n.gain.setTargetAtTime(x, this.ctx.currentTime, 0.05);
    if (k === 'music') { to(this.mus, v * 0.5); this.night.volume(v); } else if (k === 'sfx') { to(this.sfx, v); to(this.send, v / 0.9); } else { to(this.amb, v); to(this.sendAmb, v / 0.9); }
  }

  /** A finger on a volume: something of that kind is heard, at most every quarter of a second and once more where the finger stops. All of them moved together are the volumes of another career that has just been taken. */
  taste() { const k = this.moved, t = performance.now(); if (t - this.tried < 250) return; this.moved = null; if (k === 'sfx') this.play('tick', { v: 0.6 }); else if (k === 'amb') this.cheer(0.5); else return; this.tried = t; }

  /** o: v volume, r rate, pan, to (where it has gone by its end), at (delay), in (the seconds that there are for it: a longer one goes quicker), room (reverb send), bus: another way than that of the effects, and then it is of the
   *  place. Null: it is not heard now, and nothing has been made for it. */
  play(name, o = {}) {
    if (this.log) this.log.push(name);
    const c = this.ctx, B = this.buf[name], far = !!o.bus && o.bus !== this.sfx;
    if (!c || !B || c.state !== 'running' || !(this.vol[far ? 'amb' : 'sfx'] > 0)) return null;
    let i = Math.floor(Math.random() * B.length); if (B.length > 1 && i === this.last[name]) i = (i + 1) % B.length; this.last[name] = i;
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (o.at || 0);
    let r = (o.r || 1) * (o.exact ? 1 : 0.96 + Math.random() * 0.08); if (o.in) r = Math.max(r, B[i].duration / o.in);
    s.buffer = B[i]; s.playbackRate.value = r; g.gain.value = o.v ?? 1;
    s.connect(g); s.g = g; s.end = t + B[i].duration / r; let tail = g;
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; if (o.to !== undefined) { p.pan.setValueAtTime(o.pan, t); p.pan.linearRampToValueAtTime(o.to, s.end); } g.connect(p); tail = p; }
    tail.connect(o.bus || this.sfx); if (o.room) { const w = c.createGain(); w.gain.value = o.room; tail.connect(w); w.connect(far ? this.sendAmb : this.send); }
    s.start(t);
    return s;
  }
  /** What play() has given back is not wanted any more, if it is still heard: let down in a hundredth of a second, because cut short it would click. */
  drop(s) { const t = this.ctx?.currentTime; if (!s || t >= s.end) return; s.g.gain.setTargetAtTime(0, t, 0.003); s.stop(t + 0.02); }

  // ---- crowd ------------------------------------------------------------------------------
  audience(on) { this.crowdOn = on; }
  /** Throats; for something worth it the hands too, and now and then somebody who whistles: not at every blow of a series, whoever is clapping already goes on. */
  cheer(k) {
    if (this.alone) return; const now = this.ctx ? this.ctx.currentTime : 0, more = (n, v, room) => this.play(n, { bus: this.amb, v, room, pan: any(-0.7, 0.7), at: any(0.2, 0.6) });
    if (k > 0.75) { this.play('c_roar', { bus: this.amb, v: 0.55 * k, room: 0.3, pan: Math.random() * 0.6 - 0.3 }); if (now >= this.hands) { this.hands = now + 1; more('a_mani', 0.35, 0.2); if (k > 0.9 && Math.random() < 1 / 3) more('a_fischio', 0.05, 0.2); } } else if (k > 0.3) this.play('c_ooh', { bus: this.amb, v: 0.45 + k * 0.3, room: 0.3, pan: Math.random() * 0.8 - 0.4 });
  }
  /** The place where he is, heard all the time and very low: 'aria' (a gym), 'mare' (the road along the sea), '' for none. One at a time. It comes with the next picture, if it can be heard; what was there goes away
   *  at once, because behind a poster no picture is drawn. */
  place(name = '', v = 0.1) { this.where = { name, v }; if (this.loop && this.loop.name !== name) this.sink(); }
  /** What goes round is let down, stopped, and lets go of everything it was joined to. */
  sink() { const { s, g } = this.loop, t = this.ctx.currentTime; this.loop = null; g.gain.setTargetAtTime(0, t, 0.12); s.stop(t + 0.9); }
  /** Every picture: the place that is wanted comes in, and now and then something happens in it. With nobody to hear it nothing is made at all. */
  around(dt) {
    const c = this.ctx, { name, v } = this.where, A = AROUND[name], B = A && this.vol.amb > 0 && this.buf[`a_${name}`]; if (!B) { if (this.loop) this.sink(); return; }
    if (!this.loop) {
      const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0; s.buffer = B[0]; s.loop = true; s.connect(g); g.connect(this.amb); s.onended = () => g.disconnect(); s.start(); this.loop = { name, v: 0, s, g }; this.soon = any(...A.every);
    }
    if (this.loop.v !== v) { this.loop.v = v; this.loop.g.gain.setTargetAtTime(v, c.currentTime, 0.4); }
    if ((this.soon -= dt) < 0) { this.soon = any(...A.every); A.say(this); }
  }
  update(dt, hype = 0) {
    this.heat += (this.target - this.heat) * (1 - Math.exp(-dt * 1.2));
    if (!this.ctx) return; this.night.update(dt); if (this.ctx.state === 'running') { this.around(dt); if (this.moved) this.taste(); }
    this.crowd.gain.setTargetAtTime(this.crowdOn * (0.10 + hype * 0.55), this.ctx.currentTime, 0.12);
  }
  // The main menu (see lobbysound.js): the interface, the arena around it from 0 to 1, what happens in the scene, where the music is.
  ui(kind, o) { return this.night.ui(kind, o); }
  arena(level) { this.night.hall = level; }
  far(kind, o) { return this.night.far(kind, o); }
  beat() { return this.ctx ? this.night.beat() : null; }
  /** Music under water: knockdowns, last breath. */
  muffle(on, soft) { if (!this.ctx) return; this.tone.frequency.setTargetAtTime(on ? (soft ? 1400 : 420) : 18000, this.ctx.currentTime, on ? 0.12 : 0.35); this.duck.gain.setTargetAtTime(on ? 0.75 : 1, this.ctx.currentTime, 0.2); }

  // ---- music ---------------------------------------------------------------------------------
  music(name, heat, dq) { if (heat !== undefined) this.target = heat; if (this.want === name && !dq) return; this.want = name; this.tempo = dq || 0; }
  tickSong() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const slow = SONGS[this.song] && SONGS[this.song].night, bar = slow ? 3 : 12; // the long bars of the night are left at the next step
    if (this.want !== this.song) { // change at the next bar, or right away from silence
      if (!this.song || this.step % bar === 0 || !this.want) { const was = this.song; this.song = this.want; this.next = Math.max(slow ? this.next : 0, c.currentTime + 0.08); this.step = this.night.turn(was, this.song, this.next, this.step); }
    }
    const S = SONGS[this.song]; if (!S || !this.buf[S.night ? 'n_salita' : 'i_tamb']) return;
    const st = 60 / (this.tempo || S.dq) / 6;
    if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05; // the page was asleep
    while (this.next < c.currentTime + (S.night ? 0.32 : 0.16)) { if (S.night) this.night.step(S, this.step, this.next, st, this.heat); else this.note(S, this.step, this.next, st); this.step++; this.next += st; if (this.want !== this.song && this.step % (S.night ? 3 : 12) === 0) break; } // written well ahead: the scene of the menu is still loading
  }
  /** A note of the mandolin. The songs of the tour borrow the nearest string that was made for the songs of home. */
  string(m, t, v, r, pan, to) { for (const d of [0, 1, -1, 2, -2, 3]) if (this.buf['m' + (m + d)]) { this.hit('m' + (m + d), t, v, r * 2 ** (-d / 12), pan, 0, to); return; } }
  hit(name, t, v, r = 1, pan = 0, len = 0, to = this.mus) {
    const B = this.buf[name]; if (!B || v <= 0.001) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = B[0]; s.playbackRate.value = r; g.gain.setValueAtTime(v, t);
    s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to);
    s.start(t);
    if (len) { g.gain.setValueAtTime(v, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.05); s.stop(t + len + 0.08); }
  }
  note(S, step, t0, st) {
    const k = step % 12, bar = Math.floor(step / 12), n = S.chords.length, B = bar % n, H = this.heat, soft = S.soft ? 0.72 : 1, e = k >> 1;
    const t = t0 + (k % 2 ? st * S.swing * 2 : 0) + (Math.random() - 0.5) * 0.003, [root, q] = S.chords[B].split(' '), r = NOTE[root], third = q === 'm' ? 3 : 4, fill = B === n - 1;
    const up = (m) => 2 ** (m / 12), rel = ((r - 9 + 18) % 12) - 6; // semitones from A, -6..5
    // tambourine: the engine of a tarantella
    if (k % 2 === 0) this.hit('i_tamb', t, (e % 3 === 0 ? 0.62 : 0.34) * soft * (S.tamb ?? 1), 1, 0.28); else if (H > 0.5) this.hit('i_shake', t, 0.26, 1, 0.28);
    if (S.perc && H > 0.18) for (const p in S.perc) if (S.perc[p].includes(k)) this.hit('i_' + p, t, (k % 6 === 0 ? 1 : 0.7) * PERC[p] * (0.7 + 0.5 * H), 1, p === 'taiko' || p === 'doum' ? 0 : -0.3);
    // low end
    const kick = [0, 5, 9]; if (H > 0.12 && (kick.includes(k) && !(k === 9 && bar % 2 === 0) || (H > 0.7 && k === 11))) this.hit('i_kick', t, 0.52 * soft);
    if (k === 0 || (k === 5 && bar % 2) || (k === 9 && H > 0.35) || (fill && k === 10 && H > 0.6)) this.hit('i_sub', t, (k === 0 ? 0.36 : 0.26) * soft, up(rel + (k === 10 ? 12 : 0)), 0, k === 0 ? st * 4.6 : st * 2.6);
    if (k === 6 && H > 0.22) { this.hit('i_' + S.clap, t, 0.62 * soft); if (H > 0.6) this.hit('i_clap', t, 0.42, 1, -0.1); }
    if (fill && H > 0.45 && k >= 8) this.hit('i_snare', t, 0.22 + (k - 8) * 0.08);
    if (H > 0.4 && S.hats) { if (k % 2 === 0) this.hit('i_hat', t, 0.30 * S.hats, 1, -0.25); else if (H > 0.62) this.hit('i_hat', t, 0.17 * S.hats, 1.04, -0.25); if (H > 0.62 && k === 10 && bar % 2) { this.hit('i_hat', t + st / 2, 0.20, 1.1, -0.25); this.hit('i_hat', t + st * 1.5, 0.20, 1.15, -0.25); } if (k === 4 && H > 0.5) this.hit('i_ohat', t, 0.18, 1, -0.2); }
    // mandolin
    const m = k % 2 === 0 ? S.lead[B % S.lead.length][e] : null;
    if (m && (H > 0.28 || S.soft)) { const v = (e % 3 === 0 ? 1.25 : 0.95) * (S.soft ? 0.85 : 1) * (H > 0.28 ? 1 : 0.7); this.string(m, t, v, 1, -0.18); if (H > 0.8) this.string(m, t + st, v * 0.55, 1, 0.22); }
    // accordion: off-beat chords, or the tune itself on the menu
    if (k % 6 === 2 || k % 6 === 4) { if (H > 0.33) for (const i of [0, third, 7]) this.hit('i_reed', t, 0.19 * soft, up(rel + i), 0.12, st * 1.3); }
    const hk = k % 2 === 0 ? S.hook[B % S.hook.length][e] : null;
    if (hk && (S.reed || (H > 0.66 && Math.floor(bar / n) % 2 === 1))) { let L = 1; for (let j = e + 1; j < 6 && S.hook[B % S.hook.length][j] === null; j++) L++; if (S.horn && this.buf.i_horn) for (const [d, v] of [[0, 0.40], [-(third === 3 ? 3 : 4), 0.20]]) this.hit('i_horn', t, v, up(hk - 57 + d), 0.05, L * st * 2 - 0.05); else this.hit('i_reed', t, S.reed ? 0.40 : 0.42, up(hk - 57), 0.05, L * st * 2 - 0.03); }
    if (H > 0.55 && k === 0 && (bar % 4 === 0 || S.voice)) this.hit('i_stab', t, 0.42, up(rel), 0);
    if (S.voice && k === 0) this.hit('i_voice', t, 0.34 + H * 0.24, up(rel), 0, st * 11.4);
  }
}
