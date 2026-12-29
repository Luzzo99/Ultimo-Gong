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

test('the map: how many things wait in a town is never read on another town, the title of the page covers no pin and no name, and with one town open none is left in a heap', async () => {
  // The 7 of Porto Cenere stood on the head of Venice; lying, Milan was written under the title «ITALIA»; with a town open the near ones lay one on the other, half cut by the page.
  const THREE = await import('three'), { Globe } = await import('../web/src/globe.js'), { Atlas } = await import('../web/src/atlas.js'), bad = []; let n = 0;
  const on = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), num = (css, k) => Number(new RegExp(`--${k}:(-?[\\d.]+)`).exec(css)?.[1] || 0);
  for (const [W, H, y, w, h, title, one] of [[320, 568, 52, 320, 203, 200, 118], [360, 640, 52, 360, 236, 220, 160], [390, 844, 52, 390, 281, 230, 210], [568, 320, 38, 307, 282, 190, 282], [844, 390, 38, 456, 352, 220, 352]]) for (const z of TOUR) { // the free part of the page with a zone and with one town open, and where the title ends, as in the browser
    const g = Object.create(Globe.prototype); Object.assign(g, { stage: { w: W, h: H }, eye: { cam: new THREE.PerspectiveCamera(30, W / H, 0.02, 40) }, light: new THREE.Vector3(), back: { material: { uniforms: { uAt: { value: { set() {} } }, uAsp: {} } } }, at: { lat: 0, lon: 0, deg: 100 }, free: { x: 0, y, w, h }, goto() {}, line() {} });
    const town = new Map(); for (const p of z.stops) { if (!town.has(p.city)) town.set(p.city, { city: p.city, at: p.at, far: !!p.far, n: 0, ids: [] }); const t = town.get(p.city); t.n++; t.ids.push(p.id); }
    const all = [...town.values()], page = (stop, roof) => Object.assign(Object.create(Atlas.prototype), { globe: g, stop, zone: z.id, roof, layout() {} }), roof = [0, 0, title, 60], a = page('', roof), side = a.sides(z, all), there = all.filter((t) => !t.far), v = g.fit(z.view, there.map((t) => t.at)), L = side.near ? 23 : 28, r = side.near ? 17 : 22, k = side.near ? 13 : 18, up = side.near ? 13 : 16, m = side.near ? 9 : 10;
    const Q = there.map((t, i) => { const q = v.spots[i], { css, side: s } = side[t.city], turn = num(css, 'a'), x = q.x + Math.sin(turn) * L, yy = q.y - Math.cos(turn) * L, long = t.city.length * 7 + 10, by = num(css, 's'), bx = x + k + num(css, 'ux'), b = yy - up + num(css, 'uy'); n++; return { ...t, head: [x - r, yy - r, x + r, yy + r], mark: [bx - m, b - m, bx + m, b + m], name: s === 'l' ? [x - r - 8 - long, yy - 11, x - r - 6, yy + 11] : s === 'd' ? [q.x - long / 2 + by, q.y + 4, q.x + long / 2 + by, q.y + 25] : s === 'u' ? [x - long / 2 + by, yy - r - 23, x + long / 2 + by, yy - r - 3] : [x + r + 6, yy - 11, x + r + 8 + long, yy + 11] }; });
    for (const p of Q) { for (const o of Q) if (o !== p && p.n > 1) for (const [what, box] of [['pin', o.head], ['name', o.name]]) if (on(p.mark, box) > m * m) bad.push(`${W}: the ${p.n} of ${p.city} on the ${what} of ${o.city}`); if (on(p.head, roof) > r * r * 0.4) bad.push(`${W}: ${p.city} under the title`); if (on(p.name, roof) > 60) bad.push(`${W}: the name of ${p.city} under the title`); }
    g.free.h = one; for (const p of z.stops) { const b = page(p.id, [0, 0, 60, 60]), s = b.sides(z, all.map((t) => ({ ...t, on: t.ids.includes(p.id) }))), q = g.fit(b.view(z), all.map((t) => t.at), 1).spots, l = s.near ? 23 : 28, seen = all.map((t, i) => ({ ...t, hid: s[t.city].hid, x: q[i].x + Math.sin(num(s[t.city].css, 'a')) * l, y: q[i].y - Math.cos(num(s[t.city].css, 'a')) * l })).filter((t) => !t.hid && t.y > y && t.y < y + one && t.x > 0 && t.x < w); assert.ok(!s[p.city].hid, `${p.city}, the one that is open, is always there`); seen.forEach((t, i) => seen.slice(0, i).forEach((o) => { if (Math.hypot(o.x - t.x, o.y - t.y) < (s.near ? 34 : 44) - 8) bad.push(`${W}, ${p.city} open: ${t.city} on ${o.city}`); })); }
  }
  assert.ok(n > 200, `${n} towns`); assert.deepEqual(bad, []);
  const css = (await import('node:fs')).readFileSync(new URL('../web/css/style.css', import.meta.url), 'utf8'); assert.match(css, /\.pin u \{[^}]*translate: var\(--ux, 0px\) var\(--uy, 0px\)/); assert.match(css, /\.pins \.hid \{ display: none/); // what the page does with these numbers
});

test('the whole globe: the board of every zone that is in sight is whole in its part of the page, and none lies on the name of another, on every glass and from every zone', async () => {
  // At 568x320 «ASIA», «MEDIO ORIENTE» and «RESTO DEL MONDO» were cut by the list and by the edge of the glass, and «ITALIA» was half under «MEDIO ORIENTE»; at 320 Italy was behind it, and seen from Asia behind Europe.
  const THREE = await import('three'), { Globe } = await import('../web/src/globe.js'), { Atlas } = await import('../web/src/atlas.js'), { zoneOpen } = await import('../web/src/world.js'), { letters } = await import('./letters.mjs'), big = letters('barlow-900i'), css = (await import('node:fs')).readFileSync(new URL('../web/css/style.css', import.meta.url), 'utf8'), bad = []; let n = 0;
  /** What style.css says of a board on a glass: a number of `.flag`, the last rule that is for it. */
  const rules = css.split('\n').filter((l) => l.includes('.flag')), says = (W, H, what, re) => { let v; for (const l of rules) { const m = /^@media ([^{]+)\{/.exec(l); if (m && !m[1].split(',').some((q) => [...q.matchAll(/\((max|min)-(width|height): (\d+)px\)/g)].every(([, k, d, px]) => (k === 'max' ? (d === 'width' ? W : H) <= px : (d === 'width' ? W : H) >= px)) && !(q.includes('portrait') && W > H) && !(q.includes('landscape') && W <= H))) continue; for (const r of l.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (r[1].split(',').some((x) => new RegExp(`${what}$`).test(x.trim()))) v = re.exec(r[2])?.[1] ?? v; } return v; };
  for (const [W, H, y, w, h] of [[320, 568, 46, 320, 210], [360, 640, 46, 360, 242], [390, 844, 46, 390, 334], [412, 732, 46, 412, 283], [430, 932, 46, 430, 373], [768, 1024, 46, 768, 415], [568, 320, 38, 228, 282], [640, 360, 38, 300, 322], [667, 375, 38, 327, 337], [740, 360, 38, 400, 322], [844, 390, 38, 456, 352], [932, 430, 38, 503, 392], [1024, 768, 38, 548, 730]]) for (const home of TOUR) {
    const g = Object.create(Globe.prototype); Object.assign(g, { stage: { w: W, h: H }, eye: { cam: new THREE.PerspectiveCamera(30, W / H, 0.02, 40) }, light: new THREE.Vector3(), back: { material: { uniforms: { uAt: { value: { set() {} } }, uAsp: {} } } }, at: { lat: Math.max(8, Math.min(34, home.view[0])), lon: home.view[1], deg: 150 }, free: { x: 0, y, w, h } }); g.place(); // as look() turns it
    const type = Number(says(W, H, '\\.flag b', /(?:font: 400 |font-size: )(\d+)px/)), pad = Number(says(W, H, '\\.pins \\.flag', /padding: 0 (\d+)px/)), gap = Number(says(W, H, '\\.pins \\.flag', /gap: (\d+)px/)), pic = Number(says(W, H, '\\.flag svg', /width: (\d+)px/)), most = says(W, H, '\\.flag b', /white-space: (\w+)/) === 'normal' ? parseFloat(says(W, H, '\\.flag b', /max-width: ([\d.]+)em/)) : 99, s = { at: home.id, won: TOUR.slice(0, TOUR.indexOf(home)).flatMap((z) => z.stops.map((p) => p.id)), beaten: home.id === 'italia' ? ['gru'] : ['gru', 'santoro'] }; // just arrived: the zones before are won
    const box = { children: [], classList: { toggle() {} }, set innerHTML(t) { this.children = [...t.matchAll(/<button class="([^"]*)"[^>]*?data-v="(\w+)".*?<b>(.*?)<\/b>/g)].map(([all, k, v, name]) => { const words = name.toUpperCase().split(' '), line = words.slice(1).reduce((l, x) => (big(`${l.at(-1)} ${x}`) <= most ? [...l.slice(0, -1), `${l.at(-1)} ${x}`] : [...l, x]), [words[0]]), marks = (all.match(/<svg/g) || []).length; return { v, classList: { contains: (c) => k.split(' ').includes(c), toggle: (c, on) => { this.off = { ...this.off, [v]: on }; } }, style: {}, offsetWidth: Math.max(...line.map(big)) * type + 2 * pad + marks * (pic + gap) }; }); } };
    const a = Object.assign(Object.create(Atlas.prototype), { globe: g, zone: 'mondo', stop: '', pins: [], app: { career: { s }, set: { calm: true }, ui: { root: { querySelector: () => ({ querySelector: (q) => (q === '.pins' ? box : null) }) } } } }); a.pin();
    const B = a.pins.filter((p) => p.k).map(({ el }) => { const [, x, yy] = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(el.style.transform).map(Number); n++; return { v: el.v, box: [x - el.offsetWidth / 2, yy - 22, x + el.offsetWidth / 2, yy + 22] }; }); assert.equal(zoneOpen(s, home), true, home.id);
    for (const b of B) { if (b.box[0] < 0 || b.box[2] > w) bad.push(`${W}x${H} from ${home.id}: ${b.v} cut by ${Math.round(Math.max(-b.box[0], b.box[2] - w))}`); for (const o of B) if (o !== b && Math.min(b.box[2], o.box[2]) - Math.max(b.box[0], o.box[0]) > pad && Math.min(b.box[3], o.box[3]) - Math.max(b.box[1], o.box[1]) > 12) bad.push(`${W}x${H} from ${home.id}: ${b.v} and ${o.v} on each other`); }
  }
  assert.ok(n > 300, `${n} boards`); assert.deepEqual(bad, []);
});
