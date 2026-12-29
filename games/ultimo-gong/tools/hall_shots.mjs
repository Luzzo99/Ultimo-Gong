// The photographs of the halls that the Vetrina sells (web/assets/halls): the game itself, seen from over a corner of the ring, with two boxers in it and none of its writing. To be taken again when the boxers, the halls or their light change; it needs Playwright and nothing else:
//   node tools/hall_shots.mjs                          all of them, in their place; then node tools/make_sw.mjs
//   node tools/hall_shots.mjs /some/folder nottedoro   one of them, somewhere else, to look at it first
// The browser, the career and the clock of the page moved by hand are in shoot.mjs: the same version gives nearly the same pictures. It ends with 1 if one of them has not come.
import fs from 'node:fs';
import path from 'node:path';
import { browse, serve, stale, visit, WEB } from './shoot.mjs';
import { WARES } from '../web/src/wares.js';

/** at, to: where the camera is and what it looks at, in metres from the middle of the ring; yaw: which way the two of them stand, so that from there one sees both. */
const FROM = { alba: { at: [3.3, 2.15, 4.1], to: [-0.1, 1.2, -0.6], yaw: -0.78 }, nottedoro: { at: [-3.4, 2.15, 4.1], to: [0.1, 1.2, -0.6], yaw: 0.78 } };
const SIZE = [960, 600], halls = WARES.filter((w) => w.kind === 'arena').map((w) => w.ref), args = process.argv.slice(2), out = args[0] || path.join(WEB, 'assets/halls'), which = args[1] ? args.slice(1) : halls;
if (which.some((h) => !halls.includes(h) || !FROM[h])) { console.error(`hall_shots.mjs [folder [${halls.join('|')} …]]`); process.exit(1); } if (stale()) { console.error(stale()); process.exit(1); }

const host = await serve(), browser = await browse(); let bad = 0; fs.mkdirSync(out, { recursive: true });
for (const hall of which) {
  const v = await visit(browser, host.at, { view: SIZE, scale: 2, fail: (m) => { bad++; console.error(`${hall}: ${m}`); } }), { G } = v, t = Date.now();
  try {
    // Nobody fights in these halls before having bought them, so for this page every fight of the career is there.
    await v.open(); await G.ev(async (h) => { const { ARENAS } = await import(new URL('src/arena.js', document.baseURI).href), A = ARENAS[h]; for (const k of Object.keys(ARENAS)) if (!ARENAS[k].gym) ARENAS[k] = A; }, hall);
    await G.fight('specchio'); await G.ring({ round: 1, time: 50, p: 1, f: 1 }); await G.ev((yaw) => { const m = window.gong.bout.match; window.__hp = m.f.hp; m.stand(1.34, 0, 0, yaw); m.punch('straight', 'R'); }, FROM[hall].yaw); await G.until('the punch', () => window.gong.bout.match.f.hp < window.__hp, 3, 1 / 60);
    const data = await G.ev(async ([{ at, to }, [w, h]]) => {
      const g = window.gong, b = g.bout, c = b.eye.cam, L = b.arena.boards; for (const i of L ? [0, 1] : []) L.draw(i, (q) => L.title(q)); // the name of the hall on its screens, and not of who is fighting
      b.arena.clear(0); c.position.set(...at); c.lookAt(...to); c.fov = 44; c.updateProjectionMatrix(); c.updateMatrixWorld(true); window.__see = true; try { g.world.render(); } finally { window.__see = false; }
      const s = document.createElement('canvas'); s.width = w; s.height = h; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(g.stage.canvas, 0, 0, w, h); return s.toDataURL('image/webp', 0.86);
    }, [FROM[hall], SIZE]);
    if (!data.startsWith('data:image/webp;base64,')) throw new Error('this browser does not write webp'); const b = Buffer.from(data.split(',')[1], 'base64'), file = path.join(out, `${hall}.webp`); fs.writeFileSync(file, b); console.log(`ok  ${path.relative(process.cwd(), file)}  ${SIZE.join('x')}, ${Math.round(b.length / 1024)} KB, ${((Date.now() - t) / 1000).toFixed(1)} s`);
  } catch (e) { bad++; console.error(`NO  ${hall}: ${e.message.split('\n')[0]}`); } finally { await v.close(); }
}
await browser.close(); host.close(); process.exit(bad ? 1 : 0);
