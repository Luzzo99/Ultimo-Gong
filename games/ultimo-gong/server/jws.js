// Signed texts, with WebCrypto and nothing else: what Apple signs with its chain of certificates, what Google signs with a key of its list, and the tokens that the server signs to ask them something.
// Only as much of DER as it takes. Whatever is not exactly as it should be is null, and nothing is ever believed before its signature.
const S = crypto.subtle, utf8 = new TextEncoder();
export const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
export const url64 = (b) => { let s = ''; for (const x of typeof b === 'string' ? utf8.encode(b) : new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const json = (s) => { const x = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes(s))); if (!x || typeof x !== 'object' || Array.isArray(x)) throw new Error('json'); return x; };

// ---- certificates -----------------------------------------------------------------------------------------
/** One element of DER at i: its tag, h: where what it holds starts, to: where it ends. */
const el = (b, i) => { const tag = b[i]; let n = b[i + 1], h = i + 2; if (n & 0x80) { let k = n & 0x7f; if (!k || k > 4) throw new Error('der'); for (n = 0; k--; ) n = n * 256 + b[h++]; } if (!(h + n <= b.length)) throw new Error('der'); return { tag, at: i, h, to: h + n }; };
const kids = (b, e) => { const l = []; for (let i = e.h; i < e.to; ) { const c = el(b, i); if (c.to > e.to) throw new Error('der'); l.push(c); i = c.to; } return l; };
const oid = (s) => { const [a, b, ...r] = s.split('.').map(Number), o = [a * 40 + b]; for (let n of r) { const p = [n & 127]; while ((n = Math.floor(n / 128))) p.unshift((n & 127) | 128); o.push(...p); } return hex(o); };
const when = (b, e) => { let s = String.fromCharCode(...b.slice(e.h, e.to)); if (e.tag === 0x17) s = (+s.slice(0, 2) < 50 ? '20' : '19') + s; const t = /^\d{14}Z$/.test(s) ? Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10), +s.slice(10, 12), +s.slice(12, 14)) : NaN; if (!t) throw new Error('date'); return t; };
const CURVE = { [oid('1.2.840.10045.3.1.7')]: 'P-256', [oid('1.3.132.0.34')]: 'P-384' }, HASH = { [oid('1.2.840.10045.4.3.2')]: 'SHA-256', [oid('1.2.840.10045.4.3.3')]: 'SHA-384' }, SIZE = { 'P-256': 32, 'P-384': 48 };
/** What there is in a certificate, of what is wanted here. */
export function cert(b) {
  const top = el(b, 0); if (top.to !== b.length) throw new Error('der'); const [tbs, alg, sig, more] = kids(b, top); if (more || [top, tbs, alg, sig].map((e) => e?.tag).join() !== '48,48,48,3' || b[sig.h] !== 0) throw new Error('der'); const f = kids(b, tbs), [, how, issuer, valid, subject, spki] = f.slice(f[0].tag === 0xa0 ? 1 : 0), [from, to] = kids(b, valid), x = f.find((e) => e.tag === 0xa3), raw = (e) => b.slice(e.at, e.to), id = (e) => hex(b.slice(e.h, e.to)); if (hex(raw(how)) !== hex(raw(alg))) throw new Error('der');
  const ext = {}; if (x) for (const e of kids(b, kids(b, x)[0])) { const p = kids(b, e), v = p.at(-1); ext[id(p[0])] = b.slice(v.h, v.to); }
  return { tbs: raw(tbs), alg: id(kids(b, alg)[0]), sig: b.slice(sig.h + 1, sig.to), issuer: hex(raw(issuer)), subject: hex(raw(subject)), from: when(b, from), to: when(b, to), spki: raw(spki), curve: CURVE[id(kids(b, kids(b, spki)[0])[1])], ext };
}
/** A signature of ECDSA as DER writes it → r and s side by side, as WebCrypto wants them. n: bytes of each. */
export function flat(der, n) {
  const top = el(der, 0), l = kids(der, top), out = new Uint8Array(2 * n); if (top.tag !== 0x30 || top.to !== der.length || l.length !== 2) throw new Error('der');
  l.forEach((e, i) => { let v = der.slice(e.h, e.to); while (v.length > n && v[0] === 0) v = v.slice(1); if (e.tag !== 2 || v.length > n) throw new Error('der'); out.set(v, n * (i + 1) - v.length); }); return out;
}
const ec = (c) => S.importKey('spki', c.spki, { name: 'ECDSA', namedCurve: c.curve }, false, ['verify']);
const signed = async (c, by) => !!HASH[c.alg] && !!by.curve && S.verify({ name: 'ECDSA', hash: HASH[c.alg] }, await ec(by), flat(c.sig, SIZE[by.curve]), c.tbs);

const LEAF = oid('1.2.840.113635.100.6.11.1'), INTER = oid('1.2.840.113635.100.6.2.1'), CA = oid('2.5.29.19'), SKEW = 60000, KEPT = 900000, MOST = 32, good = new Map(); // good: the chains already looked at, for a quarter of an hour
/** The certificate that has signed, if it comes from this root through an intermediate, both with the marks that Apple puts on the ones for its App Store, and if all of them were good at that moment. The root that comes with the text is not even read. */
export async function chain(x5c, root, at, now = Date.now()) {
  if (!Array.isArray(x5c) || x5c.length !== 3 || !x5c.every((s) => typeof s === 'string' && s.length < 8000)) return null; const name = `${hex(root.slice(-24))}|${x5c[0]}|${x5c[1]}`; let c = good.get(name); if (c && now >= c.until) { good.delete(name); c = null; }
  if (!c) {
    const [leaf, mid] = x5c.slice(0, 2).map((s) => cert(bytes(s))), top = cert(root), isCa = mid.ext[CA] && kids(mid.ext[CA], el(mid.ext[CA], 0))[0]?.tag === 1;
    if (!(LEAF in leaf.ext) || !(INTER in mid.ext) || !isCa || leaf.issuer !== mid.subject || mid.issuer !== top.subject || leaf.curve !== 'P-256' || !(await signed(mid, top)) || !(await signed(leaf, mid))) return null;
    c = { key: await ec(leaf), from: Math.max(leaf.from, mid.from, top.from), to: Math.min(leaf.to, mid.to, top.to), until: now + KEPT }; if (good.size >= MOST) good.clear(); good.set(name, c);
  } return at >= c.from - SKEW && at <= c.to + SKEW ? c : null;
}

// ---- signed texts ----------------------------------------------------------------------------------------------
const parts = (text) => { const p = typeof text === 'string' ? text.trim().split('.') : []; return p.length === 3 && p.every((s) => /^[A-Za-z0-9_-]+$/.test(s)) ? p : null; };
/** What Apple has signed, or null: ES256 and nothing else, with the chain that comes in the header. The dates are looked at in the moment of the signature, that the text itself says: what was signed long ago is still good. */
export async function openJws(text, root, now = Date.now()) {
  try {
    const p = parts(text); if (!p) return null; const h = json(p[0]); if (h.alg !== 'ES256' || h.crit) return null; const x = json(p[1]), at = Number.isFinite(x.signedDate) ? x.signedDate : x.receiptCreationDate; if (!Number.isFinite(at) || at > now + 10 * SKEW) return null;
    const c = await chain(h.x5c, root, at, now), sig = bytes(p[2]); return c && sig.length === 64 && (await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, c.key, sig, utf8.encode(`${p[0]}.${p[1]}`))) ? x : null;
  } catch { return null; }
}
/** What Google has signed, or null: RS256 with a key that keys(kid) finds in its list. When it is good for, who it is for and who it is from is up to whoever asks. */
export async function openJwt(text, keys) {
  const p = parts(text); if (!p) return null; let h, x; try { h = json(p[0]); x = json(p[1]); } catch { return null; } if (h.alg !== 'RS256' || typeof h.kid !== 'string' || h.crit) return null; const jwk = await keys(h.kid); if (!jwk) return null;
  try { const k = await S.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']); return (await S.verify('RSASSA-PKCS1-v1_5', k, bytes(p[2]), utf8.encode(`${p[0]}.${p[1]}`))) ? x : null; } catch { return null; }
}
const SIGN = { ES256: [{ name: 'ECDSA', namedCurve: 'P-256' }, { name: 'ECDSA', hash: 'SHA-256' }], RS256: [{ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, 'RSASSA-PKCS1-v1_5'] };
/** The key in a file .p8 or in the one of a service account: PEM, with its lines or with \n written out. */
const pem = (s) => bytes(s.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, ''));
export const privateKey = (alg, text) => S.importKey('pkcs8', pem(text), SIGN[alg][0], false, ['sign']);
export async function signJwt({ alg, kid, claims, key }) { const s = `${url64(JSON.stringify({ alg, ...(kid && { kid }), typ: 'JWT' }))}.${url64(JSON.stringify(claims))}`; return `${s}.${url64(await S.sign(SIGN[alg][1], key, utf8.encode(s)))}`; }
