// Draws the lands of the globe: web/assets/world.js, from the shapes of Natural Earth (public domain).
// Usage: npm i --prefix DIR world-atlas@2 topojson-client@3 topojson-simplify@3 && node tools/build_map.mjs DIR
// The countries are joined into the zones of the tour, so no border between two countries is ever drawn, and every
// coast is as fine as the closest look the map takes at it: Italy most, the empty parts of the world least.
import { createRequire } from 'node:module';
import fs from 'node:fs';

const need = createRequire(`${fs.realpathSync(process.argv[2])}/`), topo = need('topojson-client'), { presimplify } = need('topojson-simplify');
const W = presimplify(need('world-atlas/countries-50m.json'));

const ZONE = {
  italia: ['Italy', 'San Marino', 'Vatican'], messico: ['Mexico'], usa: ['United States of America'],
  medio: ['Turkey', 'Jordan', 'Lebanon', 'Israel', 'Palestine', 'Syria', 'Iraq', 'Kuwait', 'Saudi Arabia', 'Yemen', 'Oman', 'United Arab Emirates', 'Qatar', 'Bahrain', 'Iran'],
  europa: ['France', 'Spain', 'Portugal', 'Andorra', 'Monaco', 'Switzerland', 'Liechtenstein', 'Austria', 'Germany', 'Luxembourg', 'Belgium', 'Netherlands', 'Denmark', 'Norway', 'Sweden', 'Finland', 'Estonia', 'Latvia', 'Lithuania', 'Poland', 'Czechia', 'Slovakia', 'Hungary', 'Slovenia', 'Croatia', 'Bosnia and Herz.', 'Serbia', 'Montenegro', 'Kosovo', 'Albania', 'Macedonia', 'North Macedonia', 'Greece', 'Bulgaria', 'Romania', 'Moldova', 'Ukraine', 'Belarus', 'Ireland', 'United Kingdom', 'Iceland', 'Malta', 'Isle of Man', 'Jersey', 'Guernsey', 'Faeroe Is.', 'Åland', 'Cyprus', 'N. Cyprus'],
  asia: ['Georgia', 'Armenia', 'Azerbaijan', 'Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan', 'Afghanistan', 'Pakistan', 'India', 'Nepal', 'Bhutan', 'Bangladesh', 'Sri Lanka', 'Maldives', 'Myanmar', 'Thailand', 'Laos', 'Cambodia', 'Vietnam', 'Malaysia', 'Singapore', 'Indonesia', 'Timor-Leste', 'Brunei', 'Philippines', 'China', 'Taiwan', 'Hong Kong', 'Macao', 'Mongolia', 'North Korea', 'South Korea', 'Japan', 'Siachen Glacier'],
  ghiaccio: ['Antarctica'], // the ice belongs to nobody
}, OF = {}; for (const z in ZONE) for (const n of ZONE[z]) OF[n] = z;
const LOOK = [ // [lon from, to, lat from, to, smallest detail in degrees]
  [6, 19, 36, 47.5, 0.03], [-11, 30, 35, 60, 0.07], [-118, -86, 14, 33, 0.10], [-98, -66, 17, 48, 0.12], [32, 60, 12, 38, 0.11], [94, 143, 0, 42, 0.13], [-86, -73, 18, 25, 0.08], [-50, -38, -27, -18, 0.12], [14, 24, -36, -30, 0.10], [-4, 12, 2, 12, 0.12],
];
const fine = (x, y) => { let d = 0.42; for (const [a, b, c, e, k] of LOOK) if (x > a && x < b && y > c && y < e) d = Math.min(d, k); return d; };

// Weights are the area of the triangle a point makes with its neighbours. The ends of an arc always stay.
let was = 0, now = 0;
const arcs = W.arcs.map((a) => { was += a.length; const r = a.filter((p, i) => i === 0 || i === a.length - 1 || p[2] >= fine(p[0], p[1]) ** 2 * 0.55).map((p) => [p[0], p[1]]); now += r.length; return r; });
const T = { type: 'Topology', objects: W.objects, arcs };

const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', K = 50; // fiftieths of a degree
const code = (v) => { let u = v < 0 ? -2 * v - 1 : 2 * v, s = ''; do { const b = u % 32; u = Math.floor(u / 32); s += A64[b + (u ? 32 : 0)]; } while (u); return s; };
const pack = (ring) => { let x = 0, y = 0, n = 0, s = ''; for (const [a, b] of ring.slice(0, -1)) { const X = Math.round(a * K), Y = Math.round(b * K); if (n && X === x && Y === y) continue; s += code(X - x) + code(Y - y); x = X; y = Y; n++; } return n > 2 ? s : ''; };
// A coast that crosses the 180th meridian goes on counting; one that goes all the way round a pole is closed over the pole.
const unroll = (r) => { let t = 0; const out = r.map((p, i) => { if (i) { const d = p[0] - r[i - 1][0]; if (d > 180) t -= 360; else if (d < -180) t += 360; } return [p[0] + t, p[1]]; }), a = out[0], z = out[out.length - 1]; if (Math.abs(z[0] - a[0]) > 180) out.push([z[0], -90], [a[0], -90], a); return out; };
const area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

const all = W.objects.countries.geometries, groups = {}, lost = [], give = (z, arcs) => (groups[z] ??= []).push({ type: 'MultiPolygon', arcs });
for (const g of all) for (const poly of g.type === 'Polygon' ? [g.arcs] : g.arcs || []) { // a piece of a European country in another continent is painted like what is around it
  const i = poly[0][0], a = T.arcs[i < 0 ? ~i : i][0], z = OF[g.properties.name] || 'resto'; give(z === 'europa' && (a[0] < -32 || a[0] > 45 || a[1] < 27) ? 'resto' : z, [poly]);
}
for (const z in ZONE) for (const n of ZONE[z]) if (!all.some((g) => g.properties.name === n)) lost.push(n);
const out = {}; let points = 0, polys = 0;
for (const z of ['italia', 'europa', 'messico', 'usa', 'medio', 'asia', 'resto', 'ghiaccio']) {
  out[z] = topo.merge(T, groups[z]).coordinates.map((p) => p.map(unroll)).filter((p) => { const [x, y] = p[0][0], d = fine(x, y); return area(p[0]) > d * d * 1.6; })
    .map((p) => p.filter((r, i) => !i || area(r) > 0.6).map(pack).filter(Boolean)).filter((p) => p.length);
  for (const p of out[z]) { polys++; for (const r of p) points += r.length; }
}
const text = `// The lands of the globe, zone by zone. Made by tools/build_map.mjs from Natural Earth (public domain): do not edit.
// A land is a list of rings, the first its coast and the others its lakes; a ring is a chain of steps in fiftieths of a degree.
const LAND = {\n${Object.entries(out).map(([z, l]) => `  ${z}: [${l.map((p) => (p.length === 1 ? `'${p[0]}'` : `[${p.map((r) => `'${r}'`)}]`)).join(',')}],`).join('\n')}\n};
const A = '${A64}', D = {}; for (let i = 0; i < 64; i++) D[A[i]] = i;
const ring = (s) => { const out = []; let x = 0, y = 0, i = 0; const next = () => { let u = 0, k = 1, b; do { b = D[s[i++]]; u += (b & 31) * k; k *= 32; } while (b & 32); return u & 1 ? -(u + 1) / 2 : u / 2; }; while (i < s.length) { x += next(); y += next(); out.push([x / ${K}, y / ${K}]); } return out; };
/** { zone: [[ring, …], …] }, a ring being a list of [longitude, latitude]. */
export const lands = () => Object.fromEntries(Object.entries(LAND).map(([z, l]) => [z, l.map((p) => (typeof p === 'string' ? [ring(p)] : p.map(ring)))]));
`;
fs.writeFileSync(new URL('../web/assets/world.js', import.meta.url), text);
console.log(`${was} -> ${now} points, ${polys} lands, ${Math.round(text.length / 1024)} kB; names not found: ${lost.join(', ') || 'none'}`);
