// What is seen behind the pages of the menus: every page has its picture, a cut goes through the dark and comes back, the last wish wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
const { Director, PAGES, SCENES, REEL, DOWN, UP, near } = await import('../web/src/director.js');
const { SHOTS } = await import('../web/src/palace.js');

const DT = 1 / 60;
function made() {
  const log = [], d = new Director({ play: (s) => log.push(['play', s, d.fade]), land: (s, far) => log.push(['land', s, !!far]) });
  d.log = log; d.run = (sec, calm) => { const f = []; for (let i = 0; i < Math.round(sec / DT); i++) { d.step(DT, calm); f.push(d.fade); } return f; };
  d.show('title', true); d.run(1); log.length = 0; return d;
}
const played = (d) => d.log.filter((x) => x[0] === 'play').map((x) => x[1]), landed = (d) => d.log.filter((x) => x[0] === 'land').map((x) => x[1]);

test('every page has a shot and a scene that exist, and so has everything the main page shows by itself', () => {
  for (const [page, [shot, scene]] of Object.entries(PAGES)) { assert.ok(SHOTS[shot], `${page}: shot ${shot}`); assert.ok(SCENES[scene], `${page}: scene ${scene}`); }
  for (const [shot, scene, sec] of REEL) { assert.ok(SHOTS[shot], shot); assert.ok(SCENES[scene], scene); assert.ok(sec >= 6, 'nobody follows a picture that lasts less'); }
});
test('left alone, the main page always comes back to the player’s boxer, and shows all the scenes', () => {
  REEL.forEach(([shot], i) => { if (i % 2 === 0) assert.equal(shot, 'home'); else assert.notEqual(shot, 'home'); });
  for (const s of ['bag', 'rope', 'spar', 'corner', 'shadow', 'entrance']) assert.ok(REEL.some((r) => r[0] === s), s);
  assert.ok(REEL.filter((r) => r[0] === 'home').reduce((n, r) => n + r[2], 0) > REEL.reduce((n, r) => n + r[2], 0) / 2, 'most of the time he is the one in front');
});
test('a cut goes into the dark, changes there, and comes back: half a second at most, and never stays dark', () => {
  const d = made(); d.show('train'); const f = d.run(DOWN + UP + 0.05);
  assert.deepEqual(played(d), ['bag']); assert.deepEqual(landed(d), ['train']); assert.ok(d.log[0][2] < 0.05, 'the people change places where nobody sees them');
  assert.ok(Math.min(...f) < 0.02); assert.equal(f.at(-1), 1); assert.ok(DOWN + UP <= 0.5);
});
test('whoever taps fast gets the last page asked for, and nothing is built for the ones in between', () => {
  const d = made(); d.show('train'); d.run(0.05); d.show('shop'); d.run(0.03); d.show('rank'); d.run(1);
  assert.deepEqual(played(d), [PAGES.rank[1]]); assert.deepEqual(landed(d), [PAGES.rank[0]]); assert.equal(d.fade, 1); assert.equal(d.shot, PAGES.rank[0]);
  d.show('train'); d.run(DOWN + 0.1); d.show('home'); d.run(1); assert.equal(d.shot, 'home'); assert.equal(d.scene, 'camp'); assert.equal(d.fade, 1); // asked while the light comes back: it goes dark again
});
test('from one shot to a near one of the same scene the camera moves, and nobody starts again', () => {
  const d = made(), pairs = Object.values(PAGES).filter(([, s]) => s === 'camp').map(([n]) => n);
  d.show('home'); d.run(1); d.log.length = 0;
  for (const shot of pairs) { const from = d.shot; d.go(shot, 'camp'); d.run(1); assert.deepEqual(played(d), [], 'the scene goes on'); if (from !== shot) assert.equal(landed(d).length, near(SHOTS[from], SHOTS[shot]) ? 0 : 1, `${from} > ${shot}`); d.log.length = 0; }
});
test('coming from another place the hall comes out of the dark at once, with everybody in place', () => {
  const d = made(); d.clear(); d.show('home', true); assert.deepEqual(played(d), ['camp']); assert.equal(d.fade, 0); const f = d.run(UP + 0.05); assert.equal(f.at(-1), 1); for (let i = 1; i < f.length; i++) assert.ok(f[i] >= f[i - 1]);
});
test('the broadcast runs only on the main page, stops for the entry in hand, and not at all for whoever wants no movement', () => {
  const d = made(), total = REEL.reduce((n, r) => n + r[2], 0); d.show('home'); d.run(1); d.log.length = 0; d.run(total + 5);
  assert.deepEqual(landed(d).slice(0, REEL.length - 1), REEL.slice(1).map((r) => r[0]));
  d.log.length = 0; d.show('career'); d.run(total); assert.ok(landed(d).length <= 1);
  d.show('home'); d.run(1); d.log.length = 0; d.peek('train'); d.run(total); assert.deepEqual(landed(d), ['train']); d.peek('home'); d.run(1); assert.equal(d.shot, 'home');
  d.log.length = 0; d.run(total, true); assert.deepEqual(landed(d), []);
});

test('where no lens is wide enough the head stays in the picture, and the feet go', async () => {
  const { lens } = await import('../web/src/shot.js'), S = { at: [0, 1.3, 2.6], to: [0, 1.2, 0], tall: 1.28, wide: 0.9, most: 74 };
  const top = (free) => { const L = lens(S, free, 0.46), d = Math.hypot(2.6, 0.1), half = Math.tan((L.fov * Math.PI) / 360) * d; return 0.5 - L.y / 2 - (S.tall / 2) / (2 * half); }; // where the head comes, from the top of the screen
  for (const free of [[0, 0.06, 1, 0.42], [0, 0.19, 1, 0.39], [0, 0.3, 1, 0.42]]) assert.ok(top(free) >= free[1] - 0.005, `${free}: ${top(free).toFixed(3)}`);
});

test('the page of the career lying down: he is not a small figure under a truss beside the head and shoulders of the other one', async () => {
  // The window that the page leaves free, as measured in the browser: 86 pixels of 390. His head was 27 pixels tall, with half of the window for the ceiling.
  const { lens } = await import('../web/src/shot.js'), { shotFor } = await import('../web/src/palace.js'), HEAD = [-0.26, 1.68, -10.44];
  for (const [W, H, box] of [[844, 390, [0, 136, 304, 222]], [740, 360, [0, 136, 266, 211]], [667, 375, [0, 136, 240, 214]], [390, 844, [0, 105, 195, 319]]]) {
    const S = shotFor('career', W / H), L = lens(S, [box[0] / W, box[1] / H, box[2] / W, box[3] / H], W / H), t = Math.tan((L.fov * Math.PI) / 360), F = S.to.map((v, i) => v - S.at[i]), D = Math.hypot(F[0], F[2]), tilt = Math.atan2(F[1], D), d = ((HEAD[0] - S.at[0]) * F[0] + (HEAD[2] - S.at[2]) * F[2]) / D;
    const y = (h) => H * (0.5 - L.y / 2 - Math.tan(Math.atan2(h - S.at[1], d) - tilt) / t / 2), hair = y(HEAD[1] + 0.16), chin = y(HEAD[1] - 0.17); assert.ok(hair > box[1] - 1 && chin < box[3], `${W}x${H}: ${hair.toFixed(0)}-${chin.toFixed(0)} in ${box[1]}-${box[3]}`); assert.ok(chin - hair > 34, `${W}x${H}: his head is ${(chin - hair).toFixed(0)} pixels tall`);
  }
});
