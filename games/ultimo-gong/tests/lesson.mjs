// The first quarter of an hour of somebody who has never played, in a real browser and with real fingers: the title, the boxer he chooses, Ada's whole lesson, one gesture after the other with two thumbs on the glass, and the first page after it. The rules of the lesson are proved without a screen by spar.test.mjs; here it is the page that is asked whether
// a finger gets through: nothing drawn over the glass that takes it away, the hands drawn where a thumb can go, words that stay in their place. It needs Playwright and Chromium (two fingers at once are asked of the browser itself), and about a minute for each size:
//   node tests/lesson.mjs [all|left|south] [width] [height] [folder for the pictures]
// all: the usual hand. left: guard and dodge have changed places. south: he has chosen the right hand in front.
import fs from 'node:fs';
import path from 'node:path';
import { browse, nap, serve, visit } from '../tools/shoot.mjs';

const [part = 'all', W = 390, H = 844, out = ''] = process.argv.slice(2), errors = [], bad = []; if (out) fs.mkdirSync(out, { recursive: true });
const browser = await browse(), host = await serve(), v = await visit(browser, host.at, { view: [+W, +H], scale: 1, save: null, fail: (m) => errors.push(m) }), { G, p, c } = v, { ev, run, until } = G; p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
const cdp = await c.newCDPSession(p), say = (t) => console.log(t), wrong = (t) => { bad.push(t); say(`FAIL ${t}`); }; let pics = 0, last = 0; const on = new Map();
const touch = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map((id) => ({ id, ...on.get(id) })) });
/** One finger more on the glass, moved, or lifted: the others stay where they are. */
const down = async (x, y) => { const id = (last = (last % 9) + 1); on.set(id, { x: Math.round(x), y: Math.round(y) }); await touch('touchStart', [...on.keys()]); return id; }, move = async (id, x, y) => { on.set(id, { x: Math.round(x), y: Math.round(y) }); await touch('touchMove', [...on.keys()]); }, up = async (id) => { await touch('touchEnd', on.size > 1 ? [id] : []); on.delete(id); };
/** A swipe from the place where that thumb rests, in eight steps of the glass; stay: how long it stays before lifting. */
const at = () => ev(() => window.gong.hud.at), flick = async (b, dx = 0, dy = 0, stay = 0) => { const A = await at(), { x, y } = A[b], q = await down(x, y); if (dx || dy) for (let k = 1; k <= 6; k++) { await run(1 / 60); await move(q, x + (dx * k) / 6, y + (dy * k) / 6); } else await run(1 / 30); if (stay) await run(stay); await up(q); await run(1 / 60); };
const shot = async (name) => { if (!out) return; await run(1 / 60, true); await p.screenshot({ path: path.join(out, `${W}x${H}-lesson-${part}-${String(++pics).padStart(2, '0')}-${name}.png`), timeout: 120000 }); };
/** A finger on the middle of something that can be seen, and that is really what is there. */
const press = async (q) => { for (let i = 0; i < 60; i++) { const b = await ev((q) => { const e = [...document.querySelectorAll(`#ui .layer:not(.gone) ${q}`)].filter((e) => e.getClientRects().length).at(-1); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, ok: e.contains(document.elementFromPoint(x, y)) }; }, q); if (b?.ok) { await run(0.3); const id = await down(b.x, b.y); await run(1 / 30); await up(id); await run(0.4); return; } await run(0.2); await nap(40); } throw new Error(`nothing to press: ${q}`); };

/** In the page: what the lesson says while it goes on, and time that passes until her glove is l seconds from him. */
const listens = () => { const g = window.gong, S = g.gym.spar, step = S.step.bind(S), L = (window.__l = { seen: [S.s.id], why: [], half: 0 }); S.step = (dt) => { const l = step(dt); for (const e of l) { if (e.ev === 'lesson') { L.seen.push(e.id); L.half = 0; } if (e.ev === 'lessonHalf') L.half++; if (e.ev === 'lessonWrong' || e.ev === 'lessonAgain') L.why.push(`${S.s?.id}: ${e.why}`); } return l; }; };
const before = (l) => ev(async (l) => { const m = window.gong.gym.spar.m, left = () => { const a = m.f.act; return a && a.k === 'punch' && !a.done ? a.hit - a.t : null; }; for (let i = 0; i < 900; i++) { const t = left(); if (t !== null && t < l) return true; await window.__run(1 / 60); } return false; }, l);
const step = () => ev(() => { const S = window.gong.gym.spar; return S?.s ? { id: S.s.id, ok: S.ok, half: S.half, show: S.show, mode: window.gong.mode } : { id: '', mode: window.gong.mode }; }), half = () => until('the second half', () => window.__l.half > 0, 6, 1 / 30);
/** What the page shows for this step: the words in their place, and the drawn hands on the glass, none over another and none over the words. */
const looks = async (id) => {
  const l = await ev(() => {
    const o = [], W = innerWidth, H = innerHeight, box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, over = (a, b) => Math.min(Math.min(a.r, b.r) - Math.max(a.l, b.l), Math.min(a.b, b.b) - Math.max(a.t, b.t)), words = [...document.querySelectorAll('#ui .layer:not(.gone) p, #ui .layer:not(.gone) h2, #ui .layer:not(.gone) button')].filter((e) => e.getClientRects().length && e.textContent.trim()), names = [...document.querySelectorAll('.ask .name b, .ask kbd')];
    for (const e of [...words, ...names]) { const r = box(e), t = e.textContent.trim().slice(0, 30); if (r.l < -0.5 || r.t < -0.5 || r.r > W + 0.5 || r.b > H + 0.5) o.push(`«${t}» goes out of the screen: ${[r.l, r.t, r.r, r.b].map(Math.round)}`); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') o.push(`«${t}» is cut`); }
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const k = over(box(names[i]), box(names[j])); if (k > 1) o.push(`«${names[i].textContent}» lies on «${names[j].textContent}» by ${Math.round(k)} px`); }
    const A = window.gong.hud.at, S = window.gong.gym.spar, glass = document.getElementById('play'); for (const [b, g] of S.show) { if (g === 'name') continue; const q = A[b]; if (!q) { o.push(`no place for ${b}`); continue; } const e = document.elementFromPoint(q.x, q.y); if (e !== glass) o.push(`where the hand «${b}» is drawn a finger touches ${e ? `${e.tagName}.${e.className}` : 'nothing'}`); for (const w of words) { const r = box(w), d = Math.hypot(Math.max(r.l - q.x, 0, q.x - r.r), Math.max(r.t - q.y, 0, q.y - r.b)); if (d < 20) o.push(`the hand «${b}» is drawn on «${w.textContent.trim().slice(0, 30)}»`); } }
    return o;
  }); for (const t of l) wrong(`${id}: ${t}`);
};
/** The thumb that walks: still for a moment, and then towards the light, wherever that is. */
const walks = async () => {
  const A = await at(), { x, y } = A.leg, q = await down(x, y); await run(0.2);
  for (let k = 0; k < 400; k++) {
    const a = await ev(async () => { // which way on the glass, of forty-eight, brings him nearest to it: the camera stands a little to one side
      const { steer } = await import('./src/camera.js'), G = window.gong.gym, S = G.spar, m = S?.m; if (!S?.mark || S.ok) return null; const { p, f } = m, g = m.gap, mx = S.mark.x - p.x, mz = S.mark.z - p.z, d = Math.hypot(mx, mz) || 1, sx = (f.x - p.x) / g, sz = (f.z - p.z) / g, r = (-mx * sz + mz * sx) / d, w = (mx * sx + mz * sz) / d, score = (a) => { const v = steer(Math.cos(a), Math.sin(a), G.dyn.az); return v.r * r + v.f * w; };
      let a = 0; for (let i = 1; i < 48; i++) if (score((i * Math.PI) / 24) > score(a)) a = (i * Math.PI) / 24; return a;
    });
    if (a === null) break; await move(q, x + 40 * Math.cos(a), y - 40 * Math.sin(a)); await run(0.05);
  }
  await up(q);
};
const LEAN = { L: [-44, 0], R: [44, 0], B: [0, 44] }, IN = { L: [68, 0], R: [-68, 0] };
/** What Ada draws, done as she draws it. */
const does = async () => {
  let kept = null; for (const [b, g, s] of (await step()).show) {
    const A = await at(), q = A[b]; if (g === 'lean' || g === 'push') { kept = await down(q.x, q.y); await run(0.17); const [dx, dy] = g === 'push' ? [0, -46] : LEAN[s]; for (let k = 1; k <= 3; k++) { await move(kept, q.x + (dx * k) / 3, q.y + (dy * k) / 3); await run(1 / 60); } await run(0.1); } else if (g === 'gather') { kept = await down(q.x, q.y); await run(1.05); }
    else if (g === 'hold') await flick(b, 0, 0, 0.9); else if (g === 'walk') await walks(); else if (g === 'twice') { await flick(b); await run(0.03); await flick(b, 0, 0, 0.95); } else if (g === 'in') await flick(b, ...IN[s]); else if (g === 'up') await flick(b, 0, -72); else if (g === 'down') await flick(b, 0, 66); else await flick(b);
    if (['up', 'down'].includes(g)) break; // either hand will do
  }
  if (kept) await up(kept);
};
/** How long before her glove arrives each answer is given; and what follows the first half. */
const WHEN = { guard: 0.8, right: 0.24, left: 0.5, back: 0.5, counter: 0.24, low: 0.9, special: 0.24 }, TWO = ['counter', 'pivot', 'special'];

try {
  await v.open(); await until('the boxer to choose', () => !!document.querySelector('#ui .layer:not(.gone) [data-a="born"]'), 30); await run(1); await shot('born');
  if (part === 'left') await ev(() => { const g = window.gong; g.opt.ctrl = 1; g.opt.tSwap = true; g.controls(); }); if (part === 'south') { await press('[data-a="guard"][data-v="1"]'); if (!await ev(() => window.gong.draft?.south === true && !!document.querySelector('[data-a="guard"][data-v="1"].on'))) wrong('«Mancino» has been touched and has not been taken'); }
  await press('[data-a="born"]'); await until('the lesson', () => window.gong.mode === 'lesson' && !!window.gong.gym.spar?.s, 90); await run(1.2); await ev(listens);
  for (let n = 0; n < 40; n++) {
    const s = await step(); if (s.mode !== 'lesson' || !s.id) break; await run(0.5); if (!s.show.length && s.id !== 'bye') await until('something to do', () => window.gong.gym.spar.show.length > 0, 8); if (!n) await nap(900); /* the page comes in on the clock of the browser, not on ours */ await looks(s.id); await shot(s.id);
    for (let tries = 0; ; tries++) {
      if (s.id === 'hello' || s.id === 'bye') { const id = await down(+W / 2, +H * 0.45); await run(1 / 30); await up(id); } else { if (WHEN[s.id] && !(await before(WHEN[s.id]))) throw new Error(`${s.id}: she never throws her punch`); if (s.id === 'walk') await run(3); await does(); if (TWO.includes(s.id)) { await half().catch(() => {}); await run(0.25); await looks(`${s.id}, second half`); await does(); } }
      const next = await ev(async (id) => { for (let i = 0; i < 240; i++) { const S = window.gong.gym.spar; if (window.gong.mode !== 'lesson' || !S?.s || S.s.id !== id) return true; await window.__run(1 / 60); } return false; }, s.id); if (next) break; if (tries > 4) throw new Error(`${s.id} cannot be passed: ${JSON.stringify(await ev(() => window.__l.why.slice(-6)))}`); wrong(`${s.id}: the gesture that she draws was not taken (${(await ev(() => window.__l.why.slice(-2))).join(', ') || 'nothing said'})`);
    }
  }
  await until('the end of the lesson', () => window.gong.mode !== 'lesson', 10);
  const l = await ev(() => ({ ...window.__l, lesson: window.gong.career.s.lesson, swipe: window.gong.career.s.swipe, mode: window.gong.mode })); say(`steps: ${l.seen.join(' ')}`); if (l.seen.at(-1) !== 'bye' || !l.lesson || !l.swipe) wrong(`the lesson has not been written as done: ${JSON.stringify(l)}`); if (l.why.length) say(`said along the way: ${l.why.join(', ')}`);
  await until('the first page', () => window.gong.mode === 'menu' && !!document.querySelector('#ui .layer:not(.gone) .screen'), 30); await run(1.5); await shot('home');
} catch (e) { wrong(e.message.slice(0, 700)); if (out) await p.screenshot({ path: path.join(out, `${W}x${H}-lesson-${part}-fail.png`), timeout: 120000 }).catch(() => {}); }
for (const t of new Set(errors)) wrong(`the page: ${t}`); say(`${part} ${W}x${H}: ${bad.length ? `${bad.length} faults` : 'the whole lesson with two thumbs, nothing wrong'}`); await browser.close(); host.close(); process.exit(bad.length ? 1 : 0);
