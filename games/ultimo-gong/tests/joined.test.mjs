// What only shows when the fight, its sounds and the pages of the career are together: the fight set aside on the pages, one video a fight, the sound when nobody is there. Run: node --test tests/joined.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './three.mjs';
// A page that answers anything to whoever asks: enough for main.js to be loaded here, as in multiplayer.test.mjs. It never gets as far as starting.
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
Object.assign(globalThis, { window: globalThis, document: any(), addEventListener() {}, requestAnimationFrame: () => 0, innerWidth: 390, innerHeight: 844, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '', hash: '', hostname: 'localhost', protocol: 'http:', href: 'http://localhost/' } });
const loud = console.error; console.error = () => {}; const { App } = await import('../web/src/main.js'); await new Promise((ok) => setTimeout(ok, 50)); console.error = loud;
const { T } = await import('../web/src/text.js'), { Career } = await import('../web/src/career.js'), { Ui } = await import('../web/src/ui.js'), { Atlas } = await import('../web/src/atlas.js'), { RingApp } = await import('../web/src/app-ring.js'), { FOES, foe } = await import('../web/src/roster.js'), { deal } = await import('../web/src/season.js'), { stop, STOPS } = await import('../web/src/world.js');
const read = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8'), plain = (h) => h.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), home = FOES.map((f) => f.id);
const career = (extra = {}) => { const m = { v: { v: 2, id: 'p_nino', name: 'Nino Ferraro', lesson: true, swipe: true, flow: true, dual: true, halves: true, told: true, fights: 12, ...extra }, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); }, keep() {} }; return new Career(m); };
const app = (c) => { const a = { career: c, opt: {}, busy: () => false, home: {}, host: { strip: () => '' }, seasonCard: () => ({ ...deal(c.s), me: c.player() }), keptCard: RingApp.keptCard, keptFoe: RingApp.keptFoe }; a.atlas = new Atlas(a); return a; };
const draw = (name, c, ...args) => { let html = ''; const o = Object.create(Ui.prototype); Object.assign(o, { root: { querySelector: () => null, querySelectorAll: () => [] }, app: app(c), set: (h) => { html = h; } }); Object.defineProperty(o, 'c', { value: c }); o[name](...args); return html; };
/** The button that a page wants to be pressed: its action, what it stands for, and its words. */
const red = (h, cls) => { const m = [...h.matchAll(/<button class="([^"]*)" data-a="(\w+)"(?: data-v="([^"]*)")?[^>]*>(.*?)<\/button>/gs)].find((x) => x[1].split(' ').includes(cls)); return m && { a: m[2], v: m[3] || '', t: plain(m[4]) }; };
/** Everything won but one cup, and that one left after the first fight. */
const cupHalf = () => career({ beaten: home, belt: true, won: STOPS.filter((x) => x.id !== 'eu-cup' && x.zone !== 'mondo').map((x) => x.id), at: stop('eu-cup').zone, cup: { id: 'eu-cup', step: 1, hp: 0.6 } });
const aside = (kind, id, step = 0, m = { phase: 'fight', round: 2 }) => ({ v: 1, kind, id, step, lv: null, stake: 300, spent: { coins: 0, gems: 0 }, pic: { m } });

test('a fight set aside is the first thing that the main page and the career say, before a cup half way and before what is next', () => {
  const c = cupHalf(); assert.match(red(draw('hub', c), 'prime').t, /Riprendi: /); assert.equal(red(draw('career', c), 'red').a, 'fight', 'the cup, when nothing waits');
  for (const [phase, words] of [['fight', /Riprendi: ripresa 2/], ['count', /Riprendi: ripresa 2/], ['lost', /Riprendi: sei al tappeto/], ['break', /Riprendi: dopo la ripresa 2/]]) {
    c.s.fight = aside('home', 'bullone', 0, { phase, round: 2 }); const h = draw('hub', c), p = draw('career', c), a = red(h, 'prime'), b = red(p, 'red');
    assert.match(a.t, words); assert.ok(a.t.includes(foe('bullone').nick)); assert.equal(a.a, 'career', 'the main page leads to the career, and the career to the ring: its other pages stay within reach'); assert.ok(h.match(/class="prime".*?<\/button>/s)[0].includes('bullone'), 'his face');
    assert.equal(b.a, 'fightBack'); assert.equal(b.t, T.kept.go); assert.ok(p.includes(`<b>${foe('bullone').nick}</b>`), 'who is on the poster is who is in the ring'); assert.ok(plain(p).includes(T.kept.waits(phase, 2, foe('bullone').nick)), 'Ada says how it stands'); assert.ok(plain(p).includes('300'), 'what that fight is worth'); assert.ok(!/undefined|NaN|\bnull\b/.test(h + p));
  }
  c.s.fight = null; assert.equal(red(draw('career', c), 'red').a, 'fight');
});
test('a fight of a cup or of a season set aside: the same, and one that cannot be read any more promises nothing', () => {
  const c = cupHalf(); c.s.fight = aside('stop', 'eu-cup', 1); let p = draw('career', c); assert.equal(red(p, 'red').a, 'fightBack'); assert.ok(p.includes(`<b>${app(c).keptFoe()}</b>`));
  const S = career({ beaten: home, belt: true, crowned: true, act: 2, at: 'asia', won: STOPS.filter((x) => x.kind !== 'gym' && !['it-bout', 'it-title'].includes(x.id)).map((x) => x.id) }); assert.ok(S.newSeason(5)); const d = deal(S.s);
  S.s.fight = aside('season', String(d.season), d.step); p = draw('career', S); assert.equal(red(p, 'red').a, 'fightBack'); assert.ok(p.includes(`<b>${d.foe.nick}</b>`)); assert.match(red(draw('hub', S), 'prime').t, /Riprendi: ripresa 2/);
  c.s.fight = aside('home', 'nobody'); assert.doesNotMatch(plain(draw('hub', c)), /ripresa 2/); assert.equal(red(draw('career', c), 'red').a, 'fight');
});

/** The game with nothing but its sound: how many times it has been woken, and put to sleep. */
const heard = (o = {}) => { const w = { up: 0, off: 0 }, A = Object.create(App.prototype); Object.assign(A, { paused: false, mode: 'menu', ads: { hushed: false }, host: { asleep: false }, friend: { away() {} }, sound: { unlock: () => w.up++, ctx: { state: 'suspended', suspend: async () => { w.off++; } } }, ...o }); w.A = A; return w; };
test('the sound comes back only when somebody is there to hear it: not behind another app, in the pause, under an advertisement, nor on the page of a crash', () => {
  document.hidden = false; for (const [o, n] of [[{}, 1], [{ paused: true }, 0], [{ ads: { hushed: true } }, 0], [{ host: { asleep: true } }, 0], [{ mode: 'dead' }, 0]]) { const w = heard(o); w.A.hears(); assert.equal(w.up, n, JSON.stringify(o)); w.A.back(); assert.equal(w.up, 2 * n, `${JSON.stringify(o)}, back in front`); }
  document.hidden = true; const w = heard(); w.A.hears(); assert.equal(w.up, 0, 'a video that ends behind another app wakes nothing'); document.hidden = false; w.A.back(); assert.equal(w.up, 1, 'and he finds it when he comes back');
  const main = read('src/main.js'); assert.match(main, /hush: \(on\) => \(on \? this\.sound\.ctx\?\.suspend\(\)\.catch\(\(\) => \{\}\) : this\.hears\(\)\)/); assert.match(main, /const wake = \(\) => \{ if \(!this\.sound\.ctx \|\| this\.sound\.ctx\.state !== 'running'\) this\.hears\(\); \}/);
});
test('the page of a crash is silent: no crowd and no song under it', () => { const w = heard({ mode: 'fight' }); w.A.dead('x'); assert.equal(w.A.mode, 'dead'); assert.equal(w.off, 1); const no = heard({ sound: undefined }); no.A.dead('x'); assert.equal(no.A.mode, 'dead', 'also before there is any sound'); });

test('the strip of the app stays off the pages of the career that have something to be pressed at the bottom', async () => {
  const { Banner } = await import('../web/src/ads.js'), { Outside } = await import('../web/src/outside.js'), at = (dataset) => Object.getOwnPropertyDescriptor(Outside.prototype, 'page').get.call({ root: { firstElementChild: { dataset, classList: [] } }, app: {} }), may = (page) => Banner.may({ ok: true, mode: 'menu', page, w: 390, h: 844 });
  for (const page of ['bag', 'shop', 'prizes', 'me', 'cups', 'division', 'combos', 'career', 'home']) assert.equal(may(at({ page })), false, page); assert.equal(may(at({ page: 'market', view: 'bag:' })), true, 'the inventory of the account, a list that stands still'); assert.equal(may(at({ page: 'market', view: 'bank' })), false);
});
test('what the statistics take is what the question and the policy say: the coins of the career too, and also where there is no shop online', async () => {
  const { legal } = await import('../web/src/legal.js'), S = T.privacy.stats, all = legal(), part = (k, name) => all[k].parts.find(([t]) => t === name)[1].join(' ');
  for (const trade of [false, true]) for (const t of [S.say(trade), S.what(trade)]) { assert.match(t, /Monete/); assert.match(t, /gemme/); assert.match(t, /video/); assert.equal(/Coins|si compra/.test(t), trade, t); } assert.match(part('policy', 'Le statistiche'), /Monete, Coins e gemme/); assert.match(read('../server/legale/en/privacy.html'), /Monete, Coins and gems are earned and used/);
  assert.match(part('policy', 'La pubblicità'), /video della carriera/); assert.match(part('terms', 'Gemme, Coins e oggetti'), /Monete e le gemme della carriera sono un’altra cosa/); assert.match(read('../server/legale/en/terms.html'), /Monete and the gems of the career are another thing/); assert.match(read('../server/legale/en/privacy.html'), /videos of the career/);
});
test('every sound that the ring, the pages and the gym ask for exists by that name', async () => {
  const { recipes } = await import('../web/src/audio.js'), { MOVES } = await import('../web/src/specials.js'), { moveSound, thump } = await import('../web/src/app-ring.js'), made = new Set(recipes().map((x) => x.name)), asked = new Map(), ask = (n, f) => asked.set(n, f);
  for (const f of ['app-ring.js', 'app-career.js', 'main.js', 'gym.js', 'atlas.js', 'account.js', 'market.js', 'studio.js', 'friend.js', 'fastview.js', 'runview.js', 'ui.js', 'clips.js', 'audio.js', 'hud.js', 'outside.js']) { const t = read(`src/${f}`); for (const m of t.matchAll(/\b(?:sound|S|this)\.play\(((?:[^(),]|\([^()]*\))*)/g)) for (const [, n] of m[1].replace(/===? '[^']*'/g, '').matchAll(/'([a-z_]+)'/g)) ask(n, f); for (const [, n] of t.matchAll(/\bsound\.ui\('([a-z]+)'/g)) ask(`u_${n}`, f); }
  for (const [, k] of read('src/main.js').match(/const TOUCH = \{(.*?)\};/s)[1].matchAll(/: '([a-z]+)'/g)) ask(`u_${k}`, 'main.js, a touch'); for (const id of Object.keys(MOVES)) ask(moveSound(id)[0], id); for (const e of [{ special: true }, { body: true }, { power: 0.2 }, ...['hook', 'upper', 'straight', 'over'].map((type) => ({ type, power: 0.9 }))]) ask(thump(e), 'thump');
  assert.ok(asked.size > 30, `${asked.size}`); for (const n of ['hook', 'upper', 'coins', 'stamp', 'win', 'lose', 'gong']) assert.ok(asked.has(n), n); assert.deepEqual([...asked].filter(([n]) => !made.has(n)), []);
});
/** A fight of the career in the real game, less what is drawn and heard: he is on the floor, stands up, and wins. how: 'gems' or 'video'. */
const comeback = async (how, extra = {}) => {
  const { Match, playerSpec } = await import('../web/src/sim.js'), { body } = await import('./ladder.mjs'), { ECO } = await import('../web/src/economy.js'), { KEPT } = await import('../web/src/kept.js'), B = body(3), c = career({ v: 3, beaten: home.slice(0, 4), gems: 25, purse: 9000, eco: { day: 1, last: 1 }, ...extra }), f = foe(home[4]), said = []; c.today = () => 20000; c.tick();
  const m = new Match({ player: playerSpec(B.stats, B.perks), foe: f, seed: 5, rounds: 3, boosts: ECO.boosts.most, rescue: true }), A = Object.create(App.prototype), video = () => async () => true;
  Object.assign(A, { career: c, foe: f, me: { key: 'me' }, card: null, bout: { match: m }, over: false, mode: 'fight', armed: '', aidId: '', armT: 0, aidT: 0, film: null, filming: null, kept: { v: KEPT, kind: 'home', id: f.id, step: 0, lv: null, stake: c.stake(null, f), spent: { coins: 0, gems: 0 }, pic: null }, friend: { active: false }, host: { ended() {}, grew() {} }, hud: { rise() {}, big() {}, root: {}, clear() {} }, input: { enable() {} }, sound: { play() {}, muffle() {}, cheer() {} }, buzz() {}, toast: (t) => said.push(t), curtain() {}, said, asked: 0 });
  A.ads = { on: true, pending: false, online: () => true, most: { reward: true }, fought() { this.pending = true; }, offer: async () => { A.asked++; return video(); } }; A.ui = { clear() {}, ko() {}, root: { querySelector: () => null } };
  m.start(); for (let i = 0; i < 120 * 60 && m.phase !== 'fight'; i++) m.step(); m.p.hp = m.p.max * 0.4; assert.ok(A.lift('vita')); m.p.hp = 1; for (let i = 0; i < 120 * 200 && m.phase !== 'lost'; i++) { if (m.phase === 'fight') m.p.hp = Math.min(m.p.hp, 1); if (m.phase === 'break') m.corner('ice'); m.step(); m.drain(); } assert.equal(m.phase, 'lost'); await A.lost(); await new Promise((ok) => setTimeout(ok, 420)); if (how === 'gems') A.koGems(); else await A.koVideo(); assert.equal(m.p.rose, true); return A;
};
test('knocked down, up again with gems or with a video, and won: paid once, counted once, the prize can be doubled once, and no other advertisement comes by itself after a video', async () => {
  for (const how of ['gems', 'video']) {
    const A = await comeback(how), c = A.career, s = c.s, spent = 9000 - s.purse; assert.equal(s.gems, how === 'gems' ? 15 : 25); assert.ok(spent > 0, 'the boost'); assert.ok(s.fight, 'and it can be taken up'); const before = { ...s.eco.d.n }, purse = s.purse; A.asked = 0;
    A.finish({ winner: 'p', how: 'KO', round: 2, time: 40, totals: null }); const out = A.out; assert.equal(s.fight, null); assert.equal(s.rec.w, 1); assert.equal(s.purse, purse + out.purse + (out.goals?.coins || 0)); for (const k of ['fights', 'wins', 'ko']) assert.equal((s.eco.d.n[k] || 0) - (before[k] || 0), 1, k); assert.ok((s.eco.d.n.landed || 0) >= (before.landed || 0), 'also what he had landed before he was down');
    assert.equal(A.ads.pending, how === 'gems', 'after a video none comes on the way out'); await new Promise((ok) => setTimeout(ok, 5)); assert.equal(A.asked, how === 'gems' ? 0 : 1, 'a video for the prize is asked for, unless the one of the floor is still there'); assert.ok(A.film && out.double); const twice = out.double.coins, had = s.purse; await Promise.all([A.watches('double', 'result'), A.watches('double', 'result')]); assert.equal(s.purse, had + twice, 'once'); assert.equal(A.ads.pending, false); assert.equal(out.double, undefined); assert.equal(c.claims({ video: true }).some((x) => x.kind === 'double'), false);
    const log = s.eco.log.map((x) => x[1]); assert.ok(log.includes('boost') && log.includes('fight') && log.includes('double')); assert.equal(log.includes('rescue'), how === 'gems'); for (const k of new Set(log)) assert.ok(T.money.log[k], k);
  }
});
test('the red button of a result says where it leads: after a fight at home that is the career, and not the gym', () => {
  const c = career({ beaten: home.slice(0, 2) }), m = { name: 'Nino Ferraro', p: { stat: {}, downs: 0 }, f: { stat: {}, downs: 0 } }, went = [];
  for (const win of [true, false]) for (const first of [true, false]) { const h = draw('result', c, { winner: win ? 'p' : 'f', how: 'KO', round: 1, time: 40, totals: null }, { win, first, purse: 60, sessions: 1, zones: [], growth: null }, m, foe(home[2])), b = red(h, 'red'); assert.equal(b.a, 'after'); assert.equal(b.t, T.result.next); }
  const A = Object.create(App.prototype); Object.assign(A, { out: { win: true, zones: [] }, dropBout() {}, toHall() {}, road: () => went.push('career'), wall: () => went.push('gym'), hub: () => went.push('home') }); A.after(); assert.deepEqual(went, ['career']); assert.equal(T.result.gym, undefined, 'no word is left for a place where it does not go');
});
test('what a fight has paid comes before how he has grown: on a wide and low screen the list is short, and the rest of it is under the finger', () => {
  const c = career({ beaten: home.slice(0, 2) }), m = { name: 'Nino Ferraro', p: { stat: {}, downs: 0, rose: true }, f: { stat: {}, downs: 0 } };
  const h = plain(draw('result', c, { winner: 'p', how: 'KO', round: 3, time: 23, totals: null }, { win: true, first: true, purse: 350, sessions: 2, zones: [], growth: { xp: 195, up: 1, level: 1, gains: Object.fromEntries(Object.keys(T.stats).slice(0, 3).map((k) => [k, 1])) }, learned: null }, m, foe(home[2])));
  const paid = h.indexOf(plain(`+ ${T.pt(350)}`)), grown = h.indexOf(plain(T.growth.gained(195))); assert.ok(paid > 0 && grown > paid, h);
});
