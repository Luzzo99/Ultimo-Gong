// The pictures for the page of Google Play, taken from the game itself: nothing is drawn over them and there is no phone around them. Sizes and limits are in store_rules.mjs, the career they show is store/career.json. It needs Playwright and nothing else:
//   node tools/store_shots.mjs store/play/img                        all of them (some minutes)
//   node tools/store_shots.mjs store/play/img phone 1 3              two of the phone
//   node tools/store_shots.mjs /some/folder phone ko tour            by name, also those that no list has: to choose
// Beside them, in versione.json, it writes from which version of the game each one was taken: run node tools/make_sw.mjs before, and ready.mjs says when they have grown old.
// An address before the folder (http://host:port/) takes the game from there; without it the tool serves web/ to itself and stops with the last picture. It ends with 1 if one of them would be refused.
// The browser, the clock of the page moved by hand and what can be done in it are in shoot.mjs, that film.mjs uses too: a computer without a graphics card needs a few seconds for a picture, and the same version gives nearly the same ones.
// Not to be shown: the shop online, prices in euro, gems for sale, the live fights and advertisements, unless the version that is published has them. The blood is off, as in the apps.
import fs from 'node:fs';
import path from 'node:path';
import { header, IMAGES, off, TAKEN, version } from './store_rules.mjs';
import { browse, far, nap, serve, stale, visit } from './shoot.mjs';

/** How each moment is reached. G: what the tool can do in the page, see visit() in shoot.mjs. save: what is different in the career. query: how the page is opened, see koVideo. hush: the words that were called out must be gone, and they go away with the true time, not with the one moved by hand. */
const ko = async (G) => { await G.fight('specchio'); await G.ring({ round: 3, time: 22, p: 0.1, f: 0.3 }); await G.ev(() => { const m = window.gong.bout.match; m.knockdown(m.p, { type: 'hook', side: 'L', power: 1 }, false); }); await G.until('the page after the count', () => window.gong.mode === 'ko' && !!document.querySelector('#ui .ko'), 30); await G.run(1.2); };
const SHOTS = {
  hook: { go: async (G) => { await G.fight('specchio'); await G.ring({ round: 2, time: 41, p: 0.78, f: 0.55, grit: 62 }); await G.punch('hook', 'L', 1.2); await G.run(0.06); } },
  finisher: { hush: true, go: async (G) => { await G.fight('specchio'); await G.ring({ round: 3, time: 18, p: 0.46, f: 0.2, grit: 100 }); await G.ev(() => { const m = window.gong.bout.match; m.stand(1.12, -1.2, 0, 1.57); m.f.stun = 1.4; m.special(); }); await G.until('the second blow', () => window.gong.bout.match.p.act?.next >= 2, 6, 1 / 60); } }, // from this place the camera sees both of them whole, and always in the same way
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
if (!url && stale()) { console.error(stale()); process.exit(1); }
const host = url ? null : await serve(), at = url || host.at, browser = await browse(); let bad = 0;
const over = async (code) => { await browser.close(); host?.close(); process.exit(code); };

/** From which version of the game this picture comes, written beside it. */
const sign = (file, v) => { const at = path.join(out, TAKEN); let l = {}; try { l = JSON.parse(fs.readFileSync(at, 'utf8')); } catch { /* the first one */ } l[path.relative(out, file).replaceAll('\\', '/')] = v; fs.writeFileSync(at, `${JSON.stringify(Object.fromEntries(Object.entries(l).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`); };
/** One picture, in a page of its own. */
async function take(k, id, file) {
  const K = KINDS[k], S = SHOTS[id], t = Date.now(), v = await visit(browser, at, { ...K, ...S, fail: (m) => { console.error(`${k} ${id}: ${m}`); over(1); } }), { G, p } = v;
  try {
    await v.open(); await S.go(G); for (let i = 0; S.hush && i < 60 && await G.ev(() => [...document.querySelectorAll('.pop, .shout, .sig')].some((e) => +getComputedStyle(e).opacity > 0.01)); i++) await nap(200); await nap(700); await G.run(1 / 60, true); fs.mkdirSync(path.dirname(file), { recursive: true }); await p.screenshot({ path: file, type: 'png', timeout: 240000 });
    const q = header(fs.readFileSync(file)), why = off(q, IMAGES[k]); if (why) bad++; sign(file, version(await G.ev(async () => (await fetch('src/version.js')).text()))); console.log(`${why ? 'NO  ' : 'ok  '}${path.relative(process.cwd(), file)}  ${id}, ${q.w}x${q.h}, ${Math.round(q.bytes / 1024)} KB, ${((Date.now() - t) / 1000).toFixed(1)} s${why ? `: ${why}` : ''}`);
  } catch (e) { bad++; console.error(`NO  ${k} ${id}: ${e.message.split('\n')[0]}`); } finally { await v.close(); }
}
for (const k of kind ? [kind] : Object.keys(KINDS)) for (const w of which.length ? which : KINDS[k].shots.map((_, i) => i + 1)) { const id = SHOTS[w] ? w : KINDS[k].shots[w - 1]; await take(k, id, path.join(out, k === 'feature' && !SHOTS[w] ? 'feature.png' : `${k}/${w}.png`)); }
await over(bad ? 1 : 0);
