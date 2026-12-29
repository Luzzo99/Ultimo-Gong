// «Gioca con un amico»: one entry, one page, two ways, in the three states that netcfg.js can put the game in: no server; a server for the live fights alone; a server for everything. And what each of them asks the server for.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspect } from 'node:util';
import './three.mjs';

// A page that answers anything to whoever asks: enough for main.js to be loaded here. It never gets as far as starting, and nobody hears it complain.
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
const kept = new Map(), at = (search = '', hostname = 'localhost') => { globalThis.location = { search, hash: '', hostname, protocol: 'http:', href: `http://${hostname}/${search}` }; };
Object.assign(globalThis, { window: globalThis, document: any(), addEventListener() {}, requestAnimationFrame: () => 0, innerWidth: 390, innerHeight: 844, localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) } }); at();
const loud = console.error; console.error = () => {};
const { App } = await import('../web/src/main.js'), { ACCOUNTS, accountsUrl, SERVER, serverUrl } = await import('../web/src/netcfg.js'), { T } = await import('../web/src/text.js'), { Pages } = await import('../web/src/pages.js'), { Ui } = await import('../web/src/ui.js'), { Career } = await import('../web/src/career.js'), { Friend } = await import('../web/src/friend.js'), { Outside } = await import('../web/src/outside.js'), { find, letter, Mailbox, measure, pack } = await import('../web/src/challenge.js');
await new Promise((ok) => setTimeout(ok, 50)); console.error = loud;

const WS = 'ws://127.0.0.1:9999', NONE = '?server=no', LIVE = `?server=${WS}&accounts=no`, ALL = `?server=${WS}`, CODE = 'KRTNBA', strip = (h) => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const born = (extra = {}) => new Career({ read: () => ({ v: 2, id: 'p_nino', name: 'Nino Ferraro', lesson: true, swipe: true, flow: true, dual: true, born: 77, fights: 3, beaten: ['bullone'], ...extra }), write() {} });
/** The game in one of the three states, with everything that draws or asks pretended. asked: the addresses that have been called; pages: what has been drawn; said: the words over a page. */
function game(state, { career = born(), config = null, invite = '' } = {}) {
  at(state + (invite ? `${state ? '&' : '?'}sfida=${invite}` : '')); const w = { asked: [], pages: [], said: [], sounds: [], seats: [], next: config }; let html = '';
  globalThis.fetch = async (url) => { w.asked.push(String(url)); if (!w.next) throw new Error('nobody'); return { ok: true, text: async () => JSON.stringify(w.next) }; };
  const A = (w.A = Object.create(App.prototype)); Object.assign(A, { career, mode: 'menu', acc: null, sent: null, guest: null, even: false, home: {}, ads: { limit() {}, on: false, s: {} }, sound: { ui: (k) => w.sounds.push(k), music() {}, play() {} }, lobby: {}, atlas: { fresh: () => false }, input: {}, opt_: {} });
  Object.assign(A, { toast: (t) => w.said.push(t), seat: (p) => w.seats.push(p), hall: (p) => w.seats.push(p), veil() {}, create: () => w.pages.push(['create', '']), hub: () => w.pages.push(['hub', '']) });
  const has = (q) => (q === '.multi' ? /data-page="multi"/ : q === '.net' ? /class="screen solid net/ : null)?.test(html), root = { firstElementChild: { dataset: {}, classList: [] }, querySelector: (q) => (has(q) || (q === '.shop .scroll' && html.includes('data-page="shop"')) ? { querySelector: () => null } : null), querySelectorAll: () => [] };
  const U = (A.ui = Object.create(Ui.prototype)); Object.assign(U, { app: A, root, host: {}, strip() {}, add: () => ({}), set: (h) => { html = h; w.pages.push([/data-page="(\w+)"/.exec(h)?.[1] || (/class="screen solid net/.test(h) ? 'live' : ''), h]); }, friend(o) { w.invite = o.invite; U.set(`<section class="screen solid net">${o.invite}</section>`); } });
  A.mail = new Mailbox(() => {}, { location: { hash: '' }, addEventListener() {} }); A.friend = new Friend(A); A.host = new Outside(A); w.page = (name, ...a) => { U[name](...a); return w.pages.at(-1)[1]; }; w.last = () => w.pages.at(-1); return w;
}
beforeEach(() => kept.clear());
const settle = () => new Promise((ok) => setTimeout(ok, 5));

test('two switches: the address of the rooms, and whether the accounts and their shop are there too', () => {
  assert.match(SERVER, /^(wss:\/\/[^\s/]+\.[^\s/]+)?$/, 'empty, or the address that whoever publishes the game has written'); assert.equal(ACCOUNTS, false, 'and the accounts are another decision: when the owner takes it, this line goes');
  const site = { hostname: 'luzzo99.github.io', search: '' }, S = 'wss://somewhere.example'; assert.deepEqual([serverUrl(site, ''), accountsUrl(site, '', true)], ['', ''], 'no server, no accounts'); assert.deepEqual([serverUrl(site, S), accountsUrl(site, S, false)], [S, '']); assert.deepEqual([serverUrl(site, S), accountsUrl(site, S, true)], [S, S]);
  const link = { hostname: 'luzzo99.github.io', search: `?server=${S}&accounts=yes` }; assert.deepEqual([serverUrl(link, ''), accountsUrl(link, '', false), accountsUrl(link, S, false)], ['', '', ''], 'no link can switch anything on for a player');
  const here = (search) => ({ hostname: '127.0.0.1', search }); assert.deepEqual([serverUrl(here(ALL)), accountsUrl(here(ALL))], [WS, WS], 'on a computer of one’s own, everything'); assert.deepEqual([serverUrl(here(LIVE)), accountsUrl(here(LIVE))], [WS, ''], 'or the live fights alone'); assert.deepEqual([serverUrl(here(NONE), S), accountsUrl(here(NONE), S, true)], ['', ''], 'or nothing'); assert.deepEqual([serverUrl(here(''), S), accountsUrl(here(''), S, false), accountsUrl(here(''), S, true)], [S, '', S]);
});

test('the page: one title, and only the ways that work', () => {
  const no = game(NONE).page('multi'), live = game(LIVE).page('multi'), all = game(ALL).page('multi'), M = T.menu.post;
  for (const h of [no, live, all]) { assert.match(h, new RegExp(`<h3 class="lbl">${M.title}</h3>`)); assert.match(h, /class="way" data-a="postSend"/); assert.ok(h.includes(M.mailWay[0]) && h.includes(M.got) && /data-i="postCode"/.test(h)); assert.doesNotMatch(strip(h), /undefined|NaN|\[object|presto|quando sarà|manca/i); }
  assert.equal(M.title, 'Gioca con un amico'); assert.doesNotMatch(no, /data-a="online"/, 'no button that does nothing'); assert.ok(!no.includes(M.liveWay[0])); assert.ok(no.includes(M.ph) && !no.includes(M.phLive), 'the field asks only for what can be opened');
  for (const h of [live, all]) { assert.match(h, /class="way" data-a="online"/); assert.ok(h.includes(M.liveWay[0]) && h.includes(M.phLive)); assert.ok(h.indexOf('data-a="online"') < h.indexOf('data-a="postSend"')); } assert.equal(live, all, 'the accounts have nothing to do with it');
});

test('the main menu calls it by the same name, with a server and without', () => { for (const s of [NONE, LIVE, ALL]) { const w = game(s); Object.assign(w.A.host, { strip: () => '' }); assert.ok(w.page('hub', '').includes(`<span>${T.menu.post.title}</span>`), s); } });

test('a friend’s boxer is there: his card and his buttons, and the two ways below', () => {
  const w = game(LIVE); w.A.post(pack(born({ born: 9, name: 'Luca', id: 'p_malik' }))); const h = w.last()[1]; assert.match(h, /data-a="postGo"/); assert.ok(h.indexOf('data-a="postGo"') < h.indexOf('data-a="online"')); assert.match(h, /data-a="postSend"/);
});

test('with the live fights alone nothing speaks of accounts, shop, Coins or gems; with everything on, it is all there', () => {
  const words = /\bCoins?\b|gemm[ae]|Vetrina|\bonline\b|acquist/i, own = /\bCoins?\b|Vetrina|\bonline\b|acquist/i, /* the shop of the career has gems of its own, earned by playing */ doors = /data-a="(acc|market|mk|freeSide)"|data-v="restore"/; kept.set('oath-online', `${'a1'.repeat(12)}.${'b2'.repeat(24)}`);
  const look = (s) => { const w = game(s), sel = { me: '', foe: '', rounds: 3 }, P = w.A.host.privacy; w.A.rival = () => null; w.A.host.privacy.page(); return { train: w.page('train'), shop: w.page('locker', 'gloves', 'g_base') + w.page('bankShelf'), quick: w.page('free', sel), combos: w.page('combos'), privacy: (P.page(), w.last()[1]), w }; };
  for (const s of [NONE, LIVE]) { const { w, ...P } = look(s); for (const [k, h] of Object.entries(P)) { assert.doesNotMatch(h, doors, `${k} ${s}`); if (k !== 'privacy') assert.doesNotMatch(strip(h), k === 'shop' ? own : words, `${k} ${s}`); } assert.equal(w.A.member, false, 'not even for whoever has the key of an account'); assert.equal(w.A.accounts, false); }
  const P = look(ALL); assert.match(P.train, /data-a="acc"/); assert.match(P.shop, /data-a="market"/); assert.match(P.quick, /data-a="freeSide"/); assert.equal(P.w.A.member, true); assert.equal(P.w.A.accounts, true);
});

test('with the live fights alone no account can be opened, and none is ever made', async () => {
  const w = game(LIVE); assert.equal(await w.A.online(), null); assert.equal(await w.A.account(), null); await w.A.sessions(); await w.A.sessions('shop'); await w.A.freeSide('online'); await w.A.host.sweep(); await w.A.host.sold({ receipt: 'x', state: 'paid' }); await settle(); assert.deepEqual(w.asked, []); assert.equal(w.A.acc, null); assert.equal(kept.size, 0);
  const acc = readFileSync(new URL('../web/src/account.js', import.meta.url), 'utf8'); assert.ok(/accountsUrl\(\)/.test(acc) && !/serverUrl/.test(acc), 'the account asks for its own address');
});

test('what the server is asked: nothing without one; with the live fights alone, only its settings, and only from the page of Multiplayer', async () => {
  const w0 = game(NONE); w0.A.host.start(); w0.A.post(); await settle(); assert.deepEqual(w0.asked, []);
  const w = game(LIVE); w.A.host.start(); await settle(); assert.deepEqual(w.asked, [], 'opening the game tells nobody'); w.A.post(); await settle(); assert.deepEqual(w.asked, ['http://127.0.0.1:9999/config']); const w2 = game(ALL); w2.A.host.start(); await settle(); assert.deepEqual(w2.asked, ['http://127.0.0.1:9999/config'], 'as always, where there is an account to tell things to');
});

test('the owner stops the live fights: the page says so, the button goes, and it comes back by itself', async () => {
  const w = game(LIVE, { config: { v: 1, stop: { online: true } } }); w.A.post(); assert.match(w.last()[1], /data-a="online"/); await settle(); assert.equal(w.last()[0], 'multi'); assert.doesNotMatch(w.last()[1], /data-a="online"/); assert.ok(w.last()[1].includes(T.notice.shut)); assert.match(w.last()[1], /data-a="postSend"/, 'the message has no need of a server');
  w.A.post(CODE); assert.ok(w.last()[1].includes(T.menu.post.bad.live)); w.A.live(); assert.equal(w.last()[0], 'multi'); assert.equal(w.said.at(-1), T.notice.shut, 'a button drawn before says why');
  w.next = { v: 1, stop: { online: false } }; w.A.host.remote.at = w.A.host.remote.tried = -1e15; w.A.post(); await settle(); assert.match(w.last()[1], /data-a="online"/);
  const l = game(LIVE, { config: { v: 1, stop: { online: true } } }); kept.clear(); l.A.live(); assert.equal(l.last()[0], 'live'); await settle(); assert.equal(l.last()[0], 'multi', 'also from the page where a boxer is chosen'); assert.equal(l.said.at(-1), T.notice.shut);
});

test('on the main page: with the live fights alone no offer and no prize of an account, whatever the server says', () => {
  const x = (id) => ({ id, title: 'Titolo', text: 'testo', from: null, to: null, url: '' }), c = { stop: {}, min: {}, events: [x('e')], offers: [x('o')], news: [x('n')], ads: { on: true } }; const w = game(LIVE); w.A.host.remote.c = c; assert.match(w.A.host.strip(), /data-kind="news"/, 'the news of the owner are for everybody'); const all = game(ALL); all.A.host.remote.c = c; assert.match(all.A.host.strip(), /data-kind="event"/); c.events = []; assert.match(all.A.host.strip(), /data-a="market"/);
});

test('one field for the two ways: a code, the whole invitation or its link open the page of the live fight, already filled in', () => {
  const w = game(LIVE), ways = [CODE, ` ${CODE.toLowerCase()} `, `«${CODE}».`, T.net.invite(CODE), `${T.net.invite(CODE)} https://esempio.it/gioco/?sfida=${CODE}`, `https://esempio.it/gioco/?sfida=${CODE}`];
  for (const t of ways) { w.A.friend.drop(); w.A.post(t); assert.equal(w.last()[0], 'live', t); assert.equal(w.invite, CODE, t); assert.equal(w.A.friend.invite, CODE); assert.equal(w.A.friend.sel.code, CODE); assert.ok(!w.A.postCode, 'and it is not left in the field'); }
  let went = ''; w.A.friend.start = (c, make) => { went = `${c} ${make}`; }; w.A.friend.join(); assert.equal(went, `${CODE} false`, 'the button goes into that room');
  w.A.ui.root.querySelector = (q) => (q.includes('postCode') ? { value: CODE } : null); w.sounds.length = 0; w.A.postOpen(); assert.deepEqual(w.sounds, ['open'], 'and it sounds like a door, not like a no');
});

test('the same code without a live ring, and things that are neither: said in words, for what can be opened there', () => {
  const w = game(NONE); w.A.post(CODE); assert.equal(w.last()[0], 'multi'); assert.ok(w.last()[1].includes(T.menu.post.bad.live)); assert.ok(w.last()[1].includes(`value="${CODE}"`)); w.A.post('ciao come va'); assert.ok(w.last()[1].includes(T.menu.post.bad.none)); const l = game(LIVE); l.A.post('ciao come va'); assert.ok(l.last()[1].includes(T.menu.post.bad.neither)); assert.match(T.menu.post.bad.neither, /codice/);
  for (const t of ['Ti mando la sfida: guarda qui', 'codice', 'ABCDE', 'ABCDEFG', 'OLIVIA']) assert.notEqual(find(t).k, 'live', t);
});

test('a code does not throw away the boxer that is waiting', () => {
  const w = game(LIVE); w.A.post(pack(born({ born: 9, name: 'Luca', id: 'p_malik' }))); w.A.post(CODE); assert.equal(w.last()[0], 'live'); w.A.netHome(); assert.equal(w.last()[0], 'multi'); assert.match(w.last()[1], /data-a="postGo"/);
});

test('back goes to the page it came from; whoever has no boxer yet goes and makes one', () => {
  const w = game(LIVE); w.A.live(); w.A.do('netHome', '', { closest: () => null }); assert.equal(w.last()[0], 'multi'); w.A.live(CODE); w.A.do('netHome', '', { closest: () => null }); assert.equal(w.last()[0], 'multi'); assert.equal(w.A.friend.invite, '', 'the invitation is not offered again'); const n = game(LIVE, { career: new Career({ read: () => null, write() {} }), invite: CODE }); assert.equal(n.A.friend.invite, CODE); n.A.netHome(); assert.equal(n.last()[0], 'create');
});

test('the game opened by an invitation: to the live ring if there is one; if there is none, the page says it', async () => {
  const w = game(LIVE, { invite: CODE }); w.A.mode = 'title'; await w.A.enter(); assert.equal(w.last()[0], 'live'); assert.equal(w.invite, CODE); const n = game(NONE, { invite: CODE }); n.A.mode = 'title'; await n.A.enter(); assert.equal(n.last()[0], 'multi'); assert.ok(n.last()[1].includes(T.menu.post.bad.live)); const m = game(NONE); m.A.mode = 'title'; await m.A.enter(); assert.equal(m.last()[0], 'hub');
  kept.set('oath-config', JSON.stringify({ v: 1, stop: { online: true } })); const s = game(LIVE, { invite: CODE, config: { v: 2, stop: {} } }); s.A.mode = 'title'; assert.equal(s.A.friend.offered, false, 'stopped, the last time that it was asked'); await s.A.enter(); assert.equal(s.last()[0], 'live', 'and now no longer');
});

test('back from a dark page, where half of the pictures are not drawn, there is nothing wrong with what nobody has pasted', () => {
  const was = document.hidden; document.hidden = false; try { for (let n = 0; n < 4; n++) { const w = game(LIVE); Object.assign(w.A, { stage: { pacer: { tick: () => true } }, world: {}, gym: {}, veiled: true, then: 0, ads: { hushed: false }, input: { poll() {} } }); for (let i = 1; i <= n; i++) w.A.frame(i * 16); w.A.netHome(); const h = w.last()[1]; assert.doesNotMatch(h, /undefined|role="alert"/, `${n} pictures`); assert.ok(h.indexOf('data-a="online"') < h.indexOf('data-i="postCode"')); } } finally { document.hidden = was; }
});

test('a door that was shut the last time does not stay shut: with the accounts on, or advertisements to stop, the server is asked when the game is opened', async () => {
  const shut = JSON.stringify({ v: 1, stop: { online: true } }), open = { v: 2, stop: {} }; kept.set('oath-config', shut); const w = game(ALL, { config: open }); assert.equal(w.A.accounts, false); w.A.host.start(); await settle(); assert.deepEqual(w.asked, ['http://127.0.0.1:9999/config']); assert.equal(w.A.accounts, true); assert.match(w.page('train'), /data-a="acc"/);
  kept.set('oath-config', shut); const l = game(LIVE, { config: open }); l.A.host.start(); await settle(); assert.deepEqual(l.asked, [], 'with the live fights alone it is enough to ask from their page'); l.A.ads = { net: {}, limit() {} }; l.A.host.start(); await settle(); assert.equal(l.asked.length, 1);
});

test('the reason why a code was refused goes when it is no longer true, wherever the news has come', async () => {
  kept.set('oath-config', JSON.stringify({ v: 1, stop: { online: true } })); const w = game(LIVE); w.A.post(CODE); assert.ok(w.last()[1].includes(T.menu.post.bad.live)); w.A.hub(); await settle(); w.next = { v: 2, stop: {} }; w.A.host.remote.at = w.A.host.remote.tried = -1e15; w.A.ui.root.querySelector = () => null; await w.A.host.remote.ask(); w.A.post(); const h = w.last()[1]; assert.match(h, /data-a="online"/); assert.ok(!h.includes(T.menu.post.bad.live)); assert.ok(h.includes(`value="${CODE}"`), 'the code is still there to be opened');
});

test('a code told in one’s own words is found, and a shout is not taken for one', () => {
  for (const t of [`Il codice è ${CODE}`, `Codice: ${CODE}!`, `${CODE} è il codice, muoviti`, `ti aspetto sul ring\n${CODE}\nciao`, `CIAO ${CODE}`]) assert.deepEqual(find(t), { k: 'live', code: CODE }, t);
  for (const t of ['GUARDA QUESTA SFIDA', 'ci vediamo SUBITO', `${CODE} oppure ABCDEF`, `X${CODE}`, `${CODE}7`, `ciao é${CODE}`, 'il codice è questo']) assert.equal(find(t).k, 'none', t);
});

test('the page of the live fight: for whoever still has his place, only the way back to it; and the field of the code takes a whole message', () => {
  const w = game(LIVE), page = (o) => { Ui.prototype.friend.call(w.A.ui, { choices: [{ id: '', img: 'p_nino', name: 'Nino' }], sel: '', name: 'Nino', code: '', invite: '', ...o }); return w.last()[1]; }, plain = page({}), inv = page({ invite: CODE, code: CODE }), still = page({ invite: CODE, code: CODE, still: true });
  assert.ok(+/data-i="netCode"[^>]*maxlength="(\d+)"/.exec(plain)[1] >= T.net.invite(CODE).length + 200); assert.ok(inv.includes(T.net.invited(CODE)) && inv.includes('data-i="netName"')); assert.ok(still.includes(T.net.still(CODE)) && still.includes(T.net.rejoin) && !/data-i=|class="lane"/.test(still)); for (const h of [plain, inv, still]) { assert.ok(h.includes(T.net.sent)); assert.doesNotMatch(strip(h), /undefined/); }
});

test('in an app with the live fights alone the question about the statistics does not speak of what is not there', () => {
  const words = /Coins|compra/; for (const k of ['say', 'what']) { assert.doesNotMatch(T.privacy.stats[k](false), words); assert.match(T.privacy.stats[k](true), words); for (const v of [true, false]) assert.match(T.privacy.stats[k](v), /Monete.* e gemme/, 'the money of the career is there in every version'); } assert.equal(game(LIVE).A.traded, false); assert.equal(game(ALL).A.traded, true); const src = readFileSync(new URL('../web/src/privacy.js', import.meta.url), 'utf8'); assert.equal(src.match(/(?:stats\.what|L\.say)\(!!this\.app\.traded\)/g).length, 2);
});

test('what leaves the phone is said where it leaves, and in the settings; the papers of the accounts only with the accounts', () => {
  const w = game(LIVE), P = w.A.host.privacy; assert.equal(P.shown, true); P.page(); const h = w.last()[1]; assert.ok(h.includes(T.net.sent)); assert.ok(h.includes(T.net.asks(false)), 'and when the server is first spoken to'); assert.doesNotMatch(h, /data-v="(policy|terms|restore|export|erase)"/); assert.match(readFileSync(new URL('../web/src/ui.js', import.meta.url), 'utf8'), /N\.sent/);
  for (const word of ['nome', 'pugile', 'attrezzatura', 'comandi', 'indirizzo internet']) assert.ok(T.net.sent.includes(word), word); const all = game(ALL); all.A.host.privacy.page(); assert.match(all.last()[1], /data-v="policy"/); assert.ok(all.last()[1].includes(T.net.sent)); assert.ok(all.last()[1].includes(T.net.asks(true))); assert.equal(game(NONE).A.host.privacy.shown, false);
});

test('the server keeps of a live fight what the page says: nothing, once the room is empty; and of the network only how many challenges it has made', async () => {
  const { Room } = await import('../server/room.js'), { PROTOCOL } = await import('../web/src/net.js'), R = new Room(), phone = () => ({ got: [], send(m) { this.got.push(m); }, close() {} }), a = phone(), b = phone(), hello = (c, name, create) => { R.knock(c, 0); R.message(c, { t: 'hello', v: PROTOCOL, create, boxer: 'p_nino', name, gear: ['g_oro'] }, 0); };
  hello(a, 'Zaccaria', true); hello(b, 'Ludovica', false); assert.deepEqual(b.got.find((m) => m.t === 'go').foe, { boxer: 'p_nino', name: 'Zaccaria', gear: ['g_oro'] }, 'name, boxer and gear go to the friend'); const all = () => inspect(R, { depth: 12 }); assert.match(all(), /Zaccaria/); R.message(a, { t: 'bye' }, 10); assert.equal(R.empty, true); assert.doesNotMatch(all(), /Zaccaria|Ludovica|g_oro/);
assert.equal(R.record(), null, 'nor is there anything to write down'); // on Cloudflare what is written down goes with it: tests/rooms.test.mjs
  for (const word of ['un giorno', 'quante sfide']) assert.ok(T.net.sent.includes(word), word); const { porter } = await import('../server/porter.js'), v = porter(null, { op: 'open', code: CODE }, 1e12, { once: 6, minute: 6, day: 100 }).v; assert.deepEqual(Object.keys(v).sort(), ['at', 'day', 'made', 'open', 'used'], 'codes and numbers, no name');
});

test('a friend’s boxer that comes with a message starts on even terms: the sessions that a career has paid for make a boxer stronger, and count only for whoever asks for him as he is', async () => {
  const { legal } = await import('../web/src/legal.js'), M = T.menu.post, life = (paid) => { const c = born({ born: 9, name: 'Luca', id: 'p_malik' }), all = ['bag', 'ball', 'dodge', 'rope', 'mitts', 'feet', 'block']; let day = 20000, n = 0; c.today = () => day; for (; day < 20006; day++) { c.tick(); c.s.sessions = 3; c.gain({ coins: 9000 }, 'other'); if (paid) while (c.buy('session')); while (c.s.sessions > 0) c.train({ kind: all[n++ % 7], level: 2, points: 900, score: 85, stars: 3 }); } return c; };
  const poor = life(false), rich = life(true), level = (c) => measure(born(), find(pack(c)).c).his; assert.ok(level(rich) > level(poor) + 0.8, `${level(rich)} and ${level(poor)}: bought sessions do make him stronger`); assert.deepEqual(rich.player({ bought: false }).stats, rich.player().stats, 'and they are not among the things that stay at home');
  const w = game(LIVE), on = () => /data-a="postEven" data-v="(\d)" class="on"/.exec(w.last()[1])?.[1]; delete w.A.even; w.A.post(pack(rich)); let h = w.last()[1]; const m = w.A.sent.m, even = w.A.guestCard(); assert.equal(m.side, 'up'); assert.equal(on(), '1'); assert.ok(h.includes(M.level(...m.overall)) && h.includes(M.led('Luca', true)) && !h.includes(M.side.up(...m.overall))); assert.equal(even.even, true);
  w.A.do('postEven', '0', {}); h = w.last()[1]; const as = w.A.guestCard(); assert.equal(on(), '0'); assert.ok(h.includes(M.side.up(...m.overall)) && h.includes(M.led('Luca')) && !h.includes(M.level(...m.overall))); assert.equal(as.even, false); assert.ok(as.foe.lv > even.foe.lv); w.A.do('postEven', '1', {}); assert.equal(w.A.guestCard().even, true);
  const say = legal().terms.parts.find(([t]) => t === 'Le sfide con un amico')[1].join(' '); assert.ok(say.includes('si parte alla pari') && say.includes(`«${M.as}»`) && /sedute in più prese con le Monete/.test(say)); assert.match(readFileSync(new URL('../server/legale/en/terms.html', import.meta.url), 'utf8'), /you start on even terms/);
});
