// What is asked before anything leaves the phone, in which order, what each age may meet, and the two texts of the law. And outside.js, that puts together the app, the server and the pages: the button of Android, a refund, what is told on the main page.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
import { page } from './host.mjs';

const { Ads, inApp } = await import('../web/src/ads.js'), { Bridge } = await import('../web/src/bridge.js'), { legal } = await import('../web/src/legal.js'), { Metrics } = await import('../web/src/metrics.js'), { Outside } = await import('../web/src/outside.js'), { OWNER } = await import('../web/src/owner.js'), { Privacy } = await import('../web/src/privacy.js'), { T } = await import('../web/src/text.js');
const hold = setInterval(() => {}, 1000); after(() => clearInterval(hold)); const nap = (ms) => new Promise((r) => setTimeout(r, ms)), memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

/** The game as far as the questions need it. The sheets that are put up: w.up. */
function world(o = {}, store = memory()) {
  const win = page(o), B = new Bridge(win), w = { win, B, A: win.__app, store, up: [], toasts: [], pages: [] }; if (o.nobody) delete win.__app; B.hello(); const node = (html) => { const e = { html, isConnected: true, textContent: '', querySelector: (q) => (q === '.scroll' ? {} : null), querySelectorAll: () => [], remove() { e.isConnected = false; w.up = w.up.filter((x) => x !== e); } }; return e; };
  w.app = { ui: { root: node(''), add: (h) => { const e = node(h); w.up.push(e); return e; }, set: (h) => { w.pages.push(h); w.app.ui.root = node(h); } }, toast: (t) => w.toasts.push(t), friend: { offered: true }, member: false, mode: 'menu' }; w.app.ads = new Ads({ id: 'app', net: B.has('ads') ? inApp(B, { wait: 20 }) : null, store: memory(), online: () => true });
  w.stats = new Metrics(B); w.P = new Privacy(w.app, { bridge: B, store, stats: w.stats }); w.say = async (v) => { for (let i = 0; i < 50 && !w.P.answer; i++) await nap(2); assert.ok(w.P.answer, `a question for ${v}`); w.P.take(`say:${v}`); }; w.ops = () => w.A.log.filter((x) => /^(consent|ads|stats)\./.test(x.op) && !(x.op === 'stats.consent' && !x.a.on)).map((x) => x.op); return w;
}

test('in a browser nothing is asked, ever; in an app only at a good moment, and not to one that has nothing to ask for', async () => {
  const web = world({}); web.B.host = null; const P = new Privacy(web.app, { bridge: new Bridge({}), store: memory(), stats: web.stats }); assert.equal(await P.open(true), false); assert.equal(P.money, true); assert.equal(P.asks, false); const bare = world({ caps: ['save', 'haptic'] }); assert.equal(await bare.P.open(true), false); assert.equal(bare.up.length, 0);
  const w = world(); assert.equal(await w.P.open(false), false, 'before his first fight'); assert.equal(w.up.length, 0); assert.equal(w.P.money, false, 'no real money before he has said how old he is'); assert.deepEqual(w.ops(), []);
});

test('the order: age, consent, statistics, and only then the network of the advertisements; once', async () => {
  const w = world(), end = w.P.open(true); assert.match(w.up[0].html, new RegExp(T.privacy.age.title.replace(/[?.]/g, '\\$&'))); assert.deepEqual(w.ops(), [], 'nothing has left yet'); assert.equal(await w.P.open(true), false, 'one round at a time'); await w.say('adult'); await w.say('yes'); assert.equal(await end, true); await nap(10); assert.equal(w.up.length, 0);
  assert.deepEqual(w.ops().filter((x) => x !== 'stats.consent'), ['consent.gather', 'ads.start', 'ads.load']); assert.equal(w.A.last('consent.gather').age, 'adult'); assert.equal(w.stats.on, true); assert.ok(w.ops().indexOf('stats.consent') < w.ops().indexOf('ads.start')); assert.equal(await w.P.open(true), false, 'not twice'); assert.deepEqual(w.A.faults, []);
  const later = world({}, w.store); assert.equal(await later.P.open(false), true, 'the next time: no question, but the consent is looked at again'); assert.deepEqual(later.ops(), ['stats.consent', 'consent.gather', 'ads.start', 'ads.load']); assert.equal(later.up.length, 0);
});

test('under fourteen: no consent, no statistics, no advertisements, no real money', async () => {
  const w = world(), end = w.P.open(true); await w.say('child'); assert.equal(await end, true); await nap(10); assert.deepEqual(w.ops().filter((x) => x !== 'stats.consent'), []); assert.ok(w.A.log.filter((x) => x.op === 'stats.consent').every((x) => x.a.on === false)); assert.equal(w.app.ads.on, false); assert.equal(await w.app.ads.offer(), null); assert.equal(w.P.money, false); assert.equal(w.stats.on, false);
  w.P.page(); assert.doesNotMatch(w.pages.at(-1), /data-v="(stats|ads|restore)/); assert.match(w.pages.at(-1), /data-v="policy"/); const later = world({}, w.store); assert.equal(await later.P.open(true), true); assert.equal(later.up.length, 0); assert.equal(later.app.ads.barred, true); assert.equal(later.P.money, false);
});

test('fourteen to seventeen: asked like the others, and the network is told', async () => { const w = world(), end = w.P.open(true); await w.say('teen'); await w.say('no'); await end; assert.equal(w.A.last('consent.gather').age, 'teen'); assert.equal(w.A.last('ads.start').age, 'teen'); assert.equal(w.stats.on, false); assert.equal(w.P.money, true); });

test('no to the consent, or no network: the game goes on, with what he had said the last time', async () => {
  const no = world({ consent: { can: false, options: 'required', att: 'denied' } }), end = no.P.open(true); await no.say('adult'); await no.say('no'); await end; assert.equal(no.A.count('ads.start'), 0); assert.equal(no.app.ads.net.started, false); no.P.page(); assert.match(no.pages.at(-1), /data-v="ads"/, 'the way back to the choices'); no.A.o.consent = { can: true, options: 'required', att: 'authorized' }; await no.P.options(null); assert.equal(no.A.count('ads.start'), 1, 'he has changed his mind');
  no.A.o.consent = { can: false, options: 'required', att: 'denied' }; await no.P.options(null); assert.equal(no.app.ads.net.started, false, 'and again'); const off = world({ offline: true }), t = off.P.open(true); await off.say('adult'); await off.say('yes'); assert.equal(await t, true); assert.equal(off.A.count('ads.start'), 0); const back = world({ offline: true }, no.store); back.store.setItem('oath-privacy', JSON.stringify({ age: 'adult', stats: true, can: true, options: 'notRequired' })); const again = world({ offline: true }, back.store); assert.equal(await again.P.open(true), true); assert.equal(again.A.count('ads.start'), 1);
});

test('the page of the settings: only what this phone can do, and the statistics can be changed there', async () => {
  const w = world(), end = w.P.open(true); await w.say('adult'); await w.say('no'); await end; w.P.page(); const h = w.pages.at(-1); assert.match(h, /data-at="privacy"/); for (const v of ['stats:0', 'stats:1', 'policy', 'terms', 'restore']) assert.ok(h.includes(`data-v="${v}"`), v); assert.ok(!h.includes('data-v="ads"'), 'not where the law does not want it'); assert.ok(!h.includes('data-v="erase"'), 'there is no account'); assert.ok(!h.includes('site:'), 'no address, no button');
  w.P.take('stats:1'); assert.equal(w.stats.on, true); assert.equal(JSON.parse(w.store.getItem('oath-privacy')).stats, true); w.P.take('stats:0'); assert.equal(w.stats.on, false); w.app.member = true; w.P.page(); assert.ok(w.pages.at(-1).includes('data-v="export"') && w.pages.at(-1).includes('data-v="erase"')); w.P.take('policy'); assert.match(w.pages.at(-1), /data-at="policy"/); w.P.take('nonsense');
});

test('to delete the account it takes two yeses and a tick, and then nothing of it stays', async () => {
  const w = world(), said = []; let gone = 0; w.app.member = true; w.app.account = async () => ({ state: {}, talk: async (op, b) => { said.push([op, b]); return op === 'erase' ? { ok: true } : { data: { gems: 3 } }; }, forget: () => { gone++; w.app.member = false; } }); w.P.take('erase'); assert.match(w.up[0].html, /data-v="eraseGo"/); assert.deepEqual(said, []);
  const box = {}, btn = {}; w.app.ui.add = (h) => { const e = { html: h, isConnected: true, remove() {}, querySelector: (q) => (q === 'input' ? box : btn) }; w.up.push(e); return e; }; w.P.take('eraseGo', { closest: () => w.up[0] }); assert.match(w.up.at(-1).html, /eraseYes" disabled/); assert.deepEqual(said, []); box.checked = true; box.onchange(); assert.equal(btn.disabled, false); await w.P.erase(null); assert.deepEqual(said, [['erase', { sure: true }]]); assert.equal(gone, 1); assert.equal(w.toasts.at(-1), T.privacy.erased);
});

test('the policy and the terms: one source, the same words in the game and on the pages for the site; who is behind the game is said only when it is known', () => {
  const D = legal(); for (const k of ['policy', 'terms']) { assert.ok(D[k].parts.length > 5); const all = JSON.stringify(D[k]); assert.doesNotMatch(all, /undefined|null|NaN|TODO|example\.com|—|–/); const html = fs.readFileSync(new URL(`../legale/${k === 'policy' ? 'privacy' : 'termini'}.html`, import.meta.url), 'utf8'); for (const [t, l] of D[k].parts) { assert.ok(html.includes(t.replace(/&/g, '&amp;')), t); for (const p of l) assert.ok(html.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').includes(p.replace(/^- /, '')), `${k}: ${p.slice(0, 60)}. Run node tools/make_legal.mjs`); } }
  assert.deepEqual(Object.values(OWNER).filter(Boolean), [], 'the owner has not given anything yet: when he does, this line goes'); const mine = legal({ ...OWNER, name: 'Nome di prova', email: 'prova@example.com' }); assert.ok(JSON.stringify(mine.policy).includes('Nome di prova')); assert.ok(JSON.stringify(mine.terms).includes('prova@example.com'));
});

// ---- outside.js -------------------------------------------------------------------------------------------
/** Around it only what it touches. */
function around({ mode = 'menu', page: at = 'home', modal = false, paused = false, config = null } = {}) {
  const done = []; globalThis.location ||= { search: '', href: 'http://localhost/', hostname: 'localhost' }; globalThis.document ||= { documentElement: { style: { setProperty() {} }, classList: { toggle() {} } } }; const btn = (n) => ({ click: () => done.push(n) }), root = { firstElementChild: { dataset: at ? { at } : {}, classList: ['screen', 'solid'] }, querySelector: (q) => (q === '.modal' ? (modal ? {} : null) : /after/.test(q) ? btn('after') : null) };
  const A = { mode, paused, sheet: null, ads: { limit() {}, hushed: false, on: false, net: null }, ui: { root, host: {}, strip: () => done.push('strip') }, pause: () => done.push('pause'), walk: (k) => done.push(k), career: { s: { at: '', fights: 0 } }, friend: { offered: true }, toast: (t) => done.push(t), member: false }; const O = new Outside(A); A.host = O; if (config) O.remote.c = config; return { O, A, done };
}
test('back on Android: what is on top goes away; in a fight it is the pause; after a fight it goes on from the result; under an advertisement, nothing', () => {
  const what = (o, f = () => {}) => { const w = around(o); f(w); w.O.back(); return w.done; }; assert.deepEqual(what({}), ['back']); assert.deepEqual(what({ mode: 'fight' }), ['pause']); assert.deepEqual(what({ mode: 'lesson' }), ['pause']); assert.deepEqual(what({ mode: 'drill', paused: true }), ['back']); assert.deepEqual(what({ mode: 'result' }), ['after']); for (const mode of ['advert', 'loading', 'dead']) assert.deepEqual(what({ mode }), []); assert.deepEqual(what({ mode: 'fight' }, (w) => { w.A.ads.hushed = true; }), []);
});

test('what is told on the main page: a version too old first, then what goes on, what is on offer, the news; nothing at all if there is nothing', () => {
  const c = { stop: {}, min: { ios: '2.0' }, events: [], offers: [], news: [], ads: { on: true } }, item = (id, more = {}) => ({ id, title: 'Titolo & <b>', text: 'testo', from: null, to: null, url: '', ...more }), w = around({ config: c }); assert.equal(w.O.strip(), ''); c.news = [item('n', { url: 'https://example.com/n' })]; let h = w.O.strip(); assert.match(h, /^<button data-a="notice" data-v="https:\/\/example\.com\/n"/); assert.ok(h.includes('Titolo &amp; &lt;b&gt;')); c.offers = [item('o')]; assert.match(w.O.strip(), /data-a="market"/); c.stop.online = true; assert.match(w.O.strip(), /data-a="notice"/, 'nothing is offered while the shop is shut'); c.stop.online = false; c.events = [item('e')]; h = w.O.strip(); assert.match(h, /^<div role="status"/); assert.match(h, /data-kind="event"/, 'with no address it is not a button');
  c.stop.online = true; assert.equal(w.O.shut, true); assert.equal(w.O.why, T.notice.shut); c.stop.online = false; assert.equal(w.O.shut, false); assert.equal(w.O.money, true); c.stop.shop = true; assert.equal(w.O.money, false, 'no real money for a while');
  let drawn = 0; w.A.ui.strip = () => drawn++; w.O.look = () => {}; for (const [page, modal] of [['home', null], ['home', {}], ['career', null]]) { for (const [k, v] of [['page', page], ['modal', modal]]) Object.defineProperty(w.O, k, { value: v, configurable: true }); w.O.heard(); } assert.equal(drawn, 2, 'an answer that comes while a question is open is told as well');
});
