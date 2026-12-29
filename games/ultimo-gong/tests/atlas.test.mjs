// The globe: sums on a ball, the lands, and the towns that stand on them. Run: node --test tests/atlas.test.mjs
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { bearing, dir, facing, gap, seat, way } = await import('../web/src/atlasmath.js'), { lands } = await import('../web/assets/world.js');
const L = Object.fromEntries(Object.entries(lands()).map(([z, l]) => [z, l.map((r) => r.map((c) => c.map(([lon, lat]) => [lat, lon])))])); // here [lat, lon], like the towns
const { STOPS, TOUR, zone } = await import('../web/src/world.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), ROME = [41.9, 12.5], TOKYO = [35.7, 139.7], LIMA = [-12, -77];
/** Is a place inside a land, lakes excluded? Rings are [lat, lon]. */
const inside = (rings, [lat, lon]) => { let n = 0; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if (a > lat !== c > lat && lon < ((d - b) * (lat - a)) / (c - a) + b) n++; } return n % 2 === 1; };
/** Degrees from the nearest corner of a coast. */
const shore = (rings, p) => Math.min(...rings.flat().map((q) => gap(p, q)));

test('north is up, Greenwich in front, east on the right; distances are those of a globe', () => {
  near(dir(90, 0).y, 1); near(dir(0, 0).z, 1); near(dir(0, 90).x, 1); near(gap(ROME, ROME), 0, 1e-5); near(gap([0, 0], [0, 180]), 180); near(gap(ROME, TOKYO) * 111.19, 9860, 60);
});
test('a road starts and ends where it must, is the shortest, and crosses the date line without going around the world', () => {
  for (const [a, b] of [[ROME, TOKYO], [LIMA, TOKYO], [ROME, LIMA]]) {
    const f = way(a, b); near(f(0).lat, a[0], 1e-4); near(f(0).lon, a[1], 1e-4); near(f(1).lat, b[0], 1e-4); near(f(1).lon, b[1], 1e-4); near(f.len, gap(a, b), 1e-4);
    let sum = 0; for (let i = 0; i < 40; i++) { const p = f(i / 40), q = f((i + 1) / 40); sum += gap([p.lat, p.lon], [q.lat, q.lon]); } near(sum, f.len, 0.01);
  }
  const still = way(ROME, ROME)(0.5); assert.ok(Number.isFinite(still.lat) && Number.isFinite(still.lon), 'a journey to the same town');
  near(bearing([0, 0], [10, 0]), 0, 0.01); near(bearing([0, 0], [0, 10]), 90, 0.01); assert.ok(bearing(ROME, TOKYO) > 20 && bearing(ROME, TOKYO) < 60, 'to Japan by the north');
});
test('a town behind the edge is not shown; the whole ball fits, and a near view leans over', () => {
  const eye = dir(...ROME).multiplyScalar(4); assert.equal(facing(dir(...ROME), eye), 1); assert.equal(facing(dir(-ROME[0], ROME[1] - 180), eye), 0);
  for (const share of [0.4, 0.7, 1]) { const all = seat(180, share, 40), one = seat(14, share, 40); assert.ok(Math.asin(1 / all.far) < Math.atan(Math.tan(20 * Math.PI / 180) * share), 'the whole ball fits'); assert.ok(one.far < all.far && one.far > 1); assert.ok(one.tilt > 25 && all.tilt === 0); }
});
test('the lands are whole: every zone has some, every ring is closed ground, nothing is out of the map', () => {
  assert.deepEqual(Object.keys(L).sort(), [...TOUR.map((z) => z.id), 'ghiaccio'].sort());
  for (const [z, l] of Object.entries(L)) { assert.ok(l.length, z); for (const rings of l) for (const r of rings) { assert.ok(r.length >= 3, z); for (const [lat, lon] of r) assert.ok(Math.abs(lat) <= 90.01 && lon >= -200 && lon <= 200, `${z} ${lat} ${lon}`); } }
});
test('every town stands on the land of its own zone, or on its coast', () => {
  // The champions of the weights live all over the world: each of them in the lands of one of the zones.
  const HOME = { 'mo-title': 'italia', 'mo-cup': 'europa', 'mo-leggeri': 'asia', 'mo-welter': 'asia', 'mo-medi': 'resto', 'mo-mediomassimi': 'europa', 'mo-massimi': 'resto', 'le-difesa1': 'europa', 'le-campana': 'resto', 'le-difesa2': 'resto', 'le-baleniere': 'resto', 'le-difesa3': 'italia', 'le-monsone': 'asia', 'le-difesa4': 'europa', 'le-difesa5': 'resto', 'le-ultimo': 'italia' };
  for (const p of STOPS) { const z = p.zone === 'mondo' ? HOME[p.id] : p.zone, ok = L[z].some((rings) => inside(rings, p.at)), d = Math.min(...L[z].map((rings) => shore(rings, p.at))); assert.ok(ok || d < 0.9, `${p.city} is ${d.toFixed(2)} degrees from ${z}`); }
});
test('the view of a zone holds all its towns', () => {
  for (const z of TOUR) { const [lat, lon, deg] = zone(z.id).view; for (const p of z.stops) { const d = gap([lat, lon], p.at); assert.ok(p.far ? d > deg : d < deg * 0.7, `${p.city}: ${d.toFixed(1)} of ${deg}`); } }
  assert.deepEqual(STOPS.filter((p) => p.far).map((p) => p.city), ['Auckland'], 'one town only is too far to be seen with the rest of its zone');
});

test('the map of a zone on the narrowest phone: no pin over another one nor under a name, and the globe goes where that has been measured', async () => {
  // On 320 by 568 the finger met Rome in place of Porto Cenere and of Turin, and in Mexico two pins were nearly one.
  const THREE = await import('three'), { Globe } = await import('../web/src/globe.js'), { Atlas } = await import('../web/src/atlas.js'), near = []; let n = 0;
  for (const [W, H, h] of [[320, 568, 203], [360, 640, 236], [360, 740, 281], [375, 667, 248], [390, 844, 281]]) for (const z of TOUR) { // h: how much of the globe the page leaves free, as in the browser
    const g = Object.create(Globe.prototype), went = [], a = Object.create(Atlas.prototype); Object.assign(g, { stage: { w: W, h: H }, eye: { cam: new THREE.PerspectiveCamera(30, W / H, 0.02, 40) }, light: new THREE.Vector3(), back: { material: { uniforms: { uAt: { value: { set() {} } }, uAsp: {} } } }, at: { lat: 0, lon: 0, deg: 100 }, free: { x: 0, y: 52, w: W, h }, goto: (...x) => went.push(x), line() {} });
    Object.assign(a, { globe: g, stop: '', zone: z.id, layout() {} }); const town = new Map(); for (const p of z.stops) if (!town.has(p.city)) town.set(p.city, { city: p.city, at: p.at, far: !!p.far });
    const all = [...town.values()], there = all.filter((t) => !t.far), side = a.sides(z, all), v = g.fit(z.view, there.map((t) => t.at)), L = side.near ? 23 : 28; n += there.length; // L: from the point of a pin to the middle of its head
    const heads = there.map((t, i) => { const turn = Number(/--a:(-?[\d.]+)rad/.exec(side[t.city].css)?.[1] || 0), q = v.spots[i]; assert.ok(q.x > 20 && q.x < W - 20 && q.y > g.free.y + 50 && q.y < g.free.y + g.free.h, `${W} ${t.city} is in the window: ${q.x.toFixed(0)}, ${q.y.toFixed(0)}`); return { city: t.city, x: q.x + Math.sin(turn) * L, y: q.y - Math.cos(turn) * L }; });
    heads.forEach((p, i) => heads.slice(0, i).forEach((q) => { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < 26) near.push(`${W}, ${h}: ${p.city} and ${q.city}: ${d.toFixed(1)} px`); }));
    const r = side.near ? 17 : 22, name = there.map((t, i) => { const { side: s, css } = side[t.city], w = t.city.length * 7 + 10, { x, y } = heads[i], k = Number(/--s:(-?[\d.]+)px/.exec(css)?.[1] || 0), q = v.spots[i]; return s === 'l' ? [x - r - 8 - w, y - 11, x - r - 6, y + 11] : s === 'd' ? [q.x - w / 2 + k, q.y + 4, q.x + w / 2 + k, q.y + 25] : s === 'u' ? [x - w / 2 + k, y - r - 23, x + w / 2 + k, y - r - 3] : [x + r + 6, y - 11, x + r + 8 + w, y + 11]; });
    const on = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    name.forEach((b, i) => { heads.forEach((p, j) => { const k = i !== j && on(b, [p.x - r, p.y - r, p.x + r, p.y + r]) / (4 * r * r); if (k > 0.25) near.push(`${W}, ${h}: ${heads[i].city} is written over the pin of ${p.city}, ${(k * 100).toFixed(0)}%`); }); name.slice(0, i).forEach((c, j) => { if (on(b, c) > 110) near.push(`${W}, ${h}: ${heads[i].city} and ${heads[j].city} are written on each other`); }); }); // (110: a corner, as much as a letter)
    const B = Object.create(Atlas.prototype); Object.assign(B, { globe: g, stop: '', zone: z.id, layout() {}, paint() {}, view: () => z.view, app: { career: { s: { at: z.id } } } }); Object.defineProperty(B, 's', { value: { at: z.id } }); B.look(); assert.deepEqual(went.at(-1).slice(0, 3).map((x) => +x.toFixed(6)), [v.lat, v.lon, v.deg].map((x) => +x.toFixed(6)), `${z.id}: it looks from there`);
  }
  assert.ok(n > 200, `${n} towns`); assert.deepEqual(near, []);
  // The room for the globe is measured with the page where it will stand, not where it is while it comes in from below.
  const seen = [], el = (x, y, w, h, up) => ({ offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h, getBoundingClientRect: () => ({ left: x, top: y + up, right: x + w, bottom: y + up + h, width: w, height: h }) });
  for (const [page, head, W, H] of [[el(0, 256, 320, 312, 24), el(0, 12, 320, 46, 0), 320, 568], [el(456, 0, 388, 390, 24), el(0, 12, 446, 46, 0), 844, 390]]) { const m = Object.create(Atlas.prototype); Object.assign(m, { globe: { stage: { w: W, h: H }, window: (...x) => seen.push(x) }, app: { ui: { root: { querySelector: () => ({ ...el(0, 0, W, H, 0), querySelector: (s) => (s === '.folio' ? page : head) }) } } } }); m.layout(); }
  assert.deepEqual(seen, [[0, 52, 320, 204], [0, 38, 456, 352]]);
  // The page of one town: its pin, with the name over it, is in the middle of the little room there is, clear of the heading.
  const o = Object.create(Globe.prototype); Object.assign(o, { stage: { w: 320, h: 568 }, eye: { cam: new THREE.PerspectiveCamera(30, 320 / 568, 0.02, 40) }, light: new THREE.Vector3(), back: { material: { uniforms: { uAt: { value: { set() {} } }, uAsp: {} } } }, at: { lat: 0, lon: 0, deg: 100 }, free: { x: 0, y: 52, w: 320, h: 118 } });
  for (const z of TOUR) for (const p of z.stops) { const q = o.fit(Object.assign(Object.create(Atlas.prototype), { globe: o, stop: p.id }).view(z), [p.at], 1).spots[0]; if (z.id === 'mondo') continue; assert.ok(q.y - 73 > 58 && q.y < 52 + 118, `${p.city}: ${(q.y - 73).toFixed(0)} to ${q.y.toFixed(0)}`); }
});

test('the word above «livello» is the one of the man who will be met: after twenty wins abroad it is no longer the one of the stop on paper, and nobody harder has a softer word', async () => {
  const { Atlas } = await import('../web/src/atlas.js'), { Career } = await import('../web/src/career.js'), { T } = await import('../web/src/text.js'), { FOES } = await import('../web/src/roster.js'), { card, levelOf, own, stage } = await import('../web/src/world.js'), W = T.map.lv, all = STOPS.filter((p) => p.lv !== undefined && !['it-bout', 'it-title'].includes(p.id)).sort((a, b) => a.lv - b.lv);
  /** The level at which this man has been dealt, read from himself: how fast he is grows with it by the same step for each level. */
  const level = (p, f) => { const [id, at] = p.field ? p.field[0] : [p.foe, p.lv], F = FOE(id); return own(F) + (f.speed - F.speed) / 0.012 - (at - p.lv); }, { foe: FOE } = await import('../web/src/roster.js');
  const seen = (won) => { const c = new Career({ read: () => ({ v: 2, id: 'p_nino', name: 'Nino', beaten: FOES.map((f) => f.id), belt: true, fights: 9 + won, won: all.filter((p) => p.kind !== 'dare').slice(0, won).map((p) => p.id) }), write() {} }), a = new Atlas({ career: c }); return all.map((p) => { const k = W.findIndex((w) => a.page(p)[0].includes(`<b>${w}</b>${T.map.hard}`)); assert.ok(k >= 0, p.id); return { p, k, lv: levelOf(c.s, p), man: level(p, card(p, 0, levelOf(c.s, p)).foe), c }; }); };
  for (const won of [0, 5, 20, 38]) { const L = seen(won).sort((a, b) => a.lv - b.lv); assert.equal(L[0].c.s.won.length, won); for (let i = 1; i < L.length; i++) assert.ok(L[i].k >= L[i - 1].k, `${won} wins: ${L[i].p.id} at ${L[i].lv.toFixed(1)} is ${W[L[i].k]}, ${L[i - 1].p.id} at ${L[i - 1].lv.toFixed(1)} is ${W[L[i - 1].k]}`); for (const x of L) assert.ok(Math.abs(x.man - x.lv) < 0.5, `${x.p.id}: dealt at ${x.man.toFixed(1)}, ${x.lv.toFixed(1)}`); }
  const now = seen(20), low = now.filter((x) => x.p.lv < 7); assert.ok(low.length > 9 && stage(now[0].c.s) > 9.5); for (const x of low) assert.equal(W[x.k], 'Durissimo', x.p.id); assert.ok(seen(0).some((x) => W[x.k] === 'Tosto') && seen(0).some((x) => W[x.k] === 'Leggenda') && seen(38).every((x) => W[x.k] === 'Leggenda'), 'the scale is as long as the career');
});
