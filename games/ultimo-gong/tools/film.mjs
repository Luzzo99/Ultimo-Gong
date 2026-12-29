// The promotional film, made of the game itself: its pictures, its sounds, its music and, in its type, a few words. What is seen, heard and written is in film_shots.mjs; here is how it is made. It needs Playwright, as the pictures of the shop
// do, and ffmpeg with ffprobe (apt install ffmpeg, brew install ffmpeg); nothing is taken from anywhere else.
//   node tools/film.mjs /some/folder wide                    1920x1080, for YouTube, and with its address for Google Play
//   node tools/film.mjs /some/folder tall                    1080x1920, for a phone, and cut from the middle of it 886x1920, the size that Apple asks of the iPhones of today
//   node tools/film.mjs /some/folder tall draft              small and quick, to judge times and cuts before the good one
//   node tools/film.mjs /some/folder wide en                 with the English words: the pictures are the same, only the words are drawn again
//   node tools/film.mjs /some/folder wide minutes=4.5        stops after that long, with 75, if there is still something to do: the same line again goes on from there. It may be stopped at any moment too
//   node tools/film.mjs /some/folder wide hook finisher      only these shots, each one a film of its own, with its sound and without music or words
// Beside the film a sheet of its pictures, five a second with the second under each, and its sound in a file of its own. Run node tools/make_sw.mjs before: the film is of one version of the game, and a shot made with another is made again.
// Without a graphics card a cut of the good one takes more than half an hour of a computer that does nothing else, so its shots may be made on as many computers as there are, each with the same version of the game, and joined on another. All that has to be carried is the folder of each shot, /some/folder/wide/hook, to the same place in the folder of
// the computer that joins: the pictures, the sound, what happened in it, and the key that says of what they are, in which there is nothing of the place or of the computer. This is how .github/workflows/oath-film.yml makes it, on the free machines of GitHub.
//   node tools/film.mjs list                                 the cuts and the shots that there are
//   node tools/film.mjs /some/folder wide hook pictures      on each of them: that shot and nothing else, without ffmpeg
//   node tools/film.mjs /some/folder wide join               on the last one: no shot is made here, those that are there are joined; if some are missing it says which. The browser is needed only for the music and the words. THREADS=4: how many processors ffmpeg may use, two if nobody says it
// The clock of the page is moved by hand (shoot.mjs), two steps of the game for a picture: the film is even whatever the computer, and a computer without a graphics card only takes longer, a second or two for a picture of the good one. The sound has the
// same clock: instead of playing, the game writes on a tape that stops at every picture until the game has taken its steps, so a blow is heard on the picture where it lands. The music is that of the hall, played from its score at the length of the film.
// Never in the repository: neither the film nor its pictures.
// What the shops take. Apple, App Store Connect, «App preview specifications» (developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications, read in December 2026): from 15 to 30 seconds, no more than 30 pictures a
// second, 500 MB, H.264 up to High 4.0 at about 10-12 Mbit/s, AAC stereo 256 kbit/s at 44.1 or 48 kHz; upright 886x1920 for the iPhones without a round button, 1080x1920 for the larger ones that have it; the picture shown before it starts is the one at 5 seconds, unless another is chosen.
// Google Play wants no file but the whole address of a video on YouTube, public or not listed, without advertisements and open to every age (support.google.com/googleplay/android-developer/answer/9866151).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { browse, serve, stale, visit, WEB } from './shoot.mjs';
import { version } from './store_rules.mjs';
import { at, BEAT, CARDS, CUTS, END, FPS, LINES, MUSIC, plan, SHOTS } from './film_shots.mjs';

export const RATE = 48000; // of the sound, samples a second
const LOUD = -16, PEAK = -1, MOST = 60e6; // LUFS, dBTP; bytes of a film
const HITS = { hit: 1, block: 0.5, finish: 1.3, knockdown: 1.6, gong: 1.6, thud: 1, judge: 0.6 }; // how far the music steps back for each of them
const KEY = 4; // to be changed when the pictures of the same shot are no longer the same because of this file

/** In the page, after what shoot.mjs puts there: whatever would still go by the real clock goes by the one moved by hand. The timers that repeat; what CSS moves; and the sound, which is written on a tape as long as the shot:
 *  the tape stops at every picture, the game takes its steps, and what it plays then is heard from there. */
export const reel = () => {
  const H = new Map(), OAC = window.OfflineAudioContext, P = OAC.prototype, RATE = 48000, PRE = 0.25; let ids = 5e6; // PRE: a little of nothing before the tape begins, for the notes that chance puts a hair early
  window.setInterval = (f, ms = 0, ...a) => { const id = ++ids, go = () => { H.set(id, window.setTimeout(go, Math.max(1, ms))); f(...a); }; H.set(id, window.setTimeout(go, Math.max(1, ms))); return id; }; window.clearInterval = (id) => { window.clearTimeout(H.get(id)); H.delete(id); };
  // Until the clock is moved by hand nobody looks: the hall behind the title is not drawn, nor made ready for it, which would take as long as the rest of the loading. From then on the picture is the best that the game has, all of it from the first one, as a device that holds it has it
  // after a second and a half. And a sixtieth of a second is always the same number, and a timer of thirty of them is over at the thirtieth: how many steps the loading takes depends on the computer, and with it what is left over in the last decimals of the clock.
  const own = window.__own, ST = window.setTimeout; let app, hold = true; window.setTimeout = (f, ms = 0, ...a) => ST(f, Math.max(0, ms - 0.001), ...a);
  Object.defineProperty(window, 'gong', { configurable: true, get: () => app, set(g) { let s = null; app = g; Object.defineProperty(g, 'stage', { configurable: true, enumerable: true, get: () => s, set(x) { s = x; if (!x) return; const r = x.render.bind(x), C = x.r.compileAsync.bind(x.r); x.render = (...a) => { if (!hold) r(...a); }; x.r.compileAsync = (...a) => (hold ? Promise.resolve() : C(...a)); } }); } });
  window.__own = (at) => { hold = false; own(at); const P = app.stage.pacer, X = app.stage.extras; P.set(P.tier, false); P.sync = 1000 / 60; P.fit(); P.smooth = (ms) => (Math.max(1, Math.round(ms * 0.06)) * 1000) / 60; X.step = () => (X.out.value = 1); };
  const born = new WeakMap(), css = () => { const now = performance.now(); for (const a of document.getAnimations()) { if (a.playState === 'finished') continue; let b = born.get(a); if (b === undefined) { if (a.playState === 'paused') continue; born.set(a, (b = now)); a.pause(); } if (now - b >= a.effect.getComputedTiming().endTime) a.finish(); else a.currentTime = now - b; } };
  class Tape extends OAC {
    constructor(o = {}) { super(2, o.length || RATE, RATE); this.runs = !!o.length; }
    get state() { return 'running'; } get currentTime() { return this.runs ? Math.max(PRE, super.currentTime) : (Math.ceil((performance.now() * RATE) / 128000) * 128) / RATE; }
    resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); }
  }
  window.AudioContext = window.webkitAudioContext = Tape;
  // While the game loads, how many steps that takes depends on the computer: chance starts again at every step, so that what is made when it is over is always the same.
  window.__each = () => { if (window.gong.loading || window.gong.mode === 'loading') window.__dice(4242); };
  window.__then = () => css();
  window.__reel = {
    /** lead: pictures that nobody will see; n: those of the shot; tail: seconds in which what has been heard dies away. acts: [[second, function]], every: at each step. */
    begin({ lead, n, tail, seed, acts, every }) {
      const g = window.gong, S = g.sound, c = new Tape({ length: Math.round((PRE + (lead + n) / 30 + tail) * RATE) }), fun = (s) => (0, eval)(`(${s})`), A = acts.map(([t, f]) => [t, fun(f)]).sort((a, b) => a[0] - b[0]), E = every ? fun(every) : null; let i = 0;
      Object.assign(this, { c, k: 0, log: [], stops: Array.from({ length: lead + n }, (_, k) => P.suspend.call(c, PRE + k / 30)) });
      if (S.ctx) { S.ctx = c; S.loop = null; S.moved = null; S.hands = 0; S.vol.music = 0; S.wire(c, c.destination); S.murmur(); S.next = PRE; } // no music here: that of the film is one, from its beginning to its end
      const now = () => i / 60 - lead / 30, match = () => g.bout?.match || g.gym?.game?.m || null, note = (k, x) => this.log.push([this.k - 1 - lead, k, x]), on = (o, k, f) => { const was = o[k].bind(o); o[k] = (...a) => { f(...a); return was(...a); }; };
      on(g, 'fightEvent', (e) => { if (e.ev !== 'foot') note(e.ev, [e.who || e.by, e.type, e.side, e.move, e.beat, e.power && +e.power.toFixed(2), e.combo, e.n].filter((x) => x !== undefined && x !== null && x !== '')); }); on(g, 'gymEvent', (e) => { if (!['act', 'far', 'note'].includes(e.ev)) note(e.ev, [e.tag, e.q].filter((x) => x !== undefined)); }); on(S, 'play', (name, o = {}) => note(`~${name}`, [+(o.v ?? 1).toFixed(2), +(o.at || 0).toFixed(2)]));
      window.__dice(seed); window.__each = () => { i++; const t = now(), m = match(); while (A.length && A[0][0] <= t + 1e-6) A.shift()[1](g, m, t); if (E) E(g, m, t); };
      this.tape = c.startRendering();
    },
    /** The next picture: the tape goes on up to there, then two steps of the game; the second one is drawn. */
    async next(draw) { if (this.k) P.resume.call(this.c); await this.stops[this.k++]; await window.__run(2 / 60, draw); return this.print(); },
    /** Where everybody is, in a few letters: a shot that is taken up again must go through the same places. */
    print() { const w = window.gong.world, c = w?.eye?.cam || w?.cam; let h = 0; const mix = (x) => { h = (Math.imul(h, 31) + Math.round(x * 1024)) | 0; }; if (c) c.matrixWorld.elements.forEach(mix); const m = window.gong.bout?.match; if (m) for (const b of [m.p, m.f]) [b.x, b.z, b.hp, b.grit].forEach(mix); return (h >>> 0).toString(36); },
    async end() { P.resume.call(this.c); const b = await this.tape, L = b.getChannelData(0).subarray(PRE * RATE), R = b.getChannelData(1).subarray(PRE * RATE), o = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = L[i]; o[i * 2 + 1] = R[i]; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); },
  };
};

export const src = (f) => (/^\(g/.test(f) ? f : `(g, m, t) => { ${f} }`), sha = (x) => createHash('sha1').update(x).digest('hex').slice(0, 12), read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };

export const print = (i) => `${String(i + 1).padStart(4, '0')}.jpg`;
/** Width and height of a jpeg, from its own header. A picture asked for behind the back of Playwright (Page.captureScreenshot in a session of one's own) has as many dots as the page has points, whatever the scale: a film of those would be a small one made large. */
export const large = (b) => { for (let i = 2; i < b.length - 8; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; return [0, 0]; };

/** To where a shot begins, as its line in the table says. */
export async function reach(G, S) {
  if (S.night) await G.enter(S.night); if (S.fight) { await G.fight(S.fight); await G.ring(S.ring); }
  if (S.drill) { await G.page('drill', S.drill); await G.until('the page of the exercise', () => !!document.querySelector('#ui [data-a="drillGo"]'), 40); await G.ev((v) => window.gong.do('drillGo', v, window.gong.ui.host), S.drill); await G.until('the exercise', () => window.gong.mode === 'drill' && window.gong.gym.game?.t > 0.1, 40); if (S.every) await G.ev((f) => { const E = (0, eval)(`(${f})`); window.__each = () => E(window.gong); }, src(S.every)); }
  if (S.page) await G.page(...S.page); if (S.hall) { await G.run(1); await G.ev(([shot, scene]) => { const L = window.gong.lobby, D = L.dir; L.frame(0, 0, 1, 1); /* nothing is written here: the whole screen, and not what the main page leaves free */ D.reel = 0; D.left = 99; D.go(shot, scene, true); }, S.hall); }
  if (S.then) await G.ev((s) => (0, eval)(`(async (g, m) => { ${s} })`)(window.gong, window.gong.bout?.match), S.then); if (S.until) await G.until(S.id, S.until, 60); if (S.run) await G.run(S.run);
}

/** The tape of what has been played since begin(), up to where nothing is heard any more, and what happened in it: put away in dir. o: how long it is. */
export async function tape(G, dir, o) { const b = Buffer.from(await G.ev(() => window.__reel.end()), 'base64'), log = await G.ev(() => window.__reel.log); fs.writeFileSync(path.join(dir, 'sound.f32'), b); fs.writeFileSync(path.join(dir, 'shot.json'), JSON.stringify({ ...o, log })); return log; }

/** One shot of the plan: its pictures, its sound and what happened in it. dir: where, for the pictures of this key and of no other; K: { view, scale }; stop(): true when it is time to leave the rest for another run. The pictures that are there already
 *  are not made again: the shot is played from its beginning all the same, without drawing them, and it is right only if everybody passes where he had passed the first time. Gives { done, made }. */
export async function shoot(browser, address, S, K, dir, { key = '', stop = () => false, lax = false, draw = true, every = 1, say = () => {}, quality = 98 } = {}) {
  const { n } = S, size = K.view.map((x) => Math.round(x * K.scale)), lead = Math.round((S.lead ?? 0.6) * FPS), tail = S.tail ?? 1.2, file = (i) => path.join(dir, print(i)), prints = path.join(dir, 'prints.txt'), clean = () => { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'key'), key); };
  if (!fs.existsSync(dir) || read(path.join(dir, 'key')) !== key) clean();
  const was = read(prints).split('\n').filter(Boolean); let broken = ''; const t0 = Date.now(), v = await visit(browser, address, { ...K, ...S, own: [reel], exact: true, fail: (m) => { broken ||= m; } }), { G, p } = v;
  try {
    await v.open(); const menu = (Date.now() - t0) / 1000; await reach(G, S); if (S.css) await p.addStyleTag({ content: S.css }); const load = (Date.now() - t0) / 1000; let made = 0, spent = 0;
    await G.ev((o) => window.__reel.begin(o), { lead, n, tail, seed: S.seed ?? 7, acts: (S.acts || []).map(([t, f]) => [t, src(f)]), every: S.every ? src(S.every) : '' });
    for (let i = -lead; i < n; i++) {
      const want = draw && i >= 0 && i % every === 0 && !fs.existsSync(file(i)), t = Date.now(); if (want && stop()) return { done: false, made, load, each: spent / Math.max(1, made) };
      const mark = await G.ev((d) => window.__reel.next(d), want); if (broken) throw new Error(broken); if (i < 0) continue;
      if (was[i] === undefined) { was[i] = mark; fs.appendFileSync(prints, `${mark}\n`); } else if (!lax && was[i] !== mark && fs.existsSync(file(i))) { clean(); return { again: true, made }; }
      if (!want) continue;
      const r = await p.screenshot({ type: 'jpeg', quality, caret: 'initial', timeout: 120000 }); if (`${large(r)}` !== `${size}`) throw new Error(`a picture of ${large(r).join('x')}, not of ${size.join('x')}`);
      fs.writeFileSync(`${file(i)}~`, r); fs.renameSync(`${file(i)}~`, file(i)); made++; spent += (Date.now() - t) / 1000; say(i + 1, spent / made);
    }
    const log = await tape(G, dir, { n, lead, tail }); return { done: true, made, load, menu, each: spent / Math.max(1, made), log };
  } finally { await v.close(); }
}

/** The music, from the score of the hall (lobbysound.js) and with its players: a page of the same place with nothing in it, where the sound is made and the parts wanted are played on a tape as long as the film, written a little ahead of where it is as the game does. */
export async function music(browser, address, M, sec) {
  const p = await (await browser.newContext({ serviceWorkers: 'block' })).newPage();
  try {
    await p.goto(`${address}film`); await p.setContent(/<script type="importmap">.*?<\/script>/s.exec(fs.readFileSync(path.join(WEB, 'index.html'), 'utf8'))[0]); return Buffer.from(await p.evaluate(async ([M, sec, RATE]) => {
      const { Sound, SONGS } = await import('/src/audio.js'), PRE = 0.25; let s = 56; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const S = new Sound(), c = new OfflineAudioContext(2, Math.round((PRE + sec) * RATE), RATE), great = SONGS.entrance.form[1], song = { ...SONGS.lobby, form: [great - 1, great] }, st = 60 / song.dq / 6, heat = (t) => { const H = M.heat; let i = 0; while (H[i + 1] && t >= H[i + 1][0]) i++; const [a, x] = H[i], [b, y] = H[i + 1] || [a + 1, x]; return x + (y - x) * Math.min(1, (t - a) / (b - a)); };
      await new Promise((r) => { S.onready = r; S.prepare(); }); S.ctx = c; S.wire(c, c.destination); for (const [n, o] of S.raw.splice(0)) S.put(n, o); S.night.turn(null, 'lobby', PRE, 0);
      const stops = []; for (let t = 0; t < sec; t += 0.1) stops.push([t, c.suspend(PRE + t)]); const hush = M.hush.map((x) => x.slice()), tape = c.startRendering(); let n = 0;
      for (const [t, here] of stops) { await here; while (hush[0] && t >= hush[0][0] - 1e-6) { const [, on, soft] = hush.shift(); S.muffle(on, soft); } for (let x; n <= M.last && (x = M.from + n * st) < t + 0.32; n++) S.night.step(song, n, PRE + x, st, heat(x)); c.resume(); }
      const b = await tape, L = b.getChannelData(0).subarray(PRE * RATE), R = b.getChannelData(1).subarray(PRE * RATE), o = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = L[i]; o[i * 2 + 1] = R[i]; } const u = new Uint8Array(o.buffer); let z = ''; for (let i = 0; i < u.length; i += 32768) z += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(z);
    }, [M, sec, RATE]), 'base64');
  } finally { await p.context().close(); }
}

/** The words, on nothing: a picture for each of the film, made by the browser with the type and the colours of the menus (css/). Those that are the same are the same file. */
export async function words(browser, address, K, cards, text, total, dir) {
  const c = await browser.newContext({ viewport: { width: K.view[0], height: K.view[1] }, deviceScaleFactor: K.scale, serviceWorkers: 'block' }), p = await c.newPage(), up = K.view[1] > K.view[0], line = (x) => x.replaceAll('|', up ? '<br>' : ' '); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const card = (q) => { const w = text[q.id]; return `<p class="saying" data-look="${q.look || ''}" data-id="${q.id}">${w.length > 1 ? `<b>${w[0]}</b>` : ''}<span>${line(w.at(-1))}</span></p>`; };
  try {
    await p.goto(`${address}film`); await p.setContent(`<!DOCTYPE html><html><head><link rel="stylesheet" href="${address}css/style.css"><link rel="stylesheet" href="${address}css/menu.css"><style>${CARD}</style></head><body><main id="ui">${cards.map(card).join('')}</main></body></html>`, { waitUntil: 'load' });
    await p.evaluate(async () => { await Promise.all(['40px Punch', '700 20px "Barlow Condensed"'].map((f) => document.fonts.load(f))); await document.fonts.ready; }); const seen = new Map();
    for (let k = 0; k < total; k++) {
      const what = await p.evaluate(([k, C]) => {
        const out = (x) => 1 - (1 - x) ** 3, leap = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2, say = [];
        for (const e of document.querySelectorAll('.saying')) {
          const q = C.find((x) => x.id === e.dataset.id), i = k - q.from, left = q.to - k, on = i >= 0 && left > 0, end = q.look === 'end'; e.hidden = !on; if (!on) continue;
          const a = Math.min(1, (i + 1) / 5), b = Math.min(1, (i + 1) / 8), z = q.stay ? 1 : Math.min(1, left / 4), o = end ? Math.min(1, (i + 1) / 12) : 1; e.style.setProperty('--in', (end ? 1 : out(a) * out(z)).toFixed(4)); e.style.setProperty('--hit', leap(b).toFixed(4)); e.style.opacity = o; say.push(q.id, a, b, z, o);
        } return say.join();
      }, [k, cards]), f = path.join(dir, print(k).replace('jpg', 'png'));
      if (seen.has(what)) fs.linkSync(seen.get(what), f); else { await p.screenshot({ path: f, omitBackground: true }); seen.set(what, f); }
    }
    return seen.size;
  } finally { await c.close(); }
}
/** A plate cut aslant with its stripe of gold, as those of the menus: it slides in from the left, what it says leaps on it, and it slides away. In the tall one everything that is read stays in the middle, where the narrow cut is. */
const CARD = `html, body, #ui { background: none !important; } #ui { overflow: hidden; }
  .saying { position: absolute; left: 0; bottom: 13%; margin: 0; padding: .3rem 3.2rem .6rem 4.6rem; display: flex; align-items: center; gap: 1.2rem; font: 400 4.8rem/.92 var(--disp); text-transform: uppercase; white-space: nowrap; color: var(--paper); isolation: isolate; transform: translateX(calc((var(--in) - 1) * 115%)); } .saying[hidden] { display: none; }
  .saying::before { content: ''; position: absolute; z-index: -1; inset: 0; left: -12rem; background: #0a0706; box-shadow: .6rem 0 0 var(--gold); transform: skewX(var(--cut)); }
  .saying b { font-size: 8rem; line-height: .8; color: var(--gold); padding-bottom: .3rem; transform: scale(var(--hit)); transform-origin: 20% 60%; } .saying span { transform: scale(var(--hit)); transform-origin: 0 60%; } .saying[data-look=high] { bottom: auto; top: 11%; }
  .saying[data-look=end] { left: 5.6%; bottom: 9%; padding: 0; font: 700 2.2rem/1.15 var(--txt); text-transform: none; text-shadow: 0 .2rem 1.4rem #000, 0 0 .4rem #000; transform: none; } .saying[data-look=end]::before { display: none; } .saying[data-look=end] span { transform: none; }
  @media (orientation: portrait) { .saying { bottom: 21%; padding: .3rem 2.2rem .6rem 5.2rem; font-size: 4.2rem; } .saying b { font-size: 9.6rem; } .saying[data-look=high] { top: 12%; } .saying[data-look=end] { left: 0; right: 0; bottom: 6%; justify-content: center; text-align: center; font-size: 2.6rem; } }`;

// ---- the sound ------------------------------------------------------------------------------------------------
export const db = (x) => 10 ** (x / 20), run = (cmd, args, more = {}) => { const r = spawnSync(cmd, args, { maxBuffer: 1 << 28, ...more }); if (r.status !== 0) throw new Error(`${cmd}: ${String(r.stderr || r.error).trim().split('\n').slice(-3).join(' | ')}`); return r; };
export const slow = (args) => run('nice', ['-n', '10', 'ffmpeg', '-hide_banner', '-nostats', '-loglevel', 'info', '-y', ...args]), floats = (f) => { const b = fs.readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
/** How loud a file is to the ear, and how tall its highest crest between one sample and the next. */
export function loudness(input) { const t = String(slow([...input, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr), last = t.slice(t.lastIndexOf('Summary:')); return { I: +/I:\s+(-?[\d.]+) LUFS/.exec(last)[1], peak: +/Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(last)[1] }; }
/** Everything that is heard: the sound of each shot from its cut to the next one, with what dies away under the shot that follows; the music below, that steps back for every blow. list: the shots, each with its dir and its log; sec: how long. */
export function mix(list, song, sec, M) {
  const N = Math.round(sec * RATE), o = new Float32Array(N * 2), hits = list.flatMap((S) => S.log.filter(([k, ev]) => k >= 0 && HITS[ev]).map(([k, ev]) => [(S.from + k) / FPS, HITS[ev]])).filter(([t], i, all) => all.findIndex((x) => Math.abs(x[0] - t) < 0.02) === i);
  for (const S of list) {
    const a = floats(path.join(S.dir, 'sound.f32')), t0 = (S.from - S.lead) / FPS, on = S.from / FPS, off = (S.from + S.n) / FPS, g = db(S.gain || 0), i0 = Math.round(t0 * RATE), end = S === list[list.length - 1];
    for (let i = 0; i < a.length / 2; i++) { const j = i0 + i, t = j / RATE; if (j < 0 || j >= N || t < on - 0.03) continue; const k = g * (t < on ? (t - on + 0.03) / 0.03 : t < off || end ? 1 : (1 - Math.min(1, (t - off) / S.tail)) ** 2); o[j * 2] += a[i * 2] * k; o[j * 2 + 1] += a[i * 2 + 1] * k; }
  }
  const g = db(M.gain), duck = new Float32Array(N); for (const [t, k] of hits) for (let i = Math.max(0, Math.round((t - 0.012) * RATE)); i < Math.min(N, (t + 1) * RATE); i++) { const x = i / RATE - t; duck[i] = Math.max(duck[i], Math.min(1.5, k) * (x < 0 ? 1 + x / 0.012 : Math.exp(-x / 0.24))); }
  for (let i = 0; i < N; i++) { const k = g * db(-M.duck * duck[i]), z = Math.min(1, (N - i) / RATE / M.fade) ** 1.5; o[i * 2] = (o[i * 2] + song[i * 2] * k) * z; o[i * 2 + 1] = (o[i * 2 + 1] + song[i * 2 + 1] * k) * z; } // at the end everything dies away: nothing is cut
  return o;
}
/** To the loudness that is wanted, with no crest over PEAK: the limiter works on four times as many samples, where the crests between two of them can be seen, and leaves half a decibel more for what AAC adds. */
export function master(o, file) {
  const raw = `${file}.f32`, from = ['-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', raw]; fs.writeFileSync(raw, Buffer.from(o.buffer, o.byteOffset, o.byteLength)); let gain = LOUD - loudness(from).I, m;
  for (let i = 0; i < 5; i++) { slow([...from, '-af', `volume=${gain.toFixed(2)}dB,aresample=${RATE * 4},alimiter=limit=${db(PEAK - 0.8).toFixed(4)}:attack=1.5:release=70:level=0:latency=1,aresample=${RATE}`, '-c:a', 'pcm_s24le', file]); m = loudness(['-i', file]); if (Math.abs(LOUD - m.I) < 0.15) break; gain += LOUD - m.I; }
  fs.rmSync(raw); return m;
}
/** When something begins to be heard near a moment, in seconds from it: where what is heard rises most, looked at two thousandths of a second at a time. */
export function onset(a, t, near = 0.09) {
  const w = Math.round(RATE * 0.002), i0 = Math.round((t - near) * RATE), n = Math.round((2 * near * RATE) / w), E = new Float64Array(n); let was = 0;
  for (let k = 0; k < n; k++) for (let i = 0; i < w; i++) { const j = i0 + k * w + i; if (j < 1 || j * 2 + 1 >= a.length) continue; const x = a[j * 2] + a[j * 2 + 1], d = x - was; was = x; if (i || k) E[k] += d * d; }
  let best = 0, at0 = 0; for (let k = 4; k < n - 2; k++) { const d = Math.sqrt(E[k] + E[k + 1] + E[k + 2]) - Math.sqrt(E[k - 1] + E[k - 2] + E[k - 3]); if (d > best) { best = d; at0 = k; } } return (at0 * w) / RATE - near;
}

// ---- the film ---------------------------------------------------------------------------------------------------
const TO_TV = 'out_color_matrix=bt709:out_range=tv', TAGS = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'];
/** Pictures, words and sound in one file, as the shops want it: H.264 High 4.0, 4:2:0, less than 12 Mbit/s whatever is in it, AAC, and the index at the beginning so that it starts at once. trim: a narrower one, cut from the middle. */
export function join({ all, over, sound, file, draft, trim }) {
  const args = ['-framerate', FPS, '-i', path.join(all, '%05d.jpg'), ...(over ? ['-framerate', FPS, '-i', path.join(over, '%04d.png')] : []), '-i', sound], cut = trim ? `crop=trunc(ih*${trim[0]}/${trim[1]}/2)*2:ih,` : '';
  slow([...args, '-filter_complex', `[0:v]format=gbrp[a];${over ? '[a][1:v]overlay=format=gbrp[b];[b]' : '[a]'}${cut}scale=${TO_TV},format=yuv420p[v]`, '-map', '[v]', '-map', `${over ? 2 : 1}:a`, '-c:v', 'libx264', '-threads', process.env.THREADS || 2, '-preset', draft ? 'veryfast' : 'slow', '-profile:v', 'high', '-level:v', '4.0', '-crf', draft ? 21 : 16, '-maxrate', '11M', '-bufsize', '16M', '-g', FPS * 2, ...TAGS, '-c:a', 'aac', '-b:a', '256k', '-ar', RATE, '-ac', 2, '-movflags', '+faststart', '-shortest', file]);
}
/** Five pictures a second of a film, small, each with its second under it. */
export function sheet(file, to, [w, h]) { const wide = w > h, W = wide ? 320 : 180, H = wide ? 180 : 320, cols = wide ? 8 : 14, n = Math.ceil(+probe(file).format.duration * 5 - 0.01); slow(['-i', file, '-an', '-vf', `select='not(mod(n\\,${FPS / 5}))',setpts=N/5/TB,scale=${W}:${H},pad=${W + 4}:${H + 26}:2:2:black,drawtext=text='%{eif\\:floor(n/5)\\:d}.%{eif\\:mod(n\\,5)*2\\:d}':x=(w-tw)/2:y=${H + 6}:fontsize=17:fontcolor=white,tile=${cols}x${Math.ceil(n / cols)}`, '-frames:v', 1, '-q:v', 3, to]); }
const probe = (f) => JSON.parse(run('ffprobe', ['-v', 'error', '-count_packets', '-show_streams', '-show_format', '-of', 'json', f]).stdout);
/** What is wrong with a finished file: [] if it is what the shops take. */
export function wrong(file, [w, h], n) {
  const q = probe(file), v = q.streams.find((s) => s.codec_type === 'video'), a = q.streams.find((s) => s.codec_type === 'audio'), L = loudness(['-i', file]), sec = +v.duration, out = [], no = (bad, what) => { if (bad) out.push(what); };
  no(v.width !== w || v.height !== h, `${v.width}x${v.height}, not ${w}x${h}`); no(v.r_frame_rate !== `${FPS}/1` || +v.nb_read_packets !== n, `${v.nb_read_packets} pictures at ${v.r_frame_rate}, not ${n} at ${FPS}`); no(v.codec_name !== 'h264' || v.pix_fmt !== 'yuv420p' || v.level > 40, `${v.codec_name} ${v.pix_fmt} ${v.level}`);
  no(a.codec_name !== 'aac' || +a.sample_rate !== RATE || a.channels !== 2, `${a.codec_name} ${a.sample_rate} ${a.channels}`); no(Math.abs(+a.duration - sec) > 0.05, `sound ${a.duration} s, pictures ${sec} s`); no(+q.format.size > MOST, `${q.format.size} bytes`); no(Math.abs(L.I - LOUD) > 0.6, `${L.I} LUFS`); no(L.peak > PEAK, `${L.peak} dBTP`);
  const head = fs.readFileSync(file).subarray(0, 1 << 20).toString('latin1'); no(!head.includes('moov'), 'the index is not at the beginning'); return Object.assign(out, { q, L, sec, rate: Math.round(+v.bit_rate / 1e4) / 100 });
}
/** The blows of a shot that count, from what happened in it: [picture, what, how many pictures its step comes after it]. What is wrong with them: the steps of the table on which nothing lands, or on which something else that has to be seen is not. */
export const blows = (S) => S.log.filter(([k, ev]) => (S.heard || ['hit', 'finish', 'gong']).includes(ev) && k >= 0 && k < S.n).filter(([k], i, L) => !i || k - L[i - 1][0] > 2).map(([k, ev]) => [k, ev, (S.lands || []).map((b) => at(S.beat + b) - S.from - k).sort((x, y) => Math.abs(x) - Math.abs(y))[0]]);
export const missed = (S) => { const on = (b) => ([k]) => Math.abs(at(S.beat + b) - S.from - k) <= 1; return [...(S.lands || []).filter((b) => !blows(S).some(on(b))), ...(S.sees || []).filter(([b, ev]) => !S.log.filter((x) => x[1] === ev).some(on(b))).map((x) => x.join(' '))]; };
/** Whether what is seen and what is heard are together: for each blow of the shots, how far from its picture it begins to be heard in the finished file, and how far from its beat it lands. */
export function together(file, list) {
  const raw = `${file}.f32`; slow(['-i', file, '-map', '0:a', '-f', 'f32le', '-ar', RATE, '-ac', 2, raw]); const a = floats(raw); fs.rmSync(raw); const rows = [];
  for (const S of list) for (const [k, ev, beat] of blows(S)) { const t = (S.from + k) / FPS; rows.push({ shot: S.id, ev, t, late: onset(a, t), beat }); }
  return rows;
}

// ---- all of it ---------------------------------------------------------------------------------------------------
/** The shots of a cut and what a folder has of them. dir: where each one is; key: of which version of the game, which line of the table and which size its pictures have to be, and nothing about where they are or who made them; has(): how many there are; whole(): whether it can be joined; lacks(): what is missing. */
export function shots(out, cut, draft = false) {
  const C = CUTS[cut], V = version(fs.readFileSync(path.join(WEB, 'src/version.js'), 'utf8')), K = { view: C.view, scale: draft ? C.scale / 3 : C.scale }, tag = `${cut}${draft ? '-draft' : ''}`, base = path.join(out, tag), all = plan(cut);
  for (const S of all) {
    const { to, beat, from, gain, lands, heard, sees, ...what } = S, dir = path.join(base, S.id), key = sha(JSON.stringify([KEY, V, what, K, FPS])), of = () => read(path.join(dir, 'key')), has = () => (of() === key ? Array.from({ length: S.n }, (_, i) => i).filter((i) => fs.existsSync(path.join(dir, print(i)))).length : 0), whole = () => has() === S.n && fs.existsSync(path.join(dir, 'shot.json'));
    Object.assign(S, { dir, key, has, whole, lacks: () => (whole() ? '' : !of() ? 'not there' : of() !== key ? 'of another version' : has() === S.n ? 'without its sound' : `${has()} pictures of ${S.n}`) });
  }
  return { all, V, K, tag, base };
}
const clock = (s) => (s < 90 ? `${Math.round(s)} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`), MORE = 75;
async function main() {
  const args = process.argv.slice(2), word = (w) => { const i = args.indexOf(w); if (i < 0) return false; args.splice(i, 1); return true; }, draft = word('draft'), alone = word('pictures'), only = word('join'), lang = Object.keys(LINES).filter(word).at(-1) || 'it', m = args.findIndex((x) => /^minutes=[\d.]+$/.test(x)), minutes = m < 0 ? 0 : +args.splice(m, 1)[0].slice(8), [out, cut, ...names] = args, C = CUTS[cut], no = names.filter((x) => !SHOTS.some((S) => S.id === x));
  const what = out === 'list'; if (!what && (!out || !C || no.length || (alone && only))) { console.error(`film.mjs <folder> ${Object.keys(CUTS).join('|')} [draft] [${Object.keys(LINES).join('|')}] [minutes=4.5] [pictures|join] [shot …]${no.length ? `\nno shot is called ${no.join(' ')}` : ''}\nshots: ${SHOTS.map((S) => S.id).join(' ')}`); return 1; }
  if (stale()) { console.error(stale()); return 1; } if (what) { console.log(JSON.stringify({ cut: Object.keys(CUTS), shot: SHOTS.map((S) => S.id) })); return 0; }
  const { all, V, K, tag, base } = shots(out, cut, draft), list = all.filter((S) => !names.length || names.includes(S.id)), gone = only ? list.filter((S) => !S.whole()) : []; if (gone.length) { console.log(`${tag}  not joined, ${gone.length} of ${list.length} shots cannot be: ${gone.map((S) => `${S.id} (${S.lacks()})`).join(', ')}`); return 1; }
  const need = alone ? [] : ['ffmpeg', 'ffprobe'].filter((x) => spawnSync(x, ['-version']).status !== 0); if (need.length) { console.error(`${need.join(' and ')} ${need.length > 1 ? 'are' : 'is'} not on this computer: apt install ffmpeg, or brew install ffmpeg, and then again`); return 1; }
  const t0 = Date.now(), end = minutes ? t0 + minutes * 6e4 : Infinity; let halt = false, B = null, host = null; for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { if (halt) process.exit(MORE); halt = true; });
  const size = C.size.map((x) => (draft ? x / 3 : x)), pace = path.join(base, 'pace.json'), P = { load: 20, each: draft ? 0.5 : 2, ...JSON.parse(read(pace) || '{}') }, over = () => halt || Date.now() > end, left = () => (end - Date.now()) / 1000;
  const web = async () => { host ||= await serve(); try { B ||= await browse(); } catch (e) { throw new Error(`Playwright and its browser are needed: npm install -g playwright, npx playwright install chromium (${e.message.split('\n')[0]})`); } return [B, host.at]; }, shut = async () => { await B?.close(); host?.close(); B = host = null; };
  const fell = P.fell || {}, todo = () => list.filter((S) => !S.whole()).sort((a, b) => (fell[a.id] || 0) - (fell[b.id] || 0)), togo = () => todo().reduce((n, S) => n + P.load + (S.n - S.has()) * P.each, 0);
  try {
    // the pictures, a shot at a time, each with a browser of its own; one that would not fit in the time that is left is not begun, unless it is the first of this run. If something breaks it is tried once more, and then the others go before it
    const lost = {}; for (let did = 0, lax = new Set(), S; (S = todo().find((x) => !(lost[x.id] > 1))); ) {
      const more = S.n - S.has(), cost = P.load + more * P.each; if (over() || (did && left() < Math.min(cost, minutes * 48))) break; const w = await web(); let said = 0, r; did++;
      try { r = await shoot(...w, S, K, S.dir, { key: S.key, stop: over, lax: lax.has(S.id), quality: draft ? 90 : 98, say: (i, each) => { if (Date.now() - said < 15000) return; said = Date.now(); P.each = each; console.log(`${tag}  ${S.id} ${i}/${S.n}  ${each.toFixed(2)} s a picture  about ${clock(togo())} to go`); } }); } catch (e) { console.log(`${tag}  ${S.id}: ${e.message.split('\n')[0]}`); if (S.n - S.has() === more) { lost[S.id] = (lost[S.id] || 0) + 1; fell[S.id] = (fell[S.id] || 0) + 1; fs.writeFileSync(pace, JSON.stringify({ ...P, fell })); } continue; } finally { await shut(); }
      if (r.again) { console.log(`${tag}  ${S.id}: this time it goes another way, its pictures are made again${lax.has(S.id) ? '' : ' and whatever happens they are kept'}`); lax.add(S.id); continue; }
      if (r.made > 4) { P.each = +r.each.toFixed(3); P.load = +r.load.toFixed(1); fs.writeFileSync(pace, JSON.stringify({ ...P, fell })); } if (r.done) { const no = missed({ ...S, log: r.log }); console.log(`${tag}  ${S.id}  ${S.n} pictures, ${r.made} made now, ${r.each.toFixed(2)} s each, ${r.load.toFixed(0)} s to get there, ${r.menu.toFixed(0)} of them to the menu${no.length ? `; NOT on its step: ${no.join(', ')}. The times of this shot in film_shots.mjs are no longer those of the game` : ''}`); }
    }
    if (todo().length && todo().every((S) => lost[S.id] > 1)) { console.log(`${tag}  only ${todo().map((S) => S.id).join(' ')} did not come, twice: something in the game or in film_shots.mjs has to be put right`); return 1; }
    if (todo().length) { console.log(`${tag}  ${list.length - todo().length} of ${list.length} shots are there, about ${clock(togo())} to go: the same line again goes on from here`); return MORE; } if (alone) return 0;
    for (const S of all) if (S.whole()) Object.assign(S, JSON.parse(read(path.join(S.dir, 'shot.json')))); const name = (more = '') => path.join(out, `${cut}${more}${draft ? '-draft' : ''}${lang === 'en' ? '-en' : ''}`), strip = (L) => { const d = path.join(base, 'all'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d); let k = 0; for (const S of L) for (let i = 0; i < S.n; i++) fs.linkSync(path.join(S.dir, print(i)), path.join(d, `${String(++k).padStart(5, '0')}.jpg`)); return [d, k]; };
    if (names.length) { for (const S of list) { const o = floats(path.join(S.dir, 'sound.f32')).slice(Math.round((S.lead / FPS) * RATE) * 2, Math.round(((S.lead + S.n) / FPS) * RATE) * 2), f = name(`-${S.id}`), wav = `${f}.wav`; master(o, wav); const [d] = strip([S]); join({ all: d, sound: wav, file: `${f}.mp4`, draft }); fs.rmSync(wav); fs.rmSync(d, { recursive: true }); console.log(`${path.relative(process.cwd(), `${f}.mp4`)}  ${S.n} pictures, ${(S.n / FPS).toFixed(2)} s`); } return 0; }
    // the music and the words, made once for each version of them
    const total = at(END), sec = total / FPS, { gain, duck, fade, ...played } = MUSIC, song = path.join(out, `music-${sha(JSON.stringify([KEY, V, played, sec]))}.f32`), text = path.join(base, `words-${lang}-${sha(JSON.stringify([KEY, V, CARDS, LINES[lang], K, CARD, String(words)]))}`);
    if (left() < 60 && Date.now() - t0 > 30000) { console.log(`${tag}  the pictures are all there: the same line again joins them`); return MORE; }
    if (!fs.existsSync(song)) { for (const f of fs.readdirSync(out)) if (/^music-\w+\.f32$/.test(f)) fs.rmSync(path.join(out, f)); fs.writeFileSync(`${song}~`, await music(...(await web()), played, sec)); fs.renameSync(`${song}~`, song); console.log(`${tag}  the music is there`); }
    if (!fs.existsSync(text)) { for (const f of fs.readdirSync(base)) if (f.startsWith(`words-${lang}-`)) fs.rmSync(path.join(base, f), { recursive: true }); const n = await words(...(await web()), K, CARDS.map((q) => ({ ...q, from: at(q.from), to: at(q.to) })), LINES[lang], total, `${text}~`); fs.renameSync(`${text}~`, text); console.log(`${tag}  the words are there, ${n} pictures of them`); } await shut();
    // no browser from here on: one file after the other, and those that are already of this film are left as they are
    const f = name(), wav = `${f}.wav`, id = sha(JSON.stringify([all.map((S) => [S.key, S.from, S.gain]), MUSIC, ...[song, text].map((x) => path.basename(x)), [mix, master, join].map(String)])), kept = (x) => P.made?.[path.basename(x)] === id && fs.existsSync(x), keep = (x) => { P.made = { ...P.made, [path.basename(x)]: id }; fs.writeFileSync(pace, JSON.stringify({ ...P, fell })); };
    const files = [null, C.trim].filter((x, i) => !i || x).map((trim) => ({ trim, q: `${f}${trim ? `-${trim.join('x')}` : ''}.mp4` })), short = () => left() < 200 && Date.now() - t0 > 45000, later = () => { console.log(`${tag}  everything is there: the same line again joins it, without the browser, in some minutes that cannot be cut`); return MORE; };
    if (files.every((x) => kept(x.q))) { console.log(`${tag}  it is already there: ${files.map((x) => path.relative(process.cwd(), x.q)).join(' and ')}`); return 0; } if (short()) return later();
    const [d, n] = strip(all); if (n !== total) throw new Error(`${n} pictures, not ${total}`); if (!kept(wav)) { const L = master(mix(all, floats(song), sec, MUSIC), wav); keep(wav); console.log(`${tag}  sound: ${L.I} LUFS, highest crest ${L.peak} dBTP`); } let bad = 0;
    for (const { trim, q } of files) {
      if (kept(q)) continue; if (short()) { fs.rmSync(d, { recursive: true }); return bad ? 1 : later(); }
      const was = bad, [w, h] = trim ? (draft ? [Math.trunc((size[1] * trim[0]) / trim[1] / 2) * 2, size[1]] : trim) : size; join({ all: d, over: text, sound: wav, file: q, draft, trim }); const e = wrong(q, [w, h], total); bad += e.length; console.log(`${e.length ? 'NO ' : 'ok '} ${path.relative(process.cwd(), q)}  ${w}x${h}, ${e.sec.toFixed(2)} s, ${(e.q.format.size / 1e6).toFixed(1)} MB, ${e.rate} Mbit/s, ${e.L.I} LUFS, ${e.L.peak} dBTP${e.length ? `: ${e.join('; ')}` : ''}`);
      if (!trim) { sheet(q, `${f}.jpg`, size); const rows = together(q, all), ms = rows.map((x) => Math.round(x.late * 1000)); console.log(`${tag}  ${rows.length} blows, heard from ${Math.min(...ms)} to ${Math.max(...ms)} ms after their pictures`); for (const x of rows) { const off = Math.abs(x.late) > 0.034 || Math.abs(x.beat ?? 0) > 1; if (off) bad++; console.log(`${off ? 'NO ' : '   '} ${x.t.toFixed(2)} s  ${x.shot} ${x.ev}: heard ${(x.late * 1000).toFixed(0)} ms after its picture${x.beat === undefined ? '' : `, its beat ${x.beat} pictures after`}`); } }
      if (bad === was) keep(q);
    }
    fs.rmSync(d, { recursive: true }); return bad ? 1 : 0;
  } finally { await shut(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().then((c) => process.exit(c), (e) => { console.error(e.message); process.exit(1); });
