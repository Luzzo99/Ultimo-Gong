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
  const HOME = { 'mo-title': 'italia', 'mo-leggeri': 'asia', 'mo-welter': 'asia', 'mo-medi': 'resto', 'mo-mediomassimi': 'europa', 'mo-massimi': 'resto', 'le-difesa1': 'europa', 'le-campana': 'resto', 'le-difesa2': 'resto', 'le-baleniere': 'resto', 'le-difesa3': 'italia', 'le-monsone': 'asia', 'le-difesa4': 'europa', 'le-difesa5': 'resto', 'le-ultimo': 'italia' };
  for (const p of STOPS) { const z = p.zone === 'mondo' ? HOME[p.id] : p.zone, ok = L[z].some((rings) => inside(rings, p.at)), d = Math.min(...L[z].map((rings) => shore(rings, p.at))); assert.ok(ok || d < 0.9, `${p.city} is ${d.toFixed(2)} degrees from ${z}`); }
});
test('the view of a zone holds all its towns', () => {
  for (const z of TOUR) { const [lat, lon, deg] = zone(z.id).view; for (const p of z.stops) { const d = gap([lat, lon], p.at); assert.ok(p.far ? d > deg : d < deg * 0.7, `${p.city}: ${d.toFixed(1)} of ${deg}`); } }
  assert.deepEqual(STOPS.filter((p) => p.far).map((p) => p.city), ['Auckland'], 'one town only is too far to be seen with the rest of its zone');
});
