// The pages of the career in a real browser, touched by a finger: every page of it opened and left, nothing cut and nothing too small to touch, nothing paid for having looked, and what is chosen still there after the game has been closed. It needs Playwright, and takes one or two minutes for each half:
//   node tests/career.mjs [width] [height] [folder for the pictures] [pages|kept]     pages: every page opened and left; kept: what is chosen stays; left out, one after the other
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = (() => { const r = createRequire(import.meta.url); try { return r('playwright'); } catch { return createRequire('/usr/lib/node_modules/')('playwright'); } })(), [W = 390, H = 844, out = '', half = ''] = process.argv.slice(2), WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const http = createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(WEB + path.sep) || !fs.statSync(f, { throwIfNoEntry: false })?.isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[f.split('.').at(-1)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => http.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${http.address().port}/index.html`; if (out) fs.mkdirSync(out, { recursive: true });
/** Six wins at home and some things to wear: one division done but for its other goals, the next one just begun. */
const SAVE = { v: 2, name: 'Nino Ferraro', id: 'p_nino', lesson: true, swipe: true, flow: true, dual: true, halves: true, told: true, born: 5, n: 9, fights: 8, advice: 0, sessions: 6, purse: 9000, beaten: ['bullone', 'metronomo', 'gru', 'volpe', 'tamburo', 'cemento'], won: [], at: 'italia', own: ['g_base', 'g_notte', 'g_molo', 't_base', 't_mare', 'b_base', 'k_none', 'w_base', 'm_base', 'a_none'], stats: { power: 3, speed: 2, wind: 3, chin: 2 }, rec: { w: 6, l: 2, d: 0, ko: 3 }, set: { quality: 1 } };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [], bad = []; let n = 0, asked = false;
const c = await browser.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, locale: 'it-IT' }), p = await c.newPage(); p.setDefaultTimeout(20000); await c.addInitScript((s) => { if (location.protocol === 'http:' && !localStorage.getItem('ultimo-gong')) localStorage.setItem('ultimo-gong', s); }, JSON.stringify(SAVE));
p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !asked) errors.push(m.text()); });

const TOP = '#ui .layer:not(.gone) ', nap = (ms) => new Promise((r) => setTimeout(r, ms)), is = (a, b, t) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${t}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`); };
const until = async (what, f, s = 20) => { for (let i = 0; i < s * 5; i++) { if (await f()) return; await nap(200); } throw new Error(`never: ${what}`); };
const at = () => p.evaluate((q) => { const l = [...document.querySelectorAll(`${q}.screen`)].at(-1); return l?.dataset.page || l?.dataset.at || ''; }, TOP);
/** A touch in the middle of something, and then the page that it leads to. */
const press = async (sel, to = '') => { const l = p.locator(TOP + sel).last(); await l.waitFor({ state: 'visible' }); await l.scrollIntoViewIfNeeded(); await nap(120); await l.tap({ force: true }); if (to) await until(`${sel} leads to ${to}`, async () => (await at()) === to); await nap(150); };
const save = () => p.evaluate(() => { const s = window.gong.career.s; return { purse: s.purse, gems: s.gems, paid: [...s.paid].sort(), own: s.own.length, sessions: s.sessions, beaten: s.beaten.length }; });
/** What cannot be touched or read, on the page as it is. A button may carry its place for the finger around itself, on ::after. */
const look = async (name) => {
  await nap(450); if (out) await p.screenshot({ path: path.join(out, `${W}x${H}-${String(++n).padStart(2, '0')}-${name}.png`) });
  const l = await p.evaluate((q) => { const l = [], root = [...document.querySelectorAll(`${q}.screen`)].at(-1); if (!root) return ['no page'];
    for (const e of root.querySelectorAll('button, input, h2, h3, p, b, small')) { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.lane, .chips, .crawl, .sws, .menu, .tapes') || e.closest('[aria-hidden]')) continue; const t = `${e.tagName} ${(e.innerText || e.className).replace(/\s+/g, ' ').slice(0, 40)}`, more = e.matches('button') ? getComputedStyle(e, '::after') : null, tall = more && more.position === 'absolute' && more.content !== 'none' ? Math.max(r.height, parseFloat(more.height) || 0) : r.height;
      if (!e.matches('.him, .prime') && (r.left < -1 || r.right > innerWidth + 1)) l.push(`out ${t}`); if (e.matches('button') && tall < 43.5) l.push(`small ${t} ${Math.round(tall)}`); } return l.slice(0, 6); }, TOP); for (const x of l) bad.push(`${name}: ${x}`);
};
const start = async () => { await p.goto(url); await p.waitForFunction(() => window.gong?.mode === 'title', null, { timeout: 90000 }); await p.touchscreen.tap(+W / 2, +H / 2); await until('the menu', () => p.evaluate(() => window.gong.mode === 'menu')); await until('the first page', async () => (await at()) === 'home'); await nap(600); };
const back = (to) => press('.head > button.icon', to), story = async (name, f) => { const t = Date.now(); try { await f(); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { process.exitCode = 1; console.log(`FAIL ${name}: ${e.message.slice(0, 300)}`); if (out) await p.screenshot({ path: path.join(out, `fail-${++n}.png`) }); await p.evaluate(() => window.gong.do('hub', '', window.gong.ui.host)); await nap(800); } };

try {
  await start(); let was = await save(); if (half !== 'kept') {
  await story('his page, and what it leads to and back', async () => { await press('[data-a="me"]', 'me'); await look('me'); await press('.menu [data-a="bag"]', 'bag'); await look('bag'); await back('me'); await press('.menu [data-a="combos"]', 'combos'); await look('combos'); await back('me'); await press('.menu [data-a="life"]', 'life'); await back('me'); await press('.menu [data-a="custom"]', 'custom'); await look('custom'); await back('me'); await back('home'); });
  await story('the five divisions, and a goal that leads to its place', async () => { await press('[data-a="career"]', 'career'); await look('career'); await press('[data-a="division"]', 'division'); is(await p.locator(`${TOP}.division`).last().getAttribute('data-at'), 'locale', 'where he is'); for (let i = 0; i < 5; i++) { await press(`.road5 [data-v="${i}"]`, 'division'); await look(`division-${i + 1}`); } await press('.road5 [data-v="0"]'); await press('.goals5 [data-a="cups"]', 'cups'); await back('career'); });
  await story('the seven cups', async () => { await press('[data-a="cups"]', 'cups'); await look('cups'); await press('.rows [data-v="eu-cup"]', 'cups'); await look('cups-shut'); is(await p.locator(`${TOP}.cups [data-a="fight"]`).count(), 0, 'no way into a cup that is shut'); await back('career'); await back('home'); });
  await story('nothing is paid for having looked', async () => { is(await save(), was, 'the career'); });
  } if (half !== 'pages') {
  await story('a piece is tried on, worn, and still there after the game has been closed', async () => {
    await press('[data-a="me"]', 'me'); await press('.menu [data-a="bag"]', 'bag'); await press('[data-a="fit"][data-v="g_notte"]'); await p.locator(`${TOP}.sheet7`).waitFor(); await look('bag-sheet'); is(await p.evaluate(() => window.gong.career.s.gear.gloves), 'g_base', 'trying on is not wearing'); await press('.sheet7 [data-a="wear"]'); await until('worn', () => p.evaluate(() => window.gong.career.s.gear.gloves === 'g_notte'));
    await start(); is(await p.evaluate(() => window.gong.career.s.gear.gloves), 'g_notte', 'after closing'); was = await save();
  });
  await story('thirty pictures a second are a choice that stays, and the report says it', async () => {
    await press('[data-a="options"]', 'options'); await press('[data-a="set:rate"][data-v="0.5"]'); await until('chosen', () => p.evaluate(() => window.gong.career.s.set.rate === 0.5)); await start(); await press('[data-a="options"]', 'options'); is(await p.locator(`${TOP}[data-a="set:rate"].on`).last().innerText().then((t) => t.trim()), '30', 'what is lit'); await look('options'); await press('[data-a="diag"]', 'diag'); const t = await p.locator(`${TOP}.diag`).last().innerText(); if (!/Immagini al secondo: 30/.test(t) || !/ne chiede 30/.test(t)) throw new Error(t.slice(0, 500)); });
  await story('a fault is in the report, counted, without the name of who plays, also after the game has been closed', async () => {
    asked = true; await p.evaluate(() => { for (let i = 0; i < 2; i++) console.error(new Error('a try of Nino Ferraro')); }); await nap(200); await start(); await p.evaluate(() => window.gong.do('diag', '', window.gong.ui.host)); await p.locator(`${TOP}.diag`).last().waitFor(); const t = await p.locator(`${TOP}.diag`).last().innerText(); await look('report'); asked = false; if (!/a try of …/.test(t) || !/2 volte/.test(t) || /Nino/.test(t)) throw new Error(t.slice(-400)); });
  } is(await save(), was, 'the career, at the end');
} catch (e) { process.exitCode = 1; console.log('FAIL', e.message.slice(0, 600)); } finally { await browser.close(); http.closeAllConnections(); http.close(); }
console.log(`errors of the page: ${errors.length}`, errors.slice(0, 5)); console.log(`cannot be touched or read: ${bad.length}`, bad.slice(0, 20)); if (errors.length || bad.length) process.exitCode = 1;
