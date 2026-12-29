// Two pages of the same browser on one career, seen from the program: where the page that was left behind brings him, what it says, and what becomes of a fight that was going on in it. The rules of the save are in saves.test.mjs. Run: node --test tests/tabs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './three.mjs';
// A page that answers anything to whoever asks: enough for main.js to be loaded here, as in joined.test.mjs. It never gets as far as starting.
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
const mem = new Map(), KEY = 'ultimo-gong'; Object.assign(globalThis, { window: globalThis, document: any(), addEventListener() {}, requestAnimationFrame: () => 0, innerWidth: 390, innerHeight: 844, localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: (k) => mem.delete(k) }, location: { search: '', hash: '', hostname: 'localhost', protocol: 'http:', href: 'http://localhost/' } });
const loud = console.error; console.error = () => {}; const { App } = await import('../web/src/main.js'); await new Promise((ok) => setTimeout(ok, 50)); console.error = loud;
const { Career } = await import('../web/src/career.js'), { T } = await import('../web/src/text.js'), { FOES, foe } = await import('../web/src/roster.js'), { card, levelOf, stop, STOPS } = await import('../web/src/world.js'), { Match, playerSpec } = await import('../web/src/sim.js'), { body } = await import('./ladder.mjs'), BODY = body(3);
const KO = { winner: 'p', how: 'KO', round: 1, time: 20 }, soon = () => new Promise((ok) => setTimeout(ok, 5)), kept = () => JSON.parse(mem.get(KEY)), CUP = stop('eu-cup'), won = STOPS.filter((x) => x.zone !== 'mondo' && x.id !== 'eu-cup' && x.id !== 'eu-title').map((x) => x.id);
const known = { lesson: true, swipe: true, flow: true, dual: true, halves: true, told: true };
/** The browser, with a career in it. */
const browser = (more = {}) => { mem.clear(); document.hidden = false; document.addEventListener = () => {}; mem.set(KEY, JSON.stringify({ v: 3, id: 'p_nino', name: 'Nino', born: 1e12, n: 10, fights: 12, purse: 2000, gems: 5, sessions: 4, rec: { w: 12, l: 0, d: 0, ko: 4 }, beaten: FOES.slice(0, 5).map((f) => f.id), ...known, ...more })); };
/** The game opened in a page: everything of it that is not drawn or heard. said: what the pages were asked for, in order. */
function open(mode = 'menu') {
  const said = [], A = Object.create(App.prototype), talk = (o = {}) => new Proxy(o, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  Object.assign(A, { said, ready: true, mode, career: new Career(), friend: { active: false, away() {} }, studio: { on: false, portrait() {} }, ads: { hushed: false, fought() {} }, sound: talk({ ctx: null }), gym: { stop() {}, game: { y: { stars: 0 } }, view() {} }, input: talk({ thumbs: {}, typed: false, padded: false }), stage: { pacer: { prefer() {} }, choose() {} }, lobby: talk(), host: { ended() {}, trained() {}, numbers() {} }, hud: talk({ root: {} }), atlas: {}, hall() {}, toHall() {}, meter() {}, controls() {}, reshaped() {}, twice() {}, filmed: () => false, buzz() {}, map: (o) => said.push(['map', o]), road: () => said.push(['road']), toast: (t) => said.push(['toast', t]), create() { said.push(['create']); this.mode = 'menu'; }, curtain() {},
    ui: talk({ root: { querySelector: () => null }, hub: (words) => said.push(['hub', words]), title: () => said.push(['title']), drillEnd: () => said.push(['drillEnd']), result: () => said.push(['result']) }) });
  A.career.moved = (was) => A.moved(was); A.career.today = () => 20000;
  /** Into the ring: c: a card, or null and the opponent at home; until the bell has rung. */
  A.ring = (c, f, back = null) => { const t = A.terms(c, f, back), m = new Match({ player: playerSpec(BODY.stats, BODY.perks), foe: f, seed: 5, rounds: 3, ...t }); m.name = 'Nino'; A.card = c; A.foe = f; A.me = c?.me || A.career.player(); A.over = A.paused = false; A.bout = { match: m, dispose() { said.push(['down']); }, set: {}, film: 0 }; A.mode = 'fight'; m.start(); for (let i = 0; i < 1200 && m.phase !== 'fight'; i++) m.step(); assert.equal(A.hold(), !!A.kept); return m; };
  return A;
}
const away = (A) => { document.hidden = true; A.away(); }, back = (A) => { document.hidden = false; A.back(); }, words = (how, too) => T.adaMoved(how, too);
/** What is done in the other page meanwhile, with a career of its own. */
const elsewhere = (f) => { const c = new Career(); c.today = () => 20000; f(c); return structuredClone(c.s); };
const more = (c) => { c.settle(FOES[5], KO); c.buy('g_molo'); };

test('back in front of a page, or of a result: the career of now, on the main page, and one sentence', () => {
  for (const mode of ['menu', 'result']) { browser(); const A = open(mode); away(A); const s = elsewhere(more); back(A); assert.deepEqual([A.career.s.fights, A.career.s.gear.gloves, A.mode], [s.fights, 'g_molo', 'menu']); assert.deepEqual(A.said.filter(([k]) => k !== 'down'), [['hub', words(0)]], mode); A.hub(); assert.equal(A.said.at(-1)[1], '', 'said once'); assert.equal(kept().gear.gloves, 'g_molo'); }
  assert.match(words(0), /^La carriera è andata avanti in un’altra pagina: si riprende da lì\.$/); for (const t of [words(0), words(1), words(2), words(0, true)]) assert.equal(t.match(/[.!?]/g).length, 1, 'one sentence');
});
test('a touch on a page of before is not done, and nothing of it is written', () => {
  browser({ own: ['g_base', 'g_gesso', 't_base', 'b_base'] }); const A = open(), el = { closest: () => null, dataset: {} }, s = elsewhere(more); A.do('wear', 'g_gesso', el); assert.equal(A.career.s.gear.gloves, 'g_molo'); assert.deepEqual(A.said, [['hub', words(0)]]); assert.equal(mem.get(KEY), JSON.stringify(s)); const was = A.career.wear; let n = 0; A.career.wear = (...a) => { n++; return was.apply(A.career, a); }; A.locker = () => {}; A.lock = {}; A.do('wear', 'g_gesso', el); assert.equal(n, 1, 'the next one is');
});
test('at the title nobody has come in yet: it is taken and nothing is said; a page left at the first page of a career finds the one begun meanwhile', () => {
  browser(); let A = open('title'); away(A); elsewhere(more); back(A); assert.equal(A.career.s.gear.gloves, 'g_molo'); assert.deepEqual(A.said, []); A.mode = 'menu'; A.hub(); assert.equal(A.said.at(-1)[1], '');
  mem.clear(); A = open(); elsewhere((c) => { c.begin({ id: 'p_kenji', name: 'Kenji', south: false }); Object.assign(c.s, known); more(c); }); back(A); assert.equal(A.career.s.id, 'p_kenji'); assert.deepEqual(A.said, [['hub', words(2)]]);
});
test('begun again in the other page: here too, and it is said; the old career is not written over the new one', () => {
  browser(); const A = open(); away(A); elsewhere((c) => c.reset()); back(A); assert.equal(A.career.started, false); assert.deepEqual(A.said, [['create'], ['toast', words(1)]]); A.keep(); assert.equal(kept().id, '');
  browser(); const B = open(); away(B); elsewhere((c) => { c.reset(); c.begin({ id: 'p_malik', name: 'Malik', south: true }); Object.assign(c.s, known); c.save(); }); back(B); assert.deepEqual([B.career.s.id, B.career.s.fights], ['p_malik', 0]); assert.deepEqual(B.said, [['hub', words(1)]]);
});
test('a fight that the career still waits for goes on, and ends in the career of now: nothing is lost on either side', () => {
  browser(); const A = open(), m = A.ring(null, FOES[5]); away(A); const pic = JSON.stringify(kept().fight), s = elsewhere((c) => { c.train({ kind: 'bag', level: 0, points: 900, score: 80, stars: 1 }); c.buy('g_molo'); }); assert.equal(JSON.stringify(s.fight), pic); back(A);
  assert.equal(A.bout.match, m); assert.deepEqual(A.said, [], 'nothing under his hands moves'); assert.equal(A.career.s.gear.gloves, 'g_molo'); assert.equal(A.hold(), true); assert.equal(kept().gear.gloves, 'g_molo');
  A.finish({ ...KO }); assert.equal(A.out.first, true); const k = kept(); assert.deepEqual([k.fights, k.beaten.length, k.fight, k.gear.gloves, k.gym.bag[0][0]], [13, 6, null, 'g_molo', 900]); assert.equal(k.purse, s.purse + A.out.purse + (A.out.goals?.coins || 0)); A.verdict(); assert.deepEqual(A.said.map((x) => x[0]), ['result']); A.after(); assert.deepEqual(A.said.at(-1), ['hub', words(0, true)]);
});
test('a fight that was finished, given up or taken up in the other page is over here too: to the main page, and nothing of this copy is written', async () => {
  const done = { finished: (c) => c.settle(FOES[5], KO), 'given up': (c) => c.settle(FOES[5], { ...KO, winner: 'f', forfeit: true }), 'taken up': (c) => { const f = structuredClone(c.s.fight); f.pic.m.time -= 9; c.s.fight = f; c.save(); }, 'another one': (c) => { c.s.fight = { ...c.s.fight, id: 'gru' }; c.save(); } };
  for (const [name, what] of Object.entries(done)) for (const at of ['fight', 'corner', 'ko', 'intro']) {
    browser(); const A = open(); A.ring(null, FOES[5]); A.mode = at; away(A); const s = elsewhere(what); back(A); await soon(); assert.equal(A.bout, null, `${name}, ${at}`); assert.deepEqual(A.said, [['down'], ['hub', words(0)]]); assert.equal(A.paused, false); assert.equal(A.mode, 'menu'); assert.equal(A.hold(), false); A.keep(); const k = kept(); assert.deepEqual([k.fights, k.rec, k.beaten, k.fight], [s.fights, s.rec, s.beaten, s.fight], 'neither a defeat, nor the picture of before');
  }
  browser(); const A = open(); A.ring(null, FOES[5]); elsewhere(done['taken up']); const n = mem.get(KEY); assert.equal(A.hold(), false, 'also when the ring itself comes to write'); assert.equal(mem.get(KEY), n); await soon(); assert.equal(A.bout, null); assert.equal(A.said.at(-1)[1], words(0));
});
test('while it is being put together, or under a video, nothing is pulled away: it is over at the bell', async () => {
  browser(); const A = open(), f = FOES[5]; A.terms(null, f); A.card = null; A.loading = true; A.mode = 'loading'; elsewhere((c) => { c.s.fight = { v: 1, kind: 'home', id: 'gru', step: 0, lv: null, stake: 300, spent: { coins: 0, gems: 0 }, pic: null }; c.save(); }); back(A); assert.deepEqual(A.said, []); assert.equal(A.mode, 'loading'); assert.equal(A.gone, true);
  A.bout = { match: { phase: 'fight' }, dispose() {}, set: {} }; A.mode = 'fight'; assert.equal(A.hold(), false); await soon(); assert.equal(A.bout, null); assert.equal(kept().fight.id, 'gru', 'the one that waits is still there'); assert.equal(A.said.at(-1)[1], words(0));
});
test('a fight that is worth nothing, an exercise and the lesson go on, and what they leave is added to the career of now', () => {
  browser(); let A = open(); A.ring({ free: true, me: A.career.player() }, FOES[2]); assert.equal(A.kept, null); away(A); let s = elsewhere(more); back(A); assert.ok(A.bout); assert.deepEqual(A.said, []); A.finish({ ...KO }); assert.equal(kept().fights, s.fights); assert.ok(kept().boxers.me.xp > s.boxers.me.xp); A.after(); assert.deepEqual(A.said.at(-1), ['hub', words(0, true)]);
  browser(); A = open('drill'); A.kind = 'bag'; A.level = 0; away(A); s = elsewhere(more); back(A); assert.equal(A.mode, 'drill'); assert.deepEqual(A.said, []); A.drillOver({ kind: 'bag', level: 0, points: 900, score: 80, stars: 1 }); assert.deepEqual(A.said, [['drillEnd']], 'the page of what he has done first'); assert.equal(kept().fights, s.fights); assert.equal(kept().gym.bag[0][0], 900); assert.equal(kept().sessions, s.sessions - 1); A.hub(); assert.deepEqual(A.said.at(-1), ['hub', words(0, true)]);
  browser({ lesson: false, swipe: false }); A = open('lesson'); away(A); elsewhere(more); back(A); A.lessonDone(true); assert.equal(kept().swipe, true); assert.equal(kept().gear.gloves, 'g_molo'); assert.equal(A.said.at(-1)[1], words(0));
});
test('whoever shapes his boxer, is on the pages of the profile online or with a friend stays where he is: it is said afterwards', () => {
  for (const at of [{ studio: { on: true, portrait() {} } }, { acc: { here: true } }, { friend: { active: true, away() {} } }]) { browser(); const A = open(), was = { studio: A.studio, acc: null, friend: A.friend }; Object.assign(A, at); away(A); elsewhere(more); back(A); assert.deepEqual(A.said, []); assert.equal(A.career.s.gear.gloves, 'g_molo'); Object.assign(A, was); A.hub(); assert.deepEqual(A.said, [['hub', words(0)]]); }
});
test('a cup goes on a step at a time: this copy of a step that is over there is over, and a cup begun there is not forgotten for a stop fought here', async () => {
  const at = { beaten: FOES.map((f) => f.id), belt: true, won, at: 'europa' }; browser(at); let A = open(), c = card(CUP, 0, levelOf(A.career.s, CUP)); assert.ok(CUP.field.length > 1); assert.equal(A.career.stands(c), true); A.ring(c, c.foe); away(A); elsewhere((k) => k.settleStop(card(CUP, 0, 1), { ...KO, left: 0.8 })); assert.equal(kept().cup.step, 1); back(A); await soon(); assert.equal(A.bout, null); assert.equal(kept().cup.step, 1);
  browser(at); A = open(); const p = STOPS.find((x) => x.foe && won.includes(x.id)), d = card(p, 0, levelOf(A.career.s, p)); A.ring(d, d.foe); A.career.s.fight = null; A.kept = null; elsewhere((k) => { k.s.fight = null; k.settleStop(card(CUP, 0, 1), { ...KO, left: 0.8 }); }); A.finish({ ...KO }); assert.equal(kept().cup?.id, 'eu-cup'); assert.equal(kept().fights, 14);
});
test('nothing is drawn in a page that nobody sees: it is when he comes back', () => {
  browser(); const A = open(); let seen = null; document.addEventListener = (k, f) => { if (k === 'visibilitychange') seen = f; }; document.hidden = true; elsewhere(more); A.career.s.set.sfx = 0.11; A.career.save(); assert.equal(A.career.s.gear.gloves, 'g_molo'); assert.deepEqual(A.said, []); document.hidden = false; seen(); assert.deepEqual(A.said, [['hub', words(0)]]); A.back(); assert.equal(A.said.length, 1);
});
test('no room for the career: he is told once, on a page where he can read it and never in a fight, with what he can do; when he comes back it is tried again, and he is told that it is kept', async (t) => {
  const { shell } = await import('../web/src/bridge.js'), said = (A) => A.said.filter(([k]) => k === 'toast').map(([, x]) => x); t.mock.timers.enable({ apis: ['setTimeout'] }); const wait = (ms) => { for (let i = 0; i < ms; i += 200) t.mock.timers.tick(200); }, put = localStorage.setItem; let full = true;
  for (const app of [false, true]) {
    browser(); const A = open('fight'), { host } = shell; full = true; A.career.full = (no) => A.unkept(no); localStorage.setItem = (k, v) => { if (full) throw new Error('full'); put(k, v); }; if (app) shell.host = {}; // an app says it in the same way
    try {
      const step = () => { A.career.gain({ coins: 10 }, 'gym'); A.career.save(); }; step(); step(); wait(8000); assert.deepEqual(said(A), [], 'not in a fight'); A.mode = 'menu'; wait(1000); assert.deepEqual(said(A), [T.money.full(true, app)]); step(); wait(9000); A.mode = 'title'; step(); wait(9000); assert.equal(said(A).length, 1, 'once');
      A.mode = 'menu'; back(A); wait(3000); assert.equal(said(A).length, 1, 'no room yet'); full = false; back(A); wait(3000); assert.deepEqual(said(A).slice(1), [T.money.full(false, app)]); assert.equal(kept().purse, 2040, 'nothing of what he had done meanwhile is lost'); step(); wait(3000); assert.equal(said(A).length, 2);
    } finally { localStorage.setItem = put; shell.host = host; }
  }
  assert.notEqual(T.money.full(true, true), T.money.full(true, false)); assert.match(readFileSync(new URL('../web/css/style.css', import.meta.url), 'utf8'), /^#toast \{[^}]*left: 50%;[^}]*width: max-content;/m, 'a long sentence is as wide as the screen, not half of it');
});
