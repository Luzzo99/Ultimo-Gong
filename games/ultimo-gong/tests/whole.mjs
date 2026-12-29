// A whole career in a real browser, from the first day to the last bell. Every fight that there is, begun from the button that the game itself offers, seen from the entrance to the result, and fought by somebody who plays by himself (hands() in bots.mjs) through the same door as a finger: gong.command. Between one and the next the
// rewards are taken, the sessions are trained, something is bought and worn, and every page is opened. It looks for what no short check can find: a page or a fight that breaks only at a certain point of the career, a fight that never ends, memory that grows from one fight to the next, something lost when the game is closed and opened again.
// The clock is moved by hand (tools/shoot.mjs), so an evening takes as long as its sums; a picture is drawn once for each fight. Twenty steps a second, as on a slow phone: at sixty the sums of a whole career take three times as long (HZ=60 for those). It needs Playwright, and some hours for everything:
//   node tests/whole.mjs [width] [height] [folder] [how many fights]      BROWSER=webkit: what Safari is made of. FROM=career.json: goes on from that career. SEC=n: stops by itself after n seconds and says that there is more to do (75); the career to go on from is always in the folder.
// What it does not do as a player would: it buys and wears through the rules of the career and not through the pages of the shop (tests/career.mjs touches those), and of the exercises it plays one now and then; the other sessions are given an ordinary mark.
import fs from 'node:fs';
import path from 'node:path';
import { browse, nap, ROOT, seen, serve, visit } from '../tools/shoot.mjs';
import { FOES } from '../web/src/roster.js';
import { stop, STOPS } from '../web/src/world.js';

const [W = 390, H = 844, out = '', most = 1e4] = process.argv.slice(2), SEC = +process.env.SEC || Infinity, T0 = Date.now(), CLOSES = 20, HARD = 12, HZ = +process.env.HZ || 20; // closed and opened again after so many fights; how many times one is tried before saying that it cannot be won
const file = (n) => path.join(out, n), put = (n, t) => { if (out) fs.writeFileSync(file(n), t); }; if (out) fs.mkdirSync(out, { recursive: true });
const FROM = process.env.FROM && fs.existsSync(process.env.FROM) ? JSON.parse(fs.readFileSync(process.env.FROM, 'utf8')) : null; // { save, at, rows }
const rows = FROM?.rows || [], faults = FROM?.faults || [], log = (t) => { console.log(t); if (out) fs.appendFileSync(file('said.txt'), `${t}\n`); }, fault = (t) => { faults.push(t); log(`FAIL ${t}`); };

/** In the page, before the game: the day goes on from where it was when the game was closed, and passes faster than the fights. */
const calendar = (first) => {
  if (!location.protocol.startsWith('http')) return; const L = localStorage; if (first && !L.getItem('__whole')) { L.setItem('__whole', String(first.at || 0)); if (first.save) L.setItem('ultimo-gong', first.save); else L.removeItem('ultimo-gong'); }
  const D = Date, from = +L.getItem('__whole') || 0; window.__more = 0; const by = () => from + window.__more;
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + by()); } static now() { return D.now() + by(); } };
  window.__passed = () => by() + performance.now(); addEventListener('pagehide', () => L.setItem('__whole', String(window.__passed())));
};
/** In the page, once the game is open: what can be seen and pressed, and whoever plays. */
const inside = async () => {
  const { hands, SKILL } = await import('/tests/bots.mjs'), { human, PEOPLE } = await import('/tests/gymbots.mjs'), g = window.gong, TOP = '#ui .layer:not(.gone) ', S = { ...SKILL.expert, legs: 0, eyes: 1 }; // on the glass the feet go by themselves
  const see = (q) => [...document.querySelectorAll(TOP + q)].filter((e) => e.getClientRects().length && !e.disabled).at(-1), page = () => { const e = [...document.querySelectorAll(`${TOP}.screen`)].at(-1); return e?.dataset.page || e?.dataset.at || [...(e?.classList || [])].slice(1).join(' ') || ''; };
  const W = (window.__w = { n: 0, seen: 0, see, page, press: (...l) => { for (const q of l) { const e = see(q); if (e) { e.click(); return q; } } return ''; } });
  W.turn = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); // lets the browser do what it has to: setTimeout is on the clock that is moved by hand, and would wait for ever
  let m = null, who = null, heard = [], D = null, act = null; const c = (o) => g.command(o);
  const via = { punch: (type, side) => c({ k: 'punch', type, side }), guard: (on, low) => c({ k: 'guard', on, low }), evade: (dir) => c({ k: 'dodge', dir }), pivot: (dir) => c({ k: 'pivot', dir }), move() {}, special: () => c({ k: 'special' }), tap: (side) => (g.input.raw ? g.input.raw(side) : m.tap(side)), corner() {} };
  window.__each = () => {
    const b = g.bout?.match || null; if (b !== m) { m = b; heard = []; who = null; if (m) { const drain = m.drain; m.drain = function () { const e = drain.call(this); heard.push(...e); return e; }; who = hands(m, { skill: S, seed: ++W.n, tech: {}, via }); } }
    if (who && g.mode === 'fight' && !g.paused && !g.over) { who.hear(heard.splice(0)); who.act(); }
    const G = g.mode === 'drill' && !g.paused ? g.gym.game : null; if (G !== D) { D = G; act = G && human(G, PEOPLE.bravo, ++W.n); } if (act && D && !D.over) act();
  };
  W.how = () => {
    const b = g.bout, q = b?.match, o = { mode: g.mode, loading: !!g.loading, page: page(), foe: g.foe?.id, stop: g.card?.stop?.id || '', step: g.card?.step || 0, arena: g.arena?.id || '' }; if (!q) return o;
    const f = (x) => ({ hp: x.hp / x.max, x: x.x, z: x.z, st: x.st, downs: x.downs }), e = b.eye?.cam.position; return { ...o, phase: q.phase, round: q.round, clock: q.clock, gap: q.gap, cine: !!b.cine, p: f(q.p), f: f(q.f), eye: e && [e.x, e.y, e.z], mine: q.p.act?.k || '' };
  };
};

const browser = await browse('--js-flags=--expose-gc'), host = await serve(0, ROOT), broken = [];
const v = await visit(browser, `${host.at}web/`, { view: [+W, +H], scale: 1, save: null, own: [calendar, { save: FROM ? FROM.save : '', at: FROM?.at || 0 }], fail: (m) => broken.push(m) }), { G, p } = v, { ev, run } = G; p.on('console', (m) => { if (m.type() === 'error') broken.push(m.text().slice(0, 300)); });
p.setDefaultTimeout(180000); let cdp = null; if (process.env.BROWSER !== 'webkit') { cdp = await v.c.newCDPSession(p); await cdp.send('HeapProfiler.enable'); }
/** What has gone wrong on the page since the last time, once. */
const hears = (where) => { for (const t of new Set(broken.splice(0))) fault(`${where}: ${t}`); };
const how = () => ev(() => window.__w.how()), press = (...l) => ev((l) => window.__w.press(...l), l), done = async (what, f, s = 60) => { for (let i = 0; i < s * 4; i++) { if (await f()) return; await run(0.25); if (i % 4 === 3) await nap(30); } throw new Error(`never: ${what} (${JSON.stringify(await how())})`); };
const purse = () => ev(() => { const s = window.gong.career.s; return { purse: s.purse, gems: s.gems, won: s.won.length + s.beaten.length, fights: s.fights, rec: s.rec, sessions: s.sessions, own: s.own.length, division: window.gong.career.at }; });
/** The career as the browser keeps it is the one of the game, whatever the order in which things are written in it (it is mended when it is opened), and nothing in it is not a number. */
const kept = async (where) => { const t = await ev(() => { const g = window.gong; g.career.save(); const a = JSON.parse(localStorage.getItem('ultimo-gong')), b = JSON.parse(JSON.stringify(g.career.s)), odd = (x, y, at) => { if (JSON.stringify(x) === JSON.stringify(y)) return []; if (Array.isArray(x) && Array.isArray(y)) { const l = (q) => JSON.stringify(q.map((v) => JSON.stringify(v)).sort()); return l(x) === l(y) ? [] : [`${at}: ${JSON.stringify(x).slice(0, 90)} is ${JSON.stringify(y).slice(0, 90)}`]; } return x && y && typeof x === 'object' && typeof y === 'object' ? [...new Set([...Object.keys(x), ...Object.keys(y)])].flatMap((k) => odd(x[k], y[k], `${at}.${k}`)) : [`${at}: ${x} is ${y}`]; }; return { odd: odd({ ...a, n: 0 }, { ...b, n: 0 }, 'career').join(', '), sane: [a.purse, a.gems, a.sessions].every((x) => Number.isInteger(x) && x >= 0), save: JSON.stringify(a), at: window.__passed() }; }); if (t.odd) fault(`${where}: what is kept is not what the game has: ${t.odd.slice(0, 300)}`); if (!t.sane) fault(`${where}: a sum that is not a sum`); put('career.json', JSON.stringify({ save: t.save, at: t.at, rows, faults })); return t; };
/** How much is in memory, on the main page, with nothing left to throw away. */
const weighs = async () => { let heap = 0, nodes = 0; if (cdp) { await cdp.send('HeapProfiler.collectGarbage'); heap = (await cdp.send('Runtime.getHeapUsage')).usedSize; nodes = (await cdp.send('Memory.getDOMCounters')).nodes; } const r = await ev(() => { const i = window.gong.stage.r.info; return { geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, dom: document.querySelectorAll('*').length }; }); return { ...r, nodes, heap: Math.round(heap / 1048576) }; };

/** The game is opened, as the one who plays opens it. */
const open = async () => { await v.open(); await ev((hz) => { window.__hz = hz; }, HZ); await ev(inside); await run(0.5); await done('the first page', async () => ['home', 'create'].includes((await how()).page), 30); };
const home = async () => { await ev(() => { const g = window.gong; g.do('hub', '', g.ui.host); }); await run(1); };
/** Every page of the menus, at this point of the career: it opens, it has words in it, and none of them is a sum gone wrong. */
const PAGES = ['me', 'bag', 'combos', 'custom', 'career', 'division', 'cups', 'board', 'roster', 'life', 'map', 'rank', 'quick', 'multi', 'train', 'shop', 'prizes', 'options', 'controls', 'season'];
const pages = async (where) => {
  for (const a of PAGES) { const r = await ev(async (a) => { const g = window.gong; if (a === 'season' && !g.career.s.crowned && !g.career.s.season?.won) return null; g.do(a, a === 'division' ? undefined : '', g.ui.host); await window.__run(0.4); for (let i = 0; i < 200 && g.mode === 'loading'; i++) { await window.__w.turn(); await window.__run(0.1); } await window.__run(0.4); const t = document.querySelector('#ui').innerText; return { mode: g.mode, page: window.__w.page(), n: t.trim().length, bad: (t.match(/[^\n]*\b(?:undefined|NaN|null|Infinity|\[object)[^\n]*/) || [''])[0].slice(0, 120) }; }, a); if (!r) continue; if (r.mode !== 'menu' || !r.page || r.n < 20) fault(`${where}: the page ${a} does not open (${JSON.stringify(r)})`); if (r.bad) fault(`${where}: on the page ${a}: «${r.bad}»`); hears(`${where}, page ${a}`); }
  await home();
};
/** What a player does between one fight and the next. */
const between = async (n) => {
  const got = await ev(async () => {
    const g = window.gong, c = g.career, o = { claims: 0, bought: [], trained: 0 }; g.do('prizes', '', g.ui.host); await window.__run(0.6);
    for (let i = 0; i < 12; i++) { const k = c.claims().filter((x) => x.ok).length; if (!k) break; if (!window.__w.press('[data-a="claim"][data-v="all"]', 'button[data-a="claim"]')) { o.stuck = k; break; } await window.__run(1.2); o.claims += k - c.claims().filter((x) => x.ok).length; }
    const { GEAR } = await import('/web/src/career.js'), { ECO } = await import('/web/src/economy.js'); // the dearest piece that is better than what he wears, and the dearest move
    for (const slot of [...new Set(GEAR.map((x) => x.slot))]) { const l = GEAR.filter((x) => x.slot === slot && ECO.gear[x.id] && !c.hinder(x.id)).sort((a, b) => c.price(b.id).coins - c.price(a.id).coins)[0], now = GEAR.find((x) => x.id === c.s.gear[slot]); if (l && c.price(l.id).coins > ((now && ECO.gear[now.id]?.[0]) || 0) && c.price(l.id).coins < c.s.purse * 0.5 && c.buy(l.id)) o.bought.push(l.id); }
    const move = Object.keys(ECO.moves).filter((x) => !c.hinder(x)).sort((a, b) => c.price(b).coins - c.price(a).coins)[0]; if (move && c.price(move).coins < c.s.purse * 0.6 && c.buy(move)) o.bought.push(move);
    return o;
  }); if (got.stuck) fault(`before fight ${n}: ${got.stuck} rewards that cannot be taken`);
  const KINDS = await ev(async () => (await import('/web/src/games.js')).KINDS.filter((k) => (window.gong.career.top(k), true)));
  if (n % 6 === 2) { const k = KINDS[Math.floor(n / 6) % KINDS.length]; try { await drill(k); got.drill = k; } catch (e) { fault(`the exercise ${k}: ${e.message}`); } hears(`the exercise ${k}`); }
  got.trained = await ev(([l, n]) => { const c = window.gong.career; let k = 0; while (c.s.sessions > 0 && k < 20) { c.train({ kind: l[(n + k) % l.length], level: Math.min(1, c.top(l[(n + k) % l.length])), points: 900, score: 72, stars: 1 }); k++; } return k; }, [KINDS, n]); await home(); return got;
};
/** One exercise, from its page to its mark. */
const drill = async (k) => {
  await ev((k) => { const g = window.gong; g.do('train', '', g.ui.host); g.do('drill', k, g.ui.host); }, k); await done(`the page of ${k}`, async () => (await ev(() => !!window.__w.see('[data-a="drillGo"]') && window.gong.mode === 'menu')), 60); await press('[data-a="drillGo"]'); await done('the exercise', async () => (await how()).mode === 'drill', 60);
  for (let s = 0; (await how()).mode === 'drill'; s += 2) { if (s > 400) throw new Error('it never ends'); await run(2); } await done('its mark', async () => (await how()).mode === 'menu', 20); await run(1); const t = await ev(() => document.querySelector('#ui').innerText); if (/undefined|NaN/.test(t)) fault(`the mark of ${k}: ${t.slice(0, 200)}`);
};
/** From wherever he is to the ring, pressing only what is on the page. at: a stop to go to by the map; nothing: what the career offers. */
const goes = async (at = '') => {
  if (at) { await ev((at) => { const g = window.gong; g.do('mapAt', at, g.ui.host); }, at); await done('the map', async () => { const s = await how(); return s.mode === 'menu' && /atlas/.test(s.page); }); } const did = []; // the globe is loaded the first time, and that is not yet a fight
  for (let i = 0; i < 24; i++) { const s = await how(); if (['loading', 'intro', 'fight'].includes(s.mode)) break; did.push(await press('[data-a="known"]', '[data-a="heard"]', '[data-a="hubNew"]', '[data-a="fightBack"]', '.atlas [data-a="go"]', '.career .btn.red.big', '[data-a="seasonGo"]', '[data-a="seasonNew"]', '[data-a="career"]')); await run(1.2); await nap(60); }
  if (!['loading', 'intro', 'fight'].includes((await how()).mode)) throw new Error(`no way to a fight: ${did.join(' > ')} (${JSON.stringify(await how())}, ${await ev(() => document.querySelector('#ui').innerText.replace(/\s+/g, ' ').slice(0, 200))})`);
  await done('the ring', async () => { const s = await how(); return !s.loading && ['intro', 'fight', 'ko', 'corner'].includes(s.mode); }, 240);
};
/** A fight, from the entrance to the page of the result. skip: he does not watch the entrance. shut: the game is closed in the middle of it, and opened again. */
const fights = async (n, { skip = false, shut = false } = {}) => {
  let s = await how(), shot = !out, steps = 0, t = Date.now(), rose = 0, lifts = 0, last = -1, still = 0; const row = { n, stop: s.stop, step: s.step, foe: s.foe, arena: s.arena };
  if (skip && s.mode === 'intro') { await run(0.8); await G.tap(); }
  for (; ;) {
    s = await how(); if (s.mode === 'result') break; if (s.mode === 'dead') throw new Error('the game has stopped');
    if (s.p && ![s.p.hp, s.p.x, s.p.z, s.p.st, s.f.hp, s.f.x, s.f.z, ...(s.eye || [])].every(Number.isFinite)) throw new Error(`not a number: ${JSON.stringify(s)}`);
    if (s.p && s.phase === 'fight' && Math.max(...[s.p, s.f].flatMap((q) => [Math.abs(q.x), Math.abs(q.z)])) > 3.4) fault(`fight ${n}: somebody is out of the ring (${JSON.stringify([s.p, s.f])})`);
    if (s.mode === 'corner') { row.rounds = s.round; if (s.p.hp < 0.45 && (await ev(() => window.gong.career.s.purse > 2500)) && (await press('.lift'))) lifts++; await run(0.5); if (!(await press(s.p.hp < 0.5 ? '[data-a="corner"][data-v="ice"]' : '[data-a="corner"][data-v="grit"]', '[data-a="corner"]'))) throw new Error('the corner has no way back'); await run(0.5); continue; }
    if (s.mode === 'ko') { await run(3.2); const k = await press(rose ? '[data-a="koEnd"]' : '[data-a="koGems"]', '[data-a="koEnd"]'); if (/koGems/.test(k)) rose++; await run(1); if (steps++ > 1500) throw new Error('it never ends'); continue; }
    if (shut && s.mode === 'fight' && s.round === 1 && s.clock > 14) { shut = false; row.shut = true; const was = s; await open(); await goes(); if ((await how()).mode === 'fight' && (await ev(() => window.gong.paused))) await press('[data-a="resume"]'); s = await how(); if (s.foe !== was.foe || Math.abs(s.clock - was.clock) > 3 || Math.abs(s.f.hp - was.f.hp) > 0.02) fault(`fight ${n}: closed in the middle and opened again it is another one (${JSON.stringify([was, s])})`); continue; }
    if (!shot && s.mode === 'fight' && s.phase === 'fight' && !s.cine && s.gap < 1.5 && s.clock > 7) { shot = true; await run(1 / 60); await seen(p, file(`${String(n).padStart(3, '0')}.jpg`)).catch((e) => fault(`fight ${n}: no picture (${e.message.slice(0, 80)})`)); } // seen(): what WebKit photographs of a canvas drawn once is the drawing before, and here it was the fight before
    if (s.mode === 'fight' && s.clock === last) { if (++still > 40) throw new Error(`it stands still: ${JSON.stringify(s)}`); } else still = 0; last = s.clock;
    await run(1); if (steps++ > 1500) throw new Error('it never ends');
  }
  await run(0.6); const r = await ev(() => { const g = window.gong, r = g.bout.match.result, o = g.out || {}, t = document.querySelector('#ui').innerText; return { win: r.winner === 'p', how: r.how, round: r.round, time: Math.round(r.time), hp: Math.round((g.bout.match.p.hp / g.bout.match.p.max) * 100), purse: o.purse || 0, first: !!o.first, more: !!o.more, crown: o.legend ? 'legend' : o.world ? 'world' : o.crown ? 'crown' : '', bad: (t.match(/[^\n]*\b(?:undefined|NaN|Infinity|\[object)[^\n]*/) || [''])[0].slice(0, 120) }; }); if (r.bad) fault(`fight ${n}, on the page of the result: «${r.bad}»`);
  return Object.assign(row, r, { rose, lifts, s: Math.round((Date.now() - t) / 1000) });
};

let n = rows.length, since = 0, tries = {}, more = false, left = [];
try {
  await open(); if ((await how()).page === 'create') { await press('[data-a="born"]'); await run(1.5); await done('the lesson, or a way over it', async () => !!(await press('[data-a="lessonSkip"]')) || (await how()).page === 'home', 60); await run(1); } hears('the first day');
  for (; n < +most;) {
    if ((Date.now() - T0) / 1000 > SEC) { more = true; break; }
    const before = await purse(), goal = await ev(() => { const g = window.gong.career.goal; return g && (g.stop?.id || g.foe.id); });
    // First whoever is a dare and can be fought now: nobody has to, and the career never asks for it; one of more fights goes on until it is over. Then what the career offers; then the fights of the season.
    const dare = await ev(async (ids) => { const { stop, stopOpen } = await import('/web/src/world.js'), s = window.gong.career.s; if (s.cup?.step > 0 && stop(s.cup.id).kind === 'dare') return s.cup.id; return ids.find((id) => !s.won.includes(id) && stopOpen(s, stop(id)) && !(s.cup?.step > 0)) || ''; }, STOPS.filter((q) => q.kind === 'dare' && (tries[q.id] || 0) < 4 && (!tries[q.id] || n - tries[`${q.id}:at`] > 5)).map((q) => q.id));
    const at = dare || '', key = at || goal || 'season'; if (!goal && !dare) { left = [...STOPS.filter((q) => q.lv !== undefined).map((q) => q.id), ...FOES.map((f) => f.id)]; left = await ev((l) => { const s = window.gong.career.s; return l.filter((id) => !s.won.includes(id) && !s.beaten.includes(id)); }, left); if (rows.filter((x) => x.season).length >= 2 || (tries.season || 0) >= 5) break; }
    n++; let row; try { await goes(at); row = await fights(n, { skip: n % 2 === 0, shut: n === 11 || n === 47 }); } catch (e) { hears(`fight ${n} (${key})`); fault(`fight ${n} (${key}): ${e.message.slice(0, 500)}`); if (out) await p.screenshot({ path: file(`fail-${n}.jpg`), type: 'jpeg', timeout: 120000 }).catch(() => {}); if (faults.length > 25) throw new Error('too many faults: it stops here'); await open(); tries[key] = (tries[key] || 0) + 1; if (tries[key] > 3) throw new Error(`${key} breaks every time`); rows.push({ n, stop: key, broken: true }); continue; }
    row.key = key; if (key === 'season') row.season = true; hears(`fight ${n} (${key})`); tries[key] = (tries[key] || 0) + 1; tries[`${key}:at`] = n; if (row.win) { if (!row.more) delete tries[key]; } else if (tries[key] === HARD) fault(`${key} (${row.foe}) lost ${HARD} times`);
    await press('[data-a="after"]'); await run(2); for (let i = 0; i < 3 && (await press('[data-a="hubNew"]')); i++) await run(1.5); hears(`after fight ${n} (${key})`); await home(); const now = await purse(); if (now.fights !== before.fights + 1) fault(`fight ${n}: the book has ${now.fights} fights, and ${before.fights} before`); if (row.win && !row.more && row.first && !row.season && now.won !== before.won + 1) fault(`fight ${n}: won, and it is not written`);
    if (row.crown) await pages(`after the title of fight ${n}`); const did = await between(n); if (n % 4 === 1) await pages(`after fight ${n}`); hears(`between fight ${n} and the next`); row.w = await weighs(); row.purse5 = (await purse()).purse; rows.push(row);
    log(`${String(n).padStart(3)} ${key}${row.step || row.more ? ` ${row.step + 1}` : ''}, ${row.foe}, ${row.arena}: ${row.win ? 'won' : 'LOST'} ${row.how} r${row.round} ${row.time} s, ${row.hp}%${row.rose ? ', stood up' : ''}${row.lifts ? `, ${row.lifts} boosts` : ''}${row.shut ? ', closed and opened again' : ''}. ${now.purse} M ${now.gems} G${did.claims ? `, ${did.claims} rewards` : ''}${did.bought.length ? `, bought ${did.bought.join(' ')}` : ''}${did.drill ? `, ${did.drill}` : ''}. geo ${row.w.geo} tex ${row.w.tex} prog ${row.w.prog} dom ${row.w.dom}/${row.w.nodes} heap ${row.w.heap}. ${row.s} s`);
    await ev(() => { window.__more += 6 * 3600e3; }); await kept(`after fight ${n}`); // four fights a day
    if (++since >= CLOSES) { since = 0; const was = await kept('before closing'); await open(); const is = await kept('after opening again'), same = (t) => { const s = JSON.parse(t); return JSON.stringify([s.won, s.beaten, s.purse, s.gems, s.own, s.stats, s.rec, s.gear, s.sessions]); }; if (same(was.save) !== same(is.save)) fault(`after fight ${n}, closed and opened again: ${same(was.save)} is now ${same(is.save)}`); log('    closed and opened again'); }
  }
  if (!more) await pages('at the end');
} catch (e) { hears('at the end'); fault(e.message.slice(0, 900)); if (out) await p.screenshot({ path: file('fail-last.jpg'), type: 'jpeg', timeout: 120000 }).catch(() => {}); }
await kept('the last time').catch(() => {});

// ---- what comes of it ----------------------------------------------------------------------------------------------
const R = rows.filter((x) => !x.broken), won = R.filter((x) => x.win), all = STOPS.filter((q) => q.lv !== undefined).length + FOES.length, by = (f) => R.reduce((o, x) => { const k = f(x); o[k] = (o[k] || 0) + 1; return o; }, {});
/** Memory from the fifth fight after an opening to the last one before the next: what stays is put there once, what grows with every fight is a leak. */
const grows = (k) => { const l = []; for (let i = 0; i < R.length; i += CLOSES) { const q = R.slice(i, i + CLOSES).filter((x) => x.w); if (q.length > 12) l.push(`${q[5].w[k]} > ${q.at(-1).w[k]}`); } return l.join(', '); };
const s = await ev(() => { const s = window.gong.career.s; return { rec: s.rec, division: window.gong.career.at, purse: s.purse, gems: s.gems, own: s.own.length }; }).catch(() => ({}));
log(`\n${more ? 'NOT FINISHED YET: ' : ''}${R.length} fights, ${won.length} won, ${R.length - won.length} lost or drawn, ${new Set(won.filter((x) => !x.season && !x.more).map((x) => x.key)).size} of ${all} different ones won; ${left.length ? `still to win: ${left.join(' ')}` : more ? '' : 'nothing left to win'}`);
log(`how: ${JSON.stringify(by((x) => x.how))}, halls: ${Object.keys(by((x) => x.arena)).length}, opponents: ${Object.keys(by((x) => x.foe)).length}, stood up ${R.filter((x) => x.rose).length}, boosts ${R.reduce((q, x) => q + (x.lifts || 0), 0)}, record ${JSON.stringify(s.rec)}, ${s.purse} M, ${s.gems} G, ${s.own} pieces`);
log(`memory from the sixth fight to the last before closing: geometries ${grows('geo')}; textures ${grows('tex')}; programs ${grows('prog')}; elements ${grows('dom')}${cdp ? `; nodes ${grows('nodes')}; MB ${grows('heap')}` : ''}`);
log(`seconds for a fight: the first ten ${Math.round(R.slice(0, 10).reduce((q, x) => q + x.s, 0) / Math.min(10, R.length || 1))}, the last ten ${Math.round(R.slice(-10).reduce((q, x) => q + x.s, 0) / Math.min(10, R.length || 1))}. ${Math.round((Date.now() - T0) / 60000)} min`); log(`faults: ${faults.length}`); for (const t of faults) log(`  ${t}`);
await browser.close(); host.close(); process.exit(more ? 75 : faults.length ? 1 : 0);
