// How an installed game takes a newer version: at the first opening after it has come out. Run: node --test tests/home.test.mjs
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

// A browser of straw: a worker that looks after the page, a server that may have a newer one, a network that may be slow or absent.
const S = {}; let store = {};
class Sw extends EventTarget { get controller() { return S.first ? null : {}; } async getRegistration() { return S.reg; } async register() { return S.reg; } }
const sw = new Sw(), set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
set('navigator', { serviceWorker: sw, get onLine() { return !S.offline; }, maxTouchPoints: 5, standalone: true }); set('isSecureContext', true); set('window', { top: null }); globalThis.window.top = globalThis.window;
set('location', { hostname: 'site.test', reload() { S.reloads++; } }); set('matchMedia', () => ({ matches: true })); set('addEventListener', () => {}); set('document', { hidden: false, addEventListener() {} });
set('sessionStorage', { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } });
const { Home } = await import('../web/src/home.js');
/** newer: a version has come out since; ready: it was already downloaded during the last visit; slow: the server does not answer; broken: the download fails. */
function phone({ newer = false, ready = false, slow = false, broken = false, offline = false, first = false } = {}) {
  store = {}; const go = (w) => { S.went = true; S.reg.waiting = null; sw.dispatchEvent(new Event('controllerchange')); };
  const worker = () => { const w = { state: 'installing', postMessage: (m) => { if (m === 'go') setTimeout(() => go(w), 5); } }; return w; };
  Object.assign(S, { offline, first, reloads: 0, looks: 0, went: false, reg: { waiting: null, installing: null, async update() {
    S.looks++; if (slow) return new Promise(() => {}); if (!newer) return; const w = this.installing = worker();
    setTimeout(() => sw.dispatchEvent(Object.assign(new Event('message'), { data: { k: 0.5 } })), 10); setTimeout(() => { this.installing = null; w.state = broken ? 'redundant' : 'installed'; if (!broken) this.waiting = w; w.onstatechange?.(); }, 30);
  } } }); if (ready) { S.reg.waiting = worker(); S.reg.waiting.state = 'installed'; }
}
/** Opens the game. 'again': the page starts again and this one is over; 'on': the game goes on with what it has. */
async function open(limit = 400) { const heard = [], t = Date.now(), how = await Promise.race([new Home(() => {}).open((k) => heard.push(k)).then(() => 'on'), new Promise((r) => setTimeout(() => r(S.reloads ? 'again' : 'stuck'), limit))]); return { how, heard, ms: Date.now() - t }; }

test('a version that came out since the last visit is the one that is played: fetched and taken over at the first opening', async () => {
  phone({ newer: true }); const r = await open(); assert.equal(r.how, 'again'); assert.equal(S.reloads, 1); assert.ok(S.went); assert.deepEqual(r.heard, [0, 0.5], 'and the player is told');
});
test('a version downloaded during the last visit takes over too', async () => { phone({ ready: true }); assert.equal((await open()).how, 'again'); assert.equal(S.reloads, 1); });
test('nothing new, no network, the very first visit: the game opens at once', async () => {
  phone(); let r = await open(); assert.equal(r.how, 'on'); assert.ok(r.ms < 100); assert.equal(S.looks, 1); assert.equal(S.reloads, 0);
  phone({ offline: true }); r = await open(); assert.equal(r.how, 'on'); assert.ok(r.ms < 100); assert.equal(S.looks, 0, 'it does not even ask');
  phone({ first: true }); r = await open(); assert.equal(r.how, 'on'); assert.equal(S.looks, 0);
});
test('a network that does not answer holds the game for a moment, not for ever', async () => { phone({ slow: true }); const r = await open(4000); assert.equal(r.how, 'on'); assert.ok(r.ms > 2000 && r.ms < 3200, `${r.ms} ms`); assert.equal(S.reloads, 0); });
test('a download that fails leaves the version he has', async () => { phone({ newer: true, broken: true }); const r = await open(); assert.equal(r.how, 'on'); assert.equal(S.reloads, 0); });
test('servers that disagree for a minute do not make it start again and again', async () => { phone({ newer: true }); assert.equal((await open()).how, 'again'); S.reloads = 0; const r = await open(); assert.equal(r.how, 'on'); assert.equal(S.reloads, 0); assert.equal(S.looks, 1, 'it asked only the first time'); });

test('a typeface that is only italic is not declared as such: Safari leaves it out when upright text asks for it, and every title of the menu goes with it', () => {
  const dir = new URL('../web/css/', import.meta.url), css = fs.readdirSync(dir).map((f) => fs.readFileSync(new URL(f, dir), 'utf8')).join('\n'), faces = css.match(/@font-face\s*{[^}]*}/g);
  assert.ok(faces.length >= 6); for (const f of faces) assert.doesNotMatch(f, /font-style:\s*(italic|oblique)/, f);
});
