// How wide the letters of the game are, read from its own fonts (web/fonts, WOFF2), for the tests that ask whether a line stays in its room. The pairs that stand closer are not counted: the truth is a hair less. Not a test.
import fs from 'node:fs';
import zlib from 'node:zlib';

const CMAP = 0, HEAD = 1, HHEA = 2, HMTX = 3, GLYF = 10, LOCA = 11; // the numbers that WOFF2 gives to the tables
/** (text) => its width in em. name: of the file. */
export function letters(name) {
  const b = fs.readFileSync(new URL(`../web/fonts/${name}.woff2`, import.meta.url)), dir = [], t = {}; let o = 48, at = 0; const size = () => { for (let v = 0; ;) { const c = b[o++]; v = v * 128 + (c & 127); if (c < 128) return v; } };
  for (let i = b.readUInt16BE(12); i--;) { const f = b[o++], k = f & 63; if (k === 63) o += 4; const len = size(), packed = k === GLYF || k === LOCA ? f >> 6 !== 3 : f >> 6 !== 0; dir.push([k, packed ? size() : len, packed]); }
  const raw = zlib.brotliDecompressSync(b.subarray(o, o + b.readUInt32BE(20))); for (const [k, len] of dir) t[k] = raw.subarray(at, at += len);
  const em = t[HEAD].readUInt16BE(18), last = t[HHEA].readUInt16BE(34) - 1, packed = dir.find((d) => d[0] === HMTX)[2], c = t[CMAP]; let m = 0; for (let i = c.readUInt16BE(2); i--;) { const p = c.readUInt32BE(8 + 8 * i); if (c.readUInt16BE(p) === 4) m = p; }
  const n = c.readUInt16BE(m + 6), glyph = (u) => { for (let i = 0; i < n; i += 2) { if (u > c.readUInt16BE(m + 14 + i)) continue; const from = c.readUInt16BE(m + 16 + n + i), add = c.readUInt16BE(m + 16 + 2 * n + i), p = m + 16 + 3 * n + i, r = c.readUInt16BE(p); if (u < from) return 0; const g = r ? c.readUInt16BE(p + r + 2 * (u - from)) : u; return g && (g + add) & 65535; } return 0; };
  return (s) => [...s].reduce((w, x) => { const g = glyph(x.codePointAt(0)); if (!g) throw new Error(`${name} has no «${x}»`); return w + t[HMTX].readUInt16BE((packed ? 1 + 2 * Math.min(g, last) : 4 * Math.min(g, last))) / em; }, 0);
}
