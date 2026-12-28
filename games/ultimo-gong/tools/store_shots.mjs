// The pictures for the page of Google Play, taken from the game itself: nothing is drawn over them and there is no phone around them. Sizes and limits are in store_rules.mjs, the career they show is store/career.json. It needs Playwright and nothing else:
//   node tools/store_shots.mjs store/play/img                        all of them (some minutes)
//   node tools/store_shots.mjs store/play/img phone 1 3              two of the phone
//   node tools/store_shots.mjs /some/folder phone ko tour            by name, also those that no list has: to choose
// Beside them, in versione.json, it writes from which version of the game each one was taken: run node tools/make_sw.mjs before, and ready.mjs says when they have grown old.
// An address before the folder (http://host:port/) takes the game from there; without it the tool serves web/ to itself and stops with the last picture. It ends with 1 if one of them would be refused.
// The clock of the page is moved by hand and a frame is drawn only when it is wanted (as in tests/closed.mjs): a computer without a graphics card needs a few seconds for a picture, and the same version gives nearly the same ones.
// Not to be shown: the shop online, prices in euro, gems for sale, the live fights and advertisements, unless the version that is published has them. The blood is off, as in the apps.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FOES } from '../web/src/roster.js';
import { STOPS, ZONES } from '../web/src/world.js';
import { made, stamp } from './make_sw.mjs';
import { header, IMAGES, off, TAKEN, version } from './store_rules.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), WEB = path.join(ROOT, 'web'), CAREER = JSON.parse(fs.readFileSync(path.join(ROOT, 'store/career.json'), 'utf8'));
/** The same boxer farther on: home is his, every zone up to this one is won, and in this one these stops too. For what is not open yet at the beginning. */
const far = (zone, ...more) => { const i = ZONES.findIndex((z) => z.id === zone), won = STOPS.filter((p) => ZONES.findIndex((z) => z.id === p.zone) < i && p.kind !== 'gym' && !['it-bout', 'it-title'].includes(p.id)).map((p) => p.id); return { beaten: FOES.map((f) => f.id), won: [...new Set([...CAREER.won, ...won, ...more])], at: ZONES[i - 1].id, rec: { w: 48, l: 5, d: 1, ko: 29 }, fights: 54, crowned: true }; };

/** How each moment is reached. G: what the tool can do in the page, see below. save: what is different in the career. query: how the page is opened, see koVideo. */
const ko = async (G) => { await G.fight('specchio'); await G.ring({ round: 3, time: 22, p: 0.1, f: 0.3 }); await G.ev(() => { const m = window.gong.bout.match; m.knockdown(m.p, { type: 'hook', side: 'L', power: 1 }, false); }); await G.until('the page after the count', () => window.gong.mode === 'ko' && !!document.querySelector('#ui .ko'), 30); await G.run(1.2); };
const SHOTS = {
  hook: { go: async (G) => { await G.fight('specchio'); await G.ring({ round: 2, time: 41, p: 0.78, f: 0.55, grit: 62 }); await G.punch('hook', 'L', 1.2); await G.run(0.06); } },
  finisher: { go: async (G) => { await G.fight('specchio'); await G.ring({ round: 3, time: 18, p: 0.46, f: 0.2, grit: 100 }); await G.ev(() => { const m = window.gong.bout.match; m.f.stun = 1.4; m.special(); }); await G.until('the second blow', () => window.gong.bout.match.p.act?.next >= 2, 6, 1 / 60); await G.run(0.05); } },
  count: { go: async (G) => { await G.fight('specchio'); await G.ring({ round: 2, time: 33, p: 0.7, f: 0.1 }); await G.ev(() => { const m = window.gong.bout.match; m.knockdown(m.f, { type: 'hook', side: 'R', power: 1 }, true, 9); }); await G.until('six', () => window.gong.bout.match.count?.n >= 6); await G.run(0.2); } },
  corner: { go: async (G) => { await G.fight('specchio'); await G.ring({ round: 1, time: 0.1, p: 0.62, f: 0.7, tired: 0.5 }); await G.until('the corner', () => window.gong.mode === 'corner'); await G.run(1.5); } },
  ko: { go: ko }, // up again with gems, or give up: what every version has
  koVideo: { query: '?ads=prova', go: ko }, // with the button of the video too, that only an app with the advertisements has: in no list, to be asked by name for a version that has them. Here the videos are pretended (netcfg.js), and none is shown
  night: { save: far('asia'), go: async (G) => { await G.fight('as-title'); await G.ring({ round: 2, time: 47, p: 0.74, f: 0.66, grit: 48 }); await G.punch('straight', 'R', 1.34); await G.run(0.05); } },
  title: { still: true, go: async (G) => { await G.run(2); } }, // the first page, before anybody has touched it
  home: { go: async (G) => { await G.run(2); } },
  career: { go: async (G) => { await G.page('career'); } },
  division: { save: far('europa', 'eu-bout', 'eu-dare', 'eu-cup'), go: async (G) => { await G.page('division', '1'); } },
  cup: { save: far('usa', 'us-bout'), go: async (G) => { await G.page('cups', 'us-cup'); } },
  tour: { save: far('asia', 'as-bout', 'as-dare'), go: async (G) => { await G.page('map'); await G.run(2); await G.ev(() => window.gong.do('zone', 'asia', window.gong.ui.host)); await G.run(4); } },
  bag: { go: async (G) => { await G.page('bag', 'gloves'); } },
  shop: { go: async (G) => { await G.page('shop'); } },
  gym: { go: async (G) => { await G.page('drill', 'bag:1'); await G.until('the bag', () => !!document.querySelector('#ui [data-a="drillGo"]'), 20); await G.ev(() => window.gong.do('drillGo', 'bag:1', window.gong.ui.host)); await G.until('the exercise', () => window.gong.mode === 'drill' && !!window.gong.gym.game, 30); await G.train(12); } },
};
/** view, scale: the size of the screen in the page and how many dots each of its points has: together they give w and h of store_rules.mjs. shots: which moments, in the order of the page. */
const KINDS = {
  phone: { view: [432, 768], scale: 2.5, shots: ['hook', 'finisher', 'career', 'corner', 'gym', 'bag', 'ko', 'division'] },
  wide: { view: [768, 432], scale: 2.5, shots: ['hook', 'night', 'count'] },
  tab7: { view: [720, 1280], scale: 1.5, shots: ['hook', 'career', 'tour', 'bag'] },
  tab10: { view: [720, 1280], scale: 2, shots: ['hook', 'career', 'tour', 'bag'] },
  feature: { view: [1024, 500], scale: 1, shots: ['home'], style: `#ui > *, #top { visibility: hidden !important; } #ui .home > .logo, #ui .home > .logo * { visibility: visible !important; } #ui::before { content: ''; position: fixed; inset: 0; background: linear-gradient(90deg, #060403d9, #060403a6 34%, #06040300 60%); }
    #ui .home > .logo { display: block; position: fixed; left: 15%; top: 27%; margin: 0; } #ui .home > .logo b { font-size: 150px; line-height: .74; } #ui .home > .logo span { font: 400 75.6px/.9 var(--disp); letter-spacing: 0; margin: .08em 0 0; color: var(--gold); white-space: nowrap; }` }, // the hall with his boxer, and over it only the name of the game as the first page writes it: nothing that matters is near the edge, that may be cut
};

const args = process.argv.slice(2), url = /^https?:/.test(args[0] || '') ? args.shift() : '', [out, kind, ...which] = args;
if (!out || (kind && !KINDS[kind]) || which.some((w) => !(SHOTS[w] || KINDS[kind].shots[w - 1]))) { console.error(`store_shots.mjs [http://host:port/] <folder> [${Object.keys(KINDS).join('|')}] [number or name …]\nnames: ${Object.keys(SHOTS).join(' ')}`); process.exit(1); }
if (!url && !version(fs.readFileSync(path.join(WEB, 'src/version.js'), 'utf8')).endsWith(stamp(made()))) { console.error('web/src/version.js is not of these files: node tools/make_sw.mjs, then again'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright'); // also finds a global install

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain' };
const host = url ? null : http.createServer((q, a) => { const f = path.join(WEB, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(WEB) || !fs.statSync(f, { throwIfNoEntry: false })?.isFile()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(a); });
if (host) await new Promise((ok) => host.listen(+process.env.PORT || 0, '127.0.0.1', ok)); const at = url || `http://127.0.0.1:${host.address().port}/`;

/** In the page, before anything else: the career, chance that is always the same, a day that is always the same, and a clock that goes on when it is told. */
const before = (save) => {
  if (!location.protocol.startsWith('http')) return; localStorage.setItem('ultimo-gong', save); let s = 20261205; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const Q = [], T = [], R = window.requestAnimationFrame.bind(window), N = performance.now.bind(performance), ST = window.setTimeout.bind(window), CT = window.clearTimeout.bind(window), DAY = Date.UTC(2026, 11, 5, 18), D = Date; let now = 0, id = 1e6, on = false, draw = false;
  window.requestAnimationFrame = (f) => (on ? Q.push(f) : R(f)); performance.now = () => (on ? now : N()); window.setTimeout = (f, ms = 0, ...a) => { if (!on) return ST(f, ms, ...a); T.push({ id: ++id, t: now + ms, f: () => f(...a) }); return id; }; window.clearTimeout = (i) => { const k = T.findIndex((x) => x.id === i); if (k >= 0) T.splice(k, 1); else CT(i); };
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(DAY + performance.now()); } static now() { return DAY + performance.now(); } };
  const due = () => { for (const x of T.filter((q) => q.t <= now)) { const k = T.indexOf(x); if (k >= 0) { T.splice(k, 1); x.f(); } } };
  window.__own = () => { now = N() + 1e6; on = true; const g = window.gong, r = g.stage.render.bind(g.stage); g.stage.auto = false; g.stage.render = (...a) => { if (draw) r(...a); }; due(); };
  window.__run = async (sec, last = false) => { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { now += 1000 / 60; due(); draw = last && i === n - 1; window.__each?.(); for (const f of Q.splice(0)) f(now); if (i % 30 === 29) await new Promise((q) => { const c = new MessageChannel(); c.port1.onmessage = q; c.port2.postMessage(0); }); } if (last && window.gong.paused && window.gong.world) { draw = true; window.gong.world.render(); } draw = false; await new Promise((q) => ST(q, 0)); };
};
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
const over = async (code) => { await browser.close(); host?.close(); host?.closeAllConnections(); process.exit(code); };

/** From which version of the game this picture comes, written beside it. */
const sign = (file, v) => { const at = path.join(out, TAKEN); let l = {}; try { l = JSON.parse(fs.readFileSync(at, 'utf8')); } catch { /* the first one */ } l[path.relative(out, file).replaceAll('\\', '/')] = v; fs.writeFileSync(at, `${JSON.stringify(Object.fromEntries(Object.entries(l).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`); };
/** One picture, in a page of its own. */
async function take(k, id, file) {
  const K = KINDS[k], S = SHOTS[id], [w, h] = K.view, c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: K.scale, isMobile: true, hasTouch: true, locale: 'it-IT', reducedMotion: 'no-preference', serviceWorkers: 'block' }), p = await c.newPage(), t = Date.now();
  p.on('pageerror', (e) => { console.error(`${k} ${id}: ${e.message}`); over(1); }); await c.addInitScript(before, JSON.stringify({ ...CAREER, ...S.save }));
  const ev = (f, a) => p.evaluate(f, a), run = (sec, last) => ev(([x, l]) => window.__run(x, l), [sec, !!last]), tap = () => p.touchscreen.tap(w / 2, h * 0.6);
  const until = async (what, f, sec = 20, step = 0.2) => { for (let i = 0; i < sec / step; i++) { if (await ev(f)) return; await run(step); if (i % 4 === 3) await nap(40); } throw new Error(`never: ${what} (${await ev(() => { const g = window.gong, m = g.bout?.match; return [g.mode, g.loading && 'loading', m && `${m.phase} ${m.gap.toFixed(2)} m, ${JSON.stringify(m.p.act && { k: m.p.act.k, type: m.p.act.type, missed: m.p.act.missed })}`].filter(Boolean).join(', '); })})`); };
  const G = {
    ev, run, until,
    /** A page of the menu. */
    page: async (a, v = '') => { await ev(([a, v]) => { window.gong.do(a, v, window.gong.ui.host); }, [a, v]); await run(1.5); await nap(900); await run(1); },
    /** A fight of the career, up to the first second of the first round. */
    fight: async (v) => { await ev((x) => { window.gong.do('fight', x, document.body); }, v); await until('the ring', () => !window.gong.loading && ['intro', 'fight'].includes(window.gong.mode), 60); await run(0.6); await tap(); await until('the round', () => window.gong.mode === 'fight' && window.gong.bout.match.phase === 'fight', 30); await run(1); },
    /** How the fight stands: which round, seconds left, how much life and grit; and the two of them at the distance of a punch, with nobody who thinks for the other one. */
    ring: async (o) => { await ev((o) => { const m = window.gong.bout.match, { p, f } = m; Object.assign(m.ai, { step() {}, legs() {}, reacts() {}, covers: () => false }); m.walkIn = 0; m.round = o.round; m.time = o.time + 1; p.hp = p.max * o.p; f.hp = f.max * o.f; p.cap = p.max * Math.min(1, o.p + 0.15); f.cap = f.max * Math.min(1, o.f + 0.15); p.grit = o.grit ?? 40; if (o.tired) p.st = p.stMax * o.tired; f.act = p.act = null; f.guardOn = p.guardOn = false; m.stand(1.12); if (o.time < 1) m.time = o.time; }, o); if (o.time >= 1) await run(1); },
    /** A punch from this distance, up to the moment in which it lands. */
    punch: async (type, side, d) => { await ev(([type, side, d]) => { const m = window.gong.bout.match; window.__hp = m.f.hp; m.p.act = m.f.act = null; m.stand(d); m.punch(type, side); }, [type, side, d]); await until('the punch', () => window.gong.bout.match.f.hp < window.__hp, 3, 1 / 60); },
    /** Somebody who trains without ever being wrong, for some seconds. */
    train: async (sec) => { await ev(() => { window.__each = () => { const D = window.gong.gym.game, n = D?.next; if (n && !n.__done && D.t >= n.at) { n.__done = true; D.command({ k: 'punch', type: n.type, side: n.side }); } }; }); await run(sec); },
  };
  try {
    await p.goto(at + (S.query || '')); await p.waitForFunction(() => window.gong?.mode === 'title', null, { timeout: 90000 }); await ev(() => window.__own()); if (!S.still) { await tap(); await until('the menu', () => window.gong.mode === 'menu'); } await run(1); if (K.style) await p.addStyleTag({ content: K.style });
    await S.go(G); await nap(700); await run(1 / 60, true); fs.mkdirSync(path.dirname(file), { recursive: true }); await p.screenshot({ path: file, type: 'png' });
    const q = header(fs.readFileSync(file)), why = off(q, IMAGES[k]); if (why) bad++; sign(file, version(await ev(async () => (await fetch('src/version.js')).text()))); console.log(`${why ? 'NO  ' : 'ok  '}${path.relative(process.cwd(), file)}  ${id}, ${q.w}x${q.h}, ${Math.round(q.bytes / 1024)} KB, ${((Date.now() - t) / 1000).toFixed(1)} s${why ? `: ${why}` : ''}`);
  } catch (e) { bad++; console.error(`NO  ${k} ${id}: ${e.message.split('\n')[0]}`); } finally { await c.close(); }
}
for (const k of kind ? [kind] : Object.keys(KINDS)) for (const w of which.length ? which : KINDS[k].shots.map((_, i) => i + 1)) { const id = SHOTS[w] ? w : KINDS[k].shots[w - 1]; await take(k, id, path.join(out, k === 'feature' && !SHOTS[w] ? 'feature.png' : `${k}/${w}.png`)); }
await over(bad ? 1 : 0);
