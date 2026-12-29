// How much each level of the picture asks the graphics card to hold, in each kind of scene, without a browser: the scenes are the ones of the game, on a page and on a card that do nothing (tests/card.mjs). Three seconds for a level.
//   node tools/card_weight.mjs [alta|auto|uno|leggera|due|minima …] [--list]     uno, due: what is drawn after one fall and after two (web/src/falls.js); --list: the heaviest things of each scene as well
// A phone keeps the same memory for the card and for everything else: this is the part that grows with the quality of the picture. How long a picture takes is another matter, and needs a card (tests/falls.mjs).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { held, screen, Sheet } from '../tests/card.mjs';
import { plan } from '../web/src/falls.js';

export const LEVELS = { alta: [2], auto: [0], uno: [0, { step: 1 }], leggera: [1], due: [0, { step: 2 }], minima: [0, { step: 3 }] };
const MB = (x) => Math.round(x / 104857.6) / 10, sum = (m) => [...m.values()].reduce((s, r) => s + (r.b || 0), 0);

/** What the card holds in the menu, on the map, in a fight and at the bag, one after the other as in the game. Only once in a process: what the scenes share is made for the first level that asks for it. see(scene, stage): called while each is on the screen. */
export async function weigh(level, see = () => {}) {
  Object.assign(screen, { w: 390, h: 844 }); globalThis.devicePixelRatio = 3; const src = (f) => import(`../web/src/${f}.js`), nil = () => {}, { small, ...how } = plan(...LEVELS[level]);
  const [{ Stage, reveal }, { loadMasks }, { Cast }, { Lobby }, { Career }, { Arena }, { Bout }, { foe }, { Gym }, { Globe }] = await Promise.all(['stage', 'skin', 'cast', 'lobby', 'career', 'arena', 'bout', 'roster', 'gym', 'globe'].map(src)); await loadMasks(undefined, small);
  const stage = new Stage(new Sheet(), { ...how, memo: null, rate: 0 }), player = new Career(undefined, {}).player(), cast = new Cast(stage), set = { blood: true, shake: 1, aid: 1, flash: true, calm: false, cam: 0, camTurn: 0, camZoom: 0, camRise: 0, camSide: 0, camLive: true }, out = {}; cast.player(player); globalThis.gong = { stage };
  const tell = (scene, w) => {
    w.update(0.05); w.render(); w.render(); const P = stage.r.properties, of = (list) => list.reduce((s, t) => s + (held.tex.get(P.get(t).__webglTexture)?.b || 0), 0), targets = of(stage.rt.map((t) => t.texture)) + sum(held.rb), M = w.arena?.key?.shadow?.map, shadows = M ? of([M.texture, M.depthTexture].filter(Boolean)) : 0, textures = sum(held.tex) - of(stage.rt.map((t) => t.texture)) - shadows;
    out[scene] = { textures: MB(textures), targets: MB(targets), shadows: MB(shadows), shapes: MB(sum(held.buf)), all: MB(textures + targets + shadows + sum(held.buf)), programs: held.programs, calls: stage.r.info.render.calls }; see(scene, stage);
  };
  const L = new Lobby(stage, cast, { sound: null, set, on: nil }); L.enter(); L.player(player); L.show('home', { cut: true }); { const back = L.warm(); L.render(); back(); } tell('menu', L); L.leave();
  const g = new Globe(stage); g.enter(); g.window(0, 60, 390, 400); tell('map', g); g.leave();
  const arena = new Arena('porto', stage); arena.lights(1); const b = new Bout({ stage, arena, player, foe: foe('metronomo'), set, seed: 5, ease: 0, second: cast.C, on: nil }); b.intro(() => b.fight()); { const back = reveal(b.scene); b.render(); back(); } b.skip?.(); tell('fight', b); b.dispose();
  const Y = new Gym(stage, cast, { sound: null, set, on: nil }); Y.player(player); Y.enter(); Y.start('bag', { level: 1, seed: 3, player }); tell('gym', Y); Y.leave();
  L.enter(); L.show('home', { cut: true }); tell('menu again', L); return out;
}
/** The same in a process of its own. */
export const weighed = (level) => JSON.parse(spawnSync(process.execPath, [fileURLToPath(import.meta.url), level, '--json'], { encoding: 'utf8', maxBuffer: 1e8 }).stdout);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), want = args.filter((a) => LEVELS[a]);
  if (args.includes('--json')) { console.log(JSON.stringify(await weigh(want[0]))); process.exit(0); }
  if (args.includes('--list') && want.length === 1) { await weigh(want[0], (scene) => console.log(`${scene}\n${[...held.tex.values(), ...held.rb.values()].sort((a, b) => b.b - a.b).slice(0, 25).map((r) => `  ${String(MB(r.b)).padStart(5)} MB  ${r.w}x${r.h}${r.d ? `x${r.d}` : ''} ${r.kind}${r.s ? `, ${r.s} samples` : ''}`).join('\n')}`)); process.exit(0); }
  console.log('level    scene       textures  targets  shadows   shapes      all  programs  orders'); for (const l of want.length ? want : Object.keys(LEVELS)) for (const [k, r] of Object.entries(weighed(l))) console.log(`${l.padEnd(8)} ${k.padEnd(10)} ${[r.textures, r.targets, r.shadows, r.shapes, r.all].map((x) => x.toFixed(1).padStart(8)).join(' ')} ${String(r.programs).padStart(9)} ${String(r.calls).padStart(7)}`);
}
