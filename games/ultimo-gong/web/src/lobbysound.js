// The night of a title fight, as the menus hear it: the songs 'lobby' and 'entrance', the sounds of the interface and the arena
// around the ring. Formulas only, like everything in audio.js, which lends its tools and plays what is made here.
// The notes that last (strings, horns, trombones, the floor of the sound) are loops whose end runs into their beginning.

export function night({ SR, lp, hp, bp, dec, make, each, slices, thump, mulberry, num, line }) {
  const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  let rnd = mulberry(1), seed = 0; const noise = () => rnd() * 2 - 1;
  /** Every sound throws its own dice, always the same: the others, and those of the fights, do not change when one is touched. */
  const own = (n, f) => () => { rnd = mulberry(1900 + n); return f(); }, list = (first, L) => L.map(([name, f], i) => [name, own(first + i, f)]);

  // ---- tools ----------------------------------------------------------------------------------------
  /** One turn of a wave, from the loudness of each harmonic: read at any speed it gives any note. */
  const turn = (H, amp) => { const t = new Float32Array(1025); for (let h = 1; h <= H; h++) { const a = amp(h); for (let i = 0; i < 1024; i++) t[i] += a * Math.sin((TAU * h * i) / 1024); } t[1024] = t[0]; return t; };
  const read = (T, ph) => { const x = (ph - Math.floor(ph)) * 1024, i = x | 0; return T[i] + (T[i + 1] - T[i]) * (x - i); };
  const sides = (pan) => [Math.cos((pan + 1) * Math.PI / 4), Math.sin((pan + 1) * Math.PI / 4)];
  /** Loops are made equally loud, not equally tall: chance decides how high the crests of many players are. */
  const even = (o, rms) => { const C = o.b ? [o.a, o.b] : [o.a], h = Math.round((o.from || 0) * o.sr); let e = 0, m = 0; for (const c of C) for (let i = 0; i < c.length; i++) { if (i >= h) e += c[i] * c[i]; m = Math.max(m, Math.abs(c[i])); } const k = Math.min(rms / Math.sqrt(e / (C.length * (C[0].length - h))), 0.98 / m); for (const c of C) for (let i = 0; i < c.length; i++) c[i] *= k; return o; };
  /** Several players on one note. After `head` seconds, in which each comes in his own way, what follows lasts exactly n samples and can go
   *  round for ever: whole turns of every wave, whole turns of every wandering. Two sides: each player has his place. */
  function* players({ f, n, sr, count, cents, soft, hard, head = 0, late = 0, scoop = 0, open = () => 0.5, air = 0, body = [], top = 6000 }) {
    const h = Math.round(head * sr / 32) * 32, N = h + n, out = [new Float32Array(N), new Float32Array(N)];
    for (let v = 0; v < count; v++) {
      const u = count > 1 ? (v / (count - 1)) * 2 - 1 : 0, turns = Math.round((f * 2 ** ((cents * u) / 1200) * n) / sr) / n, k1 = 1 + (v % 4), k2 = 2 + ((v * 3) % 5), p1 = rnd() * TAU, p2 = rnd() * TAU, wait = v ? rnd() * late : 0, [gl, gr] = sides(count > 1 ? (((v * 2.4) % 2) - 1) * 0.8 : 0);
      let ph = rnd(), step = 0, k = 0, e = 0;
      for (let i = 0; i < N; i++) {
        if (!(i & 31)) {
          const q = (i - h) / n, t = i / sr - wait; step = turns * (1 + 0.0016 * Math.sin(TAU * k1 * q + p1) + 0.0012 * Math.sin(TAU * k2 * q + p2)); e = 1;
          if (i < h) { step *= 1 - scoop * dec(Math.max(0, t), 0.035); e = t < 0 ? 0 : 1 - dec(t, 0.022); }
          k = clamp(open(i < h ? Math.max(0, t) : 9) + 0.16 * Math.sin(TAU * k1 * q + p2)); e *= 1 + 0.12 * Math.sin(TAU * k2 * q + p1);
        }
        ph += step; const s = (read(soft, ph) * (1 - k) + read(hard, ph) * k) * e; out[0][i] += s * gl; out[1][i] += s * gr;
      }
      yield;
    }
    // The wood or the brass around the note; a loop goes through twice, so that the filters too are already going round.
    for (const a of out) {
      const F = body.map(([fc, q, g]) => [bp(fc, q, sr), g]), l = lp(top, sr), hiss = Float32Array.from({ length: air ? n : 0 }, noise), pass = (i) => { const x = a[i] + (air ? hiss[(i - h + n * 2) % n] * air : 0); let y = x * 0.45; for (const [f, g] of F) y += f(x) * g; return l(y); };
      if (!h) for (let i = 0; i < n; i++) pass(i); for (let i = 0; i < N; i++) a[i] = pass(i);
      yield;
    }
    return even({ a: out[0], b: out[1], sr, from: h / sr }, 0.15);
  }

  // ---- instruments of the two songs --------------------------------------------------------------------
  const BAND = Object.entries({
    // A skin as wide as a door, struck by three people who are not quite together, in an empty arena.
    n_tam: () => drum({ sec: 1.7, f: [58, 61.5, 55], late: [0, 0.011, 0.023], pan: [0, -0.7, 0.7], stick: 1 }),
    n_tam2: () => drum({ sec: 0.9, f: [96, 103], late: [0, 0.012], pan: [-0.45, 0.45], stick: 1.4 }),
    n_cuore: () => { const b = thump(49, 112, 0.026, 0.115), c = thump(104, 200, 0.022, 0.075), k = bp(250, 1.0), l = lp(1100); return each(0.62, (t) => l(Math.tanh(1.6 * (b(t) * 0.85 + c(t) * 0.8 + k(noise()) * dec(t, 0.042) * 8))) * Math.min(1, t / 0.004)); },
    // The floor: an A so low that only its overtones reach a phone.
    n_fondo: () => {
      const sr = 22050, n = 44096, a = new Float32Array(n), S = turn(12, (h) => (h === 1 ? 1 : h === 2 ? 0.62 : 0.55 / h)), H = turn(36, (h) => 1 / h ** 0.8), f = Math.round(55 * n / sr) / n, w = [f, f * 2 + 1 / n, f * 2 - 1 / n], l = lp(1500, sr);
      for (let i = 0; i < n; i++) { const k = 0.30 + 0.16 * Math.sin(TAU * i / n); a[i] = Math.tanh(1.4 * (read(S, w[0] * i) * 0.75 + (read(H, w[1] * i) * k + read(H, w[2] * i) * (0.6 - k)) * 0.8)); }
      for (let i = 0; i < n; i++) l(a[i]); for (let i = 0; i < n; i++) a[i] = l(a[i]); return even({ a, sr, from: 0 }, 0.4);
    },
    n_archi: () => players({ f: 220, n: 66144, sr: 22050, count: 7, cents: 11, soft: turn(12, (h) => 1 / h ** 1.6), hard: turn(36, (h) => 1 / h), open: () => 0.55, air: 0.05, body: [[290, 1.3, 0.6], [520, 1.6, 0.5], [1150, 1.5, 0.5], [2500, 1.2, 0.6]], top: 6200 }),
    n_corni: () => players({ f: 329.63, n: 55136, sr: 22050, count: 4, cents: 6, head: 0.42, late: 0.022, scoop: 0.018, soft: turn(7, (h) => [0, 1, 0.55, 0.24, 0.10, 0.045, 0.02, 0.01][h]), hard: turn(16, (h) => [0, 0.8, 1, 0.86, 0.66, 0.50, 0.38, 0.28, 0.21, 0.15, 0.11, 0.08, 0.06, 0.04, 0.03, 0.02, 0.015][h]), open: (t) => 0.42 + 0.5 * Math.min(1, t / 0.05) * dec(t - 0.05, 0.10), air: 0.012, body: [[430, 1.0, 0.5], [900, 1.2, 0.25]], top: 4200 }),
    n_ottoni: () => players({ f: 110, n: 66144, sr: 22050, count: 5, cents: 10.5, head: 0.30, late: 0.026, scoop: 0.022, soft: turn(14, (h) => 1 / (1 + (h / 4) ** 2.6)), hard: turn(40, (h) => 1 / (1 + (h / 11) ** 2.1)), open: (t) => 0.55 + 0.4 * Math.min(1, t / 0.04) * dec(t - 0.04, 0.12), air: 0.02, body: [[520, 1.1, 0.5], [1250, 1.3, 0.35]], top: 5200 }),
    // Bows that bounce: the engine of the song. Down and up.
    n_arco: () => bow(1), n_arco2: () => bow(0.35),
    n_salita: () => rise(4.2857),
  });
  /** Skins: the first modes of a round membrane, each dying at its own pace, the stick, and the room behind. */
  function* drum({ sec, f, late, pan, stick }) {
    const sr = 22050, n = Math.floor(sec * sr), a = new Float32Array(n), b = new Float32Array(n), M = [[1.594, 0.80, 0.22], [2.136, 0.66, 0.17], [2.296, 0.52, 0.15], [2.653, 0.50, 0.14], [2.918, 0.42, 0.12], [3.5, 0.40, 0.10], [4.06, 0.36, 0.085], [4.83, 0.28, 0.07], [5.6, 0.20, 0.06]];
    for (let j = 0; j < f.length; j++) {
      const from = Math.floor(late[j] * sr), N = n - from, v = new Float32Array(N), [gl, gr] = sides(pan[j]), c = bp(1500 + rnd() * 500, 0.8, sr), w = bp(330 + rnd() * 60, 1.4, sr), big = 0.9 + rnd() * 0.2; let ph = 0;
      const [k1, k2, k3] = [0.020, 0.14, 0.30].map((d) => Math.exp(-1 / (d * sr))); let e1 = 0.95, e2 = 0.10, e3 = 1.15;
      for (let i = 0; i < N; i++) { ph += (f[j] * (1 + e1 + e2)) / sr; v[i] = Math.sin(TAU * ph) * e3; e1 *= k1; e2 *= k2; e3 *= k3; } yield;
      for (const [r, g, d] of M) { const x = TAU * f[j] * r * (0.985 + rnd() * 0.03) / sr, q = Math.exp(-1 / (d * big * sr)), k1 = 2 * q * Math.cos(x), k2 = -q * q; let y1 = Math.sin(x) * q * g, y2 = 0; for (let i = 0, e = Math.min(N, Math.ceil(d * 6 * sr)); i < e; i++) { v[i] += y1; const y = k1 * y1 + k2 * y2; y2 = y1; y1 = y; } } yield;
      for (let i = 0, e = Math.min(N, 0.35 * sr); i < e; i++) { const t = i / sr, x = noise(); v[i] += (c(x) * dec(t, 0.006) * 5.5 + w(x) * dec(t, 0.055) * 6) * stick; }
      for (let i = 0; i < N; i++) { const x = Math.tanh(v[i] * 1.25); a[from + i] += x * gl; b[from + i] += x * gr; } yield;
    }
    // The arena answers: a few walls, then a cloud.
    const W = [[0.031, 0.20], [0.047, -0.16], [0.071, 0.13], [0.109, -0.10], [0.163, 0.07]], dry = [a.slice(), b.slice()];
    for (const [o, x, z, fc] of [[a, dry[1], 1, 330], [b, dry[0], 1.13, 360]]) {
      const l = lp(1100, sr), h = hp(110, sr), c = bp(fc, 0.5, sr), T = W.map(([d, g]) => [Math.floor(d * z * sr), g]);
      for (let i = 0; i < n; i++) { let y = 0; for (const [d, g] of T) if (i >= d) y += x[i - d] * g; const t = i / sr; o[i] = (o[i] + h(l(y)) + c(noise()) * 0.62 * Math.min(1, t / 0.05) * dec(t - 0.05, 0.42)) * Math.min(1, (n - i) / (0.35 * n)); } yield;
    }
    return { a, b, sr };
  }
  /** Five cellos and violas, the bow thrown at the string: a scratch, then the wood. hard: how much of the bow. D3. */
  function bow(hard) {
    const sr = 32000, S = turn(18, (h) => 1 / h ** 1.35), H = turn(44, (h) => 1 / h ** 0.78), P = [...Array(5)].map((_, v) => ({ f: 146.83 * 2 ** (((v - 2) * 4.5 + (rnd() - 0.5) * 3) / 1200), w: v ? rnd() * 0.009 : 0, p: rnd(), g: 0.8 + rnd() * 0.4 })), B = [[210, 1.4, 0.9], [430, 1.5, 0.8], [980, 1.4, 0.8], [2300, 1.1, 0.9]].map(([f, q, g]) => [bp(f, q, sr), g]), sc = bp(2700, 0.8, sr), l = lp(7000, sr), h = hp(75, sr);
    return each(0.42, (t) => {
      let x = 0; for (const p of P) { const q = t - p.w; if (q < 0) continue; const k = hard * (0.25 + 0.75 * dec(q, 0.045)), e = Math.min(1, q / 0.007) * (0.86 * dec(q, 0.075) + 0.14 * dec(q, 0.20)); p.p += (p.f * (1 + 0.010 * dec(q, 0.012))) / sr; x += (read(S, p.p) * (1 - k) + read(H, p.p) * k) * e * p.g; }
      x += sc(noise()) * dec(t, 0.010) * (0.5 + 1.4 * hard) * Math.min(1, t / 0.0015); let y = x * 0.4; for (const [f, g] of B) y += f(x) * g; return h(l(y));
    }, sr);
  }
  /** What comes before a great blow: air that opens, and a string pulled up by an octave. Stops dead. */
  function* rise(sec) {
    const sr = 22050, n = Math.floor(sec * sr), a = new Float32Array(n), b = new Float32Array(n), H = turn(24, (h) => 1 / h); let p = 0, q = 0, ya = 0, yb = 0, za = 0, zb = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, k = 1 - Math.exp((-TAU * (160 + 5200 * u ** 3)) / sr), e = u ** 2.6 * Math.min(1, (n - i) / (0.012 * sr)), f = 110 * 2 ** (u * u); p += f / sr; q += (f * 1.007) / sr;
      ya += (noise() - ya) * k; yb += (noise() - yb) * k; za += (ya - za) * 0.05; zb += (yb - zb) * 0.05; const s = read(H, p), z = read(H, q);
      a[i] = ((ya - za) * 1.5 + (s * 0.7 + z * 0.3) * 0.16 * (0.75 + 0.25 * Math.sin(TAU * 12 * u * sec))) * e; b[i] = ((yb - zb) * 1.5 + (s * 0.3 + z * 0.7) * 0.16 * (0.75 + 0.25 * Math.cos(TAU * 12 * u * sec))) * e; if (!(i & 16383)) yield;
    }
    return { a, b, sr };
  }

  // ---- the interface ------------------------------------------------------------------------------------------
  // Leather, felt and a little metal: short, dry, low. Heard a hundred times a day, so nothing sings and nothing hisses.
  const metal = (P) => (t) => { let s = 0; for (const [f, a, d] of P) s += Math.sin(TAU * f * t) * a * dec(t, d); return s; };
  const touch = {
    move: () => { const b = thump(290, 470, 0.005, 0.011), c = bp(1500 + rnd() * 500, 1.1), m = metal([[4300 + rnd() * 600, 0.10, 0.004]]); return each(0.05, (t) => b(t) * 0.55 + c(noise()) * dec(t, 0.0045) * 2.0 + m(t)); },
    press: () => { const b = thump(84, 250, 0.014, 0.040), s = bp(380 + rnd() * 60, 1.0), c = bp(1150 + rnd() * 250, 0.9), k = 0.97 + rnd() * 0.06, m = metal([[1870 * k, 0.20, 0.024], [2960 * k, 0.13, 0.016], [4410 * k, 0.06, 0.008]]); return each(0.19, (t) => Math.tanh(1.8 * (b(t) * 0.55 + s(noise()) * dec(t, 0.026) * 6.5 + c(noise()) * (dec(t, 0.006) + 0.5 * dec(t - 0.012, 0.009)) * 3.2)) * 0.85 + m(t) * Math.min(1, t / 0.0008)); },
    tab: () => { const b = thump(165, 340, 0.008, 0.020), c = bp(820 + rnd() * 160, 1.2), d = bp(2300, 1.5); return each(0.10, (t) => b(t) * 0.5 + c(noise()) * dec(t, 0.010) * 2.8 + d(noise()) * dec(t - 0.007, 0.005) * 0.9); },
    open: () => blade(0.50, 0.26, 150, 1500, 1), back: () => blade(0.30, 0.10, 150, 1350, -1, 0.215),
    no: () => { const a = thump(158, 250, 0.008, 0.030), b = thump(132, 205, 0.008, 0.040), s = bp(430, 1.1), q = 0.095; return each(0.27, (t) => Math.tanh(1.7 * (a(t) * 0.7 + (t > q ? b(t - q) * 0.6 : 0) + s(noise()) * (dec(t, 0.022) + 0.75 * dec(t - q, 0.028)) * 5))); },
    // The price is stamped, then a few coins, tuned to the music: A, C, E.
    buy: () => { const b = thump(60, 185, 0.016, 0.110), s = bp(380, 0.9), c = bp(1100, 0.8), C = [[0.085, 1760], [0.150, 2637], [0.205, 2093], [0.290, 3520], [0.375, 2637]].map(([t, f]) => ({ t, f: f * (0.997 + rnd() * 0.006) })); return each(0.85, (t) => { let v = Math.tanh(1.7 * (b(t) * 0.8 + s(noise()) * dec(t, 0.050) * 3.4 + c(noise()) * dec(t, 0.012) * 3)); for (const h of C) if (t > h.t) { const q = t - h.t; v += (Math.sin(TAU * h.f * q) * dec(q, 0.095) + 0.45 * Math.sin(TAU * h.f * 2.756 * q) * dec(q, 0.022)) * 0.17 * Math.min(1, q / 0.0012); } return v; }); },
    // A bank of lights: the contactor falls shut, the plate rings, the lamps begin to hum.
    light: () => { const b = thump(56, 170, 0.020, 0.13), c = bp(1650, 0.9), d = bp(640, 0.9), m = metal([[212, 0.50, 0.110], [331, 0.42, 0.090], [547, 0.34, 0.070], [873, 0.24, 0.050], [1460, 0.15, 0.030]]), l = lp(1100); return each(0.9, (t) => Math.tanh(1.5 * (b(t) * 0.62 + c(noise()) * (dec(t, 0.006) + 0.7 * dec(t - 0.024, 0.009)) * 4.2 + d(noise()) * (dec(t, 0.030) + 0.5 * dec(t - 0.024, 0.040)) * 5.0 + m(t) * Math.min(1, t / 0.0015))) * 0.9 + l(Math.tanh(4 * Math.sin(TAU * 100 * t)) + 0.5 * Math.sin(TAU * 300 * t)) * 0.11 * Math.min(1, t / 0.05) * dec(t - 0.05, 0.26)); },
    cut: () => { const b = thump(52, 96, 0.030, 0.055), l = lp(700), h = lp(160); return each(0.24, (t) => { const n = l(noise()), e = t < 0.045 ? (t / 0.045) ** 2 : dec(t - 0.045, 0.030); return b(t - 0.040) * 0.7 + (n - h(n)) * e * 2.6; }); },
  };
  /** Air opened by a blade of light that crosses the screen (side: from left to right, or back), low, with a thread of brightness on the edge. shut: it closes with a soft knock. */
  function blade(sec, top, lo, hi, side, shut = 0) {
    const sr = 22050, n = Math.floor(sec * sr), a = new Float32Array(n), b = new Float32Array(n), S = [0, 1].map(() => ({ y: 0, z: 0, low: hp(120, sr), air: hp(4800, sr) })); let p1 = 0, p2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, u = t / sec, e = t < top * sec ? ss(t / (top * sec)) : dec(t - top * sec, sec * 0.20), z = Math.min(1, (n - i) / (0.05 * sr)), q = 1 - Math.exp((-TAU * (lo + (hi - lo) * e * e)) / sr), p = sides(side * (u * 1.5 - 0.6)), d = shut ? t - shut : -1; p1 += (54 + 44 * dec(t, 0.10)) / sr; if (d > 0) p2 += (88 + 82 * dec(d, 0.012)) / sr;
      const low = Math.sin(TAU * p1) * e * 0.18 + Math.sin(TAU * p2) * dec(d, 0.030) * 0.5;
      S.forEach((s, j) => { s.y += (noise() - s.y) * q; s.z += (s.y - s.z) * q; const x = s.low(s.z) * 2.6 * e + s.air(noise()) * 0.030 * e ** 4; (j ? b : a)[i] = (x * (0.35 + 0.65 * p[j]) + low) * z; });
    }
    return { a, b, sr };
  }
  const UI = list(101, [['move', 3], ['press', 3], ['tab', 2], ['open', 1], ['back', 1], ['no', 1], ['buy', 1], ['light', 1], ['cut', 1]].flatMap(([k, n]) => Array.from({ length: n }, () => ['u_' + k, touch[k]])));
  /** How loud, and how soon the same one may be heard again: a finger that runs over a list must not play a rattle. */
  const TOUCH = { move: [0.14, 0.05], press: [0.24, 0.06], tab: [0.28, 0.05], open: [0.25, 0.12], back: [0.28, 0.10], no: [0.18, 0.20], buy: [0.28, 0.20], light: [0.42, 0.03, 0.30], cut: [0.16, 0.25] };

  // ---- the arena ----------------------------------------------------------------------------------------------
  /** Somebody up there calls a name; from here there are no words, only a mouth that opens. */
  const call = () => { const sr = 16000, f0 = 150 + rnd() * 170, V = [[720, 1180], [520, 900], [560, 1700]], u = V[Math.floor(rnd() * 3)], A = bp(u[0], 5, sr), B = bp(u[1], 6, sr), C = bp(2650, 5, sr), two = rnd() < 0.5, len = 0.30 + rnd() * 0.35, bend = 0.10 + rnd() * 0.16; let ph = 0; return each(two ? len * 2 + 0.25 : len + 0.3, (t) => { const q = two && t > len + 0.12 ? t - len - 0.12 : t, e = Math.min(1, q / 0.05) * (q < len ? 1 : dec(q - len, 0.06)) * (q === t && two && t > len ? dec(t - len, 0.03) : 1); ph += (f0 * (q === t ? 1 : 1.12) * (1 + bend * Math.sin(Math.PI * Math.min(1, q / len)) + 0.012 * Math.sin(TAU * 5.5 * t))) / sr; const s = ((ph % 1) * 2 - 1) * 0.8 + noise() * 0.35; return (A(s) * 1.3 + B(s) + C(s) * 0.3) * e; }, sr); };
  const HALL = list(201, [
    ['a_voce', call], ['a_voce', call], ['a_voce', call], ['a_voce', call],
    // A press photographer at the ring: the mirror, the curtain, the mirror again.
    ...[0, 1].map((v) => ['a_foto', () => { const c = bp(3300 + v * 500, 1.3), d = bp(1500, 1.2), b = thump(210, 380, 0.006, 0.010), q = 0.060 - v * 0.018; return each(0.16, (t) => { const n = noise(); return b(t) * 0.3 + (c(n) * 1.8 + d(n)) * (dec(t, 0.0035) + 0.45 * dec(t - 0.012, 0.003) + 0.85 * dec(t - q, 0.004) + 0.35 * dec(t - q - 0.014, 0.006)); }); }]),
    // A few hands here and there.
    ['a_mani', function* () { const sr = 22050, n = Math.floor(1.8 * sr), a = new Float32Array(n), b = new Float32Array(n); for (let p = 0; p < 9; p++) { const f = 900 + rnd() * 900, c = bp(f, 1.6, sr), beat = 0.20 + rnd() * 0.09, from = rnd() * 0.35, last = 0.9 + rnd() * 0.7, [gl, gr] = sides(rnd() * 1.8 - 0.9), g = 0.4 + rnd() * 0.6; for (let t = from; t < last; t += beat * (0.94 + rnd() * 0.12)) { const i0 = Math.floor(t * sr), e = Math.min(n, i0 + 1300); for (let i = i0; i < e; i++) { const x = c(noise()) * dec((i - i0) / sr, 0.011) * g; a[i] += x * gl; b[i] += x * gr; } } yield; } return { a, b, sr }; }],
    ['a_fischio', () => { let ph = 0; const c = bp(2300, 3); return each(0.62, (t) => { const f = t < 0.16 ? 1750 + 4200 * t : 2420 - 900 * Math.sin((Math.PI * Math.min(1, (t - 0.16) / 0.40)) / 2) ** 3 + 260 * Math.sin((Math.PI * (t - 0.16)) / 0.4); ph += (TAU * f) / SR; return (Math.sin(ph) + c(noise()) * 0.5) * Math.min(1, t / 0.03) * Math.min(1, Math.max(0, 0.60 - t) / 0.10) * (0.55 + 0.45 * Math.abs(Math.sin((Math.PI * (t - 0.02)) / 0.29))); }); }],
  ]);
  /** What happens in the scene, played with the sounds of the fights: which one when it is light, which when it is hard; how loud; how fast. */
  const CROWD = ['voice', 'photo', 'clap', 'whistle', 'ooh', 'roar']; // who came to watch is of the volume of the crowd, however near he is
  const FAR = { bag: ['body', 'heavy', 0.29, 0.86], glove: ['jab', 'heavy', 0.32, 1], block: ['block', 'block', 0.34, 1], pads: ['block', 'jab', 0.36, 1.2], body: ['body', 'body', 0.34, 1], step: ['step', 'step', 0.20, 1], hop: ['step', 'board', 0.35, 0.8], whip: ['swish', 'swish', 0.24, 2.0], air: ['swish', 'whoosh', 0.26, 1.15], ropes: ['swish', 'swish', 0.30, 0.6], bell: ['bell', 'bell', 0.28, 1], photo: ['a_foto', 'a_foto', 0.40, 1], voice: ['a_voce', 'a_voce', 0.18, 1], clap: ['a_mani', 'a_mani', 0.30, 1], whistle: ['a_fischio', 'a_fischio', 0.06, 1], ooh: ['c_ooh', 'c_ooh', 0.30, 1], roar: ['c_ooh', 'c_roar', 0.42, 1] };

  // ---- the score ------------------------------------------------------------------------------------------
  // 6/8, twelve sixteenths to the bar, 56 beats a minute: a heart at rest, and 112 steps for whoever walks to the ring.
  // One idea of four notes, E D C A, in the rhythm of the name: OATH – of-the – RING. The bell says it as in the song of the gym, the horns twice as slow,
  // the bows run through it all the time. Seven parts of eight bars, two minutes; the last chord falls on the first blow of the first part.
  /** b: the bass; t: trombones from the bottom up; s: strings; p: the note the bows come back to; o: where they go in between (four by three, then three by four); v: the root for the voices. */
  const CHORD = Object.fromEntries(Object.entries({
    Am: 'A1 | A2 E3 A3 C4 | A3 E4 C5 | A2 | E3 D3 C3 D3 E3 C3 B2 | A3', F: 'F1 | F2 C3 A3 C4 | A3 F4 C5 | A2 | E3 D3 C3 D3 E3 D3 C3 | F3', Dm: 'D2 | D3 F3 A3 D4 | A3 F4 D5 | A2 | F3 E3 D3 E3 F3 D3 E3 | D3', E: 'E1 | E2 B2 G#3 B3 | G#3 E4 B4 | G#2 | E3 D3 B2 D3 E3 B2 D3 | E3',
    'F/A': 'A1 | A2 F3 A3 C4 | A3 F4 C5 | A2 | E3 D3 C3 D3 E3 D3 C3 | F3', 'E/A': 'A1 | A2 E3 G#3 D4 | G#3 E4 D5 | A2 | E3 D3 B2 D3 E3 B2 D3 | E3', C: 'C2 | C3 G3 C4 E4 | G3 E4 C5 | G2 | E3 D3 C3 D3 E3 C3 D3 | C4', G: 'G1 | G2 D3 G3 B3 | G3 D4 B4 | G2 | E3 D3 B2 D3 E3 B2 D3 | G3', Bb: 'Bb1 | Bb2 F3 Bb3 D4 | Bb3 F4 D5 | Bb2 | F3 D3 Bb2 D3 F3 D3 C3 | Bb3',
  }).map(([k, v]) => { const [b, t, s, p, o, r] = v.split(' | ').map((x) => x.split(' ').map(num)); return [k, { b: b[0], t, s, p: p[0], o, v: r[0] }]; }));
  /** A bar of drums: the wide skin over the small ones, how hard from 0 to 9. */
  const DRUM = {
    '.': '............ ............', A: '9........... ............', B: '7........3.. ............', C: '8........5.. ......3.....', D: '6..5....4... ..........34', E: '8..6..7..6.. ..3..3..3456',
    F: '9.....6..4.. ...5.5...565', G: '9...7...7... ..4...5...56', H: '9...8...8.88 ..5..65.6789', R: '....3...5.6. 233343444545', S: '6..6..7..7.8 556566677889',
  };
  /** Eight bars. Every row has a digit a bar: how much of that player, from 0 to 9. tunes: who sings, from which bar, what, and if only the first time round (0) or the second (1). gong, rise: at the first bar, from which bar.
   *  stop: the sixteenth of the last bar where everybody holds his breath, before the great blow. */
  const PARTS = [
    { name: 'buio', ch: 'Am Am Am Am F/A F/A E/A E/A', drum: 'A.......', heart: '..777788', low: '76666667', bows: '65420000', tick: '54310000', strings: '.5667777', brass: '8.....36', choir: '........', tune: '88886677', gong: 5, tunes: [['bell', 0, 'E5 . . . D5 C5 | . . . A4 . .'], ['far', 4, 'E4 . . . D4 C4 | . . . A3 . . | D4 . . . C4 B3 | . . . G#3 . .']] },
    { name: 'passi', ch: 'Am Am F F Dm Dm E E', drum: 'B.B.B.BC', heart: '77665544', low: '66666677', bows: '56666677', tick: '45555566', strings: '65555567', brass: '....3346', choir: '........', tunes: [['far', 4, 'F4 . . . E4 D4 | . . . A3 . . | E4 . . . D4 B3 | . . . G#3 . .', 1]] },
    { name: 'giuramento', ch: 'Am Am F F Dm Dm E E', drum: 'CBCBCBCE', heart: '........', low: '77777777', bows: '66666677', tick: '55555556', strings: '55555566', brass: '44444567', choir: '........', tune: '66666778', tunes: [['horns', 0, 'E4 . . . . . | . . D4 . C4 . | . . . . . . | A3 . . . . . | D4 . . . . . | . . C4 . B3 . | . . . . . . | G#3 . . . . .'], ['string', 3, '. . C5 . A4 F4', 1], ['string', 7, '. . B4 . G#4 E4', 1]] },
    { name: 'folla', ch: 'Am F Dm E Am F Dm E', drum: 'FGFGFGFH', heart: '........', low: '88888888', bows: '77777788', tick: '66666667', strings: '66666677', brass: '66676678', choir: '55555566', tune: '77888889', gong: 4, tunes: [['horns', 0, 'E4 . . . D4 C4 | . . . A3 . . | F4 . . . E4 D4 | . . . B3 . . | A3 . . . C4 D4 | . . . E4 . . | F4 . . . E4 D4 | . . . G#3 . .']] },
    { name: 'respiro', ch: 'F F C C Dm Dm E E', drum: '........', heart: '87777777', low: '65555556', bows: '30000000', tick: '3.......', strings: '66666667', brass: '........', choir: '44444444', tune: '88888888', tunes: [['string', 0, 'A4 . . . C5 D5 | . . . E5 . .'], ['string', 4, 'A4 . . . C5 D5 | . . . F5 . . | E5 . . . D5 B4 | . . . G#4 . .', 0], ['far', 4, 'A3 . . . C4 D4 | . . . F4 . . | E4 . . . D4 B3 | . . . G#3 . .', 1]] },
    { name: 'salita', ch: 'Am Am G G F F E E', drum: 'B.CDCDRS', heart: '66......', low: '55566778', bows: '44556678', tick: '34455678', strings: '45556678', brass: '....3459', choir: '........', tune: '45566789', rise: 6, stop: 10, tunes: [['horns', 0, 'E4 . . . D4 E4 | . . . . . . | G4 . . . F4 G4 | . . . . . . | A4 . . . G4 A4 | . . . . . . | B4 . . . . . | . . . . . .']] },
    { name: 'titolo', ch: 'Am F Dm E Am F Bb E', drum: 'FGFHFGFH', heart: '........', low: '99999999', bows: '88888889', tick: '77777778', strings: '77778899', brass: '88888899', choir: '66666688', tune: '88889999', gong: 7, tunes: [['horns', 0, 'E4 . . . D4 C4 | . . . A3 . . | F4 . . . E4 D4 | . . . B3 . . | A3 . . . C4 D4 | . . . E4 . . | F4 . . . A4 G#4 | . . . E4 . .'], ['high', 0, 'E5 . . . . . | F5 . . . . . | F5 . . . . . | E5 . . . . . | A5 . . . . . | A5 . . . . . | Bb5 . . . . . | B5 . . . . .']] },
  ];
  // Ready to be read: how many sixteenths each note of a tune lasts, chords and rows as numbers.
  const row = (s) => [...s].map((x) => (x === '.' ? 0 : +x / 9));
  for (const P of PARTS) {
    P.ch = P.ch.split(' ').map((k) => CHORD[k]); for (const k of ['heart', 'low', 'bows', 'tick', 'strings', 'brass', 'choir', 'tune']) P[k] = row(P[k] || '........'); P.drum = [...P.drum].map((k) => DRUM[k].split(' ').map(row));
    P.song = {}; for (const [who, bar, tune, when] of P.tunes) { const N = line(tune).flat(), at = N.map((m, i) => (m === null ? -1 : i)).filter((i) => i >= 0); at.forEach((i, j) => { (P.song[bar * 12 + i * 2] = P.song[bar * 12 + i * 2] || []).push([who, N[i], ((at[j + 1] ?? N.length) - i) * 2, when]); }); }
  }
  const part = (n) => PARTS.findIndex((p) => p.name === n);
  const SONGS = { lobby: { dq: 56, night: 1, form: PARTS.map((_, i) => i) }, entrance: { dq: 56, night: 1, walk: 1, lead: 2, form: [part('folla'), part('titolo')] } };
  /** Two bars before the walk begins: the drums run, the air opens. */
  const RUN = ['R', 'S'].map((k) => DRUM[k].split(' ').map(row));

  // ---- the players -------------------------------------------------------------------------------------------
  const ROOT = { n_fondo: 33, n_archi: 57, n_corni: 64, n_ottoni: 45, n_arco: 50, n_arco2: 50, i_voice: 57, bell: 78.05, gong: 42.65 };
  const up = (m) => 2 ** (m / 12);
  /** How loud each one is when his digit is 9. */
  const MIX = { all: 0.60, tam: 0.66, tam2: 0.66, heart: 0.72, low: 0.40, bows: 0.95, tick: 0.62, strings: 0.44, high: 0.26, brass: 0.50, horns: 1.05, far: 0.66, bell: 0.27, string: 1.0, choir: 0.66, gong: 0.55, rise: 0.40, foot: 0.55, clap: 0.30, tamb: 0.42 };

  class Night {
    constructor(S) { this.S = S; this.left = 0; this.solo = null; this.skin = {}; this.held = []; this.said = {}; this.hall = 0; this.clock = 0; this.wait = 0; this.next = { voice: 4, photo: 3, clap: 15, whistle: 26, ooh: 34 }; }
    /** Five groups of players on their way to the mixer: each opens and closes with the heat of the scene, strings and brass also grow darker or brighter. Then the hall. */
    wire(c) {
      this.c = c; const S = this.S, g = (v, ...to) => { const n = c.createGain(); n.gain.value = v; for (const x of to) n.connect(x); return n; }, f = (type, hz, q, ...to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; try { n.frequency.automationRate = 'k-rate'; } catch { /* as it is */ } for (const x of to) n.connect(x); return n; };
      this.wet = g(S.vol.music * 0.5, S.room); this.echo = g(0, f('highpass', 170, 0.5, this.wet)); this.out = g(0); this.open = false;
      const echo = (v) => g(v, this.echo);
      this.dark = { strings: f('lowpass', 2400, 0.3, this.out, echo(0.5)), brass: f('lowpass', 900, 0.4, this.out, echo(0.6)) };
      this.bus = { drums: g(1, this.out, echo(0.22)), low: g(1, this.out), bows: g(1, this.out, echo(0.30)), strings: g(1, this.dark.strings), brass: g(1, this.dark.brass), air: g(1, this.out, echo(1.5)) };
      this.H = -1;
      this.away = f('lowpass', 1500, 0.3, S.amb, g(0.8, S.sendAmb)); this.people = g(0, this.away);
    }
    volume(v) { if (this.c) this.wet.gain.setTargetAtTime(v * 0.5, this.c.currentTime, 0.05); }

    // ---- music ---------------------------------------------------------------------------------------------
    /** A song of the night begins or ends: the door of the hall opens at once, and closes behind the others. Behind a closed door nothing costs. */
    turn(was, now, t, step) {
      const on = SONGS[now]; if (was === 'lobby') this.left = step;
      for (const h of this.held) if (h.end > t) { h.G.cancelScheduledValues(t); h.G.setTargetAtTime(0, t, 0.07); try { h.s.stop(t + 0.45); } catch { /* over */ } } this.held = []; this.skin = {};
      if (on && !this.open) { this.out.connect(this.S.mus); this.open = true; } this.shut = on ? 0 : t + 1.6;
      for (const n of [this.out, this.echo]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(on ? MIX.all : 0, t, on ? 0.004 : 0.22); }
      return now === 'lobby' ? Math.ceil(this.left / 96) * 96 : 0; // the lobby is taken up again from the part after the one where it was left
    }
    /** One note: a source and a gain. Loops need how long (len); a: how slowly it comes, z: how slowly it goes. When the page was busy and it is too late, a blow is dropped and a long note comes in now. */
    tone(name, t, v, to, { m, r = 1, len = 0, a = 0, z = 0.08 } = {}) {
      const B = this.S.buf[name], c = this.c, late = c.currentTime - t; if (!B || v < 0.003) return null;
      if (late > 0.03) { if (len - late < 0.15) return null; len -= late; t += late; a = Math.max(a, 0.05); }
      const s = c.createBufferSource(), g = c.createGain(), b = B[0], G = g.gain; s.buffer = b; s.playbackRate.value = m === undefined ? r : up(m - ROOT[name]);
      if (b.from !== undefined) { s.loop = true; s.loopStart = b.from; s.loopEnd = b.duration; }
      if (a) { G.setValueAtTime(0, t); G.setTargetAtTime(v, t, a / 3); } else G.setValueAtTime(v, t);
      s.connect(g); g.connect(to); s.start(t);
      if (len) { G.setTargetAtTime(0, t + len, z / 3); s.stop(t + len + z * 1.7); this.held = this.held.filter((h) => h.end > c.currentTime); this.held.push({ G, s, end: t + len + z }); }
      return { G, s };
    }
    /** A skin that is struck again forgets the blows before the last two. */
    strike(name, t, v, r) { const V = this.tone(name, t, v, this.bus.drums, { r: r * (0.98 + Math.random() * 0.04) }), L = (this.skin[name] = this.skin[name] || []); if (!V) return; L.push(V); if (L.length > 2) { const old = L.shift(); old.G.setTargetAtTime(0, t, 0.04); old.s.stop(t + 0.2); } }
    /** The heat of the scene, 0 to 1, moves groups and colours at any moment, not only when a note begins. */
    warm(H) {
      if (Math.abs(H - this.H) < 0.012) return; const t = this.c.currentTime, B = this.bus, k = (a, b) => ss((H - a) / (b - a)), T = this.H < 0 ? 0.001 : 0.25, set = (n, v) => n.gain.setTargetAtTime(v, t, T); this.H = H;
      set(B.drums, 0.35 + 0.65 * k(0.15, 0.55) + 0.25 * k(0.6, 1)); set(B.low, 0.8 + 0.2 * k(0.1, 0.5)); set(B.bows, 0.45 + 0.55 * k(0.15, 0.5) + 0.2 * k(0.6, 1)); set(B.strings, 0.85 + 0.15 * k(0.1, 0.5)); set(B.brass, 0.35 + 0.65 * k(0.15, 0.55) + 0.25 * k(0.6, 1));
      this.dark.strings.frequency.setTargetAtTime(900 * 7 ** k(0, 0.9), t, T); this.blow = 0.55 + 0.45 * k(0.15, 0.6) + 0.5 * k(0.6, 1);
    }
    /** One sixteenth: n from the beginning of the song, t0 when, st how long. */
    step(song, n, t0, st, H) {
      this.warm(H); const lead = song.lead * 12 || 0, k = n % 12, t = t0 + (Math.random() - 0.5) * 0.006, M = MIX, B = this.bus, on = (w) => !this.solo || this.solo.includes(w), hum = () => 0.92 + Math.random() * 0.16; // solo: one player alone, for the bench
      const skins = (D) => { if (on('tam') && D[0][k]) this.strike('n_tam', t, M.tam * D[0][k] ** 1.5 * hum(), 1); if (on('tam2') && D[1][k]) this.strike('n_tam2', t, M.tam2 * D[1][k] ** 1.5 * hum(), k % 2 ? 1.12 : 1); };
      if (n < lead) { skins(RUN[Math.floor(n / 12)]); if (n === 0) this.leadIn(t0, st, on); return; }
      const q = n - lead, bar = Math.floor(q / 12), P = PARTS[song.form[Math.floor(bar / 8) % song.form.length]], b = bar % 8, X = P.ch[b], pass = Math.floor(bar / (8 * song.form.length)) % 2, end = P.stop && b === 7 ? P.stop : 12;
      if (k >= end) return;
      skins(P.drum[b]);
      if (song.walk && k % 3 === 0 && on('walk')) { const s = k / 3; this.strike('n_tam2', t, M.foot * (s % 2 ? 0.75 : 1), s % 2 ? 0.88 : 0.76); this.tone('i_tamb', t, M.tamb * (s % 2 ? 1 : 0.6), B.drums, { r: 0.8 }); if (s % 2) this.tone('i_clap', t0 + Math.random() * 0.012, M.clap, B.air, { r: 0.8 + Math.random() * 0.12 }); } // the hall beats the time of his steps, four to the bar
      if (on('heart') && P.heart[b] && (k === 0 || k === 2 || (P.heart[b] > 0.8 && (k === 6 || k === 8)))) this.tone('n_cuore', t0, M.heart * P.heart[b] * (k % 6 ? 0.62 : 1) * (k > 5 ? 0.7 : 1), B.drums, { r: k % 6 ? 1.14 : 1 });
      // the floor: one long note a bar, and a step before the next
      if (on('low') && P.low[b]) { const two = P.low[b] > 0.7; if (k === 0) this.tone('n_fondo', t0, M.low * P.low[b], B.low, { m: X.b, len: st * (two ? 8.6 : end), a: 0.02, z: 0.12 }); if (k === 9 && two) this.tone('n_fondo', t0, M.low * P.low[b] * 0.85, B.low, { m: X.b, len: st * Math.min(2.6, end - 9), a: 0.015, z: 0.1 }); }
      // bows: four groups of three, then three of four
      const w = b % 2 ? 4 : 3, head = k % w === 0;
      if (on('bows') && P.bows[b]) { const m = head ? X.o[(b % 2 ? 4 : 0) + k / w] : X.p, v = M.bows * P.bows[b] * (head ? 1 : k % w === 2 ? 0.42 : 0.5) * hum(); this.tone(head ? 'n_arco' : 'n_arco2', t, v, B.bows, { m }); if (head && P.bows[b] > 0.7) this.tone('n_arco2', t + 0.004, v * 0.5, B.bows, { m: m + 12 }); }
      if (on('tick') && P.tick[b]) this.tone('i_hat', t, M.tick * P.tick[b] ** 1.5 * (head ? 1 : 0.45) * hum(), B.bows, { r: head ? 0.86 : 1 });
      if (k === 0) { this.chord(P, b, X, t0, st, on); if (b === 0 && P.gong && on('gong')) this.tone('gong', t0, M.gong * P.gong / 9, B.air, { m: 33 }); if (b === P.rise && on('rise')) this.tone('n_salita', t0, M.rise, B.air, { r: 4.2857 / ((12 + (P.stop || 12)) * st) }); }
      for (const [who, m, len, when] of P.song[b * 12 + k] || []) if (on(who) && when !== 1 - pass) this.sing(who, m, Math.min(len, 84 + (P.stop || 12) - b * 12 - k) * st, t0, P.tune[b] || 0.8);
    }
    chord(P, b, X, t, st, on) {
      const M = MIX, B = this.bus, same = b % 2 && P.ch[b - 1] === X, two = !(b % 2) && P.ch[b + 1] === X, L = (two ? 24 : 12) * st - (P.stop && b + (two ? 1 : 0) === 7 ? (12 - P.stop) * st : 0); if (same) return;
      if (on('strings') && P.strings[b]) for (const m of X.s) this.tone('n_archi', t, M.strings * P.strings[b], B.strings, { m, len: L, a: Math.min(0.5, L * 0.2), z: P.stop && b > 5 ? 0.2 : 0.35 });
      if (on('brass') && P.brass[b]) { // they swell towards the next chord: the note stays, the bell of the horn opens
        const v = P.brass[b], z = two ? P.brass[b + 1] : v, F = this.dark.brass.frequency, o = this.blow || 1;
        for (const m of X.t) { const V = this.tone('n_ottoni', t, M.brass * v, B.brass, { m, len: L - 0.06, a: 0.03, z: 0.2 }); if (V) { V.G.setTargetAtTime(M.brass * v * 0.55, t + 0.05, 0.25); V.G.setTargetAtTime(M.brass * Math.max(v, z), t + L * 0.45, L * 0.16); } }
        F.setTargetAtTime((500 + 1900 * v ** 2) * o, t, 0.02); F.setTargetAtTime((360 + 700 * v) * o, t + 0.10, 0.22); F.setTargetAtTime((500 + 2300 * z ** 2) * o, t + L * 0.45, L * 0.20);
      }
      if (on('choir') && P.choir[b]) this.tone('i_voice', t, M.choir * P.choir[b], B.air, { m: X.v - 12, len: L - 0.1, a: 0.12, z: 0.7 });
    }
    sing(who, m, len, t, k) {
      const M = MIX, B = this.bus;
      if (who === 'horns' || who === 'far') { const v = M[who] * k, V = this.tone('n_corni', t, v, who === 'far' ? B.air : B.bows, { m, len: len - 0.03, a: 0.02, z: 0.14 }); if (V && len > 1) { V.G.setTargetAtTime(v * 0.72, t + 0.15, 0.3); V.G.setTargetAtTime(v * 0.95, t + len * 0.55, len * 0.2); } }
      if (who === 'high') this.tone('n_archi', t, M.high * k, B.strings, { m, len, a: 0.25, z: 0.4 });
      if (who === 'bell') { this.tone('bell', t, M.bell * k, B.air, { m }); this.tone('bell', t, M.bell * k * 0.6, B.air, { m: m - 12 }); } // the bell of the ring, and a great one under it
      if (who === 'string') this.S.string(m, t, M.string * k, 1, 0, B.air);
    }
    leadIn(t, st, on) { const E = CHORD.E; if (on('rise')) this.tone('n_salita', t, MIX.rise * 1.3, this.bus.air, { r: 4.2857 / (24 * st) }); if (on('low')) this.tone('n_fondo', t, MIX.low * 0.7, this.bus.low, { m: E.b, len: 23.6 * st, a: 0.03 }); this.chord({ ch: [E, E], brass: [0.3, 0.95], strings: [0.5, 0.8], choir: [0, 0] }, 0, E, t, st, on); }
    /** Where the music is as it is heard now, for cuts, lights and steps that want to fall on it. In seconds: how long to the next step (four to the bar), to the next bar, to the next part, to the next great blow. */
    beat() {
      const S = this.S, G = SONGS[S.song], c = this.c; if (!G || c.state !== 'running' || !(S.next > 0)) return null;
      const st = 60 / G.dq / 6, n = S.step - (S.next - c.currentTime + (c.outputLatency || c.baseLatency || 0)) / st, lead = (G.lead || 0) * 12, q = n - lead, i = Math.floor(q / 96), to = (x) => Math.max(0, x - n) * st, F = G.form, P = PARTS[F[((i % F.length) + F.length) % F.length]];
      let blow = lead; if (q >= 0) for (let j = i + 1; ; j++) if (PARTS[F[j % F.length]].gong) { blow = lead + j * 96; break; }
      return { song: S.song, part: q < 0 ? 'lead' : P.name, step: to((Math.floor(n / 3) + 1) * 3), bar: to((Math.floor(n / 12) + 1) * 12), next: to(q < 0 ? lead : lead + (i + 1) * 96), blow: to(blow), barTime: st * 12 };
    }

    // ---- the interface ---------------------------------------------------------------------------------------
    /** move, press, tab, open, back, no, buy, light, cut. k: how strong, r: pitch, pan, at: seconds from now; light also i and n: the first, second… of so many banks. */
    ui(kind, { k = 1, r = 1, pan = 0, at = 0, i = -1, n = 1 } = {}) {
      const U = TOUCH[kind], c = this.c; if (!U) return null; const t = (c ? c.currentTime : 0) + at; if (c && Math.abs(t - (this.said[kind] ?? -9)) < U[1]) return null; this.said[kind] = t;
      if (i >= 0) { pan = n > 1 ? (i / (n - 1)) * 1.3 - 0.65 : 0; r *= 1.06 - 0.12 * (i / Math.max(1, n - 1)); }
      return this.S.play('u_' + kind, { v: U[0] * k, r, pan, at, room: U[2] });
    }

    // ---- the arena --------------------------------------------------------------------------------------------
    /** Something of the scene. k: how hard, 0 to 1. at and eye: where it happens and the camera; or pan (-1 to 1) and near (0 to 1) by hand. */
    far(kind, { k = 0.6, at = null, eye = null, pan = 0, near = 0.4, r = 1, wait = 0 } = {}) {
      const F = FAR[kind], S = this.S; if (!F) return null;
      if (at && eye) { const e = eye.matrixWorldInverse.elements, x = e[0] * at.x + e[4] * at.y + e[8] * at.z + e[12], y = e[1] * at.x + e[5] * at.y + e[9] * at.z + e[13], z = e[2] * at.x + e[6] * at.y + e[10] * at.z + e[14], d = Math.hypot(x, y, z) || 1; pan = clamp(x / d, -1, 1) * 0.8; near = 1 - ss((d - 1.5) / 13); }
      const close = near > 0.55; return S.play(k > 0.6 ? F[1] : F[0], { v: F[2] * (0.35 + 0.65 * k) * (0.25 + 0.75 * near ** 1.5), r: F[3] * r * (1.06 - 0.10 * k), pan, at: wait, room: close ? 0.22 : 0, bus: !close ? this.away : CROWD.includes(kind) ? S.amb : S.sfx });
    }
    /** Every frame. The murmur breathes; now and then a voice, a camera, some hands, far away. */
    update(dt) {
      const c = this.c, S = this.S, L = this.hall; if (!c || c.state !== 'running') return;
      if (this.shut && c.currentTime > this.shut) { this.out.disconnect(); this.open = false; this.shut = 0; }
      this.clock += dt; if ((this.wait -= dt) > 0) return; this.wait = 0.2;
      const T = this.clock, w = 1 + 0.24 * Math.sin(T * 0.47) + 0.16 * Math.sin(T * 0.29 + 1) + 0.10 * Math.sin(T * 1.13 + 2); this.people.gain.setTargetAtTime(L * w * 0.16, c.currentTime, 0.4); this.away.frequency.setTargetAtTime(900 + 2300 * L, c.currentTime, 0.4);
      if (L < 0.05) return; const N = this.next, now = (who, least, most) => { if (T < N[who]) return false; N[who] = T + (least + Math.random() * (most - least)) / (0.4 + 0.6 * L); return true; }, side = () => Math.random() * 1.7 - 0.85, near = 0.25 + 0.6 * L;
      if (now('voice', 3, 9)) this.far('voice', { k: Math.random() * 0.6, pan: side(), near: near * (0.5 + Math.random() * 0.5) });
      if (now('photo', 2, 9)) { const pan = side(), n = Math.random() < 0.3 ? 3 : 1; for (let i = 0; i < n; i++) this.far('photo', { k: 0.4, pan, near: near * 0.9, wait: i * 0.19 }); }
      if (now('clap', 14, 34)) this.far('clap', { k: Math.random() * 0.7, near }); if (now('whistle', 24, 60)) this.far('whistle', { k: 0.4, pan: side(), near }); if (now('ooh', 28, 60)) this.far('ooh', { k: Math.random() * 0.5, pan: side() * 0.5, near, r: 0.92 + Math.random() * 0.12 });
    }
  }
  return { UI, BAND, HALL, SONGS, Night, PARTS, TOUCH, FAR };
}
