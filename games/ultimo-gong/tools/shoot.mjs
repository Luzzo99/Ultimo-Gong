// What the tools that take pictures of the game have in common: store_shots.mjs, one picture at a time for the page of the shops, and film.mjs, many of them one after the other. The checks that touch the game in a browser open it from here too (tests/career.mjs, closed.mjs, tour.mjs). It serves web/ to a browser without a screen, opens
// the game with a career, and moves the clock of the page by hand: a frame is drawn only when it is wanted (as in tests/closed.mjs), so a computer without a graphics card needs a few seconds for a picture and nothing is ever late. It needs Playwright and nothing else.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FOES } from '../web/src/roster.js';
import { STOPS, ZONES } from '../web/src/world.js';
import { made, stamp } from './make_sw.mjs';
import { version } from './store_rules.mjs';

export const ROOT = fileURLToPath(new URL('../', import.meta.url)), WEB = path.join(ROOT, 'web');
/** The career that is shown: an ordinary one, half way. */
export const CAREER = JSON.parse(fs.readFileSync(path.join(ROOT, 'store/career.json'), 'utf8'));
/** The same boxer farther on: home is his, every zone up to this one is won, and in this one these stops too. For what is not open yet at the beginning. */
export const far = (zone, ...more) => { const i = ZONES.findIndex((z) => z.id === zone), won = STOPS.filter((p) => ZONES.findIndex((z) => z.id === p.zone) < i && p.kind !== 'gym' && !['it-bout', 'it-title'].includes(p.id)).map((p) => p.id); return { beaten: FOES.map((f) => f.id), won: [...new Set([...CAREER.won, ...won, ...more])], at: ZONES[i - 1].id, rec: { w: 48, l: 5, d: 1, ko: 29 }, fights: 54, crowned: true }; };

/** '' if web/src/version.js names the version that these files make; otherwise what to do first. */
export const stale = () => (version(fs.readFileSync(path.join(WEB, 'src/version.js'), 'utf8')).endsWith(stamp(made())) ? '' : 'web/src/version.js is not of these files: node tools/make_sw.mjs, then again');

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain' };
/** web/ on this computer only, until close(). */
export async function serve(port = +process.env.PORT || 0) {
  const host = http.createServer((q, a) => { const f = path.join(WEB, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(WEB) || !fs.statSync(f, { throwIfNoEntry: false })?.isFile()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(a); });
  await new Promise((ok) => host.listen(port, '127.0.0.1', ok)); return { at: `http://127.0.0.1:${host.address().port}/`, close: () => { host.close(); host.closeAllConnections(); } };
}
/** The browser, drawing with the processor: Chromium, with more words of its own if somebody needs them; or, with BROWSER=webkit, what Safari is made of. Playwright is looked for beside the project, then among the global installs. */
export const browse = (...more) => { const { chromium, webkit } = createRequire(import.meta.url)('playwright'); return process.env.BROWSER === 'webkit' ? webkit.launch() : chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...more] }); };
/** Waits until what a finger is about to touch stands still in the middle of the screen: where the processor draws, a page comes in slowly, and a finger would touch it on its way. W, H: the screen. */
export const settled = async (l, W, H) => {
  for (let i = 0, was = ''; i < 160; i++) {
    const b = await l.boundingBox(), x = b && Math.round(b.x + b.width / 2), y = b && Math.round(b.y + b.height / 2), now = `${x} ${y}`; if (b && now === was) { if (x > 0 && x < W && y > 0 && y < H) return; await l.scrollIntoViewIfNeeded(); }
    was = now; await new Promise((ok) => setTimeout(ok, 120));
  }
};

/** For whoever tries the pages with a finger: the scene behind them is drawn only when somebody is about to look (seen), because without a graphics card a picture of it takes a second and more, and all that time the page answers nobody. In the page, before anything else. */
export const seldom = () => { let g; Object.defineProperty(window, 'gong', { configurable: true, get: () => g, set: (v) => { g = v; const s = v.stage, r = s?.render.bind(s); if (s) { s.auto = false; s.render = (...a) => { if (window.__see) r(...a); }; } } }); };
/** One picture of the scene, as it is now. */
export const seen = (p) => p.evaluate(() => { window.__see = true; try { window.gong.world?.render(); } finally { window.__see = false; } });

/** In the page, before anything else: the career, chance that is always the same, a day that is always the same, and a clock that goes on when it is told. Whoever needs more puts it in __each, before every step, and __then, after it (awaited); __dice(n) throws chance again from n. */
const before = (save) => {
  if (!location.protocol.startsWith('http')) return; localStorage.setItem('ultimo-gong', save); let s = 20261205; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; window.__dice = (n) => { s = n | 0; };
  const Q = [], T = [], R = window.requestAnimationFrame.bind(window), N = performance.now.bind(performance), ST = window.setTimeout.bind(window), CT = window.clearTimeout.bind(window), DAY = Date.UTC(2026, 11, 5, 18), D = Date; let now = 0, id = 1e6, on = false, draw = false;
  window.requestAnimationFrame = (f) => (on ? Q.push(f) : R(f)); performance.now = () => (on ? now : N()); window.setTimeout = (f, ms = 0, ...a) => { if (!on) return ST(f, ms, ...a); T.push({ id: ++id, t: now + ms, f: () => f(...a) }); return id; }; window.clearTimeout = (i) => { const k = T.findIndex((x) => x.id === i); if (k >= 0) T.splice(k, 1); else CT(i); };
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(DAY + performance.now()); } static now() { return DAY + performance.now(); } };
  const due = () => { for (const x of T.filter((q) => q.t <= now)) { const k = T.indexOf(x); if (k >= 0) { T.splice(k, 1); x.f(); } } };
  window.__own = (at) => { now = at || N() + 1e6; on = true; const g = window.gong, r = g.stage.render.bind(g.stage); g.stage.auto = false; g.stage.render = (...a) => { if (draw) r(...a); }; due(); };
  window.__run = async (sec, last = false) => { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { now += 1000 / 60; due(); draw = last && i === n - 1; window.__each?.(); for (const f of Q.splice(0)) f(now); if (window.__then) await window.__then(); if (i % 30 === 29) await new Promise((q) => { const c = new MessageChannel(); c.port1.onmessage = q; c.port2.postMessage(0); }); } if (last && window.gong.paused && window.gong.world) { draw = true; window.gong.world.render(); } draw = false; await new Promise((q) => ST(q, 0)); };
};
export const nap = (ms) => new Promise((r) => setTimeout(r, ms));

/** The game in a page of its own. view: the size of the screen in points; scale: how many dots each of them has; save: what is different in the career; query: how the page is opened; still: nobody touches the first page; style: CSS over that of the game;
 *  own: more to be there before anything else, [function, argument]; fail(message): the page has broken; exact: the clock starts from the same second every time, and whatever is waited for is looked at after every step of it and not five times a second, so that what comes next begins at the same moment.
 *  open() brings it to the menu, close() puts it away. G: what can be done in it. */
export async function visit(browser, at, { view: [w, h], scale, save = {}, query = '', still = false, style = '', own = null, fail = () => {}, exact = false }) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, isMobile: true, hasTouch: true, locale: 'it-IT', reducedMotion: 'no-preference', serviceWorkers: 'block' }), p = await c.newPage();
  p.on('pageerror', (e) => fail(e.message)); await c.addInitScript(before, JSON.stringify({ ...CAREER, ...save })); if (own) await c.addInitScript(...own);
  const ev = (f, a) => p.evaluate(f, a), run = (sec, last) => ev(([x, l]) => window.__run(x, l), [sec, !!last]), tap = () => p.touchscreen.tap(w / 2, h * 0.6);
  /** In the page: goes on until f is true, one step at a time. While something is loaded, how many steps that takes depends on the computer: they are not counted. */
  const watch = async ([f, n]) => { const yes = (0, eval)(`(${f})`); for (let i = 0, all = 0; i < n && all < 6e4; all++) { if (yes()) return true; await window.__run(1 / 60); if (!window.gong.loading && window.gong.mode !== 'loading') i++; } return false; };
  const until = async (what, f, sec = 20, step = 0.2) => { if (exact) { if (await ev(watch, [f.toString(), Math.ceil(sec * 60)])) return; } else for (let i = 0; i < sec / step; i++) { if (await ev(f)) return; await run(step); if (i % 4 === 3) await nap(40); } throw new Error(`never: ${what} (${await ev(() => { const g = window.gong, m = g.bout?.match; return [g.mode, g.loading && 'loading', m && `${m.phase} ${m.gap.toFixed(2)} m, ${JSON.stringify(m.p.act && { k: m.p.act.k, type: m.p.act.type, missed: m.p.act.missed })}`].filter(Boolean).join(', '); })})`); };
  const G = {
    ev, run, until, tap,
    /** A page of the menu. */
    page: async (a, v = '') => { await ev(([a, v]) => { window.gong.do(a, v, window.gong.ui.host); }, [a, v]); await run(1.5); await nap(900); await run(1); },
    /** A fight of the career, up to the first picture of the entrance. */
    enter: async (v) => { await ev((x) => { window.gong.do('fight', x, document.body); }, v); await until('the ring', () => !window.gong.loading && ['intro', 'fight'].includes(window.gong.mode), 60); },
    /** The same, up to the first second of the first round. */
    fight: async (v) => { await G.enter(v); await run(0.6); await tap(); await until('the round', () => window.gong.mode === 'fight' && window.gong.bout.match.phase === 'fight', 30); await run(1); },
    /** How the fight stands: which round, seconds left, how much life and grit; and the two of them at the distance of a punch, d metres, with nobody who thinks for the other one (exact: and he does not go on walking where he was going). */
    ring: async (o) => { await ev((o) => { const m = window.gong.bout.match, { p, f } = m; Object.assign(m.ai, { step() {}, legs() {}, reacts() {}, covers: () => false }); m.walkIn = 0; m.round = o.round; m.time = o.time + 1; p.hp = p.max * o.p; f.hp = f.max * o.f; p.cap = p.max * Math.min(1, o.p + 0.15); f.cap = f.max * Math.min(1, o.f + 0.15); p.grit = o.grit ?? 40; if (o.tired) p.st = p.stMax * o.tired; f.act = p.act = null; f.guardOn = p.guardOn = false; if (o.still) f.go.r = f.go.f = 0; m.stand(o.d ?? 1.12); if (o.time < 1) m.time = o.time; }, { ...o, still: exact }); if (o.time >= 1) await run(1); },
    /** A punch from this distance, up to the moment in which it lands. */
    punch: async (type, side, d) => { await ev(([type, side, d]) => { const m = window.gong.bout.match; window.__hp = m.f.hp; m.p.act = m.f.act = null; m.stand(d); m.punch(type, side); }, [type, side, d]); await until('the punch', () => window.gong.bout.match.f.hp < window.__hp, 3, 1 / 60); },
    /** Somebody who trains without ever being wrong, for some seconds. */
    train: async (sec) => { await ev(() => { window.__each = () => { const D = window.gong.gym.game, n = D?.next; if (n && !n.__done && D.t >= n.at) { n.__done = true; D.command({ k: 'punch', type: n.type, side: n.side }); } }; }); await run(sec); },
  };
  return { c, p, G, close: () => c.close(), open: async () => { await p.goto(at + query); await p.waitForFunction(() => window.gong?.mode === 'title', null, { timeout: 90000 }); await ev((at) => window.__own(at), exact ? 1e7 : 0); if (!still) { await tap(); await until('the menu', () => window.gong.mode === 'menu'); } await run(1); if (style) await p.addStyleTag({ content: style }); } };
}
