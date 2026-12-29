// The bridge with the apps (docs/PONTE.md): the envelope, the order of the first words, what happens when nobody answers; and the career, that a reload inside an app must not take back to how it was when the app was opened.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { page } from './host.mjs';
import { Bridge, shell } from '../web/src/bridge.js';
import { browserStore, Career, farther } from '../web/src/career.js';
import { pageUrl } from '../web/src/netcfg.js';

const hold = setInterval(() => {}, 1000); after(() => clearInterval(hold)); // the bridge's own clocks do not keep a program alive
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), code = (p) => p.then(() => 'ok', (e) => e.code), SRC = new URL('../web/src/', import.meta.url);

test('in a browser there is no app: every question is refused at once, and nothing throws', async () => {
  for (const win of [undefined, {}, { __oathHost: 'x' }, { __oathHost: null }]) { const B = new Bridge(win); assert.equal(B.inside, false); assert.equal(B.platform, 'web'); assert.equal(B.has('ads'), false); assert.equal(await code(B.ask('ads.load', { kind: 'inter' })), 'unsupported'); B.tell('app.save', { data: 'x' }); B.keep('token', 'x'); assert.equal(B.kept('token'), ''); assert.deepEqual(await B.hello(), {}); }
  const said = [], B = new Bridge({ navigator: { clipboard: { writeText: async (t) => said.push(t) }, share: async (x) => said.push(x) } }); assert.equal(await B.copy('ciao'), true); assert.equal(await B.share({ title: 'a', text: 'b' }), 'done'); assert.deepEqual(said, ['ciao', { title: 'a', text: 'b' }]);
  assert.equal(await new Bridge({ navigator: {} }).share({}), 'no'); assert.equal(await new Bridge({ navigator: {} }).copy('x'), false); assert.equal(await new Bridge({ navigator: { share: async () => { throw Object.assign(new Error(), { name: 'AbortError' }); } } }).share({}), 'closed');
});

for (const platform of ['ios', 'android']) test(`${platform}: hello comes first, whatever was asked before it, and every message has the form of the contract`, async () => {
  const win = page({ platform, insets: { t: 47, r: 0, b: 34, l: 0 } }), B = new Bridge(win), A = win.__app; assert.equal(B.inside, true); assert.equal(B.platform, platform); B.tell('app.haptic', { v: 'light' }); const early = B.ask('store.owed'); await nap(5); assert.equal(A.log.length, 0, 'it waits');
  assert.deepEqual((await B.hello()).insets, { t: 47, r: 0, b: 34, l: 0 }); assert.deepEqual(await early, { items: [] }); assert.deepEqual(A.log.map((x) => x.op), ['app.hello', 'app.haptic', 'store.owed']); assert.equal(A.log[1].id, 0, 'nothing to answer');
  await B.ask('ads.start', { age: 'adult' }); assert.deepEqual(await B.ask('ads.load', { kind: 'reward' }), { ready: true }); assert.equal(await B.share({ title: 't', text: 'x' }), 'done'); A.o.closed = true; assert.equal(await B.share({ title: 't', text: 'x' }), 'closed'); assert.equal(await B.copy('abc'), true); assert.equal(A.copied, 'abc');
  B.url('https://example.com/a'); B.url('http://example.com/'); B.url('javascript:alert(1)'); await nap(5); assert.equal(A.count('app.url'), 1, 'only https'); assert.deepEqual(A.faults, []);
});

test('no answer, an answer that is late, a no with its reason, an operation that an older app does not know', async () => {
  const win = page({ dumb: ['store.products'], old: ['app.review'], offline: true }), B = new Bridge(win), A = win.__app; B.hello(); assert.equal(await code(B.ask('store.products', { ids: ['x'] }, 20)), 'timeout'); A.o.ms = 60; assert.equal(await code(B.ask('store.owed', {}, 10)), 'timeout'); await nap(80); assert.equal(B.asked.size, 0, 'what comes later is dropped');
  A.o.ms = 1; assert.equal(await code(B.ask('consent.gather', { age: 'adult' })), 'offline'); assert.equal(await code(B.ask('app.review')), 'unsupported'); B.take('{broken'); B.take({ v: 2, id: 1, ok: true }); B.take(null); B.take({ v: 1, id: 999, ok: true, r: {} });
  const mute = new Bridge({ __oathHost: { v: 1, platform: 'ios', caps: [] } }); mute.hello(); assert.equal(await code(mute.ask('app.review')), 'internal', 'an app that cannot be reached'); assert.equal(new Bridge({ __oathHost: { v: 9, caps: ['ads'] } }).has('ads'), false, 'a contract of another time: nothing is used');
});

test('events: heard by whoever listens, kept for whoever comes later, and one that fails does not stop the others', () => {
  const win = page(), B = new Bridge(win), got = [], err = console.error; console.error = () => {}; try { win.__app.emit('store.update', { tx: '1' }); const off = B.hear('store.update', (d) => got.push(d.tx)); assert.deepEqual(got, ['1']); B.hear('app.back', () => { throw new Error('x'); }); B.hear('app.back', () => got.push('back')); win.__app.emit('app.back'); off(); win.__app.emit('store.update', { tx: '2' }); assert.deepEqual(got, ['1', 'back']); } finally { console.error = err; }
});

test('how the page before has ended: the words of the contract, the ones that the two apps say, and nothing from an app that does not know them', () => {
  const said = (fell, v = 1) => new Bridge({ __oathHost: { v, platform: 'android', caps: [], ...(fell !== undefined && { fell }) } }).fell, words = ['crash', 'memory', 'gone']; for (const w of words) assert.equal(said(w), w); for (const w of [undefined, null, '', 'CRASH', 'closed', 1, true, {}, ['crash']]) assert.equal(said(w), '', String(w)); assert.equal(new Bridge({}).fell, ''); assert.equal(said('gone', 9), '', 'a contract of another time');
  const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), kotlin = read('android/app/src/main/kotlin/oath/ring/Rules.kt').match(/fun word\(crash: Boolean[^\n]*/)[0], swift = read('ios/UltimoGong/Shell.swift').match(/func fallen\(front[\s\S]*?\n    \}/)[0], doc = read('docs/PONTE.md').match(/^ {2}fell: ([^,\n]*),/m)[1];
  assert.deepEqual([...`${kotlin}\n${swift}`.matchAll(/"(\w+)"/g)].map((m) => m[1]), words); assert.deepEqual([...doc.matchAll(/'(\w+)'/g)].map((m) => m[1]), words);
});

test('what the app keeps: told only when it changes, and after a reload what was told since is what counts', () => {
  const win = page({ keep: { token: 'aaa' } }), B = new Bridge(win), A = win.__app; B.hello(); assert.equal(B.kept('token'), 'aaa'); B.keep('token', 'aaa'); B.keep('career', 'x'); assert.equal(A.count('app.keep'), 0); B.keep('token', 'bbb'); assert.equal(A.count('app.keep'), 1);
  const again = new Bridge(win); assert.equal(win.__oathHost.keep.token, 'aaa', 'the page is given what there was when the app was opened'); assert.equal(again.kept('token'), 'bbb'); again.hello(); again.keep('token', null); assert.equal(new Bridge(win).kept('token'), ''); assert.deepEqual(A.faults, []);
});

test('a reload goes through the app; if it does not answer the page does it by itself', async () => {
  const win = page(), B = new Bridge(win); B.hello(); B.reload(); await nap(10); assert.equal(win.__app.count('app.reload'), 1); assert.equal(win.reloads, undefined, 'the app is doing it');
  const old = page({ old: ['app.reload'] }), C = new Bridge(old); C.hello(); C.reload(); await nap(10); assert.equal(old.reloads, 1); const web = { location: { reload() { web.n = 1; } } }; new Bridge(web).reload(); assert.equal(web.n, 1);
});

/** The page's memory and what an app has put there, for browserStore(). */
const put = (o) => { for (const k of ['localStorage', 'window']) delete globalThis[k]; const m = new Map(Object.entries(o.local || {})); globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; globalThis.window = { ...o.win }; return m; };
test('inside an app a reload never takes the career back: of all the copies the one that has gone farther counts', () => {
  const at = (n, born = 5) => ({ v: 2, born, n, name: `n${n}` }), KEY = (() => { const m = put({}); browserStore().write({ v: 2, born: 1, n: 1 }); return [...m.keys()][0]; })(), text = JSON.stringify;
  try {
    put({ local: { [KEY]: text(at(12)) }, win: { __oathHost: { v: 1, platform: 'ios', caps: ['save'], save: text(at(9)) }, __gongSave: text(at(9)) } }); assert.equal(browserStore().read().n, 12, 'the app gave its copy when it was opened: since then he has fought');
    put({ local: { [KEY]: text(at(3)) }, win: { __oathHost: { v: 1, caps: [], save: text(at(9)) } } }); assert.equal(browserStore().read().n, 9, 'the page has an old one'); put({ win: { __gongSave: at(7) } }); assert.equal(browserStore().read().n, 7, 'the system has emptied the page; an object, as the first app gave it');
    put({ local: { [KEY]: '{broken' }, win: { __oathHost: { save: 'x' }, __gongSave: text(at(4)) } }); assert.equal(browserStore().read().n, 4, 'a copy that cannot be read is not there'); put({ local: { [KEY]: text(at(2)) } }); assert.equal(browserStore().read().n, 2, 'in a browser, as before'); put({}); assert.equal(browserStore().read(), null);
    assert.equal(farther(at(3), at(2)).n, 3);
  } finally { delete globalThis.localStorage; delete globalThis.window; }
});

for (const platform of ['ios', 'android']) test(`${platform}: the phone has not written the career, and the app says so: the game hears it, and writes it again even if nothing has changed; that the app has a newer one is another matter`, async () => {
  const win = page({ platform, full: true }), A = win.__app, was = { ...shell }, told = [], times = () => A.count('app.save'); put({ win });
  try {
    Object.assign(shell, new Bridge(win)); shell.hello(); const c = new Career(); c.full = (no) => told.push(no); c.begin({ id: 'p_nino', name: 'Nino', south: false }); assert.deepEqual(told, [], 'not before the app has answered'); await nap(10); assert.deepEqual([told, times(), A.save], [[true], 1, null]);
    c.save(); await nap(10); assert.deepEqual([told, times()], [[true, true], 2]); A.o.full = false; c.save(); await nap(10); assert.deepEqual([told, times(), JSON.parse(A.save).name], [[true, true, false], 3, 'Nino']); c.save(); await nap(10); assert.equal(times(), 3, 'it is there: nothing more to do');
    A.save = JSON.stringify({ ...JSON.parse(A.save), n: 99 }); c.gain({ coins: 1 }, 'gym'); c.save(); await nap(10); assert.deepEqual([told.length, times()], [3, 4], 'the phone has room'); A.o.dumb = ['app.save']; c.gain({ coins: 1 }, 'gym'); c.save(); await nap(10); assert.equal(told.length, 3, 'no answer is no answer'); assert.deepEqual(A.faults, []);
  } finally { Object.assign(shell, was); delete globalThis.localStorage; delete globalThis.window; }
});
test('the apps do not take a save of the same career that has been written fewer times: whichever copy is taken, the count never goes back', () => {
  const s = (n, fights) => ({ v: 3, id: 'p_nino', name: 'Nino', born: 5, n, fights }), KEY = 'ultimo-gong', text = JSON.stringify;
  try {
    put({ local: { [KEY]: text(s(12, 9)) }, win: { __oathHost: { v: 1, caps: ['save'], save: text(s(40, 7)) } } }); const r = browserStore().read(); assert.deepEqual([r.fights, r.n], [9, 40]); const c = new Career(); c.adopt(s(20, 11)); assert.equal(c.s.fights, 11); assert.ok(c.s.n >= 40, `${c.s.n}`);
    c.adopt({ ...s(3, 1), born: 6 }); assert.equal(c.s.n, 3, 'another career has a count of its own');
  } finally { delete globalThis.localStorage; delete globalThis.window; }
});

test('inside an app no copy of the files is kept by the page, and a link never carries the address of the app', () => {
  assert.match(fs.readFileSync(new URL('home.js', SRC), 'utf8'), /const own = !!sw && !shell\.inside/); assert.equal(pageUrl('https://example.com/web/'), 'https://example.com/web/', 'in a browser: the page itself');
  for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.js') && x !== 'bridge.js')) { const t = fs.readFileSync(new URL(f, SRC), 'utf8').replace(/^ *(\/\/|\*).*$/gm, ''); assert.doesNotMatch(t, /oathNative|messageHandlers\.oath|__oathIn/, `${f}: only bridge.js speaks with the apps`); assert.doesNotMatch(t, f === 'home.js' ? /navigator\.(share|clipboard)/ : /navigator\.(share|clipboard)|location\.reload/, `${f}: through the bridge`); // home.js: a new copy of the files, which there is only in a browser
    }
});
